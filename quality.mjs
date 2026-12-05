// Quality screens: the "5-rule check" (ROE, ROCE, debt / equity, P/E against its own 5-year median, 5-year profit growth),
// with the bank version (ROE, ROA, net NPA, profit growth, P/B against its 5-year median) and the NBFC version (ROE, profit
// growth, P/E vs 5-year median, debt / equity under 6×, ROCE above 10%), and a GARP screen (growth at a reasonable price:
// PEG, steady earnings and sales growth, return on equity, low debt, a P/E not above its own history or its industry's,
// profits that turn into cash). Pure functions over fundamentals from Screener.in.
// facts: { roe, roce, debtToEquity, pe, pb, pe5y, pb5y, profitCagr5, profitCagr3, salesCagr3, salesCagr5, epsCagr3, epsCagr5,
//          roa, netNpa, grossNpa, sectorPe, cfoToProfit3, profile, sector, industry, marketCap, niLatest }
const fin = v => typeof v === "number" && Number.isFinite(v);
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;

// What kind of company: a bank, an NBFC (lenders that aren't banks), or any other business
export function kindOf(f = {}) {
  const t = `${f.sector || ""} ${f.industry || ""}`;
  if (/\bbanks?\b/i.test(t) && !/investment bank|non[- ]?banking/i.test(t)) return "bank";
  if (f.profile === "financial" || /nbfc|non banking|finance|financial services|housing finance|lending|microfinance|credit/i.test(t)) {
    if (/insurance|asset management|amc|exchange|depositor|broking|rating|capital markets/i.test(t)) return "general"; // no lending book
    return "nbfc";
  }
  return "general";
}

export const DEFAULTS = Object.freeze({
  general: { roe: 15, roce: 20, de: 0.5, peVsAvg: true, profit5: 10 },
  bank: { roe: 15, roa: 1.5, npa: 1, profit5: 10, pbVsAvg: true },
  nbfc: { roe: 15, profit5: 10, peVsAvg: true, de: 6, roce: 10 },
  garp: { pegMax: 1, growthMin: 12, growthMax: 40, salesMin: 10, roe: 15, de: 0.5, cash: 0.7 }
});
export function sanitizeSettings(b = {}, prev = {}) {
  const out = JSON.parse(JSON.stringify(DEFAULTS));
  for (const k of Object.keys(out)) for (const [f, v] of Object.entries(out[k])) {
    const nv = b?.[k]?.[f] ?? prev?.[k]?.[f];
    if (typeof v === "boolean") out[k][f] = nv === undefined ? v : !!nv;
    else { const n = Number(nv); out[k][f] = Number.isFinite(n) && n >= 0 && n <= 1000 ? n : v; }
  }
  return out;
}

const rule = (key, label, sub, value, need, pass, fmt) => ({ key, label, sub, value: fin(value) ? value : null, shown: fin(value) ? fmt(value) : "n/a", need, pass: fin(value) ? !!pass(value) : null });
const pct = v => `${r1(v)}%`, x = v => `${r2(v)}`, mult = v => `${r1(v)}×`;

