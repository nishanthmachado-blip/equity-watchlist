// Loaded on demand from account.js: who can sign up (owner), invite links, approvals, single sign-on providers,
// your own sign-in methods, and the welcome for a new account (two-step question + the app tour).
(() => {
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const api = async (u, body) => { const r = await fetch(u, body === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.message || `HTTP ${r.status}`); return j; };
  const toast = (m, kind = "ok") => window.toast?.(esc(m), { kind });
  const copy = async (text, btn) => { try { await navigator.clipboard.writeText(text); if (btn) btn.textContent = "✓ Copied"; } catch { if (btn) btn.textContent = "Select and copy"; } };
  const when = t => t ? new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "";

  // ---------------------------------------------------------------- owner: sign-up and sign-in methods
  const MODES = [
    ["off", "Only accounts I add", "No sign-up page. You add people under Manage accounts (today's behaviour)."],
    ["invite", "Invite links", "People sign up only with a link you send. Each link works for a set number of sign-ups and days."],
    ["approval", "Anyone, after my approval", "Anyone who reaches this app can sign up; they get in once you approve them."],
    ["open", "Anyone", "Anyone who reaches this app can sign up and start straight away. Only for a private network."]
  ];
  const PROV = {
    google: { fields: [["clientId", "Client ID", "123…apps.googleusercontent.com"], ["clientSecret", "Client secret", "GOCSPX-…", true]], how: "Google Cloud console → APIs & Services → Credentials → Create credentials → OAuth client ID → Web application. Add the redirect URL below under Authorised redirect URIs." },
    apple: { fields: [["clientId", "Services ID", "com.example.watchlist.signin"], ["teamId", "Team ID", "ABCDE12345"], ["keyId", "Key ID", "XYZ987ABCD"], ["privateKey", "Private key (.p8 file contents)", "-----BEGIN PRIVATE KEY-----", true, true]], how: "Needs the Apple Developer Program. Identifiers → Services IDs → enable Sign in with Apple, add your domain and the return URL below; Keys → a key with Sign in with Apple (download the .p8 once)." },
    microsoft: { fields: [["clientId", "Application (client) ID", "00000000-0000-…"], ["clientSecret", "Client secret value", "", true], ["tenant", "Tenant", "common (any Microsoft account)"]], how: "Microsoft Entra → App registrations → New registration → Web, with the redirect URL below. Certificates & secrets → New client secret." },
    oidc: { fields: [["name", "Button name", "e.g. Company login"], ["issuer", "Issuer URL", "https://auth.example.com/realms/home"], ["clientId", "Client ID", ""], ["clientSecret", "Client secret", "", true]], how: "Any OpenID Connect provider (Keycloak, Authentik, Okta, Auth0, Zoho…). Create a confidential client with the redirect URL below and scopes openid email profile." }
  };
  const provCard = (id, c) => `<details class="pp-prov" data-prov="${id}"${c.on ? " open" : ""}><summary><b>${esc(id === "oidc" ? "Other (OpenID Connect)" : c.label)}</b> <span class="chip ${c.on ? "pl-up" : ""}">${c.on ? "on" : c.clientId ? "set up, off" : "not set up"}</span></summary>
    <p class="ui-hint">${esc(PROV[id].how)}${c.console ? ` <a href="${esc(c.console)}" target="_blank" rel="noopener">Open the console ↗</a>` : ""}</p>
    <div class="pp-redirect"><span>Redirect URL</span><code>${esc(c.redirectUri)}</code><button type="button" class="ghost dk-mini" data-copyuri="${esc(c.redirectUri)}">Copy</button></div>
    <div class="nw-form">${PROV[id].fields.map(([k, label, ph, secret, area]) => `<label class="ui-field"><span>${label}</span>${area ? `<textarea class="ui-input" rows="3" name="${k}" placeholder="${esc((k === "privateKey" && c.hasKey) ? "saved (paste a new key to replace it)" : ph)}"></textarea>` : `<input class="ui-input" name="${k}" ${secret ? 'type="password" autocomplete="new-password"' : 'autocomplete="off"'} value="${secret ? "" : esc(c[k] || "")}" placeholder="${esc(secret && (c.hasSecret || c.hasKey) ? "saved (leave blank to keep)" : ph)}">`}</label>`).join("")}</div>
    <div class="cm-acts"><button type="button" class="ghost" data-psave="on">${c.on ? "Save" : "Save and turn on"}</button>${c.on ? '<button type="button" class="ghost" data-psave="off">Turn off</button>' : ""}${c.clientId ? '<button type="button" class="ghost danger" data-psave="clear">Remove</button>' : ""}</div>
    <p class="ui-hint" data-preach></p></details>`;

  async function signupSettings() {
    let s = await api("/api/auth/signup-settings"), lastLink = null;
    const draw = box => {
      box.querySelector("[data-modes]").innerHTML = MODES.map(([k, t, d]) => `<label class="ui-opt"><input type="radio" name="mode" value="${k}"${s.mode === k ? " checked" : ""}><span><b>${t}</b><small>${d}</small></span></label>`).join("");
      box.querySelector("[data-req]").checked = !!s.require2fa;
      box.querySelector("[data-invites]").innerHTML = (lastLink ? `<div class="pp-link"><span>New invite link${lastLink.maxUses ? ` (${lastLink.maxUses} sign-up${lastLink.maxUses === 1 ? "" : "s"})` : ""}, until ${when(lastLink.expiresAt)}:</span><code>${esc(lastLink.link)}</code><button type="button" class="ghost dk-mini" data-copylink>Copy</button>${navigator.share ? '<button type="button" class="ghost dk-mini" data-sharelink>Share</button>' : ""}<small>Shown only now: copy it before closing.</small></div>` : "")
        + (s.invites.length ? `<ul class="pp-list">${s.invites.map(i => `<li><span>✉️ ${esc(i.note || "Invite")} · ${i.used || 0}${i.maxUses ? ` of ${i.maxUses}` : ""} used · until ${when(i.expiresAt)}</span><button type="button" class="ghost dk-mini" data-revoke="${i.id}">Revoke</button></li>`).join("")}</ul>` : '<p class="ui-hint">No active invite links.</p>');
      box.querySelector("[data-pending]").innerHTML = s.pending.length ? `<ul class="pp-list">${s.pending.map(u => `<li><span>⏳ <b>${esc(u.name)}</b> @${esc(u.username)} · ${u.signedUpVia && u.signedUpVia !== "password" ? `via ${esc(u.signedUpVia)} · ` : ""}${when(u.createdAt)}</span><span><button type="button" class="ghost dk-mini" data-approve="${u.id}">Approve</button><button type="button" class="ghost dk-mini danger" data-reject="${u.id}">Remove</button></span></li>`).join("")}</ul>` : '<p class="ui-hint">Nobody is waiting.</p>';
      box.querySelector("[data-provs]").innerHTML = (s.https ? "" : `<p class="bk-act warn">⚠️ Google, Apple and Microsoft only send people back to an <b>https</b> address. Set <code>PUBLIC_URL</code> to the app's https address (now <code>${esc(s.publicUrl)}</code>) and restart: the redirect URLs below use it.</p>`) + Object.entries(s.providers).map(([id, c]) => provCard(id, c)).join("");
    };
    await window.ui.dialog({
      title: "Sign-up and sign-in", icon: "🚪", okText: "Done", hideCancel: true, wide: true,
      bodyHtml: `<div class="pp">
        <h4>Who can create an account</h4><div data-modes></div>
        <label class="ui-opt"><input type="checkbox" data-req><span><b>🔐 Everyone must use two-step sign-in</b><small>New and existing accounts set it up before they can see anything. Turn it on for your own account first.</small></span></label>
        <h4>Invite links</h4>
        <div class="pp-inv"><label class="ui-field"><span>For</span><input class="ui-input" name="note" placeholder="e.g. Priya" maxlength="60"></label><label class="ui-field"><span>Valid for</span><select class="ui-input" name="days"><option value="1">1 day</option><option value="7" selected>7 days</option><option value="30">30 days</option></select></label><label class="ui-field"><span>Sign-ups</span><select class="ui-input" name="uses"><option value="1" selected>1</option><option value="5">5</option><option value="0">Any number</option></select></label><button type="button" class="ghost" data-newinv>+ Make a link</button></div>
        <div data-invites></div>
        <h4>Waiting for approval</h4><div data-pending></div>
        <h4>Sign in with Google, Apple, Microsoft…</h4><p class="ui-hint">Each button appears on the sign-in page once it is set up and on. People can also link one to an existing account (Your account → Sign-in methods).</p><div data-provs></div>
      </div>`,
      onOpen: (box, { setError }) => {
        draw(box);
        const save = async body => { setError(""); try { s = { ...s, ...(await api("/api/auth/signup-settings", body)) }; draw(box); return s; } catch (e) { setError(e.message); draw(box); return null; } };
        box.addEventListener("change", async e => {
          if (e.target.name === "mode") { const r = await save({ mode: e.target.value }); if (r) toast(`Sign-up: ${MODES.find(m => m[0] === r.mode)[1]}.`); }
          if (e.target.matches("[data-req]")) { const r = await save({ require2fa: e.target.checked }); if (r) toast(r.require2fa ? "Two-step sign-in is now required for every account." : "Two-step sign-in is optional again."); }
        });
        box.addEventListener("click", async e => {
          const b = e.target.closest("button"); if (!b) return;
          if (b.dataset.copyuri) return copy(b.dataset.copyuri, b);
          if (b.matches("[data-copylink]")) return copy(lastLink.link, b);
          if (b.matches("[data-sharelink]")) { try { await navigator.share({ title: "Equity Watchlist invite", text: "Here's your invite to my Equity Watchlist app:", url: lastLink.link }); } catch { /* closed */ } return; }
          if (b.matches("[data-newinv]")) { try { const r = await api("/api/auth/invites", { note: box.querySelector("[name=note]").value, days: Number(box.querySelector("[name=days]").value), maxUses: Number(box.querySelector("[name=uses]").value) }); lastLink = r.invite; s.invites = r.invites; box.querySelector("[name=note]").value = ""; draw(box); if (s.mode === "off") setError("Invite links work in any mode: the people you send one to can sign up even while sign-up is off."); } catch (err) { setError(err.message); } return; }
          if (b.dataset.revoke) { s.invites = (await api(`/api/auth/invites/${b.dataset.revoke}/revoke`, {})).invites; draw(box); return; }
          if (b.dataset.approve) { await api(`/api/auth/users/${b.dataset.approve}/approve`, {}); s = await api("/api/auth/signup-settings"); draw(box); toast("Approved: they can sign in now."); return; }
          if (b.dataset.reject) { if (!(await window.ui.confirm({ title: "Remove this sign-up?", message: "Their account is deleted. They can sign up again if sign-up is open.", okText: "Remove", danger: true }))) return signupSettings(); await api(`/api/auth/users/${b.dataset.reject}/remove`, {}); return signupSettings(); }
          if (b.dataset.psave) {
            const card = b.closest("[data-prov]"), id = card.dataset.prov, v = n => card.querySelector(`[name=${n}]`)?.value.trim();
            const provider = { id, ...(b.dataset.psave === "clear" ? { clear: true } : { on: b.dataset.psave === "on" }) };
            if (b.dataset.psave === "on") for (const [k] of PROV[id].fields) { const x = v(k); if (x !== undefined && (x || !["clientSecret", "privateKey"].includes(k))) provider[k] = x; }
            const r = await save({ provider }); if (!r) return;
            const msg = box.querySelector(`[data-prov=${id}] [data-preach]`);
            if (msg && r.reach) msg.innerHTML = r.reach.ok ? "✓ The provider answered. Try it from a private window: the button is on the sign-in page." : `⚠️ Saved, but the provider didn't answer from this server: ${esc(r.reach.message)}`;
          }
        });
      }
    });
  }

  // ---------------------------------------------------------------- everyone: my sign-in methods
  async function methods() {
    let m = await api("/api/auth/methods");
    const html = () => `<ul class="pp-list">
        <li><span>🔑 <b>Password</b> · ${m.hasPassword ? "set" : "none yet"} (username <b>@${esc(m.username)}</b>)</span><button type="button" class="ghost dk-mini" data-pw>${m.hasPassword ? "Change" : "Set a password"}</button></li>
        ${m.identities.map(i => `<li><span>🔗 <b>${esc((m.providers.find(p => p.id === i.provider) || {}).label || i.provider)}</b>${i.email ? ` · ${esc(i.email)}` : ""}${i.linkedAt ? ` · linked ${when(i.linkedAt)}` : ""}</span><button type="button" class="ghost dk-mini" data-unlink="${esc(i.provider)}">Remove</button></li>`).join("")}</ul>
      ${m.providers.filter(p => !m.identities.some(i => i.provider === p.id)).map(p => `<a class="ghost pp-linkbtn" href="/api/auth/sso/${p.id}/start?mode=link">+ Link ${esc(p.label)}</a>`).join("") || (m.providers.length ? "" : '<p class="ui-hint">The app owner hasn\'t set up Google / Apple / Microsoft sign-in.</p>')}`;
    await window.ui.dialog({
      title: "Sign-in methods", icon: "🔗", okText: "Close", hideCancel: true,
      message: "Ways you can sign in to this account. Linking Google, Apple or Microsoft lets you sign in with one tap; your two-step code is still asked for if it's on.",
      bodyHtml: `<div data-m>${html()}</div>`,
      onOpen: (box, { setError }) => box.addEventListener("click", async e => {
        const b = e.target.closest("button"); if (!b) return;
        if (b.matches("[data-pw]")) { box.closest(".ui-scrim").querySelector('[data-ui="ok"]').click(); return setTimeout(() => (m.hasPassword ? window.account.changePassword() : setPassword()), 180); }
        if (b.dataset.unlink) { try { m = { ...m, ...(await api("/api/auth/methods/unlink", { provider: b.dataset.unlink })) }; box.querySelector("[data-m]").innerHTML = html(); } catch (err) { setError(err.message); } }
      })
    });
  }
  async function setPassword() {
    await window.ui.dialog({
      title: "Set a password", icon: "🔑", okText: "Save",
      message: "So you can also sign in with your username and a password (handy if the provider is down).",
      bodyHtml: `<label class="ui-field acct-f"><span>New password (10+ characters)</span><input type="password" class="ui-input" name="next" autocomplete="new-password"></label><label class="ui-field acct-f"><span>Repeat it</span><input type="password" class="ui-input" name="again" autocomplete="new-password"></label>`,
      collect: async box => { const v = n => box.querySelector(`[name=${n}]`).value; if (v("next") !== v("again")) throw new Error("The two passwords do not match."); await api("/api/auth/password", { current: "", next: v("next") }); toast("Password set."); return true; }
    });
  }

  // ---------------------------------------------------------------- new account: two-step question, then the tour
  const TOUR = { src: "tour/equity-watchlist-tour.mp4", poster: "tour/tour-poster.jpg" }; // captions are part of the picture
  function tourHtml() {
    return `<div class="pp-tour"><video controls playsinline preload="metadata" poster="${TOUR.poster}" src="${TOUR.src}" aria-label="App tour with a voice-over: what the app does and how to start tracking (captions in the picture too)"></video><small class="pp-credit">Voice: Piper text-to-speech, LibriTTS voice (CC BY 4.0).</small></div>
      <ol class="pp-first">
        <li><b>Bring in what you own:</b> Settings → Connect brokers (Zerodha, Angel One, Dhan, Groww), or Mutual funds → Import CAS / Auto-import from e-mail.</li>
        <li><b>Watch stocks you like:</b> Watchlist → add a stock; the app values it and tells you when it's in a buy zone.</li>
        <li><b>See the whole picture:</b> Net worth and Bucket strategy add PF, PPF, FDs and property; Path to ₹100 Cr shows when you get there.</li>
        <li><b>Stay on top:</b> Alerts → Telegram for prices, results, stops and the morning brief.</li>
      </ol>`;
  }
  async function tour() {
    await window.ui.dialog({ title: "A quick tour", icon: "🎬", okText: "Start using the app", hideCancel: true, wide: true, message: "What the app does and how to start tracking, in about 2 minutes, with a voice-over. Captions are in the picture too, so it works on mute.", bodyHtml: tourHtml(), onOpen: box => { const v = box.querySelector("video"); v?.addEventListener("error", () => { v.closest(".pp-tour").innerHTML = '<p class="ui-hint">The tour video isn\'t on this server yet. The steps below are the short version.</p>'; }); } });
  }
  async function twoStepThen(forced) {
    await window.account.twoStep();
    const st = await api("/api/auth/2fa").catch(() => ({ on: false }));
    if (st.on || !forced) return st.on;
    return false;
  }
  async function welcome(me) {
    // the owner requires two-step sign-in: nothing else until it's on
    while (me.need2fa) {
      await window.ui.dialog({ title: "Turn on two-step sign-in", icon: "🔐", okText: "Set it up now", hideCancel: true,
        message: "The owner of this app asks every account to use two-step sign-in: after your password, a 6-digit code from an authenticator app on your phone. It takes a minute." });
      if (await twoStepThen(true)) { await api("/api/auth/onboarding", { step: "2fa" }).catch(() => {}); if (me.onboarding?.tour) await tour().then(() => api("/api/auth/onboarding", { step: "tour" })).catch(() => {}); return location.reload(); } // the screens behind it were blocked until now
    }
    if (me.onboarding?.ask2fa) {
      const yes = await window.ui.dialog({ title: `Welcome, ${me.user.name}!`, icon: "👋", okText: "Yes, set it up", cancelText: "Not now",
        message: "Do you want <b>two-step sign-in</b>? After your password (or Google / Apple sign-in), the app also asks for a 6-digit code from an authenticator app on your phone. Someone who learns your password still can't see your money.",
        bodyHtml: '<p class="ui-hint">You can turn it on or off any time: Your account → Two-step sign-in.</p>' });
      if (yes) await twoStepThen(false);
      await api("/api/auth/onboarding", { step: "2fa" }).catch(() => {});
    }
    if (me.onboarding?.tour) { await tour(); await api("/api/auth/onboarding", { step: "tour" }).catch(() => {}); }
    try { window.ME.onboarding = null; window.ME.need2fa = false; } catch { /* fine */ }
  }

  window.people = { signupSettings, methods, setPassword, welcome, tour };
})();
