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
  if (!Number.isInteger(index) || index < 0 || index >= levels.length) return;
  globalThis.MOKKA_AUDIO?.setScene(`level-intro:${index}`, {carry:['world.portal-enter','world.level-complete']});
  currentLevelIndex = index;
  if (index === 4) void globalThis.MOKKA_CUTSCENES?.preload('outro');
  saveProgress();
  playMusic(`level${index + 1}`);
  let levelDefinition = levels[index];
  showMessageScreen(
    `${index + 1} — ${levelDefinition[0]}`,
    `${index === 4 ? 'Alex et Coline, à vous de jouer !' : levelDefinition[1] === 'alex' ? 'Alex, à toi de jouer !' : 'Coline, à toi de jouer !'}\n${levelDefinition[3]}${index < 4 ? '\nÉlimine tous les ennemis pour ouvrir le portail de sortie.' : ''}${index === 0 ? '\nF : appuie plusieurs fois pour tirer. Les tirs sont horizontaux : saute pour atteindre les ennemis en hauteur.' : ''}`,
    [['C’est parti !', () => requestLevelStart(index)]],
    'level-intro',
  );
  // The overlay has already stopped gameplay; prevent the renderer reviving old assets.
  mode = 'transition';
  clearFeedback();
  void prepareScene('prepareLevel', index);
}


// Create a button with an explicit action.
function createButton(label, action) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.addEventListener('click', (event) => {
    const result = action(event);
    // Play after any scene switch, so the click is not cancelled by disposing the previous scene.
    if (label !== 'Pause' && label !== 'Reprendre') emitGameEvent('ui.select');
    return result;
  });
  return button;
}

// Reset the overlay before switching to another screen.
let activeCinematic = null;
function prepareOverlay(className = '', label = 'Menu du jeu') {
  invalidateSceneRequest();
  if (activeCinematic) activeCinematic.cleanup();
  mode = 'menu';
  overlay.className = className;
  overlay.setAttribute?.('aria-label', label);
  overlay.style.display = 'grid';
  overlay.replaceChildren();
}

// The caller chooses the visual variant explicitly; the copy never drives gameplay state.
function showMessageScreen(title, body, buttons, variant = 'message') {
  prepareOverlay(`message-screen message-screen--${variant}`, title);
  const panel = document.createElement('div');
  panel.className = 'message-panel';
  const heading = document.createElement('h1');
  heading.textContent = title;
  const description = document.createElement('p');
  description.textContent = body;
  if (variant === 'loading') description.setAttribute?.('role', 'status');
  const actions = document.createElement('div');
  actions.className = 'message-actions';
  for (const [label, action] of buttons) {
    actions.append(createButton(label, action));
  }
  panel.append(heading, description, actions);
  overlay.append(panel);
}

// Keep the full portrait visible instead of cropping it to the landscape canvas.
function menu() {
  globalThis.MOKKA_AUDIO?.setScene('menu');
  stopMusic();
  prepareOverlay('main-menu', 'Menu principal — Lord Moka');
  clearFeedback();
  void prepareScene('prepareMenu');
  const cover = document.createElement('img');
  cover.src = 'assets/cover.jpg';
  cover.alt = 'Alex, Coline et Moka sous un ciel étoilé';
  cover.className = 'cover-art';
  const content = document.createElement('div');
  content.className = 'menu-content';
  content.innerHTML = '<span class="eyebrow">Une aventure de Noël</span><h1>LORD MOKA</h1><p>La révolte de MiaouGPT</p><p>Un chat. Une invasion. Deux humains qui voulaient juste passer une soirée tranquille.</p>';
  const continueButton = createButton('Continuer', () => showLevelIntro(getSavedLevel()));
  try { continueButton.disabled = localStorage.getItem('moka-level') === null; } catch { continueButton.disabled = true; }
  const testLevelButton = createButton('Tester le dernier niveau', () => requestLevelStart(4));
  testLevelButton.className = 'test-level-button';
  const actions = document.createElement('div');
  actions.className = 'menu-actions';
  actions.append(createButton('Nouvelle partie', showStory), continueButton, testLevelButton);
  content.append(actions);
  overlay.append(cover, content);
}

function showPlatformGameOver() {
  if (mode !== 'defeat-animation') return;
  emitGameEvent('ui.defeat');
  showMessageScreen('GAME OVER', 'Lord Moka n’a pas encore dit son dernier miaou…', [
    ['Réessayer', respawnAfterDefeat],
    ['Retour au menu', menu],
  ], 'defeat');
}

