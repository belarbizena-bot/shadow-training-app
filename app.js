// © 2026 Zenaghi Belarbi. Tous droits réservés. Reproduction ou réutilisation interdite sans autorisation écrite.
{
const ST = window.ST;
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const use = n => (window.claude && window.claude.use) ? window.claude.use(n).catch(() => null) : Promise.resolve(null);
const fmtDate = ts => new Date(ts).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
const opts = (arr, sel) => arr.map(v => `<option${v === sel ? " selected" : ""}>${esc(v)}</option>`).join("");

// Markdown très simple et sûr (on échappe d'abord)
function md(text) {
  const lines = esc(text).split(/\n/);
  let out = "", list = null;
  const close = () => { if (list) { out += `</${list}>`; list = null; } };
  for (let l of lines) {
    l = l.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
    let m;
    if ((m = l.match(/^\s*[-*•]\s+(.*)/))) { if (list !== "ul") { close(); out += "<ul>"; list = "ul"; } out += `<li>${m[1]}</li>`; }
    else if ((m = l.match(/^\s*\d+[.)]\s+(.*)/))) { if (list !== "ol") { close(); out += "<ol>"; list = "ol"; } out += `<li>${m[1]}</li>`; }
    else { close(); if ((m = l.match(/^#{1,4}\s+(.*)/))) out += `<p><b>${m[1]}</b></p>`; else if (l.trim()) out += `<p>${l}</p>`; }
  }
  close();
  return out;
}

// ---------- État ----------
const S = { tab: "accueil", chat: [], profil: { pseudo: "", disc: "Boxe anglaise", niv: ST.niveaux[0], obj: ST.objectifs[0], dispo: "3", age: "18-35 ans" }, plan: null, logs: [], anas: [], frames: [], scores: {}, defisDb: [], videos: [], dossier: null, checkin: null, share: false, retour: null, eleves: {}, retours: {}, consent: null };
let db = null, user = null, sample = null, tts = null, assets = null, uid = null, canEdit = false;

// ---------- Navigation ----------
const VIEWS = [
  ["accueil", "Accueil", "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"],
  ["entrainer", "S'entraîner", "M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"],
  ["coach", "Coach IA", "M4 5h16v11H8l-4 4z"],
  ["monclub", "Club", "M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M10 17h4"],
  ["moi", "Moi", "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0"]
];
// Pages rangées sous un onglet : bouton « Retour » vers l'onglet parent
const PARENT = { debuter: "entrainer", rounds: "entrainer", analyse: "entrainer", techniques: "entrainer", video: "coach", cours: "monclub", ecran: "monclub", club: "monclub", progres: "moi", legal: "moi", sante: "moi", admin: "moi" };
const TITRES = { debuter: "Entraînement guidé", rounds: "Minuteur", analyse: "Correction caméra", techniques: "Techniques", video: "Analyse vidéo", cours: "Cours et tarifs", ecran: "Écran du club", club: "Espace coach", progres: "Mes progrès", legal: "Informations légales", sante: "Santé et récupération", admin: "Administration" };
const ALLVIEWS = [...VIEWS.map(v => v[0]), ...Object.keys(PARENT)];
$("tabs").innerHTML = VIEWS.map(([k, t]) => `<a href="#${k}" data-k="${k}">${t}</a>`).join("");
$("bnav").innerHTML = VIEWS.map(([k, t, p]) => `<a href="#${k}" data-k="${k}"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${p}"/></svg><span>${t}</span></a>`).join("");
function show(k) {
  if (!ALLVIEWS.includes(k) || (k === "club" && !canEdit)) k = "accueil";
  S.tab = k;
  document.querySelectorAll(".view").forEach(v => v.classList.toggle("on", v.id === "v-" + k));
  const navK = PARENT[k] || k;
  document.querySelectorAll("[data-k]").forEach(a => { const on = a.dataset.k === navK; a.classList.toggle("on", on); if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  const bb = $("backbar"), par = PARENT[k];
  if (bb) { bb.hidden = !par; if (par) { const lab = VIEWS.find(v => v[0] === par)[1]; bb.href = "#" + par; bb.textContent = "← " + lab; bb.setAttribute("aria-label", "Retour à " + lab); } }
  const vt = (VIEWS.find(v => v[0] === k) || [0, TITRES[k] || ""])[1];
  document.title = (k === "accueil" ? "" : vt + " · ") + "Shadow Training";
  window.scrollTo(0, 0);
  // Lecteur d'écran et clavier : on place le focus sur le titre de la nouvelle page (pas au premier chargement)
  if (show.ready) { const h = document.querySelector("#v-" + k + " h2"); if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); } }
  show.ready = true;
  const sc = show.scrollTo; show.scrollTo = null; if (sc) setTimeout(() => { const el = $(sc); if (el) el.scrollIntoView({ block: "start" }); }, 600);
  if (k === "progres") drawChart();
  if (k === "monclub" && window.STDefi && STDefi.refresh) STDefi.refresh();
  if (k === "video") warmPose();
  if (k === "debuter" && window.STDebut) STDebut.render();
  if (k === "cours" && window.STOffre) STOffre.load().then(STOffre.render);
}
addEventListener("hashchange", () => show(location.hash.slice(1)));
document.addEventListener("click", e => { const a = e.target.closest("a[data-scroll]"); if (!a) return; if (a.getAttribute("href") === location.hash) { const el = $(a.dataset.scroll); if (el) { e.preventDefault(); el.scrollIntoView({ block: "start" }); } } else show.scrollTo = a.dataset.scroll; });

// ---------- Stockage (base privée de chaque utilisateur, sinon ce navigateur) ----------
const priv = () => "data/users/" + uid;
const LS = { get() { try { return JSON.parse(localStorage.getItem("st_priv") || "{}"); } catch (e) { return {}; } }, set(o) { try { localStorage.setItem("st_priv", JSON.stringify(o)); } catch (e) { } } };
async function save(id, obj) {
  if (db && uid) { try { await db.doc(priv() + "/" + id).set(obj); return true; } catch (e) { console.warn(e); } }
  const o = LS.get(); o[id] = obj; LS.set(o); return true;
}
async function remove(id) {
  if (db && uid) { try { await db.doc(priv() + "/" + id).delete(); return; } catch (e) { } }
  const o = LS.get(); delete o[id]; LS.set(o);
}
async function loadAll() {
  let entries = [];
  if (db && uid) {
    try {
      const snap = await Promise.race([db.collection(priv()).get(), new Promise((_, r) => setTimeout(() => r(new Error("timeout")), 10000))]);
      entries = snap.docs.map(d => [d.id, d.data()]);
    } catch (e) { console.warn(e); }
  } else entries = Object.entries(LS.get());
  for (const [id, v] of entries) {
    if (id === "profil") S.profil = { ...S.profil, ...v };
    else if (id === "plan") S.plan = v;
    else if (id === "dossier") S.dossier = v;
    else if (id === "checkin") S.checkin = v;
    else if (id === "share") S.share = !!v.on;
    else if (id === "consent") S.consent = v;
    else if (id.startsWith("l-")) S.logs.push({ id, ...v });
    else if (id.startsWith("a-")) S.anas.push({ id, ...v });
  }
  S.logs.sort((a, b) => a.ts - b.ts); S.anas.sort((a, b) => b.ts - a.ts);
}

// ---------- Profil ----------
function fillSelects() {
  $("p-disc").innerHTML = opts(ST.disciplines, S.profil.disc);
  $("p-niv").innerHTML = opts(ST.niveaux, S.profil.niv);
  $("p-obj").innerHTML = opts(ST.objectifs, S.profil.obj);
  $("p-pseudo").value = S.profil.pseudo || "";
  $("p-dispo").value = S.profil.dispo; $("p-age").value = S.profil.age; $("p-ville").value = S.profil.ville || ""; $("p-garde").value = S.profil.garde || "Orthodoxe (gauche devant)"; $("p-bless").value = S.profil.bless || ""; $("p-bstat").value = S.profil.bstat || "Guérie, reprise complète"; $("p-diet").value = S.profil.diet || "";
  $("v-disc").innerHTML = opts(ST.disciplines, S.profil.disc);
  $("t-disc").innerHTML = `<option value="">Toutes les disciplines</option><option value="__sub">🔒 Soumissions : clés et étranglements</option>` + opts(ST.disciplines, "");
  $("t-vd").innerHTML = opts(ST.disciplines, S.profil.disc);
  $("g-ex").innerHTML = opts(ST.exercicesSuivis);
}
$("p-save").onclick = async () => {
  S.profil = { pseudo: $("p-pseudo").value.trim().slice(0, 24), disc: $("p-disc").value, niv: $("p-niv").value, obj: $("p-obj").value, dispo: $("p-dispo").value, age: $("p-age").value, garde: $("p-garde").value, bless: santeOK() ? $("p-bless").value.trim().slice(0, 120) : "", bstat: santeOK() ? $("p-bstat").value : "", mat: [...document.querySelectorAll("#p-mat input:checked")].map(i => i.value), ville: $("p-ville").value.trim().slice(0, 40), diet: $("p-diet").value.trim().slice(0, 80) };
  await save("profil", S.profil); renderKMat();
  $("p-msg").textContent = "Profil enregistré";
  $("v-disc").value = S.profil.disc;
  setTimeout(() => $("p-msg").textContent = "", 2500);
};
// Précautions par zone (rappels pour l'IA, pas un protocole de rééducation)
const PREC = [
  [/ischio/i, "ischio-jambiers : échauffement progressif obligatoire (activation, montées en amplitude), pas de coups de pied hauts ou balistiques à froid, pas de sprint ni d'étirement forcé en fin d'amplitude, prudence sur les amenées au sol et les sprawls explosifs ; préférer l'amplitude contrôlée"],
  [/genou|lca|ménisque|menisque|croisé/i, "genou : éviter les pivots brusques sur pied fixe, les sauts répétés et les réceptions dures ; travail d'appuis contrôlé"],
  [/épaule|epaule|coiffe|luxation/i, "épaule : pas de frappes à pleine vitesse dans le vide en série longue, pas de charges au-dessus de la tête, échauffement des rotateurs"],
  [/cheville|entorse/i, "cheville : appuis progressifs, éviter les changements de direction explosifs au début"],
  [/dos|lombaire|hernie|rachis/i, "dos : éviter les rotations explosives en charge et les flexions répétées chargées, gainage neutre"],
  [/poignet|main|métacarpe|metacarpe|doigt/i, "poignet/main : bandes et gants adaptés, pas de sac lourd en pleine puissance, travail technique léger"],
  [/commotion|ko|tête|tete|cervical/i, "tête/commotion : aucun contact ni sparring sans feu vert médical, pas de travail à risque d'impact"]
];
function precautions(txt, stat) {
  const p = PREC.filter(([re]) => re.test(txt)).map(([, t]) => t);
  const st = /récente|recente|rééducation|reeducation/i.test(stat || "") ? " Blessure récente : aucune charge explosive sur la zone, uniquement ce que le kiné ou le médecin a validé ; rappelle de demander le feu vert pour la reprise." : /reprise/i.test(stat || "") ? " En reprise : progressivité, volume réduit sur la zone, arrêt à la moindre douleur." : "";
  return (p.length ? " Précautions : " + p.join(" ; ") + "." : " Adapte chaque exercice pour ne pas surcharger ces zones.") + st;
}
const santeOK = () => !!(S.consent && S.consent.sante);
function userState() {
  const d = S.dossier, ck = S.checkin && Date.now() - S.checkin.ts < 864e5 ? S.checkin : null;
  const st = { pseudo: S.profil.pseudo || null, discipline: S.profil.disc, niveau: S.profil.niv, objectif: S.profil.obj, seances_semaine: +S.profil.dispo || null, age: S.profil.age, garde: S.profil.garde || "orthodoxe",
    materiel_disponible: (S.profil.mat && S.profil.mat.length ? S.profil.mat : ["Aucun"]), ville: S.profil.ville || null, alimentation: S.profil.diet || null,
    blessures_zones_sensibles: santeOK() && S.profil.bless ? { antecedents: S.profil.bless, statut: S.profil.bstat || null } : "non communiqué",
    historique: { dossier: d ? { niveau_estime: d.niveau_estime, competences: d.competences, faiblesses: d.faiblesses, jalons: d.jalons } : null, dernieres_seances: S.logs.slice(-8).map(l => `${fmtDate(l.ts)} ${l.ex} ${l.val}`), derniere_note_video: S.anas[0] ? S.anas[0].note : null },
    checkin_du_jour: ck ? { energie: ck.fat, sommeil: ck.som, stress: ck.str, douleur: santeOK() ? ck.dou : "non communiqué", zone: santeOK() ? ck.zone : null, materiel: ck.mat, temps: ck.dur } : null };
  return st;
}
const profilTxt = () => "USER_STATE (données de l'élève, à lire en priorité) : " + JSON.stringify(userState()) + (santeOK() && S.profil.bless ? precautions(S.profil.bless, S.profil.bstat) : "");

// ---------- Règles du coach (envoyées à chaque appel) ----------
const COACH_RULES = "[[COACH_RULES]]"; // le vrai texte est sur le serveur

// ---------- Coach IA ----------
const SUGS = ["Je débute, par quoi commencer ?", "Corrige mon jab : je reviens lentement", "Programme de shadow de 20 minutes", "Comment progresser plus vite entre les cours ?", "Que manger avant l'entraînement du soir ?", "Comment bien récupérer après le sparring ?"];
$("c-sugs").innerHTML = SUGS.map(s => `<button type="button">${esc(s)}</button>`).join("");
$("c-sugs").onclick = e => { const b = e.target.closest("button"); if (b) { $("c-in").value = b.textContent; send(); } };
$("c-rules").innerHTML = ["Une correction à la fois", "Des images simples plutôt que du jargon", "Une progression : à vide, partenaire, opposition", "Un exercice concret à chaque réponse", "Une question pour t'auto-évaluer"].map(r => `<li>${r}</li>`).join("");
function renderChat() {
  const box = $("c-msgs"); $("c-sugs").hidden = S.chat.length > 0;
  if (!S.chat.length) { box.innerHTML = `<div class="m a"><p>Salut ! Je suis <b>Coach Shadow</b>. Dis-moi ce que tu travailles en ce moment et je t'aide à progresser, étape par étape.</p></div>`; return; }
  box.innerHTML = S.chat.map((m, i) => `<div class="m ${m.role === "user" ? "u" : "a"}" id="cm${i}">${m.role === "user" ? `<p>${esc(m.content)}</p>` : m.html ? m.html : md(m.content || "…")}${srcHtml(m.sources)}</div>`).join("");
  box.scrollTop = box.scrollHeight;
}
const srcHtml = s => s && s.length ? `<div class="src">Sources : ${s.filter(x => /^https?:\/\//.test(x.url)).slice(0, 5).map(x => `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title || x.url)}</a>`).join(" · ")}</div>` : "";
let busy = false;
// ---------- Clubs près de chez toi (OpenStreetMap + avis Google Maps, sans IA) ----------
async function clubNotes(lat, lon, disc) {
  const sb = window.ST_SB; if (!sb) return [];
  const { data: s } = await sb.auth.getSession(); if (!s || !s.session) return [];
  const { data, error } = await sb.functions.invoke("shadow-ia", { body: { kind: "clubs_notes", lat, lon, sport: disc } });
  return !error && data && Array.isArray(data.places) ? data.places : [];
}
async function runClubs(where, coords) {
  const a = { role: "assistant", content: "Recherche de clubs…", html: `<p>🔎 Je cherche les clubs ${coords ? "autour de toi" : "autour de " + esc(where)}…</p>` };
  S.chat.push(a); renderChat(); busy = true;
  try { const r = await STClubs.search(where, coords, S.profil.disc, clubNotes); a.html = r.html; a.content = r.text; }
  catch (e) { a.html = `<p>La recherche de clubs n'a pas répondu. Réessaie dans un instant, ou <a href="https://www.google.com/maps/search/${encodeURIComponent("club " + S.profil.disc + " " + (where || ""))}" target="_blank" rel="noopener">cherche sur Google Maps</a>.</p>`; a.content = "Recherche de clubs indisponible."; }
  busy = false; renderChat();
}
function askClubs(q) {
  S.chat.push({ role: "user", content: q }); $("c-in").value = "";
  const city = STClubs.cityFrom(q);
  if (city) return runClubs(city);
  S.chat.push({ role: "assistant", content: "Où cherches-tu un club ?", html: STClubs.askCard("cl" + Date.now(), S.profil.ville || "") }); renderChat();
}
$("c-msgs").addEventListener("submit", e => {
  const f = e.target.closest(".cl-form"); if (!f) return; e.preventDefault();
  const v = f.ville.value.trim().slice(0, 60); if (!v || busy) return;
  if (!S.profil.ville) { S.profil.ville = v; }
  runClubs(v);
});
$("c-msgs").addEventListener("click", e => {
  const b = e.target.closest(".cl-geo"); if (!b || busy) return;
  if (!navigator.geolocation) { b.textContent = "Localisation indisponible : tape ta ville"; return; }
  b.disabled = true; b.textContent = "📍 Localisation…";
  navigator.geolocation.getCurrentPosition(p => { b.textContent = "📍 Position trouvée"; runClubs("", { lat: Math.round(p.coords.latitude * 100) / 100, lon: Math.round(p.coords.longitude * 100) / 100 }); },
    () => { b.disabled = false; b.textContent = "Localisation refusée : tape ta ville"; }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 });
});
async function send() {
  const q = $("c-in").value.trim();
  if (!q || busy) return;
  if (window.STClubs && STClubs.intent(q)) return askClubs(q);
  if (/(je d[ée]bute|jamais (fait|pratiqu|box)|par quoi commencer|grand d[ée]butant|premi[eè]re fois)/i.test(q)) { S.chat.push({ role: "user", content: q }, { role: "assistant", content: "Parcours débutant proposé.", html: `<div class="clubs"><p><b>Bienvenue ! 🥊</b> Pour bien démarrer, suis le parcours « Je débute » : 7 étapes de 10 minutes, avec le geste en 3D, un quiz et un exercice guidé à la voix (la garde, les déplacements, le jab, le direct, le crochet, la défense, puis ton premier shadow).</p><p>Tu y trouveras aussi des séances de <b>renfo musculaire sans matériel</b> adaptées à ton niveau.</p><p><a class="btn small" href="#debuter" style="text-decoration:none">Commencer le parcours</a></p><p class="small mute">Tu peux ensuite me poser toutes tes questions ici.</p></div>` }); $("c-in").value = ""; renderChat(); return; }
  if (window.STOffre && STOffre.intent(q) && !/\b(technique|exercice|programme|corrige|comment (faire|bien))\b/i.test(q)) { S.chat.push({ role: "user", content: q }, { role: "assistant", content: STOffre.resume(), html: STOffre.chatCard() }); $("c-in").value = ""; renderChat(); return; }
  if (!sample) { S.chat.push({ role: "user", content: q }, { role: "assistant", content: "Le coach IA n'est pas disponible pour le moment. Vérifie ta connexion puis réessaie." }); $("c-in").value = ""; renderChat(); return; }
  busy = true; $("c-send").disabled = true;
  S.chat.push({ role: "user", content: q }); $("c-in").value = "";
  const a = { role: "assistant", content: "" }; S.chat.push(a); renderChat();
  const hist = S.chat.slice(0, -1).slice(-12).map(m => ({ role: m.role, content: m.content }));
  if (hist[0].role !== "user") hist.shift();
  hist[0] = { role: "user", content: COACH_RULES + "\n" + profilTxt() + (window.STOffre ? "\nInfos du club (données à utiliser telles quelles, ne rien inventer) : " + STOffre.resume() : "") + "\n\nQuestion de l'élève : " + hist[0].content };
  const web = $("c-web").checked || (!$("c-webwrap").hidden && /\b(club|salle|stage|séminaire|seminaire|kin[ée]|kiné|ostéo|osteo|cours près|près de chez|autour de moi|dans ma ville)/i.test(q));
  try {
    const r = await sample(hist, { modelTier: "default", cache: false, webSearch: web || undefined, onText: ({ text }) => { a.content = text; const el = $("cm" + (S.chat.length - 1)); if (el) el.innerHTML = md(text); $("c-msgs").scrollTop = 1e9; } });
    a.content = r.text; a.sources = r.sources || [];
  } catch (e) {
    a.content = e && e.message ? e.message : e && e.code === "rate_limited" ? "Beaucoup de questions d'un coup : réessaie dans un instant." : e && e.code === "not_granted" ? "L'accès au coach IA a été refusé. Tu peux l'autoriser depuis les réglages de l'appli." : "Le coach n'a pas pu répondre. Réessaie.";
  }
  busy = false; $("c-send").disabled = false; renderChat();
}
$("c-form").onsubmit = e => { e.preventDefault(); send(); };
$("c-in").addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } });
$("c-new").onclick = () => { S.chat = []; renderChat(); };

