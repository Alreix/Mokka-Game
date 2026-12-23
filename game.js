'use strict';

// A scene request is invalidated whenever a different overlay replaces it.
// The loader's generation protects its cache; this generation protects gameplay.
let sceneRequestId = 0;
let pendingLevelStart = null;
function invalidateSceneRequest() { sceneRequestId++; pendingLevelStart = null; }
function prepareScene(method, ...args) {
  try {
    const loader = typeof MOKKA_ASSETS === 'undefined' ? null : MOKKA_ASSETS;
    return Promise.resolve(loader?.[method]?.(...args) ?? { stale: false, errors: [] })
      .catch(error => ({ stale: false, errors: [String(error)] }));
  } catch (error) { return Promise.resolve({ stale: false, errors: [String(error)] }); }
}
function requestLevelStart(index) {
  if (!Number.isInteger(index) || index < 0 || index >= levels.length) return Promise.resolve(false);
  if (pendingLevelStart?.index === index) return pendingLevelStart.promise;
  globalThis.MOKKA_AUDIO?.setScene(`loading:${index}`, {carry:['world.portal-enter','world.level-complete']});
  playMusic(`level${index + 1}`);
  showMessageScreen('Chargement…', 'Préparation du niveau.', [['Menu', menu]], 'loading');
  mode = 'transition';
  heldKeys.clear(); pressedKeys.clear();
  const token = sceneRequestId;
  const promise = prepareScene('prepareLevel', index).then(report => {
    if (token !== sceneRequestId || mode !== 'transition') return false;
    pendingLevelStart = null;
    if (report.stale) { showLevelIntro(index); return false; }
    if (report.errors?.length) console.warn('Some level art is unavailable; using existing fallbacks.', report.errors);
    startLevel(index);
    return true;
  });
  pendingLevelStart = { index, promise };
  return promise;
}

// Initialize all entities and platforms for a level (synchronous simulation only).
function startLevel(index) {
  if (!Number.isInteger(index) || index < 0 || index >= levels.length) return;
  invalidateSceneRequest();
  clearFeedback();
  globalThis.MOKKA_AUDIO?.setScene(`level:${index}`, {carry:['world.portal-enter','world.level-complete']});
  currentLevelIndex = index;
  checkpoint = 80;
  levelSnapshot = null;
  playMusic(`level${index + 1}`);
  worldWidth = index === 4 ? VIEWPORT_WIDTH : 3500;
  cameraOffset = 0;
  levelElapsed = 0;
  bossShieldActive = true;
  bossPhase = 1;
  activePlayer = createPlayer(levels[index][1], 80);
  partner = index === 4 ? createPlayer('coline', 140) : null;
  battleState = null;
  projectiles = [];
  heartPickups = [];
  particles = [];
  enemies = [];
  platforms = [];
  if (index === 4) {
    enemies = [createEnemy('lord', 650)];
    battleState = {
      actionIndex: 0,
      bossTurns: 0,
      shieldHits: 0,
      announcedAttack: null,
      animations: [],
      resolving: false,
      phase: 'select',
      phaseRemaining: 0,
      payload: null,
      actionRects: [],
      message: 'Vous osez défier votre souverain ?',
    };
  } else {
    let layout = levelLayouts[index];
    for (let spawnIndex = 0; spawnIndex < layout.enemyOrder.length; spawnIndex++) {
      let enemyActor = createEnemy(layout.enemyOrder[spawnIndex], 340 + spawnIndex * 245, spawnIndex === layout.enemyOrder.length - 1);
      let platformIndex = layout.enemyPlatforms[spawnIndex];
      if (platformIndex >= 0 && !enemyActor.isFlying) {
        let platform = layout.platforms[platformIndex];
        enemyActor.positionX = 220 + platformIndex * 250 + (platform[1] - enemyActor.width) / 2;
        enemyActor.positionY = platform[0] - enemyActor.height;
        enemyActor.origin = enemyActor.positionX;
        enemyActor.isSentry = true;
        enemyActor.platformMinX = 220 + platformIndex * 250;
        enemyActor.platformMaxX = enemyActor.platformMinX + platform[1] - enemyActor.width;
      }
      enemies.push(enemyActor);
    }
    for (let spawnIndex = 0; spawnIndex < layout.platforms.length; spawnIndex++)
      platforms.push({
        positionX: 220 + spawnIndex * 250,
        positionY: layout.platforms[spawnIndex][0],
        width: layout.platforms[spawnIndex][1],
        glitching: index === 3 && spawnIndex % 3 === 2,
        phase: spawnIndex * 0.68,
        warning: false,
        disabled: false,
      });
  }
  if (index === 4) {
    battleState.announcedAttack = getNextBossAttack();
  }
  mode = index === 4 ? 'battle' : 'play';
  if (index === 4) emitGameEvent('boss.intro');
  overlay.style.display = 'none';
  heldKeys.clear();
  pressedKeys.clear();
  if (index !== 4) showNotice(levelMechanicTips[index]);
  createLevelSnapshot();
}

