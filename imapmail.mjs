// A small IMAP reader (no packages): sign in, search a folder, read headers and whole messages, sign out; plus a MIME
// reader that pulls PDF attachments out of a message. Enough to find CAS e-mails from CAMS / KFintech / MF Central.
// Gmail: imap.gmail.com:993 with an app password (Google Account → Security → 2-Step Verification → App passwords).
// Read-only: the folder is opened with EXAMINE and messages are read with BODY.PEEK, so nothing is marked read,
// moved or deleted.
import tls from "node:tls";
import net from "node:net";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const imapDate = d => { const x = new Date(d); return `${x.getUTCDate()}-${MONTHS[x.getUTCMonth()]}-${x.getUTCFullYear()}`; };
const q = s => `"${String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;

// open → { login, examine, search, headers, fetch, logout, close }. secure: false only for tests (plain TCP).
export async function openImap({ host, port = 993, secure = true, timeoutMs = 30000, servername } = {}) {
  if (!host) throw new Error("Mail server missing (e.g. imap.gmail.com).");
  const sock = await new Promise((res, rej) => {
    const s = secure ? tls.connect({ host, port, servername: servername || host }) : net.connect({ host, port });
    const fail = e => rej(Object.assign(new Error(`Could not reach ${host}:${port}: ${e.message || e}`), { code: "connect" }));
    s.once(secure ? "secureConnect" : "connect", () => { s.off("error", fail); res(s); }); s.once("error", fail);
    s.setTimeout(timeoutMs, () => s.destroy(new Error("timed out")));
  });
  let buf = Buffer.alloc(0), waiter = null, dead = null, n = 0;
  sock.on("data", d => { buf = Buffer.concat([buf, d]); waiter?.(); });
  sock.on("error", e => { dead = e; waiter?.(); }); sock.on("close", () => { dead ||= new Error("connection closed"); waiter?.(); });
  const more = () => new Promise(r => { waiter = () => { waiter = null; r(); }; });
  // one response line with its literals: { text, lits: [Buffer] } (text has the literal sizes in place)
  async function line() {
    let text = "", lits = [];
    for (;;) {
      let i;
      while ((i = buf.indexOf("\r\n")) < 0) { if (dead) throw dead; await more(); }
      const part = buf.subarray(0, i).toString("latin1"); buf = buf.subarray(i + 2); text += part;
      const m = part.match(/\{(\d+)\}$/); if (!m) return { text, lits };
      const len = Number(m[1]); if (len > 60e6) throw new Error("message too large");
      while (buf.length < len) { if (dead) throw dead; await more(); }
      lits.push(Buffer.from(buf.subarray(0, len))); buf = buf.subarray(len); text += "\0";
    }
  }
  async function cmd(c) {
    const tag = `E${++n}`; sock.write(`${tag} ${c}\r\n`); const out = [];
    for (;;) {
      const l = await line();
      if (l.text.startsWith(`${tag} `)) { const ok = /^\S+ OK/i.test(l.text); if (!ok) throw Object.assign(new Error(l.text.slice(tag.length + 1).replace(/^(NO|BAD)\s*/i, "").trim() || "refused"), { code: "imap" }); return out; }
      out.push(l);
    }
  }
  const greet = await line(); if (!/^\* (OK|PREAUTH)/i.test(greet.text)) throw new Error(`Unexpected greeting from ${host}`);
  const api = {
    async login(user, pass) {
      try { await cmd(`LOGIN ${q(user)} ${q(pass)}`); }
      catch (e) { throw Object.assign(new Error(/AUTHENTICATIONFAILED|Invalid credentials|LOGIN failed|authenticat/i.test(e.message) ? "Sign-in refused: check the e-mail address and use an app password (Gmail: Google Account → Security → App passwords), not your normal password." : e.message), { code: "auth" }); }
    },
    // read-only open; → { exists, uidValidity }
    async examine(folder = "INBOX") {
      const r = await cmd(`EXAMINE ${q(folder)}`), t = r.map(x => x.text).join("\n");
      return { exists: Number(t.match(/\* (\d+) EXISTS/i)?.[1] || 0), uidValidity: Number(t.match(/UIDVALIDITY (\d+)/i)?.[1] || 0) };
    },
    async search(criteria) { const r = await cmd(`UID SEARCH ${criteria}`); return r.flatMap(x => (x.text.match(/^\* SEARCH\s*(.*)$/i)?.[1] || "").split(/\s+/).filter(Boolean).map(Number)); },
    // → [{ uid, size, headers: { from, subject, date } }]
    async headers(uids) {
      if (!uids.length) return [];
      const r = await cmd(`UID FETCH ${uids.join(",")} (UID RFC822.SIZE BODY.PEEK[HEADER.FIELDS (FROM SUBJECT DATE MESSAGE-ID)])`);
      return r.filter(x => /FETCH/i.test(x.text)).map(x => ({ uid: Number(x.text.match(/UID (\d+)/i)?.[1]), size: Number(x.text.match(/RFC822\.SIZE (\d+)/i)?.[1] || 0), headers: parseHeaders(x.lits[0]?.toString("latin1") || "") })).filter(x => x.uid);
    },
    async fetch(uid) { const r = await cmd(`UID FETCH ${uid} (UID BODY.PEEK[])`); const hit = r.find(x => /FETCH/i.test(x.text) && x.lits.length); return hit ? hit.lits[0] : null; },
    async logout() { try { await cmd("LOGOUT"); } catch { /* closing anyway */ } sock.destroy(); },
    close() { sock.destroy(); }
  };
  return api;
}

// ---- MIME ----
// RFC 2047 encoded words (=?utf-8?B?…?= / Q) in subjects and file names
export function decodeWords(s = "") {
  return String(s).replace(/\?=\s+=\?/g, "?==?").replace(/=\?([^?]+)\?([BQ])\?([^?]*)\?=/gi, (_, cs, enc, t) => {
    const b = enc.toUpperCase() === "B" ? Buffer.from(t, "base64") : Buffer.from(t.replace(/_/g, " ").replace(/=([0-9A-F]{2})/gi, (m, h) => String.fromCharCode(parseInt(h, 16))), "latin1");
    try { return new TextDecoder(/^utf-?8$/i.test(cs) ? "utf-8" : cs.toLowerCase()).decode(b); } catch { return b.toString("latin1"); }
  });
}
export function parseHeaders(text = "") {
  const out = {}, lines = String(text).replace(/\r\n[ \t]+/g, " ").split(/\r?\n/);
  for (const l of lines) { const m = l.match(/^([\w-]+):\s*(.*)$/); if (m) { const k = m[1].toLowerCase(); if (!(k in out)) out[k] = decodeWords(m[2].trim()); } }
  return out;
}
const param = (h = "", name) => { const m = h.match(new RegExp(`${name}\\*?=\\s*(?:"([^"]*)"|([^;\\s]+))`, "i")); if (!m) return null; let v = m[1] ?? m[2]; const ext = v.match(/^([\w-]+)''(.*)$/); if (ext) { try { v = decodeURIComponent(ext[2]); } catch { /* keep */ } } return decodeWords(v); };
const qp = s => Buffer.from(s.replace(/=\r?\n/g, "").replace(/=([0-9A-F]{2})/gi, (m, h) => String.fromCharCode(parseInt(h, 16))), "latin1");