// ---------- Programme sur 4 semaines ----------
function renderPlan() {
  const p = S.plan;
  if (!p || !Array.isArray(p.semaines)) return;
  $("plan-out").innerHTML = `<p><b>${esc(p.titre || "Ton programme")}</b></p>` + p.semaines.map(w => `<div class="wk"><b>Semaine ${esc(w.n)} · ${esc(w.theme)}</b>${(w.seances || []).map(s => `<div class="s"><b>${esc(s.titre)}</b> <span class="mute small">${esc(s.duree || "")}</span><ul class="small">${(s.blocs || []).map(b => `<li>${esc(b)}</li>`).join("")}</ul></div>`).join("")}</div>`).join("") + ((p.conseils || []).length ? `<p class="small"><b>Conseils :</b> ${p.conseils.map(esc).join(" · ")}</p>` : "");
}
$("plan-gen").onclick = async () => {
  if (!sample) { $("plan-out").innerHTML = `<p class="mute">L'IA n'est pas disponible dans cette vue.</p>`; return; }
  $("plan-gen").disabled = true; $("plan-out").innerHTML = `<p class="mute">Le coach prépare ton programme…</p>`;
  const prompt = `${COACH_RULES}\n${profilTxt()}\nSéances par semaine : ${S.profil.dispo}.\n[[T_PLAN]]`;
  try { S.plan = await sample.json(prompt, { modelTier: "default", cache: false }); S.plan.ts = Date.now(); await save("plan", S.plan); renderPlan(); }
  catch (e) { $("plan-out").innerHTML = `<p class="mute">Le programme n'a pas pu être créé. Réessaie dans un instant.</p>`; }
  $("plan-gen").disabled = false;
};

