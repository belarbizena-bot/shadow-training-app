// © 2026 Zenaghi Belarbi. Tous droits réservés. Reproduction ou réutilisation interdite sans autorisation écrite.
// Shadow Training : analyse vidéo sans IA, 100 % sur l'appareil (MediaPipe Pose, Apache 2.0)
// Mode A : caméra en direct. Mode B : vidéo importée (30 s max).
// Aucune image ni vidéo ne quitte le navigateur. Aucun appel à un serveur payant.
import { PoseLandmarker } from "./mp/vision_bundle.mjs";

const LOADER = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm/vision_wasm_internal.js";
const MAX_SEC = 30, FPS_UPLOAD = 10, COOLDOWN = 2500;
const $ = id => document.getElementById(id);
const L = { nez: 0, ep_g: 11, ep_d: 12, co_g: 13, co_d: 14, po_g: 15, po_d: 16, ha_g: 23, ha_d: 24, ge_g: 25, ge_d: 26, ch_g: 27, ch_d: 28 };
const BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];
const ISSUES = {
  guard_low: { txt: "Garde trop basse", tip: "Remonte les mains au niveau des joues." },
  balance: { txt: "Déséquilibre", tip: "Garde le buste au-dessus des appuis." },
  elbow_out: { txt: "Coude trop écarté", tip: "Ramène le coude devant les côtes." }
};

// ---------- État ----------
let det = null, detMode = null, stream = null, facing = "user", objUrl = null, raf = 0, running = false, lastTs = -1;
let round = null, lastAlert = 0, sound = true, voice = true;
// ---------- Voix du coach (synthèse vocale du téléphone, rien n'est envoyé) ----------
const VOICE = {
  guard_low: { left: ["Main gauche, remonte !", "Gauche à la joue !"], right: ["Main droite, remonte !", "Droite à la joue !"], any: ["Les mains, remonte la garde !", "Garde haute !", "Mains aux joues !"] },
  elbow_out: { left: ["Coude gauche, rentre-le !"], right: ["Coude droit, rentre-le !"], any: ["Coude serré !", "Ramène le coude devant les côtes !"] },
  balance: { any: ["Équilibre ! Buste au-dessus des pieds.", "Reste sur tes appuis !", "Pieds largeur d'épaules !"] }
};
const PRAISE = ["Bien, continue comme ça !", "Bonne garde, reste propre.", "C'est bien, respire.", "Joli, garde ce rythme.", "Bien placé, continue."];
let wake = null;
async function wakeOn() { try { if ("wakeLock" in navigator && !wake) { wake = await navigator.wakeLock.request("screen"); wake.addEventListener("release", () => { wake = null; }); } } catch (e) { } }
function wakeOff() { try { wake && wake.release(); } catch (e) { } wake = null; }
let lastSpoken = 0, lastPraise = 0, frVoice = null;
const pick = a => a[Math.floor(Math.random() * a.length)];
function pickVoice() { try { const vs = speechSynthesis.getVoices(); frVoice = vs.find(v => /^fr(-|_)FR/i.test(v.lang)) || vs.find(v => /^fr/i.test(v.lang)) || null; } catch (e) { } }
try { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; } catch (e) { }
function speak(text, force) {
  if (!voice || !("speechSynthesis" in window)) return;
  const now = performance.now();
  if (!force && (now - lastSpoken < 4000 || speechSynthesis.speaking)) return;
  lastSpoken = now;
  try { const u = new SpeechSynthesisUtterance(text); u.lang = "fr-FR"; if (frVoice) u.voice = frVoice; u.rate = 1.08; u.pitch = 1; if (force) speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { }
}
function sayIssue(iss) {
  const V = VOICE[iss.issue]; if (!V) return;
  speak(pick((iss.side && V[iss.side]) || V.any));
}

// ---------- Vérifications du navigateur ----------
function support() {
  if (typeof WebAssembly !== "object") return "Ton navigateur ne gère pas WebAssembly : l'analyse est impossible ici. Essaie Chrome, Safari ou Firefox à jour.";
  return "";
}
function hasWebGL() { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } }

