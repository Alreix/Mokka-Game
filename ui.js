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
let activeCinematic = null;
function prepareOverlay(className = '') {
  if (activeCinematic) activeCinematic.cleanup();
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

function showCinematic(screenClass, narrative, skipLabel, onFinish, ending = false) {
  prepareOverlay(`cinematic-screen ${screenClass}`);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const timers = new Set();
  const session = {
    paused: false,
    finished: false,
    cleanup() {
      for (const timer of timers) window.clearTimeout(timer.id);
      timers.clear();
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
  const pauseButton = createButton('Pause', () => {
    session.paused = !session.paused;
    if (session.paused) suspendAudio();
    else resumeAudio();
    overlay.classList.toggle('cinematic-paused', session.paused);
    pauseButton.textContent = session.paused ? 'Reprendre' : 'Pause';
    for (const timer of timers) {
      if (session.paused) {
        window.clearTimeout(timer.id);
        timer.remaining = Math.max(0, timer.remaining - (performance.now() - timer.started));
      } else {
        timer.start();
      }
    }
  });
  const finish = () => {
    if (session.finished || activeCinematic !== session) return;
    session.finished = true;
    session.cleanup();
    onFinish();
  };
  controls.append(pauseButton, createButton(skipLabel, finish));
  overlay.append(controls);

  function showCrawl(lines, next) {
    const windowElement = document.createElement('div');
    windowElement.className = 'cinematic-window';
    const perspective = document.createElement('div');
    perspective.className = 'cinematic-perspective';
    const crawl = document.createElement('div');
    crawl.className = 'cinematic-crawl';
    for (const [kind, copy] of lines) {
      const paragraph = document.createElement('p');
      paragraph.className = `cinematic-text cinematic-text--${kind}`;
      paragraph.textContent = copy;
      crawl.append(paragraph);
    }
    perspective.append(crawl);
    windowElement.append(perspective);
    overlay.insertBefore(windowElement, controls);
    if (reducedMotion) {
      continueButton = createButton('Continuer', next);
      controls.insertBefore(continueButton, controls.lastChild);
      return;
    }
    const wordCount = lines.reduce((total, [, copy]) => total + copy.trim().split(/\s+/).length, 0);
    const travel = crawl.scrollHeight + windowElement.clientHeight;
    const duration = Math.max(travel / 38, wordCount / 2.6);
    crawl.style.setProperty('--cinematic-travel', `${travel}px`);
    crawl.style.animationDuration = `${duration}s`;
    crawl.addEventListener('animationend', (event) => {
      if (event.target === crawl && activeCinematic === session && !session.paused) next();
    }, { once: true });
  }

  function clearScene() {
    if (continueButton) continueButton.remove();
    continueButton = null;
    for (const child of [...overlay.children]) if (child !== controls) child.remove();
  }

  function showDedication() {
    if (activeCinematic !== session) return;
    clearScene();
    overlay.classList.add('cinematic-dedication');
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
    schedule(showTransmission, 17000);
  }

  function showTransmission() {
    if (activeCinematic !== session) return;
    clearScene();
    overlay.classList.remove('cinematic-dedication');
    overlay.classList.add('cinematic-transmission');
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
          if (index < transmissionText.length - 1) playSound(540 + index * 75, 0.07);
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

  showCrawl(narrative, ending ? showDedication : finish);
}

function showStory() {
  playMusic('intro');
  showCinematic('story-screen', openingNarrative, 'Passer l’introduction', () => showLevelIntro(0));
}

function showEndingCinematic() {
  playMusic('ending');
  showCinematic('ending-screen', epilogueNarrative, 'Passer le générique', () => {
    stopMusic();
    showVictoryScreen();
  }, true);
}

function showVictoryScreen() {
  showMessageScreen('Mission accomplie !', 'La Terre est sauvée. Noël peut enfin commencer. Quant à Lord Moka… il dort.', [
    ['Rejouer le combat', () => startLevel(4)],
    ['Menu', menu],
  ]);
}
