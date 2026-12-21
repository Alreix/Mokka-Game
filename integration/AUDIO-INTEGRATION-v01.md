# Mokka-Game — moteur audio v01 (pack sonore v03)

## Installation et version

Ce ZIP est cumulatif avec les packs graphiques et le pack `Mokka-Game-Engine-Gameplay-v01.zip`. Il contient **les 109 fichiers sonores v03 (8 OGG, 101 WAV), identiques octet pour octet**, le nouveau contrôleur audio, ses cinq scripts raccordés, les tests et les manifestes. Le moteur cible est la branche dev de référence `957e05640bc2a7724025a57a02d153858e874941`, enrichie des lots Assets, Renderer et Gameplay. Aucune voix n'est incluse ni appelée.

1. Garder une sauvegarde et une branche d'intégration propre. Ne pas écraser un conflit Git ou des changements locaux.
2. Extraire les packs Images optimisées, Engine-Assets et Engine-Gameplay (Renderer-v01 peut être installé avant Gameplay-v01). Garder la couverture d'origine du dépôt.
3. Extraire **ce ZIP en dernier**, à la racine du jeu (niveau `index.html`). Il remplace `audio.js`, `game.js`, `combat.js`, `enemy-ai.js`, `ui.js` ; il ne remplace ni `renderer.js` du lot Gameplay, ni `assets.js`, ni `index.html`, `style.css`, `config.js`, `entities.js`, `input.js`. Le dossier `assets/audio/` est inclus, le ZIP audio v03 séparé n'est donc pas nécessaire. Si v02 a déjà été installé, d'anciens WAV de voix peuvent rester sur le disque ; le jeu ne les référence pas. Le pack ne supprime aucun fichier utilisateur.
4. Jouer depuis `index.html` dans un navigateur moderne, sans serveur ni réseau. Le premier clic/toucher/appui réel autorise les demandes audio ; un navigateur peut néanmoins imposer ses propres restrictions de lecture.
5. Vérifier les tests depuis la racine selon les commandes ci-dessous. Commit conseillé : `feat: integrate offline music and gameplay sound events`.

## Design et responsabilités

- `audio.js` contient un catalogue généré de tous les chemins et du mix v03, et la synthèse musicale originale en secours. Aucun `fetch`, aucun import, CDN ou dépendance. Les pistes OGG bouclent ; un changement de piste retire l'ancienne source. La piste d'une intro de niveau se poursuit sans redémarrage lors de l'entrée réelle dans le niveau. Le menu reste silencieux sauf son de validation de bouton, conformément au comportement existant.
- Les effets WAV sont lus directement via HTMLAudioElement (chemins relatifs), sans décodage Web Audio par fetch qui pourrait bloquer sous `file://`. Les fichiers sont chargés à la demande : pas de préchargement massif de tous les sons. La latence réelle de premier démarrage est à mesurer. La synthèse Web Audio d'origine sert de secours si un fichier échoue ou si le navigateur ne sait pas le lire, lorsque le contexte audio est autorisé.
- Les événements de combat et d'IA sont les mêmes que dans le lot Gameplay. Une identité interne par instance d'acteur (WeakMap) fait la différence entre deux ennemis du même type. L'anticipation sonore d'un ennemi est annulée s'il est interrompu, étourdi, tué ou libère son attaque. Le printer garde ses trois projectiles mais produit un seul son d'attaque ; aucun bip hostile générique par projectile. Les effets des héros, ramassages, dangers, portails et boss sont émis uniquement lors d'une action réelle.
- Les six annonces du boss sont traduites vers les six clés de fichiers correspondantes. Les deux sons `hero.victory` sont joués au terme réel du combat pour les héros non K.O. ; la fanfare UI vient à l'écran de victoire. Dialogue de transmission, validations de boutons et pause/reprise des cinématiques sont raccordés sans changer leur calendrier. `boss.guard.wav` est conservé dans le catalogue et les assets, mais n'est **pas joué** : aucune mécanique de garde du boss n'existe dans le dev de référence. Aucun son artificiel ni nouvelle action n'a été ajouté pour le déclencher.
- Les voix simultanées sont limitées à 12 effets (en plus de la musique). Les effets prioritaires de combat ne sont pas évincés par des effets normaux ; un effet prioritaire peut évincer le plus ancien effet normal. Le délai anti-répétition de 65 ms concerne une même clé et un même acteur, pas toute l'espèce. Il protège aussi les événements d'interface sans acteur. Les volumes des effets sont adaptés au nombre de voix pour laisser de la marge au mix.
- Les effets en attente plus de 350 ms sont abandonnés, pas rejoués plus tard. Une musique bloquée en chargement au bout de 5 s bascule en synthèse locale si possible. Ces valeurs sont des choix de conception à affiner sur navigateur réel. Les erreurs de média sont mémorisées pour éviter de redemander les mêmes fichiers absents ; une interdiction d'autoplay n'est pas une erreur de fichier. Aucun effet de jeu ne se met en file d'attente jusqu'au prochain geste.
- Lors d'un changement d'écran le moteur audio invalide les anciennes voix, même lorsqu'un rapport de chargement revient dans le mauvais ordre. Seules les fanfares explicitement autorisées (portail, fin de niveau, mort/victoire) peuvent suivre la transition ; elles ne constituent pas une nouvelle mécanique. Pause : position des médias en cours conservée, voix pending abandonnées ; la courte confirmation de pause peut finir. Les bips de secours en cours sont coupés (sans répétition) et la musique synthétique reprend sa séquence, pas nécessairement à l'échantillon près. Le menu et la sortie libèrent les références médias et oscillateurs.

