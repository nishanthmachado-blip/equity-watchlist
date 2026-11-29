import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import net from "node:net";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { verifyJwtSig, checkClaims, appleClientSecret, decodeJwt, signJwt, pkcePair } from "../sso.mjs";
import { totpCode } from "../auth.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const freePort = () => new Promise(r => { const s = net.createServer().listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => r(p)); }); });

test("id_token checks: signature against the JWKS, issuer, audience, expiry, nonce; Apple's client secret", () => {
  const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }), jwk = { ...publicKey.export({ format: "jwk" }), kid: "k1", alg: "RS256", use: "sig" };
  const now = Date.now(), claims = { iss: "https://accounts.google.com", aud: "cid", sub: "123", nonce: "n1", exp: Math.floor(now / 1000) + 600, iat: Math.floor(now / 1000), email: "a@b.com" };
  const tok = signJwt(claims, { key: privateKey, alg: "RS256", kid: "k1" });
  assert.equal(verifyJwtSig(tok, { keys: [jwk] }).sub, "123");
  const other = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey;
  assert.throws(() => verifyJwtSig(signJwt(claims, { key: other, alg: "RS256", kid: "k1" }), { keys: [jwk] }), /signature/);
  assert.throws(() => verifyJwtSig(signJwt(claims, { key: privateKey, alg: "RS256", kid: "zz" }), { keys: [jwk] }), /signing key/);
  const ok = o => checkClaims({ ...claims, ...o }, { iss: "https://accounts.google.com", aud: "cid", nonce: "n1", now, provider: "google" });
  assert.equal(ok({}), true); assert.equal(ok({ iss: "accounts.google.com" }), true);
  assert.throws(() => ok({ iss: "https://evil.example" }), /issuer/); assert.throws(() => ok({ aud: "other" }), /another app/);
  assert.throws(() => ok({ exp: Math.floor(now / 1000) - 3600 }), /expired/); assert.throws(() => ok({ nonce: "x" }), /nonce/);
  // Microsoft "common": any tenant's issuer, in the right shape
  const tid = "9188040d-6c67-4c5b-b112-36a304b66dad";
  assert.equal(checkClaims({ ...claims, iss: `https://login.microsoftonline.com/${tid}/v2.0`, tid }, { iss: "https://login.microsoftonline.com/{tenantid}/v2.0", aud: "cid", nonce: "n1", now, provider: "microsoft" }), true);
  assert.throws(() => checkClaims({ ...claims, iss: "https://login.microsoftonline.com/evil/v2.0" }, { iss: "https://login.microsoftonline.com/{tenantid}/v2.0", aud: "cid", nonce: "n1", now, provider: "microsoft" }), /issuer/);
  // Apple: ES256 JWT that verifies with the key's public half
  const ec = crypto.generateKeyPairSync("ec", { namedCurve: "P-256" }), pem = ec.privateKey.export({ format: "pem", type: "pkcs8" });
  const sec = appleClientSecret({ teamId: "TEAM123456", keyId: "KEY1234567", clientId: "com.example.web", privateKey: pem, now });
  const d = decodeJwt(sec); assert.deepEqual([d.header.alg, d.header.kid, d.payload.iss, d.payload.sub, d.payload.aud], ["ES256", "KEY1234567", "TEAM123456", "com.example.web", "https://appleid.apple.com"]);
  assert.equal(verifyJwtSig(sec, { keys: [{ ...ec.publicKey.export({ format: "jwk" }), kid: "KEY1234567" }] }).sub, "com.example.web");
  const pk = pkcePair(); assert.equal(pk.challenge, crypto.createHash("sha256").update(pk.verifier).digest("base64url"));
});