async function detector() {
  if (det) return det;
  status("Chargement du détecteur de posture…");
  const fileset = { wasmLoaderPath: LOADER, wasmBinaryPath: new URL("mp/vision_wasm_internal.wasm", location.href).href };
  const opts = d => ({ baseOptions: { modelAssetPath: new URL("mp/pose_landmarker_lite.task", location.href).href, delegate: d }, runningMode: "VIDEO", numPoses: 1, minPoseDetectionConfidence: 0.4, minPosePresenceConfidence: 0.4, minTrackingConfidence: 0.4 });
  try { det = await PoseLandmarker.createFromOptions(fileset, opts(hasWebGL() ? "GPU" : "CPU")); detMode = hasWebGL() ? "GPU" : "CPU"; }
  catch (e) { det = await PoseLandmarker.createFromOptions(fileset, opts("CPU")); detMode = "CPU"; }
  status("Détecteur prêt ✓");
  return det;
}

// ---------- Règles biomécaniques (simples, sans IA) ----------
const vis = p => p && (p.visibility ?? 1) > 0.5;
const d2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function frameMetrics(p) {
  const need = [L.ep_g, L.ep_d, L.ha_g, L.ha_d];
  if (!need.every(i => vis(p[i]))) return null;
  const shY = (p[L.ep_g].y + p[L.ep_d].y) / 2, hipY = (p[L.ha_g].y + p[L.ha_d].y) / 2;
  const torso = Math.max(0.05, hipY - shY), shW = Math.max(0.03, d2(p[L.ep_g], p[L.ep_d]));
  const noseY = vis(p[L.nez]) ? p[L.nez].y : shY - torso * 0.35;
  const out = { torso, guard: {}, elbowOut: {}, ext: {} };
  for (const s of ["g", "d"]) {
    const po = p[L["po_" + s]], co = p[L["co_" + s]], ep = p[L["ep_" + s]];
    if (!vis(po) || !vis(ep)) continue;
    // 100 = poignet au niveau du nez, 0 = poignet au niveau des hanches
    out.guard[s] = Math.max(0, Math.min(100, Math.round(100 * (hipY - po.y) / Math.max(0.05, hipY - noseY))));
    const arm = vis(co) ? d2(ep, co) + d2(co, po) : torso * 0.9;
    out.ext[s] = d2(ep, po) / Math.max(0.05, arm); // 1 = bras tendu
    out.punch = out.punch || {}; out.punch[s] = out.ext[s] > 0.8 && po.y < ep.y + torso * 0.35; // bras tendu à hauteur d'épaule = coup
    // coude écarté : coude loin du buste alors que la main est en garde (pas en train de frapper)
    if (vis(co) && out.ext[s] < 0.6) { const mid = (p[L.ep_g].x + p[L.ep_d].x) / 2; out.elbowOut[s] = (Math.abs(co.x - mid) - Math.abs(ep.x - mid)) / shW; }
  }
  // équilibre : milieu des épaules par rapport au milieu des chevilles
  if (vis(p[L.ch_g]) && vis(p[L.ch_d])) {
    // buste en dehors de la base d'appui (entre les deux chevilles), marge 15 % du buste
    const shX = (p[L.ep_g].x + p[L.ep_d].x) / 2, lo = Math.min(p[L.ch_g].x, p[L.ch_d].x), hi = Math.max(p[L.ch_g].x, p[L.ch_d].x);
    out.lean = Math.max(0, lo - shX, shX - hi) / torso;
  }
  return out;
}

