// Shadow Training : combattant 3D (modèle Meshy, squelette Mixamo) dans une fenêtre unique, chargée seulement à la demande.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const $ = id => document.getElementById(id);
let renderer, scene, camera, controls, mixer, clips = {}, model, current, clock = new THREE.Clock(), raf = 0, loading = null, speed = 0.4;

function ui() {
  if ($("v3d")) return;
  document.body.insertAdjacentHTML("beforeend", `<div id="v3d" class="breath" hidden style="background:#07070a;padding:0;justify-content:flex-start;gap:0">
    <div style="display:flex;align-items:center;gap:8px;width:100%;max-width:760px;padding:12px 14px"><b id="v3d-t" style="flex:1;font-size:18px;text-align:left"></b><button class="ghost small" id="v3d-sp">Vitesse réelle</button><button class="btn small" id="v3d-x" aria-label="Fermer">✕</button></div>
    <div id="v3d-box" style="position:relative;flex:1;width:100%;max-width:760px;min-height:0"><canvas id="v3d-c" style="width:100%;height:100%;display:block;touch-action:none"></canvas><p id="v3d-st" class="small" style="position:absolute;left:0;right:0;top:45%;text-align:center"></p></div>
    <p class="note" style="padding:8px 14px 16px;max-width:760px">Glisse pour tourner autour du combattant · pince pour zoomer · ralenti par défaut</p></div>`);
  $("v3d-x").onclick = close;
  $("v3d-sp").onclick = () => { speed = speed < 1 ? 1 : 0.4; $("v3d-sp").textContent = speed < 1 ? "Vitesse réelle" : "Ralenti"; if (mixer) mixer.timeScale = speed; };
  addEventListener("hashchange", close);
}

function setup() {
  const c = $("v3d-c");
  renderer = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  scene = new THREE.Scene(); scene.background = new THREE.Color(0x07070a); scene.fog = new THREE.Fog(0x07070a, 4, 9);
  camera = new THREE.PerspectiveCamera(35, 1, 0.05, 50); camera.position.set(2.2, 1.3, 3.2);
  controls = new OrbitControls(camera, c); controls.target.set(0, 0.9, 0); controls.enableDamping = true; controls.minDistance = 1.5; controls.maxDistance = 6; controls.maxPolarAngle = Math.PI * 0.55;
  scene.add(new THREE.HemisphereLight(0xffd2bd, 0x140806, 1.2));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(2, 3, 2); scene.add(key);
  const rim = new THREE.PointLight(0xff5a1f, 18, 8); rim.position.set(-1.5, 1.6, -1.5); scene.add(rim);
  const grid = new THREE.GridHelper(8, 32, 0xff6a2a, 0x3a1a10); grid.material.transparent = true; grid.material.opacity = 0.35; scene.add(grid);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.9, 48), new THREE.MeshBasicMaterial({ color: 0xff5a1f, transparent: true, opacity: 0.12 })); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.002; scene.add(disc);
  new ResizeObserver(resize).observe($("v3d-box")); resize();
}
function resize() { const b = $("v3d-box"); if (!renderer || !b) return; const w = b.clientWidth, h = Math.max(200, b.clientHeight); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }

function load() {
  if (loading) return loading;
  loading = new Promise((ok, ko) => {
    new GLTFLoader().load(new URL("3d/combattant.glb", location.href).href, g => {
      model = g.scene;
      // taille 1,80 m, pieds au sol, centré
      const box = new THREE.Box3().setFromObject(model), h = box.max.y - box.min.y || 1, s = 1.8 / h;
      model.scale.setScalar(s); box.setFromObject(model); model.position.y -= box.min.y; model.position.x -= (box.min.x + box.max.x) / 2; model.position.z -= (box.min.z + box.max.z) / 2;
      model.traverse(o => { if (o.isMesh) { o.frustumCulled = false; if (o.material) { o.material.emissive = new THREE.Color(0xff4a1a); o.material.emissiveIntensity = 0.18; } } });
      scene.add(model); mixer = new THREE.AnimationMixer(model); mixer.timeScale = speed;
      // le combattant reste sur place : on garde la hauteur des hanches, on retire le déplacement au sol
      g.animations.forEach(a => {
        a.tracks.forEach(t => { if (/Hips\.position$/.test(t.name)) { const v = t.values, x0 = v[0], z0 = v[2]; for (let i = 0; i < v.length; i += 3) { v[i] = x0; v[i + 2] = z0; } } });
        clips[a.name] = a;
      });
      ok();
    }, p => { if (p.total) $("v3d-st").textContent = `Chargement du combattant… ${Math.round(100 * p.loaded / p.total)} %`; }, e => ko(e));
  });
  return loading;
}

function play(name) {
  const clip = clips[name]; if (!clip || !mixer) return;
  const act = mixer.clipAction(clip); act.reset(); act.setLoop(THREE.LoopRepeat); act.clampWhenFinished = false;
  if (current && current !== act) act.crossFadeFrom(current, 0.3, false);
  act.play(); current = act;
}
function loop() { raf = requestAnimationFrame(loop); const dt = Math.min(0.05, clock.getDelta()); if (mixer) mixer.update(dt); controls.update(); renderer.render(scene, camera); }

async function open(clip, title) {
  ui(); $("v3d").hidden = false; $("v3d-t").textContent = title || ""; $("v3d-st").textContent = "Chargement du combattant…";
  try {
    if (!renderer) setup();
    resize(); cancelAnimationFrame(raf); clock.getDelta(); loop();
    await load(); $("v3d-st").textContent = ""; play(clip);
  } catch (e) { $("v3d-st").textContent = "La 3D n'a pas pu se charger sur cet appareil. L'animation hologramme reste disponible."; }
}
function close() { const v = $("v3d"); if (!v || v.hidden) return; v.hidden = true; cancelAnimationFrame(raf); }

window.STView3D = { open, close };
