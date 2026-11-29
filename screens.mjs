// Stock screens on NSE's own daily price files (a Finviz-style screener for Indian stocks). Pure functions; the server
// keeps the price history (eod/SYMBOL.json), the all-time highs (ath.json) and the list of new listings.
//
//   Near all-time high + heavy volume   price 0–10% below the all-time high, average volume over 20 lakh shares a day
//   IPO winners                         listed in the last 18 months, above the IPO price and above the 10-day average
//   New all-time high, above 220-DMA    made a new all-time high in the last 5 sessions, price above the 220-day average
//   Leaders in leading sectors          stocks of the 5 best sectors (3 months) beating Nifty 50, near the 52-week high, above 50 & 200 DMA
//   Momentum breakout                   closed above its 20-day range on 1.5× volume, RSI 60–75, beating Nifty 50 over 3 months
//
// Every filter can be changed on the page. Prices are closing prices; nothing here is advice.
const fin = v => Number.isFinite(v);
const r2 = v => (fin(v) ? Math.round(v * 100) / 100 : null), r1 = v => (fin(v) ? Math.round(v * 10) / 10 : null);
const mean = a => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
export const dayOfT = t => new Date((t + 19800) * 1000).toISOString().slice(0, 10);
export const MAS = [10, 20, 50, 200, 220];

// ---- splits and bonuses --------------------------------------------------------------------------------------------
// NSE's daily file carries the previous close adjusted for a split / bonus. If it differs from the close we saved the day
// before, older prices are multiplied by that factor (a 1:1 bonus → 0.5). Small gaps are ignored (a missed day).
export function adjFactor(prevInFile, lastClose) {
  if (!(prevInFile > 0) || !(lastClose > 0)) return null;
  const f = prevInFile / lastClose;
  return f <= 0.85 || f >= 1.18 ? Math.round(f * 1e6) / 1e6 : null;
}
// bars from NSE's daily files carry that previous close as `p`: every earlier bar is scaled by the factors found after it.
export function splitAdjust(bars = []) {
  let f = 1, any = false; const out = new Array(bars.length);
  for (let i = bars.length - 1; i >= 0; i--) {
    const b = bars[i];
    out[i] = f === 1 ? b : { ...b, o: fin(b.o) ? b.o * f : b.o, h: fin(b.h) ? b.h * f : b.h, l: fin(b.l) ? b.l * f : b.l, c: b.c * f, v: fin(b.v) ? b.v / f : b.v };
    if (i > 0) { const k = adjFactor(b.p, bars[i - 1].c); if (k) { f *= k; any = true; } }
  }
  return any ? out : bars;
}

