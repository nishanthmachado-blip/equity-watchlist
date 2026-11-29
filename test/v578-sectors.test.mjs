import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import net from "node:net";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { classifyIndex, idxKey, perf, relStrength, addIndexDay, indexSeries, trimIndexStore, sortRows, tvSymbol, tvWatchlist } from "../sectors.mjs";
import { weekdaysBack } from "../eod.mjs";

test("which NSE indices are sectors, themes, broad market or strategies", () => {
  const c = n => classifyIndex(n);
  assert.deepEqual(["Nifty 50", "Nifty Bank", "Nifty Pharma", "Nifty Fin Service", "Nifty Financial Services 25/50", "Nifty Healthcare Index", "Nifty MidSmall Healthcare"].map(c), ["benchmark", "sector", "sector", "sector", "sector", "sector", "sector"]);
  assert.deepEqual(["Nifty Capital Markets", "Nifty India Defence", "Nifty India Tourism", "Nifty PSE", "Nifty India Railways PSU", "Nifty EV & New Age Automotive", "Nifty Chemicals"].map(c), Array(7).fill("theme"));
  assert.deepEqual(["Nifty Next 50", "Nifty Midcap 150", "Nifty Smallcap 250", "Nifty 500", "Nifty Total Market", "Nifty Microcap 250", "Nifty LargeMidcap 250"].map(c), Array(7).fill("broad"));
  assert.deepEqual(["Nifty Alpha 50", "Nifty200 Momentum 30", "Nifty 100 Low Volatility 30", "Nifty50 Equal Weight", "Nifty 10 yr Benchmark G-Sec", "Nifty50 PR 2x Leverage", "Nifty Tata Group"].map(c), Array(7).fill("strategy"));
  assert.equal(c("India VIX"), "other"); assert.equal(c("S&P BSE Sensex"), "other");
  // the daily file's short names and NSE's long names are the same index
  assert.equal(idxKey("Nifty Fin Service"), idxKey("NIFTY FINANCIAL SERVICES")); assert.equal(idxKey("Nifty Pvt Bank"), idxKey("NIFTY PRIVATE BANK")); assert.equal(idxKey("Nifty Oil & Gas"), idxKey("NIFTY OIL AND GAS"));
  assert.equal(idxKey("Nifty Healthcare Index"), idxKey("NIFTY HEALTHCARE")); assert.equal(idxKey("Nifty MidSmall IT & Telecom"), idxKey("Nifty MS IT Telcm")); assert.notEqual(idxKey("Nifty Bank"), idxKey("Nifty PSU Bank"));
});

// a series that rises 1 a day from 100, on weekdays
const series = (from, n, f = i => 100 + i) => weekdaysBack(from, n).reverse().map((d, i) => [d, f(i)]);
test("returns over 1 day … 1 year from calendar dates, 52-week high and low, since a date, against a benchmark", () => {
  const s = series("2026-11-13", 300), p = perf(s), close = d => s.filter(x => x[0] <= d).at(-1)[1], last = s.at(-1)[1], pct = b => Math.round((last / b - 1) * 10000) / 100;
  assert.equal(p.day, "2026-11-13"); assert.equal(p.last, last); assert.equal(p.ret.d1, pct(s.at(-2)[1]));
  assert.equal(p.ret.w1, pct(close("2026-11-06"))); assert.equal(p.ret.m1, pct(close("2026-10-13"))); assert.equal(p.ret.m3, pct(close("2026-08-13"))); assert.equal(p.ret.m6, pct(close("2026-05-13"))); assert.equal(p.ret.y1, pct(close("2025-11-13")));
  assert.equal(p.high52, last); assert.equal(p.fromHigh, 0); assert.equal(p.low52, close("2025-11-14")); assert.ok(p.fromLow > 0);
  // 31 March → 31 Dec / end of February: months of different length
  assert.equal(perf(series("2026-03-31", 300)).ret.m1, (s2 => Math.round((s2.at(-1)[1] / s2.filter(x => x[0] <= "2026-02-28").at(-1)[1] - 1) * 10000) / 100)(series("2026-03-31", 300)));
  assert.equal(perf(s, { from: "2026-10-01" }).ret.custom, pct(close("2026-10-01")));
  // too little history → no 1-year return (not a wrong one)
  const short = perf(series("2026-11-13", 100)); assert.equal(short.ret.y1, null); assert.equal(short.ret.m6, null); assert.ok(fin(short.ret.m3));
  assert.equal(perf([["2026-01-01", 5]]), null);
  const b = perf(series("2026-11-13", 300, i => 200 + i / 2)), rs = relStrength(p, b); assert.equal(rs.m3, Math.round((p.ret.m3 - b.ret.m3) * 100) / 100); assert.deepEqual(relStrength(p, null), {});
  function fin(v) { return Number.isFinite(v); }
});

