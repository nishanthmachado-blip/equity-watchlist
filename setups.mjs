// Setup alerts, the market part of the morning brief, and the tax-harvest reminder. Pure functions; the server feeds
// them saved data (Stock screens rows, the sector store, the Trade desk regime, the Tax view's harvest ideas).
//
//   Breakouts on volume    a stock closed above its 20-day range on 1.5× volume (RSI 55–78, above the 50 DMA), or
//                          made a new all-time high on 1.5× volume above the 220 DMA
//   Sector into the top 5  a sector index joined the 5 best over 3 months (it was not there the day before)
//   Regime change          the Trade desk market regime moved (full size ↔ half size ↔ defensive)
//   Tax harvest            1 Jan – 31 Mar: unused ₹1.25 lakh long-term exemption and the holdings that would use it
//
// Near / at a stop-loss is already a swing alert (swing-stop), so it is not repeated here. Nothing here is advice.
const fin = v => Number.isFinite(v);
const r1 = v => Math.round(v * 10) / 10;
const rp = v => `₹${Math.round(v).toLocaleString("en-IN")}`;
export const SETUP_DEFAULTS = Object.freeze({ on: false, breakouts: true, sectors: true, regime: true, mineOnly: false, harvest: true });
export function sanitizeSetups(b = {}, prev = {}) {
  const out = { ...SETUP_DEFAULTS, ...prev };
  for (const k of Object.keys(SETUP_DEFAULTS)) if (b[k] !== undefined) out[k] = b[k] === true || b[k] === "1" || b[k] === 1 || b[k] === "true";
  return out;
}

// rows: screen rows (screens.mjs screenRow, with ret3m / rsi / brk20 / relVol / above / athAgo); leaders: Map symbol →
// leading sector; nifty3m: Nifty 50's 3-month return; mine: Set of symbols you hold / watch / swing.
export function pickBreakouts(rows = [], { leaders = null, nifty3m = null, mine = new Set(), limit = 12 } = {}) {
  const out = [];
  for (const r of rows) {
    if (!(r.relVol >= 1.5) || !(r.chgPct > 0)) continue;
    const range = r.brk20 && fin(r.rsi) && r.rsi >= 55 && r.rsi <= 78 && r.above?.[50] === true;
    const ath = r.athAgo === 0 && r.above?.[220] === true;
    if (!range && !ath) continue;
    const rs = fin(r.ret3m) && fin(nifty3m) ? r1(r.ret3m - nifty3m) : null;
    out.push({ symbol: r.symbol, name: r.name || r.symbol, kind: ath ? "ath" : "range", price: r.price, chgPct: r.chgPct, relVol: r.relVol, rsi: r.rsi ?? null, rs3m: rs, sector: leaders?.get(r.symbol) || null, mine: mine.has(r.symbol) });
  }
  // yours first, then a leading sector, then strength against Nifty, then volume
  out.sort((a, b) => (b.mine - a.mine) || (!!b.sector - !!a.sector) || ((b.rs3m ?? -99) - (a.rs3m ?? -99)) || b.relVol - a.relVol);
  return out.slice(0, limit);
}
const brkLine = b => `${b.symbol} ${b.chgPct > 0 ? "+" : ""}${b.chgPct}% on ${b.relVol}× volume${b.kind === "ath" ? " (new all-time high)" : " (20-day range breakout)"}${b.sector ? ` · ${b.sector.replace(/^Nifty /i, "")} leads` : ""}${b.mine ? " · yours" : ""}`;

// prev: { day, regime, top: [sector keys] } from the last run (null the first time: nothing fires, only the state is
// saved); pulse: { regime: { key, label, advice }, sectors: [{ key, name, m3 }] (top 5), breakouts }; prefs: sanitizeSetups.
export function setupEvents({ day, prev = null, pulse = {}, prefs = SETUP_DEFAULTS, at = new Date().toISOString() } = {}) {
  const P = { ...SETUP_DEFAULTS, ...prefs }, evs = [], top = (pulse.sectors || []).map(s => s.key), regime = pulse.regime?.key && pulse.regime.key !== "unknown" ? pulse.regime.key : prev?.regime ?? null;
  const state = { day, regime, top: top.length ? top : prev?.top || [] };
  if (!P.on || !day) return { events: [], state };
  if (P.regime && prev?.regime && regime && regime !== prev.regime) {
    const better = { defensive: 0, half: 1, full: 2 }[regime] > { defensive: 0, half: 1, full: 2 }[prev.regime];
    evs.push({ key: `setup-regime-${day}-${regime}`, at, type: "setup-regime", title: `${better ? "📈" : "📉"} Market regime: ${pulse.regime.label}`, detail: pulse.regime.advice || "" });
  }
  if (P.sectors && prev?.top?.length && top.length) {
    const was = new Set(prev.top);
    for (const s of pulse.sectors) if (!was.has(s.key)) evs.push({ key: `setup-sector-${day}-${s.key}`, at, type: "setup-sector", title: `🏆 ${s.name} is now a top-5 sector`, detail: `${s.m3 > 0 ? "+" : ""}${s.m3}% over 3 months. Its leaders are on Stock screens → Leaders in leading sectors.` });
  }
  if (P.breakouts) {
    const list = (pulse.breakouts || []).filter(b => !P.mineOnly || b.mine);
    if (list.length) evs.push({ key: `setup-breakouts-${day}`, at, type: "setup-breakout", title: `🚀 ${list.length} breakout${list.length === 1 ? "" : "s"} on volume today`, detail: list.slice(0, 8).map(brkLine).join("\n") + (list.length > 8 ? `\n…and ${list.length - 8} more on Stock screens.` : "") });
  }
  return { events: evs, state };
}