// raw message (Buffer or string) → { headers, pdfs: [{ filename, data: Buffer }] }
export function mailParts(raw) {
  const str = Buffer.isBuffer(raw) ? raw.toString("latin1") : String(raw), pdfs = [];
  const walk = (part, depth) => {
    if (depth > 8) return;
    const cut = part.search(/\r?\n\r?\n/); const head = cut < 0 ? part : part.slice(0, cut), body = cut < 0 ? "" : part.slice(cut).replace(/^\r?\n\r?\n/, "");
    const h = parseHeaders(head), type = (h["content-type"] || "text/plain").toLowerCase();
    if (type.startsWith("multipart/")) {
      const b = param(h["content-type"], "boundary"); if (!b) return;
      const pieces = body.split(new RegExp(`\\r?\\n?--${b.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:--)?[ \\t]*\\r?\\n?`));
      for (const p of pieces) if (p.trim()) walk(p, depth + 1);
      return;
    }
    if (type.startsWith("message/rfc822")) return walk(body, depth + 1);
    const filename = param(h["content-disposition"], "filename") || param(h["content-type"], "name") || "";
    if (!(type.startsWith("application/pdf") || (/\.pdf$/i.test(filename) && /octet-stream|application\/x-pdf|application\/force-download/.test(type)))) return;
    const enc = (h["content-transfer-encoding"] || "").toLowerCase();
    const data = enc === "base64" ? Buffer.from(body.replace(/[^A-Za-z0-9+/=]/g, ""), "base64") : enc === "quoted-printable" ? qp(body) : Buffer.from(body, "latin1");
    if (data.subarray(0, 5).toString("latin1") === "%PDF-") pdfs.push({ filename: filename || "statement.pdf", data });
  };
  walk(str, 0);
  const cut = str.search(/\r?\n\r?\n/);
  return { headers: parseHeaders(cut < 0 ? str : str.slice(0, cut)), pdfs };
}

// Which e-mails are CAS statements: from CAMS / KFintech / MF Central (or forwarded with that subject), with a PDF
export const CAS_SENDERS = /camsonline|cams\.com|kfintech|karvy|mfcentral|nsdl|cdsl/i;
export const CAS_SUBJECT = /consolidated account statement|\bCAS\b|account statement/i;
export function looksLikeCas({ from = "", subject = "" } = {}) { return CAS_SENDERS.test(from) || CAS_SUBJECT.test(subject); }
export function casSearch(since) { return `SINCE ${imapDate(since)} OR OR OR FROM "camsonline" FROM "kfintech" FROM "mfcentral" SUBJECT "Consolidated Account Statement"`; }
