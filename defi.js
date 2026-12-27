// © 2026 Zenaghi Belarbi. Tous droits réservés. Reproduction ou réutilisation interdite sans autorisation écrite.
// Shadow Training : défi inter-clubs (classement de la semaine).
// Points gagnés seulement par des activités faites dans l'appli ; barème et plafonds quotidiens vérifiés sur le serveur.
// Inscription volontaire : seuls le pseudo et le club sont visibles des autres.
(() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const LOC = () => { try { return localStorage.getItem("st_local") === "1"; } catch (e) { return true; } };
  const sb = () => window.ST_SB;
  const BONUS_OLD = ["🥊 Semaine du shadow : les rounds du minuteur comptent double", "💪 Semaine du renfo : les séances de renfo comptent double", "🎥 Semaine de la technique : les rounds en correction en direct comptent double", "📝 Semaine de la régularité : le check-in du jour compte triple"];
  const BAREME = [["Défi Commando terminé (confirmés)", "100 pts", "1 par jour"], ["Pompe comptée par la caméra", "1 pt", "500 par jour"], ["Squat compté par la caméra", "0,5 pt", "800 par jour"], ["Round terminé au minuteur", "10 pts", "12 par jour"], ["Round en correction en direct (1 min min.)", "15 pts", "6 par jour"], ["Séance de renfo guidée", "30 pts", "2 par jour"], ["Étape du parcours débutant", "20 pts", "3 par jour"], ["Check-in du jour", "5 pts", "1 par jour"]];
  const ERR = { pseudo_invalide: "Pseudo de 2 à 24 caractères : lettres, chiffres, espace, point, tiret.", trop_de_propositions: "Tu as déjà 2 clubs en attente de validation.", club_inconnu: "Ce club n'existe pas encore.", non_connecte: "Connecte-toi pour participer." };
  let data = null, clubs = [], editing = false;

  async function loggedIn() { try { if (LOC() || !sb()) return false; const { data: s } = await sb().auth.getSession(); return !!(s && s.session); } catch (e) { return false; } }

  async function load() {
    if (!(await loggedIn())) { data = null; return; }
    const [r, c] = await Promise.all([sb().rpc("app_defi_classement"), sb().from("app_clubs").select("id,nom,ville,valide").order("nom")]);
    data = r.error ? null : r.data; clubs = c.error ? [] : c.data || [];
  }

  function podium(i) { return ["🥇", "🥈", "🥉"][i] || `${i + 1}.`; }

  const CATS = [["general", "🏆 Général", "pts/membre"], ["pompes", "💪 Pompes", "pompes"], ["squats", "🦵 Squats", "squats"], ["rounds", "🥊 Rounds", "rounds"], ["renfo", "🔥 Renfo", "séances"], ["cours", "📅 Présences", "cours"], ["commando", "🎖️ Commando", "défis"]];
  let cat = "general";
  const moisNom = d => new Date(d + "T12:00:00").toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  function list(rows, unit, mine) {
    if (!rows || !rows.length) return `<p class="mute">Personne encore ce mois-ci : sois le premier !</p>`;
    return `<ol class="dc-list">${rows.map((c, i) => `<li class="${c.nom === mine ? "mine" : ""}"><span class="dc-r">${podium(i)}</span><span class="dc-n"><b>${esc(c.nom)}</b><span class="small mute">${esc(c.ville || "")}${c.actifs != null ? ` · ${esc(c.actifs)} actif${c.actifs > 1 ? "s" : ""} · ${esc(c.total)} pts` : ""}</span></span><span class="dc-v">${esc(c.v ?? c.moyenne)}<small> ${unit}</small></span></li>`).join("")}</ol>`;
  }
  function champions(p) {
    if (!p) return "";
    const w = CATS.map(([k, t, u]) => { const r = (p[k] || [])[0]; return r ? `<li>${t} : <b>${esc(r.nom)}</b> <span class="mute">(${esc(r.v ?? r.moyenne)} ${u})</span></li>` : ""; }).join("");
    const j = (p.joueurs || [])[0];
    if (!w && !j) return "";
    return `<div class="dc-champ"><b>🏅 Résultats de ${esc(moisNom(p.debut))}</b><ul>${w}${j ? `<li>⭐ Meilleur combattant : <b>${esc(j.pseudo)}</b> <span class="mute">(${esc(j.club || "sans club")}, ${esc(j.pts)} pts)</span></li>` : ""}</ul></div>`;
  }

  async function render() {
    const root = $("dc-root"); if (!root) return;
    const ok = await loggedIn();
    if (!ok) {
      root.innerHTML = `<div class="card dc"><h3>🏆 Défi inter-clubs du mois</h3><p>Chaque mois, les clubs s'affrontent : le plus de pompes, de squats, de rounds, de séances de renfo… Résultats le 1er de chaque mois.</p>
        ${demoTable()}<p class="note">Exemple. Crée ton compte pour défendre les couleurs de ton club.</p></div>`; return;
    }
    if (!data) await load();
    if (!data) { root.innerHTML = `<div class="card dc"><h3>🏆 Défi inter-clubs</h3><p class="mute">Classement indisponible pour le moment.</p></div>`; return; }
    const cur = data.courant || {}, me = cur.moi;
    if (!data.inscrit || editing) { root.innerHTML = `<div class="card dc"><h3>🏆 Défi inter-clubs du mois</h3>${champions(data.precedent)}${formHtml(me)}${editing ? "" : coursHtml()}</div>`; return; }
    const jours = Math.max(0, Math.ceil((new Date(data.fin + "T00:00:00") - new Date()) / 86400000));
    const C = CATS.find(c => c[0] === cat);
    const rank = (cur.general || []).findIndex(c => c.nom === me.club);
    root.innerHTML = `<div class="card dc"><div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">🏆 Défi inter-clubs du mois</h3><button type="button" class="small" id="dc-edit">Modifier</button></div>
      <p class="small mute">${esc(moisNom(cur.debut))} · résultats le 1er ${esc(new Date(data.fin + "T12:00:00").toLocaleDateString("fr-FR", { month: "long" }))} (dans ${jours} jour${jours > 1 ? "s" : ""})</p>
      ${champions(data.precedent)}
      <div class="dc-me"><div><b>${esc(me.pseudo)}</b><span class="small mute">${me.club ? esc(me.club) : data.club_attente ? esc(data.club_attente) + " (en attente de validation)" : "Sans club"}</span><span class="small">💪 ${esc(me.pompes)} · 🦵 ${esc(me.squats)} · 🥊 ${esc(me.rounds)} rounds · 🔥 ${esc(me.renfo)} renfo · 📅 ${esc(me.cours || 0)} cours · 🎖️ ${esc(me.commando || 0)} commando</span></div><div class="dc-pts">${esc(me.pts)}<span> pts</span></div></div>
      ${rank >= 0 ? `<p class="small">Ton club est <b>${rank + 1}${rank ? "e" : "er"}</b> au classement général. Chaque série compte !</p><button type="button" class="small" data-share-club data-club="${esc(me.club)}" data-rank="${rank + 1}${rank ? "e" : "er"}" data-pts="${esc((cur.general[rank] || {}).moyenne ?? "")}">📸 Partager le classement de mon club</button>` : ""}
      <div class="dc-tabs">${CATS.map(([k, t]) => `<button type="button" data-cat="${k}" class="small${k === cat ? " on" : ""}">${t}</button>`).join("")}</div>
      ${list(cur[cat], C[2], me.club)}
      ${cat === "general" ? `<p class="note">Général : moyenne de points par membre actif, pour qu'un petit club puisse battre un grand. Les autres catégories comptent le total du club.</p>` : cat === "pompes" || cat === "squats" ? `<p class="note">Seules les répétitions comptées par la caméra (Vidéo → Correction en direct → Compteur de ${cat}) sont prises en compte.</p>` : ""}
      <h4>Top combattants du mois</h4>
      ${(cur.joueurs || []).length ? `<ol class="dc-list">${cur.joueurs.map((j, i) => `<li class="${j.pseudo === me.pseudo ? "mine" : ""}"><span class="dc-r">${podium(i)}</span><span class="dc-n"><b>${esc(j.pseudo)}</b><span class="small mute">${esc(j.club || "Sans club")} · 💪 ${esc(j.pompes)} · 🦵 ${esc(j.squats)}</span></span><span class="dc-v">${esc(j.pts)}<small> pts</small></span></li>`).join("")}</ol>` : `<p class="mute">Personne encore ce mois-ci.</p>`}
      <details class="dc-bar"><summary>Comment gagner des points ?</summary><ul>${BAREME.map(x => `<li>${esc(x[0])} : <b>${x[1]}</b> <span class="mute">(${esc(x[2])} maximum)</span></li>`).join("")}</ul><p class="small">Seules les activités faites dans l'appli comptent, avec un maximum par jour vérifié par le serveur : impossible de gonfler les chiffres.</p></details>
      ${coursHtml()}
      ${adminHtml()}
      <div class="row" style="margin-top:10px"><a class="btn small" href="#analyse" style="text-decoration:none;padding:9px 14px;border-radius:12px">Compter mes pompes</a><a class="small" href="#rounds" style="padding:8px 12px">Lancer des rounds</a><a class="small" href="#ecran" style="padding:8px 12px">📺 Écran du club (TV)</a></div></div>`;
  }

  // Séance collective : le coach affiche un code, les élèves présents le saisissent
  let seance = null;
  function coursHtml() {
    const coach = window.STApp && STApp.canEdit;
    return `<div class="dc-cours"><h4>📅 Cours collectif</h4>
      <form id="dc-code" class="row" style="gap:8px"><input id="dc-c" inputmode="numeric" maxlength="6" placeholder="Code à 6 chiffres donné par le coach" style="flex:1;min-width:0"><button class="btn small" type="submit">Valider</button></form>
      <p class="small mute">Tu étais au cours ? Entre le code affiché par ton coach : ta présence et le travail de la séance (rounds, pompes, squats) sont ajoutés à ton score. Valable le jour du cours.</p><p class="note" id="dc-cout"></p>
      ${coach ? `<details class="dc-lance"${seance ? " open" : ""}><summary><b>Coach : lancer une séance collective</b></summary>
        ${seance ? `<div class="dc-bigcode">${esc(seance.code)}</div><p class="small" style="text-align:center">Affiche ce code à tes élèves. Valable jusqu'à ${new Date(seance.expire).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}.</p><div id="dc-pres"></div><div class="row"><button type="button" class="small" id="dc-refresh">Actualiser les présents</button><button type="button" class="small" id="dc-newseance">Nouvelle séance</button></div>`
        : `<form id="dc-sf"><label>Titre</label><input id="dc-st" maxlength="80" placeholder="Ex. Boxe débutants du lundi" required>
          <div class="grid" style="grid-template-columns:repeat(3,minmax(0,1fr));gap:8px"><div><label>Rounds</label><input id="dc-sr" type="number" min="0" max="15" value="6"></div><div><label>Pompes</label><input id="dc-sp" type="number" min="0" max="300" value="50"></div><div><label>Squats</label><input id="dc-ss" type="number" min="0" max="400" value="50"></div></div>
          <p class="note">Indique ce que chaque élève a fait pendant le cours. Plafonds : 15 rounds, 300 pompes, 400 squats par séance.</p><button class="btn" type="submit">Créer le code</button></form>`}</details>` : ""}</div>`;
  }
  async function presents() {
    const el = $("dc-pres"); if (!el || !seance) return;
    const r = await sb().rpc("app_seance_presents", { p_id: seance.id });
    const l = r.data || []; el.innerHTML = `<p class="small"><b>${l.length} présent${l.length > 1 ? "s" : ""}</b>${l.length ? " : " + l.map(x => esc(x.pseudo)).join(", ") : ""}</p>`;
  }
  const CERR = { code_invalide: "Code inconnu ou expiré. Vérifie les chiffres avec ton coach.", deja_valide: "Tu as déjà validé ce cours 👍", trop_de_seances: "Maximum 2 cours collectifs par jour.", reserve_coach: "Réservé au coach." };

  function adminHtml() {
    if (!(window.STApp && STApp.canEdit)) return "";
    const p = clubs.filter(c => !c.valide);
    return p.length ? `<div class="dc-admin"><h4>Clubs à valider (coach)</h4>${p.map(c => `<div class="row" style="justify-content:space-between;align-items:center;margin:4px 0"><span>${esc(c.nom)} <span class="mute small">${esc(c.ville || "")}</span></span><span><button type="button" class="small" data-ok="${esc(c.id)}">Valider</button> <button type="button" class="small" data-del="${esc(c.id)}">Refuser</button></span></div>`).join("")}</div>` : "";
  }
  function formHtml(me) {
    const valid = clubs.filter(c => c.valide);
    return `<p>Rejoins le classement de la semaine : tes rounds, tes séances de renfo et ton parcours rapportent des points à ton club.</p>
      <form id="dc-f"><label for="dc-ps">Ton pseudo (visible par les autres, pas ton vrai nom)</label><input id="dc-ps" maxlength="24" required value="${esc(me ? me.pseudo : "")}" placeholder="Ex. Zena13">
      <label for="dc-club">Ton club</label><select id="dc-club"><option value="">Sans club (classement des combattants seulement)</option>${valid.map(c => `<option value="${esc(c.id)}"${me && me.club === c.nom ? " selected" : ""}>${esc(c.nom)}${c.ville ? " · " + esc(c.ville) : ""}</option>`).join("")}<option value="new">+ Mon club n'est pas dans la liste</option></select>
      <div id="dc-new" hidden><label for="dc-nn">Nom du club</label><input id="dc-nn" maxlength="60"><label for="dc-nv">Ville</label><input id="dc-nv" maxlength="40"><p class="note">Le club apparaîtra dans le classement une fois validé.</p></div>
      <label class="row" style="margin-top:10px"><input type="checkbox" id="dc-notif" style="width:auto;min-height:0"> Recevoir les résultats du mois par e-mail (le 1er de chaque mois, désinscription possible à tout moment).</label>
      <label class="row" style="margin-top:6px"><input type="checkbox" id="dc-ok" required style="width:auto;min-height:0"> J'accepte que mon pseudo, mon club et mes points de la semaine soient visibles des autres participants.</label>
      <div class="row" style="margin-top:10px"><button class="btn" type="submit">${me ? "Enregistrer" : "Je participe"}</button>${me ? `<button type="button" id="dc-cancel">Annuler</button><button type="button" id="dc-quit" class="small">Quitter le défi</button>` : ""}</div><p class="note" id="dc-out"></p></form>`;
  }

  function demoTable() {
    const ex = [["Shadow Training Club", "Pélissanne", "4 820 pompes"], ["Club exemple A", "Salon-de-Provence", "4 310 pompes"], ["Club exemple B", "Lançon", "3 150 pompes"]];
    return `<ol class="dc-list">${ex.map((c, i) => `<li><span class="dc-r">${podium(i)}</span><span class="dc-n"><b>${c[0]}</b><span class="small mute">${c[1]}</span></span><span class="dc-v" style="font-size:18px">${c[2]}</span></li>`).join("")}</ol>`;
  }

  // Points : chaque module de l'appli envoie un évènement « st-points »
  addEventListener("st-points", async e => {
    const d = e.detail || {}; if (!(await loggedIn())) return;
    try { const r = await sb().rpc("app_defi_points", { p_kind: d.kind, p_n: d.n || 1 }); if (!r.error && r.data && r.data.ajoute > 0) { data = null; toast(`+ points pour ton club 🏆`); } } catch (er) { }
  });
  function toast(t) { let el = $("dc-toast"); if (!el) { el = document.createElement("div"); el.id = "dc-toast"; document.body.appendChild(el); } el.textContent = t; el.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("on"), 2500); }

  document.addEventListener("change", e => { if (e.target.id === "dc-club") $("dc-new").hidden = e.target.value !== "new"; });
  document.addEventListener("submit", async e => {
    if (e.target.id === "dc-code") {
      e.preventDefault(); const out = $("dc-cout"), code = $("dc-c").value.replace(/\D/g, "");
      if (code.length !== 6) { out.textContent = "Le code fait 6 chiffres."; return; }
      const r = await sb().rpc("app_seance_valider", { p_code: code });
      if (r.error) { const k = Object.keys(CERR).find(x => String(r.error.message).includes(x)); out.textContent = k ? CERR[k] : "Validation impossible. Réessaie."; return; }
      const d = r.data; data = null; await render(); toast(`✅ ${d.titre} validé !`); try { dispatchEvent(new CustomEvent("st-xp", { detail: { kind: "cours", n: 1 } })); } catch (er) { }
      const o2 = $("dc-cout"); if (o2) o2.textContent = `Présence enregistrée : ${d.rounds} rounds, ${d.pompes} pompes, ${d.squats} squats ajoutés.`;
      return;
    }
    if (e.target.id === "dc-sf") {
      e.preventDefault();
      const r = await sb().rpc("app_seance_creer", { p_titre: $("dc-st").value.trim(), p_rounds: +$("dc-sr").value || 0, p_pompes: +$("dc-sp").value || 0, p_squats: +$("dc-ss").value || 0, p_heures: 3 });
      if (r.error) { toast("Création impossible."); return; }
      seance = r.data; await render(); presents(); return;
    }
    if (e.target.id !== "dc-f") return; e.preventDefault();
    const v = $("dc-club").value, out = $("dc-out");
    const args = { p_notif: !!($("dc-notif") && $("dc-notif").checked), p_pseudo: $("dc-ps").value.trim(), p_club: v && v !== "new" ? v : null, p_nouveau_club: v === "new" ? $("dc-nn").value.trim() : null, p_ville: v === "new" ? $("dc-nv").value.trim() : null };
    if (v === "new" && !args.p_nouveau_club) { out.textContent = "Indique le nom du club."; return; }
    const r = await sb().rpc("app_defi_inscription", args);
    if (r.error) { const k = Object.keys(ERR).find(x => String(r.error.message).includes(x)); out.textContent = k ? ERR[k] : "Inscription impossible pour le moment. Réessaie."; return; }
    editing = false; data = null; render();
  });
  document.addEventListener("click", async e => {
    const b = e.target.closest("#dc-root button"); if (!b) return;
    if (b.dataset.cat) { cat = b.dataset.cat; render(); }
    else if (b.id === "dc-refresh") presents();
    else if (b.id === "dc-newseance") { seance = null; render(); }
    else if (b.id === "dc-edit") { editing = true; if (!clubs.length) await load(); render(); }
    else if (b.id === "dc-cancel") { editing = false; render(); }
    else if (b.dataset.ok) { await sb().from("app_clubs").update({ valide: true }).eq("id", b.dataset.ok); data = null; await load(); render(); }
    else if (b.dataset.del) { await sb().from("app_clubs").delete().eq("id", b.dataset.del); data = null; await load(); render(); }
    else if (b.id === "dc-quit") { await sb().from("app_joueurs").delete().eq("user_id", (await sb().auth.getUser()).data.user.id); editing = false; data = null; render(); }
  });
  addEventListener("hashchange", () => { if (location.hash === "#monclub") { data = null; render(); } });
  window.STDefi = { render };
  setTimeout(() => { if (location.hash === "#monclub") render(); }, 1500);
})();
