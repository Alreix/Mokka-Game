# Mokka-Game — Audit et optimisation des images v01
21 décembre 2026 — Référence dev : 957e05640bc2a7724025a57a02d153858e874941, géométrie 960×540. Aucune modification du dépôt, du gameplay ou de l'audio.

## Résultat global
**641 images analysées et vérifiées**, 126 redimensionnées, 303 conversions de chemin (matériaux modulaires et fonds UI). Poids images : **164.83 → 112.73 Mio** (−31.6 %). Mémoire RGBA théorique de toutes les images : **660.96 → 454.42 Mio** (−31.2 %). Ce chiffre ne représente pas la RAM réelle du navigateur.

| Catégorie | Nombre | Avant disque (Mio) | Après disque (Mio) | Gain disque | Avant RGBA (Mio) | Après RGBA (Mio) |
|---|---:|---:|---:|---:|---:|---:|
| Effets communs | 13 | 0.53 | 0.48 | 9.1 % | 5.52 | 5.36 |
| Niveau 1 | 143 | 21.67 | 18.58 | 14.3 % | 75.80 | 75.80 |
| Niveau 2 | 161 | 33.52 | 28.66 | 14.5 % | 123.11 | 123.11 |
| Niveau 3 | 106 | 22.59 | 18.78 | 16.9 % | 73.53 | 73.53 |
| Niveau 4 | 28 | 7.48 | 6.52 | 12.8 % | 26.02 | 26.02 |
| Niveau 5 | 18 | 7.73 | 6.63 | 14.2 % | 20.37 | 20.37 |
| Sprites | 105 | 53.04 | 17.00 | 67.9 % | 269.24 | 68.08 |
| UI | 30 | 3.44 | 2.21 | 35.7 % | 17.17 | 15.37 |
| VFX boss | 16 | 6.53 | 5.77 | 11.5 % | 19.93 | 17.61 |
| VFX ennemis | 12 | 2.91 | 2.89 | 0.9 % | 10.60 | 10.60 |
| VFX pouvoirs | 9 | 5.40 | 5.21 | 3.5 % | 19.67 | 18.57 |
| **Total** | 641 | 164.83 | 112.73 | 31.6 % | 660.96 | 454.42 |
| Runtime + compatibilité | 337 | 98.81 | 60.50 | 38.8 % | 454.84 | 248.30 |
| Modulaire non préchargé | 304 | 66.02 | 52.23 | 20.9 % | 206.11 | 206.11 |

## Provenance vérifiée
- Les trois archives graphiques integration-v01 sur Drive ont des MD5 identiques aux copies locales. Le root v02 contient les mêmes 574 images (SHA-256 par entrée). Le dossier Drive integration-v02 est vide : le v02 local est utilisé pour ses manifestes, pas présenté comme une archive disponible.
- Les archives Drive pouvoirs, ennemis et boss ont les mêmes MD5 que les copies locales. Les archives niveau 4 et 5 ont aussi les mêmes MD5 local/Drive, déjà consolidées dans v01.
- UI : les quatre planches locales générées ne figuraient pas dans _production. Les 30 textures dérivées sont ajoutées au pack ; leurs quatre sources brutes sont sauvegardées séparément. Pas de nouveau code UI ni de prototype de jeu.
- Sources antérieures, planches brutes, copies de review et dossiers Drive d'origine laissés intacts. Couverture existante du dépôt non incluse et non modifiée. Audio et code hors périmètre.

