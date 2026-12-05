import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import net from "node:net";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parseScreener, parseRanges, parseMedianChart } from "../screener.mjs";
import { fiveRules, garp, kindOf, qualityView, sanitizeSettings, DEFAULTS } from "../quality.mjs";

// A Screener.in company page with the parts the screens read
const years = ["Mar 2019", "Mar 2020", "Mar 2021", "Mar 2022", "Mar 2023", "Mar 2024", "Mar 2025", "TTM"];
const tr = (label, vals, plus = false) => `<tr><td class="text">${label}${plus ? '&nbsp;<span class="blank-span">+</span>' : ""}</td>${vals.map(v => `<td>${v}</td>`).join("")}</tr>`;
const table = (heads, rows) => `<table class="data-table"><thead><tr><th></th>${heads.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table>`;
const ranges = (title, v) => `<table class="ranges-table"><tr><th colspan="2">${title}</th></tr>${Object.entries(v).map(([k, x]) => `<tr><td>${k}:</td><td>${x}%</td></tr>`).join("")}</table>`;
const qh = ["Sep 2025", "Dec 2025", "Mar 2026", "Jun 2026"];
export function page({ name, price, pe, roce, roe, mcap, bv, np, sales, eps, eqCap, reserves, borrow, assets, cfo, profit5 = null, sector = "Capital Goods", industry = "Cables - Electricals", npa = null, borrowLabel = "Borrowings" }) {
  const li = (n, v) => `<li class="flex"><span class="name">${n}</span><span class="nowrap value"><span class="number">${v}</span></span></li>`;
  return `<html><body data-company-id="11" data-warehouse-id="22"><h1 class="h2 shrink-text">${name}</h1>
<ul id="top-ratios">${li("Market Cap", mcap)}${li("Current Price", price)}${pe ? li("Stock P/E", pe) : ""}${li("Book Value", bv)}${roce !== null ? li("ROCE", roce) : ""}${li("ROE", roe)}</ul>
<section id="peers"><p class="sub"><a href="/market/IN07/">${sector}</a> <a href="/market/IN07/IN0701/">${industry}</a></p></section>
<section id="quarters">${table(qh, [tr("Sales", [10, 11, 12, 13], true), tr("Net Profit", [1, 1, 1, 1], true), ...(npa ? [tr("Gross NPA %", [1.9, 1.8, 1.7, 1.6]), tr("Net NPA %", npa)] : [])])}</section>
<section id="profit-loss">${table(years, [tr("Sales", sales, true), tr("Net Profit", np, true), tr("EPS in Rs", eps), tr("Depreciation", years.map(() => 1))])}
${profit5 !== null ? ranges("Compounded Profit Growth", { "10 Years": 20, "5 Years": profit5, "3 Years": 22, TTM: 15 }) : ""}${ranges("Return on Equity", { "10 Years": 20, "5 Years": 21, "3 Years": 22, "Last Year": roe })}</section>
<section id="balance-sheet">${table(years.slice(0, 7), [tr("Equity Capital", Array(7).fill(eqCap)), tr("Reserves", reserves), tr(borrowLabel, borrow, true), tr("Total Liabilities", assets), tr("Fixed Assets", [5, 6, 7, 8, 9, 10, 11], true), tr("Total Assets", assets)])}</section>
<section id="cash-flow">${table(years.slice(0, 7), [tr("Cash from Operating Activity", cfo, true)])}</section>
</body></html>`;
}
const POLY = { name: "Polycab India Ltd", price: 7000, pe: 37, roce: 33, roe: 25, mcap: "1,05,000", bv: 600, np: [500, 760, 880, 910, 1280, 1800, 2020, 2200], sales: [8000, 8800, 8900, 12200, 14100, 18000, 22400, 24000], eps: [34, 51, 59, 61, 85, 120, 134, 146], eqCap: 150, reserves: [3000, 3600, 4400, 5200, 6300, 7900, 9800], borrow: [100, 80, 60, 150, 120, 100, 200], assets: [5000, 6000, 7000, 8000, 9500, 11500, 14000], cfo: [300, 900, 400, 700, 1500, 1200, 1900], profit5: 24 };
const TCS = { ...POLY, name: "Tata Consultancy Services Ltd", pe: 16.5, roce: 63, roe: 52, mcap: "11,00,000", sector: "IT - Software", industry: "Computers - Software", profit5: 9, borrow: [7000, 8000, 7500, 8000, 8000, 8000, 9000], reserves: [80000, 80000, 80000, 80000, 80000, 80000, 80000], eqCap: 362 };
const ICICI = { ...POLY, name: "ICICI Bank Ltd", pe: 18, roce: null, roe: 15.9, mcap: "11,00,000", bv: 400, sector: "Banks", industry: "Private Sector Bank", profit5: 25.4, npa: [0.5, 0.45, 0.4, 0.3], borrowLabel: "Borrowing", np: [4000, 8000, 16000, 23000, 32000, 42000, 47000, 50000], assets: [1100000, 1200000, 1400000, 1600000, 1800000, 2100000, 2500000] };

