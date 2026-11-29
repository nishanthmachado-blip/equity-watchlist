// Path to ₹100 Cr: your bucket lines (today's value, what you add each month, each line's expected return, from the
// bucket "Till you retire" projection) grown month by month until they reach ₹10 Cr and ₹100 Cr. Answers: when, what it
// is worth in today's money, how much more a month (or how much more return) gets you there by the year you want, and
// what a steady swing-trading income added to the long-term bucket would change. Pure; nominal rupees, before tax.
const fin = v => Number.isFinite(v);
const r0 = v => Math.round(v || 0), r1 = v => Math.round(v * 10) / 10;
export const PPF_YEARLY_CAP = 150000;
export const CR = 1e7;
export const PATH_DEFAULTS = Object.freeze({ targets: [10 * CR, 100 * CR], targetYear: null, swingMonthly: 100000, include: "all", maxYears: 40 });
const FIXED = new Set(["ppf", "epf", "fd", "bonds", "cash", "bank", "savings", "rd"]);

export function sanitizePath(b = {}, prev = {}) {
  const out = { ...PATH_DEFAULTS, ...prev };
  const amt = v => { const m = String(v ?? "").replace(/[,₹\s]/g, "").match(/^(\d+(?:\.\d+)?)(cr|l|lakh|k)?$/i); return m ? Number(m[1]) * ({ cr: CR, l: 1e5, lakh: 1e5, k: 1e3 }[(m[2] || "").toLowerCase()] || 1) : NaN; };
  if (b.targetYear !== undefined) { const y = b.targetYear === "" || b.targetYear === null ? null : Number(b.targetYear); if (y !== null && !(Number.isInteger(y) && y >= 2026 && y <= 2100)) throw new Error("Target year: enter a year such as 2045 (or leave it blank)."); out.targetYear = y; }
  if (b.swingMonthly !== undefined) { const v = b.swingMonthly === "" ? 0 : amt(b.swingMonthly); if (!(v >= 0 && v <= 1e8)) throw new Error("Swing income: enter a monthly amount such as 1L (or 0)."); out.swingMonthly = r0(v); }
  if (b.include !== undefined) out.include = b.include === "growth" ? "growth" : "all";
  if (b.targets !== undefined) { const t = (Array.isArray(b.targets) ? b.targets : String(b.targets).split(",")).map(amt).filter(v => v >= CR && v <= 10000 * CR).sort((a, c) => a - c); if (!t.length) throw new Error("Milestones: enter amounts such as 10Cr, 100Cr."); out.targets = [...new Set(t)].slice(0, 4); }
  return out;
}

// One run. lines: [{ id, bucket, category, value, monthly, rate }]; extra: added each month to the long-term bucket at
// `extraRate`; bump: percentage points added to every long-term line's return. → { months: [total at month m …], put }
export function simulate(lines, { months = 480, stepUp = 0, extra = 0, extraRate = 12, bump = 0 } = {}) {
  const L = lines.map(l => ({ v: l.value || 0, c: l.monthly || 0, g: Math.pow(1 + ((l.rate || 0) + (l.bucket === "long" ? bump : 0)) / 100, 1 / 12) - 1, ppf: l.category === "ppf" }));
  const xg = Math.pow(1 + (extraRate + bump) / 100, 1 / 12) - 1; let xv = 0, put = 0, yearPut = new Array(L.length).fill(0);
  const tot = [L.reduce((a, l) => a + l.v, 0)];
  for (let m = 1; m <= months; m++) {
    const step = Math.pow(1 + stepUp / 100, Math.floor((m - 1) / 12)); if ((m - 1) % 12 === 0) yearPut = yearPut.map(() => 0);
    let t = 0;
    L.forEach((l, i) => { let c = l.c * step; if (l.ppf) c = Math.max(0, Math.min(c, PPF_YEARLY_CAP - yearPut[i])); yearPut[i] += c; put += c; l.v = l.v * (1 + l.g) + c; t += l.v; });
    const xc = extra * step; put += xc; xv = xv * (1 + xg) + xc; t += xv;
    tot.push(t);
  }
  return { months: tot, put };
}
const reach = (tot, target) => { const i = tot.findIndex(v => v >= target); return i < 0 ? null : i; };
const when = (m, start) => { if (m === null) return null; const d = new Date(`${start}T12:00:00Z`); d.setUTCMonth(d.getUTCMonth() + m); return { months: m, years: r1(m / 12), date: d.toISOString().slice(0, 7) }; };

