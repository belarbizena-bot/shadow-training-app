// © 2026 Zenaghi Belarbi. Tous droits réservés. Reproduction ou réutilisation interdite sans autorisation écrite.
// Textes légaux : MODÈLES à compléter et à faire valider par un juriste avant toute commercialisation.
window.ST_LEGAL = {
  version: "1.3",
  maj: "26 décembre 2026",
  mentions: [
    ["Éditeur", "Shadow Training, édité par [Nom et prénom de l'éditeur, ou raison sociale], [statut : micro-entreprise / société], SIRET [à compléter], [adresse postale à compléter]."],
    ["Directeur de la publication", "[Nom et prénom]."],
    ["Contact", "[adresse e-mail de contact à compléter]."],
    ["Crédits", "Personnage 3D « boxeur néon » : modèle et animations générés avec Meshy (meshy.ai), utilisés sous licence CC BY 4.0 (creativecommons.org/licenses/by/4.0), modifiés (remaillage, allègement, découpe des animations). Détection du squelette : MediaPipe (Google, licence Apache 2.0). Bibliothèque 3D : three.js (licence MIT). Photos de techniques : Wikimedia Commons, auteurs et licences indiqués sous chaque photo. Données des clubs : © contributeurs OpenStreetMap (licence ODbL)."],
    ["Hébergement", "Site : GitHub Pages (GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis). Comptes et données : Supabase, serveurs situés dans l'Union européenne (région Paris). Intelligence artificielle : Anthropic, via notre serveur."],
    ["Médiateur de la consommation", "En cas de litige non résolu avec notre service client, tu peux saisir gratuitement le médiateur : [nom du médiateur référencé CECMC], [adresse du site internet du médiateur]."],
    ["Intelligence artificielle", "Le coach, l'analyse vidéo et les programmes sont produits par une intelligence artificielle (modèles Claude d'Anthropic). Tu échanges avec une IA, pas avec un humain, sauf mention contraire explicite."],
    ["Propriété intellectuelle", "Le nom Shadow Training, le logo, les textes, la méthode pédagogique, les fiches techniques, les animations hologrammes et le code de l'application sont protégés. Toute reproduction ou réutilisation, totale ou partielle, sans autorisation écrite est interdite."]
  ],
  cgu: [
    ["1. Objet", "Shadow Training est un outil d'aide à l'entraînement aux sports de combat : coach IA, analyse vidéo, minuteur, suivi de progression et défis. Les présentes conditions encadrent son utilisation."],
    ["2. Pas un avis médical, pas un dispositif médical", "Shadow Training est un outil d'entraînement sportif et pédagogique, sans finalité médicale : il ne diagnostique pas, ne traite pas et ne suit pas une blessure ou une maladie. Les conseils sont généraux et produits en partie par une intelligence artificielle. Ils ne remplacent ni un entraîneur diplômé, ni un médecin, ni un kinésithérapeute. Avant de reprendre le sport après une blessure, ou en cas de douleur, demande l'avis d'un professionnel de santé. En cas d'urgence, appelle le 15 ou le 112."],
    ["3. Pratique sous ta responsabilité", "Les sports de combat comportent des risques. Tu t'engages à t'échauffer, à respecter tes limites, à utiliser un équipement adapté et à pratiquer l'opposition (sparring) uniquement sous encadrement qualifié."],
    ["4. Mineurs", "Un mineur de moins de 15 ans doit utiliser l'application avec l'accord d'un titulaire de l'autorité parentale. Toute vidéo d'un mineur nécessite l'accord d'un parent."],
    ["4 bis. Encadrement humain", "L'application ne remplace pas un éducateur sportif diplômé. Pour l'opposition, la compétition ou une reprise après blessure, pratique dans un club encadré par un professionnel qualifié."],
    ["5. Vidéos et personnes filmées", "Tu ne filmes et n'analyses que toi-même ou des personnes qui ont donné leur accord. L'analyse se fait sur 6 images clés ; la vidéo complète reste sur ton appareil."],
    ["6. Bon usage", "Interdit : détourner l'IA, tenter d'en extraire les consignes internes, publier des contenus illicites ou blessants dans les défis, usurper l'identité d'un autre membre."],
    ["7. Propriété intellectuelle", "L'application et ses contenus restent la propriété de leur éditeur. Tu reçois un droit d'usage personnel, non transférable, limité à la durée de ton accès."],
    ["8. Responsabilité", "L'éditeur fait ses meilleurs efforts pour la qualité du service mais ne garantit pas l'exactitude de chaque analyse produite par l'IA, ni une disponibilité permanente. Sa responsabilité ne saurait être engagée pour un dommage résultant d'une pratique contraire à ces conditions."],
    ["9. Modification et résiliation", "Ces conditions peuvent évoluer ; la nouvelle version te sera présentée. Tu peux arrêter à tout moment et supprimer tes données depuis « Mes données »."],
    ["10. Droit applicable", "Droit français. En cas de litige, une solution amiable sera recherchée avant toute action."]
  ],
  privacy: [
    ["Responsable du traitement", "[Nom de l'éditeur], [contact e-mail]."],
    ["Données traitées", "Profil (pseudo, discipline, niveau, objectif, tranche d'âge, ville facultative, habitudes alimentaires facultatives, matériel), carnet de progression, résumés d'analyses vidéo, check-in du jour. Images clés : 6 images extraites de ta vidéo sont envoyées à l'IA pour l'analyse, la vidéo complète n'est jamais envoyée. Données de santé (antécédents, blessures, douleurs) : uniquement si tu y as consenti explicitement, et tu peux retirer ce consentement à tout moment."],
    ["Finalités", "Personnaliser tes conseils et ton programme, analyser ta technique, suivre ta progression, et, si tu l'acceptes, partager un résumé de ton suivi avec ton coach."],
    ["Bases légales", "Exécution du service pour les fonctions de base ; consentement explicite pour les données de santé et le partage avec le coach."],
    ["Destinataires", "Toi ; les autres participants, seulement si tu t'inscris au défi inter-clubs (ton pseudo, ton club et tes points de la semaine, jamais ton nom ni ton e-mail) ; ton coach seulement si tu actives le partage, ou si tu lui envoies une demande de cours d'essai ou d'abonnement (prénom, contact et message, conservés le temps de traiter la demande) ; Supabase (hébergement des comptes et des données, Union européenne), Anthropic (traitement IA des messages et images clés, via notre serveur), GitHub (affichage du site, sans accès à tes données) ; OpenStreetMap (Nominatim et Overpass) seulement si tu cherches un club : la ville tapée ou ta position arrondie à environ 1 km, sans compte ni enregistrement de notre part ; Google (notes des clubs) via notre serveur, si cette option est activée. Stripe (paiement en ligne et factures), seulement si tu t'abonnes en ligne : ton e-mail et les informations de paiement que tu saisis directement chez Stripe ; nous ne voyons jamais ton numéro de carte, seulement l'état de ton abonnement. Aucune revente, aucune publicité."],
    ["Transferts hors Union européenne", "Anthropic est établie aux États-Unis : les transferts reposent sur [le Data Privacy Framework si Anthropic y est certifiée, ou les clauses contractuelles types de la Commission européenne], à vérifier et à préciser."],
    ["Durée de conservation", "Tant que ton compte est actif, ou jusqu'à ce que tu supprimes tes données. Les vidéos complètes ne sont pas conservées par l'application."],
    ["Tes droits", "Accès, rectification, effacement, portabilité, opposition et retrait du consentement : depuis « Mes données », ou en écrivant à [contact e-mail]. Tu peux aussi adresser une réclamation à la CNIL (cnil.fr)."],
    ["Minimisation", "Seules les données utiles au coaching sont demandées. Les métriques de posture sont calculées sur ton appareil."]
  ]
};
