# LORD MOKA — La révolte de MiaouGPT

**Mokka-Game — Assemblage final v01 — 21 décembre 2026**  
Créé par Morgane et Victorio pour Alex et Coline.

## Lancer le jeu

1. Extraire entièrement le ZIP dans un **nouveau dossier** (ne pas ouvrir les
   fichiers depuis l'aperçu du ZIP).
2. Ouvrir le dossier `Mokka-Game`.
3. Double-cliquer sur `index.html` ou l'ouvrir dans Chrome, Edge ou Firefox.
4. Cliquer sur **Nouvelle partie** pour commencer l'histoire, ou **Continuer**
   pour revenir au dernier niveau sauvegardé.

Le moteur est en JavaScript classique : aucun serveur local, npm, compte,
installation ou accès Internet requis. Le navigateur doit permettre de lire
les fichiers locaux et le son démarre après un geste utilisateur. Si le son
ne démarre pas, cliquer dans le jeu puis vérifier le volume de l'ordinateur.
Le jeu vise un ordinateur disposant d'un clavier ; le tactile n'a pas été ajouté.

## Commandes

| Action | Niveaux 1 à 4 |
|---|---|
| Déplacement | Q / D ou ← / → |
| Saut et double saut | Espace / Z / ↑ |
| S'accroupir | S / ↓ |
| Tir | F |
| Mêlée | G |
| Pouvoir spécial | E |
| Pause | P |

Au niveau final : flèches pour sélectionner l'action, Entrée ou Espace pour
valider. Un clic sur une action du Canvas est aussi possible.
Prologue et épilogue : Espace pause/reprise, maintenir ↓ pour accélérer,
bouton pour passer ; lecture manuelle si mouvement réduit activé.

Les cinq niveaux, sauvegarde locale `moka-level`, les checkpoints, valises de
soins, cœurs, animations, musique, SFX, cinématiques et boss sont réunis.
Terminer tous les ennemis ouvre la sortie. Les trois phases du boss ont été
testées avec les règles et actions réelles.

## Pour Morgane — contrôle avant d'offrir

Le bouton **Tester le dernier niveau** reste présent conformément au contrat
d'intégration, pour valider immédiatement le boss. Pour une version cadeau
sans ce raccourci, retirer sa création et son ajout aux actions dans
`ui.js` (et éventuellement la règle CSS associée). Ne pas retirer les autres
boutons et ne pas supprimer la sauvegarde.

Cette archive constitue l'assemblage autonome des lots précédents, pas un
patch Git. Les sources de production graphiques originales et les packs
antérieurs sont préservés séparément. Les 641 exports optimisés restent en
place, y compris les ressources modulaires optionnelles nécessaires à
l'évolution du jeu. Aucun fichier n'a été poussé sur GitHub.

## Vérification

8 suites de tests rejouées sur ce dossier ; fichiers média décodés et
vérifiés, 89 lignes de contrôle PASS dans `integration/RELEASE-TESTS-v01.txt`.
Le rapport `integration/QA-apercu.jpg` montre les cinq niveaux, les trois
phases du boss et le portail ouvert, obtenus par le rendu Canvas natif
(hors navigateur). Ce rendu n'est pas une capture du menu HTML.

**À valider sur un ordinateur réel avant le cadeau** : ouvrir hors ligne,
tester la mise en page en 1080p et 2K, jouer les quatre niveaux sans
injection de scénario, écouter les sons, tester la sauvegarde entre deux
ouvertures du même fichier, vérifier le générique complet. La mise en page
HTML, le comportement audio réel et les FPS n'ont pas été mesurés dans
Chrome/Edge/Firefox pendant cette QA : le navigateur distant bloque le
protocole file:// et le navigateur local n'est pas installé.

## Développement

Les scripts classiques sont libres de toute dépendance externe à l'exécution.
`integration/` contient les manifestes JSON, certains contrats, les scripts
de génération, les tests et les rapports. Ces fichiers ne sont pas chargés
par le jeu. Ne pas supprimer les fichiers du dossier assets sur la base de
la seule couverture des tests : une partie du catalogue est optionnelle
mais déclarée pour les futures scènes.

Les tests nécessitent Node.js ; les tests média utilisent Python/Pillow et
FFmpeg ; le test Canvas nécessite `@napi-rs/canvas`. Ces dépendances
sont réservées au développement et ne sont pas nécessaires aux joueurs.
Voir `integration/RELEASE-v01.md` pour la procédure de reproduction.