test("index-close store, sorting, and the TradingView watchlist file", () => {
  const st = {}; addIndexDay(st, "2026-11-12", [{ name: "Nifty Fin Service", close: 100, pe: 18 }, { name: "Nifty Bank", close: 0 }]); addIndexDay(st, "2026-11-11", [{ name: "NIFTY FINANCIAL SERVICES", close: 99 }]);
  assert.deepEqual(st.days, ["2026-11-11", "2026-11-12"]); assert.deepEqual(Object.keys(st.names), [idxKey("Nifty Fin Service")]); assert.deepEqual(indexSeries(st.names[idxKey("Nifty Fin Service")]), [["2026-11-11", 99], ["2026-11-12", 100]]); assert.equal(st.names[idxKey("Nifty Fin Service")].pe, 18);
  addIndexDay(st, "2025-01-02", [{ name: "Nifty Fin Service", close: 50 }]); trimIndexStore(st, 420); assert.deepEqual(st.days, ["2026-11-11", "2026-11-12"]); assert.equal(st.names[idxKey("Nifty Fin Service")].closes["2025-01-02"], undefined);
  const rows = [{ name: "B", ret: { m3: 5 }, rs: { m3: 1 }, period: "m3" }, { name: "A", ret: { m3: null }, rs: {}, period: "m3" }, { name: "C", ret: { m3: 9 }, rs: { m3: -2 }, period: "m3" }];
  assert.deepEqual(sortRows(rows, "m3").map(r => r.name), ["C", "B", "A"], "best first, no data last"); assert.deepEqual(sortRows(rows, "m3", 1).map(r => r.name), ["B", "C", "A"]);
  assert.deepEqual(sortRows(rows, "rs").map(r => r.name), ["B", "C", "A"]); assert.deepEqual(sortRows(rows, "name", 1).map(r => r.name), ["A", "B", "C"]);
  assert.equal(tvSymbol("M&M"), "NSE:M_M"); assert.equal(tvSymbol("bajaj-auto"), "NSE:BAJAJ_AUTO");
  assert.equal(tvWatchlist([{ title: "Nifty Pharma, top 2 (3 months)", symbols: ["SUNPHARMA", "LUPIN"] }, { title: "###Bank", symbols: ["HDFCBANK", "SUNPHARMA"] }, { title: "Empty", symbols: [] }]),
    "###Nifty Pharma top 2 (3 months),NSE:SUNPHARMA,NSE:LUPIN,###Bank,NSE:HDFCBANK", "one section each, no repeats, no stray commas or #");
  assert.equal(tvWatchlist([{ symbols: ["INFY"] }]), "NSE:INFY");
});

