// Single sign-on with OpenID Connect: Google, Apple, Microsoft, or any OIDC provider (Keycloak, Authentik, Okta, Zoho…).
// No packages: discovery, PKCE, the code exchange, and id_token checks (signature against the provider's JWKS, issuer,
// audience, expiry, nonce) with node:crypto. Apple's client secret is a short-lived ES256 JWT made from your .p8 key.
//
// Flow: start() → { url, state } (the caller keeps { state → pending } for 10 minutes); the provider sends the browser
// back to /api/auth/sso/<provider>/callback with ?code&state (Apple: a cross-site form POST); finish() → the verified
// identity { provider, sub, email, emailVerified, name }.
import crypto from "node:crypto";

export const PROVIDERS = Object.freeze({
  google: { label: "Google", issuer: "https://accounts.google.com", scope: "openid email profile", console: "https://console.cloud.google.com/apis/credentials" },
  apple: { label: "Apple", issuer: "https://appleid.apple.com", scope: "name email", formPost: true, pkce: false, console: "https://developer.apple.com/account/resources/identifiers/list/serviceId" },
  microsoft: { label: "Microsoft", issuer: "https://login.microsoftonline.com/{tenant}/v2.0", scope: "openid email profile", console: "https://entra.microsoft.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade" },
  oidc: { label: "Single sign-on", issuer: null, scope: "openid email profile", console: null }
});
export const providerLabel = (id, cfg = {}) => (id === "oidc" ? cfg.name || "Single sign-on" : PROVIDERS[id]?.label || id);

const b64u = b => Buffer.from(b).toString("base64url");
const sha256 = s => crypto.createHash("sha256").update(s).digest();
export const pkcePair = () => { const verifier = b64u(crypto.randomBytes(32)); return { verifier, challenge: b64u(sha256(verifier)) }; };

// The issuer the provider says it is (Microsoft "common"/"organizations"/"consumers" tenants are templates)
export function issuerFor(id, cfg = {}) {
  if (id === "microsoft") return PROVIDERS.microsoft.issuer.replace("{tenant}", cfg.tenant || "common");
  if (id === "oidc") return String(cfg.issuer || "").replace(/\/+$/, "");
  return PROVIDERS[id]?.issuer || null;
}

