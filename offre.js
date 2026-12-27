// © 2026 Zenaghi Belarbi. Tous droits réservés. Reproduction ou réutilisation interdite sans autorisation écrite.
// Shadow Training : page « Cours et tarifs » du club.
// Planning, tranches d'âge, public (mixte, femmes, hommes, enfants, ados), tarifs et ce qui est inclus.
// Données : app_shared "clubinfo/config" (lecture pour tous les connectés, modification par le coach seulement, RLS).
// Demandes d'essai : app_shared "essais/<uid>_<horodatage>" (l'élève voit les siennes, le coach voit tout).
// Aucun paiement ici : le paiement en ligne passera par Stripe (page sécurisée) avec validation serveur.
(() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const A = () => window.STApp || {};
  const JOURS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
  const PUBLICS = ["Mixte", "Femmes", "Hommes", "Enfants", "Ados"];
  const DEMO = {
    demo: true,
    infos: { nom: "Shadow Training Club", adresse: "", contact: "", essai: "Premier cours d'essai gratuit, sans engagement.", paiement: "Règlement au club (espèces, chèque, carte). Paiement en ligne bientôt disponible." },
    cours: [
      { j: 1, h: "18:30", d: 60, t: "Boxe anglaise débutants", disc: "Boxe anglaise", niv: "Débutant", pub: "Mixte", age: "14 ans et +", places: 16 },
      { j: 1, h: "19:45", d: 75, t: "Kick-boxing tous niveaux", disc: "Kick-boxing", niv: "Tous niveaux", pub: "Mixte", age: "16 ans et +", places: 18 },
      { j: 2, h: "17:45", d: 60, t: "Boxe éducative enfants", disc: "Boxe anglaise", niv: "Débutant", pub: "Enfants", age: "8 à 12 ans", places: 14 },
      { j: 2, h: "19:15", d: 60, t: "Boxe et cardio-boxe féminine", disc: "Boxe anglaise", niv: "Tous niveaux", pub: "Femmes", age: "16 ans et +", places: 16 },
      { j: 3, h: "18:30", d: 90, t: "MMA tous niveaux", disc: "MMA", niv: "Tous niveaux", pub: "Mixte", age: "16 ans et +", places: 16 },
      { j: 4, h: "19:00", d: 90, t: "Boxe anglaise confirmés et sparring", disc: "Boxe anglaise", niv: "Confirmé", pub: "Mixte", age: "16 ans et +", places: 14 },
      { j: 5, h: "18:30", d: 60, t: "Self-défense", disc: "Self-défense", niv: "Tous niveaux", pub: "Mixte", age: "14 ans et +", places: 18 },
      { j: 6, h: "10:00", d: 75, t: "Muay-thaï tous niveaux", disc: "Muay-thaï", niv: "Tous niveaux", pub: "Mixte", age: "14 ans et +", places: 16 },
      { j: 6, h: "11:30", d: 60, t: "Boxe ados", disc: "Boxe anglaise", niv: "Tous niveaux", pub: "Ados", age: "12 à 16 ans", places: 14 }
    ],
    tarifs: [
      { n: "Cours d'essai", p: "0", per: "1 cours", eng: "Sans engagement", inc: ["1 cours au choix", "Gants et protections prêtés", "Bilan avec le coach"] },
      { n: "Carte 10 séances", p: "90", per: "valable 3 mois", eng: "Sans engagement", inc: ["10 cours mixtes au choix", "Appli : minuteur, techniques, correction en direct"] },
      { n: "Mensuel", p: "39", per: "par mois", eng: "Sans engagement, résiliable chaque mois", star: true, inc: ["Cours illimités", "Appli complète et coach IA", "10 analyses vidéo IA par mois", "Suivi personnalisé par le coach"] },
      { n: "Annuel", p: "330", per: "par an (27,50 €/mois)", eng: "Engagement 12 mois", inc: ["Tout le mensuel", "Licence fédérale et assurance incluses", "T-shirt du club", "1 stage par trimestre"] },
      { n: "Enfants et ados", p: "250", per: "par an", eng: "Engagement saison", inc: ["Cours enfants ou ados", "Licence et assurance incluses", "Encadrement par un entraîneur diplômé"] }
    ]
  };
  let CFG = null, filtre = { pub: "Tous", disc: "Toutes" };
  const LOC = () => { try { return localStorage.getItem("st_local") === "1"; } catch (e) { return true; } };
  const LSK = "st_clubinfo";

  async function load() {
    try {
      if (A().db && !LOC()) { const s = await A().db.doc("clubinfo/config").get(); if (s.exists) { CFG = s.data(); return CFG; } }
      const l = localStorage.getItem(LSK); if (l) { CFG = JSON.parse(l); return CFG; }
    } catch (e) { }
    CFG = DEMO; return CFG;
  }
  const cfg = () => CFG || DEMO;

  // Prochaines séances sur 7 jours, triées par date
  function prochaines(list) {
    const now = new Date(), out = [];
    for (let k = 0; k < 7; k++) {
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + k);
      for (const c of list) {
        if (+c.j !== day.getDay()) continue;
        const [hh, mm] = String(c.h || "0:0").split(":").map(Number);
        const at = new Date(day); at.setHours(hh || 0, mm || 0, 0, 0);
        if (at < now) continue;
        out.push({ c, at, k });
      }
    }
    return out.sort((a, b) => a.at - b.at);
  }
  const quand = (o) => o.k === 0 ? "Aujourd'hui" : o.k === 1 ? "Demain" : `${JOURS[o.at.getDay()]} ${o.at.getDate()}/${String(o.at.getMonth() + 1).padStart(2, "0")}`;
  const prix = t => +t.p === 0 ? "Gratuit" : `${esc(t.p)} €`;

  function render() {
    const C = cfg(), el = $("of-root"); if (!el) return;
    const discs = ["Toutes", ...new Set(C.cours.map(c => c.disc).filter(Boolean))];
    const list = C.cours.filter(c => (filtre.pub === "Tous" || c.pub === filtre.pub) && (filtre.disc === "Toutes" || c.disc === filtre.disc));
    const next = prochaines(list).slice(0, 12);
    el.innerHTML = `
      ${C.demo ? `<div class="of-demo">Exemple de planning et de prix : le club remplacera ces informations par les siennes.</div>` : ""}
      <div class="card">
        <h3>Prochains cours</h3>
        <p class="mute small">${esc(C.infos.essai || "")}</p>
        <div class="of-f">${["Tous", ...PUBLICS].map(p => `<button type="button" class="small${filtre.pub === p ? " on" : ""}" data-pub="${p}">${p}</button>`).join("")}</div>
        <select id="of-disc" aria-label="Discipline">${discs.map(d => `<option${d === filtre.disc ? " selected" : ""}>${esc(d)}</option>`).join("")}</select>
        <ul class="of-list">${next.length ? next.map(o => `<li class="of-c"><div class="of-when"><b>${esc(quand(o))}</b><span>${esc(o.c.h)}${o.c.d ? ` · ${esc(o.c.d)} min` : ""}</span></div>
          <div class="of-body"><b>${esc(o.c.t)}</b><div class="of-tags"><span class="chip">${esc(o.c.niv || "Tous niveaux")}</span><span class="chip pub-${esc((o.c.pub || "Mixte").toLowerCase())}">${esc(o.c.pub || "Mixte")}</span><span class="chip">${esc(o.c.age || "")}</span></div>
          <button type="button" class="small btn of-res" data-res="${esc(o.c.t)}|${esc(quand(o))} ${esc(o.c.h)}">Réserver un essai</button></div></li>`).join("") : `<li class="mute">Aucun cours ne correspond à ces filtres cette semaine.</li>`}</ul>
        <details class="of-week"><summary>Voir tout le planning de la semaine</summary>${[1, 2, 3, 4, 5, 6, 0].map(j => { const cs = C.cours.filter(c => +c.j === j).sort((a, b) => String(a.h).localeCompare(String(b.h))); return cs.length ? `<p><b>${JOURS[j]}</b><br>${cs.map(c => `${esc(c.h)} · ${esc(c.t)} <span class="mute">(${esc(c.pub)}, ${esc(c.age)})</span>`).join("<br>")}</p>` : ""; }).join("")}</details>
      </div>
      <div class="card" style="margin-top:14px">
        <h3>Tarifs et ce qui est inclus</h3>
        <div class="of-tarifs">${C.tarifs.map((t, i) => `<div class="of-t${t.star ? " star" : ""}">${t.star ? `<span class="of-badge">Le plus choisi</span>` : ""}<b>${esc(t.n)}</b>
          <div class="of-p">${prix(t)}<span> ${esc(t.per || "")}</span></div><ul>${(t.inc || []).map(x => `<li>${esc(x)}</li>`).join("")}</ul>
          <div class="mute small">${esc(t.eng || "")}</div><button type="button" class="small${t.star ? " btn" : ""} of-want" data-want="${i}">${+t.p === 0 ? "Réserver mon essai" : "Ça m'intéresse"}</button></div>`).join("")}</div>
        <p class="note">${esc(C.infos.paiement || "")}</p>
      </div>
      <div class="card" style="margin-top:14px" id="of-pay"></div>
      <div class="card" style="margin-top:14px" id="of-form" hidden></div>
      <div class="card" style="margin-top:14px" id="of-mine" hidden></div>
      ${A().canEdit ? `<div class="card" style="margin-top:14px"><h3>Espace coach</h3><p class="mute small">Modifie ton planning, tes prix et ce qui est inclus. Les élèves voient la mise à jour tout de suite.</p><button type="button" class="btn" id="of-edit">Modifier le planning et les tarifs</button> <button type="button" id="of-seeres">Demandes d'essai reçues</button><div id="of-admin"></div></div>` : ""}`;
    mine(); pay();
  }

  // Paiement en ligne (Stripe). Les droits sont accordés uniquement par le webhook signé côté serveur.
  const PLANS = [["mensuel", "Mensuel"], ["annuel", "Annuel"]];
  async function payCall(body) {
    const sb = window.ST_SB; if (!sb) throw new Error("hors_ligne");
    const { data, error } = await sb.functions.invoke("paiement", { body });
    if (error) { let c = ""; try { c = (await error.context.json()).error; } catch (e) { } throw new Error(c || "erreur"); }
    return data;
  }
  const PAYERR = { deja_abonne: "Tu as déjà un abonnement en cours : utilise « Mes factures et mon abonnement ».", aucun_abonnement: "Aucun abonnement en ligne pour ce compte.", non_connecte: "Connecte-toi pour payer en ligne.", formule_inconnue: "Cette formule n'est pas proposée en ligne." };
  async function pay() {
    const el = $("of-pay"); if (!el) return;
    const C = cfg(), q = new URLSearchParams(location.search).get("paiement");
    const head = `<h3>Payer en ligne</h3>${q === "ok" ? `<p class="of-ok">Paiement reçu, merci ! Ta facture arrive par e-mail. L'abonnement s'active dans quelques secondes.</p>` : q === "annule" ? `<p class="mute small">Paiement annulé : rien n'a été prélevé.</p>` : ""}`;
    let connecte = false;
    try { if (!LOC() && window.ST_SB) { const { data: ss } = await window.ST_SB.auth.getSession(); connecte = !!(ss && ss.session); } } catch (e) { }
    if (!connecte) { el.innerHTML = head + `<p class="mute small">${LOC() ? "Tu es en mode essai sans compte : appuie sur Déconnexion en haut, puis connecte-toi avec ton e-mail pour payer en ligne." : "Connecte-toi avec ton e-mail pour t'abonner en ligne et retrouver tes factures."}</p>`; return; }
    el.innerHTML = head + `<p class="mute small">Chargement…</p>`;
    let st; try { st = await payCall({}); } catch (e) { el.innerHTML = head + `<p class="mute small">Paiement en ligne indisponible pour le moment. ${esc(C.infos.paiement || "")}</p>`; return; }
    if (q === "ok" && !(st && st.abonnement) && (pay.n = (pay.n || 0) + 1) <= 5) setTimeout(pay, 3000);
    if (st && st.not_configured) { el.innerHTML = head + `<p class="mute small">Le paiement en ligne n'est pas encore activé par le club. ${esc(C.infos.paiement || "")}</p>`; return; }
    const ab = st && st.abonnement, actif = ab && ["active", "trialing", "past_due"].includes(ab.status);
    badge(actif ? ab : null);
    el.innerHTML = head + (actif
      ? `<p>✅ Abonnement <b>${esc(ab.plan || "")}</b> ${ab.status === "past_due" ? `<span class="of-warn">paiement en retard</span>` : "actif"}${ab.fin ? ` · prochain renouvellement le ${esc(new Date(ab.fin).toLocaleDateString("fr-FR"))}` : ""}.</p><button type="button" class="btn small" id="of-portal">Mes factures et mon abonnement</button>`
      : `<p class="mute small">Paiement sécurisé par Stripe (carte bancaire). Facture envoyée par e-mail à chaque paiement. Résiliation en ligne à tout moment selon la formule choisie.</p>
        <div class="row">${PLANS.map(([k, n]) => { const t = C.tarifs.find(x => x.n.toLowerCase() === n.toLowerCase()); return `<button type="button" class="small${k === "mensuel" ? " btn" : ""}" data-pay="${k}">${esc(n)}${t ? ` · ${esc(t.p)} €` : ""}</button>`; }).join(" ")}</div>
        ${ab && ab.status === "canceled" ? `<p class="small"><button type="button" class="small" id="of-portal">Mes anciennes factures</button></p>` : ""}`) + `<p class="mute small" id="of-pmsg"></p>`;
  }
  // Formule active affichée à gauche du logo
  function badge(ab) {
    const brand = document.querySelector("header .brand"); if (!brand) return;
    let el = $("st-plan");
    if (!ab) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement("span"); el.id = "st-plan"; el.className = "plan-badge"; brand.parentNode.insertBefore(el, brand); }
    el.textContent = (ab.plan === "annuel" ? "Annuel" : "Mensuel") + (ab.status === "past_due" ? " ⚠" : "");
    el.title = "Ton abonnement en ligne";
  }
  async function badgeInit() {
    try { if (LOC() || !window.ST_SB) return; const { data: ss } = await window.ST_SB.auth.getSession(); if (!ss || !ss.session) { badge(null); return; }
      const st = await payCall({}); const ab = st && st.abonnement; badge(ab && ["active", "trialing", "past_due"].includes(ab.status) ? ab : null); } catch (e) { }
  }
  setTimeout(badgeInit, 1500);
  document.addEventListener("click", async e => {
    const b = e.target.closest("#of-pay button"); if (!b) return;
    const m = $("of-pmsg"); b.disabled = true; if (m) m.textContent = "Ouverture de la page de paiement sécurisée…";
    try { const r = await payCall(b.id === "of-portal" ? { action: "portal" } : { action: "checkout", plan: b.dataset.pay }); if (r && r.url && /^https:\/\/(checkout|billing)\.stripe\.com\//.test(r.url)) location.href = r.url; else throw new Error("erreur"); }
    catch (err) { if (m) m.textContent = PAYERR[err.message] || "Impossible d'ouvrir le paiement. Réessaie dans un instant."; b.disabled = false; }
  });

  function form(sujet) {
    const f = $("of-form"); f.hidden = false;
    f.innerHTML = `<h3>Demande : ${esc(sujet)}</h3>
      <form id="of-f"><label for="of-pr">Prénom</label><input id="of-pr" maxlength="40" required value="${esc((A().S && A().S.profil.pseudo) || "")}">
      <label for="of-ct">E-mail ou téléphone (pour que le club te réponde)</label><input id="of-ct" maxlength="80" required autocomplete="email">
      <label for="of-msg">Message (facultatif)</label><input id="of-msg" maxlength="200" placeholder="Ex. je n'ai jamais boxé, je viens avec un ami">
      <label class="row" style="margin-top:10px"><input type="checkbox" id="of-ok" required style="width:auto;min-height:0"> J'accepte que le club utilise ces informations pour me recontacter au sujet de cette demande.</label>
      <div class="row" style="margin-top:10px"><button class="btn" type="submit">Envoyer la demande</button><button type="button" id="of-cancel">Annuler</button></div>
      <p class="note" id="of-out"></p></form>`;
    f.scrollIntoView({ behavior: "smooth", block: "center" });
    $("of-cancel").onclick = () => { f.hidden = true; };
    $("of-f").onsubmit = async e => {
      e.preventDefault();
      const d = { sujet: sujet.slice(0, 120), prenom: $("of-pr").value.trim().slice(0, 40), contact: $("of-ct").value.trim().slice(0, 80), msg: $("of-msg").value.trim().slice(0, 200), at: Date.now() };
      const out = $("of-out");
      const db = A().db, uid = A().uid; if (LOC() || !db || !uid) { out.textContent = "Mode essai sans compte : la demande n'est pas envoyée. Crée ton compte pour réserver."; return; }
      try { await db.doc("essais/" + uid + "_" + d.at).set(d); f.innerHTML = `<h3>Demande envoyée ✅</h3><p>Le club te recontacte rapidement. Pense à venir avec une tenue de sport et une bouteille d'eau.</p>`; mine(); }
      catch (err) { out.textContent = "La demande n'a pas pu partir. Vérifie ta connexion et réessaie."; }
    };
  }

  async function mine() {
    const box = $("of-mine"), db = A().db, uid = A().uid; if (!box || LOC() || !db || !uid) return;
    try {
      const s = await db.collection("essais").get();
      const own = s.docs.filter(x => x.id.startsWith(uid + "_")).map(x => x.data()).sort((a, b) => b.at - a.at);
      if (!own.length) { box.hidden = true; return; }
      box.hidden = false; box.innerHTML = `<h3>Mes demandes</h3><ul>${own.slice(0, 5).map(r => `<li>${esc(r.sujet)} <span class="mute small">· envoyée le ${new Date(r.at).toLocaleDateString("fr-FR")}</span></li>`).join("")}</ul>`;
    } catch (e) { }
  }

  // ---------- Espace coach : édition simple ----------
  const METIERS = ["Kinésithérapeute", "Diététicien(ne)", "Médecin du sport", "Ostéopathe", "Préparateur physique", "Préparateur mental", "Autre"];
  function editor() {
    const C = JSON.parse(JSON.stringify(cfg())); delete C.demo;
    const box = $("of-admin");
    const draw = () => {
      box.innerHTML = `<h4>Cours</h4>${C.cours.map((c, i) => `<div class="of-ed" data-i="${i}">
        <select data-k="j">${[1, 2, 3, 4, 5, 6, 0].map(j => `<option value="${j}"${+c.j === j ? " selected" : ""}>${JOURS[j]}</option>`).join("")}</select>
        <input data-k="h" type="time" value="${esc(c.h)}"><input data-k="d" type="number" min="15" max="240" value="${esc(c.d)}" title="Durée (min)">
        <input data-k="t" value="${esc(c.t)}" placeholder="Intitulé" maxlength="60"><input data-k="disc" value="${esc(c.disc)}" placeholder="Discipline" maxlength="40">
        <input data-k="niv" value="${esc(c.niv)}" placeholder="Niveau" maxlength="30"><select data-k="pub">${PUBLICS.map(p => `<option${c.pub === p ? " selected" : ""}>${p}</option>`).join("")}</select>
        <input data-k="age" value="${esc(c.age)}" placeholder="Âge" maxlength="30"><input data-k="places" type="number" min="1" max="200" value="${esc(c.places)}" title="Places">
        <button type="button" class="small" data-delc="${i}">Supprimer</button></div>`).join("")}
        <button type="button" class="small" id="of-addc">+ Ajouter un cours</button>
        <h4>Tarifs</h4>${C.tarifs.map((t, i) => `<div class="of-ed" data-t="${i}">
        <input data-k="n" value="${esc(t.n)}" placeholder="Nom de la formule" maxlength="40"><input data-k="p" type="number" min="0" step="0.5" value="${esc(t.p)}" title="Prix en euros">
        <input data-k="per" value="${esc(t.per)}" placeholder="par mois, par an…" maxlength="40"><input data-k="eng" value="${esc(t.eng)}" placeholder="Engagement" maxlength="60">
        <textarea data-k="inc" placeholder="Ce qui est inclus (une ligne par élément)" maxlength="600">${esc((t.inc || []).join("\n"))}</textarea>
        <label class="row small" style="margin:0"><input type="checkbox" data-k="star"${t.star ? " checked" : ""} style="width:auto;min-height:0"> Mettre en avant</label>
        <button type="button" class="small" data-delt="${i}">Supprimer</button></div>`).join("")}
        <button type="button" class="small" id="of-addt">+ Ajouter une formule</button>
        <h4>Infos</h4><label>Cours d'essai</label><input id="of-i-essai" value="${esc(C.infos.essai)}" maxlength="140"><label>Paiement</label><input id="of-i-pay" value="${esc(C.infos.paiement)}" maxlength="160">
        <h4>Professionnels partenaires</h4><p class="note">Kiné, diététicien… Les élèves les voient dans Moi → Santé et récupération. Indique seulement des coordonnées professionnelles publiques, avec leur accord.</p>
        ${(C.partenaires || []).map((p, i) => `<div class="of-ed" data-p="${i}"><select data-k="metier">${METIERS.map(m => `<option${p.metier === m ? " selected" : ""}>${m}</option>`).join("")}</select>
          <input data-k="nom" value="${esc(p.nom)}" placeholder="Nom ou cabinet" maxlength="60"><input data-k="contact" value="${esc(p.contact)}" placeholder="Téléphone ou site" maxlength="80">
          <input data-k="note" value="${esc(p.note)}" placeholder="Ex. spécialiste du sport, tarif club" maxlength="80"><button type="button" class="small" data-delp="${i}">Supprimer</button></div>`).join("")}
        <button type="button" class="small" id="of-addp">+ Ajouter un professionnel</button>
        <div class="row" style="margin-top:12px"><button type="button" class="btn" id="of-save">Enregistrer</button><span class="note" id="of-sv"></span></div>`;
    };
    const read = () => {
      box.querySelectorAll("[data-i]").forEach(r => { const c = C.cours[+r.dataset.i]; r.querySelectorAll("[data-k]").forEach(x => { c[x.dataset.k] = ["j", "d", "places"].includes(x.dataset.k) ? +x.value : x.value.trim(); }); });
      box.querySelectorAll("[data-t]").forEach(r => { const t = C.tarifs[+r.dataset.t]; r.querySelectorAll("[data-k]").forEach(x => { const k = x.dataset.k; t[k] = k === "inc" ? x.value.split("\n").map(s => s.trim()).filter(Boolean).slice(0, 10) : k === "star" ? x.checked : x.value.trim(); }); });
      C.infos.essai = $("of-i-essai").value.trim(); C.infos.paiement = $("of-i-pay").value.trim();
      C.partenaires = C.partenaires || []; box.querySelectorAll("[data-p]").forEach(r => { const p = C.partenaires[+r.dataset.p]; r.querySelectorAll("[data-k]").forEach(x => { p[x.dataset.k] = x.value.trim(); }); });
    };
    draw();
    box.onclick = async e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.id === "of-addc") { read(); C.cours.push({ j: 1, h: "18:00", d: 60, t: "", disc: "", niv: "Tous niveaux", pub: "Mixte", age: "16 ans et +", places: 15 }); draw(); }
      else if (b.id === "of-addt") { read(); C.tarifs.push({ n: "", p: "0", per: "par mois", eng: "", inc: [] }); draw(); }
      else if (b.id === "of-addp") { read(); C.partenaires = C.partenaires || []; if (C.partenaires.length < 12) C.partenaires.push({ metier: "Kinésithérapeute", nom: "", contact: "", note: "" }); draw(); }
      else if (b.dataset.delp != null) { read(); C.partenaires.splice(+b.dataset.delp, 1); draw(); }
      else if (b.dataset.delc != null) { read(); C.cours.splice(+b.dataset.delc, 1); draw(); }
      else if (b.dataset.delt != null) { read(); C.tarifs.splice(+b.dataset.delt, 1); draw(); }
      else if (b.id === "of-save") {
        read(); C.cours = C.cours.filter(c => c.t); C.tarifs = C.tarifs.filter(t => t.n); C.partenaires = (C.partenaires || []).filter(p => p.nom);
        try {
          if (!LOC() && A().db) await A().db.doc("clubinfo/config").set(C); else localStorage.setItem(LSK, JSON.stringify(C));
          CFG = C; $("of-sv").textContent = "Enregistré ✅"; setTimeout(render, 900);
        } catch (err) { $("of-sv").textContent = "Échec de l'enregistrement. Réessaie."; }
      }
    };
  }
  async function received() {
    const box = $("of-admin");
    try {
      const s = await A().db.collection("essais").get();
      const all = s.docs.map(x => x.data()).sort((a, b) => b.at - a.at);
      box.innerHTML = `<h4>Demandes reçues (${all.length})</h4>` + (all.length ? `<ul>${all.slice(0, 50).map(r => `<li><b>${esc(r.prenom)}</b> · ${esc(r.sujet)}<br><span class="small">${esc(r.contact)}${r.msg ? " · « " + esc(r.msg) + " »" : ""} · ${new Date(r.at).toLocaleString("fr-FR")}</span></li>`).join("")}</ul>` : `<p class="mute">Aucune demande pour l'instant.</p>`);
    } catch (e) { box.innerHTML = `<p class="mute">Impossible de lire les demandes.</p>`; }
  }

  document.addEventListener("click", e => {
    const root = e.target.closest("#of-root"); if (!root) return;
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.pub) { filtre.pub = b.dataset.pub; render(); }
    else if (b.dataset.res) { const [t, w] = b.dataset.res.split("|"); form(`Cours d'essai : ${t} (${w})`); }
    else if (b.dataset.want != null) { const t = cfg().tarifs[+b.dataset.want]; form(+t.p === 0 ? "Cours d'essai" : `Formule ${t.n} (${t.p} € ${t.per || ""})`); }
    else if (b.id === "of-edit") editor();
    else if (b.id === "of-seeres") received();
  });
  document.addEventListener("change", e => { if (e.target.id === "of-disc") { filtre.disc = e.target.value; render(); } });

  // Résumé texte pour le coach IA (données réelles du club, à ne pas inventer)
  function resume() {
    const C = cfg();
    const n = prochaines(C.cours).slice(0, 6).map(o => `${quand(o)} ${o.c.h} ${o.c.t} (${o.c.pub}, ${o.c.age}, ${o.c.niv})`).join(" ; ");
    const t = C.tarifs.map(x => `${x.n} : ${+x.p === 0 ? "gratuit" : x.p + " € " + (x.per || "")}, ${x.eng || ""} ; inclus : ${(x.inc || []).join(", ")}`).join(" | ");
    return `${C.demo ? "[EXEMPLE, pas encore les vrais prix du club] " : ""}Prochains cours : ${n}. Tarifs : ${t}. ${C.infos.essai || ""} ${C.infos.paiement || ""}`;
  }
  function intent(q) { return /(horaire|planning|cr[ée]neau|tarif|\bprix\b|abonnement|forfait|formule|inclus|cotisation|combien [çc]a co[uû]te|prochains? cours|cours (à|a) venir|cours de la semaine|cours (pour|de) (femmes?|filles?|hommes?|enfants?|ados?)|cours d'essai|s'inscrire|inscription au club)/i.test(q); }
  function chatCard() {
    const C = cfg(), n = prochaines(C.cours).slice(0, 3), st = C.tarifs.find(t => t.star) || C.tarifs[0];
    return `<div class="clubs">${C.demo ? `<p class="note">Infos d'exemple : le club mettra bientôt les siennes.</p>` : ""}<p><b>Prochains cours</b></p><ul>${n.map(o => `<li>${esc(quand(o))} ${esc(o.c.h)} · ${esc(o.c.t)} <span class="mute">(${esc(o.c.pub)}, ${esc(o.c.age)})</span></li>`).join("")}</ul>
      <p><b>Tarifs</b> : ${C.tarifs.map(t => `${esc(t.n)} ${prix(t)}${+t.p ? " " + esc(t.per || "") : ""}`).join(" · ")}</p>
      ${st ? `<p class="small">Inclus dans « ${esc(st.n)} » : ${esc((st.inc || []).join(", "))}.</p>` : ""}
      <p><a class="btn small" href="#cours" style="text-decoration:none">Voir tout le planning et réserver un essai</a></p></div>`;
  }

  addEventListener("hashchange", () => { if (location.hash === "#cours") load().then(render); });
  try { if (window.ST_SB) window.ST_SB.auth.onAuthStateChange(() => { setTimeout(location.hash === "#cours" ? pay : badgeInit, 300); }); } catch (e) { }
  window.STOffre = { load, render, resume, intent, chatCard, cfg };
  load().then(() => { if (location.hash === "#cours") render(); });
})();
