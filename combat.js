// Spawn particles for impact and damage effects.
function spawnImpactParticles(positionX, positionY, color) {
  for (let index = 0; index < 14; index++)
    particles.push({
      positionX,
      positionY,
      velocityX: (Math.random() - 0.5) * 260,
      velocityY: -Math.random() * 180,
      life: 0.3 + Math.random() * 0.4,
      color,
    });
}

// Create a projectile and play its firing sound.
function fireProjectile(actorEntity, hostile = false, speed = 450, color = '#ffd18c', damage = 0.5, options = {}) {
  let validDamage = Number.isFinite(damage) && damage > 0 ? damage : 0.5;
  let positionX = actorEntity.positionX + actorEntity.width / 2,
    positionY = actorEntity.positionY + actorEntity.height * 0.45,
    velocityY = 0;
  if (hostile && activePlayer && options.velocityY === undefined) {
    let targetTop = activePlayer.positionY - (activePlayer.isCrouching ? activePlayer.standingHeight - activePlayer.crouchingHeight : 0),
      targetX = activePlayer.positionX + activePlayer.width / 2,
      targetY = targetTop + activePlayer.standingHeight * 0.2,
      flightTime = Math.max(0.1, Math.abs(targetX - positionX) / Math.max(speed, 1));
    velocityY = (targetY - positionY) / flightTime;
  }
  projectiles.push({
    positionX: options.positionX ?? positionX,
    positionY: options.positionY ?? positionY,
    width: options.width ?? 12,
    height: options.height ?? 9,
    velocityX: options.velocityX ?? actorEntity.direction * speed,
    velocityY: options.velocityY ?? velocityY,
    gravity: options.gravity ?? 0,
    life: options.life ?? 2.5,
    hostile,
    color,
    damage: validDamage,
  });
  playSound(hostile ? 180 : 520, 0.06);
}

// Apply damage to an actor and handle swapping or defeat.
function damagePlayer(actorEntity, damageAmount = 0.5) {
  if ((mode !== 'play' && mode !== 'battle') || actorEntity.invulnerabilityTime > 0 || actorEntity.lives <= 0) return;
  let validDamage = Number.isFinite(damageAmount) && damageAmount > 0 ? damageAmount : 0.5;
  actorEntity.lives = Math.max(0, actorEntity.lives - validDamage);
  actorEntity.invulnerabilityTime = 1.5;
  spawnImpactParticles(actorEntity.positionX, actorEntity.positionY, '#ff577d');
  playSound(100, 0.25);
  if (actorEntity.lives === 0) {
    if (partner && partner.lives > 0 && actorEntity === activePlayer) {
      [activePlayer, partner] = [partner, activePlayer];
      showNotice('À toi de terminer !');
    } else if (mode === 'battle') {
      return;
    } else if (!partner || (activePlayer.lives <= 0 && partner.lives <= 0)) {
      beginPlatformDefeat(actorEntity);
    }
  }
}

// Apply damage to an enemy when it is vulnerable.
function damageEnemy(enemyActor, damageAmount) {
  if (enemyActor.health <= 0) return;
  if (enemyActor.id === 'lord' && mode !== 'battle' && (bossShieldActive || enemyActor.stunTime <= 0)) {
    showNotice('Désactive le bouclier avec Coline, puis étourdis Moka avec Alex !');
    return;
  }
  enemyActor.health = Math.max(0, enemyActor.health - damageAmount);
  const platformEnemy = Boolean(ENEMY_BEHAVIORS[enemyActor.id]);
  if (platformEnemy) interruptEnemyAttack(enemyActor, enemyActor.health <= 0 ? 'death' : 'hurt');
  enemyActor.attackWindup = 0;
  if (!platformEnemy) enemyActor.state = 'hurt';
  enemyActor.hurtTime = 0.24;
  if (!platformEnemy) enemyActor.animationTime = 0;
  spawnImpactParticles(enemyActor.positionX + enemyActor.width / 2, enemyActor.positionY + enemyActor.height / 2, '#ffd18c');
  if (enemyActor.health <= 0) {
    enemyActor.deathTime = 0.55;
    if (!platformEnemy) enemyActor.state = 'death';
    if (enemyActor.id !== 'lord')
      heartPickups.push({
        positionX: enemyActor.positionX + enemyActor.width / 2 - 12,
        positionY: enemyActor.positionY + enemyActor.height / 2 - 12,
        width: 24,
        height: 24,
        velocityY: -180,
        floatTime: 0,
        grounded: false,
        groundedVisualOffset: 0,
        healing: 1,
        collected: false,
      });
    if (enemyActor.id === 'miaougpt') {
      bossShieldActive = false;
      showNotice('MiaouGPT hors service !');
    }
    playSound(260, 0.15);
  }
}

// Trigger the active character's special attack.
function activateSpecialPower() {
  if (activePlayer.cooldown > 0) return;
  activePlayer.cooldown = 20;
  activePlayer.attack = 0.6;
  activePlayer.state = 'special';
  activePlayer.animationTime = 0;
  let isAlex = activePlayer.id === 'alex';
  showNotice(isAlex ? 'PAR LA FORCE DE TONI… EWWW 🤌 !' : 'MAIS QUEL ENFOIRÉ !');
  spawnImpactParticles(activePlayer.positionX + activePlayer.width / 2, activePlayer.positionY + 30, isAlex ? '#ffd36a' : '#d99aff');
  playSound(isAlex ? 720 : 330, 0.4);
  for (let enemyActor of enemies) {
    if (enemyActor.health <= 0) continue;
    if (currentLevelIndex !== 4 && Math.abs(enemyActor.positionX - activePlayer.positionX) > 480) continue;
    if (isAlex) {
      if (enemyActor.id !== 'lord' || !bossShieldActive) enemyActor.stunTime = 4;
      enemyActor.attackWindup = 0;
      if (enemyActor.id !== 'lord') interruptEnemyAttack(enemyActor, 'stunned');
    } else {
      if (enemyActor.id === 'lord') {
        bossShieldActive = false;
        enemyActor.stunTime = 0;
      } else {
        enemyActor.stunTime = 3;
        damageEnemy(enemyActor, 1);
        if (enemyActor.health > 0) interruptEnemyAttack(enemyActor, 'stunned');
      }
    }
  }
}

