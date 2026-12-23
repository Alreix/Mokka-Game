const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL,fileURLToPath}=require('node:url');
const root=path.resolve(process.argv[2]||'.');
class El {constructor(tag){this.tag=tag;this.children=[];this.ownerDocument=doc;this.classList={add(){},remove(){}};this.events={};} append(...els){for(const e of els){e.parent=this;this.children.push(e)}} setAttribute(){} removeAttribute(k){delete this[k]} addEventListener(k,f){this.events[k]=f} remove(){this.parent.children=this.parent.children.filter(e=>e!==this)} play(){this.paused=false;this.events.playing?.();return Promise.resolve()} pause(){this.paused=true} load(){} }
const doc={currentScript:{src:pathToFileURL(path.join(root,'cutscenes.js')).href},createElement:t=>new El(t)};
const listeners=new Map(),timers=new Set();let id=0;
const realm=vm.createContext({document:doc,URL,window:{addEventListener:(k,f)=>listeners.set(k,f),removeEventListener:k=>listeners.delete(k)},HTMLButtonElement:El,setTimeout:()=>{timers.add(++id);return id},clearTimeout:i=>timers.delete(i),console});
vm.runInContext(fs.readFileSync(path.join(root,'cutscenes.js'),'utf8'),realm);
for(const [kind,name] of [['intro','01-Prologue'],['outro','02-Epilogue'],['post','03-Transmission']]){
 const host=new El('host');let finished=0,oldAudio=0;
 const h=realm.MOKKA_CUTSCENES.mountVideo(host,kind,()=>finished++,{start:()=>oldAudio++});
 const [v,bar]=host.children;assert.equal(v.tag,'video');assert.equal(path.basename(fileURLToPath(v.src)),`Mokka-${name}-V10.mp4`);assert(fs.existsSync(fileURLToPath(v.src)));assert.equal(oldAudio,0);
 bar.children[1].events.click();assert(v.paused);bar.children[1].events.click();assert(!v.paused);
 if(kind==='post')bar.children[2].events.click();else v.events.ended();assert.equal(finished,1);assert.equal(host.children.length,0);assert.equal(timers.size,0);assert.equal(listeners.size,0);h.cleanup();assert.equal(finished,1);
}
console.log('PASS three local MP4 routes, pause/resume, end/skip, cleanup and no legacy music');
