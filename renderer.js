// Draw a filled rectangle with the requested color.
function drawRectangle(positionX, positionY, width, height, color) {
  context.fillStyle = color;
  context.fillRect(positionX, positionY, width, height);
}

// Draw bold text with the requested size and color.
function drawText(message, positionX, positionY, size = 18, color = '#fff', maxWidth = Infinity) {
  context.font = `bold ${size}px system-ui`;
  while (size > 10 && context.measureText(message).width > maxWidth) {
    size--;
    context.font = `bold ${size}px system-ui`;
  }
  context.fillStyle = color;
  if (Number.isFinite(maxWidth)) context.fillText(message, positionX, positionY, maxWidth);
  else context.fillText(message, positionX, positionY);
}

// Draw full, half, or empty hearts for a player's current health.
function drawHearts(actorEntity, positionX, positionY) {
  for (let index = 0; index < actorEntity.maxLives; index++) {
    let heartX = positionX + index * 19;
    drawText('♡', heartX, positionY, 17, '#fff');
    let fill = Math.max(0, Math.min(1, actorEntity.lives - index));
    if (fill > 0) {
      context.save();
      context.beginPath();
      context.rect(heartX, positionY - 16, context.measureText('♥').width * fill, 20);
      context.clip();
      drawText('♥', heartX, positionY, 17, '#ff577d');
      context.restore();
    }
  }
}

// Draw an actor using actorEntity loaded sprite or the fallback shape.
function drawActor(actorEntity) {
  if (actorEntity.lives <= 0 && actorEntity.state !== 'death') return;
  if (actorEntity.lives > 0 && actorEntity.invulnerabilityTime > 0 && Math.floor(gameTime * 12) % 2) return;
  let animation = actorEntity.isCrouching ? 'crouch' : actorEntity.state;
  if (drawSpriteFrame(context, actorEntity.id, animation, actorEntity.animationTime, actorEntity.positionX - 10, actorEntity.positionY - 8, actorEntity.width + 20, actorEntity.height + 8, actorEntity.direction)) return;
  let positionX = actorEntity.positionX,
    positionY = actorEntity.positionY,
    bobOffset = actorEntity.state === 'run' ? Math.sin(gameTime * 18) * 3 : 0;
  drawRectangle(positionX + 7, positionY + 28, 28, 30, actorEntity.id === 'alex' ? '#76549a' : '#c18bb8');
  drawRectangle(positionX + 9, positionY + 55, 10, 17, '#38243f');
  drawRectangle(positionX + 24, positionY + 55, 10, 17, '#38243f');
  drawRectangle(positionX + 8, positionY + 5 + bobOffset, 26, 26, '#dca47e');
  if (actorEntity.id === 'alex') {
    for (let index = 0; index < 5; index++) {
      context.fillStyle = '#644333';
      context.beginPath();
      context.arc(positionX + 9 + index * 6, positionY + 5 + bobOffset + (index % 2) * 3, 6, 0, 7);
      context.fill();
    }
    drawRectangle(positionX + 9, positionY + 15 + bobOffset, 10, 5, '#302431');
    drawRectangle(positionX + 23, positionY + 15 + bobOffset, 10, 5, '#302431');
    drawRectangle(positionX + 14, positionY + 26 + bobOffset, 17, 5, '#704635');
  } else {
    drawRectangle(positionX + 3, positionY + 3 + bobOffset, 7, 43, '#704333');
    drawRectangle(positionX + 33, positionY + 3 + bobOffset, 7, 43, '#704333');
    drawRectangle(positionX + 8, positionY + bobOffset, 26, 7, '#704333');
  }
  if (actorEntity.attack > 0) drawRectangle(positionX + (actorEntity.direction > 0 ? 34 : -12), positionY + 32, 20, 7, '#ffe29a');
}

// Show the locked attack path before it becomes dangerous.
function drawEnemyWarning(enemyActor) {
  if (!ENEMY_BEHAVIORS[enemyActor.id]) return;
  const area = enemyActor.warningArea || enemyActor.attackArea;
  const color = ATTACK_COLORS[enemyActor.id];
  context.save();
  if (area) {
    context.globalAlpha = enemyActor.aiState === 'windup' ? 0.26 : 0.18;
    drawRectangle(area.positionX, area.positionY, area.width, area.height, color);
    context.globalAlpha = 0.7;
    context.strokeStyle = color;
    context.lineWidth = 2;
    context.strokeRect(area.positionX, area.positionY, area.width, area.height);
    if (enemyActor.aiState === 'windup' && CHARGE_SPEEDS[enemyActor.id]) {
      context.font = 'bold 20px system-ui';
      context.fillStyle = color;
      context.fillText(enemyActor.direction > 0 ? '▶' : '◀', enemyCenterX(enemyActor) - 10, enemyActor.positionY - 12);
    }
  } else if (enemyActor.aiState === 'windup') {
    context.strokeStyle = color;
    context.lineWidth = 2;
    context.globalAlpha = 0.75;
    context.setLineDash([6, 5]);
    const sourceX = enemyCenterX(enemyActor);
    const sourceY = enemyCenterY(enemyActor);
    const angle = Math.atan2(enemyActor.attackTargetY - sourceY, enemyActor.attackTargetX - sourceX);
    const distance = Math.min(230, Math.hypot(enemyActor.attackTargetX - sourceX, enemyActor.attackTargetY - sourceY));
    for (const offset of enemyActor.id === 'printer' ? [-12, 0, 12] : [0]) {
      const direction = angle + offset * Math.PI / 180;
      context.beginPath();
      context.moveTo(sourceX, sourceY);
      context.lineTo(sourceX + Math.cos(direction) * distance, sourceY + Math.sin(direction) * distance);
      context.stroke();
    }
  }
  context.restore();
}

