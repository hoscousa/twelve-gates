/* Tactical Bearings: the rules of a duel. No drawing here. One call to step() is one sixtieth of a second.
   Everything that decides a fight lives in one plain object (made by newMatch), and the rules use only sums, products and square roots,
   so two machines given the same buttons reach exactly the same fight. That is what lets two players duel online. */
export const FPS=60,RAD=8.5,L=1,R=2,U=4,D=8,A=16,B=32,C=64,S=128;
const G_=22/3600,HPB=170;
/* the ten fighters: weapon reach, how heavy it hits, extra wind-up, walking speed (metres a second), health, and the special */
export const BEARS=[
 {id:'chainsaw',name:'RIPSAW',wn:'Chainsaw',reach:2.0,pow:1.0,slow:0,spd:3.0,hp:HPB,sp:'rush',spn:'Rev Rush',tag:'Rushes in with the saw running'},
 {id:'hammer',name:'MAUL',wn:'Sledgehammer',reach:2.1,pow:1.25,slow:4,spd:2.6,hp:HPB+12,sp:'wave',spn:'Shockwave',tag:'Slow, heavy, shakes the floor'},
 {id:'buzzsaw',name:'SPROCKET',wn:'Buzz saw',reach:1.9,pow:1.0,slow:-1,spd:3.15,hp:HPB-6,sp:'blade',spn:'Sawblade',tag:'Quick hands, throws a spinning blade'},
 {id:'harpoon',name:'BARB',wn:'Harpoon',reach:2.35,pow:.88,slow:0,spd:3.0,hp:HPB-6,sp:'hook',spn:'Reel In',tag:'Longest reach, hooks you and pulls you in'},
 {id:'rocket',name:'BOOMER',wn:'Rocket launcher',reach:2.0,pow:1.0,slow:1,spd:2.75,hp:HPB,sp:'rocket',spn:'Seeker',tag:'A rocket that follows you'},
 {id:'flamethrower',name:'CINDER',wn:'Flamethrower',reach:2.0,pow:1.0,slow:0,spd:3.0,hp:HPB,sp:'flame',spn:'Burner',tag:'Holds a wall of fire in front'},
 {id:'shotgun',name:'BUCK',wn:'Shotgun',reach:1.9,pow:1.0,slow:0,spd:3.0,hp:HPB,sp:'blast',spn:'Buckshot',tag:'Wide blast, worst up close'},
 {id:'cannon',name:'MORTAR',wn:'Cannon',reach:2.0,pow:1.15,slow:3,spd:2.6,hp:HPB+10,sp:'ball',spn:'Cannonball',tag:'One shot that carries you to the wall'},
 {id:'piledriver',name:'RAMROD',wn:'Pile driver',reach:1.95,pow:1.3,slow:2,spd:2.85,hp:HPB+12,sp:'ram',spn:'Breaker',tag:'A ram no guard can stop'},
 {id:'flail',name:'THISTLE',wn:'Flail',reach:2.4,pow:1.05,slow:2,spd:2.9,hp:HPB,sp:'whirl',spn:'Whirl',tag:'Spins the ball all the way round'}];
/* the moves every bear has. lv: h high (ducked under), m mid (hits a ducker), l low (blocked only crouching), t throw, u cannot be blocked.
   su wind-up frames, ac frames it can land, rec frames after. oh/ob: who moves first after a hit / a block (plus is the attacker). */
export const MOVES={
 jab:{n:'Paw jab',clip:'jab',lv:'h',su:10,ac:2,rec:15,dmg:7,rng:1.6,wid:.5,oh:8,ob:1,push:.25,chain:{A:['jab2',13,25]}},
 jab2:{n:'Straight',clip:'straight',lv:'h',su:11,ac:2,rec:19,dmg:10,rng:1.8,wid:.5,oh:6,ob:-3,push:.4,chain:{C:['ender',15,30]}},
 ender:{n:'Weapon ender',clip:'slash',lv:'m',w:1,su:16,ac:3,rec:27,dmg:16,rng:2.15,up:1.3,wid:.9,ob:-12,push:1.3,kd:1,heavy:1},
 elbow:{n:'Elbow',clip:'elbow',lv:'m',su:14,ac:2,rec:20,dmg:13,rng:1.65,wid:.5,oh:5,ob:-5,push:.4},
 upper:{n:'Uppercut',clip:'upper',lv:'m',su:15,ac:3,rec:27,dmg:13,rng:1.55,up:1.4,wid:.5,ob:-13,launch:8.4,heavy:1},
 kick:{n:'Front kick',clip:'kick',lv:'m',su:14,ac:3,rec:22,dmg:14,rng:1.95,wid:.5,oh:3,ob:-8,push:.5,chkd:1,chain:{B:['knee',17,32]}},
 knee:{n:'Knee',clip:'knee',lv:'m',su:15,ac:3,rec:22,dmg:12,rng:2.1,wid:.5,oh:6,ob:-10,push:.5},
 hikick:{n:'High kick',clip:'hikick',lv:'h',su:13,ac:3,rec:26,dmg:18,rng:1.85,up:1.4,wid:.7,oh:8,ob:-9,push:.7,chkd:1},
 round:{n:'Roundhouse',clip:'round',lv:'h',su:20,ac:4,rec:28,dmg:24,rng:2.0,up:1.3,wid:9,ob:-6,push:1.4,kd:1,homing:1,heavy:1},
 sweep:{n:'Sweep',clip:'sweep',lv:'l',su:20,ac:3,rec:30,dmg:14,rng:1.85,wid:1.6,ob:-18,kd:1},
 slash:{n:'Weapon slash',clip:'slash',lv:'m',w:1,su:17,ac:3,rec:25,dmg:20,rng:2.15,up:1.3,wid:1.0,oh:4,ob:-9,push:.9,heavy:1},
 thrust:{n:'Weapon thrust',clip:'thrust',lv:'m',w:1,su:19,ac:3,rec:27,dmg:22,rng:2.9,lmax:1.2,wid:.45,oh:2,ob:-12,push:1.6,chkd:1,heavy:1},
 smash:{n:'Overhead smash',clip:'smash',lv:'m',w:1,su:24,ac:3,rec:30,dmg:27,rng:2.1,up:1.4,wid:.7,ob:-11,kd:1,push:.8,heavy:1},
 slam:{n:'Ground slam',clip:'slam',lv:'m',w:1,su:30,ac:4,rec:34,dmg:30,rng:2.0,wid:.9,ob:2,bounce:6.6,ground:1,heavy:1},
 grab:{n:'Throw',clip:'shove',lv:'t',su:10,ac:3,rec:20,dmg:0,rng:2.0,wid:.9},
 jkick:{n:'Jump kick',clip:'hikick',lv:'m',su:7,ac:14,rec:0,dmg:15,up:9,wid:.6,oh:10,ob:-2,push:.8,air:1},
 rise:{n:'Rising kick',clip:'kick',lv:'m',su:15,ac:3,rec:24,dmg:12,rng:1.8,wid:.8,oh:3,ob:-14,push:1.1},
 /* the ten specials. Each spends a full charge. */
 rush:{n:'Rev Rush',clip:'thrust',sp:1,lv:'m',w:1,su:14,ac:40,rec:24,dmg:7,wid:.7,ob:-14,tick:8,chip:1,run:.11,push:.25,last:{kd:1,push:1.6}},
 wave:{n:'Shockwave',clip:'slam',sp:1,su:26,ac:1,rec:30,shot:{k:'wave',lv:'l',spd:9,life:55,dmg:26,r:.7,launch:6.2,chip:3}},
 blade:{n:'Sawblade',clip:'slash',sp:1,su:16,ac:1,rec:26,shot:{k:'blade',lv:'m',spd:12,life:50,dmg:20,r:.5,oh:16,chip:3,push:.8}},
 hook:{n:'Reel In',clip:'idle',sp:1,aim:1,su:15,ac:1,rec:34,shot:{k:'hook',lv:'m',spd:22,life:23,dmg:10,r:.45,reel:1,chip:2,push:.3}},
 rocket:{n:'Seeker',clip:'idle',sp:1,aim:1,su:22,ac:1,rec:28,shot:{k:'rocket',lv:'m',spd:6.5,life:150,dmg:28,r:.55,launch:7,chip:6,push:1.6,home:.05,boom:1}},
 flame:{n:'Burner',clip:'idle',sp:1,aim:1,lv:'s',su:12,ac:54,rec:22,dmg:4.5,reach:1.3,wid:.95,ob:-8,tick:6,chip:1,push:.12},
 blast:{n:'Buckshot',clip:'idle',sp:1,aim:1,lv:'m',su:16,ac:1,rec:34,dmg:31,reach:3.1,wid:1.5,ob:-10,chip:5,push:1.2,falloff:1,recoil:.5,heavy:1},
 ball:{n:'Cannonball',clip:'idle',sp:1,aim:1,su:20,ac:1,rec:32,recoil:.4,shot:{k:'ball',lv:'m',spd:13,life:45,dmg:30,r:.5,kd:1,chip:5,push:2.6}},
 ram:{n:'Breaker',clip:'thrust',sp:1,lv:'u',w:1,su:25,ac:4,rec:38,dmg:42,rng:3.7,lmax:1.3,up:1.3,wid:.6,push:3.0,kd:1,heavy:1},
 whirl:{n:'Whirl',clip:'slash',sp:1,lv:'m',w:1,su:14,ac:60,rec:30,dmg:7,up:1.3,wid:9,ob:-12,tick:10,chip:1,push:.12,all:1,last:{launch:7}}};
