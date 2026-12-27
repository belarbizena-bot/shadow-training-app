// © 2026 Zenaghi Belarbi. Tous droits réservés. Reproduction ou réutilisation interdite sans autorisation écrite.
// Shadow Training : image à partager (Instagram, WhatsApp…) et écran de classement du club (TV, vidéoprojecteur).
// L'image est dessinée dans le téléphone (canvas) : rien n'est envoyé à un serveur.
(() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const sb = () => window.ST_SB;
  const LOC = () => { try { return localStorage.getItem("st_local") === "1"; } catch (e) { return true; } };
  const URL_APP = "belarbizena-bot.github.io/shadow-training-app";

  // ---------- Image à partager (format 1080 x 1350, idéal pour Instagram) ----------
  function wrap(ctx, text, max) {
    const words = String(text).split(" "), lines = []; let l = "";
    for (const w of words) { const t = l ? l + " " + w : w; if (ctx.measureText(t).width > max && l) { lines.push(l); l = w; } else l = t; }
    if (l) lines.push(l); return lines;
  }
  function draw({ kicker, title, big, unit, lines = [] }) {
    const W = 1080, H = 1350, c = document.createElement("canvas"); c.width = W; c.height = H;
    const x = c.getContext("2d");
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#16070a"); g.addColorStop(.55, "#09090c"); g.addColorStop(1, "#09090c");
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    const r = x.createRadialGradient(W / 2, 420, 40, W / 2, 420, 560); r.addColorStop(0, "rgba(255,75,62,.35)"); r.addColorStop(1, "rgba(255,75,62,0)");
    x.fillStyle = r; x.fillRect(0, 0, W, H);
    x.strokeStyle = "rgba(255,90,60,.55)"; x.lineWidth = 6; x.strokeRect(36, 36, W - 72, H - 72);
    x.textAlign = "center"; x.fillStyle = "#ff4b3e"; x.font = "700 40px 'Barlow Condensed', Arial, sans-serif";
    x.fillText("SHADOW TRAINING", W / 2, 130);
    x.fillStyle = "#a49f97"; x.font = "600 38px Barlow, Arial, sans-serif"; x.fillText(kicker || "", W / 2, 200);
    x.fillStyle = "#f3f0ea"; x.font = "800 84px 'Barlow Condensed', Arial, sans-serif";
    wrap(x, title || "", W - 160).slice(0, 3).forEach((l, i) => x.fillText(l, W / 2, 320 + i * 92));
    x.shadowColor = "rgba(255,75,62,.9)"; x.shadowBlur = 40; x.fillStyle = "#fff"; x.font = "800 260px 'Barlow Condensed', Arial, sans-serif";
    x.fillText(String(big ?? ""), W / 2, 760); x.shadowBlur = 0;
    x.fillStyle = "#ff7a45"; x.font = "700 56px 'Barlow Condensed', Arial, sans-serif"; x.fillText(unit || "", W / 2, 840);
    x.fillStyle = "#f3f0ea"; x.font = "500 42px Barlow, Arial, sans-serif";
    lines.slice(0, 4).forEach((l, i) => x.fillText(l, W / 2, 960 + i * 62));
    x.fillStyle = "#a49f97"; x.font = "500 32px Barlow, Arial, sans-serif"; x.fillText(URL_APP, W / 2, H - 90);
    return c;
  }
  async function share(opts) {
    try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch (e) { }
    const c = draw(opts);
    const blob = await new Promise(res => c.toBlob(res, "image/png"));
    if (!blob) return;
    const file = new File([blob], "shadow-training.png", { type: "image/png" });
    const text = (opts.text || opts.title || "") + " 🥊";
    try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "shadow-training.png"; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  function shareXp() {
    if (!window.STXp) return;
    const L = STXp.level(), s = STXp.streak();
    share({ kicker: "Ma progression", title: `Niveau ${L.n} : ${L.name}`, big: s, unit: s > 1 ? "JOURS D'AFFILÉE" : "JOUR DE SÉRIE", lines: ["Je m'entraîne avec Shadow Training", "Coach IA · rounds · renfo · défis entre clubs"], text: `Série de ${s} jour${s > 1 ? "s" : ""}, niveau ${L.name}` });
  }

  // ---------- Écran du club (TV ou vidéoprojecteur) ----------
  const CATS = [["general", "Classement général", "pts/membre"], ["pompes", "Pompes", "pompes"], ["squats", "Squats", "squats"], ["rounds", "Rounds", "rounds"], ["renfo", "Renfo", "séances"], ["cours", "Présences aux cours", "cours"], ["commando", "Défi Commando", "défis"]];
  let data = null, idx = 0, tRot = null, tLoad = null;
  async function loadData() {
    if (LOC() || !sb()) { data = null; return; }
    try { const { data: s } = await sb().auth.getSession(); if (!s || !s.session) { data = null; return; } const r = await sb().rpc("app_defi_classement"); data = r.error ? null : r.data; } catch (e) { data = null; }
  }
  function slides() {
    const cur = data && data.courant;
    const out = CATS.filter(([k]) => cur && (cur[k] || []).length).map(([k, t, u]) => ({ t, u, rows: cur[k].slice(0, 8).map(r => ({ n: r.nom, s: r.ville || "", v: r.v ?? r.moyenne })) }));
    if (cur && (cur.joueurs || []).length) out.push({ t: "Top combattants du mois", u: "pts", rows: cur.joueurs.slice(0, 8).map(j => ({ n: j.pseudo, s: j.club || "", v: j.pts })) });
    return out;
  }
  function paint() {
    const el = $("ec-root"); if (!el) return;
    if (!data) { el.innerHTML = `<div class="ec-empty"><h2>Écran du club</h2><p>Connecte-toi avec le compte du club pour afficher le classement du défi en direct.</p><a class="btn" href="#monclub" style="text-decoration:none">Retour</a></div>`; return; }
    const S = slides();
    if (!S.length) { el.innerHTML = `<div class="ec-empty"><h2>Défi inter-clubs du mois</h2><p>Aucun point ce mois-ci pour le moment. Lancez une séance : le classement s'affichera ici.</p></div>`; return; }
    idx %= S.length; const s = S[idx];
    const fin = data.fin ? new Date(data.fin + "T00:00:00") : null, j = fin ? Math.max(0, Math.ceil((fin - new Date()) / 86400000)) : null;
    el.innerHTML = `<div class="ec-top"><span class="ec-brand">SHADOW TRAINING</span><span class="ec-live">● EN DIRECT</span>${j != null ? `<span class="ec-j">Résultats dans ${j} jour${j > 1 ? "s" : ""}</span>` : ""}</div>
      <h2 class="ec-t">${esc(s.t)}</h2>
      <ol class="ec-list">${s.rows.map((r, i) => `<li class="${i < 3 ? "p" + (i + 1) : ""}"><span class="ec-r">${["🥇", "🥈", "🥉"][i] || i + 1}</span><span class="ec-n">${esc(r.n)}<small>${esc(r.s)}</small></span><span class="ec-v">${esc(r.v)}<small> ${esc(s.u)}</small></span></li>`).join("")}</ol>
      <div class="ec-dots">${S.map((_, i) => `<i class="${i === idx ? "on" : ""}"></i>`).join("")}</div>
      <button type="button" class="ec-x" id="ec-x" aria-label="Quitter l'écran du club">✕</button>`;
  }
  async function start() {
    stop(); document.body.classList.add("ec-on");
    try { if (document.documentElement.requestFullscreen && !document.fullscreenElement) await document.documentElement.requestFullscreen(); } catch (e) { }
    try { if (navigator.wakeLock) start.wl = await navigator.wakeLock.request("screen"); } catch (e) { }
    await loadData(); paint();
    tRot = setInterval(() => { idx++; paint(); }, 10000);
    tLoad = setInterval(async () => { await loadData(); paint(); }, 60000);
  }
  function stop() {
    clearInterval(tRot); clearInterval(tLoad); tRot = tLoad = null; document.body.classList.remove("ec-on");
    try { if (start.wl) { start.wl.release(); start.wl = null; } } catch (e) { }
  }
  function onHash() { if (location.hash === "#ecran") start(); else if (tRot) { stop(); try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) { } } }
  addEventListener("hashchange", onHash);
  document.addEventListener("click", e => {
    if (e.target.closest("#ec-x")) { location.hash = "#monclub"; return; }
    if (e.target.closest("#xp-share")) { shareXp(); return; }
    const b = e.target.closest("[data-share-club]");
    if (b) { const d = b.dataset; share({ kicker: "Défi inter-clubs du mois", title: d.club, big: d.rank, unit: "AU CLASSEMENT GÉNÉRAL", lines: [d.pts ? `${d.pts} points en moyenne par membre` : "", "Qui viendra nous détrôner ?"].filter(Boolean), text: `${d.club} est ${d.rank} au défi inter-clubs` }); }
  });
  window.STPartage = { share, shareXp, start, stop };
  if (location.hash === "#ecran") setTimeout(start, 300);
})();