// ---------- Compteur de répétitions (pompes, squats) ----------
const ang = (a, b, c) => { const v1 = [a.x - b.x, a.y - b.y], v2 = [c.x - b.x, c.y - b.y]; const cs = (v1[0] * v2[0] + v1[1] * v2[1]) / (Math.hypot(...v1) * Math.hypot(...v2) || 1); return Math.acos(Math.max(-1, Math.min(1, cs))) * 180 / Math.PI; };
const REP = { pompes: { down: 95, up: 150, nom: "pompes" }, squats: { down: 105, up: 160, nom: "squats" } };
function sideAngle(p, a, b, c) { const out = []; for (const s of ["g", "d"]) { const A = p[L[a + "_" + s]], B = p[L[b + "_" + s]], C = p[L[c + "_" + s]]; if (vis(A) && vis(B) && vis(C)) out.push(ang(A, B, C)); } return out.length ? Math.min(...out) : null; }
function newCounter(ex) { return { ex, t0: performance.now(), n: 0, phase: "up", sm: null, last: 0, seen: 0, frames: 0, bad: 0 }; }
// renvoie true quand une répétition complète vient d'être comptée
function feedRep(c, lms) {
  c.frames++; const p = lms && lms[0]; if (!p) return false;
  let a = null;
  if (c.ex === "squats") a = sideAngle(p, "ha", "ge", "ch");
  else {
    a = sideAngle(p, "ep", "co", "po");
    // corps à l'horizontale (épaules et chevilles à peu près à la même hauteur), sinon on ne compte pas
    const sh = vis(p[L.ep_g]) ? p[L.ep_g] : p[L.ep_d], an = vis(p[L.ch_g]) ? p[L.ch_g] : vis(p[L.ch_d]) ? p[L.ch_d] : (vis(p[L.ge_g]) ? p[L.ge_g] : p[L.ge_d]);
    if (!vis(sh) || !vis(an) || Math.abs(sh.y - an.y) > Math.abs(sh.x - an.x) * 0.7) { c.bad++; return false; }
  }
  if (a == null) return false;
  c.seen++; c.sm = c.sm == null ? a : c.sm * 0.5 + a * 0.5;
  const R = REP[c.ex], now = performance.now();
  if (c.phase === "up" && c.sm < R.down) c.phase = "down";
  else if (c.phase === "down" && c.sm > R.up && now - c.last > 600) { c.phase = "up"; c.last = now; c.n++; return true; }
  return false;
}

function newRound(mode, disc) {
  return { mode, disc, t0: 0, frames: 0, seen: 0, guardSum: 0, guardN: 0, punches: 0, armed: { g: true, d: true },
    hold: { guard_low_g: 0, guard_low_d: 0, balance: 0, elbow_out_g: 0, elbow_out_d: 0 }, counts: { guard_low: 0, balance: 0, elbow_out: 0 }, events: [], prevT: 0 };
}

// t en secondes depuis le début du round ; renvoie le problème à signaler (ou null)
function feed(r, lms, t) {
  const dt = Math.min(0.5, Math.max(0, t - r.prevT)); r.prevT = t; r.frames++;
  const p = lms && lms[0]; if (!p) return null;
  const m = frameMetrics(p); if (!m) return null;
  r.seen++;
  const gs = Object.values(m.guard); if (gs.length) { r.guardSum += Math.min(...gs); r.guardN++; }
  // coups : le bras passe de plié (< 0,55) à tendu (> 0,85)
  for (const s of ["g", "d"]) { const e = m.ext[s]; if (e == null) continue; if (r.armed[s] && e > 0.85 && m.punch[s]) { r.punches++; r.armed[s] = false; } else if (e < 0.55) r.armed[s] = true; }
  let fired = null;
  const check = (key, cond, issue, side, minDur) => {
    if (cond) { r.hold[key] += dt; if (r.hold[key] >= minDur && r.hold[key] - dt < minDur) { r.counts[issue]++; r.events.push({ t: +t.toFixed(1), issue, side, dur: 0 }); fired = fired || { issue, side }; } if (r.hold[key] >= minDur) { const ev = [...r.events].reverse().find(e => e.issue === issue && e.side === side); if (ev) ev.dur = +(r.hold[key]).toFixed(1); } }
    else r.hold[key] = 0;
  };
  for (const s of ["g", "d"]) {
    const side = s === "g" ? "left" : "right";
    // garde basse : main sous ~45 % sans être en train de frapper, pendant 0,6 s
    check("guard_low_" + s, m.guard[s] != null && m.guard[s] < 45 && !(m.punch && m.punch[s]), "guard_low", side, 0.6);
    check("elbow_out_" + s, m.elbowOut[s] != null && m.elbowOut[s] > 0.3, "elbow_out", side, 0.8);
  }
  check("balance", m.lean != null && m.lean > 0.15, "balance", null, 0.5);
  return fired;
}

function summary(r, duration) {
  const minutes = Math.max(duration, 1) / 60;
  const top = [...r.events].sort((a, b) => (b.dur || 0) - (a.dur || 0)).slice(0, 5).sort((a, b) => a.t - b.t).map(e => e.side ? { t: e.t, issue: e.issue, side: e.side } : { t: e.t, issue: e.issue });
  return {
    version: 1,
    mode: r.mode,
    duration_sec: +duration.toFixed(1),
    discipline: slug(r.disc),
    metrics: {
      avg_guard_height: r.guardN ? Math.round(r.guardSum / r.guardN) : null,
      guard_drop_count: r.counts.guard_low,
      balance_warnings: r.counts.balance,
      elbow_flare_count: r.counts.elbow_out,
      estimated_pace: Math.round(r.punches / minutes),
      pose_detected_pct: r.frames ? Math.round(100 * r.seen / r.frames) : 0
    },
    key_events: top
  };
}
const slug = s => String(s || "autre").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");

