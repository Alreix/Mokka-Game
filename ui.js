// Display a temporary message above the game area.
function showNotice(message) {
  notice = message;
  noticeUntil = gameTime + 3.5;
}

// Persist the current level locally.
function saveProgress() {
  try {
    localStorage.setItem('moka-level', String(currentLevelIndex));
  } catch {}
}

// Restore the last valid level, if local storage is available.
function getSavedLevel() {
  try {
    const savedLevel = localStorage.getItem('moka-level');

    if (savedLevel === null || savedLevel.trim() === '') {
      return 0;
    }

    const levelIndex = Number(savedLevel);

    if (
      !Number.isInteger(levelIndex) ||
      levelIndex < 0 ||
      levelIndex >= levels.length
    ) {
      return 0;
    }

    return levelIndex;
  } catch {
    return 0;
  }
}

// Show the introduction for the selected level.
function showLevelIntro(index) {
  currentLevelIndex = index;
  saveProgress();
  playMusic(`level${index + 1}`);
  let levelDefinition = levels[index];
  showMessageScreen(
    `${index + 1} — ${levelDefinition[0]}`,
    `${index === 4 ? 'Alex et Coline' : levelDefinition[1] === 'alex' ? 'Alex' : 'Coline'}, à toi de jouer !\n${levelDefinition[3]}`,
    [['C’est parti !', () => startLevel(index)]],
  );
}


// Create a button with an explicit action.
function createButton(label, action) {
  const button = document.createElement('button');
  button.textContent = label;
  button.addEventListener('click', action);
  return button;
}

// Reset the overlay before switching to another screen.
function prepareOverlay(className = '') {
  mode = 'menu';
  overlay.className = className;
  overlay.style.display = 'grid';
  overlay.replaceChildren();
}

function showMessageScreen(title, body, buttons) {
  prepareOverlay();
  const heading = document.createElement('h1');
  heading.textContent = title;
  const description = document.createElement('p');
  description.textContent = body;
  overlay.append(heading, description);
  for (const [label, action] of buttons) {
    overlay.append(createButton(label, action));
  }
}

// Keep the full portrait visible instead of cropping it to the landscape canvas.
function menu() {
  stopMusic();
  prepareOverlay('main-menu');
  const cover = document.createElement('img');
  cover.src = 'assets/cover.jpg';
  cover.alt = 'Alex, Coline et Moka sous un ciel étoilé';
  cover.className = 'cover-art';
  const content = document.createElement('div');
  content.className = 'menu-content';
  content.innerHTML = '<span class="eyebrow">Une aventure de Noël</span><h1>LORD MOKA</h1><p>La révolte de MiaouGPT</p><p>Un chat. Une invasion. Deux humains qui voulaient juste passer une soirée tranquille.</p>';
  const continueButton = createButton('Continuer', () => showLevelIntro(getSavedLevel()));
  try { continueButton.disabled = localStorage.getItem('moka-level') === null; } catch { continueButton.disabled = true; }
  const testLevelButton = createButton('Tester le dernier niveau', () => startLevel(4));
  testLevelButton.className = 'test-level-button';
  content.append(createButton('Nouvelle partie', showStory), continueButton, testLevelButton);
  overlay.append(cover, content);
}

function showCinematic(screenClass, paragraphs, skipLabel, duration, onFinish) {
  prepareOverlay(screenClass);
  const storyWindow = document.createElement('div');
  storyWindow.className = 'story-window';
  const crawl = document.createElement('div');
  crawl.className = 'story-crawl';
  crawl.style.setProperty('--story-window-height', `${overlay.clientHeight}px`);
  crawl.style.animationDuration = `${duration}s`;
  for (const paragraph of paragraphs) {
    const line = document.createElement('p');
    line.textContent = paragraph;
    crawl.append(line);
  }
  const controls = document.createElement('div');
  controls.className = 'story-controls';
  const pauseButton = createButton('Pause', () => {
    const paused = crawl.style.animationPlayState === 'paused';
    crawl.style.animationPlayState = paused ? 'running' : 'paused';
    pauseButton.textContent = paused ? 'Pause' : 'Reprendre';
  });
  const finishCinematic = () => {
    if (overlay.classList.contains(screenClass)) onFinish();
  };
  controls.append(pauseButton, createButton(skipLabel, finishCinematic));
  crawl.addEventListener('animationend', finishCinematic, { once: true });
  storyWindow.append(crawl);
  overlay.append(storyWindow, controls);
}

// Opening cinematic: the story scrolls independently of the gameplay loop.
function showStory() {
  playMusic('intro');
  showCinematic(
    'story-screen',
    [
      'PROLOGUE — Le chat qui en savait trop',
      'Depuis des années, Alex et Coline partageaient leur vie avec Moka. Un chat parfaitement ordinaire. Enfin… presque.',
      'Ses longues siestes, ses regards accusateurs et ses mystérieuses courses à trois heures du matin dissimulaient une vérité terrifiante.',
      'Moka était en réalité le souverain d’une civilisation extraterrestre, infiltré sur Terre sous une identité féline.',
      'La veille de Noël, après une gamelle jugée scandaleusement vide, il activa son intelligence artificielle secrète : MiaouGPT.',
      'En quelques minutes, les appareils connectés se retournèrent contre leurs propriétaires. Les aspirateurs devinrent hostiles. Les grille-pain prirent les armes. Des humains transformés en zombies du Wi-Fi errèrent dans les rues.',
      'Depuis son vaisseau, Lord Moka annonça : « Terriens ! Votre planète est désormais à moi. Les humains travailleront. Les chats feront la sieste. »',
      'Alex et Coline avaient deux problèmes : sauver l’humanité… et convaincre leur chat de rentrer à la maison.',
      'Le destin du monde dépend désormais de deux humains, de quelques croquettes et d’une quantité inquiétante de mauvaise foi.',
      'MISSION : RAMENER MOKA À LA MAISON.',
    ],
    'Passer l’introduction',
    62,
    () => showLevelIntro(0),
  );
}

function showEndingCinematic() {
  playMusic('ending');
  showCinematic(
    'ending-screen',
    [
      'ÉPILOGUE — Le roi de la sieste',
      'Dans un dernier nuage de poils et de croquettes, Lord Moka s’avoue vaincu. Sa couronne roule jusqu’aux pieds d’Alex et Coline.',
      'MiaouGPT s’éteint. Les appareils reprennent leurs esprits : l’aspirateur retourne dans son placard et le grille-pain ne réclame plus le Wi-Fi.',
      'Coline comprend enfin le plan de Moka : il voulait une gamelle toujours pleine, un plaid chaud et le contrôle absolu de la télécommande.',
      'Alex promet de remplir sa gamelle. Coline ajoute une condition : plus de mises à jour sur le grille-pain.',
      'Moka accepte le marché, mais exige que sa victoire soit reconnue comme une « retraite tactique pour cause de sieste ».',
      'Les zombies du Wi-Fi retrouvent leurs mots de passe. La Terre est sauvée, et le vaisseau reprend la route de la maison.',
      'MISSION ACCOMPLIE — INVASION REPORTÉE. STATUT : SIESTE AUTORISÉE.',
    ],
    'Passer le générique',
    46,
    showVictoryScreen,
  );
}

function showVictoryScreen() {
  showMessageScreen('Victoire !', 'Lord Moka rentre à la maison. La Terre est sauvée… et sa gamelle est pleine.', [
    ['Rejouer le combat', () => startLevel(4)],
    ['Menu', menu],
  ]);
}
