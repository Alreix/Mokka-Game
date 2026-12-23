/*
 * QA intégration réelle Canvas hors navigateur.
 * node --expose-gc integration/test-release-canvas.cjs . ./qa
 * Dépendance de QA uniquement : @napi-rs/canvas (pas requise pour jouer).
 * Images effectivement décodées par Skia, rendu réel en PNG.
 * DOM, Audio, localStorage et événements souris/clavier simulés.
 */
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const assert = require('node:assert/strict');
const { createCanvas, loadImage } = require('@napi-rs/canvas');
const root = path.resolve(process.argv[2] || '.');
const report = path.resolve(process.argv[3] || 'qa');
fs.mkdirSync(report,{recursive:true});
const manifest = JSON.parse(fs.readFileSync(path.join(root,'integration/image-optimization-manifest-v01.json')));
const dims = new Map(manifest.files.map(f=>[f.path,[f.width,f.height]]));
dims.set('assets/cover.jpg',[1024,1536]);
for(const f of JSON.parse(fs.readFileSync(path.join(root,'integration/cutscene-image-manifest.json'))).files) dims.set(f.path,[f.width,f.height]);
let pending=0,maxPending=0,logical=0,maxLogical=0,loaded=0,drawCount=0,clock=0,rafId=0;
const requests=[],draws=[],warnings=[],media=[],listeners={},saved=new Map(),errors=[];
class LocalImage {
  constructor(){this.complete=true;this.naturalWidth=0;this.naturalHeight=0;this.generation=0;this.native=null;this.active=false;}
  set src(src) {
    if(src.startsWith('file:///mokka/'))src=src.slice('file:///mokka/'.length);
    if(this.active){logical--;this.active=false;}
    const id=++this.generation;this._src=src;this.complete=false;this.native=null;
    this.naturalWidth=this.naturalHeight=0;requests.push(src);
    assert(src.startsWith('assets/')&&!src.includes('..'),src);
    pending++;maxPending=Math.max(maxPending,pending);this.active=true;logical++;maxLogical=Math.max(maxLogical,logical);
    (async()=>{
      try{
        const native=await loadImage(fs.readFileSync(path.join(root,src)));
        if(this.generation!==id)return;
        if(this.active){this.active=false;logical--;}
        this.native=native;this.naturalWidth=native.width;this.naturalHeight=native.height;this.complete=true;
        const expected=dims.get(src);
        assert(expected,src);assert.deepEqual([native.width,native.height],expected,src);
        loaded++;this.onload?.();
      }catch(error){if(this.generation===id){if(this.active){this.active=false;logical--;}this.complete=true;errors.push([src,String(error)]);this.onerror?.(error);}}
      finally{pending--;}
    })();
  }
  get src(){return this._src;}
  removeAttribute(k){if(k==='src'){if(this.active){this.active=false;logical--;}this.generation++;this.native=null;this.complete=true;this.naturalWidth=this.naturalHeight=0;this._src='';}}
}
const nativeCanvas=createCanvas(960,540), nativeContext=nativeCanvas.getContext('2d');
const ctx=new Proxy(nativeContext,{
 get(target,key){
  if(key==='drawImage')return (img,...args)=>{
    assert(img?.native, 'drawImage source not decoded: '+img?.src);
    assert(args.every(Number.isFinite),'non-finite Canvas coordinates');
    ++drawCount;draws.push(img.src);return target.drawImage(img.native,...args);
  };
  const val=Reflect.get(target,key,target);return typeof val==='function'?val.bind(target):val;
 },
 set(target,key,value){return Reflect.set(target,key,value,target);}
});
function elem(tag='div'){
 return {tag,style:{},children:[],textContent:'',attributes:{},className:'',disabled:false,clientHeight:540,
 get lastChild(){return this.children.at(-1);},
 append(...children){for(const c of children){c.parent=this;this.children.push(c);}},
 appendChild(child){this.append(child);},
 replaceChildren(...children){this.children=[];this.append(...children);},
 insertBefore(child,ref){child.parent=this;const at=this.children.indexOf(ref);if(at<0)this.children.push(child);else this.children.splice(at,0,child);},
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this);},
 setAttribute(k,v){this.attributes[k]=v;},addEventListener(type,fn){this[type]=fn;},
 getContext(){return ctx;},getBoundingClientRect(){return {left:0,top:0,width:960,height:540};},
 classList:{add(){},remove(){},toggle(){}}}
}
class Audio {
 constructor(){this.src='';this.paused=true;this.currentTime=0;media.push(this);}
 play(){assert(this.src.startsWith('assets/audio/'),'nonlocal media '+this.src);assert(fs.existsSync(path.join(root,this.src)),this.src);this.paused=false;this.onplaying?.();return Promise.resolve();}
 pause(){this.paused=true;}removeAttribute(k){if(k==='src'){this.src='';this.disposed=true;}}load(){}
}
const canvas=elem('canvas'),overlay=elem('section');
const document={documentElement:elem(),body:elem(),currentScript:{src:'file:///mokka/cutscenes.js'},querySelector:s=>s==='#game'?canvas:overlay,createElement:elem};
overlay.ownerDocument=document;
const window={Audio,matchMedia:()=>({matches:true}),setTimeout,clearTimeout,requestAnimationFrame:()=>++rafId,cancelAnimationFrame(){},
 removeEventListener(type,fn){listeners[type]=(listeners[type]||[]).filter(f=>f!==fn);},
 addEventListener(type,fn){(listeners[type]??=[]).push(fn);}};
