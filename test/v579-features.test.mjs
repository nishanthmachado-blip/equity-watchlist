import test from "node:test";
import assert from "node:assert/strict";
import { wealthPath, sanitizePath, simulate, CR, PPF_YEARLY_CAP } from "../wealthpath.mjs";
import { rsi14, barStats, chartFacts, applyScreen, sanitizeScreen, PRESETS } from "../screens.mjs";
import { pickBreakouts, setupEvents, marketSection, harvestReminder, harvestEvent, harvestSection, sanitizeSetups } from "../setups.mjs";
import { briefSections, morningDigest } from "../digest.mjs";
import { wants, formatAlert } from "../notify.mjs";
import { taxView } from "../tax.mjs";

// ---- Path to ₹100 Cr ----
test("wealth path: compounding, milestones, PPF cap, step-up and what it takes by a year", () => {
  // ₹1 Cr at 12%, nothing added: ₹10 Cr takes log(10)/log(1.12) ≈ 20.3 years
  const one = wealthPath([{ id: "a", bucket: "long", category: "stocks", value: CR, monthly: 0, rate: 12 }], { today: "2026-11-21", inflation: 6, path: { swingMonthly: 0 } });
  const m10 = one.milestones[0];
  assert.equal(m10.target, 10 * CR); assert.ok(Math.abs(m10.at.years - 20.3) <= 0.2, `10 Cr in ${m10.at.years} years`);
  assert.ok(m10.real < 10 * CR / 3 && m10.real > 10 * CR / 3.5, "today's money: ÷ 1.06^20");
  assert.equal(one.longRate, 12); assert.equal(one.need, null);
  // PPF never takes more than ₹1.5 L a year, whatever the monthly says
  const ppf = simulate([{ bucket: "retirement", category: "ppf", value: 0, monthly: 50000, rate: 0 }], { months: 24 });
  assert.equal(ppf.put, 2 * PPF_YEARLY_CAP);
  // a yearly step-up gets there sooner; a swing income added to the long-term bucket sooner still
  const lines = [{ id: "a", bucket: "long", category: "stocks", value: 2 * CR, monthly: 200000, rate: 13 }, { id: "b", bucket: "short", category: "fd", value: 50e5, monthly: 0, rate: 7 }];
  const flat = wealthPath(lines, { today: "2026-11-21", path: { swingMonthly: 100000 } }), up = wealthPath(lines, { today: "2026-11-21", stepUp: 10, path: { swingMonthly: 100000 } });
  const at = (v, i) => v.milestones[i].at.months;
  assert.ok(at(up, 1) < at(flat, 1)); assert.ok(flat.milestones[1].withSwing.months < at(flat, 1)); assert.ok(flat.milestones[1].swingSaves > 0);
  assert.equal(flat.longRate, 13, "FD is not part of the long-term return");
  // by a year you want: either on track, or an extra monthly amount that exactly gets there
  const need = wealthPath(lines, { today: "2026-11-21", path: { targetYear: 2040, swingMonthly: 0 } }).need;
  assert.equal(need.year, 2040); assert.equal(need.onTrack, false); assert.ok(need.extraMonthly > 0);
  const check = simulate(lines, { months: need.months, extra: need.extraMonthly, extraRate: 13 }).months[need.months];
  assert.ok(check >= 100 * CR && check < 100.5 * CR, `extra ${need.extraMonthly}/month → ${check}`);
  assert.ok(need.longReturnNeeded > 13);
  assert.ok(flat.rows.length > 5 && flat.rows[0].year === 2027);
});
test("wealth path settings: amounts like 10Cr and 1L, sane years", () => {
  const s = sanitizePath({ targets: "5Cr, 100 Cr,25cr", swingMonthly: "1.5L", targetYear: "2042", include: "growth" });
  assert.deepEqual(s.targets, [5 * CR, 25 * CR, 100 * CR]); assert.equal(s.swingMonthly, 150000); assert.equal(s.targetYear, 2042); assert.equal(s.include, "growth");
  assert.equal(sanitizePath({ targetYear: "" }, s).targetYear, null);
  assert.throws(() => sanitizePath({ targetYear: "1999" }), /year/); assert.throws(() => sanitizePath({ targets: "5L" }), /Milestones/);
});

