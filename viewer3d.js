// © 2026 Zenaghi Belarbi. Tous droits réservés. Reproduction ou réutilisation interdite sans autorisation écrite.
// Shadow Training : boxeur néon 3D (modèle Meshy, squelette Mixamo), affiché dans la fiche technique touchée.
// Un seul moteur 3D pour toute la page : il se déplace dans la fiche active.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

let renderer, scene, camera, controls, mixer, clips = {}, current, clock = new THREE.Clock(), raf = 0, loading = null, speed = 0.45, activeBox = null, ro = null;
const POSTER = "3d/poster.jpg";

function setup() {
  const c = document.createElement("canvas"); c.style.cssText = "width:100%;height:100%;display:block;touch-action:none";
  renderer = new THREE.WebGLRenderer({ canvas: c, antialias: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  scene = new THREE.Scene(); scene.background = new THREE.Color(0x07070a); scene.fog = new THREE.Fog(0x07070a, 4, 9);
  camera = new THREE.PerspectiveCamera(32, 1, 0.05, 50); camera.position.set(2.6, 1.25, 2.8);
  controls = new OrbitControls(camera, c); controls.target.set(0, 0.95, 0); controls.enableDamping = true; controls.enablePan = false; controls.minDistance = 1.8; controls.maxDistance = 6; controls.maxPolarAngle = Math.PI * 0.55;
  scene.add(new THREE.HemisphereLight(0xffd2bd, 0x140806, 1.2));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(2, 3, 2); scene.add(key);
  const rim = new THREE.PointLight(0xff5a1f, 18, 8); rim.position.set(-1.5, 1.6, -1.5); scene.add(rim);
  const grid = new THREE.GridHelper(8, 32, 0xff6a2a, 0x3a1a10); grid.material.transparent = true; grid.material.opacity = 0.35; scene.add(grid);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.9, 48), new THREE.MeshBasicMaterial({ color: 0xff5a1f, transparent: true, opacity: 0.12 })); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.002; scene.add(disc);
  ro = new ResizeObserver(resize);
}
function resize() { if (!renderer || !activeBox) return; const w = activeBox.clientWidth, h = activeBox.clientHeight || w; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }

function load() {
  if (loading) return loading;
  loading = new Promise((ok, ko) => {
    new GLTFLoader().load(new URL("3d/combattant.glb?v=26", location.href).href, g => {
      const model = g.scene;
      const box = new THREE.Box3().setFromObject(model), h = box.max.y - box.min.y || 1;
      model.scale.setScalar(1.8 / h); box.setFromObject(model); model.position.y -= box.min.y; model.position.x -= (box.min.x + box.max.x) / 2; model.position.z -= (box.min.z + box.max.z) / 2;
      model.traverse(o => { if (o.isMesh) { o.frustumCulled = false; if (o.material) { o.material.emissive = new THREE.Color(0xff4a1a); o.material.emissiveIntensity = 0.18; } } });
      scene.add(model); mixer = new THREE.AnimationMixer(model); mixer.timeScale = speed;
      g.animations.forEach(a => {
        // le boxeur reste sur place : on garde la hauteur des hanches, on retire le déplacement au sol
        a.tracks.forEach(t => { if (/Hips\.position$/.test(t.name)) { const v = t.values; for (let i = 0; i < v.length; i += 3) { v[i] = 0; v[i + 2] = 0; } } });
        clips[a.name] = a;
      });
      ok();
    }, p => { if (p.total && activeBox) { const s = activeBox.querySelector(".v3-st"); if (s) s.textContent = `Chargement du boxeur… ${Math.round(100 * p.loaded / p.total)} %`; } }, e => ko(e));
  });
  return loading;
}
function play(spec) {
  // "Nom" ou "Nom@début-fin" (en secondes) pour ne jouer qu'une partie du mouvement
  const [name, range] = String(spec).split("@"); let clip = clips[name]; if (!clip || !mixer) return;
  if (range) { const [t0, t1] = range.split("-").map(Number); const key = spec; if (!clips[key]) clips[key] = THREE.AnimationUtils.subclip(clip, key, Math.round(t0 * 30), Math.round(t1 * 30), 30); clip = clips[key]; }
  const act = mixer.clipAction(clip); act.reset(); act.setLoop(THREE.LoopRepeat);
  if (current && current !== act) act.crossFadeFrom(current, 0.25, false);
  act.play(); current = act;
}
function loop() { if (activeBox && !activeBox.isConnected) { stop(); return; } raf = requestAnimationFrame(loop); const dt = Math.min(0.05, clock.getDelta()); if (mixer) mixer.update(dt); controls.update(); renderer.render(scene, camera); }

// Fiche au repos : affiche + bouton
function poster(box) {
  box.innerHTML = `<img src="${POSTER}" alt="" style="width:100%;height:100%;object-fit:cover;display:block;opacity:.85"><div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center"><span class="btn" style="pointer-events:none">▶ Voir le mouvement</span></div>`;
}
function stop() {
  if (!activeBox) return; cancelAnimationFrame(raf); if (ro) ro.unobserve(activeBox);
  poster(activeBox); activeBox.dataset.on = ""; activeBox = null;
}
async function open(box, clip) {
  if (activeBox === box) return;
  stop(); if (!renderer) setup();
  activeBox = box; box.dataset.on = "1";
  box.innerHTML = `<p class="v3-st small" style="position:absolute;left:0;right:0;top:44%;text-align:center;margin:0;z-index:1">Chargement du boxeur…</p><button class="ghost small v3-sp" style="position:absolute;right:8px;top:8px;z-index:2">${speed < 1 ? "Vitesse réelle" : "Ralenti"}</button><span class="note" style="position:absolute;left:8px;bottom:6px;z-index:2">Glisse pour tourner autour</span>`;
  box.prepend(renderer.domElement);
  box.querySelector(".v3-sp").onclick = e => { e.stopPropagation(); speed = speed < 1 ? 1 : 0.45; e.target.textContent = speed < 1 ? "Vitesse réelle" : "Ralenti"; if (mixer) mixer.timeScale = speed; };
  ro.observe(box); resize(); clock.getDelta(); cancelAnimationFrame(raf); loop();
  try { await load(); const s = box.querySelector(".v3-st"); if (s) s.remove(); play(clip); }
  catch (e) { const s = box.querySelector(".v3-st"); if (s) s.textContent = "La 3D n'a pas pu se charger sur cet appareil."; }
}
// Une fiche qui sort de l'écran libère le moteur
const io = new IntersectionObserver(es => es.forEach(en => { if (!en.isIntersecting && en.target === activeBox) stop(); }), { threshold: 0.05 });
function attach(root) {
  (root || document).querySelectorAll("[data-v3]").forEach(box => { if (box.dataset.ready) return; box.dataset.ready = "1"; poster(box); io.observe(box); box.addEventListener("click", () => open(box, box.dataset.v3)); });
}
addEventListener("hashchange", stop);
window.STView3D = { attach, stop };
attach(document);
window.dispatchEvent(new Event("stview3d-ready"));