/* Mk II specials: the same ten, improved by a bolt-on part. They are moves in their own right so both machines look up the same numbers. */
const mk=(id,ch,shot)=>{const m=MOVES[id];MOVES[id+'2']=Object.assign({},m,ch,{base:id},shot?{shot:Object.assign({},m.shot,shot)}:null)};
mk('rush',{ac:56,run:.125});mk('wave',null,{spd:12,r:1,dmg:28});mk('blade',null,{spd:15,life:56,dmg:23,oh:20});mk('hook',{su:12},{spd:26,life:27});mk('rocket',null,{spd:7.6,home:.075});
mk('flame',{reach:1.7,ac:62});mk('blast',{reach:3.6,wid:1.8});mk('ball',null,{spd:16,push:3.1,dmg:32});mk('ram',{su:23});mk('whirl',{ac:72,dmg:8});
for(const k in MOVES)MOVES[k].id=k;
/* bolt-on mods. A bear carries at most one on the weapon (slot w) and one on the frame (slot f). only: the one bear it fits. */
export const MODS={
 long:{slot:'w',n:'Extended Reach',t:'A longer weapon that takes a moment more to swing.',reach:.2,slow:1},
 heavy:{slot:'w',n:'Counterweight',t:'Weapon blows land an eighth harder, with a slower wind-up.',pow:1.125,slow:1},
 quick:{slot:'w',n:'Quick Release',t:'Weapon swings start sooner and land a little softer.',pow:.93,slow:-1},
 mk_chainsaw:{slot:'w',only:'chainsaw',n:'Long Bar',t:'Rev Rush charges half as far again.',sp:'rush2'},
 mk_hammer:{slot:'w',only:'hammer',n:'Quake Plate',t:'The Shockwave runs faster and wider.',sp:'wave2'},
 mk_buzzsaw:{slot:'w',only:'buzzsaw',n:'Carbide Teeth',t:'The Sawblade flies faster and bites harder.',sp:'blade2'},
 mk_harpoon:{slot:'w',only:'harpoon',n:'Long Line',t:'Reel In fires sooner and reaches further.',sp:'hook2'},
 mk_rocket:{slot:'w',only:'rocket',n:'Heat Seeker',t:'The Seeker is quicker and turns tighter.',sp:'rocket2'},
 mk_flamethrower:{slot:'w',only:'flamethrower',n:'Wide Nozzle',t:'The Burner reaches further and burns longer.',sp:'flame2'},
 mk_shotgun:{slot:'w',only:'shotgun',n:'Long Barrel',t:'Buckshot carries further and spreads wider.',sp:'blast2'},
 mk_cannon:{slot:'w',only:'cannon',n:'Double Powder',t:'The Cannonball flies faster and shoves harder.',sp:'ball2'},
 mk_piledriver:{slot:'w',only:'piledriver',n:'Hydraulics',t:'The Breaker winds up quicker.',sp:'ram2'},
 mk_flail:{slot:'w',only:'flail',n:'Long Chain',t:'The Whirl spins longer and bites harder.',sp:'whirl2'},
 plate:{slot:'f',n:'Scrap Plating',t:'More health, a slower walk.',hp:18,spd:-.15},
 springs:{slot:'f',n:'Coil Springs',t:'A faster walk, a little less health.',spd:.35,hp:-4},
 charger:{slot:'f',n:'Overcharger',t:'The special bar starts higher and fills a third faster.',charge:1.35,sp0:20}};
