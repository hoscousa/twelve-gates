/* Ronin Road: the rules of the journey. No drawing here.
   A wandering swordsman walks a road from left to right and can never go back. He has two ways of being:
   PEACEFUL, sword sheathed, where he can bow and give coins; and FIGHTING, sword drawn, where one button makes
   three different cuts depending on how long it is held. Manners matter as much as swordplay. Karma rises with
   courtesy, charity and beating armed enemies, and falls with rudeness, bare steel among peaceful folk and harm
   to the helpless. At zero karma the journey ends in shame. */
const RR=(()=>{'use strict';
const WALK=50,RUN=104,GRAV=640,JUMP=218,HPMAX=10,T_PARRY=.26,T_SIDE=.72;
/* everyone on the road. st: standing (0 common folk, 1 holy, 2 samurai, 3 lord). */
const KIND={
 peasant:{hp:1,spd:20,st:0},monk:{hp:8,spd:16,st:1,dmg:3,reach:25,wind:.32,rec:.45},
 samurai:{hp:4,spd:22,st:2,dmg:2,reach:26,wind:.42,rec:.7,block:.35,armed:1,ryo:2},
 lord:{hp:3,spd:18,st:3,dmg:2,reach:24,wind:.5,rec:.8,armed:1,ryo:4},
 guard:{hp:4,spd:46,dmg:2,reach:26,wind:.45,rec:.7,block:.25,armed:1,ryo:1},
 ninja:{hp:2,spd:78,dmg:2,reach:23,wind:.27,rec:.45,armed:1,ryo:1,good:2},
 bandit:{hp:3,spd:44,dmg:2,reach:25,wind:.52,rec:.8,armed:1,ryo:2,good:1},
 hunter:{hp:5,spd:50,dmg:2,reach:27,wind:.4,rec:.65,block:.3,armed:1,ryo:3,good:1},
 ogre:{hp:12,spd:24,dmg:5,reach:36,wind:.9,rec:1.15,armed:1,big:1,ryo:4,good:5},
 captain:{hp:11,spd:54,dmg:3,reach:28,wind:.36,rec:.6,block:.4,armed:1,ryo:6,good:8},
 toll:{hp:4,spd:42,dmg:2,reach:26,wind:.45,rec:.7,armed:1,st:2},
 lizard:{hp:1,spd:46},keeper:{hp:1,st:0},gambler:{hp:1,st:0},bale:{hp:1},captive:{hp:1,st:3}};
const PEOPLE=k=>k==='peasant'||k==='monk'||k==='samurai'||k==='lord'||k==='keeper'||k==='gambler'||k==='toll'||k==='captive'||/^r_/.test(k);

/* ---- the six stages of the road, and the dojo. Walkers appear when the traveller has come 'at' far; fixtures stand at x. ---- */
const STAGES={
 road:{name:'Willow Road',theme:'field',len:2500,next:'village',
  fix:[['tree',1180,{ninja:1}],['tree',640],['tree',1820],['shrine',930]],
  ev:[[90,'peasant',{begs:1,says:'Bless you, sir. Mind the old pine past the shrine. Something lives in it.'}],
   [330,'lizard'],
   [480,'samurai',{says:'Courtesy opens every gate, ronin. Keep your blade asleep among peaceful folk.'}],
   [760,'bandit',{says:'Your purse or your ears, wanderer!'}],
   [1040,'samurai',{look:'r_crane',says:'Forty winters I have walked without a master. Bow to the proud, feed the poor, and you will sleep well.'}],
   [1240,'monk',{says:'Three cuts live in one hand. A touch guards. A breath cuts across. A patient hand cuts down.'}],
   [1480,'peasant',{begs:1,says:'Thank you. The inn at Hanamura feeds any traveller who bows first.'}],
   [1680,'bandit',{says:'There he is. Take him!'}],[1700,'bandit'],
   [1960,'lizard'],
   [2080,'samurai',{duel:1}],
   [2290,'samurai',{look:'r_toad',says:'Hanamura lies ahead. The inn keeper there feeds a ronin as kindly as a lord, if he bows.'}]]},
 village:{name:'Hanamura Village',theme:'village',len:2400,next:'forest',fork:{x:2230,to:'pass'},
  fix:[['inn',300],['gamble',600],['shrine',1420],['sign',2230]],
  ev:[[380,'peasant',{says:'Welcome to Hanamura. The dice man by the well cheats less than most.'}],
   [700,'monk',{begs:1,says:'A beggar with clean sandals is no beggar. Look at the feet.'}],
   [840,'samurai',{look:'r_fox',says:'A masterless blade is still a blade, friend. When the lord passes, bow low. His guards have short tempers.'}],
   [980,'ninja',{disguise:'peasant',begs:1}],
   [1220,'lordparty',{says:'You have manners, ronin. Four ryo for your road. They say a child lord was carried off toward the mountains.'}],
   [1500,'lizard'],
   [1640,'peasant',{begs:1,says:'At the signpost: the high path is short and cruel, the low road is long and has an inn.'}],
   [1900,'hunter',{says:'There is a price on wanderers this season.'}],
   [2060,'samurai',{look:'r_tiger',duel:1}]]},
 forest:{name:'The Bamboo Road',theme:'bamboo',len:2700,next:'ninja',
  fix:[['bush',420,{ninja:1}],['bush',760,{ninja:1}],['bush',800,{ninja:1}],['toll',1320],['inn',1840],['bush',2120,{ninja:1}],['tree',1000],['tree',2400],['shrine',1060]],
  ev:[[180,'peasant',{begs:1,says:'The bamboo has eyes, sir. Walk with your hand near your hilt.'}],
   [540,'samurai',{look:'r_stag',says:'Three shadows wait in the green ahead. I counted them. I did not wake them.'}],
   [900,'hunter',{look:'x_weasel',says:'I have followed you since Hanamura.'}],
   [1100,'samurai',{says:'The toll keepers ahead are honest men. Pay, or bow if your purse is empty.'}],
   [1480,'ninja',{disguise:'monk'}],
   [1960,'bandit',{says:'Fresh from supper? Good. Hand it over.'}],[1985,'bandit',{look:'x_rat'}],
   [2280,'samurai',{look:'r_bear',duel:1}]]},
 pass:{name:'Frostwind Pass',theme:'snow',len:2100,next:'ninja',
  fix:[['chasm',430,{w:44}],['chasm',820,{w:48}],['rock',1020,{ninja:1}],['chasm',1290,{w:44}],['shrine',1530],['ogre',1700]],
  ev:[[150,'peasant',{begs:1,says:'Run before you leap, sir. A walking jump will not clear the gaps.'}],
   [560,'hunter',{says:'Cold place to die, ronin.'}],
   [700,'samurai',{look:'r_bear',says:'The wind took my lord and my banner. It will not take my manners. Good road to you.'}],
   [900,'samurai',{look:'r_crow',says:'Something sits behind the grey rock ahead. I have kept my distance all morning.'}],
   [1120,'monk',{says:'The ogre of the pass is slow. Guard his club, then answer with the high cut.'}],
   [1400,'bandit',{look:'x_rat'}],[1420,'ninja']]},
 ninja:{name:'Kageno, the Silent Village',theme:'night',len:2400,next:'camp',
  fix:[['bush',400,{ninja:1}],['tree',660,{ninja:1}],['bush',920,{ninja:1}],['gamble',1760,{cheat:1}],['ogre',2100],['shrine',1500]],
  ev:[[120,'ninja',{disguise:'peasant',begs:1}],
   [540,'samurai',{look:'r_ox',says:'Three of us came to find the child. I am the one who can still walk. Trust no beggar here.'}],
   [1080,'ninja'],[1110,'ninja'],
   [1340,'monk',{says:'Not every shadow here is false. I am what I seem. The child is held beyond the gate ogre.'}],
   [1580,'ninja',{disguise:'monk'}],
   [1850,'hunter',{look:'x_weasel'}]]},
 camp:{name:"The Kidnappers' Camp",theme:'dusk',len:1800,next:null,
  fix:[['shrine',110],['bush',720,{ninja:1}],['shrine',1150],['captain',1380],['cage',1560]],
  ev:[[160,'hunter',{says:'No one walks into this camp twice.'}],
   [430,'bandit'],[455,'bandit',{look:'x_rat'}],
   [610,'samurai',{look:'r_crane',says:'I was paid to guard this camp. I will not guard a cage. Go on. I saw nothing.'}],
   [900,'hunter',{look:'x_weasel'}],[930,'ninja']]},
 dojo:{name:'The Dojo',theme:'dojo',len:100000,next:null,
  fix:Array.from({length:60},(_,i)=>['bale',260+i*150]),ev:[]}};
const ORDER=['road','village','forest','ninja','camp'];

function rnd(R){R.seed=(R.seed*1664525+1013904223)>>>0;return R.seed/4294967296}
let IDS=1;
function mk(k,x,o){const K=KIND[k];return Object.assign({id:IDS++,k,x,y:0,vy:0,vx:0,face:-1,hp:K.hp,st:'idle',t:0,cd:.4,hostile:false,ai:'stand',look:k,walk:0},o||{})}
function say(R,a,text,d){R.line={id:a?a.id:0,text,t:d||Math.min(5,1.8+text.length*.05)};R.ev.push({e:'say'})}
function note(R,text){R.note={text,t:2.2}}
function karma(R,n,why){const h=R.h;if(R.id==='dojo')return;h.karma=Math.max(0,Math.min(999,h.karma+n));note(R,(n>0?'+':'')+n+' karma: '+why);R.ev.push({e:n>0?'good':'bad',n})}

function newStage(id,carry,seed){const S=STAGES[id],c=carry||{},R={id,S,len:S.len,t:0,ev:[],acts:[],fixt:[],gates:[],chasms:[],cam:0,view:300,seed:(seed||7)>>>0,
  q:S.ev.map(e=>({at:e[0],k:e[1],o:e[2]||{},done:0})),line:null,note:null,over:null,overT:0,goto:null,wall:S.len,
  h:{x:40,y:0,vy:0,vx:0,face:1,mode:'peace',act:null,hold:0,hp:c.hp||HPMAX,karma:c.karma==null?5:c.karma,ryo:c.ryo==null?8:c.ryo,runT:0,run:false,inv:0,guard:0,st:'ok',walk:0},
  stats:{slain:0,bows:0,alms:0}};
 for(const [k,x,o] of S.fix||[]){const f=Object.assign({k,x},o||{});R.fixt.push(f);
  if(k==='inn'){f.meals=2;R.acts.push(mk('keeper',x+14,{face:-1,inn:f}))}
  else if(k==='gamble')R.acts.push(mk('gambler',x,{face:-1,cheat:f.cheat}))
  else if(k==='toll'){const g={x,open:false,bows:0};f.gate=g;R.gates.push(g);R.acts.push(mk('toll',x-16,{gate:g}),mk('toll',x+22,{gate:g}))}
  else if(k==='chasm')R.chasms.push({x0:x,x1:x+(f.w||44)});
  else if((k==='tree'||k==='bush'||k==='rock')&&f.ninja)R.acts.push(mk('ninja',x,{ai:'hide',st:'hide',spot:f}));
  else if(k==='ogre'||k==='captain'){const a=mk(k,x,{ai:'post',post:x});R.acts.push(a)}
  else if(k==='cage')R.acts.push(mk('captive',x,{face:-1}));
  else if(k==='bale')R.acts.push(mk('bale',x,{}))}
 fence(R);return R}
/* the traveller cannot walk past a closed toll gate or a living boss */
function fence(R){let w=R.len;for(const g of R.gates)if(!g.open)w=Math.min(w,g.x-9);for(const a of R.acts)if((a.k==='ogre'||a.k==='captain')&&a.st!=='dead')w=Math.min(w,a.post+70);
 if(R.id==='camp'&&!R.freed)w=Math.min(w,R.len-150);R.wall=w}
const threat=(R,d)=>R.acts.some(a=>a.hostile&&a.st!=='dead'&&a.st!=='hide'&&KIND[a.k].armed&&Math.abs(a.x-R.h.x)<(d||150));

function hostile(R,a,line){if(a.hostile||a.st==='dead')return;a.hostile=true;a.ai='fight';a.st='idle';a.cd=.5;a.face=a.x>R.h.x?-1:1;if(line)say(R,a,line);R.ev.push({e:'alarm'})}
function hurtHero(R,dmg,from){const h=R.h;if(h.inv>0||h.st!=='ok')return false;h.hp-=dmg;h.inv=.7;h.hold=0;h.act={k:'hurt',t:0,d:.3};h.x-=(from>h.x?1:-1)*6;R.ev.push({e:'hurt',dmg});if(h.hp<=0){h.hp=0;h.st='dead';R.over='slain';R.ev.push({e:'die'})}return true}

/* ---- the traveller's own actions ---- */
function bowNow(R){const h=R.h;R.ev.push({e:'bow'});let any=false;
 for(const f of R.fixt)if(f.k==='shrine'&&!f.used&&Math.abs(f.x-h.x)<34){f.used=1;h.hp=Math.min(HPMAX,h.hp+3);karma(R,1,'a prayer at the shrine');R.ev.push({e:'eat'})}
 for(const a of R.acts){if(a.st==='dead'||a.hostile||Math.abs(a.x-h.x)>84)continue;
  if(a.k==='ninja'&&a.disguise&&!a.shown&&Math.abs(a.x-h.x)<64){reveal(R,a);continue}
  if(!PEOPLE(a.look)||a.fled)continue;any=true;
  if(a.gate&&!a.gate.open&&h.ryo<2){a.gate.bows++;if(a.gate.bows>=2){a.gate.open=true;say(R,a,'An honest bow is coin enough today. Pass, traveller.');fence(R)}else say(R,a,'No coin? Then bow again like you mean it.');continue}
  if(a.inn){a.inn.bowed=true}
  if(a.duel==='offer'){a.greeted=1}
  if(!a.bowed){a.bowed=1;R.stats.bows++;if(a.k!=='bale')karma(R,1,'courtesy');if(a.ai==='pass'||a.ai==='stand'){a.back=a.st;a.st='bowing';a.t=.8}
   if(a.k==='lord'){R.h.ryo+=4;R.ev.push({e:'coin'})}
   if(a.says&&!a.said&&!a.begs){a.said=1;say(R,a,a.says)}else if(a.inn)say(R,a,'Welcome, traveller. A hot bowl is two ryo.');else if(a.k==='gambler')say(R,a,'Two ryo on the dice? Odd or even, the cup decides.');else if(a.begs&&!a.said)say(R,a,'A coin for rice, kind sir?')}}
 return any}
function reveal(R,a){a.shown=1;a.look='ninja';a.st='reveal';a.t=.42;a.hostile=true;a.ai='fight';a.cd=.25;R.ev.push({e:'reveal'});say(R,a,'You see too much, ronin.',1.6)}
function give(R){const h=R.h,near=(f,d)=>R.acts.filter(a=>f(a)&&Math.abs(a.x-h.x)<d).sort((a,b)=>Math.abs(a.x-h.x)-Math.abs(b.x-h.x))[0];
 const body=near(a=>a.st==='dead'&&a.loot>0,18);
 if(body){h.ryo+=body.loot;h.act={k:'loot',t:0,d:.6};R.ev.push({e:'coin'});note(R,'+'+body.loot+' ryo from the fallen');body.loot=0;karma(R,-2,'robbing the dead');return}
 const cap=near(a=>a.k==='captive',34);if(cap&&!R.acts.some(a=>a.k==='captain'&&a.st!=='dead')){free(R,cap);return}
 h.act={k:'give',t:0,d:.6};
 const tg=near(a=>a.gate&&!a.gate.open&&!a.hostile&&a.st!=='dead',40);
 if(tg){if(h.ryo>=2){h.ryo-=2;tg.gate.open=true;fence(R);karma(R,1,'paying the toll');say(R,tg,'The road is yours. Travel well.');R.ev.push({e:'coin'})}else say(R,tg,'The toll is two ryo. If your purse is empty, a proper bow will do.');return}
 const kp=near(a=>a.k==='keeper'&&!a.fled,36);
 if(kp){const inn=kp.inn;if(!inn.bowed){say(R,kp,'Mind your manners, traveller. A bow first.');return}if(inn.meals<=0){say(R,kp,'The pot is empty, friend. Safe road.');return}if(h.ryo<2){say(R,kp,'Two ryo for a bowl. Come back with coin.');return}
  h.ryo-=2;inn.meals--;h.hp=Math.min(HPMAX,h.hp+5);h.act={k:'eat',t:0,d:1.1};karma(R,1,'paying your way');say(R,kp,'Eat well. You look like you have walked far.');R.ev.push({e:'eat'});return}
 const gm=near(a=>a.k==='gambler'&&!a.fled,36);
 if(gm){if(h.ryo<2){say(R,gm,'No stake, no game.');return}h.ryo-=2;const win=!gm.cheat&&rnd(R)<.46;if(win){h.ryo+=5;say(R,gm,'Even! The cup loves you. Five ryo.');R.ev.push({e:'coin'})}else{say(R,gm,gm.cheat?'Odd again. Strange, how the dice fall in Kageno.':'Odd. The cup is cruel today.');R.ev.push({e:'lose'})}return}
 const ask=near(a=>(a.look==='peasant'||a.look==='monk')&&!a.hostile&&a.st!=='dead'&&!a.fled&&!a.paid,44);
 if(ask){if(ask.k==='ninja'&&!ask.shown){reveal(R,ask);return}if(h.ryo<1){note(R,'Your purse is empty');return}h.ryo--;ask.paid=1;R.stats.alms++;karma(R,2,'charity');R.ev.push({e:'coin'});
  if(ask.says&&!ask.said){ask.said=1;say(R,ask,ask.says)}else say(R,ask,ask.look==='monk'?'May your road be gentle.':'Bless you, sir.');return}
 note(R,'No one here to give to')}
function free(R,cap){R.freed=true;cap.free=1;karma(R,10,'the young lord is free');say(R,cap,'You came! I knew someone would. Take me home, ronin.',4);R.ev.push({e:'win'});R.over='won';fence(R)}

/* a cut lands: who is in front of the blade? */
function strike(R,A){const h=R.h,reach=A.reach;let best=null,bd=1e9;
 for(const a of R.acts){if(a.st==='dead'||a.st==='hide'||a.k==='captive'||a.fled||a.y>24)continue;const dx=(a.x-h.x)*h.face;if(dx<-5||dx>reach+(KIND[a.k].big?10:0))continue;if(dx<bd){bd=dx;best=a}}
 if(!best){R.ev.push({e:'whiff'});return}const a=best,K=KIND[a.k];let dmg=A.dmg+(A.k==='over'&&A.charge?2:0);
 if(a.k==='bale'){a.cut=A.k;a.st='dead';a.t=1.6;R.ev.push({e:'chop',k:A.k});note(R,A.k==='parry'?'Guard: a touch of the button':A.k==='side'?'Side cut: a short hold':'High cut: a long hold');return}
 if(a.k==='ninja'&&a.disguise&&!a.shown){a.shown=1;a.look='ninja';a.hostile=true;a.ai='fight'}
 if(!a.hostile){
  if(a.k==='lizard'){a.st='dead';a.t=0;karma(R,-1,'cruelty to a small creature');R.ev.push({e:'hit'});return}
  if(a.yielded){a.st='dead';a.loot=K.ryo||0;karma(R,-4,'striking a man who yielded');R.ev.push({e:'kill'});return}
  if(a.duel==='offer'||a.duel==='on'){a.duel='on'}
  else if(a.k==='peasant'||a.k==='keeper'||a.k==='gambler'){a.st='dead';karma(R,-5,'killing the helpless');R.ev.push({e:'kill'});return}
  else if(a.k==='monk'){if(!a.wronged){a.wronged=1;karma(R,-4,'raising a blade to a holy man')}hostile(R,a,'Then learn, child.')}
  else{if(!a.wronged){a.wronged=1;karma(R,-2,'an unprovoked attack')}hostile(R,a,'Treachery!');if(a.party)for(const g of a.party)hostile(R,g)}}
 if(a.duel==='on'){a.duel='won';a.hostile=false;a.ai='stand';a.st='yield';a.yielded=1;a.t=0;karma(R,3,'first blood in a fair duel');R.h.ryo+=3;say(R,a,'First blood is yours. I yield. Take three ryo for your supper, with my thanks.');R.ev.push({e:'coin'});R.ev.push({e:'hit'});return}
 const busy=a.st==='wind'||a.st==='strike'||a.st==='stun'||a.st==='reveal';
 if(A.k==='side'&&K.block&&!busy&&rnd(R)<K.block){R.ev.push({e:'clang'});a.st='guard';a.t=.3;return}
 if(A.k==='parry'&&(a.st==='wind'||a.st==='strike')){a.st='stun';a.t=.85;R.ev.push({e:'clang'});dmg=1}
 a.hp-=dmg;a.x+=h.face*(K.big?3:9);R.ev.push({e:'hit',dmg,x:a.x});
 if(a.hp<=0){a.st='dead';a.t=0;a.loot=K.ryo||0;R.stats.slain++;R.ev.push({e:'kill',k:a.k});
  if(K.good&&!a.wronged)karma(R,K.good,a.k==='ogre'?'the ogre falls':a.k==='captain'?'the captain falls':'an armed enemy beaten');
  else if(a.k==='toll')karma(R,-3,'killing an officer of the road');
  if(a.gate){if(!R.acts.some(b=>b.gate===a.gate&&b.st!=='dead')){a.gate.open=true}}
  if(a.k==='captain')say(R,a,'The boy... is not worth... this.',2.5);fence(R)}
 else if(a.st!=='stun'){a.st='stun';a.t=K.big?.18:.32}}

function stepHero(R,inp,dt){const h=R.h;h.inv=Math.max(0,h.inv-dt);h.guard=Math.max(0,h.guard-dt);if(h.st!=='ok')return;
 const lo=R.cam+10,hi=R.wall;
 if(h.y>0||h.vy>0){h.vy-=GRAV*dt;h.y+=h.vy*dt;h.x=Math.max(lo,Math.min(hi,h.x+h.vx*dt));if(h.y<=0){h.y=0;h.vy=0;R.ev.push({e:'land'});pit(R)}return}
 if(h.act){const A=h.act;A.t+=dt;if(A.hit!=null&&!A.done&&A.t>=A.hit){A.done=1;strike(R,A)}if(A.k==='bow'&&!A.done&&A.t>=.24){A.done=1;bowNow(R)}
  if(A.lunge&&A.t<A.hit)h.x=Math.max(lo,Math.min(hi,h.x+h.face*A.lunge*dt));if(A.t>=A.d)h.act=null;else return}
 if(inp.sp){h.mode=h.mode==='peace'?'fight':'peace';h.act={k:h.mode==='fight'?'draw':'sheathe',t:0,d:.28};h.hold=0;R.ev.push({e:h.mode==='fight'?'draw':'sheathe'});return}
 if(h.mode==='fight'){
  if(inp.a)h.hold+=dt;
  else if(h.hold>0){const k=h.hold<T_PARRY?'parry':h.hold<T_SIDE?'side':'over';h.hold=0;
   h.act=k==='parry'?{k,t:0,d:.34,hit:.07,dmg:1,reach:21}:k==='side'?{k,t:0,d:.42,hit:.15,dmg:2,reach:28,lunge:34}:{k,t:0,d:.6,hit:.27,dmg:4,reach:27,lunge:26,charge:h.run};
   if(k==='parry')h.guard=.34;R.ev.push({e:'swing',k});return}}
 else{h.hold=0;if(inp.ap){h.act={k:'bow',t:0,d:.74};return}if(inp.bp){give(R);return}}
 const dir=(inp.r?1:0)-(inp.l?1:0);
 if(inp.up){const f=R.S.fork;if(f&&Math.abs(h.x-f.x)<22){R.goto=f.to;R.ev.push({e:'path'});return}
  h.vy=JUMP;h.vx=dir*(h.run?RUN:WALK*1.1);h.y=.01;R.ev.push({e:'jump'});return}
 if(dir){h.face=dir;h.runT+=dt;h.run=h.runT>.55;let s=h.run?RUN:WALK;if(h.hold>0)s=32;else if(h.mode==='fight')s=Math.min(s,84);let nx=h.x+dir*s*dt;
  for(const a of R.acts)if(a.hostile&&a.st!=='dead'&&a.st!=='hide'&&a.y<20&&KIND[a.k].armed){const gap=(a.x-h.x)*dir;if(gap>0&&gap<13)nx=h.x}
  h.x=Math.max(lo,Math.min(hi,nx));h.walk+=s*dt;h.moving=s}else{h.runT=0;h.run=false;h.moving=0}
 pit(R)}
function pit(R){const h=R.h;for(const c of R.chasms)if(h.x>c.x0+3&&h.x<c.x1-3&&h.y<=0){R.ev.push({e:'fall'});h.hp-=3;h.inv=1.2;h.x=Math.max(R.cam+12,c.x0-62);h.runT=0;h.run=false;note(R,'You fell. Run, then leap.');if(h.hp<=0){h.hp=0;h.st='dead';R.over='slain';R.ev.push({e:'die'})}}}

/* ---- everyone else ---- */
function fight(R,a,dt){const h=R.h,K=KIND[a.k],dx=h.x-a.x,dist=Math.abs(dx);
 if(a.y>0||a.vy>0){a.vy-=GRAV*dt;a.y+=a.vy*dt;a.x+=a.vx*dt;if(a.y<=0){a.y=0;a.vy=0;a.vx=0}return}
 a.cd-=dt;
 if(a.st==='stun'||a.st==='guard'||a.st==='reveal'||a.st==='recover'){a.t-=dt;if(a.t<=0)a.st='idle';return}
 if(a.st==='wind'){a.t-=dt;if(a.t<=0){a.st='strike';a.t=.16;R.ev.push({e:'eswing',big:K.big});const fx=(h.x-a.x)*a.face;
   if(fx>-8&&fx<K.reach+6&&h.y<14&&h.st==='ok'){if(h.guard>0){R.ev.push({e:'clang'});a.st='stun';a.t=K.big?.55:.8;h.x-=a.face*(K.big?-10:0)}
    else if(hurtHero(R,K.dmg,a.x)&&a.duel==='on'){a.duel='lost';a.hostile=false;a.ai='pass';a.st='idle';a.bowed=1;R.h.hp=Math.min(HPMAX,R.h.hp+K.dmg-1);karma(R,-2,'losing a duel');say(R,a,'First blood. You have much to learn, ronin.')}}}return}
 if(a.st==='strike'){a.t-=dt;if(a.t<=0){a.st='recover';a.t=K.rec;a.cd=.2+rnd(R)*.5;if(a.k==='ninja'&&rnd(R)<.5){a.vy=120;a.vx=-a.face*90;a.y=.01}}return}
 if(h.st!=='ok')return;a.face=dx>=0?1:-1;const want=K.reach-6;
 if(dist>want){a.x+=a.face*K.spd*dt;a.walk+=K.spd*dt;a.moving=1}else{a.moving=0;if(dist<12)a.x-=a.face*K.spd*.6*dt;if(a.cd<=0){a.st='wind';a.t=K.wind}}
 if(a.post!=null)a.x=Math.max(a.post-150,Math.min(a.post+50,a.x))}
function stepActor(R,a,dt){const h=R.h,K=KIND[a.k],dx=a.x-h.x,dist=Math.abs(dx),seen=a.x>R.cam-30&&a.x<R.cam+R.view+30;
 if(a.st==='dead'){a.t+=dt;if(a.k==='bale'&&a.t>3.2){a.st='idle';a.cut=null;a.t=0}return}
 if(a.ai==='fight'){fight(R,a,dt);return}
 if(a.ai==='hide'){if(dist<120&&seen)a.rustle=(a.rustle||0)+dt;if(dx<42&&seen){a.ai='fight';a.hostile=true;a.st='idle';a.cd=.35;a.y=a.spot&&a.spot.k==='tree'?34:6;a.vy=60;a.vx=dx>0?-95:95;a.face=dx>0?-1:1;R.ev.push({e:'ambush'})}return}
 if(a.ai==='post'){if(dist<150&&seen)hostile(R,a,a.k==='ogre'?'GRRAAH! No one passes!':'So the stray dog found us. I will send your swords to my lord.');return}
 if(a.ai==='flee'){a.x+=a.face*74*dt;a.walk+=74*dt;a.moving=1;if(!seen)a.st='dead',a.gone=1;return}
 /* bare steel among peaceful folk */
 if(PEOPLE(a.look)&&a.k!=='captive'&&!a.yielded&&h.mode==='fight'&&dist<96&&seen&&!threat(R)&&a.duel!=='offer'&&a.duel!=='on'){a.alarm=(a.alarm||0)+dt;
  if(a.alarm>.7&&!a.alarmed){a.alarmed=1;
   if(a.k==='ninja'){reveal(R,a);return}
   karma(R,-1,'bare steel among peaceful folk');
   if(a.k==='monk')say(R,a,'Sheathe your blade, child. There is no enemy here.');
   else if(K.armed){a.wronged=1;hostile(R,a,'You draw on me? Then have at you!');if(a.party)for(const g of a.party){g.wronged=1;hostile(R,g)}return}
   else{a.ai='flee';a.fled=1;a.face=dx>0?1:-1;say(R,a,'Mercy! A madman with a sword!',1.8);return}}}else a.alarm=0;
 if(a.st==='bowing'){a.t-=dt;if(a.t<=0)a.st='idle';return}
 if(a.st==='yield')return;
 if(a.ai==='escort'){const L=a.lead;if(L.gone){a.gone=1;return}if(L.st==='dead'||L.hostile){hostile(R,a);return}a.x+=(L.x+a.off-a.x)*Math.min(1,6*dt);a.moving=L.moving;a.walk=L.walk;a.face=-1;return}
 if(a.ai==='pass'){
  if(a.k==='ninja'&&!a.shown&&(dist<30||(dx<-12))){reveal(R,a);return}
  if(a.duel==='offer'){a.moving=0;a.face=dx>0?-1:1;a.wait-=dt;if(h.mode==='fight'&&dist<120){a.duel='on';a.hostile=true;a.ai='fight';a.cd=.7;say(R,a,'Begin.',1.2)}
   else if(a.wait<=0||dx<-40){a.duel='shirked';karma(R,-2,'refusing a fair duel');say(R,a,'No? Then walk on, coward.');a.bowed=1}return}
  if(a.duel===1&&dist<74&&seen){a.duel='offer';a.wait=7;say(R,a,'Ronin! I would test my blade against yours. Draw, and let it be to first blood.');return}
  if(a.begs&&!a.asked&&dist<70&&seen){a.asked=1;say(R,a,a.look==='monk'?'Alms for the temple, traveller?':'A coin for rice, kind sir?',2.2)}
  /* a samurai or a lord expects a bow before you pass */
  if(K.st>=2&&!a.bowed&&!a.duel&&dx<-14){a.bowed=1;a.wronged=1;karma(R,-2,a.k==='lord'?'insulting a lord':/^r_/.test(a.look)?'insulting a ronin':'insulting a samurai');
   if(a.k==='lord'){a.ai='stand';for(const g of a.party){g.wronged=1;hostile(R,g)}say(R,a,'Insolent cur! Guards, teach him his place.')}else hostile(R,a,'You pass me without a bow? Draw, dog!');return}
  const slow=(a.begs&&!a.paid&&dist<46)||(K.st>=2&&!a.bowed&&dist<52&&dx>0)?.25:1;
  a.x-=K.spd*slow*dt;a.walk+=K.spd*slow*dt;a.moving=1;a.face=-1;if(a.k==='lizard'&&a.x<R.cam-20)a.st='dead',a.gone=1;if(a.x<R.cam-60){a.st='dead';a.gone=1}return}
 if(a.ai==='stand'){a.face=dx>0?-1:1;if(a.k==='keeper'&&!a.hail&&dist<70){a.hail=1;say(R,a,'Hot rice and broth, traveller! Bow and be welcome.',2.4)}
  if(a.k==='gambler'&&!a.hail&&dist<60){a.hail=1;say(R,a,'Try your luck, wanderer? Two ryo a throw.',2.4)}
  if(a.gate&&!a.gate.open&&!a.hail&&dist<70){a.hail=1;say(R,a,'Halt. The toll for this road is two ryo.',2.4)}
  if(a.k==='captive'&&!a.hail&&dist<120){a.hail=1;say(R,a,'Help! Please, I am Lord Aki of the Maple Clan!',3)}}}

function spawn(R){const h=R.h;for(const e of R.q){if(e.done||h.x<e.at)continue;e.done=1;const x=Math.max(R.cam+R.view+26,h.x+190);
  if(e.k==='lordparty'){const L=mk('lord',x+26,Object.assign({ai:'pass'},e.o)),g1=mk('guard',x,{ai:'escort',lead:L,off:-26}),g2=mk('guard',x+52,{ai:'escort',lead:L,off:26});L.party=[g1,g2];R.acts.push(g1,L,g2);continue}
  const a=mk(e.k,x,e.o);
  if(e.k==='bandit'||e.k==='hunter'||(e.k==='ninja'&&!e.o.disguise)){a.hostile=true;a.ai='fight';a.cd=.6;if(e.o.says)say(R,a,e.o.says,2.2)}
  else{a.ai='pass';if(e.o.disguise)a.look=e.o.disguise}
  R.acts.push(a)}}

function step(R,inp,dt){R.ev.length=0;R.t+=dt;inp=inp||{};
 if(R.line&&(R.line.t-=dt)<=0)R.line=null;if(R.note&&(R.note.t-=dt)<=0)R.note=null;
 if(R.over){R.overT+=dt;if(R.over==='won')for(const a of R.acts)stepActor(R,a,dt);return}
 spawn(R);stepHero(R,inp,dt);
 for(const a of R.acts)stepActor(R,a,dt);
 R.acts=R.acts.filter(a=>!a.gone);
 const h=R.h;if(h.karma<=0&&!R.over&&R.id!=='dojo'){R.over='shame';h.st='shame';R.ev.push({e:'shame'})}
 R.cam=Math.max(R.cam,Math.min(h.x-R.view*.36,R.len-R.view));
 if(!R.over&&!R.goto&&h.x>=R.len-8&&R.S.next)R.goto=R.S.next}

const api={STAGES,ORDER,KIND,HPMAX,T_PARRY,T_SIDE,WALK,RUN,PEOPLE,newStage,step,threat};
if(typeof module!=='undefined')module.exports=api;
return api})();
