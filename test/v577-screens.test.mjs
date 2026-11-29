import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import net from "node:net";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { barStats, screenRow, sanitizeScreen, applyScreen, miniChart, liquidUniverse, newListings, parsePastIssues, athFromBars, splitAdjust, adjFactor, PRESETS } from "../screens.mjs";
import { weekdaysBack, dayToT } from "../eod.mjs";

const T0 = dayToT("2025-01-01"), B = (i, c, v = 1e6, extra = {}) => ({ t: T0 + i * 86400, o: c, h: c * 1.01, l: c * 0.99, c, v, ...extra });

test("split / bonus: older prices are scaled by the factor in NSE's previous close; small gaps are left alone", () => {
  assert.equal(adjFactor(500, 1000), 0.5); assert.equal(adjFactor(200, 1000), 0.2); assert.equal(adjFactor(980, 1000), null, "a normal move"); assert.equal(adjFactor(880, 1000), null, "a missed bad day is not a split");
  assert.equal(adjFactor(1250, 1000), 1.25, "consolidation"); assert.equal(adjFactor(null, 1000), null); assert.equal(adjFactor(500, 0), null);
  const raw = [B(0, 1000, 1e5), B(1, 1010, 1e5, { p: 1000 }), B(2, 510, 2e5, { p: 505 }), B(3, 520, 2e5, { p: 510 })], adj = splitAdjust(raw);
  assert.deepEqual(adj.map(b => Math.round(b.c)), [500, 505, 510, 520]); assert.deepEqual(adj.map(b => b.v), [2e5, 2e5, 2e5, 2e5]); assert.ok(Math.abs(adj[1].h - 1010 * 1.01 / 2) < 0.01);
  const plain = [B(0, 100), B(1, 101, 1e6, { p: 100 })]; assert.equal(splitAdjust(plain), plain, "nothing to adjust: the same array");
  assert.deepEqual(splitAdjust([B(0, 100), B(1, 50)]).map(b => b.c), [100, 50], "bars without NSE's previous close are left alone");
});

test("a stock's numbers: averages, highs, volume against its average, distance from the all-time high", () => {
  const bars = Array.from({ length: 260 }, (_, i) => B(i, 100 + i * 0.5, i === 259 ? 3e6 : 1e6)), s = barStats(bars);
  assert.equal(s.n, 260); assert.equal(s.price, 229.5); assert.equal(s.avgVol, 1000000); assert.equal(s.relVol, 3); assert.equal(s.avgValCr, r2(mean(bars.slice(239, 259).map(b => b.c)) * 1e6 / 1e7));
  assert.equal(s.histHighAgo, 0); assert.equal(s.high52Ago, 0); assert.equal(s.histHigh, r2(229.5 * 1.01)); assert.equal(s.sma10, r2(mean(bars.slice(-10).map(b => b.c)))); assert.equal(s.sma220, r2(mean(bars.slice(-220).map(b => b.c)))); assert.equal(s.first.open, 100);
  assert.equal(barStats(bars.slice(0, 150)).sma200, null); assert.equal(barStats([B(0, 5)]), null);
  // full-history high above anything saved → that is the all-time high, and it is not "recent"
  const old = screenRow("AAA", s, { name: "Aaa Ltd", ath: { ath: 300, day: "2021-10-18" } });
  assert.equal(old.ath, 300); assert.equal(old.athDay, "2021-10-18"); assert.equal(old.athAgo, null); assert.equal(old.athFull, true); assert.equal(old.belowAth, 23.5); assert.equal(old.above[220], true); assert.equal(old.above[10], true);
  // saved history holds the high → fresh all-time high
  const fresh = screenRow("AAA", s, { ath: { ath: 150, day: "2021-10-18" } }); assert.equal(fresh.athAgo, 0); assert.equal(fresh.ath, s.histHigh); assert.ok(fresh.belowAth < 1.1);
  const unknown = screenRow("AAA", s, {}); assert.equal(unknown.athFull, false); assert.equal(unknown.ath, s.histHigh);
  // a new listing: gain on the issue price when NSE gave one, else on the listing-day open
  const ipo = screenRow("NEW", barStats(bars.slice(200)), { listing: { day: "2025-07-20", open: 200, high: 205 }, issue: { price: 160 }, today: "2026-01-20" });
  assert.equal(ipo.athFull, true); assert.deepEqual([ipo.ipo.base, ipo.ipo.baseKind, ipo.ipo.sincePct, ipo.ipo.months], [160, "issue price", 43.4, 6]);
  assert.deepEqual((x => [x.base, x.baseKind, x.sincePct])(screenRow("NEW", barStats(bars.slice(200)), { listing: { day: "2025-07-20", open: 200, high: 205 }, today: "2026-01-20" }).ipo), [200, "listing-day open", 14.7]);
  function mean(a) { return a.reduce((x, y) => x + y, 0) / a.length; } function r2(v) { return Math.round(v * 100) / 100; }
});