// The 5-rule check for one stock → { kind, rules: [...], passed, known, total, verdict }
export function fiveRules(f = {}, s = DEFAULTS) {
  const kind = kindOf(f), c = s[kind] || DEFAULTS[kind];
  const peRule = need => rule("pe", "P/E", fin(f.pe5y) ? `5-yr median ${r1(f.pe5y)}×` : "below its 5-year median", f.pe, need, v => fin(f.pe5y) && v > 0 && v < f.pe5y, mult);
  let rules;
  if (kind === "bank") rules = [
    rule("roe", "ROE", "return on equity", f.roe, `≥ ${c.roe}%`, v => v >= c.roe, pct),
    rule("roa", "ROA", "return on assets", f.roa, `> ${c.roa}%`, v => v > c.roa, pct),
    rule("npa", "Net NPA", "bad loans after provisions", f.netNpa, `< ${c.npa}%`, v => v < c.npa, pct),
    rule("profit5", "Profit CAGR (5Y)", "profit growth, 5 years", f.profitCagr5, `> ${c.profit5}%`, v => v > c.profit5, pct),
    rule("pb", "P/B", fin(f.pb5y) ? `5-yr median ${r1(f.pb5y)}×` : "below its 5-year median", f.pb, "< 5-yr median", v => fin(f.pb5y) && v > 0 && v < f.pb5y, mult)];
  else if (kind === "nbfc") rules = [
    rule("roe", "ROE", "return on equity", f.roe, `> ${c.roe}%`, v => v > c.roe, pct),
    rule("profit5", "Profit CAGR (5Y)", "profit growth, 5 years", f.profitCagr5, `> ${c.profit5}%`, v => v > c.profit5, pct),
    peRule("< 5-yr median"),
    rule("de", "Debt / equity", `NBFC rule: below ${c.de}×`, f.debtToEquity, `< ${c.de}`, v => v < c.de, x),
    rule("roce", "ROCE", "return on capital employed", f.roce, `> ${c.roce}%`, v => v > c.roce, pct)];
  else rules = [
    rule("roe", "ROE", "return on equity", f.roe, `> ${c.roe}%`, v => v > c.roe, pct),
    rule("roce", "ROCE", "return on capital employed", f.roce, `> ${c.roce}%`, v => v > c.roce, pct),
    rule("de", "Debt / equity", f.debtToEquity !== undefined && f.debtToEquity <= 0.1 ? "near debt-free" : "debt to equity ratio", f.debtToEquity, `< ${c.de}`, v => v < c.de, x),
    peRule("< 5-yr median"),
    rule("profit5", "Profit CAGR (5Y)", "profit growth, 5 years", f.profitCagr5, `> ${c.profit5}%`, v => v > c.profit5, pct)];
  // P/E rule with no 5-year median known yet: unknown, not a fail
  for (const r of rules) if ((r.key === "pe" && !fin(f.pe5y)) || (r.key === "pb" && !fin(f.pb5y))) r.pass = null;
  // a loss-maker's P/E is meaningless: it fails
  if (kind !== "bank" && !(f.pe > 0) && fin(f.niLatest) && f.niLatest <= 0) { const r = rules.find(q => q.key === "pe"); if (r) { r.pass = false; r.shown = "loss"; } }
  const known = rules.filter(r => r.pass !== null).length, passed = rules.filter(r => r.pass).length;
  const missed = rules.filter(r => r.pass === false);
  return { kind, rules, passed, known, total: rules.length, missed: missed.map(r => r.label),
    verdict: known < rules.length ? `${passed} of ${known} known` : passed === rules.length ? "Passes all 5" : passed === rules.length - 1 ? `Misses one: ${missed[0].label}` : `${passed} of 5` };
}

