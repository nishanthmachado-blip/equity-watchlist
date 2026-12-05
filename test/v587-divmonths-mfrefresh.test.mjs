import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import net from "node:net";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dividendMonths } from "../divmonths.mjs";

const D = (symbol, exDate, amount, source = "Yahoo") => ({ symbol, exDate, amount, source });
const divs = [
  // ITC: interim in Feb, final in late May / early Jun, every year
  D("ITC", "2021-02-03", 5), D("ITC", "2021-06-03", 5.75), D("ITC", "2022-02-04", 5.25), D("ITC", "2022-05-27", 6.25), D("ITC", "2023-02-15", 6), D("ITC", "2023-05-30", 9.5),
  D("ITC", "2024-02-08", 6.25), D("ITC", "2024-06-04", 7.5), D("ITC", "2025-02-06", 6.5), D("ITC", "2025-05-28", 7.85), D("ITC", "2026-02-05", 6.5), D("ITC", "2026-05-27", 8),
  // COALINDIA: Nov and Feb interims; Nov 2026 has two (interim + special) on different days
  D("COALINDIA", "2025-11-04", 15.75), D("COALINDIA", "2026-02-20", 5.5), D("COALINDIA", "2026-11-04", 10.25), D("COALINDIA", "2026-11-20", 5),
  // HDFCBANK: announced for next July (NSE), paid July before
  D("HDFCBANK", "2025-07-04", 22, "NSE"), D("HDFCBANK", "2027-07-02", 24, "NSE"),
  // OLDCO: paid in July 2023 only
  D("OLDCO", "2023-07-10", 3)
];
const stocks = [
  { symbol: "ITC", name: "ITC Ltd", qty: 150, where: ["holding"], price: 400 },
  { symbol: "COALINDIA", name: "Coal India", qty: 200, where: ["holding"], price: 380 },
  { symbol: "HDFCBANK", name: "HDFC Bank", qty: 10, where: ["holding"], price: 880 },
  { symbol: "OLDCO", name: "Old Co", qty: 100, where: ["holding"] },
  { symbol: "TATAELXSI", name: "Tata Elxsi", qty: 0, where: ["watchlist"], price: 5600 }
];