const realm=vm.createContext({Image:LocalImage,Audio,URL,matchMedia:window.matchMedia,HTMLButtonElement:class {},performance:{now:()=>clock},document,window,localStorage:{getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)},
 requestAnimationFrame:()=>++rafId,cancelAnimationFrame(){},setTimeout,clearTimeout,setInterval,clearInterval,
 console:{...console,warn:(...a)=>warnings.push(a)}});
const run=code=>vm.runInContext(code,realm);
run('Math.random=()=>.42');
const scripts=[...fs.readFileSync(path.join(root,'index.html'),'utf8').matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>m[1]);
assert.equal(scripts.length,11,'script list');
for(const f of scripts)run(fs.readFileSync(path.join(root,f),'utf8'));
const gfx=realm.MOKKA_ASSETS,audio=realm.MOKKA_AUDIO;
const click=label=>{const find=e=>e.tag==='button'&&e.textContent===label?e:e.children?.map(find).find(Boolean);const b=find(overlay);assert(b,label);assert(!b.disabled);return b.click({preventDefault(){}});};
const press=key=>{for(const cb of listeners.keydown||[])cb({key,code:key===' '?'Space':key,repeat:false,preventDefault(){}});};
const release=key=>{for(const cb of listeners.keyup||[])cb({key,code:key===' '?'Space':key,preventDefault(){}});};
const tick=(n=1,dt=.016)=>{for(let i=0;i<n;i++){clock+=dt*1000;run('updateGame('+dt+');pressedKeys.clear()');}};
const render=(name)=>{const count=drawCount;run('renderGame()');assert(drawCount>count,'zero real image draws '+name);const buf=nativeCanvas.toBuffer('image/png');assert(buf.length>10000,'blank PNG '+name);fs.writeFileSync(path.join(report,name+'.png'),buf);};
const phase=()=>run('JSON.stringify({turn:battleState.bossTurns,health:enemies[0].health,phase:bossPhase,shield:bossShieldActive,active:activePlayer.id,lives:[activePlayer.lives,partner.lives]})');
const pass=s=>console.log('PASS '+s);
(async()=>{
 assert.equal(run('mode'),'menu');
 await gfx.prepareMenu();assert.equal(gfx.stats().dimensionsMismatched.length,0);
 for(const fn of listeners.pointerdown||[])fn({isTrusted:true});
 click('Nouvelle partie');click('Passer la scène');click('Passer l’introduction');assert.equal(saved.get('moka-level'),'0');
 for(let i=0;i<4;i++){
   await click('C’est parti !');assert.equal(run('mode'),'play');assert.equal(run('currentLevelIndex'),i);assert.equal(run('enemies.length'),12);
   assert.equal(gfx.stats().errors,0);
   render('niveau-'+(i+1)+'-depart');
   const startX=run('activePlayer.positionX');press('d');tick(14);release('d');assert(run('activePlayer.positionX')>startX);
   press(' ');tick(5);release(' ');assert(run('activePlayer.positionY')<388);
   press(' ');tick();release(' ');assert.equal(run('activePlayer.jumpsRemaining'),0);
   press('f');tick();release('f');assert(run('projectiles.some(p=>p.sourceId===activePlayer.id)'));
   press('e');tick();release('e');
   press('p');tick();release('p');assert.equal(run('mode'),'menu');assert(audio.stats().paused);
   const frozen=run('JSON.stringify({gameTime,levelElapsed,activePlayer,enemies})');tick(10);assert.equal(run('JSON.stringify({gameTime,levelElapsed,activePlayer,enemies})'),frozen);
   click('Reprendre');assert.equal(run('mode'),'play');assert(!audio.stats().paused);
   // Targeted QA state: seek to checkpoint and verify portal gate without pretending to play through all enemies.
   run('activePlayer.positionX=1800;activePlayer.positionY=FLOOR_Y-activePlayer.height;activePlayer.velocityY=0;activePlayer.isGrounded=true;heldKeys.clear();pressedKeys.clear();updateGame(0)');
   assert.equal(run('checkpoint'),1750);render('niveau-'+(i+1)+'-milieu');
   run('activePlayer.lives=.5;activePlayer.invulnerabilityTime=0;damagePlayer(activePlayer,.5)');
   assert.equal(run('mode'),'defeat-animation');tick(100,.033);assert.equal(run('mode'),'menu');
   click('Réessayer');assert.equal(run('activePlayer.positionX'),1750);assert.equal(run('activePlayer.lives'),3);
   run('activePlayer.positionX=worldWidth-100;updateGame(0)');assert.equal(run('mode'),'play');assert.equal(run('activePlayer.positionX'),3380);
   render('niveau-'+(i+1)+'-portail-ferme');
   run('enemies.forEach(e=>damageEnemy(e,e.health));activePlayer.positionX=worldWidth-120;updateGame(0)');
   assert.equal(run('enemies.filter(e=>e.health>0).length'),0);assert(run('notice.includes("portail ouvert")'));render('niveau-'+(i+1)+'-portail-ouvert');
   run('activePlayer.positionX=worldWidth-100;updateGame(0)');
   assert.equal(run('mode'),'transition');assert.equal(saved.get('moka-level'),String(i+1));
   assert.equal(run('currentLevelIndex'),i+1);assert.equal(gfx.stats().scope,'level:'+(i+1));
   pass('niveau '+(i+1)+' : démarrage par UI, sprites réels, déplacement/double saut, tir, pouvoir, pause, K.O., checkpoint, portail verrouillé puis transition; combats accélérés par injection de scénario');
   if(global.gc)global.gc();
 }
 await click('C’est parti !');assert.equal(run('mode'),'battle');assert.equal(run('enemies[0].health'),36);
 render('niveau-5-boss-phase-1');
 const turns=[];let lastPhase=1;
 // Real boss turns, no direct modification to HP, phase, shield, inventory, or counter.
 for(let t=0;t<35&&run('mode')==='battle';t++){
  assert.equal(run('battleState.resolving'),false);
  const a=JSON.parse(run('JSON.stringify(activePlayer)')),p=JSON.parse(run('JSON.stringify(partner)'));
  const shield=run('bossShieldActive'),enemyHP=run('enemies[0].health'),attack=JSON.parse(run('JSON.stringify(battleState.announcedAttack)'));
  let action=0;
  if(a.id==='coline'&&a.specialUses>0&&shield)action=1;
  else if(a.id==='alex'&&a.specialUses>0&&(!shield||a.lives<=attack.damage||enemyHP<=2))action=1;
  else if(a.lives<=attack.damage&&a.items>0&&a.lives<a.maxLives)action=2;
  else if(a.id==='alex'&&a.specialUses>0&&p.lives<=0)action=1;
  if(action%2){press('ArrowRight');tick();release('ArrowRight');}
  if(action>=2){press('ArrowDown');tick();release('ArrowDown');}
  assert.equal(run('battleState.actionIndex'),action);
  press('Enter');tick();release('Enter');assert(run('battleState.resolving'));
  if(t===0){
    press('p');tick();release('p');assert(audio.stats().paused);click('Reprendre');assert.equal(run('mode'),'battle');assert(run('battleState.resolving'));
  }
  for(let n=0;n<550&&run("mode==='battle' && battleState.resolving");n++){
    tick(1,.033);
    let next=run('bossPhase');if(next!==lastPhase){lastPhase=next;render('niveau-5-boss-phase-'+next);}
  }
  turns.push({action,state:JSON.parse(phase())});
  console.log('  boss tour '+(t+1)+' action '+action+' : '+phase());
 }
 fs.writeFileSync(path.join(report,'boss-journey.json'),JSON.stringify(turns,null,2));
 assert.equal(run('enemies[0].health'),0,'boss should be defeated by legal turns');
 assert.equal(run('activeCinematic!==null'),true);assert.equal(audio.stats().scene,'animated-outro');assert.equal(lastPhase,3);
 click('Passer la scène');click('Passer le générique');click('Passer la scène');click('Passer le message');assert.equal(audio.stats().scene,'victory');assert(run('activeCinematic===null'));
 pass('boss battu depuis 36 PV via '+turns.length+' tours réellement résolus, clavier, boucliers, 3 phases, pause/reprise et victoire; aucune injection du combat final');
 click('Menu');assert.equal(run('mode'),'menu');click('Continuer');assert.equal(run('currentLevelIndex'),4);assert.equal(saved.get('moka-level'),'4');
 await click('C’est parti !');assert.equal(run('mode'),'battle');
 // Defeat route, intentionally defending is non-damaging: use attack until damage knocks out heroes;
 // force only this targeted alternative ending to avoid confusing it with the legal victory case.
 run('activePlayer.lives=.5;partner.lives=.5;bossPhase=2;battleState.bossTurns=2;battleState.announcedAttack=getNextBossAttack()');
 press('Enter');tick();release('Enter');for(let n=0;n<550&&run("mode==='battle'");n++)tick(1,.033);
 assert.equal(run('mode'),'menu');assert.equal(audio.stats().scene,'defeat');
 await click('Réessayer');
 assert.equal(run('enemies[0].health'),36);
 pass('sauvegarde, continuer au boss, scénario ciblé K.O. des deux héros et bouton Réessayer');
 run('menu()');await gfx.prepareMenu();
 assert.equal(errors.length,0,JSON.stringify(errors));assert.equal(warnings.length,0,JSON.stringify(warnings));
 assert(requests.every(p=>p.startsWith('assets/')));assert(maxLogical<=6,'max logical concurrent image reads '+maxLogical);
 fs.writeFileSync(path.join(report,'image-requests.json'),JSON.stringify([...new Set(requests)].sort(),null,2));
 pass('rendu Canvas natif : '+drawCount+' appels drawImage réels; '+loaded+' décodages images, '+new Set(requests).size+' chemins uniques; aucune erreur ou fallback; concurrence logique max '+maxLogical+' (décodages natifs annulés parfois encore en vol : pic '+maxPending+')');
 await gfx.releaseLevel();
})().catch(err=>{console.error(err);try{run('menu()')}catch{};process.exitCode=1;});