// ---------- Coaching simulé (démo, aucun appel IA) ----------
export function coachDemo(j) {
  const m = j.metrics, out = [];
  out.push(`**Round de ${Math.round(j.duration_sec)} s analysé.**`);
  if (m.pose_detected_pct < 50) out.push("⚠️ Le corps est peu visible : recule pour être filmé de la tête aux pieds, avec plus de lumière.");
  if (m.avg_guard_height != null) out.push(m.avg_guard_height >= 65 ? `✅ Garde : bonne hauteur moyenne (${m.avg_guard_height}/100).` : `🔧 Garde : hauteur moyenne ${m.avg_guard_height}/100. Objectif : poings au niveau des joues entre chaque coup.`);
  if (m.guard_drop_count) out.push(`🔧 Ta garde est tombée ${m.guard_drop_count} fois. Exercice : 3 x 1 min de shadow en touchant ta joue avec le gant après chaque coup.`);
  if (m.balance_warnings) out.push(`🔧 ${m.balance_warnings} déséquilibre(s). Exercice : shadow lent, buste au-dessus des appuis, pieds à largeur d'épaules.`);
  if (m.elbow_flare_count) out.push(`🔧 Coude écarté ${m.elbow_flare_count} fois. Exercice : direct face au miroir, coude qui frôle les côtes.`);
  out.push(`⏱️ Rythme estimé : ${m.estimated_pace} coups par minute.`);
  if (!m.guard_drop_count && !m.balance_warnings && !m.elbow_flare_count) out.push("💪 Aucune erreur majeure repérée par les règles simples. Augmente le rythme au prochain round.");
  out.push("Outil pédagogique : il ne remplace ni un entraîneur ni un médecin.");
  return out.join("\n\n");
}

// ---------- Dessin ----------
function draw(canvas, video, lms, mirror) {
  const w = video.videoWidth, h = video.videoHeight; if (!w) return;
  if (canvas.width !== w) { canvas.width = w; canvas.height = h; }
  const c = canvas.getContext("2d"); c.clearRect(0, 0, w, h);
  const p = lms && lms[0]; if (!p) return;
  c.lineWidth = Math.max(3, w / 160); c.strokeStyle = "#ff7a45"; c.shadowColor = "#ff4b3e"; c.shadowBlur = 8;
  for (const [a, b] of BONES) { if (!vis(p[a]) || !vis(p[b])) continue; c.beginPath(); c.moveTo(p[a].x * w, p[a].y * h); c.lineTo(p[b].x * w, p[b].y * h); c.stroke(); }
  c.fillStyle = "#fff"; for (const i of [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28]) if (vis(p[i])) { c.beginPath(); c.arc(p[i].x * w, p[i].y * h, c.lineWidth * 1.1, 0, 7); c.fill(); }
}

// ---------- Alertes (cooldown 2,5 s) ----------
let actx = null;
function alertUser(iss) {
  const now = performance.now(); if (now - lastAlert < COOLDOWN) return; lastAlert = now;
  const I = ISSUES[iss.issue]; const side = iss.side === "left" ? " (gauche)" : iss.side === "right" ? " (droite)" : "";
  const el = $("an-alert"); el.textContent = `${I.txt}${side} · ${I.tip}`; el.classList.add("on");
  clearTimeout(alertUser.t); alertUser.t = setTimeout(() => el.classList.remove("on"), 1800);
  if (sound) { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(0.15, actx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + 0.18); o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + 0.2); } catch (e) { } }
  try { navigator.vibrate && navigator.vibrate(120); } catch (e) { }
  sayIssue(iss);
}

