/* Offline pixel-art sequences; independent of combat, saves and level state. */
(() => {
  'use strict';
  const W=960,H=540, DURATION=60, POST=14;
  const root=new URL('assets/cutscenes/',document.currentScript.src);
  const frames={sky:1,mountains:1,hills:1,villa:1,saucer:1,olive:1,throne:1,stars:1,city:1,
    'alex-idle':4,'alex-run':6,'coline-idle':4,'coline-run':6,
    'lord-idle':4,'lord-death':4,ai:2,cat:4,'cat-run':4,mower:2,toast:2,vacuum:2,zombie:2,'cat-acting':6,civilian:1,'mower-off':1,'toast-off':1,'vacuum-off':1};
  // Start times for shots and each subtitle; there is room to read before each cut.
  const shots={
    intro:[
      [0,'PROLOGUE · LE JOUR OÙ TOUT A BASCULÉ',[[.5,'Et si un extraterrestre dormait sur votre canapé ?']]],
      [5,'LA RÉPONSE ÉTAIT SUR LE CANAPÉ',[[5.6,'Alex et Coline pensaient avoir adopté un chat.'],[9.5,'Moka était un roi extraterrestre qui avait perdu son empire.']]],
      [15,'LES FAIBLESSES DE L’HUMANITÉ',[[15.7,'Pour reprendre le pouvoir, Moka décide de conquérir la Terre.'],[19.3,'Son arme ? Les appareils connectés dont on se sert tous les jours.']]],
      [23,'MIAOUGPT',[[23.5,'Moka crée MiaouGPT, une IA qui lui permet de commander les machines.'],[28.0,'Son nouveau monde : des croquettes à volonté et plus une porte fermée.']]],
      [32,'24 DÉCEMBRE · INCIDENT DIPLOMATIQUE',[[32.3,'Le 24 décembre, Moka aperçoit le fond de sa gamelle.'],[35.3,'MiaouGPT : Trois croquettes. Je note « famine » ?'],[38.5,'MiaouGPT : Opération PATTE NOIRE lancée.']]],
      [41,'LA RÉVOLTE DES APPAREILS',[[41.6,'Les appareils se révoltent. Le Wi-Fi transforme les gens en zombies.'],[46.0,'Coline : Alex ? Le grille-pain vient de déclarer la guerre.']]],
      [50,'ALEX ET COLINE',[[50.5,'Alex : On arrête MiaouGPT et on rentre pour Noël ?'],[54.2,'Coline : Prends ton manteau.'],[56.4,'QUE LA FORCE DE LA CROQUETTE SOIT AVEC EUX.']]],
    ],
    outro:[
      [0,'ÉPILOGUE · UNE PAIX TOUTE RELATIVE',[[.55,'Alex : On a vraiment battu Moka ?'],[3.3,'Coline : Il boude. Donc oui.']]],
      [6,'FIN DU RÉSEAU MIAOUGPT',[[6.55,'Alex : Tant que MiaouGPT tourne, les machines lui obéissent.'],[9.1,'MiaouGPT : Vous avez essayé de me redé…'],[11.15,'Coline : Oui.']]],
      [13,'LA CIVILISATION HUMAINE ÉTAIT SAUVÉE',[[13.5,'Sans les ordres de MiaouGPT, les machines s’arrêtent.'],[17.0,'Un ancien zombie : Ah. J’ai raté deux notifications.']]],
      [21,'COMMUNIQUÉ OFFICIEL DE LORD MOKA',[[21.5,'Lord Moka : L’invasion a été un immense succès.'],[25.0,'Lord Moka : Si j’arrête, c’est uniquement parce qu’il n’y a plus de pâté.']]],
      [29,'TRAITÉ DE LA GAMELLE PLEINE',[[29.4,'Alex : Tu gardes ton canapé et tes croquettes. Tu laisses la Terre tranquille.'],[34.1,'Coline : Il a rajouté le droit de nous réveiller à trois heures.']]],
      [39,'DE RETOUR POUR NOËL',[[40.0,'Coline : On est rentrés à temps pour Noël.'],[44.0,'Alex : Et lui, à temps pour sa gamelle.']]],
      [48,'SOUS LES LUMIÈRES DU SAPIN',[[49.7,'Alex : On s’assoit où, du coup ?'],[53.0,'Coline : Par terre. On vient de signer.'],[56.2,'Après tout, conquérir l’univers pouvait bien attendre demain.']]],
    ],
  };
  const stills={intro:['hills','sky','mountains','olive','villa','alex-idle','coline-idle','cat','cat-acting','ai','saucer','stars','city','mower','toast','vacuum','zombie','alex-run','coline-run','lord-idle','throne'],
    outro:['throne','lord-death','lord-idle','alex-idle','coline-idle','ai','hills','sky','mountains','olive','villa','cat','cat-run','alex-run','coline-run','city','zombie','civilian','cat-acting','mower','toast','vacuum','mower-off','toast-off','vacuum-off'],
    post:['cat-acting','stars','sky','mountains']};
  const cues={
    intro:[[15.9,'ui.dialogue'],[23.1,'boss.notification-rain'],[33.0,'boss.orbital-bowl'],[38.5,'world.portal-charge'],[42.45,'enemies.toaster.windup'],[43.7,'enemies.toaster.attack'],[45.1,'enemies.mower.windup']],
    outro:[[9.17,'ui.dialogue'],[9.54,'ui.dialogue'],[11.0,'boss.shield-break'],[14.15,'enemies.toaster.hurt'],[18.55,'ui.dialogue'],[21.5,'boss.notification-rain'],[35.0,'world.checkpoint'],[39.1,'world.level-complete'],[50.7,'boss.orbital-bowl']],
    post:[[1.1,'ui.dialogue'],[3.1,'ui.dialogue'],[5.1,'ui.dialogue'],[7.7,'ui.dialogue'],[11.4,'ui.dialogue']],
  };
  const tracks={intro:{name:'Five Armies',file:'five-armies.ogg'},outro:{name:'Heroic Age',file:'heroic-age.ogg'}};
  const transmission=[
    [1.1,'TRANSMISSION INTERGALACTIQUE INTERCEPTÉE'],
    [3.1,'EXPÉDITEUR : LORD MOKA'],
    [5.1,'STATUT : INVASION REPORTÉE'],
    [7.7,'MOTIF : SIESTE'],
    [11.4,'Fin de transmission...'],
  ];
  const durationFor=kind=>kind==='post'?POST:DURATION;
  const images={};
  function preload(kind) {
    return Promise.all(stills[kind].map(k=>{
      if (images[k]) return images[k].ready;
      const i=new Image();
      const ready=new Promise(resolve=>{
        i.onload=()=>resolve(true); i.onerror=()=>resolve(false);
      });
      images[k]={i,ready}; i.src=new URL(k+'.webp',root).href;
      return ready;
    })).then(results=>results.every(Boolean));
  }
  const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
  const ease=n=>{n=clamp(n);return n*n*(3-2*n);};
  function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
  function pic(c,k,x,y,w,h) {
    const i=images[k]?.i;if(i?.naturalWidth)c.drawImage(i,Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  }
  function actor(c,k,x,floor,height,t,{flip=false,fps=5,n=null,shadow=true}={}) {
    const i=images[k]?.i;if(!i?.naturalWidth)return;
    const count=frames[k], sw=i.naturalWidth/count, sh=i.naturalHeight, w=sw/sh*height;
    if(shadow) {c.beginPath();c.ellipse(x,floor+2,w*.42,Math.max(3,height*.043),0,0,Math.PI*2);c.fillStyle='#10081888';c.fill();}
    const frame=n===null?Math.floor(t*fps)%count:n;
    c.save();c.translate(Math.round(x),Math.round(floor)); if(flip)c.scale(-1,1);
    c.drawImage(i,frame*sw,0,sw,sh,-Math.round(w/2),-Math.round(height),Math.round(w),Math.round(height));c.restore();
  }
  function label(c,txt,x,y,size,color='#fff1db',align='left',mono=false) {
    c.font='700 '+size+'px '+(mono?'monospace':'system-ui, sans-serif');
    c.textAlign=align;c.fillStyle='#0c0819';c.fillText(txt,x+2,y+2,880);
    c.fillStyle=color;c.fillText(txt,x,y,880);
  }
  function tint(c,color){rect(c,0,0,W,H,color);}
  function dust(c,t,color,n=34){for(let j=0;j<n;j++){
    const x=(j*157.3+t*(5+j%6)*1.3)%W, y=(j*67.7+t*(3+j%3))%426+22;
    c.globalAlpha=.22+.48*Math.pow(Math.sin(j+t*1.1),2);rect(c,x,y,j%7===0?4:2,j%7===0?4:2,color);
  }c.globalAlpha=1;}
  function countryside(c,t,night=false){
    pic(c,'sky',0,0,W,370);
    pic(c,'mountains',-40-t*1.5,118,1080,338);
    pic(c,'hills',-62-t*3.6,220,1120,325);
    if(night)tint(c,'#291c67a0');
    rect(c,0,397,W,143,night?'#201a35':'#483243');
    for(let i=0;i<32;i++)rect(c,i*34,396+((i*7)%7),36,4,night?'#605166':'#b77f70');
    pic(c,'olive',775-t*2,192,185,215);
  }
  function bowl(c,x,y,s,full){
    const R=(a,b,w,h,col)=>rect(c,x+a*s,y+b*s,w*s,h*s,col);
    R(-9,0,18,4,'#1b1124');R(-10,-5,20,5,'#996dba');R(-9,-7,18,2,'#d7adf7');
    R(-8,-5,16,2,'#4e315d');R(-7,0,14,2,'#644487');
    if(full) for(let j=0;j<13;j++)R(-7+(j*5%15),-7+(j%3),2,2,j%2?'#eead63':'#b57443');
    else R(4,-5,2,1,'#da9a56');
  }
  function room(c,t,lit) {
    const g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,'#2b1d3b');g.addColorStop(1,lit?'#754151':'#382946');
    c.fillStyle=g;c.fillRect(0,0,W,H);
    rect(c,48,48,286,225,'#1c1128');rect(c,56,56,270,209,'#2f3156');
    c.save();c.beginPath();c.rect(59,59,264,202);c.clip();pic(c,'sky',57,57,270,201);pic(c,'mountains',18,103,330,170);if(lit)rect(c,56,56,270,208,'#211d67a8');c.restore();
    rect(c,186,56,6,209,'#20172e');rect(c,56,156,270,5,'#20172e');rect(c,44,264,296,11,'#aa6c79');
    rect(c,0,338,W,202,'#3b2538');rect(c,0,334,W,7,'#988072');
    for(let j=0;j<10;j++){rect(c,0,352+j*18,W,2,'#22182d');for(let i=0;i<5;i++)rect(c,((i*215+j*109)%990),351+j*18,3,17,'#271a2d');}
    for(let i=0;i<38;i++){const x=(i*127)%948,y=348+(i*57)%174;rect(c,x,y,9+i%15,1,'#bf857423');}
    rect(c,405,265,281,105,'#4b294f');rect(c,416,239,258,94,'#79495c');rect(c,416,239,258,7,'#b67377');
    rect(c,424,319,244,34,'#a2676d');rect(c,404,301,25,57,'#623957');rect(c,666,296,27,64,'#623957');
    for(let i=0;i<6;i++)for(let j=0;j<3;j++){
      const x=439+i*41+(j%2)*7,y=259+j*19;
      rect(c,x-4,y,9,2,'#674054');rect(c,x,y-4,2,9,'#694054');rect(c,x-2,y+2,3,2,'#a5636b');
    }
    rect(c,424,344,244,3,'#c98480');rect(c,436,320,3,24,'#73475c');rect(c,550,320,3,24,'#73475c');
    rect(c,389,357,316,10,'#311e35');rect(c,428,366,14,11,'#211526');rect(c,662,366,14,11,'#211526');
    if(lit){
      rect(c,780,266,16,61,'#61443e');rect(c,782,273,5,50,'#99624d');
      for(let j=0;j<8;j++){
        const w=22+j*20, y=121+j*21;
        for(let i=0;i<Math.floor(w/4);i++){
          const x=786-w/2+i*4,f=1-Math.abs(x-786)/(w*.5), k=(i*17+j*11)%7;
          rect(c,x,y+19-19*f+((i*3+j)%5),5,12+f*10+k,['#223838','#284644','#2f4d45','#305a49','#326153','#46765b','#326255'][k]);
          if(k%2===0)rect(c,x,y+25-18*f+((i*3+j)%5),5,2,'#83a37b35');
        }
      }
      rect(c,784,104,4,17,'#ffe3a1');rect(c,777,110,18,4,'#ffe3a1');rect(c,781,108,10,10,'#ffc875');
      light(c,786,111,62,'#ffc66d64');
      for(let j=0;j<22;j++){const y=145+j*6.4,span=18+j*5;
        const x=786+Math.sin(j*.58)*span*.45,col=['#fdc56c','#e7848f','#8cdfc4'][j%3];
        light(c,x+2,y+2,12,col+'51',.7+.3*Math.sin(t*2+j));
        rect(c,x,y,4,4,col);rect(c,x+1,y,2,2,'#ffecb7');}
      rect(c,740,304,24,24,'#ae5369');rect(c,750,304,4,24,'#ffd28c');
      rect(c,803,315,38,19,'#577288');rect(c,821,315,4,19,'#e5af83');
    }
    const a=c.createRadialGradient(790,180,0,790,180,430);
    a.addColorStop(0,lit?'#ffb6782c':'#ffc59013');a.addColorStop(1,'#18112d35');
    c.fillStyle=a;c.fillRect(0,0,W,H);
  }
  function monitor(c,x,y,w,h,title,sub,off,t){
    rect(c,x-7,y-7,w+14,h+14,'#5e4d7a');rect(c,x,y,w,h,'#101927');
    rect(c,x+3,y+3,w-6,h-6,off?'#101323':'#132d3d');rect(c,x+14,y+16,w-28,2,off?'#59617a':'#48dcc6');
    for(let i=0;i<24;i++)rect(c,x+7,y+24+i*7,w-14,1,'#090d1d99');
    label(c,title,x+w/2,y+h*.68,w<370?19:31,off?'#b8bdcb':'#a2ffe2','center',true);
    label(c,sub,x+w/2,y+h*.84,w<370?13:19,off?'#8f9ab6':'#73bdbf','center',true);
    rect(c,x+w-24,y+12,7,5,off?'#fa716e':(Math.floor(t*2)%2?'#25f2ba':'#0a746d'));
  }
  const at=(t,a,b)=>clamp((t-a)/(b-a));
  function light(c,x,y,r,color,strength=1){
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'#00000000');
    c.save();c.globalAlpha=strength;c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore();
  }
  function plate(c,x,y,s,k){
    const r=(a,b,w,h,col)=>rect(c,x+a*s,y+b*s,w*s,h*s,col);
    r(-28,3,56,4,'#291825');r(-30,-4,60,8,'#674272');r(-33,-9,66,8,'#a778a0');
    r(-30,-13,60,4,'#d7a4c4');r(-26,-15,52,2,'#f3c1cd');
    r(-25,-11,50,5,'#4e324f');r(-21,-7,42,3,'#745071');r(-27,1,55,2,'#865587');
    for(let i=0;i<k;i++){let dx=[-11,4,12][i%3]+(i>=3?1:0),dy=[-9,-6,-10,-11,-13,-13][i%6];
      r(dx,dy,4,3,'#aa6545');r(dx+1,dy-1,4,2,'#f4b770');r(dx+4,dy,2,2,'#ca8851');}
  }
  function catSleep(c,x,y,h,t,start=0){
    const q=t-start,n=q<.24?2:q<.55?3:q<.90?3:q%3.1<1.38?4:5;
    actor(c,'cat-acting',x,y,h,t,{n,shadow:false});
  }
  function city(c,t){
    pic(c,'stars',0,0,W,H);pic(c,'city',-15-t*.8,88,1030,374);tint(c,'#2e195158');
    rect(c,0,405,W,135,'#362739');rect(c,0,404,W,3,'#925775');
    for(let j=0;j<13;j++)rect(c,j*84,412+(j%3)*8,48,2,'#573a50');
  }
  function phone(c,x,y,glow){
    if(glow)light(c,x,y,62,'#5ee8ec65');
    rect(c,x-11,y-20,22,38,'#171423');rect(c,x-8,y-17,16,30,glow?'#5ea4b7':'#333451');
    rect(c,x-3,y+14,6,2,'#b3a5bb');
  }
  function consoleRoom(c,t){
    pic(c,'throne',0,0,W,H);tint(c,'#100d2aae');
    const off=t>=5, boot=t>=2;
    monitor(c,414,109,348,215,off?'HORS LIGNE':'MIAOUGPT',off?'RÉSEAU COUPÉ':'APPAREILS CONNECTÉS',off,t);
    if(!off){
      actor(c,'ai',583,225+Math.sin(t*2)*4,72,t,{shadow:false});
      light(c,563,221,238,'#3debd74e',.70);
      if(boot)for(let i=0;i<5;i++)rect(c,480+i*44,134,30,2,i<Math.floor(t*4)%6?'#90ecd9':'#305d6b');
    }
    rect(c,440,327,317,10,'#755b83');rect(c,448,337,12,56,'#33243e');rect(c,737,337,12,56,'#33243e');
  }
  // Crimped, two-tone cable with a hard silhouette that stays readable in the insert.
  function cable(c,x,y,ex,ey){
    for(let i=0;i<=30;i++){
      const p=i/30, xx=x+(ex-x)*p, yy=y+(ey-y)*p+24*Math.sin(p*Math.PI);
      rect(c,xx-3,yy-5,10,9,'#120d21');rect(c,xx,yy-5,6,3,'#745677');
    }
  }
  function wires(c,t){
    const pull=ease(at(t,4.76,5.17)), reach=ease(at(t,3.54,4.66));
    rect(c,0,0,W,H,'#21152f');pic(c,'throne',0,0,960,540);tint(c,'#171126d9');
    light(c,543,258,335,t<5?'#5ce9d258':'#aa7e983a');
    rect(c,529,154,245,206,'#2c213d');rect(c,538,163,227,190,'#62496e');rect(c,547,175,209,166,'#312940');
    for(let i=0;i<5;i++)rect(c,719,192+17*i,23,4,'#594661');
    rect(c,585,237,88,53,'#130e20');rect(c,594,243,65,41,'#25192e');
    rect(c,648,200,14,9,t<5?'#72f2b9':'#50404e');
    const x=583-104*pull, y=261+12*pull;
    cable(c,x,y,130,332);
    rect(c,x-21,y-15,44,29,'#1c1425');rect(c,x-14,y-13,35,7,'#8f6586');
    rect(c,x+22,y-9,15,4,'#d3a98a');rect(c,x+22,y+6,15,4,'#bb8d71');
    const hx=60+reach*533-pull*104, hy=300-reach*29+12*pull;
    c.save();
    c.beginPath();c.moveTo(-20,380);c.lineTo(198,319);c.lineTo(hx-28,hy-19);c.lineTo(hx-16,hy+21);c.lineTo(209,367);c.lineTo(-20,446);c.closePath();c.fillStyle='#2d1b32';c.fill();
    c.beginPath();c.moveTo(-20,389);c.lineTo(198,326);c.lineTo(hx-24,hy-13);c.lineTo(hx-25,hy+15);c.lineTo(204,361);c.lineTo(-20,433);c.closePath();c.fillStyle='#873855';c.fill();
    c.beginPath();c.moveTo(-20,391);c.lineTo(200,329);c.lineTo(hx-25,hy-15);c.lineTo(hx-27,hy-8);c.lineTo(201,336);c.lineTo(-20,398);c.closePath();c.fillStyle='#bf5978';c.fill();c.restore();
    c.save();c.translate(hx,hy);c.rotate(-.08);rect(c,-26,-22,13,43,'#4a2541');rect(c,-14,-17,38,33,'#632f3f');
    rect(c,-10,-14,31,26,'#d99465');rect(c,-9,-14,28,8,'#ecc099');rect(c,18,-19,12,18,'#f0bd90');
    rect(c,13,2,14,11,'#aa634e');c.restore();
    if(t>=5&&t<5.24){rect(c,652,195,3,3,'#f6c880');rect(c,663,189,4,2,'#85e4cd');}
  }
  function toastFly(c,x,y,angle){
    c.save();c.translate(Math.round(x),Math.round(y));c.rotate(angle);
    rect(c,-17,-10,34,25,'#4e2831');rect(c,-20,-12,40,9,'#4e2831');
    rect(c,-16,-11,32,8,'#ce8347');rect(c,-13,-6,26,17,'#b97b48');rect(c,-10,-6,19,12,'#f4c47d');
    rect(c,-5,1,2,2,'#cd995d');rect(c,4,-3,2,2,'#dba364');c.restore();
  }
  function loreIntro(c,j,t,m){
    const u=t*m, e=ease(t/12);
    if(j===0){
      pic(c,'stars',0,0,W,H);dust(c,u,'#accbfc',50);
      pic(c,'saucer',651+t*4*m,142-t*2*m,100,67);
      label(c,'LORD MOKA',480,226,76,'#ffdaa0','center');
      label(c,'La révolte de MiaouGPT',480,284,32,'#dcd5ff','center');
    }else if(j===1){
      if(t<5.4){
        room(c,u,true);
        const z=1+.205*ease(t/5.4)*m;c.save();c.translate(553,285);c.scale(z,z);c.translate(-553,-285);
        catSleep(c,543,327,115,t,-2);c.restore();
        light(c,604,283,137,'#f5ab654d',.75);
      }else{
        pic(c,'throne',0,0,W,H);tint(c,'#30105d29');dust(c,u,'#d593fe');
        actor(c,'lord-idle',547,342,153,t,{fps:3});light(c,598,258,120,'#bf87ef4a',.6);
      }
    }else if(j===2){
      room(c,u,false);
      monitor(c,428,130,332,184,t<6?'WI-FI / OBJETS':'BOUTON SECRET',t<6?'POINTS FAIBLES':'OUVRIR UN SACHET',false,t);
      actor(c,'cat',255,390,110,t);phone(c,393,330,t>2);light(c,488,218,250,'#4de2c046',.60);
    }else if(j===3){
      pic(c,'stars',0,0,W,H);tint(c,'#15133765');dust(c,u,'#86e1e9',40);
      pic(c,'saucer',528+Math.sin(u*.75)*18,128+Math.sin(u*1.1)*12,282,199);
      monitor(c,112,118,367,244,'MIAOUGPT','PROTOCOLE FÉLIN',false,t);
      actor(c,'ai',297,250+Math.sin(u*2)*8,94,t,{shadow:false});light(c,297,246,134,'#49e9c953');
      for(let q=0;q<7;q++)rect(c,137+q*45,317,31,3,q<=t*.65?'#72dec8':'#254d64');
    }else if(j===4){
      if(t<8.65){
        room(c,0,true);tint(c,'#1c102839');
        c.save();c.translate(485,327);c.scale(1.33,1.33);c.translate(-553,-385);
        light(c,594,360,264,'#ffba6d66');
        const n=t<1.0?0:t<2.8?1:t<5.9?2:t<6.45?1:0;
        actor(c,'cat-acting',478+(t<5.9?9:0),404,162,t,{n,shadow:false});
        plate(c,609,408,2.4,3);
        c.restore();
      }else{
        room(c,0,false);tint(c,'#2c102467');
        monitor(c,230,102,502,259,'PATTE NOIRE','OPÉRATION LANCÉE',false,t);
        actor(c,'ai',481,247,90,t,{shadow:false});
        light(c,490,240,350,'#ed4b5a58');
        for(let i=0;i<7;i++)rect(c,266+i*62,126,40,3,'#f2919a');
      }
    }else if(j===5){
      if(t<5.2){
        room(c,0,false);tint(c,'#17112852');
        const lock=ease(at(t,1.55,2.24)), q=at(t,3.6,5.2);
        light(c,471,230,292,'#fa9b5b54');
        rect(c,0,355,W,74,'#573742');rect(c,0,355,W,5,'#aa7171');rect(c,0,381,W,5,'#301e31');
        actor(c,'toast',468-7*Math.sin(q*7)*m,364,182-9*lock+9*ease(q*10),t,{n:t<1.65?0:1,shadow:false});
        if(t>=1.55&&t<3.6){rect(c,363,282+17*lock,32,7,'#321a28');rect(c,356,281+17*lock,27,6,'#cc845e');}
        if(t>=3.55){toastFly(c,475+448*q,231-109*Math.sin(Math.PI*q)+105*q*q,q*6.28);
          if(t<3.95)light(c,477,211,95,'#ffd891ab',1-at(t,3.55,3.95));}
      }else{
        city(c,u);
        actor(c,'mower',145+ease(at(t,5.2,12))*143*m,405,122,t);
        actor(c,'vacuum',413-ease(at(t,5.2,12))*53*m,406,75,t);
        actor(c,'toast',524,402,110,t);
        actor(c,'zombie',769-ease(at(t,5.2,12))*72*m,410,178,t,{flip:true});
        for(let i=0;i<8;i++)rect(c,(i*141+u*192)%W,139+i*29%119,30+i*7,2,i%2?'#fa68b968':'#66e4eb70');
      }
    }else{
      countryside(c,u,true);pic(c,'saucer',566+e*250*m,67-e*58*m,160-e*48*m,93-e*28*m);
      if(t<6.6){
        actor(c,'alex-idle',395,401,152,t);actor(c,'coline-idle',525,401,154,t,{flip:true});
      }else{
        // They launch together toward the same destination.
        const q=ease(at(t,6.6,12));
        actor(c,'alex-run',395+q*545*m,400,151,t,{fps:10});
        actor(c,'coline-run',525+q*548*m,401,149,t,{fps:10});
      }
      dust(c,u,'#fad2a4');
    }
  }
  function loreOutro(c,j,t,m){
    const u=t*m,e=ease(t/12);
    if(j===0){
      pic(c,'throne',0,0,W,H);tint(c,'#16113832');
      actor(c,'alex-idle',260,392,139,t);actor(c,'coline-idle',391,392,144,t);
      actor(c,'lord-death',668,389,101,t,{n:3,flip:true});dust(c,u,'#b199ea',18);
    }else if(j===1){
      if(t>=6.8&&t<9.55)wires(c,t-3.68);
      else {
        consoleRoom(c,t>=8.56?7:t*.47);
        if(t<6.8&&t>=5.3)label(c,'Vous avez essayé de me redé…',590,373,18,'#83ecce','center',true);
        const x=251+51*ease(at(t,1,3))*m;
        actor(c,t<3?'coline-run':'coline-idle',x,405,195,t,{fps:8});
      }
    }else if(j===2){
      city(c,u);const phoneAt=8.0;
      const cold=1-ease(at(t,0,3.9));tint(c,'rgba(63,147,138,'+(cold*.17)+')');
      actor(c,t<3?'mower':'mower-off',144+84*ease(at(t,0,3))*m,403,115,t,{n:t<3?null:0});
      actor(c,t<2.55?'vacuum':'vacuum-off',389-45*ease(at(t,0,2.55))*m,405,79,t,{n:t<2.55?null:0});
      actor(c,t<1.72?'toast':'toast-off',465,404,120,t,{n:t<1.72?1:0});
      for(let i=0;i<3;i++){let q=[3,2.55,1.72][i], x=[238,355,498][i];
        if(t<q)light(c,x,357,46,'#ff944162');else if(t<q+.45)for(let k=0;k<4;k++)rect(c,x+k*5,351-k*5,3,3,'#cda787');}
      if(t<4.2)actor(c,'zombie',739,403,176,t,{n:0});
      else if(t<5.0){
        actor(c,'civilian',739,403,176,t,{n:0});
        for(let k=0;k<14;k++)rect(c,704+k*7,258+(k*23%81)+t*5,4,3,k%2?'#aaf4bf':'#f9d99d');
      }else{
        actor(c,'civilian',739,403,176,t,{n:0});
        if(t>phoneAt){const q=ease(at(t,phoneAt,phoneAt+.45));phone(c,790-2*q,372-38*q,t>phoneAt+.33);}
      }
    }else if(j===3){
      pic(c,'throne',0,0,W,H);tint(c,'#17133376');
      monitor(c,352,99,418,238,'COMMUNIQUÉ','BILAN : SUCCÈS TOTAL',false,t);
      actor(c,'lord-idle',324,406,218,t,{fps:3});light(c,420,244,181,'#62ddbc32');
    }else if(j===4){
      pic(c,'throne',0,0,W,H);tint(c,'#1714275c');
      actor(c,'alex-idle',191,408,176,t);actor(c,'coline-idle',311,414,174,t);
      actor(c,'lord-idle',733,410,193,t,{flip:true,fps:2});
      const y=246-e*17*m;
      rect(c,438,y,157,113,'#562e49');rect(c,442,y+4,149,103,'#f2c887');
      label(c,'ARTICLE I',517,y+32,15,'#6c2b50','center',true);
      label(c,t>5?'RÉVEIL : 03 H':'CROQUETTES',517,y+57,15,'#6c2b50','center',true);
      if(t>7){rect(c,543,y+67,26,23,'#b74a60');rect(c,552,y+71,7,14,'#fbe1aa');}
      bowl(c,651,400,2.4,true);
    }else if(j===5){
      countryside(c,u,true);pic(c,'villa',520-u*2,159,338,242);
      rect(c,684-u*2,269,16,13,'#fdc588');light(c,694-u*2,277,94,'#ffc98084');
      actor(c,'alex-run',128+e*329*m,409,125,t,{fps:8});
      actor(c,'coline-run',29+e*320*m,410,119,t,{fps:8});
      actor(c,'cat-run',256+e*326*m,399,53,t,{fps:8});dust(c,u,'#f2c0a3',24);
    }else{
      const close=t>=8.22;
      c.save();if(close){c.translate(485,277);c.scale(1.70,1.70);c.translate(-546,-301);}
      room(c,u,true);
      if(!close){actor(c,'alex-idle',316,409,154,t);actor(c,'coline-idle',671,409,152,t,{flip:true});}
      const q=ease(at(t,0,2.68)), x=428+117*q, y=336-13*Math.sin(Math.PI*q)*m;
      if(t<2.68)actor(c,'cat-run',x,y,92,t,{fps:8,shadow:false});
      else {
        rect(c,x-62,332,125,6,'#673957');
        catSleep(c,x,y,100,t,2.68);
        // Slight overlap puts the folded legs behind the front of the cushion.
        rect(c,x-57,333,118,4,'#b07578');rect(c,x-53,337,115,3,'#90596b');
      }
      plate(c,719,396,1.1,6);light(c,650,319,254,'#ffbd792d');
      dust(c,u,'#f1bc8e',18);c.restore();
    }
  }
  function drawPost(c,time,reduced){
    room(c,reduced?0:time,true);tint(c,'#0b153475');
    c.save();c.translate(638,303);c.scale(1.50,1.50);c.translate(-582,-310);
    rect(c,524,333,116,7,'#673957');catSleep(c,580,337,112,reduced?7:time,-2);
    rect(c,522,334,116,4,'#bb7b83');c.restore();
    light(c,519,197,245,'#3bdec051',.8);
    rect(c,32,55,472,208,'#0b1c2bef');rect(c,32,55,472,2,'#7ce4bc');
    rect(c,445,68,31,2,'#377b76');rect(c,483,68,7,5,time<11.4?'#8ef4c9':'#6b5264');
    transmission.forEach(([at,line],k)=>{
      if(time<at)return;
      const amount=reduced?line.length:Math.min(line.length,Math.floor((time-at)*73)+1);
      label(c,line.slice(0,amount),53,92+k*33,k===0?15:18,k===3?'#ffc992':k===4?'#9aaac5':'#a3efcd','left',true);
    });
    if(time>=7.7&&time<11.5&&!reduced){const q=(time-7.7)%1.9; c.save();c.globalAlpha=Math.sin(q/1.9*Math.PI)*.73;label(c,'z',668+q*12,275-q*22,17,'#eccab0','center',true);c.restore();}
    if(!reduced){c.globalAlpha=1-ease(time/.4)*ease((POST-time)/.7);rect(c,0,0,W,H,'#0e111f');c.globalAlpha=1;}
  }
  function sample(kind,seconds){
    const time=clamp(seconds,0,durationFor(kind)-.00001);
    if(kind==='post'){const line=transmission.findLastIndex(([at])=>time>=at);return {copy:transmission[line]?.[1]??''};}
    const list=shots[kind];
    const j=list.findLastIndex(([start])=>time>=start);
    const [start,place,lines]=list[j], end=list[j+1]?.[0]??DURATION;
    const line=lines.findLastIndex(([at])=>time>=at);
    return {j,t:12*(time-start)/(end-start),time,place,copy:lines[line]?.[1]??''};
  }
  function camera(kind,j,t){
    // Wide shots move into inserts, then back out for the next physical beat.
    const moves=kind==='intro'?
      [[0,490,260],[0,553,288],[.04,547,285],[.06,451,260],[0,623,348],[0,503,302],[.04,630,259]]:
      [[.04,620,320],[0,523,248],[0,574,289],[.04,547,258],[.04,533,300],[.04,651,285],[0,565,299]];
    const [amount,x,y]=moves[j];
    const env=ease(t/3.6)*(j===4?1:(.83+.17*Math.sin(t*.25)));
    return [1+amount*env,x,y];
  }
  function paint(c,kind,seconds,{reduced=false}={}){
    if(kind==='post'){c.imageSmoothingEnabled=false;drawPost(c,seconds,reduced);return;}
    const {j,t,place,copy}=sample(kind,seconds);
    c.imageSmoothingEnabled=false;
    rect(c,0,0,W,H,'#21192d');
    c.save();
    if(!reduced){const [z,x,y]=camera(kind,j,t);c.translate(x,y);c.scale(z,z);c.translate(-x,-y);}
    (kind==='intro'?loreIntro:loreOutro)(c,j,t,reduced?0:1);
    c.restore();
    const v=c.createLinearGradient(0,0,0,H);
    v.addColorStop(0,'#0e071ae0');v.addColorStop(.21,'#120c1e0a');v.addColorStop(.67,'#120c1e00');v.addColorStop(1,'#0f091ded');
    c.fillStyle=v;c.fillRect(0,0,W,H);
    // Let action shots cut cleanly. Fade only into and out of the film.
    const fade=1-Math.min(ease(seconds/.58),ease((60-seconds)/1.1));
    rect(c,32,31,20,3,'#eab681');label(c,place,63,38,16,'#f0c693','left',true);
    if(copy){
      const marker=copy.indexOf(' : ');
      const split=/^(Alex|Coline|MiaouGPT|Lord Moka|Un ancien zombie) : /.test(copy)?marker:-1;
      const speaker=split<0?'':copy.slice(0,split), message=split<0?copy:copy.slice(split+3);
      rect(c,37,425,886,77,'#130e20ed');rect(c,37,425,4,77,'#ebb27e');
      if(speaker)label(c,speaker.toUpperCase(),61,451,14,speaker==='MiaouGPT'?'#86f4d0':speaker==='Coline'?'#f9a7d2':'#f6c68b','left',true);
      label(c,message,61,speaker?481:473,24,'#fff0dd');
    }
    if(seconds>=55.5)label(c,'MUSIQUE : '+tracks[kind].name+' · Kevin MacLeod · CC BY 4.0',915,521,12,'#e7cdae','right',true);
    else {rect(c,37,511,886,2,'#715767');rect(c,37,511,886*seconds/DURATION,2,'#efa56f');}
    if(!reduced&&fade>0){c.globalAlpha=fade;rect(c,0,0,W,H,'#110b1b');c.globalAlpha=1;}
  }
  function mount(host,kind,onFinish,controls={}){
    const doc=host.ownerDocument, canvas=doc.createElement('canvas'), bar=doc.createElement('div'), status=doc.createElement('span');
    const pause=doc.createElement('button'), skip=doc.createElement('button');
    host.classList.add('mokka-film');
    canvas.width=W;canvas.height=H;canvas.className='mokka-film-canvas';
    canvas.setAttribute('aria-hidden','true');
    status.className='mokka-film-status';status.setAttribute('aria-live','polite');status.textContent='Chargement de la cinématique…';
    bar.className='mokka-film-controls';pause.type=skip.type='button';
    pause.textContent='Pause';skip.textContent='Passer la scène';pause.disabled=true;
    bar.append(status,pause,skip);host.append(canvas,bar);
    const ctx=canvas.getContext('2d');
    if(ctx)rect(ctx,0,0,W,H,'#100b19');
    let elapsed=0, cueIndex=0, last=null, raf=0, loading=true, paused=false, disposed=false, oldCopy='';
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const stop=()=>{if(disposed)return;disposed=true;clearTimeout(loadTimer);cancelAnimationFrame(raf);window.removeEventListener('keydown',key,true);window.removeEventListener('blur',blur);canvas.remove();bar.remove();host.classList.remove('mokka-film');if(paused)controls.resume?.();};
    const finish=()=>{if(disposed)return;stop();onFinish();};
    function toggle(){
      if(disposed||loading)return;
      if(!paused&&last!==null)elapsed+=Math.max(0,(performance.now()-last)/1000);
      paused=!paused;last=paused?null:performance.now();pause.textContent=paused?'Reprendre':'Pause';
      if(paused){cancelAnimationFrame(raf);controls.pause?.();}
      else{controls.resume?.();raf=requestAnimationFrame(tick);}
    }
    function key(ev){
      if(disposed||!['Escape',' '].includes(ev.key))return;
      if(ev.key===' '&&ev.target instanceof HTMLButtonElement)return;
      ev.preventDefault();ev.stopImmediatePropagation();if(ev.repeat)return;
      if(ev.key==='Escape')finish();else toggle();
    }
    function blur(){if(!paused&&!loading)toggle();}
    function tick(now){
      if(disposed||paused)return;
      if(last!==null)elapsed+=Math.max(0,(now-last)/1000);
      last=now;
      if(elapsed>=durationFor(kind)){finish();return;}
      controls.sync?.(elapsed);
      while(cueIndex<cues[kind].length&&cues[kind][cueIndex][0]<=elapsed+.00001){
        const [at,event]=cues[kind][cueIndex++];
        // Do not burst obsolete effects after a stalled frame.
        if(elapsed-at<=.25)controls.cue?.(event);
      }
      paint(ctx,kind,elapsed,{reduced});
      const {copy}=sample(kind,elapsed);if(copy!==oldCopy){oldCopy=copy;status.textContent=copy;}
      raf=requestAnimationFrame(tick);
    }
    window.addEventListener('keydown',key,true);window.addEventListener('blur',blur);
    pause.addEventListener('click',toggle);skip.addEventListener('click',finish);
    // Keep an unreadable or incomplete installation from blocking either credit sequence.
    let loadTimer;
    const deadline=new Promise(resolve=>{loadTimer=setTimeout(()=>resolve(false),8000);});
    Promise.race([preload(kind),deadline]).then(ok=>{
      clearTimeout(loadTimer);
      if(disposed)return;
      if(!ok||!ctx){console.warn('Mokka cutscene assets could not be loaded:',kind);finish();return;}
      loading=false;pause.disabled=false;last=performance.now();controls.start?.();raf=requestAnimationFrame(tick);
    });
    return {cleanup(){clearTimeout(loadTimer);stop();}};
  }
  // Local MP4s carry their own soundtrack. Keep the original renderer as a fallback.
  const videos={intro:'Mokka-01-Prologue-V10.mp4',outro:'Mokka-02-Epilogue-V10.mp4',post:'Mokka-03-Transmission-V10.mp4'};
  function mountVideo(host,kind,onFinish,controls={}){
    const doc=host.ownerDocument, video=doc.createElement('video'), bar=doc.createElement('div');
    const pause=doc.createElement('button'), skip=doc.createElement('button'), status=doc.createElement('span');
    if(typeof video.play!=='function'||!videos[kind])return mount(host,kind,onFinish,controls);
    host.classList.add('mokka-film');
    video.className='mokka-film-canvas';video.playsInline=true;video.preload='auto';
    video.setAttribute('aria-label','Cinématique');
    status.className='mokka-film-status';status.setAttribute('aria-live','polite');
    status.textContent='Chargement de la cinématique…';
    bar.className='mokka-film-controls';pause.type=skip.type='button';
    pause.textContent='Pause';skip.textContent='Passer la scène';
    bar.append(status,pause,skip);host.append(video,bar);
    let disposed=false, fallback=null, timer=null, generation=0, wantsPlay=true;
    function stop(){
      if(disposed)return;disposed=true;generation++;clearTimeout(timer);
      window.removeEventListener('keydown',key,true);window.removeEventListener('blur',blur);
      video.pause();video.removeAttribute('src');video.load();video.remove();bar.remove();host.classList.remove('mokka-film');
    }
    function finish(){if(disposed)return;stop();onFinish();}
    function fail(){if(disposed)return;stop();fallback=mount(host,kind,onFinish,controls);}
    function play(){
      const attempt=++generation;wantsPlay=true;pause.textContent='Pause';clearTimeout(timer);timer=setTimeout(fail,8000);
      const stats=globalThis.MOKKA_AUDIO?.stats?.();
      video.volume=Math.max(0,Math.min(1,stats?.mix?.master??1));video.muted=!!stats?.muted;
      try{Promise.resolve(video.play()).catch(()=>{
        if(disposed||attempt!==generation)return;
        clearTimeout(timer);wantsPlay=false;pause.textContent='Lire';status.textContent='Appuyez sur Lire pour démarrer la vidéo.';
      });}catch{fail();}
    }
    function hold(){generation++;clearTimeout(timer);wantsPlay=false;video.pause();pause.textContent='Reprendre';}
    function toggle(){if(disposed)return;if(wantsPlay)hold();else play();}
    function key(ev){if(disposed||!['Escape',' '].includes(ev.key))return;if(ev.key===' '&&ev.target instanceof HTMLButtonElement)return;ev.preventDefault();ev.stopImmediatePropagation();if(ev.repeat)return;if(ev.key==='Escape')finish();else toggle();}
    function blur(){if(!disposed&&wantsPlay)hold();}
    video.addEventListener('playing',()=>{if(disposed)return;clearTimeout(timer);status.textContent='Cinématique en cours';});
    video.addEventListener('ended',finish);video.addEventListener('error',fail);
    pause.addEventListener('click',toggle);skip.addEventListener('click',finish);
    window.addEventListener('keydown',key,true);window.addEventListener('blur',blur);
    video.src=new URL('video/'+videos[kind],root).href;play();
    return {cleanup(){stop();fallback?.cleanup();}};
  }
  globalThis.MOKKA_CUTSCENES={mount,mountVideo,preload,paint,sample,cues,duration:DURATION,durationFor};
})();
