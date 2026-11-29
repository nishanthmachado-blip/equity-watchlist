// Accounts and sessions. Every page and API call needs a signed-in user; each user's data lives in its own folder
// (data/users/<id>/), so holdings, watchlists and broker logins are never visible to anyone else.
//
// - The first account (the owner) is created with a one-time setup code printed in the server log and saved to
//   data/auth/setup-code.txt. After that the owner decides who else gets in (signup.json): accounts the owner adds
//   (sign-up off, the default), invite links, open sign-up that waits for the owner's approval, or open sign-up.
// - Sign-up and sign-in with a password, or with Google / Apple / Microsoft / any OpenID Connect provider (sso.mjs).
//   A linked identity is { provider, sub }; it is never matched to an account by e-mail address alone.
// - Passwords: scrypt with a per-user random salt. Sessions: 256-bit random token in an HttpOnly, SameSite=Lax cookie;
//   only a SHA-256 of the token is stored on disk, so a copy of the data folder cannot be used to sign in.
// - Repeated wrong passwords lock that username (and the caller's address) out for 15 minutes.
import crypto from "node:crypto";
import { dfs as fs } from "./storage.mjs";
import { dfsSync as fsSync } from "./storage.mjs";
import path from "node:path";
import { sealText, openText } from "./secrets.mjs";

export const COOKIE = "ew_session";
const SESSION_DAYS = Number(process.env.SESSION_DAYS || 30);
const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 };
export const USERNAME_RE = /^[a-z0-9][a-z0-9._-]{2,31}$/;

const scrypt = (pw, salt) => new Promise((ok, no) => crypto.scrypt(pw, salt, SCRYPT.keylen, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p, maxmem: 64 * 1024 * 1024 }, (e, k) => e ? no(e) : ok(k)));
export async function hashPassword(pw) { const salt = crypto.randomBytes(16); return { salt: salt.toString("base64"), hash: (await scrypt(pw, salt)).toString("base64") }; }
export async function verifyPassword(pw, rec) {
  if (!rec?.salt || !rec?.hash) return false;
  const want = Buffer.from(rec.hash, "base64"), got = await scrypt(String(pw), Buffer.from(rec.salt, "base64"));
  return want.length === got.length && crypto.timingSafeEqual(want, got);
}
export function checkPassword(pw) {
  pw = String(pw || "");
  if (pw.length < 10) return "Use at least 10 characters.";
  if (pw.length > 200) return "That password is too long.";
  if (/^(.)\1+$/.test(pw) || /^(password|1234567890|qwertyuiop)/i.test(pw)) return "That password is too easy to guess.";
  return null;
}
const sha = s => crypto.createHash("sha256").update(s).digest("hex");
// ---- Two-step sign-in (TOTP, RFC 6238: the 6-digit code of Google Authenticator, Microsoft Authenticator, Authy…) ----
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export function base32Encode(buf) { let bits = 0, value = 0, out = ""; for (const b of buf) { value = (value << 8) | b; bits += 8; while (bits >= 5) { out += B32[(value >>> (bits - 5)) & 31]; bits -= 5; } } if (bits) out += B32[(value << (5 - bits)) & 31]; return out; }
function b32decode(s) { let bits = 0, value = 0; const out = []; for (const ch of String(s).toUpperCase().replace(/[\s=-]/g, "")) { const i = B32.indexOf(ch); if (i < 0) return null; value = (value << 5) | i; bits += 5; if (bits >= 8) { out.push((value >>> (bits - 8)) & 0xff); bits -= 8; } } return Buffer.from(out); }
export function totpCode(secret, step) { const c = Buffer.alloc(8); c.writeBigUInt64BE(BigInt(step)); const h = crypto.createHmac("sha1", b32decode(secret)).update(c).digest(), o = h[h.length - 1] & 15; return String((h.readUInt32BE(o) & 0x7fffffff) % 1e6).padStart(6, "0"); }
// The time step a code matches (this one, or one either side for clock drift), or null
export function totpMatch(secret, code, time = Date.now()) {
  const c = String(code || "").replace(/\s/g, ""); if (!/^\d{6}$/.test(c)) return null;
  const now = Math.floor(time / 30000);
  for (const d of [0, -1, 1]) { const a = Buffer.from(totpCode(secret, now + d)), b = Buffer.from(c); if (crypto.timingSafeEqual(a, b)) return now + d; }
  return null;
}
const recoveryCodes = () => Array.from({ length: 8 }, () => crypto.randomBytes(5).toString("hex").replace(/(.{5})/, "$1-"));
const normCode = c => String(c || "").toLowerCase().replace(/[^a-f0-9]/g, "");
export function parseCookies(header = "") {
  const out = {};
  for (const part of String(header).split(";")) { const i = part.indexOf("="); if (i > 0) { const k = part.slice(0, i).trim(); if (!(k in out)) out[k] = decodeURIComponent(part.slice(i + 1).trim()); } }
  return out;
}
// "Chrome on Android", "Safari on iPhone"… from a User-Agent string (good enough to recognise your own devices).
export function deviceOf(ua = "") {
  ua = String(ua);
  const os = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac OS X|Macintosh/.test(ua) ? "Mac" : /CrOS/.test(ua) ? "ChromeOS" : /Linux/.test(ua) ? "Linux" : null;
  const br = /Edg\//.test(ua) ? "Edge" : /OPR\/|Opera/.test(ua) ? "Opera" : /SamsungBrowser/.test(ua) ? "Samsung Internet" : /Firefox\//.test(ua) ? "Firefox" : /CriOS|Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : /curl|wget|python|node|okhttp|Go-http/i.test(ua) ? "Script / tool" : null;
  return br && os ? `${br} on ${os}` : br || os || "Unknown device";
}
export const publicUser = u => u && { id: u.id, username: u.username, name: u.name || u.username, role: u.role, createdAt: u.createdAt, disabled: !!u.disabled, lastLoginAt: u.lastLoginAt || null, twoStep: !!u.mfa?.on,
  pending: !!u.pending, hasPassword: !!u.hash, identities: (u.identities || []).map(i => ({ provider: i.provider, email: i.email || null, linkedAt: i.linkedAt || null })), signedUpVia: u.signedUpVia || null };
