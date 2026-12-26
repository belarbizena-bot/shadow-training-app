// Shadow Training : connexion, base de données, IA (via le serveur) et voix, sans Claude.
// Expose window.claude.use(nom) avec la même interface que celle utilisée par app.js.
{
const C = window.ST_CONFIG;
const sb = window.supabase.createClient(C.supabaseUrl, C.supabaseKey, { auth: { persistSession: true, detectSessionInUrl: true, flowType: "implicit" } });
window.ST_SB = sb;
const $ = id => document.getElementById(id);
let session = null, isStaff = false, readyResolve;
const ready = new Promise(r => readyResolve = r);

// ---------- Écran de connexion et d'invitation ----------
function showGate(step, msg) {
  const g = $("gate"); g.hidden = false;
  $("gate-mail").hidden = step !== "mail"; $("gate-sent").hidden = step !== "sent"; $("gate-invite").hidden = step !== "invite";
  $("gate-msg").textContent = msg || "";
}
async function afterLogin() {
  const uid = session.user.id;
  const [m, s] = await Promise.all([
    sb.from("app_members").select("user_id").eq("user_id", uid).maybeSingle(),
    sb.from("app_staff").select("user_id").eq("user_id", uid).maybeSingle()
  ]);
  isStaff = !!s.data;
  if (!m.data && !isStaff) { showGate("invite"); return; }
  $("gate").hidden = true; $("acct").hidden = false;
  readyResolve();
}
async function init() {
  const { data } = await sb.auth.getSession(); session = data.session;
  sb.auth.onAuthStateChange((_e, s) => { const was = !!session; session = s; if (s && !was) afterLogin(); });
  if (session) afterLogin(); else showGate("mail");
}
document.addEventListener("DOMContentLoaded", () => {
  $("gate-send").onclick = async () => {
    const email = $("gate-email").value.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { $("gate-msg").textContent = "Adresse e-mail invalide."; return; }
    $("gate-send").disabled = true;
    const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname } });
    $("gate-send").disabled = false;
    if (error) $("gate-msg").textContent = "Envoi impossible pour le moment. Réessaie dans quelques minutes.";
    else showGate("sent");
  };
  $("gate-verify").onclick = async () => {
    const email = $("gate-email").value.trim(), token = $("gate-otp").value.replace(/\s/g, "");
    if (!/^\d{6,10}$/.test(token)) { $("gate-msg").textContent = "Le code contient uniquement des chiffres."; return; }
    $("gate-verify").disabled = true;
    const { error } = await sb.auth.verifyOtp({ email, token, type: "email" });
    $("gate-verify").disabled = false;
    if (error) $("gate-msg").textContent = "Code incorrect ou expiré. Redemande un e-mail.";
  };
  $("gate-again").onclick = () => showGate("mail");
  $("gate-redeem").onclick = async () => {
    const code = $("gate-code").value.trim();
    if (code.length < 8) { $("gate-msg").textContent = "Code trop court."; return; }
    $("gate-redeem").disabled = true;
    const { data, error } = await sb.rpc("app_redeem_invite", { p_code: code });
    $("gate-redeem").disabled = false;
    if (error || !data) { $("gate-msg").textContent = "Code invalide ou expiré."; return; }
    afterLogin();
  };
  $("gate-out").onclick = $("acct-out").onclick = async () => { await sb.auth.signOut(); location.reload(); };
  init();
});

// ---------- Base de données (même interface que l'ancienne) ----------
const bus = new Set(); const notify = () => bus.forEach(f => f());
const snapDoc = (id, data) => ({ id, exists: data != null, data: () => (data == null ? undefined : Object.freeze({ ...data })) });
function parse(path) {
  const p = path.split("/");
  if (p[0] === "data" && p[1] === "users") return { kv: true, uid: p[2], id: p[3] };
  return { kv: false, coll: p[0], id: p[1] };
}
const db = {
  doc(path) {
    const t = parse(path);
    const get = async () => {
      if (t.kv) { const { data } = await sb.from("app_kv").select("data").eq("user_id", t.uid).eq("id", t.id).maybeSingle(); return snapDoc(t.id, data ? data.data : null); }
      const { data } = await sb.from("app_shared").select("data").eq("coll", t.coll).eq("id", t.id).maybeSingle(); return snapDoc(t.id, data ? data.data : null);
    };
    return {
      get,
      async set(obj) {
        const row = t.kv ? { user_id: t.uid, id: t.id, data: obj, updated_at: new Date().toISOString() } : { coll: t.coll, id: t.id, data: obj, updated_at: new Date().toISOString() };
        const { error } = await sb.from(t.kv ? "app_kv" : "app_shared").upsert(row); if (error) throw error; notify();
      },
      async delete() {
        const q = t.kv ? sb.from("app_kv").delete().eq("user_id", t.uid).eq("id", t.id) : sb.from("app_shared").delete().eq("coll", t.coll).eq("id", t.id);
        const { error } = await q; if (error) throw error; notify();
      },
      onSnapshot(cb, err) { let on = true; const run = () => get().then(s => on && cb(s)).catch(e => err && err(e)); run(); const iv = setInterval(run, 20000); bus.add(run); return () => { on = false; clearInterval(iv); bus.delete(run); }; }
    };
  },
  collection(path) {
    const t = parse(path);
    const get = async () => {
      const q = t.kv ? sb.from("app_kv").select("id,data").eq("user_id", t.uid) : sb.from("app_shared").select("id,data").eq("coll", t.coll);
      const { data, error } = await q; if (error) throw error;
      return { docs: (data || []).map(r => snapDoc(r.id, r.data)), metadata: { fromCache: false } };
    };
    return { get, onSnapshot(cb, err) { let on = true; const run = () => get().then(s => on && cb(s)).catch(e => err && err(e)); run(); const iv = setInterval(run, 20000); bus.add(run); return () => { on = false; clearInterval(iv); bus.delete(run); }; } };
  }
};

