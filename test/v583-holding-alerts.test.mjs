import test from "node:test";
import assert from "node:assert/strict";
import net from "node:net";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { sanitizeHoldRule, checkHolding, checkHoldAlerts, ruleHoldings, describeHoldRule } from "../holdalerts.mjs";
import { wants, formatAlert } from "../notify.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const freePort = () => new Promise(r => { const s = net.createServer().listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => r(p)); }); });
const ACC = [
  { id: "dhan:110011", label: "Dhan · Swing", owner: "Me", holdings: [{ symbol: "DIXON", qty: 6, avgPrice: 12400 }, { symbol: "KEI", qty: 30, avgPrice: 3650 }, { symbol: "CASHX", qty: 0, avgPrice: 10 }] },
  { id: "zerodha:ZY1234", label: "Zerodha · Me", holdings: [{ symbol: "DIXON", qty: 2, avgPrice: 9000 }, { symbol: "ITC", qty: 100, avgPrice: 400 }] }
];

test("rules: levels from text, accounts only from this login, something to watch", () => {
  const r = sanitizeHoldRule({ name: "Dhan swing", accounts: ["dhan:110011", "someone-else:1"], gainLevels: "20, 10,+30, 10", lossLevels: "-5 8", dayMove: "4%", only: "dixon, kei", skip: "" }, null, ACC.map(a => a.id));
  assert.deepEqual([r.accounts, r.gainLevels, r.lossLevels, r.dayMove, r.only], [["dhan:110011"], [10, 20, 30], [5, 8], 4, ["DIXON", "KEI"]]);
  assert.equal(describeHoldRule(r), "up 10% / 20% / 30% · down 5% / 8% · ±4% in a day");
  assert.throws(() => sanitizeHoldRule({ accounts: ["nope"] }, null, ACC.map(a => a.id)), /at least one account/);
  assert.throws(() => sanitizeHoldRule({ accounts: "all", gainLevels: "", lossLevels: "", dayMove: "" }, null, []), /at least one level/);
  assert.equal(sanitizeHoldRule({ accounts: "all" }, null, []).accounts, "all");
  // which holdings: scoped account only, quantity > 0, only / skip lists
  assert.deepEqual(ruleHoldings({ ...r, only: [] }, ACC).map(h => `${h.account}/${h.symbol}`), ["dhan:110011/DIXON", "dhan:110011/KEI"]);
  assert.deepEqual(ruleHoldings({ ...r, accounts: "all", only: [], skip: ["DIXON"] }, ACC).map(h => h.symbol), ["KEI", "ITC"]);
});

test("levels: each fires once, the highest crossed wins, re-arms after falling back, new average restarts", () => {
  const r = sanitizeHoldRule({ name: "T", accounts: "all", gainLevels: "10, 20, 30", lossLevels: "5, 10", rearmPts: 3 }, null, []);
  const h = { account: "dhan:110011", accountLabel: "Dhan · Swing", owner: "Me", symbol: "DIXON", qty: 6, avg: 1000 };
  const go = (p, st, day = "2026-11-30") => checkHolding(r, h, { price: p, prevClose: p }, st, { day });
  let x = go(1050, {}); assert.equal(x.event, null); assert.equal(x.status.nextUp, 10);
  x = go(1104, x.st); assert.equal(x.event.type, "holding-gain"); assert.match(x.event.title, /DIXON is up 10% in Dhan · Swing/); assert.match(x.event.detail, /₹1,104 vs your average ₹1,000: \+₹624 on 6 shares \(\+10\.4%\)\. Next alert at \+20%/);
  assert.equal(go(1150, x.st).event, null, "10% doesn't repeat");
  const jump = go(1260, x.st); assert.match(jump.event.title, /up 20%/); // straight past 20: one alert for 20
  const big = go(1350, {}); assert.match(big.event.title, /up 30%/); assert.equal(big.st.gain, 30, "a gap up to 33% alerts once, at 30%");
  // falls back below 20 − 3 → 20 re-arms (10 stays alerted); back to 21 → alerts 20 again
  let y = go(1210, jump.st); y = go(1160, y.st); assert.equal(y.st.gain, 10); y = go(1210, y.st); assert.match(y.event.title, /up 20%/);
  // losses
  let l = go(940, {}); assert.match(l.event.title, /DIXON is down 5% in Dhan · Swing/); assert.match(l.event.detail, /−₹360 on 6 shares \(−6%\)/); l = go(890, l.st); assert.match(l.event.title, /down 10%/);
  // a day move once a day
  const rd = sanitizeHoldRule({ accounts: "all", gainLevels: "", dayMove: 4 }, null, []), mv = checkHolding(rd, h, { price: 1050, prevClose: 1000 }, {}, { day: "2026-11-30" });
  assert.match(mv.event.title, /DIXON up 5% today/); assert.equal(checkHolding(rd, h, { price: 1060, prevClose: 1000 }, mv.st, { day: "2026-11-30" }).event, null);
  assert.ok(checkHolding(rd, h, { price: 1060, prevClose: 1010 }, mv.st, { day: "2026-12-01" }).event);
});

