# Mokka-Game — Gameplay / événements v01

## Installation
Référence exacte : `dev` commit `957e05640bc2a7724025a57a02d153858e874941` (ZIP officiel GitHub téléchargé). Les 12 scripts et fichiers HTML/CSS de ce ZIP correspondent aux empreintes de l'ancien rapport renderer après suppression des blancs finaux. Les empreintes des fichiers bruts sont fournies dans GAMEPLAY-REFERENCE-v01.sha256.

1. Sauvegarder la branche de travail. Ne pas écraser de conflits Git ni des modifications locales de Morgane ou Victorio. Créer une branche d'intégration locale propre issue du `dev` de référence.
2. Extraire les images runtime optimisées (ou le pack Images-Optimisees-v01 complet), puis Engine-Assets-v01. Conserver les assets historiques non remplacés, notamment `assets/cover.jpg`. Le pack audio v03 est facultatif à cette étape : sa lecture n'est pas encore implémentée.
3. Le pack Engine-Renderer-v01 peut être extrait avant ce pack. Extraire **ce pack en dernier**, à la racine du jeu, au niveau de `index.html`. Il contient le renderer v01 enrichi des nouveaux raccords et remplace cinq fichiers : `game.js`, `combat.js`, `enemy-ai.js`, `ui.js`, `renderer.js`. Ne pas réextraire Renderer-v01 par-dessus. `assets.js`, `audio.js`, `config.js`, `entities.js`, `input.js`, `style.css` et `index.html` restent inchangés.
4. Exécuter depuis la racine :
   ```bash
   node --check game.js
   node integration/assets-loader-source/test-loader.cjs .
   node integration/test-renderer.cjs .
   node integration/test-gameplay-feedback.cjs .
   # Facultatif : chemin vers une copie non modifiée de dev
   node integration/test-gameplay-parity.cjs . ../Mokka-Game-dev-original
   ```
5. Ouvrir `index.html` dans un navigateur moderne, tester hors ligne, vérifier les transitions, la pause pendant des animations, le checkpoint, le boss et la présentation. Commit conseillé : `feat: connect gameplay feedback and scene preloading`.

## Architecture et contrats
- `showLevelIntro(index)` met le jeu en transition, sauvegarde la progression comme avant, lance `prepareLevel(index)` sans bloquer la boucle. `requestLevelStart(index)` attend cette même préparation, puis appelle `startLevel` (initialisation synchrone). Un clic répété partage la même promise. La génération du chargeur empêche les vieux assets de polluer le cache ; une seconde génération dans le jeu empêche un ancien clic de démarrer la mauvaise scène. Le bouton Menu reste utilisable pendant l'attente. Un rapport `stale` ne lance jamais une scène. Les ressources absentes ne bloquent pas le jeu : fallback historique du renderer. Le délai maximum de chaque image est géré par assets.js ; pas de nouveau délai artificiel.
- `menu()` prépare le cache menu ; cinématiques intro/ending/dedication préparent la scène correspondante. Une intro de niveau et un changement d'écran invalident la requête précédente. Pause et écran de défaite conservent le cache du niveau pour permettre la reprise et le checkpoint sans rechargement. Le renderer ne touche pas aux ressources sur un écran inactif. La pause fige désormais aussi `gameTime`, `levelElapsed`, les effets et les phases, dès l'image où P est pressée.
- `emitGameEvent(type, data, fallback)` est le point commun du feedback ponctuel. `actorEvent` copie seulement l'identifiant et les coordonnées. L'information visuelle est gardée dans `feedbackEffects` (96 éléments maximum, vie finie, secondes de simulation), jamais dans les données de collision ou de dégâts. Le renderer lit cette liste sans y écrire. `clearFeedback()` au démarrage d'une scène et au respawn. Aucun nouvel intervalle ni boucle de rendu. `sourceId` est ajouté aux projectiles dès leur création, sans modifier vitesse, dégâts ou hitbox.
- Animations ponctuelles : impact énergétique et électrique, poussière à la réception d'un vrai saut ; soin associé au ramassage ou à l'objet consommé ; bouclier touché/brisé au moment exact de l'impact du joueur. Les images déjà chargées sont utilisées sans relancer leur chargement. La charge du portail se déclenche à la mort du dernier ennemi : rendu bref pour niveaux 1–3 selon les images disponibles, pas de délai ni de nouvelle condition de progression. Niveau 4 conserve sa texture active. Les particules historiques restent un secours. Les dimensions des effets sont des choix de rendu, à valider visuellement.
- Les règles, dégâts, IA, positions, animations historiques, progression dans les cinq niveaux, sauvegarde, HUD en cœurs et récupération par valise sont conservés. Le boss n'apparaît qu'au niveau final. Pas de nouvelle attaque ni de changement de collision.

