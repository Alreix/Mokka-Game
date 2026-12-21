'use strict';

// Platform enemies share timing rules; only their ranges and attack mechanics vary.
const ENEMY_BEHAVIORS = Object.freeze(Object.fromEntries(Object.entries({
  alien:   { speed: 65, detection: 550, range: 450, damage: 0.5, windup: 0.65, cooldown: 3.0, duration: 0.5 },
  mower:   { speed: 85, detection: 350, range: 190, damage: 0.5, windup: 0.70, cooldown: 2.8, duration: 0.65 },
  drone:   { speed: 80, detection: 500, range: 65, damage: 0.5, windup: 0.80, cooldown: 3.5, duration: 0.5 },
  vacuum:  { speed: 110, detection: 320, range: 95, damage: 0.5, windup: 0.50, cooldown: 2.2, duration: 0.25 },
  toaster: { speed: 0, detection: 500, range: 420, damage: 0.5, windup: 0.75, cooldown: 3.4, duration: 0.5 },
  fridge:  { speed: 0, detection: 500, range: 450, damage: 1.0, windup: 1.00, cooldown: 4.0, duration: 0.5 },
  zombie:  { speed: 60, detection: 300, range: 45, damage: 0.5, windup: 0.45, cooldown: 1.8, duration: 0.20 },
  scooter: { speed: 95, detection: 450, range: 240, damage: 1.0, windup: 0.85, cooldown: 3.8, duration: 0.70 },
  vr:      { speed: 40, detection: 320, range: 110, damage: 0.5, windup: 0.80, cooldown: 3.0, duration: 0.35 },
  hacker:  { speed: 55, detection: 500, range: 420, damage: 0.5, windup: 0.90, cooldown: 3.5, duration: 0.50 },
  printer: { speed: 0, detection: 500, range: 450, damage: 0.5, windup: 0.65, cooldown: 3.2, duration: 0.5 },
  toilet:  { speed: 45, detection: 250, range: 90, damage: 0.5, windup: 0.80, cooldown: 3.0, duration: 0.45 },
}).map(([id, behavior]) => [id, Object.freeze(behavior)])));

const CHARGE_SPEEDS = Object.freeze({ mower: 280, scooter: 360 });
const ATTACK_COLORS = Object.freeze({
  alien: '#bc83ff', mower: '#f4a66f', drone: '#8de6ff', vacuum: '#d3a8ed',
  toaster: '#ffb56e', fridge: '#a8e7ff', zombie: '#c4e79a', scooter: '#ff8b88',
  vr: '#b897ff', hacker: '#87f4aa', printer: '#f7e6bf', toilet: '#87cfff',
});

function setEnemyAnimation(enemyActor, animation) {
  if (enemyActor.state === animation) return;
  enemyActor.state = animation;
  enemyActor.animationTime = 0;
}

function interruptEnemyAttack(enemyActor, reason = 'hurt') {
  if (!ENEMY_BEHAVIORS[enemyActor.id]) return;
  cancelActorEvent('enemy.windup', enemyActor);
  enemyActor.aiState = reason;
  enemyActor.aiTimer = 0;
  enemyActor.attackRemaining = 0;
  enemyActor.attackArea = null;
  enemyActor.warningArea = null;
  enemyActor.attackHit = false;
  setEnemyAnimation(enemyActor, reason === 'death' ? 'death' : reason === 'hurt' ? 'hurt' : 'idle');
}

// Snapshots retain position and health but never resume an unfinished attack.
function snapshotPlatformEnemy(enemyActor) {
  if (!ENEMY_BEHAVIORS[enemyActor.id]) return { ...enemyActor };
  const dead = enemyActor.health <= 0;
  return {
    ...enemyActor,
    aiState: dead ? 'death' : 'idle',
    aiTimer: 0,
    attackRemaining: 0,
    cooldownRemaining: 0,
    warningArea: null,
    attackArea: null,
    attackHit: false,
    attackTargetX: 0,
    attackTargetY: 0,
    attackTargetFeet: 0,
    hurtTime: 0,
    stunTime: 0,
    state: dead ? 'death' : 'idle',
    animationTime: 0,
    deathTime: dead ? 0 : enemyActor.deathTime,
  };
}