// ---- screens: RSI, range breakout, leaders, momentum, chart facts ----
const mk = (closes, vol = () => 1e6) => closes.map((c, i) => ({ t: 1.7e9 + i * 86400, o: c, h: c * 1.005, l: c * 0.995, c, v: vol(i) }));
test("RSI 14 and the 20-day range breakout", () => {
  assert.equal(rsi14(Array.from({ length: 30 }, (_, i) => 100 + i)), 100);
  assert.equal(rsi14([1, 2, 3]), null);
  const zig = Array.from({ length: 60 }, (_, i) => 100 + (i % 2 ? 1 : -1)); const r = rsi14(zig); assert.ok(r > 40 && r < 60, `${r}`);
  const flat = Array.from({ length: 40 }, (_, i) => 100 + (i % 3)), b = barStats(mk([...flat, 108], i => (i === 40 ? 3e6 : 1e6)));
  assert.equal(b.brk20, true); assert.ok(b.base.rangePct < 4); assert.ok(b.relVol > 2.5);
  assert.equal(barStats(mk([...flat, 101])).brk20, false);
});
test("leaders and momentum screens", () => {
  const row = (symbol, o) => ({ symbol, name: symbol, price: 100, belowAth: 2, below52: 5, avgVol: 1e6, relVol: 2, ret3m: 20, rsi: 65, brk20: true, above: { 10: true, 20: true, 50: true, 200: true, 220: true }, ...o });
  const rows = [row("LEAD"), row("SLOW", { ret3m: 3 }), row("OUTSIDE"), row("HOT", { rsi: 82 }), row("WEAK50", { above: { 50: false, 200: true } })];
  const leaders = new Map([["LEAD", "Nifty Metal"], ["SLOW", "Nifty Metal"], ["HOT", "Nifty PSU Bank"], ["WEAK50", "Nifty Metal"]]);
  const L = applyScreen(rows.map(r => ({ ...r })), sanitizeScreen({ preset: "leaders" }), { leaders, nifty3m: 6 });
  assert.deepEqual(L.map(r => r.symbol).sort(), ["HOT", "LEAD"]); assert.equal(L.find(r => r.symbol === "LEAD").leadSector, "Nifty Metal"); assert.equal(L[0].rs3m, 14);
  assert.equal(applyScreen(rows.map(r => ({ ...r })), sanitizeScreen({ preset: "leaders" }), {}).length, 0, "no sector data yet → nothing, not everything");
  const M = applyScreen(rows.map(r => ({ ...r })), sanitizeScreen({ preset: "momentum" }), { nifty3m: 6 });
  assert.deepEqual(M.map(r => r.symbol).sort(), ["LEAD", "OUTSIDE"]);
  // switching a preset flag off from the page
  assert.equal(sanitizeScreen({ preset: "momentum", rsi: "any" }).rsi, null); assert.equal(sanitizeScreen({ brk20: "1" }).brk20, true);
  assert.ok(PRESETS.leaders && PRESETS.momentum);
});
test("chart facts: support below, resistance above, stretch", () => {
  const c = []; for (let i = 0; i < 200; i++) c.push(100 + 10 * Math.sin(i / 8) + i * 0.05);
  const f = chartFacts(mk(c), { nifty: 2 });
  assert.ok(f.resistance.every(x => x.price > f.price) && f.support.every(x => x.price < f.price));
  assert.ok(f.support.length >= 1); assert.ok(f.support[0].price >= (f.support[1]?.price ?? 0), "nearest support first");
  assert.ok(["stretched", "somewhat extended", "close to its averages"].includes(f.stretch));
  assert.equal(f.vsNifty3m, Math.round((f.ret3m - 2) * 10) / 10); assert.equal(chartFacts(mk([1, 2, 3])), null);
});

