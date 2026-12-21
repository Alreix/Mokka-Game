# LORD MOKA — Habillage UI, v01
**Complément graphique indépendant.** Aucun fichier du moteur n'est remplacé. L'habillage et les aperçus ne réimplémentent pas le gameplay.

## Sources vérifiées le 21/12/2026
- [dev 957e05640bc2a7724025a57a02d153858e874941](https://github.com/Alreix/Mokka-Game/tree/dev) : lecture directe de ui.js, renderer.js, style.css, index.html, assets.js et extraits game.js. 
- [feature/assets e2270f2a6fcaa8d753f0301b7de59470221ca9af](https://github.com/Alreix/Mokka-Game/tree/feature/assets) : branche et renderer.js inspectés. Elle contient une version antérieure du panneau boss (330×105, pas l'annonce à 540×60 de dev), mais la géométrie des actions, HUD et équipe est compatible avec des cadres extensibles. Ne pas réintroduire l'ancienne logique. 
- [Document MOKKA-GAME — Development update](https://docs.google.com/document/d/1t5Lzkgq9YFD2qPDjZOENKXh4ov4E_WclDKdLZrIpboE/edit) : relu.
- Graphismes déjà produits et maquette provençale : conserver les sprites, décors et VFX. La couverture assets/cover.jpg est conservée (menu en deux colonnes). L'image utilisée pour l'aperçu indépendant du menu est une référence de couverture, pas une substitution automatique.

## Direction graphique
Indigo et prune très foncés, bordures pixel art violettes et or, accents cyan (Alex) et rose (Coline) dans l'interface, doré pour le pouvoir d'Alex, violet/rose pour celui de Coline et bouclier de Lord. Texte dynamique ivoire ; contraste renforcé sur zones peu lisibles.
Les cinq niveaux gardent leur ambiance. Pas de nouveau système d'XP, monnaie, score, barre d'énergie ou menu de réglages fictif. La barre du HUD conserve ses cœurs (pleins, fractionnés, vides) ; la **valise de soin** est utilisée seulement pour le pickup/objet, pas la santé. Les ressources et états du combat restent ceux de game.js.

## Vue d'ensemble des points d'accroche
| Surface existante | Fichier/fonction | Habillage |
| --- | --- | --- |
| Menu principal | ui.js menu(), createButton(), prepareOverlay(), style.css #overlay.main-menu | conserver portrait, textes, Continuer, Nouvelle partie, test niveau (à retirer avant livraison par Morgane), vrai disabled, focus clavier. Nouveau fond spatial et boutons. |
| Introduction des 5 niveaux | ui.js showLevelIntro() / showMessageScreen() | fond sombre, plaque de texte, boutons; titre index + texte existants. |
| Pause plateforme / boss | game.js updateGame() / showBattlePause(), ui.js showMessageScreen() | fond et style partagés; pas de modification des callbacks, audio ni pausedResolving. |
| Game Over plateforme | ui.js showPlatformGameOver() | même style de menu, différenciation par texte existant; ne pas relancer automatiquement. |
| Défaite boss | game.js loseBossBattle() | même style, conserver « Équipe K.O. », choix et sauvegarde. |
| Victoire | ui.js showVictoryScreen() | même style, conserver deux choix. |
| Ouverture / épilogue | ui.js showCinematic(), showCrawl(), showStory(), showEndingCinematic(), style.css | fond céleste calme, texte toujours HTML, pause/passage/accélération/motion réduite intactes. |
| Dédicace | ui.js showDedication() / .cinematic-dedication-card | décor de Noël sombre, texte dédié intact. |
| Transmission | ui.js showTransmission() / .cinematic-terminal | fond terminal, motif CSS existant, texte/curseur et timings inchangés. |
| HUD plateforme | renderer.js renderGame(), drawHearts() | bandeau 960×66; titre et niveau, nom et cœurs, cooldown, accroupi, nom et cœurs partenaire OU compteur d'ennemis. |
| Avis temporaire | renderGame() ; ui.js showNotice() | cadre 60,77,840,38; texte à 75,102; durée 3,5 s inchangée. |
| Noms de mobs | renderer.js drawEnemy() | plaques nom/élite adaptables à largeur mesurée; barre 4 px au-dessus du mob, conserver caméra et clamp du centre. |
| Indicateurs attaque | renderer.js drawEnemyWarning() | **garder les zones réelles, flèches et traits** existants ; triangle facultatif seulement en complément de windup, jamais à la place du volume ciblé. |
| Combat boss | renderer.js drawBattlePanel(), drawBattleText(), drawBattleHealthBar(), drawBattleMessage(), renderBossBattle() | cadres extensibles, fond de barre, remplissage dynamique, action désactivée/disponible/sélectionnée, tour, équipe, phase, bouclier, stun. |
| Aide commandes | index.html main > small | garder toutes les touches, texte en clair accessible. |

## Géométrie Canvas — contrat dev 
La résolution logique est **960×540**. Conserver les positions et zones cliquables telles quelles ; ne pas ajouter un second moteur, ni déplacer les personnages. Voir ui-manifest-v01.json pour tous les rectangles, la palette et les textures.
- HUD : [0,0,960,66], titre à (18,23), nom (18,49), cœurs (75,49), pouvoir (150,49), accroupi (350,49), partenaire (735,49) / cœurs (800,49) ou compteur à (770,49), texte compteur limité à 182 px pour éviter la sortie du canvas (proposition visuelle). Le compteur réel = ennemis encore vivants. 
- Boss : panel [20,20,540,105], annonce [20,135,540,60], actions [20,320,565,215], équipe [600,320,345,215]. Sous-panneau tour [42,331,521,38]; boutons [34,427,235,34], [302,427,235,34], [34,462,235,34], [302,462,235,34]. Conserver actionRects calculés par renderBossBattle(), utilisés par le code de navigation ; ne pas superposer des boutons DOM au canvas.
- Barre boss [40,68,285,12]; équipe [730,382,185,12] et [730,454,185,12]. Vie continue, max actuel du moteur : 36 chef, 3 héros chacun. 
- Ligne équipe active [612,rowY−21,320,68], rowY=390+index×72. Garder K.O., le nombre de pouvoirs et objets, et le comportement si un seul héros survit. 
- Phase n'est pas recalculée par l'UI; bouclier et nombre de coups restants utilisent bossShieldActive/battleState.shieldHits. Prochaine attaque et cibles viennent de battleState.payload?.announcement || battleState.announcedAttack; filtrer cibles vivantes comme le code.
- Enregistrer les vrais noms ATTAQUER / DANS TA FACE ou TONI… EWWW / OBJET / DEFENDRE et leur disponibilité avec battleActionAvailable(index). Les effets du pack boss restent dessinés avant l'UI; ne pas recouvrir texte/statuts par des VFX.


Textures disponibles dans ce pack. Les helpers de dessin et styles ne sont pas livrés ; aucun changement de code jeu.
