// © 2026 Zenaghi Belarbi. Tous droits réservés. Reproduction ou réutilisation interdite sans autorisation écrite.
// Détection de posture sur l'appareil avec MediaPipe Pose (Apache 2.0, Google)
import { PoseLandmarker } from "./mp/vision_bundle.mjs";
const LOADER = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm/vision_wasm_internal.js";
const MAP = { tete: 0, epaule_g: 11, epaule_d: 12, coude_g: 13, coude_d: 14, poignet_g: 15, poignet_d: 16, hanche_g: 23, hanche_d: 24, genou_g: 25, genou_d: 26, cheville_g: 27, cheville_d: 28 };
let lm = null, loading = null;
async function load() {
  if (lm) return lm;
  if (!loading) loading = (async () => {
    const fileset = { wasmLoaderPath: LOADER, wasmBinaryPath: new URL("mp/vision_wasm_internal.wasm", location.href).href };
    lm = await PoseLandmarker.createFromOptions(fileset, { baseOptions: { modelAssetPath: new URL("mp/pose_landmarker_lite.task", location.href).href, delegate: "CPU" }, runningMode: "IMAGE", numPoses: 2, minPoseDetectionConfidence: 0.3, minPosePresenceConfidence: 0.3 });
    return lm;
  })();
  return loading;
}
const center = pl => { const a = pl[23], b = pl[24]; return [(a.x + b.x) / 2, (a.y + b.y) / 2]; };
const area = pl => { const xs = pl.map(p => p.x), ys = pl.map(p => p.y); return (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)); };
// canvases : les images clés ; who : auto | gauche | droite | centre
async function detect(canvases, who) {
  const det = await load();
  let prev = null; const out = [];
  canvases.forEach((c, i) => {
    let src = c;
    if (Math.max(c.width, c.height) < 640) { const s = 640 / Math.max(c.width, c.height); src = document.createElement("canvas"); src.width = Math.round(c.width * s); src.height = Math.round(c.height * s); src.getContext("2d").drawImage(c, 0, 0, src.width, src.height); }
    const r = det.detect(src); const poses = r.landmarks || [];
    if (!poses.length) { out.push(null); return; }
    let pick;
    if (prev && poses.length > 1) pick = poses.reduce((a, b) => { const ca = center(a), cb = center(b); return Math.hypot(ca[0] - prev[0], ca[1] - prev[1]) <= Math.hypot(cb[0] - prev[0], cb[1] - prev[1]) ? a : b; });
    else if (who === "gauche") pick = poses.reduce((a, b) => center(a)[0] <= center(b)[0] ? a : b);
    else if (who === "droite") pick = poses.reduce((a, b) => center(a)[0] >= center(b)[0] ? a : b);
    else if (who === "centre") pick = poses.reduce((a, b) => Math.abs(center(a)[0] - .5) <= Math.abs(center(b)[0] - .5) ? a : b);
    else pick = poses.reduce((a, b) => area(a) >= area(b) ? a : b);
    prev = center(pick);
    const points = {}; for (const [k, j] of Object.entries(MAP)) { const p = pick[j]; points[k] = p && (p.visibility ?? 1) > 0.45 && p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1 ? [+p.x.toFixed(3), +p.y.toFixed(3)] : null; }
    out.push({ image: i + 1, points, n: poses.length });
  });
  return out;
}
window.STPose = { load, detect };
window.dispatchEvent(new Event("stpose-ready"));
