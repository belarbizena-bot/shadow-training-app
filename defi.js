// Shadow Training : défi inter-clubs (classement de la semaine).
// Points gagnés seulement par des activités faites dans l'appli ; barème et plafonds quotidiens vérifiés sur le serveur.
// Inscription volontaire : seuls le pseudo et le club sont visibles des autres.
(() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const LOC = () => { try { return localStorage.getItem("st_local") === "1"; } catch (e) { return true; } };
  const sb = () => window.ST_SB;
  const BONUS = ["🥊 Semaine du shadow : les rounds du minuteur comptent double", "💪 Semaine du renfo : les séances de renfo comptent double", "🎥 Semaine de la technique : les rounds en correction en direct comptent double", "📝 Semaine de la régularité : le check-in du jour compte triple"];
  const BAREME = [["Round terminé au minuteur", 10, "12 par jour"], ["Round en correction en direct (1 min min.)", 15, "6 par jour"], ["Séance de renfo guidée", 30, "2 par jour"], ["Étape du parcours débutant", 20, "3 par jour"], ["Check-in du jour", 5, "1 par jour"]];
  const ERR = { pseudo_invalide: "Pseudo de 2 à 24 caractères : lettres, chiffres, espace, point, tiret.", trop_de_propositions: "Tu as déjà 2 clubs en attente de validation.", club_inconnu: "Ce club n'existe pas encore.", non_connecte: "Connecte-toi pour participer." };
  let data = null, clubs = [], editing = false;

  async function loggedIn() { try { if (LOC() || !sb()) return false; const { data: s } = await sb().auth.getSession(); return !!(s && s.session); } catch (e) { return false; } }

  async function load() {
    if (!(await loggedIn())) { data = null; return; }
    const [r, c] = await Promise.all([sb().rpc("app_defi_classement"), sb().from("app_clubs").select("id,nom,ville,valide").order("nom")]);
    data = r.error ? null : r.data; clubs = c.error ? [] : c.data || [];
  }

  function podium(i) { return ["🥇", "🥈", "🥉"][i] || `${i + 1}.`; }

  async function render() {
    const root = $("dc-root"); if (!root) return;
    const ok = await loggedIn();
    if (!ok) {
      root.innerHTML = `<div class="card dc"><h3>🏆 Défi inter-clubs</h3><p>Chaque semaine, les clubs s'affrontent : chaque round, séance de renfo ou étape du parcours rapporte des points à ton club.</p>
        ${demoTable()}<p class="note">Exemple. Crée ton compte pour défendre les couleurs de ton club.</p></div>`; return;
    }
    if (!data) await load();
    const me = data && data.moi;
    if (!me || editing) { root.innerHTML = `<div class="card dc"><h3>🏆 Défi inter-clubs</h3>${formHtml(me)}</div>`; return; }
    const b = BONUS[data.bonus] || "";
    const myClubRank = (data.clubs || []).findIndex(c => c.nom === me.club);
    root.innerHTML = `<div class="card dc"><div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">🏆 Défi inter-clubs</h3><button type="button" class="small" id="dc-edit">Modifier</button></div>
      <p class="small mute">Semaine du ${new Date(data.semaine).toLocaleDateString("fr-FR")} · fin dimanche minuit</p>
      <div class="dc-bonus">${esc(b)}</div>
      <div class="dc-me"><div><b>${esc(me.pseudo)}</b><span class="small mute">${me.club ? esc(me.club) + (me.club_valide ? "" : " (en attente de validation)") : "Sans club"}</span></div><div class="dc-pts">${esc(me.pts)}<span> pts</span></div></div>
      ${myClubRank >= 0 ? `<p class="small">Ton club est <b>${myClubRank + 1}${myClubRank ? "e" : "er"}</b> cette semaine. Chaque séance compte !</p>` : ""}
      <h4>Classement des clubs</h4>
      ${(data.clubs || []).length ? `<ol class="dc-list">${data.clubs.map((c, i) => `<li class="${c.nom === me.club ? "mine" : ""}"><span class="dc-r">${podium(i)}</span><span class="dc-n"><b>${esc(c.nom)}</b><span class="small mute">${esc(c.ville || "")} · ${esc(c.actifs)} actif${c.actifs > 1 ? "s" : ""} · ${esc(c.total)} pts au total</span></span><span class="dc-v">${esc(c.moyenne)}<small> pts/membre</small></span></li>`).join("")}</ol>` : `<p class="mute">Aucun point cette semaine : sois le premier !</p>`}
      <p class="note">Les clubs sont classés par moyenne de points par membre actif : un petit club peut battre un grand.</p>
      <h4>Top combattants</h4>
      ${(data.joueurs || []).length ? `<ol class="dc-list">${data.joueurs.map((j, i) => `<li class="${j.pseudo === me.pseudo ? "mine" : ""}"><span class="dc-r">${podium(i)}</span><span class="dc-n"><b>${esc(j.pseudo)}</b><span class="small mute">${esc(j.club || "Sans club")}</span></span><span class="dc-v">${esc(j.pts)}<small> pts</small></span></li>`).join("")}</ol>` : `<p class="mute">Personne encore cette semaine.</p>`}
      <details class="dc-bar"><summary>Comment gagner des points ?</summary><ul>${BAREME.map(x => `<li>${esc(x[0])} : <b>${x[1]} pts</b> <span class="mute">(${esc(x[2])} maximum)</span></li>`).join("")}</ul><p class="small">Seules les activités faites dans l'appli comptent, avec un maximum par jour : pas de triche possible en gonflant les chiffres.</p></details>
      ${adminHtml()}
      <div class="row" style="margin-top:10px"><a class="btn small" href="#rounds" style="text-decoration:none">Lancer des rounds</a><a class="small" href="#debuter" style="padding:8px 12px">Séance de renfo</a></div></div>`;
  }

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
      <label class="row" style="margin-top:10px"><input type="checkbox" id="dc-ok" required style="width:auto;min-height:0"> J'accepte que mon pseudo, mon club et mes points de la semaine soient visibles des autres participants.</label>
      <div class="row" style="margin-top:10px"><button class="btn" type="submit">${me ? "Enregistrer" : "Je participe"}</button>${me ? `<button type="button" id="dc-cancel">Annuler</button><button type="button" id="dc-quit" class="small">Quitter le défi</button>` : ""}</div><p class="note" id="dc-out"></p></form>`;
  }

  function demoTable() {
    const ex = [["Shadow Training Club", "Pélissanne", 410], ["Club exemple A", "Salon-de-Provence", 365], ["Club exemple B", "Lançon", 290]];
    return `<ol class="dc-list">${ex.map((c, i) => `<li><span class="dc-r">${podium(i)}</span><span class="dc-n"><b>${c[0]}</b><span class="small mute">${c[1]}</span></span><span class="dc-v">${c[2]}<small> pts/membre</small></span></li>`).join("")}</ol>`;
  }

  // Points : chaque module de l'appli envoie un évènement « st-points »
  addEventListener("st-points", async e => {
    const d = e.detail || {}; if (!(await loggedIn())) return;
    try { const r = await sb().rpc("app_defi_points", { p_kind: d.kind, p_n: d.n || 1 }); if (!r.error && r.data && r.data.ajoute > 0) { data = null; toast(`+ points pour ton club 🏆`); } } catch (er) { }
  });
  function toast(t) { let el = $("dc-toast"); if (!el) { el = document.createElement("div"); el.id = "dc-toast"; document.body.appendChild(el); } el.textContent = t; el.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("on"), 2500); }

  document.addEventListener("change", e => { if (e.target.id === "dc-club") $("dc-new").hidden = e.target.value !== "new"; });
  document.addEventListener("submit", async e => {
    if (e.target.id !== "dc-f") return; e.preventDefault();
    const v = $("dc-club").value, out = $("dc-out");
    const args = { p_pseudo: $("dc-ps").value.trim(), p_club: v && v !== "new" ? v : null, p_nouveau_club: v === "new" ? $("dc-nn").value.trim() : null, p_ville: v === "new" ? $("dc-nv").value.trim() : null };
    if (v === "new" && !args.p_nouveau_club) { out.textContent = "Indique le nom du club."; return; }
    const r = await sb().rpc("app_defi_inscription", args);
    if (r.error) { const k = Object.keys(ERR).find(x => String(r.error.message).includes(x)); out.textContent = k ? ERR[k] : "Inscription impossible pour le moment. Réessaie."; return; }
    editing = false; data = null; render();
  });
  document.addEventListener("click", async e => {
    const b = e.target.closest("#dc-root button"); if (!b) return;
    if (b.id === "dc-edit") { editing = true; if (!clubs.length) await load(); render(); }
    else if (b.id === "dc-cancel") { editing = false; render(); }
    else if (b.dataset.ok) { await sb().from("app_clubs").update({ valide: true }).eq("id", b.dataset.ok); data = null; await load(); render(); }
    else if (b.dataset.del) { await sb().from("app_clubs").delete().eq("id", b.dataset.del); data = null; await load(); render(); }
    else if (b.id === "dc-quit") { await sb().from("app_joueurs").delete().eq("user_id", (await sb().auth.getUser()).data.user.id); editing = false; data = null; render(); }
  });
  addEventListener("hashchange", () => { if (location.hash === "#progres") { data = null; render(); } });
  window.STDefi = { render };
  setTimeout(() => { if (location.hash === "#progres") render(); }, 1500);
})();
