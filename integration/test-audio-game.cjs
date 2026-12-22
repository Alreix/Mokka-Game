/* Run at game root: node integration/test-audio-game.cjs .
   Real classic scripts including audio.js; media/Canvas/DOM/Image simulated. */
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
function elem(){return {style:{},children:[],textContent:'',get lastChild(){return this.children.at(-1)},
 append(...children){for(const c of children){c.parent=this;this.children.push(c)}},appendChild(child){this.append(child)},
 replaceChildren(...children){this.children=[];this.append(...children)},insertBefore(child,ref){child.parent=this;const at=this.children.indexOf(ref);if(at<0)this.children.push(child);else this.children.splice(at,0,child)},
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this)},setAttribute(){},addEventListener(type,fn){this[type]=fn},classList:{add(){},remove(){},toggle(){}},getContext(){return ctx}}}
const audioPlays=[],media=[],listeners={};
class Audio {
 constructor(){this.src='';this.paused=true;this.currentTime=0;media.push(this)}
 play(){this.paused=false;audioPlays.push({path:this.src,media:this});this.onplaying?.();return Promise.resolve()}
 pause(){this.paused=true}removeAttribute(k){if(k==='src'){this.src='';this.disposed=true}}load(){}
}
let clock=0;const canvas=elem(),overlay=elem();const realm=vm.createContext({Image:MockImage,Audio,performance:{now:()=>clock},document:{documentElement:elem(),body:elem(),querySelector:s=>s==='#game'?canvas:overlay,createElement:elem},window:{Audio,matchMedia:()=>({matches:true}),setTimeout,clearTimeout,requestAnimationFrame(){return 1},cancelAnimationFrame(){},removeEventListener(type,fn){listeners[type]=(listeners[type]||[]).filter(f=>f!==fn)},addEventListener(type,fn){(listeners[type]??=[]).push(fn)}},localStorage:{getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)},requestAnimationFrame(){},cancelAnimationFrame(){},setTimeout,clearTimeout,setInterval,clearInterval,console:{...console,warn:(...a)=>warnings.push(a)},events});
const run=s=>vm.runInContext(s,realm);for(const file of ['config.js','assets.js','audio.js','ui.js','entities.js','combat.js','enemy-ai.js','renderer.js','input.js','game.js']){
 run(fs.readFileSync(path.join(root,file),'utf8'))}
