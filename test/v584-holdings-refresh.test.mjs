import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import net from "node:net";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const freePort = () => new Promise(r => { const s = net.createServer().listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => r(p)); }); });

test("Holdings: values at the newest price the app has (not a days-old sync), ⟳ on a row and on the page", async () => {
  // a stand-in Yahoo: today's price for whatever is asked
  const px = { ITC: 312.4, HDFCBANK: 870.5 }, asked = [];
  const yahoo = http.createServer((q, r) => {
    const m = q.url.match(/\/v8\/finance\/chart\/([A-Z0-9&%-]+)\.NS/); const sym = m && decodeURIComponent(m[1]); asked.push(sym);
    if (!px[sym]) { r.writeHead(404); return r.end("{}"); }
    const now = Math.floor(Date.now() / 1000);
    r.writeHead(200, { "Content-Type": "application/json" });
    r.end(JSON.stringify({ chart: { result: [{ meta: { regularMarketPrice: px[sym], regularMarketTime: now, chartPreviousClose: px[sym] - 2 }, timestamp: [now - 86400, now], indicators: { quote: [{ open: [px[sym] - 2, px[sym]], high: [px[sym], px[sym]], low: [px[sym] - 3, px[sym] - 1], close: [px[sym] - 2, px[sym]], volume: [1e6, 1e6] }] } }] } }));
  });
  await new Promise(r => yahoo.listen(0, "127.0.0.1", r));
  const yb = `http://127.0.0.1:${yahoo.address().port}`, dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "ew-584-")), port = await freePort(), dead = "http://127.0.0.1:9", base = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, ["server.mjs"], { cwd: root, env: { ...process.env, PORT: String(port), DATA_DIR: dataDir, SETUP_CODE: "c584", AUTO_FUNDAMENTALS: "0", KITE_MCP_ENABLED: "0", EOD: "0", BACKUP: "0", ANGEL_PRICES: "0", PRICE_SOURCES: "yahoo", NSE_BASE: dead, NSE_ARCHIVE_BASE: dead, YAHOO_BASE: dead, YAHOO_CHART_BASE: yb, SCREENER_BASE: dead, STOOQ_BASE: dead, GOOGLE_FINANCE_BASE: dead, AMFI_NAV_URL: `${dead}/x` }, stdio: ["ignore", "pipe", "pipe"] });
  let log = ""; child.stdout.on("data", d => log += d); child.stderr.on("data", d => log += d);
  const call = async (p, { cookie, body } = {}) => { const r = await fetch(`${base}${p}`, { method: body ? "POST" : "GET", headers: { ...(cookie ? { Cookie: cookie } : {}), ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined }); const t = await r.text(); let json = null; try { json = JSON.parse(t); } catch { /* text */ } return { status: r.status, json, cookie: (r.headers.get("set-cookie") || "").split(";")[0] }; };
  try {
    for (let i = 0; i < 100 && !log.includes("running at"); i++) await new Promise(r => setTimeout(r, 100));
    const ck = (await call("/api/auth/setup", { body: { code: "c584", username: "owner", password: "owner-pass-phrase" } })).cookie;
    const uid = (await call("/api/auth/me", { cookie: ck })).json.user.id, threeDaysAgo = new Date(Date.now() - 3 * 864e5).toISOString();
    await fs.writeFile(path.join(dataDir, "users", uid, "kite-holdings.json"), JSON.stringify({ accounts: {
      "zerodha:ZY1": { broker: "zerodha", label: "Zerodha · Me", syncedAt: threeDaysAgo, holdings: [{ symbol: "ITC", exchange: "NSE", qty: 100, avgPrice: 304.19, lastPrice: 299.1 }, { symbol: "HDFCBANK", exchange: "NSE", qty: 10, avgPrice: 767, lastPrice: 857.25 }] },
      "csv:ind": { broker: "indmoney", label: "INDmoney import", via: "csv", syncedAt: threeDaysAgo, holdings: [{ symbol: "ITC", exchange: "NSE", qty: 50, avgPrice: 280, lastPrice: 299.1 }] } } }));
    let v = (await call("/api/holdings", { cookie: ck })).json, itc = v.holdings.find(h => h.symbol === "ITC");
    assert.deepEqual([itc.syncPrice, itc.priceSource, itc.priceAt], [299.1, "broker", threeDaysAgo], "before: the sync's price, and it says so");
    // ⟳ on the ITC row: today's price, the row and totals move to it
    const one = (await call("/api/holdings/refresh", { cookie: ck, body: { symbol: "ITC" } })).json;
    assert.equal(one.refreshed.price, 312.4); assert.equal(one.refreshed.valuation, "not on watchlist");
    itc = one.holdings.find(h => h.symbol === "ITC");
    assert.deepEqual([itc.syncPrice, itc.priceSource, itc.qty, itc.value], [312.4, "live", 150, 46860]);
    assert.ok(Date.now() - Date.parse(itc.priceAt) < 60e3); assert.equal(itc.accounts.length, 2, "both accounts' ITC at today's price");
    assert.equal(one.holdings.find(h => h.symbol === "HDFCBANK").priceSource, "broker", "HDFC Bank not refreshed yet");
    // ⟳ Refresh for all accounts: the imported one can't sync (says why), Zerodha needs its login; prices for both stocks
    const all = (await call("/api/holdings/refresh", { cookie: ck, body: { account: "all" } })).json;
    assert.deepEqual(all.refreshed.synced.map(x => [x.id, x.ok, !!x.skipped]), [["zerodha:ZY1", false, false], ["csv:ind", false, true]]);
    assert.match(all.refreshed.synced[0].error, /log in again/); assert.equal(all.refreshed.prices.asked, 2);
    const hd = all.holdings.find(h => h.symbol === "HDFCBANK"); assert.deepEqual([hd.syncPrice, hd.priceSource], [870.5, "live"]);
    assert.equal(all.totals.value, Math.round((312.4 * 150 + 870.5 * 10) * 100) / 100);
    // one account in view: only its stocks
    const one2 = (await call("/api/holdings/refresh", { cookie: ck, body: { account: "csv:ind" } })).json; assert.equal(one2.refreshed.prices.asked, 1);
    assert.equal((await call("/api/holdings/refresh", { cookie: ck, body: { account: "gone" } })).status, 400);
    assert.equal((await call("/api/holdings/refresh", { cookie: ck, body: { symbol: "../x" } })).status, 400);
  } finally { child.kill(); yahoo.close(); await fs.rm(dataDir, { recursive: true, force: true }); }
});
