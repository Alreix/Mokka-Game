// Create a player actor with default movement and life values.
function createPlayer(id, positionX) {
  return {
    id,
    positionX,
    positionY: FLOOR_Y - 72,
    width: 42,
    height: 72,
    standingHeight: 72,
    crouchingHeight: 40,
    isCrouching: false,
    jumpsRemaining: 2,
    velocityX: 0,
    velocityY: 0,
    direction: 1,
    isGrounded: true,
    lives: 3,
    maxLives: 3,
    specialUses: 3,
    items: 3,
    guarding: false,
    invulnerabilityTime: 0,
    cooldown: 0,
    attack: 0,
    meleeHitIds: [],
    state: 'idle',
    animationTime: 0,
  };
}

// Create an enemy and configure its boss or flying behavior.
function createEnemy(id, positionX, isElite = false) {
  let isBoss = id === 'lord',
    isFlying = ['drone', 'miaougpt'].includes(id),
    isRanged = !isBoss && !['mower', 'vacuum', 'scooter', 'zombie'].includes(id),
    isContactDangerous = ['mower', 'vacuum', 'scooter', 'zombie'].includes(id),
    health = isBoss ? 36 : id === 'miaougpt' ? 6 : isElite ? 4 : 2.5;
  return {
    id,
    positionX,
    positionY: isFlying ? 310 : FLOOR_Y - (isBoss ? 124 : 52),
    width: isBoss ? 120 : 54,
    height: isBoss ? 124 : 52,
    health,
    maxHealth: health,
    isElite,
    direction: -1,
    cooldown: isRanged ? 2.8 + Math.random() * 1.2 : 1 + Math.random(),
    stunTime: 0,
    attackTime: 0,
    attackWindup: 0,
    hurtTime: 0,
    contactDamageApplied: false,
    origin: positionX,
    isFlying,
    isContactDangerous,
    state: 'idle',
    animationTime: 0,
    deathTime: 0,
  };
}

// Check for a rectangle collision between two entities.
function rectanglesOverlap(firstEntity, secondEntity) {
  return firstEntity.positionX < secondEntity.positionX + secondEntity.width && firstEntity.positionX + firstEntity.width > secondEntity.positionX && firstEntity.positionY < secondEntity.positionY + secondEntity.height && firstEntity.positionY + firstEntity.height > secondEntity.positionY;
}

// Apply gravity, horizontal bounds, platforms, and the floor.
function applyPhysics(actorEntity, deltaTime) {
  let previousBottom = actorEntity.positionY + actorEntity.height;
  actorEntity.velocityY += 1250 * deltaTime;
  actorEntity.positionX = Math.max(0, Math.min(worldWidth - actorEntity.width, actorEntity.positionX + actorEntity.velocityX * deltaTime));
  actorEntity.positionY += actorEntity.velocityY * deltaTime;
  actorEntity.isGrounded = false;
  for (let platform of platforms) {
    if (platform.disabled) continue;
    if (actorEntity.velocityY >= 0 && previousBottom <= platform.positionY + 1 && actorEntity.positionY + actorEntity.height >= platform.positionY && actorEntity.positionX + actorEntity.width > platform.positionX && actorEntity.positionX < platform.positionX + platform.width) {
      actorEntity.positionY = platform.positionY - actorEntity.height;
      actorEntity.velocityY = 0;
      actorEntity.isGrounded = true;
    }
  }
  if (actorEntity.positionY + actorEntity.height >= FLOOR_Y) {
    actorEntity.positionY = FLOOR_Y - actorEntity.height;
    actorEntity.velocityY = 0;
    actorEntity.isGrounded = true;
  }
}

