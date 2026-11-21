// Sector performance: every NSE sector / theme index over 1 day … 1 year, its stocks, and a TradingView watchlist of
// the leaders. Reads /api/sectors. Loaded on demand.
(() => {
  const $ = s => document.querySelector(s), esc = s => window.ui.esc(s), fin = v => Number.isFinite(v);
  const inr = v => (fin(v) ? `₹${v.toLocaleString("en-IN", { maximumFractionDigits: v >= 1000 ? 0 : 2 })}` : "—");
  const num = v => (fin(v) ? v.toLocaleString("en-IN", { maximumFractionDigits: v >= 1000 ? 2 : 2 }) : "—");
  const pc = v => (fin(v) ? `${v > 0 ? "+" : ""}${v.toFixed(2)}%` : "—"), pp = v => (fin(v) ? `${v > 0 ? "+" : ""}${v.toFixed(1)}` : "—");
  const day = s => (s ? new Date(`${String(s).slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "2-digit", timeZone: "UTC" }) : "—");
  // green / red shading that deepens with the size of the move (scaled to the period: 1 day moves are small)
  const SCALE = { d1: 3, w1: 6, m1: 12, m3: 20, m6: 30, y1: 45, custom: 25 };
  const heat = (v, k) => { if (!fin(v) || v === 0) return ""; const a = Math.min(1, Math.abs(v) / SCALE[k]) * 0.32 + 0.04; return ` style="background:${v > 0 ? `rgba(22,163,74,${a.toFixed(2)})` : `rgba(220,38,38,${a.toFixed(2)})`}"`; };
  const COLS = ["d1", "w1", "m1", "m3", "m6", "y1"], SHORT = { d1: "1D", w1: "1W", m1: "1M", m3: "3M", m6: "6M", y1: "1Y", custom: "Since" };
  let q = { period: "m3", group: "sectors" }, d = null, open = null, sv = null, sq = {}, picked = new Set(), pickedIdx = new Set(), top = 10, timer = null, seq = 0;
  try { const s = JSON.parse(localStorage.getItem("secPrefs") || "null"); if (s) { q = { ...q, ...s.q }; top = s.top || 10; } } catch { /* private window */ }
  const save = () => { try { localStorage.setItem("secPrefs", JSON.stringify({ q: { period: q.period, group: q.group, from: q.from }, top })); } catch { /* private window */ } };
  const get = async url => { const r = await fetch(url, { credentials: "same-origin" }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.message || `Request failed (${r.status})`); return j; };
  const post = async (url, body) => { const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body || {}), credentials: "same-origin" }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.message || `Request failed (${r.status})`); return j; };
  const qs = o => new URLSearchParams(Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null && v !== undefined && v !== ""))).toString();

  async function load(poll = false) {
    clearTimeout(timer); const my = ++seq;
    try { const j = await get(`/api/sectors?${qs(q)}`); if (my !== seq) return; d = j; } catch (e) { if (!poll) $("#secBody").innerHTML = `<p class="hint">Could not load sector performance: ${esc(e.message)}</p>`; return; }
    if (open) await loadStocks(true); else render();
    if (d.build.running && !$("#secView").hidden) timer = setTimeout(() => load(true), 5000);
  }
  async function loadStocks(quiet = false) {
    const my = seq, key = open;
    try { const j = await get(`/api/sectors/stocks?${qs({ index: key, period: q.period, from: q.from, sort: sq.sort, dir: sq.dir })}`); if (my !== seq || key !== open) return; sv = j; }
    catch (e) { sv = { error: e.message, rows: [], missing: [] }; }
    render(quiet);
    if (sv.pending && open === key) timer = setTimeout(() => loadStocks(true), 3000);
  }

  // ---- the top bar: period, group, the TradingView export ----
  function barHtml() {
    const f = d.filter, chip = (k, l) => `<button type="button" class="sc-preset sec-chip${f.period === k ? " on" : ""}" data-secp="${k}" aria-pressed="${f.period === k}">${l}</button>`;
    return `<div class="sec-bar"><span class="hint">Rank by</span>${COLS.map(k => chip(k, SHORT[k])).join("")}
      <label class="sec-from${f.period === "custom" ? " on" : ""}"><span class="hint">or since</span><input type="date" class="ui-input" id="secFrom" value="${esc(f.from || "")}" max="${esc(d.asOf || "")}" min="${esc(d.firstDay || "")}" aria-label="Measure returns since this date"></label>
      <label class="sec-grp"><span class="hint">Show</span><select class="ui-input" id="secGroup"><option value="sectors"${f.group === "sectors" ? " selected" : ""}>Sectors & themes</option><option value="broad"${f.group === "broad" ? " selected" : ""}>Broad market (Nifty 50, Midcap 150…)</option><option value="all"${f.group === "all" ? " selected" : ""}>All Nifty indices</option></select></label></div>`;
  }
  function statusHtml() {
    const b = d.build;
    if (b.running) return `<p class="bk-act info">⏳ Reading NSE's daily index files: ${b.done} of ${b.total || "…"} days. This happens once (about ${Math.max(1, Math.round((b.total - b.done) * 2.7 / 60))} min); the table fills in as it goes.</p>`;
    if (!d.days) return `<p class="bk-act ${b.error ? "warn" : "info"}">${b.error ? `⚠ ${esc(b.error)} ` : "The index history has not been read yet. "}<button type="button" class="primary" id="secBuild">Read it now</button> <span class="hint">About 290 small daily files from NSE, once.</span></p>`;
    return `<p class="hint">${d.rows.length} indices · closing values of ${day(d.asOf)} · history from ${day(d.firstDay)}${b.error ? ` · <span class="pl-dn">${esc(b.error)}</span>` : ""}${d.nifty ? ` · Nifty 50 over ${esc(d.periods[d.filter.period] || `since ${day(d.filter.from)}`)}: <b class="${d.nifty.ret[d.filter.period] >= 0 ? "pl-up" : "pl-dn"}">${pc(d.nifty.ret[d.filter.period])}</b>` : ""}. Click a sector to see its stocks.</p>`;
  }
  const th = (k, label, cur, attr = "data-secs") => `<th class="num sec-sort${cur.key === k ? " on" : ""}"><button type="button" ${attr}="${k}" aria-label="Sort by ${label}">${label}${cur.key === k ? (cur.dir === 1 ? " ▲" : " ▼") : ""}</button></th>`;
  const retCells = (r, f) => COLS.map(k => `<td class="num${k === f.period ? " sec-cur" : ""}"${heat(r.ret[k], k)}>${pc(r.ret[k])}</td>`).join("") + (f.period === "custom" ? `<td class="num sec-cur"${heat(r.ret.custom, "custom")}>${pc(r.ret.custom)}</td>` : "");
  function sectorTable() {
    const f = d.filter, cur = { key: f.sort || f.period, dir: f.sort ? f.dir : -1 }, per = f.period;
    if (!d.rows.length) return d.days ? '<p class="nw-empty-row">No index has enough history yet.</p>' : "";
    const lbl = per === "custom" ? `since ${day(f.from)}` : d.periods[per];
    return `<div class="sec-act"><span class="hint">${pickedIdx.size ? `${pickedIdx.size} sector${pickedIdx.size === 1 ? "" : "s"} ticked` : "Tick sectors to export their leaders"}</span>
        <label class="hint">Top <select class="ui-input" id="secTop">${[5, 10, 15, 20, 30].map(n => `<option${n === top ? " selected" : ""}>${n}</option>`).join("")}</select> stocks of each by ${esc(lbl)}</label>
        <button type="button" class="primary" id="secTvIdx"${pickedIdx.size ? "" : " disabled"}>⬇ TradingView watchlist</button><button type="button" class="ghost" id="secCopyIdx"${pickedIdx.size ? "" : " disabled"}>Copy symbols</button>
        <button type="button" class="ghost" id="secTopSectors" title="Tick the 5 best sectors by ${esc(lbl)}">Tick the top 5</button></div>
      <div class="dk-scroll"><table class="sb-t dk-t sec-t"><thead><tr><th class="sec-ck"><span class="sr-only">Pick</span></th><th class="sec-sort${cur.key === "name" ? " on" : ""}"><button type="button" data-secs="name">Index${cur.key === "name" ? (cur.dir === 1 ? " ▲" : " ▼") : ""}</button></th><th class="num">Last</th>
        ${COLS.map(k => th(k, SHORT[k], cur)).join("")}${per === "custom" ? th("custom", `Since ${day(f.from)}`, cur) : ""}${th("rs", "vs Nifty 50", cur)}${th("fromHigh", "From 52W high", cur)}${th("fromLow", "From 52W low", cur)}<th class="num">P/E</th></tr></thead>
      <tbody>${d.rows.map((r, i) => `<tr class="secp-row${r.kind === "benchmark" ? " sec-bench" : ""}" data-seco="${esc(r.key)}" tabindex="0" aria-label="Open the stocks of ${esc(r.name)}"><td class="sec-ck">${r.kind === "benchmark" ? "" : `<input type="checkbox" data-secpi="${esc(r.key)}"${pickedIdx.has(r.key) ? " checked" : ""} aria-label="Pick ${esc(r.name)}">`}</td>
        <td><b>${esc(r.name)}</b><br><small>${r.kind === "benchmark" ? "benchmark" : r.kind === "theme" ? "theme" : r.kind}${fin(r.stocks) ? ` · ${r.stocks} stocks` : ""} · #${i + 1}</small></td><td class="num">${num(r.last)}</td>${retCells(r, f)}
        <td class="num ${r.rs[per] > 0 ? "pl-up" : r.rs[per] < 0 ? "pl-dn" : ""}">${r.kind === "benchmark" ? "—" : pp(r.rs[per])}</td><td class="num">${pc(r.fromHigh)}</td><td class="num">${pc(r.fromLow)}</td><td class="num">${fin(r.pe) ? r.pe.toFixed(1) : "—"}</td></tr>`).join("")}</tbody></table></div>
      <p class="vs-fine">"vs Nifty 50" is the index's return over the chosen period minus Nifty 50's, in percentage points: above zero means it beat the market. 52-week high and low are closing values. Click a row for its stocks.</p>`;
  }
  function stocksHtml() {
    const f = d.filter, per = f.period, cur = { key: sq.sort || per, dir: sq.sort ? sq.dir : -1 }, ix = sv?.index;
    const head = `<div class="sec-head"><button type="button" class="ghost" id="secBack">← All sectors</button>${ix ? `<div><b>${esc(ix.name)}</b> <span class="hint">${num(ix.last)} · ${esc(d.periods[per] || `since ${day(f.from)}`)} <span class="${ix.ret[per] >= 0 ? "pl-up" : "pl-dn"}">${pc(ix.ret[per])}</span> · vs Nifty 50 ${pp(ix.rs[per])}</span></div>` : ""}</div>`;
    if (!sv) return `${head}<p class="hint">Loading…</p>`;
    if (sv.pending) return `${head}<p class="bk-act info">⏳ Fetching the list of stocks in this index from NSE…</p>`;
    if (sv.error && !sv.rows.length) return `${head}<p class="bk-act warn">⚠ The list of stocks in this index could not be fetched (${esc(sv.error)}). It is tried again in a few minutes.</p>`;
    const rows = sv.rows, all = rows.length && rows.every(r => picked.has(r.symbol));
    return `${head}<div class="sec-act"><span class="hint">${picked.size ? `${picked.size} stock${picked.size === 1 ? "" : "s"} ticked` : "Tick stocks for TradingView"}</span>
        <button type="button" class="ghost" id="secPickTop">Tick the top ${top}</button><button type="button" class="ghost" id="secPickNone"${picked.size ? "" : " disabled"}>Clear</button>
        <button type="button" class="primary" id="secTvStocks"${picked.size ? "" : " disabled"}>⬇ TradingView watchlist</button><button type="button" class="ghost" id="secCopyStocks"${picked.size ? "" : " disabled"}>Copy symbols</button></div>
      <div class="dk-scroll"><table class="sb-t dk-t sec-t"><thead><tr><th class="sec-ck"><input type="checkbox" id="secPickAll"${all ? " checked" : ""} aria-label="Pick all"></th><th class="sec-sort${cur.key === "name" ? " on" : ""}"><button type="button" data-secss="name">Stock${cur.key === "name" ? (cur.dir === 1 ? " ▲" : " ▼") : ""}</button></th><th class="num">Price</th>
        ${COLS.map(k => th(k, SHORT[k], cur, "data-secss")).join("")}${per === "custom" ? th("custom", `Since ${day(f.from)}`, cur, "data-secss") : ""}${th("rs", "vs Nifty 50", cur, "data-secss")}<th class="num">vs sector</th>${th("fromHigh", "From 52W high", cur, "data-secss")}${th("fromLow", "From 52W low", cur, "data-secss")}</tr></thead>
      <tbody>${rows.map((r, i) => `<tr><td class="sec-ck"><input type="checkbox" data-secpk="${esc(r.symbol)}"${picked.has(r.symbol) ? " checked" : ""} aria-label="Pick ${esc(r.symbol)}"></td>
        <td><b>${esc(r.symbol)}</b> <button type="button" class="ch-mini" data-chart="${esc(r.symbol)}" data-chart-name="${esc(r.name)}" aria-label="Chart of ${esc(r.symbol)}">📈</button><br><small>${esc(r.name)}${fin(r.weight) ? ` · ${r.weight}% of the index` : ""} · #${i + 1}</small></td><td class="num">${inr(r.last)}</td>${retCells(r, f)}
        <td class="num ${r.rs[per] > 0 ? "pl-up" : r.rs[per] < 0 ? "pl-dn" : ""}">${pp(r.rs[per])}</td><td class="num ${r.vsSector[per] > 0 ? "pl-up" : r.vsSector[per] < 0 ? "pl-dn" : ""}">${pp(r.vsSector[per])}</td><td class="num">${pc(r.fromHigh)}</td><td class="num">${pc(r.fromLow)}</td></tr>`).join("")}</tbody></table></div>
      ${sv.missing.length ? `<p class="hint">No saved price history yet for ${sv.missing.length} stock${sv.missing.length === 1 ? "" : "s"} (${esc(sv.missing.slice(0, 12).join(", "))}${sv.missing.length > 12 ? "…" : ""}): ${d.screensBuilt ? "they trade too little for the Stock screens history; they are kept from the next evening on." : "build the Stock screens history once (Stock screens page) to fill these in."}</p>` : ""}
      <p class="vs-fine">Returns from closing prices, adjusted for splits and bonuses. "vs sector" is the stock's return minus the index's. Not advice.</p>`;
  }
  function render(quiet = false) {
    const y = window.scrollY, body = $("#secBody");
    body.innerHTML = `${statusHtml()}${d.days ? barHtml() : ""}<div id="secMain">${open ? stocksHtml() : sectorTable()}</div>
      <details class="sec-help"><summary>How to load the watchlist in TradingView</summary><ol><li>Press <b>⬇ TradingView watchlist</b>: a .txt file is saved (or use <b>Copy symbols</b>).</li><li>In TradingView, open the Watchlist panel, click the list name at the top and pick <b>Import list…</b>, then choose the file. Each sector comes in as its own section.</li><li>Copied symbols can also be pasted into the watchlist's "Add symbol" box.</li></ol><p class="hint">NSE symbols are written the way TradingView spells them (for example M&amp;M → NSE:M_M, BAJAJ-AUTO → NSE:BAJAJ_AUTO).</p></details>`;
    if (quiet) window.scrollTo(0, y);
  }

  const download = (text, name) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/plain" })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); };
  const copy = async text => { try { await navigator.clipboard.writeText(text); window.toast?.("Copied. Paste it into TradingView's watchlist.", { kind: "ok" }); } catch { window.prompt("Copy these symbols:", text); } };
  const stamp = () => (d?.asOf || "").replace(/-/g, "");
  async function exportList(body, how, name) {
    try {
      const j = await post("/api/sectors/watchlist", body);
      if (!j.count) return window.toast?.(j.pending?.length ? `The stock lists of ${esc(j.pending.join(", "))} are still loading; try again in a moment.` : "Nothing to export.", { kind: "warn" });
      if (how === "copy") await copy(j.text); else download(j.text, name);
      if (j.pending?.length) window.toast?.(`Left out (stock list still loading): ${esc(j.pending.join(", "))}`, { kind: "warn" });
    } catch (e) { window.toast?.(esc(e.message), { kind: "bad" }); }
  }

  document.addEventListener("click", async e => {
    if (!e.target.closest("#secView")) return;
    const t = e.target, p = t.closest("[data-secp]"), s = t.closest("[data-secs]"), ss = t.closest("[data-secss]"), row = t.closest("[data-seco]");
    if (p) { q = { ...q, period: p.dataset.secp }; delete q.from; delete q.sort; sq = {}; save(); return load(); }
    if (s) { const k = s.dataset.secs, curK = d.filter.sort || d.filter.period, curD = d.filter.sort ? d.filter.dir : -1; q = { ...q, sort: k, dir: k === curK ? (curD === -1 ? "asc" : "desc") : k === "name" ? "asc" : "desc" }; return load(); }
    if (ss) { const k = ss.dataset.secss, curK = sq.sort || d.filter.period, curD = sq.sort ? (sq.dir === "asc" ? 1 : -1) : -1; sq = { sort: k, dir: k === curK ? (curD === -1 ? "asc" : "desc") : k === "name" ? "asc" : "desc" }; return loadStocks(true); }
    if (t.closest("#secBack")) { open = null; sv = null; sq = {}; render(); return window.scrollTo(0, 0); }
    if (t.closest("#secBuild")) { try { await post("/api/sectors/build"); } catch { /* shown on reload */ } return load(); }
    if (t.closest("#secReload")) return load();
    const lbl = d?.filter.period === "custom" ? `since-${d.filter.from}` : SHORT[d?.filter.period] || "";
    if (t.closest("#secTvIdx") || t.closest("#secCopyIdx")) return exportList({ indexes: [...pickedIdx], top, period: d.filter.period, from: d.filter.from }, t.closest("#secCopyIdx") ? "copy" : "file", `sector-leaders-${lbl}-${stamp()}.txt`);
    if (t.closest("#secTopSectors")) { pickedIdx = new Set(d.rows.filter(r => r.kind !== "benchmark").slice(0, 5).map(r => r.key)); return render(true); }
    if (t.closest("#secTvStocks") || t.closest("#secCopyStocks")) { const ix = sv?.index?.name || "Stocks", order = sv.rows.map(r => r.symbol).filter(x => picked.has(x)); return exportList({ sections: [{ title: `${ix} (${lbl})`, symbols: [...order, ...[...picked].filter(x => !order.includes(x))] }] }, t.closest("#secCopyStocks") ? "copy" : "file", `${ix.replace(/[^A-Za-z0-9]+/g, "-")}-${lbl}-${stamp()}.txt`); }
    if (t.closest("#secPickTop")) { for (const r of sv.rows.slice(0, top)) picked.add(r.symbol); return render(true); }
    if (t.closest("#secPickNone")) { picked.clear(); return render(true); }
    if (t.closest("input, button, select, label, a")) return;
    if (row) { open = row.dataset.seco; sv = null; sq = {}; render(); window.scrollTo(0, 0); return loadStocks(); }
  });
  document.addEventListener("keydown", e => { const row = e.target.closest?.("#secView [data-seco]"); if (row && e.target === row && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); row.click(); } });
  document.addEventListener("change", e => {
    if (!e.target.closest("#secView")) return;
    const t = e.target;
    if (t.id === "secGroup") { q = { ...q, group: t.value }; save(); return load(); }
    if (t.id === "secFrom") { if (t.value) { q = { ...q, period: "custom", from: t.value }; delete q.sort; sq = {}; } else { q = { ...q, period: "m3" }; delete q.from; } save(); return load(); }
    if (t.id === "secTop") { top = Number(t.value) || 10; save(); return render(true); }
    if (t.dataset.secpi) { if (t.checked) pickedIdx.add(t.dataset.secpi); else pickedIdx.delete(t.dataset.secpi); return render(true); }
    if (t.dataset.secpk) { if (t.checked) picked.add(t.dataset.secpk); else picked.delete(t.dataset.secpk); return render(true); }
    if (t.id === "secPickAll") { for (const r of sv.rows) { if (t.checked) picked.add(r.symbol); else picked.delete(r.symbol); } return render(true); }
  });
  window.featureOpen = window.featureOpen || {};
  window.featureOpen.sectors = () => load();
  if (!$("#secView")?.hidden) load();
})();