test("Screener page: 5-year profit growth, debt / equity, ROA, net NPA, EPS growth; ranges and the median P/E line", () => {
  const { entry } = parseScreener(page(POLY), { marketSymbol: "POLYCAB" });
  assert.equal(entry.profitCagr5, 24, "Screener's own Compounded Profit Growth, 5 years");
  assert.equal(entry.debtToEquity, Math.round(200 / (150 + 9800) * 100) / 100);
  assert.equal(entry.roa, Math.round(2020 / ((11500 + 14000) / 2) * 100 * 100) / 100);
  assert.equal(entry.epsCagr3, Math.round((Math.pow(134 / 61, 1 / 3) - 1) * 1000) / 10);
  assert.equal(entry.roe5, 21); assert.ok(entry.salesCagr5 > 0); assert.equal(entry.netNpa, undefined);
  const noRanges = parseScreener(page({ ...POLY, profit5: null }), { marketSymbol: "POLYCAB" }).entry;
  assert.equal(noRanges.profitCagr5, Math.round((Math.pow(2020 / 760, 1 / 5) - 1) * 1000) / 10, "worked out from the yearly table when the ranges are missing");
  const bank = parseScreener(page(ICICI), { marketSymbol: "ICICIBANK" }).entry;
  assert.equal(bank.netNpa, 0.3); assert.equal(bank.grossNpa, 1.6); assert.equal(kindOf(bank), "bank");
  assert.equal(bank.roa, Math.round(47000 / ((2100000 + 2500000) / 2) * 100 * 100) / 100);
  assert.deepEqual(parseRanges(page(POLY))["Compounded Profit Growth"], { "10 Years": 20, "5 Years": 24, "3 Years": 22, TTM: 15 });
  assert.equal(parseMedianChart({ datasets: [{ metric: "Price to Earning", values: [["2026-12-01", "37"]] }, { metric: "Median PE", label: "Median PE = 45.2", values: [["2021-12-01", 45.2], ["2026-12-01", "45.2"]] }] }), 45.2);
  assert.equal(parseMedianChart({ datasets: [{ metric: "Median PBV", values: [["2026-12-01", 3.2]] }] }, "pb"), 3.2);
  assert.equal(parseMedianChart({ datasets: [] }), null);
});