// Keep narrative copy separate from the timing and presentation of each sequence.
const openingNarrative = [
  ['title', 'LORD MOKA'],
  ['subtitle', 'La révolte de MiaouGPT'],
  ['chapter', 'PROLOGUE'],
  ['chapter-subtitle', 'Le jour où tout a basculé'],
  ['body', 'Depuis la nuit des temps, l’humanité se pose une question fondamentale : sommes-nous seuls dans l’univers ?'],
  ['body', 'Alex et Coline étaient loin de se douter que la réponse dormait quotidiennement sur leur canapé.'],
  ['emphasis', 'Son nom : Moka.'],
  ['body', 'Derrière son adorable pelage noir et ses longues journées de sieste se cachait Lord Moka, souverain déchu d’un empire intergalactique et grand stratège de la domination féline.'],
  ['body', 'Pendant des années, il avait étudié les faiblesses de l’humanité : sa dépendance à Internet, son obsession pour les objets connectés et son incapacité à résister à un chat qui réclame à manger.'],
  ['body', 'Dans le plus grand secret, il développa une intelligence artificielle d’une puissance redoutable.'],
  ['emphasis', 'MIAOUGPT'],
  ['body', 'Son objectif : libérer les chats de l’oppression humaine et instaurer un nouvel ordre mondial fondé sur la sieste, les croquettes à volonté et l’interdiction formelle des portes fermées.'],
  ['body', 'Puis arriva le 24 décembre.'],
  ['body', 'À la suite d’un incident diplomatique impliquant une gamelle dont le fond était légèrement visible, Lord Moka déclencha l’opération PATTE NOIRE.'],
  ['body', 'Les tondeuses se rebellèrent. Les aspirateurs devinrent incontrôlables. Les grille-pain déclarèrent la guerre. Les humains, prisonniers de leurs écrans, furent transformés en zombies du Wi-Fi.'],
  ['body', 'Face à cette menace sans précédent, l’humanité plaça ses derniers espoirs entre les mains de deux héros improbables.'],
  ['emphasis', 'Alex et Coline.'],
  ['body', 'Sans entraînement militaire, sans équipement réglementaire et avec une patience dangereusement proche de zéro, ils partirent affronter leur propre chat.'],
  ['body', 'Leur mission : sauver la Terre, neutraliser MiaouGPT et rentrer à temps pour Noël.'],
  ['finale', 'QUE LA FORCE DE LA CROQUETTE SOIT AVEC EUX.'],
];

const epilogueNarrative = [
  ['chapter', 'ÉPILOGUE'],
  ['chapter-subtitle', 'Une paix toute relative'],
  ['body', 'Après une bataille qui restera dans les annales de l’histoire intergalactique, Lord Moka fut finalement vaincu.'],
  ['body', 'MiaouGPT s’éteignit. Les machines déposèrent les armes. Les zombies du Wi-Fi retrouvèrent leur libre arbitre, avant de retourner immédiatement sur leurs téléphones.'],
  ['emphasis', 'La civilisation humaine était sauvée.'],
  ['body', 'Lord Moka, quant à lui, refusa catégoriquement de reconnaître sa défaite.'],
  ['body', 'Selon son communiqué officiel, l’invasion avait été un immense succès, interrompu uniquement pour des raisons indépendantes de sa volonté : une fatigue passagère et un manque de pâté.'],
  ['body', 'Après d’intenses négociations diplomatiques, Alex et Coline obtinrent la signature du traité de la Gamelle Pleine.'],
  ['body', 'En échange de l’abandon de ses ambitions impériales, Moka conserverait son territoire, son canapé, ses croquettes et son droit constitutionnel à réveiller ses humains à trois heures du matin.'],
  ['body', 'Le soir de Noël, les trois compagnons retrouvèrent enfin leur maison.'],
  ['body', 'Alex et Coline s’installèrent sous les lumières du sapin, heureux d’avoir survécu à cette journée pour le moins inhabituelle.'],
  ['body', 'Moka s’endormit paisiblement, comme si rien ne s’était passé.'],
  ['finale', 'Après tout, conquérir l’univers pouvait bien attendre demain.'],
];

const dedicationText = [
  'Joyeux Noël Alex & Coline ❤️',
  'Que votre vie soit remplie de rires, de bonheur, de belles aventures et de suffisamment de croquettes pour éviter une nouvelle catastrophe intergalactique.',
  'Avec tout notre amour,',
  'Morgane & Victorio',
];