// ---- one stock's numbers -------------------------------------------------------------------------------------------
// bars: daily, oldest first [{ t, o, h, l, c, v }]
export function barStats(bars = []) {
  const b = bars.filter(x => x && fin(x.c) && x.c > 0), n = b.length; if (n < 2) return null;
  const c = b.map(x => x.c), last = b[n - 1], prev = b[n - 2], sma = k => (n >= k ? mean(c.slice(-k)) : null);
  let hi = -Infinity, hiI = 0; for (let i = 0; i < n; i++) { const h = fin(b[i].h) && b[i].h > 0 ? b[i].h : b[i].c; if (h >= hi) { hi = h; hiI = i; } }
  const yr = b.slice(-252); let h52 = -Infinity, h52I = 0; yr.forEach((x, i) => { const h = fin(x.h) && x.h > 0 ? x.h : x.c; if (h >= h52) { h52 = h; h52I = i; } });
  const high52 = h52, low52 = Math.min(...yr.map(x => (fin(x.l) && x.l > 0 ? x.l : x.c)));
  const before = b.slice(Math.max(0, n - 21), n - 1).filter(x => fin(x.v) && x.v > 0), avgVol = before.length ? mean(before.map(x => x.v)) : null, avgVal = before.length ? mean(before.map(x => x.v * x.c)) : null;
  const out = { n, day: dayOfT(last.t), firstDay: dayOfT(b[0].t), price: r2(last.c), chgPct: r2((last.c / prev.c - 1) * 100), vol: fin(last.v) ? last.v : null,
    avgVol: avgVol === null ? null : Math.round(avgVol), avgValCr: avgVal === null ? null : r2(avgVal / 1e7), relVol: avgVol > 0 && fin(last.v) ? r2(last.v / avgVol) : null,
    histHigh: r2(hi), histHighDay: dayOfT(b[hiI].t), histHighAgo: n - 1 - hiI, high52: r2(high52), high52Ago: yr.length - 1 - h52I, low52: r2(low52),
    first: { open: r2(fin(b[0].o) && b[0].o > 0 ? b[0].o : b[0].c), high: r2(fin(b[0].h) ? b[0].h : b[0].c), close: r2(b[0].c) },
    ret1m: n > 21 ? r1((last.c / c[n - 22] - 1) * 100) : null, ret3m: n > 63 ? r1((last.c / c[n - 64] - 1) * 100) : null, rsi: rsi14(c) };
  for (const k of MAS) out[`sma${k}`] = r2(sma(k));
  // the 20 sessions before today: how tight the range was and whether today closed above it (a range breakout)
  if (n >= 22) { const box = b.slice(-21, -1), hi = Math.max(...box.map(x => (fin(x.h) && x.h > 0 ? x.h : x.c))), lo = Math.min(...box.map(x => (fin(x.l) && x.l > 0 ? x.l : x.c)));
    out.base = { high: r2(hi), low: r2(lo), rangePct: r1((hi / lo - 1) * 100) }; out.brk20 = last.c > hi; }
  return out;
}
// Wilder's 14-day RSI on closes (null when there are fewer than 15)
export function rsi14(c = []) {
  if (c.length < 15) return null;
  let g = 0, l = 0; for (let i = 1; i <= 14; i++) { const d = c[i] - c[i - 1]; if (d > 0) g += d; else l -= d; }
  g /= 14; l /= 14; for (let i = 15; i < c.length; i++) { const d = c[i] - c[i - 1]; g = (g * 13 + Math.max(d, 0)) / 14; l = (l * 13 + Math.max(-d, 0)) / 14; }
  return l === 0 ? 100 : r1(100 - 100 / (1 + g / l));
}

// ---- a screener row ------------------------------------------------------------------------------------------------
// st: barStats; ath: { ath, day } from the full-history lookup (or null); listing: { day, open, high } when the stock was
// first seen during our history (a new listing); issue: { price } from NSE's past-issues list (or null)
export function screenRow(symbol, st, { name = null, ath = null, listing = null, issue = null, today = null, sector = null } = {}) {
  if (!st) return null;
  const full = !!ath?.ath || !!listing, top = Math.max(st.histHigh, ath?.ath || 0), fromSaved = st.histHigh >= (ath?.ath || 0) * 0.999;
  const row = { symbol, name: name || symbol, sector, day: st.day, price: st.price, chgPct: st.chgPct, vol: st.vol, avgVol: st.avgVol, avgValCr: st.avgValCr, relVol: st.relVol,
    ath: r2(top), athDay: fromSaved ? st.histHighDay : ath?.day || null, athAgo: fromSaved ? st.histHighAgo : null, athFull: full, belowAth: r2((1 - st.price / top) * 100),
    high52: st.high52, high52Ago: st.high52Ago, low52: st.low52, below52: r2((1 - st.price / st.high52) * 100), ret1m: st.ret1m, ret3m: st.ret3m, rsi: st.rsi ?? null, base: st.base || null, brk20: !!st.brk20, days: st.n, above: {} };
  for (const k of MAS) { row[`sma${k}`] = st[`sma${k}`]; row.above[k] = fin(st[`sma${k}`]) ? st.price > st[`sma${k}`] : null; }
  if (listing) {
    const base = issue?.price > 0 ? issue.price : listing.open, t = today || st.day;
    row.ipo = { day: listing.day, open: listing.open, high: listing.high ?? null, issuePrice: issue?.price > 0 ? issue.price : null, base: r2(base), baseKind: issue?.price > 0 ? (issue.manual ? "issue price you entered" : "issue price") : "listing-day open", known: issue?.price > 0,
      sincePct: base > 0 ? r1((st.price / base - 1) * 100) : null, vsListHigh: listing.high > 0 ? r1((st.price / listing.high - 1) * 100) : null, months: r1((Date.parse(t) - Date.parse(listing.day)) / 864e5 / 30.44) };
  }
  return row;
}

