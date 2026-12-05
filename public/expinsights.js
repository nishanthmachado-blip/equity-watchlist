// Expenses → Insights tab (loaded on demand by expenses.js): this month against last month / your usual / last
// year, where the extra money went, the last 12 months by category, this month's pace, top items and biggest spends.
// Reads GET /api/expenses/insights. Charts are plain SVG drawn at the box's real width (redrawn on resize).
(() => {
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const fin = v => Number.isFinite(v);
  const inr = v => (fin(v) ? `₹${Math.round(v).toLocaleString("en-IN")}` : "—");
  const kfmt = v => { const a = Math.abs(v); return a >= 1e7 ? `₹${+(v / 1e7).toFixed(1)}Cr` : a >= 1e5 ? `₹${+(v / 1e5).toFixed(1)}L` : a >= 1e3 ? `₹${+(v / 1e3).toFixed(a >= 1e4 ? 0 : 1)}k` : `₹${Math.round(v)}`; };
  const signed = v => `${v > 0 ? "+" : v < 0 ? "−" : ""}${inr(Math.abs(v))}`;
  const chg = (v, { pct = null, flat = 1 } = {}) => (!fin(v) ? "" : Math.abs(v) < flat ? '<span class="xi-same">same</span>' : `<span class="${v > 0 ? "xi-up" : "xi-dn"}">${v > 0 ? "▲" : "▼"} ${signed(v)}${fin(pct) ? ` (${pct >= 100 && v > 0 ? `${+(1 + pct / 100).toFixed(1)}×` : `${v > 0 ? "+" : "−"}${Math.abs(Math.round(pct))}%`})` : ""}</span>`);
  const day = d => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
  const api = async u => { const r = await fetch(u, { credentials: "same-origin" }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.message || `HTTP ${r.status}`); return j; };
  const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
  const colorOf = (r, key) => { const i = r.series.indexOf(key); return key === "Other" || i < 0 ? "var(--xi-other)" : `var(--xi-${i + 1})`; };
  const niceMax = v => { if (!(v > 0)) return 1000; const p = 10 ** Math.floor(Math.log10(v)), n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; };
  const svgEl = (w, h, inner, label) => `<svg class="xi-svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">${inner}</svg>`;
  // rounded top corners only: the end of the bar away from the baseline
  const topBar = (x, y, w, h, r = 4) => { r = Math.min(r, w / 2, h); return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`; };

  let R = null, box = null, onMonth = null, ro = null;

  // ---------------------------------------------------------------- the 12-month stacked columns
  function drawMonths(el) {
    const r = R, W = Math.max(280, el.clientWidth), H = W < 520 ? 220 : 260, L = 46, Rm = 8, T = 22, B = 26, ph = H - T - B, pw = W - L - Rm;
    const max = niceMax(Math.max(...r.trend.map(t => t.spent), r.totals.avg12 || 0)), band = pw / r.trend.length, bw = Math.max(8, Math.min(46, band * 0.62));
    const y = v => T + ph - (v / max) * ph, gap = 2;
    let g = "";
    for (let i = 0; i <= 4; i++) { const v = max * i / 4, yy = y(v); g += `<line x1="${L}" x2="${W - Rm}" y1="${yy}" y2="${yy}" class="xi-grid"/><text x="${L - 6}" y="${yy + 4}" class="xi-ax" text-anchor="end">${i ? kfmt(v) : "₹0"}</text>`; }
    const peak = r.trend.reduce((a, t, i) => (t.spent > (r.trend[a]?.spent || 0) ? i : a), 0);
    r.trend.forEach((t, i) => {
      const cx = L + band * i + band / 2, x = cx - bw / 2;
      g += `<text x="${cx}" y="${H - 8}" class="xi-ax${t.month === r.month ? " xi-cur" : ""}" text-anchor="middle">${esc(W < 420 ? t.label.slice(0, 1) : t.label)}</text>`;
      if (!t.has) { g += `<text x="${cx}" y="${T + ph - 4}" class="xi-ax" text-anchor="middle">–</text>`; return; }
      let base = 0; const segs = r.series.map(k => [k, t.by[k] || 0]).filter(([, v]) => v > 0), top = segs.length - 1;
      g += `<g class="xi-col${t.partial ? " xi-partial" : ""}" data-i="${i}">`;
      segs.forEach(([k, v], j) => {
        const y0 = y(base), y1 = y(base + v), h = Math.max(0, y0 - y1 - (j < top ? gap : 0)); base += v; if (h <= 0) return;
        g += j === top ? `<path d="${topBar(x, y1, bw, Math.max(h, 1))}" style="fill:${colorOf(r, k)}"/>` : `<rect x="${x}" y="${y1 + gap}" width="${bw}" height="${h}" style="fill:${colorOf(r, k)}"/>`;
      });
      g += "</g>";
      if (i === peak || t.month === r.month) g += `<text x="${cx}" y="${y(t.spent) - 6}" class="xi-val" text-anchor="middle">${kfmt(t.spent)}${t.partial ? "…" : ""}</text>`;
    });
    if (r.totals.avg12) { const ya = y(r.totals.avg12); g += `<line x1="${L}" x2="${W - Rm}" y1="${ya}" y2="${ya}" class="xi-avg"/><text x="${L + 4}" y="${ya - 5}" class="xi-ax xi-avgl">usual ${kfmt(r.totals.avg12)}</text>`; }
    // hit areas: the whole column, bigger than the bar
    r.trend.forEach((t, i) => { g += `<rect class="xi-hit" x="${L + band * i}" y="${T}" width="${band}" height="${ph + B - 4}" data-i="${i}"/>`; });
    el.innerHTML = svgEl(W, H, g, `Daily spends per month, last 12 months, stacked by category`) + '<div class="xi-tip" hidden></div>';
    const tip = el.querySelector(".xi-tip");
    const show = i => {
      const t = r.trend[i]; el.querySelectorAll(".xi-col").forEach(c => c.classList.toggle("xi-dim", c.dataset.i !== String(i)));
      const rows = r.series.map(k => [k, t.by[k] || 0]).filter(([, v]) => v > 0).reverse();
      tip.innerHTML = `<b>${esc(new Date(`${t.month}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" }))}${t.partial ? " · so far" : ""}</b>${t.has ? `<div class="xi-tt">${inr(t.spent)} <small>${t.count} spends</small></div>${rows.map(([k, v]) => `<div class="xi-tr"><i style="background:${colorOf(r, k)}"></i><span>${esc(k)}</span><em>${inr(v)}</em></div>`).join("")}${onMonth && t.month !== r.month ? '<div class="xi-tnote">Tap to open this month</div>' : ""}` : "<div>No spends logged</div>"}`;
      tip.hidden = false; const cx = L + band * i + band / 2, tw = tip.offsetWidth, side = cx > W / 2 ? cx - band / 2 - tw - 4 : cx + band / 2 + 4; tip.style.left = `${Math.max(0, Math.min(W - tw, side))}px`; tip.style.top = `${T}px`;
    };
    const hide = () => { tip.hidden = true; el.querySelectorAll(".xi-col").forEach(c => c.classList.remove("xi-dim")); };
    el.querySelectorAll(".xi-hit").forEach(h => {
      h.addEventListener("pointerenter", () => show(+h.dataset.i)); h.addEventListener("pointerleave", hide);
      h.addEventListener("click", () => { const t = r.trend[+h.dataset.i]; if (onMonth && t.has && t.month !== r.month) onMonth(t.month); else show(+h.dataset.i); });
    });
  }

  // ---------------------------------------------------------------- pace: running total, this month vs the comparison
  function drawPace(el) {
    const r = R, W = Math.max(280, el.clientWidth), H = W < 520 ? 200 : 230, L = 46, Rm = W < 520 ? 52 : 70, T = 14, B = 26, ph = H - T - B, pw = W - L - Rm;
    const now = r.pace.now, then = r.pace.then || [], n = r.days, max = niceMax(Math.max(...now.filter(fin), ...then, 1));
    const x = d => L + (n > 1 ? (d / (n - 1)) * pw : 0), y = v => T + ph - (v / max) * ph;
    let g = "";
    for (let i = 0; i <= 4; i++) { const v = max * i / 4; g += `<line x1="${L}" x2="${L + pw}" y1="${y(v)}" y2="${y(v)}" class="xi-grid"/><text x="${L - 6}" y="${y(v) + 4}" class="xi-ax" text-anchor="end">${i ? kfmt(v) : "₹0"}</text>`; }
    [1, 8, 15, 22, n].forEach(d => { g += `<text x="${x(d - 1)}" y="${H - 8}" class="xi-ax" text-anchor="middle">${d}</text>`; });
    const path = arr => arr.map((v, i) => (fin(v) ? `${i && fin(arr[i - 1]) ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}` : "")).join("");
    const lastNow = now.reduce((a, v, i) => (fin(v) ? i : a), -1);
    if (then.length) { g += `<path d="${path(then)}" class="xi-line xi-then"/><text x="${x(n - 1) + 6}" y="${y(then[n - 1]) + 4}" class="xi-end">${esc(r.compare.short)} ${kfmt(then[n - 1])}</text>`; }
    if (lastNow >= 0) { g += `<path d="${path(now)}" class="xi-line xi-now"/><circle cx="${x(lastNow)}" cy="${y(now[lastNow])}" r="4" class="xi-dot"/>`;
      const ly = Math.min(T + ph - 8, then.length && lastNow === n - 1 && Math.abs(y(now[lastNow]) - y(then[n - 1])) < 14 ? y(now[lastNow]) + (now[lastNow] > then[n - 1] ? -10 : 18) : y(now[lastNow]) + 4);
      g += `<text x="${x(lastNow) + 8}" y="${ly}" class="xi-end xi-endnow">${lastNow === n - 1 ? "" : "now "}${kfmt(now[lastNow])}</text>`; }
    g += `<line class="xi-cross" x1="0" x2="0" y1="${T}" y2="${T + ph}" hidden/><rect class="xi-hitp" x="${L}" y="${T}" width="${pw}" height="${ph}"/>`;
    el.innerHTML = svgEl(W, H, g, `Running total of spends by day of the month, this month against ${r.compare.label}`) + '<div class="xi-tip" hidden></div>';
    const tip = el.querySelector(".xi-tip"), cross = el.querySelector(".xi-cross"), hit = el.querySelector(".xi-hitp");
    const at = ev => { const b = hit.getBoundingClientRect(); return Math.max(0, Math.min(n - 1, Math.round((ev.clientX - b.left) / b.width * (n - 1)))); };
    const show = ev => {
      const i = at(ev), a = now[i], b = then[i]; cross.removeAttribute("hidden"); cross.setAttribute("x1", x(i)); cross.setAttribute("x2", x(i));
      tip.innerHTML = `<b>By the ${i + 1}${["th", "st", "nd", "rd"][(i + 1) % 10 > 3 || [11, 12, 13].includes((i + 1) % 100) ? 0 : (i + 1) % 10]}</b><div class="xi-tr"><i class="xi-kn"></i><span>${esc(r.label.split(" ")[0])}</span><em>${fin(a) ? inr(a) : "—"}</em></div>${then.length ? `<div class="xi-tr"><i class="xi-kt"></i><span>${esc(r.compare.short)}</span><em>${inr(b)}</em></div>${fin(a) ? `<div class="xi-tnote">${chg(a - b)}</div>` : ""}` : ""}`;
      tip.hidden = false; const tw = tip.offsetWidth, px = x(i); tip.style.left = `${px + 12 + tw > W ? px - tw - 12 : px + 12}px`; tip.style.top = `${T}px`;
    };
    hit.addEventListener("pointermove", show); hit.addEventListener("pointerdown", show);
    hit.addEventListener("pointerleave", () => { tip.hidden = true; cross.setAttribute("hidden", ""); });
  }

  // ---------------------------------------------------------------- small bars for one category's 12 months
  const spark = (vals, color) => {
    const w = 96, h = 26, n = vals.length, bw = w / n - 2, max = Math.max(1, ...vals.filter(fin));
    return `<svg class="xi-spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${vals.map((v, i) => { const x = i * (w / n) + 1; if (!fin(v)) return `<rect x="${x}" y="${h - 1}" width="${bw}" height="1" class="xi-sgap"/>`; const bh = Math.max(v > 0 ? 2 : 1, v / max * (h - 2)); return `<rect x="${x}" y="${h - bh}" width="${bw}" height="${bh}" rx="1.5" style="fill:${i === n - 1 ? color : "var(--xi-other)"}${i === n - 1 ? "" : ";opacity:.6"}"/>`; }).join("")}</svg>`;
  };

  // ---------------------------------------------------------------- page
  function paint() {
    const r = R, t = r.totals, cmpName = r.compare.key === "avg3" ? "your usual" : r.compare.short;
    const opts = [["prev", "Last month"], ["avg3", "My usual (3-month average)"], ["lastyear", "Same month last year"]];
    const sel = `<label class="xi-vs"><span>Compare with</span><select class="ui-input" data-xi-vs>${opts.map(([k, l]) => `<option value="${k}"${r.compare.key === k ? " selected" : ""}>${l}</option>`).join("")}<optgroup label="A month">${r.options.map(o => `<option value="${o.month}"${r.compare.key === o.month ? " selected" : ""}>${esc(o.label)}</option>`).join("")}</optgroup></select></label>`;
    const head = `<div class="xi-bar">${sel}<span class="hint">${r.compare.has ? `${r.inProgress ? `1–${r.upTo} ${esc(r.label.split(" ")[0])} against the same days of ` : "Against "}${esc(r.compare.label)}` : `No spends logged in ${esc(r.compare.label)} to compare with`}. Daily spends only: rent, EMIs and SIPs are on the Month tab.</span></div>`;
    if (!t.count && !r.trend.some(x => x.has)) { box.innerHTML = `${head}<p class="nw-empty-row">No spends logged yet. Add them on the Month tab (or ⬆ Import a file) and the charts fill in here.</p>`; return; }
    const top = r.categories[0];
    const tiles = [
      [r.inProgress ? `Spent so far (${r.upTo} day${r.upTo === 1 ? "" : "s"})` : "Spent this month", inr(t.spent), r.compare.has ? `${chg(t.diff, { pct: t.pct })} vs ${esc(cmpName)}` : `${t.count} spends`],
      [r.inProgress ? "Month on track for" : "Per day", r.inProgress ? (t.projected ? inr(t.projected) : "—") : inr(t.perDay), r.inProgress ? (t.projected ? `${esc(cmpName)}: ${inr(t.thenFull)}` : "after a week of spends") : `${t.count} spends · ${inr(t.spent / Math.max(1, t.count))} each`],
      ["Biggest category", top ? `${top.icon} ${esc(top.key)}` : "—", top ? `${inr(top.now)} · ${top.share}% of spends` : ""],
      ["Needs · wants", t.spent ? `${Math.round(t.needs / t.spent * 100)}% · ${Math.round(t.wants / t.spent * 100)}%` : "—", `${inr(t.needs)} · ${inr(t.wants)}`],
      ["12-month usual", t.avg12 ? inr(t.avg12) : "—", t.pastMonths ? `average of ${t.pastMonths} month${t.pastMonths === 1 ? "" : "s"} before` : "needs earlier months"]
    ];
    const NOTE_ICON = { up: '<span class="xi-up">▲</span>', down: '<span class="xi-dn">▼</span>', info: '<span class="xi-same">•</span>' };
    const notes = r.notes.length ? `<section class="report-card xi-notes"><h3>What changed</h3><ul>${r.notes.map(n => `<li>${NOTE_ICON[n.tone] || ""}<span>${esc(n.text)}</span></li>`).join("")}</ul></section>` : "";

    // more / less, as a diverging bar from zero
    const moved = [...r.more.slice(0, 8), ...r.less.slice(0, 5)], span = Math.max(1, ...moved.map(c => Math.abs(c.diff)));
    const drv = c => c.drivers.slice(0, 2).map(dv => `${esc(dv.name)} ${dv.then <= 0 && dv.diff > 0 ? `${inr(dv.now)} (new)` : dv.now <= 0 ? `${signed(dv.diff)} (none)` : `${signed(dv.diff)}${dv.nowCount !== Math.round(dv.thenCount) ? ` · ${dv.nowCount}× vs ${dv.thenCount}×` : ""}`}`).join(" · ");
    const moveRow = c => `<li><span class="xi-mk">${c.icon} ${esc(c.key)}<small>${inr(c.now)} vs ${inr(c.then)}${c.nowCount !== Math.round(c.thenCount) ? ` · ${c.nowCount} vs ${c.thenCount} spends` : ""}</small></span>
      <span class="xi-div" aria-hidden="true"><i class="${c.diff > 0 ? "xi-bmore" : "xi-bless"}" style="width:${Math.max(2, Math.abs(c.diff) / span * 50)}%"></i></span>
      <span class="xi-mv">${c.isNew ? `<span class="xi-up">▲ ${signed(c.diff)} · new</span>` : chg(c.diff, { pct: c.pct })}</span>${c.drivers.length ? `<small class="xi-drv">${drv(c)}</small>` : ""}</li>`;
    const moves = r.compare.has && moved.length ? `<section class="report-card"><div class="nw-head"><h3>Where you spent more, and less</h3><span class="hint">vs ${esc(r.compare.label)}</span></div>
      ${r.more.length ? `<h4 class="xi-h4">▲ More</h4><ul class="xi-moves">${r.more.slice(0, 8).map(moveRow).join("")}</ul>` : '<p class="hint">Nothing went up.</p>'}
      ${r.less.length ? `<h4 class="xi-h4">▼ Less</h4><ul class="xi-moves">${r.less.slice(0, 5).map(moveRow).join("")}</ul>` : ""}
      ${r.more.length + r.less.length > moved.length ? `<p class="hint">${r.more.length + r.less.length - moved.length} smaller changes not shown.</p>` : ""}</section>` : "";

    const legend = `<div class="xi-legend">${r.series.map(k => `<span><i style="background:${colorOf(r, k)}"></i>${esc(k)}</span>`).join("")}<span><i class="xi-kavg"></i>12-month usual</span></div>`;
    const months = `<section class="report-card"><div class="nw-head"><h3>Month by month</h3><span class="hint">daily spends by category · ${onMonth ? "tap a month to open it" : "hover for the split"}</span></div>${legend}<div class="xi-chart" data-chart="months"></div></section>`;
    const pace = t.count || r.pace.then ? `<section class="report-card"><div class="nw-head"><h3>${r.inProgress ? "This month's pace" : "How the month went"}</h3><span class="hint">running total by day</span></div>
      <div class="xi-legend"><span><i class="xi-kn"></i>${esc(r.label)}</span>${r.pace.then ? `<span><i class="xi-kt"></i>${esc(r.compare.key === "avg3" ? "Your usual" : r.compare.label)}</span>` : ""}</div><div class="xi-chart" data-chart="pace"></div></section>` : "";

    const ev = r.everyCategory, every = ev.length ? `<section class="report-card"><div class="nw-head"><h3>Where the money goes: last 12 months</h3><span class="hint">most expensive first</span></div><div class="table-wrap"><table class="xi-t xi-every"><thead><tr><th>Category</th><th>12 months</th><th class="num">Total</th><th class="num">Share</th><th class="num">Usual / month</th><th class="num">${esc(r.label.split(" ")[0])}${r.inProgress ? " so far" : ""}</th><th class="num">vs usual</th></tr></thead><tbody>
      ${ev.map((c, i) => `<tr${i >= 10 ? ' class="xi-more" hidden' : ""}><td>${c.icon} ${esc(c.key)} <small class="hint">${c.kind}</small></td><td title="${esc(c.perMonth.map((v, i) => `${r.trend[i].label} ${fin(v) ? inr(v) : "—"}`).join(" · "))}">${spark(c.perMonth, colorOf(r, r.series.includes(c.key) ? c.key : "Other"))}</td><td class="num"><b>${inr(c.total)}</b></td><td class="num">${c.share}%</td><td class="num">${inr(c.avg)}</td><td class="num">${inr(c.now)}</td><td class="num">${fin(c.vsAvg) && c.avg >= 100 ? chg(c.now - c.avg, { pct: c.vsAvg, flat: Math.max(50, c.avg * 0.05) }) : '<span class="hint">—</span>'}</td></tr>`).join("")}</tbody></table></div>${ev.length > 10 ? `<button type="button" class="ghost xi-all" data-xi-all>Show all ${ev.length} categories</button>` : ""}</section>` : "";

    const items = r.topItems.length ? `<section class="report-card"><h3>Top items ${r.inProgress ? "so far" : "this month"}</h3><div class="table-wrap"><table class="xi-t"><thead><tr><th>Item</th><th class="num">Times</th><th class="num">Spent</th>${r.compare.has ? `<th class="num">vs ${esc(cmpName)}</th>` : ""}</tr></thead><tbody>
      ${r.topItems.map(i => `<tr><td>${i.icon} ${esc(i.name)}</td><td class="num">${i.count}${r.compare.has && i.thenCount > 0 && Math.round(i.thenCount) !== i.count ? ` <small class="hint">(${i.thenCount})</small>` : ""}</td><td class="num"><b>${inr(i.amount)}</b></td>${r.compare.has ? `<td class="num">${i.then > 0 ? chg(i.amount - i.then, { flat: 50 }) : '<span class="xi-up">new</span>'}</td>` : ""}</tr>`).join("")}</tbody></table></div></section>` : "";
    const big = r.biggest.length ? `<section class="report-card"><h3>Biggest single spends</h3><ul class="xi-big">${r.biggest.map(b => `<li><span><b>${b.icon} ${esc(b.item)}</b><small>${day(b.date)}${b.mode ? ` · ${esc(b.mode)}` : ""} · ${esc(b.category)}</small></span><em>${inr(b.amount)}</em></li>`).join("")}</ul></section>` : "";

    box.innerHTML = `<div class="xi">${head}<div class="ex-tiles xi-tiles">${tiles.map(([k, v, s]) => `<div><span>${esc(k)}</span><strong>${v}</strong>${s ? `<small>${s}</small>` : ""}</div>`).join("")}</div>
      ${notes}<div class="ex-grid2 xi-g">${moves || ""}<div class="xi-stack">${pace}${big}</div></div>${months}${every}${items}</div>`;
    draw();
    box.querySelector("[data-xi-all]")?.addEventListener("click", e => { box.querySelectorAll("tr.xi-more").forEach(tr => { tr.hidden = false; }); e.target.remove(); });
    box.querySelector("[data-xi-vs]").addEventListener("change", e => { store.set("exp-vs", e.target.value); load(r.month, e.target.value); });
  }
  const draw = () => { const m = box?.querySelector('[data-chart="months"]'), p = box?.querySelector('[data-chart="pace"]'); if (m) drawMonths(m); if (p) drawPace(p); };

  async function load(month, vs = store.get("exp-vs") || "prev") {
    try { R = await api(`/api/expenses/insights?month=${encodeURIComponent(month)}&vs=${encodeURIComponent(vs)}`); paint(); }
    catch (e) { box.innerHTML = `<p class="hint">Could not load: ${esc(e.message)}</p>`; }
  }
  // el: where to draw; month: "YYYY-MM"; opts.onMonth(month): open another month (tap on a column)
  async function render(el, month, opts = {}) {
    box = el; onMonth = opts.onMonth || null;
    if (!ro && window.ResizeObserver) { let w = 0, tm = null; ro = new ResizeObserver(() => { const nw = box?.clientWidth || 0; if (nw && Math.abs(nw - w) > 8) { w = nw; clearTimeout(tm); tm = setTimeout(() => { if (R && box?.querySelector(".xi")) draw(); }, 120); } }); }
    if (ro) { ro.disconnect(); ro.observe(el); }
    await load(month);
  }
  window.expInsights = { render };
})();