function createLevelSnapshot() {
  levelSnapshot = {
    activePlayer: { ...createPlayer(levels[currentLevelIndex][1], 80) },
    partner: currentLevelIndex === 4 ? { ...createPlayer('coline', 140) } : null,
    enemies: enemies.map(snapshotPlatformEnemy),
    platforms: platforms.map((platform) => ({ ...platform })),
  };
}

// Keep the final death frame visible before opening the persistent Game Over screen.
let defeatAnimationRemaining = 0;
function beginPlatformDefeat(actorEntity) {
  if (mode !== 'play') return;
  mode = 'defeat-animation';
  actorEntity.lives = 0;
  actorEntity.state = 'death';
  actorEntity.animationTime = 0;
  actorEntity.attack = 0;
  actorEntity.velocityX = 0;
  heldKeys.clear();
  pressedKeys.clear();
  const deathSheet = spriteSheets.get(`${actorEntity.id}/death`);
  defeatAnimationRemaining = deathSheet?.image?.complete && deathSheet.image.naturalWidth
    ? deathSheet.frameCount / deathSheet.framesPerSecond + 0.15 : 0.55;
  globalThis.MOKKA_AUDIO?.setScene('defeat', {carry:['hero.death']});
  playMusic('defeat');
}

function respawnAfterDefeat() {
  if (!levelSnapshot) {
    requestLevelStart(currentLevelIndex);
    return;
  }
  clearFeedback();
  globalThis.MOKKA_AUDIO?.setScene(`level:${currentLevelIndex}`);
  activePlayer = { ...levelSnapshot.activePlayer };
  activePlayer.positionX = Math.max(
    0,
    Math.min(checkpoint, worldWidth - activePlayer.width)
  );
  activePlayer.positionY = FLOOR_Y - activePlayer.height;
  activePlayer.velocityX = 0;
  activePlayer.velocityY = 0;
  activePlayer.direction = 1;
  activePlayer.isGrounded = true;
  activePlayer.isCrouching = false;
  activePlayer.jumpsRemaining = 2;
  activePlayer.lives = 3;
  activePlayer.invulnerabilityTime = 2;
  activePlayer.attack = 0;
  activePlayer.meleeHitIds = [];
  activePlayer.state = 'idle';
  activePlayer.animationTime = 0;
  partner = levelSnapshot.partner ? { ...levelSnapshot.partner } : null;
  if (partner) {
    partner.positionY = FLOOR_Y - partner.height;
    partner.velocityX = 0;
    partner.velocityY = 0;
    partner.isGrounded = true;
    partner.lives = 3;
    partner.invulnerabilityTime = 2;
    partner.state = 'idle';
  }
  enemies = levelSnapshot.enemies.map(snapshotPlatformEnemy);
  platforms = levelSnapshot.platforms.map((platform) => ({ ...platform }));
  projectiles = [];
  heartPickups = [];
  particles = [];
  levelElapsed = 0;
  bossShieldActive = true;
  bossPhase = 1;
  cameraOffset = Math.max(0, Math.min(worldWidth - VIEWPORT_WIDTH, activePlayer.positionX - VIEWPORT_WIDTH * 0.38));
  heldKeys.clear();
  pressedKeys.clear();
  mode = 'play';
  overlay.style.display = 'none';
  playMusic(`level${currentLevelIndex + 1}`);
  showNotice('Protection temporaire !');
}

function hazardStageAt(hazard, elapsed) {
  const cycle = (elapsed + hazard.offset) % hazard.period;
  if (cycle >= hazard.period - hazard.active) return 'active';
  if (cycle >= hazard.period - hazard.active - hazard.warning) return 'warning';
  return 'idle';
}

function updateLevelMechanics(deltaTime) {
  const previousElapsed = levelElapsed;
  levelElapsed += deltaTime;
  for (const hazard of levelHazards[currentLevelIndex] || []) {
    if (hazard.positionX + hazard.width < cameraOffset || hazard.positionX > cameraOffset + VIEWPORT_WIDTH) continue;
    const next = hazardStageAt(hazard, levelElapsed);
    if (next !== 'idle' && next !== hazardStageAt(hazard, previousElapsed)) emitGameEvent('world.hazard-' + next, {id: hazard.type});
  }
  for (let platform of platforms) {
    if (!platform.glitching) continue;
    let cycle = (levelElapsed + platform.phase) % 4.8;
    const previouslyDisabled = platform.disabled;
    platform.warning = cycle >= 3.25 && cycle < 4.15;
    platform.disabled = cycle >= 4.15;
    if (platform.disabled !== previouslyDisabled && platform.positionX + platform.width >= cameraOffset && platform.positionX <= cameraOffset + VIEWPORT_WIDTH) emitGameEvent('world.platform-move');
  }
}

function isHazardActive(hazard) {
  let cycle = (levelElapsed + hazard.offset) % hazard.period;
  return cycle >= hazard.period - hazard.active;
}