// ---------- Analyse vidéo ----------
let poseTried = false;
function warmPose() {
  if (poseTried) return; const el = $("v-mp"); if (!el) return;
  if (!window.STPose) { el.textContent = "Détecteur de posture : chargement…"; addEventListener("stpose-ready", warmPose, { once: true }); setTimeout(() => { if (!window.STPose) el.textContent = "Détecteur de posture indisponible ici : le squelette sera estimé par l'IA."; }, 15000); return; }
  poseTried = true; el.textContent = "Détecteur de posture : chargement (environ 9 Mo la première fois, ensuite c'est gardé sur ton téléphone)…";
  const t0 = performance.now();
  window.STPose.load().then(() => { el.textContent = `Détecteur de posture prêt ✓ (calcul sur ton téléphone, ${Math.round((performance.now() - t0) / 100) / 10} s)`; el.style.color = "var(--ok)"; })
    .catch(e => { console.warn("MediaPipe", e); el.textContent = "Détecteur de posture indisponible ici : le squelette sera estimé par l'IA."; });
}
let base = [];
$("v-pick").onclick = () => $("v-file").click();
$("v-file").onchange = async () => {
  const f = $("v-file").files[0]; if (!f) return;
  $("v-st").textContent = "Lecture de la vidéo…"; $("v-go").disabled = true; $("v-film").innerHTML = ""; S.frames = []; base = [];
  const v = $("v-vid"); v.src = URL.createObjectURL(f);
  try {
    await new Promise((ok, ko) => { v.onloadedmetadata = ok; v.onerror = ko; setTimeout(ko, 15000); });
    const d = isFinite(v.duration) && v.duration > 0 ? v.duration : 5;
    const seek = t => new Promise(ok => { v.onseeked = ok; v.currentTime = Math.min(t, Math.max(0, d - 0.05)); setTimeout(ok, 3000); });
    // 1) on parcourt la vidéo en petit pour repérer les moments où ça bouge le plus (les frappes)
    const M = Math.min(36, Math.max(12, Math.round(d * 3))), sm = document.createElement("canvas"); sm.width = 48; sm.height = 48;
    const sg = sm.getContext("2d", { willReadFrequently: true }); let prev = null; const motion = [];
    for (let i = 0; i < M; i++) {
      const t = d * (0.04 + 0.92 * i / (M - 1)); await seek(t);
      sg.drawImage(v, 0, 0, 48, 48); const px = sg.getImageData(0, 0, 48, 48).data; const g = new Uint8Array(48 * 48);
      for (let p = 0; p < g.length; p++) g[p] = (px[p * 4] + px[p * 4 + 1] + px[p * 4 + 2]) / 3;
      let m = 0; if (prev) for (let p = 0; p < g.length; p++) m += Math.abs(g[p] - prev[p]);
      motion.push({ t, m }); prev = g; $("v-bar").style.width = ((i + 1) / M * 25) + "%";
    }
    // 2) on garde 6 moments forts, bien répartis (au moins 1/9 de la vidéo d'écart), plus le tout début pour la garde
    const N = 6, gap = d / 9, picked = [motion[0].t];
    for (const c of motion.slice(1).sort((a, b) => b.m - a.m)) { if (picked.length >= N) break; if (picked.every(t => Math.abs(t - c.t) >= gap)) picked.push(c.t); }
    for (let i = 0; picked.length < N && i < N; i++) { const t = d * (0.08 + 0.84 * i / (N - 1)); if (picked.every(x => Math.abs(x - t) >= gap / 2)) picked.push(t); }
    picked.sort((a, b) => a - b); S.frameTimes = picked.slice(); S.dur = d;
    for (let i = 0; i < picked.length; i++) {
      await seek(picked[i]);
      const k = Math.min(1, 512 / Math.max(v.videoWidth, v.videoHeight));
      const c = document.createElement("canvas"); c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k);
      c.getContext("2d").drawImage(v, 0, 0, c.width, c.height);
      base.push(c);
      S.frames.push(await new Promise(ok => c.toBlob(ok, "image/jpeg", 0.85)));
      $("v-bar").style.width = (25 + (i + 1) / picked.length * 15) + "%";
    }
    S.lowres = Math.min(v.videoWidth, v.videoHeight) < 300;
    drawFilm(null);
    $("v-st").textContent = S.lowres ? "6 images prêtes, mais la vidéo est de faible qualité : l'analyse sera moins fiable. Filme en meilleure définition si tu peux." : "6 images clés prêtes (choisies sur les moments de frappe).";
    $("v-go").disabled = false;
  } catch (e) { $("v-st").textContent = "Cette vidéo ne peut pas être lue ici. Essaie au format MP4."; }
};
const BONES = [["epaule_g", "epaule_d"], ["epaule_g", "coude_g"], ["coude_g", "poignet_g"], ["epaule_d", "coude_d"], ["coude_d", "poignet_d"], ["epaule_g", "hanche_g"], ["epaule_d", "hanche_d"], ["hanche_g", "hanche_d"], ["hanche_g", "genou_g"], ["genou_g", "cheville_g"], ["hanche_d", "genou_d"], ["genou_d", "cheville_d"]];
function drawFilm(skel, hits = []) {
  $("v-film").innerHTML = "";
  base.forEach((b, i) => {
    const fig = document.createElement("figure"); if (hits.includes(i + 1)) fig.className = "hit";
    const c = document.createElement("canvas"); c.width = b.width; c.height = b.height;
    const g = c.getContext("2d"); g.drawImage(b, 0, 0);
    const pts = skel && (skel.find(s => +s.image === i + 1) || {}).points;
    if (pts) {
      const P = k => Array.isArray(pts[k]) && pts[k].length === 2 && pts[k].every(n => typeof n === "number") ? [pts[k][0] * c.width, pts[k][1] * c.height] : null;
      g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0); g.globalAlpha = 1;
      g.lineCap = "round"; g.shadowColor = "#ff6a2a"; g.shadowBlur = 14;
      for (const [a, z] of BONES) { const A = P(a), Z = P(z); if (A && Z) { g.strokeStyle = "#ff7a45"; g.lineWidth = Math.max(3, c.width / 90); g.beginPath(); g.moveTo(...A); g.lineTo(...Z); g.stroke(); } }
      const H = P("tete"); if (H) { g.strokeStyle = "#ffb08a"; g.lineWidth = 3; g.beginPath(); g.arc(H[0], H[1], c.width / 26, 0, 7); g.stroke(); }
      g.fillStyle = "#fff"; for (const k of Object.keys(pts)) { const p = P(k); if (p) { g.beginPath(); g.arc(p[0], p[1], Math.max(2.5, c.width / 150), 0, 7); g.fill(); } }
    }
    fig.appendChild(c); fig.tabIndex = 0; fig.setAttribute("role", "button"); fig.setAttribute("aria-label", "Agrandir l'image " + (i + 1));
    const open = () => { $("lb-img").src = c.toDataURL("image/jpeg", .9); $("lb-cap").textContent = "Image " + (i + 1); $("lb").hidden = false; };
    fig.onclick = open; fig.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } };
    const cap = document.createElement("figcaption"); cap.textContent = "Image " + (i + 1); fig.appendChild(cap);
    $("v-film").appendChild(fig);
  });
}
$("v-go").onclick = async () => {
  if (!base.length) return;
  $("v-go").disabled = true;
  const disc = $("v-disc").value, what = $("v-what").value.trim().slice(0, 140), feel = $("v-feel").value.trim().slice(0, 160), who = $("v-who").value.trim().slice(0, 100), wsel = $("v-wsel").value;
  // 1) détection de posture locale (MediaPipe) : rien ne quitte le téléphone à cette étape
  let local = null;
  if (window.STPose) {
    $("v-st").textContent = "Détection de ta posture sur ton téléphone…"; $("v-bar").style.width = "45%";
    try { const d = await window.STPose.detect(base, wsel); const ok = d.filter(Boolean); if (ok.length >= 3) local = ok; } catch (e) { console.warn("MediaPipe indisponible", e); }
  }
  if (local) { drawFilm(local); S.lastMetrics = computeMetrics(local, disc, what, "MediaPipe, calculé sur ton téléphone"); }
  else S.lastMetrics = null;
  if (!sample) { $("v-st").textContent = local ? "Posture détectée. L'IA n'est pas disponible dans cette vue pour le commentaire." : "L'IA n'est pas disponible dans cette vue."; if (local) { $("v-res").innerHTML = `<h3>Métriques</h3><div id="v-met"></div>`; renderMetrics(S.lastMetrics); } $("v-go").disabled = false; return; }
  let lim = {}; try { lim = await sample.limits(); } catch (e) { }
  if (!lim.images) { $("v-st").textContent = "L'analyse d'images n'est pas disponible pour ce compte."; $("v-go").disabled = false; return; }
  $("v-st").textContent = "Le coach analyse ta technique…"; $("v-bar").style.width = "60%";
  // images envoyées : annotées du squelette MediaPipe si détecté
  let imgs = S.frames;
  if (local) imgs = await Promise.all([...document.querySelectorAll("#v-film canvas")].map(c => new Promise(ok => c.toBlob(ok, "image/jpeg", 0.85))));
  const metr = S.lastMetrics ? Object.fromEntries(Object.entries(S.lastMetrics).filter(([k]) => !["source", "note"].includes(k))) : null;
  const prompt = `${COACH_RULES}
${profilTxt()}
TÂCHE : analyse vidéo. Tu reçois 6 images clés, dans l'ordre, extraites des moments de frappe d'une vidéo de l'élève (discipline : ${disc}${what ? ` ; travail : « ${what} »` : ""}${feel ? ` ; ressenti : « ${feel} »` : ""}). Personne à analyser : ${who ? `« ${who} »` : wsel !== "auto" ? `celle de ${wsel === "centre" ? "au centre" : wsel}` : "non précisée : s'il y a plusieurs personnes, analyse celle qui exécute la technique et dis laquelle dans la synthèse"}.${S.lowres ? " La vidéo est en faible définition : sois prudent." : ""}
${local ? `[[T_VIDEO_MP]]${JSON.stringify(metr)}[[T_VIDEO_MP2]]` : "[[T_VIDEO_NOMP]]"}
[[T_VIDEO]]${local ? "" : "[[T_VIDEO_SK]]"}[[T_VIDEO_END]]`;
  try {
    const r = await sample.json(prompt, { images: imgs, modelTier: "complex", cache: false });
    $("v-bar").style.width = "100%";
    if (!local) { const sk = Array.isArray(r.squelette) ? r.squelette : []; S.lastMetrics = computeMetrics(sk, disc, what, "estimé par l'IA (MediaPipe n'a pas pu détecter ta posture)"); }
    renderAna(r, disc, local);
    renderMetrics(S.lastMetrics);
    const entry = { ts: Date.now(), disc, what, note: Math.round(+r.note_globale || 0), resume: String(r.synthese || "").slice(0, 300) };
    S.anas.unshift({ id: "a-" + entry.ts, ...entry }); await save("a-" + entry.ts, entry); stats(); renderHist();
    await mergeDossier(r.dossier, r.niveau_estime);
    $("v-st").textContent = "Analyse terminée.";
  } catch (e) {
    $("v-st").textContent = e && e.code === "rate_limited" ? "Trop de demandes : réessaie dans un instant." : "L'analyse n'a pas abouti. Réessaie avec une vidéo plus nette.";
    $("v-bar").style.width = "0";
  }
  $("v-go").disabled = false;
};
function renderAna(r, disc, local) {
  const crit = Array.isArray(r.criteres) ? r.criteres : [];
  const corr = Array.isArray(r.corrections) ? r.corrections.slice(0, 2) : [];
  const hits = corr.flatMap(c => Array.isArray(c.images) ? c.images.map(Number) : []);
  drawFilm(local || (Array.isArray(r.squelette) ? r.squelette : null), hits);
  const fia = String(r.fiabilite || "");
  const H = (n, t) => `<h3 style="margin-top:16px"><span style="color:var(--red2)">${n}.</span> ${t}</h3>`;
  $("v-res").innerHTML = `<h3>Analyse · ${esc(disc)}</h3>
    ${H(1, "Note globale et fiabilité")}
    <div class="row" style="align-items:flex-end;gap:16px;margin:6px 0"><div class="score">${esc(Math.round(+r.note_globale || 0))}</div><div><div class="mute small">sur 100</div><div class="small">Fiabilité : <b>${esc(fia || "?")}</b>${r.fiabilite_pct != null && r.fiabilite_pct !== "" ? ` (${esc(Math.round(+r.fiabilite_pct))} %)` : ""}</div><div class="small">Niveau estimé : <b>${esc(r.niveau_estime || "à confirmer")}</b> · confiance ${esc(r.confiance_niveau || "?")}</div></div></div>
    <p class="note">Squelette : ${local ? "détecté par MediaPipe sur ton téléphone" : "estimé par l'IA"}.</p>
    ${/faible/i.test(fia) ? `<div class="corr alert"><b>Analyse peu fiable</b><p class="small">Refilme-toi corps entier, pieds compris, de profil ou de trois-quarts, avec une bonne lumière, puis relance l'analyse.</p></div>` : ""}
    ${r.adaptation_blessure ? `<div class="corr" style="border-color:#2f5a3a"><b>Adapté à tes antécédents</b><p class="small">${esc(r.adaptation_blessure)}</p></div>` : ""}
    ${H(2, "Synthèse")}<p>${esc(r.synthese || r.resume)}</p>
    ${H(3, "Analyse biomécanique")}
    <div class="corr"><b>Ligne de force</b><p class="small">${esc(r.ligne_de_force)}</p></div>
    <div class="corr"><b>Économie et timing</b><p class="small">${esc(r.economie_timing)}</p></div>
    ${H(4, "Critères de performance")}
    <div class="bars">${crit.map(c => { const nv = c.note == null || c.note === "" || isNaN(+c.note); const n = nv ? 0 : Math.max(0, Math.min(10, +c.note)); return `<div class="b"><div class="t"><span>${esc(c.nom)}</span><b${nv ? ' class="mute"' : ""}>${nv ? "non vérifiable" : n + "/10"}</b></div><div class="tr"><div class="f" style="width:${n * 10}%"></div></div><div class="note">${esc(c.justification || c.commentaire)}</div></div>`; }).join("")}</div>
    ${H(5, "Points forts")}<ul>${(r.points_forts || []).slice(0, 2).map(p => `<li>${esc(p)}</li>`).join("")}</ul>
    ${H(6, "Les 2 corrections prioritaires")}
    ${corr.map((c, i) => `<div class="corr"><b>${i + 1}. ${esc(c.titre || c.probleme)}</b>${Array.isArray(c.images) && c.images.length ? ` <span class="note">(images ${c.images.map(Number).filter(Boolean).join(", ")})</span>` : ""}
      <p class="small"><b>Constat et risque :</b> ${esc(c.constat_risque || c.pourquoi)}</p>
      <p><span style="color:var(--glow)">Consigne mentale :</span> « ${esc(c.consigne_mentale || c.consigne)} »</p>
      <p class="small"><b>Exercice correctif :</b> ${esc(c.exercice)}</p>
      <p class="small"><b>Réussi quand :</b> ${esc(c.critere)}</p></div>`).join("")}
    ${H(7, "Limites de l'analyse")}<p class="small">${esc(r.limites)}</p>
    ${H(8, "Exercice du jour et prochaine étape")}
    <div class="corr" style="border-color:#5a2a22"><p class="small">${esc(typeof r.exercice_du_jour === "object" && r.exercice_du_jour ? [r.exercice_du_jour.nom, r.exercice_du_jour.description, r.exercice_du_jour.duree].filter(Boolean).join(" · ") : r.exercice_du_jour)}</p><p class="small mute">${esc(r.prochaine_etape || "Refais une analyse dans 2 à 4 semaines sur le même exercice.")}</p></div>
    <div id="v-met"></div>
    <div id="v-hist"></div>`;
  renderHist();
}
function renderHist() {
  const h = $("v-hist"); if (!h) return;
  h.innerHTML = S.anas.length ? `<h3 style="margin-top:14px">Mes analyses</h3><ul class="log">${S.anas.slice(0, 12).map(a => `<li><span>${fmtDate(a.ts)} · ${esc(a.disc)}${a.what ? " · " + esc(a.what) : ""}</span><b>${esc(a.note)}/100</b></li>`).join("")}</ul>` : "";
}

$("lb").onclick = () => $("lb").hidden = true;
addEventListener("keydown", e => { if (e.key === "Escape") { $("lb").hidden = true; } });

// ---------- Métriques de posture chiffrées ----------
const ang = (a, b, c) => { const v1 = [a[0] - b[0], a[1] - b[1]], v2 = [c[0] - b[0], c[1] - b[1]]; const d = Math.hypot(...v1) * Math.hypot(...v2); return d ? Math.round(Math.acos(Math.max(-1, Math.min(1, (v1[0] * v2[0] + v1[1] * v2[1]) / d))) * 180 / Math.PI) : null; };
const med = a => { const b = a.filter(x => x != null && isFinite(x)).sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : null; };
function computeMetrics(skel, disc, what, source) {
  const W = base[0] ? base[0].width : 1, H = base[0] ? base[0].height : 1;
  const gauch = /fausse|droite devant|gaucher/i.test(S.profil.garde || "");
  const F = gauch ? "d" : "g", R = gauch ? "g" : "d"; // côté avant / côté arrière
  let seen = 0, total = 0;
  const rows = skel.map(sk => { const p = {}; for (const [k, v] of Object.entries(sk.points || {})) { total++; if (Array.isArray(v) && v.length === 2 && v.every(n => typeof n === "number")) { p[k] = [v[0] * W, v[1] * H]; seen++; } } return { i: +sk.image, p }; }).filter(r => Object.keys(r.p).length);
  const torso = r => { const p = r.p; const s = p["epaule_" + F] && p["epaule_" + R] ? [(p["epaule_" + F][0] + p["epaule_" + R][0]) / 2, (p["epaule_" + F][1] + p["epaule_" + R][1]) / 2] : p["epaule_" + F] || p["epaule_" + R]; const h = p["hanche_" + F] && p["hanche_" + R] ? [(p["hanche_" + F][0] + p["hanche_" + R][0]) / 2, (p["hanche_" + F][1] + p["hanche_" + R][1]) / 2] : p["hanche_" + F] || p["hanche_" + R]; return s && h ? Math.hypot(s[0] - h[0], s[1] - h[1]) : null; };
  const T = med(rows.map(torso)); const cm = px => T ? Math.round(px / T * 50) : null; // torse ≈ 50 cm
  const facing = med(rows.map(r => r.p["cheville_" + F] && r.p["cheville_" + R] ? Math.sign(r.p["cheville_" + F][0] - r.p["cheville_" + R][0]) : null)) || 1;
  // garde main arrière : hauteur par rapport au menton (menton ≈ tête + 12 % du torse)
  const gardes = rows.map(r => r.p.tete && r.p["poignet_" + R] && T ? cm(r.p["poignet_" + R][1] - (r.p.tete[1] + 0.12 * T)) : null);
  const gm = med(gardes);
  const coude = med(rows.map(r => r.p["epaule_" + F] && r.p["coude_" + F] && r.p["hanche_" + F] ? ang(r.p["coude_" + F], r.p["epaule_" + F], r.p["hanche_" + F]) : null));
  const gArr = med(rows.map(r => r.p["hanche_" + R] && r.p["genou_" + R] && r.p["cheville_" + R] ? ang(r.p["hanche_" + R], r.p["genou_" + R], r.p["cheville_" + R]) : null));
  const gAv = med(rows.map(r => r.p["hanche_" + F] && r.p["genou_" + F] && r.p["cheville_" + F] ? ang(r.p["hanche_" + F], r.p["genou_" + F], r.p["cheville_" + F]) : null));
  const ecart = med(rows.map(r => r.p["cheville_" + F] && r.p["cheville_" + R] && T ? Math.abs(r.p["cheville_" + F][0] - r.p["cheville_" + R][0]) / T : null));
  const hipW = rows.map(r => r.p["hanche_" + F] && r.p["hanche_" + R] && T ? Math.abs(r.p["hanche_" + F][0] - r.p["hanche_" + R][0]) / T : null).filter(x => x != null);
  const rot = hipW.length >= 3 ? Math.max(...hipW) - Math.min(...hipW) : null;
  const teteDevant = rows.filter(r => r.p.tete && r.p["genou_" + F] && (r.p.tete[0] - r.p["genou_" + F][0]) * facing > 0.05 * (T || 100)).length;
  const menton = med(rows.map(r => r.p.tete && (r.p["epaule_" + F] || r.p["epaule_" + R]) && T ? ((r.p["epaule_" + F] || r.p["epaule_" + R])[1] - r.p.tete[1]) / T : null));
  // retour en garde : de l'image où le bras est le plus tendu à la suivante où la main revient au menton
  const ext = rows.map(r => { let best = null; for (const sd of [F, R]) { const s = r.p["epaule_" + sd], w = r.p["poignet_" + sd]; if (s && w && T) { const e = Math.hypot(w[0] - s[0], w[1] - s[1]) / T; if (best == null || e > best.e) best = { e, sd }; } } return best ? { i: r.i, ...best } : null; }).filter(Boolean);
  let retour = null;
  if (ext.length && S.frameTimes && S.frameTimes.length) {
    const mx = ext.reduce((a, b) => b.e > a.e ? b : a);
    if (mx.e > 0.9) { const back = rows.find(r => r.i > mx.i && r.p["poignet_" + mx.sd] && r.p.tete && T && Math.abs(r.p["poignet_" + mx.sd][1] - (r.p.tete[1] + 0.12 * T)) < 0.25 * T); if (back) retour = Math.round((S.frameTimes[back.i - 1] - S.frameTimes[mx.i - 1]) * 100) / 100; }
  }
  const lab = (v, f) => v == null ? null : f(v);
  return {
    source, action_detectee: what || "non précisée", discipline: disc, duree_sec: S.dur ? Math.round(S.dur) : null,
    confiance_detection: total ? Math.round(seen / total * 100) / 100 : 0,
    garde_main_arriere_hauteur: lab(gm, v => `${v <= 3 ? "haute" : v <= 12 ? "moyenne" : "basse"} (${v > 0 ? "-" : "+"}${Math.abs(v)} cm du menton)`),
    coude_avant_ouverture_deg: coude, angle_genou_avant_deg: gAv, angle_genou_arriere_deg: gArr,
    ecart_pieds: lab(ecart, v => `${Math.round(v * 50)} cm environ (${v > 1.5 ? "base trop longue" : v < 0.7 ? "base trop courte" : "correcte"})`),
    rotation_hanche: lab(rot, v => v < 0.15 ? "faible" : v < 0.35 ? "moyenne" : "forte"),
    tete_devant_genou_avant: rows.length ? `${teteDevant} image(s) sur ${rows.length}` : null,
    retour_garde_sec: retour, menton_position: lab(menton, v => v > 0.55 ? "levé" : v < 0.25 ? "rentré" : "neutre"),
    note: "Valeurs approximatives : estimées sur 6 images, échelle calculée sur la longueur du torse (environ 50 cm)."
  };
}
function renderMetrics(m) {
  const box = $("v-met"); if (!box || !m) return;
  const L = [["Confiance de détection", m.confiance_detection != null ? Math.round(m.confiance_detection * 100) + " %" : null], ["Garde main arrière", m.garde_main_arriere_hauteur], ["Ouverture coude avant", m.coude_avant_ouverture_deg != null ? m.coude_avant_ouverture_deg + "°" : null], ["Genou avant", m.angle_genou_avant_deg != null ? m.angle_genou_avant_deg + "°" : null], ["Genou arrière", m.angle_genou_arriere_deg != null ? m.angle_genou_arriere_deg + "°" : null], ["Écart des pieds", m.ecart_pieds], ["Rotation de hanche", m.rotation_hanche], ["Tête devant le genou avant", m.tete_devant_genou_avant], ["Retour en garde", m.retour_garde_sec != null ? m.retour_garde_sec + " s" : null], ["Menton", m.menton_position]];
  box.innerHTML = `<h3 style="margin-top:14px">Métriques de posture</h3><p class="note">Source : ${esc(m.source)}. ${esc(m.note)}</p>
    <table class="stack" style="width:100%;border-collapse:collapse;font-size:15px"><tbody>${L.map(([k, v]) => `<tr style="border-bottom:1px solid #22222a"><td style="padding:6px 0;color:var(--mute)">${esc(k)}</td><td style="text-align:right;font-weight:600${v == null ? ";color:var(--mute)" : ""}">${v == null ? "non mesurable" : esc(v)}</td></tr>`).join("")}</tbody></table>
    <div class="row" style="margin-top:10px"><button class="btn small" id="v-express">Conseil express (chiffré)</button><span class="note">Réponse courte basée seulement sur ces chiffres.</span></div><div id="v-expout"></div>`;
  $("v-express").onclick = express;
}
const EXPRESS_RULES = "[[EXPRESS_RULES]]"; // le vrai texte est sur le serveur
async function express() {
  if (!sample || !S.lastMetrics) return;
  const b = $("v-express"); b.disabled = true; b.textContent = "…";
  const data = { profil: { discipline: S.lastMetrics.discipline, niveau: S.profil.niv, objectif: S.profil.obj, garde: S.profil.garde || "orthodoxe", materiel: S.checkin ? S.checkin.mat : [], blessures: S.profil.bless ? [S.profil.bless] : [] }, action_detectee: S.lastMetrics.action_detectee, duree_sec: S.lastMetrics.duree_sec, metriques: Object.fromEntries(Object.entries(S.lastMetrics).filter(([k]) => !["source", "action_detectee", "discipline", "duree_sec", "note"].includes(k))) };
  try { const r = await sample(`${EXPRESS_RULES}\nDONNÉES :\n${JSON.stringify(data)}`, { modelTier: "default", cache: false, onText: ({ text }) => { $("v-expout").innerHTML = `<div class="corr">${md(text)}</div>`; } }); $("v-expout").innerHTML = `<div class="corr">${md(r.text)}</div>`; }
  catch (e) { $("v-expout").innerHTML = `<p class="note">Le conseil express n'a pas pu être généré.</p>`; }
  b.disabled = false; b.textContent = "Conseil express (chiffré)";
}

