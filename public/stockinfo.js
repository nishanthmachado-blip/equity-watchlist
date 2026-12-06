// Company info on the stock card: what the company does, order wins and filings, latest news, whether FIIs / DIIs are
// buying, which mutual funds hold it, and signs of selling or buying pressure. Loaded the first time a stock card
// opens; reads /api/stock/info (public data, cached on the server).
(() => {
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const fin = v => Number.isFinite(v);
  const day = d => (d ? new Date(d.length <= 10 ? `${d}T00:00:00Z` : d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }) : "");
  const ago = d => { if (!d) return ""; const h = (Date.now() - new Date(d).getTime()) / 36e5; return h < 1 ? "just now" : h < 24 ? `${Math.round(h)} h ago` : h < 24 * 30 ? `${Math.round(h / 24)} d ago` : day(d); };
  const chg = v => (fin(v) ? `<span class="${v > 0 ? "pl-up" : v < 0 ? "pl-dn" : "hint"}">${v > 0 ? "▲ +" : v < 0 ? "▼ " : ""}${v}</span>` : '<span class="hint">—</span>');
  const safeUrl = u => (/^https?:\/\//.test(u || "") ? esc(u) : null);
  let seq = 0;
  async function load(symbol, name, again = 0) {
    const box = document.getElementById("vsInfo"); if (!box) return;
    const my = ++seq; if (!again) box.innerHTML = '<p class="hint">Loading company details, news and who is buying…</p>';
    try {
      const r = await fetch(`/api/stock/info?symbol=${encodeURIComponent(symbol)}&name=${encodeURIComponent(name || "")}`, { credentials: "same-origin" }), d = await r.json();
      if (my !== seq || !document.getElementById("vsInfo")) return;
      if (!r.ok) throw new Error(d.message || `HTTP ${r.status}`);
      render(box, d); ssPanel(box, symbol, name);
      if (d.pending?.length && again < 3) setTimeout(() => { if (my === seq) load(symbol, name, again + 1); }, 4000);
    } catch (e) { if (my === seq) box.innerHTML = `<p class="hint">Company details unavailable: ${esc(e.message)}</p>`; }
  }
  function render(box, d) {
    const I = d.institutions, P = d.pressure, waiting = p => d.pending?.includes(p) ? '<p class="hint">Fetching…</p>' : "";
    const about = d.about || d.keyPoints.length ? `<p>${esc(d.about || "")}</p>${d.keyPoints.length ? `<details class="si-more"><summary>Key points</summary><ul>${d.keyPoints.map(k => `<li>${esc(k)}</li>`).join("")}</ul></details>` : ""}`
      : d.errors?.screener ? `<p class="hint">Not available right now (${esc(d.errors.screener)}).</p>` : waiting("screener") || '<p class="hint">No description found.</p>';
    const orders = d.orders.length ? `<ul class="si-list">${d.orders.map(o => `<li><b>${esc(day(o.day))}</b>${fin(o.valueCr) ? ` <span class="chip v-under">₹${o.valueCr.toLocaleString("en-IN")} Cr</span>` : ""} ${esc(o.text.slice(0, 220))}${o.text.length > 220 ? "…" : ""}${safeUrl(o.file) ? ` <a href="${safeUrl(o.file)}" target="_blank" rel="noopener">filing</a>` : ""}</li>`).join("")}</ul>` : "";
    const filings = d.filings.length ? `<ul class="si-list">${d.filings.map(f => `<li${f.order ? ' class="si-order"' : ""}><b>${esc(day(f.date))}</b> ${f.order ? "📦 " : ""}${esc(f.subject)}${f.text ? `<div class="hint">${esc(f.text)}</div>` : ""}${safeUrl(f.url) ? ` <a href="${safeUrl(f.url)}" target="_blank" rel="noopener">PDF</a>` : ""}</li>`).join("")}</ul>` : d.errors?.ann ? `<p class="hint">NSE filings not available right now (${esc(d.errors.ann)}).</p>` : waiting("ann") || '<p class="hint">No filings in the last year.</p>';
    const news = d.news.length ? `<ul class="si-list">${d.news.map(n => `<li>${safeUrl(n.url) ? `<a href="${safeUrl(n.url)}" target="_blank" rel="noopener">${esc(n.title)}</a>` : esc(n.title)} <span class="hint">${esc(n.source || "")}${n.date ? ` · ${esc(ago(n.date))}` : ""}</span></li>`).join("")}</ul>` : d.errors?.news ? `<p class="hint">News not available right now (${esc(d.errors.news)}).</p>` : waiting("news") || '<p class="hint">No recent news found.</p>';
    const S = d.shareholding, rowsOf = [["promoters", "Promoters"], ["fiis", "FIIs"], ["diis", "DIIs"], ["government", "Government"], ["public", "Public"]].filter(([k]) => S?.[k]?.some(fin));
    const qs = S ? S.quarters.slice(-6) : [];
    const shpTable = S ? `<div class="table-wrap"><table class="si-shp"><thead><tr><th>Holder</th>${qs.map(q => `<th class="num">${esc(q)}</th>`).join("")}<th class="num">Last quarter</th><th class="num">1 year</th></tr></thead><tbody>${rowsOf.map(([k, l]) => { const a = S[k].slice(-6), all = S[k], q = all.length >= 2 && fin(all.at(-1)) && fin(all.at(-2)) ? Math.round((all.at(-1) - all.at(-2)) * 100) / 100 : null, y = all.length >= 5 && fin(all.at(-1)) && fin(all.at(-5)) ? Math.round((all.at(-1) - all.at(-5)) * 100) / 100 : null; return `<tr><td><b>${l}</b></td>${a.map(v => `<td class="num">${fin(v) ? `${v}%` : "—"}</td>`).join("")}<td class="num">${chg(q)}</td><td class="num">${chg(y)}</td></tr>`; }).join("")}</tbody></table></div>` : d.errors?.screener ? "" : waiting("screener");
    const funds = d.funds.length ? `<p class="si-sub">Mutual funds holding it <span class="hint">from the ${d.fundLibrary} fund portfolio${d.fundLibrary === 1 ? "" : "s"} in your Fund X-ray library</span></p><ul class="si-funds">${d.funds.map(f => `<li><span>${esc(f.fund)}</span><b>${f.weight}%</b>${f.asOf ? `<small>${esc(f.asOf)}</small>` : ""}</li>`).join("")}</ul>` : `<p class="hint">${d.fundLibrary ? `None of the ${d.fundLibrary} fund portfolios in your Fund X-ray library hold it.` : "Add fund portfolios in Mutual funds → X-ray to see which funds hold it."} The shareholding table shows the totals for all mutual funds and insurers (DIIs) and foreign investors (FIIs).</p>`;
    const inst = `${I?.verdict ? `<p class="bk-act ${I.verdict.tone}">${I.verdict.tone === "warn" ? "⚠️" : I.verdict.tone === "ok" ? "✅" : "💡"} ${esc(I.verdict.text)} <span class="hint">(${esc(I.quarter || "")})</span></p>` : ""}${(I?.lines || []).map(l => `<p class="sinf-line">${esc(l)}</p>`).join("")}${shpTable}${funds}`;
    const press = P ? `<p class="bk-act ${P.tone}"><b>${esc(P.label)}</b></p><div class="si-press">${P.signs.length ? `<div><h5>Selling signs</h5><ul>${P.signs.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>` : ""}${P.plus.length ? `<div><h5>Buying signs</h5><ul>${P.plus.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>` : ""}</div><p class="vs-fine">From daily prices and volumes: moving averages, heavy-volume up / down days in the last 5 weeks, 3-month strength against Nifty, and the institutions' last quarterly change. Exchanges don't publish who is selling day to day; quarterly shareholding and bulk deals are the official record.</p>` : '<p class="hint">Needs at least 30 days of saved prices (they build up from the daily close).</p>';
    box.innerHTML = `<section class="si-sec"><h3>🏢 What ${esc(d.name)} does${d.sector ? ` <span class="hint">${esc(d.sector)}</span>` : ""}</h3>${about}</section>
      <section class="si-sec"><h3>📦 Orders and filings</h3>${orders ? `<p class="si-sub">Order wins (last year)</p>${orders}` : ""}<p class="si-sub">Recent NSE filings</p>${filings}</section>
      <section class="si-sec"><h3>📰 Latest news</h3>${news}</section>
      <section class="si-sec"><h3>🏦 Are FIIs and DIIs buying?</h3>${inst}</section>
      <section class="si-sec"><h3>⚖️ Buying or selling pressure</h3>${press}</section>
      <p class="vs-fine">Sources: Screener (about, shareholding${d.sources.screener ? `, ${ago(new Date(d.sources.screener).toISOString())}` : ""}), NSE announcements, Google News, your Fund X-ray library. Public data, shared by all logins.</p>`;
  }
  // StockScans panel (when connected in Settings → Connect brokers): one tap per kind of research, answers kept a day
  let ssKinds = null, ssAt = 0, ssOn = false; const ssOut = new Map();
  // StockScans answers come as Markdown (tables, lists, headings) or JSON: show them as tables and text
  const inl = t => esc(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  const isNum = c => /^[-+−]?\s*(₹\s*)?[\d,]+(\.\d+)?\s*(%|x|×|cr|l)?$/i.test(String(c).trim()) || /^[-—–]$/.test(String(c).trim());
  // a cell as people read it: 120000 → 1,20,000; 2026-11-28 → 28 Nov 2026
  const nice = c => { const t = String(c ?? "").trim(); if (/^-?\d{4,}(\.\d+)?$/.test(t) && !/^(19|20)\d{2}$/.test(t)) return Number(t).toLocaleString("en-IN", { maximumFractionDigits: 2 }); if (/^\d{4}-\d{2}-\d{2}(T[\d:.]+Z?)?$/.test(t)) return new Date(`${t.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }); return t; };
  const tbl = (head, rows, more = 0) => {
    const numCol = head.map((_, i) => { const v = rows.map(r => r[i]).filter(x => x !== undefined && String(x).trim() && !/^[-—–]$/.test(String(x).trim())); return v.length > 0 && v.filter(isNum).length >= v.length * 0.7; });
    return `<div class="ss-tw"><table class="ss-tbl"><thead><tr>${head.map((h, i) => `<th class="${numCol[i] ? "num" : ""}">${inl(h)}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${head.map((_, i) => `<td class="${numCol[i] ? "num" : ""}">${inl(nice(r[i]))}</td>`).join("")}</tr>`).join("")}</tbody></table></div>${more ? `<p class="hint">${more} more rows not shown.</p>` : ""}`;
  };
  function mdHtml(t) {
    const L = String(t || "").replace(/\r/g, "").split("\n"), out = []; let para = [], list = null;
    const flush = () => { if (para.length) { out.push(`<p>${para.map(inl).join("<br>")}</p>`); para = []; } if (list) { out.push(`<${list.tag}>${list.items.map(x => `<li>${inl(x)}</li>`).join("")}</${list.tag}>`); list = null; } };
    for (let i = 0; i < L.length; i++) {
      const line = L[i], tl = line.trim();
      if (/^\|.*\|$/.test(tl)) { // a pipe table
        flush(); const rows = [];
        for (; i < L.length && /^\|.*\|$/.test(L[i].trim()); i++) { const cells = L[i].trim().slice(1, -1).split("|").map(c => c.trim()); if (!cells.every(c => /^:?-{2,}:?$/.test(c))) rows.push(cells); }
        i--; if (rows.length) out.push(tbl(rows[0], rows.slice(1, 41), Math.max(0, rows.length - 41)));
        continue;
      }
      const h = tl.match(/^#{1,6}\s+(.*)$/); if (h) { flush(); out.push(`<h5>${inl(h[1])}</h5>`); continue; }
      const b = tl.match(/^[-*•]\s+(.*)$/), n = tl.match(/^\d+[.)]\s+(.*)$/);
      if (b || n) { para.length && flush(); const tag = b ? "ul" : "ol"; if (list && list.tag !== tag) flush(); (list ||= { tag, items: [] }).items.push((b || n)[1]); continue; }
      if (!tl) { flush(); continue; }
      if (list) flush();
      para.push(tl);
    }
    flush(); return out.join("");
  }
  const label = k => String(k).replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ").replace(/^./, c => c.toUpperCase());
  const cell = v => (v === null || v === undefined ? "—" : typeof v === "object" ? JSON.stringify(v).slice(0, 120) : String(v));
  function jsonHtml(j, depth = 0) {
    if (Array.isArray(j)) {
      if (j.length && j.every(x => x && typeof x === "object" && !Array.isArray(x))) { const cols = [...new Set(j.flatMap(x => Object.keys(x)))].slice(0, 10); return tbl(cols.map(label), j.slice(0, 40).map(x => cols.map(c => cell(x[c]))), Math.max(0, j.length - 40)); }
      return `<ul>${j.slice(0, 40).map(x => `<li>${inl(cell(x))}</li>`).join("")}</ul>`;
    }
    if (j && typeof j === "object") {
      const flat = Object.entries(j).filter(([, v]) => v === null || typeof v !== "object"), nested = Object.entries(j).filter(([, v]) => v && typeof v === "object");
      return `${flat.length ? `<dl class="ss-dl">${flat.map(([k, v]) => `<dt>${esc(label(k))}</dt><dd>${typeof v === "string" && v.length > 80 ? mdHtml(v) : inl(cell(v))}</dd>`).join("")}</dl>` : ""}${nested.map(([k, v]) => depth > 2 ? `<p><b>${esc(label(k))}</b>: ${inl(cell(v))}</p>` : `<h5>${esc(label(k))}</h5>${jsonHtml(v, depth + 1)}`).join("")}`;
    }
    return inl(cell(j));
  }
  const ssText = r => { if (r.json && typeof r.json === "object") return jsonHtml(r.json); const t = String(r.text || "").trim(); try { if (/^[[{]/.test(t)) return jsonHtml(JSON.parse(t)); } catch { /* Markdown */ } return mdHtml(t); };
  async function ssPanel(box, symbol, name) {
    try {
      if (!ssKinds || Date.now() - ssAt > 10 * 60e3) { ssAt = Date.now(); const k = await (await fetch("/api/stockscans/kinds", { credentials: "same-origin" })).json(); ssKinds = k.kinds || []; ssOn = !!k.connected; }
    } catch { ssKinds = []; }
    if (!box.isConnected) return;
    if (!ssOn) { // not connected: a short invite at the top of the stock's details
      let hide = false; try { hide = localStorage.getItem("ss-teaser") === "hide"; } catch { /* private mode */ }
      if (hide) return;
      const t = document.createElement("section"); t.className = "si-sec ss-teaser";
      t.innerHTML = `<span class="ss-tag">NEW</span><p><b>🔬 StockScans research for ${esc(symbol)}</b>: concall summary, shareholding, insider and bulk deals, 400+ ratios, in one tap. A free StockScans account works.</p><button type="button" class="primary" data-ss-connect>Connect StockScans</button><button type="button" class="ss-x" data-ss-nothanks aria-label="Not now">✕</button>`;
      box.prepend(t);
      t.addEventListener("click", async e => {
        if (e.target.closest("[data-ss-nothanks]")) { try { localStorage.setItem("ss-teaser", "hide"); } catch { /* private mode */ } t.remove(); return; }
        const b = e.target.closest("[data-ss-connect]"); if (!b) return;
        b.disabled = true; b.textContent = "Waiting for StockScans…";
        if (await window.ssConnect?.()) { ssKinds = null; t.remove(); ssPanel(box, symbol, name); } else { b.disabled = false; b.textContent = "Connect StockScans"; }
      });
      return;
    }
    if (!ssKinds.length) return;
    const sec = document.createElement("section"); sec.className = "si-sec ss-sec ss-hero";
    const prev = ssOut.get(symbol);
    sec.innerHTML = `<h3>🔬 StockScans research <span class="hint">from your StockScans account · tap one</span></h3><div class="ss-kinds">${ssKinds.map(k => `<button type="button" class="ghost ss-k${prev?.kind === k.kind ? " on" : ""}" data-ss-kind="${esc(k.kind)}">${esc(k.label)}</button>`).join("")}</div><div class="ss-out">${prev ? `<div class="ss-text">${ssText(prev)}</div><p class="hint">From StockScans (${esc(prev.tool)})${prev.cached ? " · saved earlier today" : ""}</p>` : ""}</div>`;
    box.prepend(sec); // up front: the first thing under the stock's price
    if (window.__ssFocusSheet === symbol) { window.__ssFocusSheet = null; sec.scrollIntoView({ block: "center", behavior: "smooth" }); sec.classList.add("ss-flash"); }
    sec.addEventListener("click", async e => {
      const b = e.target.closest("[data-ss-kind]"); if (!b) return;
      sec.querySelectorAll(".ss-k").forEach(x => x.classList.toggle("on", x === b));
      const out = sec.querySelector(".ss-out"); out.innerHTML = `<p class="hint">Asking StockScans for ${esc(b.textContent)}…</p>`;
      try {
        const r = await fetch("/api/stockscans/lookup", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: b.dataset.ssKind, symbol, company: name || "" }) });
        const d = await r.json(); if (!r.ok) throw new Error(d.message || `HTTP ${r.status}`);
        ssOut.set(symbol, d); // the box may have been redrawn (news still loading) while StockScans answered: write into the one on screen
        const cur = (out.isConnected ? out : document.querySelector("#vsInfo .ss-sec .ss-out")) || out;
        cur.innerHTML = `<div class="ss-text">${ssText(d)}</div><p class="hint">From StockScans (${esc(d.tool)})${d.cached ? " · saved earlier today" : ""}</p>`;
        cur.closest(".ss-sec")?.querySelectorAll(".ss-k").forEach(x => x.classList.toggle("on", x.dataset.ssKind === d.kind));
      } catch (err) { const cur = (out.isConnected ? out : document.querySelector("#vsInfo .ss-sec .ss-out")) || out; cur.innerHTML = `<p class="ss-err">StockScans couldn't answer ${esc(b.textContent)} for ${esc(symbol)}${/log in/i.test(err.message) ? ": connect it again under Connect brokers" : ""}.<small>${esc(String(err.message).replace(/For further information visit \S+/i, "").slice(0, 220))}</small></p>`; }
    });
  }
  window.loadStockInfo = load;
})();
