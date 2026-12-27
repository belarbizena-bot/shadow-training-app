// © 2026 Zenaghi Belarbi. Tous droits réservés. Reproduction ou réutilisation interdite sans autorisation écrite.
// Shadow Training : « Je débute » — parcours interactif des premiers pas + renforcement musculaire guidé.
// 100 % sur le téléphone : aucune donnée envoyée, progression gardée dans ce navigateur.
(() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const A = () => window.STApp || {};
  const KEY = "st_debut";
  const st = (() => { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { return {}; } })();
  st.done = st.done || {}; st.renfo = st.renfo || 0;
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { } };

  // ---------- Parcours « Premiers pas » ----------
  const ETAPES = [
    { t: "La garde", ic: "🛡️", clip: "Boxing_Guard_Prep_Straight_Punch@0-1.6",
      why: "La garde te protège et te prépare à frapper. C'est la base de tous les sports de combat.",
      how: ["Pieds écartés de la largeur des épaules, pied gauche devant (droitier).", "Genoux légèrement fléchis, poids réparti sur les deux jambes.", "Poings au niveau des joues, coudes serrés devant les côtes.", "Menton baissé, regard devant toi."],
      err: "Baisser les mains quand on se fatigue.",
      q: { q: "Où doivent être tes poings en garde ?", o: ["Au niveau des joues", "Au niveau de la ceinture", "Tendus devant toi"], a: 0 },
      drill: [["Tiens ta garde en sautillant doucement", 45], ["Repos, secoue les bras", 20], ["Garde, petits pas avant et arrière", 45], ["Repos", 20], ["Garde : touche tes joues avec les poings toutes les 3 secondes", 45]] },
    { t: "Se déplacer", ic: "👣", clip: null,
      why: "Bien bouger te permet de rester à la bonne distance et de ne jamais perdre l'équilibre.",
      how: ["Pour avancer : le pied avant part en premier, le pied arrière suit.", "Pour reculer : le pied arrière part en premier.", "Ne croise jamais les pieds.", "Garde la même distance entre tes pieds, comme sur des rails."],
      err: "Croiser les jambes ou sauter trop haut.",
      q: { q: "Pour avancer, quel pied part en premier ?", o: ["Le pied arrière", "Le pied avant", "Les deux en même temps"], a: 1 },
      drill: [["Avance de 2 pas, recule de 2 pas, en garde", 45], ["Repos", 20], ["Pas chassés à gauche puis à droite", 45], ["Repos", 20], ["Déplacements libres, mains hautes", 45]] },
    { t: "Le jab", ic: "👊", clip: "Left_Jab_from_Guard",
      why: "Le jab (direct du bras avant) est le coup le plus utilisé : rapide, il mesure la distance et prépare les autres coups.",
      how: ["Depuis la garde, tends le bras avant tout droit.", "Tourne le poing à la fin : paume vers le sol.", "L'autre main reste collée à la joue.", "Reviens en garde aussi vite que tu es parti."],
      err: "Laisser le bras tendu ou baisser l'autre main.",
      q: { q: "Après un jab, que fais-tu tout de suite ?", o: ["Je laisse le bras tendu", "Je reviens en garde", "Je baisse les mains pour souffler"], a: 1 },
      drill: [["Jab lent, retour en garde, concentre-toi sur la technique", 45], ["Repos", 20], ["Jab, jab : deux jabs rapides", 45], ["Repos", 20], ["Jab en avançant d'un pas", 45]] },
    { t: "Le direct", ic: "💥", clip: "Right_Jab_from_Guard",
      why: "Le direct du bras arrière est ton coup le plus puissant, grâce à la rotation des hanches.",
      how: ["Pousse sur le pied arrière, le talon se soulève.", "Tourne la hanche et l'épaule vers l'avant.", "Tends le bras arrière tout droit, menton protégé par l'épaule.", "Reviens en garde."],
      err: "Frapper seulement avec le bras, sans tourner la hanche.",
      q: { q: "D'où vient la puissance du direct ?", o: ["Du bras seulement", "De la rotation des hanches et du pied arrière", "De la tête"], a: 1 },
      drill: [["Direct lent, sens la rotation de la hanche", 45], ["Repos", 20], ["Jab puis direct : gauche, droite", 45], ["Repos", 20], ["Gauche, droite, retour en garde rapide", 45]] },
    { t: "Le crochet", ic: "🪝", clip: "Left_Hook_from_Guard",
      why: "Le crochet frappe sur le côté. Il surprend l'adversaire qui se protège de face.",
      how: ["Coude levé à hauteur du poing, bras plié à angle droit.", "Tourne le pied avant et la hanche en même temps.", "Le poing passe devant toi comme une porte qui se ferme.", "L'autre main reste à la joue."],
      err: "Ouvrir trop large le bras ou ne pas tourner le pied.",
      q: { q: "Pendant un crochet, ton bras est…", o: ["Tendu", "Plié à angle droit", "Le long du corps"], a: 1 },
      drill: [["Crochet lent, pivote sur le pied avant", 45], ["Repos", 20], ["Gauche, droite, crochet gauche", 45], ["Repos", 20], ["Enchaînement libre de tes 3 coups", 45]] },
    { t: "Se défendre", ic: "🙅", clip: null,
      why: "Ne pas se faire toucher est aussi important que toucher. Les esquives te rendent plus sûr de toi.",
      how: ["Parade : la main arrière dévie le coup en avant de ton visage.", "Esquive : fléchis légèrement les genoux et sors la tête sur le côté.", "Garde toujours les yeux sur l'adversaire.", "Après une défense, réponds avec un coup."],
      err: "Fermer les yeux ou tourner le dos.",
      q: { q: "Pour esquiver, tu…", o: ["Te penches en arrière en fermant les yeux", "Fléchis les genoux et sors la tête de la ligne", "Tournes le dos"], a: 1 },
      drill: [["Esquive à gauche, esquive à droite, en rythme", 45], ["Repos", 20], ["Esquive puis direct", 45], ["Repos", 20], ["Parade, puis jab-direct", 45]] },
    { t: "Ton premier shadow", ic: "🥊", clip: "Punch_Combo",
      why: "Le shadow boxing, c'est boxer contre un adversaire imaginaire. Tu assembles tout ce que tu as appris.",
      how: ["Imagine un adversaire devant toi.", "Bouge, frappe 2 à 3 coups, reviens en garde, bouge encore.", "Respire en soufflant à chaque coup.", "Commence lentement, la vitesse viendra."],
      err: "Frapper sans arrêt sans bouger ni défendre.",
      q: { q: "Pendant le shadow, tu dois…", o: ["Frapper sans t'arrêter", "Bouger, frapper, défendre et revenir en garde", "Rester immobile"], a: 1 },
      drill: [["Round 1 : déplacements et jabs", 90], ["Repos, respire", 30], ["Round 2 : gauche, droite, crochet", 90], ["Repos", 30], ["Round 3 : tout ce que tu sais, avec esquives", 90]] }
  ];

  // ---------- Renforcement musculaire (poids du corps, sans matériel) ----------
  const EXOS = [
    { id: "jacks", n: "Jumping jacks", ic: "⭐", m: "Cardio, échauffement", c: "Écarte bras et jambes en sautant, puis ferme. Atterris sur l'avant du pied.", f: "Sans saut : pas sur le côté en levant les bras.", d: "Plus vite, genoux plus hauts.", lowImpact: false },
    { id: "squat", n: "Squats", ic: "🦵", m: "Cuisses, fessiers", c: "Pieds largeur d'épaules, descends comme pour t'asseoir, dos droit, genoux dans l'axe des pieds.", f: "Descends moins bas, mains sur une chaise.", d: "Squat sauté.", lowImpact: true },
    { id: "pompes", n: "Pompes", ic: "💪", m: "Pectoraux, épaules, triceps", c: "Mains sous les épaules, corps gainé de la tête aux pieds, descends la poitrine vers le sol.", f: "Sur les genoux ou mains sur un mur.", d: "Pompes explosives.", lowImpact: true },
    { id: "planche", n: "Gainage (planche)", ic: "🧱", m: "Abdominaux, dos", c: "Sur les avant-bras, corps droit, fesses ni trop hautes ni trop basses, respire calmement.", f: "Sur les genoux.", d: "Lève une jambe puis l'autre.", lowImpact: true },
    { id: "fentes", n: "Fentes alternées", ic: "🚶", m: "Cuisses, fessiers, équilibre", c: "Grand pas en avant, le genou arrière descend près du sol, buste droit, reviens et change.", f: "Petit pas, tiens-toi à un mur.", d: "Fentes sautées.", lowImpact: true, ischio: true },
    { id: "mountain", n: "Mountain climbers", ic: "⛰️", m: "Abdos, cardio", c: "En position de pompe, ramène un genou vers la poitrine puis l'autre, rapidement.", f: "Lentement, un genou à la fois.", d: "Plus vite, hanches basses.", lowImpact: false },
    { id: "pont", n: "Pont fessier", ic: "🌉", m: "Fessiers, bas du dos", c: "Allongé sur le dos, genoux pliés, monte les hanches en serrant les fessiers, redescends lentement.", f: "Amplitude réduite.", d: "Sur une jambe.", lowImpact: true, ischio: true },
    { id: "superman", n: "Superman", ic: "🦸", m: "Dos, épaules", c: "Allongé sur le ventre, lève bras et jambes tendus quelques secondes, redescends.", f: "Lève seulement les bras.", d: "Tiens 3 secondes en haut.", lowImpact: true },
    { id: "lateral", n: "Gainage latéral", ic: "📐", m: "Obliques, taille", c: "Sur un avant-bras, corps aligné de profil, hanche haute. Change de côté à mi-temps.", f: "Genoux au sol.", d: "Lève la jambe du dessus.", lowImpact: true },
    { id: "dips", n: "Dips sur chaise", ic: "🪑", m: "Triceps, épaules", c: "Mains sur le bord d'une chaise stable, descends en pliant les coudes vers l'arrière, remonte.", f: "Jambes pliées, faible amplitude.", d: "Jambes tendues.", lowImpact: true },
    { id: "twist", n: "Rotations du buste", ic: "🌀", m: "Obliques (rotation du coup de poing)", c: "Assis, pieds au sol, buste légèrement en arrière, tourne les épaules à gauche puis à droite.", f: "Pieds au sol, lentement.", d: "Pieds levés.", lowImpact: true },
    { id: "shadow", n: "Shadow rapide", ic: "🥊", m: "Cardio, bras, épaules", c: "En garde, enchaîne gauche-droite sans t'arrêter, en restant léger sur les appuis.", f: "Plus lentement, sans sautiller.", d: "Avec des crochets et esquives.", lowImpact: true },
    { id: "burpees", n: "Burpees", ic: "🔥", m: "Tout le corps, cardio", c: "Accroupi, mains au sol, jambes en arrière, reviens, puis saute bras en l'air.", f: "Sans saut ni pompe, en marchant les pieds en arrière.", d: "Avec une pompe.", lowImpact: false },
    { id: "chaise", n: "Chaise contre le mur", ic: "🧘", m: "Cuisses", c: "Dos au mur, cuisses parallèles au sol, tiens la position en respirant.", f: "Moins bas.", d: "Plus longtemps, sur une jambe.", lowImpact: true }
  ];
  const NIV = { debutant: { on: 30, off: 30, tours: 2, lbl: "Débutant" }, inter: { on: 40, off: 20, tours: 3, lbl: "Intermédiaire" }, confirme: { on: 45, off: 15, tours: 4, lbl: "Confirmé" } };
  const CIRCUITS = {
    express: { n: "Express 10 min", ex: ["jacks", "squat", "pompes", "planche", "shadow"] },
    complet: { n: "Complet 20 min", ex: ["jacks", "squat", "pompes", "fentes", "planche", "mountain", "pont", "shadow"] },
    boxeur: { n: "Spécial boxeur", ex: ["shadow", "pompes", "twist", "mountain", "lateral", "burpees", "superman", "shadow"] },
    doux: { n: "Doux, sans saut", ex: ["squat", "pompes", "pont", "superman", "lateral", "chaise", "twist"] }
  };
  // ---------- Défis Commando (pratiquants confirmés) ----------
  const ECHAUF = [["Échauffement : jumping jacks", 60], ["Mobilité : cercles de bras, hanches, chevilles", 60], ["Shadow léger, respire", 60], ["Squats lents", 45], ["Repos, bois une gorgée", 30]];
  const CALME = [["Retour au calme : marche sur place, respire lentement", 60], ["Étirements doux des épaules et des cuisses", 60]];
  const COMMANDO = [
    { id: "recrue", g: "Recrue", ic: "🪖", min: 25, tours: 5, b: [["Pompes", 40], ["Squats", 40], ["Mountain climbers", 40], ["Shadow rapide", 40], ["Repos", 40]], d: "5 tours. Pour découvrir l'intensité commando." },
    { id: "soldat", g: "Soldat", ic: "🎖️", min: 35, tours: 6, b: [["Burpees", 45], ["Squats sautés", 45], ["Pompes", 45], ["Gainage planche", 45], ["Shadow à fond", 60], ["Repos", 30]], d: "6 tours. Cardio et force, sans pause longue." },
    { id: "commando", g: "Commando", ic: "⚔️", min: 45, tours: 7, b: [["Burpees", 50], ["Fentes sautées", 50], ["Pompes explosives", 50], ["Mountain climbers", 50], ["Shadow intensité combat", 90], ["Repos", 30]], d: "7 tours. Pour les combattants aguerris." },
    { id: "machine", g: "Machine de guerre", ic: "🔥", min: 55, tours: 8, b: [["Burpees", 60], ["Pompes", 60], ["Squats sautés", 60], ["Gainage planche", 60], ["Shadow intensité round de combat", 120], ["Repos", 30]], d: "8 tours. Le défi ultime des compétiteurs." }
  ];
  // Séance pro « poids de corps » transmise par un coach (séries à répétitions)
  const PRO = { t: "Séance pro : poids de corps", mat: "Barre de traction et barres parallèles (ou 2 chaises solides) pour les dips",
    blocs: [
      { n: "Pompes", ex: "Pompes", reps: [15, 30, 45, 60, 60, 45, 30, 60], rest: 45, k: "pompes" },
      { n: "Tractions pronation", ex: "Tractions pronation", reps: [15, 13, 11, 9, 7, 5, 3, 1], rest: 45, k: "tractions" },
      { n: "Tractions supination", ex: "Tractions supination", reps: [15, 13, 11, 9, 7, 5, 3, 1], rest: 45, k: "tractions" },
      { n: "Tractions pronation serrées", ex: "Tractions pronation serrées", reps: [15, 13, 11, 9, 7, 5, 3, 1], rest: 45, k: "tractions" },
      { n: "Dips", ex: "Dips", reps: [21, 19, 17, 15, 13, 11], rest: 45, k: "dips" },
      { n: "Pompes mains à hauteur des épaules", ex: "Pompes mains à hauteur des épaules", reps: [10, 10, 10], rest: 40, k: "pompes" },
      { n: "Pompes écartées", ex: "Pompes écartées", reps: [10, 10, 10], rest: 40, k: "pompes" },
      { n: "Pompes diamant", ex: "Pompes diamant", reps: [10, 10, 10], rest: 40, k: "pompes" },
      { n: "Muscle-ups", ex: "Muscle-ups", reps: [5, 5, 5, 5], rest: 45, k: "muscleups", alt: "Pas encore de muscle-up ? Fais des tractions explosives poitrine à la barre." },
      { n: "Finisher tractions", ex: "Tractions pronation", reps: [10], rest: 60, k: "tractions" },
      { n: "Abdos (45 s chacun)", time: [["Lever de jambes", 45], ["Jambes levées, touche les chevilles", 45], ["Massage genoux", 45], ["Pédalo", 45], ["Mountain climbers", 45], ["Crunchs croisés", 45], ["Gainage petits mouvements", 45]], rest: 15 }
    ] };
  let proHalf = false;
  function proSteps() {
    const f = x => proHalf ? Math.max(1, Math.round(x / 2)) : x, out = [["Échauffement : jumping jacks", 60, "time"], ["Mobilité épaules, coudes, poignets", 60, "time"], ["10 pompes lentes, 5 tractions faciles", 60, "time"]];
    PRO.blocs.forEach((b, bi) => {
      if (b.time) b.time.forEach(([n, sec], i) => { out.push([`${n} (abdos ${i + 1}/${b.time.length})`, sec, "time"]); if (i < b.time.length - 1) out.push(["Repos", b.rest, "time"]); });
      else b.reps.forEach((r, i) => { out.push([`${b.ex} : ${f(r)} répétitions`, f(r), "reps", `${b.n} · série ${i + 1}/${b.reps.length}`, b.k, b.alt]); out.push(["Repos", b.rest, "time"]); });
    });
    return out.concat(CALME.map(c => [c[0], c[1], "time"]));
  }
  function proTotals() { const t = {}; PRO.blocs.forEach(b => (b.reps || []).forEach(r => { const v = proHalf ? Math.max(1, Math.round(r / 2)) : r; t[b.k] = (t[b.k] || 0) + v; })); return t; }

  const GRADES = [[12, "🔥 Machine de guerre"], [8, "⚔️ Commando"], [4, "🎖️ Soldat"], [1, "🪖 Recrue"]];
  const moisKey = () => new Date().toISOString().slice(0, 7);
  const cmdCount = () => (st.cmd && st.cmd[moisKey()]) || 0;
  function cmdBlocks(c) {
    const b = [...ECHAUF];
    for (let t = 1; t <= c.tours; t++) c.b.forEach(([n, sec], k) => { const last = t === c.tours && k === c.b.length - 1; if (last && /^repos/i.test(n)) return; b.push([`${n}${k === 0 ? ` (tour ${t}/${c.tours})` : ""}`, sec]); });
    return b.concat(CALME);
  }
  function proHtml(lock) {
    const t = proTotals();
    return `<div class="db-c db-pro"><div class="db-c-h"><span class="db-ic">🏋️</span><span><b>${esc(PRO.t)}</b><span class="small mute">Séance de coach, à répétitions · environ ${proHalf ? "45" : "75"} min</span></span></div>
      <p class="small"><b>Volume :</b> ${t.pompes} pompes · ${t.tractions} tractions · ${t.dips} dips · ${t.muscleups} muscle-ups · 7 exercices d'abdos.</p>
      <p class="small"><b>Matériel :</b> ${esc(PRO.mat)}.</p>
      <details class="small"><summary>Voir le détail</summary><ul>${PRO.blocs.map(b => `<li><b>${esc(b.n)}</b> : ${b.time ? b.time.map(x => esc(x[0])).join(", ") + " (45 s chacun)" : b.reps.map(r => proHalf ? Math.max(1, Math.round(r / 2)) : r).join(" / ")} <span class="mute">· récup ${b.rest} s</span></li>`).join("")}</ul></details>
      <label class="row small" style="margin:6px 0"><input type="checkbox" id="db-half" style="width:auto;min-height:0"${proHalf ? " checked" : ""}> Version allégée (répétitions divisées par 2)</label>
      <p class="small mute">Tu fais ta série à ton rythme, puis tu appuies sur « Série faite » : le repos se lance tout seul et la voix t'annonce la suite.</p>
      <button type="button" class="btn" data-pro="1" ${lock ? "disabled" : ""}>▶ Lancer la séance pro</button></div>`;
  }
  function commandoHtml() {
    const niv = ((A().S || {}).profil || {}).niv || "", debutant = /débutant/i.test(niv) || !niv, isch = blessIschio(), n = cmdCount();
    const grade = (GRADES.find(g => n >= g[0]) || [0, "Aucun grade ce mois-ci"])[1];
    const lock = debutant ? `<p class="db-err">🔒 Les défis Commando sont réservés aux pratiquants confirmés. Termine le parcours « Premiers pas » et des séances de renfo, puis passe ton niveau en « Intermédiaire » ou plus dans ton profil.</p>`
      : isch ? `<p class="db-err">🔒 Ton profil signale une blessure à l'arrière de la cuisse : les sauts et sprints des défis Commando sont déconseillés. Demande l'accord de ton kiné ou de ton médecin, puis mets à jour ton profil.</p>` : "";
    return `<div class="card db-hero db-cmd"><b>🎖️ Défis Commando</b>
      <p>Les séances que donnent les coachs aux combattants aguerris : intensité militaire, guidées à la voix, avec échauffement et retour au calme. Chaque défi terminé rapporte <b>100 points</b> à ton club (1 par jour).</p>
      <div class="db-grade"><span>Ton grade ce mois-ci</span><b>${esc(grade)}</b><span class="small mute">${n} défi${n > 1 ? "s" : ""} terminé${n > 1 ? "s" : ""} · Recrue 1 · Soldat 4 · Commando 8 · Machine de guerre 12</span></div>
      ${lock || `<label class="row small" style="margin:8px 0"><input type="checkbox" id="db-cmdok" style="width:auto;min-height:0"${st.cmdok ? " checked" : ""}> Je suis en bonne santé, sans blessure en cours, et j'arrête immédiatement en cas de douleur, vertige ou malaise.</label>`}</div>
      ${proHtml(lock)}
      <div class="db-cmds">${COMMANDO.map(c => `<div class="db-c"><div class="db-c-h"><span class="db-ic">${c.ic}</span><span><b>${esc(c.g)}</b><span class="small mute">${c.min} min environ · ${esc(c.d)}</span></span></div>
        <p class="small">${c.b.filter(x => !/^repos/i.test(x[0])).map(x => `${esc(x[0])} ${x[1]} s`).join(" · ")}</p>
        <button type="button" class="${c.id === "machine" ? "btn" : ""}" data-cmd="${c.id}" ${lock ? "disabled" : ""}>▶ Lancer le défi ${esc(c.g)}</button></div>`).join("")}</div>
      <p class="note">Bois de l'eau entre les tours. Si tu ne tiens pas le temps, ralentis sans t'arrêter : la régularité fait le combattant. Ces séances ne remplacent pas un entraîneur.</p>`;
  }

  let voiceOn = true, tab = "parcours", openStep = null, niv = null, circ = "express";

  const blessIschio = () => /ischio|cuisse|hamstring/i.test(((A().S || {}).profil || {}).bless || "");
  function defNiv() { const n = ((A().S || {}).profil || {}).niv || ""; return /débutant/i.test(n) || !n ? "debutant" : /interm/i.test(n) ? "inter" : "confirme"; }

  // ---------- Voix ----------
  let voiceFr = null;
  try { const pick = () => { const v = speechSynthesis.getVoices(); voiceFr = v.find(x => /^fr(-|_)FR/i.test(x.lang)) || v.find(x => /^fr/i.test(x.lang)) || null; }; pick(); speechSynthesis.addEventListener("voiceschanged", pick); } catch (e) { }
  function say(t) { if (!voiceOn) return; try { const u = new SpeechSynthesisUtterance(t); u.lang = "fr-FR"; if (voiceFr) u.voice = voiceFr; u.rate = 1.05; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { } }
  let AC = null;
  function beep(f = 880, d = .12) { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.2, AC.currentTime); g.gain.exponentialRampToValueAtTime(.001, AC.currentTime + d); o.connect(g).connect(AC.destination); o.start(); o.stop(AC.currentTime + d + .02); } catch (e) { } }

  // ---------- Lecteur de séance guidée (parcours et renfo) ----------
  let R = null, wake = null;
  async function wakeOn() { try { if ("wakeLock" in navigator && !wake) { wake = await navigator.wakeLock.request("screen"); wake.addEventListener("release", () => wake = null); } } catch (e) { } }
  function wakeOff() { try { wake && wake.release(); } catch (e) { } wake = null; }
  function play(title, blocks, onDone) {
    stop();
    R = { title, blocks, i: -1, t0: 0, left: 0, paused: false, onDone };
    const box = $("db-player"); box.hidden = false;
    box.innerHTML = `<div class="db-pl"><div class="db-pl-h"><b>${esc(title)}</b><button type="button" class="small" id="db-x">Arrêter</button></div>
      <div class="db-ring"><div id="db-ph" class="db-ph">Prépare-toi</div><div id="db-clk" class="db-clk">0:05</div><div id="db-nx" class="db-nx"></div></div>
      <div class="db-bar"><i id="db-prog"></i></div>
      <div class="row" style="justify-content:center;margin-top:10px"><button type="button" class="btn" id="db-pause">Pause</button><button type="button" id="db-skip">Passer →</button></div></div>`;
    box.scrollIntoView({ behavior: "smooth", block: "center" });
    wakeOn(); say(`${title}. Prépare-toi.`);
    R.prep = true; R.t0 = performance.now(); R.dur = 5; R.cd = 99;
    R.iv = setInterval(tick, 200);
  }
  function next() {
    R.i++; R.prep = false; R.cd = 99;
    if (R.i >= R.blocks.length) return finish();
    const [txt, sec, kind, sub, , alt] = R.blocks[R.i]; R.t0 = performance.now(); R.dur = sec;
    R.reps = kind === "reps";
    if (R.reps) {
      R.dur = 1e9; beep(990, .25);
      $("db-ph").textContent = txt; $("db-ph").className = "db-ph";
      $("db-clk").innerHTML = `<button type="button" class="btn db-done" id="db-setok">✓ Série faite</button>`;
      const nx = R.blocks.slice(R.i + 1).find(b => b[2] === "reps");
      $("db-nx").innerHTML = esc(sub || "") + (alt ? `<br><span class="small">${esc(alt)}</span>` : "") + (nx ? `<br>Ensuite : ${esc(nx[0])}` : "");
      say(txt.replace(":", ","));
      return;
    }
    const rest = /^repos/i.test(txt); beep(rest ? 520 : 990, .25);
    $("db-ph").textContent = txt; $("db-ph").className = "db-ph" + (rest ? " rest" : "");
    const nx = R.blocks[R.i + 1]; $("db-nx").textContent = nx ? "Ensuite : " + nx[0] : "Dernier exercice !";
    say(rest ? (nx ? `Repos. Ensuite : ${nx[0]}` : "Repos") : txt);
  }
  function tick() {
    if (!R || R.paused || R.reps) return;
    const el = (performance.now() - R.t0) / 1000, left = Math.max(0, R.dur - el), s = Math.ceil(left);
    $("db-clk").textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
    const w = b => b[2] === "reps" ? b[1] * 3 : b[1];
    const tot = R.blocks.reduce((a, b) => a + w(b), 0), done = R.blocks.slice(0, Math.max(0, R.i)).reduce((a, b) => a + w(b), 0) + (R.prep ? 0 : el);
    $("db-prog").style.width = Math.min(100, 100 * done / tot) + "%";
    if (left <= 3 && left > 0 && s < R.cd) { R.cd = s; beep(660, .07); if (R.prep) say(String(s)); }
    if (!R.prep && R.i >= 0 && !/^repos/i.test(R.blocks[R.i][0]) && R.dur >= 30 && !R.half && el >= R.dur / 2) { R.half = true; say("Moitié, continue !"); }
    if (left <= 0) { R.half = false; next(); }
  }
  function finish() {
    clearInterval(R.iv); wakeOff(); beep(1250, .5); say("Bravo, séance terminée !");
    const cb = R.onDone; $("db-player").innerHTML = `<div class="db-pl db-fin"><b>Bravo ! 🎉</b><p>Séance terminée. Bois un peu d'eau et étire-toi doucement.</p><button type="button" class="small" id="db-x">Fermer</button></div>`;
    R = null; if (cb) cb();
  }
  function stop() { if (R) { clearInterval(R.iv); R = null; } wakeOff(); try { speechSynthesis.cancel(); } catch (e) { } }

  // ---------- Rendu ----------
  function render() {
    const root = $("db-root"); if (!root) return;
    const nDone = ETAPES.filter((_, i) => st.done[i]).length;
    niv = niv || defNiv();
    root.innerHTML = `
      <div class="db-tabs"><button type="button" data-tab="parcours" class="${tab === "parcours" ? "on" : ""}">🥇 Débuter</button><button type="button" data-tab="renfo" class="${tab === "renfo" ? "on" : ""}">💪 Renfo</button><button type="button" data-tab="commando" class="${tab === "commando" ? "on" : ""}">🎖️ Commando</button></div>
      <label class="row small" style="margin:6px 0 0"><input type="checkbox" id="db-voice"${voiceOn ? " checked" : ""} style="width:auto;min-height:0"> 🗣️ Voix du coach</label>
      <div id="db-player" hidden></div>
      ${tab === "parcours" ? parcoursHtml(nDone) : tab === "commando" ? commandoHtml() : renfoHtml()}`;
    if (tab === "parcours" && openStep != null && window.STView3D) STView3D.attach(root);
  }
  function parcoursHtml(nDone) {
    return `<div class="card db-hero"><b>Tu n'as jamais pratiqué ? Parfait, on commence ici.</b>
      <p>7 étapes courtes, environ 10 minutes chacune. À chaque étape : le geste en 3D, les consignes, un petit quiz et un exercice guidé à la voix.</p>
      <div class="db-bar big"><i style="width:${100 * nDone / ETAPES.length}%"></i></div><p class="small mute">${nDone} / ${ETAPES.length} étapes terminées${nDone === ETAPES.length ? " · 🏆 Parcours terminé, bravo !" : ""}</p></div>
      <ol class="db-steps">${ETAPES.map((e, i) => {
        const locked = i > 0 && !st.done[i - 1] && !st.done[i];
        return `<li class="db-st${st.done[i] ? " done" : ""}${locked ? " lock" : ""}${openStep === i ? " open" : ""}">
        <button type="button" class="db-sh" data-step="${i}" ${locked ? "disabled" : ""}><span class="db-ic">${st.done[i] ? "✅" : locked ? "🔒" : e.ic}</span><span><b>Étape ${i + 1} · ${esc(e.t)}</b><span class="small mute">${locked ? "Termine l'étape précédente" : st.done[i] ? "Terminée, tu peux la refaire" : "Environ 10 min"}</span></span></button>
        ${openStep === i ? stepHtml(e, i) : ""}</li>`; }).join("")}</ol>
      <p class="note">Avant de commencer : dégage l'espace autour de toi, bois de l'eau, arrête en cas de douleur. Cette appli ne remplace pas un entraîneur.</p>`;
  }
  function stepHtml(e, i) {
    const ans = st["q" + i];
    return `<div class="db-body">
      ${e.clip ? `<div class="v3box" data-v3="${esc(e.clip)}" role="button" aria-label="Voir le geste en 3D"></div>` : ""}
      <p><b>Pourquoi ?</b> ${esc(e.why)}</p>
      <p><b>Comment faire</b></p><ol>${e.how.map(h => `<li>${esc(h)}</li>`).join("")}</ol>
      <p class="db-err">⚠️ Erreur fréquente : ${esc(e.err)}</p>
      <div class="db-quiz"><b>Quiz : ${esc(e.q.q)}</b>${e.q.o.map((o, k) => `<button type="button" data-q="${i}|${k}" class="${ans != null ? (k === e.q.a ? "ok" : ans === k ? "ko" : "") : ""}">${esc(o)}</button>`).join("")}
        ${ans != null ? `<p class="small">${ans === e.q.a ? "✅ Bonne réponse !" : "❌ Pas tout à fait : la bonne réponse est en vert."}</p>` : ""}</div>
      <p><b>Exercice guidé</b> (${Math.round(e.drill.reduce((a, b) => a + b[1], 0) / 60)} min) : ${e.drill.filter(d => !/^repos/i.test(d[0])).map(d => esc(d[0])).join(" · ")}</p>
      <div class="row"><button type="button" class="btn" data-drill="${i}">▶ Lancer l'exercice guidé</button><button type="button" data-done="${i}">${st.done[i] ? "Refaite ✓" : "J'ai fini cette étape ✓"}</button></div>
      ${i === ETAPES.length - 1 ? `<p class="small">Ensuite, continue avec le <a href="#rounds">minuteur de rounds</a> en mode « shadow » : la voix t'annonce les coups en mots.</p>` : ""}</div>`;
  }
  function renfoHtml() {
    const N = NIV[niv], C = CIRCUITS[circ], isch = blessIschio();
    const list = C.ex.map(id => EXOS.find(x => x.id === id)).filter(x => !(isch && x.ischio));
    const mins = Math.round(list.length * (N.on + N.off) * N.tours / 60);
    return `<div class="card db-hero"><b>Renforcement musculaire, sans matériel</b>
      <p>Choisis ton niveau et ton circuit : la voix te guide exercice par exercice, avec le temps d'effort et de repos.</p>
      ${isch ? `<p class="db-err">Ton profil signale une blessure à l'arrière de la cuisse : les fentes et le pont fessier sont retirés. Va doucement et demande l'avis de ton kiné pour la reprise.</p>` : ""}
      <label>Niveau</label><div class="db-chips">${Object.entries(NIV).map(([k, v]) => `<button type="button" data-niv="${k}" class="${k === niv ? "on" : ""}">${v.lbl}</button>`).join("")}</div>
      <label>Circuit</label><div class="db-chips">${Object.entries(CIRCUITS).map(([k, v]) => `<button type="button" data-circ="${k}" class="${k === circ ? "on" : ""}">${v.n}</button>`).join("")}</div>
      <p class="small mute">${list.length} exercices · ${N.on} s d'effort / ${N.off} s de repos · ${N.tours} tours · environ ${mins} min${st.renfo ? ` · déjà ${st.renfo} séance${st.renfo > 1 ? "s" : ""} faite${st.renfo > 1 ? "s" : ""} 💪` : ""}</p>
      <button type="button" class="btn" id="db-go">▶ Lancer la séance guidée</button></div>
      <h3 style="margin-top:16px">Les exercices</h3>
      <div class="db-exos">${EXOS.filter(x => !(isch && x.ischio)).map(x => `<details class="db-ex"><summary><span class="db-ic">${x.ic}</span><span><b>${esc(x.n)}</b><span class="small mute">${esc(x.m)}</span></span></summary>
        <p>${esc(x.c)}</p><p class="small"><b>Plus facile :</b> ${esc(x.f)}<br><b>Plus dur :</b> ${esc(x.d)}</p></details>`).join("")}</div>`;
  }
  function renfoBlocks() {
    const N = NIV[niv], isch = blessIschio();
    const list = CIRCUITS[circ].ex.map(id => EXOS.find(x => x.id === id)).filter(x => !(isch && x.ischio));
    const b = [];
    for (let t = 1; t <= N.tours; t++) list.forEach((x, k) => { b.push([`${x.n}${N.tours > 1 && k === 0 ? ` (tour ${t}/${N.tours})` : ""}`, N.on]); if (!(t === N.tours && k === list.length - 1)) b.push(["Repos", k === list.length - 1 ? N.off + 30 : N.off]); });
    return b;
  }

  document.addEventListener("click", e => {
    if (!e.target.closest("#db-root")) return;
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.tab) { stop(); tab = b.dataset.tab; render(); }
    else if (b.dataset.step != null) { const i = +b.dataset.step; openStep = openStep === i ? null : i; render(); setTimeout(() => { const el = document.querySelector(".db-st.open"); el && el.scrollIntoView({ behavior: "smooth", block: "start" }); }, 50); }
    else if (b.dataset.q) { const [i, k] = b.dataset.q.split("|").map(Number); st["q" + i] = k; persist(); render(); }
    else if (b.dataset.drill != null) { const i = +b.dataset.drill; play(`Étape ${i + 1} : ${ETAPES[i].t}`, ETAPES[i].drill, () => { st.done[i] = true; persist(); try { dispatchEvent(new CustomEvent("st-points", { detail: { kind: "etape", n: 1 } })); } catch (e) { } setTimeout(render, 2500); }); }
    else if (b.dataset.done != null) { st.done[+b.dataset.done] = true; persist(); openStep = Math.min(+b.dataset.done + 1, ETAPES.length - 1); render(); }
    else if (b.dataset.niv) { niv = b.dataset.niv; render(); }
    else if (b.dataset.circ) { circ = b.dataset.circ; render(); }
    else if (b.dataset.pro) {
      if (!st.cmdok) { const c = $("db-cmdok"); if (c) { c.closest("label").classList.add("db-shake"); setTimeout(() => c.closest("label").classList.remove("db-shake"), 600); } return; }
      const t = proTotals();
      play(PRO.t, proSteps(), () => { st.cmd = st.cmd || {}; st.cmd[moisKey()] = cmdCount() + 1; persist(); try { dispatchEvent(new CustomEvent("st-points", { detail: { kind: "commando", n: 1 } })); } catch (e) { }
        setTimeout(() => { const f = document.querySelector(".db-fin p"); if (f) f.innerHTML = `Séance pro terminée : ${t.pompes} pompes, ${t.tractions} tractions, ${t.dips} dips, ${t.muscleups} muscle-ups. Respect ! 💪 Bois, mange, et étire-toi.`; }, 50); });
    }
    else if (b.dataset.cmd) {
      if (!st.cmdok) { const c = $("db-cmdok"); if (c) { c.closest("label").classList.add("db-shake"); setTimeout(() => c.closest("label").classList.remove("db-shake"), 600); } return; }
      const c = COMMANDO.find(x => x.id === b.dataset.cmd);
      play(`Défi ${c.g}`, cmdBlocks(c), () => { st.cmd = st.cmd || {}; st.cmd[moisKey()] = cmdCount() + 1; persist(); try { dispatchEvent(new CustomEvent("st-points", { detail: { kind: "commando", n: 1 } })); } catch (e) { } setTimeout(render, 2500); });
    }
    else if (b.id === "db-go") play(`Renfo : ${CIRCUITS[circ].n}`, renfoBlocks(), () => { st.renfo++; persist(); try { dispatchEvent(new CustomEvent("st-points", { detail: { kind: "renfo", n: 1 } })); } catch (e) { } });
    else if (b.id === "db-x") { stop(); $("db-player").hidden = true; render(); }
    else if (b.id === "db-pause" && R) { if (R.paused) { R.t0 = performance.now() - R.pel * 1000; R.paused = false; b.textContent = "Pause"; } else { R.pel = (performance.now() - R.t0) / 1000; R.paused = true; b.textContent = "Reprendre"; try { speechSynthesis.cancel(); } catch (er) { } } }
    else if (b.id === "db-setok" && R && R.reps) { R.reps = false; R.half = true; next(); }
    else if (b.id === "db-skip" && R && R.reps) { R.reps = false; next(); }
    else if (b.id === "db-skip" && R) { R.t0 = performance.now() - R.dur * 1000; R.paused = false; }
  });
  document.addEventListener("change", e => { if (e.target.id === "db-half") { proHalf = e.target.checked; render(); return; } if (e.target.id === "db-cmdok") { st.cmdok = e.target.checked; persist(); } if (e.target.id === "db-voice") { voiceOn = e.target.checked; if (!voiceOn) try { speechSynthesis.cancel(); } catch (er) { } } });
  addEventListener("hashchange", () => { if (location.hash === "#debuter") render(); else stop(); });
  window.STDebut = { render, progress: () => ETAPES.filter((_, i) => st.done[i]).length + "/" + ETAPES.length };
  if (location.hash === "#debuter") render();
})();