// ---------- Minuteur de rounds ----------
const PRESETS = [["Boxe amateur", 3, 180, 60], ["Boxe pro", 12, 180, 60], ["MMA", 5, 300, 60], ["Muay-thaï", 5, 180, 120], ["Judo", 4, 240, 60], ["Débutant", 4, 120, 60], ["Tabata", 8, 20, 10]];
$("r-presets").innerHTML = PRESETS.map((p, i) => `<button type="button" data-i="${i}" class="small">${p[0]}</button>`).join("");
$("r-presets").onclick = e => { const b = e.target.closest("button"); if (!b) return; const p = PRESETS[b.dataset.i]; $("r-n").value = p[1]; $("r-len").value = p[2]; $("r-rest").value = p[3]; resetTimer(); };
let T = null, AC = null;
const fmt = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
function beep(f = 880, d = 0.15, n = 1) { if (!AC) return; for (let i = 0; i < n; i++) { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = f; o.type = "square"; g.gain.setValueAtTime(0.0001, AC.currentTime + i * (d + .08)); g.gain.exponentialRampToValueAtTime(0.25, AC.currentTime + i * (d + .08) + .01); g.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + i * (d + .08) + d); o.connect(g).connect(AC.destination); o.start(AC.currentTime + i * (d + .08)); o.stop(AC.currentTime + i * (d + .08) + d + .02); } }
const bell = () => beep(1250, 0.5, 3);
function say(text) {
  if (!$("r-voice").checked) return;
  const fallback = () => { try { const u = new SpeechSynthesisUtterance(text); u.lang = "fr-FR"; u.rate = 1.1; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { } };
  if (tts) tts.speak(text, { language: "fr", rate: 1.15 }).catch(fallback); else fallback();
}
const isDebutant = () => /débutant/i.test(S.profil.niv || "");
function sayMode() { const v = $("r-say") ? $("r-say").value : "auto"; return v === "auto" ? (isDebutant() ? "mots" : "chiffres") : v; }
function combo() {
  const sets = ST.comboSets[S.profil.disc] || ["boxe"];
  let pool = sets.flatMap(k => ST.combos[k] || []);
  // Niveau plus élevé : on ajoute les enchaînements longs (1-1-2-6-5…)
  if (!isDebutant() && sets.includes("boxe")) pool = pool.concat(ST.combos.boxeAvance || [], ST.combos.boxeAvance || []);
  return pool[Math.floor(Math.random() * pool.length)];
}
// 1 = direct avant, 2 = direct arrière, 3 = crochet avant, 4 = crochet arrière, 5 = uppercut avant, 6 = uppercut arrière.
// En garde orthodoxe le bras avant est le gauche ; en fausse garde on inverse.
function comboMots(k) {
  const g = /fausse|droite devant|gaucher/i.test(S.profil.garde || "");
  const av = g ? "droit" : "gauche", ar = g ? "gauche" : "droit";
  const N = { 1: g ? "droite" : "gauche", 2: g ? "gauche" : "droite", 3: "crochet " + av, 4: "crochet " + ar, 5: "uppercut " + av, 6: "uppercut " + ar };
  return k.replace(/\b[1-6](?:-[1-6])*\b/g, m => m.split("-").map(x => N[x]).join(", "));
}
// Garde l'écran allumé pendant le minuteur (sinon le téléphone se met en veille et le chrono s'arrête)
const WL = { s: null, async on() { try { if ("wakeLock" in navigator && !this.s) { this.s = await navigator.wakeLock.request("screen"); this.s.addEventListener("release", () => { this.s = null; }); } } catch (e) { } }, off() { try { this.s && this.s.release(); } catch (e) { } this.s = null; } };
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && T && !T.paused) WL.on(); });
const REST_TIPS = ["Respire par le nez, souffle long", "Bois une petite gorgée", "Relâche les épaules", "Pense à ta garde au prochain round", "Secoue les bras, détends-toi"];
function cfg() { return { n: Math.max(1, +$("r-n").value || 1), len: Math.max(10, +$("r-len").value || 180), rest: Math.max(0, +$("r-rest").value || 0), mode: $("r-mode").value, every: Math.max(3, +$("r-every").value || 7) }; }
function resetTimer() {
  if (T) clearInterval(T.iv); T = null; WL.off(); const c = cfg(); $("r-phase").style.color = "";
  $("r-phase").textContent = "PRÊT"; $("r-clock").textContent = fmt(c.len); $("r-count").textContent = `Round 1 / ${c.n}`; $("r-call").textContent = ""; $("r-arc").style.strokeDashoffset = 0; $("r-start").textContent = "Démarrer";
}
function phaseStart(ph) {
  const c = T.c; T.ph = ph; T.t0 = performance.now(); T.dur = ph === "prep" ? 5 : ph === "round" ? c.len : c.rest; T.lastCall = 0; T.warned = false; T.cd = 99; $("r-clock").textContent = fmt(T.dur); $("r-arc").style.strokeDashoffset = 0;
  $("r-phase").textContent = ph === "prep" ? "PRÉPARE-TOI" : ph === "round" ? "COMBATS" : "REPOS";
  $("r-phase").style.color = ph === "round" ? "var(--red2)" : ph === "rest" ? "var(--ok)" : "";
  $("r-count").textContent = `Round ${T.r} / ${c.n}`;
  if (ph === "prep") { $("r-call").textContent = "Mets-toi en garde"; say("Prépare-toi, mets-toi en garde"); }
  else if (ph === "round") { bell(); $("r-call").textContent = ""; say(T.r === c.n && c.n > 1 ? "Dernier round, donne tout !" : `Round ${T.r}`); }
  else if (ph === "rest") { bell(); const tip = REST_TIPS[Math.floor(Math.random() * REST_TIPS.length)]; $("r-call").textContent = tip; say(`Repos. ${T.r} round${T.r > 1 ? "s" : ""} sur ${c.n}. ${tip}`); }
}
function tick() {
  const c = T.c; const el = T.paused ? T.el : (performance.now() - T.t0) / 1000; const left = T.dur - el;
  $("r-clock").textContent = fmt(Math.max(0, left));
  $("r-arc").style.strokeDashoffset = 339.3 * Math.min(1, el / T.dur);
  if (T.ph === "round") {
    if (!T.warned && left <= 10 && T.dur > 20) { T.warned = true; beep(1000, .08, 3); if (c.mode === "sac") { $("r-call").textContent = "ACCÉLÈRE !"; say("Accélère, 10 secondes"); } else if (c.mode !== "libre") { T.lastCall = el + 2; say("10 secondes, finis fort"); } }
    if (c.mode !== "libre" && el - T.lastCall >= c.every && left > 3) { T.lastCall = el; let k = combo(); for (let i = 0; i < 4 && k === T.lastK; i++) k = combo(); T.lastK = k; const mots = sayMode() === "mots"; const txt = mots ? comboMots(k) : k;
      $("r-call").innerHTML = esc((c.mode === "pattes" ? "Pattes : " : "") + txt) + (mots && /\d/.test(k) ? `<span class="call-n">${esc(k)}</span>` : "");
      say(mots ? txt : k.replace(/-/g, ", ")); }
  }
  // Compte à rebours 3, 2, 1 avant chaque round (préparation et fin du repos)
  if (!T.paused && (T.ph === "prep" || T.ph === "rest") && left > 0 && left <= 3) { const s = Math.ceil(left); if (s < T.cd) { T.cd = s; beep(660, .07); say(String(s)); $("r-call").textContent = String(s); } }
  if (left <= 0) {
    if (T.ph === "prep") phaseStart("round");
    else if (T.ph === "round") { T.done++; if (T.r >= c.n) return finish(); if (c.rest > 0) phaseStart("rest"); else { T.r++; phaseStart("round"); } }
    else if (T.ph === "rest") { T.r++; phaseStart("round"); }
  }
}
async function finish() {
  clearInterval(T.iv); WL.off(); bell(); $("r-phase").textContent = "TERMINÉ"; $("r-phase").style.color = "var(--ok)"; $("r-call").textContent = "Bien joué ! Séance ajoutée au carnet."; say("Séance terminée, bien joué");
  const ex = T.c.mode === "sac" ? "Rounds de sac" : "Rounds de shadow";
  await addLog(ex, T.done, `Minuteur : ${T.done} x ${fmt(T.c.len)}`);
  if (T.c.len >= 60) try { dispatchEvent(new CustomEvent("st-points", { detail: { kind: "round", n: T.done } })); } catch (e) { }
  T = null; $("r-start").textContent = "Démarrer";
}
$("r-start").onclick = () => {
  try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume(); } catch (e) { }
  if (!T) { T = { c: cfg(), r: 1, done: 0 }; phaseStart("prep"); T.iv = setInterval(tick, 200); $("r-start").textContent = "Pause"; WL.on(); return; }
  if (T.paused) { T.t0 = performance.now() - T.el * 1000; T.paused = false; $("r-start").textContent = "Pause"; $("r-phase").textContent = T.phLabel; WL.on(); }
  else { T.el = (performance.now() - T.t0) / 1000; T.paused = true; $("r-start").textContent = "Reprendre"; T.phLabel = $("r-phase").textContent; $("r-phase").textContent = "PAUSE"; try { speechSynthesis.cancel(); } catch (e) { } WL.off(); }
};
$("r-reset").onclick = resetTimer;
["r-n", "r-len", "r-rest"].forEach(i => $(i).addEventListener("change", () => { if (!T) resetTimer(); }));