// ---- filters -------------------------------------------------------------------------------------------------------
export const PRESETS = Object.freeze({
  near: { label: "Near all-time high + heavy volume", icon: "🚀", hint: "0–10% below the all-time high, average volume over 20 lakh shares a day", f: { high: "ath", below: 10, minAvgVol: 2000000, sort: "belowAth" } },
  ipo: { label: "IPO winners", icon: "🆕", hint: "Listed in the last 18 months, above the IPO price and above the 10 DMA (10-day moving average)", f: { ipoMonths: 18, aboveIpo: true, above: [10], sort: "ipoSince" } },
  breakout: { label: "New all-time high, above 220-DMA", icon: "🏔", hint: "Made a new all-time high in the last 5 sessions and trades above the 220 DMA (220-day moving average)", f: { high: "ath", newHighDays: 5, above: [220], sort: "relVol" } },
  leaders: { label: "Leaders in leading sectors", icon: "👑", hint: "Stocks of the 5 best NSE sectors over 3 months that beat Nifty 50 over 3 months, are within 15% of the 52-week high and above the 50 and 200 DMA", f: { high: "52w", below: 15, above: [50, 200], leaders: true, beatNifty: true, sort: "ret3m" } },
  momentum: { label: "Momentum breakout", icon: "⚡", hint: "Closed above its 20-day range today on at least 1.5× the usual volume, RSI between 60 and 75 (strong, not stretched), above the 50 DMA and beating Nifty 50 over 3 months", f: { high: "52w", brk20: true, minRelVol: 1.5, rsi: "60-75", above: [50], beatNifty: true, sort: "relVol" } }
});
export const SORTS = { belowAth: ["Closest to the high", r => r.belowHigh, 1], relVol: ["Volume surge today", r => r.relVol, -1], avgVal: ["Most traded (₹)", r => r.avgValCr, -1], chg: ["Today's change", r => r.chgPct, -1], ret1m: ["1-month return", r => r.ret1m, -1], ret3m: ["3-month return", r => r.ret3m, -1], ipoSince: ["Gain over IPO price", r => r.ipo?.sincePct, -1], ipoNew: ["Newest listing", r => (r.ipo ? -Date.parse(r.ipo.day) : null), 1], rs3m: ["Beat Nifty by most (3 months)", r => r.rs3m, -1], rsi: ["RSI (highest)", r => r.rsi, -1], symbol: ["Name", r => r.symbol, 1] };
export const RSI_BANDS = { "50-70": [50, 70], "60-75": [60, 75], "70-100": [70, 100], "0-30": [0, 30] };
const BELOW = [3, 5, 10, 15, 20, 30], VOLS = [100000, 500000, 1000000, 2000000, 5000000], VALS = [1, 5, 10, 25, 50, 100], RELS = [1.5, 2, 3], HIGHDAYS = [1, 5, 10, 20], IPOM = [3, 6, 12, 18];
// Index filter: key → [label on the page, NSE's index name]
export const INDEXES = Object.freeze({ nifty50: ["Nifty 50", "NIFTY 50"], next50: ["Nifty Next 50", "NIFTY NEXT 50"], nifty100: ["Nifty 100", "NIFTY 100"], nifty200: ["Nifty 200", "NIFTY 200"], midcap150: ["Nifty Midcap 150", "NIFTY MIDCAP 150"], smallcap250: ["Nifty Smallcap 250", "NIFTY SMALLCAP 250"], nifty500: ["Nifty 500", "NIFTY 500"] });
export const OPTIONS = { below: BELOW, minAvgVol: VOLS, minAvgValCr: VALS, minRelVol: RELS, newHighDays: HIGHDAYS, ipoMonths: IPOM, above: MAS };
// q: plain strings from the page (URL query) → a clean filter. preset first, then anything set explicitly.
export function sanitizeScreen(q = {}) {
  const base = PRESETS[q.preset]?.f || {}, has = k => q[k] !== undefined && q[k] !== null, pick = (k, list) => { if (!has(k)) return base[k] ?? null; const v = Number(q[k]); return list.includes(v) ? v : null; };
  const f = { preset: PRESETS[q.preset] ? q.preset : null, index: INDEXES[q.index] ? q.index : null, high: has("high") ? (q.high === "52w" ? "52w" : "ath") : base.high || "ath",
    below: pick("below", BELOW), minAvgVol: pick("minAvgVol", VOLS), minAvgValCr: pick("minAvgValCr", VALS), minRelVol: pick("minRelVol", RELS), newHighDays: pick("newHighDays", HIGHDAYS), ipoMonths: pick("ipoMonths", IPOM),
    aboveIpo: has("aboveIpo") ? q.aboveIpo === "1" || q.aboveIpo === true : !!base.aboveIpo,
    above: has("above") ? [...new Set(String(q.above).split(",").map(Number).filter(v => MAS.includes(v)))] : [...(base.above || [])],
    minPrice: has("minPrice") && Number(q.minPrice) > 0 ? Math.min(100000, Number(q.minPrice)) : null,
    leaders: has("leaders") ? q.leaders === "1" || q.leaders === true : !!base.leaders, beatNifty: has("beatNifty") ? q.beatNifty === "1" || q.beatNifty === true : !!base.beatNifty,
    brk20: has("brk20") ? q.brk20 === "1" || q.brk20 === true : !!base.brk20, rsi: has("rsi") ? (RSI_BANDS[q.rsi] ? q.rsi : null) : base.rsi || null,
    sort: SORTS[q.sort] ? q.sort : base.sort || "belowAth" };
  return f;
}
// members: the Set of symbols in the chosen index (when one is chosen and its list is known)
// leaders: Map symbol → leading sector name (the 5 best sectors' stocks); nifty3m: Nifty 50's 3-month return
export function applyScreen(rows = [], f = {}, { members = null, leaders = null, nifty3m = null } = {}) {
  const out = rows.filter(r => {
    if (members && !members.has(r.symbol)) return false;
    if (f.leaders) { const sec = leaders?.get(r.symbol); if (!sec) return false; r.leadSector = sec; }
    if (f.beatNifty && !(fin(r.ret3m) && fin(nifty3m) && r.ret3m > nifty3m)) return false;
    if (fin(nifty3m) && fin(r.ret3m)) r.rs3m = r1(r.ret3m - nifty3m);
    if (f.brk20 && !r.brk20) return false;
    if (f.rsi) { const [a, z] = RSI_BANDS[f.rsi] || [0, 100]; if (!(fin(r.rsi) && r.rsi >= a && r.rsi <= z)) return false; }
    const below = f.high === "52w" ? r.below52 : r.belowAth; r.belowHigh = below;
    if (fin(f.below) && !(below <= f.below)) return false;
    if (fin(f.minAvgVol) && !(r.avgVol >= f.minAvgVol)) return false;
    if (fin(f.minAvgValCr) && !(r.avgValCr >= f.minAvgValCr)) return false;
    if (fin(f.minRelVol) && !(r.relVol >= f.minRelVol)) return false;
    if (fin(f.minPrice) && !(r.price >= f.minPrice)) return false;
    for (const k of f.above || []) if (r.above[k] !== true) return false;
    if (fin(f.newHighDays)) { const ago = f.high === "52w" ? r.high52Ago : r.athAgo; if (!(ago !== null && ago !== undefined && ago <= f.newHighDays - 1)) return false; }
    if (fin(f.ipoMonths) && !(r.ipo && r.ipo.months <= f.ipoMonths)) return false;
    if (f.aboveIpo && !(r.ipo && r.ipo.sincePct > 0)) return false;
    return true;
  });
  const [, key, dir] = SORTS[f.sort] || SORTS.belowAth, val = r => { const v = key(r); return v === null || v === undefined || (typeof v === "number" && !fin(v)) ? null : v; };
  out.sort((a, b) => { const x = val(a), y = val(b); if (x === null && y === null) return a.symbol < b.symbol ? -1 : 1; if (x === null) return 1; if (y === null) return -1; return typeof x === "string" ? x.localeCompare(y) * dir : (x - y) * dir || (a.symbol < b.symbol ? -1 : 1); });
  return out;
}

