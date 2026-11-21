// Sector performance: every NSE sector / theme index and its stocks, with returns over 1 day … 1 year (or since a date
// you pick), distance from the 52-week high and low, and strength against Nifty 50. Pure functions; the server keeps
// the daily closes of all NSE indices (from NSE's ind_close_all files) and the stocks' daily bars.
const fin = v => Number.isFinite(v);
const r2 = v => (fin(v) ? Math.round(v * 100) / 100 : null);

export const PERIODS = Object.freeze({ d1: "1 day", w1: "1 week", m1: "1 month", m3: "3 months", m6: "6 months", y1: "1 year" });
export const PERIOD_SHORT = Object.freeze({ d1: "1D", w1: "1W", m1: "1M", m3: "3M", m6: "6M", y1: "1Y" });

// ---- which indices are sectors -------------------------------------------------------------------------------------
// NSE's file lists ~150 indices. Broad-market ones (Nifty 50, Midcap 150…) and strategy / bond / volatility indices are
// told apart by name, so a new sector index NSE adds shows up by itself.
const BROAD = /^nifty\s*(50|next\s*50|100|200|500|midcap\s*(50|100|150|select)|smallcap\s*(50|100|250)|microcap\s*250|total\s*market|largemidcap\s*250|midsmallcap\s*400|mid\s*small\s*cap\s*400|500\s*multicap.*|large\s*mid\s*cap\s*250)$/i;
const STRATEGY = /alpha|beta|low\s*vol|quality|value\s*\d|momentum|dividend|growth\s*sectors|equal\s*weight|shariah|esg|multi[-\s]*factor|quant|arbitrage|futures|leverag|inverse|\bpr\b|\btr\b|g-?sec|\bbond|sdl|t-?bill|\brate\b|vix|\b1d\b|top\s*\d+|capped|\b(tata|aditya|mahindra)\b|corporate\s*group|\bx\b|sensex|nifty\s*(50|100|200|500)\s*(value|quality|alpha|equal|momentum|low)|liquid|gold|silver|\bbees?\b|\bdebt\b|\bbharat\b|\bcpse\s*bond|\b(20|50)\s*(index)?$/i;
const THEME = /capital\s*market|defence|digital|internet|tourism|railway|ev\b|new\s*age|mobility|housing|manufactur|consumption|commodit|infra|energy|\bpse\b|cpse|mnc|rural|logistic|transport|services\s*sector|non-?cyclical|waves|core\s*housing|corporate|conglomerate|innovation|new\s*consum|india\s*select|hospital|chemical|ipo|sme|emerging/i;
export function classifyIndex(name) {
  const n = String(name || "").trim().replace(/\s+index$/i, "").replace(/\s+/g, " ");
  if (!/^nifty/i.test(n)) return "other";
  if (/^nifty\s*50$/i.test(n)) return "benchmark";
  if (BROAD.test(n)) return "broad";
  if (STRATEGY.test(n) && !/financial\s*services\s*25\/50|pharma|bank/i.test(n)) return "strategy";
  return THEME.test(n) ? "theme" : "sector";
}
// "Nifty Fin Service" and "NIFTY FINANCIAL SERVICES" are the same index on different NSE pages
const ALIASES = { NIFTYFINSERVICE: "NIFTYFINANCIALSERVICES", NIFTYFINSRV2550: "NIFTYFINANCIALSERVICES2550", NIFTYMIDSMLHLTH: "NIFTYMIDSMALLHEALTHCARE", NIFTYPVTBANK: "NIFTYPRIVATEBANK", NIFTYCONSRDURBL: "NIFTYCONSUMERDURABLES", NIFTYOILANDGAS: "NIFTYOILGAS", NIFTYHEALTHCARE: "NIFTYHEALTHCAREINDEX", NIFTYINDDIGITAL: "NIFTYINDIADIGITAL", NIFTYINDDEFENCE: "NIFTYINDIADEFENCE", NIFTYCAPITALMKT: "NIFTYCAPITALMARKETS", NIFTYINDTOURISM: "NIFTYINDIATOURISM", NIFTYMSITTELCM: "NIFTYMIDSMALLITANDTELECOM", NIFTYMSFINSERV: "NIFTYMIDSMALLFINANCIALSERVICES", NIFTYSERVSECTOR: "NIFTYSERVICESSECTOR" };
export const idxKey = name => { const k = String(name || "").toUpperCase().replace(/&/g, "AND").replace(/[^A-Z0-9]/g, "").replace(/INDEX$/, ""); return ALIASES[k] || ALIASES[k.replace(/AND/g, "")] || k; };