export const SIGNUP_MODES = ["off", "invite", "approval", "open"];

// Sliding-window limiter: `limit` failures per `windowMs` per key, then locked until the window passes.
export function createLimiter({ limit = 5, windowMs = 15 * 60e3, now = () => Date.now() } = {}) {
  const hits = new Map();
  const live = key => (hits.get(key) || []).filter(t => now() - t < windowMs);
  return {
    blocked(key) { const h = live(key); hits.set(key, h); return h.length >= limit ? Math.ceil((h[0] + windowMs - now()) / 1000) : 0; },
    fail(key) { const h = live(key); h.push(now()); hits.set(key, h); },
    clear(key) { hits.delete(key); }
  };
}

export function createAuth({ dir, now = () => Date.now(), log = console.log, setupCode = process.env.SETUP_CODE } = {}) {
  const signupFile = path.join(dir, "signup.json");
  let signup = null; const loadSignup = () => (signup ||= (() => { try { return JSON.parse(fsSync.readFileSync(signupFile, "utf8")); } catch { return {}; } })());
  const saveSignup = async () => { await fs.mkdir(dir, { recursive: true, mode: 0o700 }); const tmp = `${signupFile}.${process.pid}.tmp`; await fs.writeFile(tmp, JSON.stringify(signup, null, 2), { mode: 0o600 }); await fs.rename(tmp, signupFile); };
  const tickets = new Map(); // second step after a single sign-on: ticket hash → { uid, at, meta }
  const usersFile = path.join(dir, "users.json"), sessionsFile = path.join(dir, "sessions.json"), codeFile = path.join(dir, "setup-code.txt"), eventsFile = path.join(dir, "events.json");
  let users = null, sessions = null, events = null, writing = Promise.resolve(), lastTouchSave = 0;
  const read = (f, d) => { try { return JSON.parse(fsSync.readFileSync(f, "utf8")); } catch { return d; } };
  const load = () => { if (!users) users = read(usersFile, []); if (!sessions) sessions = read(sessionsFile, {}); if (!events) events = read(eventsFile, {}); };
  const persist = () => {
    const snap = [JSON.stringify(users, null, 2), JSON.stringify(sessions, null, 2), JSON.stringify(events || {})];
    writing = writing.then(async () => {
      await fs.mkdir(dir, { recursive: true, mode: 0o700 });
      for (const [f, body] of [[usersFile, snap[0]], [sessionsFile, snap[1]], [eventsFile, snap[2]]]) { const tmp = `${f}.${process.pid}.tmp`; await fs.writeFile(tmp, body, { mode: 0o600 }); await fs.rename(tmp, f); }
    });
    return writing;
  };
  const byUser = createLimiter({ now }), byAddr = createLimiter({ limit: 20, now });

  function needsSetup() { load(); return !users.some(u => u.role === "owner"); }
  // The one-time code that lets whoever can read the server log (or the data folder) create the owner account.
  function ensureSetupCode() {
    if (!needsSetup()) { fsSync.rmSync(codeFile, { force: true }); return null; }
    let code = setupCode || (() => { try { return fsSync.readFileSync(codeFile, "utf8").trim(); } catch { return ""; } })();
    if (!code) { code = crypto.randomBytes(9).toString("base64url"); fsSync.mkdirSync(dir, { recursive: true, mode: 0o700 }); fsSync.writeFileSync(codeFile, code, { mode: 0o600 }); }
    return code;
  }
  function codeMatches(given) {
    const want = setupCode || (() => { try { return fsSync.readFileSync(codeFile, "utf8").trim(); } catch { return ""; } })();
    if (!want) return false;
    const a = Buffer.from(sha(String(given || "").trim())), b = Buffer.from(sha(want));
    return crypto.timingSafeEqual(a, b);
  }
  async function newUser({ username, password, name, role, identity = null, extra = {} }) {
    load();
    username = String(username || "").trim().toLowerCase();
    if (!USERNAME_RE.test(username)) throw Object.assign(new Error("Username: 3–32 characters, letters, numbers, dot, dash or underscore."), { status: 400 });
    if (users.some(u => u.username === username)) throw Object.assign(new Error("That username is taken."), { status: 409 });
    if (!identity) { const weak = checkPassword(password); if (weak) throw Object.assign(new Error(weak), { status: 400 }); }
    const u = { id: crypto.randomBytes(8).toString("hex"), username, name: String(name || "").trim().slice(0, 60) || username, role, createdAt: new Date(now()).toISOString(),
      ...(identity ? { identities: [{ ...identity, linkedAt: new Date(now()).toISOString() }] } : await hashPassword(password)), ...extra };
    users.push(u); await persist(); return u;
  }
  // A free username from an e-mail address or a name (for single sign-on sign-ups)
  function freeUsername(seed) {
    let base = String(seed || "user").toLowerCase().split("@")[0].normalize("NFKD").replace(/[^a-z0-9._-]+/g, "").replace(/^[._-]+/, "").slice(0, 24);
    if (base.length < 3) base = `${base || "user"}${crypto.randomBytes(2).toString("hex")}`;
    let name = base, i = 2; while (users.some(u => u.username === name)) name = `${base}${i++}`;
    return name;
  }
  // Who may create their own account: the owner's sign-up mode, or a valid invite link
  function inviteFor(token) {
    if (!token) return null; const sg = loadSignup(), h = sha(String(token));
    const inv = (sg.invites || []).find(x => x.hash === h);
    if (!inv || inv.revoked || (inv.expiresAt && inv.expiresAt < now()) || (inv.maxUses && (inv.used || 0) >= inv.maxUses)) return null;
    return inv;
  }
  function signupAllowed(invite) {
    const mode = loadSignup().mode || "off", inv = inviteFor(invite);
    if (inv) return { ok: true, inv, pending: false };
    if (mode === "open") return { ok: true, pending: false };
    if (mode === "approval") return { ok: true, pending: true };
    return { ok: false, mode };
  }
  const closedMsg = mode => mode === "invite" ? "Sign-up needs an invite link from the app owner." : "This app is invite-only: ask the owner for an account or an invite link.";
  const useInvite = async inv => { if (!inv) return; inv.used = (inv.used || 0) + 1; inv.lastUsedAt = now(); await saveSignup(); };
  const newcomer = () => ({ onboarding: { ask2fa: true, tour: true } });
  // Sign-in history per user: successes and failed passwords, newest first, last 60 kept.
  function logEvent(uid, kind, meta = {}) {
    load(); const list = events[uid] || [];
    list.unshift({ at: now(), kind, ip: meta.addr || null, device: deviceOf(meta.ua), place: meta.place || null });
    events[uid] = list.slice(0, 60);
  }
  // A current authenticator code (not reused) or an unused recovery code
  function checkSecondStep(u, code) {
    let secret; try { secret = openText(u.mfa.sealed); } catch { return false; }
    const step = totpMatch(secret, code, now());
    if (step !== null && step > (u.mfa.lastStep ?? -1)) { u.mfa.lastStep = step; return true; }
    const h = sha(normCode(code)), i = normCode(code).length === 10 ? (u.mfa.recovery || []).indexOf(h) : -1;
    if (i >= 0) { u.mfa.recovery.splice(i, 1); return true; }
    return false;
  }
  // Second step for a single sign-on into an account with two-step sign-in: a 5-minute one-time ticket
  function issueTicket(u, meta) { const t = crypto.randomBytes(24).toString("base64url"); for (const [k, v] of tickets) if (now() - v.at > 5 * 60e3) tickets.delete(k); tickets.set(sha(t), { uid: u.id, at: now(), meta }); return t; }
  async function startSession(u, meta = {}) {
    const token = crypto.randomBytes(32).toString("base64url");
    sessions[sha(token)] = { uid: u.id, pid: crypto.randomBytes(6).toString("hex"), createdAt: now(), lastSeen: now(), expiresAt: now() + SESSION_DAYS * 864e5, ua: String(meta.ua || "").slice(0, 200), ip: meta.addr || null, place: meta.place || null, how: meta.how || "password" };
    logEvent(u.id, meta.how === "setup" || meta.how === "signup" ? "account created" : meta.how === "password-change" ? "password changed" : meta.how?.startsWith("sso:") ? `signed in with ${meta.how.slice(4)}` : "signed in", meta);
    u.lastLoginAt = new Date(now()).toISOString();
    for (const [k, s] of Object.entries(sessions)) if (s.expiresAt < now()) delete sessions[k];
    await persist(); return token;
  }
  return {
    dir, SESSION_DAYS, needsSetup, ensureSetupCode,
    listUsers() { load(); return users.filter(u => !u.disabled); },
    allUsers() { load(); return users.map(publicUser); },
    owner() { load(); return users.find(u => u.role === "owner") || null; },
    async setup({ code, username, password, name }, meta) {
      if (!needsSetup()) throw Object.assign(new Error("This app already has an owner. Sign in instead."), { status: 409 });
      const wait = byAddr.blocked(`setup:${meta?.addr}`); if (wait) throw Object.assign(new Error(`Too many attempts. Try again in ${Math.ceil(wait / 60)} min.`), { status: 429 });
      if (!codeMatches(code)) { byAddr.fail(`setup:${meta?.addr}`); throw Object.assign(new Error("That setup code is not right. It is printed in the server log and saved in data/auth/setup-code.txt."), { status: 403 }); }
      const u = await newUser({ username, password, name, role: "owner" });
      fsSync.rmSync(codeFile, { force: true });
      return { user: u, token: await startSession(u, { ...meta, how: "setup" }) };
    },
    async login({ username, password, code: secondStep = "" }, meta = {}) {
      load();
      const name = String(username || "").trim().toLowerCase(), uKey = `u:${name}`, aKey = `a:${meta.addr}`;
      const wait = Math.max(byUser.blocked(uKey), byAddr.blocked(aKey));
      if (wait) throw Object.assign(new Error(`Too many wrong attempts. Try again in ${Math.ceil(wait / 60)} min.`), { status: 429 });
      const u = users.find(x => x.username === name && !x.disabled && !x.pending);
      // Always run scrypt so a missing username takes as long as a wrong password.
      const ok = await verifyPassword(password, u || { salt: "AAAAAAAAAAAAAAAAAAAAAA==", hash: "A".repeat(88) });
      if (!u || !ok) {
        byUser.fail(uKey); byAddr.fail(aKey); if (u) { logEvent(u.id, "wrong password", meta); await persist(); }
        const waiting = users.find(x => x.username === name && x.pending);
        if (waiting && (await verifyPassword(password, waiting))) throw Object.assign(new Error("Your account is waiting for the owner's approval. You can sign in once it is approved."), { status: 403, pending: true });
        throw Object.assign(new Error("Wrong username or password."), { status: 401 });
      }
      if (u.mfa?.on) {
        const code = String(secondStep ?? "").trim();
        if (!code) throw Object.assign(new Error("Enter the 6-digit code from your authenticator app."), { status: 401, needCode: true });
        if (!checkSecondStep(u, code)) {
          byUser.fail(uKey); byAddr.fail(aKey); logEvent(u.id, "wrong sign-in code", meta); await persist();
          throw Object.assign(new Error("That code is not right (or was already used). Use the current code from your authenticator app, or one of your recovery codes."), { status: 401, needCode: true });
        }
      }
      byUser.clear(uKey);
      return { user: u, token: await startSession(u, meta) };
    },
    // Two-step sign-in: setup (returns the secret to add to an authenticator app), enable (with a first code: returns
    // one-time recovery codes), disable (password + a code). The secret is stored encrypted.
    mfaStatus(u) { return { on: !!u.mfa?.on, since: u.mfa?.since || null, recoveryLeft: (u.mfa?.recovery || []).length, pending: !!u.mfaPending, required: !!loadSignup().require2fa, hasPassword: !!u.hash }; },
    async mfaSetup(u) {
      load(); if (u.mfa?.on) throw Object.assign(new Error("Two-step sign-in is already on. Turn it off first to set up a new phone."), { status: 400 });
      const secret = base32Encode(crypto.randomBytes(20));
      u.mfaPending = { sealed: sealText(secret), at: now() }; await persist();
      const label = encodeURIComponent(`Equity Watchlist:${u.username}`);
      return { secret: secret.replace(/(.{4})/g, "$1 ").trim(), uri: `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent("Equity Watchlist")}&algorithm=SHA1&digits=6&period=30` };
    },
    async mfaEnable(u, code, meta = {}) {
      load(); const p = u.mfaPending; if (!p || now() - p.at > 30 * 60e3) throw Object.assign(new Error("Start the setup again (it expires after 30 minutes)."), { status: 400 });
      const secret = openText(p.sealed), step = totpMatch(secret, code, now());
      if (step === null) throw Object.assign(new Error("That code doesn't match. Check the phone's time is automatic and type the current code."), { status: 400 });
      const codes = recoveryCodes();
      u.mfa = { on: true, sealed: p.sealed, since: new Date(now()).toISOString(), lastStep: step, recovery: codes.map(c => sha(normCode(c))) };
      delete u.mfaPending; logEvent(u.id, "two-step sign-in turned on", meta); await persist();
      return { recoveryCodes: codes };
    },
    async mfaDisable(u, { password, code }, meta = {}) {
      load(); if (!u.mfa?.on) return;
      if (loadSignup().require2fa && u.role !== "owner") throw Object.assign(new Error("The app owner requires two-step sign-in for every account."), { status: 403 });
      if (u.hash && !(await verifyPassword(password, u))) throw Object.assign(new Error("Password is not right."), { status: 403 });
      if (!checkSecondStep(u, code)) throw Object.assign(new Error("Code is not right."), { status: 403 });
      delete u.mfa; delete u.mfaPending; logEvent(u.id, "two-step sign-in turned off", meta); await persist();
    },
    // The owner can switch it off for someone who lost their phone and recovery codes (shows in their sign-in history)
    async mfaReset(id, by) {
      load(); const u = users.find(x => x.id === id); if (!u) throw Object.assign(new Error("No such user."), { status: 404 });
      delete u.mfa; delete u.mfaPending; logEvent(u.id, `two-step sign-in reset by ${by}`, {}); await persist();
    },
    // A fresh session after a password change (the user has just proved who they are)
    async newSession(u, meta = {}) { load(); return startSession(u, { ...meta, how: "password-change" }); },
    // Returns the signed-in user for a cookie header, or null. Refreshes nothing on disk (cheap on every request).
    // The session behind a cookie, with its owner; also records "last active" (saved at most every 5 minutes).
    sessionFor(cookieHeader, meta = {}) {
      load();
      const token = parseCookies(cookieHeader)[COOKIE]; if (!token || token.length > 100) return null;
      const key = sha(token), s = sessions[key]; if (!s || s.expiresAt < now()) return null;
      const u = users.find(x => x.id === s.uid); if (!u || u.disabled) return null;
      if (now() - (s.lastSeen || 0) > 60e3) { s.lastSeen = now(); if (meta.addr) s.lastIp = meta.addr; if (now() - lastTouchSave > 5 * 60e3) { lastTouchSave = now(); persist(); } }
      return { user: u, key, session: s };
    },
    activity(u, currentKey) {
      load();
      const list = Object.entries(sessions).filter(([, s]) => s.uid === u.id && s.expiresAt >= now())
        .map(([k, s]) => ({ id: s.pid || k.slice(0, 12), current: k === currentKey, device: deviceOf(s.ua), ip: s.lastIp || s.ip, place: s.place, signedInAt: s.createdAt, lastSeen: s.lastSeen || s.createdAt, expiresAt: s.expiresAt }))
        .sort((a, b) => (b.current - a.current) || b.lastSeen - a.lastSeen);
      return { sessions: list, events: (events[u.id] || []).slice(0, 30) };
    },
    // Sign out one other device (by its public id) or every device except this one.
    async revoke(u, currentKey, { id = null, others = false } = {}) {
      load(); let n = 0;
      for (const [k, s] of Object.entries(sessions)) {
        if (s.uid !== u.id || k === currentKey) continue;
        if (others || (s.pid || k.slice(0, 12)) === id) { delete sessions[k]; n++; }
      }
      if (n) { logEvent(u.id, others ? `signed out ${n} other device${n === 1 ? "" : "s"}` : "signed out a device", {}); await persist(); }
      return n;
    },
    userFor(cookieHeader) {
      load();
      const token = parseCookies(cookieHeader)[COOKIE]; if (!token || token.length > 100) return null;
      const s = sessions[sha(token)]; if (!s || s.expiresAt < now()) return null;
      const u = users.find(x => x.id === s.uid); return u && !u.disabled ? u : null;
    },
    async logout(cookieHeader) { load(); const t = parseCookies(cookieHeader)[COOKIE]; if (t && sessions[sha(t)]) { delete sessions[sha(t)]; await persist(); } },
    async createUser(input) { return newUser({ ...input, role: "member" }); },
    async changePassword(u, { current, next }) {
      if (u.hash && !(await verifyPassword(current, u))) throw Object.assign(new Error("Current password is not right."), { status: 403 });
      const weak = checkPassword(next); if (weak) throw Object.assign(new Error(weak), { status: 400 });
      Object.assign(u, await hashPassword(next));
      for (const [k, s] of Object.entries(sessions)) if (s.uid === u.id) delete sessions[k]; // sign out everywhere
      await persist();
    },
    async resetPassword(id, next) {
      load(); const u = users.find(x => x.id === id); if (!u) throw Object.assign(new Error("No such user."), { status: 404 });
      const weak = checkPassword(next); if (weak) throw Object.assign(new Error(weak), { status: 400 });
      Object.assign(u, await hashPassword(next));
      for (const [k, s] of Object.entries(sessions)) if (s.uid === u.id) delete sessions[k];
      await persist();
    },
    async setDisabled(id, disabled) {
      load(); const u = users.find(x => x.id === id); if (!u) throw Object.assign(new Error("No such user."), { status: 404 });
      if (u.role === "owner") throw Object.assign(new Error("The owner account cannot be disabled."), { status: 400 });
      u.disabled = !!disabled; if (disabled) for (const [k, s] of Object.entries(sessions)) if (s.uid === id) delete sessions[k];
      await persist();
    },
    // ---- sign-up (owner settings, invites, approvals) ----
    signupSettings() { const sg = loadSignup(); return { mode: SIGNUP_MODES.includes(sg.mode) ? sg.mode : "off", require2fa: !!sg.require2fa, sso: sg.sso || {} }; },
    async saveSignupSettings({ mode, require2fa, sso }) {
      const sg = loadSignup();
      if (mode !== undefined) { if (!SIGNUP_MODES.includes(mode)) throw Object.assign(new Error("Unknown sign-up mode."), { status: 400 }); sg.mode = mode; }
      if (require2fa !== undefined) sg.require2fa = !!require2fa;
      if (sso !== undefined) sg.sso = sso;
      await saveSignup(); return this.signupSettings();
    },
    invites() { return (loadSignup().invites || []).filter(i => !i.revoked && !(i.expiresAt && i.expiresAt < now()) && !(i.maxUses && (i.used || 0) >= i.maxUses)).map(({ hash, ...i }) => i); },
    async createInvite({ note = "", days = 7, maxUses = 1 } = {}, by) {
      const sg = loadSignup(), token = crypto.randomBytes(18).toString("base64url"), d = Math.min(90, Math.max(1, Number(days) || 7)), m = Math.min(50, Math.max(0, Number(maxUses) || 0));
      const inv = { id: crypto.randomBytes(5).toString("hex"), hash: sha(token), note: String(note || "").trim().slice(0, 60), createdAt: now(), createdBy: by || null, expiresAt: now() + d * 864e5, maxUses: m || null, used: 0 };
      sg.invites = [...(sg.invites || []).filter(i => !i.revoked && !(i.expiresAt && i.expiresAt < now() - 30 * 864e5)), inv].slice(-50); await saveSignup();
      const { hash, ...pub } = inv; return { ...pub, token };
    },
    async revokeInvite(id) { const sg = loadSignup(), inv = (sg.invites || []).find(i => i.id === id); if (inv) { inv.revoked = true; await saveSignup(); } return this.invites(); },
    // What the sign-in page may show before anyone is signed in
    signupState(invite) { const mode = this.signupSettings().mode, inv = inviteFor(invite); return { mode, canSignUp: !!inv || mode === "open" || mode === "approval", needsApproval: !inv && mode === "approval", invite: inv ? { valid: true, note: inv.note || null } : invite ? { valid: false } : null }; },
    async signUp({ username, password, name, invite }, meta = {}) {
      load(); const wait = byAddr.blocked(`signup:${meta.addr}`); if (wait) throw Object.assign(new Error(`Too many attempts. Try again in ${Math.ceil(wait / 60)} min.`), { status: 429 });
      const ok = signupAllowed(invite); if (!ok.ok) { byAddr.fail(`signup:${meta.addr}`); throw Object.assign(new Error(invite ? "That invite link has expired or was already used. Ask the owner for a new one." : closedMsg(ok.mode)), { status: 403 }); }
      byAddr.fail(`signup:${meta.addr}`); // every sign-up counts towards the per-address limit (20 / 15 min)
      const u = await newUser({ username, password, name, role: "member", extra: { ...newcomer(), signedUpVia: ok.inv ? "invite" : "password", ...(ok.pending ? { pending: true } : {}) } });
      await useInvite(ok.inv); logEvent(u.id, ok.pending ? "signed up (waiting for approval)" : "signed up", meta); await persist();
      if (ok.pending) return { user: u, pending: true };
      return { user: u, token: await startSession(u, { ...meta, how: "signup" }) };
    },
    async approve(id) { load(); const u = users.find(x => x.id === id); if (!u) throw Object.assign(new Error("No such user."), { status: 404 }); delete u.pending; logEvent(u.id, "approved by the owner", {}); await persist(); return u; },
    // ---- single sign-on ----
    // ident: verified { provider, sub, email, emailVerified, name }. mode: "signin" | "signup" | "link" (linkUid).
    // → { user, token } | { ticket } (two-step needed) | { pending: true } (waiting for approval)
    async ssoSignIn(ident, { mode = "signin", invite = null, linkUid = null } = {}, meta = {}) {
      load(); const label = ident.label || ident.provider;
      const owner = users.find(u => (u.identities || []).some(i => i.provider === ident.provider && i.sub === ident.sub));
      if (mode === "link") {
        const me = users.find(u => u.id === linkUid && !u.disabled); if (!me) throw Object.assign(new Error("Sign in to the app first, then link the login."), { status: 401 });
        if (owner && owner.id !== me.id) throw Object.assign(new Error(`That ${label} login is already linked to another account here.`), { status: 409 });
        if (!owner) { me.identities = [...(me.identities || []).filter(i => i.provider !== ident.provider), { provider: ident.provider, sub: ident.sub, email: ident.email || null, linkedAt: new Date(now()).toISOString() }]; logEvent(me.id, `linked ${label} sign-in`, meta); await persist(); }
        return { user: me, linked: true };
      }
      if (owner) {
        if (owner.disabled) throw Object.assign(new Error("This account is turned off. Ask the app owner."), { status: 403 });
        if (owner.pending) return { user: owner, pending: true };
        const id = owner.identities.find(i => i.provider === ident.provider && i.sub === ident.sub); if (ident.email && id) id.email = ident.email;
        if (owner.mfa?.on) return { user: owner, ticket: issueTicket(owner, { ...meta, how: `sso:${label}` }) };
        return { user: owner, token: await startSession(owner, { ...meta, how: `sso:${label}` }) };
      }
      // no account yet for this login
      const ok = signupAllowed(invite);
      if (!ok.ok) throw Object.assign(new Error(mode === "signup" ? closedMsg(ok.mode) : `No account here is linked to this ${label} login. ${ok.mode === "off" ? "Ask the owner to add you, then link it from Your account → Sign-in methods." : "Use Create account (with an invite link) first."}`), { status: 403 });
      if (ident.email && !ident.emailVerified) throw Object.assign(new Error(`${label} has not verified this e-mail address, so it can't be used to sign up.`), { status: 403 });
      const u = await newUser({ username: freeUsername(ident.email || ident.name), name: ident.name || (ident.email || "").split("@")[0], role: "member", identity: { provider: ident.provider, sub: ident.sub, email: ident.email || null },
        extra: { ...newcomer(), signedUpVia: ident.provider, ...(ok.pending ? { pending: true } : {}) } });
      await useInvite(ok.inv); logEvent(u.id, ok.pending ? `signed up with ${label} (waiting for approval)` : `signed up with ${label}`, meta); await persist();
      if (ok.pending) return { user: u, pending: true };
      return { user: u, token: await startSession(u, { ...meta, how: "signup" }), created: true };
    },
    async ssoSecondStep(ticket, code, meta = {}) {
      load(); const k = sha(String(ticket || "")), t = tickets.get(k);
      if (!t || now() - t.at > 5 * 60e3) { tickets.delete(k); throw Object.assign(new Error("That sign-in has expired. Start again."), { status: 401 }); }
      const u = users.find(x => x.id === t.uid && !x.disabled); if (!u) throw Object.assign(new Error("No such account."), { status: 401 });
      const wait = byUser.blocked(`u:${u.username}`); if (wait) throw Object.assign(new Error(`Too many wrong attempts. Try again in ${Math.ceil(wait / 60)} min.`), { status: 429 });
      if (!checkSecondStep(u, String(code || "").trim())) { byUser.fail(`u:${u.username}`); logEvent(u.id, "wrong sign-in code", meta); await persist(); throw Object.assign(new Error("That code is not right (or was already used)."), { status: 401, needCode: true }); }
      tickets.delete(k); byUser.clear(`u:${u.username}`);
      return { user: u, token: await startSession(u, { ...t.meta, ...meta, how: t.meta.how }) };
    },
    async unlinkIdentity(u, provider) {
      load(); const left = (u.identities || []).filter(i => i.provider !== provider);
      if (!u.hash && !left.length) throw Object.assign(new Error("Set a password first: otherwise you could not sign in any more."), { status: 400 });
      u.identities = left; logEvent(u.id, `removed ${provider} sign-in`, {}); await persist();
    },
    async onboardingDone(u, step) { load(); if (u.onboarding) { if (step === "2fa") u.onboarding.ask2fa = false; if (step === "tour") u.onboarding.tour = false; if (!u.onboarding.ask2fa && !u.onboarding.tour) delete u.onboarding; await persist(); } return u.onboarding || null; },
    mustSetup2fa(u) { return !!loadSignup().require2fa && !u.mfa?.on; },
    async removeUser(id) {
      load(); const u = users.find(x => x.id === id); if (!u) throw Object.assign(new Error("No such user."), { status: 404 });
      if (u.role === "owner") throw Object.assign(new Error("The owner account cannot be removed."), { status: 400 });
      users = users.filter(x => x.id !== id); for (const [k, s] of Object.entries(sessions)) if (s.uid === id) delete sessions[k];
      await persist(); return u;
    },
    cookie(token, { secure, clear = false } = {}) {
      return `${COOKIE}=${clear ? "" : token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${clear ? 0 : SESSION_DAYS * 86400}${secure ? "; Secure" : ""}`;
    }
  };
}