// A tiny OpenID Connect provider: discovery, JWKS, and a token endpoint that returns the id_token queued for a code
function fakeOidc() {
  const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }), codes = new Map(), seen = [];
  const server = http.createServer(async (req, res) => {
    const u = new URL(req.url, "http://x"), base = `http://127.0.0.1:${server.address().port}`;
    if (u.pathname === "/.well-known/openid-configuration") { res.writeHead(200, { "Content-Type": "application/json" }); return res.end(JSON.stringify({ issuer: base, authorization_endpoint: `${base}/authorize`, token_endpoint: `${base}/token`, jwks_uri: `${base}/jwks` })); }
    if (u.pathname === "/jwks") { res.writeHead(200, { "Content-Type": "application/json" }); return res.end(JSON.stringify({ keys: [{ ...publicKey.export({ format: "jwk" }), kid: "t1", alg: "RS256", use: "sig" }] })); }
    if (u.pathname === "/token" && req.method === "POST") {
      let body = ""; for await (const c of req) body += c; const f = Object.fromEntries(new URLSearchParams(body)); seen.push(f);
      const c = codes.get(f.code); if (!c || f.client_secret !== "s3cret" || (c.challenge && crypto.createHash("sha256").update(f.code_verifier || "").digest("base64url") !== c.challenge)) { res.writeHead(400, { "Content-Type": "application/json" }); return res.end(JSON.stringify({ error: "invalid_grant" })); }
      codes.delete(f.code); const now = Math.floor(Date.now() / 1000);
      const idt = signJwt({ iss: base, aud: "app-client", sub: c.sub, nonce: c.nonce, iat: now, exp: now + 300, email: c.email, email_verified: true, name: c.name }, { key: privateKey, alg: "RS256", kid: "t1" });
      res.writeHead(200, { "Content-Type": "application/json" }); return res.end(JSON.stringify({ access_token: "x", token_type: "Bearer", id_token: idt }));
    }
    res.writeHead(404); res.end();
  });
  // the browser's trip to /authorize: approve as this person → the code and state to bring back
  const approve = (authUrl, person) => { const a = new URL(authUrl), code = crypto.randomBytes(8).toString("hex"); codes.set(code, { ...person, nonce: a.searchParams.get("nonce"), challenge: a.searchParams.get("code_challenge") }); return { code, state: a.searchParams.get("state") }; };
  return { server, approve, seen, listen: () => new Promise(r => server.listen(0, "127.0.0.1", () => r(server.address().port))) };
}