// ---- setup alerts and the morning brief ----
const sRow = (symbol, o) => ({ symbol, name: symbol, day: "2026-11-20", price: 100, chgPct: 3, relVol: 2, rsi: 66, brk20: true, ret3m: 18, athAgo: 4, above: { 50: true, 220: true }, ...o });
test("breakouts on volume: yours and leading sectors first", () => {
  const rows = [sRow("A"), sRow("B", { relVol: 1.2 }), sRow("C", { chgPct: -1 }), sRow("D", { rsi: 85, brk20: true }), sRow("E", { brk20: false, athAgo: 0 }), sRow("F", { ret3m: 30 }), sRow("G")];
  const b = pickBreakouts(rows, { leaders: new Map([["G", "Nifty Auto"]]), nifty3m: 5, mine: new Set(["A"]) });
  assert.deepEqual(b.map(x => x.symbol), ["A", "G", "F", "E"]); assert.equal(b.find(x => x.symbol === "E").kind, "ath"); assert.equal(b[0].mine, true);
});
test("setup events: quiet first run, regime change, new top-5 sector, one breakout summary", () => {
  const pulse = { regime: { key: "half", label: "Mixed market: half size", advice: "Take only the best setups" }, sectors: [{ key: "A", name: "Nifty Auto", m3: 9 }, { key: "M", name: "Nifty Metal", m3: 7 }], breakouts: [{ symbol: "X", chgPct: 4, relVol: 2, kind: "range", mine: false }, { symbol: "Y", chgPct: 2, relVol: 3, kind: "ath", mine: true, sector: "Nifty Auto" }] };
  const on = sanitizeSetups({ on: true });
  const first = setupEvents({ day: "2026-11-20", prev: null, pulse, prefs: on });
  assert.equal(first.events.filter(e => e.type !== "setup-breakout").length, 0); assert.deepEqual(first.state, { day: "2026-11-20", regime: "half", top: ["A", "M"] });
  const next = setupEvents({ day: "2026-11-21", prev: { day: "2026-11-20", regime: "full", top: ["M", "P"] }, pulse, prefs: on });
  const t = next.events.map(e => e.type).sort(); assert.deepEqual(t, ["setup-breakout", "setup-regime", "setup-sector"]);
  assert.match(next.events.find(e => e.type === "setup-sector").title, /Nifty Auto/); assert.match(next.events.find(e => e.type === "setup-regime").title, /📉/);
  assert.match(next.events.find(e => e.type === "setup-breakout").detail, /Y \+2% on 3× volume \(new all-time high\) · Auto leads · yours/);
  assert.equal(setupEvents({ day: "2026-11-21", prev: { regime: "full", top: ["M"] }, pulse, prefs: sanitizeSetups({ on: true, mineOnly: true, regime: false, sectors: false }) }).events[0].title, "🚀 1 breakout on volume today");
  assert.equal(setupEvents({ day: "2026-11-21", prev: { regime: "full", top: ["M"] }, pulse, prefs: sanitizeSetups({}) }).events.length, 0, "off by default");
  // Telegram: "swing only" scope still lets setup alerts and the tax reminder through
  const cfg = { telegram: { enabled: true, token: "t", chatId: 1, scope: "swing" } };
  assert.equal(wants(cfg, { type: "setup-sector" }), true); assert.equal(wants(cfg, { type: "tax-harvest" }), true); assert.equal(wants(cfg, { type: "buy-zone" }), false);
  assert.match(formatAlert({ type: "setup-breakout", title: "x" }, "https://app"), /#screens/);
});
test("morning brief: market first, tax harvest last", () => {
  const pre = marketSection({ regime: { key: "full", label: "Market is helping: full size", score: 5, max: 6 }, sectors: [{ name: "Nifty Auto", m3: 9.2 }], breakouts: [{ symbol: "Y", chgPct: 2, relVol: 3, kind: "ath" }] });
  assert.deepEqual(pre.map(s => s.key), ["regime", "sectors", "breakouts"]); assert.equal(pre[1].items[0].text, "Auto +9.2%");
  assert.deepEqual(marketSection({ regime: { key: "unknown" }, sectors: [], breakouts: [] }), []);
  const h = harvestReminder({ today: "2027-02-01", holders: [{ name: "Me", exemptLeft: 90000, ideas: [{ symbol: "AAA", qty: 40, gain: 60000 }, { symbol: "BBB", qty: 10, gain: 25000 }] }, { name: "Priya", exemptLeft: 3000, ideas: [{ symbol: "CCC", qty: 1, gain: 2000 }] }] });
  assert.equal(h.daysLeft, 58); assert.equal(h.holders.length, 1); assert.equal(h.holders[0].use, 85000); assert.equal(h.holders[0].taxSavedLater, 10625);
  assert.match(h.lines[0], /You have ₹90,000 .*AAA 40 \(₹60,000\)/); assert.match(h.how, /next trading day/);
  assert.equal(harvestReminder({ today: "2027-04-02", holders: [{ name: "Me", exemptLeft: 1e5, ideas: [{ symbol: "A", qty: 1, gain: 1e4 }] }] }), null, "only Jan–Mar");
  assert.equal(harvestEvent(h, "2027-02-01").type, "tax-harvest"); assert.equal(harvestEvent(h, "2027-02-02"), null, "a few dates, not every day");
  const b = briefSections({ pre, post: harvestSection(h), zones: [{ symbol: "Z", company: "Zed", price: 10, zoneLow: 9, zoneHigh: 11, status: "In zone", held: true }] });
  assert.equal(b.sections[0].key, "regime"); assert.equal(b.sections.at(-1).key, "harvest");
  const html = morningDigest({ day: "2027-02-01", swing: null, pre, post: harvestSection(h) });
  assert.ok(html.indexOf("Market") < html.indexOf("Tax harvest")); assert.match(html, /Leading sectors/);
});
test("tax view: harvest room from the brokers' figure when given", () => {
  const trades = [{ key: "INE1", symbol: "AAA", isin: "INE1", date: "2024-01-15", side: "buy", qty: 100, price: 1000 }];
  const holdings = [{ key: "AAA", symbol: "AAA", name: "Aaa", qty: 100, price: 2000, avgPrice: 1000, kind: "stock" }];
  assert.equal(taxView({ trades, holdings, today: "2027-02-01" }).ideas.harvestGains[0].qty, 100);
  assert.equal(taxView({ trades, holdings, today: "2027-02-01", exemptLeft: 40000 }).ideas.harvestGains[0].qty, 40);
  assert.equal(taxView({ trades, holdings, today: "2027-02-01", exemptLeft: 0 }).ideas.harvestGains.length, 0);
});