function enemyCenterX(enemyActor) { return enemyActor.positionX + enemyActor.width / 2; }
function enemyCenterY(enemyActor) { return enemyActor.positionY + enemyActor.height / 2; }
function playerCenterX() { return activePlayer.positionX + activePlayer.width / 2; }
function playerCenterY() { return activePlayer.positionY + activePlayer.height / 2; }

function clampEnemyX(enemyActor, positionX) {
  const minimum = enemyActor.isSentry ? enemyActor.platformMinX : 0;
  const maximum = enemyActor.isSentry ? enemyActor.platformMaxX : worldWidth - enemyActor.width;
  return Math.max(minimum, Math.min(maximum, positionX));
}

function forwardArea(enemyActor, reach, height = enemyActor.height, bottom = enemyActor.positionY + enemyActor.height) {
  return {
    positionX: enemyActor.direction > 0 ? enemyActor.positionX + enemyActor.width : enemyActor.positionX - reach,
    positionY: bottom - height,
    width: reach,
    height,
  };
}

function getEnemyWarningArea(enemyActor) {
  switch (enemyActor.id) {
    case 'mower':
    case 'scooter': {
      const distance = CHARGE_SPEEDS[enemyActor.id] * ENEMY_BEHAVIORS[enemyActor.id].duration;
      const endpoint = clampEnemyX(enemyActor, enemyActor.positionX + enemyActor.direction * distance);
      return {
        positionX: Math.min(enemyActor.positionX, endpoint), positionY: enemyActor.positionY,
        width: Math.abs(endpoint - enemyActor.positionX) + enemyActor.width, height: enemyActor.height,
      };
    }
    case 'vacuum': return forwardArea(enemyActor, 95);
    case 'zombie': return forwardArea(enemyActor, 45);
    case 'vr': return { positionX: enemyCenterX(enemyActor) - 110, positionY: enemyActor.positionY + enemyActor.height - 60, width: 220, height: 12 };
    case 'hacker': return { positionX: enemyActor.attackTargetX - 28, positionY: enemyActor.attackTargetFeet - 100, width: 56, height: 100 };
    case 'toilet': return forwardArea(enemyActor, 64, 110);
    case 'drone': return { positionX: enemyCenterX(enemyActor) - 8, positionY: enemyActor.positionY + enemyActor.height, width: 16, height: Math.max(0, FLOOR_Y - enemyActor.positionY - enemyActor.height) };
    case 'toaster': return { positionX: enemyActor.attackTargetX - 20, positionY: enemyActor.attackTargetY - 20, width: 40, height: 40 };
    default: return null;
  }
}

function startEnemyWindup(enemyActor, behavior) {
  enemyActor.aiState = 'windup';
  enemyActor.aiTimer = behavior.windup;
  enemyActor.attackTargetX = playerCenterX();
  enemyActor.attackTargetY = playerCenterY();
  enemyActor.attackTargetFeet = activePlayer.positionY + activePlayer.height;
  enemyActor.direction = Math.sign(enemyActor.attackTargetX - enemyCenterX(enemyActor)) || enemyActor.direction;
  enemyActor.warningArea = getEnemyWarningArea(enemyActor);
  enemyActor.attackArea = null;
  enemyActor.attackHit = false;
  setEnemyAnimation(enemyActor, 'idle');
  actorEvent('enemy.windup', enemyActor);
}

function launchEnemyProjectile(enemyActor, speed, color, size = 12, gravity = 0, angleOffset = 0) {
  const sourceX = enemyCenterX(enemyActor);
  const sourceY = enemyCenterY(enemyActor);
  const horizontal = enemyActor.attackTargetX - sourceX;
  const vertical = enemyActor.attackTargetY - sourceY;
  const angle = Math.atan2(vertical, horizontal) + angleOffset;
  const behavior = ENEMY_BEHAVIORS[enemyActor.id];
  fireProjectile(enemyActor, true, speed, color, behavior.damage, {
    positionX: sourceX - size / 2, positionY: sourceY - size / 2,
    width: size, height: size,
    velocityX: Math.cos(angle) * speed, velocityY: Math.sin(angle) * speed,
    gravity, life: 3.5,
  });
}

