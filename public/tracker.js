// Sector tracker: your sector-wise stock lists in one place, each stock with its trend, where it stands
// (near a breakout, in a pull-back zone, extended…), a chart-based entry level and stop, and a TradingView chart.
// Reads /api/tracker. Loaded on demand (LAZY_VIEWS).
(() => {
  const $ = s => document.querySelector(s), esc = s => window.ui.esc(s), fin = v => Number.isFinite(v);
  const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } } };
  const api = async (u, body) => { const r = await fetch(u, body === undefined ? { credentials: "same-origin" } : { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.message || `HTTP ${r.status}`); return j; };
  const inr = v => (fin(v) ? `₹${v >= 1000 ? Math.round(v).toLocaleString("en-IN") : v.toLocaleString("en-IN", { maximumFractionDigits: 2 })}` : "–");
  const pct = (v, plus = true) => (fin(v) ? `${plus && v > 0 ? "+" : ""}${v.toFixed(1)}%` : "–");
  const chg = v => (fin(v) ? `<span class="${v > 0 ? "tk-up" : v < 0 ? "tk-dn" : ""}">${pct(v)}</span>` : '<span class="hint">–</span>');
  const STATUS = { breakout: ["🚀", "Broke out"], "near-breakout": ["🎯", "Near breakout"], pullback: ["🪃", "In pull-back zone"], base: ["⏳", "Building a base"], extended: ["🔥", "Extended"], downtrend: ["🔻", "Downtrend"] };
  const STATUS_HELP = {
    breakout: "Closed above its 55-day high in the last few days. Buyers usually wait for a close above the trigger, or a retest of it.",
    "near-breakout": "Within 4% under its 55-day high. A close above the trigger is the breakout entry.",
    pullback: "In an uptrend and back between its 20- and 50-day averages, the usual zone for a lower-risk entry.",
    base: "Neither near its high nor in its pull-back zone: let it set up.",
    extended: "Far above its 20- or 50-day average. Chasing here means a wide stop; wait for a pull-back.",
    downtrend: "Under its falling 50- and 200-day averages. No entry until the trend turns."
  };
  const TREND = { up: ["↗", "Uptrend", "Price above a rising 50-day, which is above the 200-day"], "mixed-up": ["→", "Mixed", "Above its 200-day average, but the 50-day isn't leading"], "mixed-down": ["→", "Mixed", "Below its 200-day average"], down: ["↘", "Downtrend", "Price under a falling 50-day, which is under the 200-day"], new: ["·", "New", "Less than a year of history"] };
  const FILTERS = [["all", "All"], ["near", "🎯 Near breakout"], ["pullback", "🪃 Pull-back"], ["up", "↗ Uptrend"]];
  let d = null, timer = null, filter = store.get("tk-filter", "all"), collapsed = new Set(store.get("tk-collapsed", []));

  const keep = r => !r.levels ? filter === "all" : filter === "near" ? r.levels.status === "near-breakout" || r.levels.status === "breakout" : filter === "pullback" ? r.levels.status === "pullback" : filter === "up" ? r.levels.trend === "up" : true;
  const tvUrl = r => { const u = new URL("https://www.tradingview.com/chart/"); u.searchParams.set("symbol", `${r.exchange === "BSE" ? "BSE" : "NSE"}:${r.symbol.replace(/[&-]/g, "_")}`); return u.href; };

  function entry(L) {
    if (!L) return "";
    const trig = `<span class="tk-lv" title="55-day high ₹${L.pivot}, plus 0.5%. ${L.fromPivot <= 0 ? `${Math.abs(L.fromPivot)}% below it now.` : `${L.fromPivot}% above it now.`}">Breakout above <b>${inr(L.trigger)}</b></span>`;
    const zone = L.zone ? `<span class="tk-lv" title="Between the 20-day (₹${L.d20}) and 50-day (₹${L.d50}) averages">Dips <b>${inr(L.zone[0])}–${inr(L.zone[1])}</b></span>` : "";
    return L.status === "pullback" ? zone + trig : L.status === "downtrend" ? `<span class="hint">Wait for the trend to turn</span>` : trig + zone;
  }
  function row(g, r) {
    if (!r.symbol) {
      const cands = (r.candidates || []).slice(0, 4);
      return `<li class="tk-row tk-unmatched"><div class="tk-who"><b>${esc(r.input)}</b><small class="hint">${r.status === "unlisted" ? "Marked as not listed: it stays here as a note." : cands.length ? "Which one did you mean?" : "Not found on NSE or BSE. It may be unlisted, an upcoming IPO, or spelt differently."}</small></div>
        <div class="tk-cands">${r.status === "unlisted" ? "" : cands.map(c => `<button type="button" class="ghost tk-cand" data-tk-pick="${esc(r.id)}" data-sym="${esc(c.symbol)}" data-ex="${esc(c.exchange || "NSE")}" data-name="${esc(c.name)}">${esc(c.symbol)} <small>${esc(c.name)}</small></button>`).join("")}
          <button type="button" class="ghost" data-tk-symbol="${esc(r.id)}">Type the symbol</button>${r.status === "unlisted" ? "" : `<button type="button" class="ghost" data-tk-unlisted="${esc(r.id)}">Not listed</button>`}
          <button type="button" class="ghost tk-x" data-tk-rm="${esc(r.id)}" aria-label="Remove ${esc(r.input)}" title="Remove">✕</button></div></li>`;
    }
    const L = r.levels, st = L && STATUS[L.status], tr = L && TREND[L.trend];
    return `<li class="tk-row" data-status="${L ? L.status : "none"}">
      <div class="tk-who"><button type="button" class="linklike tk-sym" data-tk-chart="${esc(r.id)}" title="Open the chart with these levels">${esc(r.symbol)}</button>${r.exchange === "BSE" ? '<small class="chip v-none">BSE</small>' : ""}<small>${esc(r.name)}</small></div>
      <div class="tk-px"><b>${L ? inr(L.price) : "–"}</b>${chg(r.day)}</div>
      ${L ? `<div class="tk-st"><span class="tk-chip st-${L.status}" title="${esc(STATUS_HELP[L.status])}">${st[0]} ${st[1]}</span>${L.status === "downtrend" ? "" : `<span class="tk-tr" title="${esc(tr[2])}">${tr[0]} ${tr[1]}</span>`}</div>
      <div class="tk-entry">${entry(L)}</div>
      <div class="tk-stop" title="Under the 20-day low or the 50-day average, whichever is lower, less half a day's average range">Stop <b>${inr(L.stop)}</b>${fin(L.risk) ? ` <small class="hint">${L.risk}% risk</small>` : ""}</div>
      <div class="tk-perf"><span title="From its 52-week high of ₹${L.hi52}">${pct(L.fromHi52, false)} <small class="hint">from high</small></span><span>3M ${chg(L.r3m)}</span></div>`
      : `<div class="tk-wait hint">${r.fetching ? "Fetching price history…" : `No daily prices for ${esc(r.symbol)} yet${r.noHistory && r.noHistory !== "no history" ? ` (${esc(r.noHistory)})` : ""}. If the symbol looks wrong, remove it and add the company again.`}</div>`}
      <div class="tk-act"><button type="button" class="ghost tk-ico" data-tk-chart="${esc(r.id)}" title="Chart with entry, zone and stop lines" aria-label="Chart ${esc(r.symbol)}">📈</button><a class="tk-ico tk-tv" href="${tvUrl(r)}" target="_blank" rel="noopener" title="Open in TradingView" aria-label="Open ${esc(r.symbol)} in TradingView">TV</a><button type="button" class="ghost tk-ico tk-x" data-tk-rm="${esc(r.id)}" aria-label="Remove ${esc(r.symbol)}" title="Remove from ${esc(g.title)}">✕</button></div></li>`;
  }
  function group(g, i) {
    const s = g.summary, rows = g.rows.filter(keep), shut = collapsed.has(g.id);
    if (filter !== "all" && !rows.length) return "";
    const chips = [`${s.stocks} stock${s.stocks === 1 ? "" : "s"}`, s.priced ? `↗ ${s.up}/${s.priced} in uptrend` : "", s.near ? `🎯 ${s.near} near breakout` : "", s.pullback ? `🪃 ${s.pullback} in pull-back` : ""].filter(Boolean);
    return `<section class="tk-grp${shut ? " shut" : ""}" data-gid="${esc(g.id)}">
      <div class="tk-head"><button type="button" class="tk-fold" data-tk-fold="${esc(g.id)}" aria-expanded="${!shut}"><span class="tk-caret" aria-hidden="true">▾</span><h3>${esc(g.title)}</h3></button>
        <div class="tk-sum">${chips.map(c => `<span class="tk-pill">${esc(c)}</span>`).join("")}${fin(s.r1m) ? `<span class="tk-pill">1M avg ${chg(s.r1m)}</span>` : ""}${fin(s.r3m) ? `<span class="tk-pill">3M avg ${chg(s.r3m)}</span>` : ""}</div>
        <div class="tk-gact"><button type="button" class="ghost" data-tk-add="${esc(g.id)}">＋ Stock</button><button type="button" class="ghost tk-ico" data-tk-rename="${esc(g.id)}" title="Rename" aria-label="Rename ${esc(g.title)}">✎</button><button type="button" class="ghost tk-ico" data-tk-move="${esc(g.id)}" data-dir="-1" title="Move up" aria-label="Move ${esc(g.title)} up" ${i ? "" : "disabled"}>↑</button><button type="button" class="ghost tk-ico" data-tk-move="${esc(g.id)}" data-dir="1" title="Move down" aria-label="Move ${esc(g.title)} down" ${i < d.groups.length - 1 ? "" : "disabled"}>↓</button><button type="button" class="ghost tk-ico tk-x" data-tk-delgrp="${esc(g.id)}" title="Remove this sector" aria-label="Remove ${esc(g.title)}">✕</button></div></div>
      ${shut ? "" : rows.length ? `<ul class="tk-list">${rows.map(r => row(g, r)).join("")}</ul>` : `<p class="hint tk-none">No stocks yet. Use ＋ Stock.</p>`}</section>`;
  }
  function empty() {
    return `<div class="tk-empty"><div class="tk-empty-ico" aria-hidden="true">📌</div><h3>Track your sector lists in one place</h3>
      <p>Paste a list the way you wrote it: a sector name on its own line, its stocks under it. Names are matched to NSE symbols for you, and each stock shows its trend, whether it is near a breakout or in its pull-back zone, the entry level, a stop, and a chart.</p>
      <pre class="tk-sample">1. Optical Fiber
* Sterlite Technologies
* HFCL

2. Capital Markets
* MCX, BSE, CDSL</pre>
      <button type="button" class="primary" data-tk-import>＋ Paste your list</button></div>`;
  }
  function render() {
    const body = $("#tkBody"); if (!body) return;
    if (!d) { body.innerHTML = '<p class="hint">Loading…</p>'; return; }
    const unmatched = d.groups.reduce((a, g) => a + g.rows.filter(r => !r.symbol && r.status !== "unlisted").length, 0);
    const all = d.groups.flatMap(g => g.rows).filter(r => r.levels), count = k => all.filter(r => k === "near" ? ["near-breakout", "breakout"].includes(r.levels.status) : k === "pullback" ? r.levels.status === "pullback" : k === "up" ? r.levels.trend === "up" : true).length;
    body.innerHTML = `<div class="tk-bar"><button type="button" class="primary" data-tk-import>＋ Paste a list</button><button type="button" class="ghost" data-tk-newgrp>＋ Sector</button>
        ${d.stocks ? `<button type="button" class="ghost" data-tk-tvfile title="A watchlist file for TradingView, one section per sector: in TradingView open the watchlist menu → Import list">⬇ TradingView watchlist</button>` : ""}
        ${d.stocks ? `<div class="md-seg tk-seg" role="group" aria-label="Show">${FILTERS.map(([k, l]) => `<button type="button" data-tk-filter="${k}" class="${filter === k ? "active" : ""}" aria-pressed="${filter === k}">${l}${k === "all" ? "" : ` <small>${count(k)}</small>`}</button>`).join("")}</div>` : ""}</div>
      ${d.pending ? `<p class="tk-note">Fetching a year of daily prices for ${d.pending} stock${d.pending === 1 ? "" : "s"} in the background, a couple of seconds each. This page fills in by itself.</p>` : ""}
      ${unmatched ? `<p class="tk-note">${unmatched} name${unmatched === 1 ? "" : "s"} couldn't be matched to a listed stock. Pick the right one below, or mark it as not listed.</p>` : ""}
      ${d.groups.length ? d.groups.map(group).join("") || `<p class="nw-empty-row">No stock matches this filter right now.</p>` : empty()}
      ${d.stocks ? `<details class="ql-help"><summary>How the entry levels are worked out</summary>
        <p><b>Breakout above</b>: the highest price of the last 55 trading days (today left out), plus 0.5%. A daily close above it is a breakout entry. <b>Dips</b>: between the 20- and 50-day averages, where stocks in an uptrend often find buyers. <b>Stop</b>: under the 20-day low or the 50-day average, whichever is lower, less half the average daily range; the % is the risk from the entry. <b>Trend</b>: "Uptrend" means the price is above a rising 50-day average that is above the 200-day.</p>
        <p>These come from the chart alone, for timing, not a judgement on the business or a buy call. Check the Quality screens or the stock's page before buying. Daily prices come from NSE closes and Yahoo; today's move uses the live price when the market is open.</p></details>` : ""}`;
  }
  async function load(quiet) {
    try { d = await api("/api/tracker"); } catch (e) { if (!quiet) $("#tkBody").innerHTML = `<p class="nw-empty-row">Couldn't load the tracker: ${esc(e.message)}</p>`; return; }
    render(); clearTimeout(timer);
    if (d.pending && document.querySelector('[data-feature-view="tracker"]:not([hidden])')) timer = setTimeout(() => load(true), 12000);
  }
  const post = async (op, body) => { try { d = await api(`/api/tracker/${op}`, body); render(); if (d.pending) { clearTimeout(timer); timer = setTimeout(() => load(true), 8000); } return true; } catch (e) { window.toast?.(e.message, { kind: "bad" }); return false; } };
  const find = id => { for (const g of d.groups) { const r = g.rows.find(x => x.id === id); if (r) return [g, r]; } return []; };

  async function importDialog() {
    const v = await window.ui.dialog({ title: "Paste your sector list", icon: "📌", wide: true, okText: "Add to tracker",
      message: "One sector per line (\"1. Optical Fiber\", \"Pharma:\" or \"## Auto\"), then its stocks under it, one per line or separated by commas. Company names are fine: they are matched to symbols.",
      bodyHtml: `<textarea class="tk-paste" rows="12" placeholder="1. Optical Fiber&#10;* Sterlite Technologies&#10;* HFCL&#10;&#10;2. Capital Markets&#10;* MCX, BSE, CDSL" aria-label="Your list"></textarea>
        ${d?.groups?.length ? `<fieldset class="tk-mode"><legend class="hint">Your tracker already has ${d.groups.length} sector${d.groups.length === 1 ? "" : "s"}</legend><label><input type="radio" name="tkmode" value="add" checked> Add to it (same sector names merge)</label><label><input type="radio" name="tkmode" value="replace"> Replace it</label></fieldset>` : ""}`,
      onOpen: box => box.querySelector("textarea").focus(),
      collect: box => { const text = box.querySelector("textarea").value.trim(); if (!text) throw new Error("Paste your list first."); return { text, mode: box.querySelector("[name=tkmode]:checked")?.value || "add" }; } });
    if (!v) return;
    window.toast?.("Matching names to symbols…");
    if (await post("import", v)) { const n = d.groups.flatMap(g => g.rows), bad = n.filter(r => !r.symbol).length; window.toast?.(`${n.length - bad} stocks matched${bad ? `, ${bad} to check` : ""}.`, { kind: bad ? "" : "good" }); }
  }

  document.addEventListener("click", async e => {
    if (!e.target.closest?.("#tkBody")) return;
    const t = e.target.closest("button,a"); if (!t) return;
    const ds = t.dataset;
    if ("tkImport" in ds) return importDialog();
    if ("tkTvfile" in ds) { const a = document.createElement("a"); a.href = "/api/tracker/tradingview"; a.download = "sector-tracker-tradingview.txt"; document.body.appendChild(a); a.click(); a.remove(); window.toast?.("Saved. In TradingView: watchlist menu → Import list, and pick this file."); return; }
    if (ds.tkFilter) { filter = ds.tkFilter; store.set("tk-filter", filter); return render(); }
    if (ds.tkFold) { collapsed.has(ds.tkFold) ? collapsed.delete(ds.tkFold) : collapsed.add(ds.tkFold); store.set("tk-collapsed", [...collapsed]); return render(); }
    if (ds.tkChart) { const [, r] = find(ds.tkChart); if (r) window.openChart?.(r.symbol, { name: r.name, exchange: r.exchange }); return; }
    if (ds.tkRm) { const [g] = find(ds.tkRm); if (g) post("item", { groupId: g.id, itemId: ds.tkRm, remove: true }); return; }
    if (ds.tkUnlisted) { const [g] = find(ds.tkUnlisted); if (g) post("item", { groupId: g.id, itemId: ds.tkUnlisted, unlisted: true }); return; }
    if (ds.tkPick) { const [g] = find(ds.tkPick); if (g) post("item", { groupId: g.id, itemId: ds.tkPick, symbol: ds.sym, exchange: ds.ex, name: ds.name }); return; }
    if (ds.tkSymbol) {
      const [g, r] = find(ds.tkSymbol); if (!g) return;
      const sym = await window.ui.prompt({ title: `Symbol for "${r.input}"`, message: "The NSE symbol (as on TradingView or nseindia.com), e.g. HFCL or STLTECH.", placeholder: "Symbol" });
      if (sym && String(sym).trim()) post("item", { groupId: g.id, itemId: r.id, symbol: String(sym).trim().toUpperCase(), exchange: "NSE", name: r.input });
      return;
    }
    if (ds.tkAdd) { const g = d.groups.find(x => x.id === ds.tkAdd); const v = await window.ui.prompt({ title: `Add to ${g?.title || "this sector"}`, message: "Company names or symbols, separated by commas.", placeholder: "e.g. Bharat Electronics, HAL" }); if (v && String(v).trim()) post("item", { groupId: ds.tkAdd, add: String(v) }); return; }
    if (ds.tkRename) { const g = d.groups.find(x => x.id === ds.tkRename); const v = await window.ui.prompt({ title: "Rename sector", value: g?.title || "" }); if (v && String(v).trim()) post("group", { groupId: ds.tkRename, title: String(v) }); return; }
    if (ds.tkMove) return post("group", { groupId: ds.tkMove, move: Number(ds.dir) });
    if (ds.tkDelgrp) { const g = d.groups.find(x => x.id === ds.tkDelgrp); if (await window.ui.confirm({ title: `Remove ${g?.title || "this sector"}?`, message: `Its ${g?.rows.length || 0} stocks leave the tracker. Nothing else changes.`, okText: "Remove", danger: true })) post("group", { groupId: ds.tkDelgrp, remove: true }); return; }
    if ("tkNewgrp" in ds) { const v = await window.ui.prompt({ title: "New sector", placeholder: "e.g. Defence" }); if (v && String(v).trim()) post("group", { add: String(v) }); }
  });

  window.featureOpen = window.featureOpen || {};
  window.featureOpen.tracker = () => { if (!d) render(); load(); };
})();