// ---------- Carnet de progression ----------
async function addLog(ex, val, note) {
  const e = { ts: Date.now(), ex, val: +val, note: note || "" };
  S.logs.push({ id: "l-" + e.ts, ...e }); await save("l-" + e.ts, e); renderLogs(); stats(); syncShare();
}
$("g-add").onclick = async () => {
  const v = parseFloat($("g-val").value); if (!isFinite(v)) { $("g-msg").textContent = "Indique une valeur."; return; }
  await addLog($("g-ex").value, v, $("g-note").value.trim().slice(0, 140));
  $("g-val").value = ""; $("g-note").value = ""; $("g-msg").textContent = "Ajouté"; $("g-pick").value = S.logs[S.logs.length - 1].ex; drawChart();
  setTimeout(() => $("g-msg").textContent = "", 2000);
};
function renderLogs() {
  const exs = [...new Set(S.logs.map(l => l.ex))];
  const cur = $("g-pick").value;
  $("g-pick").innerHTML = exs.length ? opts(exs, exs.includes(cur) ? cur : exs[exs.length - 1]) : `<option>Aucune donnée</option>`;
  $("g-rec").innerHTML = exs.length ? exs.map(x => { const vs = S.logs.filter(l => l.ex === x).map(l => l.val); const best = /Poids de corps/.test(x) ? vs[vs.length - 1] : Math.max(...vs); return `<div><span class="small mute">${esc(x)}</span><b>${esc(best)}</b><span class="note">${/Poids de corps/.test(x) ? "dernier" : "record"}</span></div>`; }).join("") : `<div class="defi1"><b>🔥 Ton premier défi</b><p>Fais 3 rounds de 2 minutes de shadow boxing aujourd'hui. Va au bout avec le minuteur : la séance s'ajoute toute seule ici.</p><a class="btn small" href="#rounds" style="text-decoration:none">Lancer le minuteur</a></div>`;
  $("g-log").innerHTML = S.logs.slice().reverse().slice(0, 60).map(l => `<li><span><b>${esc(l.ex)}</b> · ${esc(l.val)}<br><span class="note">${fmtDate(l.ts)}${l.note ? " · " + esc(l.note) : ""}</span></span><button class="ghost small" data-del="${esc(l.id)}" aria-label="Supprimer">✕</button></li>`).join("") || `<li class="mute">Rien pour l'instant.</li>`;
  drawChart();
}
$("g-log").onclick = async e => { const b = e.target.closest("[data-del]"); if (!b) return; const id = b.dataset.del; S.logs = S.logs.filter(l => l.id !== id); await remove(id); renderLogs(); stats(); };
$("g-pick").onchange = drawChart;
function drawChart() {
  const svg = $("g-chart"); const W = svg.clientWidth || 320, H = 220, p = 30;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  const pts = S.logs.filter(l => l.ex === $("g-pick").value);
  if (pts.length < 2) { svg.innerHTML = `<text x="${W / 2}" y="${H / 2}" fill="#a49f97" text-anchor="middle" font-size="14">Ajoute au moins 2 perfs pour voir ta courbe</text>`; return; }
  const xs = pts.map(l => l.ts), ys = pts.map(l => l.val);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const X = t => p + (W - 2 * p) * ((t - x0) / ((x1 - x0) || 1)), Y = v => H - p - (H - 2 * p) * ((v - y0) / ((y1 - y0) || 1));
  const d = pts.map((l, i) => `${i ? "L" : "M"}${X(l.ts).toFixed(1)},${Y(l.val).toFixed(1)}`).join("");
  svg.innerHTML = `<defs><linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff4b3e" stop-opacity=".35"/><stop offset="1" stop-color="#ff4b3e" stop-opacity="0"/></linearGradient></defs>
    <path d="${d}L${X(x1)},${H - p}L${X(x0)},${H - p}Z" fill="url(#ga)"/><path d="${d}" fill="none" stroke="#ff7a45" stroke-width="3" style="filter:drop-shadow(0 0 6px #ff6a2a)"/>
    ${pts.map(l => `<circle cx="${X(l.ts)}" cy="${Y(l.val)}" r="4" fill="#fff"/>`).join("")}
    <text x="${p}" y="16" fill="#a49f97" font-size="12">max ${esc(y1)}</text><text x="${p}" y="${H - 8}" fill="#a49f97" font-size="12">${fmtDate(x0)}</text><text x="${W - p}" y="${H - 8}" fill="#a49f97" font-size="12" text-anchor="end">${fmtDate(x1)}</text>`;
}
const chartObs = new ResizeObserver(() => { if (S.tab === "progres") drawChart(); }); chartObs.observe($("g-chart"));
function stats() {
  const now = new Date(); const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7)).getTime();
  $("h-sem").textContent = new Set(S.logs.filter(l => l.ts >= monday).map(l => new Date(l.ts).toDateString())).size;
  $("h-rounds").textContent = S.logs.filter(l => /Rounds/.test(l.ex)).reduce((s, l) => s + l.val, 0);
  $("h-ana").textContent = S.anas.length;
}