function releaseEnemyAttack(enemyActor, behavior) {
  cancelActorEvent('enemy.windup', enemyActor);
  const color = ATTACK_COLORS[enemyActor.id];
  switch (enemyActor.id) {
    case 'alien': launchEnemyProjectile(enemyActor, 260, color); break;
    case 'drone':
      fireProjectile(enemyActor, true, 300, color, behavior.damage, {
        positionX: enemyCenterX(enemyActor) - 8, positionY: enemyActor.positionY + enemyActor.height,
        width: 16, height: 16, velocityX: 0, velocityY: 300, life: 2,
      });
      break;
    case 'toaster': {
      const sourceX = enemyCenterX(enemyActor);
      const sourceY = enemyCenterY(enemyActor);
      const flightTime = Math.max(0.5, Math.min(1.4, Math.abs(enemyActor.attackTargetX - sourceX) / 260));
      fireProjectile(enemyActor, true, 260, color, behavior.damage, {
        positionX: sourceX - 8, positionY: sourceY - 8, width: 16, height: 16,
        velocityX: (enemyActor.attackTargetX - sourceX) / flightTime,
        velocityY: (enemyActor.attackTargetY - sourceY - 250 * flightTime ** 2) / flightTime,
        gravity: 500, life: Math.max(1.6, flightTime + 0.25),
      });
      break;
    }
    case 'fridge': launchEnemyProjectile(enemyActor, 190, color, 24); break;
    case 'printer':
      for (const degrees of [-12, 0, 12]) launchEnemyProjectile(enemyActor, 280, color, 12, 0, degrees * Math.PI / 180);
      break;
    default: enemyActor.attackArea = getEnemyWarningArea(enemyActor);
  }
  enemyActor.warningArea = null;
  enemyActor.aiState = 'attack';
  enemyActor.attackRemaining = behavior.duration;
  setEnemyAnimation(enemyActor, 'attack');
  actorEvent('enemy.attack', enemyActor);
}

function updateEnemyAttack(enemyActor, deltaTime, behavior) {
  if (CHARGE_SPEEDS[enemyActor.id]) {
    const activeTime = Math.min(deltaTime, enemyActor.attackRemaining);
    enemyActor.positionX = clampEnemyX(enemyActor, enemyActor.positionX + enemyActor.direction * CHARGE_SPEEDS[enemyActor.id] * activeTime);
    if (!enemyActor.attackHit && rectanglesOverlap(enemyActor, activePlayer)) {
      enemyActor.attackHit = true;
      damagePlayer(activePlayer, behavior.damage);
    }
  } else if (enemyActor.attackArea && !enemyActor.attackHit && rectanglesOverlap(enemyActor.attackArea, activePlayer)) {
    enemyActor.attackHit = true;
    damagePlayer(activePlayer, behavior.damage);
  }
  enemyActor.attackRemaining -= deltaTime;
  if (enemyActor.attackRemaining > 0) return;
  enemyActor.aiState = 'recovery';
  enemyActor.aiTimer = enemyActor.id === 'scooter' ? 0.9 : 0.5;
  enemyActor.attackArea = null;
  setEnemyAnimation(enemyActor, 'idle');
}

function canEnemyReachPlayer(enemyActor) {
  if (enemyActor.id === 'drone') return playerCenterY() > enemyCenterY(enemyActor);
  if (['mower', 'vacuum', 'zombie', 'scooter'].includes(enemyActor.id)) {
    return activePlayer.positionY < enemyActor.positionY + enemyActor.height &&
      activePlayer.positionY + activePlayer.height > enemyActor.positionY;
  }
  if (['vr', 'toilet'].includes(enemyActor.id)) {
    return Math.abs(activePlayer.positionY + activePlayer.height - (enemyActor.positionY + enemyActor.height)) <= 110;
  }
  return true;
}