for(const k in MODS)MODS[k].id=k;
/* rule changes for a whole match */
export const RULES={
 bighead:{n:'Big Heads',t:'Every bear gets a giant head. Changes nothing but the view.'},
 turbo:{n:'Turbo',t:'The whole fight runs a third faster.'},
 lowgrav:{n:'Low Gravity',t:'Jumps float and launched bears hang in the air.'},
 sudden:{n:'Sudden Death',t:'One clean hit ends the round.'},
 double:{n:'Double Damage',t:'Every blow hurts twice as much.'},
 overdrive:{n:'Overdrive',t:'Specials start full and refill four times as fast.'},
 ice:{n:'Ice Floor',t:'Knocked-back bears slide almost twice as far.'}};
for(const k in RULES)RULES[k].id=k;
/* a bear's numbers once its mods are bolted on */
export function kit(bear,mods){const b=BEARS[bear],o={reach:b.reach,pow:b.pow,slow:b.slow,spd:b.spd,hp:b.hp,sp:b.sp,charge:1,sp0:0};let w=0,f=0;
 for(const id of mods||[]){const m=MODS[id];if(!m||m.only&&m.only!==b.id)continue;if(m.slot==='w'){if(w++)continue}else if(f++)continue;
  if(m.reach)o.reach+=m.reach;if(m.pow)o.pow*=m.pow;if(m.slow)o.slow+=m.slow;if(m.spd)o.spd+=m.spd;if(m.hp)o.hp+=m.hp;if(m.sp)o.sp=m.sp;if(m.charge)o.charge*=m.charge;if(m.sp0)o.sp0+=m.sp0}
 return o}
export const SCALE=[1,.8,.65,.52,.42,.34,.28,.24,.2,.18];
const rnd=G=>{G.seed=(Math.imul(G.seed,1664525)+1013904223)>>>0;return G.seed/4294967296};
const hyp=(x,z)=>Math.sqrt(x*x+z*z);
function fighter(i,bear,mods){const b=kit(bear,mods);return {i,bear,mods:mods||[],b,x:i?1.6:-1.6,z:0,y:0,vy:0,fx:i?-1:1,fz:0,hp:b.hp,max:b.hp,sp:35,rage:false,st:'idle',t:0,mv:null,seq:0,hitN:0,did:false,stun:0,kb:0,kx:0,kz:0,jc:0,cn:0,cd:0,walled:false,
  crouch:false,dir:0,lat:0,bits:0,prev:0,bA:0,bB:0,bC:0,bS:0,tf:0,tb:0,why:'',ch:false,wins:0,air0:0,gdone:false,red:b.hp,dead:false,ng:false,sd:0,jd:0,jk:false,rx:0,rz:0,dash:0,pu:false,pd:false}}
/* a new match. opt: {bears:[a,b], rounds (to win), time (seconds), seed, mods:[[ids],[ids]], rules:[ids]} */
export function newMatch(opt){const G={f:0,seed:(opt.seed>>>0)||7,need:opt.rounds||2,time:opt.time==null?60:opt.time,round:0,phase:'intro',pt:0,clock:0,stop:0,cx:1,cz:0,F:[fighter(0,opt.bears[0],(opt.mods||[])[0]),fighter(1,opt.bears[1],(opt.mods||[])[1])],shots:[],ev:[],ai:[{},{}],winner:-1,slow:0,rules:(opt.rules||[]).filter(r=>RULES[r])};
 const has=r=>G.rules.includes(r);G.rl={gv:has('lowgrav')?.5:1,dm:has('double')?2:1,cg:has('overdrive')?4:1,od:has('overdrive'),ice:has('ice'),sud:has('sudden')};
 newRound(G);return G}
function newRound(G){G.round++;G.phase='intro';G.pt=0;G.clock=G.time*FPS;G.shots=[];G.cx=1;G.cz=0;G.stop=0;G.slow=0;
 for(const p of G.F){const w=p.wins,sp=G.round===1?35:Math.min(100,p.sp+15),n=fighter(p.i,p.bear,p.mods);Object.assign(p,n);p.wins=w;p.sp=G.rl.od?100:Math.min(100,sp+p.b.sp0);if(G.rl.sud)p.hp=p.max=p.red=1}
 G.ai=[{},{}];G.ev.push({k:'round',n:G.round})}
const free=p=>p.st==='idle'||p.st==='crouch';
const grounded=p=>p.y<=0&&p.st!=='air'&&p.st!=='jump';
function setSt(p,s){p.st=s;p.t=0;if(s!=='atk')p.mv=null;if(s==='idle'||s==='crouch'){p.cn=0;p.cd=0;p.jc=0;p.walled=false}p.crouch=s==='crouch'}
function startMove(G,p,id){p.st='atk';p.t=0;p.mv=id;p.seq++;p.hitN=0;p.did=false;p.crouch=false;p.gdone=false;const m=MOVES[id];if(m.sp){p.sp=0;G.ev.push({k:'special',i:p.i,mv:m.base||id})}G.ev.push({k:'swing',i:p.i,mv:m.base||id})}
/* How far in front of his own centre each bear's blow really gets, measured on the models at the moment the blow lands.
   Paw and foot blows: the farthest point of the body, leaving out the weapon arm. Weapon blows: the weapon. (Measured by tools/clipext.)
   A blow lands only when that point reaches the other bear's body, so nothing is hit by a limb that is visibly short of it. */