function showBattlePause() {
  emitGameEvent('ui.pause');
  suspendAudio();
  battleState.pausedResolving = battleState.resolving;
  battleState.pausedPhase = battleState.phase;
  battleState.resolving = false;
  battleState.phase = 'paused';
  showMessageScreen('Pause', 'La conquête du monde peut attendre.', [
    [
      'Reprendre',
      () => {
        mode = 'battle';
        battleState.phase = battleState.pausedPhase || 'select';
        battleState.resolving = Boolean(battleState.pausedResolving);
        resumeAudio();
        emitGameEvent('ui.resume');
        overlay.style.display = 'none';
        heldKeys.clear();
        pressedKeys.clear();
      },
    ],
    ['Menu', menu],
  ], 'pause');
}

// Use the sprite manifest for one-shot battle animation lengths.
function battleAnimationDuration(actorEntity, state) {
  const spriteState = actorEntity.id === 'lord' || state === 'victory' ? state : state === 'idle' ? 'back' : `back-${state}`;
  const sheet = spriteSheets.get(`${actorEntity.id}/${spriteState}`);
  const natural = sheet ? sheet.frameCount / sheet.framesPerSecond : 0.5;
  const minimum = state === 'attack' ? (actorEntity.id === 'lord' ? 1.5 : 1.2) : state === 'special' ? 2 : state === 'guard' ? 1 : 0;
  return Math.max(natural, minimum);
}

const BATTLE_MESSAGE_SECONDS = Object.freeze({ action: 2.5, special: 3.5, phase: 4 });

const BOSS_PREPARATION_SECONDS = 1.8;

const bossPhaseAttacks = [
  { basic: 'Coup de patte royal', special: 'Laser du pointeur rouge', dialogue: 'Vous osez défier votre souverain ?' },
  { basic: 'Combo de griffes', special: 'Pluie de notifications', dialogue: 'MiaouGPT, active le protocole de destruction des humains !' },
  { basic: 'Paw-pocalypse', special: 'Gamelle orbitale', dialogue: 'POUR LA GLOIRE DE LA GAMELLE ÉTERNELLE !' },
];

// Snapshot the upcoming counterattack so a phase change cannot alter it mid-turn.
function getNextBossAttack() {
  const special = (battleState.bossTurns + 1) % 3 === 0;
  const phase = bossPhase;
  const targets = special && phase === 2
    ? [activePlayer, partner].filter((actorEntity) => actorEntity?.lives > 0)
    : [activePlayer];
  return {
    name: bossPhaseAttacks[phase - 1][special ? 'special' : 'basic'],
    targets,
    damage: special && phase !== 2 ? 1 : 0.5,
    special,
  };
}

function battleActionAvailable(actionIndex) {
  if (activePlayer.lives <= 0) return false;
  if (actionIndex === 1) return activePlayer.specialUses > 0;
  if (actionIndex === 2) return activePlayer.items > 0 && activePlayer.lives < activePlayer.maxLives;
  return true;
}

// Update the turn-based final battle separately from platforming levels.
function updateBattle(deltaTime) {
  if (pressedKeys.has('p')) {
    showBattlePause();
    return;
  }
  for (const actorEntity of [activePlayer, partner]) {
    if (actorEntity && (actorEntity.lives > 0 || actorEntity.state === 'death')) actorEntity.animationTime += deltaTime;
  }
  const boss = enemies[0];
  if (boss && (boss.health > 0 || boss.state === 'death')) boss.animationTime += deltaTime;
  for (const animation of battleState.animations) {
    animation.remaining -= deltaTime;
    if (animation.remaining <= 0 && animation.actor.state === animation.state) {
      animation.actor.state = (animation.actor.lives !== undefined && animation.actor.lives <= 0) ||
        (animation.actor.health !== undefined && animation.actor.health <= 0) ? 'death' : 'idle';
    }
  }
  battleState.animations = battleState.animations.filter((animation) => animation.remaining > 0);

  if (battleState.resolving) {
    battleState.phaseRemaining -= deltaTime;
    if (battleState.phaseRemaining <= 0) resolveBattleSequenceStep();
    return;
  }
  const previousAction = battleState.actionIndex;
  if (pressedKeys.has('arrowup') || pressedKeys.has('arrowdown')) battleState.actionIndex = (battleState.actionIndex + 2) % 4;
  if (pressedKeys.has('arrowleft') || pressedKeys.has('arrowright')) battleState.actionIndex = battleState.actionIndex % 2 ? battleState.actionIndex - 1 : battleState.actionIndex + 1;
  if (battleState.actionIndex !== previousAction) emitGameEvent('ui.move');
  if (pressedKeys.has('enter') || pressedKeys.has(' ')) performBattleAction();
}