// ---- discovery and keys (cached) ----
const cache = new Map();
async function getJson(fetchFn, url, ttlMs) {
  const hit = cache.get(url); if (hit && hit.until > Date.now()) return hit.v;
  const r = await fetchFn(url, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error(`${new URL(url).host} answered HTTP ${r.status}`);
  const v = await r.json(); cache.set(url, { v, until: Date.now() + ttlMs }); return v;
}
export const clearSsoCache = () => cache.clear();
export async function discover(id, cfg, { fetchFn = fetch } = {}) {
  const iss = issuerFor(id, cfg); if (!iss) throw new Error("Issuer URL missing.");
  const d = await getJson(fetchFn, `${iss}/.well-known/openid-configuration`, 6 * 3600e3);
  if (!d.authorization_endpoint || !d.token_endpoint || !d.jwks_uri) throw new Error("The provider's OpenID configuration is incomplete.");
  return d;
}

// ---- JWT ----
export function decodeJwt(t) {
  const [h, p, s] = String(t || "").split("."); if (!h || !p || !s) throw new Error("Not a signed token.");
  return { header: JSON.parse(Buffer.from(h, "base64url").toString()), payload: JSON.parse(Buffer.from(p, "base64url").toString()), signed: `${h}.${p}`, sig: Buffer.from(s, "base64url") };
}
export function signJwt(payload, { key, alg = "ES256", kid } = {}) {
  const head = b64u(JSON.stringify({ alg, typ: "JWT", ...(kid ? { kid } : {}) })), body = b64u(JSON.stringify(payload)), data = `${head}.${body}`;
  const k = typeof key === "string" ? crypto.createPrivateKey(key) : key;
  const sig = alg.startsWith("ES") ? crypto.sign(alg === "ES384" ? "sha384" : "sha256", Buffer.from(data), { key: k, dsaEncoding: "ieee-p1363" }) : crypto.sign(alg === "RS384" ? "sha384" : alg === "RS512" ? "sha512" : "sha256", Buffer.from(data), k);
  return `${data}.${b64u(sig)}`;
}
const ALGS = { RS256: ["sha256", "rsa"], RS384: ["sha384", "rsa"], RS512: ["sha512", "rsa"], ES256: ["sha256", "ec"], ES384: ["sha384", "ec"], PS256: ["sha256", "pss"] };
export function verifyJwtSig(token, jwks) {
  const t = decodeJwt(token), a = ALGS[t.header.alg]; if (!a) throw new Error(`Unsupported token signature (${t.header.alg}).`);
  const keys = (jwks?.keys || []).filter(k => (!t.header.kid || k.kid === t.header.kid) && (!k.use || k.use === "sig"));
  if (!keys.length) throw Object.assign(new Error("The provider's signing key was not found."), { unknownKid: true });
  for (const jwk of keys) {
    let key; try { key = crypto.createPublicKey({ key: jwk, format: "jwk" }); } catch { continue; }
    const opts = a[1] === "ec" ? { key, dsaEncoding: "ieee-p1363" } : a[1] === "pss" ? { key, padding: crypto.constants.RSA_PKCS1_PSS_PADDING, saltLength: 32 } : key;
    if (crypto.verify(a[0], Buffer.from(t.signed), opts, t.sig)) return t.payload;
  }
  throw new Error("The sign-in token's signature is not valid.");
}
// Everything an id_token must satisfy before we trust it
export function checkClaims(c, { iss, aud, nonce, now = Date.now(), skewS = 120, provider } = {}) {
  const sec = Math.floor(now / 1000);
  const issOk = provider === "microsoft" && /\{tenant(id)?\}|\/(common|organizations|consumers)\/v2\.0$/i.test(iss)
    ? /^https:\/\/login\.microsoftonline\.com\/[0-9a-f-]{36}\/v2\.0$/i.test(c.iss || "") && (!c.tid || String(c.iss).includes(c.tid))
    : c.iss === iss || (provider === "google" && c.iss === "accounts.google.com");
  if (!issOk) throw new Error("The sign-in token is from an unexpected issuer.");
  const auds = Array.isArray(c.aud) ? c.aud : [c.aud]; if (!auds.includes(aud)) throw new Error("The sign-in token was made for another app.");
  if (auds.length > 1 && c.azp && c.azp !== aud) throw new Error("The sign-in token was made for another app.");
  if (!(Number(c.exp) > sec - skewS)) throw new Error("The sign-in token has expired: try again.");
  if (c.iat && Number(c.iat) > sec + skewS) throw new Error("The sign-in token is dated in the future: check the server clock.");
  if (nonce && c.nonce !== nonce) throw new Error("The sign-in token does not belong to this sign-in (nonce).");
  if (!c.sub) throw new Error("The sign-in token has no account id.");
  return true;
}

// Apple: the client secret is an ES256 JWT signed with the .p8 key (valid up to 6 months; we make a 5-minute one)
export function appleClientSecret({ teamId, keyId, clientId, privateKey, now = Date.now() }) {
  if (!teamId || !keyId || !clientId || !privateKey) throw new Error("Apple needs the Team ID, Key ID, Services ID and the .p8 key.");
  const iat = Math.floor(now / 1000);
  return signJwt({ iss: teamId, iat, exp: iat + 300, aud: "https://appleid.apple.com", sub: clientId }, { key: privateKey, alg: "ES256", kid: keyId });
}

// ---- the two halves of a sign-in ----
// cfg: { clientId, clientSecret, tenant, issuer, teamId, keyId, privateKey, name }
export async function start(id, cfg, { redirectUri, fetchFn = fetch, loginHint = null } = {}) {
  if (!PROVIDERS[id]) throw new Error("Unknown sign-in provider.");
  if (!cfg?.clientId) throw new Error(`${providerLabel(id, cfg)} sign-in is not set up yet.`);
  const d = await discover(id, cfg, { fetchFn }), P = PROVIDERS[id], state = b64u(crypto.randomBytes(24)), nonce = b64u(crypto.randomBytes(16)), pk = P.pkce === false ? null : pkcePair();
  const q = new URLSearchParams({ client_id: cfg.clientId, response_type: "code", scope: cfg.scope || P.scope, redirect_uri: redirectUri, state, nonce });
  if (pk) { q.set("code_challenge", pk.challenge); q.set("code_challenge_method", "S256"); }
  if (P.formPost) q.set("response_mode", "form_post");
  if (id === "google") q.set("prompt", "select_account");
  if (id === "microsoft") q.set("prompt", "select_account");
  if (loginHint) q.set("login_hint", loginHint);
  return { url: `${d.authorization_endpoint}?${q}`, state, pending: { provider: id, nonce, verifier: pk?.verifier || null, redirectUri, at: Date.now() } };
}

// params: the callback's query (or Apple's form body); pending: what start() returned for this state
export async function finish(id, cfg, params, pending, { fetchFn = fetch, now = Date.now() } = {}) {
  if (params.error) throw new Error(params.error === "access_denied" || params.error === "user_cancelled_authorize" ? "Sign-in was cancelled." : `${providerLabel(id, cfg)} said: ${params.error_description || params.error}`);
  if (!params.code) throw new Error("The provider sent no sign-in code.");
  if (!pending || pending.provider !== id) throw new Error("This sign-in link is stale. Start again.");
  if (now - pending.at > 10 * 60e3) throw new Error("The sign-in took too long. Start again.");
  const d = await discover(id, cfg, { fetchFn });
  const body = new URLSearchParams({ grant_type: "authorization_code", code: params.code, redirect_uri: pending.redirectUri, client_id: cfg.clientId,
    client_secret: id === "apple" ? appleClientSecret({ teamId: cfg.teamId, keyId: cfg.keyId, clientId: cfg.clientId, privateKey: cfg.privateKey, now }) : cfg.clientSecret || "" });
  if (!body.get("client_secret")) body.delete("client_secret");
  if (pending.verifier) body.set("code_verifier", pending.verifier);
  const r = await fetchFn(d.token_endpoint, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" }, body, signal: AbortSignal.timeout(15000) });
  const tok = await r.json().catch(() => ({}));
  if (!r.ok || !tok.id_token) throw new Error(`${providerLabel(id, cfg)} refused the sign-in: ${tok.error_description || tok.error || `HTTP ${r.status}`}${tok.error === "invalid_client" ? " (check the client ID and secret)" : tok.error === "redirect_uri_mismatch" || /redirect/i.test(tok.error_description || "") ? " (the redirect URL registered with the provider must match exactly)" : ""}`);
  let claims;
  try { claims = verifyJwtSig(tok.id_token, await getJson(fetchFn, d.jwks_uri, 3600e3)); }
  catch (e) { if (!e.unknownKid) throw e; cache.delete(d.jwks_uri); claims = verifyJwtSig(tok.id_token, await getJson(fetchFn, d.jwks_uri, 3600e3)); } // keys rotated
  checkClaims(claims, { iss: d.issuer || issuerFor(id, cfg), aud: cfg.clientId, nonce: pending.nonce, now, provider: id });
  // Apple sends the name only on the very first sign-in, in the form body
  let appleName = null; if (id === "apple" && params.user) { try { const u = typeof params.user === "string" ? JSON.parse(params.user) : params.user; appleName = [u?.name?.firstName, u?.name?.lastName].filter(Boolean).join(" ") || null; } catch { /* no name */ } }
  const email = claims.email || (id === "microsoft" ? claims.preferred_username : null) || null;
  const verified = claims.email_verified === true || claims.email_verified === "true" || (id === "microsoft" && !!email) || (id === "apple" && !!email);
  return { provider: id, sub: String(claims.sub), email: email ? String(email).toLowerCase() : null, emailVerified: !!verified, name: claims.name || appleName || [claims.given_name, claims.family_name].filter(Boolean).join(" ") || null };
}
