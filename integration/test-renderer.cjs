/* node integration/test-renderer.cjs <root game> <optional reference dir>
   Game scripts are read from root game; no file changes. Canvas / Image simulated. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'.'), ref=path.resolve(process.argv[3]||root);
const manifest=JSON.parse(fs.readFileSync(path.join(root,'integration/image-optimization-manifest-v01.json')));
const actual=Object.fromEntries(manifest.files.filter(f=>fs.existsSync(path.join(root,f.path))).map(f=>[f.path,[f.width,f.height]]));
const requests=[],draws=[],texts=[],rects=[],fills=[],outlines=[];let stack=0;const translations=[],rotations=[];
class MockImage{
 constructor(){this.complete=true;this.naturalWidth=0;this.naturalHeight=0}
 set src(p){this._src=p;this.complete=false;requests.push(p);this.timer=setTimeout(()=>{this.complete=true;this.timer=null;const a=actual[p];if(a){[this.naturalWidth,this.naturalHeight]=a;this.onload?.()}else this.onerror?.()},1)}
 get src(){return this._src}
 removeAttribute(){clearTimeout(this.timer);this._src='';this.complete=true;this.naturalWidth=0;this.naturalHeight=0}
}
const ctx=new Proxy({translate(x,y){translations.push([x,y])},rotate(a){rotations.push(a)},save(){stack++},restore(){assert(stack>0);stack--},measureText(s){return {width:String(s).length*7}},
 createLinearGradient(){return {addColorStop(){}}},rect(...a){rects.push(a)},
 fillRect(...a){fills.push([...a,this.fillStyle])},strokeRect(...a){outlines.push(a)},
 drawImage(img,...a){assert(img.naturalWidth&&img.naturalHeight,'not ready');assert(a.every(Number.isFinite),img.src+' '+a);if(a.length===8){assert(a[0]>=0&&a[1]>=0&&a[2]>0&&a[3]>0&&a[0]+a[2]<=img.naturalWidth+0.001&&a[1]+a[3]<=img.naturalHeight+0.001,'source crop '+img.src+' '+a)}draws.push([img.src,...a])},
 fillText(s,...a){texts.push(String(s));assert(a.every(Number.isFinite))}}, {get(t,k){return k in t?t[k]:(()=>{})}});
function elem(){return {style:{},append(){},appendChild(){},replaceChildren(){},addEventListener(){},classList:{add(){},remove(){}},getContext(){return ctx}}}
const canvas=elem(),overlay=elem(),doc={querySelector:s=>s==='#game'?canvas:overlay,createElement:elem};
const realm=vm.createContext({Image:MockImage,document:doc,window:{addEventListener(){}},localStorage:{getItem(){return null},setItem(){}},requestAnimationFrame(){},cancelAnimationFrame(){},setTimeout,clearTimeout,setInterval,clearInterval,console});
const run=s=>vm.runInContext(s,realm);
for(const file of ['config.js','assets.js','audio.js','ui.js','entities.js','combat.js','enemy-ai.js','renderer.js','input.js','game.js']){
 const dir=['assets.js','renderer.js'].includes(file)?root:ref;
 let source=fs.readFileSync(path.join(dir,file),'utf8');
 // Stub only audio implementation; game and UI loaded verbatim; RAF never invokes loop.
 if(file==='audio.js')source='function playMusic(){} function stopMusic(){} function playSound(){}';
 run(source);
}
const gfx=realm.MOKKA_ASSETS;
const reset=()=>{translations.length=0;rotations.length=0;draws.length=0;texts.length=0;rects.length=0;fills.length=0;outlines.length=0};
const has=s=>draws.some(d=>d[0].includes(s));
const snapshot=()=>run('JSON.stringify({activePlayer,partner,enemies,heartPickups,projectiles,platforms,particles,cameraOffset,levelElapsed,mode,bossPhase,bossShieldActive,battleState:battleState?{...battleState,actionRects:[]}:null})');
function render(){const before=snapshot();reset();run('renderGame()');assert.equal(stack,0);assert.equal(snapshot(),before,'renderer mutated gameplay')}
(async()=>{
 // With the new UI, menu assets are intentionally prepared on startup.
 if(gfx.stats().scope==='menu') await gfx.prepareMenu();
 const initialRequests=requests.length;render();assert.equal(requests.length,initialRequests);assert.equal(draws.length,0);
 for(let i=0;i<4;i++){
  run('startLevel('+i+')');
  const r=await gfx.prepareLevel(i);assert.equal(r.errors.length,0);
  run('cameraOffset=0;activePlayer.lives=2.5;heartPickups.push({positionX:240,positionY:430,width:24,height:24,healing:1,groundedVisualOffset:2});');
  render();
  assert(has('/layers/01-')&&has('/layers/02-')&&has('/layers/03-')&&has('/layers/04-')&&has('/layers/05-'));
  // Every visible platform must apply the shared eight-unit visual contact compensation.
  const visiblePlatforms=JSON.parse(run('JSON.stringify(platforms.filter(p=>mokkaVisible(p.positionX,p.width)&&!p.disabled))'));
  const platformDraws=draws.filter(d=>d[0].includes('/platforms/'));
  assert.equal(platformDraws.length,visiblePlatforms.length);
  for(let j=0;j<platformDraws.length;j++){
    const [src,sx,sy,sw,sh,x,y,w,h]=platformDraws[j],p=visiblePlatforms[j];
    const surface=i===0?(src.includes('medium')?62:60):i===1?3:1;
    assert.equal(x,p.positionX);assert.equal(w,p.width);
    assert(Math.abs(y+surface*h/sh-(p.positionY-8))<1e-8,'platform surface alignment '+src);
  }
  assert(has('/platforms/'));assert(has('/heart-full')&&has('/heart-empty'));assert(rects.some(a=>a[2]===8&&a[3]===16),'half heart clip');
  const pickup=gfx.getPickup().src;assert(draws.some(d=>d[0]===pickup));
  assert(texts.some(s=>s.includes('1/5')||s.includes('2/5')||s.includes('3/5')||s.includes('4/5')));
  assert(texts.some(s=>s.includes('Pouvoir')));assert(texts.some(s=>s.startsWith('Ennemis restants : ')));
  assert(draws.findIndex(d=>d[0].includes('/layers/05-'))>draws.findIndex(d=>d[0].includes('/sprites/')));
  run('cameraOffset=2540;enemies.forEach(e=>e.health=0)');render();assert(has('/portal/'));assert(texts.includes('SORTIE'));assert(texts.includes('Portail ouvert !'));
  function assertPortalRatio(){
    const d=draws.find(d=>d[0].includes('/portal/')&&!d[0].includes('checkpoint'));
    assert(d,'portal drawn');
    const [x,y,w,h]=d.slice(-4), [sw,sh]=d.length===9?d.slice(3,5):actual[d[0]];
    assert(Math.abs(w/h-sw/sh)<1e-9,'portal aspect ratio '+d[0]);
    assert.equal(h,110);assert.equal(y,350);assert(Math.abs(x+w-run('worldWidth-25'))<1e-9);
  }
  assertPortalRatio();
  run('levelElapsed+=0.2');render();assertPortalRatio();
  run('enemies[0].health=1');render();assertPortalRatio();
  run('enemies[0].health=0');render();assertPortalRatio();
  assert(draws.some(d=>d[0].includes('/layers/02-')&&d[1]===635));
  run('cameraOffset=levelHazards[currentLevelIndex][0].positionX-200;levelElapsed=levelHazards[currentLevelIndex][0].period-0.1-levelHazards[currentLevelIndex][0].offset');render();
  assert(draws.some(d=>d[0].includes('/hazards/')||d[0].includes('hacker-glitch-column')));
  if (i === 0) {
    for (const hazard of JSON.parse(run('JSON.stringify(levelHazards[0])'))) {
      for (const phase of [0.1, hazard.period-hazard.active-hazard.warning/2, hazard.period-0.1]) {
        run(`cameraOffset=${hazard.positionX-200};levelElapsed=${phase-hazard.offset+hazard.period}`);
        render();
        const craft = draws.find(d=>d[0].includes('/02-ufo-scout.webp') && d[d.length-4]===hazard.positionX-14);
        assert(craft,'missing saucer at '+hazard.positionX);
        assert.equal(craft[craft.length-3]+craft[craft.length-1],hazard.positionY);
      }
    }
  }
  // Each hazard phase uses one artwork path, never a procedural overlay.
  for (const hazard of JSON.parse(run('JSON.stringify(levelHazards[currentLevelIndex])'))) {
  for (const phase of [0.1, hazard.period-hazard.active-hazard.warning/2, hazard.period-0.1]) {
    run(`cameraOffset=${hazard.positionX-200};levelElapsed=${phase-hazard.offset+hazard.period}`);
    reset();run('drawLevelHazards()');
    assert.equal(fills.length,0,'legacy hazard fill in level '+(i+1));
    assert.equal(outlines.length,0,'legacy hazard outline in level '+(i+1));
    if (phase > .1 || i !== 0) assert(has('/hazards/'));
    if (i===1) assert(texts.includes(phase===0.1?'⚡':phase>=hazard.period-hazard.active?'DANGER !':'SAUTE !'));
    if (i===2) assert(has('/router-v01.webp'));
    if (i===3) assert(has('/emitter-'));
    if (i===0) assert(has('/02-ufo-scout.webp'));
  }
  }
  // Exercise actual AI updates, not just forced attack animations.
  for (const id of [...new Set(JSON.parse(run('JSON.stringify(enemies.map(e=>e.id))')))]) {
    run(`{const e=enemies.find(e=>e.id===${JSON.stringify(id)});const b=ENEMY_BEHAVIORS[e.id];
      e.positionX=350;e.positionY=FLOOR_Y-e.height;e.isSentry=false;e.health=e.maxHealth;e.hurtTime=0;e.stunTime=0;e.aiState='idle';e.cooldownRemaining=0;mode='play';
      activePlayer.positionX=e.positionX+e.width/2-activePlayer.width/2+Math.min(b.range/2,30);
      activePlayer.positionY=FLOOR_Y-activePlayer.height;if(e.isFlying)e.positionY=300;
      cameraOffset=0;updatePlatformEnemy(e,.016);
      if(e.aiState!=='windup')throw Error('No windup: '+e.id);
      updatePlatformEnemy(e,b.windup+.01);
      if(e.aiState!=='attack')throw Error('No attack: '+e.id);
      if(!e.attackArea && !['mower','scooter'].includes(e.id) && !projectiles.some(p=>p.sourceId===e.id))throw Error('No attack payload: '+e.id);
      interruptEnemyAttack(e,'idle');projectiles=[];
      if(b.speed>0){
        e.cooldownRemaining=b.cooldown;activePlayer.positionX=e.positionX+Math.min(b.detection-20, b.range+40);
        const x=e.positionX;updatePlatformEnemy(e,.1);
        if(e.positionX===x)throw Error('No movement: '+e.id);
      }
    }`);
  }
  // Missing textures still expose an active hazard.
  run('cameraOffset=levelHazards[currentLevelIndex][0].positionX-200;levelElapsed=levelHazards[currentLevelIndex][0].period-0.1-levelHazards[currentLevelIndex][0].offset');
  reset();run('{const original=mokkaImage;try{mokkaImage=()=>false;drawLevelHazards()}finally{mokkaImage=original}}');
  assert(fills.length>0,'missing hazard fallback');
  if(i===3){run('platforms[2].warning=true;platforms[2].disabled=true;cameraOffset=500');render()}
  // Hero projectile uses exactly one animated sprite, without changing simulation.
  for(const direction of [1,-1]) {
    run(`projectiles=[];cameraOffset=0;activePlayer.positionX=300;activePlayer.direction=${direction};fireProjectile(activePlayer,false,520,'#ffca73');`);
    render();
    const hero=run('activePlayer.id'), shot=JSON.parse(run('JSON.stringify(projectiles[0])'));
    const images=draws.filter(d=>d[0]===`assets/effects/projectiles/${hero}-projectile.png`);
    assert.equal(images.length,1);assert.equal(images[0][3],32);assert.equal(images[0][4],24);
    assert.equal(shot.width,12);assert.equal(shot.height,9);assert.equal(shot.velocityX,520*direction);
    assert(!fills.some(f=>f[0]===shot.positionX&&f[1]===shot.positionY&&f[2]===shot.width&&f[3]===shot.height&&f[4]===shot.color));
  }
  run('projectiles=[]');
  run("activePlayer.state='special';activePlayer.attack=.5;cameraOffset=0");render();assert(has('/effects/powers/'));
  // Exercise the real E input and simulation, including state changes and blink.
  if(run("activePlayer.id==='alex'")) for(const direction of [1,-1]) {
    run(`activePlayer.cooldown=0;activePlayer.attack=0;activePlayer.direction=${direction};activePlayer.positionX=300;activePlayer.invulnerabilityTime=1.5;pressedKeys.clear();pressedKeys.add('e');updateGame(0);pressedKeys.clear();`);
    render();assert(has('/powers/alex/release.png'));assert(rotations.some(r=>Math.abs(r+Math.PI/6)<.004));
    const hand=draws.find(d=>d[0]==='assets/effects/powers/alex/release.png');
    const geometry=JSON.parse(run(`JSON.stringify({x:activePlayer.positionX-cameraOffset+activePlayer.width*(${direction}<0?-.60:1.60),y:activePlayer.positionY+activePlayer.height*.45,h:activePlayer.height*1.35*.70*.80*(mokkaGraphics().getPowerEffect('alex','release').recommendedHeightRelativeToHero||1.28)})`));
    assert(translations.some(([x,y])=>Math.abs(x-geometry.x)<.001&&Math.abs(y-geometry.y)<.001),'forward wrist anchor');
    assert(Math.abs(hand[8]-geometry.h)<.001,'hand height reduced by another 20 percent from V3');
    run('for(let i=0;i<6;i++)updateGame(.05);activePlayer.state="jump";');
    render();assert(has('/powers/alex/release.png'));assert(rotations.some(r=>Math.abs(r-Math.PI/6)<.004));
    run('for(let i=0;i<8;i++)updateGame(.05);');
    render();assert(has('/powers/alex/release.png'));assert.equal(run('activePlayer.attack'),0);
    run('for(let i=0;i<12;i++)updateGame(.05);');
    render();assert(!has('/powers/alex/release.png'));
  }
  for(const id of [['alien','mower','drone'],['vacuum','toaster','fridge'],['zombie','scooter','vr'],['hacker','printer','toilet']][i]){
    run('cameraOffset=0;projectiles=[];enemies.forEach(e=>e.health=0);{const e=enemies.find(e=>e.id==='+JSON.stringify(id)+');e.health=e.maxHealth;e.positionX=350;e.attackTargetX=450;e.attackTargetY=350;e.attackTargetFeet=460;releaseEnemyAttack(e,ENEMY_BEHAVIORS[e.id]);}');render();
    if(id==='vr') {
      assert.equal(run('projectiles.length'),1);
      assert.equal(run('projectiles[0].sourceId'),'vr');
      assert(run('projectiles[0].velocityX>0'));
      assert.equal(run('enemies.find(e=>e.id==="vr").attackArea'),null);
      assert(has('/effects/enemies/vr/energy-orb-v01.png'),'VR animated energy sprite');
      assert(!fills.some(f=>f[4]==='#e1ceff'),'no procedural VR orb');
    } else assert(has('/effects/enemies/'+id+'/'), 'enemy VFX '+id);
    if(id==='hacker') {
      assert.equal(run('ENEMY_BEHAVIORS.hacker.cooldown'),2.2);
      run('{const e=enemies.find(e=>e.id==="hacker");updateEnemyAttack(e,.5,ENEMY_BEHAVIORS.hacker)}');
      assert.equal(run('enemies.find(e=>e.id==="hacker").attackArea'),null);
      render();assert(has('/effects/enemies/hacker/'),'harmless recovery afterglow');
    }
    const e=JSON.parse(run('JSON.stringify(enemies.find(e=>e.id==='+JSON.stringify(id)+'))'));
    const shots=JSON.parse(run('JSON.stringify(projectiles)'));
    const same=(a,b)=>a.slice(0,4).every((v,k)=>v===b[k]);
    for(const shot of shots) assert(!fills.some(f=>same(f,[shot.positionX,shot.positionY,shot.width,shot.height])&&f[4]===shot.color),'duplicate projectile '+id);
    if(e.attackArea) {
      const area=e.attackArea;
      assert(!outlines.some(f=>same(f,[area.positionX,area.positionY,area.width,area.height])),'attack outline '+id);
      assert(!fills.some(f=>same(f,[area.positionX,area.positionY,area.width,area.height])&&f[4]===run('ATTACK_COLORS['+JSON.stringify(id)+']')),'legacy active area '+id);
    }
    run('{const e=enemies.find(e=>e.id==='+JSON.stringify(id)+');startEnemyWindup(e,ENEMY_BEHAVIORS[e.id])}');
    reset();run('drawEnemyWarning(enemies.find(e=>e.id==='+JSON.stringify(id)+'))');
    assert(texts.includes('!'),'missing windup warning '+id);
    assert.equal(outlines.length,0);assert.equal(fills.length,0);

  }
  // Replacement effects suppress only their own legacy particles.
  assert.equal(run("mokkaParticleFallback({visualEffect:'impact'})"),false);
  assert.equal(run("mokkaParticleFallback({visualEffect:'electric'})"),false);
  assert.equal(run("mokkaParticleFallback({visualEffect:'special',visualSource:activePlayer.id})"),false);
  assert.equal(run("mokkaParticleFallback({visualEffect:null})"),true);
  assert.equal(run("mokkaParticleFallback({visualEffect:'special',visualSource:'missing'})"),true);
  console.log('PASS level',i+1,': layers in order, endpoint camera, pickups, portal, hazard, platform, power, HUD; no state mutation');
 }
 run('startLevel(4)');assert.equal((await gfx.prepareLevel(4)).errors.length,0);render();
 assert(has('assets/levels/5.png'));assert(has('/sprites/lord/'));assert(has('/sprites/alex/back')&&has('/sprites/coline/back'));assert(has('/shield'));
 assert.deepEqual(JSON.parse(run('JSON.stringify(battleState.actionRects)')),[[34,427],[302,427],[34,462],[302,462]].map(([positionX,positionY])=>({positionX,positionY,width:235,height:34})));
 assert(texts.includes('LORD MOKA  Nv. 5')&&texts.includes('PROCHAINE ATTAQUE')&&texts.includes('EQUIPE'));
 assert(texts.includes('Impacts du bouclier : 0/3'));
 assert(texts.includes('Pouvoir : annule la riposte'));
 run('let savedHero=activePlayer;activePlayer=partner;partner=savedHero');render();assert(texts.includes('Pouvoir : brise le bouclier'));
 run('partner=activePlayer;activePlayer=savedHero');render();
 // Isolated impact checks, including shielded Alex and unchanged normal attacks.
 for(const [hero,action,shield,expected] of [['alex',1,false,7],['alex',1,true,6],['coline',1,false,7],['coline',1,true,7],['alex',0,false,5],['coline',0,false,4],['alex',0,true,2]]) {
   const damage=run(`(()=>{const a=activePlayer.id===${JSON.stringify(hero)}?activePlayer:partner;const b=enemies[0];b.health=100;bossShieldActive=${shield};battleState.shieldHits=0;battleState.payload={actor:a,actionIndex:${action}};applyBattleActionImpact();return 100-b.health})()`);
   assert.equal(damage,expected,hero+' action '+action+' shield '+shield);
 }
 // Exercise the real action sequence from the initial 36 HP boss.
 for(const [hero,shield,expected] of [['alex',true,6],['alex',false,7],['coline',true,7],['coline',false,7]]) {
   const result=JSON.parse(run(`(()=>{startLevel(4);if(activePlayer.id!==${JSON.stringify(hero)})[activePlayer,partner]=[partner,activePlayer];bossShieldActive=${shield};battleState.actionIndex=1;const before=enemies[0].health;performBattleAction();for(let i=0;i<200&&battleState.phase==='playerWindup';i++)updateGame(.016);return JSON.stringify({damage:before-enemies[0].health,skip:battleState.payload.skipCounter,shield:bossShieldActive})})()`));
   assert.equal(result.damage,expected);assert.equal(result.skip,hero==='alex');assert.equal(result.shield,hero==='alex'&&shield);
 }
 run('startLevel(4)');await gfx.prepareLevel(4);
 // The hand oscillates about a fixed wrist across the impact transition.
 run('battleState.resolving=true;battleState.phase="playerWindup";battleState.payload={actor:activePlayer.id==="alex"?activePlayer:partner,actionIndex:1,duration:2}');
 for(const [phase,remaining,angle] of [['playerWindup',.7,null],['playerWindup',.6,-Math.PI/6],['playerWindup',.3,Math.PI/6],['playerWindup',0,-Math.PI/6],['playerRecovery',.7,Math.PI/6],['playerRecovery',.41,-Math.PI/6],['playerRecovery',.3,null]]){
   run('battleState.phase='+JSON.stringify(phase)+';battleState.phaseRemaining='+remaining);render();
   const release=draws.filter(d=>d[0]==='assets/effects/powers/alex/release.png');
   assert.equal(release.length,angle===null?0:1);
   if(angle!==null){assert.equal(release[0][1],800);assert(translations.some(t=>t[0]===175&&t[1]===305));assert(rotations.some(r=>Math.abs(r-angle)<.004));}
 }
 run('battleState.payload.actor=activePlayer.id==="coline"?activePlayer:partner;battleState.phaseRemaining=.95');render();assert(!has('/powers/alex/release.png'));
 for(const attack of Object.keys(gfx.bossManifest.attacks)){
   run('battleState.resolving=true;battleState.phase="bossRecovery";battleState.phaseRemaining=.1;battleState.payload={announcement:{name:'+JSON.stringify(attack)+',targets:[activePlayer,partner]},counterDuration:.8}');
   render();assert(has('/effects/animated/'),attack);
   const id=gfx.bossManifest.attacks[attack].visualEffects;
   assert(draws.some(d=>id.some(k=>d[0]===gfx.bossManifest.effects[k].path)),attack);
 }
 run('battleState.phase="bossWindup";battleState.payload.announcement.name="Gamelle orbitale"');render();assert(has('orbital-bowl-v01'));
 run('battleState.phase="phaseDialogue";battleState.phaseRemaining=4;bossPhase=2');render();assert(has('phase-2-protocol'));
 run('battleState.phase="phaseDialogue";battleState.phaseRemaining=4;bossPhase=3');render();assert(has('phase-3-rage'));
 run('battleState.phase="bossDeath";enemies[0].health=0;enemies[0].state="death"');render();assert(has('defeat-dissolve'));
 run('battleState.phase="victoryCelebration";activePlayer.state="victory";partner.state="victory"');render();assert(has('/sprites/alex/victory')&&has('/sprites/coline/victory'));assert(texts.includes('VICTOIRE !'));
 console.log('PASS boss: exact boxes/actions, all 6 attacks, phase transition, defeat, shield, required text; no state mutation');
 run("mode='menu'"); await gfx.releaseLevel();const n=requests.length;render();assert.equal(requests.length,n);
 run('startLevel(0)');render();assert(texts.some(s=>s.includes('Pouvoir')));await gfx.prepareLevel(0);
 assert.equal(gfx.stats().errors,0);assert(requests.every(p=>p.startsWith('assets/')));
 const missing='assets/levels/1/layers/02-landscape-v01.webp';
 await gfx.releaseLevel();delete actual[missing];run('startLevel(0)');
 const fail=await gfx.prepareLevel(0);assert(fail.errors.some(x=>x.path===missing));render();
 assert(!has('/layers/01-')&&!has('/layers/05-'));assert(texts.some(s=>s.includes('Pouvoir')));
 const oldCount=requests.filter(p=>p===missing).length;render();render();
 assert.equal(requests.filter(p=>p===missing).length,oldCount);
 console.log('PASS pause/menu no cache resurrection, missing layer fallback atomic, no repeated failed request, no network paths');
})().catch(e=>{console.error(e);process.exitCode=1});