function animateBattleActor(actorEntity, state, duration = battleAnimationDuration(actorEntity, state)) {
  battleState.animations = battleState.animations.filter((animation) => animation.actor !== actorEntity);
  actorEntity.state = (actorEntity.lives !== undefined && actorEntity.lives <= 0) ||
    (actorEntity.health !== undefined && actorEntity.health <= 0) ? 'death' : state;
  actorEntity.animationTime = 0;
  battleState.animations.push({ actor: actorEntity, state: actorEntity.state, remaining: duration });
}

function updateBossBattlePhase(boss) {
  if (boss.health <= 0) return null;
  const nextPhase = boss.health <= 12 ? 3 : boss.health <= 24 ? 2 : 1;
  if (nextPhase === bossPhase) return null;
  bossPhase = nextPhase;
  emitGameEvent('boss.phase-change', { phase: nextPhase });
  bossShieldActive = true;
  battleState.shieldHits = 0;
  boss.stunTime = 0;
  return bossPhaseAttacks[nextPhase - 1].dialogue;
}

function finishBossBattle() {
  if (battleState.phase === 'victoryCelebration') return;
  battleState.phase = 'victoryCelebration';
  battleState.phaseRemaining = 4;
  battleState.resolving = true;
  battleState.message = 'Victoire ! Lord Moka est vaincu !';
  globalThis.MOKKA_AUDIO?.setScene('battle-victory');
  stopMusic();
  emitGameEvent('ui.victory');
  for (const actor of [activePlayer, partner]) if (actor?.lives > 0) {
    animateBattleActor(actor, 'victory', 4);
    actorEvent('hero.victory', actor);
  }
}

function loseBossBattle() {
  globalThis.MOKKA_AUDIO?.setScene('defeat', {carry:['hero.death']});
  emitGameEvent('ui.defeat');
  playMusic('defeat');
  showMessageScreen('Équipe K.O.', 'Lord Moka a remporté le combat. Il est temps de retenter votre chance !', [
    ['Réessayer', () => requestLevelStart(4)],
    ['Menu', menu],
  ], 'defeat');
}

function advanceBattleTurn(message) {
  activePlayer.guarding = false;
  partner.guarding = false;
  if (activePlayer.lives <= 0 && partner.lives <= 0) {
    loseBossBattle();
    return;
  }
  if (partner.lives > 0) [activePlayer, partner] = [partner, activePlayer];
  battleState.resolving = false;
  battleState.phase = 'select';
  battleState.phaseRemaining = 0;
  battleState.payload = null;
  battleState.actionIndex = 0;
  battleState.announcedAttack = getNextBossAttack();
  battleState.message = message;
}

function applyBattleActionImpact() {
  const boss = enemies[0];
  const payload = battleState.payload;
  const actorEntity = payload.actor;
  const actorName = actorEntity.id === 'alex' ? 'Alex' : 'Coline';
  if (payload.actionIndex === 0 || payload.actionIndex === 1) {
    const shieldWasActive = bossShieldActive;
    const colineSpecial = payload.actionIndex === 1 && actorEntity.id === 'coline';
    if (colineSpecial) {
      bossShieldActive = false;
      battleState.shieldHits = 0;
    }
    const baseDamage = actorEntity.id === 'alex' ? 5 : 4;
    const damage = payload.actionIndex === 1
      ? (bossShieldActive ? 4 : 5)
      : (bossShieldActive ? 2 : baseDamage);
    damageEnemy(boss, damage);
    boss.health = Math.max(0, boss.health);
    if (boss.health > 0) animateBattleActor(boss, 'hurt');
    else animateBattleActor(boss, 'death');
    if (bossShieldActive) {
      battleState.shieldHits++;
      if (battleState.shieldHits >= 3) {
        bossShieldActive = false;
        battleState.shieldHits = 0;
      }
    }
    if (shieldWasActive) emitGameEvent(bossShieldActive ? 'boss.shield-hit' : 'boss.shield-break', {
      effect: bossShieldActive ? 'shield-hit' : 'shield-break', battle: true, x: 745, y: 189 });
    emitGameEvent(boss.health > 0 ? 'boss.hurt' : 'boss.death', {}, boss.health <= 0 ? [260, 0.15] : null);
    payload.skipCounter = payload.actionIndex === 1 && actorEntity.id === 'alex';
    battleState.message = colineSpecial
      ? `Coline lance à MiaouGPT : DANS TA FACE ! Bouclier brisé, ${damage} dégâts à Moka.`
      : payload.skipCounter
        ? `Alex : PAR LA FORCE DE TONI… EWWW 🤌 ! ${damage} dégâts.`
        : `${actorName} attaque : ${damage} dégâts.`;
  } else if (payload.actionIndex === 2) {
    actorEntity.lives = Math.min(actorEntity.maxLives, actorEntity.lives + 1);
    emitGameEvent('world.health-kit', {id: actorEntity.id, effect: 'heal', battle: true, x: actorEntity.id === 'alex' ? 192.5 : 317.5, y: 263});
    battleState.message = `${actorName} récupère un cœur.`;
  } else {
    actorEntity.guarding = true;
    actorEvent('hero.guard', actorEntity);
    battleState.message = `${actorName} se protège.`;
  }
  payload.phaseDialogue = updateBossBattlePhase(boss);
}