// ---------- UI commune ----------
function status(t, err) { const s = $("an-st"); s.textContent = t; s.style.color = err ? "#ff9b80" : ""; }
function setMode(m) {
  stopAll();
  document.querySelectorAll("#an-modes button").forEach(b => b.classList.toggle("on", b.dataset.m === m));
  $("an-live").hidden = m !== "live"; $("an-up").hidden = m !== "up";
  $("an-out").hidden = true; $("an-stage").hidden = true;
}
function showResult(j) {
  $("an-out").hidden = false;
  $("an-coach").innerHTML = coachDemo(j).split("\n\n").map(l => `<p>${l.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")}</p>`).join("");
  try { const h = JSON.parse(localStorage.getItem("st_analyses") || "[]"); h.unshift({ ...j, date: new Date().toISOString() }); localStorage.setItem("st_analyses", JSON.stringify(h.slice(0, 20))); } catch (e) { }
  window.dispatchEvent(new CustomEvent("st-analyse", { detail: j }));
  $("an-out").scrollIntoView({ behavior: "smooth", block: "start" });
}

// ---------- Mode A : caméra en direct ----------
async function startCam() {
  const err = support(); if (err) return status(err, true);
  if (!window.isSecureContext) return status("La caméra demande une adresse sécurisée (https). Ouvre l'appli depuis son adresse https.", true);
  if (!navigator.mediaDevices?.getUserMedia) return status("Ce navigateur ne donne pas accès à la caméra.", true);
  stopCam();
  try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 640 }, height: { ideal: 480 } }, audio: false }); }
  catch (e) {
    const msg = { NotAllowedError: "Accès à la caméra refusé. Autorise-le dans les réglages du navigateur, puis réessaie.", NotFoundError: "Aucune caméra trouvée sur cet appareil.", NotReadableError: "La caméra est déjà utilisée par une autre appli. Ferme-la puis réessaie.", OverconstrainedError: "Cette caméra n'est pas disponible. Essaie l'autre caméra." }[e.name];
    return status(msg || "Impossible d'ouvrir la caméra.", true);
  }
  const v = $("an-video"); v.srcObject = stream; v.muted = true; v.playsInline = true;
  $("an-stage").hidden = false; $("an-stage").classList.toggle("mirror", facing === "user");
  await v.play().catch(() => { });
  try { await detector(); } catch (e) { stopCam(); return status("Le détecteur de posture n'a pas pu démarrer sur ce navigateur.", true); }
  $("an-round").disabled = false; status("Caméra prête. Place-toi en entier dans l'image, puis démarre le round.");
  running = true; wakeOn(); loopLive();
}
function loopLive() {
  if (!running) return;
  const v = $("an-video");
  if (v.readyState >= 2) {
    let ts = performance.now(); if (ts <= lastTs) ts = lastTs + 1; lastTs = ts;
    let res = null; try { res = det.detectForVideo(v, ts); } catch (e) { }
    const lms = res && res.landmarks;
    draw($("an-canvas"), v, lms);
    if (counter) {
      if (feedRep(counter, lms)) { $("an-reps").textContent = counter.n; $("an-reps").classList.remove("pop"); void $("an-reps").offsetWidth; $("an-reps").classList.add("pop"); speak(counter.n % 10 === 0 ? `${counter.n} ! Continue !` : String(counter.n), true); }
      if (counter.ex === "pompes" && counter.bad > 90 && !counter.warned) { counter.warned = true; speak("Mets le téléphone au sol, de profil, corps entier visible.", true); }
      $("an-timer").textContent = fmt((ts - counter.t0) / 1000);
    } else if (round) {
      const t = (ts - round.t0) / 1000; const iss = feed(round, lms, t);
      if (round.punches !== round.shown) { round.shown = round.punches; const rp = $("an-reps"); rp.hidden = false; rp.textContent = round.punches; if (round.punches && round.punches % 25 === 0) speak(`${round.punches} coups, continue !`, true); }
      if (iss) alertUser(iss);
      else if (voice && t > 8) { const now = performance.now(); if (now - lastAlert > 12000 && now - lastPraise > 15000 && now - lastSpoken > 6000 && lms && lms[0]) { lastPraise = now; speak(pick(PRAISE)); } }
      $("an-timer").textContent = fmt(t);
    }
  }
  raf = requestAnimationFrame(loopLive);
}
let counter = null;
function toggleRound() {
  const b = $("an-round"), ex = $("an-ex") ? $("an-ex").value : "shadow";
  if (ex !== "shadow" || counter) {
    if (!counter) { counter = newCounter(ex); $("an-reps").hidden = false; $("an-reps").textContent = "0"; b.textContent = "Terminer la série"; b.classList.add("stop"); status(`Compteur de ${REP[ex].nom} en cours…`); speak(ex === "pompes" ? "C'est parti, je compte tes pompes. Descends la poitrine près du sol." : "C'est parti, je compte tes squats. Descends les cuisses à l'horizontale.", true); }
    else {
      const c = counter, dur = (performance.now() - c.t0) / 1000; counter = null; $("an-reps").hidden = true;
      b.textContent = "Démarrer la série"; b.classList.remove("stop"); $("an-timer").textContent = "0:00"; status("Série terminée.");
      speak(`Bravo, ${c.n} ${REP[c.ex].nom} !`, true);
      if (c.n > 0) try { dispatchEvent(new CustomEvent("st-points", { detail: { kind: c.ex, n: c.n } })); } catch (e) { }
      $("an-out").hidden = false;
      const cad = dur > 5 ? Math.round(c.n / dur * 60) : 0, vu = c.frames ? Math.round(100 * c.seen / c.frames) : 0;
      $("an-coach").innerHTML = `<p><b>${c.n} ${REP[c.ex].nom}</b> en ${fmt(dur)}${cad ? ` · ${cad} par minute` : ""}.</p>` +
        (vu < 50 ? `<p>⚠️ Ton corps était peu visible (${vu} %). Pose le téléphone plus loin, de profil, pour que chaque répétition soit comptée.</p>` : "") +
        `<p>${c.ex === "pompes" ? "Une pompe compte quand le coude descend sous 95° puis se tend. Garde le corps gainé de la tête aux pieds." : "Un squat compte quand le genou descend sous 105° puis se tend. Dos droit, genoux dans l'axe des pieds."}</p>` +
        `<p class="small">Si tu participes au défi inter-clubs, tes répétitions sont ajoutées au score de ton club.</p>`;
      $("an-out").scrollIntoView({ behavior: "smooth", block: "start" });
    }
    return;
  }
  if (!round) { round = newRound("live", $("an-disc").value); round.t0 = performance.now(); round.prevT = 0; b.textContent = "Arrêter le round"; b.classList.add("stop"); round.shown = -1; $("an-reps").textContent = "0"; $("an-reps").hidden = false; status("Round en cours…"); lastPraise = performance.now(); speak("C'est parti ! Garde haute, je te corrige en direct.", true); }
  else { const dur = (performance.now() - round.t0) / 1000; const j = summary(round, dur); round = null; $("an-reps").hidden = true; b.textContent = "Démarrer le round"; b.classList.remove("stop"); $("an-timer").textContent = "0:00"; status("Round terminé."); speak("Round terminé, bien joué.", true); if (dur >= 60) try { dispatchEvent(new CustomEvent("st-points", { detail: { kind: "live", n: 1 } })); } catch (e) { } showResult(j); }
}
function stopCam() {
  try { speechSynthesis.cancel(); } catch (e) { } wakeOff();
  running = false; cancelAnimationFrame(raf); round = null; counter = null; if ($("an-reps")) $("an-reps").hidden = true;
  if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }
  const v = $("an-video"); if (v) { v.srcObject = null; }
  const b = $("an-round"); if (b) { b.disabled = true; b.textContent = "Démarrer le round"; b.classList.remove("stop"); }
}

