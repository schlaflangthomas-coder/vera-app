# Véra — votre assistant simple et gratuit (site + application)

Véra est un chat comme ChatGPT, pensé pour que **quelqu'un qui n'a jamais utilisé d'IA** s'en sorte seul :
- une courte **visite de bienvenue** au premier lancement (3 écrans) et un bouton **Aide** toujours visible ;
- des **suggestions à toucher** pour poser sa première question sans rien écrire ;
- sous chaque réponse : « Explique plus simplement », « Fais plus court », « Donne-moi un exemple » ;
- **dictée vocale**, **lecture à voix haute**, texte de 4 tailles, thèmes clair / sombre / contraste élevé ;
- une interface **futuriste animée** façon Jarvis : orbe central qui réagit (veille, analyse, réponse, écoute), grille et particules, séquence de démarrage, 4 apparences (Bleu futuriste, Or et rouge, Clair sans effets, Contraste élevé) ;
- une **météo en direct** (position de l'appareil ou ville au choix) dans le tableau de bord à droite, et dans la barre du haut sur téléphone ;
- une **voix** activable/désactivable (bouton « Voix » en haut) : Véra lit ses réponses phrase par phrase, avec choix de la voix, vitesse et timbre (réglage « Jarvis » : voix masculine grave) ; un mode **Mains libres** (vous parlez, Véra répond à voix haute puis vous réécoute) ;
- aucun compte ; les conversations restent sur l'appareil.

C'est à la fois un **site** et une **application installable** (PWA) : icône sur l'écran d'accueil, ouverture plein écran, interface disponible même sans réseau (les réponses, elles, demandent Internet).

## 1. Clé gratuite (2 minutes)
Créez un compte gratuit sur https://console.groq.com, puis *API Keys → Create API Key* (la clé commence par `gsk_`). Pas de carte bancaire. Limite gratuite : environ 1 000 messages par jour pour tout le site ; au-delà, Véra demande de réessayer, rien ne devient payant.

## 2. Mettre en ligne
### Choix A — Netlify Drop (le plus rapide)
1. https://app.netlify.com/drop → glissez le dossier **`public`**.
2. Ouvrez l'adresse obtenue. Au premier message, Véra demande une clé : collez la vôtre.
   Dans ce mode, chaque visiteur utilise sa propre clé gratuite (stockée seulement dans son navigateur).

### Choix B — Tout le monde sans rien faire (GitHub + Netlify)
1. GitHub : nouveau dépôt `bulle` → *uploading an existing file* → glissez **tout le contenu** du dossier → *Commit changes*.
2. Netlify : *Add new site → Import an existing project* → GitHub → `bulle` → *Deploy*.
3. *Site configuration → Environment variables* : `GROQ_API_KEY` = votre clé (cochez *secret*).
4. *Deploys → Trigger deploy → Deploy site*. Partagez le lien.

Options : `LLM_MODEL`, `LLM_BASE_URL` + `LLM_API_KEY` (tout service compatible OpenAI).

## 3. Installer l'application
- **Android / Chrome / Edge / ordinateur** : bouton **Réglages → Installer l'application** (ou l'icône d'installation dans la barre d'adresse).
- **iPhone / iPad (Safari)** : bouton Partager → **Sur l'écran d'accueil**.
(L'installation demande une adresse en `https://`, ce que fournit Netlify.)

## Contenu du dossier
- `public/` : le site (`index.html`, `styles.css`, `app.js`), l'application (`manifest.webmanifest`, `sw.js`, `icons/`).
- `public/icons/logo.svg` : le logo de Véra (bulle de discussion + petite bulle jaune) ; PNG 192, 512 et « maskable » fournis.
- `netlify/functions/chat.mjs` : relais serveur (choix B) : 10 messages/minute/visiteur, 30 messages et 16 000 caractères max par conversation.
- `tests/` : `npm test` (Node 18+).

## Vie privée
Les messages sont envoyés à Groq pour fabriquer la réponse. Prévenez vos visiteurs de ne pas y écrire d'informations sensibles.

## Aller plus loin : applications des magasins
Une publication sur Google Play / App Store est possible plus tard à partir de ce site (outils comme Capacitor ou PWABuilder), mais elle demande un compte développeur (payant) : l'installation ci-dessus suffit pour un usage courant.

## Météo et voix : à savoir
- **Météo** : fournie par Open-Meteo (gratuit, sans clé). La position n'est demandée qu'au clic sur « Activer la météo » ; elle est arrondie, enregistrée sur l'appareil seulement, et effaçable (Réglages → Oublier ma position). Le nom de la ville vient de BigDataCloud. Sans autorisation, on peut choisir une ville à la main.
- **Voix** : Véra utilise les voix intégrées à l'appareil. La vraie voix de Jarvis ne peut pas être reproduite ; le réglage « Jarvis » choisit la voix française masculine la plus grave disponible, avec un timbre grave. Meilleur rendu : **Microsoft Edge** (voix « Natural », par ex. Henri ou Paul), Safari/Apple (« Thomas »). Sur iPhone, la voix démarre après un premier toucher sur la page.
- La dictée et le mode mains libres demandent l'accès au micro (Chrome, Edge, Safari).