function beginBossCounter() {
  const boss = enemies[0];
  const payload = battleState.payload;
  if (boss.health <= 0) {
    battleState.phase = 'bossDeath';
    battleState.phaseRemaining = Math.max(0.1, battleAnimationDuration(boss, 'death') - payload.duration / 2);
    return;
  }
  if (payload.skipCounter || boss.stunTime > 0) {
    boss.stunTime = 0;
    payload.actor.guarding = false;
    emitGameEvent('boss.stunned');
    battleState.message = 'Lord Moka manque son tour.';
    battleState.phase = 'turnPause';
    battleState.phaseRemaining = BATTLE_MESSAGE_SECONDS.action;
    return;
  }
  battleState.phase = 'bossAnnouncement';
  battleState.phaseRemaining = BOSS_PREPARATION_SECONDS;
  battleState.message = `Lord Moka prépare ${payload.announcement.name} !`;
}

function startBossWindup() {
  const boss = enemies[0];
  const payload = battleState.payload;
  battleState.phase = 'bossWindup';
  payload.counterDuration = battleAnimationDuration(boss, payload.announcement.special ? 'special' : 'attack');
  battleState.phaseRemaining = payload.counterDuration / 2;
  animateBattleActor(boss, payload.announcement.special ? 'special' : 'attack', payload.counterDuration);
  emitGameEvent('boss.windup', {attack: payload.announcement.name});
  battleState.message = `Lord Moka prépare ${payload.announcement.name} !`;
}

function resolveBossCounter() {
  const payload = battleState.payload;
  const announcement = payload.announcement;
  battleState.bossTurns++;
  emitGameEvent('boss.attack', { attack: announcement.name }, [100, 0.2]);
  const results = [];
  for (const target of announcement.targets) {
    if (target.lives <= 0) continue;
    const name = target.id === 'alex' ? 'Alex' : 'Coline';
    if (target.guarding) {
      actorEvent('common.hit-blocked', target);
      results.push(`${name} bloque l’attaque.`);
    }
    else {
      target.lives = Math.max(0, target.lives - announcement.damage);
      animateBattleActor(target, target.lives <= 0 ? 'death' : 'hurt');
      actorEvent(target.lives <= 0 ? 'hero.death' : 'hero.hurt', target);
      results.push(`${name} perd ${announcement.damage} cœur${target.lives <= 0 ? ' et tombe K.O.' : ''}.`);
    }
    target.guarding = false;
  }
  activePlayer.guarding = false;
  partner.guarding = false;
  battleState.message = `${announcement.name} ! ${results.join(' ')}`;
}

function resolveBattleSequenceStep() {
  const payload = battleState.payload;
  if (!battleState.resolving || (!payload && battleState.phase !== 'victoryCelebration')) return;
  switch (battleState.phase) {
    case 'playerWindup':
      applyBattleActionImpact();
      battleState.phase = 'playerRecovery';
      battleState.phaseRemaining = payload.duration / 2;
      break;
    case 'playerRecovery':
      battleState.phase = 'playerRead';
      battleState.phaseRemaining = Math.max(0, (payload.actionIndex === 1 ? BATTLE_MESSAGE_SECONDS.special : BATTLE_MESSAGE_SECONDS.action) - payload.duration / 2);
      break;
    case 'playerRead':
      if (payload.phaseDialogue) {
        battleState.message = payload.phaseDialogue;
        payload.phaseDialogue = null;
        battleState.phase = 'phaseDialogue';
        battleState.phaseRemaining = BATTLE_MESSAGE_SECONDS.phase;
      } else beginBossCounter();
      break;
    case 'phaseDialogue':
      beginBossCounter();
      break;
    case 'bossAnnouncement':
      startBossWindup();
      break;
    case 'bossWindup':
      resolveBossCounter();
      battleState.phase = 'bossRecovery';
      battleState.phaseRemaining = Math.max(payload.counterDuration / 2,
        activePlayer.lives <= 0 && partner.lives <= 0 ? battleAnimationDuration(activePlayer, 'death') : 0);
      payload.recoveryDuration = battleState.phaseRemaining;
      break;
    case 'bossRecovery':
      battleState.phase = 'bossRead';
      battleState.phaseRemaining = Math.max(0, (payload.announcement.special ? BATTLE_MESSAGE_SECONDS.special : BATTLE_MESSAGE_SECONDS.action) - payload.recoveryDuration);
      break;
    case 'bossRead':
    case 'turnPause':
      advanceBattleTurn(battleState.message);
      break;
    case 'bossDeath':
      finishBossBattle();
      break;
    case 'victoryCelebration':
      showEndingCinematic();
      break;
  }
}

