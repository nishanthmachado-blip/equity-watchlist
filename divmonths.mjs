// Dividends by month: for each calendar month (Jan…Dec), which of your stocks pay then, how much a share, what it
// comes to on your shares, and how regularly they have paid in that month. Built from dated ex-dividend history
// (Yahoo, 8 years) and NSE's announced corporate actions. Pure functions.
//   stocks: [{ symbol, name, qty, where: [...], price }]   dividends: [{ symbol, exDate: "YYYY-MM-DD", amount, source }]
const DAY = 864e5, R = v => Math.round(v), r2 = v => Math.round(v * 100) / 100;
export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const shift = (d, days) => new Date(Date.parse(`${d}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);

export function dividendMonths(stocks = [], dividends = [], today, { years = 6 } = {}) {
  const Y = Number(today.slice(0, 4)), curM = Number(today.slice(5, 7)), recent = shift(today, -400), since = `${Y - years}-01-01`;
  const by = new Map(); for (const d of dividends) if (d.amount > 0 && d.exDate >= since) (by.get(d.symbol) || by.set(d.symbol, []).get(d.symbol)).push(d);
  const months = MONTHS.map((name, i) => ({ m: i + 1, name, next: `${i + 1 >= curM ? Y : Y + 1}-${String(i + 1).padStart(2, "0")}`, rows: [] }));
  const noHistory = [];
  for (const s of stocks) {
    const ds = (by.get(s.symbol) || []).sort((a, b) => a.exDate.localeCompare(b.exDate));
    if (!ds.length) { noHistory.push(s.symbol); continue; }
    const paidYears = new Set(ds.filter(d => d.exDate < today).map(d => d.exDate.slice(0, 4)));
    for (const mo of months) {
      const mm = String(mo.m).padStart(2, "0"), inMonth = ds.filter(d => d.exDate.slice(5, 7) === mm);
      if (!inMonth.length) continue;
      const announced = inMonth.filter(d => d.exDate >= today && d.exDate.slice(0, 7) === mo.next);
      // the latest year it paid in this month (two payouts in one month, e.g. interim + special, add up)
      const past = inMonth.filter(d => d.exDate < today), lastYm = past.at(-1)?.exDate.slice(0, 7) || null;
      const lastPay = lastYm ? past.filter(d => d.exDate.startsWith(lastYm)) : [];
      const yearsHere = new Set(past.map(d => d.exDate.slice(0, 4)));
      // years it could have paid in this month (a month not reached yet this year doesn't count)
      const span = [...paidYears].filter(y => Number(y) < Y || (Number(y) === Y && mo.m < curM)).length;
      const perShare = announced.length ? announced.reduce((a, d) => a + d.amount, 0) : lastPay.reduce((a, d) => a + d.amount, 0);
      const regular = announced.length > 0 || (lastPay.length > 0 && lastPay[0].exDate >= recent);
      const q = Number(s.qty) || 0;
      mo.rows.push({
        symbol: s.symbol, name: s.name || s.symbol, where: s.where || [], qty: q || null,
        perShare: r2(perShare), income: q > 0 && regular ? R(perShare * q) : null, yieldPct: s.price > 0 ? r2(perShare / s.price * 100) : null,
        basis: announced.length ? "announced" : regular ? "last year" : "older",
        announced: announced.length ? { exDate: announced[0].exDate, amount: r2(perShare), source: announced[0].source || null } : null,
        lastExDate: lastPay[0]?.exDate || null, lastYear: lastYm ? Number(lastYm.slice(0, 4)) : null,
        timesInMonth: yearsHere.size, ofYears: Math.max(span, yearsHere.size),
        history: past.slice(-years).reverse().map(d => ({ exDate: d.exDate, amount: r2(d.amount) }))
      });
    }
  }
  for (const mo of months) {
    mo.rows.sort((a, b) => (b.income ?? -1) - (a.income ?? -1) || (b.yieldPct ?? -1) - (a.yieldPct ?? -1) || a.symbol.localeCompare(b.symbol));
    const live = mo.rows.filter(r => r.basis !== "older");
    mo.income = R(live.reduce((a, r) => a + (r.income || 0), 0)); mo.sure = R(live.filter(r => r.announced).reduce((a, r) => a + (r.income || 0), 0));
    mo.count = live.length; mo.older = mo.rows.length - live.length;
  }
  return { today, months, total: R(months.reduce((a, m) => a + m.income, 0)), payers: new Set(months.flatMap(m => m.rows.filter(r => r.basis !== "older").map(r => r.symbol))).size, stocks: stocks.length, noHistory };
}
