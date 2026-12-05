// Quality screens: the 5-rule check (with bank and NBFC versions) and GARP over the Nifty 500 and your own stocks, plus
// "Check a stock". Reads /api/quality. Loaded on demand (LAZY_VIEWS).
(() => {
  const $ = s => document.querySelector(s), esc = s => window.ui.esc(s), fin = v => Number.isFinite(v);
  const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } } };
  const api = async (u, body) => { const r = await fetch(u, body === undefined ? { credentials: "same-origin" } : { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.message || `HTTP ${r.status}`); return j; };
  const cr = v => (fin(v) ? (v >= 1e5 ? `₹${(v / 1e5).toFixed(2)} L Cr` : `₹${Math.round(v).toLocaleString("en-IN")} Cr`) : "");
  const mins = ms => (ms < 90e3 ? "about a minute" : `about ${Math.round(ms / 60e3)} min`);
  const KIND = { general: "", bank: "Bank", nbfc: "NBFC" }, SIZE = { large: "Large", mid: "Mid", small: "Small" };
  let q = { mode: "rules", size: "all", show: "pass", kind: "all", ...store.get("ql-q", {}) }, d = null, timer = null, checkSym = "";

  const mark = p => (p === true ? '<i class="ql-ok" aria-label="passes">✓</i>' : p === false ? '<i class="ql-no" aria-label="fails">✗</i>' : '<i class="ql-na" aria-label="not known yet">?</i>');
  const chip = r => `<span class="ql-chip ${r.pass === true ? "ok" : r.pass === false ? "no" : "na"}" title="${esc(`${r.label}: ${r.shown}, needs ${r.need}${r.sub ? ` (${r.sub})` : ""}`)}"><b>${esc(r.label)}</b> ${esc(r.shown)} ${mark(r.pass)}</span>`;
  const verdict = r => (q.mode === "garp" ? `${r.passed} of ${r.total}${r.core ? " · core passes" : ""}${fin(r.peg) ? ` · PEG ${r.peg}` : ""}` : r.verdict);

  function controls() {
    const seg = (name, opts, cur) => `<div class="md-seg ql-seg" role="group" aria-label="${esc(name)}">${opts.map(([k, l]) => `<button type="button" data-ql-${name}="${k}" class="${cur === k ? "active" : ""}" aria-pressed="${cur === k}">${l}</button>`).join("")}</div>`;
    return `${seg("mode", [["rules", "✅ 5-rule check"], ["garp", "🌱 GARP"]], q.mode)}
      <div class="ql-filters">${seg("size", [["all", "All"], ["large", "Large"], ["mid", "Mid"], ["small", "Small"], ["mine", "Mine"]], q.size)}
        ${q.mode === "rules" ? seg("kind", [["all", "All types"], ["general", "Companies"], ["bank", "Banks"], ["nbfc", "NBFCs"]], q.kind) : ""}
        ${seg("show", [["pass", q.mode === "garp" ? "Best matches" : "Pass all 5"], ["near", "Within one"], ["all", "Everything"]], q.show)}</div>`;
  }
  function progress(p) {
    const left = Math.max(0, p.total - p.done), eta = left * (p.spacingMs + 4000);
    const line = p.running ? `Checking in the background: ${left} left, ${mins(eta)}.` : p.paused ? `Screener.in asked us to slow down: carries on at ${new Date(p.paused).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}.` : p.checked < p.universe ? "Some stocks are not checked yet." : p.finishedAt ? `Up to date (last pass ${new Date(p.finishedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}). Figures are re-read weekly.` : "";
    return `<div class="ql-prog"><div class="ql-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${p.universe}" aria-valuenow="${p.checked}"><i style="width:${p.universe ? Math.round(p.checked / p.universe * 100) : 0}%"></i></div>
      <span class="hint">Checked <b>${p.checked}</b> of ${p.universe} stocks (Nifty 500${p.mine ? ` + ${p.mine} more of yours` : ""}). ${esc(line)}</span>
      ${p.checked < p.universe ? `<p class="ql-note">The list fills in as the check goes on: your own stocks first, then the Nifty 500 from the largest company down, about ${Math.round(p.spacingMs / 1000) + 3} seconds a stock so Screener.in doesn't block it (${mins((p.universe - p.checked) * (p.spacingMs + 3000))} for the rest). It carries on by itself, even with this page closed. To see one stock now, use Check a stock.</p>` : ""}
      ${!p.running ? `<button type="button" class="ghost" data-ql-run>${p.checked < p.universe ? "⟳ Check the rest" : "⟳ Check all again"}</button>` : ""}</div>`;
  }
  function rows() {
    if (!d.rows.length) return `<p class="nw-empty-row">${d.progress.checked ? `No stock ${q.show === "pass" ? (q.mode === "garp" ? "is a full GARP match" : "passes all 5") : "matches"} with these filters${d.progress.checked < d.progress.universe ? " yet (more are being checked)" : ""}. Try "Within one" or another size.` : "Nothing checked yet: the first pass reads each company's figures from Screener.in, one every few seconds."}</p>`;
    return `<ul class="ql-list">${d.rows.map(r => `<li class="ql-row"><div class="ql-who"><button type="button" class="linklike ql-sym" data-ql-open="${esc(r.symbol)}">${esc(r.symbol)}</button>${r.mine ? '<span class="chip v-none">yours</span>' : ""}<small>${esc(r.name)}</small>
        <small class="hint">${[SIZE[r.size], KIND[r.kind], r.sector, cr(r.marketCap)].filter(Boolean).map(esc).join(" · ")}</small>
        <span class="ql-verdict ${r.passed === r.total ? "all" : ""}">${esc(verdict(r))}</span></div>
        <div class="ql-chips">${r.rules.map(chip).join("")}</div></li>`).join("")}</ul>${d.count > d.rows.length ? `<p class="hint">Showing the first ${d.rows.length} of ${d.count}.</p>` : ""}`;
  }
  const RULES_HELP = `<details class="ql-help"><summary>How these screens work</summary>
      <p><b>5-rule check</b> (companies): ROE above 15%, ROCE above 20%, debt / equity below 0.5, P/E below its own 5-year median, 5-year profit growth above 10%. <b>Banks</b>: ROE 15% or more, ROA above 1.5%, net NPA below 1%, profit growth above 10%, P/B below its 5-year median. <b>NBFCs</b>: ROE above 15%, profit growth above 10%, P/E below its 5-year median, debt / equity below 6×, ROCE above 10%.</p>
      <p><b>GARP</b> (growth at a reasonable price): PEG (P/E ÷ earnings growth) at or under 1; earnings growth 12–40% a year (the lower of the 3- and 5-year figures, so one good year can't flatter it); sales growing 10%+; ROE 15%+; debt / equity 0.5 or less; P/E not above its own 5-year median (else its industry's); operating cash at least 0.7× profit. Lenders skip the debt and cash tests. "Best matches" pass PEG, growth and ROE and miss at most one other.</p>
      <p>Figures come from Screener.in company pages (consolidated where there are subsidiaries) and its 5-year P/E and P/B history. "?" means a figure isn't available yet. A screen narrows the list; it isn't a recommendation.</p></details>`;
  function settingsBox() {
    const s = d.settings, box = (g, k, step = 1) => `<input class="ui-input" type="number" inputmode="decimal" step="${step}" min="0" data-ql-set="${g}.${k}" value="${esc(s[g][k])}" aria-label="${esc(`${g} ${k}`)}">`;
    const row = (label, ...inputs) => `<label class="ql-num"><span>${label}</span><span class="ql-ins">${inputs.join('<span class="hint">to</span>')}</span></label>`;
    const grp = (title, rows) => `<div class="ql-grp" role="group" aria-label="${esc(title)}"><h5>${esc(title)}</h5>${rows.join("")}</div>`;
    return `<details class="ql-set"><summary>Change the rules</summary><div class="ql-setgrid">
      ${grp("Companies", [row("ROE above (%)", box("general", "roe")), row("ROCE above (%)", box("general", "roce")), row("Debt / equity below", box("general", "de", 0.1)), row("Profit growth, 5 yrs, above (%)", box("general", "profit5"))])}
      ${grp("Banks", [row("ROE at least (%)", box("bank", "roe")), row("ROA above (%)", box("bank", "roa", 0.1)), row("Net NPA below (%)", box("bank", "npa", 0.1)), row("Profit growth, 5 yrs, above (%)", box("bank", "profit5"))])}
      ${grp("NBFCs", [row("ROE above (%)", box("nbfc", "roe")), row("Profit growth, 5 yrs, above (%)", box("nbfc", "profit5")), row("Debt / equity below", box("nbfc", "de", 0.5)), row("ROCE above (%)", box("nbfc", "roce"))])}
      ${grp("GARP", [row("PEG at most", box("garp", "pegMax", 0.1)), row("Earnings growth (%)", box("garp", "growthMin"), box("garp", "growthMax")), row("Sales growth at least (%)", box("garp", "salesMin")), row("ROE at least (%)", box("garp", "roe")), row("Debt / equity at most", box("garp", "de", 0.1)), row("Operating cash ÷ profit at least", box("garp", "cash", 0.1))])}
      </div><p class="hint">P/E (and P/B for banks) is always compared with the stock's own 5-year median.</p>
      <div class="toolbar"><button type="button" class="primary" data-ql-save>Save</button><button type="button" class="ghost" data-ql-reset>Back to the defaults</button></div></details>`;
  }
  const checkBox = () => `<form class="ql-check" data-ql-check><label class="hint" for="qlSym">Check a stock</label><input id="qlSym" class="ui-input" placeholder="NSE symbol, e.g. POLYCAB" value="${esc(checkSym)}" autocapitalize="characters" autocomplete="off"><button type="submit" class="primary">Check</button></form><div id="qlCard"></div>`;
  function card(c) {
    const block = (title, res, extra) => `<section class="ql-card"><h4>${esc(title)} ${extra || ""}</h4><ol>${res.rules.map(r => `<li class="${r.pass === true ? "ok" : r.pass === false ? "no" : "na"}"><span><b>${esc(r.label)}</b><small>${esc(r.sub || "")} · needs ${esc(r.need)}</small></span><strong>${esc(r.shown)}</strong>${mark(r.pass)}</li>`).join("")}</ol></section>`;
    return `<div class="ql-cards"><p class="ql-cardhead"><b>${esc(c.name || c.symbol)}</b> <span class="hint">${esc(c.symbol)}${c.facts.marketCap ? ` · ${cr(c.facts.marketCap)}` : ""}${KIND[c.rules.kind] ? ` · checked on ${KIND[c.rules.kind]} rules` : ""} · figures as of ${esc(c.facts.asOf || "?")}</span> <button type="button" class="linklike" data-ql-open="${esc(c.symbol)}">Open the stock</button></p>
      ${block("5-rule check", c.rules, `<span class="ql-verdict ${c.rules.passed === c.rules.total ? "all" : ""}">${esc(c.rules.verdict)}</span>`)}${block("GARP", c.garp, `<span class="ql-verdict ${c.garp.core ? "all" : ""}">${c.garp.passed} of ${c.garp.total}${c.garp.core ? " · core passes" : ""}</span>`)}</div>`;
  }
  function paint() {
    const box = $("#qlBody");
    box.innerHTML = `<div class="ql">${controls()}${progress(d.progress)}${checkBox()}<div class="nw-head ql-head"><h3>${q.mode === "garp" ? "GARP" : "5-rule check"}: ${d.count} stock${d.count === 1 ? "" : "s"}</h3></div>${rows()}${RULES_HELP}${settingsBox()}<p class="vs-fine">A rule-based screen from public figures, not investment advice. Check the company's filings before you invest.</p></div>`;
    clearTimeout(timer); if (d.progress.running) timer = setTimeout(() => { if (box.isConnected && !box.closest("[hidden]")) load(); }, 20000);
  }
  async function load() {
    try { d = await api(`/api/quality?mode=${q.mode}&size=${q.size}&show=${q.show}&kind=${q.kind}`); paint(); }
    catch (e) { $("#qlBody").innerHTML = `<p class="avoid">${esc(e.message)}</p>`; }
  }
  async function check(sym, fresh = false) {
    checkSym = sym; const out = $("#qlCard"); if (!sym) return;
    out.innerHTML = `<p class="hint">Reading ${esc(sym)}'s figures (a few seconds the first time)…</p>`;
    try {
      const c = await api(`/api/quality/stock?symbol=${encodeURIComponent(sym)}${fresh ? "&fresh=1" : ""}`);
      if (!c.queued) { out.innerHTML = card(c); return; }
      const when = c.until ? `Screener.in has asked us to pause until ${new Date(c.until).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}` : "Screener.in is slow right now";
      out.innerHTML = `<p class="ql-note">${esc(when)}. ${esc(sym)} is first in line and appears here and in the list as soon as it is read.${c.rules ? " Meanwhile, from the figures the app already has (some rules may show ?):" : ""}</p>${c.rules ? card(c) : ""}`;
      clearTimeout(check.t); check.t = setTimeout(() => { if (checkSym === sym && $("#qlCard")?.isConnected) check(sym); }, Math.max(60e3, (c.until || 0) - Date.now() + 20e3));
    }
    catch (e) { out.innerHTML = `<p class="avoid">${esc(e.message)}</p>`; }
  }
  function bind() {
    const box = $("#qlBody"); if (box.dataset.bound) return; box.dataset.bound = "1";
    box.addEventListener("click", async e => {
      const b = e.target.closest("button"); if (!b) return;
      for (const k of ["mode", "size", "kind", "show"]) if (b.dataset[`ql${k[0].toUpperCase()}${k.slice(1)}`]) { q[k] = b.dataset[`ql${k[0].toUpperCase()}${k.slice(1)}`]; if (k === "mode" && q.mode === "garp") q.kind = "all"; store.set("ql-q", q); return load(); }
      if (b.dataset.qlOpen && typeof window.openStockSheet === "function") return window.openStockSheet(b.dataset.qlOpen, { back: "Quality screens" });
      if ("qlRun" in b.dataset) { b.disabled = true; await api("/api/quality/run", { force: d.progress.checked >= d.progress.universe }).catch(() => {}); setTimeout(load, 1200); return; }
      if ("qlSave" in b.dataset || "qlReset" in b.dataset) {
        const body = {}; if ("qlSave" in b.dataset) box.querySelectorAll("[data-ql-set]").forEach(i => { const [g, k] = i.dataset.qlSet.split("."); (body[g] ||= {})[k] = Number(i.value); });
        else Object.assign(body, d.defaults);
        try { await api("/api/quality/settings", body); window.toast?.("Rules saved.", { kind: "ok" }); load(); } catch (err) { window.toast?.(err.message, { kind: "bad" }); }
      }
    });
    box.addEventListener("submit", e => { if (!e.target.closest("[data-ql-check]")) return; e.preventDefault(); check(String($("#qlSym").value || "").trim().toUpperCase()); });
  }
  window.featureOpen = window.featureOpen || {};
  window.featureOpen.quality = () => { bind(); load(); };
})();