// ---- small charts (Finviz-style grid) ------------------------------------------------------------------------------
// The last n sessions as compact arrays, with the 10 / 20 / 50 / 200 / 220-day moving averages (DMA) worked out on the whole history.
export function miniChart(bars = [], n = 126) {
  const b = bars.filter(x => x && fin(x.c) && x.c > 0), from = Math.max(0, b.length - n), c = b.map(x => x.c);
  const smaAt = (k, i) => { if (i + 1 < k) return null; let s = 0; for (let j = i - k + 1; j <= i; j++) s += c[j]; return r2(s / k); };
  const out = { d: [], o: [], h: [], l: [], c: [], v: [], s10: [], s20: [], s50: [], s200: [], s220: [] };
  for (let i = from; i < b.length; i++) { const x = b[i], o = fin(x.o) && x.o > 0 ? x.o : i ? c[i - 1] : x.c; out.d.push(dayOfT(x.t)); out.o.push(r2(o)); out.h.push(r2(Math.max(fin(x.h) ? x.h : x.c, o, x.c))); out.l.push(r2(Math.min(fin(x.l) && x.l > 0 ? x.l : x.c, o, x.c))); out.c.push(r2(x.c)); out.v.push(fin(x.v) ? x.v : 0); for (const k of MAS) out[`s${k}`].push(smaAt(k, i)); }
  return out;
}