export const EXT={
 chainsaw:{jab:0.99,straight:0.96,upper:0.67,elbow:0.57,kick:1.07,hikick:0.58,round:0.68,sweep:0.6,knee:0.66,shove:0.87,slash:1.68,smash:0.9,thrust:1.73,slam:1.42},
 hammer:{jab:0.42,straight:0.41,upper:0.26,elbow:0.28,kick:0.75,hikick:0.31,round:0.42,sweep:0.24,knee:0.51,shove:0.44,slash:1.34,smash:1.04,thrust:1.64,slam:1.43},
 buzzsaw:{jab:0.91,straight:0.87,upper:0.56,elbow:0.52,kick:0.93,hikick:0.45,round:0.54,sweep:0.52,knee:0.5,shove:0.8,slash:1.13,smash:0.94,thrust:1.4,slam:1.27},
 harpoon:{jab:0.45,straight:0.57,upper:0.54,elbow:0.58,kick:0.78,hikick:0.3,round:0.42,sweep:0.34,knee:0.49,shove:0.45,slash:0.92,smash:0.79,thrust:1.22,slam:1.07},
 rocket:{jab:1.06,straight:0.93,upper:0.58,elbow:0.44,kick:0.81,hikick:0.28,round:0.4,sweep:0.47,knee:0.42,shove:0.75,slash:1.35,smash:1.3,thrust:1.67,slam:1.59},
 flamethrower:{jab:0.98,straight:0.91,upper:0.58,elbow:0.5,kick:0.89,hikick:0.43,round:0.54,sweep:0.54,knee:0.52,shove:0.81,slash:1.45,smash:1.33,thrust:1.91,slam:1.72},
 shotgun:{jab:1.19,straight:1.15,upper:0.68,elbow:0.53,kick:0.93,hikick:0.45,round:0.55,sweep:0.51,knee:0.64,shove:1.04,slash:1.09,smash:0.84,thrust:1.36,slam:1.22},
 cannon:{jab:0.88,straight:0.75,upper:0.46,elbow:0.35,kick:0.96,hikick:0.43,round:0.51,sweep:0.53,knee:0.48,shove:0.56,slash:1.25,smash:1.23,thrust:1.73,slam:1.6},
 piledriver:{jab:1.1,straight:1.02,upper:0.68,elbow:0.67,kick:0.97,hikick:0.48,round:0.58,sweep:0.55,knee:0.65,shove:1.02,slash:1.68,smash:1.02,thrust:1.88,slam:1.47},
 flail:{jab:0.54,straight:0.52,upper:0.36,elbow:0.39,kick:0.63,hikick:0.13,round:0.21,sweep:0.2,knee:0.4,shove:0.5,slash:1.05,smash:0.93,thrust:1.52,slam:1.31}
};
/* VB: how far a bear's body stands out in front of his own centre. NEAR: a blow that reaches less than this is carried in to it (the view moves the model as far). */
export const VB=.5,NEAR=.75;
export const extOf=(p,m)=>{const b=BEARS[p.bear];return Math.max(NEAR,EXT[b.id][m.clip]||NEAR)+(m.w?p.b.reach-b.reach:0)};
/* the step in: short limbs mean a blow thrown from m.rng away has to be walked in. Never more than lmax. */
export const lungeOf=(p,m)=>m.rng?Math.max(0,Math.min(m.lmax||1,m.rng+(m.w?BEARS[p.bear].reach-2:0)-Math.max(NEAR,EXT[BEARS[p.bear].id][m.clip]||NEAR)-VB)):0;
/* from how far away, standing still, this blow still lands */
export const rangeOf=(p,m)=>m.aim?m.reach+VB+1.9:extOf(p,m)+VB+lungeOf(p,m)+(m.run?m.run*m.ac:0);
const reachOf=(p,m)=>m.aim?m.reach:extOf(p,m);
const suOf=(p,m)=>m.su+(m.w?p.b.slow:0);
export const frames=(p,m)=>{const su=suOf(p,m);return [su,su+m.ac,su+m.ac+m.rec]};
/* read one player's buttons: which way is forward for him on the screen, what he has just pressed */
function read(G,p,bits){p.prev=p.bits;p.bits=bits;const side=p.fx*G.cx+p.fz*G.cz>=0?1:-1,fw=side>0?R:L,bk=side>0?L:R,pr=bits&~p.prev;
 p.dir=(bits&fw?1:0)-(bits&bk?1:0);p.lat=(bits&U?1:0)-(bits&D?1:0);
 if(pr&A)p.bA=9;else if(p.bA)p.bA--;if(pr&B)p.bB=9;else if(p.bB)p.bB--;if(pr&C)p.bC=9;else if(p.bC)p.bC--;if(pr&S)p.bS=9;else if(p.bS)p.bS--;
 p.dash=0;if(pr&fw){if(p.tf>0)p.dash=1;p.tf=13;p.tb=0}else if(p.tf)p.tf--;if(pr&bk){if(p.tb>0)p.dash=-1;p.tb=13;p.tf=0}else if(p.tb)p.tb--;p.pu=!!(pr&U);p.pd=!!(pr&D)}
/* Every throw goes over the shoulder: he is lifted from in front, carried over, and let go behind the thrower, so the two swap sides.
   Each bear does it his own way. rel: the frame he lets go; end: when the thrower can move again; h: how high the thrown bear is let go;
   vy: how hard he is sent up; push: how far behind he slides before landing; dmg: what it costs him. */
export const THROWS={
 chainsaw:{n:'RIPCORD TOSS',rel:20,end:48,h:1.5,vy:2.0,push:2.0,dmg:30},
 hammer:{n:'HAMMER HOIST',rel:26,end:56,h:1.8,vy:3.2,push:1.5,dmg:32},
 buzzsaw:{n:'SPIN CYCLE',rel:17,end:44,h:1.3,vy:1.2,push:2.4,dmg:28},
 harpoon:{n:'GAFF FLING',rel:22,end:50,h:1.4,vy:2.2,push:3.0,dmg:28},
 rocket:{n:'BOOSTER TOSS',rel:24,end:54,h:1.7,vy:3.8,push:2.2,dmg:30},
 flamethrower:{n:'BACKDRAFT',rel:21,end:50,h:1.5,vy:2.4,push:2.2,dmg:30},
 shotgun:{n:'BUCKSHOT FLIP',rel:18,end:46,h:1.4,vy:1.6,push:2.6,dmg:29},
 cannon:{n:'LOB SHOT',rel:26,end:56,h:1.8,vy:3.8,push:1.4,dmg:31},
 piledriver:{n:'PISTON SUPLEX',rel:24,end:54,h:1.6,vy:.4,push:.6,dmg:33},
 flail:{n:'CHAIN SWING',rel:23,end:52,h:1.5,vy:2.6,push:2.8,dmg:29}};
export const throwOf=p=>THROWS[BEARS[p.bear].id]||THROWS.chainsaw;
/* the moves a late second button turns into a throw */
const TOGRAB={jab:1,kick:1,elbow:1,hikick:1};
/* which move a button means just now */
function pick(p){const dn=p.bits&D,d=p.dir;
 if(p.bA&&p.bB){p.bA=p.bB=0;return 'grab'}
 if(p.bS){p.bS=0;if(p.sp>=100)return p.b.sp;return null}
 if(p.bC){p.bC=0;return dn?'slam':d>0?'thrust':d<0?'smash':'slash'}
 if(p.bA){p.bA=0;return dn?'upper':d>0?'elbow':'jab'}
 if(p.bB){p.bB=0;return dn?'sweep':d>0?'hikick':d<0?'round':'kick'}
 return null}
