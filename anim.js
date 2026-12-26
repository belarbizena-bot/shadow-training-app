// Shadow Training : combattant hologramme animé pour chaque technique
// Repère 200 x 200, le combattant regarde vers la droite (garde orthodoxe : gauche devant).
{
const B = { hd: [112, 40], sF: [118, 64], sR: [101, 62], eF: [127, 86], eR: [104, 88], wF: [128, 60], wR: [113, 58], hF: [114, 116], hR: [100, 114], kF: [128, 148], kR: [90, 148], aF: [136, 184], aR: [78, 184] };
const P = o => ({ ...B, ...o });
const low = (o, dy) => Object.fromEntries(Object.entries(o).map(([k, [x, y]]) => [k, ["kF", "kR", "aF", "aR"].includes(k) ? (k[0] === "k" ? [x + (k === "kF" ? 4 : -4), y + dy / 2] : [x, y]) : [x, y + dy]]));
const GUARD = { p: B, t: "", d: 700 };
const lying = { hd: [40, 150], sF: [60, 156], sR: [58, 152], eF: [70, 140], eR: [66, 136], wF: [78, 124], wR: [72, 122], hF: [104, 160], hR: [102, 156], kF: [130, 128], kR: [126, 124], aF: [150, 158], aR: [146, 154] };

const A = {
  "La garde et la position": [{ p: B, t: "Pieds écartés, talon arrière décollé", d: 1200 }, { p: P({ hd: [113, 42] }), t: "Menton rentré, mains aux pommettes", d: 1200 }, { p: low(B, 6), t: "Genoux souples", d: 900 }, { p: B, t: "Garde", d: 700 }],
  "Jab (direct bras avant)": [GUARD, { p: P({ sF: [122, 64], eF: [146, 64], wF: [170, 62], hd: [114, 41] }), t: "Le bras se tend, épaule au menton", d: 350 }, { p: B, t: "Retour plus vite qu'à l'aller", d: 500 }],
  "Direct bras arrière (cross)": [GUARD, { p: P({ sR: [118, 63], sF: [124, 65], eR: [148, 62], wR: [172, 60], hR: [106, 114], kR: [98, 150], aR: [82, 184], hd: [118, 42] }), t: "Le talon pivote, la hanche avance", d: 400 }, { p: B, t: "Retour en garde", d: 550 }],
  "Crochet avant": [GUARD, { p: P({ sF: [114, 66], sR: [110, 61], eF: [146, 58], wF: [156, 74], hF: [110, 116], hR: [104, 114], kF: [124, 150], aF: [134, 184], hd: [108, 43] }), t: "Coude à hauteur du poing, le corps tourne", d: 450 }, { p: P({ sF: [110, 66], sR: [114, 61], eF: [138, 60], wF: [124, 70], hd: [106, 44], wR: [114, 54] }), t: "Le poing traverse la ligne", d: 300 }, { p: B, t: "Retour en garde", d: 550 }],
  "Uppercut": [GUARD, { p: { ...low(B, 10), sR: [102, 72], eR: [108, 102], wR: [122, 86] }, t: "Plie les jambes, le poing descend à la poitrine", d: 500 }, { p: P({ hd: [118, 34], sF: [120, 58], sR: [110, 56], eR: [126, 72], wR: [136, 38], hR: [104, 112], kR: [96, 148], aR: [82, 184] }), t: "Les jambes poussent, le poing monte", d: 380 }, { p: B, t: "Retour en garde", d: 550 }],
  "Esquives et rotations": [GUARD, { p: P(low({ hd: [124, 56], sF: [126, 78], sR: [110, 76], eF: [134, 98], eR: [112, 100], wF: [136, 74], wR: [122, 72], hF: B.hF, hR: B.hR, kF: B.kF, kR: B.kR, aF: B.aF, aR: B.aR }, 10)), t: "La tête sort de la ligne, les jambes plient", d: 500 }, { p: B, t: "Retour", d: 400 }, { p: P(low({ hd: [104, 58], sF: [112, 80], sR: [96, 78], eF: [120, 100], eR: [100, 102], wF: [122, 76], wR: [108, 74], hF: B.hF, hR: B.hR, kF: B.kF, kR: B.kR, aF: B.aF, aR: B.aR }, 10)), t: "Rotation sous le crochet", d: 550 }, { p: B, t: "Yeux sur l'adversaire", d: 500 }],
  "Coup de pied circulaire (middle kick)": [GUARD, { p: P({ aF: [138, 184], kF: [130, 150], hR: [106, 110], kR: [128, 112], aR: [140, 140], wR: [96, 94], eR: [100, 84] }), t: "Le pied d'appui pivote, la hanche tourne", d: 400 }, { p: P({ aF: [140, 184], kF: [132, 150], hF: [116, 114], hR: [110, 108], kR: [146, 100], aR: [182, 92], wR: [90, 100], eR: [96, 86], hd: [106, 44] }), t: "Frappe avec le tibia", d: 380 }, { p: B, t: "Retour en garde, mains hautes", d: 600 }],
  "Low kick": [GUARD, { p: P({ hR: [106, 112], kR: [130, 136], aR: [160, 160], wR: [96, 90], hd: [110, 42] }), t: "Rotation de hanche, tibia vers la cuisse", d: 450 }, { p: B, t: "Retour immédiat", d: 550 }],
  "Teep (coup de pied de face repoussant)": [GUARD, { p: P({ kF: [146, 112], aF: [146, 148], hd: [108, 40] }), t: "Monte le genou", d: 420 }, { p: P({ kF: [150, 108], aF: [184, 104], hF: [118, 114], hd: [102, 42], sF: [112, 64], sR: [96, 62] }), t: "Pousse avec la plante du pied", d: 380 }, { p: B, t: "Repose en garde", d: 550 }],
  "Clinch (muay-thaï)": [GUARD, { p: P({ eF: [138, 58], eR: [130, 60], wF: [156, 42], wR: [152, 46], hd: [116, 42] }), t: "Mains derrière la nuque, coudes serrés", d: 650 }, { p: P({ eF: [138, 58], eR: [130, 60], wF: [158, 52], wR: [154, 56], kR: [134, 108], aR: [118, 144], hR: [108, 110], hd: [114, 42] }), t: "Contrôle, puis genou", d: 450 }, { p: P({ eF: [138, 58], eR: [130, 60], wF: [156, 42], wR: [152, 46] }), t: "Posture droite", d: 500 }],
  "Sprawl (défense d'amenée au sol)": [GUARD, { p: { hd: [150, 122], sF: [142, 134], sR: [136, 130], eF: [156, 150], eR: [150, 148], wF: [162, 170], wR: [156, 168], hF: [106, 156], hR: [104, 152], kF: [76, 172], kR: [74, 168], aF: [42, 184], aR: [40, 182] }, t: "Jambes projetées, hanches au sol", d: 500 }, { p: B, t: "Retour debout", d: 700 }],
  "Double-leg (amenée au sol)": [GUARD, { p: low(B, 26), t: "Changement de niveau", d: 500 }, { p: { hd: [154, 98], sF: [146, 106], sR: [134, 104], eF: [162, 128], eR: [154, 126], wF: [174, 144], wR: [168, 142], hF: [112, 138], hR: [106, 136], kF: [140, 182], kR: [94, 160], aF: [120, 186], aR: [64, 184] }, t: "Pas de pénétration, tête sur le côté", d: 550 }, { p: B, t: "Remonte en garde", d: 700 }],
  "Les chutes (ukemi)": [{ p: low(B, 30), t: "Accroupi, menton rentré", d: 700 }, { p: { hd: [86, 136], sF: [94, 146], sR: [90, 142], eF: [110, 150], eR: [104, 146], wF: [120, 138], wR: [114, 134], hF: [104, 172], hR: [100, 170], kF: [134, 150], kR: [128, 146], aF: [150, 176], aR: [144, 172] }, t: "Dos arrondi, on roule", d: 500 }, { p: { ...lying, eF: [58, 176], wF: [40, 184], eR: [54, 172], wR: [36, 180] }, t: "Les bras frappent le sol à 45°", d: 700 }, { p: low(B, 30), t: "On se relève", d: 800 }],
  "O-soto-gari (grand fauchage extérieur)": [GUARD, { p: P({ hd: [126, 44], sF: [130, 66], sR: [114, 64], wF: [154, 60], wR: [150, 74], kR: [118, 146], aR: [118, 184], kF: [132, 148] }), t: "Déséquilibre et pas d'approche", d: 600 }, { p: P({ hd: [134, 56], sF: [136, 76], sR: [120, 74], wF: [158, 70], wR: [154, 84], eF: [148, 80], eR: [138, 88], hF: [118, 116], hR: [112, 114], kF: [126, 150], aF: [130, 184], kR: [90, 122], aR: [62, 108] }), t: "La jambe fauche vers l'arrière", d: 500 }, { p: B, t: "Garde", d: 600 }],
  "Garde fermée (JJB)": [{ p: { ...lying, kF: [118, 112], kR: [114, 108], aF: [150, 116], aR: [146, 112] }, t: "Jambes croisées autour de la taille", d: 900 }, { p: { ...lying, hd: [46, 144], wF: [92, 104], wR: [86, 102], eF: [76, 124], eR: [72, 120], kF: [112, 104], kR: [108, 100], aF: [146, 110], aR: [142, 106] }, t: "Tire vers toi pour casser la posture", d: 700 }, { p: { ...lying, kF: [118, 112], kR: [114, 108], aF: [150, 116], aR: [146, 112] }, t: "Contrôle", d: 700 }],
  "Échappée de hanche (shrimp)": [{ p: { ...lying, kF: [124, 132], aF: [130, 162] }, t: "Sur le dos, un pied au sol", d: 700 }, { p: { ...lying, hF: [86, 166], hR: [84, 162], kF: [114, 140], kR: [108, 136], aF: [128, 166], aR: [124, 162], wF: [82, 130], wR: [76, 128] }, t: "Pousse et sors la hanche", d: 600 }, { p: { ...lying, kF: [124, 132], aF: [130, 162] }, t: "Recrée l'espace", d: 600 }],
  "Mae-geri et gyaku-zuki (karaté)": [GUARD, { p: P({ kR: [140, 108], aR: [140, 146], hR: [106, 112] }), t: "Genou haut", d: 380 }, { p: P({ kR: [146, 106], aR: [182, 102], hR: [108, 112], hd: [108, 40] }), t: "Mae-geri : pousse avec la base des orteils", d: 350 }, { p: P({ aF: [150, 184], kF: [142, 150], hF: [122, 118], hR: [110, 116], sR: [120, 64], eR: [150, 62], wR: [176, 60], hd: [122, 44] }), t: "Gyaku-zuki : les hanches lancent le poing", d: 420 }, { p: B, t: "Garde", d: 600 }],
  "Bandal chagui (taekwondo)": [GUARD, { p: P({ kR: [138, 104], aR: [130, 136], hR: [106, 110] }), t: "Le genou vise la cible", d: 380 }, { p: P({ aF: [140, 184], hR: [112, 106], kR: [148, 92], aR: [184, 76], wR: [92, 96], hd: [104, 44] }), t: "Pivot et frappe du cou-de-pied", d: 350 }, { p: B, t: "Retour", d: 550 }],
  "Chassé (savate)": [GUARD, { p: P({ kF: [146, 110], aF: [136, 140], hd: [106, 40] }), t: "Arme le genou", d: 400 }, { p: P({ kF: [154, 112], aF: [188, 112], hF: [120, 116], hd: [98, 44], sF: [110, 66], sR: [94, 64] }), t: "Pousse en ligne, frappe de la semelle", d: 380 }, { p: B, t: "Retour en garde", d: 550 }],
  "Se dégager d'une saisie de poignet": [{ p: P({ eF: [138, 92], wF: [158, 96] }), t: "Poignet saisi : reste calme, de profil", d: 900 }, { p: P({ eF: [136, 84], wF: [150, 76] }), t: "Tourne vers le pouce de l'agresseur", d: 450 }, { p: P({ eF: [114, 80], wF: [116, 60], hd: [106, 40], aF: [126, 184], kF: [118, 150], aR: [66, 184], kR: [80, 150] }), t: "Dégage d'un coup sec et recule", d: 600 }, { p: B, t: "Éloigne-toi", d: 600 }],
  "Shadow boxing efficace": [GUARD, { p: P({ sF: [122, 64], eF: [146, 64], wF: [170, 62] }), t: "Jab", d: 300 }, { p: B, t: "", d: 200 }, { p: P({ sR: [118, 63], eR: [148, 62], wR: [172, 60], hR: [106, 114], aR: [82, 184] }), t: "Direct", d: 320 }, { p: P(low({ hd: [124, 56], sF: [126, 78], sR: [110, 76], eF: [134, 98], eR: [112, 100], wF: [136, 74], wR: [122, 72], hF: B.hF, hR: B.hR, kF: B.kF, kR: B.kR, aF: B.aF, aR: B.aR }, 10)), t: "Esquive : l'adversaire riposte", d: 450 }, { p: P({ aF: [150, 184], kF: [142, 148], aR: [92, 184], kR: [104, 148], hF: [128, 116], hR: [114, 114], hd: [126, 40], sF: [132, 64], sR: [115, 62], eF: [141, 86], eR: [118, 88], wF: [142, 60], wR: [127, 58] }), t: "Déplacement", d: 450 }, { p: B, t: "Garde", d: 400 }]
};
const BONES = [["sF", "sR"], ["sF", "eF"], ["eF", "wF"], ["sR", "eR"], ["eR", "wR"], ["sF", "hF"], ["sR", "hR"], ["hF", "hR"], ["hF", "kF"], ["kF", "aF"], ["hR", "kR"], ["kR", "aR"]];
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const mix = (a, b, t) => Object.fromEntries(Object.keys(B).map(k => [k, [a[k][0] + (b[k][0] - a[k][0]) * t, a[k][1] + (b[k][1] - a[k][1]) * t]]));
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

function draw(g, W, pose, label, trail, slow) {
  const s = W / 200;
  g.clearRect(0, 0, W, W);
  const bg = g.createRadialGradient(W * .55, W * .45, 10, W * .55, W * .45, W * .75); bg.addColorStop(0, "#2a1210"); bg.addColorStop(1, "#08080b");
  g.fillStyle = bg; g.fillRect(0, 0, W, W);
  // sol en grille holographique
  g.strokeStyle = "rgba(255,110,60,.18)"; g.lineWidth = 1;
  for (let i = -6; i <= 6; i++) { g.beginPath(); g.moveTo(W / 2 + i * 14 * s, 186 * s); g.lineTo(W / 2 + i * 34 * s, W); g.stroke(); }
  for (let j = 0; j < 4; j++) { const y = (186 + j * j * 1.6 + j * 2) * s; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  g.fillStyle = "rgba(255,120,70,.10)"; g.beginPath(); g.ellipse(108 * s, 186 * s, 52 * s, 7 * s, 0, 0, 7); g.fill();
  // traînée
  strokeFig(g, pose, s, 1, false);
  // lignes de balayage
  g.fillStyle = "rgba(255,255,255,.025)"; for (let y = 0; y < W; y += 4) g.fillRect(0, y, W, 1);
  if (label) { let fs = Math.max(12, 11 * s); g.font = `600 ${fs}px Barlow, system-ui, sans-serif`; while (fs > 8 && g.measureText(label).width > W * .94) { fs -= 1; g.font = `600 ${fs}px Barlow, system-ui, sans-serif`; } g.textAlign = "center"; g.fillStyle = "#ffd2bd"; g.shadowColor = "#ff6a2a"; g.shadowBlur = 10; g.fillText(label, W / 2, 16 * s); g.shadowBlur = 0; }
  if (slow) { g.font = `600 ${10 * s}px Barlow, system-ui`; g.textAlign = "right"; g.fillStyle = "#a49f97"; g.fillText("ralenti", W - 6 * s, W - 6 * s); }
}
function strokeFig(g, p, s, alpha, ghost) {
  g.save(); g.globalAlpha = alpha; g.lineCap = "round"; g.lineJoin = "round";
  const REAR = new Set(["sR-eR", "eR-wR", "hR-kR", "kR-aR"]);
  const order = [...BONES].sort((x, y) => REAR.has(y.join("-")) - REAR.has(x.join("-"))); // l'arrière d'abord, l'avant par-dessus
  const seg = (w, col, blur) => { g.strokeStyle = col; g.lineWidth = w * s; g.shadowColor = "#ff5a1f"; g.shadowBlur = blur * s; for (const bn of order) { const rear = REAR.has(bn.join("-")); const [a, b] = bn; g.globalAlpha = alpha * (rear ? .45 : 1); g.beginPath(); g.moveTo(p[a][0] * s, p[a][1] * s); g.lineTo(p[b][0] * s, p[b][1] * s); g.stroke(); } g.globalAlpha = alpha; };
  // torse en volume
  g.fillStyle = "rgba(255,90,40,.16)"; g.beginPath(); for (const k of ["sF", "sR", "hR", "hF"]) g.lineTo(p[k][0] * s, p[k][1] * s); g.closePath(); g.fill();
  seg(9, "rgba(255,80,40,.35)", 18);
  seg(4, "#ff7a45", 10);
  if (!ghost) seg(1.4, "#ffe3d6", 0);
  // tête
  const hx = p.hd[0] * s, hy = p.hd[1] * s, r = 10 * s;
  g.shadowBlur = 16 * s; g.shadowColor = "#ff5a1f"; g.fillStyle = "rgba(255,110,60,.22)"; g.strokeStyle = "#ff9b70"; g.lineWidth = 2.5 * s;
  g.beginPath(); g.arc(hx, hy, r, 0, 7); g.fill(); g.stroke();
  // cou
  const nx = (p.sF[0] + p.sR[0]) / 2 * s, ny = (p.sF[1] + p.sR[1]) / 2 * s; g.beginPath(); g.moveTo(nx, ny); g.lineTo(hx, hy + r * .8); g.stroke();
  if (!ghost) { g.shadowBlur = 0; g.fillStyle = "#fff"; for (const k of Object.keys(p)) if (k !== "hd") { g.beginPath(); g.arc(p[k][0] * s, p[k][1] * s, 1.8 * s, 0, 7); g.fill(); }
    // gants
    g.fillStyle = "#ff3b2f"; g.shadowColor = "#ff3b2f"; g.shadowBlur = 8 * s; for (const k of ["wF", "wR"]) { g.beginPath(); g.arc(p[k][0] * s, p[k][1] * s, 4.2 * s, 0, 7); g.fill(); } }
  g.restore();
}

// Lecteur : une animation par canvas, jouée seulement quand elle est visible
const players = new Map();
const io = "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(e => { const pl = players.get(e.target); if (pl) pl.vis = e.isIntersecting; }), { rootMargin: "100px" }) : null;
function mount(canvas, name) {
  const frames = A[name]; if (!frames) return false;
  const pl = { c: canvas, f: frames, i: 0, t0: performance.now(), vis: !io, slow: false, trail: [], last: 0 };
  players.set(canvas, pl); if (io) io.observe(canvas);
  canvas.addEventListener("click", () => { pl.slow = !pl.slow; pl.t0 = performance.now(); pl.i = 0; });
  size(pl); if (reduce) { const k = frames[Math.min(1, frames.length - 1)]; draw(canvas.getContext("2d"), canvas.width, k.p, k.t + " (anim. désactivée)", [], false); }
  return true;
}
function size(pl) { const w = Math.round((pl.c.clientWidth || 260) * Math.min(2, devicePixelRatio || 1)); if (pl.c.width !== w) { pl.c.width = w; pl.c.height = w; } }
function loop(now) {
  if (!reduce) for (const pl of players.values()) {
    if (!pl.vis || !pl.c.isConnected) continue;
    if (now - pl.last < 33) continue; pl.last = now; size(pl);
    const f = pl.f, k = f[pl.i], n = f[(pl.i + 1) % f.length], dur = k.d * (pl.slow ? 3 : 1);
    let t = (now - pl.t0) / dur;
    if (t >= 1) { pl.i = (pl.i + 1) % f.length; pl.t0 = now; t = 0; }
    const hold = .35; const u = t < hold ? 0 : ease((t - hold) / (1 - hold));
    const pose = mix(k.p, n.p, u);
    pl.trail.push(pose); if (pl.trail.length > 4) pl.trail.shift();
    const lab = (u > 0 ? n.t : k.t) || pl.lab || ""; pl.lab = lab;
    draw(pl.c.getContext("2d"), pl.c.width, pose, lab, [], pl.slow);
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
window.STAnim = { mount, has: n => !!A[n], names: Object.keys(A) };
}