function performBattleAction() {
  const boss = enemies[0];
  if (!boss || boss.health <= 0 || battleState.resolving || mode !== 'battle') return;
  const actionIndex = battleState.actionIndex;
  if (!battleActionAvailable(actionIndex)) {
    emitGameEvent('ui.error');
    battleState.message = actionIndex === 1 ? 'Plus de pouvoir spécial.' : 'Objet de soin indisponible.';
    return;
  }
  emitGameEvent('ui.select');
  const actorEntity = activePlayer;
  if (actionIndex === 1) actorEntity.specialUses--;
  if (actionIndex === 2) actorEntity.items--;
  const animation = actionIndex === 0 ? 'attack' : actionIndex === 3 ? 'guard' : 'special';
  const duration = actionIndex === 2 ? 1 : battleAnimationDuration(actorEntity, animation);
  animateBattleActor(actorEntity, animation, duration);
  battleState.resolving = true;
  battleState.phase = 'playerWindup';
  battleState.phaseRemaining = duration / 2;
  battleState.payload = {
    actor: actorEntity,
    actionIndex,
    duration,
    announcement: battleState.announcedAttack,
    skipCounter: false,
    phaseDialogue: null,
  };
  if (actionIndex === 0) actorEvent('hero.melee', actorEntity);
  if (actionIndex === 1) actorEvent('hero.special', actorEntity);
  battleState.message = actorEntity.id === 'coline' && actionIndex === 1
    ? 'Coline prépare DANS TA FACE !'
    : `${actorEntity.id === 'alex' ? 'Alex' : 'Coline'} prépare son action.`;
}

// Offensive bounds calibrated to the visible melee sprites (62 x 80 at standing size).
function getMeleeHitbox(actor) {
  const isAlex = actor.id === 'alex';
  const centerX = actor.positionX + actor.width / 2;
  const scaleY = (actor.height + 8) / 80;
  const reach = (actor.width + 20) * (isAlex ? 65 : 90) / 190;
  const top = isAlex ? 4 : 24;
  const bottom = isAlex ? 39 : 47;
  return {
    positionX: actor.direction < 0 ? centerX - reach : centerX,
    positionY: actor.positionY - 8 + top * scaleY,
    width: reach,
    height: (bottom - top) * scaleY,
  };
}

function applyMeleeAttack() {
  if (activePlayer.state !== 'melee' || activePlayer.attack > 0.28 || activePlayer.attack < 0.12) return;
  if (!Array.isArray(activePlayer.meleeHitIds)) activePlayer.meleeHitIds = [];
  const hitbox = getMeleeHitbox(activePlayer);
  const playerCenterX = activePlayer.positionX + activePlayer.width / 2;
  for (let enemyActor of enemies) {
    if (enemyActor.health <= 0 || activePlayer.meleeHitIds.includes(enemyActor)) continue;
    const enemyCenterX = enemyActor.positionX + enemyActor.width / 2;
    if ((enemyCenterX - playerCenterX) * activePlayer.direction < 0) continue;
    if (!rectanglesOverlap(hitbox, enemyActor)) continue;
    activePlayer.meleeHitIds.push(enemyActor);
    damageEnemy(enemyActor, 2);
  }
}

function updateHeartPickups(deltaTime) {
  for (let pickup of heartPickups) {
    if (pickup.collected) continue;
    pickup.floatTime = (pickup.floatTime || 0) + deltaTime;
    if (pickup.grounded) {
      let pickupBottom = pickup.positionY + pickup.height;
      let isOnFloor = Math.abs(pickupBottom - FLOOR_Y) <= 1;
      let isOnEnabledPlatform = platforms.some((platform) =>
        !platform.disabled &&
        Math.abs(pickupBottom - platform.positionY) <= 1 &&
        pickup.positionX + pickup.width > platform.positionX &&
        pickup.positionX < platform.positionX + platform.width
      );
      if (!isOnFloor && !isOnEnabledPlatform) pickup.grounded = false;
    }
    if (!pickup.grounded) {
      let previousBottom = pickup.positionY + pickup.height;
      pickup.velocityY = (pickup.velocityY || 0) + 1250 * deltaTime;
      pickup.positionY += pickup.velocityY * deltaTime;
      pickup.grounded = false;
      for (let platform of platforms) {
        if (platform.disabled) continue;
        let isAbovePlatform = previousBottom <= platform.positionY + 1;
        let isOnPlatform = pickup.positionY + pickup.height >= platform.positionY;
        let isOverPlatform = pickup.positionX + pickup.width > platform.positionX && pickup.positionX < platform.positionX + platform.width;
        if (pickup.velocityY >= 0 && isAbovePlatform && isOnPlatform && isOverPlatform) {
          pickup.positionY = platform.positionY - pickup.height;
          pickup.velocityY = 0;
          pickup.grounded = true;
        }
      }
      if (pickup.positionY + pickup.height >= FLOOR_Y) {
        pickup.positionY = FLOOR_Y - pickup.height;
        pickup.velocityY = 0;
        pickup.grounded = true;
      }
    }
    pickup.groundedVisualOffset = pickup.grounded ? Math.sin(pickup.floatTime * 3) * 3 : 0;
  }
  heartPickups = heartPickups.filter((pickup) => !pickup.collected && pickup.positionY < FLOOR_Y + 160);
}