// The market lines of the morning brief: regime, leading sectors, last session's breakouts
export function marketSection(pulse = null) {
  if (!pulse) return [];
  const S = [], r = pulse.regime;
  if (r?.key && r.key !== "unknown") S.push({ key: "regime", icon: r.key === "full" ? "🟢" : r.key === "half" ? "🟡" : "🔴", title: "Market", items: [{ symbol: null, text: `${r.label}${fin(r.score) && fin(r.max) ? ` (${r.score} of ${r.max} checks)` : ""}` }] });
  if (pulse.sectors?.length) S.push({ key: "sectors", icon: "🏆", title: "Leading sectors (3 months)", items: pulse.sectors.map(s => ({ symbol: null, text: `${s.name.replace(/^Nifty /i, "")} ${s.m3 > 0 ? "+" : ""}${s.m3}%` })) });
  if (pulse.breakouts?.length) S.push({ key: "breakouts", icon: "🚀", title: "Breakouts on volume (last session)", items: pulse.breakouts.slice(0, 8).map(b => ({ symbol: b.symbol, text: brkLine(b) })) });
  return S;
}

// ---- tax harvest (India: listed equity long-term gains are tax-free up to ₹1.25 lakh a year per person) ----------
// holders: [{ name, exemptLeft, ideas: [{ symbol, name, qty, gain, kind }] }] (ideas from the Tax view, oldest shares
// first). Shown from 1 January to 31 March. Reminder events on a few dates so it is not a daily nag.
export const HARVEST_DATES = ["01-05", "02-01", "03-01", "03-15", "03-25"];
export function harvestReminder({ today, holders = [], minLeft = 10000 } = {}) {
  const m = Number(String(today).slice(5, 7)); if (!(m >= 1 && m <= 3)) return null;
  const y = Number(String(today).slice(0, 4)), end = `${y}-03-31`, daysLeft = Math.round((Date.parse(end) - Date.parse(today)) / 864e5);
  const list = holders.filter(h => fin(h.exemptLeft) && h.exemptLeft >= minLeft && h.ideas?.length).map(h => {
    const ideas = h.ideas.filter(x => x.gain > 0).slice(0, 6), use = Math.min(h.exemptLeft, ideas.reduce((a, x) => a + x.gain, 0));
    return { name: h.name, exemptLeft: Math.round(h.exemptLeft), use: Math.round(use), taxSavedLater: Math.round(use * 0.125), ideas };
  }).filter(h => h.ideas.length);
  if (!list.length) return null;
  const text = h => `${h.name === "Me" ? "You have" : `${h.name} has`} ${rp(h.exemptLeft)} of tax-free long-term gain left: ${h.ideas.map(x => `${x.symbol || x.name} ${x.qty} (${rp(x.gain)})`).join(", ")}`;
  return { fyEnd: end, daysLeft, holders: list, lines: list.map(text),
    how: `Sell these before ${end.slice(8)} March (settled by then: sell by the last trading day before it), buy the same shares back the next trading day (same-day sell + buy counts as intraday). Your cost goes up, so future tax falls by about 12.5% of the gain booked. Brokerage, STT and a day out of the market are the cost.` };
}
export function harvestEvent(h, today) {
  if (!h || !HARVEST_DATES.includes(String(today).slice(5))) return null;
  return { key: `harvest-${String(today).slice(0, 4)}-${String(today).slice(5)}`, at: new Date().toISOString(), type: "tax-harvest", title: `🧾 Tax harvest: ${h.daysLeft} days to 31 March`, detail: `${h.lines.join("\n")}\n${h.how}` };
}
export function harvestSection(h) {
  if (!h) return [];
  return [{ key: "harvest", icon: "🧾", title: `Tax harvest before 31 March (${h.daysLeft} days left)`, items: [...h.lines.map(t => ({ symbol: null, text: t })), { symbol: null, text: "Sell, then buy back the next trading day: Tax → Ideas has the details." }] }];
}