function face(p,o){const dx=o.x-p.x,dz=o.z-p.z,d=hyp(dx,dz);if(d>1e-6){p.fx=dx/d;p.fz=dz/d}}
function moveBy(p,dx,dz){p.x+=dx;p.z+=dz}
/* one player's turn of the crank: stand, walk, duck, step, jump, swing */
function act(G,p,o){p.t++;const b=p.b,sp=b.spd/FPS;
 switch(p.st){
 case 'idle':{face(p,o);
   if(p.bits&D&&!(p.bits&U)){setSt(p,'crouch');p.t=1;break}
   if(p.pu){setSt(p,'pj');break}
   if(p.dash>0){setSt(p,'dash');break}if(p.dash<0){setSt(p,'bdash');break}
   const m=pick(p);if(m){startMove(G,p,m);break}
   if(p.dir>0)moveBy(p,p.fx*sp,p.fz*sp);else if(p.dir<0)moveBy(p,-p.fx*sp*.8,-p.fz*sp*.8);break}
 case 'crouch':{face(p,o);const m=pick(p);if(m){startMove(G,p,m);break}
   if(!(p.bits&D)){if(p.t<=7){setSt(p,'ss');p.sd=-1}else setSt(p,'idle')}break}
 case 'pj':{if(!(p.bits&U)&&p.t<=7){setSt(p,'ss');p.sd=1;break}
   if(p.t>=7){setSt(p,'jump');p.vy=7.8/FPS;p.y=.01;p.jd=p.dir;p.jk=false}break}
 case 'jump':{moveBy(p,p.fx*p.jd*2.5/FPS,p.fz*p.jd*2.5/FPS);if(p.bB&&!p.jk){p.bB=0;p.jk=true;const y=p.y,vy=p.vy,jd=p.jd;startMove(G,p,'jkick');p.y=y;p.vy=vy;p.jd=jd;p.jk=true}break}
 case 'land':{if(p.t>=5)setSt(p,'idle');break}
 case 'ss':{const nx=G.cz*p.sd,nz=-G.cx*p.sd,k=p.t<=14?1.3/14:0;moveBy(p,nx*k,nz*k);face(p,o);if(p.t>=9){const m=pick(p);if(m){startMove(G,p,m);break}}if(p.t>=18)setSt(p,'idle');break}
 case 'dash':{const k=p.t<=14?2.3/14:0;moveBy(p,p.fx*k,p.fz*k);if(p.t>=6){const m=pick(p);if(m){startMove(G,p,m);break}}if(p.t>=17)setSt(p,'idle');break}
 case 'bdash':{const k=p.t<=14?2.0/14:0;moveBy(p,-p.fx*k,-p.fz*k);face(p,o);if(p.t>=20)setSt(p,'idle');break}
 case 'atk':{const m=MOVES[p.mv],[su,ae,end]=frames(p,m);
   if(p.t<=7&&p.t<su&&TOGRAB[p.mv]&&p.bA+p.bB>0&&(p.bits&A)&&(p.bits&B)){p.bA=p.bB=0;startMove(G,p,'grab');break}
   if(p.t<=(m.homing||m.aim?su:su>>1)&&!m.air)face(p,o);
   /* step in while winding up, but only as far as it takes for the blow to reach */
   if(m.rng&&p.t<=su){const lg=lungeOf(p,m);if(lg>0){const need=(o.x-p.x)*p.fx+(o.z-p.z)*p.fz-(extOf(p,m)+VB-.1);if(need>0){const k=Math.min(lg/su,need);moveBy(p,p.fx*k,p.fz*k)}}}
   if(m.run&&p.t>su&&p.t<=ae)moveBy(p,p.fx*m.run,p.fz*m.run);
   if(m.all&&p.t>su&&p.t<=ae&&p.dir){const k=2/FPS*p.dir;moveBy(p,p.fx*k,p.fz*k)}
   if(m.shot&&p.t===su+1&&!p.did){p.did=true;face(p,o);const s=m.shot;G.shots.push({o:p.i,k:s.k,x:p.x+p.fx*.9,z:p.z+p.fz*.9,y:s.lv==='l'?.1:1.1,dx:p.fx,dz:p.fz,t:0,spec:s,mv:p.mv,seq:p.seq});G.ev.push({k:'fire',i:p.i,mv:m.base||p.mv})}
   if(m.recoil&&p.t===su+1)p.kb=0,moveBy(p,-p.fx*m.recoil*.5,-p.fz*m.recoil*.5);
   if(m.aim&&!m.shot&&p.t===su+1)G.ev.push({k:'fire',i:p.i,mv:m.base||p.mv});
   if(m.air){if(p.y<=0&&p.t>2){setSt(p,'land');break}moveBy(p,p.fx*p.jd*2.5/FPS,p.fz*p.jd*2.5/FPS);break}
   if(m.chain&&p.t>su){for(const k in m.chain){const c=m.chain[k],bk=k==='A'?'bA':k==='B'?'bB':'bC';if(p[bk]&&p.t>=c[1]&&p.t<=c[2]){p[bk]=0;startMove(G,p,c[0]);return}}}
   if(p.t>=end)setSt(p,'idle');break}
 case 'hstun':case 'bstun':case 'wall':{if(p.t>=p.stun){if(p.st==='bstun'&&(p.bits&D))setSt(p,'crouch');else setSt(p,'idle')}break}
 case 'air':break;
 case 'down':{if(p.t>=34){if(p.bB){p.bB=0;startMove(G,p,'rise');face(p,o);break}setSt(p,'getup');p.sd=p.lat}break}
 case 'getup':{if(p.sd&&p.t<=14){const k=1.1/14*p.sd;moveBy(p,G.cz*k,-G.cx*k)}if(p.t>=24){face(p,o);setSt(p,'idle')}break}
 case 'held':{if(o.st!=='throw'){setSt(p,'idle');break}if(p.t<=10&&((p.bits&~p.prev)&(A|B))){setSt(p,'idle');setSt(o,'bstun');o.stun=22;p.kb=.9;o.kb=.9;kdir(p,o);kdir(o,p);G.ev.push({k:'break',i:p.i})}break}
 case 'throw':{const T=throwOf(p);if(p.t===T.rel&&o.st==='held'){/* over the shoulder and out behind */o.x=p.x-p.fx*1.0;o.z=p.z-p.fz*1.0;o.y=T.h;hurt(G,p,o,T.dmg,1);launch(G,o,T.vy,T.push,p);G.ev.push({k:'thrown',i:o.i,by:p.i,x:o.x,y:o.y+.9,z:o.z})}if(p.t>=T.end)setSt(p,'idle');break}
 case 'reel':{const dx=p.rx-p.x,dz=p.rz-p.z,d=hyp(dx,dz),k=Math.min(d,.24);if(d>1e-4)moveBy(p,dx/d*k,dz/d*k);if(p.t>=24){p.st='hstun';p.t=0;p.stun=24}break}
 case 'ko':case 'win':break}}
function kdir(p,from){const dx=p.x-from.x,dz=p.z-from.z,d=hyp(dx,dz)||1;p.kx=dx/d;p.kz=dz/d}
function hurt(G,a,v,dmg,flat){const sc=flat?1:SCALE[Math.min(v.cn,SCALE.length-1)],d=Math.max(1,Math.round(dmg*sc*(a.rage?1.12:1)*G.rl.dm));v.hp=Math.max(0,v.hp-d);v.cn++;v.cd+=d;a.sp=Math.min(100,a.sp+d*.4);v.sp=Math.min(100,v.sp+d*.5);
 if(!v.rage&&v.hp>0&&v.hp<=v.max*.25){v.rage=true;v.sp=100;G.ev.push({k:'rage',i:v.i})}return d}
