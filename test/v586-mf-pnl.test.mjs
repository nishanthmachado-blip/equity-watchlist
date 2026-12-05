import test from "node:test";
import assert from "node:assert/strict";
import net from "node:net";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { normalizeMfHoldings } from "../kite-mcp.mjs";

test("Kite mutual funds: P/L is value − invested, not Kite's pnl field (it sends 0)", () => {
  const [f] = normalizeMfHoldings({ data: [{ folio: "12584539", fund: "KOTAK ARBITRAGE FUND - DIRECT PLAN", tradingsymbol: "INF174K01LC6", quantity: 23530.752, average_price: 42.51, last_price: 43.87, last_price_date: "2026-12-05", pnl: 0 }] });
  assert.equal(f.pnl, Math.round((23530.752 * 43.87 - 23530.752 * 42.51) * 100) / 100);
  const [g] = normalizeMfHoldings({ data: [{ fund: "X", tradingsymbol: "INF000000001", quantity: 10, pnl: 55 }] });
  assert.equal(g.pnl, 55, "no price or cost: the broker's figure is all there is");
});

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const freePort = () => new Promise(r => { const s = net.createServer().listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => r(p)); }); });
test("Mutual funds page: a synced fund already at today's NAV (saved with pnl 0) shows its real P/L", async () => {
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "ew-586-")), port = await freePort(), dead = "http://127.0.0.1:9", base = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, ["server.mjs"], { cwd: root, env: { ...process.env, PORT: String(port), DATA_DIR: dataDir, SETUP_CODE: "c586", AUTO_FUNDAMENTALS: "0", KITE_MCP_ENABLED: "0", EOD: "0", BACKUP: "0", ANGEL_PRICES: "0", NSE_BASE: dead, NSE_ARCHIVE_BASE: dead, YAHOO_BASE: dead, YAHOO_CHART_BASE: dead, SCREENER_BASE: dead, STOOQ_BASE: dead, GOOGLE_FINANCE_BASE: dead, AMFI_NAV_URL: `${dead}/x` }, stdio: ["ignore", "pipe", "pipe"] });
  let log = ""; child.stdout.on("data", d => log += d); child.stderr.on("data", d => log += d);
  const call = async (p, { cookie, body } = {}) => { const r = await fetch(`${base}${p}`, { method: body ? "POST" : "GET", headers: { ...(cookie ? { Cookie: cookie } : {}), ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, json: await r.json().catch(() => null), cookie: (r.headers.get("set-cookie") || "").split(";")[0] }; };
  try {
    for (let i = 0; i < 100 && !log.includes("running at"); i++) await new Promise(r => setTimeout(r, 100));
    const ck = (await call("/api/auth/setup", { body: { code: "c586", username: "owner", password: "owner-pass-phrase" } })).cookie;
    const uid = (await call("/api/auth/me", { cookie: ck })).json.user.id;
    await fs.writeFile(path.join(dataDir, "users", uid, "kite-holdings.json"), JSON.stringify({ accounts: { "zerodha:ZY1": { broker: "zerodha", label: "Zerodha - Nishanth", syncedAt: "2026-12-05T02:00:00Z", holdings: [], mf: [
      { isin: "INF174K01LC6", name: "KOTAK ARBITRAGE FUND - DIRECT PLAN", folio: "12584539", units: 23530.752, avgNav: 42.51, nav: 43.87, navDate: "2026-12-05", invested: 1000302.27, value: 1032294.09, pnl: 0 },
      { isin: "INF789F1AUT5", name: "UTI NIFTY200 MOMENTUM 30 INDEX FUND - DIRECT PLAN", folio: "588363460844", units: 9370.183, avgNav: 22.94, nav: 21.15, navDate: "2026-12-05", invested: 214952, value: 198179.37, pnl: 0 }] } } }));
    const v = (await call("/api/mf", { cookie: ck })).json, by = Object.fromEntries(v.funds.map(f => [f.isin, f]));
    assert.equal(by.INF174K01LC6.pnl, 31991.82); assert.equal(by.INF789F1AUT5.pnl, -16772.63, "losses show too");
    assert.equal(v.totals.pnl, Math.round(1032294.09 + 198179.37) - Math.round(1000302.27 + 214952), "the rows add up to the card");
  } finally { child.kill(); await fs.rm(dataDir, { recursive: true, force: true }); }
});
