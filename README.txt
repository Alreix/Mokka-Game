LORD MOKA — La révolte de MiaouGPT
Version de travail 0.1 — moteur HTML5 Canvas sans dépendance, hors ligne.
Ouvrir index.html dans un navigateur sur ordinateur. Aucun serveur ni abonnement requis.
Commandes : niveaux 1 à 4, Q/D ou flèches pour bouger, espace pour sauter (double saut possible), S ou flèche bas pour s’accroupir et éviter les tirs, F tir, G mêlée, E pouvoir, P pause. Niveau final : flèches pour choisir une action, Entrée pour valider.
Les quatre premiers niveaux alternent Alex et Coline. Trois cœurs par héros, coups ennemis limités à un demi-cœur, et cœurs récupérables en éliminant les ennemis ; sauvegarde du niveau dans le navigateur. Éliminer tous les ennemis avant de sortir. Le dernier niveau est un combat au tour par tour : Alex et Coline ont chacun trois cœurs, trois utilisations de leur pouvoir spécial et trois croquettes de soin. Ils agissent chacun leur tour, puis Lord Moka contre-attaque avec ses griffes ou ses attaques spéciales. Il est impossible de fuir : attaquez, utilisez vos pouvoirs et objets, ou défendez-vous.
Les quatre niveaux de plateforme ont des parcours et des compositions d’ennemis différents. Certains ennemis à distance gardent les plateformes : sautez pour les atteindre et les attaquer. Le dernier ennemi de chaque niveau est une élite plus résistante, signalée par un cadre doré. Chaque ennemi possède une planche d’attaque dédiée.
Chaque niveau a aussi son propre danger : rayons d’OVNI à sauter, plaques électriques à éviter, ondes Wi-Fi à esquiver en s’accroupissant, ou barrières numériques à franchir. Les plateformes corrompues du dernier niveau clignotent avant de disparaître. Les décors de secours ont des détails animés et les plateformes changent d’apparence selon le lieu.
Les attaques à distance sont annoncées par une animation, espacées d’environ 3,2 à 3,8 secondes et leurs projectiles sont plus lents pour laisser le temps de réagir.
Les ennemis ordinaires sont légèrement moins résistants ; les élites gardent leurs points de vie supplémentaires.
Le nom de chaque ennemi apparaît au-dessus de sa barre de vie.
Après la victoire, un épilogue défilant conclut l’histoire ; il peut être mis en pause ou passé comme l’introduction.

RESSOURCES : assets.js contient le contrat des animations. Chaque PNG est une planche horizontale avec cellules égales, transparentes, sans marge. Exemple : assets/sprites/alex/run.png = 6 frames ; les ennemis ont des planches idle, run, attack, hurt et death. Les images absentes sont remplacées par des dessins provisoires. Les dimensions des cellules sont calculées automatiquement. Utiliser une même taille et un même ancrage au sol pour chaque personnage. Les décors sont assets/levels/1.png à 5.png. La couverture est l'illustration fournie.

MUSIQUE : mélodies synthétiques originales jouées hors ligne avec Web Audio, avec un thème distinct pour l’introduction, chacun des cinq niveaux, l’épilogue et la défaite. Les effets sonores sont également synthétiques.

LIMITES : prototype graphique, sans sprites définitifs ni cinématiques dessinées image par image. Les décors PNG de assets/levels sont facultatifs : des décors de secours distincts sont dessinés par niveau. Les comportements des ennemis sont regroupés par familles, à spécialiser davantage. Les trois cœurs par personnage sont ajustables dans entities.js.

VERSION 0.2
Open index.html directly. No server required.
Controls: levels 1–4, A/D or arrow keys to move, space to double jump, S or down arrow to crouch under shots, F to shoot, G melee, E special, P pause. Final level: arrows to choose an action, Enter to confirm.
The title screen uses the complete portrait. New Game plays a skippable story crawl.
Winning the final battle starts a skippable, pauseable ending crawl.
The menu also offers direct access to test the final level without changing saved progress.
Source responsibilities: config (state and levels), assets (animation loading), audio,
ui (menus and story), entities (actors and physics), combat (damage and powers),
renderer (drawing), input (keyboard), game (simulation and loop), style (layout).
Three hearts per character. Enemy hits remove half a heart; defeated enemies drop a heart that restores up to one heart. The final level is a turn-based battle: each hero has three special uses and three healing items, and fleeing is disabled. Existing sprite paths and frame counts are unchanged.
The four platform levels have distinct enemy lineups and platform routes. Some ranged enemies guard ledges, requiring jumps to reach and attack them. Each level ends with a tougher, gold-framed elite enemy; each enemy has its own attack animation sheet.
Each platform level also has a distinct hazard: timed UFO beams, electrified floor panels, crouchable Wi-Fi pulses, or glitch barriers. Corrupted platforms in the fourth level flash before disappearing. Fallback scenery and platforms now have animated, level-specific detail.
Ranged enemies telegraph their attacks, fire about every 3.2–3.8 seconds, and use slower projectiles to give players more time to react.
Regular enemies are slightly less resilient; elite enemies keep their extra health.
Each enemy's name appears above its health bar.
Original procedural music plays a distinct offline Web Audio theme for the opening story, each level, the ending, and defeat. Level backgrounds also have distinct procedural fallbacks when artwork is absent. Crouching has a lower collision box and dedicated animations for Alex and Coline.
JavaScript syntax checks and browser smoke tests passed; full-game balance still needs playtesting.