const row = (symbol, o = {}) => ({ symbol, name: symbol, price: 100, chgPct: 1, avgVol: 3e6, avgValCr: 30, relVol: 1, belowAth: 5, below52: 5, athAgo: null, high52Ago: 40, athFull: true, ret1m: 2, ret3m: 5, above: { 10: true, 20: true, 50: true, 200: true, 220: true }, ...o });
test("the three screens and the filters", () => {
  const rows = [row("NEAR"), row("ATHIGH", { belowAth: 0, athAgo: 0, relVol: 2.4 }), row("FAR", { belowAth: 32 }), row("QUIET", { avgVol: 4e5 }), row("OLDHIGH", { belowAth: 1, athAgo: 30 }), row("WEAK", { belowAth: 0.5, athAgo: 2, above: { 10: true, 20: true, 50: true, 200: true, 220: false } }),
    row("IPOUP", { belowAth: 12, ipo: { day: "2026-05-01", months: 6, sincePct: 40, base: 100, baseKind: "issue price" } }), row("IPODOWN", { ipo: { day: "2026-06-01", months: 5, sincePct: -10 } }), row("IPOOLD", { ipo: { day: "2024-01-01", months: 22, sincePct: 90 } }), row("IPOSLIP", { ipo: { day: "2026-07-01", months: 4, sincePct: 15 }, above: { 10: false, 20: true, 50: true, 200: null, 220: null } })];
  const run = q => applyScreen(rows.map(r => ({ ...r })), sanitizeScreen(q)).map(r => r.symbol);
  assert.deepEqual(run({ preset: "near" }), ["ATHIGH", "WEAK", "OLDHIGH", "IPODOWN", "IPOOLD", "IPOSLIP", "NEAR"], "0–10% below the high, 20 lakh+ shares a day, closest first");
  assert.deepEqual(run({ preset: "ipo" }), ["IPOUP"], "listed within 18 months, above the IPO price and the 10-day average");
  assert.deepEqual(run({ preset: "breakout" }), ["ATHIGH"], "new all-time high in the last 5 sessions and above the 220-day average");
  assert.deepEqual(run({ preset: "near", below: "3" }), ["ATHIGH", "WEAK", "OLDHIGH"]); assert.deepEqual(run({ below: "3", minRelVol: "2" }), ["ATHIGH"]);
  assert.deepEqual(run({ ipoMonths: "6", sort: "ipoNew" }), ["IPOSLIP", "IPODOWN", "IPOUP"]); assert.deepEqual(run({ high: "52w", newHighDays: "5" }), []);
  assert.deepEqual(run({ preset: "near", minAvgVol: "100000", above: "220", below: "30", sort: "symbol" }), ["ATHIGH", "IPODOWN", "IPOOLD", "IPOUP", "NEAR", "OLDHIGH", "QUIET"]);
  const f = sanitizeScreen({ preset: "nope", below: "7", minAvgVol: "abc", above: "10,33,220", sort: "x", aboveIpo: "1" });
  assert.deepEqual([f.preset, f.below, f.minAvgVol, f.above, f.sort, f.aboveIpo, f.high], [null, null, null, [10, 220], "belowAth", true, "ath"]);
  assert.equal(sanitizeScreen({ preset: "near" }).minAvgVol, 2000000); assert.deepEqual(sanitizeScreen({ preset: "breakout" }).above, [220]); assert.deepEqual(Object.keys(PRESETS), ["near", "ipo", "breakout", "leaders", "momentum"]);
});

