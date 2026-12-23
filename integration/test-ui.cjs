/* node integration/test-ui.cjs . [baseline-root]
   Actual ui.js with deterministic DOM, keyboard, animation and timer mocks.
   No browser layout/rendering or media playback is claimed. */
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.resolve(process.argv[2] || '.');
const source = fs.readFileSync(path.join(root, 'ui.js'), 'utf8');
class Element {
  constructor(tag = 'div') {
    this.tag = tag; this.children = []; this.style = {}; this.attributes = {};
    this.className = ''; this.disabled = false; this.textContent = ''; this.clientHeight = 540;
    this.classList = {
      contains: key => this.className.split(/\s+/).includes(key),
      add: key => { if (!this.classList.contains(key)) this.className += ' ' + key; },
      remove: key => { this.className = this.className.split(/\s+/).filter(c => c !== key).join(' '); },
      toggle: (key, force) => force ? this.classList.add(key) : this.classList.remove(key),
    };
  }
  get lastChild() { return this.children.at(-1); }
  append(...children) { for (const child of children) { child.parent = this; this.children.push(child); } }
  replaceChildren(...children) { this.children.forEach(c => c.parent = null); this.children = []; this.append(...children); }
  insertBefore(child, ref) { child.parent = this; const i = this.children.indexOf(ref); if (i < 0) this.children.push(child); else this.children.splice(i, 0, child); }
  remove() { if (this.parent) this.parent.children = this.parent.children.filter(c => c !== this); this.parent = null; }
  setAttribute(k,v) { this.attributes[k] = v; }
  addEventListener(type, cb) { this[type] = cb; }
  getBoundingClientRect() { return { height: 900 }; }
}
const overlay = new Element('section'), document = { body: new Element('body'), documentElement: new Element('html'), createElement: tag => new Element(tag) };
const saved = new Map(), events = [], calls = [], timers = new Map(), frames = new Map(), listeners = new Map();
let now = 0, nextId = 0, reduced = true;
const window = {
  matchMedia: () => ({ matches: reduced }),
  setTimeout: (cb, delay) => { const id = ++nextId; timers.set(id, { cb, at: now+delay }); return id; },
  clearTimeout: id => timers.delete(id),
  requestAnimationFrame: cb => { const id = ++nextId; frames.set(id, cb); return id; },
  cancelAnimationFrame: id => frames.delete(id),
  addEventListener: (k, cb) => { if (!listeners.has(k)) listeners.set(k,new Set()); listeners.get(k).add(cb); },
  removeEventListener: (k, cb) => listeners.get(k)?.delete(cb),
};
const advance = ms => {
  const end = now + ms;
  for (;;) {
    const next = [...timers].filter(([,t]) => t.at <= end).sort((a,b) => a[1].at-b[1].at)[0];
    if (!next) break;
    const [id,t] = next; timers.delete(id); now = t.at; t.cb();
  }
  now = end;
};
const frame = ms => { now += ms; const current = [...frames.values()]; frames.clear(); current.forEach(cb => cb(now)); };
const stub = name => (...args) => { calls.push([name,...args]); };
const realm = vm.createContext({
  overlay, document, window, performance: { now: () => now },
  localStorage: { getItem: k => saved.get(k) ?? null, setItem: (k,v) => saved.set(k,v) },
  levels: Array.from({length:5}, (_,i) => ['Niveau '+(i+1), i%2 ? 'coline' : 'alex', null, 'Objectif '+i]),
  mode: 'menu', currentLevelIndex: 0, gameTime: 2, notice: '', noticeUntil: 0,
  heldKeys: new Set(), pressedKeys: new Set(),
  invalidateSceneRequest: stub('invalidate'), clearFeedback: stub('clearFeedback'),
  prepareScene: stub('prepare'), playMusic: stub('music'), stopMusic: stub('stopMusic'),
  requestLevelStart: stub('start'), respawnAfterDefeat: stub('respawn'),
  suspendAudio: stub('suspend'), resumeAudio: stub('resume'),
  emitGameEvent: (...args) => events.push(args),
  MOKKA_AUDIO: {setScene: stub('scene')},
});
const run = js => vm.runInContext(js,realm);
run(source);
const all = (filter, element = overlay) => [...(filter(element)?[element]:[]), ...element.children.flatMap(e => all(filter,e))];
const button = label => { const b=all(e => e.tag==='button' && e.textContent===label)[0]; assert(b,label); return b; };
const click = label => { const b=button(label); assert(!b.disabled); b.click({}); };
const hasClass = name => overlay.classList.contains(name);
const pass = label => console.log('PASS '+label);
run('menu()');
assert(hasClass('main-menu'));
assert.equal(all(e=>e.tag==='img')[0].src,'assets/cover.jpg');
assert.equal(button('Continuer').disabled,true);
assert.deepEqual(all(e=>e.tag==='button').map(b=>b.textContent),['Nouvelle partie','Continuer','Tester le dernier niveau']);
assert(all(e=>e.tag==='button').every(b=>b.type==='button'));
saved.set('moka-level','3'); run('menu()'); assert(!button('Continuer').disabled);
click('Continuer'); assert(hasClass('message-screen--level-intro')); assert.equal(run('mode'),'transition'); assert.equal(run('currentLevelIndex'),3);
click('C’est parti !'); assert(calls.some(c=>c[0]==='start'&&c[1]===3));
pass('menu, unchanged original cover, valid disabled state, saved-level callback, explicit button type');
for(let i=0;i<5;i++){
  run('showLevelIntro('+i+')'); assert(hasClass('message-screen--level-intro'));
  if(i===4) assert(all(e=>e.tag==='p')[0].textContent.includes('Alex et Coline, à vous de jouer !'));
  assert.equal(saved.get('moka-level'),String(i)); assert.equal(run('mode'),'transition');
  assert.equal(all(e=>e.tag==='p')[0].textContent.includes('Élimine tous les ennemis pour ouvrir le portail de sortie.'), i < 4);
  assert.equal(all(e=>e.tag==='p')[0].textContent.includes('F : appuie plusieurs fois pour tirer. Les tirs sont horizontaux : saute pour atteindre les ennemis en hauteur.'), i === 0);
}
run("showMessageScreen('Chargement…','Préparation du niveau.',[['Menu',menu]],'loading')");
assert(hasClass('message-screen--loading'));assert.equal(all(e=>e.tag==='p')[0].attributes.role,'status');
run("showMessageScreen('Pause','La conquête du monde peut attendre.',[['Reprendre',()=>{mode='play'}]],'pause')");
assert(hasClass('message-screen--pause'));click('Reprendre');assert.equal(run('mode'),'play');
run("mode='defeat-animation';showPlatformGameOver()");assert(hasClass('message-screen--defeat'));click('Réessayer');assert(calls.some(c=>c[0]==='respawn'));
run('showVictoryScreen()');assert(hasClass('message-screen--victory'));assert.deepEqual(calls.at(-1),['prepare','prepareMenu']);
click('Rejouer le combat');assert.deepEqual(calls.at(-1),['start',4]);
pass('5 intro screens, loading status, pause/defeat/victory unchanged callbacks and preloading');
const narrative = name => JSON.parse(run('JSON.stringify('+name+')'));
if(process.argv[3]){
 const before=fs.readFileSync(path.join(path.resolve(process.argv[3]),'ui.js'),'utf8');
 for(const name of ['openingNarrative','epilogueNarrative','dedicationText','transmissionText']){
   const match=before.match(new RegExp('const '+name+' = (\\[[\\s\\S]*?\\n\\]);'));
   assert(match,name); assert.deepEqual(narrative(name),JSON.parse(JSON.stringify(vm.runInNewContext(match[1]))));
 }
 pass('opening, epilogue, dedication and transmission exact original copy');
}
run('showStory()');assert(hasClass('story-screen'));assert.equal(frames.size,0);
assert.equal(all(e=>e.classList.contains('cinematic-text'))[0].textContent,narrative('openingNarrative')[0][1]);
click('Pause'); assert(button('Continuer').disabled); assert(hasClass('cinematic-paused'));
click('Reprendre');assert(!button('Continuer').disabled);
click('Continuer');assert.equal(all(e=>e.classList.contains('cinematic-text'))[0].textContent,narrative('openingNarrative')[1][1]);
click('Passer l’introduction');assert(hasClass('message-screen--level-intro'));assert(!document.body.classList.contains('cinematic-active'));
assert.equal([...listeners.values()].reduce((s,a)=>s+a.size,0),0);
pass('reduced motion story, manual paragraphs, freeze/resume, skip and listener cleanup');
run('showEndingCinematic()');
for(const _ of narrative('epilogueNarrative')) click('Continuer');
assert(hasClass('cinematic-dedication'));
assert.deepEqual(all(e=>e.tag==='p').map(e=>e.textContent),narrative('dedicationText'));
advance(14000);click('Pause');advance(100000);assert(hasClass('cinematic-dedication'));assert.equal(timers.size,0);
click('Reprendre');advance(1000);assert(all(e=>e.classList.contains('cinematic-fade-out')).length===1);
advance(2000);assert(hasClass('cinematic-transmission'));advance(2000);
advance(4*850+1800);
assert.deepEqual(all(e=>e.tag==='p').map(e=>e.textContent),narrative('transmissionText'));
assert.equal(all(e=>e.classList.contains('cinematic-cursor')).length,1);
advance(5500);assert(hasClass('message-screen--victory'));assert.equal(timers.size,0);assert.equal(frames.size,0);
pass('full ending: dedication unchanged; 15s fade, 17s transmission, pause freezes deadlines; all original lines then victory');
reduced=false;run('showStory()');assert.equal(frames.size,1);
const crawl=all(e=>e.classList.contains('cinematic-crawl'))[0];
frame(16);frame(100);assert(crawl.style.transform.includes('536.2'));
const keyDown=[...listeners.get('keydown')][0];keyDown({key:'ArrowDown',preventDefault(){}});
frame(100);assert(crawl.style.transform.includes('524.8'));
click('Pause');assert.equal(frames.size,0);click('Reprendre');assert.equal(frames.size,1);
click('Passer l’introduction'); assert.equal(frames.size,0);assert.equal(timers.size,0);
pass('regular cinematic scroll speed 38px/s, accelerated ×3, pause/resume and cancellation');
const css=fs.readFileSync(path.join(root,'style.css'),'utf8');
const refs=[...css.matchAll(/url\(["']?([^)"']+)["']?\)/g)].map(m=>m[1]);
assert.equal(refs.length,7);
for(const ref of refs) { assert(ref.startsWith('assets/ui/'));assert(fs.existsSync(path.join(root,ref)),ref); }
assert(/aspect-ratio:\s*16\s*\/\s*9/.test(css));
assert(/prefers-reduced-motion/.test(css));assert(/focus-visible/.test(css));
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
assert(/<canvas id="game" width="960" height="540"/.test(html));
assert(!/<script[^>]+type="module"/.test(html));assert(/src="game.js"/.test(html));
pass('7 CSS textures exist locally, 960×540 logical canvas, classic scripts, focus and reduced-motion styles');
// Integration: the module is asynchronous and each screen owns one active session.
let film;
const filmCalls=[];
realm.MOKKA_CUTSCENES={
 preload:kind=>{filmCalls.push('preload:'+kind);return Promise.resolve(true)},
 mount:(_overlay,kind,finish,controls)=>{
   film={kind,finish,controls,cleaned:0};filmCalls.push(kind);
   controls.start();
   const current=film;
   return {cleanup(){current.cleaned++}};
 }
};
reduced=true;run('showStory()');
assert.equal(film.kind,'intro');assert.equal(run('mode'),'menu');
assert.deepEqual(calls.at(-1),['music','cutscene-intro']);
const firstFilm=film;film.controls.pause();film.controls.resume();film.controls.cue('ui.dialogue');
assert.deepEqual(events.at(-1),['cutscene.ui.dialogue']);
firstFilm.finish();assert(hasClass('story-screen'));assert.equal(firstFilm.cleaned,1);
for(const _ of narrative('openingNarrative'))click('Continuer');
assert(hasClass('message-screen--level-intro'));
firstFilm.finish();assert.equal(firstFilm.cleaned,1);
run('showEndingCinematic()');assert.equal(film.kind,'outro');
film.finish();assert(hasClass('ending-screen'));
for(const _ of narrative('epilogueNarrative'))click('Continuer');
assert.equal(film.kind,'post');assert(!hasClass('cinematic-dedication'));
film.finish();assert(hasClass('cinematic-dedication'));
advance(17000);assert(hasClass('message-screen--victory'));assert.equal(timers.size,0);
assert(!document.body.classList.contains('cinematic-active'));
assert.deepEqual(filmCalls.filter(k=>!k.startsWith('preload:')),['intro','outro','post']);
run('showEndingCinematic()');const interruptedFilm=film;run('menu()');
assert.equal(interruptedFilm.cleaned,1);interruptedFilm.finish();assert(hasClass('main-menu'));
reduced=false;run('showEndingCinematic()');film.finish();
const endingCrawl=all(e=>e.classList.contains('cinematic-crawl'))[0];
frame(16);frame(100);assert(endingCrawl.style.transform.includes('535.4'));
click('Passer le générique');assert.equal(film.kind,'post');
film.finish();assert(hasClass('cinematic-dedication'));
click('Passer le message');assert(hasClass('message-screen--victory'));
pass('animated intro/outro/post ordering, audio routing, stale callbacks, cancellation, 46px/s epilogue, original fallback');
