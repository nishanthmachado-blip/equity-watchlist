// Expense insights: this month's daily spends against last month, your usual (the average of the 3 months before
// that have spends), the same month last year or any month you pick; where the extra money went (category → the
// items behind it, how many times); the last 12 months by category; how fast this month is going against the
// comparison; the items and single spends that cost most. Pure functions.
// Daily spends only: budget lines (rent, EMIs, SIPs) live on the Month tab, and a "Grocery" budget line is the same
// money as the grocery spends, so adding both would count it twice.
import { CATEGORIES, MONTH_RE } from "./expenses.mjs";

const r0 = v => Math.round(v), r1 = v => Math.round(v * 10) / 10;
export const shiftMonth = (m, n) => { const [y, mo] = m.split("-").map(Number), d = new Date(Date.UTC(y, mo - 1 + n, 1)); return d.toISOString().slice(0, 7); };
export const daysIn = m => { const [y, mo] = m.split("-").map(Number); return new Date(Date.UTC(y, mo, 0)).getUTCDate(); };
const monLabel = m => new Date(`${m}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
const monShort = m => new Date(`${m}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" });
const rs = v => `₹${Math.abs(r0(v)).toLocaleString("en-IN")}`;
const normItem = s => String(s || "").toLowerCase().replace(/\s+/g, " ").trim();
const kindOf = c => CATEGORIES[c]?.kind || "want", iconOf = c => CATEGORIES[c]?.icon || "📦";
const hasSpends = (months, m) => (months[m]?.entries || []).length > 0;

// a month's spends, optionally only days 1..upTo
function spendsOf(months, m, upTo = null) {
  const es = months[m]?.entries || [];
  return upTo ? es.filter(e => Number(String(e.date).slice(8, 10)) <= upTo) : es;
}
// totals for a set of spends; div = how many months they stand for (averages)
function tally(entries, div = 1) {
  const cats = new Map(), items = new Map(); let spent = 0, needs = 0;
  for (const e of entries) {
    const a = Number(e.amount) || 0; spent += a; if (kindOf(e.category) === "need") needs += a;
    const c = cats.get(e.category) || { amount: 0, count: 0 }; c.amount += a; c.count++; cats.set(e.category, c);
    const k = normItem(e.item), it = items.get(k) || { name: e.item, amount: 0, count: 0, category: e.category, last: "" };
    it.amount += a; it.count++; if (e.date >= it.last) { it.last = e.date; it.name = e.item; it.category = e.category; } items.set(k, it);
  }
  if (div > 1) { spent /= div; needs /= div; for (const m of [cats, items]) for (const v of m.values()) { v.amount /= div; v.count /= div; } }
  return { spent, needs, wants: spent - needs, count: entries.length / div, cats, items };
}

// what to compare with: "prev" | "avg3" | "lastyear" | "YYYY-MM" → { key, months (that have spends), label }
export function comparisonMonths(months, month, vs = "prev") {
  if (MONTH_RE.test(vs || "") && vs !== month) return { key: vs, months: hasSpends(months, vs) ? [vs] : [], label: monLabel(vs), short: monShort(vs) };
  if (vs === "avg3") {
    const ms = []; for (let i = 1; i <= 12 && ms.length < 3; i++) { const k = shiftMonth(month, -i); if (hasSpends(months, k)) ms.push(k); }
    return { key: "avg3", months: ms, label: ms.length ? `your usual (average of ${ms.map(monShort).reverse().join(", ")})` : "your usual", short: "usual" };
  }
  if (vs === "lastyear") { const k = shiftMonth(month, -12); return { key: "lastyear", months: hasSpends(months, k) ? [k] : [], label: monLabel(k), short: `${monShort(k)} ’${k.slice(2, 4)}` }; }
  const k = shiftMonth(month, -1); return { key: "prev", months: hasSpends(months, k) ? [k] : [], label: monLabel(k), short: monShort(k) };
}

// month: "YYYY-MM"; today: "YYYY-MM-DD" (IST). → everything the Insights tab draws
export function expenseInsights(months = {}, month, { vs = "prev", today = null, topN = 6 } = {}) {
  const cmp = comparisonMonths(months, month, vs), dim = daysIn(month);
  const inProgress = !!today && today.slice(0, 7) === month && Number(today.slice(8, 10)) < dim;
  const upTo = inProgress ? Number(today.slice(8, 10)) : null;
  const now = tally(spendsOf(months, month, upTo));
  const cut = m => (upTo ? Math.min(upTo, daysIn(m)) : null);
  const thenEntries = cmp.months.flatMap(m => spendsOf(months, m, cut(m)));
  const then = tally(thenEntries, Math.max(1, cmp.months.length));
  const thenFull = tally(cmp.months.flatMap(m => spendsOf(months, m)), Math.max(1, cmp.months.length));
  const hasThen = cmp.months.length > 0;

  // ---- category by category: now against then, and the items behind each change
  const itemsByCat = (t, c) => [...t.items.entries()].filter(([, v]) => v.category === c);
  const keys = new Set([...now.cats.keys(), ...(hasThen ? then.cats.keys() : [])]);
  const categories = [...keys].map(c => {
    const a = now.cats.get(c) || { amount: 0, count: 0 }, b = then.cats.get(c) || { amount: 0, count: 0 };
    const its = new Map();
    for (const [k, v] of itemsByCat(now, c)) its.set(k, { name: v.name, now: v.amount, nowCount: v.count, then: 0, thenCount: 0 });
    if (hasThen) for (const [k, v] of itemsByCat(then, c)) { const x = its.get(k) || { name: v.name, now: 0, nowCount: 0, then: 0, thenCount: 0 }; x.then = v.amount; x.thenCount = v.count; its.set(k, x); }
    const diff = a.amount - b.amount;
    const drivers = [...its.values()].map(x => ({ name: x.name, now: r0(x.now), then: r0(x.then), diff: r0(x.now - x.then), nowCount: x.nowCount, thenCount: r1(x.thenCount) }))
      .filter(x => Math.abs(x.diff) >= 1).sort((p, q) => (diff >= 0 ? q.diff - p.diff : p.diff - q.diff)).slice(0, 3);
    return { key: c, icon: iconOf(c), kind: kindOf(c), now: r0(a.amount), nowCount: a.count, then: hasThen ? r0(b.amount) : null, thenCount: hasThen ? r1(b.count) : null,
      diff: hasThen ? r0(diff) : null, pct: hasThen && b.amount > 0 ? r1(diff / b.amount * 100) : null, isNew: hasThen && !(thenFull.cats.get(c)?.amount > 0) && a.amount > 0,
      share: now.spent > 0 ? r1(a.amount / now.spent * 100) : 0, drivers };
  }).sort((p, q) => q.now - p.now || (q.then || 0) - (p.then || 0));
  const more = categories.filter(c => c.diff > 0).sort((p, q) => q.diff - p.diff), less = categories.filter(c => c.diff < 0).sort((p, q) => p.diff - q.diff);

  // ---- the last 12 months, by category (colour follows the category: the 6 biggest over the 12 months, then Other)
  const win = Array.from({ length: 12 }, (_, i) => shiftMonth(month, i - 11));
  const per = win.map(m => ({ month: m, has: hasSpends(months, m), t: tally(spendsOf(months, m)) }));
  const tot12 = new Map(); for (const p of per) for (const [c, v] of p.t.cats) tot12.set(c, (tot12.get(c) || 0) + v.amount);
  const ranked = [...tot12].sort((a, b) => b[1] - a[1]).map(([c]) => c), series = ranked.slice(0, topN);
  // this month's biggest jump gets its own colour (the 7th) rather than hiding in Other; the 6 keep theirs
  const jump = more.find(c => !series.includes(c.key) && c.now >= now.spent * 0.08); if (jump && ranked.length > topN + 1) series.push(jump.key); else if (ranked.length === topN + 1) series.push(ranked[topN]);
  const hasOther = ranked.some(c => !series.includes(c));
  const trend = per.map(p => {
    const by = {}; let other = 0;
    for (const [c, v] of p.t.cats) { if (series.includes(c)) by[c] = r0(v.amount); else other += v.amount; }
    if (hasOther) by.Other = r0(other);
    return { month: p.month, label: monShort(p.month), has: p.has, partial: p.month === month && inProgress, spent: r0(p.t.spent), count: p.t.count, needs: r0(p.t.needs), wants: r0(p.t.wants), by };
  });
  const past = trend.filter(t => t.has && t.month !== month);
  const all12 = per.filter(p => p.has).reduce((a, p) => a + p.t.spent, 0);
  const everyCategory = ranked.map(c => {
    const perMonth = per.map(p => (p.has ? r0(p.t.cats.get(c)?.amount || 0) : null)), pastVals = per.filter(p => p.has && p.month !== month).map(p => p.t.cats.get(c)?.amount || 0);
    const avg = pastVals.length ? pastVals.reduce((a, v) => a + v, 0) / pastVals.length : null, cur = per.at(-1).t.cats.get(c)?.amount || 0;
    return { key: c, icon: iconOf(c), kind: kindOf(c), total: r0(tot12.get(c)), share: all12 > 0 ? r1(tot12.get(c) / all12 * 100) : 0, avg: avg === null ? null : r0(avg), now: r0(cur),
      vsAvg: avg > 0 && !inProgress ? r1((cur / avg - 1) * 100) : null, months: perMonth.filter(v => v > 0).length, perMonth };
  });

  // ---- pace: running total day by day, this month and the comparison (averaged)
  const cum = (m, scale = 1) => { const d = new Array(dim).fill(0); for (const e of spendsOf(months, m)) { const k = Math.min(dim, Number(String(e.date).slice(8, 10))) - 1; if (k >= 0) d[k] += (Number(e.amount) || 0) * scale; } let s = 0; return d.map(v => (s += v)); };
  const nowCum = cum(month).map((v, i) => (upTo && i >= upTo ? null : r0(v)));
  let thenCum = null;
  if (hasThen) { thenCum = new Array(dim).fill(0); for (const m of cmp.months) cum(m, 1 / cmp.months.length).forEach((v, i) => { thenCum[i] += v; }); thenCum = thenCum.map(r0); }
  // where this month ends if it goes like the comparison did after today (else at today's daily rate)
  let projected = null;
  if (inProgress && now.spent > 0 && upTo >= 7) projected = hasThen && then.spent > 0 && thenFull.spent >= then.spent ? r0(now.spent * Math.min(3, thenFull.spent / then.spent)) : r0(now.spent / upTo * dim);

  // ---- items and single spends
  const topItems = [...now.items.entries()].map(([k, v]) => { const b = hasThen ? then.items.get(k) : null; return { name: v.name, category: v.category, icon: iconOf(v.category), amount: r0(v.amount), count: v.count, then: hasThen ? r0(b?.amount || 0) : null, thenCount: hasThen ? r1(b?.count || 0) : null }; })
    .sort((a, b) => b.amount - a.amount).slice(0, 10);
  const biggest = [...spendsOf(months, month, upTo)].sort((a, b) => b.amount - a.amount).slice(0, 5).map(e => ({ date: e.date, item: e.item, amount: r0(e.amount), category: e.category, icon: iconOf(e.category), mode: e.mode || null }));

  // ---- the plain-language headlines
  const notes = [];
  const span = upTo ? `by the ${upTo}${[, "st", "nd", "rd"][upTo % 10 > 3 || [11, 12, 13].includes(upTo % 100) ? 0 : upTo % 10] || "th"}` : "";
  if (now.spent > 0 && hasThen && then.spent > 0) {
    const d = now.spent - then.spent, p = r1(d / then.spent * 100);
    notes.push({ tone: Math.abs(p) < 3 ? "info" : d > 0 ? "up" : "down", text: `${upTo ? `So far this month (${upTo} day${upTo === 1 ? "" : "s"})` : monLabel(month)}: ${rs(now.spent)}, ${Math.abs(p) < 3 ? "about the same as" : `${rs(d)} (${Math.abs(p)}%) ${d > 0 ? "more" : "less"} than`} ${cmp.key === "avg3" ? "your usual" : cmp.short}${span && cmp.key !== "avg3" ? ` ${span}` : ""}.` });
  }
  const why = c => { const dv = c.drivers[0]; if (!dv) return ""; return dv.then <= 0 ? `, mostly ${dv.name} (${rs(dv.now)})` : `, mostly ${dv.name} (${dv.diff > 0 ? "+" : "−"}${rs(dv.diff)}${dv.nowCount !== Math.round(dv.thenCount) ? `, ${dv.nowCount} times vs ${dv.thenCount}` : ""})`; };
  const growth = c => (c.pct === null ? "" : c.pct >= 100 ? ` (${r1(c.now / c.then)}×)` : ` (${c.pct > 0 ? "+" : "−"}${Math.abs(r0(c.pct))}%)`);
  for (const c of more.slice(0, 2)) if (c.diff >= 200) notes.push({ tone: "up", text: `${c.icon} ${c.key} ${c.isNew ? `is new this month: ${rs(c.now)}` : `up ${rs(c.diff)}${growth(c)}: ${rs(c.now)} vs ${rs(c.then)}`}${c.nowCount !== Math.round(c.thenCount) && !c.isNew ? ` · ${c.nowCount} spends vs ${c.thenCount}` : ""}${why(c)}.` });
  if (less[0] && less[0].diff <= -200) { const c = less[0]; notes.push({ tone: "down", text: `${c.icon} ${c.key} down ${rs(c.diff)}${c.now > 0 ? `${growth(c)}: ${rs(c.now)} vs ${rs(c.then)}` : `: ${upTo ? "nothing yet" : "none this month"}, against ${rs(c.then)}`}.` }); }
  if (categories[0] && now.spent > 0) notes.push({ tone: "info", text: `Biggest this month: ${categories[0].icon} ${categories[0].key}, ${rs(categories[0].now)} (${categories[0].share}% of spends).` });
  if (now.spent > 0 && hasThen && then.spent > 0 && (!upTo || upTo >= 10)) { const w = r0(now.wants / now.spent * 100), w0 = r0(then.wants / then.spent * 100); if (Math.abs(w - w0) >= 5) notes.push({ tone: w > w0 ? "up" : "down", text: `Wants (eating out, shopping, treats…) were ${w}% of spends, against ${w0}% ${cmp.key === "avg3" ? "usually" : `in ${cmp.short}`}.` }); }
  if (projected && hasThen) notes.push({ tone: projected > thenFull.spent * 1.03 ? "up" : projected < thenFull.spent * 0.97 ? "down" : "info", text: `At this pace the month ends near ${rs(projected)} (${cmp.key === "avg3" ? "usually" : `${cmp.short} was`} ${rs(thenFull.spent)}).` });

  return {
    month, label: monLabel(month), inProgress, upTo, days: dim,
    compare: { key: cmp.key, months: cmp.months, label: cmp.label, short: cmp.short, has: hasThen },
    options: Object.keys(months).filter(m => m !== month && hasSpends(months, m)).sort().reverse().slice(0, 24).map(m => ({ month: m, label: monLabel(m) })),
    totals: { spent: r0(now.spent), count: now.count, needs: r0(now.needs), wants: r0(now.wants), perDay: r0(now.spent / (upTo || dim)),
      then: hasThen ? r0(then.spent) : null, thenCount: hasThen ? r1(then.count) : null, thenFull: hasThen ? r0(thenFull.spent) : null,
      diff: hasThen ? r0(now.spent - then.spent) : null, pct: hasThen && then.spent > 0 ? r1((now.spent - then.spent) / then.spent * 100) : null, projected,
      avg12: past.length ? r0(past.reduce((a, t) => a + t.spent, 0) / past.length) : null, pastMonths: past.length },
    notes, categories, more, less, trend, series: hasOther ? [...series, "Other"] : series, everyCategory, pace: { now: nowCum, then: thenCum }, topItems, biggest
  };
}
