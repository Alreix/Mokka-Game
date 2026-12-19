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
      animations: [],
      resolving: false,
      phase: 'select',
      phaseRemaining: 0,
      payload: null,
      message: 'Lord Moka vous défie ! Au tour d’Alex.',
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

function respawnAfterDefeat() {
  if (!levelSnapshot) {
    startLevel(currentLevelIndex);
    return;
  }
  activePlayer = { ...levelSnapshot.activePlayer };
  if (checkpoint !== 80) activePlayer.positionX = checkpoint;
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
  cameraOffset = 0;
  heldKeys.clear();
  pressedKeys.clear();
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

// Update the turn-based final battle separately from platforming levels.
function updateBattle(deltaTime) {
  if (pressedKeys.has('p')) {
    showBattlePause();
    return;
  }
  for (let actorEntity of [activePlayer, partner]) {
    if (actorEntity.lives > 0 || actorEntity.state === 'death') actorEntity.animationTime += deltaTime;
  }
  let boss = enemies[0];
  if (boss && boss.health > 0) boss.animationTime += deltaTime;
  for (let animation of battleState.animations) {
    animation.remaining -= deltaTime;
    if (animation.remaining <= 0 && animation.actor.state === animation.state) {
      if (animation.actor.lives !== undefined && animation.actor.lives <= 0) animation.actor.state = 'death';
      else if (animation.actor.health !== undefined && animation.actor.health <= 0) animation.actor.state = 'death';
      else animation.actor.state = 'idle';
    }
  }
  battleState.animations = battleState.animations.filter((animation) => animation.remaining > 0);

  if (battleState.resolving) {
    battleState.phaseRemaining -= deltaTime;
    if (battleState.phaseRemaining <= 0) resolveBattleSequenceStep();
    return;
  }
  if (pressedKeys.has('arrowup')) battleState.actionIndex = (battleState.actionIndex + 2) % 4;
  if (pressedKeys.has('arrowdown')) battleState.actionIndex = (battleState.actionIndex + 2) % 4;
  if (pressedKeys.has('arrowleft')) battleState.actionIndex = battleState.actionIndex % 2 ? battleState.actionIndex - 1 : battleState.actionIndex + 1;
  if (pressedKeys.has('arrowright')) battleState.actionIndex = battleState.actionIndex % 2 ? battleState.actionIndex - 1 : battleState.actionIndex + 1;
  if (pressedKeys.has('enter') || pressedKeys.has(' ')) performBattleAction();
}

function animateBattleActor(actorEntity, state, duration = 0.5) {
  battleState.animations = battleState.animations.filter((animation) => animation.actor !== actorEntity);
  if (actorEntity.lives !== undefined && actorEntity.lives <= 0) {
    actorEntity.state = 'death';
  } else if (actorEntity.health !== undefined && actorEntity.health <= 0) {
    actorEntity.state = 'death';
  } else {
    actorEntity.state = state;
  }
  actorEntity.animationTime = 0;
  battleState.animations.push({ actor: actorEntity, state, remaining: duration });
}

function updateBossBattlePhase(boss) {
  let nextPhase = boss.health <= boss.maxHealth / 3 ? 3 : boss.health <= (boss.maxHealth * 2) / 3 ? 2 : 1;
  if (nextPhase === bossPhase) return false;
  bossPhase = nextPhase;
  bossShieldActive = true;
  boss.stunTime = 0;
  return true;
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
  if (activePlayer.lives <= 0 && partner.lives <= 0) {
    loseBossBattle();
    return;
  }
  if (activePlayer.lives <= 0) {
    [activePlayer, partner] = [partner, activePlayer];
  } else if (partner.lives <= 0) {
    activePlayer = activePlayer.lives > 0 ? activePlayer : partner;
  }
  if (activePlayer.lives <= 0 && partner.lives > 0) [activePlayer, partner] = [partner, activePlayer];
  battleState.resolving = false;
  battleState.phase = 'select';
  battleState.phaseRemaining = 0;
  battleState.payload = null;
  battleState.actionIndex = 0;
  battleState.message = `${message} Au tour de ${activePlayer.id === 'alex' ? 'Alex' : 'Coline'}.`;
}

function resolveBattleSequenceStep() {
  let boss = enemies[0];
  if (!battleState.payload) {
    battleState.resolving = false;
    battleState.phase = 'select';
    return;
  }
  if (boss.health <= 0) {
    finishBossBattle();
    return;
  }
  if (battleState.phase === 'playerAction') {
    if (battleState.payload.bossIsStunned) {
      advanceBattleTurn(`${battleState.payload.message} Lord Moka est étourdi.`);
      return;
    }
    battleState.phase = 'bossReaction';
    battleState.phaseRemaining = 0.65;
    resolveBossCounter();
    return;
  }
  if (battleState.phase === 'bossReaction') {
    advanceBattleTurn(battleState.payload.message);
  }
}

function resolveBossCounter() {
  let boss = enemies[0];
  if (battleState.payload.bossIsStunned) return;
  if (boss.stunTime > 0) {
    boss.stunTime = 0;
    advanceBattleTurn(`${battleState.payload.message} Lord Moka est étourdi.`);
    return;
  }
  battleState.bossTurns++;
  let isSpecialAttack = battleState.bossTurns % 3 === 0;
  let attackMessage = '';
  let hitActor = (actorEntity, damage) => {
    if (actorEntity.lives <= 0) return `${actorEntity.id === 'alex' ? 'Alex' : 'Coline'} reste K.O.`;
    if (actorEntity.guarding) {
      actorEntity.guarding = false;
      return `${actorEntity.id === 'alex' ? 'Alex' : 'Coline'} bloque l’attaque.`;
    }
    actorEntity.lives = Math.max(0, actorEntity.lives - damage);
    animateBattleActor(actorEntity, actorEntity.lives <= 0 ? 'death' : 'hurt', actorEntity.lives <= 0 ? 1 : 0.5);
    return `${actorEntity.id === 'alex' ? 'Alex' : 'Coline'} perd ${damage} PV.${actorEntity.lives <= 0 ? ' K.O. !' : ''}`;
  };
  playSound(100, 0.2);
  animateBattleActor(boss, 'attack', 0.65);
  if (!isSpecialAttack) {
    let basicAttacks = ['Coup de patte royal', 'Combo de griffes', 'Paw-pocalypse'];
    let target = activePlayer;
    attackMessage = `Moka utilise ${basicAttacks[bossPhase - 1]} ! ${hitActor(target, 0.5)}`;
  } else if (bossPhase === 2) {
    attackMessage = `MiaouGPT lance une pluie de notifications ! ${hitActor(activePlayer, 0.5)} ${hitActor(partner, 0.5)}`;
  } else {
    let specialAttack = bossPhase === 1 ? 'Laser du pointeur rouge' : 'Gamelle orbitale';
    attackMessage = `Moka lance ${specialAttack} ! ${hitActor(activePlayer, 1)}`;
  }
  battleState.payload.message += ` ${attackMessage}`;
}

function performBattleAction() {
  let boss = enemies[0];
  if (!boss || boss.health <= 0 || battleState.resolving) return;
  if (activePlayer.lives <= 0) return;
  let actionIndex = battleState.actionIndex;
  let actionMessage = '';
  let bossIsStunned = false;

  if (actionIndex === 0) {
    animateBattleActor(activePlayer, 'attack');
    let actorName = activePlayer.id === 'alex' ? 'Alex' : 'Coline';
    let attackName = activePlayer.id === 'alex' ? 'l’uppercut de Toni' : 'le coup de sac vengeur';
    let wasStunned = boss.stunTime > 0;
    let damage = wasStunned ? 7 : bossShieldActive ? 2 : 4;
    damageEnemy(boss, damage);
    if (boss.health > 0) animateBattleActor(boss, 'hurt', 0.4);
    if (wasStunned) boss.stunTime = 0;
    bossIsStunned = wasStunned;
    actionMessage = `${actorName} lance ${attackName} et inflige ${damage} dégâts !`;
  } else if (actionIndex === 1) {
    if (activePlayer.specialUses <= 0) {
      battleState.message = `${activePlayer.id === 'alex' ? 'Alex' : 'Coline'} n’a plus de pouvoir spécial.`;
      return;
    }
    activePlayer.specialUses--;
    animateBattleActor(activePlayer, 'special', 0.65);
    if (activePlayer.id === 'coline') {
      let wasStunned = boss.stunTime > 0;
      let damage = wasStunned ? 6 : 4;
      damageEnemy(boss, damage);
      if (boss.health > 0) animateBattleActor(boss, 'hurt', 0.4);
      boss.stunTime = 0;
      bossShieldActive = false;
      bossIsStunned = wasStunned;
      actionMessage = `Coline déchaîne son sac de croquettes : ${damage} dégâts. Bouclier désactivé !`;
    } else {
      let wasStunned = boss.stunTime > 0;
      let damage = wasStunned ? 8 : bossShieldActive ? 3 : 5;
      damageEnemy(boss, damage);
      if (boss.health > 0) animateBattleActor(boss, 'hurt', 0.4);
      boss.stunTime = 1;
      animateBattleActor(boss, 'hurt', 0.65);
      actionMessage = `Alex invoque la force de Toni : ${damage} dégâts et Moka est étourdi !`;
      bossIsStunned = true;
    }
  } else if (actionIndex === 2) {
    if (activePlayer.items <= 0) {
      battleState.message = `${activePlayer.id === 'alex' ? 'Alex' : 'Coline'} n’a plus d’objet de soin.`;
      return;
    }
    if (activePlayer.lives >= activePlayer.maxLives) {
      battleState.message = 'Tes cœurs sont déjà au maximum.';
      return;
    }
    activePlayer.lives = Math.min(activePlayer.maxLives, activePlayer.lives + 1);
    activePlayer.items--;
    animateBattleActor(activePlayer, 'special', 0.65);
    actionMessage = `${activePlayer.id === 'alex' ? 'Alex' : 'Coline'} mange une croquette de soin : +1 cœur.`;
  } else {
    activePlayer.guarding = true;
    animateBattleActor(activePlayer, 'guard', 0.5);
    actionMessage = `${activePlayer.id === 'alex' ? 'Alex' : 'Coline'} se protège avec détermination !`;
  }

  if (updateBossBattlePhase(boss)) actionMessage += ' Lord Moka réactive son bouclier !';
  battleState.resolving = true;
  battleState.phase = 'playerAction';
  battleState.phaseRemaining = activePlayer.state === 'guard' ? 0.5 : 0.65;
  battleState.payload = {
    message: actionMessage,
    bossIsStunned,
  };
  if (boss.health <= 0) battleState.phaseRemaining = 0.5;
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
  if (partner && pressedKeys.has('tab') && partner.lives > 0) {
    [activePlayer, partner] = [partner, activePlayer];
    showNotice(activePlayer.id === 'alex' ? 'Alex, à toi !' : 'Coline, à toi !');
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
  if (partner && partner.lives > 0) {
    let horizontalDistance = activePlayer.positionX - partner.positionX;
    partner.velocityX = Math.abs(horizontalDistance) > 95 ? Math.sign(horizontalDistance) * 200 : 0;
    if (partner.velocityX) partner.direction = Math.sign(horizontalDistance);
    if (activePlayer.positionY + 30 < partner.positionY && partner.isGrounded) partner.velocityY = -550;
    partner.state = partner.velocityX ? 'run' : 'idle';
    applyPhysics(partner, deltaTime);
  }
  for (let hazard of levelHazards[currentLevelIndex]) {
    if (!isHazardActive(hazard)) continue;
    if (hazard.type === 'electric-floor' && (!activePlayer.isGrounded || activePlayer.positionY + activePlayer.height < FLOOR_Y - 1)) continue;
    if (hazard.type === 'wifi-pulse' && activePlayer.isCrouching) continue;
    if (rectanglesOverlap(activePlayer, hazard)) damagePlayer(activePlayer);
  }
  if (currentLevelIndex !== 4 && activePlayer.positionX > 1750 && checkpoint === 80) {
    checkpoint = 1750;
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
    if (enemyActor.id === 'lord') {
      let nextPhase = enemyActor.health <= 12 ? 3 : enemyActor.health <= 24 ? 2 : 1;
      if (nextPhase !== bossPhase) {
        bossPhase = nextPhase;
        bossShieldActive = true;
        showNotice('Lord Moka : LA COLÈRE DE LA GAMELLE VIDE !');
      }
      if (distanceToPlayer > 130) enemyActor.positionX += enemyActor.direction * (45 + bossPhase * 18) * deltaTime;
      if (enemyActor.cooldown <= 0) {
        enemyActor.cooldown = 1.4 - bossPhase * 0.2;
        enemyActor.state = 'attack';
        enemyActor.attackTime = 0.5;
        enemyActor.animationTime = 0;
        fireProjectile(enemyActor, true, 250 + bossPhase * 55, '#ff69ad');
        if (bossPhase > 1) {
          projectiles.push({
            positionX: enemyActor.positionX,
            positionY: enemyActor.positionY + 20,
            width: 16,
            height: 16,
            velocityX: enemyActor.direction * 200,
            velocityY: -180,
            life: 3,
            hostile: true,
            color: '#ad8aff',
            damage: 0.5,
          });
        }
        if (bossPhase === 3)
          enemyActor.positionX = Math.max(100, Math.min(800, activePlayer.positionX + (Math.random() > 0.5 ? 230 : -230)));
      }
    } else {
      if (!enemyActor.isSentry && distanceToPlayer > (isMelee ? 24 : 180)) enemyActor.positionX += enemyActor.direction * (isFast ? 125 : 55) * deltaTime;
      if (enemyActor.isFlying) enemyActor.positionY = 310 + Math.sin(gameTime * 2 + enemyActor.origin) * 45;
      if (!isMelee && distanceToPlayer < 500 && enemyActor.cooldown <= 0) {
        enemyActor.cooldown = 3.2 + Math.random() * 0.6;
        enemyActor.state = 'attack';
        enemyActor.attackTime = 0.5;
        enemyActor.attackWindup = 0.32;
        enemyActor.animationTime = 0;
      }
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
  if (currentLevelIndex === 4 && enemies.every((enemyActor) => enemyActor.health <= 0)) {
    showMessageScreen(
      'Invasion reportée',
      'Lord Moka : J’accepte de rentrer. Mais je veux du pâté.\n\nTRANSMISSION INTERGALACTIQUE\nSTATUT : INVASION REPORTÉE\nMOTIF : SIESTE.\n\nJoyeux Noël Alex & Coline ❤️',
      [
        ['Rejouer', () => showLevelIntro(0)],
        ['Menu', menu],
      ],
    );
  } else if (currentLevelIndex !== 4 && activePlayer.positionX > worldWidth - 110) {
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
