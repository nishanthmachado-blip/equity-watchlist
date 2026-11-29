// Holding alerts: "tell me when anything I hold in my Dhan account is up 10%, 20%, 30%… or down 5%, 10% from what I
// paid", per login, for any synced account (Dhan, Zerodha, Angel One, Groww, INDmoney) or all of them.
// Profit is measured against that account's average buy price for the stock. Each level fires once per holding; a
// new buy (a different average price) starts the ladder again, and a level re-arms once the stock falls back
// `rearmPts` percentage points below it. Pure functions.
const fin = v => Number.isFinite(v);
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
const txt = (v, n) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const rp = v => `₹${Math.abs(Math.round(v)).toLocaleString("en-IN")}`;
const price = v => `₹${(Math.round(v * 100) / 100).toLocaleString("en-IN")}`;
export const HOLD_DEFAULTS = Object.freeze({ gainLevels: [10, 20], lossLevels: [], dayMove: null, rearmPts: 3, accounts: "all", only: [], skip: [], active: true });

const levels = (v, max) => [...new Set((Array.isArray(v) ? v : String(v ?? "").split(/[,\s;/]+/)).map(x => Number(String(x).replace(/[%+-]/g, ""))).filter(x => x > 0 && x <= max).map(r1))].sort((a, b) => a - b).slice(0, 12);
const syms = v => [...new Set((Array.isArray(v) ? v : String(v ?? "").split(/[,\s;]+/)).map(s => String(s).trim().toUpperCase()).filter(s => /^[A-Z0-9&-]{1,20}$/.test(s)))].slice(0, 100);

