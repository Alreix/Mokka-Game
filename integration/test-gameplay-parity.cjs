/* Optional regression comparison against the original dev checkout.
   node integration/test-gameplay-parity.cjs . /path/to/clean/dev */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
if(!process.argv[3])throw Error('Provide the path to the original dev checkout.');
const root=path.resolve(process.argv[2]||'.'),baseline=path.resolve(process.argv[3]);
function make(dir){
  const element=()=>({style:{},append(){},replaceChildren(){},addEventListener(){},getContext(){return {}}});
  class Image{constructor(){this.complete=false}set src(v){this._src=v} get src(){return this._src}removeAttribute(){}}
  const realm=vm.createContext({Image,document:{querySelector:element,createElement:element},window:{addEventListener(){}},localStorage:{getItem(){return null},setItem(){}},requestAnimationFrame(){},setTimeout(){return 1},clearTimeout(){},console});
  const run=code=>vm.runInContext(code,realm);run('Math.random=()=>.4');
  for(const name of ['config.js','assets.js','audio.js','ui.js','entities.js','combat.js','enemy-ai.js','renderer.js','input.js','game.js']){
    const code=name==='audio.js'?'function playMusic(){} function stopMusic(){} function playSound(){} function suspendAudio(){} function resumeAudio(){}':name==='assets.js'?fs.readFileSync(path.join(root,name),'utf8'):fs.readFileSync(path.join(dir,name),'utf8');run(code);
  }
  return run;
}
const old=make(baseline),updated=make(root);
const snapshot=`JSON.stringify({currentLevelIndex,activePlayer,partner,enemies,heartPickups,platforms,projectiles:projectiles.map(({sourceId,...p})=>p),particles:particles.map(({visualEffect,visualSource,...p})=>p),checkpoint,mode,bossPhase,bossShieldActive,battleState,levelElapsed,worldWidth,cameraOffset})`;
function test(code,label){old(code);updated(code);assert.deepEqual(JSON.parse(updated(snapshot)),JSON.parse(old(snapshot)),label);console.log('PASS '+label)}
for(let i=0;i<4;i++){
 test(`startLevel(${i})`,'initial layout '+(i+1));
 test(`heldKeys.add('d'); for(let n=0;n<40;n++){if(n===1)pressedKeys.add(' ');if(n===9)pressedKeys.add(' ');if(n===20)pressedKeys.add('f');if(n===32)pressedKeys.add('g');updateGame(.016);pressedKeys.clear()} heldKeys.clear();`,'movement/jumps/shots/melee '+(i+1));
 test('activateSpecialPower()','power '+(i+1));
 test('damageEnemy(enemies[0],99); damagePlayer(activePlayer,.5);','damage and health drop '+(i+1));
}
test('startLevel(4)','boss initial state');
for(const action of [0,1,1,3,2,0]){
 test(`battleState.actionIndex=${action};performBattleAction();for(let i=0;i<300&&battleState.resolving&&mode==='battle';i++)updateGame(.016)`,'boss action '+action);
}