function launch(G,v,vy,push,a){v.st='air';v.t=0;v.mv=null;v.crouch=false;v.vy=vy/FPS;if(v.y<=0)v.y=.01;v.kb=push;kdir(v,a);v.air0=vy}
/* a blow has reached v: is it guarded, ducked, or does it land? spec carries the numbers; adv is how long the attacker still has to recover */
function land(G,a,v,m,o){const lv=m.lv,reel=o.reel;
 if(v.st==='ko'||v.st==='getup'&&v.t<18||v.st==='held'||v.st==='throw'&&lv==='t')return 0;
 if(v.st==='down'){if(!m.ground||v.gdone)return 0;v.gdone=true;const d=hurt(G,a,v,m.dmg*a.b.pow*.6);G.ev.push({k:'hit',i:v.i,by:a.i,d,lv,heavy:1,x:v.x,z:v.z,y:.3});G.stop=5;v.t=Math.min(v.t,10);return 1}
 const airb=v.st==='air'||v.st==='jump'||v.st==='atk'&&MOVES[v.mv].air,duck=v.crouch||v.st==='atk'&&v.mv==='sweep';
 if(lv==='t'){if(airb||duck||v.st==='hstun'||v.st==='bstun'||v.st==='wall'||v.st==='reel'||v.st==='pj')return 0;setSt(v,'held');setSt(a,'throw');a.x=v.x-a.fx*1.05;a.z=v.z-a.fz*1.05;G.ev.push({k:'grab',i:v.i,by:a.i});return 1}
 if(lv==='h'&&duck&&!airb)return 0;
 if(lv==='l'&&airb&&v.y>.35)return 0;
 const facing=v.fx*(a.x-v.x)+v.fz*(a.z-v.z)>0||o.shot,canG=!airb&&facing&&!v.ng&&(v.st==='bstun'||v.st==='idle'&&v.dir<=0||v.st==='crouch'||v.st==='bdash'&&v.t>8);
 const guard=canG&&lv!=='u'&&(lv==='s'||(lv==='l'?v.crouch:!v.crouch));
 const pw=m.w||m.sp?a.b.pow:1,base=(o.dmg!=null?o.dmg:m.dmg)*pw,rem=o.adv||0;
 if(guard){const chip=m.chip||0;if(chip){v.hp=Math.max(1,v.hp-chip)}v.st='bstun';v.t=0;v.mv=null;v.stun=o.mid?rem+3:Math.max(5,rem+(m.ob||-6)+(o.shot?14:0));v.kb=(m.push||.4)*.8+(m.heavy?.3:0);kdir(v,a);a.sp=Math.min(100,a.sp+2);
  G.ev.push({k:'block',i:v.i,by:a.i,heavy:!!m.heavy,x:v.x,z:v.z,y:v.crouch?.7:1.2});G.stop=m.heavy?5:3;return 2}
 const ch=v.st==='atk'&&v.t<=frames(v,MOVES[v.mv])[1]&&!airb,wasAir=v.st==='air',wasWall=v.st==='wall';
 let d=hurt(G,a,v,base*(ch?1.25:1));const last=o.last||{},kd=m.kd||last.kd||(ch&&m.chkd),lau=m.launch||last.launch||m.bounce,push=last.push||m.push||.4;
 G.ev.push({k:'hit',i:v.i,by:a.i,d,lv,ch,heavy:!!m.heavy||!!lau,x:v.x,z:v.z,y:lv==='l'?.35:lv==='h'?1.5:1.05,mv:m.base||m.id||m.k});
 G.stop=lau?9:m.heavy?7:4;
 if(reel&&!wasAir){v.st='reel';v.t=0;v.mv=null;v.crouch=false;v.rx=a.x+a.fx*1.25;v.rz=a.z+a.fz*1.25;G.ev.push({k:'hooked',i:v.i,by:a.i});return 1}
 if(wasAir||airb){v.jc++;const up=Math.max(2.4,5.7-.85*v.jc);launch(G,v,m.launch&&v.jc<2?Math.max(up,6.4):up,.55+push*.3,a);return 1}
 if(lau){launch(G,v,lau,.3,a);G.ev.push({k:'launch',i:v.i});return 1}
 if(kd){launch(G,v,3.3,push,a);return 1}
 v.st=wasWall?'wall':'hstun';v.t=0;v.mv=null;v.crouch=false;v.stun=o.mid?rem+4:Math.max(wasWall?16:8,rem+(m.oh==null?4:m.oh)+(ch?8:0));v.kb=push;kdir(v,a);v.why=lv;v.ch=!!ch;return 1}
/* is v where the swing is? the swing covers a strip in front of the attacker (or a ring all round) */
function inReach(a,v,reach,wid){const dx=v.x-a.x,dz=v.z-a.z,fw=dx*a.fx+dz*a.fz,lat=Math.abs(dx*a.fz-dz*a.fx);if(wid>=9)return hyp(dx,dz)<=reach+VB;return fw>-.35&&fw<=reach+VB&&lat<=wid}
function strikes(G,a,v){if(a.st!=='atk')return;const m=MOVES[a.mv],[su,ae,end]=frames(a,m);if(m.shot||a.t<=su||a.t>ae)return;
 /* a bear high in the air is above most blows */
 if(!m.aim&&v.y>(m.up||1))return;
 if(m.tick){const n=((a.t-su-1)/m.tick|0)+1,isLast=a.t+m.tick>ae;if(a.hitN>=n)return;if(!inReach(a,v,reachOf(a,m)+(m.aim?1.9:0),m.wid))return;a.hitN=n;land(G,a,v,m,isLast?{adv:end-a.t,last:m.last}:{adv:m.tick,mid:1});return}
 if(a.hitN)return;let reach=reachOf(a,m),o={adv:end-a.t};
 if(m.falloff){reach+=1.9;const dx=v.x-a.x,dz=v.z-a.z,d=hyp(dx,dz);o.dmg=d<2?m.dmg:Math.max(12,m.dmg-(d-2)*7.4);if(d<2.5)o.last={kd:1}}
 if(m.air&&a.y>1.9)return;
 if(!inReach(a,v,reach,m.wid))return;const r=land(G,a,v,m,o);if(r)a.hitN=1;else if(m.lv!=='h'&&m.lv!=='l')a.hitN=0}
