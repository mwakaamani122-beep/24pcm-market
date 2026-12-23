/* 24PCM free-app pass gate. Loaded by every free app. If the Market has set a price for this app, the app is free for a few opens a day, then asks for a pass. If no price is set, this file does nothing. */
(function () {
  if (typeof SLUG === "undefined" || typeof loadDoc !== "function" || typeof lsGet !== "function") return;
  const W = {
    en: { used: "You have used your free opens for today", body: "Come back tomorrow for more free opens, or get a pass to use this app as much as you like.", day: "1 day", week: "1 week", month: "1 month",
      get: "Get a pass", have: "Already have a code?", ph: "PCM-XXXX-XXXX-XXXX", unlock: "Unlock", checking: "Checking...", nf: "We could not find that code. Check it and try again.", rv: "This code was cancelled. Please contact us on WhatsApp.", ex: "This pass has ended. Get a new pass below.", wrong: "That code is for another app.", net: "Could not check. Check your internet and try again.",
      back: "Back to 24PCM Market", left: "free opens left today", one: "free open left today", pass: "Get a pass", on: "Pass active until", thanks: "Pass active. Enjoy!", more: "Passes are paid by M-Pesa. You get a code and the app opens at once." },
    sw: { used: "Umetumia nafasi zako za bure za leo", body: "Rudi kesho upate nafasi zaidi za bure, au chukua pasi ili utumie programu hii upendavyo.", day: "Siku 1", week: "Wiki 1", month: "Mwezi 1",
      get: "Chukua pasi", have: "Una nambari tayari?", ph: "PCM-XXXX-XXXX-XXXX", unlock: "Fungua", checking: "Inakagua...", nf: "Hatukuipata nambari hiyo. Iangalie na ujaribu tena.", rv: "Nambari hii ilifutwa. Tafadhali wasiliana nasi kwenye WhatsApp.", ex: "Pasi hii imeisha. Chukua pasi mpya hapa chini.", wrong: "Nambari hiyo ni ya programu nyingine.", net: "Imeshindwa kukagua. Angalia intaneti yako ujaribu tena.",
      back: "Rudi kwenye 24PCM Market", left: "nafasi za bure zimebaki leo", one: "nafasi ya bure imebaki leo", pass: "Chukua pasi", on: "Pasi inatumika hadi", thanks: "Pasi imewashwa. Karibu!", more: "Pasi zinalipwa kwa M-PESA. Unapata nambari na programu inafunguka mara moja." }
  };
  const g = k => (W[LANG] || W.en)[k] || W.en[k] || k;
  const AID = "free:" + SLUG, CODES = FS_URL.replace(/\/apps\/$/, "/codes/");
  const css = document.createElement("style");
  css.textContent = "#gwall{position:fixed;inset:0;z-index:100;background:var(--bg);overflow:auto;padding:16px}#gwall .gc{max-width:520px;margin:20px auto;background:var(--card);border:1px solid var(--line);border-radius:18px;padding:18px}#gwall h2{margin:0 0 8px;font-size:20px}#gwall .gl{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}#gwall .gl .btn{flex:1 1 130px}#gnote{max-width:640px;margin:0 auto;padding:6px 16px 0;font-size:13px;color:var(--mut);display:flex;gap:8px;align-items:center;justify-content:space-between}#gnote button{border:0;background:none;color:var(--acc);font:700 13px system-ui;cursor:pointer;padding:4px}";
  document.head.appendChild(css);
  async function fetchCode(code){
    try {
      const r = await fetch(CODES + encodeURIComponent(code), { cache: "no-store" });
      if (r.status === 404) return { bad: "nf" };
      if (!r.ok) return { net: true };
      const j = await r.json(), o = {}; for (const k in (j.fields || {})) o[k] = fsVal(j.fields[k]);
      if (o.appId !== AID) return { bad: "wrong" };
      if (o.status === "revoked") return { bad: "rv" };
      const end = o.endMs ? +o.endMs : (o.expiresAt ? new Date(o.expiresAt + "T23:59:59").getTime() : 0);
      if (!end || end < Date.now()) return { bad: "ex", end };
      return { ok: true, end };
    } catch (e) { return { net: true }; }
  }
  const prices = [];
  let ITEM = null;
  function plans(){ return prices; }
  function goMarket(k){ location.href = MARKET + "?pass=" + encodeURIComponent(SLUG) + (k ? "&plan=" + k : ""); }
  function note(left, show){
    let n = document.getElementById("gnote"); if (n) n.remove(); if (!show) return;
    n = document.createElement("div"); n.id = "gnote"; n.innerHTML = "<span>🎟 " + left + " " + (left === 1 ? g("one") : g("left")) + "</span><button type=\"button\">" + esc(g("pass")) + "</button>";
    n.querySelector("button").onclick = () => goMarket(""); const m = document.getElementById("app"); m.parentNode.insertBefore(n, m);
  }
  function unlockNow(end){
    const w = document.getElementById("gwall"); if (w) w.remove(); document.body.style.overflow = "";
    note(0, false);
  }
  function showWall(msg){
    let w = document.getElementById("gwall"); if (w) w.remove();
    w = document.createElement("div"); w.id = "gwall";
    const lab = { day: g("day"), week: g("week"), month: g("month") };
    w.innerHTML = "<div class=\"gc\"><div style=\"text-align:right\"><button class=\"hb\" id=\"gl\" type=\"button\" style=\"background:var(--soft);color:var(--ink);border-color:var(--line)\">" + (LANG === "en" ? "SW" : "EN") + "</button></div><h2>🎟 " + esc(g("used")) + "</h2><p class=\"mut\">" + esc(g("body")) + "</p>" +
      "<div class=\"gl\">" + plans().map(([k, v]) => "<button class=\"btn\" data-g=\"" + k + "\" type=\"button\">" + esc(lab[k]) + " · KES " + esc(v) + "</button>").join("") + "</div><p class=\"mut small\">" + esc(g("more")) + "</p>" +
      "<h3>" + esc(g("have")) + "</h3><div class=\"row\"><input id=\"gc\" placeholder=\"" + esc(g("ph")) + "\" autocapitalize=\"characters\" style=\"flex:1 1 180px;text-transform:uppercase\"><button class=\"btn alt\" id=\"gu\" type=\"button\">" + esc(g("unlock")) + "</button></div><div class=\"err\" id=\"gm\">" + esc(msg || "") + "</div>" +
      "<p style=\"margin-top:14px\"><a href=\"" + MARKET + "\">← " + esc(g("back")) + "</a></p></div>";
    document.body.appendChild(w); document.body.style.overflow = "hidden";
    w.querySelectorAll("[data-g]").forEach(b => b.onclick = () => goMarket(b.dataset.g));
    w.querySelector("#gl").onclick = () => { LANG = LANG === "en" ? "sw" : "en"; lsSet("lang", LANG); paintChrome(); if (typeof render === "function") render(); showWall(msg); };
    w.querySelector("#gu").onclick = async () => {
      const code = w.querySelector("#gc").value.trim().toUpperCase(), m = w.querySelector("#gm"); if (!code) return;
      m.textContent = g("checking"); const r = await fetchCode(code);
      if (r.ok) { lsSet("pass", { code, end: r.end }); unlockNow(); toast(g("thanks")); }
      else m.textContent = r.net ? g("net") : g(r.bad);
    };
  }
  /* Marketer link tracking: a link ending in ?ref=<marketer id> counts one open per visit and one visitor per phone. Never blocks the app. */
  async function track(){
    try {
      const q = new URLSearchParams(location.search); let ref = (q.get("ref") || "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 40);
      if (q.has("ref")) { try { q.delete("ref"); const s = q.toString(); history.replaceState(null, "", location.pathname + (s ? "?" + s : "") + location.hash); } catch (e) { /* ignore */ } }
      const S0 = lsGet("ref", null);
      if (ref) lsSet("ref", { r: ref, t: Date.now() }); else if (S0 && S0.r && Date.now() - S0.t < 3 * 864e5) ref = S0.r;
      if (!ref || sessionStorage.getItem("gr_" + SLUG)) return;
      sessionStorage.setItem("gr_" + SLUG, "1");
      let v = lsGet("vid", null); if (!v) { v = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); lsSet("vid", v); }
      const base = FS_URL.replace(/\/apps\/$/, ""), id = ref + "__" + SLUG + "__" + v, nm = base.replace(/^https:\/\/firestore\.googleapis\.com\/v1\//, "") + "/hqClicks/" + id;
      await fetch(base + ":commit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ writes: [{ update: { name: nm, fields: { ref: { stringValue: ref }, app: { stringValue: SLUG }, vid: { stringValue: v } } }, updateMask: { fieldPaths: ["ref", "app", "vid"] }, updateTransforms: [{ fieldPath: "opens", increment: { integerValue: "1" } }, { fieldPath: "last", setToServerValue: "REQUEST_TIME" }] }] }) });
    } catch (e) { /* tracking must never break the app */ }
  }
  async function run(){
    track();
    const q = new URLSearchParams(location.search), qc = (q.get("code") || "").trim().toUpperCase();
    const d = await loadDoc("_free");
    ITEM = ((d && d.items) || []).find(i => String(i.url || "").includes("/free/" + SLUG + "/")) || null;
    [["day", ITEM && +ITEM.pd], ["week", ITEM && +ITEM.pw], ["month", ITEM && +ITEM.pm]].forEach(([k, v]) => { if (v > 0) prices.push([k, v]); });
    window.PCMGate = { plans: () => prices.slice(), fetchCode, go: goMarket, ready: true }; try { window.dispatchEvent(new Event("pcmgate")); } catch (e) { /* ignore */ }
    if (qc) { try { q.delete("code"); const s = q.toString(); history.replaceState(null, "", location.pathname + (s ? "?" + s : "") + location.hash); } catch (e) { /* ignore */ } const r = await fetchCode(qc); if (r.ok) { lsSet("pass", { code: qc, end: r.end }); toast(g("thanks")); } else if (prices.length) { showWall(r.net ? g("net") : g(r.bad)); return; } }
    if (window.GATE_SOFT) return;
    if (!prices.length) return;
    const P = lsGet("pass", null);
    if (P && P.end > Date.now()) {
      if (!sessionStorage.getItem("gv_" + SLUG)) { sessionStorage.setItem("gv_" + SLUG, "1"); fetchCode(P.code).then(r => { if (r.ok) lsSet("pass", { code: P.code, end: r.end }); else if (r.bad) { lsSet("pass", null); if (r.bad === "rv") location.reload(); } }); }
      return;
    }
    const day = todayIso(); let u = lsGet("gate_uses", { d: day, n: 0 }); if (u.d !== day) u = { d: day, n: 0 };
    if (!sessionStorage.getItem("gu_" + SLUG)) { u.n++; sessionStorage.setItem("gu_" + SLUG, "1"); lsSet("gate_uses", u); }
    const free = ITEM.fu == null || ITEM.fu === "" || isNaN(+ITEM.fu) ? 3 : Math.max(0, Math.round(+ITEM.fu));
    if (u.n > free) showWall(P && P.end ? g("ex") : ""); else note(Math.max(0, free - u.n), true);
  }
  run().catch(e => console.error(e));
})();
