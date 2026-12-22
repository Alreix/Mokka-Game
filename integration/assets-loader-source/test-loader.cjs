const fs=require('node:fs');const vm=require('node:vm');const assert=require('node:assert/strict');const path=require('node:path');
const actual=JSON.parse(fs.readFileSync(path.join(__dirname,'actual-files.json')));
const requests=[];let outstanding=0,maxOutstanding=0;
class MockImage {
 constructor(){this.complete=true;this.naturalWidth=0;this.naturalHeight=0;this.onload=null;this.onerror=null;this.timer=null;}
 set src(p){this._src=p;this.complete=false;requests.push(p);outstanding++;maxOutstanding=Math.max(maxOutstanding,outstanding);
  this.timer=setTimeout(()=>{this.timer=null;outstanding--;this.complete=true;const dim=actual[p];if(dim){[this.naturalWidth,this.naturalHeight]=dim;this.onload?.()}else{this.onerror?.()}},1);}
 get src(){return this._src;}
 removeAttribute(k){if(k==='src'){if(this.timer!==null){clearTimeout(this.timer);this.timer=null;outstanding--;}this.complete=true;this.naturalWidth=0;this.naturalHeight=0;this._src='';}}
}
const ctx=vm.createContext({Image:MockImage,setTimeout,clearTimeout,console});
vm.runInContext("const levels=[['N1','alex',['alien','mower','drone']],['N2','coline',['vacuum','toaster','fridge']],['N3','alex',['zombie','scooter','vr']],['N4','coline',['hacker','printer','toilet']],['N5','alex',['lord']]];const levelLayouts=levels.slice(0,4).map(l=>({enemyOrder:[...l[2],l[2][0]]}));let currentLevelIndex=0,mode='menu';",ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../../assets.js'),'utf8'),ctx);
const run=s=>vm.runInContext(s,ctx);const api=ctx.MOKKA_ASSETS;
(async()=>{
 assert.equal(api.stats().cached,0);assert.equal(run('spriteSheets.size'),105);assert.equal(run("spriteSheets.get('lord/death').frameCount"),4);assert.equal(run("spriteSheets.get('alex/run').framesPerSecond"),12);assert.equal(run('backgrounds.length'),5);
 assert.equal(requests.length,0); console.log('PASS metadata synchronous, zero eager images, 105 sheets');
 const expected=[['alien','mower','drone'],['vacuum','toaster','fridge'],['zombie','scooter','vr'],['hacker','printer','toilet'],['lord']];
 for(let i=0;i<5;i++){
  const result=await api.prepareLevel(i);const stats=api.stats();const layers=api.getLevelLayers(i);
  assert.equal(result.errors.length,0,JSON.stringify(result));assert.equal(result.cancelled,0);assert.equal(result.stale,false);assert.equal(stats.dimensionsMismatched.length,0);
  assert.equal(layers.length,i===4?0:5);
  for(const l of layers){assert.equal(l.image.naturalWidth,l.width);assert.equal(l.image.naturalHeight,l.height)}
  if(i<4)assert.equal(layers.filter(l=>l.foreground).length,1);
  const loaded=stats.paths.map(x=>x.path);
  for(const id of expected[i])assert(loaded.some(p=>p.startsWith('assets/sprites/'+id+'/')));
  for(const id of expected.flat().filter(id=>!expected[i].includes(id)))assert(!loaded.some(p=>p.startsWith('assets/sprites/'+id+'/')));
  assert(!loaded.some(p=>p.startsWith('assets/sprites/moka/')||(p.includes('/props/')&&!['assets/levels/1/props/craft/02-ufo-scout.webp','assets/levels/3/props/domotics/router-v01.webp'].includes(p))||p.includes('/terrain/')));
  console.log('PASS level '+(i+1)+': '+result.ready+' images, '+(stats.decodedRGBABytes/1048576).toFixed(2)+' MiB RGBA estimated, dimensions and scene filtering correct');
 }
 const draw=run(`(()=>{currentLevelIndex=4;mode='battle';const calls=[];const c={save(){},restore(){},translate(...v){calls.push(['translate',...v])},scale(...v){calls.push(['scale',...v])},drawImage(img,...v){calls.push(['draw',...v])}};const ok=drawSpriteFrame(c,'lord','death',999,650,66,190,245,-1);const e=MOKKA_ASSETS.getBossEffect('royal-paw');const f=MOKKA_ASSETS.getAnimationFrame(e,999,false);return {ok,calls,fw:spriteSheets.get('lord/death').frameWidth,n:spriteSheets.get('lord/death').frameCount,ef:f.frameIndex,en:e.frames,smoothing:c.imageSmoothingEnabled}})()`);
 assert(draw.ok);assert.equal(draw.calls[1][1],-1);assert.equal(draw.calls[2][1],draw.fw*(draw.n-1));assert.equal(draw.ef,draw.en-1);assert.equal(draw.smoothing,false);
 console.log('PASS death clamp, mirror, nearest-neighbor and generic effect frame');
 const first=api.prepareLevel(0),second=api.prepareLevel(1);const a=await first,b=await second;
 assert(a.stale);assert(a.cancelled>0);assert.equal(b.errors.length,0);assert.equal(api.stats().scope,'level:1');assert(!api.stats().paths.some(x=>x.path.startsWith('assets/sprites/alien/')));
 console.log('PASS race, cancellation and release old scene');
 run("mode='play';currentLevelIndex=2;MOKKA_ASSETS.syncEngineLevel()");
 assert.equal((await api.prepareLevel(2)).errors.length,0);
 assert.equal(api.stats().scope,'level:2');
 console.log('PASS automatic compatibility with unchanged game.js');
 const m=api.metadata('assets/levels/1/background/countryside-v02.png');assert(m.path.endsWith('.webp'));assert.equal((await api.preloadImage('https://example.com/image.png')).status,'error');
 assert.equal((await api.preloadImage('assets/test-missing.png')).status,'error');assert.equal((await api.retryImage('assets/test-missing.png')).status,'error');
 run("mode='menu'");await api.releaseLevel();assert.equal(api.stats().cached,0);
 await assert.rejects(api.prepareLevel(5),{name:'RangeError'});
 console.log('PASS alias, invalid URL/index, missing image and retry, cache release');
 const menu=await api.prepareMenu();assert.equal(menu.errors.length,1);assert.equal(menu.errors[0].path,'assets/cover.jpg');assert.equal(menu.ready,5);
 const cine=await api.prepareCinematic('dedication');assert.equal(cine.ready,1);assert.equal(cine.errors.length,0);
 assert(maxOutstanding<=6,'max '+maxOutstanding);assert(requests.every(p=>p.startsWith('assets/')));
 console.log('PASS UI/cinematic scopes, original cover expected absent from optimized pack, concurrency <=6, local paths only');
 console.log('PASS unique image catalogue:',Object.keys(actual).length,'local verified headers; browser Image simulated, no gameplay test');
})().catch(err=>{console.error(err);process.exitCode=1;});