test("small charts, the liquid universe, new listings, issue prices, all-time high from monthly bars", () => {
  const bars = Array.from({ length: 300 }, (_, i) => B(i, 100 + i)), m = miniChart(bars, 126);
  assert.equal(m.c.length, 126); assert.equal(m.d.length, 126); assert.equal(m.c.at(-1), 399); assert.equal(m.s20.at(-1), 389.5); assert.equal(m.s200.at(-1), 299.5); assert.equal(m.s10.at(-1), 394.5); assert.equal(m.s220.at(-1), 289.5); assert.equal(m.s220.length, 126); assert.ok(m.h.every((h, i) => h >= m.c[i] && h >= m.o[i] && m.l[i] <= m.c[i]));
  assert.equal(miniChart(bars.slice(0, 30)).s50.at(-1), null);
  const D = ["d1", "d2", "d3", "d4", "d5"], store = { days: D, closes: Object.fromEntries(D.map(d => [d, { BIG: [500, 9e8], MID: [100, 3e7], TINY: [50, 5e6], PENNY: [2, 9e8], ...(d === "d5" ? { NEWONE: [300, 8e8] } : {}) }])) };
  assert.deepEqual(liquidUniverse(store, { minValueCr: 2 }), ["BIG", "MID"], "₹2 Cr a day, priced ₹5+, seen on most days");
  assert.deepEqual(liquidUniverse(store, { minValueCr: 2, max: 1 }), ["BIG"]);
  const fresh = newListings(new Set(["OLD"]), [{ symbol: "OLD", series: "EQ", close: 10 }, { symbol: "IPO", series: "EQ", open: 120, high: 130, low: 118, close: 125 }, { symbol: "SMEIPO", series: "SM", close: 80 }], "2026-06-01");
  assert.deepEqual(fresh, [{ symbol: "IPO", day: "2026-06-01", open: 120, high: 130, low: 118, close: 125 }]);
  assert.deepEqual(parsePastIssues({ data: [{ symbol: "aaa", company: "Aaa Ltd", issuePrice: "Rs. 1,250.00", listingDate: "12-Jun-2026" }, { symbol: "BBB", priceRange: "Rs.95 to Rs.100" }, { symbol: "DEBT", securityType: "Debt", issuePrice: "1000" }, { company: "no symbol" }] }),
    { AAA: { price: 1250, name: "Aaa Ltd", listed: "12-Jun-2026" }, BBB: { price: 100, name: null, listed: null } });
  assert.deepEqual(parsePastIssues(null), {});
  assert.deepEqual(athFromBars([{ t: dayToT("2021-10-01"), h: 310.456, c: 300 }, { t: dayToT("2024-01-01"), h: 250, c: 240 }]), { ath: 310.46, day: "2021-10-01" }); assert.equal(athFromBars([]), null);
});

