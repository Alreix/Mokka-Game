/* Run at game root: node integration/test-gameplay-feedback.cjs .
   Real classic scripts; simulated Image, DOM, Canvas and audio only. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'.');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'integration/image-optimization-manifest-v01.json')));
const actual=Object.fromEntries(manifest.files.filter(f=>fs.existsSync(path.join(root,f.path))).map(f=>[f.path,[f.width,f.height]]));
if(fs.existsSync(path.join(root,'assets/cover.jpg')))actual['assets/cover.jpg']=[100,100];
const requests=[],draws=[],events=[],warnings=[],saved=new Map();let outstanding=0,maxOutstanding=0;
class MockImage {
 constructor(){this.complete=true;this.naturalWidth=0;this.naturalHeight=0;this.timer=null}
 set src(value){this._src=value;this.complete=false;requests.push(value);outstanding++;maxOutstanding=Math.max(maxOutstanding,outstanding);
  this.timer=setTimeout(()=>{this.timer=null;outstanding--;this.complete=true;const dim=actual[value];if(dim){[this.naturalWidth,this.naturalHeight]=dim;this.onload?.()}else this.onerror?.()},2)}
 get src(){return this._src}
 removeAttribute(){if(this.timer!==null){clearTimeout(this.timer);this.timer=null;outstanding--}this._src='';this.complete=true;this.naturalWidth=0;this.naturalHeight=0}
}
const ctx=new Proxy({measureText:s=>({width:String(s).length*7}),createLinearGradient:()=>({addColorStop(){}}),drawImage(img,...a){assert(img.naturalWidth>0);assert(a.every(Number.isFinite));draws.push(img.src)}},{get(t,k){return k in t?t[k]:(()=>{})}});
function elem(){return {style:{},children:[],textContent:'',append(...children){this.children.push(...children)},appendChild(child){this.children.push(child)},replaceChildren(){this.children=[]},addEventListener(type,fn){this[type]=fn},classList:{add(){},remove(){},toggle(){}},getContext(){return ctx}}}
const canvas=elem(),overlay=elem();const realm=vm.createContext({Image:MockImage,document:{querySelector:s=>s==='#game'?canvas:overlay,createElement:elem},window:{addEventListener(){}},localStorage:{getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)},requestAnimationFrame(){},cancelAnimationFrame(){},setTimeout,clearTimeout,setInterval,clearInterval,console:{...console,warn:(...a)=>warnings.push(a)},events});
const run=s=>vm.runInContext(s,realm);for(const file of ['config.js','assets.js','audio.js','ui.js','entities.js','combat.js','enemy-ai.js','renderer.js','input.js','game.js']){
 const source=file==='audio.js'?`function playMusic(){} function stopMusic(){} function playSound(){} function suspendAudio(){} function resumeAudio(){} function playGameEvent(e){events.push(e);return true}`:fs.readFileSync(path.join(root,file),'utf8');run(source)}
const gfx=realm.MOKKA_ASSETS;const count=t=>events.filter(e=>e.type===t).length;
const click=(label)=>{const find=(e)=>e.textContent===label?e:e.children?.map(find).find(Boolean);const b=find(overlay);assert(b,label);return b.click()};
const tick=(n=1,dt=.016)=>{for(let i=0;i<n;i++)run(`updateGame(${dt});pressedKeys.clear()`)};
function pass(s){console.log('PASS '+s)}
(async()=>{
 assert.equal(gfx.stats().scope,'menu');await gfx.prepareMenu();
 run('showLevelIntro(0)');assert.equal(run('mode'),'transition');assert.equal(gfx.stats().scope,'level:0');assert.equal(saved.get('moka-level'),'0');
 const first=run('requestLevelStart(0)');assert.strictEqual(first,run('requestLevelStart(0)'));assert.equal(run('mode'),'transition');assert.equal(await first,true);assert.equal(run('mode'),'play');assert.equal(run('enemies.length'),12);
 pass('intro preloads, transition freezes simulation, repeated start shares promise');
 const race=run('requestLevelStart(1)');run('menu()');assert.equal(await race,false);assert.equal(run('mode'),'menu');assert.equal(gfx.stats().scope,'menu');
 const older=run('requestLevelStart(2)'),newer=run('requestLevelStart(3)');assert.equal(await older,false);assert.equal(await newer,true);assert.equal(run('currentLevelIndex'),3);
 pass('menu cancellation and last request wins; no stale level starts');
 const missing='assets/levels/1/layers/02-landscape-v01.webp';delete actual[missing];assert.equal(await run('requestLevelStart(0)'),true);assert.equal(run('mode'),'play');assert(warnings.some(a=>String(a[0]).includes('fallback')));draws.length=0;run('renderGame()');assert(!draws.some(p=>p.includes('/layers/')));assert(draws.some(p=>p.includes('/sprites/')));
 actual[missing]=[1775,540]; // restore exact dimensions from manifest
 const f=manifest.files.find(f=>f.path===missing);actual[missing]=[f.width,f.height];
 await gfx.releaseLevel();await run('requestLevelStart(0)');
 pass('missing image allows entry with atomic historical background fallback');
 run('pressedKeys.add("f");updateGame(.016);pressedKeys.clear()');assert.equal(count('hero.shot'),1);assert.equal(run('projectiles[0].sourceId'),'alex');assert.equal(run('projectiles[0].damage'),.5);
 const hp=run('activePlayer.lives');run('damagePlayer(activePlayer,.5);damagePlayer(activePlayer,.5)');assert.equal(run('activePlayer.lives'),hp-.5);assert.equal(count('hero.hurt'),1);assert.equal(run('feedbackEffects.filter(x=>x.effect==="impact").length'),1);
 draws.length=0;run('renderGame()');assert(draws.some(p=>p.includes('/impacts/energy-impact-')));assert.equal(count('hero.hurt'),1);
 run('activePlayer.invulnerabilityTime=0;activePlayer.lives=2;heartPickups=[{positionX:activePlayer.positionX,positionY:activePlayer.positionY,width:24,height:24,healing:1,grounded:true}];updateGame(0)');assert.equal(run('activePlayer.lives'),3);assert.equal(count('world.health-kit'),1);assert.equal(run('heartPickups.length'),0);
 draws.length=0;run('renderGame()');assert(draws.includes('assets/ui/common/health-kit-icon.png'));
 run('activePlayer.positionY=FLOOR_Y-activePlayer.height-1;activePlayer.isGrounded=false;activePlayer.velocityY=100;updateGame(.016)');assert.equal(count('hero.land'),1);run('updateGame(.016)');assert.equal(count('hero.land'),1);
 pass('shot owner, real impact, invulnerability, one heal and one landing; renderer emits no events');
 // A hostile shot emits its sound once and only one modern impact, even on an invulnerable hero.
 const priorLives=run('activePlayer.lives'), priorHits=count('common.projectile-impact');
 for(const invulnerability of [0,1]){
   run(`clearFeedback();activePlayer.invulnerabilityTime=${invulnerability};projectiles=[{positionX:activePlayer.positionX+2,positionY:activePlayer.positionY+2,width:8,height:8,velocityX:0,velocityY:0,life:1,damage:.5,hostile:true,sourceId:'alien',color:ATTACK_COLORS.alien}];updateGame(0)`);
   assert.equal(run('feedbackEffects.filter(e=>e.effect==="impact").length'),1);
   assert.equal(run('activePlayer.lives'),priorLives-.5);
 }
 assert.equal(count('common.projectile-impact')-priorHits,2);
 run('clearFeedback();activePlayer.lives='+priorLives+';activePlayer.invulnerabilityTime=0');
 pass('hostile projectile: one VFX per hit, unchanged damage and audio events');

 const beforeEnemyCounts=['enemy.windup','enemy.attack','enemy.death'].map(count);
 run('Math.random=()=>.19;const a=enemies[0];startEnemyWindup(a,ENEMY_BEHAVIORS[a.id]);releaseEnemyAttack(a,ENEMY_BEHAVIORS[a.id]);damageEnemy(a,99);damageEnemy(a,99)');assert.deepEqual(['enemy.windup','enemy.attack','enemy.death'].map((t,i)=>count(t)-beforeEnemyCounts[i]),[1,1,1]);assert.equal(run('heartPickups.length'),1);assert.equal(run('projectiles.at(-1).sourceId'),'alien');
 run('Math.random=()=>.20;damageEnemy(enemies[1],99);');assert.equal(run('heartPickups.length'),1);
 run('enemies.forEach(e=>damageEnemy(e,99));');assert.equal(run('heartPickups.length'),1);assert.equal(count('world.portal-charge'),1);
 run('cameraOffset=2540');draws.length=0;run('renderGame()');assert(draws.some(p=>p.includes('/portal/02-charging')));
 pass('enemy state entry and portal charge only once; drop count and projectile ownership');
 run('activePlayer.positionX=worldWidth-100;updateGame(0)');assert.equal(count('world.portal-enter'),1);assert.equal(run('mode'),'transition');assert.equal(saved.get('moka-level'),'1');await run('requestLevelStart(1)');assert.equal(run('currentLevelIndex'),1);
 run('emitGameEvent("test",{effect:"impact",x:200,y:300});pressedKeys.add("p");updateGame(.016);pressedKeys.clear()');const pauseSnapshot=run('JSON.stringify({gameTime,levelElapsed,feedbackEffects,activePlayer,enemies})');tick(5);assert.equal(run('JSON.stringify({gameTime,levelElapsed,feedbackEffects,activePlayer,enemies})'),pauseSnapshot);assert.equal(gfx.stats().scope,'level:1');click('Reprendre');assert.equal(run('mode'),'play');tick(30);assert.equal(run('feedbackEffects.filter(e=>e.effect==="impact").length'),0);
 run('checkpoint=1750;createLevelSnapshot();activePlayer.lives=.5;damagePlayer(activePlayer)');assert.equal(run('mode'),'defeat-animation');run('updateGame(5)');assert.equal(run('mode'),'menu');assert.equal(gfx.stats().scope,'level:1');click('Réessayer');assert.equal(run('activePlayer.positionX'),1750);assert.equal(run('activePlayer.lives'),3);assert.equal(run('activePlayer.invulnerabilityTime'),2);assert.equal(run('feedbackEffects.length'),0);
 pass('portal progress, pause/resume preserves state and asset scope, death and checkpoint respawn unchanged');
 await run('requestLevelStart(4)');assert.equal(run('mode'),'battle');assert.equal(run('enemies[0].health'),36);assert.equal(count('boss.intro'),1);
 run('battleState.shieldHits=2;battleState.actionIndex=0;performBattleAction();resolveBattleSequenceStep()');assert.equal(run('enemies[0].health'),34);assert.equal(run('bossShieldActive'),false);assert.equal(count('boss.shield-break'),1);draws.length=0;run('renderGame()');assert(draws.some(p=>p.includes('shield-break')));
 const before=run('battleState.phaseRemaining');run('pressedKeys.add("p");updateGame(.016);pressedKeys.clear()');tick(8);assert.equal(run('battleState.phaseRemaining'),before);assert.equal(gfx.stats().scope,'level:4');click('Reprendre');assert.equal(run('battleState.phase'),'playerRecovery');assert(run('battleState.resolving'));
 run('for(let i=0;i<12 && battleState.phase!=="bossRecovery" && battleState.resolving;i++) resolveBattleSequenceStep()');assert.equal(count('boss.windup'),1);assert.equal(count('boss.attack'),1);assert.equal(run('activePlayer.lives'),2.5);
 run('for(let i=0;i<12 && battleState.resolving;i++) resolveBattleSequenceStep()');assert.equal(run('activePlayer.id'),'coline');run('bossShieldActive=true;battleState.actionIndex=1;performBattleAction();resolveBattleSequenceStep()');assert.equal(run('enemies[0].health'),27);assert.equal(run('activePlayer.specialUses'),2);assert.equal(count('boss.shield-break'),2);
 pass('boss shield break, exact damage, turn exchange, power consumption, paused turn and attack events');
 assert(maxOutstanding<=6);assert(requests.every(p=>p.startsWith('assets/')));assert.equal(gfx.stats().scope,'level:4');
 pass('all requests local, loader concurrency <= 6');
})().catch(err=>{console.error(err);process.exitCode=1});
