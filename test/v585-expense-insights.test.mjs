import test from "node:test";
import assert from "node:assert/strict";
import net from "node:net";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { expenseInsights, comparisonMonths, shiftMonth, daysIn } from "../expinsights.mjs";

const E = (date, item, amount, category) => ({ id: `x${date.replace(/-/g, "")}${item.length}${amount}`, date, item, amount, mode: "GPay", category, note: null });
const M = entries => ({ income: [], plan: [{ name: "Rent", amount: 40000, type: "needs" }], entries });
const months = {
  "2026-08": M([E("2026-08-03", "Grocery DMart", 9000, "Groceries"), E("2026-08-10", "Swiggy", 2000, "Food delivery & eating out")]),
  "2026-09": M([E("2026-09-03", "Grocery DMart", 10000, "Groceries"), E("2026-09-12", "Swiggy", 3000, "Food delivery & eating out")]),
  "2026-10": M([E("2026-10-02", "Grocery DMart", 11000, "Groceries"), E("2026-10-05", "Swiggy", 1500, "Food delivery & eating out"), E("2026-10-20", "Swiggy", 1500, "Food delivery & eating out"), E("2026-10-25", "PVR movie", 1200, "Entertainment")]),
  "2026-11": M([E("2026-11-02", "Grocery DMart", 10500, "Groceries"), E("2026-11-04", "swiggy ", 1800, "Food delivery & eating out"), E("2026-11-09", "Swiggy", 2200, "Food delivery & eating out"), E("2026-11-15", "Zomato", 2500, "Food delivery & eating out"), E("2026-11-21", "Flight to Goa", 14800, "Travel")]),
  "2025-11": M([E("2025-11-05", "Grocery DMart", 8000, "Groceries")])
};

test("expense insights: month against last month, the usual and last year; what drove each change", () => {
  assert.equal(shiftMonth("2026-01", -1), "2025-12"); assert.equal(daysIn("2028-02"), 29);
  const r = expenseInsights(months, "2026-11", { vs: "prev", today: "2026-12-01" });
  assert.equal(r.inProgress, false); assert.deepEqual(r.compare.months, ["2026-10"]);
  assert.deepEqual([r.totals.spent, r.totals.then, r.totals.diff, r.totals.count], [31800, 15200, 16600, 5]);
  // budget lines (rent) are not counted: daily spends only
  assert.equal(r.trend.at(-1).spent, 31800);
  const food = r.categories.find(c => c.key === "Food delivery & eating out");
  assert.deepEqual([food.now, food.then, food.diff, food.nowCount, food.thenCount], [6500, 3000, 3500, 3, 2]);
  // "swiggy " and "Swiggy" are one item; Zomato is new
  assert.deepEqual(food.drivers.map(d => [d.name, d.diff, d.nowCount, d.thenCount]), [["Zomato", 2500, 1, 0], ["Swiggy", 1000, 2, 2]]);
  const travel = r.categories.find(c => c.key === "Travel"); assert.equal(travel.isNew, true);
  assert.deepEqual(r.more.map(c => c.key), ["Travel", "Food delivery & eating out"]);
  assert.deepEqual(r.less.map(c => [c.key, c.diff]), [["Entertainment", -1200], ["Groceries", -500]]);
  assert.match(r.notes[0].text, /₹31,800, ₹16,600 \(109.2%\) more than Oct/); assert.equal(r.notes[0].tone, "up");
  assert.ok(r.notes.some(n => /Travel is new this month: ₹14,800, mostly Flight to Goa/.test(n.text)));
  assert.ok(r.notes.some(n => /Entertainment down ₹1,200: none this month, against ₹1,200/.test(n.text)));
  assert.deepEqual(r.biggest.map(b => b.item), ["Flight to Goa", "Grocery DMart", "Zomato", "Swiggy", "swiggy "]);
  assert.equal(r.topItems[0].name, "Flight to Goa"); assert.equal(r.topItems.find(i => i.name === "Swiggy").count, 2);
  // the usual: average of Aug–Oct (the 3 months before with spends)
  const u = expenseInsights(months, "2026-11", { vs: "avg3", today: "2026-12-01" });
  assert.deepEqual(u.compare.months, ["2026-10", "2026-09", "2026-08"]); assert.equal(u.totals.then, Math.round((15200 + 13000 + 11000) / 3));
  assert.equal(u.categories.find(c => c.key === "Groceries").then, 10000);
  // last year, and any month
  assert.deepEqual(expenseInsights(months, "2026-11", { vs: "lastyear" }).compare.months, ["2025-11"]);
  assert.deepEqual(comparisonMonths(months, "2026-11", "2026-09").months, ["2026-09"]);
  assert.equal(comparisonMonths(months, "2026-11", "2026-07").months.length, 0, "no spends that month");
  // every category over 12 months, most expensive first; months without spends are gaps, not zeros
  assert.deepEqual(r.everyCategory.map(c => c.key).slice(0, 2), ["Groceries", "Travel"]);
  const g = r.everyCategory[0]; assert.equal(g.total, 40500, "Dec 2025 – Nov 2026"); assert.equal(g.perMonth.filter(v => v === null).length, 8); assert.equal(g.avg, 10000);
});