// ---- what a chart shows, as numbers (for Ask AI's chart read) ---------------------------------------------------------
// Swing highs / lows (a bar higher / lower than the 5 on each side) near today's price, clustered within 1.5%, become
// resistance above and support below; plus the 20-day box, distance from the moving averages and the volume pattern.
// Facts only: the AI describes them, the app does not turn them into a buy or sell call.
export function chartFacts(bars = [], { nifty = null } = {}) {
  const b = bars.filter(x => x && fin(x.c) && x.c > 0); if (b.length < 30) return null;
  const st = barStats(b), n = b.length, last = b[n - 1], H = x => (fin(x.h) && x.h > 0 ? x.h : x.c), L = x => (fin(x.l) && x.l > 0 ? x.l : x.c);
  const win = b.slice(-260), piv = [];
  for (let i = 5; i < win.length - 2; i++) { const s = win.slice(i - 5, i + 6); if (H(win[i]) >= Math.max(...s.map(H))) piv.push({ p: H(win[i]), t: win[i].t, kind: "high" }); if (L(win[i]) <= Math.min(...s.map(L))) piv.push({ p: L(win[i]), t: win[i].t, kind: "low" }); }
  const zones = []; for (const x of piv.sort((a, c) => a.p - c.p)) { const z = zones.at(-1); if (z && x.p <= z.hi * 1.015) { z.hi = Math.max(z.hi, x.p); z.touches++; z.last = Math.max(z.last, x.t); } else zones.push({ lo: x.p, hi: x.p, touches: 1, last: x.t }); }
  const lvl = z => ({ price: r2((z.lo + z.hi) / 2), touches: z.touches, lastTouched: dayOfT(z.last), pctAway: r1(((z.lo + z.hi) / 2 / last.c - 1) * 100) });
  const resistance = zones.filter(z => z.lo > last.c * 1.005).slice(0, 3).map(lvl), support = zones.filter(z => z.hi < last.c * 0.995).slice(-3).reverse().map(lvl);
  const dist = k => (fin(st[`sma${k}`]) ? r1((last.c / st[`sma${k}`] - 1) * 100) : null), up = b.slice(-20), vUp = mean(up.filter((x, i) => i && x.c > up[i - 1].c && fin(x.v)).map(x => x.v)), vDn = mean(up.filter((x, i) => i && x.c < up[i - 1].c && fin(x.v)).map(x => x.v));
  const runUp = (() => { let i = n - 1; while (i > 0 && b[i].c >= b[i - 1].c) i--; return { days: n - 1 - i, pct: r1((last.c / b[i].c - 1) * 100) }; })();
  const ext = dist(20), stretched = fin(ext) && fin(st.rsi) ? (ext > 12 || st.rsi > 78 ? "stretched" : ext > 6 || st.rsi > 70 ? "somewhat extended" : "close to its averages") : null;
  return { day: st.day, price: st.price, changePct: st.chgPct, volume: st.vol, avgVolume20: st.avgVol, relVolume: st.relVol, rsi14: st.rsi,
    dma: Object.fromEntries(MAS.map(k => [k, { value: st[`sma${k}`], pctAway: dist(k) }])), box20: st.base ? { ...st.base, closedAbove: !!st.brk20 } : null,
    high52: st.high52, high52Ago: st.high52Ago, low52: st.low52, below52Pct: r1((1 - st.price / st.high52) * 100), ret1m: st.ret1m, ret3m: st.ret3m,
    vsNifty3m: fin(nifty) && fin(st.ret3m) ? r1(st.ret3m - nifty) : null, upDayVolVsDownDay: vUp > 0 && vDn > 0 ? r2(vUp / vDn) : null, upStreak: runUp, stretch: stretched, resistance, support };
}

