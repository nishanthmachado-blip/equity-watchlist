import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { THEME_PRESETS, checkPresets } from "../themepresets.mjs";
import { THEME_ICONS, sanitizeThemePlan } from "../themeplan.mjs";
import { startTestServer } from "../scripts/testserver.mjs";

test("ready-made themes: valid symbols, icons the plan accepts, no duplicates inside a theme", () => {
  assert.ok(THEME_PRESETS.length >= 10);
  for (const p of THEME_PRESETS) {
    assert.ok(THEME_ICONS.includes(p.icon), `${p.name} icon`);
    assert.ok(p.why && p.stocks.length >= 6 && p.stocks.length <= 60, p.name);
    for (const [s] of p.stocks) assert.match(s, /^[A-Z0-9&-]{1,20}$/);
    assert.equal(new Set(p.stocks.map(x => x[0])).size, p.stocks.length, `${p.name} has a duplicate`);
    const plan = sanitizeThemePlan({ themes: [{ name: p.name, icon: p.icon, dipPct: p.dipPct, minYield: p.minYield ?? null, targetPct: "", symbols: p.stocks.map(([symbol, name]) => ({ symbol, name })) }] });
    assert.equal(plan.themes[0].icon, p.icon); assert.equal(plan.themes[0].symbols.length, p.stocks.length);
  }
});

test("checkPresets keeps listed symbols, finds renamed ones by name, marks the rest", () => {
  const master = [{ symbol: "BSE", exchange: "NSE" }, { symbol: "NEWMCX", exchange: "NSE", name: "Multi Commodity Exchange of India" }];
  const out = checkPresets([{ id: "x", name: "X", icon: "🏦", why: "w", dipPct: 20, stocks: [["BSE", "BSE"], ["MCX", "Multi Commodity Exchange of India"], ["GONE", "Gone Ltd"]] }], master,
    n => (/Multi Commodity/.test(n) ? { status: "ok", symbol: "NEWMCX", exchange: "NSE" } : { status: "none" }));
  assert.deepEqual(out[0].stocks.map(s => [s.symbol, s.ok, s.renamed || null]), [["BSE", true, null], ["NEWMCX", true, "MCX"], ["GONE", false, null]]);
  // no stock list to check against (first run, offline): everything is offered as written
  assert.ok(checkPresets(THEME_PRESETS, [], () => null).every(p => p.stocks.every(s => s.ok)));
});

test("GET /api/themes/presets checks symbols against the saved stock list", async () => {
  const s = await startTestServer({ prefix: "ew-presets-" });
  try {
    const list = THEME_PRESETS.flatMap(p => p.stocks).filter(([sym]) => sym !== "OLAELEC").map(([symbol, name]) => ({ symbol, name, exchange: "NSE" }));
    for (let i = 0; i < 520; i++) list.push({ symbol: `FILL${i}`, name: `Placeholder Trading ${i} Limited`, exchange: "NSE" });
    await fs.writeFile(path.join(s.dataDir, "scrip-master.json"), JSON.stringify({ fetchedAt: Date.now(), source: "test", list }));
    const d = await (await fetch(s.base + "/api/themes/presets", { headers: { Cookie: s.cookie } })).json();
    assert.equal(d.presets.length, THEME_PRESETS.length);
    const ev = d.presets.find(p => p.id === "ev");
    assert.equal(ev.stocks.find(x => x.symbol === "OLAELEC").ok, false);
    assert.ok(ev.stocks.find(x => x.symbol === "TVSMOTOR").ok);
    assert.equal(d.presets.find(p => p.id === "dividend").minYield, 3);
  } finally { await s.stop(); }
});
