# Assemblage final — rapport de QA v01

## Provenance
Base dev de référence : `957e05640bc2a7724025a57a02d153858e874941`.
Assemblage des images optimisées, du gestionnaire d'assets, du renderer,
du gameplay, de l'audio et de l'UI. Aucun changement de règles du gameplay
pour cette étape.

## Contenu
- 641 fichiers image optimisés + couverture d'origine (JPG inchangé).
- 109 fichiers audio d'origine procédurale : 8 musiques et 101 effets.
- 10 scripts runtime JS + index.html et style.css.
- Données de maintenance et tests dans integration/.
- 18 anciens README d'assets, doubles manifestes JS, fichiers de review,
  atlas de production et packs ZIP incrémentaux non copiés dans la
  distribution. Aucun fichier source n'a été effacé.
- Le bouton de test du boss est conservé pour l'équipe de développement.

## Corrections issues du test de rendu natif
1. Le nom COLINE empiétait sur les cœurs. Réserve de largeur de texte et
   repositionnement des cœurs (92 px) et du pouvoir (160 px).
2. Le compteur d'ennemis se plaçait au bord du Canvas. Déplacé à 700 px et
   limité à 242 px. L'alignement du partenaire est aussi protégé.
3. Quand le dernier ennemi tombe, l'ancien message « Il reste des ennemis »
   pouvait persister. Ajout d'une confirmation immédiate de sortie ouverte.
Les coordonnées du combat final, les hitboxes, la santé et les transitions
sont inchangées.

## Résultats
Voir RELEASE-TESTS-v01.txt (89 lignes PASS, 8 suites et contrôles média), 
RELEASE-VERIFY-v01.txt, QA-apercu.jpg et boss-journey.json.

La suite Canvas a ouvert les 4 niveaux via les transitions réelles : inputs,
double saut, tir, pouvoir, pause, K.O., checkpoint, sortie verrouillée et
validation du portail. Elle utilise des injections de scénario pour
neutraliser les ennemis et se positionner au checkpoint, donc ne représente
pas un parcours humain complet des 4 niveaux. Le boss a été battu à partir
de 36 PV en 10 tours légaux : 3 phases, boucliers, gestion des pouvoirs, un
héros K.O., victoire. Le test ciblé de défaite du boss utilise une injection
de scénario distincte. L'épilogue complet a été vérifié avec des timers
simulés dans test-ui.cjs.

Canvas Skia : 1297 vrais appels drawImage, 468 décodages / 330 chemins
uniques, aucun fallback ni warning ; concurrence logique 6. Les décodages
natifs déjà annulés peuvent rester en vol brièvement (pic physique 9 dans
le banc d'essai). Ces chiffres ne sont pas des mesures FPS ou mémoire GPU.
Le moteur audio est testé avec des Media mocks ; FFmpeg a décodé intégralement
les 109 fichiers. L'écoute réelle, l'autoplay et la mise en page DOM/CSS
restent à valider dans un navigateur. Aucun test visuel HTML réel ni
benchmark 2K n'a été prétendu.

## Reproduire les tests
Depuis la racine du jeu dans un terminal Node.js récent :

```sh
node integration/assets-loader-source/test-loader.cjs .
node integration/test-renderer.cjs .
node integration/test-gameplay-feedback.cjs .
node integration/test-audio.cjs .
node integration/test-audio-game.cjs .
node integration/test-ui.cjs .
node integration/test-release-canvas.cjs . ./qa
python integration/verify-release.py .
```

Le test Canvas exige @napi-rs/canvas disponible sur le chemin Node.
verify-release.py exige Pillow et ffmpeg/ffprobe. Pour la comparaison parité
avec la base Git d'origine, passer le dossier complet de ce checkout :

```sh
node integration/test-gameplay-parity.cjs . /chemin/vers/dev-original
node integration/test-ui.cjs . /chemin/vers/dev-original
```

L'archive elle-même doit être extraite en dehors des anciens lots pour
éviter les doublons. Projet strictement hors ligne. Les tests ne sont pas
chargés par index.html.
