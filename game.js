'use strict';

// Initialize all entities and platforms for a level.
function startLevel(index) {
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
  if (index === 4) battleState.announcedAttack = getNextBossAttack();
  mode = index === 4 ? 'battle' : 'play';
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
    enemies: enemies.map((enemyActor) => ({ ...enemyActor })),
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
  playMusic('defeat');
}

function respawnAfterDefeat() {
  if (!levelSnapshot) {
    startLevel(currentLevelIndex);
    return;
  }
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
  enemies = levelSnapshot.enemies.map((enemyActor) => ({ ...enemyActor }));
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

function updateLevelMechanics(deltaTime) {
  levelElapsed += deltaTime;
  for (let platform of platforms) {
    if (!platform.glitching) continue;
    let cycle = (levelElapsed + platform.phase) % 4.8;
    platform.warning = cycle >= 3.25 && cycle < 4.15;
    platform.disabled = cycle >= 4.15;
  }
}

function isHazardActive(hazard) {
  let cycle = (levelElapsed + hazard.offset) % hazard.period;
  return cycle >= hazard.period - hazard.active;
}

function showBattlePause() {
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
        overlay.style.display = 'none';
        heldKeys.clear();
        pressedKeys.clear();
      },
    ],
    ['Menu', menu],
  ]);
}

// Use the sprite manifest for one-shot battle animation lengths.
function battleAnimationDuration(actorEntity, state) {
  const spriteState = actorEntity.id === 'lord' ? state : state === 'idle' ? 'back' : `back-${state}`;
  const sheet = spriteSheets.get(`${actorEntity.id}/${spriteState}`);
  return sheet ? sheet.frameCount / sheet.framesPerSecond : 0.5;
}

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
  if (pressedKeys.has('arrowup') || pressedKeys.has('arrowdown')) battleState.actionIndex = (battleState.actionIndex + 2) % 4;
  if (pressedKeys.has('arrowleft') || pressedKeys.has('arrowright')) battleState.actionIndex = battleState.actionIndex % 2 ? battleState.actionIndex - 1 : battleState.actionIndex + 1;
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
  bossShieldActive = true;
  battleState.shieldHits = 0;
  boss.stunTime = 0;
  return bossPhaseAttacks[nextPhase - 1].dialogue;
}

function finishBossBattle() {
  showEndingCinematic();
}

function loseBossBattle() {
  playMusic('defeat');
  showMessageScreen('Équipe K.O.', 'Lord Moka a remporté le combat. Il est temps de retenter votre chance !', [
    ['Réessayer', () => startLevel(4)],
    ['Menu', menu],
  ]);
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
    const colineSpecial = payload.actionIndex === 1 && actorEntity.id === 'coline';
    if (colineSpecial) {
      bossShieldActive = false;
      battleState.shieldHits = 0;
    }
    const baseDamage = payload.actionIndex === 0 ? actorEntity.id === 'alex' ? 5 : 4 : colineSpecial ? 4 : 5;
    const damage = bossShieldActive ? 2 : baseDamage;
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
    payload.skipCounter = payload.actionIndex === 1 && actorEntity.id === 'alex';
    battleState.message = colineSpecial
      ? `Coline lance à MiaouGPT : DANS TA FACE ! Bouclier brisé, ${damage} dégâts à Moka.`
      : payload.skipCounter
        ? `Alex : PAR LA FORCE DE TONI… EWWW 🤌 ! ${damage} dégâts.`
        : `${actorName} attaque : ${damage} dégâts.`;
  } else if (payload.actionIndex === 2) {
    actorEntity.lives = Math.min(actorEntity.maxLives, actorEntity.lives + 1);
    battleState.message = `${actorName} récupère un cœur.`;
  } else {
    actorEntity.guarding = true;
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
    battleState.message = 'Lord Moka manque son tour.';
    battleState.phase = 'turnPause';
    battleState.phaseRemaining = 0.6;
    return;
  }
  battleState.phase = 'bossWindup';
  payload.counterDuration = battleAnimationDuration(boss, payload.announcement.special ? 'special' : 'attack');
  battleState.phaseRemaining = payload.counterDuration / 2;
  animateBattleActor(boss, payload.announcement.special ? 'special' : 'attack', payload.counterDuration);
  battleState.message = `Lord Moka prépare ${payload.announcement.name} !`;
}

function resolveBossCounter() {
  const payload = battleState.payload;
  const announcement = payload.announcement;
  battleState.bossTurns++;
  const results = [];
  for (const target of announcement.targets) {
    if (target.lives <= 0) continue;
    const name = target.id === 'alex' ? 'Alex' : 'Coline';
    if (target.guarding) results.push(`${name} bloque l’attaque.`);
    else {
      target.lives = Math.max(0, target.lives - announcement.damage);
      animateBattleActor(target, target.lives <= 0 ? 'death' : 'hurt');
      results.push(`${name} perd ${announcement.damage} cœur${target.lives <= 0 ? ' et tombe K.O.' : ''}.`);
    }
    target.guarding = false;
  }
  activePlayer.guarding = false;
  partner.guarding = false;
  playSound(100, 0.2);
  battleState.message = `${announcement.name} ! ${results.join(' ')}`;
}