function shots(G){for(const s of G.shots){const sp=s.spec,a=G.F[s.o],v=G.F[1-s.o];s.t++;
  if(sp.home){const dx=v.x-s.x,dz=v.z-s.z,d=hyp(dx,dz)||1,nx=s.dx+(dx/d-s.dx)*sp.home,nz=s.dz+(dz/d-s.dz)*sp.home,n=hyp(nx,nz)||1;s.dx=nx/n;s.dz=nz/n}
  s.x+=s.dx*sp.spd/FPS;s.z+=s.dz*sp.spd/FPS;const d=hyp(v.x-s.x,v.z-s.z);
  if(d<sp.r+.42&&!s.dead){const hi=sp.lv==='l'?.4:1.9;if(v.y<hi||sp.lv!=='l'&&v.y<1.6){const r=land(G,a,v,sp,{shot:1,adv:10,reel:sp.reel});if(r){s.dead=true;G.ev.push({k:'shothit',kind:s.k,x:s.x,z:s.z,y:s.y,r})}}}
  if(!s.dead&&(s.t>=sp.life||hyp(s.x,s.z)>RAD+.3)){s.dead=true;G.ev.push({k:'shotend',kind:s.k,x:s.x,z:s.z,y:s.y})}}
 G.shots=G.shots.filter(s=>!s.dead)}
function physics(G){const [p,q]=G.F;
 for(const f of G.F){if(f.kb>.002){f.x+=f.kx*f.kb*.18;f.z+=f.kz*f.kb*.18;f.kb*=G.rl.ice?.9:.82}else f.kb=0;
  if(f.st==='air'||f.st==='jump'||(f.st==='atk'&&MOVES[f.mv].air)){f.y+=f.vy;f.vy-=G_*G.rl.gv;
   if(f.y<=0){f.y=0;f.vy=0;if(f.st==='air'){f.st='down';f.t=0;f.gdone=false;f.kb*=.5;G.ev.push({k:'thud',i:f.i,x:f.x,z:f.z})}else if(f.st==='jump')setSt(f,'land')}}}
 /* two bears cannot stand in the same place */
 const dx=q.x-p.x,dz=q.z-p.z,d=hyp(dx,dz),min=1.15;if(d<min&&Math.abs(p.y-q.y)<1.2&&p.st!=='down'&&q.st!=='down'&&p.st!=='held'&&q.st!=='held'){const k=(min-d)/2,ux=d>1e-5?dx/d:1,uz=d>1e-5?dz/d:0;p.x-=ux*k;p.z-=uz*k;q.x+=ux*k;q.z+=uz*k}
 for(const f of G.F){const r=hyp(f.x,f.z),lim=RAD-.45;if(r>lim){const out=f.kx*f.x+f.kz*f.z;f.x*=lim/r;f.z*=lim/r;
   if(f.st==='air'&&f.kb>.3&&out>0&&!f.walled){f.walled=true;f.st='wall';f.t=0;f.stun=40;f.y=0;f.vy=0;f.kb=0;f.hp=Math.max(f.hp>0?1:0,f.hp-6);f.fx=-f.x/lim;f.fz=-f.z/lim;G.ev.push({k:'wall',i:f.i,x:f.x,z:f.z})}}}
 /* the camera's left-to-right line follows the two bears, without ever flipping over */
 let ax=q.x-p.x,az=q.z-p.z;const l=hyp(ax,az);if(l>.3){ax/=l;az/=l;if(ax*G.cx+az*G.cz<0){ax=-ax;az=-az}G.cx=ax;G.cz=az}}
/* one sixtieth of a second. in0 and in1 are the two players' buttons. */
export function step(G,in0,in1){G.ev.length=0;G.f++;const [p,q]=G.F;
 if(G.phase==='intro'){G.pt++;face(p,q);face(q,p);read(G,p,0);read(G,q,0);if(G.pt===1)G.ev.push({k:'ready',n:G.round});if(G.pt>=110){G.phase='fight';G.ev.push({k:'fight'})}return G}
 if(G.phase==='over')return G;
 if(G.phase==='ko'){G.pt++;if(G.pt%3)return G;/* the last blow plays out slowly */
  physics(G);for(const f of G.F){f.t++;if(f.st==='atk'&&f.t>=frames(f,MOVES[f.mv])[2])setSt(f,'idle')}
  if(G.pt>=200){const w=G.rw;if(w>=0&&G.F[w].wins>=G.need||w<0&&(p.wins>=G.need||q.wins>=G.need)){G.phase='over';G.winner=p.wins>q.wins?0:q.wins>p.wins?1:-1;G.ev.push({k:'match',w:G.winner})}else newRound(G)}return G}
 read(G,p,in0);read(G,q,in1);
 if(G.stop>0){G.stop--;return G}
 act(G,p,q);act(G,q,p);strikes(G,p,q);strikes(G,q,p);shots(G);physics(G);
 for(const f of G.F){f.sp=Math.min(100,f.sp+(f.rage?.2:.14)*f.b.charge*G.rl.cg);if(f.red>f.hp&&free(f))f.red=Math.max(f.hp,f.red-.9)}
 if(G.time)G.clock--;const dead=p.hp<=0||q.hp<=0;
 if(dead||G.time&&G.clock<=0){let w=-1;if(p.hp<=0&&q.hp<=0)w=-1;else if(q.hp<=0)w=0;else if(p.hp<=0)w=1;else w=p.hp/p.max>q.hp/q.max?0:q.hp/q.max>p.hp/p.max?1:-1;
  G.rw=w;G.phase='ko';G.pt=0;if(w>=0)G.F[w].wins++;else{p.wins++;q.wins++}
  for(const f of G.F){if(f.hp<=0){if(f.st!=='air'&&f.st!=='down')launch(G,f,3.6,1.2,G.F[1-f.i]);f.dead=true}}
  G.ev.push({k:dead?'ko':'timeup',w,perfect:w>=0&&G.F[w].hp>=G.F[w].max})}
 return G}
/* a short fingerprint of the fight, so two machines can check they agree */
export function hash(G){let h=G.f|0;for(const f of G.F){h=(Math.imul(h,31)+Math.round(f.x*1000))|0;h=(Math.imul(h,31)+Math.round(f.z*1000))|0;h=(Math.imul(h,31)+Math.round(f.hp*10))|0;h=(Math.imul(h,31)+f.t)|0;h=(Math.imul(h,31)+f.st.length)|0}return h}

