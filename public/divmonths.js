// Results & dividends → "Dividends by month" (loaded on demand by features.js). Pick any months (Jan, Feb, Jul, Nov…)
// and see which of your stocks pay then, how much a share, what it comes to on your shares, and how regularly they
// have paid in that month. Reads GET /api/events/dividend-months.
(() => {
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const fin = v => Number.isFinite(v);
  const inr = v => (fin(v) ? `₹${Math.round(v).toLocaleString("en-IN")}` : "—");
  const rs2 = v => (fin(v) ? `₹${v.toLocaleString("en-IN", { maximumFractionDigits: 2 })}` : "—");
  const kfmt = v => (v >= 1e5 ? `₹${+(v / 1e5).toFixed(1)}L` : v >= 1e3 ? `₹${+(v / 1e3).toFixed(1)}k` : `₹${Math.round(v)}`);
  const day = d => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  const FULL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } } };
  const api = async u => { const r = await fetch(u, { credentials: "same-origin" }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.message || `HTTP ${r.status}`); return j; };

  let box = null, V = null, scope = store.get("dm-scope", "held"), picked = null, retry = null;

  function paint() {
    const v = V, curM = Number(v.today.slice(5, 7));
    if (!picked) { const saved = store.get("dm-months", null); picked = new Set(Array.isArray(saved) && saved.length ? saved : [curM, curM % 12 + 1, (curM + 1) % 12 + 1]); }
    const max = Math.max(1, ...v.months.map(m => m.income)), sel = v.months.filter(m => picked.has(m.m)).sort((a, b) => a.next.localeCompare(b.next));
    const selIncome = sel.reduce((a, m) => a + m.income, 0), selSure = sel.reduce((a, m) => a + m.sure, 0), selStocks = new Set(sel.flatMap(m => m.rows.filter(r => r.basis !== "older").map(r => r.symbol))).size;
    const chips = v.months.map(m => { const on = picked.has(m.m), h = m.income > 0 ? Math.max(10, Math.round(m.income / max * 100)) : 0;
      return `<button type="button" class="dm-chip${on ? " on" : ""}" data-dm-m="${m.m}" aria-pressed="${on}" title="${esc(`${FULL[m.m - 1]} ${m.next.slice(0, 4)}: ${m.count} stock${m.count === 1 ? "" : "s"}${m.income ? `, about ${inr(m.income)} on your shares` : ""}`)}">
        <span class="dm-amt">${m.income ? kfmt(m.income) : m.count ? `${m.count}` : ""}</span><span class="dm-bar"><i style="height:${h}%"></i></span><b>${m.name}</b><small>${m.count ? `${m.count} stock${m.count === 1 ? "" : "s"}` : "—"}</small></button>`; }).join("");
    const quick = [["now", "Next 3 months"], ["all", "All 12"], ["q", "Jan–Mar (FY end)"], ["none", "Clear"]].map(([k, l]) => `<button type="button" class="ghost dm-q" data-dm-q="${k}">${l}</button>`).join("");
    const head = `<div class="dm-top"><label class="hint">Stocks <select class="ui-input" data-dm-scope><option value="held"${scope === "held" ? " selected" : ""}>That I hold</option><option value="all"${scope === "all" ? " selected" : ""}>Everything I track</option></select></label>${quick}</div>
      <p class="hint dm-how">Tap months to pick them (any mix: Jan, Feb, Jul, Nov…). Each bar is what your shares are likely to earn that month, from when each company paid last year, or the date it has announced.</p>
      <div class="dm-chips" role="group" aria-label="Months">${chips}</div>
      ${v.fetching ? `<p class="hint dm-note">⏳ Fetching dividend history for ${v.fetching} stock${v.fetching === 1 ? "" : "s"} (one a second): this page updates by itself.</p>` : ""}`;
    const summary = sel.length ? `<div class="ex-tiles dm-tiles"><div><span>${esc(sel.length === 12 ? "All year" : sel.map(m => m.name).join(", "))}</span><strong>${inr(selIncome)}</strong><small>likely on your shares${selSure ? ` · ${inr(selSure)} already announced` : ""}</small></div><div><span>Stocks paying</span><strong>${selStocks}</strong><small>of ${v.stocks} ${scope === "held" ? "you hold" : "you track"}</small></div><div><span>Whole year</span><strong>${inr(v.total)}</strong><small>${v.payers} stocks pay at some point</small></div></div>` : "";
    const row = r => `<tr class="${r.basis === "older" ? "dm-old" : ""}"><td><b>${esc(r.symbol)}</b>${r.name && r.name !== r.symbol ? `<small class="hint dm-nm">${esc(r.name)}</small>` : ""}</td>
      <td>${r.announced ? `<span class="dm-pill dm-sure">Announced · ex ${esc(day(r.announced.exDate))}</span>` : r.basis === "last year" ? `<span class="dm-pill">Expected · last ${esc(day(r.lastExDate))}</span>` : `<span class="dm-pill dm-gone">Not last year · last ${esc(day(r.lastExDate))}</span>`}</td>
      <td class="num">${rs2(r.perShare)}</td><td class="num">${r.qty ? r.qty.toLocaleString("en-IN") : '<span class="hint">—</span>'}</td><td class="num"><b>${r.income ? inr(r.income) : '<span class="hint">—</span>'}</b></td><td class="num">${fin(r.yieldPct) ? `${r.yieldPct}%` : "—"}</td>
      <td title="${esc(r.history.map(h => `${day(h.exDate)}: ${rs2(h.amount)}`).join("\n"))}">${r.timesInMonth} of ${r.ofYears} yr${r.ofYears === 1 ? "" : "s"}</td></tr>`;
    const cards = sel.map(m => { const live = m.rows.filter(r => r.basis !== "older"), old = m.rows.filter(r => r.basis === "older");
      return `<section class="report-card dm-month"><div class="nw-head"><h3>${FULL[m.m - 1]} ${m.next.slice(0, 4)}</h3><span class="hint">${live.length ? `${live.length} stock${live.length === 1 ? "" : "s"} · ${inr(m.income)} likely${m.sure ? ` (${inr(m.sure)} announced)` : ""}` : "nothing expected"}</span></div>
        ${m.rows.length ? `<div class="table-wrap"><table class="dm-t"><thead><tr><th>Stock</th><th>When</th><th class="num">Per share</th><th class="num">Your shares</th><th class="num">You'd get</th><th class="num">Yield</th><th>Paid in ${m.name}</th></tr></thead><tbody>${live.map(row).join("")}${old.length ? `<tr class="dm-sep"><td colspan="7">Paid in ${m.name} before, but not last year (${old.length})</td></tr>${old.map(row).join("")}` : ""}</tbody></table></div>`
        : `<p class="hint">None of these stocks has paid a dividend in ${FULL[m.m - 1]} in the last few years.</p>`}</section>`; }).join("");
    const foot = `${v.noHistory.length ? `<p class="hint">No dividend history yet for ${v.noHistory.length} stock${v.noHistory.length === 1 ? "" : "s"}${v.fetching ? " (being fetched)" : ""}: ${esc(v.noHistory.slice(0, 12).join(", "))}${v.noHistory.length > 12 ? "…" : ""}. Stocks that never paid stay here.</p>` : ""}
      <p class="vs-fine">"Expected" repeats what the company paid in that month last year; the amount can change and a payout can move to another month. "Announced" is the ex-date and amount from NSE. You get a dividend if you hold the shares at the end of the day before the ex-date. Yield is that one payout against today's price.</p>`;
    box.innerHTML = `<div class="dm">${head}${summary}${sel.length ? cards : '<p class="hint">Pick one or more months above.</p>'}${foot}</div>`;
    box.querySelectorAll("[data-dm-m]").forEach(b => { b.onclick = () => { const m = Number(b.dataset.dmM); picked.has(m) ? picked.delete(m) : picked.add(m); store.set("dm-months", [...picked]); paint(); }; });
    box.querySelectorAll("[data-dm-q]").forEach(b => { b.onclick = () => { const k = b.dataset.dmQ; picked = new Set(k === "all" ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] : k === "none" ? [] : k === "q" ? [1, 2, 3] : [curM, curM % 12 + 1, (curM + 1) % 12 + 1]); store.set("dm-months", [...picked]); paint(); }; });
    box.querySelector("[data-dm-scope]").onchange = e => { scope = e.target.value; store.set("dm-scope", scope); load(); };
    clearTimeout(retry); if (v.fetching) retry = setTimeout(() => { if (box?.isConnected && box.querySelector(".dm")) load(); }, Math.min(90, v.fetching * 1.5 + 8) * 1000);
  }
  async function load() {
    try { V = await api(`/api/events/dividend-months?scope=${scope}`); paint(); }
    catch (e) { box.innerHTML = `<p class="avoid">${esc(e.message)}</p>`; }
  }
  window.divMonths = { render: async el => { box = el; await load(); } };
})();
