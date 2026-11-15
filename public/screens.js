// Stock screens: a Finviz-style screener for NSE stocks (table or a grid of small charts). Reads /api/screens. Loaded on demand.
(() => {
  const $ = s => document.querySelector(s), esc = s => window.ui.esc(s), fin = v => Number.isFinite(v);
  const inr = v => (fin(v) ? `₹${v.toLocaleString("en-IN", { maximumFractionDigits: v >= 1000 ? 0 : 2 })}` : "—");
  const pc = (v, d = 1) => (fin(v) ? `${v > 0 ? "+" : ""}${v.toFixed(d)}%` : "—"), cls = v => (v > 0 ? "pl-up" : v < 0 ? "pl-dn" : "");
  const vol = v => (!fin(v) ? "—" : v >= 1e7 ? `${(v / 1e7).toFixed(2)} Cr` : v >= 1e5 ? `${(v / 1e5).toFixed(1)} L` : v >= 1e3 ? `${Math.round(v / 1e3)} K` : String(v));
  const day = s => (s ? new Date(`${String(s).slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "2-digit", timeZone: "UTC" }) : "—");
  const PER = { table: 50, charts: 12 };
  let d = null, q = { preset: "near" }, view = "charts", page = 0, charts = {}, timer = null, seq = 0, fOpen = true, fSig = "";
  try { fOpen = localStorage.getItem("scrFilters") !== "0"; } catch { /* private window */ }
  try { view = localStorage.getItem("scrView") === "table" ? "table" : "charts"; } catch { /* private window */ }
  const get = async url => { const r = await fetch(url, { credentials: "same-origin" }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.message || `Request failed (${r.status})`); return j; };

  async function load(poll = false) {
    clearTimeout(timer); const my = ++seq;
    try { const j = await get(`/api/screens?${new URLSearchParams(q)}`); if (my !== seq) return; d = j; }
    catch (e) { if (!poll) $("#scBody").innerHTML = `<p class="hint">Could not load the screens: ${esc(e.message)}</p>`; return; }
    render(poll);
    if ((d.build.running || d.ath.running || d.indexLoading) && !$("#scView").hidden) timer = setTimeout(() => load(true), d.build.running || d.indexLoading ? 4000 : 15000);
  }
  const setQ = patch => { const f = d.filter, cur = { index: f.index, high: f.high, below: f.below, minAvgVol: f.minAvgVol, minAvgValCr: f.minAvgValCr, minRelVol: f.minRelVol, newHighDays: f.newHighDays, ipoMonths: f.ipoMonths, aboveIpo: f.aboveIpo ? "1" : "0", above: f.above.join(","), sort: f.sort, ...patch };
    q = Object.fromEntries(Object.entries(cur).filter(([, v]) => v !== null && v !== undefined && v !== "")); for (const k of Object.keys(q)) if (q[k] === "any") delete q[k]; page = 0; load(); };

  // ---- one small chart: candles, day moving averages (DMA), volume ----
  // Which averages a chart draws: the 10-DMA on IPO screens, the 220-DMA on the "high" screens, plus any ticked in the filters.
  const maSet = () => { const f = d.filter, ipo = f.preset === "ipo" || fin(f.ipoMonths) || f.aboveIpo; return [...new Set([...(ipo ? [10, 20, 50] : [20, 50, 220]), ...f.above])].sort((a, b) => a - b).slice(0, 5); };
  function chartSvg(c, mas) {
    const n = c.c.length, W = 420, H = 210, R = 46, T = 6, VH = 30, PH = H - VH - 22, x = i => (i + 0.5) * (W - R) / n, cw = Math.max(1, (W - R) / n * 0.62);
    const all = [...c.h, ...c.l, ...mas.flatMap(k => c[`s${k}`] || [])].filter(v => fin(v) && v > 0); let lo = Math.min(...c.l), hi = Math.max(...c.h);
    for (const v of all) if (v >= lo * 0.85 && v <= hi * 1.15) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    const pad = (hi - lo) * 0.04 || 1; lo -= pad; hi += pad;
    const y = v => T + (hi - v) / (hi - lo) * PH, vmax = Math.max(...c.v, 1), f = v => v.toFixed(1);
    let s = "";
    for (let k = 0; k <= 3; k++) { const v = lo + (hi - lo) * k / 3, yy = y(v); s += `<line x1="0" x2="${W - R}" y1="${f(yy)}" y2="${f(yy)}" class="g"/><text x="${W - R + 4}" y="${f(yy + 3)}" class="ax">${v >= 1000 ? Math.round(v).toLocaleString("en-IN") : v.toFixed(v >= 100 ? 0 : 1)}</text>`; }
    let lastM = "";
    for (let i = 0; i < n; i++) { const m = c.d[i].slice(0, 7); if (m !== lastM) { if (lastM && x(i) < W - R - 22) s += `<text x="${f(x(i))}" y="${H - 2}" class="ax">${new Date(`${c.d[i]}T00:00:00Z`).toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" })}</text>`; lastM = m; } }
    for (let i = 0; i < n; i++) { const up = c.c[i] >= c.o[i], k = up ? "u" : "dn", xx = x(i), top = y(Math.max(c.o[i], c.c[i])), bot = y(Math.min(c.o[i], c.c[i]));
      s += `<line x1="${f(xx)}" x2="${f(xx)}" y1="${f(y(c.h[i]))}" y2="${f(y(c.l[i]))}" class="${k}"/><rect x="${f(xx - cw / 2)}" y="${f(top)}" width="${f(cw)}" height="${f(Math.max(0.8, bot - top))}" class="${k}"/>`;
      const vh = c.v[i] / vmax * VH; s += `<rect x="${f(xx - cw / 2)}" y="${f(H - 16 - vh)}" width="${f(cw)}" height="${f(vh)}" class="v ${k}"/>`; }
    const line = (arr, k) => { let p = "", on = false; arr.forEach((v, i) => { if (fin(v) && v >= lo && v <= hi) { p += `${on ? "L" : "M"}${f(x(i))} ${f(y(v))}`; on = true; } else on = false; }); return p ? `<path d="${p}" class="ma ${k}"/>` : ""; };
    s += [...mas].reverse().map(k => line(c[`s${k}`] || [], `m${k}`)).join("");
    const last = c.c[n - 1]; s += `<rect x="${W - R}" y="${f(y(last) - 7)}" width="${R}" height="14" class="tag"/><text x="${W - R + 3}" y="${f(y(last) + 4)}" class="tagt">${last >= 1000 ? Math.round(last).toLocaleString("en-IN") : last.toFixed(last >= 100 ? 1 : 2)}</text>`;
    return `<svg viewBox="0 0 ${W} ${H}" class="sc-svg" role="img" aria-label="Daily price chart">${s}</svg>`;
  }
  const highTxt = r => { const f = d.filter, v = r.belowHigh; return `${v <= 0.01 ? "at the high" : `${v.toFixed(1)}% below`}${f.high === "52w" ? " 52-week high" : r.athFull ? "" : " *"}`; };
  const ipoTxt = r => (r.ipo ? `Listed ${day(r.ipo.day)} · ${pc(r.ipo.sincePct)} on ${r.ipo.baseKind === "issue price" ? "the issue price" : "listing-day open"} ${inr(r.ipo.base)}` : "");
  const chartBtn = r => `<button type="button" class="ch-mini" data-chart="${esc(r.symbol)}" data-chart-name="${esc(r.name)}" title="Open the full chart" aria-label="Open the full chart of ${esc(r.symbol)}">📈</button>`;
  function cardHtml(r) {
    const c = charts[r.symbol], mas = maSet();
    return `<article class="sc-card"><div class="sc-head"><div><b>${esc(r.symbol)}</b> ${chartBtn(r)}<small>${esc(r.name)}</small></div><div class="sc-px"><b>${inr(r.price)}</b> <span class="${cls(r.chgPct)}">${pc(r.chgPct, 2)}</span><small>${esc(highTxt(r))} · ${fin(r.relVol) ? `${r.relVol}× vol` : `avg ${vol(r.avgVol)}`}</small></div></div>
      ${c ? `<div class="sc-ma">${mas.map(k => `<span class="m${k}">${k} DMA · ${fin(r[`sma${k}`]) ? inr(r[`sma${k}`]) : "not enough days"}</span>`).join("")}</div>${chartSvg(c, mas)}` : `<div class="sc-wait">${c === false ? "No price history saved for this stock yet" : "Loading chart…"}</div>`}
      ${r.ipo ? `<div class="sc-foot">${esc(ipoTxt(r))}</div>` : ""}</article>`;
  }
  const maTicks = r => [10, 50, 220].map(k => `<span class="sc-tk ${r.above[k] === true ? "y" : r.above[k] === false ? "n" : "q"}" title="${r.above[k] === null ? `not enough history for the ${k} DMA` : `${r.above[k] ? "above" : "below"} the ${k} DMA (${inr(r[`sma${k}`])})`}">${k}</span>`).join("");
  function tableHtml(rows) {
    const ipo = rows.some(r => r.ipo);
    return `<div class="dk-scroll"><table class="sb-t dk-t sc-t"><thead><tr><th>Stock</th><th class="num">Price</th><th class="num">Today</th><th class="num">From ${d.filter.high === "52w" ? "52-week" : "all-time"} high</th><th class="num">Avg volume</th><th class="num">Volume today</th><th class="num">1 month</th><th class="num">3 months</th><th>Above DMA</th>${ipo ? "<th>IPO</th>" : ""}</tr></thead><tbody>${rows.map(r => `<tr><td><b>${esc(r.symbol)}</b> ${chartBtn(r)}<br><small>${esc(r.name)}</small></td><td class="num">${inr(r.price)}</td><td class="num ${cls(r.chgPct)}">${pc(r.chgPct, 2)}</td>
      <td class="num">${r.belowHigh <= 0.01 ? '<b class="pl-up">at the high</b>' : `−${r.belowHigh.toFixed(1)}%`}<br><small>${inr(d.filter.high === "52w" ? r.high52 : r.ath)}${d.filter.high !== "52w" && r.athDay ? ` · ${day(r.athDay)}` : ""}${d.filter.high !== "52w" && !r.athFull ? " *" : ""}</small></td>
      <td class="num">${vol(r.avgVol)}<br><small>₹${fin(r.avgValCr) ? r.avgValCr.toLocaleString("en-IN", { maximumFractionDigits: 1 }) : "—"} Cr a day</small></td><td class="num">${vol(r.vol)}<br><small class="${r.relVol >= 1.5 ? "pl-up" : ""}">${fin(r.relVol) ? `${r.relVol}× average` : ""}</small></td>
      <td class="num ${cls(r.ret1m)}">${pc(r.ret1m)}</td><td class="num ${cls(r.ret3m)}">${pc(r.ret3m)}</td><td>${maTicks(r)}</td>${ipo ? `<td>${r.ipo ? `${day(r.ipo.day)}<br><small><span class="${cls(r.ipo.sincePct)}">${pc(r.ipo.sincePct)}</span> on ${inr(r.ipo.base)} (${esc(r.ipo.baseKind)})</small>` : ""}</td>` : ""}</tr>`).join("")}</tbody></table></div>`;
  }

  function statusHtml() {
    const b = d.build, a = d.ath;
    if (b.running) return `<p class="bk-act info">⏳ Building the price history from NSE's daily files: day ${b.done} of ${b.total || "…"}${b.total ? ` (about ${Math.max(1, Math.round((b.total - b.done) * 2.7 / 60))} min left)` : ""}. This happens once; results fill in as it goes.</p>`;
    if (!d.built) return `<p class="bk-act ${b.error ? "warn" : "info"}">${b.error ? `⚠ ${esc(b.error)}` : "The price history for the screens has not been built yet."} <button type="button" class="primary" id="scBuild">Build it now</button> <span class="hint">Reads about 330 daily files from NSE, one every few seconds (about 15 minutes), once.</span></p>`;
    return `<p class="hint">${d.stocks.toLocaleString("en-IN")} stocks that trade ₹2 Cr+ a day, plus ${d.listings} new listings · closing prices of ${day(d.asOf)} · up to ${d.historyDays} sessions of history.
      ${a.need ? `All-time highs known for ${a.have} of ${a.need}${a.running ? ` (fetching, ${a.done} of ${a.total})` : a.have < a.need ? (a.error ? `: ${esc(a.error)}` : "; the rest are fetched in the background") : ""}. ` : ""}${a.have < a.need ? "<b>*</b> = highest price in the saved history (about 15 months), until the full history is in. " : ""}${d.ipoPrices ? "" : "IPO price = the listing-day opening price (NSE's list of issue prices could not be read)."}</p>`;
  }
  const sel = (id, label, cur, opts) => `<label>${label}<select class="ui-input" data-scf="${id}">${opts.map(([v, t]) => `<option value="${v}"${String(v) === String(cur ?? "any") ? " selected" : ""}>${t}</option>`).join("")}</select></label>`;
  function filtersHtml() {
    const f = d.filter, O = d.options;
    return `<div class="sc-presets">${Object.entries(d.presets).map(([k, p]) => `<button type="button" class="sc-preset${f.preset === k && q.preset === k ? " on" : ""}" data-scp="${k}" title="${esc(p.hint)}"><span>${p.icon} ${esc(p.label)}</span><small>${p.count} stock${p.count === 1 ? "" : "s"}</small></button>`).join("")}</div>
      <details class="sc-filters"${fOpen ? " open" : ""}><summary>Filters <span class="hint">${esc(d.presets[f.preset]?.hint || "your own mix")}</span></summary><div class="sc-fgrid">
        ${sel("index", "Index", f.index, [["any", "Any (all liquid stocks)"], ...Object.entries(d.indexes)])}
        ${sel("high", "High", f.high, [["ath", "All-time high"], ["52w", "52-week high"]])}
        ${sel("below", "Distance from the high", f.below, [["any", "Any"], ...O.below.map(v => [v, `0–${v}% below`])])}
        ${sel("newHighDays", "Made a new high", f.newHighDays, [["any", "Any time"], ...O.newHighDays.map(v => [v, v === 1 ? "Today" : `In the last ${v} sessions`])])}
        ${sel("minAvgVol", "Average volume (shares a day)", f.minAvgVol, [["any", "Any"], ...O.minAvgVol.map(v => [v, `Over ${v / 1e5} lakh`])])}
        ${sel("minAvgValCr", "Average traded value", f.minAvgValCr, [["any", "Any"], ...O.minAvgValCr.map(v => [v, `Over ₹${v} Cr a day`])])}
        ${sel("minRelVol", "Volume today", f.minRelVol, [["any", "Any"], ...O.minRelVol.map(v => [v, `${v}× the average or more`])])}
        ${sel("ipoMonths", "Listed (IPO)", f.ipoMonths, [["any", "Any time"], ...O.ipoMonths.map(v => [v, `In the last ${v} months`])])}
        ${sel("sort", "Order by", f.sort, Object.entries(d.sorts))}
        <fieldset class="sc-above"><legend>Price above its</legend>${O.above.map(k => `<label><input type="checkbox" data-sca="${k}"${f.above.includes(k) ? " checked" : ""}> ${k} DMA</label>`).join("")}<label><input type="checkbox" data-scf="aboveIpo"${f.aboveIpo ? " checked" : ""}> IPO price</label></fieldset>
      </div></details>`;
  }
  // The page is three boxes (status, filters, results) so a refresh never rebuilds the filters while you are using them.
  function render(poll = false) {
    const body = $("#scBody");
    if (!body.querySelector("#scStatus")) { body.innerHTML = '<div id="scStatus"></div><div id="scFilters"></div><div id="scResults"></div><p class="vs-fine">Closing prices from NSE\'s daily files, adjusted for splits and bonuses. A screen is a list to study, not a buy list: check the chart, the stop and the size (Trade desk) before any order. Not advice.</p>'; fSig = ""; }
    $("#scStatus").innerHTML = statusHtml();
    const show = d.ready || d.built, sig = show ? JSON.stringify([d.filter, q.preset || "", d.presets, d.indexes]) : "", busy = poll && $("#scFilters").contains(document.activeElement);
    if (sig !== fSig && !busy) { // keep the keyboard where it was (the control you just changed)
      const a = document.activeElement, was = $("#scFilters").contains(a) ? (a.dataset.scf ? `[data-scf="${a.dataset.scf}"]` : a.dataset.sca ? `[data-sca="${a.dataset.sca}"]` : null) : null;
      $("#scFilters").innerHTML = show ? filtersHtml() : ""; fSig = sig; if (was) $(`#scFilters ${was}`)?.focus({ preventScroll: true });
    }
    const per = PER[view], pages = Math.max(1, Math.ceil(d.rows.length / per)); page = Math.min(page, pages - 1);
    const rows = d.rows.slice(page * per, page * per + per);
    const pager = `<div class="toolbar sc-bar"><b>${d.total} stock${d.total === 1 ? "" : "s"}</b>${d.filter.index ? `<span class="chip">${esc(d.indexes[d.filter.index])}</span>` : ""}${d.total > d.rows.length ? `<span class="hint">showing the first ${d.rows.length}</span>` : ""}
      <span class="sc-seg"><button type="button" class="${view === "charts" ? "on" : ""}" data-scv="charts">Charts</button><button type="button" class="${view === "table" ? "on" : ""}" data-scv="table">Table</button></span>
      ${pages > 1 ? `<span class="sc-pager"><button type="button" class="ghost" data-scg="-1"${page ? "" : " disabled"} aria-label="Previous page">←</button><span>${page + 1} / ${pages}</span><button type="button" class="ghost" data-scg="1"${page < pages - 1 ? "" : " disabled"} aria-label="Next page">→</button></span>` : ""}</div>`;
    const empty = d.indexLoading ? `<p class="bk-act info">⏳ Fetching the list of ${esc(d.indexes[d.filter.index])} stocks from NSE…</p>` : d.indexError ? `<p class="bk-act warn">⚠ ${esc(d.indexError)}</p>` : d.ready ? `<p class="nw-empty-row">No stock passes these filters on ${day(d.asOf)}. Loosen one of them (for example the volume, or the distance from the high).</p>` : "";
    $("#scResults").innerHTML = show ? pager + (rows.length ? (view === "charts" ? `<div class="sc-grid">${rows.map(cardHtml).join("")}</div>` : tableHtml(rows)) : empty) + (pages > 1 && rows.length > 6 ? pager : "") : "";
    if (view === "charts") { const need = rows.map(r => r.symbol).filter(s => charts[s] === undefined); if (need.length) loadCharts(need); }
  }
  async function loadCharts(symbols) {
    const my = seq;
    try { const j = await get(`/api/screens/charts?symbols=${encodeURIComponent(symbols.join(","))}`); Object.assign(charts, j.charts); for (const s of symbols) charts[s] ||= false; if (my === seq && view === "charts") renderKeep(); } catch { /* the cards keep "Loading chart…" */ }
  }
  function renderKeep() { const y = window.scrollY; render(true); window.scrollTo(0, y); }

  document.addEventListener("click", async e => {
    if (!e.target.closest("#scView")) return;
    const p = e.target.closest("[data-scp]"), v = e.target.closest("[data-scv]"), g = e.target.closest("[data-scg]");
    if (p) { q = { preset: p.dataset.scp, ...(d?.filter.index ? { index: d.filter.index } : {}) }; page = 0; return load(); } // the index stays when you switch screens
    if (v) { view = v.dataset.scv; try { localStorage.setItem("scrView", view); } catch { /* private window */ } page = 0; return renderKeep(); }
    if (g) { page += Number(g.dataset.scg); render(); return $("#scBody .sc-bar")?.scrollIntoView({ block: "start" }); }
    if (e.target.closest("#scReload")) { charts = {}; return load(); }
    if (e.target.closest("#scBuild")) { try { await fetch("/api/screens/build", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}", credentials: "same-origin" }); } catch { /* shown on reload */ } return load(); }
  });
  document.addEventListener("toggle", e => { if (e.target.classList?.contains("sc-filters")) { fOpen = e.target.open; try { localStorage.setItem("scrFilters", fOpen ? "1" : "0"); } catch { /* private window */ } } }, true);
  document.addEventListener("change", e => {
    if (!e.target.closest("#scView") || !d) return;
    const f = e.target.dataset.scf, a = e.target.dataset.sca;
    if (a) { const set = new Set(d.filter.above); if (e.target.checked) set.add(Number(a)); else set.delete(Number(a)); return setQ({ above: [...set].join(",") }); }
    if (f === "aboveIpo") return setQ({ aboveIpo: e.target.checked ? "1" : "0" });
    if (f) return setQ({ [f]: e.target.value });
  });
  window.featureOpen = window.featureOpen || {};
  window.featureOpen.screens = () => load();
  if (!$("#scView")?.hidden) load();
})();