// ---- the whole page against fake NSE files ----
const freePort = () => new Promise(r => { const s = net.createServer().listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => r(p)); }); });
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
test("server: read the index history, rank sectors, list a sector's stocks, export leaders for TradingView", async () => {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date()), days = weekdaysBack(today, 300).reverse().filter(d => d < today), idx = new Map(days.map((d, i) => [d, i]));
  const holiday = days[100];
  // indices: daily growth per session
  const IDX = { "Nifty 50": 0.0004, "Nifty Pharma": 0.0012, "Nifty Bank": 0.0002, "Nifty IT": -0.0006, "Nifty Capital Markets": 0.002, "Nifty Midcap 150": 0.0008, "Nifty Alpha 50": 0.001, "Nifty Private Bank": 0.0003 };
  const STK = { SUNPHARMA: 0.002, LUPIN: 0.001, CIPLA: -0.0005, "M&M": 0.0015, HDFCBANK: 0.0003, INFY: -0.001, TINYPHARMA: 0.001 };
  const ymd = d => { const [y, m, dd] = d.split("-"), mon = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][+m - 1]; return { ddmm: `${dd}${m}${y}`, label: `${dd}-${mon}-${y}`, nse: `${dd}-${m}-${y}` }; };
  const byDdmm = new Map(days.map(d => [ymd(d).ddmm, d])), hits = { idxFiles: 0, lists: [] };
  const fake = http.createServer((req, res) => {
    const u = new URL(req.url, "http://x"), b = u.pathname.match(/sec_bhavdata_full_(\d{8})\.csv$/), ic = u.pathname.match(/ind_close_all_(\d{8})\.csv$/);
    const d = b ? byDdmm.get(b[1]) : ic ? byDdmm.get(ic[1]) : null;
    if ((b || ic) && (!d || d === holiday)) { res.writeHead(404); return res.end(); }
    if (b) { const i = idx.get(d), rows = ["SYMBOL, SERIES, DATE1, PREV_CLOSE, OPEN_PRICE, HIGH_PRICE, LOW_PRICE, LAST_PRICE, CLOSE_PRICE, AVG_PRICE, TTL_TRD_QNTY, TURNOVER_LACS, NO_OF_TRADES, DELIV_QTY, DELIV_PER"];
      for (const [s, g] of Object.entries(STK)) { const c = (100 * (1 + g) ** i).toFixed(2), v = s === "TINYPHARMA" ? 100 : 3e6; rows.push([s, "EQ", ymd(d).label, c, c, c, c, c, c, c, v, 0, 0, 0, 50].join(", ")); }
      res.writeHead(200, { "Content-Type": "text/csv" }); return res.end(rows.join("\n")); }
    if (ic) { hits.idxFiles++; const i = idx.get(d), rows = ["Index Name,Index Date,Open Index Value,High Index Value,Low Index Value,Closing Index Value,Points Change,Change(%),Volume,Turnover (Rs. Cr.),P/E,P/B,Div Yield"];
      for (const [n, g] of Object.entries(IDX)) rows.push([n, ymd(d).nse, 1, 1, 1, (1000 * (1 + g) ** i).toFixed(2), 0, 0, 0, 0, n === "Nifty Pharma" ? 31.5 : 20, 3, 1].join(","));
      rows.push(["India VIX", ymd(d).nse, 1, 1, 1, 14, 0, 0, 0, 0, "-", "-", "-"].join(","));
      res.writeHead(200, { "Content-Type": "text/csv" }); return res.end(rows.join("\n")); }
    if (/ind_niftypharmalist\.csv$/i.test(u.pathname)) { hits.lists.push("pharma"); res.writeHead(200, { "Content-Type": "text/csv" }); return res.end("Company Name,Industry,Symbol,Series,ISIN Code\nSun Pharma,Healthcare,SUNPHARMA,EQ,INE044A01036\nLupin Ltd,Healthcare,LUPIN,EQ,INE326A01037\nCipla Ltd,Healthcare,CIPLA,EQ,INE059A01026\nTiny Pharma,Healthcare,TINYPHARMA,EQ,INE000X01010\n"); }
    if (/ind_nifty_privatebanklist\.csv$/i.test(u.pathname)) { hits.lists.push("pvtbank"); res.writeHead(200, { "Content-Type": "text/csv" }); return res.end("Company Name,Industry,Symbol,Series,ISIN Code\nHDFC Bank,Financial Services,HDFCBANK,EQ,INE040A01034\n"); }
    if (/ind_niftybanklist\.csv$/i.test(u.pathname)) { hits.lists.push("bank"); res.writeHead(200, { "Content-Type": "text/csv" }); return res.end("Company Name,Industry,Symbol,Series,ISIN Code\nHDFC Bank,Financial Services,HDFCBANK,EQ,INE040A01034\n"); }
    if (u.pathname.startsWith("/api/") || /list\.csv$/i.test(u.pathname)) { res.writeHead(404); return res.end("{}"); }
    res.writeHead(200, { "Content-Type": "text/html", "Set-Cookie": "nsit=x; Path=/" }); res.end("<html></html>");
  });
  await new Promise(r => fake.listen(0, "127.0.0.1", r)); const fb = `http://127.0.0.1:${fake.address().port}`, dead = "http://127.0.0.1:9";
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "ew-578-")), port = await freePort();
  const child = spawn(process.execPath, ["server.mjs"], { cwd: root, env: { ...process.env, PORT: String(port), DATA_DIR: dataDir, SETUP_CODE: "c578", AUTO_FUNDAMENTALS: "0", KITE_MCP_ENABLED: "0", EOD: "0", BACKUP: "0", ANGEL_PRICES: "0", PRICE_SOURCES: "nse",
    NSE_BASE: fb, NSE_ARCHIVE_BASE: fb, NIFTYINDICES_BASE: fb, YAHOO_CHART_BASE: dead, YAHOO_BASE: dead, SCREENER_BASE: dead, STOOQ_BASE: dead, SCREENS_GAP_MS: "0", SCREENS_ATH_GAP_MS: "0", SCREENS_DAYS: "300", SECTOR_DAYS: "300" }, stdio: ["ignore", "pipe", "pipe"] });
  let log = ""; child.stdout.on("data", x => log += x); child.stderr.on("data", x => log += x);
  const call = async (p, { cookie, body } = {}) => { const r = await fetch(`http://127.0.0.1:${port}${p}`, { method: body ? "POST" : "GET", headers: { ...(cookie ? { Cookie: cookie } : {}), ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined }); const t = await r.text(); let json = null; try { json = JSON.parse(t); } catch { /* text */ } return { status: r.status, json, cookie: (r.headers.get("set-cookie") || "").split(";")[0] }; };
  const until = async (fn, ms = 60000) => { const end = Date.now() + ms; let v; while (Date.now() < end) { v = await fn(); if (v.ok) return v.v; await new Promise(r => setTimeout(r, 200)); } return v.v; };
  try {
    for (let i = 0; i < 100 && !log.includes("running at"); i++) await new Promise(r => setTimeout(r, 100));
    const me = (await call("/api/auth/setup", { body: { code: "c578", username: "owner", password: "owner-pass-phrase" } })).cookie;
    assert.equal((await call("/api/sectors")).status, 401);
    const empty = (await call("/api/sectors", { cookie: me })).json; assert.equal(empty.days, 0); assert.deepEqual(empty.rows, []); assert.equal(empty.filter.period, "m3");
    // stock history (Stock screens) and the index history
    await call("/api/screens/build", { cookie: me, body: {} }); await until(async () => { const v = (await call("/api/screens", { cookie: me })).json; return { ok: v.built && !v.build.running, v }; });
    await call("/api/sectors/build", { cookie: me, body: {} });
    const v = await until(async () => { const j = (await call("/api/sectors?period=m3", { cookie: me })).json; return { ok: j.days > 0 && !j.build.running, v: j }; });
    assert.equal(v.build.error, null, log.slice(-300)); assert.equal(v.days, days.length - 1, "one holiday"); assert.equal(v.asOf, days.at(-1)); assert.equal(hits.idxFiles, days.length - 1);
    // ranked by 3 months, best first; broad and strategy indices and India VIX are not in "Sectors & themes"
    assert.deepEqual(v.rows.map(r => r.name), ["Nifty Capital Markets", "Nifty Pharma", "Nifty 50", "Nifty Private Bank", "Nifty Bank", "Nifty IT"]);
    const ph = v.rows.find(r => r.name === "Nifty Pharma"), n50 = v.rows.find(r => r.name === "Nifty 50");
    assert.equal(ph.kind, "sector"); assert.equal(v.rows[0].kind, "theme"); assert.equal(n50.kind, "benchmark"); assert.equal(ph.pe, 31.5); assert.equal(ph.fromHigh, 0); assert.ok(ph.ret.y1 > ph.ret.m6 && ph.ret.m6 > ph.ret.m3 && ph.ret.m3 > 0);
    assert.equal(ph.rs.m3, Math.round((ph.ret.m3 - n50.ret.m3) * 100) / 100); assert.ok(v.nifty.ret.m3 > 0);
    assert.deepEqual((await call("/api/sectors?group=broad", { cookie: me })).json.rows.map(r => r.name), ["Nifty Midcap 150", "Nifty 50"]);
    assert.equal((await call("/api/sectors?group=all", { cookie: me })).json.rows.length, 8);
    assert.deepEqual((await call("/api/sectors?period=y1&sort=name&dir=asc", { cookie: me })).json.rows.map(r => r.name), ["Nifty 50", "Nifty Bank", "Nifty Capital Markets", "Nifty IT", "Nifty Pharma", "Nifty Private Bank"]);
    const since = (await call(`/api/sectors?period=custom&from=${days[200]}`, { cookie: me })).json; assert.equal(since.filter.period, "custom"); assert.ok(since.rows[0].ret.custom > 0);
    assert.equal((await call("/api/sectors?period=custom", { cookie: me })).json.filter.period, "m3", "custom without a date falls back");
    // a sector's stocks: its list from niftyindices, returns from the saved bars, ranked; a stock without history is named
    const s = await until(async () => { const j = (await call(`/api/sectors/stocks?index=${ph.key}&period=m3`, { cookie: me })).json; return { ok: !j.pending, v: j }; });
    assert.deepEqual(s.rows.map(r => r.symbol), ["SUNPHARMA", "LUPIN", "CIPLA"]); assert.deepEqual(s.missing, ["TINYPHARMA"]); assert.equal(s.index.name, "Nifty Pharma");
    assert.equal(s.rows[0].name, "Sun Pharma"); assert.ok(s.rows[0].rs.m3 > 0 && s.rows[0].vsSector.m3 > 0); assert.ok(s.rows[2].ret.m3 < 0 && s.rows[2].vsSector.m3 < 0); assert.ok(s.rows[0].ret.y1 > 0);
    assert.deepEqual((await call(`/api/sectors/stocks?index=${ph.key}&period=m3&sort=m3&dir=asc`, { cookie: me })).json.rows.map(r => r.symbol), ["CIPLA", "LUPIN", "SUNPHARMA"]);
    assert.equal((await call("/api/sectors/stocks?index=NOPE", { cookie: me })).status, 404);
    // v5.78.1: Nifty Private Bank's list file is named ind_nifty_privatebanklist.csv (not the usual pattern)
    const pv = v.rows.find(r => r.name === "Nifty Private Bank"), pb = await until(async () => { const j = (await call(`/api/sectors/stocks?index=${pv.key}`, { cookie: me })).json; return { ok: !j.pending, v: j }; });
    assert.equal(pb.error, null); assert.deepEqual(pb.rows.map(r => r.symbol), ["HDFCBANK"]); assert.ok(hits.lists.includes("pvtbank"));
    // the stock without history is kept from the next evening on
    assert.ok(JSON.parse(await fs.readFile(path.join(dataDir, "sector-index.json"), "utf8")).wanted.includes("TINYPHARMA"));
    // TradingView: chosen stocks, or the top N of chosen sectors (one section each)
    const w1 = (await call("/api/sectors/watchlist", { cookie: me, body: { sections: [{ title: "Pharma picks", symbols: ["SUNPHARMA", "M&M", "bad sym!"] }] } })).json;
    assert.deepEqual(w1, { text: "###Pharma picks,NSE:SUNPHARMA,NSE:M_M", count: 2, sections: 1, pending: [] });
    const bank = v.rows.find(r => r.name === "Nifty Bank"), it = v.rows.find(r => r.name === "Nifty IT");
    const w2 = (await call("/api/sectors/watchlist", { cookie: me, body: { indexes: [ph.key, bank.key, it.key], top: 2, period: "m3" } })).json;
    assert.equal(w2.text, "###Nifty Pharma top 2 (3 months),NSE:SUNPHARMA,NSE:LUPIN,###Nifty Bank top 1 (3 months),NSE:HDFCBANK"); assert.equal(w2.count, 3); assert.deepEqual(w2.pending, ["Nifty IT"], "Nifty IT's list could not be fetched");
    // a second build reads nothing again
    const before = hits.idxFiles; await call("/api/sectors/build", { cookie: me, body: {} }); await new Promise(r => setTimeout(r, 300)); assert.ok(hits.idxFiles - before <= 1);
  } finally { child.kill("SIGTERM"); await new Promise(r => child.once("exit", r)); fake.close(); await fs.rm(dataDir, { recursive: true, force: true }); }
});
