// Mokka renderer v01: graphical adapter, no simulation or asynchronous work in the draw loop.
const MOKKA_RENDER_BOUNDS = {
  "assets/levels/1/hazards/beams/02-warning-high.png": [59, 20, 424, 461],
  "assets/levels/1/hazards/beams/03-active.png": [85, 20, 399, 462],
  "assets/levels/1/platforms/02-limestone-ledge-medium.png": [0, 0, 409, 227],
  "assets/levels/1/platforms/03-limestone-ledge-long.png": [0, 0, 500, 235],
  "assets/levels/1/portal/01-inactive.png": [6, 7, 593, 467],
  "assets/levels/1/portal/03-active-a.png": [7, 7, 592, 464],
  "assets/levels/1/portal/04-active-b.png": [7, 7, 590, 464],
  "assets/levels/2/hazards/hazard-01-floor-inactive-v01.png": [28, 234, 482, 342],
  "assets/levels/2/hazards/hazard-02-floor-warning-v01.png": [29, 234, 483, 342],
  "assets/levels/2/hazards/hazard-03-floor-active-v01.png": [29, 174, 483, 342],
  "assets/levels/2/platforms/platform-07-metal-short-v01.png": [9, 9, 329, 146],
  "assets/levels/2/platforms/platform-08-metal-long-v01.png": [10, 7, 551, 130],
  "assets/levels/2/portal/portal-inactive-v01.png": [52, 20, 668, 487],
  "assets/levels/2/portal/portal-open-01-v01.png": [52, 23, 668, 488],
  "assets/levels/2/portal/portal-open-02-v01.png": [53, 23, 670, 489],
  "assets/levels/3/hazards/wifi-active-v01.png": [3, 2, 760, 40],
  "assets/levels/3/hazards/wifi-warning-v01.png": [5, 8, 758, 34],
  "assets/levels/3/platforms/platform-08-infected-low-balcony-v01.png": [2, 2, 398, 155],
  "assets/levels/3/platforms/platform-10-infected-balcony-v01.png": [2, 3, 501, 130],
  "assets/levels/3/portal/portal-inactive-v01.png": [3, 3, 337, 381],
  "assets/levels/3/portal/portal-open-01-v01.png": [3, 3, 337, 381],
  "assets/levels/3/portal/portal-open-02-v01.png": [3, 3, 337, 381],
  "assets/levels/4/effects/hacker-glitch-column-v01.png": [4, 5, 215, 449],
  "assets/levels/4/platforms/steel-platform-v01.png": [4, 4, 452, 111],
  "assets/levels/4/platforms/teal-platform-v01.png": [4, 4, 452, 110],
  "assets/levels/4/platforms/violet-platform-v01.png": [4, 4, 452, 110],
  "assets/levels/4/portal/portal-active-v01.png": [4, 5, 411, 334],
  "assets/levels/4/portal/portal-inactive-v01.png": [4, 4, 411, 334]
};
const mokkaGraphics = () => typeof MOKKA_ASSETS === 'undefined' ? null : MOKKA_ASSETS;
function mokkaReady(image) {
  return !!(image && image.complete && image.naturalWidth && image.naturalHeight);
}
function mokkaBlit(image, x, y, w, h) {
  if (!mokkaReady(image) || w <= 0 || h <= 0) return false;
  context.save();
  context.imageSmoothingEnabled = false;
  context.drawImage(image, x, y, w, h);
  context.restore();
  return true;
}
function mokkaImage(path, x, y, w, h, crop = true) {
  const gfx = mokkaGraphics();
  if (!gfx) return false;
  const image = gfx.getImage(path);
  if (!mokkaReady(image)) return false;
  const box = crop && MOKKA_RENDER_BOUNDS[path];
  if (!box || box[2] > image.naturalWidth || box[3] > image.naturalHeight) return mokkaBlit(image,x,y,w,h);
  context.save();
  context.imageSmoothingEnabled = false;
  context.drawImage(image,box[0],box[1],box[2]-box[0],box[3]-box[1],x,y,w,h);
  context.restore();
  return true;
}
function mokkaPanel(id, x, y, w, h) {
  const spec = mokkaGraphics()?.getUITexture(id);
  if (!spec || !mokkaReady(spec.image)) return false;
  const image = spec.image;
  const a = Math.min(spec.sliceSourcePixels || 0, Math.floor(image.naturalWidth/2)-1, Math.floor(image.naturalHeight/2)-1);
  const b = Math.min(spec.sliceDestinationPixels || 0, Math.floor(w/3),Math.floor(h/3));
  if (a <= 0 || b <= 0) return mokkaBlit(image,x,y,w,h);
  const sx=[0,a,image.naturalWidth-a,image.naturalWidth], sy=[0,a,image.naturalHeight-a,image.naturalHeight];
  const dx=[x,x+b,x+w-b,x+w], dy=[y,y+b,y+h-b,y+h];
  context.save();
  context.imageSmoothingEnabled=false;
  for(let i=0;i<3;i++) for(let j=0;j<3;j++)
    context.drawImage(image,sx[i],sy[j],sx[i+1]-sx[i],sy[j+1]-sy[j],dx[i],dy[j],dx[i+1]-dx[i],dy[j+1]-dy[j]);
  context.restore();
  return true;
}
function mokkaLayer(layer) {
  const x = Math.round(cameraOffset * layer.parallaxX);
  const w = Math.min(VIEWPORT_WIDTH, layer.image.naturalWidth - x);
  if(w <= 0) return;
  context.save();
  context.imageSmoothingEnabled=false;
  context.drawImage(layer.image,x,0,w,layer.image.naturalHeight,0,layer.worldY,w,layer.image.naturalHeight);
  context.restore();
}
function mokkaVisible(x,w) { return x+w >= cameraOffset-250 && x <= cameraOffset+VIEWPORT_WIDTH+250; }
function mokkaFrame(spec,time,x,y,w,h,anchor=[0.5,0.5],direction=1,loop) {
  const f=mokkaGraphics()?.getAnimationFrame(spec,time,loop);
  if(!f || w<=0 || h<=0) return false;
  context.save();
  context.imageSmoothingEnabled=false;
  context.translate(x,y);
  if(direction<0) context.scale(-1,1);
  context.drawImage(f.image,f.sx,f.sy,f.sw,f.sh,-w*anchor[0],-h*anchor[1],w,h);
  context.restore();
  return true;
}
function mokkaPower(actor,x,y,w,h,phase,time,direction=1) {
  const spec=mokkaGraphics()?.getPowerEffect(actor.id,phase);
  if(!spec) return false;
  const height=h*(spec.recommendedHeightRelativeToHero || 1.3);
  const width=height*(spec.frameWidth/spec.frameHeight);
  return mokkaFrame(spec,time,x+w/2,y+h,width,height,spec.anchorNormalized || [0.5,0.9],direction);
}
function mokkaEnemyFX(actor, warning = false) {
  const spec = mokkaGraphics()?.getEnemyEffect(actor.id);
  if (!spec || !['zone', 'melee', 'attached'].includes(spec.kind)) return false;
  const afterglow = !warning && actor.id === 'hacker' && actor.aiState === 'recovery';
  // Charge artwork is attached to the actor; its predicted path is not a damage zone.
  if (warning && spec.kind === 'attached') return false;
  const area = warning ? actor.warningArea : afterglow ? getEnemyWarningArea(actor) : spec.kind === 'attached' ? actor : actor.attackArea;
  if (!area || (!warning && !afterglow && actor.aiState !== 'attack') || area.width <= 0 || area.height <= 0) return false;
  context.save();
  context.beginPath();
  context.rect(area.positionX, area.positionY, area.width, area.height);
  context.clip();
  const t = actor.animationTime || 0;
  const strong = spec.activeFrameIndices0Based;
  const time = warning ? 0 : actor.id === 'hacker' ? (spec.holdFrameWhileDamageAreaActive0Based ?? 2) / spec.fps : strong?.length ? strong[Math.floor(t * spec.fps) % strong.length] / spec.fps : t;
  const anchor = spec.anchorNormalized || [0.5, 0.5];
  if (warning) context.globalAlpha = 0.35 + 0.15 * Math.sin(gameTime * 12);
  if (afterglow) context.globalAlpha = Math.max(0, Math.min(1, actor.aiTimer / 0.5));
  const drawn = mokkaFrame(spec, time,
    area.positionX + area.width * (actor.direction < 0 ? 1 - anchor[0] : anchor[0]),
    area.positionY + area.height * anchor[1], area.width, area.height, anchor, actor.direction, false);
  context.restore();
  return drawn;
}
function mokkaProjectile(projectile) {
  // Current dev carries hostile + unique ATTACK_COLORS, not an owner ID.
  // Prefer future explicit metadata; only infer from an unambiguous exact match.
  if(!projectile.hostile) {
    const spec=mokkaGraphics()?.getHeroProjectile(projectile.sourceId);
    if(!spec) return false;
    const w=projectile.width*1.6, h=w*spec.frameHeight/spec.frameWidth;
    return mokkaFrame(spec,gameTime,projectile.positionX+projectile.width/2,
      projectile.positionY+projectile.height/2,w,h,[.5,.5],projectile.velocityX<0?-1:1,true);
  }
  const ids=Object.keys(ATTACK_COLORS).filter(id=>ATTACK_COLORS[id]===projectile.color);
  const id=projectile.sourceId || (ids.length===1?ids[0]:null);
  const spec=id&&mokkaGraphics()?.getEnemyEffect(id);
  if(!spec || spec.kind!=='projectile') return false;
  const w=id === 'vr' ? 88.2 : Math.max(projectile.width,projectile.height)*2.1;
  const h=w*spec.frameHeight/spec.frameWidth;
  const x=projectile.positionX+projectile.width/2,y=projectile.positionY+projectile.height/2;
  const angle=Math.atan2(projectile.velocityY,projectile.velocityX);
  context.save();context.translate(x,y);
  if(spec.direction==='down') context.rotate(angle-Math.PI/2);
  else context.rotate(angle);
  const ok=mokkaFrame(spec,gameTime,0,0,w,h,spec.anchorNormalized||[.5,.5],1,true);
  context.restore();
  return ok;
}
function mokkaPlatform(platform, level,index) {
  const short=platform.width<145;
  const names=[
    ['02-limestone-ledge-medium.png','03-limestone-ledge-long.png'],
    ['platform-07-metal-short-v01.png','platform-08-metal-long-v01.png'],
    ['platform-08-infected-low-balcony-v01.png','platform-10-infected-balcony-v01.png'],
    ['steel-platform-v01.png','teal-platform-v01.png']
  ][level];
  if(!names) return false;
  const name=level===3 && platform.glitching?'violet-platform-v01.png':names[+!short];
  const path='assets/levels/'+(level+1)+'/platforms/'+name;
  const b=MOKKA_RENDER_BOUNDS[path];
  const h=b?Math.max(14,Math.min(42,Math.round(platform.width*(b[3]-b[1])/(b[2]-b[0])))):20;
  // Align the solid ledge surface, not the decorative foliage, with the collision plane.
  const surfaceSourceY = level === 0 ? (short ? 62 : 60) : level === 1 ? 3 : 1;
  const surfaceOffset = b ? surfaceSourceY * h / (b[3] - b[1]) : 0;
  return mokkaImage(path,platform.positionX,platform.positionY-surfaceOffset-8,platform.width,h);
}
function mokkaHazard(h,active,warning) {
  const phase=active?2:warning?1:0;
  const paths={
    'ufo-beam':[null,'hazards/beams/02-warning-high.png','hazards/beams/03-active.png'],
    'electric-floor':['hazards/hazard-01-floor-inactive-v01.png','hazards/hazard-02-floor-warning-v01.png','hazards/hazard-03-floor-active-v01.png'],
    'wifi-pulse':['hazards/wifi-inactive-v01.png','hazards/wifi-warning-v01.png','hazards/wifi-active-v01.png'],
    'glitch-column':[null,'effects/hacker-glitch-column-v01.png','effects/hacker-glitch-column-v01.png']
  }[h.type];
  if (!paths?.[phase]) return false;
  context.save();
  if (warning && !active) context.globalAlpha=0.55;
  const drawn = mokkaImage('assets/levels/'+(currentLevelIndex+1)+'/'+paths[phase],h.positionX,h.positionY,h.width,h.height);
  context.restore();
  return drawn;
}
// Keep the portal's source aspect ratio, height and ground contact. Anchor the
// right edge to the original exit so wider artwork stays inside the world.
function mokkaPortalImage(path, crop = true) {
  const image = mokkaGraphics()?.getImage(path);
  if (!mokkaReady(image)) return false;
  const box = crop && MOKKA_RENDER_BOUNDS[path];
  const valid = box && box[2] <= image.naturalWidth && box[3] <= image.naturalHeight;
  const width = 110 * (valid ? (box[2]-box[0])/(box[3]-box[1]) : image.naturalWidth/image.naturalHeight);
  return mokkaImage(path, worldWidth-25-width, 350, width, 110, crop);
}
function mokkaPortal() {
  const open=!enemies.some(e=>e.health>0);
  const frame=Math.floor(levelElapsed*5)%2;
  const charging=typeof feedbackEffects!=='undefined' && feedbackEffects.some(e=>e.effect==='portal-charge');
  const chargeNames=['02-charging.png','portal-charging-v01.png','portal-charging-v01.png',null];
  if(open && charging && chargeNames[currentLevelIndex] && mokkaPortalImage('assets/levels/'+(currentLevelIndex+1)+'/portal/'+chargeNames[currentLevelIndex],false)) return true;
  const names=[
    ['01-inactive.png','03-active-a.png','04-active-b.png'],
    ['portal-inactive-v01.png','portal-open-01-v01.png','portal-open-02-v01.png'],
    ['portal-inactive-v01.png','portal-open-01-v01.png','portal-open-02-v01.png'],
    ['portal-inactive-v01.png','portal-active-v01.png','portal-active-v01.png']
  ][currentLevelIndex];
  return names && mokkaPortalImage('assets/levels/'+(currentLevelIndex+1)+'/portal/'+names[open?1+frame:0]);
}
// Discrete presentation events are advanced by game.js, not by drawing.
function mokkaParticleFallback(particle) {
  const gfx = mokkaGraphics();
  if (particle.visualEffect === 'impact' || particle.visualEffect === 'electric') {
    const kind = particle.visualEffect === 'electric' ? 'electric-discharge' : 'energy-impact';
    for (let frame = 1; frame <= 4; frame++) {
      if (!mokkaReady(gfx?.getReadyImage('assets/effects/impacts/' + kind + '-0' + frame + '.png'))) return true;
    }
    return false;
  }
  if (particle.visualEffect === 'special')
    return !gfx?.getAnimationFrame(gfx.getPowerEffect(particle.visualSource, 'aura'), 0, false);
  return true; // Double jumps and other effects without replacement keep their particles.
}
function mokkaFeedback(inBattle) {
  if (typeof feedbackEffects === 'undefined') return;
  for (const event of feedbackEffects) {
    if (event.battle !== inBattle || event.effect === 'portal-charge') continue;
    if (!inBattle && !mokkaVisible(event.x-100,200)) continue;
    const progress = Math.min(1, event.elapsed / event.duration);
    if (event.effect === 'shield-hit' || event.effect === 'shield-break') {
      mokkaBossFX(event.effect,event.elapsed,event.x,event.y);
      continue;
    }
    if (event.effect === 'heal') {
      const icon=mokkaGraphics()?.getReadyImage('assets/ui/common/health-kit-icon.png');
      context.save();context.globalAlpha=1-progress*.8;
      mokkaBlit(icon,event.x-12,event.y-34-progress*24,24,24);
      context.restore();continue;
    }
    const names={impact:'energy-impact',electric:'electric-discharge',landing:'landing-dust'};
    const kind=names[event.effect];
    if(!kind) continue;
    const frame=String(Math.min(4,1+Math.floor(progress*4))).padStart(2,'0');
    const image=mokkaGraphics()?.getReadyImage('assets/effects/impacts/'+kind+'-'+frame+'.png');
    if(!mokkaReady(image)) continue; // existing procedural particles remain available
    const w=event.effect==='landing'?96:92, h=w*image.naturalHeight/image.naturalWidth;
    mokkaBlit(image,event.x-w/2,event.y-(event.effect==='landing'?h:h/2),w,h);
  }
}
function mokkaBossFX(id,time,x,y,loop=false) {
  const spec=mokkaGraphics()?.getBossEffect(id);
  if(!spec) return false;
  const [w,h]=spec.recommendedFitLogicalPixels || [100,100];
  return mokkaFrame(spec,time,x,y,w,h,[0.5,0.5],1,loop);
}
function mokkaBossAttackFX() {
  const gfx=mokkaGraphics(), p=battleState.payload;
  if(!gfx || !p?.announcement || !['bossWindup','bossRecovery'].includes(battleState.phase)) return;
  const attack=gfx.bossManifest.attacks[p.announcement.name];
  if(!attack) return;
  const windup=battleState.phase==='bossWindup';
  const half=(p.counterDuration || 0.5)/2;
  const t=Math.max(0,half-battleState.phaseRemaining);
  const progress=Math.min(1,t/Math.max(half,0.01));
  const [bx,by]=gfx.bossManifest.anchors.lord.emitterIfFacingLeft;
  for(const target of p.announcement.targets){
    const anchor=gfx.bossManifest.anchors[target.id];
    if(!anchor) continue;
    const [tx,ty]=anchor.center;
    if(attack.mode==='beam-to-target'){
      mokkaBossFX('red-pointer-emitter',t,bx,by);
      if(!windup){
        const spec=gfx.getBossEffect('red-pointer-beam');
        const f=gfx.getAnimationFrame(spec,t,false);
        if(f){
          context.save(); context.imageSmoothingEnabled=false;
          // Artwork points left: local x=0 on the target, right edge on the emitter.
          context.translate(tx,ty);context.rotate(Math.atan2(by-ty,bx-tx));
          context.drawImage(f.image,f.sx,f.sy,f.sw,f.sh,0,-12.5,Math.hypot(bx-tx,by-ty),25);
          context.restore();
        }
        mokkaBossFX('red-pointer-impact',t,tx,ty);
      }
    } else if(attack.mode==='trajectory-to-target'){
      if(windup) mokkaBossFX('orbital-bowl',t,bx+(tx-bx)*progress,by+(ty-by)*progress-55*Math.sin(Math.PI*progress));
      else mokkaBossFX('orbital-bowl-impact',t,tx,ty);
    } else if(!windup) mokkaBossFX(attack.visualEffects[0],t,tx,ty);
  }
}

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
    const empty=mokkaGraphics()?.getUITexture('hud/heart-empty')?.image;
    const full=mokkaGraphics()?.getUITexture('hud/heart-full')?.image;
    if(mokkaReady(empty)&&mokkaReady(full)){
      mokkaBlit(empty,heartX,positionY-16,16,16);
      const fraction=Math.max(0,Math.min(1,actorEntity.lives-index));
      if(fraction>0){
        context.save();context.beginPath();context.rect(heartX,positionY-16,16*fraction,16);context.clip();
        mokkaBlit(full,heartX,positionY-16,16,16);context.restore();
      }
      continue;
    }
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