// b: from the page; accountIds: the accounts this login has (so a rule can't point at someone else's)
export function sanitizeHoldRule(b = {}, prev = null, accountIds = []) {
  const out = { ...HOLD_DEFAULTS, ...(prev || {}) };
  out.id = prev?.id || `h${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  out.name = txt(b.name ?? prev?.name, 60) || "Holding alert";
  if (b.accounts !== undefined) {
    if (b.accounts === "all" || (Array.isArray(b.accounts) && !b.accounts.length)) out.accounts = "all";
    else { const ids = (Array.isArray(b.accounts) ? b.accounts : [b.accounts]).map(String).filter(id => accountIds.includes(id)); if (!ids.length) throw new Error("Pick at least one account (or All accounts)."); out.accounts = [...new Set(ids)]; }
  }
  if (b.gainLevels !== undefined) out.gainLevels = levels(b.gainLevels, 1000);
  if (b.lossLevels !== undefined) out.lossLevels = levels(b.lossLevels, 95);
  if (b.dayMove !== undefined) { const d = Number(String(b.dayMove ?? "").replace(/[%+-]/g, "")); out.dayMove = d > 0 && d <= 50 ? r1(d) : null; }
  if (b.rearmPts !== undefined) { const d = Number(b.rearmPts); out.rearmPts = d >= 0 && d <= 50 ? r1(d) : 3; }
  if (b.only !== undefined) out.only = syms(b.only);
  if (b.skip !== undefined) out.skip = syms(b.skip);
  if (b.active !== undefined) out.active = !!b.active;
  if (!out.gainLevels.length && !out.lossLevels.length && !out.dayMove) throw new Error("Add at least one level: a profit % (e.g. 10, 20), a loss % (e.g. 5, 10) or a day move %.");
  out.updatedAt = new Date().toISOString(); out.createdAt = prev?.createdAt || out.updatedAt;
  return out;
}
export const describeHoldRule = r => [r.gainLevels.length ? `up ${r.gainLevels.map(x => `${x}%`).join(" / ")}` : "", r.lossLevels.length ? `down ${r.lossLevels.map(x => `${x}%`).join(" / ")}` : "", r.dayMove ? `±${r.dayMove}% in a day` : ""].filter(Boolean).join(" · ");

// accounts: [{ id, label, owner, holdings: [{ symbol, exchange, qty, avgPrice }] }] → the holdings a rule watches
export function ruleHoldings(r, accounts = []) {
  const out = [];
  for (const a of accounts) {
    if (r.accounts !== "all" && !r.accounts.includes(a.id)) continue;
    for (const h of a.holdings || []) {
      const sym = String(h.symbol || "").toUpperCase(), qty = Number(h.qty) || 0, avg = Number(h.avgPrice ?? h.avg) || 0;
      if (!sym || !(qty > 0) || !(avg > 0)) continue;
      if (r.only?.length && !r.only.includes(sym)) continue;
      if (r.skip?.includes(sym)) continue;
      out.push({ account: a.id, accountLabel: a.label || a.id, owner: a.owner || null, symbol: sym, exchange: h.exchange === "BSE" ? "BSE" : "NSE", qty, avg });
    }
  }
  return out;
}
export const holdKey = (r, h) => `${r.id}|${h.account}|${h.symbol}|${r2(h.avg)}`;

// One holding against one rule. q = { price, prevClose }; st = what already fired for this holding (or undefined).
// → { st (new state), event | null, status }
export function checkHolding(r, h, q, st = {}, { day, at = new Date().toISOString() } = {}) {
  const p = Number(q?.price); if (!(p > 0)) return { st, event: null, status: null };
  const pnl = (p / h.avg - 1) * 100, chg = q.prevClose > 0 ? (p / q.prevClose - 1) * 100 : null, s = { ...st }, gain = (p - h.avg) * h.qty;
  const nextUp = r.gainLevels.find(L => L > (s.gain || 0)) ?? null, nextDown = r.lossLevels.find(L => L > (s.loss || 0)) ?? null;
  const status = { ...h, price: p, pnlPct: r1(pnl), pnl: Math.round(gain), dayPct: chg === null ? null : r1(chg), firedGain: s.gain || 0, firedLoss: s.loss || 0, nextUp, nextDown };
  // re-arm: fell back well below the last profit level reached / climbed back well above the last loss level
  if (s.gain && pnl < s.gain - r.rearmPts) s.gain = r.gainLevels.filter(L => L <= pnl).at(-1) || 0;
  if (s.loss && -pnl < s.loss - r.rearmPts) s.loss = r.lossLevels.filter(L => L <= -pnl).at(-1) || 0;
  const where = `${h.accountLabel}${h.owner && !h.accountLabel.includes(h.owner) ? ` · ${h.owner}` : ""}`, base = `${price(p)} vs your average ${price(h.avg)}: ${gain >= 0 ? "+" : "−"}${rp(gain)} on ${h.qty} share${h.qty === 1 ? "" : "s"} (${pnl >= 0 ? "+" : "−"}${r1(Math.abs(pnl))}%).`;
  let event = null;
  const upHit = r.gainLevels.filter(L => pnl >= L && L > (s.gain || 0)).at(-1);
  const downHit = r.lossLevels.filter(L => -pnl >= L && L > (s.loss || 0)).at(-1);
  if (upHit) {
    const nxt = r.gainLevels.find(L => L > upHit);
    event = { key: `hold-${r.id}-${h.account}-${h.symbol}-${r2(h.avg)}-g${upHit}`, at, type: "holding-gain", symbol: h.symbol, title: `🎯 ${h.symbol} is up ${upHit}% in ${where}`, detail: `${base}${nxt ? ` Next alert at +${nxt}%.` : ""} (${r.name})` };
    s.gain = upHit;
  } else if (downHit) {
    const nxt = r.lossLevels.find(L => L > downHit);
    event = { key: `hold-${r.id}-${h.account}-${h.symbol}-${r2(h.avg)}-l${downHit}`, at, type: "holding-loss", symbol: h.symbol, title: `🔻 ${h.symbol} is down ${downHit}% in ${where}`, detail: `${base}${nxt ? ` Next alert at −${nxt}%.` : ""} (${r.name})` };
    s.loss = downHit;
  } else if (r.dayMove && chg !== null && Math.abs(chg) >= r.dayMove && s.moveDay !== day) {
    event = { key: `hold-${r.id}-${h.account}-${h.symbol}-m${day}`, at, type: "holding-move", symbol: h.symbol, title: `${chg > 0 ? "⚡" : "⚠️"} ${h.symbol} ${chg > 0 ? "up" : "down"} ${r1(Math.abs(chg))}% today in ${where}`, detail: `${base} (${r.name})` };
    s.moveDay = day;
  }
  if (event) s.at = at;
  return { st: s, event, status: { ...status, firedGain: s.gain || 0, firedLoss: s.loss || 0, nextUp: r.gainLevels.find(L => L > (s.gain || 0)) ?? null, nextDown: r.lossLevels.find(L => L > (s.loss || 0)) ?? null } };
}

// Every active rule × every holding it watches. quote(sym, exchange) → { price, prevClose } | null.
// fired: { [holdKey]: state }. → { events, fired (only holdings still held), status: [{ rule, rows }] }
export function checkHoldAlerts(rules = [], accounts = [], quote, fired = {}, { day, at = new Date().toISOString(), quiet = false } = {}) {
  const events = [], next = {}, status = [];
  for (const r of rules) {
    const rows = [];
    for (const h of ruleHoldings(r, accounts)) {
      const k = holdKey(r, h), q = quote(h.symbol, h.exchange);
      if (!r.active) { if (fired[k]) next[k] = fired[k]; rows.push({ ...h, price: q?.price ?? null, pnlPct: q?.price > 0 ? r1((q.price / h.avg - 1) * 100) : null }); continue; }
      // a brand-new rule (or holding) starts from where the stock is now: levels already passed are not alerted
      const seed = !fired[k] && quiet;
      const res = checkHolding(r, h, q, fired[k] || {}, { day, at });
      if (res.status) rows.push(res.status); else rows.push({ ...h, price: null, pnlPct: null });
      next[k] = res.st; if (res.event && !seed) events.push(res.event);
    }
    status.push({ rule: r, rows: rows.sort((a, b) => (b.pnlPct ?? -999) - (a.pnlPct ?? -999)) });
  }
  return { events, fired: next, status };
}