function updatePlatformEnemy(enemyActor, deltaTime) {
  const behavior = ENEMY_BEHAVIORS[enemyActor.id];
  if (!behavior || mode !== 'play') return;
  enemyActor.animationTime += deltaTime;
  if (enemyActor.health <= 0) {
    enemyActor.deathTime -= deltaTime;
    if (enemyActor.aiState !== 'death') interruptEnemyAttack(enemyActor, 'death');
    return;
  }
  if (enemyActor.hurtTime > 0) {
    if (enemyActor.aiState !== 'hurt') interruptEnemyAttack(enemyActor, 'hurt');
    enemyActor.hurtTime = Math.max(0, enemyActor.hurtTime - deltaTime);
    return;
  }
  if (enemyActor.stunTime > 0) {
    if (enemyActor.aiState !== 'stunned') interruptEnemyAttack(enemyActor, 'stunned');
    enemyActor.stunTime = Math.max(0, enemyActor.stunTime - deltaTime);
    return;
  }
  if (enemyActor.aiState === 'hurt' || enemyActor.aiState === 'stunned') enemyActor.aiState = 'idle';
  if (enemyActor.aiState === 'windup') {
    enemyActor.aiTimer -= deltaTime;
    if (enemyActor.aiTimer <= 0) releaseEnemyAttack(enemyActor, behavior);
    return;
  }
  if (enemyActor.aiState === 'attack') {
    updateEnemyAttack(enemyActor, deltaTime, behavior);
    return;
  }
  if (enemyActor.aiState === 'recovery') {
    enemyActor.aiTimer -= deltaTime;
    if (enemyActor.aiTimer <= 0) {
      enemyActor.aiState = 'idle';
      enemyActor.cooldownRemaining = behavior.cooldown;
    }
    return;
  }

  enemyActor.cooldownRemaining = Math.max(0, enemyActor.cooldownRemaining - deltaTime);
  const distance = Math.abs(playerCenterX() - enemyCenterX(enemyActor));
  const screenX = enemyActor.positionX - cameraOffset;
  if (distance > behavior.detection || screenX + enemyActor.width <= 0 || screenX >= VIEWPORT_WIDTH) {
    enemyActor.aiState = 'idle';
    setEnemyAnimation(enemyActor, 'idle');
    return;
  }
  if (enemyActor.isFlying) enemyActor.positionY = 310 + Math.sin(gameTime * 2 + enemyActor.origin) * 45;
  if (distance <= behavior.range && canEnemyReachPlayer(enemyActor) && enemyActor.cooldownRemaining <= 0) {
    startEnemyWindup(enemyActor, behavior);
    return;
  }
  const desiredDistance = enemyActor.id === 'alien' ? 220 : Math.max(20, behavior.range * 0.7);
  const shouldMove = enemyActor.id === 'alien' ? Math.abs(distance - desiredDistance) > 20 : distance > desiredDistance;
  if (shouldMove && behavior.speed > 0 && !enemyActor.isSentry) {
    const direction = Math.sign(playerCenterX() - enemyCenterX(enemyActor)) * (enemyActor.id === 'alien' && distance < desiredDistance ? -1 : 1);
    enemyActor.positionX = clampEnemyX(enemyActor, enemyActor.positionX + direction * behavior.speed * deltaTime);
    enemyActor.direction = Math.sign(playerCenterX() - enemyCenterX(enemyActor)) || enemyActor.direction;
    enemyActor.aiState = 'chase';
    setEnemyAnimation(enemyActor, 'run');
  } else {
    enemyActor.aiState = 'idle';
    setEnemyAnimation(enemyActor, 'idle');
  }
}

function updatePlatformEnemies(deltaTime) {
  if (mode !== 'play') return;
  for (const enemyActor of enemies) {
    updatePlatformEnemy(enemyActor, deltaTime);
    if (mode !== 'play') return;
  }
}
