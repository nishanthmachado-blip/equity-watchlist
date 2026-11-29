import test from "node:test";
import assert from "node:assert/strict";
import net from "node:net";
import http from "node:http";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { openImap, mailParts, decodeWords, parseHeaders, looksLikeCas, casSearch, imapDate } from "../imapmail.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const freePort = () => new Promise(r => { const s = net.createServer().listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => r(p)); }); });
const fixture = f => fs.readFile(path.join(root, "test/fixtures", f));

// a MIME message: text body + a PDF attachment (base64, wrapped at 76)
const mail = ({ from, subject, date = "Sat, 01 Nov 2026 10:00:00 +0530", pdf = null, filename = "CAS.pdf", nested = false }) => {
  const b = "b1_outer", inner = "b2_inner", att = pdf ? `--${nested ? inner : b}\r\nContent-Type: application/octet-stream; name="${filename}"\r\nContent-Disposition: attachment; filename="${filename}"\r\nContent-Transfer-Encoding: base64\r\n\r\n${pdf.toString("base64").replace(/.{76}/g, "$&\r\n")}\r\n` : "";
  const text = `Content-Type: text/plain; charset=utf-8\r\n\r\nDear investor, please find attached.\r\n`;
  const body = nested ? `--${b}\r\nContent-Type: multipart/mixed; boundary="${inner}"\r\n\r\n--${inner}\r\n${text}${att}--${inner}--\r\n--${b}--\r\n` : `--${b}\r\n${text}${att}--${b}--\r\n`;
  return Buffer.from(`From: ${from}\r\nSubject: ${subject}\r\nDate: ${date}\r\nMessage-ID: <${Math.random()}@x>\r\nMIME-Version: 1.0\r\nContent-Type: multipart/mixed;\r\n boundary="${b}"\r\n\r\n${body}`, "latin1");
};