// Update menus, controls, actors, enemies, projectiles, and level progress.
function updateGame(deltaTime) {
  if (mode === 'defeat-animation' || (['play', 'battle'].includes(mode) && !pressedKeys.has('p'))) {
    gameTime += deltaTime;
    updateFeedback(deltaTime);
  }
  if (mode === 'defeat-animation') {
    activePlayer.animationTime += deltaTime;
    defeatAnimationRemaining -= deltaTime;
    if (defeatAnimationRemaining <= 0) showPlatformGameOver();
    return;
  }
  if (mode === 'battle') {
    updateBattle(deltaTime);
    return;
  }
  if (mode !== 'play') return;
  if (pressedKeys.has('p')) {
    emitGameEvent('ui.pause');
    suspendAudio();
    showMessageScreen('Pause', 'La conquête du monde peut attendre.', [
      [
        'Reprendre',
        () => {
          mode = 'play';
          resumeAudio();
          emitGameEvent('ui.resume');
          pressedKeys.clear();
          overlay.style.display = 'none';
          heldKeys.clear();
        },
      ],
      ['Menu', menu],
    ], 'pause');
    return;
  }
  updateLevelMechanics(deltaTime);
  if (activePlayer.isGrounded) activePlayer.jumpsRemaining = 2;
  for (let actorEntity of [activePlayer, partner].filter(Boolean)) {
    actorEntity.cooldown = Math.max(0, actorEntity.cooldown - deltaTime);
    actorEntity.invulnerabilityTime = Math.max(0, actorEntity.invulnerabilityTime - deltaTime);
    actorEntity.attack = Math.max(0, actorEntity.attack - deltaTime);
    actorEntity.animationTime += deltaTime;
  }
  let wantsCrouch = heldKeys.has('s') || heldKeys.has('arrowdown');
  if (wantsCrouch && activePlayer.isGrounded && !activePlayer.isCrouching) {
    activePlayer.positionY += activePlayer.standingHeight - activePlayer.crouchingHeight;
    activePlayer.height = activePlayer.crouchingHeight;
    activePlayer.isCrouching = true;
  } else if ((!wantsCrouch || !activePlayer.isGrounded) && activePlayer.isCrouching) {
    activePlayer.positionY -= activePlayer.standingHeight - activePlayer.crouchingHeight;
    activePlayer.height = activePlayer.standingHeight;
    activePlayer.isCrouching = false;
  }
  let movementDirection =
    (heldKeys.has('arrowright') || heldKeys.has('d') ? 1 : 0) -
    (heldKeys.has('arrowleft') || heldKeys.has('q') ? 1 : 0);
  activePlayer.velocityX = movementDirection * 250;
  if (activePlayer.velocityX) activePlayer.direction = Math.sign(activePlayer.velocityX);
  applyMeleeAttack();
  if ((pressedKeys.has(' ') || pressedKeys.has('arrowup') || pressedKeys.has('z')) && activePlayer.jumpsRemaining > 0) {
    let isDoubleJump = activePlayer.jumpsRemaining === 1;
    activePlayer.jumpsRemaining--;
    activePlayer.velocityY = isDoubleJump ? -510 : -570;
    activePlayer.isGrounded = false;
    activePlayer.state = 'jump';
    activePlayer.animationTime = 0;
    actorEvent(isDoubleJump ? 'hero.double-jump' : 'hero.jump', activePlayer, {}, [isDoubleJump ? 520 : 320, 0.08]);
    if (isDoubleJump) spawnImpactParticles(activePlayer.positionX + activePlayer.width / 2, activePlayer.positionY + activePlayer.height, '#8de6ff');
  }
  if (!activePlayer.attack)
    activePlayer.state = activePlayer.isCrouching ? 'crouch' : !activePlayer.isGrounded ? 'jump' : activePlayer.velocityX ? 'run' : 'idle';
  if (pressedKeys.has('f') && activePlayer.attack <= 0) {
    activePlayer.attack = 0.27;
    activePlayer.state = 'attack';
    activePlayer.animationTime = 0;
    fireProjectile(activePlayer, false, 520, activePlayer.id === 'alex' ? '#ffca73' : '#8de6ff');
  }
  if (pressedKeys.has('g') && activePlayer.attack <= 0) {
    activePlayer.attack = 0.4;
    activePlayer.state = 'melee';
    activePlayer.animationTime = 0;
    activePlayer.meleeHitIds = [];
    actorEvent('hero.melee', activePlayer);
  }
  if (pressedKeys.has('e')) activateSpecialPower();
  const wasGrounded = activePlayer.isGrounded;
  applyPhysics(activePlayer, deltaTime);
  if (!wasGrounded && activePlayer.isGrounded) actorEvent('hero.land', activePlayer, { effect: 'landing', y: activePlayer.positionY + activePlayer.height });
  if (activePlayer.isGrounded) activePlayer.jumpsRemaining = 2;
  for (let hazard of levelHazards[currentLevelIndex]) {
    if (!isHazardActive(hazard)) continue;
    if (hazard.type === 'electric-floor' && (!activePlayer.isGrounded || activePlayer.positionY + activePlayer.height < FLOOR_Y - 1)) continue;
    if (hazard.type === 'wifi-pulse' && activePlayer.isCrouching) continue;
    if (rectanglesOverlap(activePlayer, hazard)) damagePlayer(activePlayer, 0.5, 'electric');
    if (mode !== 'play') return;
  }
  if (currentLevelIndex !== 4 && activePlayer.positionX > 1750 && checkpoint === 80) {
  checkpoint = 1750;
  emitGameEvent('world.checkpoint');
  createLevelSnapshot();
  showNotice('Checkpoint !');

  }
  updatePlatformEnemies(deltaTime);
  if (mode !== 'play') return;
  for (let projectile of projectiles) {
    projectile.positionX += projectile.velocityX * deltaTime;
    projectile.positionY += projectile.velocityY * deltaTime + (projectile.gravity || 0) * deltaTime * deltaTime / 2;
    projectile.velocityY += (projectile.gravity || 0) * deltaTime;
    projectile.life -= deltaTime;
    if (projectile.positionX < -100 || projectile.positionX > worldWidth + 100 ||
        projectile.positionY < -200 || projectile.positionY > FLOOR_Y + 160) projectile.life = 0;
    if (projectile.life <= 0) continue;
    if (projectile.hostile) {
      for (let actorEntity of [activePlayer, partner].filter(Boolean))
        if (actorEntity.lives > 0 && rectanglesOverlap(projectile, actorEntity)) {
          emitGameEvent('common.projectile-impact', {effect: actorEntity.invulnerabilityTime > 0 ? 'impact' : undefined, x: projectile.positionX+projectile.width/2, y: projectile.positionY+projectile.height/2});
          let projectileDamage = Number.isFinite(projectile.damage) && projectile.damage > 0 ? projectile.damage : 0.5;
          damagePlayer(actorEntity, projectileDamage);
          if (mode !== 'play') return;
          projectile.life = 0;
          break;
        }
    } else
      for (let enemyActor of enemies)
        if (enemyActor.health > 0 && rectanglesOverlap(projectile, enemyActor)) {
          emitGameEvent('common.projectile-impact', {x: projectile.positionX+projectile.width/2, y: projectile.positionY+projectile.height/2});
          damageEnemy(enemyActor, projectile.damage);
          projectile.life = 0;
          break;
        }
  }
  projectiles = projectiles.filter((projectile) => projectile.life > 0);
  updateHeartPickups(deltaTime);
  for (let pickup of heartPickups) {
    for (let actorEntity of [activePlayer, partner].filter(Boolean)) {
      if (
        actorEntity.lives > 0 &&
        actorEntity.lives < actorEntity.maxLives &&
        rectanglesOverlap(actorEntity, pickup)
      ) {
        actorEntity.lives = Math.min(actorEntity.maxLives, actorEntity.lives + pickup.healing);
        pickup.collected = true;
        showNotice('Valise de soin récupérée !');
        actorEvent('world.health-kit', actorEntity, {effect: 'heal'}, [660, 0.12]);
        break;
      }
    }
  }
  heartPickups = heartPickups.filter((pickup) => !pickup.collected);
  for (let particle of particles) {
    particle.positionX += particle.velocityX * deltaTime;
    particle.positionY += particle.velocityY * deltaTime;
    particle.velocityY += 400 * deltaTime;
    particle.life -= deltaTime;
  }
  particles = particles.filter((particle) => particle.life > 0);
  cameraOffset = Math.max(0, Math.min(worldWidth - VIEWPORT_WIDTH, activePlayer.positionX - VIEWPORT_WIDTH * 0.38));
  if (mode !== 'play') return;
  if (activePlayer.positionX > worldWidth - 110) {
    if (enemies.some((enemyActor) => enemyActor.health > 0)) {
      const remaining = enemies.filter((enemyActor) => enemyActor.health > 0).length;
      showNotice(`Portail verrouillé : ${remaining} ennemi${remaining > 1 ? 's' : ''} à neutraliser !`);
      activePlayer.positionX = worldWidth - 120;
    } else {
      emitGameEvent('world.portal-enter');
      emitGameEvent('world.level-complete');
      showLevelIntro(currentLevelIndex + 1);
    }
  }
}

// Run the game loop with a bounded frame delta time.
function gameLoop(timestamp) {
  let deltaTime = Math.min(0.033, (timestamp - previousTimestamp) / 1000 || 0);
  previousTimestamp = timestamp;
  updateGame(deltaTime);
  renderGame();
  pressedKeys.clear();
  requestAnimationFrame(gameLoop);
}
menu();
requestAnimationFrame(gameLoop);