test("expense insights: a month in progress is compared day for day, with the pace and where it ends", () => {
  const ms = { ...months, "2026-12": M([E("2026-12-01", "Grocery DMart", 4000, "Groceries"), E("2026-12-09", "Swiggy", 900, "Food delivery & eating out")]) };
  const r = expenseInsights(ms, "2026-12", { vs: "prev", today: "2026-12-10" });
  assert.deepEqual([r.inProgress, r.upTo], [true, 10]);
  // Nov 1–10: groceries 10,500 + swiggy 1,800 + 2,200
  assert.equal(r.totals.then, 14500); assert.equal(r.totals.thenFull, 31800);
  assert.equal(r.totals.projected, Math.round(4900 * 31800 / 14500));
  assert.equal(r.pace.now.length, 31); assert.equal(r.pace.now[9], 4900); assert.equal(r.pace.now[10], null); assert.equal(r.pace.then[29], 31800);
  assert.match(r.notes[0].text, /So far this month \(10 days\): ₹4,900, ₹9,600 \(66.2%\) less than Nov by the 10th/);
  assert.equal(r.trend.at(-1).partial, true);
  // early in the month: no projection, no wants note
  const e = expenseInsights(ms, "2026-12", { vs: "prev", today: "2026-12-03" });
  assert.equal(e.totals.projected, null); assert.ok(!e.notes.some(n => /Wants/.test(n.text)));
  // nothing to compare with
  const none = expenseInsights({ "2026-12": ms["2026-12"] }, "2026-12", { today: "2026-12-10" });
  assert.equal(none.compare.has, false); assert.equal(none.totals.diff, null); assert.equal(none.more.length, 0);
});

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const freePort = () => new Promise(r => { const s = net.createServer().listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => r(p)); }); });
test("GET /api/expenses/insights reads only this login's spends", async () => {
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "ew-585-")), port = await freePort(), dead = "http://127.0.0.1:9", base = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, ["server.mjs"], { cwd: root, env: { ...process.env, PORT: String(port), DATA_DIR: dataDir, SETUP_CODE: "c585", AUTO_FUNDAMENTALS: "0", KITE_MCP_ENABLED: "0", EOD: "0", BACKUP: "0", ANGEL_PRICES: "0", NSE_BASE: dead, NSE_ARCHIVE_BASE: dead, YAHOO_BASE: dead, YAHOO_CHART_BASE: dead, SCREENER_BASE: dead, STOOQ_BASE: dead, GOOGLE_FINANCE_BASE: dead, AMFI_NAV_URL: `${dead}/x` }, stdio: ["ignore", "pipe", "pipe"] });
  let log = ""; child.stdout.on("data", d => log += d); child.stderr.on("data", d => log += d);
  const call = async (p, { cookie, body } = {}) => { const r = await fetch(`${base}${p}`, { method: body ? "POST" : "GET", headers: { ...(cookie ? { Cookie: cookie } : {}), ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined }); const j = await r.json().catch(() => null); return { status: r.status, json: j, cookie: (r.headers.get("set-cookie") || "").split(";")[0] }; };
  try {
    for (let i = 0; i < 100 && !log.includes("running at"); i++) await new Promise(r => setTimeout(r, 100));
    const ck = (await call("/api/auth/setup", { body: { code: "c585", username: "owner", password: "owner-pass-phrase" } })).cookie;
    const uid = (await call("/api/auth/me", { cookie: ck })).json.user.id;
    await fs.writeFile(path.join(dataDir, "users", uid, "expenses.json"), JSON.stringify({ months }));
    const r = await call("/api/expenses/insights?month=2026-11&vs=avg3", { cookie: ck });
    assert.equal(r.status, 200); assert.equal(r.json.totals.spent, 31800); assert.equal(r.json.compare.key, "avg3");
    assert.equal((await call("/api/expenses/insights?month=2026-11&vs=../x", { cookie: ck })).json.compare.key, "prev", "unknown comparison → last month");
    assert.equal((await call("/api/expenses/insights?month=nope", { cookie: ck })).status, 400);
    assert.equal((await call("/api/expenses/insights?month=2026-11")).status, 401);
  } finally { child.kill(); await fs.rm(dataDir, { recursive: true, force: true }); }
});
