// © 2026 Zenaghi Belarbi. Tous droits réservés. Reproduction ou réutilisation interdite sans autorisation écrite.
// Shadow Training : espace administrateur, outils du coach (membres, présences, annonce),
// kiné / diététicien partenaires et bilan imprimable généré par l'élève.
// Toutes les données sensibles passent par des fonctions serveur qui vérifient le rôle (admin ou coach).
(() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const sb = () => window.ST_SB;
  const A = () => window.STApp || {};
  const LOC = () => { try { return localStorage.getItem("st_local") === "1"; } catch (e) { return true; } };
  const dfr = d => d ? new Date(d).toLocaleDateString("fr-FR") : "–";
  const ilya = d => { if (!d) return "jamais"; const j = Math.floor((Date.now() - new Date(d)) / 864e5); return j <= 0 ? "aujourd'hui" : j === 1 ? "hier" : `il y a ${j} j`; };
  async function connecte() { try { if (LOC() || !sb()) return false; const { data } = await sb().auth.getSession(); return !!(data && data.session); } catch (e) { return false; } }

  // ---------- Espace administrateur ----------
  let estAdmin = false;
  async function initAdmin() {
    if (!(await connecte())) return;
    try { const r = await sb().rpc("admin_est_admin"); estAdmin = r.data === true; } catch (e) { estAdmin = false; }
    const c = $("hub-admin"); if (c) c.hidden = !estAdmin;
    if (location.hash === "#admin") renderAdmin();
  }
  let inscrits = [], filtre = "";
  async function renderAdmin() {
    const el = $("ad-root"); if (!el) return;
    if (!estAdmin) { el.innerHTML = `<p class="mute">Cet espace est réservé à l'administrateur.</p>`; return; }
    el.innerHTML = `<p class="mute">Chargement…</p>`;
    const [t, u, c, g] = await Promise.all([sb().rpc("admin_tableau"), sb().rpc("admin_inscrits"), sb().rpc("admin_codes"), sb().rpc("admin_bilan_groupes")]);
    if (t.error) { el.innerHTML = `<p class="mute">Impossible de charger l'administration.</p>`; return; }
    const T = t.data, ab = T.abonnements || {}; inscrits = u.data || [];
    const sem = T.semaines || [], max = Math.max(1, ...sem.map(s => s.actifs));
    const tile = (v, l) => `<div class="ad-t"><b>${esc(v)}</b><span>${esc(l)}</span></div>`;
    el.innerHTML = `
      <div class="ad-tiles">${tile(T.comptes, "comptes créés")}${tile(T.membres, "accès validés")}${tile(T.actifs7, "actifs sur 7 jours")}${tile(T.actifs30, "actifs sur 30 jours")}
        ${tile(T.activites7, "activités sur 7 jours")}${tile(T.cours30, "présences aux cours (30 j)")}${tile((ab.active || 0) + (ab.trialing || 0), "abonnements actifs")}${tile(T.codes_libres, "codes d'invitation libres")}</div>
      <div class="card" style="margin-top:14px"><h3>Utilisateurs actifs par semaine</h3>
        ${sem.length ? `<div class="ad-bars" role="img" aria-label="Utilisateurs actifs par semaine sur les 8 dernières semaines">${sem.map(s => `<div><i style="height:${Math.round(100 * s.actifs / max)}%"></i><b>${s.actifs}</b><span>${new Date(s.debut).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" })}</span></div>`).join("")}</div>` : `<p class="mute">Pas encore d'activité enregistrée.</p>`}
        <p class="note">${esc(T.pompes30)} pompes et ${esc(T.rounds30)} rounds sur 30 jours · ${esc(T.clubs)} club(s) · ${esc(T.joueurs)} inscrit(s) au défi. Ces chiffres servent aussi à valoriser l'appli auprès d'un acheteur.</p></div>
      <div class="card" style="margin-top:14px"><h3>Bilan par club (essais)</h3>
        <p class="note">Regroupé selon le « Pour qui » des codes d'invitation. Le chiffre clé d'un essai : les actifs sur 7 jours par rapport aux inscrits.</p>
        ${(g && !g.error && (g.data || []).length) ? `<div class="ad-scroll"><table class="ad-tab"><thead><tr><th>Club</th><th>Inscrits</th><th>Actifs 7 j</th><th>Actifs 30 j</th><th>Activités 30 j</th><th>Rounds 30 j</th><th>Depuis</th></tr></thead><tbody>
          ${g.data.map(r => `<tr><td><b>${esc(r.groupe)}</b></td><td>${esc(r.inscrits)}</td><td>${esc(r.actifs7)}${+r.inscrits ? ` <span class="small mute">(${Math.round(100 * r.actifs7 / r.inscrits)} %)</span>` : ""}</td><td>${esc(r.actifs30)}</td><td>${esc(r.activites30)}</td><td>${esc(r.rounds30)}</td><td>${dfr(r.premier)}</td></tr>`).join("")}</tbody></table></div>` : `<p class="mute">Aucun club en essai pour l'instant. Crée des codes avec le nom du club ci-dessous.</p>`}</div>
      <div class="card" style="margin-top:14px"><h3>Codes d'invitation</h3>
        <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(120px,1fr));align-items:end">
          <div><label for="ad-lib">Pour qui (club, groupe)</label><input id="ad-lib" maxlength="60" placeholder="Ex. Essai – nom du club"></div>
          <div><label for="ad-n">Nombre</label><input id="ad-n" type="number" min="1" max="100" value="20"></div>
          <div><label for="ad-j">Valables (jours)</label><input id="ad-j" type="number" min="1" max="365" value="60"></div>
          <button class="btn" id="ad-gen">Créer</button></div>
        <div id="ad-new"></div>
        <details style="margin-top:10px"><summary>Derniers codes (${(c.data || []).length})</summary>
          <div class="ad-scroll"><table class="ad-tab"><thead><tr><th>Code</th><th>Pour</th><th>Utilisé</th><th>Expire</th></tr></thead><tbody>
          ${(c.data || []).map(k => `<tr><td><code>${esc(k.code)}</code></td><td>${esc(k.libelle || "–")}</td><td>${k.uses}/${k.max_uses}</td><td>${dfr(k.expires_at)}</td></tr>`).join("")}</tbody></table></div></details></div>
      <div class="card" style="margin-top:14px"><div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">Inscrits (${inscrits.length})</h3><button class="small" id="ad-csv">Exporter (CSV)</button></div>
        <input id="ad-q" aria-label="Chercher un inscrit" placeholder="Chercher (e-mail, pseudo, club)…" style="margin:10px 0" value="${esc(filtre)}">
        <div class="ad-scroll" id="ad-list"></div>
        <p class="note">Retirer l'accès empêche la personne d'utiliser l'appli (elle pourra revenir avec un nouveau code). Ses données restent supprimables par elle-même.</p></div>`;
    liste();
  }
  function liste() {
    const box = $("ad-list"); if (!box) return;
    const q = filtre.toLowerCase();
    const rows = inscrits.filter(r => !q || [r.email, r.pseudo, r.club].join(" ").toLowerCase().includes(q));
    box.innerHTML = rows.length ? `<table class="ad-tab"><thead><tr><th>Compte</th><th>Club</th><th>Inscrit</th><th>Activité</th><th>Abonnement</th><th>Accès</th></tr></thead><tbody>
      ${rows.map(r => `<tr><td><b>${esc(r.pseudo || "–")}</b>${r.coach ? ` <span class="chip">coach</span>` : ""}<br><span class="small mute">${esc(r.email)}</span></td><td>${esc(r.club || "–")}</td><td>${dfr(r.inscrit)}</td><td>${ilya(r.activite || r.connexion)}</td>
        <td>${esc(({ active: "Actif", trialing: "Essai", past_due: "En retard", canceled: "Résilié" })[r.abonnement] || "–")}</td>
        <td><button class="small" data-acc="${esc(r.user_id)}" data-on="${r.acces ? 0 : 1}">${r.acces ? "Retirer" : "Rendre l'accès"}</button></td></tr>`).join("")}</tbody></table>` : `<p class="mute">Aucun résultat.</p>`;
  }
  document.addEventListener("input", e => { if (e.target.id === "ad-q") { filtre = e.target.value; liste(); } });
  document.addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.id === "ad-gen") {
      const lib = $("ad-lib").value.trim(), n = +$("ad-n").value, j = +$("ad-j").value, out = $("ad-new");
      if (!lib) { out.innerHTML = `<p class="note">Indique pour qui sont les codes.</p>`; return; }
      b.disabled = true; const r = await sb().rpc("admin_creer_codes", { p_libelle: lib, p_n: n, p_jours: j }); b.disabled = false;
      if (r.error) { out.innerHTML = `<p class="note">Création impossible (1 à 100 codes, 1 à 365 jours).</p>`; return; }
      const codes = (r.data || []).map(x => typeof x === "string" ? x : Object.values(x)[0]);
      out.innerHTML = `<div class="sec" style="margin-top:10px"><b>${codes.length} codes créés pour ${esc(lib)}</b><textarea id="ad-codes" readonly rows="5" style="margin-top:8px">${esc(codes.join("\n"))}</textarea><button class="small" id="ad-copy" style="margin-top:6px">Copier les codes</button></div>`;
    } else if (b.id === "ad-copy") { try { await navigator.clipboard.writeText($("ad-codes").value); b.textContent = "Copié ✓"; } catch (err) { $("ad-codes").select(); } }
    else if (b.id === "ad-csv") {
      const lignes = [["email", "pseudo", "club", "inscrit", "derniere_activite", "abonnement", "acces"], ...inscrits.map(r => [r.email, r.pseudo, r.club, dfr(r.inscrit), r.activite || "", r.abonnement || "", r.acces ? "oui" : "non"])];
      const csv = lignes.map(l => l.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(";")).join("\n");
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" })); a.download = "inscrits.csv"; a.click();
    } else if (b.dataset.acc) {
      b.disabled = true; const r = await sb().rpc("admin_acces", { p_user: b.dataset.acc, p_actif: b.dataset.on === "1" });
      if (!r.error) { const it = inscrits.find(x => x.user_id === b.dataset.acc); if (it) it.acces = b.dataset.on === "1"; liste(); } else b.disabled = false;
    } else if (b.id === "cl-ann-ok") annonceSave();
    else if (b.id === "cl-ann-del") annonceSave(true);
    else if (b.id === "sa-bilan") bilan();
  });

  // ---------- Coach : membres, présences, annonce ----------
  async function renderCoach() {
    const el = $("cl-plus"); if (!el || !A().canEdit || !(await connecte())) return;
    const [m, s] = await Promise.all([sb().rpc("coach_membres"), sb().rpc("coach_seances")]);
    const an = await annonceGet();
    const M = m.data || [], S = s.data || [];
    el.innerHTML = `
      <div class="card" style="margin-top:14px"><h3>Annonce au groupe</h3><p class="note">Visible par tous les élèves dans l'onglet Club et sur l'accueil pendant 30 jours.</p>
        <textarea id="cl-ann" maxlength="280" rows="3" placeholder="Ex. Pas de cours samedi, stage de sparring dimanche 10 h.">${esc(an ? an.texte : "")}</textarea>
        <div class="row" style="margin-top:8px"><button class="btn small" id="cl-ann-ok">Publier</button>${an ? `<button class="small" id="cl-ann-del">Retirer l'annonce</button>` : ""}<span class="note" id="cl-ann-msg"></span></div></div>
      <div class="grid g2" style="margin-top:14px">
        <div class="card"><h3>Membres (${M.length})</h3>${M.length ? `<div class="ad-scroll"><table class="ad-tab"><thead><tr><th>Pseudo</th><th>Points du mois</th><th>Cours (30 j)</th><th>Activité</th></tr></thead><tbody>
          ${M.map(x => `<tr><td><b>${esc(x.pseudo)}</b>${x.partage ? ` <span class="chip" title="Partage son suivi avec toi">suivi</span>` : ""}<br><span class="small mute">${esc(x.club || "")}</span></td><td>${esc(x.pts_mois)}</td><td>${esc(x.cours30)}</td><td>${ilya(x.activite)}</td></tr>`).join("")}</tbody></table></div>` : `<p class="mute">Les élèves apparaissent ici dès qu'ils rejoignent le défi du mois (onglet Club).</p>`}</div>
        <div class="card"><h3>Présences aux cours</h3>${S.length ? `<ul class="log">${S.map(x => `<li><b>${esc(x.titre || "Cours")}</b> · ${new Date(x.debut).toLocaleDateString("fr-FR", { weekday: "short", day: "2-digit", month: "2-digit" })} <span class="mute">· ${x.presents} présent${x.presents > 1 ? "s" : ""}</span></li>`).join("")}</ul>` : `<p class="mute">Crée un code de présence pendant un cours (onglet Club → défi) : les élèves le saisissent et l'historique s'affiche ici.</p>`}</div></div>`;
  }
  async function annonceGet() { try { const d = await A().db.doc("clubinfo/annonce").get(); if (d.exists) { const v = d.data(); if (v && v.texte && Date.now() - v.at < 30 * 864e5) return v; } } catch (e) { } return null; }
  async function annonceSave(retirer) {
    const msg = $("cl-ann-msg");
    try { await A().db.doc("clubinfo/annonce").set(retirer ? { texte: "", at: 0 } : { texte: $("cl-ann").value.trim().slice(0, 280), at: Date.now() }); msg.textContent = retirer ? "Annonce retirée." : "Annonce publiée ✓"; if (retirer) $("cl-ann").value = ""; afficherAnnonce(); }
    catch (e) { msg.textContent = "Échec. Réessaie."; }
  }
  async function afficherAnnonce() {
    if (!(await connecte()) || !A().db) return;
    const an = await annonceGet();
    document.querySelectorAll(".ann-banner").forEach(x => x.remove());
    if (!an) return;
    const html = `<div class="ann-banner" role="status"><b>📣 Annonce du club</b><span>${esc(an.texte)}</span></div>`;
    ["v-accueil", "v-monclub"].forEach(id => { const v = $(id); if (v) v.insertAdjacentHTML("afterbegin", html); });
  }

  // ---------- Kiné, diététicien et bilan ----------
  async function renderSante() {
    const el = $("sa-pros"); if (!el) return;
    let pros = [];
    try { await window.STOffre.load(); pros = (window.STOffre.cfg && window.STOffre.cfg().partenaires) || []; } catch (e) { }
    el.innerHTML = pros.length ? `<ul class="pros">${pros.map(p => `<li><span class="chip">${esc(p.metier)}</span> <b>${esc(p.nom)}</b>${p.contact ? `<br><span class="small">${/^https?:\/\//.test(p.contact) ? `<a href="${esc(p.contact)}" target="_blank" rel="noopener">${esc(p.contact)}</a>` : /^[0-9 +.]{8,}$/.test(p.contact) ? `<a href="tel:${esc(p.contact.replace(/[^0-9+]/g, ""))}">${esc(p.contact)}</a>` : esc(p.contact)}</span>` : ""}${p.note ? `<br><span class="small mute">${esc(p.note)}</span>` : ""}</li>`).join("")}</ul>`
      : `<p class="mute">Ton club n'a pas encore indiqué de professionnels partenaires. Demande conseil à ton coach, ou cherche un kiné du sport ou un diététicien près de chez toi.</p>`;
  }
  function bilan() {
    const S = A().S || {}, p = S.profil || {}, sante = !!(S.consent && S.consent.sante);
    const depuis = Date.now() - 30 * 864e5;
    const logs = (S.logs || []).filter(l => l.ts >= depuis).slice(-40);
    const anas = (S.anas || []).filter(a => a.ts >= depuis).slice(0, 5);
    const ck = S.checkin, d = S.dossier;
    let xp = null; try { xp = window.STXp ? { s: STXp.streak(), l: STXp.level() } : null; } catch (e) { }
    const w = window.open("", "_blank");
    if (!w) { alert("Autorise l'ouverture de fenêtres pour générer le bilan."); return; }
    const li = a => a.length ? `<ul>${a.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : "<p>–</p>";
    w.document.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Bilan d'entraînement – ${esc(p.pseudo || "élève")}</title>
      <style>body{font:14px/1.5 Arial,sans-serif;color:#111;max-width:760px;margin:24px auto;padding:0 16px}h1{font-size:22px;margin:0}h2{font-size:16px;border-bottom:2px solid #e0161b;padding-bottom:3px;margin-top:22px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccc;padding:5px 7px;text-align:left;font-size:13px}.m{color:#555;font-size:12px}.b{margin-top:28px;padding:10px;border:1px solid #ccc;font-size:12px;color:#444}@media print{button{display:none}}</style></head><body>
      <button id="bl-print" style="float:right;padding:8px 14px">Imprimer ou enregistrer en PDF</button>
      <h1>Bilan d'entraînement</h1><p class="m">Généré le ${new Date().toLocaleDateString("fr-FR")} par l'élève depuis l'application Shadow Training · période : 30 derniers jours</p>
      <h2>Profil</h2><table><tr><th>Pseudo</th><td>${esc(p.pseudo || "–")}</td><th>Tranche d'âge</th><td>${esc(p.age || "–")}</td></tr><tr><th>Discipline</th><td>${esc(p.disc || "–")}</td><th>Niveau</th><td>${esc(p.niv || "–")}</td></tr><tr><th>Objectif</th><td>${esc(p.obj || "–")}</td><th>Séances / semaine</th><td>${esc(p.dispo || "–")}</td></tr>
      ${sante ? `<tr><th>Antécédents, blessures</th><td colspan="3">${esc(p.bless || "Aucun déclaré")}${p.bstat ? " · " + esc(p.bstat) : ""}</td></tr>` : ""}${p.diet ? `<tr><th>Alimentation</th><td colspan="3">${esc(p.diet)}</td></tr>` : ""}</table>
      ${xp ? `<p>Régularité : série de <b>${xp.s} jour(s)</b> · niveau ${esc(xp.l.n)} (${esc(xp.l.name)}).</p>` : ""}
      ${ck ? `<h2>Dernier check-in (${new Date(ck.ts).toLocaleDateString("fr-FR")})</h2><p>Énergie ${ck.fat}/5 · sommeil ${ck.som}/5 · stress ${ck.str}/5${sante && ck.dou ? ` · douleur : ${esc(ck.dou)}${ck.zone ? " (" + esc(ck.zone) + ")" : ""}` : ""}</p>` : ""}
      <h2>Performances notées</h2>${logs.length ? `<table><tr><th>Date</th><th>Exercice</th><th>Valeur</th><th>Note</th></tr>${logs.map(l => `<tr><td>${new Date(l.ts).toLocaleDateString("fr-FR")}</td><td>${esc(l.ex)}</td><td>${esc(l.val)}</td><td>${esc(l.note || "")}</td></tr>`).join("")}</table>` : "<p>Aucune performance notée sur la période.</p>"}
      ${anas.length ? `<h2>Analyses vidéo</h2>${anas.map(a => `<p><b>${new Date(a.ts).toLocaleDateString("fr-FR")}</b> · ${esc(a.what || a.disc || "")} · note ${esc(a.note ?? "–")}/100<br>${esc(a.resume || "")}</p>`).join("")}` : ""}
      ${d ? `<h2>Dossier de progression</h2><p><b>Points forts</b></p>${li(d.competences || [])}<p><b>Points à travailler</b></p>${li(d.faiblesses || [])}` : ""}
      <div class="b">Document généré et transmis par l'élève lui-même. Informations déclaratives issues d'une application d'entraînement : ce n'est pas un dossier médical et cela ne remplace pas l'examen d'un professionnel de santé.</div>
      </body></html>`);
    w.document.close();
    try { w.document.getElementById("bl-print").addEventListener("click", () => w.print()); } catch (e) { }
  }

  addEventListener("hashchange", () => { const h = location.hash; if (h === "#admin") renderAdmin(); else if (h === "#club") renderCoach(); else if (h === "#sante") renderSante(); else if (h === "#accueil" || h === "#monclub" || !h) afficherAnnonce(); });
  setTimeout(() => { initAdmin(); afficherAnnonce(); const h = location.hash; if (h === "#club") renderCoach(); if (h === "#sante") renderSante(); }, 1800);
  try { if (sb()) sb().auth.onAuthStateChange(() => setTimeout(() => { initAdmin(); afficherAnnonce(); }, 600)); } catch (e) { }
  window.STPro = { renderAdmin, renderCoach, renderSante, bilan };
})();
