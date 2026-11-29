// Mutual funds → "📧 Auto-import from e-mail": the app looks at your mailbox (read-only) for CAS statements from
// CAMS / KFintech / MF Central and imports them as they arrive. Loaded on demand from mf.js.
(() => {
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const api = async (u, body) => { const r = await fetch(u, body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.message || `HTTP ${r.status}`); return j; };
  const ago = t => { if (!t) return "never"; const m = Math.round((Date.now() - Date.parse(t)) / 60000); return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };
  const person = (p = {}, i) => `<div class="cm-person" data-p="${i}"><label class="ui-field"><span>Name</span><input class="ui-input" name="pname" value="${esc(p.name || (i === 0 ? "Me" : ""))}" placeholder="${i === 0 ? "Me" : "e.g. Priya"}" autocomplete="off"></label>
    <label class="ui-field"><span>CAS password</span><input class="ui-input" name="ppw" type="password" autocomplete="off" placeholder="${p.hasPassword ? `${esc(p.hint)} (unchanged)` : "PAN in capitals, or the one you chose"}"></label>
    ${i ? '<button type="button" class="ghost dk-mini" data-rm aria-label="Remove this person">✕</button>' : ""}</div>`;
  const logHtml = s => (s.log || []).length ? `<details class="cm-log"><summary>Recent checks</summary><ul>${s.log.map(l => `<li class="${l.ok ? "pl-up" : ""}"><b>${esc(l.date || String(l.at || "").slice(0, 10))}</b> ${l.subject ? `${esc(l.subject)} · ` : ""}${esc(l.result)}</li>`).join("")}</ul></details>` : "";
  const statusHtml = s => !s.user ? "" : `<p class="ui-hint">📬 <b>${esc(s.user)}</b> · ${s.on ? "on" : "paused"} · last checked ${ago(s.lastRun)}${s.watchUntil && Date.parse(s.watchUntil) > Date.now() ? " · checking every 10 minutes while you wait for a statement" : " · every 6 hours"}${s.lastError ? `<br><span class="pl-down">⚠️ ${esc(s.lastError)}</span>` : ""}</p>`;

  window.casMailDialog = async (onDone) => {
    let s = await api("/api/mf/mail"); let people = s.people.length ? s.people : [{ name: "Me" }];
    const draw = box => {
      box.querySelector("[data-people]").innerHTML = people.map(person).join("");
      box.querySelector("[data-status]").innerHTML = statusHtml(s) + logHtml(s);
    };
    const read = box => { people = [...box.querySelectorAll(".cm-person")].map((el, i) => ({ ...people[i], name: el.querySelector("[name=pname]").value.trim(), password: el.querySelector("[name=ppw]").value.trim() })); };
    const out = await window.ui.dialog({
      title: "Auto-import CAS from e-mail", icon: "📧", okText: s.user ? "Save and check now" : "Connect and check now", wide: true,
      bodyHtml: `<div class="cm">
        <ol class="cm-steps">
          <li><b>Ask for a CAS to this mailbox.</b> <a href="https://app.mfcentral.com/" target="_blank" rel="noopener">MF Central</a> (sign in with PAN + OTP → Statements → CAS, e-mail it) or <a href="https://www.camsonline.com/Investors/Statements/Consolidated-Account-Statement" target="_blank" rel="noopener">CAMS: CAS – CAMS + KFintech</a> (choose a password). It covers every fund under the PAN.</li>
          <li><b>Give the app read-only access.</b> Gmail: turn on 2-Step Verification, then make an <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noopener">app password</a> and paste it here (not your Gmail password). The app only reads; nothing is marked read, moved or deleted.</li>
          <li><b>Add each person's CAS password</b> (one mailbox can get your and your wife's statements). New statements are imported as they arrive; a statement replaces only that PAN's earlier one.</li>
        </ol>
        <div class="nw-form">
          <label class="ui-field"><span>E-mail address</span><input class="ui-input" name="user" type="email" value="${esc(s.user)}" placeholder="you@gmail.com" autocomplete="off"></label>
          <label class="ui-field"><span>App password</span><input class="ui-input" name="pass" type="password" autocomplete="new-password" placeholder="${s.hasPass ? "saved (leave blank to keep)" : "16 letters from Google"}"></label>
        </div>
        <details class="cm-adv"><summary>Other mail services</summary><div class="nw-form">
          <label class="ui-field"><span>IMAP server</span><input class="ui-input" name="host" value="${esc(s.host)}" placeholder="filled in for Gmail, Outlook, Yahoo, iCloud, Zoho"></label>
          <label class="ui-field"><span>Port</span><input class="ui-input" name="port" inputmode="numeric" value="${esc(s.port || 993)}"></label>
          <label class="ui-field"><span>Folder</span><input class="ui-input" name="folder" value="${esc(s.folder || "INBOX")}" placeholder="INBOX (or a label such as CAS)"></label></div></details>
        <h4>Whose statements</h4><div data-people></div><button type="button" class="ghost" data-add>+ Add a person</button>
        <p class="ui-hint">Passwords are kept encrypted on your server, never shown again and never included in backups.</p>
        <div data-status></div>
        ${s.user ? `<div class="cm-acts"><button type="button" class="ghost" data-run>🔄 Check now</button><button type="button" class="ghost" data-watch>⏳ I just asked for a CAS</button><button type="button" class="ghost" data-pause>${s.on ? "⏸ Pause" : "▶ Resume"}</button><button type="button" class="ghost danger" data-forget>Disconnect</button></div>` : ""}
      </div>`,
      onOpen: box => {
        draw(box);
        box.addEventListener("click", async e => {
          const t = e.target.closest("button"); if (!t) return;
          if (t.matches("[data-add]")) { read(box); if (people.length < 6) people.push({ name: "" }); draw(box); return; }
          if (t.matches("[data-rm]")) { read(box); people.splice(Number(t.closest("[data-p]").dataset.p), 1); draw(box); return; }
          const op = t.matches("[data-run]") ? "run" : t.matches("[data-watch]") ? "watch" : t.matches("[data-pause]") ? "off" : t.matches("[data-forget]") ? "forget" : null; if (!op) return;
          if (op === "forget" && !(await window.ui.confirm({ title: "Disconnect this mailbox?", message: "Removes the saved e-mail login and CAS passwords. Funds already imported stay.", okText: "Disconnect", danger: true }))) return;
          t.disabled = true; const label = t.textContent; if (op === "run") t.textContent = "Checking…";
          try { s = await api(`/api/mf/mail/${op}`, op === "off" ? { on: !s.on } : {}); if (op === "forget") { people = [{ name: "Me" }]; } draw(box); if (s.result?.imported?.length) onDone?.(); t.textContent = op === "off" ? (s.on ? "⏸ Pause" : "▶ Resume") : label; }
          catch (err) { window.toast?.(err.message); t.textContent = label; } finally { t.disabled = false; }
        });
      },
      collect: async box => {
        read(box); const v = n => box.querySelector(`[name=${n}]`).value.trim();
        const r = await api("/api/mf/mail/save", { user: v("user"), pass: v("pass"), host: v("host"), port: v("port"), folder: v("folder"), people });
        if (r.result?.error) throw new Error(r.result.error);
        return r;
      }
    });
    if (out) {
      const n = (out.result?.imported || []).reduce((a, x) => a + x.count, 0);
      window.toast?.(n ? `Imported ${n} fund${n === 1 ? "" : "s"} from your CAS e-mail.` : "Connected. No new CAS e-mail yet: the app keeps checking (every 10 minutes for the next 6 hours).");
      onDone?.();
    }
  };
})();