test("dividends by month: who pays in which month, on your shares, and how regularly", () => {
  const v = dividendMonths(stocks, divs, "2026-12-05");
  const m = k => v.months.find(x => x.name === k);
  assert.deepEqual(v.months.map(x => x.next).slice(0, 2), ["2027-01", "2027-02"], "past months point to next year");
  assert.equal(m("Dec").next, "2026-12");
  // Feb: ITC (6.5 × 150) + COALINDIA (5.5 × 200)
  assert.deepEqual(m("Feb").rows.map(r => [r.symbol, r.perShare, r.income, r.basis]), [["COALINDIA", 5.5, 1100, "last year"], ["ITC", 6.5, 975, "last year"]]);
  assert.equal(m("Feb").income, 2075);
  const itcFeb = m("Feb").rows.find(r => r.symbol === "ITC"); assert.deepEqual([itcFeb.timesInMonth, itcFeb.ofYears, itcFeb.lastExDate], [6, 6, "2026-02-05"]);
  assert.equal(itcFeb.yieldPct, 1.63);
  // ITC's final moves between late May and early June: it shows in whichever month it was last paid
  assert.deepEqual(m("May").rows.map(r => r.symbol), ["ITC"]); assert.equal(m("May").rows[0].perShare, 8);
  const junItc = m("Jun").rows.find(r => r.symbol === "ITC"); assert.equal(junItc.basis, "older", "June last paid 2024: not expected");
  assert.equal(junItc.income, null); assert.equal(m("Jun").income, 0); assert.equal(m("Jun").older, 1);
  // two payouts in one month add up
  assert.equal(m("Nov").rows[0].perShare, 15.25); assert.equal(m("Nov").rows[0].income, 3050);
  // announced next July beats last year's figure
  const hd = m("Jul").rows.find(r => r.symbol === "HDFCBANK");
  assert.deepEqual([hd.basis, hd.perShare, hd.income, hd.announced.exDate], ["announced", 24, 240, "2027-07-02"]); assert.equal(m("Jul").sure, 240);
  assert.equal(m("Jul").rows.find(r => r.symbol === "OLDCO").basis, "older");
  assert.equal(m("Jul").income, 240, "older payers don't count");
  assert.deepEqual(v.noHistory, ["TATAELXSI"]);
  assert.equal(v.total, 2075 + 1200 + 3050 + 240); assert.equal(v.payers, 3);
});

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const freePort = () => new Promise(r => { const s = net.createServer().listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => r(p)); }); });
test("routes: dividends by month for this login; ⟳ Refresh on Mutual funds fetches today's NAVs", async () => {
  // a stand-in AMFI NAVAll.txt (needs more than 10 funds to be taken)
  let navDay = "04-Dec-2026", navKotak = 43.8;
  const amfi = http.createServer((q, r) => {
    const lines = ["Scheme Code;ISIN Div Payout/ ISIN Growth;ISIN Div Reinvestment;Scheme Name;Net Asset Value;Date", "", "Kotak Mahindra Mutual Fund", "",
      `119771;INF174K01LC6;-;Kotak Arbitrage Fund - Direct Plan - Growth;${navKotak};${navDay}`,
      ...Array.from({ length: 12 }, (_, i) => `1200${i};INF000X0${String(i).padStart(4, "0")};-;Filler Fund ${i};10;${navDay}`)];
    r.writeHead(200, { "Content-Type": "text/plain" }); r.end(lines.join("\n"));
  });
  await new Promise(r => amfi.listen(0, "127.0.0.1", r));
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "ew-587-")), port = await freePort(), dead = "http://127.0.0.1:9", base = `http://127.0.0.1:${port}`;
  const ev = Object.fromEntries(["ITC", "COALINDIA"].map(s => [s, { fetchedAt: Date.now(), events: divs.filter(d => d.symbol === s).map(d => ({ d: d.exDate, a: d.amount })) }]));
  await fs.writeFile(path.join(dataDir, "dividends-cache.json"), JSON.stringify({ ...ev, INFY: { fetchedAt: Date.now(), events: [] } }));
  const child = spawn(process.execPath, ["server.mjs"], { cwd: root, env: { ...process.env, PORT: String(port), DATA_DIR: dataDir, SETUP_CODE: "c587", AUTO_FUNDAMENTALS: "0", KITE_MCP_ENABLED: "0", EOD: "0", BACKUP: "0", ANGEL_PRICES: "0", NSE_BASE: dead, NSE_ARCHIVE_BASE: dead, YAHOO_BASE: dead, YAHOO_CHART_BASE: dead, SCREENER_BASE: dead, STOOQ_BASE: dead, GOOGLE_FINANCE_BASE: dead, AMFI_NAV_URL: `http://127.0.0.1:${amfi.address().port}/NAVAll.txt` }, stdio: ["ignore", "pipe", "pipe"] });
  let log = ""; child.stdout.on("data", d => log += d); child.stderr.on("data", d => log += d);
  const call = async (p, { cookie, body } = {}) => { const r = await fetch(`${base}${p}`, { method: body ? "POST" : "GET", headers: { ...(cookie ? { Cookie: cookie } : {}), ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, json: await r.json().catch(() => null), cookie: (r.headers.get("set-cookie") || "").split(";")[0] }; };
  try {
    for (let i = 0; i < 100 && !log.includes("running at"); i++) await new Promise(r => setTimeout(r, 100));
    const ck = (await call("/api/auth/setup", { body: { code: "c587", username: "owner", password: "owner-pass-phrase" } })).cookie;
    const uid = (await call("/api/auth/me", { cookie: ck })).json.user.id;
    await fs.writeFile(path.join(dataDir, "users", uid, "kite-holdings.json"), JSON.stringify({ accounts: { "zerodha:ZY1": { broker: "zerodha", label: "Zerodha - Nishanth", syncedAt: "2026-12-04T02:00:00Z", mfSyncedAt: "2026-12-04T02:00:00Z",
      holdings: [{ symbol: "ITC", exchange: "NSE", qty: 150, avgPrice: 300, lastPrice: 400 }, { symbol: "COALINDIA", exchange: "NSE", qty: 200, avgPrice: 250, lastPrice: 380 }, { symbol: "INFY", exchange: "NSE", qty: 5, avgPrice: 1500, lastPrice: 1600 }],
      mf: [{ isin: "INF174K01LC6", name: "KOTAK ARBITRAGE FUND - DIRECT PLAN", folio: "1", units: 1000, avgNav: 42.5, nav: 43.5, navDate: "2026-12-03", invested: 42500, value: 43500, pnl: 0 }] } } }));
    // dividends by month
    const dm = (await call("/api/events/dividend-months?scope=held", { cookie: ck })).json;
    assert.equal(dm.scope, "held"); assert.equal(dm.stocks, 3); assert.deepEqual(dm.noHistory, ["INFY"]);
    const feb = dm.months.find(m => m.name === "Feb"); assert.equal(feb.income, 2075);
    assert.equal((await call("/api/events/dividend-months")).status, 401);
    // ⟳ Refresh: AMFI's newer NAV (5 Dec) is fetched now, not in 6 hours; the Zerodha login is gone, and it says so
    await call("/api/mf", { cookie: ck }); await new Promise(r => setTimeout(r, 500)); // first NAV file (4 Dec) lands
    navDay = "05-Dec-2026"; navKotak = 44;
    const r = (await call("/api/mf/refresh", { cookie: ck, body: {} })).json;
    assert.equal(r.refreshed.nav.ok, true); assert.equal(r.refreshed.nav.latest, "2026-12-05");
    assert.equal(r.refreshed.synced.length, 1); assert.equal(r.refreshed.synced[0].ok, false); assert.match(r.refreshed.synced[0].error, /log in again/);
    const k = r.funds.find(f => f.isin === "INF174K01LC6"); assert.deepEqual([k.nav, k.navDate, k.value, k.pnl], [44, "2026-12-05", 44000, 1500]);
  } finally { child.kill(); amfi.close(); await fs.rm(dataDir, { recursive: true, force: true }); }
});