// Draw an enemy with a health bar and the boss shield.
function drawEnemy(enemyActor) {
  if (enemyActor.health <= 0 && enemyActor.deathTime <= 0) return;
  drawEnemyWarning(enemyActor);
  const animationTime = enemyActor.state === 'attack' && ENEMY_BEHAVIORS[enemyActor.id]
    ? Math.min(enemyActor.animationTime, 3 / 8) : enemyActor.animationTime;
  if (!drawSpriteFrame(context, enemyActor.id, enemyActor.state, animationTime, enemyActor.positionX, enemyActor.positionY, enemyActor.width, enemyActor.height, enemyActor.direction)) {
    let positionX = enemyActor.positionX,
      positionY = enemyActor.positionY;
    if (enemyActor.id === 'lord') {
      context.fillStyle = '#211a2d';
      context.beginPath();
      context.ellipse(positionX + 60, positionY + 76, 55, 47, 0, 0, 7);
      context.fill();
      context.beginPath();
      context.moveTo(positionX + 10, positionY + 65);
      context.lineTo(positionX + 18, positionY + 8);
      context.lineTo(positionX + 45, positionY + 32);
      context.lineTo(positionX + 82, positionY + 32);
      context.lineTo(positionX + 105, positionY + 8);
      context.lineTo(positionX + 112, positionY + 65);
      context.fill();
      drawRectangle(positionX + 30, positionY + 49, 18, 8, '#ffdb68');
      drawRectangle(positionX + 76, positionY + 49, 18, 8, '#ffdb68');
      drawRectangle(positionX + 43, positionY + 13, 40, 9, '#ffcc62');
    } else {
      let isOrganic = ['alien', 'zombie', 'scooter', 'vr', 'hacker'].includes(enemyActor.id);
      drawRectangle(positionX + 5, positionY + 9, enemyActor.width - 10, enemyActor.height - 15, isOrganic ? '#77a779' : '#71608d');
      drawRectangle(positionX + 10, positionY + 15, 12, 8, '#ff5577');
      drawRectangle(positionX + 31, positionY + 15, 12, 8, '#ff5577');
      drawRectangle(positionX + 8, positionY + enemyActor.height - 8, 12, 8, '#302239');
      drawRectangle(positionX + 34, positionY + enemyActor.height - 8, 12, 8, '#302239');
    }
  }
  if (enemyActor.isElite && enemyActor.health > 0) {
    context.strokeStyle = '#ffd36a';
    context.lineWidth = 2;
    context.strokeRect(enemyActor.positionX - 2, enemyActor.positionY - 2, enemyActor.width + 4, enemyActor.height + 4);
  }
  if (enemyActor.health > 0) {
    let label = `${names[enemyActor.id] || enemyActor.id}${enemyActor.isElite ? ' · ÉLITE' : ''}`;
    let screenX = enemyActor.positionX - cameraOffset;
    if (screenX + enemyActor.width > 0 && screenX < VIEWPORT_WIDTH) {
      context.save();
      context.font = 'bold 11px system-ui';
      context.textAlign = 'center';
      let labelWidth = context.measureText(label).width,
        labelCenterX = Math.max(
          cameraOffset + labelWidth / 2 + 5,
          Math.min(cameraOffset + VIEWPORT_WIDTH - labelWidth / 2 - 5, enemyActor.positionX + enemyActor.width / 2),
        );
      drawRectangle(labelCenterX - labelWidth / 2 - 4, enemyActor.positionY - 33, labelWidth + 8, 16, '#1b142cdd');
      drawText(label, labelCenterX, enemyActor.positionY - 20, 11, enemyActor.isElite ? '#ffd36a' : '#fff4db');
      context.restore();
    }
    drawRectangle(enemyActor.positionX, enemyActor.positionY - 9, enemyActor.width, 4, '#35253e');
    drawRectangle(enemyActor.positionX, enemyActor.positionY - 9, (enemyActor.width * enemyActor.health) / enemyActor.maxHealth, 4, '#f77d9e');
    if (enemyActor.stunTime > 0) drawText('✦ ✦', enemyActor.positionX, enemyActor.positionY - 15, 14, '#ffe29a');
    if (enemyActor.id === 'lord' && bossShieldActive) {
      context.strokeStyle = '#c19bff';
      context.lineWidth = 3;
      context.beginPath();
      context.ellipse(enemyActor.positionX + enemyActor.width / 2, enemyActor.positionY + enemyActor.height / 2, enemyActor.width * 0.65, enemyActor.height * 0.6, 0, 0, 7);
      context.stroke();
    }
  }
}