// ---- returns from a daily series -----------------------------------------------------------------------------------
// series: [[day "YYYY-MM-DD", close], …] oldest first. Each period is measured from the last close on or before the
// same calendar date that long ago (as broker tools do), so holidays do not shift it.
const back = (day, k) => { const d = new Date(`${day}T12:00:00Z`); if (k === "d1") return null; if (k === "w1") d.setUTCDate(d.getUTCDate() - 7); else { const m = { m1: 1, m3: 3, m6: 6, y1: 12 }[k]; const want = d.getUTCMonth() - m; d.setUTCDate(1); d.setUTCMonth(want); const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(); d.setUTCDate(Math.min(Number(day.slice(8)), last)); } return d.toISOString().slice(0, 10); };
function closeOnOrBefore(series, day) { let lo = 0, hi = series.length - 1, ans = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (series[m][0] <= day) { ans = m; lo = m + 1; } else hi = m - 1; } return ans; }
export function perf(series = [], { from = null } = {}) {
  const s = series.filter(x => x && fin(x[1]) && x[1] > 0); if (s.length < 2) return null;
  const [day, last] = s[s.length - 1], ret = {};
  for (const k of Object.keys(PERIODS)) {
    if (k === "d1") { ret.d1 = r2((last / s[s.length - 2][1] - 1) * 100); continue; }
    const at = back(day, k), i = closeOnOrBefore(s, at);
    ret[k] = i >= 0 && s[0][0] <= at ? r2((last / s[i][1] - 1) * 100) : null; // null when the history does not reach that far
  }
  if (from) { const i = closeOnOrBefore(s, from); ret.custom = i >= 0 && i < s.length - 1 ? r2((last / s[i][1] - 1) * 100) : null; }
  const yearAgo = back(day, "y1"), yr = s.filter(x => x[0] > yearAgo), hi = Math.max(...yr.map(x => x[1])), lo = Math.min(...yr.map(x => x[1]));
  return { day, last: r2(last), ret, high52: r2(hi), low52: r2(lo), fromHigh: r2((last / hi - 1) * 100), fromLow: r2((last / lo - 1) * 100), days: s.length, firstDay: s[0][0] };
}
// strength against a benchmark over each period: the stock's return minus the benchmark's, in percentage points
export function relStrength(p, bench) { if (!p || !bench) return {}; const out = {}; for (const k of [...Object.keys(PERIODS), "custom"]) out[k] = fin(p.ret[k]) && fin(bench.ret[k]) ? r2(p.ret[k] - bench.ret[k]) : null; return out; }

// ---- the index-close store -----------------------------------------------------------------------------------------
// store: { days: [day…], names: { KEY: { name, closes: { day: close } } } }; rows from parseIndexCloses
export function addIndexDay(store, day, rows) {
  store.days ||= []; store.names ||= {};
  if (!store.days.includes(day)) { store.days.push(day); store.days.sort(); }
  for (const r of rows) { if (!(r.close > 0)) continue; const k = idxKey(r.name), e = (store.names[k] ||= { name: r.name, closes: {} }); e.closes[day] = r.close; if (r.pe > 0) e.pe = r.pe; if (r.pb > 0) e.pb = r.pb; if (r.dy >= 0) e.dy = r.dy; e.name = r.name; }
  return store;
}
export const indexSeries = e => Object.entries(e?.closes || {}).sort((a, b) => (a[0] < b[0] ? -1 : 1));
// drop days older than `keepDays` calendar days before the newest day
export function trimIndexStore(store, keepDays = 420) {
  const last = store.days?.at(-1); if (!last) return store; const cut = new Date(Date.parse(`${last}T12:00:00Z`) - keepDays * 864e5).toISOString().slice(0, 10);
  store.days = store.days.filter(d => d >= cut); for (const e of Object.values(store.names || {})) for (const d of Object.keys(e.closes)) if (d < cut) delete e.closes[d];
  return store;
}

// ---- sorting -------------------------------------------------------------------------------------------------------
export const SORT_KEYS = ["d1", "w1", "m1", "m3", "m6", "y1", "custom", "fromHigh", "fromLow", "rs", "name"];
export function sortRows(rows, key = "m3", dir = -1) {
  const val = r => (key === "name" ? r.name : key === "rs" ? r.rs?.[r.period] : key === "fromHigh" || key === "fromLow" ? r[key] : r.ret?.[key]);
  return rows.sort((a, b) => { const x = val(a), y = val(b); if (x === null || x === undefined) return y === null || y === undefined ? 0 : 1; if (y === null || y === undefined) return -1; return typeof x === "string" ? x.localeCompare(y) * dir : (x - y) * dir; });
}

// ---- TradingView ---------------------------------------------------------------------------------------------------
// TradingView's "Import list" takes a .txt file of symbols separated by commas; "###Name" starts a section.
// TradingView writes NSE symbols with "_" for "&" and "-" (M&M → NSE:M_M, BAJAJ-AUTO → NSE:BAJAJ_AUTO).
export const tvSymbol = sym => `NSE:${String(sym).toUpperCase().replace(/[&-]/g, "_")}`;
export function tvWatchlist(sections = []) {
  const out = [], seen = new Set();
  for (const s of sections) {
    const syms = (s.symbols || []).map(tvSymbol).filter(x => !seen.has(x) && seen.add(x)); if (!syms.length) continue;
    if (s.title) out.push(`###${String(s.title).replace(/[,#\r\n]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 60)}`);
    out.push(...syms);
  }
  return out.join(",");
}