// Shared Italian hand gesture: two oscillations around the wrist.
function drawAlexWristGesture(x,y,heroHeight,progress,direction=1) {
  const spec=mokkaGraphics()?.getPowerEffect('alex','release');
  if(!spec || progress<0 || progress>=1) return false;
  const h=heroHeight*(spec.recommendedHeightRelativeToHero || 1.28);
  context.save();
  context.translate(x,y);
  if(direction<0) context.scale(-1,1);
  context.rotate(-Math.PI/6*Math.cos(4*Math.PI*progress));
  const drawn=mokkaFrame(spec,0.201,0,0,h*spec.frameWidth/spec.frameHeight,h,[0.25,0.88],1,false);
  context.restore();
  return drawn;
}

// Draw an actor using actorEntity loaded sprite or the fallback shape.
function drawActor(actorEntity) {
  if (actorEntity.lives <= 0 && actorEntity.state !== 'death') return;
  if (actorEntity.lives > 0 && actorEntity.invulnerabilityTime > 0 && Math.floor(gameTime * 12) % 2) return;
  drawActorBody(actorEntity);
}
function drawActorBody(actorEntity) {
  if(actorEntity.state==='special' && actorEntity.attack>0)
    mokkaPower(actorEntity,actorEntity.positionX,actorEntity.positionY,actorEntity.width,actorEntity.height,'aura',actorEntity.animationTime,actorEntity.direction);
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
  if (!ENEMY_BEHAVIORS[enemyActor.id] || enemyActor.aiState !== 'windup') return;
  const color = ATTACK_COLORS[enemyActor.id];
  const area = enemyActor.warningArea;
  // A dim preview of the new attack artwork is exclusive to windup.
  const drawn = mokkaEnemyFX(enemyActor, true);
  context.save();
  context.globalAlpha = 0.9;
  const warningX = area ? area.positionX + area.width / 2 : enemyCenterX(enemyActor);
  const warningY = Math.max(75, area ? area.positionY - 5 : enemyActor.positionY - 38);
  drawText('!', warningX - 3, warningY, 18, '#ffe29a');
  if (!drawn) {
    // Projectile/charge telegraphs use a readable line, never a filled hitbox.
    context.strokeStyle = color;
    context.lineWidth = 2;
    context.setLineDash([6, 5]);
    const sourceX = enemyCenterX(enemyActor), sourceY = enemyCenterY(enemyActor);
    context.beginPath();
    if (area) {
      const y = area.positionY + area.height / 2;
      if (enemyActor.id === 'drone') {
        context.moveTo(area.positionX + area.width / 2, area.positionY);
        context.lineTo(area.positionX + area.width / 2, area.positionY + area.height);
      } else {
        context.moveTo(area.positionX, y);
        context.lineTo(area.positionX + area.width, y);
      }
    } else {
      const angle = Math.atan2(enemyActor.attackTargetY - sourceY, enemyActor.attackTargetX - sourceX);
      const distance = Math.min(230, Math.hypot(enemyActor.attackTargetX - sourceX, enemyActor.attackTargetY - sourceY));
      for (const offset of enemyActor.id === 'printer' ? [-12, 0, 12] : [0]) {
        const direction = angle + offset * Math.PI / 180;
        context.moveTo(sourceX, sourceY);
        context.lineTo(sourceX + Math.cos(direction) * distance, sourceY + Math.sin(direction) * distance);
      }
    }
    context.stroke();
  }
  context.restore();
}

