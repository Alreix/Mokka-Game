/* Deterministic test of the actual V5 renderer and playback lifecycle.
   node integration/test-cutscenes.cjs . */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {pathToFileURL,fileURLToPath}=require('node:url');
const root=path.resolve(process.argv[2]||'.');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'integration/cutscene-image-manifest.json')));
const dims=new Map(manifest.files.map(e=>[pathToFileURL(path.join(root,e.path)).href,[e.width,e.height]]));
const callbacks=new Map(), listeners=new Map(), timers=new Map();let id=0,now=0,draws=0,missing=false;
class Img{
 set src(value){this._src=value;const size=dims.get(value);assert(size,value);assert(fs.existsSync(fileURLToPath(value)));if(missing){this.onerror();return;}[this.naturalWidth,this.naturalHeight]=size;this.onload();}
}
const gradient={addColorStop(){}};
const ctx=new Proxy({measureText:s=>({width:String(s).length*8}),createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,
 drawImage(img,...args){assert(img.naturalWidth);assert(args.every(Number.isFinite));draws++;}},
 {get(t,k){return k in t?t[k]:(()=>{})},set(t,k,v){t[k]=v;return true}});
class El{
 constructor(tag){this.tag=tag;this.children=[];this.classList={add(){},remove(){}};this.ownerDocument=doc;}
 append(...els){els.forEach(e=>{e.parent=this;this.children.push(e)})}
 setAttribute(){} getContext(){return ctx}
 addEventListener(k,f){this[k]=f} remove(){if(this.parent)this.parent.children=this.parent.children.filter(e=>e!==this)}
}
const doc={currentScript:{src:pathToFileURL(path.join(root,'cutscenes.js')).href},createElement:t=>new El(t)};
const window={addEventListener(k,f){if(!listeners.has(k))listeners.set(k,new Set());listeners.get(k).add(f)},removeEventListener(k,f){listeners.get(k)?.delete(f)}};
const boot=()=>{
 const realm=vm.createContext({document:doc,window,Image:Img,URL,HTMLButtonElement:El,matchMedia:()=>({matches:false}),console,
 performance:{now:()=>now},requestAnimationFrame:f=>{callbacks.set(++id,f);return id},cancelAnimationFrame:i=>callbacks.delete(i),
 setTimeout:(f,ms)=>{timers.set(++id,f);return id},clearTimeout:i=>timers.delete(i)});
 vm.runInContext(fs.readFileSync(path.join(root,'cutscenes.js'),'utf8'),realm);return realm.MOKKA_CUTSCENES;
};
const flush=async()=>{for(let i=0;i<8;i++)await Promise.resolve()};
const tick=(ms=100)=>{now+=ms;const q=[...callbacks.values()];callbacks.clear();q.forEach(f=>f(now))};
(async()=>{
 const cine=boot();
 for(const [kind,duration] of [['intro',60],['outro',60],['post',14]]){
  assert.equal(cine.durationFor(kind),duration);assert(await cine.preload(kind));
  for(let t=0;t<duration;t+=.25)cine.paint(ctx,kind,t);
  assert(draws>0);
  const host=new El('section');let started=0,finished=0,paused=0,resumed=0;const cues=[];
  const h=cine.mount(host,kind,()=>finished++,{start:()=>started++,pause:()=>paused++,resume:()=>resumed++,cue:e=>cues.push(e)});
  await flush();assert.equal(started,1);
  const pause=host.children[1].children[1];tick();pause.click();assert.equal(paused,1);assert.equal(callbacks.size,0);
  tick();pause.click();assert.equal(resumed,1);
  for(let t=0;t<duration*10+4;t++)tick();
  assert.equal(finished,1);assert.deepEqual(cues,Array.from(cine.cues[kind],x=>x[1]));assert.equal(host.children.length,0);
  h.cleanup();assert.equal(callbacks.size,0);assert.equal(timers.size,0);
  console.log('PASS',kind,duration+'s: images, frames, full timeline, cues, pause/resume and cleanup');
 }
 // Real elapsed time, not the number of frames, controls all three films.
 for(const [kind,duration] of [['intro',60],['outro',60],['post',14]]){
  const host=new El('section');let ends=0;const times=[],effects=[];
  cine.mount(host,kind,()=>ends++,{sync:t=>times.push(t),cue:e=>effects.push(e)});await flush();
  tick(8460);assert(Math.abs(times.at(-1)-8.46)<.00001);assert.equal(effects.length,0);
  const pause=host.children[1].children[1];pause.click();tick(5000);pause.click();tick(200);
  assert(Math.abs(times.at(-1)-8.66)<.00001);
  tick(Math.ceil((duration-8.66)*1000)+1);assert.equal(ends,1);assert.equal(callbacks.size,0);
  console.log('PASS',kind,'real-time stalls, pause exclusion and no stale cue burst');
 }
 const host=new El('section');let ends=0;cine.mount(host,'intro',()=>ends++);await flush();
 host.children[1].children[2].click();assert.equal(ends,1);assert.equal(callbacks.size,0);
 missing=true;const bad=boot();bad.mount(new El('section'),'post',()=>ends++);await flush();assert.equal(ends,2);
 assert.equal(timers.size,0);console.log('PASS skip and missing asset: safe continuation');
})().catch(e=>{console.error(e);process.exitCode=1});