// GARP for one stock → { growth (the earnings growth used), peg, rules, passed, total, core (PEG + growth + ROE all pass) }
export function garp(f = {}, s = DEFAULTS) {
  const c = s.garp || DEFAULTS.garp, kind = kindOf(f), lender = kind !== "general";
  // earnings growth: the lower of the 3- and 5-year profit growth (a one-off year can't flatter it), EPS growth if profit is missing
  const gs = [f.profitCagr5, f.profitCagr3].filter(fin), growth = gs.length ? Math.min(...gs) : fin(f.epsCagr3) ? f.epsCagr3 : null;
  const peg = f.pe > 0 && growth > 0 ? r2(f.pe / growth) : null;
  const priceRef = fin(f.pe5y) ? f.pe5y : fin(f.sectorPe) ? f.sectorPe : null, refName = fin(f.pe5y) ? "its 5-yr median" : "its industry";
  const rules = [
    rule("peg", "PEG", `P/E ${fin(f.pe) ? r1(f.pe) : "?"}× ÷ growth ${fin(growth) ? r1(growth) : "?"}%`, peg, `≤ ${c.pegMax}`, v => v > 0 && v <= c.pegMax, x),
    rule("growth", "Earnings growth", "profit CAGR, lower of 3 and 5 yrs", growth, `${c.growthMin}–${c.growthMax}%`, v => v >= c.growthMin && v <= c.growthMax, pct),
    rule("sales", "Sales growth (3Y)", "growth is real, not just margins", f.salesCagr3, `≥ ${c.salesMin}%`, v => v >= c.salesMin, pct),
    rule("roe", "ROE", "return on equity", f.roe, `≥ ${c.roe}%`, v => v >= c.roe, pct),
    lender ? rule("de", "Debt / equity", "not used for lenders", null, "—", () => true, x) : rule("de", "Debt / equity", "low debt", f.debtToEquity, `≤ ${c.de}`, v => v <= c.de, x),
    rule("value", "P/E vs history", priceRef ? `${refName} ${r1(priceRef)}×` : "no 5-yr median or industry P/E yet", f.pe, `≤ ${refName}`, v => fin(priceRef) && v > 0 && v <= priceRef, mult),
    lender ? rule("cash", "Cash conversion", "not used for lenders", null, "—", () => true, x) : rule("cash", "Cash conversion", "operating cash ÷ profit, 3 yrs", f.cfoToProfit3, `≥ ${c.cash}`, v => v >= c.cash, x)
  ].filter(r => !(lender && (r.key === "de" || r.key === "cash")));
  if (!fin(priceRef)) rules.find(r => r.key === "value").pass = null;
  const known = rules.filter(r => r.pass !== null).length, passed = rules.filter(r => r.pass).length;
  const core = ["peg", "growth", "roe"].every(k => rules.find(r => r.key === k)?.pass);
  return { kind, growth: fin(growth) ? r1(growth) : null, peg, rules, passed, known, total: rules.length, core, missed: rules.filter(r => r.pass === false).map(r => r.label) };
}

// Size bands by market cap rank in the universe (SEBI: top 100 large, 101–250 mid, rest small)
export function sizeBands(stocks) {
  const ranked = [...stocks].filter(s => s.marketCap > 0).sort((a, b) => b.marketCap - a.marketCap), band = new Map();
  ranked.forEach((s, i) => band.set(s.symbol, i < 100 ? "large" : i < 250 ? "mid" : "small"));
  return band;
}

// The page: stocks → rows for one screen, filtered and sorted
// stocks: [{ symbol, name, facts, mine: bool, at }]; opts: { mode: "rules"|"garp", size: all|large|mid|small|mine, show: pass|near|all, kind: all|general|bank|nbfc }
export function qualityView(stocks = [], { mode = "rules", size = "all", show = "pass", kind = "all", settings = DEFAULTS } = {}) {
  const bands = sizeBands(stocks.map(s => ({ symbol: s.symbol, marketCap: s.facts?.marketCap })));
  const rows = [];
  for (const s of stocks) {
    if (!s.facts) continue;
    const b = bands.get(s.symbol) || null;
    if (size === "mine" ? !s.mine : size !== "all" && b !== size) continue;
    const res = mode === "garp" ? garp(s.facts, settings) : fiveRules(s.facts, settings);
    if (kind !== "all" && res.kind !== kind) continue;
    const allPass = res.passed === res.total, near = res.passed >= res.total - 1;
    if (show === "pass" && !(mode === "garp" ? res.core && res.passed >= res.total - 1 : allPass)) continue;
    if (show === "near" && !near) continue;
    rows.push({ symbol: s.symbol, name: s.name || s.facts.companyName || s.symbol, mine: !!s.mine, size: b, marketCap: s.facts.marketCap ?? null, price: s.facts.price ?? null, sector: s.facts.industry || s.facts.sector || null, roe: s.facts.roe ?? null, at: s.at || null, ...res });
  }
  rows.sort(mode === "garp"
    ? (a, b) => b.passed - a.passed || (a.peg ?? 99) - (b.peg ?? 99)
    : (a, b) => b.passed - a.passed || b.known - a.known || (b.roe ?? 0) - (a.roe ?? 0) || (b.marketCap ?? 0) - (a.marketCap ?? 0));
  return rows;
}
