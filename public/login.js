(async () => {
  const $ = s => document.querySelector(s);
  const post = async (url, body) => {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), credentials: "same-origin" });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.message || `HTTP ${r.status}`), { needCode: !!j.needCode });
    return j;
  };
  const show = (el, msg) => { el.textContent = msg; el.hidden = !msg; };
  const go = () => { try { localStorage.removeItem("equity-watchlist-cache-owner"); } catch {} location.replace("/"); };
  const q = new URLSearchParams(location.search), invite = q.get("invite") || "", ticket = q.get("ticket");
  let state = { needsSetup: false };
  try { state = await (await fetch(`/api/auth/state${invite ? `?invite=${encodeURIComponent(invite)}` : ""}`, { credentials: "same-origin" })).json(); } catch {}
  if (state.user) return go();
  // tidy the address bar (the invite stays in memory for this page)
  if (q.has("sso_error") || q.has("ticket") || q.has("pending")) history.replaceState(null, "", invite ? `/login?invite=${encodeURIComponent(invite)}` : "/login");
  if (q.get("sso_error")) show($("#ssoErr"), q.get("sso_error"));
  if (q.get("pending")) $("#pendingNote").hidden = false;

  // a single sign-on that needs the authenticator code
  if (ticket) {
    $("#codeForm").hidden = false; $("#codeLead").textContent = `You signed in with ${q.get("via") || "your provider"}. Your account also has two-step sign-in on.`; $("#tcode").focus();
    $("#codeForm").onsubmit = async e => {
      e.preventDefault(); const btn = e.target.querySelector("button"); btn.disabled = true; show($("#codeErr"), "");
      try { await post("/api/auth/sso/code", { ticket, code: $("#tcode").value }); go(); }
      catch (err) { show($("#codeErr"), err.message); if (!err.needCode) { btn.textContent = "Start again"; btn.disabled = false; btn.onclick = () => location.replace("/login"); return; } $("#tcode").select(); }
      finally { btn.disabled = false; }
    };
    return;
  }
  if (state.needsSetup) { $("#setupForm").hidden = false; $("#sc").focus(); return; }

  const su = state.signup || {}, providers = state.providers || [];
  if (su.invite?.valid) { $("#inviteNote").hidden = false; $("#inviteNote").innerHTML = `✉️ <b>You're invited.</b>${su.invite.note ? ` ${su.invite.note.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)}.` : ""} Create your account below.`; }
  else if (su.invite && !su.invite.valid) show($("#ssoErr"), "This invite link has expired or was already used. Ask the person who sent it for a new one.");
  let tab = su.invite?.valid || q.get("signup") ? "up" : "in";
  const paint = () => {
    const up = tab === "up" && su.canSignUp;
    $("#loginForm").hidden = up; $("#signupForm").hidden = !up;
    $("#tabIn").setAttribute("aria-selected", String(!up)); $("#tabUp").setAttribute("aria-selected", String(up));
    $("#signupLead").textContent = su.needsApproval ? "The owner approves new accounts before they can sign in." : "Your data stays private to your account.";
    const mode = up ? "signup" : "signin";
    $("#ssoBox").hidden = !providers.length;
    $("#ssoList").innerHTML = providers.map(p => `<a href="/api/auth/sso/${p.id}/start?mode=${mode}${invite ? `&invite=${encodeURIComponent(invite)}` : ""}"><span class="glyph" aria-hidden="true">${p.label.slice(0, 1)}</span>${up ? "Sign up" : "Continue"} with ${p.label.replace(/[&<>"']/g, "")}</a>`).join("");
  };
  if (su.canSignUp) {
    $("#tabs").hidden = false;
    $("#loginLead").textContent = "Welcome back.";
    $("#loginNote").textContent = "Forgot your password? Ask the app owner to reset it.";
    $("#tabIn").onclick = () => { tab = "in"; paint(); $("#lu").focus(); };
    $("#tabUp").onclick = () => { tab = "up"; paint(); $("#un").focus(); };
  } else if (providers.length) $("#loginLead").textContent = "Use the account the app owner gave you, or a sign-in you linked to it.";
  paint();
  (tab === "up" && su.canSignUp ? $("#un") : $("#lu")).focus();

  $("#loginForm").onsubmit = async e => {
    e.preventDefault(); const btn = e.target.querySelector("button"); btn.disabled = true; show($("#loginErr"), "");
    const codeBox = $("#lcodeWrap"), code = $("#lcode");
    try { await post("/api/auth/login", { username: $("#lu").value, password: $("#lp").value, ...(codeBox.hidden ? {} : { code: code.value }) }); go(); }
    catch (err) {
      if (err.needCode) { const first = codeBox.hidden; codeBox.hidden = false; show($("#loginErr"), first ? "" : err.message); code.value = ""; code.focus(); }
      else { show($("#loginErr"), err.message); $("#lp").select(); }
    }
    finally { btn.disabled = false; }
  };
  $("#signupForm").onsubmit = async e => {
    e.preventDefault(); show($("#signupErr"), "");
    if ($("#upw").value !== $("#upw2").value) return show($("#signupErr"), "The two passwords do not match.");
    const btn = e.target.querySelector("button"); btn.disabled = true;
    try {
      const r = await post("/api/auth/signup", { name: $("#un").value, username: $("#uu").value, password: $("#upw").value, invite: invite || undefined });
      if (r.pending) { $("#signupForm").hidden = true; $("#tabs").hidden = true; $("#ssoBox").hidden = true; $("#inviteNote").hidden = true; $("#pendingNote").hidden = false; return; }
      go();
    } catch (err) { show($("#signupErr"), err.message); }
    finally { btn.disabled = false; }
  };
  $("#setupForm").onsubmit = async e => {
    e.preventDefault(); show($("#setupErr"), "");
    if ($("#sp").value !== $("#sp2").value) return show($("#setupErr"), "The two passwords do not match.");
    const btn = e.target.querySelector("button"); btn.disabled = true;
    try { await post("/api/auth/setup", { code: $("#sc").value, name: $("#sn").value, username: $("#su").value, password: $("#sp").value }); go(); }
    catch (err) { show($("#setupErr"), err.message); }
    finally { btn.disabled = false; }
  };
})();