// Draw an enemy with a health bar and the boss shield.
function drawEnemy(enemyActor) {
  if (enemyActor.health <= 0 && enemyActor.deathTime <= 0) return;
  if (enemyActor.aiState === 'attack' && enemyActor.attackArea && !mokkaEnemyFX(enemyActor)) {
    // Only missing artwork permits the legacy active-zone fallback.
    const area = CHARGE_SPEEDS[enemyActor.id] ? enemyActor : enemyActor.attackArea;
    context.save();
    context.globalAlpha = 0.35;
    drawRectangle(area.positionX, area.positionY, area.width, area.height, ATTACK_COLORS[enemyActor.id]);
    context.restore();
  }
  if (enemyActor.id === 'hacker' && enemyActor.aiState === 'recovery') mokkaEnemyFX(enemyActor);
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
      mokkaPanel(enemyActor.isElite?'hud/elite-nameplate':'hud/enemy-nameplate',labelCenterX-labelWidth/2-4,enemyActor.positionY-33,labelWidth+8,16);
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
  drawRectangle(positionX,positionY,width,height,'#21182e');
  const id=backgroundColor==='#bceafa'?'battle/turn-alex':backgroundColor==='#efb3d3'?'battle/turn-coline':backgroundColor==='#9a83b4'?'battle/turn-resolving':'common/panel';
  if(mokkaPanel(id,positionX,positionY,width,height)) return;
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
  context.fillStyle = ({'#28243a':'#fff4e0','#7543a5':'#e6baff','#347a4b':'#9bf3ad','#b97900':'#ffe19a','#55515c':'#d7cde5','#235d76':'#bdeeff','#87355f':'#ffc0e4','#a44881':'#ffe0a0','#77727a':'#b3a8bf','#287b9e':'#bdeeff','#9a4b7a':'#ffc0e4'})[color] || color;
  // A subtle outline keeps text legible on textured and fallback panels.
  if(typeof context.strokeText==='function'){
    context.save();context.strokeStyle='#1b142c';context.lineWidth=2;context.lineJoin='round';
    if(Number.isFinite(maxWidth)) context.strokeText(message,positionX,positionY,maxWidth);
    else context.strokeText(message,positionX,positionY);
    context.restore();
  }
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
    victory: 'victory',
  }[actorEntity.state] || 'back';
  const animationDuration = battleState.animations?.find(a => a.actor === actorEntity && a.state === actorEntity.state);
  const total = animationDuration ? actorEntity.animationTime + animationDuration.remaining : battleAnimationDuration(actorEntity, actorEntity.state);
  const sheet = spriteSheets.get(`${actorEntity.id}/${animation}`);
  const spriteTime = ['attack','special','guard'].includes(actorEntity.state) && sheet
    ? Math.min((sheet.frameCount - 0.001) / sheet.framesPerSecond, actorEntity.animationTime / Math.max(total, .01) * sheet.frameCount / sheet.framesPerSecond)
    : actorEntity.animationTime;
  let progress = Math.min(1, actorEntity.animationTime / Math.max(total, .01));
  let lunge = actorEntity.state === 'attack'
    ? Math.sin(progress * Math.PI) * 24
    : actorEntity.state === 'special'
      ? Math.sin(progress * Math.PI) * 12
      : 0;
  positionX += lunge;
  context.save();
  if (actorEntity.lives <= 0) context.globalAlpha = 0.4;
  if (!drawSpriteFrame(context, actorEntity.id, animation, spriteTime, positionX, positionY, width, height, 1)) {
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
  const sheet = spriteSheets.get(`lord/${animation}`);
  const spriteTime = ['attack','special'].includes(animation) && sheet ? Math.min((sheet.frameCount - .001) / sheet.framesPerSecond, boss.animationTime / battleAnimationDuration(boss, animation) * sheet.frameCount / sheet.framesPerSecond) : boss.animationTime;
  if (!drawSpriteFrame(context, 'lord', animation, spriteTime, positionX, positionY, width, height, -1)) {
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
  if (bossShieldActive && boss.health > 0 && !mokkaBossFX('shield',gameTime,745,189,true)) {
    context.strokeStyle = '#9b63d8';
    context.lineWidth = 4;
    context.beginPath();
    context.ellipse(positionX + width / 2, positionY + height / 2, width * 0.52, height * 0.48, 0, 0, Math.PI * 2);
    context.stroke();
  }
  if (boss.stunTime > 0 && !mokkaBossFX('stun-stars',gameTime,745,65,true)) drawBattleText('✦  ✦', positionX + width * 0.35, positionY - 5, 22, '#e3a321');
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
  if(lines.length>3) lines=[...lines.slice(0,2),lines[2]+'…'];
  lines.forEach((text,index)=>drawBattleText(text,positionX,positionY+index*14,fontSize,'#28243a',maxWidth));
}

function renderBossBattle() {
  let boss = enemies[0];
  if (!boss || !battleState) return;
  if(!mokkaBlit(mokkaGraphics()?.getBattleBackground(),0,0,VIEWPORT_WIDTH,VIEWPORT_HEIGHT)){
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
  }
  if (battleState.phase !== 'victoryCelebration') drawBattleLord(boss, 650, 66, 190, 245);
  let alex = activePlayer.id === 'alex' ? activePlayer : partner;
  let coline = activePlayer.id === 'coline' ? activePlayer : partner;
  const payload=battleState.payload;
  if(payload?.actionIndex===1 && battleState.phase==='playerWindup'){
    const a=payload.actor, x=a.id==='alex'?145:270;
    mokkaPower(a,x,205,95,127,'charge',a.animationTime);
  }
  if(alex) drawBattleHero(alex, 145, 205, 95, 127);
  if(coline) drawBattleHero(coline, 270, 205, 95, 127);
  // Keep the wrist fixed; rotate the hand through two natural oscillations.
  if(payload?.actionIndex===1 && payload.actor.id==='alex' &&
      ['playerWindup','playerRecovery'].includes(battleState.phase)){
    const elapsed=battleState.phase==='playerWindup'
      ? 0.6-battleState.phaseRemaining
      : 0.6+payload.duration/2-battleState.phaseRemaining;
    if(elapsed>=0 && elapsed<1.2){
      drawAlexWristGesture(175,305,127,elapsed/1.2);
    }
  }
  if(payload?.actionIndex===1 && battleState.phase==='playerRecovery'){
    const spec=mokkaGraphics()?.getPowerEffect(payload.actor.id,'impact');
    mokkaFrame(spec,Math.max(0,payload.duration/2-battleState.phaseRemaining),745,189,145,145,spec?.anchorNormalized);
  }
  if(battleState.phase==='phaseDialogue' && bossPhase>=2 && BATTLE_MESSAGE_SECONDS.phase-battleState.phaseRemaining < 1.4)
    mokkaBossFX(bossPhase===2?'phase-2-protocol':'phase-3-rage',BATTLE_MESSAGE_SECONDS.phase-battleState.phaseRemaining,745,189);
  if(battleState.phase==='bossDeath') mokkaBossFX('defeat-dissolve',boss.animationTime,745,189);
  mokkaBossAttackFX();
  mokkaFeedback(true);

  if (battleState.phase === 'victoryCelebration') {
    drawBattlePanel(230, 32, 500, 70);
    drawBattleText('VICTOIRE !', 400, 76, 26, '#347a4b');
    drawBattlePanel(150, 360, 660, 80);
    drawBattleMessage(battleState.message, 175, 390, 610);
    return;
  }
  drawBattlePanel(20, 20, 540, 105);
  drawBattleText('LORD MOKA  Nv. 5', 40, 51, 17);
  drawBattleText(`PHASE ${bossPhase}`, 405, 51, 15, '#7543a5', 135);
  drawBattleHealthBar(40, 68, 285, boss.health, boss.maxHealth, '#e77b67');
  drawBattleText(`PV ${Math.max(0, boss.health)} / ${boss.maxHealth}`, 40, 101, 14);
  drawBattleText(bossShieldActive ? `Impacts du bouclier : ${battleState.shieldHits}/3` : 'Bouclier brisé', 160, 101, 13, bossShieldActive ? '#7543a5' : '#347a4b', 235);
  drawBattleText(boss.stunTime > 0 ? 'ÉTOURDI' : 'Pas étourdi', 405, 101, 13, boss.stunTime > 0 ? '#b97900' : '#55515c', 135);
  drawBattlePanel(20, 135, 540, 60);
  const announcedAttack = battleState.payload?.announcement || battleState.announcedAttack;
  const targetNames = announcedAttack?.targets.filter((actorEntity) => actorEntity.lives > 0).map((actorEntity) => actorEntity.id === 'alex' ? 'Alex' : 'Coline').join(' et ') || 'aucune cible';
  drawBattleText('PROCHAINE ATTAQUE', 40, 157, 13, '#7543a5');
  drawBattleText(`${announcedAttack?.name || '—'} → ${targetNames}`, 40, 180, 14, '#28243a', 500);

  drawBattlePanel(20, 320, 565, 215);
  let turnLabel = battleState.resolving
    ? ['bossAnnouncement','bossWindup','bossRecovery','bossRead'].includes(battleState.phase)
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
    mokkaPanel(!available?'battle/button-disabled':isSelected?'battle/button-selected':'battle/button-normal',rect.positionX,rect.positionY,rect.width,rect.height);
    context.strokeStyle = isSelected ? '#f5c990' : '#28243a';
    context.lineWidth = isSelected ? 3 : 2;
    context.strokeRect(rect.positionX + 1, rect.positionY + 1, rect.width - 2, rect.height - 2);
    drawBattleText(isSelected ? '>' : ' ', positionX + 2, positionY - 3, 15, '#a44881');
    drawBattleText(actionLabel, positionX + 22, positionY - 3, 14, available ? '#28243a' : '#77727a', rect.width - 35);
  });
  drawBattleText('Clic ou Flèches puis Entrée', 42, 526, 14, '#55515c');
  if (!battleState.resolving) {
    const specialHint = activePlayer.id === 'coline' ? 'Pouvoir : brise le bouclier' : 'Pouvoir : annule la riposte';
    drawBattleText(specialHint, 310, 526, 12, '#55515c', 235);
  }

  drawBattlePanel(600, 320, 345, 215);
  drawBattleText('EQUIPE', 620, 348, 17);
  let teamActors = [activePlayer, partner].filter(Boolean).sort((first, second) => first.id === 'alex' ? -1 : second.id === 'alex' ? 1 : 0);
  teamActors.forEach((actorEntity, index) => {
    if (!actorEntity) return;
    let rowY = 390 + index * 72;
    let actorName = actorEntity.id === 'alex' ? 'ALEX' : 'COLINE';
    let isActive = actorEntity === activePlayer;
    let actorColor = actorEntity.id === 'alex' ? '#287b9e' : '#9a4b7a';
    if (isActive) drawRectangle(612, rowY - 21, 320, 68, '#503557');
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
  const artwork = mokkaPlatform(platform,levelIndex,index);
  if(!artwork){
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
  }
  if (platform.glitching && platform.warning) drawText('!', platform.positionX + platform.width / 2 - 3, platform.positionY - 18, 18, '#ffb2f3');
}

function drawLevelHazards() {
  let hazards = levelHazards[currentLevelIndex] || [];
  for (let hazard of hazards) {
    if(!mokkaVisible(hazard.positionX,hazard.width)) continue;
    let cycle = (levelElapsed + hazard.offset) % hazard.period;
    let active = cycle >= hazard.period - hazard.active;
    let warning = cycle >= hazard.period - hazard.active - hazard.warning;
    if (hazard.type === 'electric-floor') {
      // Keep the existing artwork and phase timings; add a readable warning above it.
      const label = active ? 'DANGER !' : warning ? 'SAUTE !' : '⚡';
      drawBattleText(label, hazard.positionX + 8, hazard.positionY - 12, 14, active ? '#ffb0a0' : '#ffe19a', hazard.width - 16);
    }
    if (hazard.type === 'wifi-pulse') {
      // The emitter remains visible even when the damaging wave is inactive.
      mokkaImage('assets/levels/3/props/domotics/router-v01.webp',
        hazard.positionX - 30, hazard.positionY - 19, 30, 37, false);
    }
    if (hazard.type === 'glitch-column') {
      // The emitter artwork includes its own beam; never draw a second beam.
      const path = 'assets/levels/4/hazards/emitter-' + (active || warning ? 'active' : 'inactive') + '-v01.png';
      context.save();
      if (warning && !active) context.globalAlpha = 0.65;
      const drawn = mokkaImage(path, hazard.positionX - 22, hazard.positionY,
        hazard.width + 44, hazard.height, false);
      context.restore();
      if (drawn) continue;
    }
    if (hazard.type === 'ufo-beam') {
      const craftWidth = hazard.width + 28;
      const craftHeight = Math.round(craftWidth * 139 / 244);
      if (!mokkaImage('assets/levels/1/props/craft/02-ufo-scout.webp',
        hazard.positionX - 14, hazard.positionY - craftHeight, craftWidth, craftHeight)) {
      drawRectangle(hazard.positionX - 7, hazard.positionY - 14, hazard.width + 14, 8, '#6d6c93');
      drawRectangle(hazard.positionX + 10, hazard.positionY - 18, hazard.width - 20, 6, '#d5f7ff');
      }
      if (mokkaHazard(hazard, active, warning)) continue;
      if (warning || active) {
        drawRectangle(hazard.positionX + 8, hazard.positionY, hazard.width - 16, hazard.height, active ? 'rgba(143, 239, 255, 0.45)' : 'rgba(143, 239, 255, 0.14)');
        context.strokeStyle = active ? '#d9fbff' : '#89e7f2';
        context.lineWidth = active ? 3 : 1;
        context.strokeRect(hazard.positionX + 8, hazard.positionY, hazard.width - 16, hazard.height);
      }
    } else if (mokkaHazard(hazard, active, warning)) {
      continue;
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
  // Menu, pause and transition keep their last canvas frame without touching the image cache.
  if(!['play','battle','defeat-animation'].includes(mode)) return;
  mokkaGraphics()?.syncEngineLevel();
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
  const gfx=mokkaGraphics();
  const layers=gfx?.getLevelLayers(currentLevelIndex) || [];
  const layersReady=layers.length===5 && layers.every(l=>mokkaReady(l.image)&&l.width===l.image.naturalWidth&&l.height===l.image.naturalHeight);
  if(layersReady) layers.slice(0,4).forEach(mokkaLayer);
  else if(!gfx && mokkaReady(backgrounds[currentLevelIndex])) mokkaBlit(backgrounds[currentLevelIndex],0,0,VIEWPORT_WIDTH,VIEWPORT_HEIGHT);
  else drawFallbackBackground(currentLevelIndex);
  context.save();
  context.translate(-cameraOffset, 0);
  if(!layersReady){
    drawRectangle(0,FLOOR_Y,worldWidth,80,'#35253f');
    drawRectangle(0,FLOOR_Y,worldWidth,7,'#bf749c');
  }
  for (let index = 0; index < platforms.length; index++)
    if(mokkaVisible(platforms[index].positionX,platforms[index].width)) drawLevelPlatform(platforms[index], currentLevelIndex, index);
  if (mode === 'play') drawLevelHazards();
  if (currentLevelIndex !== 4) {
    if(mokkaVisible(worldWidth-80,55)){
      if(!mokkaPortal()){
        drawRectangle(worldWidth-80,350,55,110,'#624c91');
        drawRectangle(worldWidth-72,360,39,100,'#e0a1f7');
      }
      drawText('SORTIE',worldWidth-95,338,15);
    }
  }
  for (let enemyActor of enemies) if(mokkaVisible(enemyActor.positionX,enemyActor.width)) drawEnemy(enemyActor);
  for(let pickup of heartPickups){
    if(pickup.collected || !mokkaVisible(pickup.positionX,pickup.width)) continue;
    const y=pickup.positionY+(pickup.groundedVisualOffset||0);
    if(!mokkaBlit(gfx?.getPickup(),pickup.positionX,y,pickup.width,pickup.height)){
      // Fallback remains a medical kit, never a new health mechanic.
      drawRectangle(pickup.positionX,y+3,pickup.width,pickup.height-6,'#eee8df');
      drawRectangle(pickup.positionX+pickup.width/2-3,y+6,6,pickup.height-12,'#ba3049');
      drawRectangle(pickup.positionX+5,y+pickup.height/2-3,pickup.width-10,6,'#ba3049');
    }
  }
  if (partner) drawActor(partner);
  if (activePlayer) drawActor(activePlayer);
  for (let projectile of projectiles) if(mokkaVisible(projectile.positionX,projectile.width)){
    if (!mokkaProjectile(projectile)) drawRectangle(projectile.positionX,projectile.positionY,projectile.width,projectile.height,projectile.color);
  }
  for (const particle of particles) if (mokkaParticleFallback(particle)) drawRectangle(particle.positionX, particle.positionY, 4, 4, particle.color);
  mokkaFeedback(false);
  context.restore();
  if(layersReady) mokkaLayer(layers[4]);
  // Render the gesture above foreground scenery, independently of attack state and blink.
  if (mode === 'play' && activePlayer?.id === 'alex' && activePlayer.lives > 0) {
    const elapsed = SPECIAL_POWER_COOLDOWN - activePlayer.cooldown;
    if (elapsed >= 0 && elapsed < 1.2) {
      drawAlexWristGesture(activePlayer.positionX - cameraOffset + activePlayer.width * (activePlayer.direction < 0 ? -.60 : 1.60),
        activePlayer.positionY + activePlayer.height * .45, activePlayer.height * 1.35 * .70 * .80, elapsed / 1.2, activePlayer.direction);
    }
  }
  if (activePlayer) {
    drawRectangle(0, 0, VIEWPORT_WIDTH, 66, '#1b142c');
    mokkaPanel('hud/hud-panel',0,0,VIEWPORT_WIDTH,66);
    drawText(`${currentLevelIndex + 1}/5  ${levels[currentLevelIndex][0]}`, 18, 23, 17, '#ffd18c', 924);
    // Leave room for COLINE and the three hearts, independent of font metrics.
    drawText(`${activePlayer.id.toUpperCase()}`, 18, 49, 17, '#fff', 66);
    drawHearts(activePlayer, 92, 49);
    drawText(`Pouvoir : ${activePlayer.cooldown > 0 ? Math.ceil(activePlayer.cooldown) + ' s' : 'PRÊT'}`, 160, 49, 17, '#fff', 178);
    drawText(activePlayer.isCrouching ? 'ACCROUPI' : 'S / ↓ : S’ACCROUPIR', 350, 49, 14, activePlayer.isCrouching ? '#9ff0bb' : '#d2bfdc');
    if (partner) {
      drawText(`${partner.id.toUpperCase()}`, 735, 49, 16, '#fff', 78);
      drawHearts(partner, 825, 49);
    } else {
      const remaining = enemies.filter((enemyActor) => enemyActor.health > 0).length;
      drawText(remaining ? `Ennemis restants : ${remaining}` : 'Portail ouvert !', 700, 49, 16, remaining ? '#fff' : '#9ff0bb', 242);
    }
    if (gameTime < noticeUntil) {
      drawRectangle(60, 77, 840, 38, '#20152ee8');
      mokkaPanel('common/notice-panel',60,77,840,38);
      drawText(notice, 75, 102, 16, '#ffe1a0', 810);
    }
  }
}