test("server: sign-up modes, invites, approvals, single sign-on, two-step after SSO, required two-step", async () => {
  const idp = fakeOidc(), idpPort = await idp.listen(), dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "ew-582-")), port = await freePort(), dead = "http://127.0.0.1:9", base = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, ["server.mjs"], { cwd: root, env: { ...process.env, PORT: String(port), PUBLIC_URL: base, DATA_DIR: dataDir, SETUP_CODE: "c582", AUTO_FUNDAMENTALS: "0", KITE_MCP_ENABLED: "0", EOD: "0", BACKUP: "0", ANGEL_PRICES: "0", PRICE_SOURCES: "nse", NSE_BASE: dead, NSE_ARCHIVE_BASE: dead, YAHOO_BASE: dead, YAHOO_CHART_BASE: dead, SCREENER_BASE: dead, STOOQ_BASE: dead, AMFI_NAV_URL: `${dead}/x` }, stdio: ["ignore", "pipe", "pipe"] });
  let log = ""; child.stdout.on("data", d => log += d); child.stderr.on("data", d => log += d);
  const call = async (p, { cookie, body, form, headers = {} } = {}) => {
    const r = await fetch(`${base}${p}`, { redirect: "manual", method: body || form ? "POST" : "GET", headers: { ...(cookie ? { Cookie: cookie } : {}), ...(body ? { "Content-Type": "application/json" } : {}), ...(form ? { "Content-Type": "application/x-www-form-urlencoded" } : {}), ...headers }, body: body ? JSON.stringify(body) : form ? new URLSearchParams(form).toString() : undefined });
    const t = await r.text(); let json = null; try { json = JSON.parse(t); } catch { /* text */ }
    return { status: r.status, json, location: r.headers.get("location"), cookie: (r.headers.get("set-cookie") || "").split(";")[0] };
  };
  const totp = secret => totpCode(secret.replace(/\s+/g, ""), Math.floor(Date.now() / 30000));
  try {
    for (let i = 0; i < 100 && !log.includes("running at"); i++) await new Promise(r => setTimeout(r, 100));
    const owner = (await call("/api/auth/setup", { body: { code: "c582", username: "owner", password: "owner-pass-phrase" } })).cookie;

    // ---- off by default: no sign-up, no buttons
    let st = (await call("/api/auth/state")).json; assert.deepEqual([st.signup.mode, st.signup.canSignUp, st.providers], ["off", false, []]);
    assert.match((await call("/api/auth/signup", { body: { username: "priya", password: "priya-pass-phrase" } })).json.message, /invite-only/);
    assert.equal((await call("/api/auth/signup-settings", { cookie: (await call("/api/auth/state")).cookie })).status, 401);

    // ---- invite link (works while sign-up is off), one use
    const inv = (await call("/api/auth/invites", { cookie: owner, body: { note: "Priya", days: 7, maxUses: 1 } })).json.invite;
    assert.match(inv.link, new RegExp(`^${base}/login\\?invite=`)); const token = new URL(inv.link).searchParams.get("invite");
    st = (await call(`/api/auth/state?invite=${token}`)).json; assert.deepEqual([st.signup.canSignUp, st.signup.invite.valid, st.signup.invite.note], [true, true, "Priya"]);
    const pr = await call("/api/auth/signup", { body: { name: "Priya", username: "priya", password: "priya-pass-phrase", invite: token } });
    assert.equal(pr.status, 200, JSON.stringify(pr.json)); assert.ok(pr.cookie.startsWith("ew_session="));
    const me = (await call("/api/auth/me", { cookie: pr.cookie })).json; assert.deepEqual(me.onboarding, { ask2fa: true, tour: true }); assert.equal(me.user.signedUpVia, "invite");
    assert.deepEqual((await call("/api/auth/onboarding", { cookie: pr.cookie, body: { step: "2fa" } })).json.onboarding, { ask2fa: false, tour: true });
    assert.equal((await call("/api/auth/onboarding", { cookie: pr.cookie, body: { step: "tour" } })).json.onboarding, null);
    assert.match((await call("/api/auth/signup", { body: { username: "again", password: "again-pass-phrase", invite: token } })).json.message, /expired or was already used/);
    assert.equal((await call(`/api/auth/state?invite=${token}`)).json.signup.invite.valid, false);
    assert.equal((await call("/api/auth/invites", { cookie: pr.cookie, body: {} })).status, 403, "only the owner makes invites");

    // ---- open with approval
    await call("/api/auth/signup-settings", { cookie: owner, body: { mode: "approval" } });
    const ra = await call("/api/auth/signup", { body: { name: "Ravi", username: "ravi", password: "ravi-pass-phrase" } });
    assert.deepEqual(ra.json, { pending: true }); assert.equal(ra.cookie, "");
    assert.match((await call("/api/auth/login", { body: { username: "ravi", password: "ravi-pass-phrase" } })).json.message, /waiting for the owner's approval/);
    assert.equal((await call("/api/auth/login", { body: { username: "ravi", password: "wrong-pass-phrase" } })).json.message, "Wrong username or password.");
    const set = (await call("/api/auth/signup-settings", { cookie: owner })).json; assert.deepEqual(set.pending.map(u => u.username), ["ravi"]);
    await call(`/api/auth/users/${set.pending[0].id}/approve`, { cookie: owner, body: {} });
    assert.equal((await call("/api/auth/login", { body: { username: "ravi", password: "ravi-pass-phrase" } })).status, 200);

    // ---- single sign-on with an OpenID Connect provider
    const bad = await call("/api/auth/signup-settings", { cookie: owner, body: { provider: { id: "oidc", on: true, name: "Home login", issuer: `http://127.0.0.1:${idpPort}`, clientId: "app-client" } } });
    assert.match(bad.json.message, /client secret/);
    const saved = (await call("/api/auth/signup-settings", { cookie: owner, body: { provider: { id: "oidc", on: true, name: "Home login", issuer: `http://127.0.0.1:${idpPort}`, clientId: "app-client", clientSecret: "s3cret" } } })).json;
    assert.equal(saved.reach.ok, true); assert.equal(saved.providers.oidc.hasSecret, true); assert.equal(saved.providers.oidc.redirectUri, `${base}/api/auth/sso/oidc/callback`);
    assert.ok(!JSON.stringify(saved).includes("s3cret"), "the secret never goes back to the browser");
    assert.deepEqual((await call("/api/auth/state")).json.providers, [{ id: "oidc", label: "Home login" }]);
    const ssoTrip = async (person, { mode = "signin", cookie, post = false, invite } = {}) => {
      const s = await call(`/api/auth/sso/oidc/start?mode=${mode}${invite ? `&invite=${invite}` : ""}`, { cookie }); assert.equal(s.status, 302); assert.ok(s.location.startsWith(`http://127.0.0.1:${idpPort}/authorize?`), s.location);
      const a = new URL(s.location); assert.equal(a.searchParams.get("redirect_uri"), `${base}/api/auth/sso/oidc/callback`); assert.equal(a.searchParams.get("code_challenge_method"), "S256");
      const back = idp.approve(s.location, person);
      return post ? call("/api/auth/sso/oidc/callback", { form: back, headers: { Origin: `http://127.0.0.1:${idpPort}`, "Sec-Fetch-Site": "cross-site" } }) : call(`/api/auth/sso/oidc/callback?code=${back.code}&state=${back.state}`);
    };
    // sign-up with approval mode → waits for approval
    const anu = { sub: "u-anu", email: "anu@example.com", name: "Anu K" };
    let r = await ssoTrip(anu, { mode: "signup" }); assert.equal(r.location, "/login?pending=1");
    const anuId = (await call("/api/auth/signup-settings", { cookie: owner })).json.pending.find(u => u.username === "anu").id;
    await call(`/api/auth/users/${anuId}/approve`, { cookie: owner, body: {} });
    // signed in, as a form POST from the provider's site (how Apple returns)
    r = await ssoTrip(anu, { post: true }); assert.equal(r.status, 302, JSON.stringify(r)); assert.equal(r.location, "/"); assert.ok(r.cookie.startsWith("ew_session="));
    const anuMe = (await call("/api/auth/me", { cookie: r.cookie })).json; assert.equal(anuMe.user.username, "anu"); assert.equal(anuMe.user.hasPassword, false); assert.deepEqual(anuMe.user.identities.map(i => i.email), ["anu@example.com"]);
    // a replayed callback (state used) is refused
    const s2 = await call("/api/auth/sso/oidc/start"), back2 = idp.approve(s2.location, anu);
    assert.equal((await call(`/api/auth/sso/oidc/callback?code=${back2.code}&state=${back2.state}`)).status, 302);
    assert.match(decodeURIComponent((await call(`/api/auth/sso/oidc/callback?code=${back2.code}&state=${back2.state}`)).location), /stale/);
    // closed sign-up: a stranger's login is refused, nothing created
    await call("/api/auth/signup-settings", { cookie: owner, body: { mode: "off" } });
    r = await ssoTrip({ sub: "u-x", email: "x@example.com", name: "X" }); assert.match(decodeURIComponent(r.location), /^\/login\?sso_error=No account here is linked/);
    // linking to an existing password account, then signing in with it
    const priyaLink = await ssoTrip({ sub: "u-priya", email: "priya@example.com", name: "Priya" }, { mode: "link", cookie: pr.cookie });
    assert.equal(priyaLink.location, "/?sso=linked&provider=oidc");
    r = await ssoTrip({ sub: "u-priya", email: "priya@example.com", name: "Priya" }); assert.equal(r.location, "/");
    assert.equal((await call("/api/auth/me", { cookie: r.cookie })).json.user.username, "priya");
    // the same login can't be linked to a second account
    assert.match(decodeURIComponent((await ssoTrip({ sub: "u-priya" }, { mode: "link", cookie: owner })).location), /already linked to another account/);
    // two-step on → SSO stops at a code step
    const setup = (await call("/api/auth/2fa/setup", { cookie: r.cookie, body: {} })).json;
    assert.equal((await call("/api/auth/2fa/enable", { cookie: r.cookie, body: { code: totp(setup.secret) } })).status, 200);
    r = await ssoTrip({ sub: "u-priya", email: "priya@example.com" }); assert.match(r.location, /^\/login\?ticket=.+&via=Home%20login$/); assert.equal(r.cookie, "");
    const ticket = new URL(r.location, base).searchParams.get("ticket");
    assert.equal((await call("/api/auth/sso/code", { body: { ticket, code: "000000" } })).status, 401);
    await new Promise(res => setTimeout(res, 31000 - (Date.now() % 30000))); // a fresh 30-second window (the enable code can't be reused)
    const done = await call("/api/auth/sso/code", { body: { ticket, code: totp(setup.secret) } }); assert.equal(done.status, 200, JSON.stringify(done.json)); assert.ok(done.cookie.startsWith("ew_session="));
    // an SSO-only account can't remove its only way in; it can set a password
    assert.match((await call("/api/auth/methods/unlink", { cookie: (await ssoTrip(anu)).cookie, body: { provider: "oidc" } })).json.message, /Set a password first/);

    // ---- everyone must use two-step: the owner first, then members are held at the door
    assert.match((await call("/api/auth/signup-settings", { cookie: owner, body: { require2fa: true } })).json.message, /your own account first/);
    const os2 = (await call("/api/auth/2fa/setup", { cookie: owner, body: {} })).json; await call("/api/auth/2fa/enable", { cookie: owner, body: { code: totp(os2.secret) } });
    assert.equal((await call("/api/auth/signup-settings", { cookie: owner, body: { require2fa: true } })).json.require2fa, true);
    const ravi = (await call("/api/auth/login", { body: { username: "ravi", password: "ravi-pass-phrase" } })).cookie;
    const held = await call("/api/buckets", { cookie: ravi }); assert.equal(held.status, 403); assert.equal(held.json.need2fa, true);
    assert.equal((await call("/api/auth/me", { cookie: ravi })).json.need2fa, true);
    assert.equal((await call("/api/buckets", { cookie: owner })).status, 200);
    // the sign-in page and its script are public; the app tour video is for signed-in people only
    assert.equal((await call("/login.js")).status, 200);
    assert.equal((await call("/tour/equity-watchlist-tour.mp4")).status, 302, "not public");
    const part = await fetch(`${base}/tour/equity-watchlist-tour.mp4`, { headers: { Cookie: owner, Range: "bytes=0-99" } });
    assert.equal(part.status, 206); assert.equal(part.headers.get("accept-ranges"), "bytes"); assert.match(part.headers.get("content-range"), /^bytes 0-99\/\d+$/); assert.equal((await part.arrayBuffer()).byteLength, 100);
    const tail = await fetch(`${base}/tour/equity-watchlist-tour.mp4`, { headers: { Cookie: owner, Range: "bytes=-10" } }); assert.equal(tail.status, 206); assert.equal((await tail.arrayBuffer()).byteLength, 10);
    assert.equal((await fetch(`${base}/tour/equity-watchlist-tour.mp4`, { headers: { Cookie: owner, Range: "bytes=999999999-" } })).status, 416);
  } finally { child.kill(); idp.server.close(); await fs.rm(dataDir, { recursive: true, force: true }); }
});