// ---------- Défis du club ----------
function renderDefis() {
  const keep = {}; document.querySelectorAll("#d-list input").forEach(i => keep[i.id] = i.value);
  const all = [...ST.defis, ...S.defisDb];
  const rows = Object.entries(S.scores);
  $("d-list").innerHTML = all.map(d => {
    const lb = rows.map(([id, s]) => ({ id, pseudo: s.pseudo || "Anonyme", v: s.vals && s.vals[d.id] })).filter(x => typeof x.v === "number").sort((a, b) => b.v - a.v).slice(0, 5);
    return `<div class="defi"><b>${esc(d.t)}</b><div class="row" style="margin-top:8px"><input type="number" step="any" inputmode="decimal" id="dv-${esc(d.id)}" placeholder="Ton score (${esc(d.unite)})" style="flex:1;width:auto"><button class="btn" data-defi="${esc(d.id)}">Valider</button></div>
      <ol class="lb">${lb.map((x, i) => `<li><span>${i === 0 ? "🥇 " : i === 1 ? "🥈 " : i === 2 ? "🥉 " : ""}${esc(x.pseudo)}${x.id === uid ? " (toi)" : ""}</span><b>${esc(x.v)} ${esc(d.unite)}</b></li>`).join("") || `<li class="mute">Personne encore : sois le premier !</li>`}</ol></div>`;
  }).join("");
  for (const [k, v] of Object.entries(keep)) if ($(k)) $(k).value = v;
}
$("d-list").onclick = async e => {
  const b = e.target.closest("[data-defi]"); if (!b) return;
  const id = b.dataset.defi, v = parseFloat($("dv-" + id).value);
  if (!isFinite(v)) return;
  if (!db || !uid) { b.textContent = "Connecte-toi"; return; }
  if (!S.profil.pseudo) { location.hash = "accueil"; $("p-pseudo").focus(); $("p-msg").textContent = "Choisis d'abord un pseudo."; return; }
  const mine = S.scores[uid] || { vals: {} };
  const vals = { ...(mine.vals || {}) }; vals[id] = Math.max(v, typeof vals[id] === "number" ? vals[id] : -Infinity);
  try { await db.doc("scores/" + uid).set({ pseudo: S.profil.pseudo, vals, at: Date.now() }); b.textContent = "Enregistré"; }
  catch (err) { b.textContent = "Réservé aux membres invités"; }
  setTimeout(() => b.textContent = "Valider", 2500);
};
$("d-add").onclick = async () => {
  const t = $("d-t").value.trim().slice(0, 60), u = $("d-u").value.trim().slice(0, 20) || "points"; if (!t || !db) return;
  const id = "d" + Date.now(); try { await db.doc("defis/" + id).set({ t, unite: u, at: Date.now() }); $("d-t").value = ""; $("d-u").value = ""; } catch (e) { }
};

// ---------- Techniques ----------
// Photo libre de droits (Wikimedia Commons), avec le crédit obligatoire
function techImg(t) {
  const f = t.img.f, page = "https://commons.wikimedia.org/wiki/File:" + encodeURIComponent(f.replace(/ /g, "_"));
  const src = "https://commons.wikimedia.org/wiki/Special:FilePath/" + encodeURIComponent(f.replace(/ /g, "_")) + "?width=640";
  return `<figure class="tech-img"><img src="${esc(src)}" alt="${esc(t.n)}" loading="lazy" referrerpolicy="no-referrer"><figcaption>Photo : ${esc(t.img.by)} · ${esc(t.img.lic)} · <a href="${esc(page)}" target="_blank" rel="noopener">Wikimedia Commons</a></figcaption></figure>`;
}
function renderTech() {
  const d = $("t-disc").value, q = $("t-q").value.trim().toLowerCase();
  const list = ST.techniques.filter(t => (!d || (d === "__sub" ? t.cat === "sub" : t.d.includes(d))) && (!q || (t.n + t.etapes.join(" ")).toLowerCase().includes(q)));
  $("t-list").innerHTML = list.map(t => `<article class="tech">${CLIP3D[t.n] ? `<div class="v3box" data-v3="${esc(CLIP3D[t.n])}" role="button" aria-label="Voir le boxeur néon : ${esc(t.n)}"></div>` : ""}${t.img ? techImg(t) : ""}<h3>${esc(t.n)}</h3><div class="note">${esc(t.d.slice(0, 4).join(" · "))}${t.d.length > 4 ? " …" : ""} · niveau ${"●".repeat(t.niv)}${"○".repeat(3 - t.niv)}</div>
    <div class="k">Étapes</div><ol>${t.etapes.map(x => `<li>${esc(x)}</li>`).join("")}</ol>
    <div class="k">Erreurs fréquentes</div><ul>${t.erreurs.map(x => `<li>${esc(x)}</li>`).join("")}</ul>
    <div class="k">Image à garder en tête</div><p class="small">« ${esc(t.consigne)} »</p>
    <div class="k">Exercice éducatif</div><p class="small">${esc(t.educatif)}</p>
    ${t.secu ? `<p class="tech-secu">⚠️ ${esc(t.secu)}</p>` : ""}
    <div class="row" style="gap:8px;flex-wrap:wrap"><button class="small" data-ask="${esc(t.n)}">Demander au coach</button></div></article>`).join("") || `<p class="mute">Aucune technique trouvée.</p>`;
  if (window.STView3D) STView3D.attach($("t-list")); else addEventListener("stview3d-ready", () => STView3D.attach($("t-list")), { once: true });
}
$("t-disc").onchange = renderTech; $("t-q").oninput = renderTech;
$("t-list").onclick = e => { const b = e.target.closest("[data-ask]"); if (!b) return; location.hash = "coach"; $("c-in").value = `Explique-moi « ${b.dataset.ask} » en ${S.profil.disc}, adapté à mon niveau, avec une progression et un exercice.`; send(); };
$("t-meth").innerHTML = ST.methode.map(m => `<div><b>${esc(m.t)}</b><span class="small">${esc(m.d)}</span></div>`).join("");
$("t-refs").innerHTML = ST.refs.map(r => `<li><a href="${esc(r.u)}" target="_blank" rel="noopener">${esc(r.t)}</a></li>`).join("");
function renderVideos() {
  $("t-vids").innerHTML = S.videos.length ? S.videos.map(v => `<div><video src="${esc(/^https:\/\//.test(v.url || "") ? v.url : "")}" controls preload="metadata" playsinline></video><div class="row" style="justify-content:space-between"><span class="small"><b>${esc(v.t)}</b> · ${esc(v.d)}</span>${canEdit ? `<button class="ghost small" data-vdel="${esc(v.id)}" aria-label="Retirer">✕</button>` : ""}</div></div>`).join("") : `<p class="mute">Le coach n'a pas encore ajouté de vidéo.</p>`;
}
$("t-vb").onclick = () => $("t-vf").click();
$("t-vf").onchange = async () => {
  const f = $("t-vf").files[0]; if (!f || !assets || !db) return;
  if (f.size > 32 * 1024 * 1024) { $("t-vmsg").textContent = "Vidéo trop lourde (32 Mo maximum)."; return; }
  $("t-vmsg").textContent = "Envoi en cours…";
  try { const a = await assets.upload(f); await db.doc("videos/v" + Date.now()).set({ asset: a.id, url: a.url, t: $("t-vt").value.trim().slice(0, 60) || "Vidéo du coach", d: $("t-vd").value, at: Date.now() }); $("t-vmsg").textContent = "Vidéo ajoutée."; $("t-vt").value = ""; }
  catch (e) { $("t-vmsg").textContent = e && e.message ? String(e.message) : "L'envoi a échoué."; }
  $("t-vf").value = "";
};
$("t-vids").onclick = async e => { const b = e.target.closest("[data-vdel]"); if (!b || !db) return; try { await db.doc("videos/" + b.dataset.vdel).delete(); } catch (err) { } };