test("5-rule check on the reels' numbers: Polycab passes all 5, TCS misses profit growth, Bajaj Finance on NBFC rules, ICICI on bank rules", () => {
  const poly = fiveRules({ roe: 25, roce: 33, debtToEquity: 0.02, pe: 37, pe5y: 45, profitCagr5: 24, sector: "Capital Goods" });
  assert.equal(poly.kind, "general"); assert.equal(poly.verdict, "Passes all 5"); assert.deepEqual(poly.rules.map(r => r.key), ["roe", "roce", "de", "pe", "profit5"]);
  const tcs = fiveRules({ roe: 52, roce: 63, debtToEquity: 0.11, pe: 16.5, pe5y: 28.4, profitCagr5: 9, industry: "Computers - Software" });
  assert.equal(tcs.verdict, "Misses one: Profit CAGR (5Y)"); assert.deepEqual(tcs.missed, ["Profit CAGR (5Y)"]);
  const bajaj = fiveRules({ roe: 22, profitCagr5: 34.2, pe: 26.4, pe5y: 44.7, debtToEquity: 3.72, roce: 10.9, sector: "Finance", industry: "Non Banking Financial Company (NBFC)", profile: "financial" });
  assert.equal(bajaj.kind, "nbfc"); assert.equal(bajaj.verdict, "Passes all 5"); assert.deepEqual(bajaj.rules.map(r => r.key), ["roe", "profit5", "pe", "de", "roce"]);
  const icici = fiveRules({ roe: 15.9, roa: 1.8, netNpa: 0.3, profitCagr5: 25.4, pb: 3, pb5y: 3.3, sector: "Banks", industry: "Private Sector Bank" });
  assert.equal(icici.kind, "bank"); assert.equal(icici.verdict, "Passes all 5");
  // no 5-year median yet: unknown, not a fail
  const unk = fiveRules({ roe: 25, roce: 33, debtToEquity: 0.02, pe: 37, profitCagr5: 24 });
  assert.equal(unk.rules.find(r => r.key === "pe").pass, null); assert.equal(unk.verdict, "4 of 4 known");
  // Pidilite: everything strong, P/E 60 above its median
  assert.equal(fiveRules({ roe: 23.9, roce: 31, debtToEquity: 0.03, pe: 60, pe5y: 75, profitCagr5: 17 }).passed, 5);
  assert.equal(fiveRules({ roe: 23.9, roce: 31, debtToEquity: 0.03, pe: 60, pe5y: 55, profitCagr5: 17 }).verdict, "Misses one: P/E");
  // insurers / AMCs are checked as companies; housing finance as an NBFC
  assert.equal(kindOf({ industry: "Asset Management Company", profile: "financial" }), "general");
  assert.equal(kindOf({ industry: "Housing Finance Company" }), "nbfc");
  // your own thresholds (the other slide's debt / equity under 1.5)
  const loose = sanitizeSettings({ general: { de: 1.5 } });
  assert.equal(fiveRules({ roe: 18, roce: 22, debtToEquity: 1.2, pe: 20, pe5y: 25, profitCagr5: 12 }, loose).passed, 5);
  assert.equal(sanitizeSettings({ general: { roe: "abc" } }).general.roe, DEFAULTS.general.roe);
});