/* ---------- the computer opponent. It presses the same buttons a player would. lvl 0 easy, 1 normal, 2 hard ---------- */
const AIK=[{react:15,block:.3,low:.12,punish:.15,combo:.35,brk:.15,wait:26,ss:.05},{react:10,block:.58,low:.38,punish:.5,combo:.7,brk:.4,wait:14,ss:.12},{react:6,block:.84,low:.68,punish:.88,combo:.95,brk:.7,wait:7,ss:.2}];
export function think(G,i,lvl){const me=G.F[i],o=G.F[1-i],a=G.ai[i],K=AIK[lvl];if(G.phase!=='fight')return 0;
 const side=me.fx*G.cx+me.fz*G.cz>=0?1:-1,FW=side>0?R:L,BK=side>0?L:R,d=hyp(o.x-me.x,o.z-me.z),b=me.b,rg=id=>rangeOf(me,MOVES[id])-.12;
 if(a.q&&a.q.length){const s=a.q[0];if(--s[1]<=0)a.q.shift();return s[0]==='F'?FW:s[0]==='Bk'?BK:(s[0]|0)|(s[2]==='f'?FW:s[2]==='b'?BK:0)}
 const press=(...ks)=>{a.q=[];for(const k of ks)a.q.push(k);return 0},tap=(bits,dir)=>[bits,2,dir],gap=n=>[0,n];
 if(me.st==='held'){if(a.hs!==o.seq){a.hs=o.seq;a.brk=rnd(G)<K.brk?2+(rnd(G)*8|0):99}if(me.t===a.brk)return A;return 0}
 if(me.st==='down'){if(me.t===30&&rnd(G)<.25)return B;return rnd(G)<.5?0:(a.roll||0)}
 if(!(me.st==='idle'||me.st==='crouch'||me.st==='bstun'))return a.keep||0;
 /* defend: he has started something and it will reach */
 for(const s of G.shots)if(s.o!==i){const sd=hyp(s.x-me.x,s.z-me.z);if(sd<4.2){if(a.sh!==s.seq){a.sh=s.seq;a.shr=rnd(G)}
   if(a.shr<K.block+.1){if(s.k==='wave')return sd<2.4?U:0;if(s.k==='rocket')return BK;if(a.shr<K.ss*2&&sd>1.5)return press([U,3],gap(12));return BK}}}
 if(o.st==='atk'){const m=MOVES[o.mv],[su,ae]=frames(o,m),r=(m.shot?4:rangeOf(o,m))+.5;
  if(a.seen!==o.seq){a.seen=o.seq;a.roll1=rnd(G);a.roll2=rnd(G)}
  if(!m.shot&&o.t>=Math.min(K.react,su-2)&&o.t<=ae&&d<r){
   if(m.lv==='u'){if(a.roll1<K.block)return press([U,3],gap(14));return 0}
   if(m.lv==='t'){if(a.roll1<K.block*.7)return D;return 0}
   if(m.lv==='l'){if(a.roll1<K.low)return D|BK;if(a.roll1<K.block)return BK;return 0}
   if(a.roll1<K.block){a.keep=BK;return m.lv==='h'&&a.roll2<.25?D:BK}}}
 a.keep=0;
 /* punish and combo */
 if(o.st==='air'&&o.y>.3){if(o.y>1.1)return d>rg('jab')?FW:0;if(rnd(G)<K.combo){if(d>rg('kick'))return press(['F',4]);if(o.jc>=3&&d<rg('slash'))return press(tap(C),gap(20));return d<rg('jab')?press(tap(A),gap(9)):press(tap(B),gap(12))}return 0}
 if(o.st==='wall'&&d<2.6)return rnd(G)<K.combo?(d>rg('smash')?press(['F',5]):press(tap(C,'b'),gap(24))):0;
 if(o.st==='reel'||o.st==='hstun'&&o.stun-o.t>16)return d<rg('upper')?press(tap(A|D),gap(20)):press(['F',3]);
 if(o.st==='atk'){const m=MOVES[o.mv],[su,ae,end]=frames(o,m);if(o.t>ae&&end-o.t>12&&d<rg('upper')&&rnd(G)<K.punish)return press(tap(A|D),gap(18));}
 if(o.st==='down')return d<2.6?(rnd(G)<.5?BK:0):FW;
 if(a.w>0){a.w--;return a.mvb||0}
 /* neutral: choose by distance */
 const r=rnd(G),sp=me.sp>=100?BEARS[me.bear].sp:null;
 if(sp){const far=sp==='wave'||sp==='blade'||sp==='hook'||sp==='rocket'||sp==='ball';
  if(far&&d>2.6&&d<8&&r<.25)return press(tap(S),gap(10));if(sp==='blast'&&d<4.2&&r<.3)return press(tap(S),gap(10));if(sp==='flame'&&d<3&&r<.35)return press(tap(S),gap(10));
  const sr=rangeOf(me,MOVES[me.b.sp]);if((sp==='rush'||sp==='ram')&&d>1.4&&d<Math.min(4,sr-.2)&&r<.3)return press(tap(S),gap(10));if(sp==='whirl'&&d<sr+.5&&r<.4)return press(tap(S),['F',72])}
 if(d>rg('thrust')+.4){a.w=K.wait>>1;a.mvb=FW;if(r<.12&&d>4)return press(tap(FW),gap(2),tap(FW),gap(10));return FW}
 /* middle distance: only what will reach from here, otherwise close in */
 if(d>rg('jab')){const c=[];if(d<rg('thrust'))c.push([tap(C,'f'),28]);if(d<rg('slash'))c.push([tap(C),26]);if(d<rg('round'))c.push([tap(B,'b'),30]);if(d<rg('kick'))c.push([tap(B),16],[tap(B),16]);if(d<rg('hikick'))c.push([tap(B,'f'),26]);if(d<rg('sweep'))c.push([tap(B|D),34]);
  if(c.length&&r<.6){const k=c[(rnd(G)*c.length)|0];return k[1]===16?press(k[0],gap(16),tap(B),gap(26)):press(k[0],gap(k[1]))}a.w=K.wait>>1;a.mvb=r<.9?FW:0;return a.mvb}
 a.w=(K.wait*(.4+rnd(G)))|0;a.mvb=rnd(G)<.5?BK:0;
 if(r<.16)return press(tap(A),gap(11),tap(A),gap(13),tap(C),gap(30));
 if(r<.27)return press(tap(B),gap(16),tap(B),gap(26));
 if(r<.37)return press(tap(A,'f'),gap(20));
 if(r<.47)return press(tap(B|D),gap(34));
 if(r<.55)return press(tap(A|B),gap(28));
 if(r<.63)return press(tap(B,'f'),gap(26));
 if(r<.70)return press(tap(A|D),gap(30));
 if(r<.77)return press(tap(C),gap(28));
 if(r<.77+K.ss)return press([rnd(G)<.5?U:D,3],gap(14));
 if(r<.9)return press(tap(BK),gap(2),tap(BK),gap(16));
 return a.mvb}