// ---------- Check-in du jour ----------
const PMAT = ["Sac", "Pattes d'ours", "Miroir", "Tapis", "Partenaire", "Corde à sauter", "Élastiques", "Haltères", "Barre de traction"];
function renderPMat() { const cur = S.profil.mat || []; $("p-mat").innerHTML = PMAT.map(m => `<label style="cursor:pointer"><input type="checkbox" value="${esc(m)}"${cur.includes(m) ? " checked" : ""}> ${esc(m)}</label>`).join(""); }
function healthUI() { const ok = santeOK(); $("p-bless").disabled = !ok; $("p-bstat").disabled = !ok; $("p-health-off").hidden = ok; document.querySelectorAll("#p-bchips input").forEach(i => i.disabled = !ok); $("k-zone").disabled = !ok; if ($("md-sante")) $("md-sante").checked = ok; }
const BCHIPS = ["Ischio-jambiers", "Genou / LCA", "Épaule", "Cheville", "Dos / lombaires", "Poignet / main", "Commotion"];
$("p-bchips").innerHTML = BCHIPS.map(b => `<label style="cursor:pointer"><input type="checkbox" value="${esc(b)}"> ${esc(b)}</label>`).join("");
$("p-bchips").onchange = e => { const v = e.target.value; const cur = $("p-bless").value.split(/\s*,\s*/).filter(Boolean); const i = cur.findIndex(x => x.toLowerCase().includes(v.toLowerCase().split(" ")[0])); if (e.target.checked && i < 0) cur.push(v); if (!e.target.checked && i >= 0) cur.splice(i, 1); $("p-bless").value = cur.join(", "); };
// Matériel : on reprend celui du profil (pas de double saisie), seul « espace réduit » se règle chaque jour
function renderKMat() {
  const m = (S.profil && S.profil.mat) || [];
  $("k-mat").innerHTML = `<p class="small" style="margin:0 0 6px;width:100%">${m.length ? esc(m.join(", ")) : "Aucun matériel indiqué"} · <a href="#accueil" id="k-matedit">modifier dans mon profil</a></p><label><input type="checkbox" id="k-esp"> Espace réduit aujourd'hui</label>`;
  $("k-matedit").onclick = e => { e.preventDefault(); const p = $("p-mat"); if (p) p.scrollIntoView({ behavior: "smooth", block: "center" }); };
}
renderKMat();
["fat", "som", "str"].forEach(k => $("k-" + k).addEventListener("input", () => $("o-" + k).textContent = $("k-" + k).value));
$("k-go").onclick = async () => {
  S.checkin = { ts: Date.now(), fat: +$("k-fat").value, som: +$("k-som").value, str: +$("k-str").value, dur: $("k-dur").value, dou: $("k-dou").value, zone: santeOK() ? $("k-zone").value.trim().slice(0, 40) : "", ctx: $("k-ctx").value.trim().slice(0, 160), mat: [...((S.profil && S.profil.mat) || []), ...($("k-esp").checked ? ["Espace réduit"] : [])] };
  try { dispatchEvent(new CustomEvent("st-points", { detail: { kind: "checkin", n: 1 } })); } catch (e) { }
  save("checkin", S.checkin); syncShare();
  const out = $("k-out");
  const alerte = /forte|choc/.test(S.checkin.dou);
  if (alerte) out.innerHTML = `<div class="sec alert"><b>Stop pour aujourd'hui sur cette zone.</b><p class="small">Une douleur forte ou un choc à la tête demandent un avis médical rapide (médecin ou kiné). En cas de vertiges, vomissements, confusion ou maux de tête qui augmentent après un choc : appelle le 15 ou le 112.</p><p class="small"><a href="#sante">Voir les professionnels partenaires et générer mon bilan à leur montrer</a></p></div>`;
  else out.innerHTML = "";
  if (alerte && !santeOK()) { out.innerHTML += `<div class="sec"><b>Aujourd'hui : repos actif</b><p class="small">Respiration carrée, marche légère et mobilité douce sans douleur, sur les autres zones seulement. Reprends l'entraînement après un avis médical.</p></div>`; return; }
  if (!sample) { out.innerHTML += `<p class="mute">L'IA n'est pas disponible dans cette vue.</p>`; return; }
  $("k-go").disabled = true; $("k-st").textContent = "Le coach adapte ta séance…";
  const prompt = `${COACH_RULES}\n${profilTxt()}\nContexte du jour : ${S.checkin.ctx || "rien de spécial"}. Temps disponible : ${S.checkin.dur}.
[[T_CHECKIN]] ${alerte ? "[[T_CHECKIN_ALERTE]]" : ""}
[[T_CHECKIN_JSON]]`;
  try {
    const r = await sample.json(prompt, { modelTier: "default", cache: false });
    out.innerHTML += `<div class="sec"><b>${esc(r.verdict)}</b><p class="small mute">${esc(r.pourquoi)}</p></div>` + (r.blocs || []).map(b => `<div class="sec"><b>${esc(b.titre)}</b> <span class="mute small">${esc(b.duree)}</span><p class="small">${esc(b.contenu)}</p></div>`).join("")
      + `<div class="sec"><b>Réussi quand :</b> <span class="small">${esc(r.critere)}</span></div><div class="sec"><b>Récup et nutrition :</b> <span class="small">${esc(r.recup)}</span></div><div class="sec"><b>Mental :</b> <span class="small">${esc(r.mental)}</span></div>`
      + `<button class="small" id="k-done">J'ai fait la séance</button>`;
    $("k-done").onclick = async () => { await addLog("Séance du jour (min)", parseInt(S.checkin.dur) || 45, r.verdict ? String(r.verdict).slice(0, 120) : ""); $("k-done").textContent = "Ajoutée au carnet ✓"; $("k-done").disabled = true; };
  } catch (e) { out.innerHTML += `<p class="mute">La séance n'a pas pu être créée. Réessaie dans un instant.</p>`; }
  $("k-go").disabled = false; $("k-st").textContent = "";
};

// ---------- Respiration carrée ----------
let brT = null;
$("br-open").onclick = () => {
  $("br").hidden = false; let i = 0; const steps = [["Inspire", 1], ["Bloque", 1], ["Expire", .55], ["Bloque", .55]];
  const step = () => { const [t, sc] = steps[i % 4]; $("br-txt").textContent = t; $("br-orb").style.transform = `scale(${sc})`; i++; if (i >= 4 * 8) { $("br-txt").textContent = "Bien joué"; clearInterval(brT); } };
  step(); brT = setInterval(step, 4000);
};
$("br-close").onclick = () => { clearInterval(brT); $("br").hidden = true; $("br-orb").style.transform = "scale(.55)"; };

// ---------- Dossier de progression ----------
async function mergeDossier(d, niv) {
  if (!d && !niv) return;
  const cur = S.dossier || { competences: [], faiblesses: [], jalons: [] };
  const uniq = (a, b, n) => [...new Set([...(b || []).map(x => String(x).trim()).filter(Boolean), ...(a || [])])].slice(0, n);
  S.dossier = { niveau_estime: niv || cur.niveau_estime || "", competences: uniq(cur.competences, d && d.competences, 12), faiblesses: uniq(cur.faiblesses, d && d.faiblesses, 8), jalons: (d && d.jalons && d.jalons.filter(Boolean).length ? d.jalons.filter(Boolean).slice(0, 4) : cur.jalons), maj: Date.now() };
  await save("dossier", S.dossier); renderDossier(); syncShare();
}
function renderDossier() {
  const d = S.dossier; if (!d) return;
  const li = a => (a || []).length ? `<ul class="small">${a.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : `<p class="note">Rien pour l'instant.</p>`;
  $("ds-out").innerHTML = `<p><b>Niveau estimé :</b> ${esc(d.niveau_estime || "à évaluer")} <span class="note">· mis à jour le ${fmtDate(d.maj || Date.now())}</span></p>
    <div class="k" style="color:var(--ok);font-weight:600;margin-top:8px">Compétences validées</div>${li(d.competences)}
    <div class="k" style="color:var(--red2);font-weight:600;margin-top:8px">Points faibles récurrents</div>${li(d.faiblesses)}
    <div class="k" style="color:var(--glow);font-weight:600;margin-top:8px">Prochains objectifs</div>${li(d.jalons)}`;
}
$("ds-maj").onclick = async () => {
  if (!sample) return; $("ds-maj").disabled = true; $("ds-maj").textContent = "Analyse…";
  const prompt = `${COACH_RULES}\n${profilTxt()}\nAnalyses vidéo récentes : ${S.anas.slice(0, 6).map(a => `${fmtDate(a.ts)} ${a.disc} ${a.note}/100 : ${a.resume}`).join(" | ") || "aucune"}.
[[T_DOSSIER]]`;
  try { const r = await sample.json(prompt, { modelTier: "default", cache: false }); S.dossier = null; await mergeDossier(r, r.niveau_estime); } catch (e) { }
  $("ds-maj").disabled = false; $("ds-maj").textContent = "Mettre à jour avec l'IA";
};

// ---------- Partage avec le coach (accord de l'élève) ----------
function shareDoc() {
  const now = new Date(); const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7)).getTime();
  const ck = S.checkin && Date.now() - S.checkin.ts < 3 * 864e5 ? S.checkin : null;
  return { pseudo: S.profil.pseudo || "Sans pseudo", disc: S.profil.disc, niv: S.profil.niv, obj: S.profil.obj, seances: new Set(S.logs.filter(l => l.ts >= monday).map(l => new Date(l.ts).toDateString())).size,
    derniere: S.logs.length ? S.logs[S.logs.length - 1].ts : 0, note: S.anas[0] ? S.anas[0].note : null, noteTs: S.anas[0] ? S.anas[0].ts : 0,
    faiblesses: (S.dossier && S.dossier.faiblesses || []).slice(0, 4), niveau_estime: S.dossier ? S.dossier.niveau_estime || "" : "",
    douleur: ck && santeOK() ? ck.dou : "", zone: ck && santeOK() ? ck.zone : "", energie: ck ? ck.fat : null, at: Date.now() };
}
let shareTimer = null;
function syncShare() { if (!S.share || !db || !uid) return; clearTimeout(shareTimer); shareTimer = setTimeout(() => db.doc("eleves/" + uid).set(shareDoc()).catch(() => { }), 800); }
$("sh-on").onchange = async () => {
  S.share = $("sh-on").checked; await save("share", { on: S.share });
  if (!db || !uid) return;
  try { if (S.share) await db.doc("eleves/" + uid).set(shareDoc()); else await db.doc("eleves/" + uid).delete(); }
  catch (e) { $("sh-on").checked = false; S.share = false; $("rt-out").innerHTML = `<p class="note">Le partage est réservé aux élèves invités par le coach.</p>`; }
};
function renderRetour() {
  const r = S.retour;
  $("rt-out").innerHTML = r && r.texte ? `<div class="sec" style="background:#111116;border:1px solid var(--line);border-radius:14px;padding:12px"><b>Retour de ton coach</b> <span class="note">${fmtDate(r.at)}</span><p class="small" style="white-space:pre-wrap">${esc(r.texte)}</p></div>` : `<p class="mute">Pas encore de retour de ton coach.</p>`;
}

