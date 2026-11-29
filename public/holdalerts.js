// Alerts → 🎯 Holding alerts: "tell me when anything in my Dhan account is up 10% / 20% or down 5%". Rules are per
// login and pick any of your synced accounts. Loaded on demand from features.js the first time Alerts opens.
(() => {
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const api = async (u, body) => { const r = await fetch(u, body === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.message || `HTTP ${r.status}`); return j; };
  const pct = v => (v === null || v === undefined ? "–" : `${v > 0 ? "+" : ""}${v}%`);
  const cls = v => (v > 0 ? "pl-up" : v < 0 ? "pl-down" : "");
  const inr = v => `₹${Math.abs(Math.round(v || 0)).toLocaleString("en-IN")}`;
  const ago = t => { if (!t) return "never"; const m = Math.round((Date.now() - Date.parse(t)) / 60000); return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`; };
  const BROKER = { dhan: "Dhan", zerodha: "Zerodha", angel: "Angel One", groww: "Groww", indmoney: "INDmoney" };
  let d = null, open = new Set();

  const accName = (id) => { const a = d.accounts.find(x => x.id === id); return a ? `${a.label}${a.owner && !a.label.includes(a.owner) ? ` · ${a.owner}` : ""}` : id; };
  const scope = r => (r.accounts === "all" ? "All accounts" : r.accounts.map(accName).join(", "));
  const nextTxt = x => [x.nextUp !== null && x.nextUp !== undefined ? `+${x.nextUp}%` : "", x.nextDown !== null && x.nextDown !== undefined ? `−${x.nextDown}%` : ""].filter(Boolean).join(" / ") || "all levels reached";

  function statusTable(rows) {
    if (!rows?.length) return '<p class="hint">No holdings in these accounts yet. Sync them under Settings → Connect brokers.</p>';
    return `<div class="table-wrap"><table class="ha-t"><thead><tr><th>Stock</th><th>Account</th><th>Qty</th><th>Avg</th><th>Now</th><th>Profit</th><th>Next alert</th></tr></thead><tbody>${rows.map(x => `<tr>
      <td data-label="Stock"><b>${esc(x.symbol)}</b></td><td data-label="Account">${esc(x.accountLabel)}</td><td data-label="Qty">${x.qty}</td><td data-label="Avg">₹${(+x.avg).toLocaleString("en-IN")}</td>
      <td data-label="Now">${x.price ? `₹${(+x.price).toLocaleString("en-IN")}${x.dayPct !== null && x.dayPct !== undefined ? ` <small class="${cls(x.dayPct)}">${pct(x.dayPct)} today</small>` : ""}` : "–"}</td>
      <td data-label="Profit" class="${cls(x.pnlPct)}"><b>${pct(x.pnlPct)}</b>${x.pnl !== undefined ? ` <small>${x.pnl >= 0 ? "+" : "−"}${inr(x.pnl)}</small>` : ""}${x.firedGain ? ` <span class="chip" title="Reached (alerted, or already past when the rule was saved)">✓ +${x.firedGain}%</span>` : ""}${x.firedLoss ? ` <span class="chip" title="Reached (alerted, or already past when the rule was saved)">✓ −${x.firedLoss}%</span>` : ""}</td>
      <td data-label="Next alert">${x.price ? esc(nextTxt(x)) : '<small class="hint">no price yet</small>'}</td></tr>`).join("")}</tbody></table></div>`;
  }

  async function render(fresh = null) {
    const body = $("#haBody"); if (!body) return;
    try { d = fresh || await api("/api/holdalerts"); } catch (e) { body.innerHTML = `<p class="avoid">${esc(e.message)}</p>`; return; }
    const on = d.rules.filter(r => r.active).length;
    $("#haSum").textContent = d.rules.length ? `${on} on · checked ${ago(d.lastCheck)}${d.marketOpen ? " · market open" : ""}` : "profit / loss on what you hold, per account";
    const auto = d.accounts.filter(a => a.autoRefresh);
    body.innerHTML = `<p class="hint">Get an alert (in the app and on Telegram) when a stock you hold in a chosen account is up or down a set % from <b>your average buy price</b> in that account. Each level alerts once per holding; buying more (a new average) starts again, and a level alerts again if the stock falls back ${d.defaults.rearmPts} points below it and returns.</p>
      ${!d.accounts.length ? '<p class="bk-act warn">No broker accounts synced yet: connect Dhan (or another broker) under Settings → Connect brokers first.</p>' : ""}
      <div class="cm-acts"><button type="button" class="primary" data-ha-new>+ New holding alert</button>${d.rules.length ? '<button type="button" class="ghost" data-ha-refresh>🔄 Refresh holdings & check now</button>' : ""}</div>
      ${d.rules.map(r => {
        const st = d.status.find(x => x.id === r.id), rows = st?.rows || [], hit = rows.filter(x => x.firedGain || x.firedLoss).length;
        return `<div class="ha-rule${r.active ? "" : " off"}" data-ha="${r.id}">
          <div class="ha-head"><label class="ha-tog" title="On / off"><input type="checkbox" data-ha-tog${r.active ? " checked" : ""}> <b>${esc(r.name)}</b></label>
            <span class="ha-sum">${esc(r.summary)} · <span class="hint">${esc(scope(r))}${r.only?.length ? ` · only ${esc(r.only.join(", "))}` : ""}${r.skip?.length ? ` · not ${esc(r.skip.join(", "))}` : ""}</span></span>
            <span class="ha-acts"><button type="button" class="ghost dk-mini" data-ha-edit>Edit</button><button type="button" class="ghost dk-mini danger" data-ha-del>Delete</button></span></div>
          <details${open.has(r.id) ? " open" : ""} data-ha-rows><summary>${rows.length} holding${rows.length === 1 ? "" : "s"} watched${hit ? ` · ${hit} past a level` : ""}</summary>${statusTable(rows)}</details></div>`;
      }).join("")}
      ${auto.length ? `<label class="ui-opt ha-auto"><input type="checkbox" data-ha-auto${d.autoSync ? " checked" : ""}><span><b>Refresh holdings every 15 minutes while the market is open</b><small>${auto.map(a => `${esc(a.label)}: ${a.sync ? (a.sync.ok ? `synced ${ago(a.sync.at)}` : `⚠️ ${esc(a.sync.error)}`) : `synced ${ago(a.syncedAt)}`}`).join(" · ")}. Picks up today's buys and new average prices. Zerodha holdings update when you sync them (its login lasts a day).</small></span></label>` : ""}`;
  }

  async function editor(rule = null) {
    const r = rule || { ...d.defaults, name: "", accounts: d.accounts.length === 1 ? [d.accounts[0].id] : (d.accounts.find(a => a.broker === "dhan") ? [d.accounts.find(a => a.broker === "dhan").id] : "all") };
    const sel = id => r.accounts === "all" ? false : r.accounts.includes(id);
    const out = await window.ui.dialog({
      title: rule ? "Edit holding alert" : "New holding alert", icon: "🎯", okText: rule ? "Save" : "Create alert", wide: true,
      bodyHtml: `<div class="ha-form">
        <label class="ui-field"><span>Name</span><input class="ui-input" name="name" maxlength="60" value="${esc(r.name)}" placeholder="e.g. Dhan swing targets"></label>
        <fieldset class="ha-accs"><legend>Accounts to watch</legend>
          <label class="ui-opt"><input type="checkbox" name="all"${r.accounts === "all" ? " checked" : ""}><span><b>All my accounts</b><small>Every broker account synced in this login, including ones you add later.</small></span></label>
          ${d.accounts.map(a => `<label class="ui-opt"><input type="checkbox" name="acc" value="${esc(a.id)}"${sel(a.id) ? " checked" : ""}><span><b>${esc(a.label)}</b><small>${esc(BROKER[a.broker] || a.broker)}${a.owner ? ` · ${esc(a.owner)}` : ""} · ${a.holdings} holding${a.holdings === 1 ? "" : "s"}</small></span></label>`).join("")}
        </fieldset>
        <div class="nw-form">
          <label class="ui-field"><span>Alert when up (% from your average)</span><input class="ui-input" name="gain" value="${esc((r.gainLevels || []).join(", "))}" placeholder="10, 20, 30" inputmode="decimal"></label>
          <label class="ui-field"><span>Alert when down (%)</span><input class="ui-input" name="loss" value="${esc((r.lossLevels || []).join(", "))}" placeholder="e.g. 5, 8 (blank for none)" inputmode="decimal"></label>
          <label class="ui-field"><span>Also when it moves ±% in a day</span><input class="ui-input" name="day" value="${esc(r.dayMove ?? "")}" placeholder="blank for none" inputmode="decimal"></label>
          <label class="ui-field"><span>Alert again after falling back (points)</span><input class="ui-input" name="rearm" value="${esc(r.rearmPts ?? 3)}" inputmode="decimal"></label>
        </div>
        <details${r.only?.length || r.skip?.length ? " open" : ""}><summary>Only some stocks</summary><div class="nw-form">
          <label class="ui-field"><span>Only these (NSE symbols)</span><input class="ui-input" name="only" value="${esc((r.only || []).join(", "))}" placeholder="blank = every holding" autocapitalize="characters"></label>
          <label class="ui-field"><span>Never these</span><input class="ui-input" name="skip" value="${esc((r.skip || []).join(", "))}" placeholder="e.g. long-term holds" autocapitalize="characters"></label></div></details>
        <p class="ui-hint">Levels already passed when you save are not alerted; the next one is. Alerts reach Telegram when it is connected (Alerts → 📱 Phone alerts).</p></div>`,
      onOpen: box => {
        const all = box.querySelector("[name=all]"), accs = [...box.querySelectorAll("[name=acc]")];
        const sync = () => accs.forEach(c => { c.disabled = all.checked; c.closest(".ui-opt").classList.toggle("ha-dim", all.checked); });
        all.onchange = sync; accs.forEach(c => (c.onchange = () => { if (c.checked) all.checked = false; sync(); })); sync();
      },
      collect: async box => {
        const v = n => box.querySelector(`[name=${n}]`).value;
        const accounts = box.querySelector("[name=all]").checked ? "all" : [...box.querySelectorAll("[name=acc]:checked")].map(c => c.value);
        if (accounts !== "all" && !accounts.length) throw new Error("Pick at least one account (or All my accounts).");
        return api("/api/holdalerts/save", { id: rule?.id, name: v("name") || (accounts === "all" ? "All accounts" : accounts.map(accName).join(" + ")), accounts, gainLevels: v("gain"), lossLevels: v("loss"), dayMove: v("day"), rearmPts: v("rearm"), only: v("only"), skip: v("skip") });
      }
    });
    if (out) { open.add(out.rules.at(-1)?.id); render(out); window.toast?.(rule ? "Holding alert saved." : "Holding alert on. You'll be told when a level is reached.", { kind: "ok" }); }
  }

  document.addEventListener("click", async e => {
    const box = e.target.closest("#haBody"); if (!box) return;
    const b = e.target.closest("button"), row = e.target.closest("[data-ha]"), rule = row && d.rules.find(r => r.id === row.dataset.ha);
    if (b?.matches("[data-ha-new]")) return editor();
    if (b?.matches("[data-ha-edit]") && rule) return editor(rule);
    if (b?.matches("[data-ha-del]") && rule) { if (await window.ui.confirm({ title: `Delete "${rule.name}"?`, message: "No more alerts from this rule.", okText: "Delete", danger: true })) render(await api("/api/holdalerts/delete", { id: rule.id })); return; }
    if (b?.matches("[data-ha-refresh]")) { b.disabled = true; b.textContent = "Refreshing…"; try { const r = await api("/api/holdalerts/refresh", {}); render(r); const bad = (r.synced || []).filter(x => !x.ok); window.toast?.(`${r.fired ? `${r.fired} new alert${r.fired === 1 ? "" : "s"}.` : "Checked: nothing new."}${bad.length ? ` Couldn't refresh ${bad.length} account${bad.length === 1 ? "" : "s"}.` : ""}`, { kind: bad.length ? "warn" : "ok" }); } catch (err) { window.toast?.(esc(err.message), { kind: "bad" }); b.disabled = false; } }
  });
  document.addEventListener("change", async e => {
    if (!e.target.closest("#haBody")) return;
    const row = e.target.closest("[data-ha]");
    if (e.target.matches("[data-ha-tog]") && row) render(await api("/api/holdalerts/toggle", { id: row.dataset.ha, active: e.target.checked }));
    if (e.target.matches("[data-ha-auto]")) render(await api("/api/holdalerts/settings", { autoSync: e.target.checked }));
  });
  document.addEventListener("toggle", e => { const r = e.target.closest?.("[data-ha]"); if (r && e.target.matches("[data-ha-rows]")) (e.target.open ? open.add(r.dataset.ha) : open.delete(r.dataset.ha)); }, true);

  window.holdAlerts = { render, editor };
})();
