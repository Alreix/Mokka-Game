// Presentation events are emitted only when gameplay actually commits an action.
// This queue is visual-only: no reference to a mutable actor and no gameplay decisions.
const feedbackEffects = [];
const FEEDBACK_LIFETIMES = Object.freeze({impact: .32, electric: .32, landing: .28, heal: .48,
  'shield-hit': .35, 'shield-break': .55, 'portal-charge': .4});
function emitGameEvent(type, data = {}, fallback = null) {
  const event = { type, ...data };
  if (Object.hasOwn(FEEDBACK_LIFETIMES, event.effect) && Number.isFinite(event.x) && Number.isFinite(event.y)) {
    if (feedbackEffects.length >= 96) feedbackEffects.shift();
    feedbackEffects.push({ effect: event.effect, x: event.x, y: event.y, battle: Boolean(event.battle),
      elapsed: 0, duration: FEEDBACK_LIFETIMES[event.effect] });
  }
  // audio.js v02 can implement this synchronous dispatcher. A false return
  // means unavailable; the current synthesized sounds remain functional.
  let handled = false;
  if (typeof playGameEvent === 'function') {
    try { handled = playGameEvent(event) === true; } catch (error) { console.warn('Audio event unavailable:', error); }
  }
  if (!handled && fallback) playSound(...fallback);
}
// A source identity belongs to an actor instance, not its species or screen position.
// This lets the audio layer cancel one enemy's windup without affecting another.
const feedbackActorKeys = new WeakMap();
let feedbackActorSequence = 0;
function feedbackActorKey(actor) {
  if (!feedbackActorKeys.has(actor)) feedbackActorKeys.set(actor, ++feedbackActorSequence);
  return feedbackActorKeys.get(actor);
}
function actorEvent(type, actor, extra = {}, fallback = null) {
  emitGameEvent(type, { id: actor.id, sourceKey: feedbackActorKey(actor), x: actor.positionX + actor.width / 2,
    y: actor.positionY + actor.height / 2, ...extra }, fallback);
}
function cancelActorEvent(type, actor) {
  const key = feedbackActorKeys.get(actor);
  if (key !== undefined) globalThis.MOKKA_AUDIO?.cancelEvent(type, key);
}
function updateFeedback(deltaTime) {
  for (let i = feedbackEffects.length - 1; i >= 0; i--) {
    feedbackEffects[i].elapsed += deltaTime;
    if (feedbackEffects[i].elapsed >= feedbackEffects[i].duration) feedbackEffects.splice(i, 1);
  }
}
function clearFeedback() { feedbackEffects.length = 0; }

// Spawn particles for impact and damage effects.
function spawnImpactParticles(positionX, positionY, color, visualEffect = null, visualSource = null) {
  for (let index = 0; index < 14; index++)
    particles.push({
      positionX,
      positionY,
      velocityX: (Math.random() - 0.5) * 260,
      velocityY: -Math.random() * 180,
      life: 0.3 + Math.random() * 0.4,
      color,
      visualEffect, visualSource,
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
    sourceId: actorEntity.id,
    color,
    damage: validDamage,
  });
  // Enemy fire is announced once at release (including printer's three shots).
  if (!hostile) actorEvent('hero.shot', actorEntity, {}, [520, 0.06]);
  else if (typeof playGameEvent !== 'function') playSound(180, 0.06);
}

// Apply damage to an actor and handle swapping or defeat.
function damagePlayer(actorEntity, damageAmount = 0.5, effect = 'impact') {
  if ((mode !== 'play' && mode !== 'battle') || actorEntity.invulnerabilityTime > 0 || actorEntity.lives <= 0) return;
  let validDamage = Number.isFinite(damageAmount) && damageAmount > 0 ? damageAmount : 0.5;
  actorEntity.lives = Math.max(0, actorEntity.lives - validDamage);
  actorEntity.invulnerabilityTime = 1.5;
  spawnImpactParticles(actorEntity.positionX, actorEntity.positionY, '#ff577d', effect);
  actorEvent(actorEntity.lives === 0 ? 'hero.death' : 'hero.hurt', actorEntity, { effect }, [100, 0.25]);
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
  if (platformEnemy && enemyActor.health <= 0) interruptEnemyAttack(enemyActor, 'death');
  if (!platformEnemy || enemyActor.health <= 0) enemyActor.attackWindup = 0;
  if (!platformEnemy) enemyActor.state = 'hurt';
  enemyActor.hurtTime = 0.24;
  if (!platformEnemy) enemyActor.animationTime = 0;
  spawnImpactParticles(enemyActor.positionX + enemyActor.width / 2, enemyActor.positionY + enemyActor.height / 2, '#ffd18c', enemyActor.id === 'lord' ? null : 'impact');
  if (enemyActor.id !== 'lord') actorEvent(enemyActor.health <= 0 ? 'enemy.death' : 'enemy.hurt', enemyActor, {effect: 'impact'}, enemyActor.health <= 0 ? [260, 0.15] : null);
  if (enemyActor.health <= 0) {
    enemyActor.deathTime = 0.55;
    if (!platformEnemy) enemyActor.state = 'death';
    if (enemyActor.id !== 'lord' && Math.random() < 0.20)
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
    if (enemyActor.id === 'lord' && mode !== 'battle') playSound(260, 0.15);
    else if (enemyActor.id !== 'lord' && mode === 'play' && !enemies.some(actor => actor.health > 0)) {
      emitGameEvent('world.portal-charge', {effect: 'portal-charge', x: worldWidth - 52, y: 405});
      showNotice('Tous les ennemis sont neutralisés : portail ouvert !');
    }
  }
}

// Trigger the active character's special attack.
function activateSpecialPower() {
  if (activePlayer.cooldown > 0) return;
  activePlayer.cooldown = SPECIAL_POWER_COOLDOWN;
  activePlayer.attack = 0.6;
  activePlayer.state = 'special';
  activePlayer.animationTime = 0;
  let isAlex = activePlayer.id === 'alex';
  showNotice(isAlex ? 'PAR LA FORCE DE TONI… EWWW 🤌 !' : 'MAIS QUEL ENFOIRÉ !');
  spawnImpactParticles(activePlayer.positionX + activePlayer.width / 2, activePlayer.positionY + 30, isAlex ? '#ffd36a' : '#d99aff', 'special', activePlayer.id);
  actorEvent('hero.special', activePlayer, {}, [isAlex ? 720 : 330, 0.4]);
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