// lines: bucket growth lines; opts: { stepUp, inflation, today "YYYY-MM-DD", age, path (sanitizePath), actualGrowth }
export function wealthPath(lines = [], { stepUp = 0, inflation = 6, today = new Date().toISOString().slice(0, 10), age = null, path = PATH_DEFAULTS, actualGrowth = null } = {}) {
  const P = { ...PATH_DEFAULTS, ...path }, used = P.include === "growth" ? lines.filter(l => l.bucket === "long" || l.bucket === "retirement") : lines.filter(l => l.bucket !== "none");
  const now = used.reduce((a, l) => a + (l.value || 0), 0), monthly = used.reduce((a, l) => a + (l.monthly || 0), 0);
  const longL = used.filter(l => l.bucket === "long" && !FIXED.has(l.category)), lv = longL.reduce((a, l) => a + (l.value || 0) + (l.monthly || 0) * 12, 0);
  const longRate = lv > 0 ? r1(longL.reduce((a, l) => a + l.rate * ((l.value || 0) + (l.monthly || 0) * 12), 0) / lv) : 12;
  const blended = now + monthly > 0 ? r1(used.reduce((a, l) => a + (l.rate || 0) * ((l.value || 0) + (l.monthly || 0) * 12), 0) / used.reduce((a, l) => a + (l.value || 0) + (l.monthly || 0) * 12, 0)) : null;
  const months = P.maxYears * 12, deflate = m => Math.pow(1 + inflation / 100, m / 12);
  const base = simulate(used, { months, stepUp, extraRate: longRate }), swing = P.swingMonthly > 0 ? simulate(used, { months, stepUp, extra: P.swingMonthly, extraRate: longRate }) : null;
  const y0 = Number(today.slice(0, 4));
  const milestones = P.targets.map(t => {
    const m = reach(base.months, t), ms = swing ? reach(swing.months, t) : null;
    return { target: t, at: when(m, today), age: m !== null && fin(age) ? Math.floor(age + m / 12) : null, real: m !== null ? r0(t / deflate(m)) : null, withSwing: when(ms, today), swingSaves: m !== null && ms !== null ? r1((m - ms) / 12) : null };
  });
  // the year you want: extra each month (into long-term) or extra return on long-term that gets you to the top milestone
  const top = P.targets.at(-1); let need = null;
  if (P.targetYear) {
    const mm = Math.max(1, (P.targetYear - y0) * 12 + (12 - Number(today.slice(5, 7))));
    const fv = o => simulate(used, { months: mm, stepUp, extraRate: longRate, ...o }).months[mm];
    const have = fv({}), ok = have >= top;
    let extra = 0, bump = null;
    if (!ok) {
      let lo = 0, hi = 1e6; while (fv({ extra: hi }) < top && hi < 1e9) hi *= 4;
      for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (fv({ extra: mid }) >= top) hi = mid; else lo = mid; }
      extra = Math.ceil(hi / 1000) * 1000;
      if (longL.length || P.swingMonthly) { let a = 0, b = 60; if (fv({ bump: b }) >= top) { for (let i = 0; i < 50; i++) { const mid = (a + b) / 2; if (fv({ bump: mid }) >= top) b = mid; else a = mid; } bump = r1(b); } }
    }
    need = { year: P.targetYear, months: mm, projected: r0(have), onTrack: ok, extraMonthly: extra, extraWithSwing: ok ? 0 : Math.max(0, extra - P.swingMonthly), longReturnNeeded: bump === null ? null : r1(longRate + bump), longRate, real: r0(top / deflate(mm)) };
  }
  // year by year until the top milestone (or the horizon), with what you put in and today's-money value
  const stop = Math.min(months, (reach(base.months, top) ?? months) + 12), rows = [];
  for (let m = 12; m <= stop; m += 12) rows.push({ year: y0 + m / 12, age: fin(age) ? age + m / 12 : null, value: r0(base.months[m]), real: r0(base.months[m] / deflate(m)), withSwing: swing ? r0(swing.months[m]) : null });
  const firstYear = base.months[12] > 0 && now > 0 ? r1((base.months[12] / now - 1) * 100) : null;
  return { now: r0(now), monthly: r0(monthly), stepUp, inflation, include: P.include, longRate, blended, swingMonthly: P.swingMonthly, milestones, need, rows, lines: used.length,
    pace: { planFirstYearPct: firstYear, actualPct: fin(actualGrowth) ? actualGrowth : null, note: fin(actualGrowth) && fin(firstYear) ? (actualGrowth >= firstYear ? "ahead" : actualGrowth >= firstYear * 0.7 ? "close" : "behind") : null } };
}