function drawBattlePanel(positionX, positionY, width, height, backgroundColor = '#f5f2df') {
  drawRectangle(positionX, positionY, width, height, backgroundColor);
  context.strokeStyle = '#28243a';
  context.lineWidth = 4;
  context.strokeRect(positionX + 2, positionY + 2, width - 4, height - 4);
  context.strokeStyle = '#fff';
  context.lineWidth = 1;
  context.strokeRect(positionX + 7, positionY + 7, width - 14, height - 14);
}

function drawBattleText(message, positionX, positionY, size = 14, color = '#28243a', maxWidth = Infinity) {
  context.font = `bold ${size}px monospace`;
  while (size > 9 && context.measureText(message).width > maxWidth) {
    size--;
    context.font = `bold ${size}px monospace`;
  }
  context.fillStyle = color;
  if (Number.isFinite(maxWidth)) context.fillText(message, positionX, positionY, maxWidth);
  else context.fillText(message, positionX, positionY);
}

function drawBattleHealthBar(positionX, positionY, width, health, maxHealth, color) {
  drawRectangle(positionX, positionY, width, 12, '#8a8a82');
  drawRectangle(positionX, positionY, width * Math.max(0, health) / maxHealth, 12, color);
  context.strokeStyle = '#28243a';
  context.lineWidth = 1;
  context.strokeRect(positionX, positionY, width, 12);
}

function drawBattleHero(actorEntity, positionX, positionY, width, height) {
  let animation = {
    idle: 'back',
    attack: 'back-attack',
    special: 'back-special',
    hurt: 'back-hurt',
    guard: 'back-guard',
    death: 'back-death',
  }[actorEntity.state] || 'back';
  let progress = Math.min(1, actorEntity.animationTime / 0.5);
  let lunge = actorEntity.state === 'attack'
    ? Math.sin(progress * Math.PI) * 24
    : actorEntity.state === 'special'
      ? Math.sin(progress * Math.PI) * 12
      : 0;
  positionX += lunge;
  context.save();
  if (actorEntity.lives <= 0) context.globalAlpha = 0.4;
  if (!drawSpriteFrame(context, actorEntity.id, animation, actorEntity.animationTime, positionX, positionY, width, height, 1)) {
    let clothesColor = actorEntity.id === 'alex' ? '#76549a' : '#c18bb8';
    drawRectangle(positionX + width * 0.28, positionY + height * 0.34, width * 0.44, height * 0.4, clothesColor);
    drawRectangle(positionX + width * 0.32, positionY + height * 0.7, width * 0.14, height * 0.28, '#38243f');
    drawRectangle(positionX + width * 0.55, positionY + height * 0.7, width * 0.14, height * 0.28, '#38243f');
    context.fillStyle = '#dca47e';
    context.beginPath();
    context.arc(positionX + width * 0.5, positionY + height * 0.2, width * 0.22, 0, Math.PI * 2);
    context.fill();
    drawRectangle(positionX + width * 0.3, positionY + height * 0.14, width * 0.4, height * 0.07, '#704333');
  }
  context.restore();
}

function drawBattleLord(boss, positionX, positionY, width, height) {
  let animation = boss.state === 'death' ? 'death' : boss.state === 'attack' || boss.state === 'special' || boss.state === 'hurt' ? boss.state : boss.stunTime > 0 ? 'hurt' : 'idle';
  if (!drawSpriteFrame(context, 'lord', animation, boss.animationTime, positionX, positionY, width, height, -1)) {
    context.fillStyle = '#211a2d';
    context.beginPath();
    context.ellipse(positionX + width * 0.5, positionY + height * 0.68, width * 0.42, height * 0.3, 0, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.moveTo(positionX + width * 0.15, positionY + height * 0.54);
    context.lineTo(positionX + width * 0.2, positionY + height * 0.08);
    context.lineTo(positionX + width * 0.42, positionY + height * 0.35);
    context.lineTo(positionX + width * 0.62, positionY + height * 0.35);
    context.lineTo(positionX + width * 0.84, positionY + height * 0.08);
    context.lineTo(positionX + width * 0.88, positionY + height * 0.54);
    context.fill();
    drawRectangle(positionX + width * 0.29, positionY + height * 0.47, width * 0.15, height * 0.05, '#ffdb68');
    drawRectangle(positionX + width * 0.59, positionY + height * 0.47, width * 0.15, height * 0.05, '#ffdb68');
    drawRectangle(positionX + width * 0.4, positionY + height * 0.12, width * 0.22, height * 0.06, '#ffcc62');
  }
  if (bossShieldActive && boss.health > 0) {
    context.strokeStyle = '#9b63d8';
    context.lineWidth = 4;
    context.beginPath();
    context.ellipse(positionX + width / 2, positionY + height / 2, width * 0.52, height * 0.48, 0, 0, Math.PI * 2);
    context.stroke();
  }
  if (boss.stunTime > 0) drawBattleText('✦  ✦', positionX + width * 0.35, positionY - 5, 22, '#e3a321');
}

function drawBattleMessage(message, positionX, positionY, maxWidth) {
  const words = message.split(/\s+/);
  let lines = [];
  let fontSize = 12;
  do {
    context.font = `bold ${fontSize}px monospace`;
    lines = [];
    let line = '';
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (line && context.measureText(candidate).width > maxWidth) {
        lines.push(line);
        line = word;
      } else line = candidate;
    }
    if (line) lines.push(line);
    if (lines.length <= 3) break;
    fontSize--;
  } while (fontSize >= 9);
  context.fillStyle = '#28243a';
  lines.forEach((text, index) => {
    context.fillText(text, positionX, positionY + index * 14, maxWidth);
  });
}

