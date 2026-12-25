/* Jade Fist: fighters, moves and the rules of a bout. No drawing here.
   Arcade rules: every strike is one pose that comes out at once; a hit stuns for a moment and sends the other fighter backing off;
   duck under high strikes, jump over middle and low ones; frog-like jumps are how you move and escape. */
const KF=(()=>{
const GY=530,XMIN=44,XMAX=756,G=2600,HP=10;
const LEN={th:34,sh:36,to:46,ua:25,fa:25,hr:15};
const rad=a=>a*Math.PI/180;
const mk=(t,af,ab,lg)=>[t,af[0],af[1],ab[0],ab[1],lg[0],lg[1],lg[2],lg[3]];
// leg sets: front thigh, front shin, back thigh, back shin. 0 points down, 90 forward, 180 up.
const LS=[24,-6,-24,-14],LSTEP=[30,-2,-30,-20],LCR=[85,-40,10,-100],LLOW=[52,-20,-32,-52];
const P={
 stand:mk(8,[35,120],[5,100],LS),walkA:mk(10,[30,115],[10,105],[32,6,-30,-26]),walkB:mk(10,[40,125],[0,95],[-4,-20,12,-4]),
 crouch:mk(35,[45,125],[15,110],LCR),jump:mk(18,[60,140],[-20,60],[95,-70,70,-95]),hit:mk(-22,[60,60],[-40,10],[25,10,-25,-30]),
 fall:mk(-50,[100,120],[120,140],[60,30,40,10]),downA:mk(-90,[-60,-80],[-100,-90],[150,120,105,170]),downB:mk(-90,[-70,-60],[-90,-100],[105,170,150,120]),
 winA:mk(0,[150,176],[160,186],[12,0,-12,0]),winB:mk(4,[140,170],[20,110],[40,-40,-10,-30])};
function joints(f,pose){
 const sc=f.ch.sc||1,fc=f.face,p=pose||f.pose,v=(a,l)=>[Math.sin(rad(a))*l*sc*fc,Math.cos(rad(a))*l*sc],add=(a,b)=>[a[0]+b[0],a[1]+b[1]];
 const kf=v(p[5],LEN.th),ff=v(p[6],LEN.sh),kb=v(p[7],LEN.th),fb=v(p[8],LEN.sh),hh=Math.max(kf[1]+ff[1],kb[1]+fb[1],9*sc);
 const hip=[f.x,GY-f.air-hh],tv=[Math.sin(rad(p[0]))*fc,-Math.cos(rad(p[0]))],sh=[hip[0]+tv[0]*LEN.to*sc,hip[1]+tv[1]*LEN.to*sc],head=[sh[0]+tv[0]*(LEN.hr+3)*sc,sh[1]+tv[1]*(LEN.hr+3)*sc];
 const ef=add(sh,v(p[1],LEN.ua)),hf=add(ef,v(p[2],LEN.fa)),eb=add(sh,v(p[3],LEN.ua)),hb=add(eb,v(p[4],LEN.fa)),knf=add(hip,kf),ftf=add(knf,ff),knb=add(hip,kb),ftb=add(knb,fb);
 const J={hip,sh,head,ef,hf,eb,hb,knf,ftf,knb,ftb,top:Math.min(head[1]-LEN.hr*sc,sh[1]-8)};
 const w=f.ch.weapon;if(w){const wa=(f.mv&&f.mv.wa!==undefined&&f.mt>=f.pre?f.mv.wa:w.ang||0);J.wt=add(hf,v(p[2]+wa,w.len));J.wdir=p[2]+wa}
 return J;
}
function hurt(f,J){J=J||joints(f);const b=14*(f.ch.bulk||1);return{x0:Math.min(J.hip[0],J.sh[0],J.head[0])-b,x1:Math.max(J.hip[0],J.sh[0],J.head[0])+b,y0:J.top,y1:GY-f.air}}

/* ---------- the player's sixteen moves: eight stick directions with Punch, eight with Kick. One pose each, out at once. ---------- */
const H={
 fP:{lv:'h',n:'Lunge punch',s:mk(18,[95,98],[-10,95],LSTEP),hit:'hf',dx:16,pts:400},
 uP:{lv:'h',n:'Face punch',s:mk(4,[125,150],[-20,80],LS),hit:'hf',dx:12,pts:300},
 dP:{lv:'m',n:'Crouch punch',s:mk(42,[84,88],[0,100],LCR),hit:'hf',dx:8,pts:200,cr:1},
 bP:{lv:'m',n:'Hook punch',s:mk(26,[72,58],[-20,90],LSTEP),hit:'hf',dx:16,pts:500},
 ufP:{lv:'h',n:'Flying punch',s:mk(22,[100,104],[-20,80],[40,-40,-20,-70]),hit:'hf',air:[300,-560],pts:600},
 ubP:{lv:'m',n:'Leaping chop',s:mk(12,[72,64],[-20,80],[40,-40,-20,-70]),hit:'hf',air:[-250,-560],pts:400},
 dfP:{lv:'m',n:'Low lunge',s:mk(46,[86,90],[-20,90],[80,-20,-40,-70]),hit:'hf',dx:40,pts:300,cr:1,hold:.24},
 dbP:{lv:'l',n:'Ankle punch',s:mk(58,[56,72],[0,100],LCR),hit:'hf',dx:6,pts:300,cr:1},
 fK:{lv:'m',n:'Front kick',s:mk(-8,[20,110],[-20,90],[85,80,-8,-8]),hit:'ff',dx:10,pts:200},
 uK:{lv:'h',n:'High kick',s:mk(-18,[10,100],[-40,60],[130,132,-6,-4]),hit:'ff',dx:10,pts:300},
 dK:{lv:'l',n:'Leg sweep',s:mk(30,[-20,80],[-60,-20],[70,80,70,-60]),hit:'ff',dx:8,pts:200,cr:1},
 bK:{lv:'h',n:'Roundhouse kick',s:mk(-32,[-10,90],[-60,20],[100,102,-12,-8]),hit:'ff',dx:30,pts:300,hold:.26},
 ufK:{lv:'m',n:'Flying kick',s:mk(-15,[10,110],[-50,40],[95,92,60,-80]),hit:'ff',air:[330,-600],pts:500},
 ubK:{lv:'h',n:'Back flying kick',s:mk(-40,[-20,90],[-70,20],[138,146,40,-60]),hit:'ff',air:[-270,-620],pts:400},
 dfK:{lv:'l',n:'Slide kick',s:mk(-40,[-30,60],[-70,10],[82,86,60,-70]),hit:'ff',slide:330,slideT:.26,pts:300,cr:1,hold:.32,act:.26},
 dbK:{lv:'l',n:'Ankle kick',s:mk(34,[-20,80],[-60,-20],[50,80,70,-60]),hit:'ff',dx:6,pts:200,cr:1},
 airK:{lv:'m',n:'Jump kick',s:mk(-15,[10,110],[-50,40],[95,92,60,-80]),hit:'ff',pts:300,inAir:1},
 airP:{lv:'m',n:'Jump punch',s:mk(30,[70,76],[-20,80],[95,-70,70,-95]),hit:'hf',pts:300,inAir:1}};
for(const k in H){H[k].pre=0;H[k].act=H[k].act||.1;H[k].hold=H[k].hold||.24}
const MOVELIST=['fP','uP','dP','bP','ufP','ubP','dfP','dbP','fK','uK','dK','bK','ufK','ubK','dfK','dbK'];

/* ---------- the masters ---------- */
const TH={lv:'m',w:mk(4,[-35,92],[20,100],LS),s:mk(20,[80,90],[-10,90],LSTEP)},SL={lv:'h',w:mk(0,[150,172],[10,100],LS),s:mk(18,[102,96],[-20,90],LSTEP)},
 LW={lv:'l',w:mk(20,[-20,40],[10,100],LLOW),s:mk(36,[55,70],[-10,90],LLOW)},OH={lv:'m',w:mk(-8,[165,186],[150,172],LS),s:mk(28,[70,62],[40,80],LSTEP)},
 TW={w:mk(-5,[160,200],[20,100],LS),s:mk(15,[95,90],[-10,90],LSTEP)},TWL={w:mk(30,[-30,60],[20,110],LCR),s:mk(42,[62,80],[0,100],LCR)},
 SHV={lv:'m',w:mk(0,[10,120],[10,110],LS),s:mk(22,[84,88],[60,92],LSTEP)},RUNP={lv:'m',w:mk(20,[20,100],[10,100],LLOW),s:mk(40,[78,88],[-20,60],[50,-10,-40,-30])};
const mv=(b,o)=>Object.assign({lv:b.lv||'m',w:b.w,s:b.s,act:.1,hold:.34,pre:.2,hit:'wt',k:3},o);
const hk=(k,o)=>Object.assign({},H[k],{w:P.stand,pre:.1,hold:.28,k:3},o);
const C=[
 {name:'The Sweeper',grit:0,combo:3,tag:'Forty years of sweeping this yard.',yard:0,sc:1,bulk:1.05,spd:85,run:250,rest:[.45,.85],flee:[.35,.6],near:150,aa:.05,read:0,
  look:{skin:'#e2b98f',top:'#7a6a55',top2:'long',trim:'#4d4438',robe:34,pants:'#4d4438',belt:'#c9b79a',hair:'#dcdcdc',style:'bun',mustache:'#eeeeee',browc:'#dcdcdc'},weapon:{type:'broom',len:64},
  moves:[mv(TH,{n:'Broom jab',pre:.26,hold:.4,dx:14,rng:[70,172],k:4}),mv(LW,{n:'Broom sweep',pre:.3,hold:.42,wa:-32,rng:[70,162],k:2}),mv(SHV,{n:'Shove',hit:'hf',pre:.2,hold:.3,dx:8,push:520,rng:[0,62],k:5}),
   mv(RUNP,{n:'Broom charge',pre:.5,hold:1.0,slide:400,slideT:.85,act:.85,wa:-12,rng:[280,720],k:2,cd:3})]},
 {name:'Sparrow',grit:0,combo:3,tag:'Catch me if you can.',yard:0,sc:.92,bulk:.85,spd:175,run:300,rest:[.3,.6],flee:[.45,.8],keep:300,hop:.85,aa:.1,read:.2,
  look:{skin:'#f0c9a0',top:'#c2452d',top2:'short',trim:'#f2d16b',pants:'#2f3a55',legs:'tight',belt:'#f2d16b',hair:'#1c1a22',style:'buns',wrap:'#f2d16b'},
  moves:[mv(TW,{n:'High dart',lv:'h',pre:.16,hold:.3,hit:null,proj:{kind:'dart',h:118,v:235,lv:'h'},rng:[150,800],k:3,cd:.55}),mv(TW,{n:'Middle dart',pre:.16,hold:.3,hit:null,proj:{kind:'dart',h:74,v:235,lv:'m'},rng:[150,800],k:3,cd:.55}),
   mv(TWL,{n:'Low dart',lv:'l',pre:.16,hold:.3,hit:null,proj:{kind:'dart',h:22,v:235,lv:'l'},rng:[150,800],k:3,cd:.55,cr:1}),hk('fK',{rng:[0,82],k:8,push:420})]},
 {name:'Twin Sticks',grit:0.5,combo:3,tag:'Two hands. Twice the trouble.',yard:0,sc:1,bulk:.95,spd:185,run:300,rest:[.06,.2],flee:[.3,.5],near:56,hop:.3,aa:0.35,read:.35,
  look:{skin:'#c99a6b',top:'#2e6f8e',top2:'vest',trim:'#e8e2d0',pants:'#1f2a33',belt:'#e8e2d0',hair:'#1c1a22',style:'band',bandc:'#e8e2d0',wrap:'#e8e2d0'},weapon:{type:'sticks',len:24},
  moves:[mv({lv:'h',w:P.stand,s:H.fP.s},{n:'High stick',pre:.08,hold:.2,dx:10,rng:[0,90],k:4}),mv({lv:'m',w:P.stand,s:mk(24,[78,84],[10,95],LSTEP)},{n:'Middle stick',pre:.08,hold:.2,dx:10,rng:[0,88],k:4})]},
 {name:'The Smith',grit:1,combo:3,tag:'Hit me all day. I work with anvils.',yard:0,sc:1.14,bulk:1.4,spd:88,run:245,rest:[.45,.85],flee:[.2,.35],near:100,aa:0,read:.3,armor:1,
  look:{skin:'#b9825a',top:'#5a3d2a',top2:'bare',pants:'#3a3a3a',belt:'#8a5a2b',hair:'#1c1a22',style:'bald',beard:'#1c1a22',apron:'#7a4a2a',wrap:'#3a2a22'},weapon:{type:'hammer',len:36},
  moves:[mv(OH,{n:'Hammer drop',pre:.34,hold:.5,dx:16,dmg:2,rng:[36,128],k:4}),mv(SHV,{n:'Belly bump',hit:'sh',r:22,pre:.14,hold:.3,dx:10,push:560,rng:[0,58],k:5}),
   mv(RUNP,{n:'Shoulder charge',hit:'sh',r:20,pre:.34,hold:.75,slide:270,slideT:.5,act:.5,push:480,rng:[130,340],k:2,cd:2})]},
 {name:'The Night Watch',grit:0,combo:3,tag:'Ten apprentices. All at once.',yard:0,crowd:10,sc:.95,bulk:.9,spd:185,run:300,rest:[.1,.3],near:52,aa:0,read:0,
  look:{skin:'#d9a878',top:'#3d4a7a',top2:'short',trim:'#1f2a44',pants:'#22252e',belt:'#e8e2d0',hair:'#1c1a22',style:'cap'},
  moves:[mv({lv:'h',w:P.stand,s:H.fP.s},{n:'Punch',hit:'hf',pre:.16,hold:.32,dx:10,rng:[0,66],k:3}),hk('dK',{pre:.18,hold:.34,rng:[0,76],k:2})]},
 {name:'Silk',grit:0.3,combo:3,tag:'You will not get close enough to bow.',yard:1,sc:.98,bulk:.85,spd:100,run:290,rest:[.5,.9],flee:[.5,.8],keep:185,aa:0.4,read:.5,
  look:{skin:'#f0c9a0',top:'#8e4aa8',top2:'long',trim:'#f2d16b',robe:44,pants:'#e8e2d0',belt:'#f2d16b',hair:'#1c1a22',style:'long'},weapon:{type:'ribbon',len:112},
  moves:[mv(SL,{n:'High lash',pre:.3,hold:.46,rng:[110,222],k:3}),mv(LW,{n:'Low lash',pre:.32,hold:.46,wa:-20,rng:[100,214],k:3}),hk('fK',{pre:.12,rng:[0,78],k:7,push:460})]},
 {name:'The Crab',grit:1,combo:9,tag:'Knock all you like. Nobody is home.',yard:1,sc:1,bulk:1.2,spd:112,rest:[.3,.6],near:78,aa:0.6,read:.6,shield:1,stand:mk(8,[30,112],[72,104],LS),
  look:{skin:'#c99a6b',top:'#a8322d',top2:'short',trim:'#f2d16b',pants:'#3a2a22',belt:'#1c1a22',hair:'#1c1a22',style:'helmet',wrap:'#6b7280'},weapon:{type:'club',len:28},
  moves:[mv(SL,{n:'Club swing',pre:.2,hold:.4,dx:10,rng:[0,100],k:4}),mv(LW,{n:'Low club',pre:.24,hold:.42,wa:-30,rng:[30,108],k:3}),
   mv({lv:'m',w:mk(10,[20,110],[40,110],LLOW),s:mk(30,[10,100],[85,92],[40,-10,-40,-30])},{n:'Shield bash',hit:'hb',r:20,pre:.22,hold:.5,slide:240,slideT:.26,act:.26,push:480,rng:[86,210],k:3,cd:1.4})]},
 {name:'Crane',grit:0.2,combo:2,tag:'The sky is my half of the yard.',yard:1,sc:.98,bulk:.85,spd:190,run:310,rest:[.3,.55],flee:[.45,.75],keep:285,hop:.9,aa:0.4,read:.6,
  look:{skin:'#f0c9a0',top:'#f1ead6',top2:'long',trim:'#1f2a33',pants:'#1f2a33',legs:'tight',belt:'#c2452d',hair:'#1c1a22',style:'topknot'},weapon:{type:'fan',len:20},
  moves:[mv(TW,{n:'Fan throw',pre:.16,hold:.3,hit:null,proj:{kind:'fan',max:3},rng:[150,800],k:4,cd:.7}),hk('dK',{pre:.12,rng:[0,90],k:8})]},
 {name:'Lantern',grit:0.6,combo:2,tag:'Mind your feet. And your eyebrows.',yard:1,sc:1.02,bulk:1,spd:215,run:310,rest:[.08,.22],flee:[.35,.6],near:120,hop:.5,aa:0.55,read:.7,
  look:{skin:'#d9a878',top:'#d98a2b',top2:'vest',trim:'#a8322d',robe:38,pants:'#6b3a1c',belt:'#a8322d',hair:'#1c1a22',style:'bald',beads:1},weapon:{type:'staff',len:60},
  moves:[mv(TH,{n:'Staff jab',pre:.12,hold:.26,dx:16,rng:[60,160],k:4}),mv(LW,{n:'Staff sweep',pre:.14,hold:.28,wa:-32,rng:[60,152],k:3}),
   hk('ufK',{n:'Vault kick',w:P.crouch,pre:.12,air:[310,-640],rng:[175,370],k:2,cd:1.3}),mv(TW,{n:'Fire pot',pre:.2,hold:.34,hit:null,proj:{kind:'pot'},rng:[230,800],k:1,cd:3})]},
 {name:'Saber',grit:0.8,combo:2,tag:'One step. One cut. Next.',yard:1,sc:1.04,bulk:.95,spd:205,run:300,rest:[.08,.22],flee:[.3,.5],near:120,hop:.4,aa:.9,read:.85,
  look:{skin:'#d9a878',top:'#22252e',top2:'long',trim:'#a8322d',robe:40,pants:'#22252e',belt:'#a8322d',hair:'#1c1a22',style:'tail',scar:1},weapon:{type:'saber',len:58},
  moves:[mv(TH,{n:'Lunge',pre:.16,hold:.3,dx:60,rng:[100,218],k:4}),mv(SL,{n:'High cut',pre:.12,hold:.28,dx:14,rng:[40,148],k:3}),mv(LW,{n:'Low cut',pre:.14,hold:.3,wa:-32,dx:10,rng:[40,152],k:3}),
   mv(SL,{n:'Flash step',pre:.22,hold:.36,slide:780,slideT:.2,act:.2,pass:1,rng:[160,340],k:2,cd:1.5})]},
 {name:'Your Shadow',grit:1,combo:2,tag:'Everything you know, I know.',yard:2,sc:1,bulk:1,spd:228,run:300,rest:[.04,.14],flee:[.25,.4],near:70,hop:.6,aa:0.85,read:1,jump:1,
  look:{skin:'#3a3550',top:'#1a1826',top2:'vest',trim:'#7fe0c0',pants:'#1a1826',cuff:'#7fe0c0',belt:'#7fe0c0',hair:'#1a1826',style:'band',bandc:'#7fe0c0',glow:'#7fe0c0',shoe:'#0f0d16'},
  moves:[hk('fK',{pre:.06,hold:.22,rng:[30,98],k:4}),hk('dK',{pre:.06,hold:.22,rng:[30,96],k:3}),hk('uK',{pre:.07,hold:.22,rng:[20,86],k:2}),hk('fP',{pre:.05,hold:.2,rng:[0,76],k:3}),
   hk('dfK',{pre:.08,rng:[110,215],k:2,cd:.6}),hk('ufK',{pre:.08,rng:[170,380],k:3,cd:.7})]}];
const HERO={name:'You',sc:1,bulk:1,spd:235,look:{skin:'#e8b88a',top:'#2f9e77',top2:'vest',trim:'#ffc83d',pants:'#f1ead6',cuff:'#2f9e77',belt:'#c2452d',hair:'#1c1a22',style:'band',bandc:'#c2452d',wrap:'#c2452d'}};
const JV=900,JX=320;

function fighter(ch,x,face,isP){return{ch,x,air:0,vx:0,vy:0,face,pose:(ch.stand||P.stand).slice(),st:'idle',t2:0,mv:null,mt:0,pre:0,done:false,struck:false,hp:isP?HP:ch.crowd?1:HP,inv:0,isP,walk:0,flash:0,blockT:0,anim:0,ai:{rest:.15,flee:0,cd:0,combo:0,last:-9}}}
function newBout(idx,loop,seed){
 let s=(seed>>>0)||1;const R=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296},c=C[idx];
 const F={p:fighter(HERO,300,1,true),foes:[],idx,loop:loop||0,R,t:0,phase:'intro',stop:0,proj:[],fire:[],ev:[],score:0,hits:0,taken:0,winner:null,kt:0,result:null,ch:c,ehp:HP,spawn:.2,side:1};
 if(!c.crowd)F.foes.push(fighter(c,500,-1,false));
 return F;
}
const ev=(F,k,o)=>F.ev.push(Object.assign({k},o||{}));
const free=f=>f.st==='idle'||f.st==='walk'||f.st==='crouch';
function nearest(F,f){if(!f.isP)return F.p;let b=null,bd=1e9;for(const e of F.foes){if(e.st==='gone'||e.st==='run'||e.st==='down'||e.st==='fall')continue;const d=Math.abs(e.x-f.x);if(d<bd){bd=d;b=e}}return b}
function start(F,f,m){f.st='atk';f.mv=m;f.mt=0;f.done=false;f.struck=false;f.pre=f.isP?0:(m.pre||0)/(1+.15*F.loop)}
function strike(F,f){const m=f.mv;f.struck=true;if(m.dx)f.x+=f.face*m.dx;if(m.air){f.vx=m.air[0]*f.face;f.vy=m.air[1];f.air=Math.max(f.air,1)}if(m.proj)throwIt(F,f,m.proj);if(f.isP)ev(F,'swing',{kick:m.hit==='ff'});else ev(F,'eswing')}
function control(F,f,inp,dt){
 const o=nearest(F,f),ch=f.ch;if(f.inv>0)f.inv-=dt;if(f.flash>0)f.flash-=dt;if(f.blockT>0)f.blockT-=dt;f.anim+=dt;
 const stand=ch.stand||P.stand;
 if(f.st==='atk'){
  const m=f.mv;f.mt+=dt;
  if(f.mt<f.pre){f.pose=m.w||stand;return}
  if(!f.struck)strike(F,f);
  f.pose=m.s;if(m.slide&&f.mt<f.pre+(m.slideT||m.hold))f.x+=f.face*m.slide*dt;
  if(!((m.air||m.inAir)&&f.air>0)&&f.mt>=f.pre+m.hold){f.st='idle';f.mv=null;f.pose=m.cr&&inp.d?P.crouch:stand;if(!f.isP){const r=ch.rest;f.ai.rest=(r[0]+(r[1]-r[0])*F.R())}}
  return;
 }
 if(f.st==='hit'){f.t2-=dt;f.pose=P.hit;if(f.t2<=0)f.st=f.air>0?'jump':'idle';return}
 if(f.st==='fall'){f.pose=P.fall;return}
 if(f.st==='down'){f.pose=Math.floor(f.anim*7)%2?P.downA:P.downB;return}
 if(f.st==='win'){f.pose=f.air>0?P.winA:P.winB;const beat=Math.floor(f.anim*2.2)%2===0;if(f.air<=0&&beat&&!f.hopped){f.vy=-520;f.air=1;f.hopped=true}else if(f.air<=0&&!beat)f.hopped=false;return}
 if(f.st==='run'){f.pose=Math.floor(f.anim*10)%2?P.walkA:P.walkB;f.x+=f.face*ch.run*dt;if(f.x<XMIN-70||f.x>XMAX+70)f.st='gone';return}
 if(f.st==='jump'){f.pose=P.jump;if(F.phase==='fight'&&(inp.p||inp.k)&&f.isP){start(F,f,inp.k?H.airK:H.airP)}return}
 if(F.phase!=='fight'){f.st='idle';f.pose=stand;return}
 if(o&&Math.abs(o.x-f.x)>6)f.face=o.x>f.x?1:-1;
 const fw=f.face>0?inp.r:inp.l,bk=f.face>0?inp.l:inp.r;
 if(inp.mv){start(F,f,inp.mv);return}
 if(inp.p||inp.k){const key=(inp.u?'u':inp.d?'d':'')+(fw?'f':bk?'b':'');start(F,f,H[(key===''||key==='f'?'f':key)+(inp.p?'P':'K')]);return}
 // a very short squat before the jump, so Up with a button pressed a moment later still gives the Up move
 if(inp.u){f.jsq=(f.jsq||0)+dt;if(!f.isP||f.jsq>=.06){f.jsq=0;f.st='jump';f.vy=-JV*(ch.jump||(f.isP?1:.8));f.vx=(fw?JX:bk?-JX:0)*f.face*(f.isP?1:.85);f.air=1;f.pose=P.jump;if(f.isP)ev(F,'jump')}else{f.st='idle';f.pose=P.crouch}return}
 f.jsq=0;
 if(inp.d){f.st='crouch';f.pose=P.crouch;return}
 if(fw||bk){f.st='walk';const v=inp.run?ch.run:ch.spd;f.x+=f.face*(fw?1:-(f.isP?.9:1))*v*dt;f.walk+=dt;const wp=Math.floor(f.walk*(v>150?10:7))%2?P.walkA:P.walkB;f.pose=ch.stand?[...ch.stand.slice(0,5),...wp.slice(5)]:wp;return}
 f.st='idle';f.pose=stand;
}
function physics(F,f,dt){
 if(f.air>0||f.vy<0){f.vy+=G*dt;f.air-=f.vy*dt;f.x+=f.vx*dt;
  if(f.air<=0){f.air=0;f.vy=0;if(f.st==='jump')f.st='idle';else if(f.st==='fall'){f.st='down';f.anim=0;ev(F,'thud',{x:f.x})}else if(f.st==='atk'&&f.mv&&(f.mv.air||f.mv.inAir)){f.mt=Math.max(f.mt,f.pre+f.mv.hold-(f.isP?.15:.08));f.done=true;f.landed=F.t}if(f.st!=='hit')f.vx=0}}
 else if(f.st==='hit'||f.st==='down'){f.x+=f.vx*dt;f.vx*=Math.pow(.0006,dt)}
 if(f.st==='down'||f.st==='fall'){const m=70;if(f.x<XMIN+m&&f.face>0||f.x>XMAX-m&&f.face<0){f.x=Math.max(XMIN+m*(f.face>0?1:0),Math.min(XMAX-m*(f.face<0?1:0),f.x));f.vx=0}}
 if(f.st!=='run'&&f.st!=='gone')f.x=Math.max(XMIN,Math.min(XMAX,f.x));
}
function throwIt(F,f,pr){
 const J=joints(f),o=F.p,n=pr.kind==='dart'&&F.loop>0?2:1;
 for(let i=0;i<n;i++){
  if(pr.kind==='pot'){const T=.8,tx=Math.max(XMIN,Math.min(XMAX,o.x+(F.R()-.5)*60));F.proj.push({kind:'pot',x:J.hf[0],y:J.hf[1],vx:(tx-J.hf[0])/T,vy:-(GY-J.hf[1])/T-900*T/2,g:900,r:9,own:f,sp:0})}
  else if(pr.kind==='fan')F.proj.push({kind:'fan',x:J.hf[0],y:J.hf[1],vx:f.face*70,vy:-210,g:0,r:11,own:f,sp:0,rise:.42});
  else F.proj.push({kind:'dart',lv:i?(pr.lv==='h'?'l':'h'):pr.lv,x:J.hf[0],y:GY-(i?(pr.lv==='h'?22:118):pr.h),vx:f.face*pr.v*(1+.1*F.loop),vy:0,g:0,r:7,own:f,sp:0})}
 ev(F,'throw',{kind:pr.kind});
}
function hitPoints(f,J){
 const m=f.mv,h=m.hit;if(!h)return[];
 if(h==='hf')return[J.hf,J.ef];if(h==='hb')return[J.hb,J.eb];if(h==='sh')return[J.sh,J.hip];if(h==='ff')return[J.ftf,[(J.ftf[0]+J.knf[0])/2,(J.ftf[1]+J.knf[1])/2]];
 if(h==='wt'&&J.wt){const a=J.hf,b=J.wt;return[b,[a[0]+(b[0]-a[0])*.66,a[1]+(b[1]-a[1])*.66],[a[0]+(b[0]-a[0])*.33,a[1]+(b[1]-a[1])*.33],a]}
 return[J.hf];
}
const active=f=>{if(f.st!=='atk'||f.done||f.mt<f.pre)return false;const m=f.mv;return f.mt<f.pre+m.act||((m.air||m.inAir)&&f.air>0)};
function damage(F,a,d,m,x,y){
 const dmg=m&&m.dmg||1,dir=a?a.face:(d.face*-1);F.stop=.06;ev(F,'hit',{x,y,byP:!!(a&&a.isP),dmg,heavy:dmg>1||(m&&m.pts>=500)});
 if(a&&a.isP&&m){F.score+=m.pts;F.hits++;ev(F,'pts',{x,y:y-20,pts:m.pts,n:m.n})}
 if(d.isP){F.taken++;d.hp=Math.max(0,d.hp-dmg)}else{F.ehp=Math.max(0,F.ehp-dmg);d.hp=F.ch.crowd?0:F.ehp}
 if(d.isP?d.hp<=0:F.ehp<=0){d.st='fall';d.mv=null;d.vy=-620;d.vx=dir*230;d.air=Math.max(d.air,1);d.inv=9;if(F.phase==='fight'){F.phase='ko';F.kt=0;F.winner=d.isP?(a&&!a.isP?a:F.foes[0]):F.p;F.loser=d;ev(F,'ko',{pWin:!d.isP})}return}
 if(F.ch.crowd&&!d.isP){d.st='run';d.mv=null;d.face=dir;d.inv=9;d.flash=.2;F.spawn=Math.min(F.spawn,.25);return}
 if(!d.isP&&d.st==='atk'&&d.ch.grit>0&&d.mt>=d.pre*(1-d.ch.grit)&&d.mt<d.pre+d.mv.act+.04){d.flash=.18;d.inv=.14;ev(F,'armor',{x,y});return}
 d.flash=.2;if(d.air>0)d.vy=Math.min(d.vy,-260);
 if(d.isP){d.st='hit';d.mv=null;d.t2=.24;d.vx=dir*330;d.inv=.5;return}
 const A=d.ai;A.combo=F.t-A.last<.7?A.combo+1:1;A.last=F.t;
 if(d.ch.shield){d.inv=.25;d.st='hit';d.mv=null;d.t2=.12;d.vx=0;A.rest=.05;return}
 d.st='hit';d.mv=null;d.t2=.2;d.vx=dir*(m&&m.push||300);d.inv=.1;A.rest=0;
 if(A.combo>=(d.ch.combo||3)){A.combo=0;d.inv=.7;A.flee=0;A.escape=true}else if(d.ch.flee){const r=d.ch.flee;A.flee=r[0]+(r[1]-r[0])*F.R();A.fleeInv=true}
}
function strikes(F,a,d){
 if(!active(a))return;const J=joints(a),pts=hitPoints(a,J),m=a.mv,r=m.r||10;
 if(a.isP)for(let i=F.proj.length-1;i>=0;i--){const pj=F.proj[i];if(pts.some(q=>Math.hypot(q[0]-pj.x,q[1]-pj.y)<r+pj.r+8)){F.proj.splice(i,1);F.score+=300;ev(F,'clink',{x:pj.x,y:pj.y});ev(F,'pts',{x:pj.x,y:pj.y-16,pts:300,n:'Knocked away'})}}
 if(!d||d.st==='fall'||d.st==='down'||d.st==='run'||d.st==='gone'||d.inv>0)return;
 if(m.lv==='h'&&(d.st==='crouch'||d.st==='atk'&&d.mv.cr&&d.mt>=d.pre))return;if(m.lv==='l'&&d.air>22||m.lv==='m'&&d.air>40&&a.air<=0)return;
 const b=hurt(d);
 for(const q of pts){if(q[0]>b.x0-r&&q[0]<b.x1+r&&q[1]>b.y0-r&&q[1]<b.y1+r*.4){
   if(d.ch.shield&&d.st!=='atk'&&d.st!=='hit'&&m.lv!=='l'&&(a.x-d.x)*d.face>0){a.done=true;d.blockT=.25;a.x-=a.face*24;F.stop=.05;d.ai.rest=Math.min(d.ai.rest,.08);ev(F,'block',{x:q[0],y:q[1]});return}
   a.done=true;damage(F,a,d,m,q[0],Math.max(b.y0,Math.min(b.y1,q[1])));return}}
}
/* ---------- how a master decides what to do ---------- */
function brain(F,e,dt){
 const p=F.p,c=e.ch,A=e.ai,inp={},R=F.R,sp=1+.2*F.loop;if(!free(e))return inp;
 const d=Math.abs(p.x-e.x),tw=e.x<p.x?'r':'l',aw=e.x<p.x?'l':'r',cornered=(e.x<XMIN+46&&p.x>e.x)||(e.x>XMAX-46&&p.x<e.x);
 A.cd-=dt;
 if(A.escape){A.escape=false;A.flee=0;if(cornered||R()<.5){inp.u=1;inp[tw]=1;return inp}A.flee=.45}
 if(A.fleeInv){A.fleeInv=false;e.inv=Math.max(e.inv,.3)}
 if(A.flee>0){A.flee-=dt;if(cornered){A.flee=0;A.rest=.1+R()*.15;if(c.hop&&R()<c.hop){inp.u=1;inp[tw]=1;return inp}}else{inp[aw]=1;inp.run=1;return inp}}
 const low=p.st==='crouch'||p.st==='atk'&&p.mv.cr,up=p.air>40,smart=R()<(c.read||0);
 const pick=o=>{let tot=0;for(const m of o)tot+=m.k;let r=R()*tot;for(const m of o){r-=m.k;if(r<=0)return m}return o[0]};
 const usable=m=>d>=m.rng[0]&&d<=m.rng[1]&&(!m.cd||A.cd<=0)&&!(m.proj&&m.proj.max&&F.proj.filter(q=>q.kind===m.proj.kind).length>=m.proj.max);
 // a jumper coming in: the sharper masters answer with a high strike or step out
 if(up&&d<170&&(p.x-e.x)*p.vx<0&&!A.sawJump){A.sawJump=true;if(R()<c.aa){const hi=c.moves.filter(m=>m.hit&&m.lv==='h'&&!m.slide&&d<=m.rng[1]+30);if(hi.length&&R()<.6){inp.mv=pick(hi);return inp}A.flee=.26;A.rest=0;inp[aw]=1;inp.run=1;return inp}}
 if(!up)A.sawJump=false;
 if(p.st==='atk'&&p.air<=0&&(p.mt>p.mv.act||F.t-(p.landed||-9)<.1)&&!A.pun){A.pun=true;if(R()<(c.read||0)+.25){A.rest=0;A.flee=0}}else if(p.st!=='atk')A.pun=false;
 // a low strike coming: the sharper masters hop it
 if(p.st==='atk'&&p.mv.lv==='l'&&p.mt<.05&&d<110&&!A.sawLow){A.sawLow=true;if(c.hop&&R()<(c.read||0)*.6){inp.u=1;if(R()<.5)inp[aw]=1;return inp}}else if(p.st!=='atk')A.sawLow=false;
 if(A.rest>0){A.rest-=dt*sp;if(c.keep){if(d<c.keep-50&&!cornered){inp[aw]=1}else if(d<c.keep-50&&cornered&&c.hop&&R()<c.hop*dt*3){inp.u=1;inp[tw]=1}else if(d>c.keep+70)inp[tw]=1}else if(d>(c.near||80))inp[tw]=1;return inp}
 let opts=c.moves.filter(usable);if(smart){const o2=opts.filter(m=>!(low&&m.lv==='h')&&!(up&&m.lv!=='h'&&!m.proj));if(o2.length||up)opts=o2}
 if(opts.length){const m=pick(opts);if(m.cd)A.cd=m.cd/sp;inp.mv=m;return inp}
 if(c.keep){if(d<c.keep-50){if(!cornered)inp[aw]=1;else if(c.hop&&R()<c.hop*dt*4){inp.u=1;inp[tw]=1}}else if(d>c.keep+70)inp[tw]=1}else inp[tw]=1;
 return inp;
}
function step(F,inp,dt){
 if(F.stop>0){F.stop-=dt;return}
 F.t+=dt;const p=F.p;
 if(F.phase==='intro'&&F.t>1.6){F.phase='fight';ev(F,'go')}
 // the Night Watch: apprentices run in from both sides, two at a time; one hit sends each one running
 if(F.ch.crowd&&F.phase==='fight'){F.spawn-=dt;const alive=F.foes.filter(e=>e.st!=='run'&&e.st!=='gone').length,coming=F.foes.filter(e=>e.st!=='gone').length;
  if(F.spawn<=0&&alive<Math.min(2+F.loop,F.ehp)&&coming<4){F.side=F.R()<.6?-F.side:F.side;const e=fighter(F.ch,F.side>0?XMAX+50:XMIN-50,-F.side,false);e.st='walk';e.ai.rest=0;e.enter=true;F.foes.push(e);F.spawn=.55+F.R()*.7}}
 control(F,p,F.phase==='fight'?inp:{},dt);
 for(const e of F.foes){if(e.enter){e.x+=(p.x>e.x?1:-1)*e.ch.run*.7*dt;e.face=p.x>e.x?1:-1;e.pose=Math.floor(e.anim*10)%2?P.walkA:P.walkB;e.anim+=dt;if(e.x>XMIN&&e.x<XMAX){e.enter=false;e.st='idle'}continue}control(F,e,F.phase==='fight'?brain(F,e,dt):{},dt)}
 physics(F,p,dt);for(const e of F.foes)if(!e.enter)physics(F,e,dt);
 F.foes=F.foes.filter(e=>e.st!=='gone');
 for(const e of F.foes){if(e.enter||e.st==='run'||e.st==='down'||e.st==='fall'||p.st==='down'||p.st==='fall')continue;if(e.st==='atk'&&e.mv.pass&&e.mt>=e.pre)continue;
  if(p.air<=0&&e.air<=0){const gap=32,dx=e.x-p.x;if(Math.abs(dx)<gap){const push=(gap-Math.abs(dx))/2,s=dx>=0?1:-1;p.x-=s*push;e.x+=s*push;p.x=Math.max(XMIN,Math.min(XMAX,p.x));e.x=Math.max(XMIN,Math.min(XMAX,e.x))}}}
 if(F.phase==='fight'||F.phase==='ko'){for(const e of F.foes){if(!e.enter){strikes(F,p,e);strikes(F,e,p)}}if(!F.foes.length)strikes(F,p,null)}
 for(let i=F.proj.length-1;i>=0;i--){const pj=F.proj[i];pj.sp+=dt;
  if(pj.kind==='fan'&&pj.rise>0){pj.rise-=dt;pj.vy+=500*dt;if(pj.rise<=0){const tx=p.x,ty=GY-118-p.air,dx=tx-pj.x,dy=ty-pj.y,l=Math.hypot(dx,dy)||1,v=300*(1+.1*F.loop);pj.vx=dx/l*v;pj.vy=dy/l*v}}
  pj.vy+=pj.g*dt;pj.x+=pj.vx*dt;pj.y+=pj.vy*dt;
  if(pj.y>=GY-4){if(pj.kind==='pot'){F.fire.push({x:pj.x,t:.7});ev(F,'burst',{x:pj.x})}F.proj.splice(i,1);continue}
  if(pj.x<XMIN-60||pj.x>XMAX+60||pj.y<60){F.proj.splice(i,1);continue}
  if(F.phase==='fight'&&p.inv<=0&&p.st!=='fall'&&p.st!=='down'&&!(pj.lv==='h'&&(p.st==='crouch'||p.st==='atk'&&p.mv.cr))&&!(pj.lv==='l'&&p.air>22)&&!(pj.lv==='m'&&p.air>40)){const b=hurt(p);if(pj.x>b.x0-pj.r&&pj.x<b.x1+pj.r&&pj.y>b.y0-pj.r&&pj.y<b.y1+pj.r){F.proj.splice(i,1);damage(F,null,p,null,pj.x,pj.y);if(p.st==='hit')p.vx=Math.sign(pj.vx||1)*260}}}
 for(let i=F.fire.length-1;i>=0;i--){const fl=F.fire[i];fl.t-=dt;if(fl.t<=0){F.fire.splice(i,1);continue}if(F.phase==='fight'&&p.inv<=0&&p.air<18&&p.st!=='down'&&p.st!=='fall'&&Math.abs(p.x-fl.x)<30){damage(F,null,p,null,p.x,GY-30);if(p.st==='hit')p.vx=(p.x>=fl.x?1:-1)*260}}
 if(F.phase==='ko'){F.kt+=dt;const w=F.winner;for(const e of F.foes)if(e!==F.loser&&e!==w&&F.ch.crowd&&e.st!=='run'){e.st='run';e.face=e.x>p.x?1:-1}
  if(F.kt>.7&&w&&w.st!=='win'&&w.air<=0&&(w.isP?w.hp>0:true)&&w.st!=='run'){w.st='win';w.mv=null;w.anim=0;w.vy=0}
  if(F.kt>2.8){F.phase='done';F.result=p.hp>0&&F.ehp<=0?'win':'lose';if(F.result==='win'){F.bonus=p.hp*300+(F.taken===0?5000:0);F.perfect=F.taken===0}}}
}
return{GY,XMIN,XMAX,HP,LEN,P,H,MOVELIST,C,HERO,joints,hurt,newBout,step,active,mk};
})();
if(typeof module!=='undefined')module.exports=KF;