// ---- the whole thing against fake NSE daily files and a fake Yahoo ----
const freePort = () => new Promise(r => { const s = net.createServer().listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => r(p)); }); });
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
test("server: build the history from daily files, then the three screens, charts and all-time highs", async () => {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date()), days = weekdaysBack(today, 262).reverse().filter(d => d < today), idx = new Map(days.map((d, i) => [d, i])), N = days.length;
  const holiday = days[40], splitAt = N - 30, ipoAt = N - 50, flopAt = N - 40;
  // symbol → (i) → [close, volume] or null when it does not trade yet
  const S = { RISER: i => [100 + i * 0.5, 3e6], NEARHI: i => [i < 20 ? 205 : 200, 2.5e6], FARAWAY: () => [100, 4e6], THINLY: () => [100, 5e4], PRICEY: () => [2000, 2e4], BONUSCO: i => [i < splitAt ? 1000 : 500, i < splitAt ? 1.5e6 : 3e6],
    NEWIPO: i => (i < ipoAt ? null : [150 + (i - ipoAt) * 0.8, 2.2e6]), FLOPIPO: i => (i < flopAt ? null : [300 - (i - flopAt) * 2, 2.5e6]), GOLDBEES: i => [60 + i * 0.05, 9e6] };
  const csv = d => { const i = idx.get(d), [dd, mm, yy] = [d.slice(8), d.slice(5, 7), d.slice(0, 4)], mon = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][+mm - 1], rows = ["SYMBOL, SERIES, DATE1, PREV_CLOSE, OPEN_PRICE, HIGH_PRICE, LOW_PRICE, LAST_PRICE, CLOSE_PRICE, AVG_PRICE, TTL_TRD_QNTY, TURNOVER_LACS, NO_OF_TRADES, DELIV_QTY, DELIV_PER"];
    for (const [sym, f] of Object.entries(S)) { const cur = f(i); if (!cur) continue; let j = i - 1; while (j >= 0 && (days[j] === holiday || !f(j))) j--; const before = j >= 0 ? f(j)[0] : cur[0], prev = sym === "BONUSCO" && i === splitAt ? 500 : before, [c, v] = cur;
      rows.push([sym, "EQ", `${dd}-${mon}-${yy}`, prev, c, (c * 1.01).toFixed(2), (c * 0.99).toFixed(2), c, c, c, v, 0, 0, 0, 50].join(", ")); }
    return rows.join("\n"); };
  const hits = { files: 0, yahoo: [] };
  const fake = http.createServer((req, res) => {
    const u = new URL(req.url, "http://x"), m = u.pathname.match(/sec_bhavdata_full_(\d{2})(\d{2})(\d{4})\.csv$/), y = u.pathname.match(/^\/v8\/finance\/chart\/([A-Z0-9&-]+)\.NS$/);
    if (m) { const d = `${m[3]}-${m[2]}-${m[1]}`; hits.files++; if (!idx.has(d) || d === holiday) { res.writeHead(404); return res.end("no file"); } res.writeHead(200, { "Content-Type": "text/csv" }); return res.end(csv(d)); }
    if (y) { hits.yahoo.push(`${y[1]}:${u.searchParams.get("range")}:${u.searchParams.get("interval")}`); const hi = { RISER: 80, NEARHI: 210, FARAWAY: 300, BONUSCO: 520, PRICEY: 2400 }[y[1]]; if (!hi) { res.writeHead(404); return res.end("{}"); }
      res.writeHead(200, { "Content-Type": "application/json" }); return res.end(JSON.stringify({ chart: { result: [{ meta: {}, timestamp: [1.4e9, 1.5e9], indicators: { quote: [{ open: [hi * 0.8, hi * 0.9], high: [hi, hi * 0.95], low: [hi * 0.7, hi * 0.8], close: [hi * 0.9, hi * 0.9], volume: [1, 1] }] } }] } })); }
    if (/ind_nifty50list\.csv$/.test(u.pathname)) { res.writeHead(200, { "Content-Type": "text/csv" }); return res.end("Company Name,Industry,Symbol,Series,ISIN Code\nRiser Ltd,IT,RISER,EQ,INE000A01011\nNear High Ltd,Banks,NEARHI,EQ,INE000A01012\nFar Away Ltd,Oil,FARAWAY,EQ,INE000A01013\n"); }
    if (u.pathname.startsWith("/api/equity-stockIndices") || /ind_.*list\.csv$/i.test(u.pathname)) { res.writeHead(404); return res.end("{}"); }
    if (u.pathname === "/api/public-past-issues") { res.writeHead(200, { "Content-Type": "application/json" }); return res.end(JSON.stringify([{ symbol: "NEWIPO", company: "New Ipo Ltd", issuePrice: "120" }])); }
    res.writeHead(200, { "Content-Type": "text/html", "Set-Cookie": "nsit=x; Path=/" }); res.end("<html></html>");
  });
  await new Promise(r => fake.listen(0, "127.0.0.1", r)); const fb = `http://127.0.0.1:${fake.address().port}`, dead = "http://127.0.0.1:9";
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "ew-577-")), port = await freePort();
  const child = spawn(process.execPath, ["server.mjs"], { cwd: root, env: { ...process.env, PORT: String(port), DATA_DIR: dataDir, SETUP_CODE: "c577", AUTO_FUNDAMENTALS: "0", KITE_MCP_ENABLED: "0", EOD: "0", BACKUP: "0", ANGEL_PRICES: "0", PRICE_SOURCES: "nse",
    NSE_BASE: fb, NSE_ARCHIVE_BASE: fb, NIFTYINDICES_BASE: fb, YAHOO_CHART_BASE: fb, YAHOO_BASE: dead, SCREENER_BASE: dead, STOOQ_BASE: dead, SCREENS_GAP_MS: "0", SCREENS_ATH_GAP_MS: "0", SCREENS_DAYS: "262" }, stdio: ["ignore", "pipe", "pipe"] });
  let log = ""; child.stdout.on("data", d => log += d); child.stderr.on("data", d => log += d);
  const call = async (p, { cookie, body } = {}) => { const r = await fetch(`http://127.0.0.1:${port}${p}`, { method: body ? "POST" : "GET", headers: { ...(cookie ? { Cookie: cookie } : {}), ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined }); const t = await r.text(); let json = null; try { json = JSON.parse(t); } catch { /* text */ } return { status: r.status, json, cookie: (r.headers.get("set-cookie") || "").split(";")[0] }; };
  try {
    for (let i = 0; i < 100 && !log.includes("running at"); i++) await new Promise(r => setTimeout(r, 100));
    const me = (await call("/api/auth/setup", { body: { code: "c577", username: "owner", password: "owner-pass-phrase" } })).cookie;
    assert.equal((await call("/api/screens")).status, 401);
    const empty = await call("/api/screens?preset=near", { cookie: me }); assert.equal(empty.status, 200, JSON.stringify(empty.json)); assert.equal(empty.json.ready, false); assert.equal(empty.json.built, null); assert.deepEqual(empty.json.rows, []);
    assert.equal((await call("/api/screens/build", { cookie: me, body: {} })).status, 200);
    let v = null; for (let i = 0; i < 300; i++) { v = (await call("/api/screens?preset=near", { cookie: me })).json; if (v.built && !v.build.running && !v.ath.running && v.ath.have >= 5) break; await new Promise(r => setTimeout(r, 200)); }
    assert.ok(v.built, `built (${JSON.stringify(v.build)}) ${log.slice(-400)}`); assert.equal(v.build.error, null);
    assert.equal(v.stocks, 7, "THINLY trades too little; the gold ETF is left out"); assert.equal(v.listings, 2); assert.equal(v.asOf, days.at(-1)); assert.equal(v.historyDays, N - 1, "one holiday");
    assert.deepEqual(v.ath, { running: false, done: 5, total: 5, error: null, have: 5, need: 5 }); assert.ok(hits.yahoo.every(x => x.endsWith(":max:1mo")), hits.yahoo.join(" "));
    assert.equal(v.ipoPrices, 1);
    // 1. near the all-time high on heavy volume
    assert.deepEqual(v.rows.map(r => r.symbol), ["NEWIPO", "RISER", "BONUSCO", "NEARHI"], JSON.stringify(v.rows.map(r => [r.symbol, r.belowHigh, r.avgVol])));
    const by = Object.fromEntries(v.rows.map(r => [r.symbol, r]));
    assert.equal(by.RISER.athAgo, 0); assert.ok(by.RISER.belowHigh < 1.1); assert.equal(by.RISER.avgVol, 3000000);
    assert.equal(by.NEARHI.ath, 210); assert.equal(by.NEARHI.belowHigh, 4.76); assert.equal(by.NEARHI.athAgo, null);
    assert.equal(by.BONUSCO.ath, 520, "the bonus halved the old prices, so Yahoo's 520 is the high, not the unadjusted 1,000"); assert.equal(by.BONUSCO.belowHigh, 3.85); assert.equal(by.BONUSCO.avgVol, 3000000); assert.equal(by.BONUSCO.sma50, 500);
    assert.deepEqual(Object.fromEntries(Object.entries(v.presets).map(([k, p]) => [k, p.count])), { near: 4, ipo: 1, breakout: 1, leaders: 0, momentum: 0 });
    // 2. IPO winners: above the issue price NSE lists, and above the 10-day average; the falling IPO is out
    const ipo = (await call("/api/screens?preset=ipo", { cookie: me })).json;
    assert.deepEqual(ipo.rows.map(r => r.symbol), ["NEWIPO"]); assert.equal(ipo.rows[0].name, "New Ipo Ltd"); assert.equal(ipo.rows[0].ipo.day, days[ipoAt]); assert.equal(ipo.rows[0].ipo.base, 120); assert.equal(ipo.rows[0].ipo.baseKind, "issue price"); assert.equal(ipo.rows[0].ipo.open, 150); assert.equal(ipo.rows[0].above[10], true);
    assert.deepEqual((await call("/api/screens?ipoMonths=18&sort=ipoNew", { cookie: me })).json.rows.map(r => r.symbol), ["FLOPIPO", "NEWIPO"]);
    // 3. new all-time high and above the 220-day average
    const bo = (await call("/api/screens?preset=breakout", { cookie: me })).json;
    assert.deepEqual(bo.rows.map(r => r.symbol), ["RISER"]); assert.equal(bo.rows[0].above[220], true); assert.ok(bo.rows[0].sma220 > 0);
    assert.deepEqual((await call("/api/screens?minAvgValCr=25&minAvgVol=100000&sort=symbol", { cookie: me })).json.rows.map(r => r.symbol), ["BONUSCO", "FARAWAY", "FLOPIPO", "NEARHI", "NEWIPO", "RISER"]);
    assert.ok((await call("/api/screens?below=30&sort=symbol", { cookie: me })).json.rows.some(r => r.symbol === "PRICEY"), "a low-volume stock shows once the volume filter is off");
    // index filter: the list is fetched in the background the first time, then only its stocks pass (and it stays when the screen changes)
    let ix = null; for (let i = 0; i < 50; i++) { ix = (await call("/api/screens?preset=near&index=nifty50", { cookie: me })).json; if (!ix.indexLoading) break; await new Promise(r => setTimeout(r, 200)); }
    assert.equal(ix.indexLoading, false); assert.equal(ix.indexError, null); assert.equal(ix.filter.index, "nifty50"); assert.equal(ix.indexStocks, 3); assert.equal(ix.indexes.midcap150, "Nifty Midcap 150");
    assert.deepEqual(ix.rows.map(r => r.symbol), ["RISER", "NEARHI"]); assert.deepEqual(Object.fromEntries(Object.entries(ix.presets).map(([k, p]) => [k, p.count])), { near: 2, ipo: 0, breakout: 1, leaders: 0, momentum: 0 });
    assert.deepEqual((await call("/api/screens?index=nifty50&below=30&minAvgVol=100000&sort=symbol", { cookie: me })).json.rows.map(r => r.symbol), ["NEARHI", "RISER"]);
    assert.equal((await call("/api/screens?index=bogus", { cookie: me })).json.filter.index, null);
    let bad = null; for (let i = 0; i < 50; i++) { bad = (await call("/api/screens?index=smallcap250", { cookie: me })).json; if (!bad.indexLoading) break; await new Promise(r => setTimeout(r, 200)); }
    assert.match(bad.indexError, /Nifty Smallcap 250 stocks could not be fetched/); assert.deepEqual(bad.rows, []);
    // charts for the grid
    const ch = (await call("/api/screens/charts?symbols=riser,BONUSCO,NEWIPO,NOPE,../x", { cookie: me })).json.charts;
    assert.deepEqual(Object.keys(ch).sort(), ["BONUSCO", "NEWIPO", "RISER"]); assert.equal(ch.RISER.c.length, 126); assert.ok(ch.RISER.s200.at(-1) > 0); assert.ok(Math.max(...ch.BONUSCO.h) < 520, "adjusted candles"); assert.equal(ch.NEWIPO.c.length, N - ipoAt);
    // v5.77.3: the whole saved history for the full-screen chart; an IPO price typed in by hand
    const big = (await call("/api/screens/charts?full=1&symbols=RISER,NEARHI", { cookie: me })).json.charts;
    assert.deepEqual(Object.keys(big), ["RISER"], "one stock at a time"); assert.equal(big.RISER.c.length, N - 1); assert.ok(big.RISER.s220.at(-1) > 0);
    const flop = (await call("/api/screens?ipoMonths=18&sort=ipoNew", { cookie: me })).json.rows.find(r => r.symbol === "FLOPIPO");
    assert.deepEqual([flop.ipo.base, flop.ipo.baseKind, flop.ipo.known, flop.ipo.issuePrice], [300, "listing-day open", false, null]);
    const set = await call("/api/screens/ipo-price", { cookie: me, body: { symbol: "flopipo", price: "₹ 1,95.50" } }); assert.equal(set.status, 200, JSON.stringify(set.json));
    assert.deepEqual([set.json.row.ipo.base, set.json.row.ipo.baseKind, set.json.row.ipo.known, set.json.row.ipo.open], [195.5, "issue price you entered", true, 300]); assert.ok(set.json.row.ipo.sincePct > 0, "above the entered issue price");
    assert.deepEqual((await call("/api/screens?preset=ipo&above=", { cookie: me })).json.rows.map(r => r.symbol).sort(), ["FLOPIPO", "NEWIPO"]);
    assert.equal((await call("/api/screens/ipo-price", { cookie: me, body: { symbol: "RISER", price: "100" } })).status, 400, "not a new listing");
    assert.equal((await call("/api/screens/ipo-price", { cookie: me, body: { symbol: "FLOPIPO", price: "-4" } })).status, 400);
    assert.equal((await call("/api/screens/ipo-price", { cookie: me, body: { symbol: "FLOPIPO", price: "" } })).json.row.ipo.baseKind, "listing-day open", "blank clears it");
    assert.equal((await call("/api/screens?preset=ipo", { cookie: me })).json.rows[0].ipo.baseKind, "issue price", "NSE's price for the other stock is untouched");
    // a second build call has nothing left to fetch
    const before = hits.files; await call("/api/screens/build", { cookie: me, body: {} }); await new Promise(r => setTimeout(r, 400)); assert.ok(hits.files - before <= 1, `no re-read of old days (${hits.files - before})`);
  } finally { child.kill("SIGTERM"); await new Promise(r => child.once("exit", r)); fake.close(); await fs.rm(dataDir, { recursive: true, force: true }); }
});