## Méthode et contrôles
- PNG d'animation : conserver les 105 chemins historiques, ordre des frames, FPS, nombre de frames et ancres normalisées. Chaque cellule complète est réduite indépendamment, sans recadrage des marges ; interpolation au plus proche (NEAREST), sans palette forcée, lissage ou grille 16×16.
- Taille de référence : héros 95×127 en combat, Lord 190×245 ; marge 2× pour les héros (plus grande si le contrôle échoue). Les dimensions précises des ennemis, pickups et VFX dynamiques dépendent du moteur : borne prudente de 96×96 pour ennemis, 32×32 pour soin ; à vérifier au raccord. VFX boss selon recommendedFitLogicalPixels, pouvoir selon hauteur relative du héros. VFX ennemis à hitbox variable conservés natifs.
- Chaque frame réduite est comparée à sa source au format logique de test. Vérification du maintien des silhouettes : écart des bornes alpha normalisées ≤ 2 pixels de la nouvelle cellule ; pas de frame visible devenue vide ; erreur moyenne prémultipliée par frame ≤ 4/255 et alpha ≤ 3/255. Si un candidat échoue, résolution augmentée ou originale conservée. Tests numériques, pas une preuve de rendu identique. Pour les images rééchantillonnées, les pixels/alpha d'origine ne sont pas strictement identiques.
- Les 20 couches préassemblées WebP gardent leurs dimensions exactes, worldY et facteurs parallaxe. Elles ne doivent pas être redimensionnées à 960×540 en bloc. L'image du boss 5.png reste 960×540.
- Les PNG de plateformes, dangers, portails et effets non documentés conservent leur taille. Les fonds et props/terrain/arena modulaires ont une taille de rendu non contractualisée ; conversion sans perte WebP uniquement si gain ≥12 %, sans redimensionnement. Les anciens chemins PNG sont mappés dans le manifeste. Ne pas utiliser les deux variantes simultanément.
- Les images finales ont toutes été décodées puis comparées à leur raster de référence : alpha exact et RGB visible exact après encodage, y compris semi-transparences. RGB invisible des pixels alpha=0 non garanti (sans impact visuel). Ancres source, rectangles logiques, durée, indices de frames, états et collisions inchangés.
- UI : découpe mécanique de planches (marges alpha très faibles hors cadre non reprises) ; cœur plein/vide et icônes distincts ; 12 plaques nine-slice non réduites. Fond spatial et dédicace préservés en taille native. Ne pas étirer le motif central royal.
- Le CSV et le manifeste global contiennent chaque ancien/nouveau chemin, dimensions, octets, mémoire RGBA, alpha, SHA-256, type de transformation, raison et mesure d'erreur.

## Budget par scène (estimation conservatrice)
Images runtime du niveau (plateformes, dangers, portail, effets et couches), héros animations appropriées, ennemis du niveau, pouvoirs, UI canvas, effets communs. Exclut ressources modulaires, Moka petit et grands fonds de menu ; ne représente pas un profil réel.

| Scène | Nombre | Avant disque (Mio) | Après disque (Mio) | Gain disque | Avant RGBA (Mio) | Après RGBA (Mio) |
|---|---:|---:|---:|---:|---:|---:|
| Niveau 1 | 119 | 38.51 | 18.56 | 51.8 % | 182.34 | 75.11 |
| Niveau 2 | 137 | 41.71 | 22.03 | 47.2 % | 204.66 | 97.98 |
| Niveau 3 | 127 | 38.42 | 18.68 | 51.4 % | 180.79 | 75.30 |
| Niveau 4 | 108 | 36.99 | 17.38 | 53.0 % | 174.20 | 69.50 |
| Niveau 5 | 102 | 34.19 | 21.79 | 36.3 % | 140.63 | 74.30 |

## Intégration future — aucun code modifié
1. Extraire d'abord dans un dossier vide ; comparer à la copie Git et garder les originaux. Les chemins PNG historiques restent. Ne jamais supprimer massivement assets/ ; conserver cover.jpg et audio v03 sans voix.
2. Les cinq manifestes JSON et JS classiques mis à jour servent de contrat. La table globale contient les anciens et nouveaux chemins. Les JS sont des données, pas de moteur. Les anciennes règles, ancres normalisées et FPS restent autoritaires. assets.js doit lire naturalWidth/frames ou les nouvelles dimensions, jamais une ancienne valeur figée.
3. renderer.js : utiliser les régions source des nouvelles tailles et les mêmes rectangles destination, imageSmoothingEnabled=false, ratio et points d'ancrage conservés. Une valise de soin remplace uniquement le pickup, jamais le HUD ni la santé ; le HUD conserve ses cœurs.
4. Précharger par scène et relâcher les références inutiles à la transition ; reprendre les anciennes images ou dessins de secours en cas d'échec. Ne pas précharger les ressources marquées modulaire_non_precharge.
5. Le ZIP runtime seul contient les images candidates au runtime, mais LES MANIFESTES GLOBAUX incluent aussi la liste des modules optionnels ; filtrer le champ role avant chargement. Si tu as besoin de tous les éléments d'édition, utiliser le ZIP complet ou le complément modulaire. Ne pas copier les manifestes d'un ZIP plus ancien après cette version.
6. Refaire une passe sur le vrai jeu avec navigateur hors-ligne : toutes transitions, frames, ancrages, animations, attaques, HUD, hitboxes, boss tour par tour, 2K, DevTools Memory/Performance. La réduction de RAM et absence de régression ne peuvent pas être garanties sans ce test. Ni tests gameplay ni profil du navigateur en jeu n'ont été effectués.

## Livraison
- ZIP complet : 641 images, manifestes, CSV et rapport (pas de code jeu).
- ZIP runtime : mêmes fichiers actifs + manifestes globaux, sans ressources modulaires.
- ZIP complément modulaire : 304 images non destinées au preload.
- ZIP sources UI : quatre planches brutes, intactes.