## Contrat pour le prochain audio.js
Une future fonction classique `playGameEvent(event)` doit être **synchrone** au point d'appel et retourner `true` si elle accepte la demande de lecture locale (elle peut déclencher une lecture asynchrone en interne) ou `false` si elle ne la traite pas. Le moteur utilise ensuite le bip historique lorsque `fallback` existe. Aucun fichier audio n'est chargé par le nouveau gameplay. Pas de voix ajoutée. Le fichier audio.js historique reste utilisable.

| Types d'événement | Données supplémentaires / correspondance audio v03 |
|---|---|
| `hero.shot`, `hero.melee`, `hero.special`, `hero.hurt`, `hero.death`, `hero.guard`, `hero.jump`, `hero.double-jump`, `hero.land` | `id` alex/coline ; `heroes.<id>.<action>` |
| `enemy.windup`, `enemy.attack`, `enemy.hurt`, `enemy.death` | `id` ennemi ; `enemies.<id>.<action>` ; une seule attaque même pour les trois projectiles printer |
| `boss.intro`, `boss.windup`, `boss.hurt`, `boss.death`, `boss.shield-hit`, `boss.shield-break`, `boss.phase-change`, `boss.stunned` | `boss.<action>` ; `phase` éventuelle |
| `boss.attack` | `attack` = libellé original de l'annonce, associer aux six clés du manifeste : royal-paw/red-pointer-laser/claw-combo/notification-rain/paw-pocalypse/orbital-bowl |
| `world.health-kit`, `world.checkpoint`, `world.portal-charge`, `world.portal-enter`, `world.level-complete`, `world.hazard-warning`, `world.hazard-active`, `world.platform-move` | clés world ; dangers et plateformes sonorisés seulement quand visibles |
| `common.projectile-impact`, `common.hit-blocked` | clés common |
| `ui.move`, `ui.select`, `ui.error`, `ui.pause`, `ui.resume`, `ui.victory`, `ui.defeat` | clés ui ; dialogue et sons des menus/cinématiques à finir dans le lot UI |

Le futur audio devra régler les voix simultanées, le volume, la suspension/reprise, la bascule de piste, l'activation par le geste utilisateur, la robustesse au fichier manquant, et ne jamais jouer un son périmé après une transition. Les événements de tir ennemis sont émis à la libération de l'attaque ; les bips historiques de projectile hostile ne sont joués que tant que `playGameEvent` n'existe pas. Les chaînes de puissance et textes restent les originaux. Les API `playMusic`, `stopMusic`, `suspendAudio`, `resumeAudio` restent les mêmes.

## Tests et limites
Voir `GAMEPLAY-TESTS-v01.txt`. Les tests comparent 23 scénarios de simulation à la vraie branche dev (mêmes entités et états, à l'exclusion de sourceId ajouté, et sans la nouvelle liste purement visuelle). Les tests de transition exécutent les scripts classiques réels dans un VM Node avec Image/Canvas/DOM/audio simulés ; les images sont contrôlées indépendamment. Cela ne remplace pas un test manuel navigateur : Chromium local est absent malgré le script lanceur ; aucune mesure réelle de FPS, de mémoire GPU, de rendu visuel ou d'écoute de l'audio n'est revendiquée. Le prochain lot doit raccorder audio.js v03, puis l'UI HTML/CSS, avant la QA complète.
