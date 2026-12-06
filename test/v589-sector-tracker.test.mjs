import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { parseTrackerText, resolveName, entryLevels, groupSummary } from "../sectortracker.mjs";
import { startTestServer } from "../scripts/testserver.mjs";

const LIST = ` STOCKS TO TRACK SECTOR-WISE

1. Optical Fiber
* Sterlite Technologies
* HFCL

2. GPUs & Supercomputers
* ESDS
* E2E Networks, Netweb Technologies

4. Pharma / CDMO
* Divis Labs
* Kwality Pharma
* Beta Drugs
* Aarti Pharma

11. Power Infrastructure
* GE Vernova T&D
* Yash High Voltage
* Siemens India
* Siemens Energy
* Hitachi Energy India`;
const MASTER = [["STLTECH", "Sterlite Technologies Limited"], ["HFCL", "HFCL Limited"], ["E2E", "E2E Networks Limited"], ["NETWEB", "Netweb Technologies India Limited"], ["DIVISLAB", "Divi's Laboratories Limited"],
  ["GLAND", "Gland Pharma Limited"], ["BETA", "Beta Drugs Limited"], ["AARTIDRUGS", "Aarti Drugs Limited"], ["AARTIPHARM", "Aarti Pharmalabs Limited"], ["AARTIIND", "Aarti Industries Limited"], ["GVT&D", "GE Vernova T&D India Limited"],
  ["SIEMENS", "Siemens Limited"], ["ENRIN", "Siemens Energy India Limited"], ["POWERINDIA", "Hitachi Energy India Limited"]].map(([symbol, name]) => ({ symbol, name, exchange: "NSE" }))
  .concat([{ symbol: "YASHHV", name: "Yash Highvoltage Limited", exchange: "BSE" }]);
// daily bars: a steady climb that pauses just under its high (near breakout), or a slide (downtrend)
function bars(kind, n = 300) {
  const out = [], t0 = Math.floor(Date.now() / 1000) - n * 86400; let p = 100;
  for (let i = 0; i < n; i++) {
    const step = kind === "down" ? -0.002 : i < n - 15 ? 0.003 : 0, wob = Math.sin(i / 3) * 0.004;
    p *= 1 + step; const c = p * (1 + wob); out.push({ t: t0 + i * 86400, o: c, h: c * 1.004, l: c * 0.996, c });
  }
  if (kind === "near") { const top = Math.max(...out.slice(-60, -1).map(b => b.h)); out.at(-1).c = top * 0.985; out.at(-1).h = out.at(-1).c * 1.002; }
  return out;
}

test("a pasted sector list becomes sectors and names", () => {
  const g = parseTrackerText(LIST);
  assert.deepEqual(g.map(x => x.title), ["Optical Fiber", "GPUs & Supercomputers", "Pharma / CDMO", "Power Infrastructure"]);
  assert.deepEqual(g[1].names, ["ESDS", "E2E Networks", "Netweb Technologies"]); // comma lists split, the title line ignored
  assert.deepEqual(parseTrackerText("Pharma:\n- Laurus Labs\n## Auto\nTVS Motor, Bajaj Auto").map(x => [x.title, x.names.length]), [["Pharma", 1], ["Auto", 2]]);
  assert.deepEqual(parseTrackerText(""), []);
});

test("names match listed symbols, and a sector word alone is no match", () => {
  const r = n => resolveName(MASTER, n);
  assert.equal(r("Sterlite Technologies").symbol, "STLTECH");
  assert.equal(r("Divis Labs").symbol, "DIVISLAB");
  assert.equal(r("Yash High Voltage").symbol, "YASHHV");
  assert.equal(r("Yash High Voltage").exchange, "BSE");
  assert.equal(r("Beta Drugs").symbol, "BETA");
  assert.equal(r("Aarti Pharma").symbol, "AARTIPHARM");
  assert.equal(r("Siemens India").symbol, "SIEMENS");
  assert.equal(r("Siemens Energy").symbol, "ENRIN");
  assert.equal(r("GE Vernova T&D").symbol, "GVT&D");
  assert.equal(r("HFCL").symbol, "HFCL");
  assert.equal(r("Kwality Pharma").status, "none"); // not Gland Pharma
  assert.equal(r("ESDS").status, "none");
});