// a small IMAP server (plain TCP): LOGIN, EXAMINE, UID SEARCH (every message), UID FETCH headers / whole message
function fakeImap(messages, { user = "me@gmail.com", pass = "abcdefghijklmnop", uidValidity = 7 } = {}) {
  const seen = { logins: 0, fetched: [], stores: 0 };
  const server = net.createServer(sock => {
    sock.write("* OK IMAP4rev1 ready\r\n"); let buf = "";
    sock.on("data", d => {
      buf += d.toString("latin1"); let i;
      while ((i = buf.indexOf("\r\n")) >= 0) {
        const line = buf.slice(0, i); buf = buf.slice(i + 2); const [tag, ...rest] = line.split(" "), c = rest.join(" ");
        if (/^LOGIN /i.test(c)) { seen.logins++; const [u, p] = [...c.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map(m => m[1]); sock.write(u === user && p === pass ? `${tag} OK LOGIN completed\r\n` : `${tag} NO [AUTHENTICATIONFAILED] Invalid credentials (Failure)\r\n`); }
        else if (/^EXAMINE /i.test(c)) sock.write(`* ${messages.length} EXISTS\r\n* OK [UIDVALIDITY ${uidValidity}] UIDs valid\r\n${tag} OK [READ-ONLY] EXAMINE completed\r\n`);
        else if (/^UID SEARCH /i.test(c)) { seen.search = c; sock.write(`* SEARCH ${messages.map(m => m.uid).join(" ")}\r\n${tag} OK SEARCH completed\r\n`); }
        else if (/^UID FETCH [\d,]+ \(UID RFC822\.SIZE BODY\.PEEK\[HEADER/i.test(c)) {
          for (const u of c.match(/^UID FETCH ([\d,]+)/i)[1].split(",").map(Number)) { const m = messages.find(x => x.uid === u); if (!m) continue; const h = m.raw.toString("latin1").split("\r\n\r\n")[0].split("\r\n").filter(l => /^(From|Subject|Date|Message-ID):/i.test(l)).join("\r\n") + "\r\n\r\n";
            sock.write(`* ${u} FETCH (UID ${u} RFC822.SIZE ${m.raw.length} BODY[HEADER.FIELDS (FROM SUBJECT DATE MESSAGE-ID)] {${Buffer.byteLength(h, "latin1")}}\r\n`); sock.write(Buffer.from(h, "latin1")); sock.write(")\r\n"); }
          sock.write(`${tag} OK FETCH completed\r\n`);
        } else if (/^UID FETCH \d+ \(UID BODY\.PEEK\[\]\)/i.test(c)) { const u = Number(c.match(/^UID FETCH (\d+)/i)[1]), m = messages.find(x => x.uid === u); seen.fetched.push(u); sock.write(`* ${u} FETCH (UID ${u} BODY[] {${m.raw.length}}\r\n`); sock.write(m.raw); sock.write(")\r\n"); sock.write(`${tag} OK FETCH completed\r\n`); }
        else if (/^(STORE|UID STORE|EXPUNGE|COPY|MOVE)/i.test(c)) { seen.stores++; sock.write(`${tag} NO not allowed\r\n`); }
        else if (/^LOGOUT/i.test(c)) { sock.write(`* BYE\r\n${tag} OK LOGOUT completed\r\n`); sock.end(); }
        else sock.write(`${tag} BAD unknown\r\n`);
      }
    });
    sock.on("error", () => {});
  });
  return { server, seen, listen: () => new Promise(r => server.listen(0, "127.0.0.1", () => r(server.address().port))) };
}

test("MIME: PDF attachments (nested multipart, encoded file names) and CAS look-alikes", async () => {
  const pdf = await fixture("cas-me.pdf");
  const m = mailParts(mail({ from: "CAMS <donotreply@camsonline.com>", subject: "=?UTF-8?B?Q29uc29saWRhdGVkIEFjY291bnQgU3RhdGVtZW50?=", pdf, nested: true, filename: "=?utf-8?Q?CAS=5FOct.pdf?=" }));
  assert.equal(m.pdfs.length, 1); assert.equal(m.pdfs[0].filename, "CAS_Oct.pdf"); assert.ok(m.pdfs[0].data.equals(pdf));
  assert.equal(m.headers.subject, "Consolidated Account Statement");
  assert.equal(mailParts(mail({ from: "x@y.com", subject: "Hello" })).pdfs.length, 0);
  assert.equal(decodeWords("=?utf-8?B?4oK5?= 100"), "₹ 100");
  assert.deepEqual(parseHeaders("Subject: a\r\n b\r\nFrom: z"), { subject: "a b", from: "z" });
  assert.equal(looksLikeCas({ from: "KFintech <samfS@kfintech.com>", subject: "Statement" }), true);
  assert.equal(looksLikeCas({ from: "news@shop.com", subject: "Big sale" }), false);
  assert.equal(imapDate("2026-11-03T10:00:00Z"), "3-Nov-2026"); assert.match(casSearch("2026-11-03"), /^SINCE 3-Nov-2026 OR OR OR FROM "camsonline"/);
});

test("IMAP client: sign-in refused with a clear message, read-only fetch", async () => {
  const raw = mail({ from: "donotreply@camsonline.com", subject: "CAS", pdf: await fixture("cas-me.pdf") }), f = fakeImap([{ uid: 5, raw }]), port = await f.listen();
  try {
    const bad = await openImap({ host: "127.0.0.1", port, secure: false });
    await assert.rejects(bad.login("me@gmail.com", "wrong"), /app password/); bad.close();
    const c = await openImap({ host: "127.0.0.1", port, secure: false }); await c.login("me@gmail.com", "abcdefghijklmnop");
    assert.deepEqual(await c.examine("INBOX"), { exists: 1, uidValidity: 7 });
    assert.deepEqual(await c.search("ALL"), [5]);
    const h = await c.headers([5]); assert.equal(h[0].uid, 5); assert.equal(h[0].size, raw.length); assert.equal(h[0].headers.subject, "CAS");
    assert.ok((await c.fetch(5)).equals(raw)); await c.logout();
    assert.equal(f.seen.stores, 0);
  } finally { f.server.close(); }
});

test("server: CAS e-mails for two people imported side by side, re-checks are quiet, older statements skipped", async () => {
  const me = await fixture("cas-me.pdf"), wife = await fixture("cas-wife.pdf");
  const msgs = [
    { uid: 11, raw: mail({ from: "CAMS <donotreply@camsonline.com>", subject: "Consolidated Account Statement - CAMS + KFintech", pdf: me }) },
    { uid: 12, raw: mail({ from: "Newsletter <news@funds.com>", subject: "Weekly market wrap" }) },
    { uid: 13, raw: mail({ from: "KFintech <samfs@kfintech.com>", subject: "Your Consolidated Account Statement", pdf: wife, nested: true }) },
    { uid: 14, raw: mail({ from: "MFCentral <noreply@mfcentral.com>", subject: "CAS request received" }) }
  ];
  const f = fakeImap(msgs), imapPort = await f.listen();
  const amfi = http.createServer((q, s) => { s.writeHead(200, { "Content-Type": "text/plain" }); s.end("Scheme Code;ISIN Div Payout/ ISIN Growth;ISIN Div Reinvestment;Scheme Name;Net Asset Value;Date\n\nAxis Mutual Fund\n1;INF846K01DP8;-;Axis Midcap Fund - Direct Plan - Growth;121.00;31-Oct-2026\n2;INF879O01027;-;Parag Parikh Flexi Cap Fund - Direct Plan - Growth;90.50;31-Oct-2026\n3;INF966L01689;-;quant Small Cap Fund - Direct Plan - Growth;300.00;31-Oct-2026\n"); });
  await new Promise(r => amfi.listen(0, "127.0.0.1", r));
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "ew-581-")), port = await freePort(), dead = "http://127.0.0.1:9";
  const child = spawn(process.execPath, ["server.mjs"], { cwd: root, env: { ...process.env, PORT: String(port), DATA_DIR: dataDir, SETUP_CODE: "c581", AUTO_FUNDAMENTALS: "0", KITE_MCP_ENABLED: "0", EOD: "0", BACKUP: "0", ANGEL_PRICES: "0", PRICE_SOURCES: "nse", NSE_BASE: dead, NSE_ARCHIVE_BASE: dead, YAHOO_BASE: dead, YAHOO_CHART_BASE: dead, SCREENER_BASE: dead, STOOQ_BASE: dead, AMFI_NAV_URL: `http://127.0.0.1:${amfi.address().port}/NAVAll.txt` }, stdio: ["ignore", "pipe", "pipe"] });
  let log = ""; child.stdout.on("data", d => log += d); child.stderr.on("data", d => log += d);
  const call = async (p, { cookie, body } = {}) => { const r = await fetch(`http://127.0.0.1:${port}${p}`, { method: body ? "POST" : "GET", headers: { ...(cookie ? { Cookie: cookie } : {}), ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined }); const t = await r.text(); let json = null; try { json = JSON.parse(t); } catch { /* text */ } return { status: r.status, json, cookie: (r.headers.get("set-cookie") || "").split(";")[0] }; };
  try {
    for (let i = 0; i < 100 && !log.includes("running at"); i++) await new Promise(r => setTimeout(r, 100));
    const ck = (await call("/api/auth/setup", { body: { code: "c581", username: "owner", password: "owner-pass-phrase" } })).cookie;
    assert.equal((await call("/api/mf/mail", { cookie: ck })).json.user, "");
    // wrong app password: a clear message, nothing saved as working
    const cfg = { user: "me@gmail.com", host: "127.0.0.1", port: imapPort, plainLocal: true, people: [{ name: "Me", password: "abcde1234f" }, { name: "Priya", password: "wifepw2026" }] };
    const bad = await call("/api/mf/mail/save", { cookie: ck, body: { ...cfg, pass: "nope" } });
    assert.equal(bad.status, 200); assert.match(bad.json.result.error, /app password/); assert.match(bad.json.lastError, /app password/);
    // right one: both statements in, newsletter and no-attachment mail handled
    const ok = await call("/api/mf/mail/save", { cookie: ck, body: { ...cfg, pass: "abcd efgh ijkl mnop" } });
    assert.equal(ok.status, 200, JSON.stringify(ok.json)); assert.equal(ok.json.lastError, null);
    assert.deepEqual(ok.json.result.imported.map(i => [i.person, i.count]), [["Me", 2], ["Priya", 1]]);
    assert.ok(ok.json.log.some(l => /no PDF attached/.test(l.result)), "the MF Central 'request received' mail has no PDF");
    assert.ok(!ok.json.log.some(l => /Weekly market wrap/.test(l.subject || "")), "not a CAS e-mail: not opened");
    assert.deepEqual(f.seen.fetched.sort(), [11, 13, 14]); assert.equal(f.seen.stores, 0, "read-only");
    // the browser never sees the passwords
    const pub = (await call("/api/mf/mail", { cookie: ck })).json, txt = JSON.stringify(pub);
    assert.ok(!txt.includes("abcdefghijklmnop") && !txt.includes("wifepw2026") && !txt.includes("ABCDE1234F")); assert.equal(pub.people[0].hint, "PAN AB•••••4F"); assert.equal(pub.people[1].hint, "password saved");
    const mf = (await call("/api/mf", { cookie: ck })).json;
    assert.equal(mf.funds.length, 3); assert.deepEqual(mf.funds.map(x => x.accountLabel).sort(), ["CAS statement · Me", "CAS statement · Me", "CAS statement · Priya"]);
    // secret at rest, not in plain text on disk
    const users = await fs.readdir(path.join(dataDir, "users")).catch(() => []); let sealed = null;
    for (const u of users) { const t = await fs.readFile(path.join(dataDir, "users", u, "cas-mail.json"), "utf8").catch(() => null); if (t) sealed = t; }
    assert.ok(sealed && sealed.startsWith("EWSEC1:"), "cas-mail.json is encrypted");
    // a second check finds nothing new (last UID remembered)
    f.seen.fetched.length = 0; const again = await call("/api/mf/mail/run", { cookie: ck, body: {} });
    assert.deepEqual(again.json.result.imported, []); assert.deepEqual(f.seen.fetched, []);
    // uploading my CAS by hand replaces only my rows; Priya's stay
    const up = await call("/api/mf/import", { cookie: ck, body: { data: me.toString("base64"), filename: "cas.pdf", password: "ABCDE1234F" } });
    assert.equal(up.status, 200, JSON.stringify(up.json)); assert.equal(up.json.funds.length, 3);
    assert.equal(up.json.funds.filter(x => /Priya/.test(x.accountLabel)).length, 1, "the hand-uploaded CAS knew whose it was from the PAN");
    // net worth splits by person
    const nw = (await call("/api/networth", { cookie: ck })).json;
    assert.ok(JSON.stringify(nw).includes("Priya"), "Priya's funds show under her name in net worth");
    // disconnect clears the login
    assert.equal((await call("/api/mf/mail/forget", { cookie: ck, body: {} })).json.user, "");
  } finally { child.kill(); f.server.close(); amfi.close(); await fs.rm(dataDir, { recursive: true, force: true }); }
});
