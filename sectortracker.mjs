// Sector tracker: your own sector-wise stock lists ("1. Optical Fiber · Sterlite Technologies · HFCL …"), pasted as text,
// matched to listed symbols, and for every stock the trend and entry levels read from its daily chart: a breakout level
// (the 55-day high), a pull-back zone (between the 20- and 50-day averages in an uptrend) and a stop. Pure functions.
// Levels describe the chart; they are not buy calls.
const fin = v => typeof v === "number" && Number.isFinite(v);
const r2 = v => Math.round(v * 100) / 100, r1 = v => Math.round(v * 10) / 10;
const mean = a => a.reduce((s, x) => s + x, 0) / a.length;

// ---- the pasted list → groups of names -------------------------------------------------------------------------------
// Headings: "1. Optical Fiber", "## Pharma", "Pharma / CDMO:"; items: "* HFCL", "- BSE", "• MCX", or plain lines under a
// heading; several names on one line may be separated by commas. A title line before the first heading is ignored.
export function parseTrackerText(text) {
  const groups = []; let cur = null;
  const clean = s => s.replace(/\s+/g, " ").replace(/^[\s*•·\-–—>]+/, "").replace(/[*_`]/g, "").trim();
  for (const raw of String(text || "").replace(/\r/g, "").split("\n")) {
    const line = raw.trim(); if (!line) continue;
    const head = line.match(/^(?:#{1,4}\s*|\d{1,2}\s*[.)]\s+)(.+)$/) || (!/^[*•\-–]/.test(line) && /:\s*$/.test(line) ? [null, line.replace(/:\s*$/, "")] : null);
    if (head) { cur = { title: clean(head[1]).slice(0, 60), names: [] }; groups.push(cur); continue; }
    const item = line.match(/^[*•\-–·]\s*(.+)$/);
    if (!cur) { if (!item) continue; cur = { title: "My stocks", names: [] }; groups.push(cur); }
    for (const n of clean(item ? item[1] : line).split(/\s*[,;]\s*/)) if (n && n.length <= 60 && cur.names.length < 80 && !cur.names.includes(n)) cur.names.push(n);
  }
  return groups.filter(g => g.names.length).slice(0, 40);
}

// ---- names → symbols --------------------------------------------------------------------------------------------------
// Short names people use that a plain name search gets wrong (checked against the instrument list before use)
export const ALIASES = Object.freeze({
  "sterlite technologies": "STLTECH", "sterlite tech": "STLTECH", hfcl: "HFCL", "e2e networks": "E2E", "netweb technologies": "NETWEB", netweb: "NETWEB",
  mcx: "MCX", bse: "BSE", cdsl: "CDSL", nse: "NSE", "laurus labs": "LAURUSLABS", laurus: "LAURUSLABS", "shilpa medicare": "SHILPAMED", "sakar healthcare": "SAKAR",
  morepen: "MOREPENLAB", "aarti pharma": "AARTIPHARM", "aarti pharmalabs": "AARTIPHARM", "sai life": "SAILIFE", "gland pharma": "GLAND", "divis labs": "DIVISLAB", "divi's labs": "DIVISLAB",
  neuland: "NEULANDLAB", "neuland labs": "NEULANDLAB", eternal: "ETERNAL", zomato: "ETERNAL", cupid: "CUPID", ethos: "ETHOSLTD", paytm: "PAYTM",
  "ather energy": "ATHERENERG", ather: "ATHERENERG", "lumax auto tech": "LUMAXTECH", sjs: "SJS", "divgi torq": "DIVGITTS", "craftsman automation": "CRAFTSMAN", "uno minda": "UNOMINDA",
  "sona blw": "SONACOMS", sona: "SONACOMS", bosch: "BOSCHLTD", "gabriel india": "GABRIEL", "tvs motor": "TVSMOTOR", "bajaj auto": "BAJAJ-AUTO", "rolex rings": "ROLEXRINGS",
  pricol: "PRICOLLTD", "steel strips": "SSWL", "steel strips wheels": "SSWL", "sky gold": "SKYGOLD", tbz: "TBZ", "pc jewellers": "PCJEWELLER", "pc jeweller": "PCJEWELLER",
  titan: "TITAN", kalyan: "KALYANKJIL", "kalyan jewellers": "KALYANKJIL", "pn gadgil": "PNGJL", "p n gadgil": "PNGJL", aeroflex: "AEROFLEX", "krn heat exchanger": "KRN",
  "mtar tech": "MTARTECH", mtar: "MTARTECH", "sansera engineering": "SANSERA", "azad engineering": "AZAD", aequs: "AEQUS", "marine electricals": "MARINE",
  "syrma sgs": "SYRMA", "welspun corp": "WELCORP", "man industries": "MANINDS", "td power systems": "TDPOWERSYS", "td power": "TDPOWERSYS", "ge vernova t&d": "GVT&D",
  "pitti engineering": "PITTIENG", "kirloskar oil engines": "KIRLOSENG", "abb india": "ABB", "siemens india": "SIEMENS", siemens: "SIEMENS", "siemens energy": "ENRIN",
  "schneider electric": "SCHNEIDER", "hitachi energy india": "POWERINDIA", "hitachi energy": "POWERINDIA", "cummins india": "CUMMINSIND", "cg power": "CGPOWER", "quality power": "QPOWER",
  "acutaas": "ACUTAAS", "esds": "ESDS", "timex": "TIMEX"
});
const SYN = { labs: ["laboratories", "lab", "labs"], lab: ["laboratories"], pharma: ["pharmaceuticals", "pharmaceutical", "pharmalabs", "pharma"], jewel: ["jewellers", "jewellery", "jewels", "jewel", "jewelry"],
  jewellers: ["jewellery", "jewels"], tech: ["technologies", "technology", "tech", "techno"], engg: ["engineering"], auto: ["automotive", "auto", "automobiles"], motor: ["motors", "motor"],
  healthcare: ["health", "healthcare"], ind: ["industries", "india"], intl: ["international"], corp: ["corporation", "corp"], hsg: ["housing"], fin: ["finance", "financial"] };
const STOP = new Set(["ltd", "limited", "the", "and", "of", "co", "company", "india", "(india)", "pvt", "private", "&"]);
const GENERIC = new Set(["pharma", "pharmaceuticals", "labs", "lab", "laboratories", "drugs", "healthcare", "health", "life", "sciences", "jewel", "jewels", "jewellers", "jewellery", "gold", "diamonds", "tech", "technologies", "technology", "engineering", "engg", "industries", "ind", "auto", "automotive", "motor", "motors", "power", "energy", "electricals", "electric", "systems", "solutions", "services", "infra", "infrastructure", "finance", "fin", "capital", "steel", "chemicals", "foods", "networks", "products", "enterprises", "international", "intl", "global", "corp", "corporation", "group", "holdings", "ventures", "projects"]);
const words = s => String(s || "").toLowerCase().replace(/['’`.]/g, "").replace(/[^a-z0-9&]+/g, " ").split(" ").filter(w => w && !STOP.has(w));
const wordMatch = (q, n) => n.startsWith(q) || (q.length >= 4 && n.length >= 4 && q.startsWith(n)) || (SYN[q] || []).some(s => n.startsWith(s));
// how well a name fits a listed company, 0–100
export function nameScore(query, x) {
  const qw = words(query), nw = words(x.name), qs = String(query).toUpperCase().replace(/[^A-Z0-9&-]/g, "");
  if (x.symbol === qs) return 100;
  if (!qw.length || !nw.length) return 0;
  const qj = qw.join(""), nj = nw.join(""); if (qj === nj) return 98; if (qj.length >= 6 && nj.startsWith(qj)) return 92; // "High Voltage" = "Highvoltage"
  const hit = qw.filter(q => nw.some(n => wordMatch(q, n))).length; if (!hit) return 0;
  // a sector word alone ("pharma", "jewel") is no match: "Kwality Pharma" is not Gland Pharma
  const own = qw.filter(q => !GENERIC.has(q)); if (own.length && !own.some(q => nw.some(n => wordMatch(q, n)))) return 0;
  let s = hit / qw.length * 70;
  if (wordMatch(qw[0], nw[0])) s += 15;                       // starts the same way
  s += Math.max(0, 10 - Math.max(0, nw.length - qw.length) * 2.5); // few extra words in the company's name
  if (x.exchange === "NSE") s += 3;
  if (x.symbol.startsWith(qs.slice(0, 4)) && qs.length >= 4) s += 4;
  return Math.min(99, r1(s));
}
// master: [{ symbol, name, exchange }] → { status: ok | pick | none, symbol, exchange, name, candidates }
export function resolveName(master, input) {
  const q = String(input || "").trim(), al = ALIASES[q.toLowerCase()];
  if (al) { const x = master.find(m => m.symbol === al && m.exchange === "NSE") || master.find(m => m.symbol === al); if (x) return { status: "ok", symbol: x.symbol, exchange: x.exchange, name: x.name, how: "alias", candidates: [] }; }
  const scored = master.map(x => [nameScore(q, x), x]).filter(([s]) => s >= 45).sort((a, b) => b[0] - a[0] || (a[1].exchange === "NSE" ? -1 : 1) || a[1].name.length - b[1].name.length);
  // one company listed on both exchanges counts once (NSE first)
  const seen = new Set(), uniq = scored.filter(([, x]) => { const k = words(x.name).join(" "); if (seen.has(k)) return false; seen.add(k); return true; });
  const cands = uniq.slice(0, 6).map(([s, x]) => ({ symbol: x.symbol, exchange: x.exchange, name: x.name, score: s }));
  if (!cands.length) return { status: "none", symbol: null, exchange: null, name: null, candidates: [] };
  const [a, b] = cands;
  if ((a.score >= 85 && (!b || a.score - b.score >= 8)) || (a.score >= 75 && !b)) return { status: "ok", symbol: a.symbol, exchange: a.exchange, name: a.name, how: "name", candidates: cands.slice(1, 4) };
  return { status: "pick", symbol: null, exchange: null, name: null, candidates: cands };
}

// ---- one stock's chart → trend and entry levels ------------------------------------------------------------------------
// bars: daily, oldest first [{ t, o, h, l, c, v }] (already split-adjusted). price: today's price if newer than the last bar.
export function entryLevels(bars = [], price = null) {
  const b = bars.filter(x => x && fin(x.c) && x.c > 0); if (b.length < 25) return null;
  const n = b.length, c = b.map(x => x.c), last = fin(price) && price > 0 ? price : c[n - 1];
  const sma = k => (n >= k ? mean(c.slice(-k)) : null), d20 = sma(20), d50 = sma(50), d200 = sma(200);
  const hi = (k, skip = 1) => Math.max(...b.slice(Math.max(0, n - k - skip), n - skip).map(x => (fin(x.h) ? x.h : x.c)));
  const lo = k => Math.min(...b.slice(-k).map(x => (fin(x.l) ? x.l : x.c)));
  const tr = b.slice(-15).map((x, i, a) => (i ? Math.max((x.h ?? x.c) - (x.l ?? x.c), Math.abs((x.h ?? x.c) - a[i - 1].c), Math.abs((x.l ?? x.c) - a[i - 1].c)) : null)).filter(fin);
  const atr = tr.length ? mean(tr) : last * 0.02;
  const pivot = hi(55), hi52 = Math.max(...b.slice(-250).map(x => (fin(x.h) ? x.h : x.c))), lo52 = Math.min(...b.slice(-250).map(x => (fin(x.l) ? x.l : x.c)));
  const ret = k => (n > k ? r1((last / c[n - 1 - k] - 1) * 100) : null);
  const trend = d50 && d200 ? (last > d50 && d50 > d200 ? "up" : last < d50 && d50 < d200 ? "down" : last > d200 ? "mixed-up" : "mixed-down") : d50 ? (last > d50 ? "mixed-up" : "mixed-down") : "new";
  const zone = d20 && d50 && trend !== "down" ? [r2(Math.min(d20, d50)), r2(Math.max(d20, d50))] : null;
  const trigger = r2(pivot * 1.005), stopBase = Math.min(lo(20), d50 ?? Infinity), stop = r2(stopBase - atr * 0.5);
  const fromPivot = r1((last / pivot - 1) * 100), above50 = d50 ? r1((last / d50 - 1) * 100) : null, above20 = d20 ? r1((last / d20 - 1) * 100) : null;
  // where it stands now
  let status;
  if (last > pivot && fromPivot <= 4 && trend !== "down") status = "breakout";            // just broke out
  else if (trend === "down") status = "downtrend";
  else if ((above20 !== null && above20 > 8) || (above50 !== null && above50 > 15)) status = "extended";
  else if (fromPivot >= -4 && fromPivot <= 0) status = "near-breakout";
  else if (zone && last >= zone[0] * 0.99 && last <= zone[1] * 1.01) status = "pullback";
  else status = "base";
  const entryRef = status === "pullback" ? last : trigger;
  return {
    price: r2(last), d20: d20 && r2(d20), d50: d50 && r2(d50), d200: d200 && r2(d200), pivot: r2(pivot), trigger, zone, stop, atr: r2(atr),
    risk: entryRef > stop ? r1((entryRef - stop) / entryRef * 100) : null, hi52: r2(hi52), lo52: r2(lo52), fromHi52: r1((last / hi52 - 1) * 100),
    fromPivot, above50, trend, status, r1m: ret(21), r3m: ret(63), r1y: ret(250), bars: n
  };
}
export const STATUS = Object.freeze({
  breakout: "🚀 Broke out", "near-breakout": "🎯 Near breakout", pullback: "🪃 In pull-back zone", base: "⏳ Building a base", extended: "🔥 Extended", downtrend: "🔻 Downtrend"
});
// a sector's numbers from its stocks' levels
export function groupSummary(rows) {
  const L = rows.map(r => r.levels).filter(Boolean), avg = k => { const v = L.map(x => x[k]).filter(fin); return v.length ? r1(mean(v)) : null; };
  return { stocks: rows.length, priced: L.length, up: L.filter(x => x.trend === "up").length, near: L.filter(x => x.status === "near-breakout" || x.status === "breakout").length,
    pullback: L.filter(x => x.status === "pullback").length, r1m: avg("r1m"), r3m: avg("r3m"), r1y: avg("r1y") };
}