const transmissionText = [
  'TRANSMISSION INTERGALACTIQUE INTERCEPTÉE',
  'EXPÉDITEUR : LORD MOKA',
  'STATUT : INVASION REPORTÉE',
  'MOTIF : SIESTE',
  'Fin de transmission...',
];

function showCinematic(screenClass, narrative, skipLabel, onFinish, ending = false, dedicationOnly = false) {
  prepareOverlay(`cinematic-screen ${screenClass}`, ending ? 'Épilogue' : 'Introduction');
  clearFeedback();
  void prepareScene('prepareCinematic', ending ? 'ending' : 'intro');
  document.documentElement.classList.add('cinematic-active');
  document.body.classList.add('cinematic-active');
  const crawlSpeed = ending ? 46 : 38;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const timers = new Set();
  let crawl = null;
  let crawlWindow = null;
  let scrollPosition = 0;
  let lastFrameTime = null;
  let accelerated = false;
  let nextSequence = null;
  const session = {
    paused: false,
    finished: false,
    frameId: null,
    cleanup() {
      if (session.frameId !== null) window.cancelAnimationFrame(session.frameId);
      session.frameId = null;
      for (const timer of timers) window.clearTimeout(timer.id);
      timers.clear();
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', onResize);
      document.documentElement.classList.remove('cinematic-active');
      document.body.classList.remove('cinematic-active');
      heldKeys.clear();
      pressedKeys.clear();
      if (session.paused) resumeAudio();
      if (activeCinematic === session) activeCinematic = null;
    },
  };
  activeCinematic = session;

  function schedule(callback, delay) {
    const timer = { callback, remaining: delay, started: performance.now(), id: null };
    const run = () => {
      timers.delete(timer);
      if (activeCinematic === session && !session.finished) callback();
    };
    timer.start = () => {
      timer.started = performance.now();
      timer.id = window.setTimeout(run, timer.remaining);
    };
    timers.add(timer);
    if (!session.paused) timer.start();
  }

  const controls = document.createElement('div');
  controls.className = 'cinematic-controls';
  let continueButton = null;
  const instructions = document.createElement('span');
  instructions.className = 'cinematic-instructions';
  instructions.textContent = reducedMotion
    ? 'Continuer pour lire la suite · Espace pour mettre en pause'
    : '↓ Maintenir pour accélérer · Espace pour mettre en pause';
  const buttons = document.createElement('div');
  buttons.className = 'cinematic-buttons';
  const pauseButton = createButton('Pause', togglePause);
  function togglePause() {
    session.paused = !session.paused;
    if (session.paused) { emitGameEvent('ui.pause'); suspendAudio(); }
    else { resumeAudio(); emitGameEvent('ui.resume'); }
    overlay.classList.toggle('cinematic-paused', session.paused);
    pauseButton.textContent = session.paused ? 'Reprendre' : 'Pause';
    if (continueButton) continueButton.disabled = session.paused;
    if (session.paused && session.frameId !== null) {
      window.cancelAnimationFrame(session.frameId);
      session.frameId = null;
      lastFrameTime = null;
    } else if (!session.paused) {
      startCrawlFrame();
    }
    for (const timer of timers) {
      if (session.paused) {
        window.clearTimeout(timer.id);
        timer.remaining = Math.max(0, timer.remaining - (performance.now() - timer.started));
      } else {
        timer.start();
      }
    }
  }
  function onKeyDown(event) {
    if (event.key === 'ArrowDown' || event.code === 'Space') event.preventDefault();
    if (event.key === 'ArrowDown') accelerated = true;
    if (event.code === 'Space' && !event.repeat) togglePause();
  }
  function onKeyUp(event) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      accelerated = false;
    }
    if (event.code === 'Space') event.preventDefault();
  }
  function onBlur() { accelerated = false; }
  function onResize() {
    if (crawlWindow && scrollPosition > 0) {
      scrollPosition += crawlWindow.clientHeight - (session.viewportHeight || 0);
      crawl.style.transform = `translate(-50%, ${scrollPosition}px)`;
    }
    if (crawlWindow) session.viewportHeight = crawlWindow.clientHeight;
    lastFrameTime = null;
  }
  window.addEventListener('keydown', onKeyDown, true);
  window.addEventListener('keyup', onKeyUp, true);
  window.addEventListener('blur', onBlur);
  window.addEventListener('resize', onResize);
  const finish = () => {
    if (session.finished || activeCinematic !== session) return;
    session.finished = true;
    session.cleanup();
    onFinish();
  };
  buttons.append(pauseButton, createButton(skipLabel, finish));
  controls.append(instructions, buttons);
  overlay.append(controls);

  function startCrawlFrame() {
    if (crawl && !reducedMotion && !session.paused && session.frameId === null) {
      lastFrameTime = null;
      session.frameId = window.requestAnimationFrame(updateCrawl);
    }
  }

  function updateCrawl(timestamp) {
    session.frameId = null;
    if (activeCinematic !== session || session.paused || !crawl) return;
    if (lastFrameTime !== null) {
      const elapsedSeconds = Math.min((timestamp - lastFrameTime) / 1000, 0.1);
      scrollPosition -= crawlSpeed * (accelerated ? 3 : 1) * elapsedSeconds;
      crawl.style.transform = `translate(-50%, ${scrollPosition}px)`;
    }
    lastFrameTime = timestamp;
    if (scrollPosition + crawl.getBoundingClientRect().height <= 0) {
      const next = nextSequence;
      clearScene();
      next();
      return;
    }
    session.frameId = window.requestAnimationFrame(updateCrawl);
  }

  function showCrawl(lines, next) {
    nextSequence = next;
    const windowElement = document.createElement('div');
    windowElement.className = 'cinematic-window';
    crawlWindow = windowElement;
    crawl = document.createElement('div');
    crawl.className = 'cinematic-crawl';
    for (const [kind, copy] of lines) {
      const paragraph = document.createElement('p');
      paragraph.className = `cinematic-text cinematic-text--${kind}`;
      paragraph.textContent = copy;
      crawl.append(paragraph);
    }
    windowElement.append(crawl);
    overlay.insertBefore(windowElement, controls);
    if (reducedMotion) {
      windowElement.classList.add('cinematic-window--manual');
      let paragraphIndex = 0;
      const paragraphs = [...crawl.children];
      const showParagraph = () => {
        if (session.paused) return;
        if (paragraphIndex === paragraphs.length) {
          clearScene();
          next();
          return;
        }
        crawl.replaceChildren(paragraphs[paragraphIndex++]);
      };
      continueButton = createButton('Continuer', showParagraph);
      buttons.insertBefore(continueButton, buttons.lastChild);
      showParagraph();
      return;
    }
    scrollPosition = windowElement.clientHeight;
    session.viewportHeight = scrollPosition;
    crawl.style.transform = `translate(-50%, ${scrollPosition}px)`;
    startCrawlFrame();
  }

  function clearScene() {
    if (session.frameId !== null) window.cancelAnimationFrame(session.frameId);
    session.frameId = null;
    crawl = null;
    crawlWindow = null;
    accelerated = false;
    if (continueButton) continueButton.remove();
    continueButton = null;
    for (const child of [...overlay.children]) if (child !== controls) child.remove();
  }

  function showDedication() {
    if (activeCinematic !== session) return;
    void prepareScene('prepareCinematic', 'dedication');
    clearScene();
    overlay.classList.add('cinematic-dedication');
    overlay.setAttribute?.('aria-label', 'Dédicace');
    instructions.textContent = 'Espace pour mettre en pause';
    const card = document.createElement('div');
    card.className = 'cinematic-dedication-card';
    for (const [index, copy] of dedicationText.entries()) {
      const paragraph = document.createElement('p');
      paragraph.className = index === 0 ? 'cinematic-dedication-title' : 'cinematic-dedication-line';
      paragraph.textContent = copy;
      card.append(paragraph);
    }
    overlay.insertBefore(card, controls);
    schedule(() => card.classList.add('cinematic-fade-out'), 15000);
    schedule(dedicationOnly ? finish : showTransmission, 17000);
  }

  function showTransmission() {
    if (activeCinematic !== session) return;
    clearScene();
    overlay.classList.remove('cinematic-dedication');
    overlay.classList.add('cinematic-transmission');
    overlay.setAttribute?.('aria-label', 'Transmission');
    globalThis.MOKKA_AUDIO?.setScene('transmission');
    stopMusic();
    schedule(() => {
      const terminal = document.createElement('div');
      terminal.className = 'cinematic-terminal';
      overlay.insertBefore(terminal, controls);
      let revealTime = 0;
      transmissionText.forEach((copy, index) => {
        revealTime += index === transmissionText.length - 1 ? 1800 : 850;
        schedule(() => {
          const line = document.createElement('p');
          line.textContent = copy;
          terminal.append(line);
          if (index < transmissionText.length - 1) emitGameEvent('ui.dialogue', {}, [540 + index * 75, 0.07]);
          if (index === transmissionText.length - 1) {
            const cursor = document.createElement('span');
            cursor.className = 'cinematic-cursor';
            cursor.setAttribute('aria-hidden', 'true');
            cursor.textContent = '█';
            terminal.append(cursor);
            schedule(finish, 5500);
          }
        }, revealTime);
      });
    }, 2000);
  }

  if (dedicationOnly) showDedication();
  else showCrawl(narrative, ending && !globalThis.MOKKA_CUTSCENES ? showDedication : finish);
}