function resolveBattleSequenceStep() {
  const payload = battleState.payload;
  if (!payload || !battleState.resolving) return;
  switch (battleState.phase) {
    case 'playerWindup':
      applyBattleActionImpact();
      battleState.phase = 'playerRecovery';
      battleState.phaseRemaining = payload.duration / 2;
      break;
    case 'playerRecovery':
      if (payload.phaseDialogue) {
        battleState.message = payload.phaseDialogue;
        payload.phaseDialogue = null;
        battleState.phase = 'phaseDialogue';
        battleState.phaseRemaining = 1.4;
      } else beginBossCounter();
      break;
    case 'phaseDialogue':
      beginBossCounter();
      break;
    case 'bossWindup':
      resolveBossCounter();
      battleState.phase = 'bossRecovery';
      battleState.phaseRemaining = Math.max(payload.counterDuration / 2,
        activePlayer.lives <= 0 && partner.lives <= 0 ? battleAnimationDuration(activePlayer, 'death') : 0);
      break;
    case 'bossRecovery':
    case 'turnPause':
      advanceBattleTurn(battleState.message);
      break;
    case 'bossDeath':
      finishBossBattle();
      break;
  }
}

function performBattleAction() {
  const boss = enemies[0];
  if (!boss || boss.health <= 0 || battleState.resolving || mode !== 'battle') return;
  const actionIndex = battleState.actionIndex;
  if (!battleActionAvailable(actionIndex)) {
    battleState.message = actionIndex === 1 ? 'Plus de pouvoir spécial.' : 'Objet de soin indisponible.';
    return;
  }
  const actorEntity = activePlayer;
  if (actionIndex === 1) actorEntity.specialUses--;
  if (actionIndex === 2) actorEntity.items--;
  const animation = actionIndex === 0 ? 'attack' : actionIndex === 3 ? 'guard' : 'special';
  const duration = battleAnimationDuration(actorEntity, animation);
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
  battleState.message = actorEntity.id === 'coline' && actionIndex === 1
    ? 'Coline prépare DANS TA FACE !'
    : `${actorEntity.id === 'alex' ? 'Alex' : 'Coline'} prépare son action.`;
}