// ---------- Mode B : vidéo importée (30 s max) ----------
let upAbort = false;
async function pickFile(file) {
  stopUpload();
  const err = support(); if (err) return status(err, true);
  if (!file) return;
  if (!/^video\//.test(file.type) && !/\.(mp4|mov|webm|m4v)$/i.test(file.name)) return status("Ce fichier n'est pas une vidéo.", true);
  objUrl = URL.createObjectURL(file);
  const v = $("an-video"); v.srcObject = null; v.muted = true; v.playsInline = true; v.preload = "auto"; v.src = objUrl;
  try {
    await new Promise((ok, ko) => { v.onloadedmetadata = ok; v.onerror = () => ko(new Error("format")); setTimeout(() => ko(new Error("delai")), 15000); });
  } catch (e) { stopUpload(); return status("Format vidéo non lu par ce navigateur. Essaie une vidéo MP4 (H.264) filmée avec l'appareil photo.", true); }
  const dur = v.duration;
  $("an-stage").hidden = false; $("an-stage").classList.remove("mirror");
  if (!isFinite(dur) || dur <= 0) { stopUpload(); return status("Durée de la vidéo illisible.", true); }
  const long = dur > MAX_SEC + 0.5;
  $("an-upinfo").innerHTML = long ? `⚠️ Vidéo de ${Math.round(dur)} s : seules les <b>${MAX_SEC} premières secondes</b> seront analysées.` : `Vidéo de ${dur.toFixed(1)} s, prête.`;
  $("an-upgo").disabled = false; status("");
}
async function analyseUpload() {
  const v = $("an-video"); if (!v.src) return;
  $("an-upgo").disabled = true; upAbort = false;
  try { await detector(); } catch (e) { return status("Le détecteur de posture n'a pas pu démarrer sur ce navigateur.", true); }
  const end = Math.min(v.duration, MAX_SEC), step = 1 / FPS_UPLOAD, r = newRound("upload_30s", $("an-disc").value);
  v.pause(); status("Analyse en cours… la vidéo reste sur ton appareil.");
  for (let t = 0; t <= end && !upAbort; t += step) {
    await new Promise(ok => { const done = () => { v.removeEventListener("seeked", done); ok(); }; v.addEventListener("seeked", done); v.currentTime = Math.min(t, end - 0.01); setTimeout(done, 1500); });
    let ts = Math.round(t * 1000) + 1; if (ts <= lastTs) ts = lastTs + 1; lastTs = ts;
    let res = null; try { res = det.detectForVideo(v, ts); } catch (e) { }
    draw($("an-canvas"), v, res && res.landmarks);
    feed(r, res && res.landmarks, t);
    $("an-bar").style.width = Math.round(100 * t / end) + "%";
  }
  if (upAbort) return;
  $("an-bar").style.width = "100%"; status("Analyse terminée ✓");
  showResult(summary(r, end)); $("an-upgo").disabled = false;
}
function stopUpload() {
  upAbort = true;
  const v = $("an-video"); if (v && v.src) { v.pause(); v.removeAttribute("src"); v.load(); }
  if (objUrl) { URL.revokeObjectURL(objUrl); objUrl = null; }
  if ($("an-upgo")) $("an-upgo").disabled = true; if ($("an-bar")) $("an-bar").style.width = "0";
}
function stopAll() { stopCam(); stopUpload(); const c = $("an-canvas"); if (c) c.getContext("2d").clearRect(0, 0, c.width, c.height); }
const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

// ---------- Branchements ----------
function init() {
  if (!$("v-analyse")) return;
  document.querySelectorAll("#an-modes button").forEach(b => b.onclick = () => setMode(b.dataset.m));
  $("an-cam").onclick = startCam;
  $("an-flip").onclick = () => { facing = facing === "user" ? "environment" : "user"; if (stream) startCam(); };
  $("an-round").onclick = toggleRound;
  $("an-sound").onchange = e => sound = e.target.checked;
  if ($("an-ex")) $("an-ex").onchange = e => { const c = e.target.value !== "shadow"; $("an-exhint").hidden = !c; $("an-disc").closest && ($("an-disc").previousElementSibling.hidden = c, $("an-disc").hidden = c); if (!counter && !round) $("an-round").textContent = c ? "Démarrer la série" : "Démarrer le round"; };
  if ($("an-voice")) $("an-voice").onchange = e => { voice = e.target.checked; if (!voice) try { speechSynthesis.cancel(); } catch (er) { } };
  $("an-pick").onclick = () => $("an-file").click();
  $("an-file").onchange = e => { pickFile(e.target.files[0]); e.target.value = ""; };
  $("an-upgo").onclick = analyseUpload;
  $("an-again").onclick = () => { const live = !$("an-live").hidden; setMode(live ? "live" : "up"); };
  // RGPD : on libère caméra et vidéo dès qu'on quitte l'écran ou l'appli
  addEventListener("hashchange", () => { if (location.hash !== "#analyse") stopAll(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden && stream) { stopCam(); status("Caméra coupée (appli en arrière-plan). Relance-la quand tu reviens."); } });
  addEventListener("pagehide", stopAll);
  try { $("an-disc").innerHTML = window.ST.disciplines.map(d => `<option>${d.replace(/</g, "&lt;")}</option>`).join(""); } catch (e) { }
  setMode("live");
}
init();
window.STAnalyse = { coachDemo, frameMetrics, feed, newRound, summary, detector };
