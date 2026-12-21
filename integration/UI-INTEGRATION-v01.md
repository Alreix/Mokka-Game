# LORD MOKA — Intégration du moteur UI v01

Lot incrémental à extraire **à la racine du jeu, après les lots Images, Assets,
Renderer, Gameplay et Audio v01**, en acceptant de remplacer les quatre fichiers
runtime concernés. Ne pas appliquer sur un checkout dev vierge sans les lots
précédents : les fichiers de ce lot dépendent du moteur et des assets déjà livrés.

## Fichiers
- `ui.js` : structure des écrans, variante explicite, vrais boutons HTML,
  désactivation de Continuer sans sauvegarde, libellés accessibles, instruction
  correcte pour le mode mouvement réduit. Le menu garde les trois boutons
  et la couverture `assets/cover.jpg`.
- `style.css` : habillage partagé, fond spatial, cadres et boutons nine-slice
  à partir des 7 textures existantes, état survol/focus/disabled, dédicace
  provençale, transmission terminal, adaptation de la largeur du jeu aux
  fenêtres jusqu'à 1920 px, commandes lisibles et panneaux défilables.
- `game.js` : quatre arguments visuels supplémentaires, pour le chargement,
  les deux pauses et la défaite du boss. Aucun changement de calcul de jeu.
- `index.html` : libellé accessible du Canvas. Même résolution et même ordre
  des scripts classiques ; aucun serveur, aucune dépendance nouvelle.
- `integration/test-ui.cjs` et `UI-TESTS-v01.txt` : test et résultats du lot.

Les textures CSS sont déjà dans le lot Images optimisées, sous
`assets/ui/` (fond, dédicace, deux cadres, trois états de bouton).
Les sources graphiques ne sont pas modifiées. Les cœurs et interfaces dessinés
dans le Canvas restent ceux du Renderer v01, y compris les actions du boss.

## Contrats conservés
- Texte du menu, prologue, épilogue, dédicace et transmission.
- Scroll du générique 38 px/s, accélération x3 avec ↓, pause avec Espace,
  commandes de passage, mode réduit via Continuer.
- Dédicace : début fondu à 15 s, passage à 17 s ; révélation de la transmission
  inchangée. Nettoyage des timers et écouteurs.
- Sauvegarde `moka-level`, effets audio (y compris pause et reprise),
  transitions de niveau, règles de vie, dégâts, IA et combat.
- Texte d'aide clavier et canvas 960×540 ; le clic du boss est converti vers
  les coordonnées logiques par input.js (aucune zone de clic changée).
- Bouton de test du dernier niveau conservé pour les tests de Morgane ; à
  retirer avant la livraison cadeau si souhaité. Pas de nouveau menu réglages
  ni de nouveau système ; les réglages audio existants restent dans le moteur.
- En sortie de générique, préparer le menu après la création de l'écran de
  victoire, pour éviter d'invalider la demande d'assets immédiatement.

## Vérification
Depuis le dossier du jeu, avec Node.js :
```sh
node integration/test-ui.cjs .
node integration/assets-loader-source/test-loader.cjs .
node integration/test-renderer.cjs .
node integration/test-gameplay-feedback.cjs .
node integration/test-audio.cjs .
node integration/test-audio-game.cjs .
```
Le test de parité avec le checkout dev original peut aussi être lancé en
fournissant son chemin comme second argument à test-gameplay-parity.cjs.
Les 7 suites ont été exécutées sur le dossier intégré, et les 641 images et
109 fichiers audio ont également été vérifiés (hash/dimensions pour les images).
Les simulations ne remplacent pas un test de mise en page et une écoute dans
un navigateur réel ; aucun navigateur local exploitable n'était disponible.

## Étape suivante : assemblage et QA de livraison
1. Ouvrir index.html hors ligne sur un navigateur de bureau.
2. Examiner les tailles 1280×720, 1920×1080 et 2560×1440, le focus clavier,
   l'absence de débordements, le redimensionnement pendant le générique.
3. Parcourir les 5 niveaux, les checkpoints et le boss ; contrôler les
   transitions, le son réel, la sauvegarde, l'épilogue complet et la reprise.
4. Produire un ZIP autonome unique, sans assets sources ni fichiers redondants,
   avec la procédure de lancement et un inventaire.