test("GARP: PEG on the lower of 3- and 5-year growth, real sales growth, ROE, low debt, P/E not above its history, cash", () => {
  const g = garp({ pe: 22, profitCagr5: 26, profitCagr3: 24, salesCagr3: 18, roe: 21, debtToEquity: 0.1, pe5y: 30, cfoToProfit3: 0.9 });
  assert.equal(g.growth, 24); assert.equal(g.peg, 0.92); assert.equal(g.passed, 7); assert.equal(g.core, true);
  const pricey = garp({ pe: 60, profitCagr5: 17, profitCagr3: 18, salesCagr3: 12, roe: 24, debtToEquity: 0.03, pe5y: 75, cfoToProfit3: 1 });
  assert.equal(pricey.peg, 3.53); assert.equal(pricey.core, false); assert.deepEqual(pricey.missed, ["PEG"]);
  const spike = garp({ pe: 10, profitCagr5: 80, profitCagr3: 60, salesCagr3: 8, roe: 30, debtToEquity: 0.2, sectorPe: 20, cfoToProfit3: 0.3 });
  assert.deepEqual(spike.missed, ["Earnings growth", "Sales growth (3Y)", "Cash conversion"], "a one-off profit jump isn't growth");
  assert.equal(spike.rules.find(r => r.key === "value").sub, "its industry 20×");
  const bank = garp({ pe: 18, profitCagr5: 25, profitCagr3: 20, salesCagr3: 15, roe: 16, sector: "Banks" });
  assert.deepEqual(bank.rules.map(r => r.key), ["peg", "growth", "sales", "roe", "value"], "lenders skip debt and cash");
  // page: filters by size band and "mine"
  const stocks = Array.from({ length: 300 }, (_, i) => ({ symbol: `S${i}`, facts: { marketCap: 300000 - i * 100, roe: 25, roce: 33, debtToEquity: 0.1, pe: 20, pe5y: 30, profitCagr5: i % 2 ? 15 : 5 } }));
  stocks.push({ symbol: "MINE", mine: true, facts: { marketCap: 100, roe: 25, roce: 33, debtToEquity: 0.1, pe: 20, pe5y: 30, profitCagr5: 15 } });
  assert.equal(qualityView(stocks, { size: "large" }).length, 50); assert.equal(qualityView(stocks, { size: "mid" }).length, 75);
  assert.deepEqual(qualityView(stocks, { size: "mine" }).map(r => r.symbol), ["MINE"]);
  assert.equal(qualityView(stocks, { size: "large", show: "near" }).length, 100);
});

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const freePort = () => new Promise(r => { const s = net.createServer().listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => r(p)); }); });
test("server: the background check reads Nifty 500 + your stocks from Screener.in, the page filters them, Check a stock works", async () => {
  const pages = { POLYCAB: page(POLY), TCS: page(TCS), ICICIBANK: page(ICICI), KEI: page({ ...POLY, name: "KEI Industries Ltd", mcap: "40,000" }) }, hits = [];
  const median = { POLYCAB: 45, TCS: 28, ICICIBANK: 19, KEI: 42 };
  let current = null;
  const scr = http.createServer((q, r) => {
    hits.push(q.url);
    if (q.url.includes("/company/BLOCKED/")) { r.writeHead(429); return r.end(); }
    const m = q.url.match(/^\/company\/([A-Z&-]+)\//); if (m) { current = m[1]; if (!pages[m[1]]) { r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": "text/html" }); return r.end(pages[m[1]]); }
    if (q.url.includes("/chart/")) {
      const pb = /PBV/.test(q.url); r.writeHead(200, { "Content-Type": "application/json" });
      return r.end(JSON.stringify({ datasets: [{ metric: pb ? "Price to book value" : "Price to Earning", values: [["2026-12-01", 30]] }, { metric: pb ? "Median PBV" : "Median PE", values: [["2026-12-01", pb ? 3.3 : median[current]]] }] }));
    }
    r.writeHead(404); r.end();
  });
  await new Promise(r => scr.listen(0, "127.0.0.1", r));
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "ew-589-")), port = await freePort(), dead = "http://127.0.0.1:9", base = `http://127.0.0.1:${port}`;
  await fs.writeFile(path.join(dataDir, "index-cache.json"), JSON.stringify({ lists: { NIFTY500: { name: "NIFTY 500", at: Date.now() + 864e5, rows: [["POLYCAB", 6e4], ["TCS", 5e5], ["ICICIBANK", 9e5]].map(([symbol, ffmc]) => ({ symbol, ffmc })) } }, all: null }));
  const child = spawn(process.execPath, ["server.mjs"], { cwd: root, env: { ...process.env, PORT: String(port), DATA_DIR: dataDir, SETUP_CODE: "c589", AUTO_FUNDAMENTALS: "0", KITE_MCP_ENABLED: "0", EOD: "0", BACKUP: "0", ANGEL_PRICES: "0", NSE_BASE: dead, NSE_ARCHIVE_BASE: dead, YAHOO_BASE: dead, YAHOO_CHART_BASE: dead, SCREENER_BASE: `http://127.0.0.1:${scr.address().port}`, STOOQ_BASE: dead, GOOGLE_FINANCE_BASE: dead, AMFI_NAV_URL: `${dead}/x`, QUALITY_SPACING_MS: "0" }, stdio: ["ignore", "pipe", "pipe"] });
  let log = ""; child.stdout.on("data", d => log += d); child.stderr.on("data", d => log += d);
  const call = async (p, { cookie, body } = {}) => { const r = await fetch(`${base}${p}`, { method: body ? "POST" : "GET", headers: { ...(cookie ? { Cookie: cookie } : {}), ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, json: await r.json().catch(() => null), cookie: (r.headers.get("set-cookie") || "").split(";")[0] }; };
  try {
    for (let i = 0; i < 100 && !log.includes("running at"); i++) await new Promise(r => setTimeout(r, 100));
    const ck = (await call("/api/auth/setup", { body: { code: "c589", username: "owner", password: "owner-pass-phrase" } })).cookie;
    const uid = (await call("/api/auth/me", { cookie: ck })).json.user.id;
    await fs.writeFile(path.join(dataDir, "users", uid, "watchlist.json"), JSON.stringify([{ id: 1, company: "KEI Industries", ticker: "KEI", marketSymbol: "KEI" }]));
    let v = (await call("/api/quality?mode=rules&show=all", { cookie: ck })).json;
    assert.equal(v.progress.universe, 4); assert.equal(v.progress.checked, 0); assert.equal(v.progress.running, false, "no automatic fetching in tests");
    await call("/api/quality/run", { cookie: ck, body: {} });
    for (let i = 0; i < 120; i++) { await new Promise(r => setTimeout(r, 250)); v = (await call("/api/quality?mode=rules&show=all", { cookie: ck })).json; if (!v.progress.running && v.progress.checked === 4) break; }
    assert.equal(v.progress.checked, 4, log.slice(-500));
    const by = Object.fromEntries(v.rows.map(r => [r.symbol, r]));
    assert.equal(by.POLYCAB.verdict, "Passes all 5"); assert.equal(by.TCS.verdict, "Misses one: Profit CAGR (5Y)");
    assert.equal(by.ICICIBANK.kind, "bank"); assert.equal(by.ICICIBANK.rules.find(r => r.key === "npa").value, 0.3); assert.equal(by.KEI.mine, true);
    assert.ok(hits.some(u => /PBV/.test(u)), "P/B history fetched for the bank");
    const order = [...new Set(hits.map(u => u.match(/^\/company\/([A-Z&-]+)\//)?.[1]).filter(Boolean))];
    assert.deepEqual(order, ["KEI", "ICICIBANK", "TCS", "POLYCAB"], "your stocks first, then the Nifty 500 biggest first");
    assert.ok(!hits.some(u => u.includes("/peers/")), "no industry-peers request in the background check");
    const pass = (await call("/api/quality?mode=rules", { cookie: ck })).json; assert.ok(pass.rows.every(r => r.passed === r.total));
    assert.deepEqual((await call("/api/quality?mode=rules&size=mine&show=all", { cookie: ck })).json.rows.map(r => r.symbol), ["KEI"]);
    const g = (await call("/api/quality?mode=garp&show=all", { cookie: ck })).json; assert.ok(g.rows.every(r => "peg" in r));
    // Check a stock: from the cache, and a new one read on the spot
    const one = (await call("/api/quality/stock?symbol=tcs", { cookie: ck })).json; assert.equal(one.rules.verdict, "Misses one: Profit CAGR (5Y)"); assert.ok(one.garp.rules.length >= 5);
    pages.HEROMOTOCO = page({ ...POLY, name: "Hero MotoCorp Ltd", pe: 18.3, roce: 35.2, roe: 28.1, profit5: 12.2 }); median.HEROMOTOCO = 20;
    const hero = (await call("/api/quality/stock?symbol=HEROMOTOCO", { cookie: ck })).json; assert.equal(hero.rules.verdict, "Passes all 5");
    assert.equal((await call("/api/quality/stock?symbol=NOPE", { cookie: ck })).status, 502);
    // your own rules
    const s = (await call("/api/quality/settings", { cookie: ck, body: { general: { profit5: 8 } } })).json.settings; assert.equal(s.general.profit5, 8);
    assert.equal((await call("/api/quality?mode=rules&show=all", { cookie: ck })).json.rows.find(r => r.symbol === "TCS").verdict, "Passes all 5");
    // Screener.in says slow down: Check a stock queues it first instead of failing
    const blocked = await call("/api/quality/stock?symbol=BLOCKED", { cookie: ck }); assert.equal(blocked.status, 202); assert.equal(blocked.json.queued, true); assert.ok(blocked.json.until > Date.now());
    const later = await call("/api/quality/stock?symbol=ITC", { cookie: ck }); assert.equal(later.status, 202, "still paused: queued too");
    const st = JSON.parse(await fs.readFile(path.join(dataDir, "quality-cache.json"), "utf8")); assert.deepEqual(st.first, ["ITC", "BLOCKED"]);
  } finally { child.kill(); scr.close(); await fs.rm(dataDir, { recursive: true, force: true }); }
});