// ---------- Espace coach ----------
function renderClub() {
  const list = Object.entries(S.eleves).map(([id, e]) => ({ id, ...e })).sort((a, b) => (/(forte|choc|nette)/.test(b.douleur) - /(forte|choc|nette)/.test(a.douleur)) || (b.at - a.at));
  if (!list.length) return;
  const keep = {}; document.querySelectorAll("#cl-list textarea").forEach(t => keep[t.id] = t.value);
  $("cl-list").innerHTML = list.map(e => { const al = /(forte|choc|nette)/.test(e.douleur || ""); return `<div class="st-card${al ? " alert" : ""}">
    <div class="row" style="justify-content:space-between"><h3>${esc(e.pseudo)}</h3><span class="chip">${esc(e.disc)}</span></div>
    <div class="kv"><span class="chip">${esc(e.niveau_estime || e.niv)}</span><span class="chip">${esc(e.seances)} séance(s) cette semaine</span>${e.note != null ? `<span class="chip">Vidéo : ${esc(e.note)}/100</span>` : ""}${e.energie ? `<span class="chip">Énergie ${esc(e.energie)}/5</span>` : ""}</div>
    ${al ? `<p class="small" style="color:#ff9b80"><b>Alerte douleur :</b> ${esc(e.douleur)}${e.zone ? " (" + esc(e.zone) + ")" : ""}</p>` : ""}
    ${(e.faiblesses || []).length ? `<p class="small"><b>Points faibles :</b> ${e.faiblesses.map(esc).join(", ")}</p>` : ""}
    <p class="note">Objectif : ${esc(e.obj)} · dernière activité ${e.derniere ? fmtDate(e.derniere) : "jamais"}</p>
    <label for="rt-${esc(e.id)}">Ton retour à ${esc(e.pseudo)}</label><textarea id="rt-${esc(e.id)}" maxlength="600">${esc((S.retours[e.id] || {}).texte || "")}</textarea>
    <div class="row" style="margin-top:8px"><button class="btn small" data-rt="${esc(e.id)}">Envoyer le retour</button><button class="small" data-rtia="${esc(e.id)}">Proposer avec l'IA</button></div></div>`; }).join("");
  for (const [k, v] of Object.entries(keep)) if ($(k)) $(k).value = v;
}
$("cl-list").onclick = async e => {
  const b = e.target.closest("[data-rt],[data-rtia]"); if (!b || !db) return;
  const id = b.dataset.rt || b.dataset.rtia, ta = $("rt-" + id);
  if (b.dataset.rt) { try { await db.doc("retours/" + id).set({ texte: ta.value.trim().slice(0, 600), at: Date.now() }); b.textContent = "Envoyé ✓"; } catch (err) { b.textContent = "Échec"; } setTimeout(() => b.textContent = "Envoyer le retour", 2000); return; }
  if (!sample) return; b.disabled = true; b.textContent = "…";
  const el = S.eleves[id];
  try { const r = await sample(`${COACH_RULES}\nTu aides le coach humain à écrire un retour court (5 lignes max) à son élève, à la 2e personne, encourageant et précis, avec UN axe prioritaire et un exercice. Données partagées par l'élève : ${JSON.stringify({ disc: el.disc, niveau: el.niveau_estime || el.niv, objectif: el.obj, seances_semaine: el.seances, note_video: el.note, faiblesses: el.faiblesses, douleur: el.douleur, zone: el.zone })}. Écris seulement le message.`, { modelTier: "default", cache: false }); ta.value = r.text.slice(0, 600); } catch (err) { }
  b.disabled = false; b.textContent = "Proposer avec l'IA";
};
$("cl-ia").onclick = async () => {
  if (!sample) return; const list = Object.values(S.eleves); if (!list.length) { $("cl-sum").innerHTML = `<p class="mute">Aucun élève n'a encore partagé son suivi.</p>`; return; }
  $("cl-ia").disabled = true; $("cl-sum").innerHTML = `<p class="mute">Analyse du groupe…</p>`;
  try {
    const r = await sample(`${COACH_RULES}\n[[T_CLUB_ROLE]]${JSON.stringify(list.map(e => ({ pseudo: e.pseudo, disc: e.disc, niveau: e.niveau_estime || e.niv, seances: e.seances, note: e.note, faiblesses: e.faiblesses, douleur: e.douleur })))}.
[[T_CLUB]]`, { modelTier: "default", cache: false });
    $("cl-sum").innerHTML = `<div class="sec">${md(r.text)}</div>`;
  } catch (e) { $("cl-sum").innerHTML = `<p class="mute">La synthèse n'a pas pu être faite.</p>`; }
  $("cl-ia").disabled = false;
};

// ---------- Informations légales ----------
const L = window.ST_LEGAL;
const dl = arr => arr.map(([t, d]) => `<dt>${esc(t)}</dt><dd>${esc(d)}</dd>`).join("");
$("lg-ment").innerHTML = dl(L.mentions); $("lg-cgu").innerHTML = dl(L.cgu); $("lg-priv").innerHTML = dl(L.privacy);
$("lg-ver").textContent = `Version ${L.version}, mise à jour le ${L.maj}.`; $("ft-ver").textContent = L.version; $("cs-ver").textContent = L.version;

// ---------- Combattant 3D (animations Meshy) ----------
const CLIP3D = {
  "La garde et la position": "Boxing_Guard_Prep_Straight_Punch@0-1.6",
  "Jab (direct bras avant)": "Left_Jab_from_Guard",
  "Direct bras arrière (cross)": "Right_Jab_from_Guard",
  "Crochet avant": "Left_Hook_from_Guard",
  "Uppercut": "Right_Uppercut_from_Guard",
  "Coup de pied circulaire (middle kick)": "High_Kick",
  "Les chutes (ukemi)": "Roll_Dodge",
  "Bandal chagui (taekwondo)": "Step_in_High_Kick",
  "Teep (coup de pied de face repoussant)": "Boxing_Guard_Right_Straight_Kick",
  "Mae-geri et gyaku-zuki (karaté)": "Boxing_Guard_Right_Straight_Kick",
  "Shadow boxing efficace": "Punch_Combo"
};

// ---------- Consentements au premier lancement ----------
function csMissing() { const age = $("cs-age").value; if (!$("cs-cgu").checked) return "Coche la première case (conditions d'utilisation)."; if (!$("cs-med").checked) return "Coche la deuxième case (conseils généraux, pas un médecin)."; if (!age) return "Choisis ton âge dans la liste « Ton âge »."; if (age === "-15" && !$("cs-parent").checked) return "Il faut l'accord d'un parent pour les moins de 15 ans."; return ""; }
function csCheck() { $("cs-parentw").hidden = $("cs-age").value !== "-15"; $("cs-ok").disabled = false; const m = $("cs-miss"); if (m) m.textContent = ""; }
["cs-cgu", "cs-med", "cs-age", "cs-parent"].forEach(i => $(i).addEventListener("change", csCheck));
$("cs-ok").onclick = async () => {
  const miss = csMissing(); if (miss) { let m = $("cs-miss"); if (!m) { $("cs-ok").insertAdjacentHTML("beforebegin", `<p id="cs-miss" style="color:#ff9b80;font-weight:600;margin:6px 0"></p>`); m = $("cs-miss"); } m.textContent = miss; return; }
  S.consent = { v: L.version, ts: Date.now(), age: $("cs-age").value, parent: $("cs-parent").checked, sante: $("cs-sante").checked };
  await save("consent", S.consent); $("cs").hidden = true; healthUI();
};
$("cs-legal").onclick = e => { e.preventDefault(); $("cs").hidden = true; location.hash = "legal"; S.csPending = true; setTimeout(() => { if (!$("lg-back")) $("v-legal").insertAdjacentHTML("afterbegin", `<button class="btn" id="lg-back" style="margin-bottom:10px">Revenir aux accords</button>`); $("lg-back").onclick = () => { $("cs").hidden = false; $("lg-back").remove(); }; }, 50); };
function needConsent() { return !S.consent || S.consent.v !== L.version; }

// ---------- Mes données ----------
$("md-sante").onchange = async () => {
  S.consent = { ...(S.consent || { v: L.version, ts: Date.now() }), sante: $("md-sante").checked, santeTs: Date.now() };
  if (!S.consent.sante) { S.profil.bless = ""; S.profil.bstat = ""; await save("profil", S.profil); $("p-bless").value = ""; if (S.checkin) { S.checkin.dou = "Aucune"; S.checkin.zone = ""; await save("checkin", S.checkin); } }
  await save("consent", S.consent); healthUI(); syncShare();
  $("md-msg").textContent = S.consent.sante ? "Accord enregistré." : "Accord retiré : tes antécédents ont été effacés.";
};
$("md-copy").onclick = async () => {
  const data = { exporte_le: new Date().toLocaleString("fr-FR"), profil: S.profil, consentements: S.consent, dossier: S.dossier, plan: S.plan, carnet: S.logs, analyses: S.anas, checkin: S.checkin, partage_coach: S.share };
  try { await navigator.clipboard.writeText(JSON.stringify(data, null, 2)); $("md-msg").textContent = "Tes données sont copiées : colle-les dans une note ou un e-mail pour les garder."; }
  catch (e) { $("md-msg").textContent = "La copie a été refusée par ton navigateur."; }
};
$("md-del").onclick = () => { $("md-confirm").hidden = false; };
$("md-no").onclick = () => { $("md-confirm").hidden = true; };
$("md-yes").onclick = async () => {
  $("md-yes").disabled = true;
  const ids = ["profil", "plan", "dossier", "checkin", "share", "consent", ...S.logs.map(l => l.id), ...S.anas.map(a => a.id)];
  for (const id of ids) await remove(id);
  if (db && uid) { for (const p of ["eleves/" + uid, "scores/" + uid]) { try { await db.doc(p).delete(); } catch (e) { } } }
  try { localStorage.removeItem("st_priv"); } catch (e) { }
  $("md-msg").textContent = "Toutes tes données ont été supprimées."; $("md-confirm").hidden = true;
  setTimeout(() => location.reload(), 1200);
};

// ---------- Restauration après une mise à jour ----------
const FIELDS = ["c-in", "v-what", "v-feel", "v-who", "v-wsel", "k-ctx", "k-zone", "g-val", "g-note", "d-t", "d-u", "t-q", "r-n", "r-len", "r-rest", "r-every", "r-mode"];
window.claude?.hot?.snapshot?.(() => ({ tab: S.tab, chat: S.chat.slice(-20), f: Object.fromEntries(FIELDS.map(i => [i, $(i).value])) }));

// ---------- Démarrage ----------
function start(data) {
  fillSelects(); renderChat(); renderTech(); renderDefis(); renderVideos(); resetTimer(); renderLogs(); stats();
  if (data && data.chat) { S.chat = data.chat; renderChat(); }
  if (data && data.f) for (const [k, v] of Object.entries(data.f)) if ($(k) && v != null) $(k).value = v;
  if ($("ck-more") && ($("k-zone").value || $("k-ctx").value)) $("ck-more").open = true;
  show(location.hash.slice(1) || (data && data.tab) || "accueil");
  boot();
}
async function boot() {
  [db, user, sample, tts, assets] = await Promise.all(["db", "user", "sample", "tts", "assets"].map(use));
  if (user) { try { uid = await user.id(); } catch (e) { } try { canEdit = !!(await user.canEdit()); } catch (e) { } }
  await loadAll(); fillSelects(); renderPMat(); renderKMat(); renderPlan(); renderLogs(); stats(); renderHist(); renderDossier(); $("sh-on").checked = S.share;
  healthUI(); if (needConsent()) { $("cs").hidden = false; csCheck(); }
  if (canEdit) { const hc = $("hub-coach"); if (hc) hc.hidden = false; if (location.hash === "#club") show("club"); }
  if (sample) { try { const l = await sample.limits(); if (l && l.webSearch) $("c-webwrap").hidden = false; } catch (e) { } }
  $("d-admin").hidden = !(canEdit && db); $("t-up").hidden = !(canEdit && assets && db); renderVideos();
  if (db) {
    db.collection("scores").onSnapshot(s => { S.scores = {}; s.docs.forEach(d => S.scores[d.id] = d.data()); renderDefis(); }, () => { });
    db.collection("defis").onSnapshot(s => { S.defisDb = s.docs.map(d => ({ id: d.id, ...d.data() })).filter(d => d.t); renderDefis(); }, () => { });
    if (uid) db.doc("retours/" + uid).onSnapshot(s => { S.retour = s.exists ? s.data() : null; renderRetour(); }, () => { });
    if (canEdit) {
      db.collection("eleves").onSnapshot(s => { S.eleves = {}; s.docs.forEach(d => S.eleves[d.id] = d.data()); renderClub(); }, () => { });
      db.collection("retours").onSnapshot(s => { S.retours = {}; s.docs.forEach(d => S.retours[d.id] = d.data()); }, () => { });
    }
    syncShare();
    db.collection("videos").onSnapshot(s => { S.videos = s.docs.map(d => ({ id: d.id, ...d.data() })).filter(v => v.asset).sort((a, b) => b.at - a.at); renderVideos(); }, () => { });
  }
}
const h = window.claude?.hot;
if (h && h.ready) h.ready(start); else start(h?.data ?? {});
// Accès en lecture pour les modules (page Cours et tarifs)
window.STApp = { get db() { return db; }, get uid() { return uid; }, get canEdit() { return canEdit; }, get S() { return S; } };
}

// Bouton « Analyse détaillée » : descend jusqu'à la zone d'envoi de vidéo
(() => { const b = document.getElementById("v-goia"); if (b) b.onclick = () => { const d = document.getElementById("v-drop"); if (d) { d.scrollIntoView({ behavior: "smooth", block: "center" }); d.classList.add("flash"); setTimeout(() => d.classList.remove("flash"), 1200); } }; })();

// Photo de technique introuvable : on masque le cadre (sans code dans le HTML, compatible avec la politique de sécurité).
document.addEventListener("error", e => { const t = e.target; if (t && t.tagName === "IMG") { const f = t.closest("figure.tech-img"); if (f) f.hidden = true; } }, true);