// ---- which stocks to keep a history for ----------------------------------------------------------------------------
// store: the whole-market closes of the last weeks { days, closes: { day: { SYM: [close, tradedValueRs] } } }
// → symbols whose average traded value is at least minValueCr crore a day, most traded first, at most `max`.
export function liquidUniverse(store, { minValueCr = 2, max = 1200, minPrice = 5 } = {}) {
  const days = (store?.days || []).slice(-20), sum = new Map();
  for (const d of days) for (const [sym, [c, val]] of Object.entries(store.closes?.[d] || {})) { if (!(c >= minPrice) || !fin(val)) continue; const g = sum.get(sym) || sum.set(sym, [0, 0]).get(sym); g[0] += val; g[1]++; }
  return [...sum].map(([sym, [v, k]]) => [sym, v / k / 1e7, k]).filter(([, cr, k]) => cr >= minValueCr && k >= Math.min(5, days.length)).sort((a, b) => b[1] - a[1]).slice(0, max).map(x => x[0]);
}
// A day's file against the symbols seen so far → the ones trading for the first time (new listings), with their first prices
export function newListings(known, rows, day) {
  const out = [];
  for (const r of rows) if (r.symbol && !known.has(r.symbol) && ["EQ", "BE", "BZ"].includes(r.series || "EQ")) out.push({ symbol: r.symbol, day, open: r.open > 0 ? r.open : r.close, high: r.high > 0 ? r.high : r.close, low: r.low > 0 ? r.low : r.close, close: r.close });
  return out;
}
// NSE's list of past public issues → { SYMBOL: { price, name, listed } }. Field names have changed over time, so several are tried.
export function parsePastIssues(json) {
  const list = Array.isArray(json) ? json : Array.isArray(json?.data) ? json.data : [], out = {};
  const num = v => { const m = String(v ?? "").replace(/,/g, "").match(/(\d+(?:\.\d+)?)(?!.*\d)/); return m ? Number(m[1]) : null; }; // the last number: "Rs.95 to Rs.100" → 100
  for (const x of list) {
    const sym = String(x.symbol || x.Symbol || "").trim().toUpperCase(); if (!sym) continue;
    if (x.securityType && !/^(eq|equity|sme)?$/i.test(String(x.securityType).trim()) && !/equity/i.test(x.securityType)) continue;
    const price = num(x.issuePrice ?? x.finalPrice ?? x.cutOffPrice) ?? num(x.priceRange ?? x.priceBand ?? x.issuePriceRange);
    if (price > 0) out[sym] = { price, name: x.company || x.companyName || x.securityName || null, listed: x.listingDate || x.dateOfListing || null };
  }
  return out;
}
// The highest price in Yahoo's monthly full history → { ath, day } (prices there are already adjusted for splits)
export function athFromBars(bars = []) {
  let hi = 0, t = null; for (const b of bars) { const h = fin(b.h) && b.h > 0 ? b.h : b.c; if (h > hi) { hi = h; t = b.t; } }
  return hi > 0 ? { ath: r2(hi), day: dayOfT(t) } : null;
}