function applyMeleeAttack() {
  if (activePlayer.state !== 'melee' || activePlayer.attack > 0.28 || activePlayer.attack < 0.12) return;
  if (!Array.isArray(activePlayer.meleeHitIds)) activePlayer.meleeHitIds = [];
  for (let enemyActor of enemies) {
    if (enemyActor.health <= 0 || activePlayer.meleeHitIds.includes(enemyActor)) continue;
    let enemyCenterX = enemyActor.positionX + enemyActor.width / 2;
    let playerCenterX = activePlayer.positionX + activePlayer.width / 2;
    let horizontalDistance = enemyCenterX - playerCenterX;
    let isInFront = activePlayer.direction > 0 ? horizontalDistance >= -10 : horizontalDistance <= 10;
    let isWithinHorizontalRange = Math.abs(horizontalDistance) <= 110;
    let verticalDistance = enemyActor.positionY + enemyActor.height / 2 - (activePlayer.positionY + activePlayer.height / 2);
    if (!isInFront || !isWithinHorizontalRange || Math.abs(verticalDistance) > 100) continue;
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
  gameTime += deltaTime;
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
  updateLevelMechanics(deltaTime);
  if (pressedKeys.has('p')) {
    suspendAudio();
    showMessageScreen('Pause', 'La conquête du monde peut attendre.', [
      [
        'Reprendre',
        () => {
          mode = 'play';
          resumeAudio();
          overlay.style.display = 'none';
          heldKeys.clear();
        },
      ],
      ['Menu', menu],
    ]);
    return;
  }
  if (activePlayer.isGrounded) activePlayer.jumpsRemaining = 2;
  for (let actorEntity of [activePlayer, partner].filter(Boolean)) {
    actorEntity.cooldown = Math.max(0, actorEntity.cooldown - deltaTime);
    actorEntity.invulnerabilityTime = Math.max(0, actorEntity.invulnerabilityTime - deltaTime);
    actorEntity.attack = Math.max(0, actorEntity.attack - deltaTime);
    actorEntity.animationTime += deltaTime;
  }
  applyMeleeAttack();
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
  if ((pressedKeys.has(' ') || pressedKeys.has('arrowup') || pressedKeys.has('z')) && activePlayer.jumpsRemaining > 0) {
    let isDoubleJump = activePlayer.jumpsRemaining === 1;
    activePlayer.jumpsRemaining--;
    activePlayer.velocityY = isDoubleJump ? -510 : -570;
    activePlayer.isGrounded = false;
    activePlayer.state = 'jump';
    activePlayer.animationTime = 0;
    playSound(isDoubleJump ? 520 : 320, 0.08);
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
  }
  if (pressedKeys.has('e')) activateSpecialPower();
  applyPhysics(activePlayer, deltaTime);
  if (activePlayer.isGrounded) activePlayer.jumpsRemaining = 2;
  for (let hazard of levelHazards[currentLevelIndex]) {
    if (!isHazardActive(hazard)) continue;
    if (hazard.type === 'electric-floor' && (!activePlayer.isGrounded || activePlayer.positionY + activePlayer.height < FLOOR_Y - 1)) continue;
    if (hazard.type === 'wifi-pulse' && activePlayer.isCrouching) continue;
    if (rectanglesOverlap(activePlayer, hazard)) damagePlayer(activePlayer);
    if (mode !== 'play') return;
  }
  if (currentLevelIndex !== 4 && activePlayer.positionX > 1750 && checkpoint === 80) {
  checkpoint = 1750;
  createLevelSnapshot();
  showNotice('Checkpoint !');

  }
  for (let enemyActor of enemies) {
    enemyActor.animationTime += deltaTime;
    if (enemyActor.health <= 0) {
      enemyActor.deathTime -= deltaTime;
      continue;
    }
    enemyActor.attackTime = Math.max(0, enemyActor.attackTime - deltaTime);
    enemyActor.hurtTime = Math.max(0, enemyActor.hurtTime - deltaTime);
    enemyActor.stunTime = Math.max(0, enemyActor.stunTime - deltaTime);
    if (enemyActor.stunTime > 0) {
      enemyActor.state = enemyActor.hurtTime > 0 ? 'hurt' : 'idle';
      continue;
    }
    if (enemyActor.hurtTime > 0) {
      enemyActor.state = 'hurt';
      continue;
    }
    if (Math.abs(enemyActor.positionX - activePlayer.positionX) > 800) {
      enemyActor.attackWindup = 0;
      continue;
    }
    enemyActor.direction = Math.sign(activePlayer.positionX - enemyActor.positionX) || 1;
    enemyActor.cooldown -= deltaTime;
    if (enemyActor.attackWindup > 0) {
      enemyActor.attackWindup = Math.max(0, enemyActor.attackWindup - deltaTime);
      if (enemyActor.attackWindup === 0) fireProjectile(enemyActor, true, 200, '#ff758d');
    }
    enemyActor.state = enemyActor.attackTime > 0 ? 'attack' : 'run';
    let isFast = ['mower', 'vacuum', 'scooter'].includes(enemyActor.id);
    let isMelee = isFast || enemyActor.id === 'zombie';
    let distanceToPlayer = Math.abs(enemyActor.positionX - activePlayer.positionX);
    if (!enemyActor.isSentry && distanceToPlayer > (isMelee ? 24 : 180)) enemyActor.positionX += enemyActor.direction * (isFast ? 125 : 55) * deltaTime;
    if (enemyActor.isFlying) enemyActor.positionY = 310 + Math.sin(gameTime * 2 + enemyActor.origin) * 45;
    if (!isMelee && distanceToPlayer < 500 && enemyActor.cooldown <= 0) {
      enemyActor.cooldown = 3.2 + Math.random() * 0.6;
      enemyActor.state = 'attack';
      enemyActor.attackTime = 0.5;
      enemyActor.attackWindup = 0.32;
      enemyActor.animationTime = 0;
    }
    enemyActor.positionX = Math.max(0, Math.min(worldWidth - enemyActor.width, enemyActor.positionX));
    for (let actorEntity of [activePlayer, partner].filter(Boolean)) {
      if (actorEntity.lives <= 0 || !rectanglesOverlap(actorEntity, enemyActor)) continue;
      if (enemyActor.isContactDangerous && enemyActor.cooldown <= 0 && enemyActor.attackTime <= 0) {
        enemyActor.cooldown = 1.2;
        enemyActor.state = 'attack';
        enemyActor.attackTime = 0.5;
        enemyActor.animationTime = 0;
        enemyActor.contactDamageApplied = false;
      }
      if (enemyActor.isContactDangerous && enemyActor.attackTime > 0 && !enemyActor.contactDamageApplied) {
        enemyActor.contactDamageApplied = true;
        damagePlayer(actorEntity);
        if (mode !== 'play') return;
      }
    }
  }
  for (let projectile of projectiles) {
    projectile.positionX += projectile.velocityX * deltaTime;
    projectile.positionY += projectile.velocityY * deltaTime;
    projectile.life -= deltaTime;
    if (projectile.hostile) {
      for (let actorEntity of [activePlayer, partner].filter(Boolean))
        if (actorEntity.lives > 0 && rectanglesOverlap(projectile, actorEntity)) {
          let projectileDamage = Number.isFinite(projectile.damage) && projectile.damage > 0 ? projectile.damage : 0.5;
          damagePlayer(actorEntity, projectileDamage);
          if (mode !== 'play') return;
          projectile.life = 0;
          break;
        }
    } else
      for (let enemyActor of enemies)
        if (enemyActor.health > 0 && rectanglesOverlap(projectile, enemyActor)) {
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
        showNotice('Un cœur récupéré !');
        playSound(660, 0.12);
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
      showNotice('Il reste des ennemis à neutraliser !');
      activePlayer.positionX = worldWidth - 120;
    } else showLevelIntro(currentLevelIndex + 1);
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