const gfx=realm.MOKKA_ASSETS,audio=realm.MOKKA_AUDIO;
const click=(label)=>{const find=e=>e.textContent===label?e:e.children?.map(find).find(Boolean);const b=find(overlay);assert(b,label);return b.click()};
const n=key=>audioPlays.filter(p=>p.path.endsWith('/'+key)).length;
const advance=()=>{clock+=1000};const flush=async()=>{for(let i=0;i<5;i++)await Promise.resolve()};
(async()=>{
 assert.equal(audio.stats().scene,'menu');assert.equal(audioPlays.length,0);
 listeners.pointerdown.forEach(f=>f({isTrusted:true}));
 run('showLevelIntro(0)');await flush();const intro=audioPlays.find(p=>p.path.endsWith('/level1.ogg')).media;intro.currentTime=2.2;
 await run('requestLevelStart(0)');assert.equal(audio.stats().scene,'level:0');assert.equal(n('level1.ogg'),1);assert.equal(intro.currentTime,2.2);assert.equal(run('mode'),'play');
 console.log('PASS actual UI/game: local track starts at intro and continues through async level preparation');
 run('pressedKeys.add("f");updateGame(.016);pressedKeys.clear()');await flush();assert.equal(n('alex/shot.wav'),1);
 advance();run('activateSpecialPower();activateSpecialPower()');assert.equal(n('alex/special.wav'),1);
 run('activePlayer.invulnerabilityTime=0;damagePlayer(activePlayer,.5);damagePlayer(activePlayer,.5)');assert.equal(n('alex/hurt.wav'),1);
 assert.equal(run('activePlayer.lives'),2.5);
 const audioCount=audioPlays.length;run('renderGame();renderGame()');assert.equal(audioPlays.length,audioCount);
 console.log('PASS actual combat: player shot, one power per valid activation, invulnerability, no sounds from draw loop');
 await run('requestLevelStart(3)');assert(intro.disposed);advance();
 run('const printerA=enemies.find(e=>e.id==="printer");const printerB=enemies.find(e=>e!==printerA&&e.id==="printer");startEnemyWindup(printerA, ENEMY_BEHAVIORS.printer);startEnemyWindup(printerB, ENEMY_BEHAVIORS.printer)');
 assert.equal(n('printer/windup.wav'),2);let voices=audio.stats().active.filter(v=>v.key==='enemies.printer.windup');assert.equal(voices.length,2);assert.notEqual(voices[0].sourceKey,voices[1].sourceKey);
 run('interruptEnemyAttack(printerA,"stunned")');assert.equal(audio.stats().active.filter(v=>v.key==='enemies.printer.windup').length,1);
 run('releaseEnemyAttack(printerB,ENEMY_BEHAVIORS.printer)');assert.equal(n('printer/attack.wav'),1);assert.equal(run('projectiles.filter(p=>p.sourceId==="printer").length'),3);assert.equal(audio.stats().active.filter(v=>v.key==='enemies.printer.windup').length,0);
 console.log('PASS actual enemy AI: overlapping same-species preparations, isolated cancel, triple projectile uses one attack sound');
 advance();run('pressedKeys.add("p");updateGame(.016);pressedKeys.clear()');assert(audio.stats().paused);assert.equal(n('ui/pause.wav'),1);const scene=audio.stats().scene;click('Reprendre');await flush();assert(!audio.stats().paused);assert.equal(audio.stats().scene,scene);assert.equal(n('ui/resume.wav'),1);
 const old=run('requestLevelStart(2)');run('menu()');assert.equal(await old,false);assert.equal(audio.stats().scene,'menu');assert.equal(audio.stats().music,null);assert.equal(audio.stats().voices,0);
 console.log('PASS actual pause and async transition: menu cancels pending start, music and SFX fully released');
 await run('requestLevelStart(4)');assert.equal(n('boss/intro.wav'),1);assert.equal(n('level5.ogg'),1);advance();
 run('battleState.shieldHits=2;battleState.actionIndex=0;performBattleAction();resolveBattleSequenceStep()');assert.equal(n('boss/shield-break.wav'),1);assert.equal(n('alex/melee.wav'),1);assert.equal(run('enemies[0].health'),34);
 advance();run('resolveBattleSequenceStep()');assert.equal(run('battleState.phase'), 'playerRead');assert(run('battleState.phaseRemaining + battleState.payload.duration / 2') >= 2.5);run('resolveBattleSequenceStep()');assert.equal(run('battleState.phase'), 'bossAnnouncement');assert.equal(run('battleState.phaseRemaining'),1.8);run('updateBattle(1.7)');assert.equal(run('battleState.phase'),'bossAnnouncement');run('updateBattle(.11)');assert.equal(run('battleState.phase'),'bossWindup');assert.equal(run('battleState.phaseRemaining'),run('battleState.payload.counterDuration / 2'));assert.equal(run('activePlayer.lives'),3);run('resolveBattleSequenceStep()');assert.equal(n('boss/windup.wav'),1);assert.equal(n('boss/royal-paw.wav'),1);assert.equal(run('activePlayer.lives'),2.5);
 run('resolveBattleSequenceStep()');assert.equal(run('battleState.phase'),'bossRead');assert(run('battleState.phaseRemaining + battleState.payload.recoveryDuration') >= 2.5);run('resolveBattleSequenceStep()');assert.equal(run('activePlayer.id'),'coline');advance();run('battleState.actionIndex=1;performBattleAction();resolveBattleSequenceStep()');assert.equal(n('coline/special.wav'),1);assert.equal(run('activePlayer.specialUses'),2);run('resolveBattleSequenceStep()');assert(run('battleState.phaseRemaining + battleState.payload.duration / 2') >= 3.5);run('battleState.payload.phaseDialogue="test phase";resolveBattleSequenceStep()');assert.equal(run('battleState.phaseRemaining'),4);run('updateBattle(3.9)');assert.equal(run('battleState.message'),'test phase');
 console.log('PASS actual boss: intro, real shield break, attack announcement mapping and both powers');
 advance();run('enemies[0].health=0;finishBossBattle()');assert.equal(audio.stats().scene,'battle-victory');assert.equal(n('ui/victory.wav'),1);assert.equal(n('alex/victory.wav'),1);assert.equal(n('coline/victory.wav'),1);assert.equal(run('activePlayer.state'), 'victory');run('updateBattle(3.9)');assert.equal(run('battleState.phase'),'victoryCelebration');run('updateBattle(.11)');assert.equal(audio.stats().scene,'ending');assert.equal(n('ending.ogg'),1);
 advance();click('Passer le générique');assert.equal(audio.stats().scene,'victory');assert.equal(audio.stats().music,null);assert.equal(n('ui/victory.wav'),2);
 run('menu()');advance();click('Nouvelle partie');assert.equal(audio.stats().scene,'intro');assert.equal(n('intro.ogg'),1);
 advance();click('Pause');assert(audio.stats().paused);advance();click('Reprendre');assert(!audio.stats().paused);advance();click('Passer l’introduction');assert.equal(audio.stats().scene,'level-intro:0');assert.equal(audio.stats().music,'level1');
 console.log('PASS actual cinematic hooks: hero victory, separate ending music, victory UI, story music, pause/resume and skip');
 run('menu()');assert.equal(audio.stats().voices,0);assert.equal(audio.stats().music,null);assert(audioPlays.every(p=>p.path.startsWith('assets/audio/')));assert(!audioPlays.some(p=>p.path.includes('/voices/')));await gfx.releaseLevel();console.log('PASS all actual paths local and voice-free');
})().catch(err=>{console.error(err);try{run('menu()')}catch{};process.exitCode=1});
