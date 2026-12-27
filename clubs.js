// © 2026 Zenaghi Belarbi. Tous droits réservés. Reproduction ou réutilisation interdite sans autorisation écrite.
// Shadow Training : recherche de clubs réels autour de l'élève.
// Données : OpenStreetMap (Nominatim pour la ville, Overpass pour les clubs), gratuites et sans clé.
// Notes et avis : lien vers Google Maps pour chaque club ; notes affichées seulement si le serveur a une clé Google.
// Vie privée : la position n'est demandée que sur appui du bouton, arrondie à ~1 km, jamais enregistrée.
(() => {
  const SPORTS = {
    "Boxe anglaise": ["boxing"], "Kick-boxing": ["kickboxing"], "K1": ["kickboxing", "k1"], "Muay-thaï": ["muay_thai", "thai_boxing"],
    "MMA": ["mixed_martial_arts", "mma"], "Boxe française (savate)": ["savate", "french_boxing"], "Karaté": ["karate"], "Taekwondo": ["taekwondo"],
    "Judo": ["judo"], "Jiu-jitsu brésilien": ["brazilian_jiu-jitsu", "jiu-jitsu", "bjj"], "Lutte": ["wrestling"], "Grappling": ["grappling", "brazilian_jiu-jitsu"],
    "Sambo": ["sambo"], "Kung-fu / sanda": ["kung_fu", "wushu", "sanda"], "Krav-maga": ["krav_maga"], "Self-défense": ["self_defense", "krav_maga"]
  };
  const ALL = "boxing|kickboxing|k1|muay_thai|thai_boxing|mixed_martial_arts|mma|savate|french_boxing|karate|taekwondo|judo|jiu-jitsu|brazilian_jiu-jitsu|bjj|wrestling|grappling|sambo|kung_fu|wushu|sanda|krav_maga|self_defense|martial_arts|aikido|kendo|capoeira";
  const FR = { boxing: "Boxe", kickboxing: "Kick-boxing", k1: "K1", muay_thai: "Muay-thaï", thai_boxing: "Muay-thaï", mixed_martial_arts: "MMA", mma: "MMA", savate: "Savate", french_boxing: "Savate", karate: "Karaté", taekwondo: "Taekwondo", judo: "Judo", "jiu-jitsu": "Jiu-jitsu", "brazilian_jiu-jitsu": "JJB", bjj: "JJB", wrestling: "Lutte", grappling: "Grappling", sambo: "Sambo", kung_fu: "Kung-fu", wushu: "Wushu", mixed_martial_art: "MMA", krag_maga: "Krav-maga", kravmaga: "Krav-maga", kick_boxing: "Kick-boxing", thaiboxing: "Muay-thaï", sanda: "Sanda", krav_maga: "Krav-maga", self_defense: "Self-défense", martial_arts: "Arts martiaux", aikido: "Aïkido", kendo: "Kendo", capoeira: "Capoeira" };
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const km = (a, b, c, d) => { const R = 6371, r = x => x * Math.PI / 180; const h = Math.sin(r(c - a) / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(r(d - b) / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
  const round2 = x => Math.round(x * 100) / 100;

  function intent(q) {
    const t = q.toLowerCase();
    return /\b(club|clubs|salle|salles|dojo|dojos|gym|académie|academie|association)\b/.test(t) && /(pr[eè]s|proxim|proche|autour|coin|ville|avis|note|noté|not[ée]s|où|trouve|cherche|recommand|meilleur|conseill|(?:^|\s)(?:à|a|sur|vers)\s)/.test(t);
  }
  function cityFrom(q) {
    const m = q.match(/(?:^|\s)(?:à|a|sur|vers|près de|pres de|autour de|proche de|côté de|cote de)\s+(\d{5}|(?:[A-ZÀ-Ý][\p{L}'’-]+)(?:[\s-](?:de|du|la|le|les|en|sur|[A-ZÀ-Ý][\p{L}'’-]+))*)/u);
    return m ? m[1].trim() : "";
  }

  async function geocode(city) {
    const u = "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=fr&countrycodes=fr,be,ch,lu,mc&q=" + encodeURIComponent(city);
    const r = await fetch(u, { headers: { "Accept": "application/json" } });
    if (!r.ok) throw new Error("geo");
    const j = await r.json();
    if (!j[0]) return null;
    return { lat: round2(+j[0].lat), lon: round2(+j[0].lon), label: (j[0].display_name || city).split(",").slice(0, 2).join(",") };
  }
  async function overpass(lat, lon, radius) {
    const q = `[out:json][timeout:20];(nwr["sport"~"(^|;)(${ALL})(;|$)"](around:${radius},${lat},${lon});nwr["leisure"~"sports_centre|fitness_centre|sports_hall"]["name"~"box|judo|karat|kick|tha[iï]|jiu|lutte|dojo|fight|combat|taekwon|krav|savate|martia",i](around:${radius},${lat},${lon}););out center tags 80;`;
    const r = await fetch("https://overpass-api.de/api/interpreter", { method: "POST", body: "data=" + encodeURIComponent(q), headers: { "Content-Type": "application/x-www-form-urlencoded" } });
    if (!r.ok) throw new Error("overpass");
    return (await r.json()).elements || [];
  }
  function clean(els, lat, lon, disc) {
    const mine = SPORTS[disc] || [];
    const seen = new Set(), out = [];
    for (const e of els) {
      const t = e.tags || {}; const name = t.name || t["name:fr"]; if (!name) continue;
      const la = e.lat ?? e.center?.lat, lo = e.lon ?? e.center?.lon; if (la == null) continue;
      const key = name.toLowerCase().replace(/\W/g, ""); if (seen.has(key)) continue; seen.add(key);
      const sp = String(t.sport || "").split(";").map(s => s.trim()).filter(Boolean);
      const combat = sp.some(s => FR[s] || FR[s.replace(/s$/, "")]) || /box|judo|karat|\bmma\b|kick|tha[iï]|jiu|lutte|dojo|fight|combat|taekwon|krav|savate|martia|grappl|sambo|aïkido|aikido/i.test(name);
      if (!combat) continue;
      const addr = [[t["addr:housenumber"], t["addr:street"]].filter(Boolean).join(" "), t["addr:city"]].filter(Boolean).join(", ");
      const web = /^https?:\/\//.test(t.website || t["contact:website"] || "") ? (t.website || t["contact:website"]) : "";
      const tel = (t.phone || t["contact:phone"] || "").replace(/[^\d+ ]/g, "").trim();
      out.push({ name, sp, addr, web, tel, lat: la, lon: lo, d: km(lat, lon, la, lo), match: sp.some(s => mine.includes(s)) });
    }
    return out.sort((a, b) => (a.d - (a.match ? 8 : 0)) - (b.d - (b.match ? 8 : 0))).slice(0, 10);
  }

  function gmaps(c, where) { return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(c.name + " " + (c.addr || where || "")); }
  function route(c) { return `https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lon}`; }

  function card(list, where, disc, notes) {
    const tips = `<div class="cl-tips"><b>Pour bien choisir ton club</b><ul>
      <li>Demande une <b>séance d'essai gratuite</b> et des créneaux débutants.</li>
      <li>Vérifie que l'entraîneur est <b>diplômé</b> (BPJEPS, DEJEPS ou diplôme fédéral) et le club <b>affilié à une fédération</b> (licence et assurance).</li>
      <li>Regarde un cours : sparring contrôlé, protections obligatoires, tapis et matériel propres.</li>
      <li>Lis <b>plusieurs avis récents</b> plutôt que la seule note.</li>
      <li>Compare le tarif annuel, l'engagement et les horaires avec ton emploi du temps.</li></ul>
      <b>3 questions à poser :</b> « Combien de débutants par cours ? », « Quand commence le sparring ? », « Quel équipement acheter au début ? »</div>`;
    const items = list.map(c => `<li class="cl-it"><div class="cl-h"><b>${esc(c.name)}</b><span class="cl-d">${c.d < 1 ? "< 1" : c.d.toFixed(c.d < 10 ? 1 : 0)} km</span></div>
      <div class="cl-m">${(() => { const t = c.sp.map(s => FR[s.replace(/s$/, "")] || FR[s]).filter(Boolean).filter((v, i, a) => a.indexOf(v) === i); return esc(t.length ? t.join(" · ") : "Sports de combat"); })()}${c.addr ? " — " + esc(c.addr) : ""}</div>
      <div class="cl-a"><a href="${esc(gmaps(c, where))}" target="_blank" rel="noopener">⭐ Avis et notes</a><a href="${esc(route(c))}" target="_blank" rel="noopener">🧭 Itinéraire</a>${c.web ? `<a href="${esc(c.web)}" target="_blank" rel="noopener nofollow">🌐 Site</a>` : ""}${c.tel ? `<a href="tel:${esc(c.tel.replace(/\s/g, ""))}">📞 Appeler</a>` : ""}</div></li>`).join("");
    const g = notes && notes.length ? `<div class="cl-g"><b>Les mieux notés sur Google</b><ul>${notes.filter(p => p.rating).sort((a, b) => (b.rating * Math.log10(b.count + 1)) - (a.rating * Math.log10(a.count + 1))).slice(0, 5).map(p => `<li><a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.name)}</a> · ★ ${esc(p.rating.toFixed(1))} <span class="mute">(${esc(p.count)} avis)</span></li>`).join("")}</ul><div class="cl-src">Notes : Google Maps</div></div>` : "";
    const head = list.length ? `<p><b>${list.length} club${list.length > 1 ? "s" : ""} autour de ${esc(where)}</b>${disc ? ` (${esc(disc)} en premier)` : ""}. Touche « Avis et notes » pour voir les étoiles et les commentaires sur Google Maps.</p>`
      : `<p>Je n'ai trouvé aucun club répertorié autour de ${esc(where)}. <a href="https://www.google.com/maps/search/${encodeURIComponent("club " + (disc || "boxe") + " " + where)}" target="_blank" rel="noopener">Chercher sur Google Maps</a></p>`;
    return `<div class="clubs">${head}${g}${list.length ? `<ul class="cl-list">${items}</ul>` : ""}${tips}<div class="cl-src">Liste : © contributeurs OpenStreetMap. Vérifie horaires et tarifs auprès du club.</div></div>`;
  }

  function askCard(id, city) {
    return `<div class="clubs" id="${id}"><p><b>Je te trouve les clubs autour de toi.</b> Où cherches-tu ?</p>
      <form class="cl-form"><input name="ville" placeholder="Ville ou code postal" value="${esc(city)}" maxlength="60" autocomplete="address-level2"><button class="btn small" type="submit">Chercher</button></form>
      <button class="small cl-geo" type="button">📍 Me localiser</button>
      <p class="note">Ta position approximative (~1 km) sert seulement à la recherche sur OpenStreetMap. Rien n'est enregistré.</p></div>`;
  }

  // run({ q, disc, ville, onHtml, notesFn }) : affiche la carte, gère la recherche, renvoie un résumé texte
  async function search(where, coords, disc, notesFn) {
    let g = coords;
    if (!g) { g = await geocode(where); if (!g) return { html: `<div class="clubs"><p>Je ne trouve pas « ${esc(where)} ». Essaie avec le nom de la ville ou le code postal.</p></div>`, text: "Ville introuvable." }; where = g.label.split(",")[0]; }
    let els = await overpass(g.lat, g.lon, 15000);
    let list = clean(els, g.lat, g.lon, disc);
    if (list.length < 3) { els = await overpass(g.lat, g.lon, 35000); list = clean(els, g.lat, g.lon, disc); }
    let notes = [];
    if (notesFn) { try { notes = await notesFn(g.lat, g.lon, disc); } catch (e) { } }
    return { html: card(list, where, disc, notes), text: `Clubs trouvés autour de ${where} : ` + list.map(c => `${c.name} (${c.d.toFixed(1)} km)`).join(", ") };
  }

  window.STClubs = { intent, cityFrom, askCard, search };
})();
