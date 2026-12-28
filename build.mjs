// © 2026 Zenaghi Belarbi. Tous droits réservés.
// Construit la version publiée de l'appli dans dist/ :
// - code JavaScript et CSS compressés et rendus illisibles (noms internes raccourcis, commentaires retirés) ;
// - politique de sécurité (CSP) dans la page + fichier _headers pour Cloudflare Pages ;
// - numéro de version unique sur tous les fichiers (cache des téléphones vidé à chaque mise à jour).
// Utilisation : node build.mjs   (nécessite esbuild : npm install)
import { readFile, writeFile, mkdir, cp, rm, readdir, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const SRC = dirname(fileURLToPath(import.meta.url));
const OUT = join(SRC, "dist");
let esbuild;
try { esbuild = await import("esbuild"); }
catch { esbuild = await import("/opt/npm-tools/node_modules/esbuild/lib/main.js"); }
esbuild = esbuild.default || esbuild;

const BUILD = process.env.ST_VERSION || new Date().toISOString().replace(/\D/g, "").slice(0, 12);
const BANNER = "/*! © 2026 Zenaghi Belarbi. Tous droits réservés. Reproduction, copie ou réutilisation interdites sans autorisation écrite. */";
const SUPA = "rcsnbjxzamsdmohjmfpt.supabase.co";

const CLASSIC = ["config.js", "backend.js", "data.js", "legal.js", "anim.js", "clubs.js", "app.js", "offre.js", "debut.js", "defi.js", "xp.js", "pro.js", "partage.js", "reg.js", "sw.js"];
const MODULES = ["pose.js", "live.js", "viewer3d.js"];
const ASSETS = ["hero.jpg", "hero-ring.jpg", "icon-192.png", "icon-512.png", "manifest.json", "LICENSE", ".nojekyll", "3d", "mp"];

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });

// 1. JavaScript : compression + renommage des variables internes
for (const f of [...CLASSIC, ...MODULES]) {
  let code = await readFile(join(SRC, f), "utf8");
  if (f === "sw.js") code = code.replace(/const VER = "[^"]*"/, `const VER = "st-${BUILD}"`);
  const r = await esbuild.transform(code, {
    loader: "js", minify: true, target: "es2020", legalComments: "none", charset: "utf8",
    format: MODULES.includes(f) ? "esm" : undefined, banner: BANNER
  });
  await writeFile(join(OUT, f), r.code);
}

// 2. Fichiers statiques
for (const a of ASSETS) if (existsSync(join(SRC, a))) await cp(join(SRC, a), join(OUT, a), { recursive: true });

// 3. supabase-js hébergé avec l'appli si disponible (plus de dépendance à un CDN non figé)
let supaSrc = null;
const supaLocal = join(SRC, "node_modules/@supabase/supabase-js/dist/umd/supabase.js");
if (existsSync(supaLocal)) { await mkdir(join(OUT, "vendor"), { recursive: true }); await cp(supaLocal, join(OUT, "vendor/supabase.js")); supaSrc = "vendor/supabase.js"; }

// 4. Page principale
let html = await readFile(join(SRC, "index.html"), "utf8");
html = html.replace(/\?v=\d+/g, "?v=" + BUILD);
if (supaSrc) html = html.replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js@[^"]+/, supaSrc + "?v=" + BUILD);
html = html.replace(/<!--(?!\s*©)[\s\S]*?-->/g, "");
// CSS de la page compressé
html = await replaceAsync(html, /<style>([\s\S]*?)<\/style>/g, async (_, css) => "<style>" + (await esbuild.transform(css, { loader: "css", minify: true })).code.trim() + "</style>");
html = html.replace(/\n\s+/g, "\n");

// Empreintes des scripts en ligne autorisés (ici : la carte d'import de three.js)
const hashes = [...html.matchAll(/<script(?: type="importmap")?>([\s\S]*?)<\/script>/g)].map(m => `'sha256-${createHash("sha256").update(m[1]).digest("base64")}'`);

const CSP = [
  "default-src 'self'",
  `script-src 'self' ${hashes.join(" ")} https://cdn.jsdelivr.net https://challenges.cloudflare.com 'wasm-unsafe-eval'`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob: https://commons.wikimedia.org https://upload.wikimedia.org",
  "media-src 'self' blob:",
  `connect-src 'self' https://${SUPA} wss://${SUPA} https://cdn.jsdelivr.net https://nominatim.openstreetmap.org https://overpass-api.de https://challenges.cloudflare.com`,
  "worker-src 'self' blob:",
  "frame-src https://challenges.cloudflare.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "upgrade-insecure-requests"
].join("; ");
html = html.replace('<meta charset="utf-8">', `<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="${CSP}">\n<meta name="referrer" content="strict-origin-when-cross-origin">`);
await writeFile(join(OUT, "index.html"), html);

// 5. En-têtes HTTP pour Cloudflare Pages (ignorés par GitHub Pages)
await writeFile(join(OUT, "_headers"), `/*
  Content-Security-Policy: ${CSP}; frame-ancestors 'none'
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(self), microphone=(), geolocation=(self), payment=(), usb=(), interest-cohort=()
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  Cross-Origin-Opener-Policy: same-origin-allow-popups
/sw.js
  Cache-Control: no-cache
/index.html
  Cache-Control: no-cache
/mp/*
  Cache-Control: public, max-age=2592000, immutable
/3d/*
  Cache-Control: public, max-age=2592000, immutable
`);

// 6. Contrôle : aucun secret dans la version publiée
const bad = /sk_(live|test)_[0-9a-zA-Z]{10,}|whsec_[0-9a-zA-Z]{10,}|sk-ant-[0-9a-zA-Z_-]{10,}|service_role|xkeysib-|xsmtpsib-/;
for (const f of await walk(OUT)) if (/\.(js|html|json|mjs)$/.test(f) && bad.test(await readFile(f, "utf8"))) { console.error("SECRET DÉTECTÉ dans", f); process.exit(1); }
console.log("Version", BUILD, "construite dans dist/", supaSrc ? "(supabase-js inclus)" : "(supabase-js via CDN)");

async function walk(d) { const out = []; for (const e of await readdir(d)) { const p = join(d, e); (await stat(p)).isDirectory() ? out.push(...await walk(p)) : out.push(p); } return out; }
async function replaceAsync(str, re, fn) { const parts = []; let last = 0; for (const m of str.matchAll(re)) { parts.push(str.slice(last, m.index), await fn(...m)); last = m.index + m[0].length; } parts.push(str.slice(last)); return parts.join(""); }
