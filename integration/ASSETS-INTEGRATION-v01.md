# Mokka-Game — Gestionnaire de ressources v01

Référence : branche dev du dépôt https://github.com/Alreix/Mokka-Game/blob/dev/assets.js (consultée avec game.js, config.js, renderer.js et index.html le 21 décembre 2026), manifestes graphiques optimisés v01 (référence 957e05640bc2a7724025a57a02d153858e874941).

## Installation
1. Garder une sauvegarde de la branche actuelle et résoudre les conflits existants.
2. Extraire le pack Images-Runtime-v01 dans la racine du jeu, puis ce ZIP de code. Le fichier assets.js remplace uniquement l'ancien assets.js ; integration/ apporte la documentation et les sources de génération. L'original cover.jpg du dépôt doit rester en place. Ne pas supprimer le dossier assets existant.
3. Ne rien changer à index.html pour cette étape : les scripts classiques chargent config.js avant assets.js. Les données utiles des manifestes sont intégrées au fichier (pas de requête fetch, pas de serveur ni de dépendance). Les ressources modulaires optionnelles restent référencées par chemin mais ne sont pas préchargées.
4. Tester sur une branche locale, sans merge ni push automatique.

## Interfaces existantes conservées
HERO_ANIMATIONS, ENEMY_ANIMATIONS, ENEMY_IDS, ANIMATION_MANIFEST, spriteSheets (105 entrées), backgrounds (tableau à cinq indices), loadImage(path), isImageReady(image), drawSpriteFrame(context,characterId,animationState,elapsedTime,positionX,positionY,width,height,direction).
game.js exploite directement les métadonnées frameCount / framesPerSecond pour les durées du boss ; elles restent synchrones, même avant le chargement. Les FPS suivent exactement l'ancien moteur, notamment moka/run=12 pour compatibilité historique alors que l'ancien manifeste d'export note 8. Moka petit n'est pas préchargé ni ajouté au gameplay.
Le dessin utilise naturalWidth/frameCount ; le contexte garde dimensions destination, miroir et arrêt dernière frame de mort. Lissage désactivé dans save/restore. Fallback idle puis retour false pour les anciennes formes procédurales.
L'ancien renderer cherche encore assets/levels/1.png à 4.png (non fournis par notre pack) et utilise sa forme de secours ; il n'est pas correct de substituer une couche du monde étirée sur tout l'écran. Les 20 couches sont chargées, mais leur affichage attend le nouveau renderer. Le 5.png est disponible, à exploiter dans renderBossBattle.

## Nouveaux contrats publics
Tous les indices de niveau sont **0 à 4**, comme startLevel(index).
| API | Rôle |
|---|---|
| MOKKA_ASSETS.prepareLevel(index) | Précharge scène, retourne Promise de rapport {scope, stale, requested, ready, errors, cancelled}. Enclenche la libération de l'ancienne scène. Appels répétés même scène partagent la promesse. Ne rejette pas en cas d'image absente. |
| MOKKA_ASSETS.prepareMenu() | Libère la scène et charge couverture d'origine, fond et boutons. |
| MOKKA_ASSETS.prepareCinematic(kind) | Dédié à intro/ending ou dedication ; bascule du cache. |
| MOKKA_ASSETS.releaseLevel() | Libère références et annule les chargements en attente. |
| MOKKA_ASSETS.getLevelInfo(index) | Métadonnées monde, couches, arène, boîtes et panneaux. |
| MOKKA_ASSETS.getLevelLayers(index) | 5 couches, image, width/height, worldY, parallaxX, order et foreground. |
| MOKKA_ASSETS.getBattleBackground() | Image 960×540, niveau 5. |
| MOKKA_ASSETS.getPickup() | Image valise de soin, n'affecte ni la santé ni le HUD. |
| MOKKA_ASSETS.getPowerEffect(hero,phase) | Métadonnées d'animation et ancrage + image. |
| MOKKA_ASSETS.getEnemyEffect(id) | Métadonnées VFX ennemi + image. |
| MOKKA_ASSETS.getBossEffect(id) | Métadonnées VFX boss + image. |
| MOKKA_ASSETS.getAnimationFrame(spec,elapsedTime,loop?) | Rectangle source {image, frameIndex, sx, sy, sw, sh} ou null, sans décision gameplay. Time en secondes. |
| MOKKA_ASSETS.getUITexture(id) | Texture, dimensions, marges de découpe et image. |
| MOKKA_ASSETS.listLevelAssets(index,category?) | Métadonnées plateformes, dangers, portails, etc.; inclut options modulaires non préchargées. |
| MOKKA_ASSETS.getImage(path), getReadyImage(path) | Image partagée; prête ou null pour getReadyImage. Anciens chemins des matériaux convertis résolus automatiquement. |
| MOKKA_ASSETS.preloadImage(path), retryImage(path) | Chargement volontaire / nouvelle tentative explicite. |
| MOKKA_ASSETS.metadata(path), stats() | Dimensions, mémoire RGBA estimée, états et erreurs, budget souple 128 Mio hors mémoire navigateur/GPU. |