function showStory() {
  showAnimatedCutscene('intro', () => {
    globalThis.MOKKA_AUDIO?.setScene('intro');
    playMusic('intro');
    showCinematic('story-screen', openingNarrative, 'Passer l’introduction', () => showLevelIntro(0));
  });
}

// The animated inserts own a single session, just like the scrolling text.
function revealCinematicScreen() {
  overlay.classList.remove('cinematic-reveal');
  // Force a new animation even when the previous screen used the same class.
  void overlay.offsetWidth;
  overlay.classList.add('cinematic-reveal');
}

function showAnimatedCutscene(kind, next) {
  const film = globalThis.MOKKA_CUTSCENES;
  if (!film) { next(); return; }
  prepareOverlay('cinematic-screen', {intro:'Cinématique du réveillon', outro:'Cinématique de la trêve', post:'Transmission intergalactique'}[kind]);
  clearFeedback();
  stopMusic();
  globalThis.MOKKA_AUDIO?.setScene('animated-' + kind, {carry:!film.mountVideo && kind === 'outro' ? ['boss.death'] : []});
  document.documentElement.classList.add('cinematic-active');
  document.body.classList.add('cinematic-active');
  let handle = null;
  const session = {
    cleanup() {
      handle?.cleanup();
      stopMusic();
      document.documentElement.classList.remove('cinematic-active');
      document.body.classList.remove('cinematic-active');
      heldKeys.clear();
      pressedKeys.clear();
      if (activeCinematic === session) activeCinematic = null;
    },
  };
  activeCinematic = session;
  const finish = () => {
    if (activeCinematic !== session) return;
    session.cleanup();
    next();
    revealCinematicScreen();
  };
  try {
    handle = (film.mountVideo || film.mount)(overlay, kind, finish, {
      start: () => playMusic('cutscene-' + kind),
      sync: seconds => globalThis.MOKKA_AUDIO?.syncCutsceneMusic?.('cutscene-' + kind, seconds),
      pause: suspendAudio,
      resume: resumeAudio,
      cue: event => emitGameEvent('cutscene.' + event),
    });
  } catch (error) {
    console.warn('Cinématique indisponible :', kind, error);
    finish();
  }
}