function renderBossBattle() {
  let boss = enemies[0];
  if (!boss || !battleState) return;
  let sky = context.createLinearGradient(0, 0, 0, 360);
  sky.addColorStop(0, '#d6e5f1');
  sky.addColorStop(1, '#f3edcf');
  context.fillStyle = sky;
  context.fillRect(0, 0, VIEWPORT_WIDTH, VIEWPORT_HEIGHT);
  context.fillStyle = '#b7d4a9';
  context.beginPath();
  context.ellipse(450, 337, 560, 116, 0, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = '#d5e0b0';
  context.beginPath();
  context.ellipse(490, 355, 410, 65, 0, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = '#88785c';
  context.beginPath();
  context.ellipse(735, 310, 120, 22, 0, 0, Math.PI * 2);
  context.fill();
  context.beginPath();
  context.ellipse(250, 333, 160, 24, 0, 0, Math.PI * 2);
  context.fill();
  drawBattleLord(boss, 650, 66, 190, 245);
  let alex = activePlayer.id === 'alex' ? activePlayer : partner;
  let coline = activePlayer.id === 'coline' ? activePlayer : partner;
  drawBattleHero(alex, 145, 205, 95, 127);
  drawBattleHero(coline, 270, 205, 95, 127);

  drawBattlePanel(20, 20, 540, 105);
  drawBattleText('LORD MOKA  Nv. 5', 40, 51, 17);
  drawBattleText(`PHASE ${bossPhase}`, 405, 51, 15, '#7543a5', 135);
  drawBattleHealthBar(40, 68, 285, boss.health, boss.maxHealth, '#e77b67');
  drawBattleText(`PV ${Math.max(0, boss.health)} / ${boss.maxHealth}`, 40, 101, 14);
  drawBattleText(bossShieldActive ? `Bouclier ${battleState.shieldHits}/3` : 'Bouclier brisé', 190, 101, 13, bossShieldActive ? '#7543a5' : '#347a4b', 180);
  drawBattleText(boss.stunTime > 0 ? 'ÉTOURDI' : 'Pas étourdi', 405, 101, 13, boss.stunTime > 0 ? '#b97900' : '#55515c', 135);
  drawBattlePanel(20, 135, 540, 60);
  const announcedAttack = battleState.payload?.announcement || battleState.announcedAttack;
  const targetNames = announcedAttack?.targets.filter((actorEntity) => actorEntity.lives > 0).map((actorEntity) => actorEntity.id === 'alex' ? 'Alex' : 'Coline').join(' et ') || 'aucune cible';
  drawBattleText('PROCHAINE ATTAQUE', 40, 157, 13, '#7543a5');
  drawBattleText(`${announcedAttack?.name || '—'} → ${targetNames}`, 40, 180, 14, '#28243a', 500);

  drawBattlePanel(20, 320, 565, 215);
  let turnLabel = battleState.resolving
    ? battleState.phase === 'bossReaction'
      ? 'CONTRE-ATTAQUE DE LORD MOKA'
      : 'TOUR EN COURS'
    : `À TOI : ${activePlayer.id === 'alex' ? 'ALEX' : 'COLINE'}`;
  let turnPanelColor = battleState.resolving
    ? '#9a83b4'
    : activePlayer.id === 'alex'
      ? '#bceafa'
      : '#efb3d3';
  let turnTextColor = battleState.resolving
    ? '#fff7cf'
    : activePlayer.id === 'alex'
      ? '#235d76'
      : '#87355f';
  drawBattlePanel(42, 331, 521, 38, turnPanelColor);
  drawBattleText(turnLabel, 52, 357, 16, turnTextColor, 500);
  drawBattleMessage(battleState.message, 42, 385, 521);

  let actionLabels = [
    'ATTAQUER',
    `${activePlayer.id === 'coline' ? 'DANS TA FACE' : 'TONI… EWWW'}  x${activePlayer.specialUses}`,
    `OBJET  x${activePlayer.items}`,
    'DEFENDRE',
  ];
  let actionPositions = [
    [42, 452],
    [310, 452],
    [42, 487],
    [310, 487],
  ];
  battleState.actionRects = [];
  actionLabels.forEach((actionLabel, index) => {
    let [positionX, positionY] = actionPositions[index];
    let rect = { positionX: positionX - 8, positionY: positionY - 25, width: 235, height: 34 };
    battleState.actionRects.push(rect);
    let available = !battleState.resolving && battleActionAvailable(index);
    let isSelected = available && battleState.actionIndex === index;
    drawRectangle(rect.positionX, rect.positionY, rect.width, rect.height, !available ? '#d0ccca' : isSelected ? '#ffd79a' : '#fffdf4');
    context.strokeStyle = isSelected ? '#a44881' : '#28243a';
    context.lineWidth = isSelected ? 3 : 2;
    context.strokeRect(rect.positionX + 1, rect.positionY + 1, rect.width - 2, rect.height - 2);
    drawBattleText(isSelected ? '>' : ' ', positionX + 2, positionY - 3, 15, '#a44881');
    drawBattleText(actionLabel, positionX + 22, positionY - 3, 14, available ? '#28243a' : '#77727a', rect.width - 35);
  });
  drawBattleText('Clic ou Flèches puis Entrée', 42, 526, 14, '#55515c');

  drawBattlePanel(600, 320, 345, 215);
  drawBattleText('EQUIPE', 620, 348, 17);
  let teamActors = [activePlayer, partner].sort((first, second) => first.id === 'alex' ? -1 : second.id === 'alex' ? 1 : 0);
  teamActors.forEach((actorEntity, index) => {
    if (!actorEntity) return;
    let rowY = 390 + index * 72;
    let actorName = actorEntity.id === 'alex' ? 'ALEX' : 'COLINE';
    let isActive = actorEntity === activePlayer;
    let actorColor = actorEntity.id === 'alex' ? '#287b9e' : '#9a4b7a';
    if (isActive) drawRectangle(612, rowY - 21, 320, 68, '#ffdfab');
    if (isActive) drawBattleText('>', 620, rowY, 14, actorColor);
    drawBattleText(
      actorEntity.lives <= 0 ? `${actorName}  K.O.` : actorName,
      642,
      rowY,
      14,
      isActive ? actorColor : '#55515c',
    );
    drawBattleHealthBar(
      730,
      rowY - 8,
      185,
      actorEntity.lives,
      actorEntity.maxLives,
      actorEntity.id === 'alex' ? '#64a7c8' : '#bd6f9d',
    );
    drawBattleText(`PV ${actorEntity.lives} / ${actorEntity.maxLives}`, 730, rowY + 21, 15);
    drawBattleText(`Pouvoir ${actorEntity.specialUses}/3 · Objets ${actorEntity.items}/3`, 730, rowY + 43, 12, '#55515c');
  });
}

function drawFallbackBackground(levelIndex) {
  const parallaxOffset = cameraOffset * 0.18;
  if (levelIndex === 0) {
    for (let index = 0; index < 65; index++) {
      let x = (index * 173 - parallaxOffset) % VIEWPORT_WIDTH;
      drawRectangle((x + VIEWPORT_WIDTH) % VIEWPORT_WIDTH, 35 + ((index * 79) % 240), 2, 2, '#f6c6d6');
    }
    for (let index = 0; index < 15; index++) {
      let x = index * 100 - ((cameraOffset * 0.3) % 100);
      let height = 65 + ((index * 37) % 120);
      drawRectangle(x, 460 - height, 78, height, '#33243f');
      for (let windowIndex = 0; windowIndex < 4; windowIndex++)
        drawRectangle(x + 12 + windowIndex * 14, 470 - height, 6, 12, '#e9a365');
    }
  } else if (levelIndex === 1) {
    context.strokeStyle = '#d1a888';
    context.lineWidth = 2;
    for (let x = -((cameraOffset * 0.15) % 80); x < VIEWPORT_WIDTH; x += 80) {
      context.beginPath();
      context.moveTo(x, 70);
      context.lineTo(x, 395);
      context.stroke();
    }
    for (let y = 110; y < 395; y += 65) {
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(VIEWPORT_WIDTH, y);
      context.stroke();
    }
    for (let index = 0; index < 6; index++) {
      let x = index * 190 - ((cameraOffset * 0.24) % 190);
      drawRectangle(x, 125, 135, 120, '#62443f');
      drawRectangle(x + 7, 132, 121, 106, '#aa7460');
      drawRectangle(x + 62, 132, 3, 106, '#61483c');
      drawRectangle(x + 35, 183, 7, 7, '#f4cd8a');
      drawRectangle(x + 87, 183, 7, 7, '#f4cd8a');
      drawRectangle(x - 15, 305, 165, 12, '#e0b07d');
    }
  } else if (levelIndex === 2) {
    context.fillStyle = '#d5e5ad';
    context.beginPath();
    context.arc(760, 125, 42, 0, Math.PI * 2);
    context.fill();
    for (let index = 0; index < 9; index++) {
      let x = index * 130 - ((cameraOffset * 0.23) % 130);
      let height = 80 + (index * 43) % 85;
      drawRectangle(x, 400 - height, 78, height, '#253b39');
      drawRectangle(x + 12, 405 - height, 8, 15, '#77926d');
      drawRectangle(x + 41, 405 - height, 8, 15, '#77926d');
      drawRectangle(x + 37, 365 - height, 3, height + 35, '#172a2b');
      drawRectangle(x + 22, 370 - height, 35, 5, '#172a2b');
    }
    for (let index = 0; index < 7; index++) {
      let x = index * 155 - ((cameraOffset * 0.36) % 155);
      drawRectangle(x + 22, 375, 34, 30, '#384b46');
      drawRectangle(x + 29, 368, 20, 8, '#53675a');
    }
  } else if (levelIndex === 3) {
    for (let index = 0; index < 18; index++) {
      let x = index * 64 - ((cameraOffset * 0.22) % 64);
      drawRectangle(x, 85, 3, 310, index % 2 ? '#744ba7' : '#3b72a6');
      drawRectangle(x + 14, 112 + ((index * 47) % 170), 3, 26, '#d77cd1');
      drawRectangle(x + 31, 160 + ((index * 31) % 130), 3, 18, '#7fe5e0');
    }
    for (let index = 0; index < 8; index++) {
      let x = index * 140 - ((cameraOffset * 0.32) % 140);
      drawRectangle(x, 260, 100, 145, '#251c49');
      drawRectangle(x + 8, 268, 84, 129, '#41316e');
      for (let row = 0; row < 5; row++)
        drawRectangle(x + 17, 278 + row * 22, 66, 4, row % 2 ? '#7de2d1' : '#d27bd4');
    }
  }
  drawFallbackAccents(levelIndex);
}

function drawFallbackAccents(levelIndex) {
  context.save();
  if (levelIndex === 0) {
    context.globalAlpha = 0.72;
    context.fillStyle = '#ffe5ae';
    context.beginPath();
    context.arc(760, 105, 31, 0, Math.PI * 2);
    context.fill();
    for (let index = 0; index < 24; index++) {
      let x = (index * 97 - cameraOffset * 0.08 + VIEWPORT_WIDTH) % VIEWPORT_WIDTH;
      let y = 35 + (index * 53) % 230;
      let twinkle = 1 + Math.sin(gameTime * 2 + index) * 1.2;
      drawRectangle(x, y, twinkle, twinkle, '#fff0bd');
    }
    let saucerX = 180 + ((gameTime * 16 - cameraOffset * 0.12) % (VIEWPORT_WIDTH + 120));
    context.fillStyle = '#a8e8f4';
    context.beginPath();
    context.ellipse(saucerX, 112 + Math.sin(gameTime * 0.8) * 8, 31, 8, 0, 0, Math.PI * 2);
    context.fill();
    drawRectangle(saucerX - 13, 101 + Math.sin(gameTime * 0.8) * 8, 26, 8, '#d9f9ff');
    context.globalAlpha = 0.16;
    context.fillStyle = '#b7f5ff';
    context.beginPath();
    context.moveTo(saucerX - 16, 120 + Math.sin(gameTime * 0.8) * 8);
    context.lineTo(saucerX + 16, 120 + Math.sin(gameTime * 0.8) * 8);
    context.lineTo(saucerX + 56, 330);
    context.lineTo(saucerX - 56, 330);
    context.closePath();
    context.fill();
  } else if (levelIndex === 1) {
    context.strokeStyle = '#d7a47a';
    context.lineWidth = 2;
    for (let index = 0; index < 4; index++) {
      let x = 110 + index * 260 - ((cameraOffset * 0.12) % 260);
      context.beginPath();
      context.moveTo(x, 0);
      context.lineTo(x, 44);
      context.stroke();
      context.fillStyle = '#ffdb91';
      context.beginPath();
      context.ellipse(x, 51, 22, 7, 0, 0, Math.PI * 2);
      context.fill();
      drawRectangle(x - 15, 58, 30, 2, '#fff0bd');
    }
    for (let index = 0; index < 12; index++) {
      let x = (index * 83 - gameTime * 13 + VIEWPORT_WIDTH) % VIEWPORT_WIDTH;
      let y = 275 - ((gameTime * 18 + index * 31) % 95);
      drawRectangle(x, y, 4, 4, 'rgba(255, 227, 180, 0.48)');
    }
    drawRectangle(40, 390, 180, 8, '#c58d68');
    drawRectangle(48, 398, 164, 3, '#f2c08a');
  } else if (levelIndex === 2) {
    context.globalAlpha = 0.22;
    drawRectangle(0, 350 + Math.sin(gameTime * 0.4) * 8, VIEWPORT_WIDTH, 24, '#c2ded0');
    drawRectangle(0, 390 + Math.sin(gameTime * 0.3 + 2) * 7, VIEWPORT_WIDTH, 18, '#bdd8cc');
    context.globalAlpha = 0.55;
    context.strokeStyle = '#b1e6c6';
    context.lineWidth = 2;
    let signalX = 760 - ((cameraOffset * 0.1) % 500);
    for (let radius = 20; radius <= 55; radius += 17) {
      context.beginPath();
      context.arc(signalX, 275, radius, -Math.PI * 0.78, -Math.PI * 0.22);
      context.stroke();
    }
    drawRectangle(signalX - 3, 269, 6, 28, '#a7d8b8');
  } else if (levelIndex === 3) {
    let scanY = 90 + ((gameTime * 48) % 300);
    context.globalAlpha = 0.2;
    drawRectangle(0, scanY, VIEWPORT_WIDTH, 3, '#8ef9ed');
    context.globalAlpha = 0.45;
    for (let index = 0; index < 26; index++) {
      let x = (index * 61 - gameTime * 24 + VIEWPORT_WIDTH * 2) % VIEWPORT_WIDTH;
      let y = 115 + (index * 37) % 240;
      drawRectangle(x, y, 3 + index % 4, 3, index % 2 ? '#83e7e1' : '#d17de3');
    }
    context.globalAlpha = 0.12;
    for (let y = 100; y < 430; y += 6) drawRectangle(0, y, VIEWPORT_WIDTH, 1, '#a8a2ff');
  }
  context.restore();
}

const PLATFORM_PALETTES = [
  ['#6f487e', '#e6a3bd'],
  ['#8a574d', '#f3c27b'],
  ['#506a59', '#b6d084'],
  ['#493b78', '#7fe5e0'],
  ['#6f487e', '#e6a3bd'],
];

function drawLevelPlatform(platform, levelIndex, index) {
  if (platform.disabled) {
    context.globalAlpha = 0.34;
    for (let fragment = 0; fragment < 4; fragment++)
      drawRectangle(platform.positionX + fragment * (platform.width / 4) + (fragment % 2 ? 5 : 0), platform.positionY + (fragment % 2 ? 4 : 0), platform.width / 5, 4, '#e78bff');
    context.globalAlpha = 1;
    return;
  }
  let colors = PLATFORM_PALETTES[levelIndex];
  drawRectangle(platform.positionX, platform.positionY, platform.width, 13, colors[0]);
  drawRectangle(platform.positionX, platform.positionY, platform.width, 4, colors[1]);
  if (levelIndex === 0) {
    for (let seam = 24; seam < platform.width; seam += 28)
      drawRectangle(platform.positionX + seam, platform.positionY + 5, 2, 8, '#503460');
    drawRectangle(platform.positionX + 7, platform.positionY + 13, platform.width - 14, 3, '#342640');
  } else if (levelIndex === 1) {
    for (let bolt = 12; bolt < platform.width - 8; bolt += 36) {
      context.fillStyle = '#ffe0a2';
      context.beginPath();
      context.arc(platform.positionX + bolt, platform.positionY + 8, 2, 0, Math.PI * 2);
      context.fill();
    }
    drawRectangle(platform.positionX + 5, platform.positionY + 13, platform.width - 10, 3, '#5e3d43');
  } else if (levelIndex === 2) {
    for (let tuft = 8; tuft < platform.width - 4; tuft += 23) {
      drawRectangle(platform.positionX + tuft, platform.positionY - 3, 3, 4, '#9cc383');
      drawRectangle(platform.positionX + tuft + 4, platform.positionY - 2, 2, 3, '#d0d593');
    }
  } else if (levelIndex === 3) {
    for (let trace = 16; trace < platform.width - 8; trace += 32)
      drawRectangle(platform.positionX + trace, platform.positionY + 6, 12, 2, '#b7fff5');
    if (platform.warning) {
      context.strokeStyle = '#ff9cf4';
      context.lineWidth = 2;
      context.strokeRect(platform.positionX - 1, platform.positionY - 2, platform.width + 2, 17);
    }
  }
  if (platform.glitching && platform.warning) {
    drawRectangle(platform.positionX + (Math.sin(gameTime * 35 + index) > 0 ? 8 : platform.width - 28), platform.positionY - 4, 20, 2, '#ffb2f3');
  }
}

function drawLevelHazards() {
  let hazards = levelHazards[currentLevelIndex] || [];
  for (let hazard of hazards) {
    let cycle = (levelElapsed + hazard.offset) % hazard.period;
    let active = cycle >= hazard.period - hazard.active;
    let warning = cycle >= hazard.period - hazard.active - hazard.warning;
    if (hazard.type === 'ufo-beam') {
      drawRectangle(hazard.positionX - 7, hazard.positionY - 14, hazard.width + 14, 8, '#6d6c93');
      drawRectangle(hazard.positionX + 10, hazard.positionY - 18, hazard.width - 20, 6, '#d5f7ff');
      if (warning || active) {
        drawRectangle(hazard.positionX + 8, hazard.positionY, hazard.width - 16, hazard.height, active ? 'rgba(143, 239, 255, 0.45)' : 'rgba(143, 239, 255, 0.14)');
        context.strokeStyle = active ? '#d9fbff' : '#89e7f2';
        context.lineWidth = active ? 3 : 1;
        context.strokeRect(hazard.positionX + 8, hazard.positionY, hazard.width - 16, hazard.height);
      }
    } else if (hazard.type === 'electric-floor') {
      drawRectangle(hazard.positionX, hazard.positionY, hazard.width, hazard.height, active ? '#f8d968' : warning ? '#b97952' : '#514553');
      if (warning || active) {
        context.strokeStyle = active ? '#fff7b0' : '#ffc581';
        context.lineWidth = 2;
        for (let spark = 12; spark < hazard.width; spark += 32) {
          context.beginPath();
          context.moveTo(hazard.positionX + spark, hazard.positionY + 1);
          context.lineTo(hazard.positionX + spark - 5, hazard.positionY - 5);
          context.lineTo(hazard.positionX + spark + 4, hazard.positionY - 8);
          context.stroke();
        }
      }
    } else if (hazard.type === 'wifi-pulse') {
      if (warning || active) {
        drawRectangle(hazard.positionX, hazard.positionY, hazard.width, hazard.height, active ? 'rgba(118, 246, 232, 0.82)' : 'rgba(118, 246, 232, 0.26)');
        context.strokeStyle = active ? '#e2fffc' : '#8bf2e7';
        context.lineWidth = active ? 3 : 1;
        for (let end of [hazard.positionX + 10, hazard.positionX + hazard.width - 10]) {
          context.beginPath();
          context.arc(end, hazard.positionY - 3, 12, Math.PI, Math.PI * 2);
          context.stroke();
        }
      }
    } else if (hazard.type === 'glitch-column' && (warning || active)) {
      drawRectangle(hazard.positionX, hazard.positionY, hazard.width, hazard.height, active ? 'rgba(255, 92, 207, 0.4)' : 'rgba(166, 112, 255, 0.16)');
      context.strokeStyle = active ? '#ffc3f4' : '#d49cff';
      context.lineWidth = active ? 3 : 1;
      context.strokeRect(hazard.positionX, hazard.positionY, hazard.width, hazard.height);
      for (let band = 0; band < 7; band++) {
        let shift = Math.sin(gameTime * 19 + band) * 7;
        let bandY = hazard.positionY + band * 17 + 3;
        drawRectangle(hazard.positionX + shift, bandY, hazard.width * (active ? 0.9 : 0.45), 3, active ? '#ffb2ed' : '#9d8aff');
      }
    }
  }
}

// Render the background, world, entities, and on-screen interface.
function renderGame() {
  if (currentLevelIndex === 4 && mode === 'battle') {
    renderBossBattle();
    return;
  }
  let palette = [
    ['#4b285d', '#f78d79'],
    ['#272345', '#9b4e83'],
    ['#202b39', '#507b73'],
    ['#1c1537', '#69509b'],
    ['#231333', '#a44d85'],
  ][currentLevelIndex];
  let gradient = context.createLinearGradient(0, 0, 0, VIEWPORT_HEIGHT);
  gradient.addColorStop(0, palette[0]);
  gradient.addColorStop(1, palette[1]);
  context.fillStyle = gradient;
  context.fillRect(0, 0, VIEWPORT_WIDTH, VIEWPORT_HEIGHT);
  let backgroundImage = backgrounds[currentLevelIndex];
  if (backgroundImage.complete && backgroundImage.naturalWidth) context.drawImage(backgroundImage, 0, 0, VIEWPORT_WIDTH, VIEWPORT_HEIGHT);
  else drawFallbackBackground(currentLevelIndex);
  context.save();
  context.translate(-cameraOffset, 0);
  drawRectangle(0, FLOOR_Y, worldWidth, 80, '#35253f');
  drawRectangle(0, FLOOR_Y, worldWidth, 7, '#bf749c');
  for (let index = 0; index < platforms.length; index++)
    drawLevelPlatform(platforms[index], currentLevelIndex, index);
  if (mode === 'play') drawLevelHazards();
  if (currentLevelIndex !== 4) {
    drawRectangle(worldWidth - 80, 350, 55, 110, '#624c91');
    drawRectangle(worldWidth - 72, 360, 39, 100, '#e0a1f7');
    drawText('SORTIE', worldWidth - 95, 338, 15);
  }
  for (let enemyActor of enemies) drawEnemy(enemyActor);
  for (let pickup of heartPickups) drawText('♥', pickup.positionX, pickup.positionY + 20 + (pickup.groundedVisualOffset || 0), 24, '#ff577d');
  if (partner) drawActor(partner);
  if (activePlayer) drawActor(activePlayer);
  for (let projectile of projectiles) drawRectangle(projectile.positionX, projectile.positionY, projectile.width, projectile.height, projectile.color);
  for (let platform of particles) drawRectangle(platform.positionX, platform.positionY, 4, 4, platform.color);
  context.restore();
  if (activePlayer) {
    drawRectangle(0, 0, VIEWPORT_WIDTH, 66, '#1b142c');
    drawText(`${currentLevelIndex + 1}/5  ${levels[currentLevelIndex][0]}`, 18, 23, 17, '#ffd18c', 924);
    drawText(`${activePlayer.id.toUpperCase()}`, 18, 49, 17);
    drawHearts(activePlayer, 75, 49);
    drawText(`Pouvoir : ${activePlayer.cooldown > 0 ? Math.ceil(activePlayer.cooldown) + ' s' : 'PRÊT'}`, 150, 49, 17);
    drawText(activePlayer.isCrouching ? 'ACCROUPI' : 'S / ↓ : S’ACCROUPIR', 350, 49, 14, activePlayer.isCrouching ? '#9ff0bb' : '#d2bfdc');
    if (partner) {
      drawText(`${partner.id.toUpperCase()}`, 735, 49, 16);
      drawHearts(partner, 800, 49);
    }
    else drawText(`Ennemis à zigouiller : ${enemies.filter((enemyActor) => enemyActor.health > 0).length}`, 770, 49, 16);
    if (gameTime < noticeUntil) {
      drawRectangle(60, 77, 840, 38, '#20152ee8');
      drawText(notice, 75, 102, 16, '#ffe1a0', 810);
    }
  }
}