## Raccords futurs (à réaliser dans les fichiers concernés)
- game.js / ui.js : en entrant dans l'introduction d'un niveau, appeler prepareLevel(index) une fois, conserver le rapport puis démarrer le niveau après que la promesse a fini si nécessaire. Vérifier stale/erreurs et garder le fallback. Ne pas attendre dans la boucle requestAnimationFrame. Basculer mode vers l'écran de transition AVANT de commencer le chargement (le synchroniseur historique n'agit qu'en play/battle/defeat-animation). Quand un menu ou une cinématique est affiché, appeler prepareMenu/prepareCinematic une fois, et dans le futur renderer ne plus dessiner la scène inactive en dessous : sinon le rendu historique peut redemander les sprites libérés. Le mode pause doit conserver la scène en cache.
- renderer.js : dessiner couches 0..3 dans les coordonnées écran avec parallaxX et worldY, puis objets et entités en caméra monde, puis foreground ; conserver collisions et zones dynamiques. Pour les VFX utiliser getAnimationFrame + ancrages des métadonnées ; ne pas changer les hitboxes, la durée de combat ou les zones de danger. Installer le fond du boss et les textures UI par getUITexture (neuf zones pour cadres). Les textes et les cœurs HUD demeurent gérés par le moteur.
- audio.js : chargement et lecture audio seront gérés séparément ; le gestionnaire d'images n'introduit ni voix ni son ni changement de musique.
- config.js : les héros et enemyOrder réels sont lus dans config.js ; pas besoin de dupliquer la composition des niveaux dans assets.js. Les valeurs de secours permettent un usage autonome de test.
- index.html : aucun changement nécessaire pour ce lot ; plus tard, ne pas charger inutilement les gros manifestes JS en doublon, puisque assets.js intègre déjà les données.
- Modèles de cache : 6 requêtes simultanées, délai 15 secondes, pas de retry automatique à chaque frame, annulation des ressources sorties de scène, cache par chemin. 128 Mio est une limite souple (groupe actif protégé). Libérer une référence ne garantit pas la libération immédiate de la RAM par le navigateur.

## Maintenance
Le code lisible est également conservé sous integration/assets-loader-source/loader-body.js. Pour mettre à jour le catalogue après modification des exports, actualiser les manifestes, puis lancer depuis la racine :
```bash
python integration/assets-loader-source/rebuild-assets-loader.py --root .
node --check assets.js
```
Le script Python ne sert qu'à la génération, aucun Python requis pour jouer. Vérifier les 105 contrats historiques de frames/FPS avant tout changement et adapter le manifeste moteur si nécessaire. Ne pas éditer à la main la grande ligne générée.

## Vérification
Les tests Node avec un Image simulé utilisent les dimensions relevées sur les 641 fichiers image réels (Pillow verify), et vérifient les cinq scènes, les chemins, la queue, les transitions concurrentes, la libération des ressources, les frames de mort, le miroir et imageSmoothingEnabled=false. Le test Chrome local n'a pas pu démarrer : le binaire du navigateur manquait dans l'environnement. Les tests ne constituent pas une exécution réelle du jeu, ni une mesure de RAM/FPS. Voir ASSETS-TESTS-v01.txt. Une vérification hors ligne dans le vrai navigateur après le raccord renderer/game/ui est indispensable.