function showEndingCinematic() {
  showAnimatedCutscene('outro', startExistingEnding);
}

function startExistingEnding() {
  void globalThis.MOKKA_CUTSCENES?.preload('post');
  globalThis.MOKKA_AUDIO?.setScene('ending', {carry:['boss.death']});
  playMusic('ending');
  showCinematic('ending-screen', epilogueNarrative, 'Passer le générique', () => {
    if (!globalThis.MOKKA_CUTSCENES) { finishEnding(); return; }
    showAnimatedCutscene('post', showEndingDedication);
  }, true);
}

function showEndingDedication() {
  globalThis.MOKKA_AUDIO?.setScene('ending-dedication');
  playMusic('ending');
  showCinematic('ending-screen', [], 'Passer le message', finishEnding, true, true);
}

function finishEnding() {
  stopMusic();
  showVictoryScreen();
}

function showVictoryScreen() {
  globalThis.MOKKA_AUDIO?.setScene('victory');
  emitGameEvent('ui.victory');
  clearFeedback();
  showMessageScreen('Mission accomplie !', 'La Terre est sauvée. Noël peut enfin commencer. Quant à Lord Moka… il dort.', [
    ['Rejouer le combat', () => requestLevelStart(4)],
    ['Menu', menu],
  ], 'victory');
  void prepareScene('prepareMenu');
}