// ---------- Utilisateur ----------
const user = { id: async () => session.user.id, isOwner: async () => isStaff, canEdit: async () => isStaff, can: async () => true, me: async () => ({ id: session.user.id }) };

// ---------- IA : toujours via le serveur (la clé et les consignes n'y quittent jamais le serveur) ----------
const b64 = blob => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1]); r.onerror = ko; r.readAsDataURL(blob); });
function guessKind(text, imgs) {
  if (imgs) return "video";
  if (text.includes("[[T_CHECKIN]]")) return "checkin";
  if (text.includes("[[T_PLAN]]")) return "plan";
  if (text.includes("[[T_DOSSIER]]")) return "dossier";
  return "coach";
}
const ERR = { quota_atteint: "Tu as atteint ton quota du mois.", trop_rapide: "Trop de demandes d'un coup : attends une minute.", invitation_requise: "Accès réservé aux membres invités.", non_connecte: "Connecte-toi d'abord.", image_trop_lourde: "Images trop lourdes.", surcharge: "Le service IA est chargé, réessaie.", ia_erreur: "Le coach n'a pas pu répondre." };
async function callIA(input, opts = {}, expect) {
  const messages = typeof input === "string" ? [{ role: "user", content: input }] : input;
  const last = messages[messages.length - 1].content;
  const images = opts.images && opts.images.length ? await Promise.all(opts.images.slice(0, 6).map(b64)) : undefined;
  const { data, error } = await sb.functions.invoke(C.iaFunction, { body: { kind: guessKind(last, !!images), messages, images, expect } });
  if (error) {
    let code = "ia_erreur"; try { const j = await error.context.json(); code = j.error || code; } catch (e) { }
    throw { code: code === "quota_atteint" || code === "trop_rapide" ? "rate_limited" : code, message: ERR[code] || ERR.ia_erreur };
  }
  return data;
}
function parseJSON(t) { const s = String(t || "").replace(/```json|```/g, ""); const i = s.indexOf("{"), j = s.lastIndexOf("}"); return JSON.parse(s.slice(i, j + 1)); }
const sample = async (input, opts = {}) => { const d = await callIA(input, opts, "text"); if (opts.onText) opts.onText({ text: d.text }); return { text: d.text, sources: [], demo: !!d.demo }; };
sample.json = async (input, opts = {}) => parseJSON((await callIA(input, opts, "json")).text);
sample.limits = async () => ({ images: true, webSearch: false });

// ---------- Voix du navigateur ----------
const tts = { speak(text, o = {}) { return new Promise((ok, ko) => { try { const u = new SpeechSynthesisUtterance(text); u.lang = "fr-FR"; u.rate = o.rate || 1.1; u.onend = ok; u.onerror = ko; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { ko(e); } }); }, stop() { try { speechSynthesis.cancel(); } catch (e) { } }, onState() { } };

// ---------- Vidéos du coach (stockage Supabase) ----------
const assets = { async upload(file) { const ext = (file.name.split(".").pop() || "mp4").toLowerCase().replace(/[^a-z0-9]/g, ""); const path = `${session.user.id}/${Date.now()}.${ext}`; const { error } = await sb.storage.from("coach-videos").upload(path, file, { contentType: file.type }); if (error) throw error; const { data } = sb.storage.from("coach-videos").getPublicUrl(path); return { id: path, url: data.publicUrl }; } };

const NS = { db, user, sample, tts, assets: null };
window.claude = { use: async name => { await ready; if (name === "assets") return isStaff ? assets : null; return NS[name] ?? null; } };
}