## Interface publique

Les fonctions classiques `playMusic(trackName)`, `stopMusic()`, `playSound(frequency,duration)`, `suspendAudio()`, `resumeAudio()`, `getAudioContext()` restent disponibles. `playGameEvent(event)` retourne immédiatement `true` si une clé connue a été traitée (y compris un effet volontairement ignoré pour mute, pause, quota, anti-répétition ou absence de geste), `false` pour une clé inconnue. Ce contrat évite que l'appelant ajoute un bip en double.

`globalThis.MOKKA_AUDIO` fournit également :
- `mapEvent(event)` : clé du catalogue ou null ; `cancelEvent(type,sourceKey)` : annule uniquement la voix de cet acteur ; `setScene(name,{carry:[types...]})` : changement de scène audio ; l'écran appelle ensuite `playMusic` ou `stopMusic`.
- `setVolume('master'|'music'|'sfx', value)` : niveau 0..1, borné. `setMuted(boolean)` : mute global ; `stats()` : informations diagnostiques sur scène, backend, piste, voix actives, erreurs et mix. Les valeurs initiales sont celles du manifeste : master 0.8, musique 0.32, SFX 0.72, avec gain propre au fichier. Pas de changement silencieux du stockage local : les contrôles et la persistance des préférences pourront être raccordés au lot UI suivant.
- `clearMissingFiles()` vide le cache des chemins en erreur pour la maintenance ; une piste déjà en synthèse nécessite stop/relecture pour refaire une tentative du fichier. Aucun retry automatique en boucle.

Le volume concret est le produit du gain master, du bus et du gain du fichier, limité entre 0 et 1 ; les effets partagent la réserve de volume lorsque plusieurs sont simultanés. La compatibilité du réglage programmatique dépend des navigateurs/OS. Ne pas interpréter le calcul comme une mesure de niveau sonore perçu.

## Vérification

Depuis la racine (Node n'est nécessaire que pour les tests) :

```bash
node --check audio.js
node integration/test-audio.cjs .
node integration/test-audio-game.cjs .
node integration/test-gameplay-feedback.cjs .
node integration/test-renderer.cjs .
node integration/assets-loader-source/test-loader.cjs .
# Comparaison optionnelle avec un checkout dev d'origine non modifié :
node integration/test-gameplay-parity.cjs . ../Mokka-Game-dev-original
```

Linux/Git Bash : `sha256sum -c integration/AUDIO-FILES-v03.sha256`. Pour modifier le catalogue plus tard, éditer `integration/audio-manifest.json`, déposer les nouvelles ressources locales, exécuter `python integration/rebuild-audio-catalogue.py --root .` et rejouer les tests. Aucun outil de build requis pour jouer et aucun chargement du JSON en runtime.

**Résultats** : le FFmpeg a décodé intégralement les 109 fichiers, le contrôle d'en-tête (fréquence/durée) est conforme au manifeste, la taille et SHA-256 sont fournies ; les sons de pouvoir sont identiques aux deux WAV enregistrés séparément. 12 groupes de tests unitaires audio, 7 groupes de raccords moteur/UI et les 23 scénarios de parité du gameplay passent. Les 641 images ont été revérifiées et les tests précédents repassés. Les tests Node exécutent les vrais scripts avec media, Canvas, DOM et Image simulés : ils démontrent les contrats, pas une écoute humaine ni une mesure de latence ou de clipping réel. Le binaire Chromium local n'est pas disponible ; un essai du jeu hors ligne dans un navigateur réel, particulièrement sur la machine cible, reste impératif. Vérifier son, volume, enchaînements, pause, latence, bouclage perceptif, lisibilité, FPS, résolution 2K et performances lors de la QA finale. Aucun push GitHub.