test("all rules × accounts: quiet start, per-holding state, sold holdings dropped, Telegram routing", () => {
  const r = sanitizeHoldRule({ name: "Dhan", accounts: ["dhan:110011"], gainLevels: "10, 20" }, null, ACC.map(a => a.id));
  const px = { DIXON: 15830, KEI: 3700, ITC: 480 }, q = s => ({ price: px[s], prevClose: px[s] });
  let res = checkHoldAlerts([r], ACC, q, {}, { day: "d1", quiet: true });
  assert.equal(res.events.length, 0, "already +27%: not alerted when the rule is made"); assert.equal(res.status[0].rows[0].symbol, "DIXON"); assert.equal(res.status[0].rows[0].firedGain, 20);
  px.KEI = 4050; res = checkHoldAlerts([r], ACC, q, res.fired, { day: "d1" });
  assert.deepEqual(res.events.map(e => e.title), ["🎯 KEI is up 10% in Dhan · Swing · Me"]);
  assert.equal(Object.keys(res.fired).length, 2, "Zerodha's DIXON / ITC are not in this rule");
  const sold = [{ ...ACC[0], holdings: ACC[0].holdings.filter(h => h.symbol !== "KEI") }];
  assert.equal(Object.keys(checkHoldAlerts([r], sold, q, res.fired, { day: "d1" }).fired).length, 1);
  const cfg = { telegram: { enabled: true, token: "t", chatId: 1, scope: "swing" } };
  assert.equal(wants(cfg, { type: "holding-gain" }), true); assert.match(formatAlert({ type: "holding-gain", title: "x" }, "https://a"), /#portfolio/);
});

test("server: rules per login, accounts checked, alert fires when a synced price crosses a level", async () => {
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "ew-583-")), port = await freePort(), dead = "http://127.0.0.1:9", base = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, ["server.mjs"], { cwd: root, env: { ...process.env, PORT: String(port), DATA_DIR: dataDir, SETUP_CODE: "c583", AUTO_FUNDAMENTALS: "0", KITE_MCP_ENABLED: "0", EOD: "0", BACKUP: "0", ANGEL_PRICES: "0", PRICE_SOURCES: "nse", NSE_BASE: dead, NSE_ARCHIVE_BASE: dead, YAHOO_BASE: dead, YAHOO_CHART_BASE: dead, SCREENER_BASE: dead, STOOQ_BASE: dead, AMFI_NAV_URL: `${dead}/x`, DHAN_CLIENT_ID: "", DHAN_ACCESS_TOKEN: "" }, stdio: ["ignore", "pipe", "pipe"] });
  let log = ""; child.stdout.on("data", d => log += d); child.stderr.on("data", d => log += d);
  const call = async (p, { cookie, body } = {}) => { const r = await fetch(`${base}${p}`, { method: body ? "POST" : "GET", headers: { ...(cookie ? { Cookie: cookie } : {}), ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined }); const t = await r.text(); let json = null; try { json = JSON.parse(t); } catch { /* text */ } return { status: r.status, json, cookie: (r.headers.get("set-cookie") || "").split(";")[0] }; };
  try {
    for (let i = 0; i < 100 && !log.includes("running at"); i++) await new Promise(r => setTimeout(r, 100));
    const owner = (await call("/api/auth/setup", { body: { code: "c583", username: "owner", password: "owner-pass-phrase" } })).cookie;
    const uid = (await call("/api/auth/me", { cookie: owner })).json.user.id, hf = path.join(dataDir, "users", uid, "kite-holdings.json");
    const store = h => fs.writeFile(hf, JSON.stringify({ accounts: { "dhan:110011": { broker: "dhan", via: "api", clientId: "110011", label: "Dhan · Swing", syncedAt: new Date().toISOString(), holdings: h } } }));
    await store([{ symbol: "DIXON", exchange: "NSE", qty: 6, avgPrice: 12400, lastPrice: 13100 }, { symbol: "KEI", exchange: "NSE", qty: 30, avgPrice: 3650, lastPrice: 4100 }]);
    let v = (await call("/api/holdalerts", { cookie: owner })).json; assert.deepEqual(v.accounts.map(a => [a.id, a.holdings, a.autoRefresh]), [["dhan:110011", 2, true]]);
    assert.match((await call("/api/holdalerts/save", { cookie: owner, body: { accounts: ["zerodha:NOPE"], gainLevels: "10" } })).json.message, /at least one account/);
    v = (await call("/api/holdalerts/save", { cookie: owner, body: { name: "Dhan swing", accounts: ["dhan:110011"], gainLevels: "10, 20", lossLevels: "5" } })).json;
    assert.equal(v.rules.length, 1); const rows = v.status[0].rows; assert.deepEqual(rows.map(r => [r.symbol, r.pnlPct, r.firedGain]), [["KEI", 12.3, 10], ["DIXON", 5.6, 0]]);
    // DIXON reaches +12% at the next sync: one alert (KEI's 10% was already passed when the rule was made)
    await store([{ symbol: "DIXON", exchange: "NSE", qty: 6, avgPrice: 12400, lastPrice: 13900 }, { symbol: "KEI", exchange: "NSE", qty: 30, avgPrice: 3650, lastPrice: 4120 }]);
    const r = (await call("/api/holdalerts/refresh", { cookie: owner, body: {} })).json;
    assert.equal(r.fired, 1); assert.equal(r.synced.length, 1); assert.equal(r.synced[0].ok, false, "no Dhan login in the test: the refresh says so");
    const al = (await call("/api/alerts", { cookie: owner })).json, ev = (al.events || []).find(e => e.type === "holding-gain");
    assert.ok(ev, JSON.stringify(al).slice(0, 300)); assert.match(ev.title, /DIXON is up 10% in Dhan · Swing/);
    assert.equal((await call("/api/holdalerts/refresh", { cookie: owner, body: {} })).json.fired, 0, "once per level");
    // another login sees none of it and can't point a rule at this account
    await call("/api/auth/users", { cookie: owner, body: { username: "asha", password: "asha-pass-phrase", name: "Asha" } });
    const asha = (await call("/api/auth/login", { body: { username: "asha", password: "asha-pass-phrase" } })).cookie;
    const av = (await call("/api/holdalerts", { cookie: asha })).json; assert.deepEqual([av.rules.length, av.accounts.length], [0, 0]);
    assert.match((await call("/api/holdalerts/save", { cookie: asha, body: { accounts: ["dhan:110011"], gainLevels: "10" } })).json.message, /at least one account/);
    // off, then delete
    v = (await call("/api/holdalerts/toggle", { cookie: owner, body: { id: v.rules[0].id, active: false } })).json; assert.equal(v.rules[0].active, false);
    assert.equal((await call("/api/holdalerts/delete", { cookie: owner, body: { id: v.rules[0].id } })).json.rules.length, 0);
  } finally { child.kill(); await fs.rm(dataDir, { recursive: true, force: true }); }
});
