// © 2026 Zenaghi Belarbi. Tous droits réservés. Reproduction ou réutilisation interdite sans autorisation écrite.
// Shadow Training : série de jours (streak), XP et niveaux. Gardé sur ce téléphone, aucun envoi.
(() => {
  const $ = id => document.getElementById(id);
  const KEY = "st_xp";
  const PTS = { round: 10, live: 15, renfo: 30, etape: 20, checkin: 5, pompes: 1, squats: 0.5, commando: 100, cours: 50 };
  const LV = [[0, "Novice"], [200, "Apprenti"], [500, "Combattant"], [1000, "Confirmé"], [2000, "Aguerri"], [3500, "Élite"], [5500, "Champion"], [8000, "Légende"]];
  const st = (() => { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { return {}; } })();
  st.xp = st.xp || 0; st.days = st.days || [];
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { } };
  const day = d => { const x = d || new Date(); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
  function streak() {
    const set = new Set(st.days); let n = 0; const d = new Date();
    if (!set.has(day(d))) d.setDate(d.getDate() - 1); // la série tient jusqu'à ce soir minuit
    while (set.has(day(d))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function level() {
    let i = 0; while (i + 1 < LV.length && st.xp >= LV[i + 1][0]) i++;
    const next = LV[i + 1]; return { n: i + 1, name: LV[i][1], next: next ? next[0] : null, base: LV[i][0] };
  }
  function render() {
    const el = $("xp-card"); if (!el) return;
    const s = streak(), L = level(), today = st.days.includes(day());
    const pct = L.next ? Math.min(100, Math.round(100 * (st.xp - L.base) / (L.next - L.base))) : 100;
    el.innerHTML = `<div class="xp-s"><span class="xp-fire${today ? " on" : ""}">🔥</span><div><b>${s} jour${s > 1 ? "s" : ""}</b><span>${today ? "Série validée aujourd'hui" : s ? "Entraîne-toi aujourd'hui pour garder ta série" : "Lance ta série aujourd'hui"}</span></div></div>
      <div class="xp-l"><div class="xp-row"><b>Niveau ${L.n} · ${L.name}</b><span>${Math.round(st.xp)} XP</span></div><div class="xp-bar"><i style="width:${pct}%"></i></div><span class="xp-next">${L.next ? `${Math.round(L.next - st.xp)} XP avant ${LV[L.n][1]}` : "Niveau maximum atteint 🏆"}</span></div><button type="button" class="small xp-sh" id="xp-share" aria-label="Partager ma progression">📸 Partager</button>`;
  }
  function toast(t) { let e = $("dc-toast"); if (!e) { e = document.createElement("div"); e.id = "dc-toast"; document.body.appendChild(e); } e.textContent = t; e.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("on"), 2600); }
  const onPts = e => {
    const d = e.detail || {}, p = (PTS[d.kind] || 0) * Math.max(1, Math.min(+d.n || 1, 500));
    if (!p) return;
    const before = level().n, s0 = streak();
    st.xp += p; if (!st.days.includes(day())) { st.days.push(day()); st.days = st.days.slice(-400); }
    save(); render();
    const L = level(), s1 = streak();
    if (L.n > before) setTimeout(() => toast(`⬆️ Niveau ${L.n} : ${L.name} !`), 2700);
    else if (s1 > s0 && s1 > 1) setTimeout(() => toast(`🔥 Série de ${s1} jours !`), 2700);
  };
  addEventListener("st-points", onPts); addEventListener("st-xp", onPts);
  addEventListener("hashchange", () => { if (!location.hash || location.hash === "#accueil") render(); });
  window.STXp = { render, streak, level: () => level() };
  render();
})();