test("entry levels: breakout trigger, pull-back zone, stop and status", () => {
  const near = entryLevels(bars("near"));
  assert.equal(near.trend, "up");
  assert.equal(near.status, "near-breakout");
  assert.ok(near.trigger > near.price && near.stop < near.price);
  assert.ok(near.zone[0] <= near.zone[1]);
  assert.ok(near.risk > 0 && near.risk < 20);
  const down = entryLevels(bars("down"));
  assert.equal(down.trend, "down");
  assert.equal(down.status, "downtrend");
  assert.equal(down.zone, null);
  assert.equal(entryLevels(bars("up", 10)), null); // too little history
  const s = groupSummary([{ levels: near }, { levels: down }, { levels: null }]);
  assert.deepEqual([s.stocks, s.priced, s.up, s.near], [3, 2, 1, 1]);
});

test("Sector tracker: import, fix a name, rearrange, chart lines and TradingView export", async () => {
  process.env.TRACKER_FETCH = "0";
  const s = await startTestServer({ prefix: "ew-tk-test-" });
  try {
    const filler = Array.from({ length: 520 }, (_, i) => ({ symbol: `FILL${i}`, name: `Placeholder Trading ${i} Limited`, exchange: "NSE" }));
    await fs.writeFile(path.join(s.dataDir, "scrip-master.json"), JSON.stringify({ fetchedAt: Date.now(), source: "test", list: [...MASTER, ...filler] }));
    await fs.mkdir(path.join(s.dataDir, "tracker-bars"), { recursive: true });
    await fs.writeFile(path.join(s.dataDir, "tracker-bars", "NSE_STLTECH.json"), JSON.stringify({ at: Date.now(), bars: bars("near") }));
    await fs.writeFile(path.join(s.dataDir, "tracker-bars", "NSE_E2E.json"), JSON.stringify({ at: Date.now(), bars: bars("down") }));
    const get = p => fetch(s.base + p, { headers: { Cookie: s.cookie } });
    const post = async (p, b) => { const r = await fetch(s.base + p, { method: "POST", headers: { "Content-Type": "application/json", Cookie: s.cookie }, body: JSON.stringify(b) }); return { status: r.status, body: await r.json() }; };

    assert.deepEqual((await (await get("/api/tracker")).json()).groups, []);
    assert.equal((await post("/api/tracker/import", { text: "nothing here" })).status, 400);
    let { status, body: d } = await post("/api/tracker/import", { text: LIST });
    assert.equal(status, 200);
    assert.equal(d.groups.length, 4);
    assert.equal(d.stocks, 14);
    const fiber = d.groups[0], stl = fiber.rows.find(r => r.symbol === "STLTECH");
    assert.equal(stl.levels.status, "near-breakout");
    assert.equal(d.groups[1].rows.find(r => r.symbol === "E2E").levels.status, "downtrend");
    const kwality = d.groups[2].rows.find(r => r.input === "Kwality Pharma");
    assert.equal(kwality.symbol, null);

    // adding the same list again merges (no duplicates); replace starts over
    ({ body: d } = await post("/api/tracker/import", { text: LIST, mode: "add" }));
    assert.equal(d.stocks, 14);
    // pick a symbol by hand, mark one unlisted, add and remove stocks
    const pharma = d.groups[2];
    ({ body: d } = await post("/api/tracker/item", { groupId: pharma.id, itemId: kwality.id, symbol: "kwality", exchange: "NSE", name: "Kwality Pharmaceuticals" }));
    assert.equal(d.groups[2].rows.find(r => r.id === kwality.id).symbol, "KWALITY");
    const esds = d.groups[1].rows.find(r => r.input === "ESDS");
    ({ body: d } = await post("/api/tracker/item", { groupId: d.groups[1].id, itemId: esds.id, unlisted: true }));
    assert.equal(d.groups[1].rows.find(r => r.id === esds.id).status, "unlisted");
    ({ body: d } = await post("/api/tracker/item", { groupId: fiber.id, add: "Gland Pharma, Hitachi Energy India" }));
    assert.deepEqual(d.groups[0].rows.map(r => r.symbol), ["STLTECH", "HFCL", "GLAND", "POWERINDIA"]);
    ({ body: d } = await post("/api/tracker/item", { groupId: fiber.id, itemId: d.groups[0].rows[2].id, remove: true }));
    assert.equal(d.groups[0].rows.length, 3);
    assert.equal((await post("/api/tracker/item", { groupId: fiber.id, symbol: "bad symbol!" })).status, 400);

    // sectors: rename, move, add, remove
    ({ body: d } = await post("/api/tracker/group", { groupId: fiber.id, title: "Optical fibre" }));
    assert.equal(d.groups[0].title, "Optical fibre");
    ({ body: d } = await post("/api/tracker/group", { groupId: fiber.id, move: 1 }));
    assert.equal(d.groups[1].id, fiber.id);
    ({ body: d } = await post("/api/tracker/group", { add: "Defence" }));
    assert.equal(d.groups.at(-1).title, "Defence");
    ({ body: d } = await post("/api/tracker/group", { groupId: d.groups.at(-1).id, remove: true }));
    assert.equal(d.groups.length, 4);

    // the chart shows the tracker's breakout, zone and stop lines
    const chart = await (await get("/api/chart?symbol=STLTECH&exchange=NSE&tf=6M")).json();
    const kinds = (chart.levels || []).filter(l => /Breakout|Pull-back zone|Tracker stop/.test(l.label)).map(l => l.kind);
    assert.ok(kinds.includes("target") && kinds.includes("zone") && kinds.includes("stop"), JSON.stringify(chart.levels));
    assert.ok(chart.bars?.length > 20, "the chart falls back to the tracker's saved history");

    // TradingView watchlist: one ### section per sector, exchange prefixes, & written as _
    const tv = await get("/api/tracker/tradingview");
    assert.match(tv.headers.get("content-disposition"), /attachment/);
    const text = await tv.text();
    assert.match(text, /###GPUs & Supercomputers,NSE:E2E,NSE:NETWEB/);
    assert.match(text, /NSE:GVT_D/);
    assert.match(text, /BSE:YASHHV/);
    assert.doesNotMatch(text, /ESDS/);

    // replace
    ({ body: d } = await post("/api/tracker/import", { text: "Cooling:\n* HFCL", mode: "replace" }));
    assert.deepEqual(d.groups.map(g => g.title), ["Cooling"]);
  } finally { await s.stop(); delete process.env.TRACKER_FETCH; }
});

test("symbols listed with their NSE series (HFCL-BE) become the bare symbol, here and in saved tracker rows", async () => {
  const { cleanMasterList } = await import("../scripmaster.mjs");
  const out = cleanMasterList([{ symbol: "HFCL-BE", name: "Hfcl", exchange: "NSE" }, { symbol: "STLTECH-BE", name: "Old", exchange: "NSE" }, { symbol: "STLTECH", name: "Sterlite Technologies", exchange: "NSE" }, { symbol: "BAJAJ-AUTO", name: "Bajaj Auto", exchange: "NSE" }, { symbol: "NAM-INDIA", name: "Nippon", exchange: "NSE" }]);
  assert.deepEqual(out.map(x => x.symbol), ["HFCL", "STLTECH", "BAJAJ-AUTO", "NAM-INDIA"]);
  assert.equal(out[1].name, "Sterlite Technologies"); // the regular-series entry wins
  process.env.TRACKER_FETCH = "0";
  const s = await startTestServer({ prefix: "ew-tk-be-" });
  try {
    const filler = Array.from({ length: 520 }, (_, i) => ({ symbol: `FILL${i}`, name: `Placeholder Trading ${i} Limited`, exchange: "NSE" }));
    await fs.writeFile(path.join(s.dataDir, "scrip-master.json"), JSON.stringify({ fetchedAt: Date.now(), source: "Zerodha instrument list (NSE + BSE)", list: [{ symbol: "HFCL-BE", name: "Hfcl", exchange: "NSE", token: 5 }, { symbol: "STLTECH-BE", name: "Sterlite Technologies", exchange: "NSE", token: 6 }, ...filler] }));
    const post = async (p, b) => (await fetch(s.base + p, { method: "POST", headers: { "Content-Type": "application/json", Cookie: s.cookie }, body: JSON.stringify(b) })).json();
    let d = await post("/api/tracker/import", { text: "Optical Fiber\n* Sterlite Technologies\n* HFCL" });
    assert.deepEqual(d.groups[0].rows.map(r => r.symbol), ["STLTECH", "HFCL"]);
    // a row saved earlier as STLTECH-BE is shown and saved as STLTECH
    const userDir = path.dirname((await fs.readdir(s.dataDir, { recursive: true })).map(f => path.join(s.dataDir, f)).find(f => f.endsWith("tracker.json")));
    const file = path.join(userDir, "tracker.json"), t = JSON.parse(await fs.readFile(file, "utf8"));
    t.groups[0].items[0].symbol = "STLTECH-BE"; await fs.writeFile(file, JSON.stringify(t));
    d = await (await fetch(s.base + "/api/tracker", { headers: { Cookie: s.cookie } })).json();
    assert.equal(d.groups[0].rows[0].symbol, "STLTECH");
    assert.equal(JSON.parse(await fs.readFile(file, "utf8")).groups[0].items[0].symbol, "STLTECH");
    assert.equal(d.groups[0].rows[0].fetching, false);
  } finally { await s.stop(); delete process.env.TRACKER_FETCH; }
});
