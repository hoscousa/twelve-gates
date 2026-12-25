/* Mud Kings: tracks, bikes and the rules of a race. No drawing here.
   Side-on dirt-bike racing in four lanes. GAS is the normal speed. TURBO is faster but heats the engine, and an
   overheated engine stops the bike. Blue cool strips reset the heat. In the air you tilt the bike; land with both
   wheels matching the ground to keep your speed. A bad landing, a hay bale without a wheelie, or running into the
   back of another rider throws you off. The clock is the only opponent that counts. */
const MK=(()=>{'use strict';
const LANES=4,G=430,VA=150,VB=232,VMUD=60,ACC=200,ACCB=300,TILT=2.7,WMAX=.78,LINE=112,START=96,UNIT=32;

/* ---- track pieces. Nineteen of them, A to S, the same count the old cartridge gave its builder. ---- */
const P={
 A:{n:'Roller',pts:[[0,0],[12,7],[24,0]]},
 B:{n:'Hill',pts:[[0,0],[28,16],[56,0]]},
 C:{n:'Big hill',pts:[[0,0],[48,30],[96,0]]},
 D:{n:'Kicker',pts:[[0,0],[40,22],[44,0]]},
 E:{n:'Table top',pts:[[0,0],[32,20],[88,20],[120,0]]},
 F:{n:'Doubles',pts:[[0,0],[24,14],[48,0],[72,14],[96,0]]},
 G:{n:'Step up',pts:[[0,0],[28,18],[92,18],[96,0]]},
 H:{n:'Launch pad',pts:[[0,0],[72,30],[78,0]]},
 I:{n:'Whoops',pts:[[0,0],[7,4],[14,0],[21,4],[28,0],[35,4],[42,0],[49,4],[56,0],[63,4],[70,0]]},
 J:{n:'Rocket',pts:[[0,0],[24,21],[64,0]]},
 K:{n:'Shelf',pts:[[0,0],[64,14],[128,14],[132,0]]},
 L:{n:'Mountain',pts:[[0,0],[60,40],[120,0]]},
 M:{n:'Mud, top lanes',item:'mud',len:48,mask:3},
 N:{n:'Mud, bottom lanes',item:'mud',len:48,mask:12},
 O:{n:'Mud, middle lanes',item:'mud',len:48,mask:6},
 P:{n:'Cool strip, top',item:'cool',len:32,mask:3},
 Q:{n:'Cool strip, bottom',item:'cool',len:32,mask:12},
 R:{n:'Hay bales, lanes 1 and 3',item:'bale',len:12,mask:5},
 S:{n:'Hay bales, lanes 2 and 4',item:'bale',len:12,mask:10}};
const PIECES='ABCDEFGHIJKLMNOPQRS';
const plen=k=>P[k].pts?P[k].pts[P[k].pts.length-1][0]:P[k].len;

/* A track is a string: letters are pieces, digits are flat gaps of that many units. */
function build(code,laps,name){
 const segs=[],items=[];let x=192;
 for(const ch of code){
  if(ch>='1'&&ch<='9'){x+=UNIT*(+ch);continue}
  const p=P[ch];if(!p)continue;
  if(p.pts)segs.push([x,p.pts]);else items.push({t:p.item,x0:x,x1:x+p.len,mask:p.mask});
  x+=plen(ch)}
 x+=96;const L=Math.ceil(x/16)*16;let H=new Float32Array(L);
 for(const [x0,pts] of segs)for(let i=0;i<pts.length-1;i++){const [xa,ha]=pts[i],[xb,hb]=pts[i+1];for(let q=xa;q<=xb;q++)H[x0+q]=ha+(hb-ha)*(q-xa)/(xb-xa||1)}
 for(let pass=0;pass<2;pass++){const N=new Float32Array(L);for(let i=0;i<L;i++)N[i]=(H[(i+L-1)%L]+2*H[i]+H[(i+1)%L])/4;H=N}
 return {code,name:name||'',laps:laps||2,L,H,items,par:null}}
function hAt(T,x){x=((x%T.L)+T.L)%T.L;const i=x|0,f=x-i;return T.H[i]*(1-f)+T.H[(i+1)%T.L]*f}
const slope=(T,x)=>(hAt(T,x+2)-hAt(T,x-2))/4;           /* what the wheels feel right now */
const lay=(T,x)=>Math.atan((hAt(T,x+7)-hAt(T,x-7))/14); /* how the whole bike sits on the ground */
function itemAt(T,x,lane,type){x=((x%T.L)+T.L)%T.L;const bit=1<<lane;for(const it of T.items)if(it.t===type&&x>=it.x0&&x<it.x1&&(it.mask&bit))return it;return null}

/* ---- the five circuits ---- */
const TRACKS=[
 ['Greenhorn Flats','3A2A3B4P3B2M3A3C5N3E4A2B3Q4B3A2O3C5E4P3A2A3B3M3C5B3'],
 ['Hay Day','3B2R3E4M2A2D5P3F3S3B2O3C5Q2A2R2G5B3D5N2F3S2E4P3A2R2C5B2M3G5Q2A3'],
 ['Kicker Creek','3D5N2B2F3P2H6S2A2J6O3E3R3C5Q3I3D5M2B2K6S2H6P2F3N2J6R2C5O2I3D5Q2E3'],
 ['Whoop Valley','3I2J6M2R2C5P2H6S2F2G5O3L5Q2I2D5N2R2E3A2J6M2K6P2I2L5S2F2H6O2R2C5Q2G5I3'],
 ['King of the Mud','3J6O2S2L5P2I2H6N2R2G5F2M2D5Q2C5S2K6O2J6R2L5I2E3P2H6M2S2D5N2F2L5Q2R2J6O2C5I2G5'],
].map(([n,c])=>build(c,2,n));

/* ---- a bike ---- */
function newBike(x,lane,who){return {who:who||0,x,lane,tl:lane,z:0,v:0,vz:0,a:0,w:0,air:false,airT:0,temp:.3,st:'ride',t:0,t0:0,inv:0,lap:0,held:0,vcap:0,ai:null,cool:false,col:0,dust:0}}
function crash(R,b,why){if(b.st==='crash')return;b.st='crash';b.t=b.t0=2.3;b.v=0;b.vz=0;b.air=false;b.z=hAt(R.T,b.x);b.w=0;b.a=lay(R.T,b.x);R.ev.push({e:'crash',b,why})}

function stepBike(R,b,inp,dt){
 const T=R.T;b.inv=Math.max(0,b.inv-dt);
 if(b.st==='crash'){b.t-=dt;if(inp.gp||inp.tp){b.t-=.15;R.ev.push({e:'mash',b})}if(b.t<=0){b.st='ride';b.inv=1.2;b.temp=Math.min(b.temp,.5)}return}
 let thr=inp.turbo?2:inp.gas?1:0;
 if(b.st==='hot'){thr=0;b.t-=dt;b.temp=Math.max(.3,b.temp-.2*dt);if(b.t<=0){b.st='ride';b.temp=.3;R.ev.push({e:'ready',b})}}
 /* lanes: one step per press, and it keeps stepping while the button is held */
 if(b.st==='ride'){const want=inp.u?-1:inp.d?1:0;
  if(want&&Math.abs(b.lane-b.tl)<.2&&b.held<=0){const n=Math.max(0,Math.min(LANES-1,b.tl+want));if(n!==b.tl){b.tl=n;b.held=.16}}
  b.held=want?Math.max(0,b.held-dt):0}
 const dl=b.tl-b.lane;b.lane+=Math.sign(dl)*Math.min(Math.abs(dl),4.6*dt);
 const ln=Math.round(b.lane);
 /* heat */
 if(!b.ai||b.ai.heat){
  if(thr===2)b.temp+=.115*dt;else if(thr===1)b.temp+=b.temp>.5?-.07*dt:Math.min(.05*dt,.5-b.temp);else b.temp=Math.max(0,b.temp-.16*dt);
  if(b.temp>=1&&b.st==='ride'){b.temp=1;b.st='hot';b.t=3.6;R.ev.push({e:'hot',b})}}
 if(b.air){
  b.airT+=dt;
  if(inp.l)b.a+=TILT*dt;else if(inp.r)b.a-=TILT*dt;else b.a-=.3*dt;
  b.a=Math.max(-1.5,Math.min(1.5,b.a));
  b.vz+=(-G+70*b.a)*dt;if(b.a>0)b.v=Math.max(40,b.v-45*b.a*dt);
  b.x+=b.v*dt;b.z+=b.vz*dt;
  const h=hAt(T,b.x);
  if(b.z<=h){
   const gs=lay(T,b.x),d=b.a-gs,s=slope(T,b.x),hit=-b.vz+b.v*s;
   b.z=h;b.air=false;b.vz=0;
   if(b.airT>.16&&(d<-.85||d>1.0)){crash(R,b,d<0?'nose':'flip');return}
   if(b.airT>.16&&Math.abs(d)>.36){b.v*=.62;R.ev.push({e:'rough',b})}
   else{if(gs<-.2&&b.airT>.3)b.v=Math.min(VB+25,b.v+18);R.ev.push({e:'land',b,clean:b.airT>.3})}
   if(s>.35&&hit>150)b.v*=.72;
   b.a=gs;b.w=0}
 }else{
  const mud=itemAt(T,b.x,ln,'mud');
  let vmax=thr===2?VB:thr===1?VA:0;if(b.vcap)vmax=Math.min(vmax,b.vcap);if(mud)vmax=Math.min(vmax,VMUD);
  if(b.v<vmax)b.v=Math.min(vmax,b.v+(thr===2?ACCB:ACC)*dt);else b.v=Math.max(vmax,b.v-(mud?560:b.st==='hot'?260:thr?90:140)*dt);
  if(mud&&b.v>VMUD+5&&!b.mudOn)R.ev.push({e:'mud',b});b.mudOn=!!mud;
  const s=slope(T,b.x);
  b.v-=G*.32*Math.max(-1,Math.min(1,s))*dt;if(thr&&b.v<24)b.v=24;if(b.v<0)b.v=0;b.v=Math.min(b.v,VB+40);
  /* wheelie */
  if(inp.l&&b.st==='ride'&&b.v>20)b.w=Math.min(WMAX,b.w+2.8*dt);else b.w=Math.max(0,b.w-4.5*dt);
  /* cool strip */
  const c=itemAt(T,b.x,ln,'cool');if(c&&!b.cool&&b.st==='ride'){b.temp=0;R.ev.push({e:'cool',b})}b.cool=!!c;
  /* hay bale */
  const bale=itemAt(T,b.x,ln,'bale');
  if(bale&&b.bale!==bale&&b.st==='ride'&&Math.abs(b.lane-ln)<.45){if(b.w>.3){b.bale=bale;R.ev.push({e:'hop',b})}else if(b.inv<=0){crash(R,b,'bale');return}}
  /* does the ground fall away under us? */
  const sb=(hAt(T,b.x)-hAt(T,b.x-3))/3,vzg=Math.max(-140,Math.min(235,b.v*sb*(inp.r&&sb>0?.68:1))),nx=b.x+b.v*dt,zb=b.z+vzg*dt-.5*G*dt*dt,hn=hAt(T,nx);
  const gl=lay(T,b.x);
  if(zb>hn+.2&&b.v>40){b.air=true;b.airT=0;b.vz=vzg;b.z=zb;b.x=nx;b.a=gl+b.w;b.w=0;if(vzg>60)R.ev.push({e:'jump',b})}
  else{b.x=nx;b.z=hn;const ta=gl+b.w;b.a+=(ta-b.a)*Math.min(1,16*dt);
   if(b.a>1.3&&b.st==='ride'){crash(R,b,'flip');return}}
 }
 b.lap=Math.floor((b.x-LINE)/T.L)}

/* ---- computer riders. They press the same buttons you do. ---- */
function landing(T,b){let x=b.x,z=b.z,vz=b.vz,n=0;const dt=1/60;while(n<220){vz-=G*dt;x+=b.v*dt;z+=vz*dt;n++;if(z<=hAt(T,x))break}return {a:lay(T,x),t:n*dt}}
function think(R,b){
 const T=R.T,k=b.ai,inp={u:0,d:0,l:0,r:0,gas:1,turbo:0,gp:0,tp:0};
 if(b.st==='crash'){k.m=(k.m||0)+1;if(k.mash&&k.m%k.mash===0)inp.gp=1;return inp}
 if(k.turbo&&b.temp<k.turbo&&!b.vcap)inp.turbo=1;
 /* pick a lane: stay out of mud and off the bales, hunt for a cool strip when the engine is warm, and go round slower riders */
 let best=b.tl,bc=1e9;const others=b===R.p?R.riv:k.dodge?[R.p]:[];
 for(let l=0;l<LANES;l++){let c=Math.abs(l-b.tl)*.5+(l===b.tl?0:.3);
  for(let q=14;q<=130;q+=8){if(itemAt(T,b.x+q,l,'mud'))c+=q<90?4:1.5;if(itemAt(T,b.x+q,l,'bale'))c+=q<70?3:1;if(k.cool&&b.temp>.45&&itemAt(T,b.x+q,l,'cool'))c-=1.2}
  for(const o of others){const dx=o.x-b.x;if(o.st!=='crash'&&dx>-4&&dx<95&&o.v<b.v+10&&(Math.abs(o.lane-l)<.8||o.tl===l))c+=6}
  if(k.wander&&l===k.wl)c-=.8;
  if(c<bc){bc=c;best=l}}
 if(best<b.tl)inp.u=1;else if(best>b.tl)inp.d=1;
 if(b.air){if(k.notilt)return inp;const L=landing(T,b),d=L.a-b.a+(k.err||0);if(d>.09)inp.l=1;else if(d<-.09)inp.r=1;return inp}
 const ln=Math.round(b.lane);
 for(let q=0;q<=44;q+=6)if(itemAt(T,b.x+q,ln,'bale')||itemAt(T,b.x+q,b.tl,'bale')){inp.l=1;break}
 return inp}
const SKILL={
 rookie:{turbo:0,cool:false,heat:true,mash:6},
 steady:{turbo:.62,cool:true,heat:true,mash:4},
 ace:{turbo:.93,cool:true,heat:true,mash:2}};
/* Qualifying times come from computer riders on a clear track, so a track you build gets fair times too. */
function botTime(T,skill,laps){const R=newRace(T,{laps,pack:false});R.p.ai=Object.assign({},SKILL[skill]);let n=0;
 while(R.phase!=='done'&&n<60*600){step(R,null,1/60);n++}return R.phase==='done'?R.time:599}
function par(T,laps){laps=laps||T.laps;const key='p'+laps;if(T[key])return T[key];
 const a=botTime(T,'ace',laps),r=botTime(T,'rookie',laps),first=Math.min(a*1.06,r*.9),third=Math.max(r*1.02,first+2);
 return T[key]={first,second:(first+third)/2,third}}
function place(T,laps,time){const p=par(T,laps);return time<=p.first?1:time<=p.second?2:time<=p.third?3:0}

/* ---- a race ---- */
function rnd(R){R.seed=(R.seed*1664525+1013904223)>>>0;return R.seed/4294967296}
function newRace(T,o){o=o||{};
 const seat=o.net?o.seat|0:1,R={T,laps:o.laps||T.laps,pack:!!o.pack&&!o.net,net:!!o.net,phase:'count',ct:3.4,t:0,time:0,ev:[],riv:[],seed:(o.seed||12345)>>>0,p:newBike(START,seat,0),laps_t:[],spawn:3,doneT:0,down:0};
 if(R.net)R.p.col=seat;
 if(R.pack){[[0,1],[2,2],[3,3]].forEach(([l,c],i)=>{const r=newBike(START,l,c);r.col=c;r.ai={turbo:0,cool:false,heat:false,mash:5,err:(rnd(R)-.5)*.5,wander:1,wl:l};r.vcap=[196,176,160][i];R.riv.push(r)})}
 return R}
function flat(T,x){for(let q=-24;q<=24;q+=8)if(Math.abs(hAt(T,x+q))>.3)return false;for(let l=0;l<LANES;l++)for(const t of['mud','bale','cool'])if(itemAt(T,x,l,t))return false;return true}
function step(R,inp,dt){
 const T=R.T,p=R.p;R.ev.length=0;
 if(R.phase==='count'){const b=Math.ceil(R.ct);R.ct-=dt;if(Math.ceil(R.ct)<b&&R.ct>0&&R.ct<3)R.ev.push({e:'beep',n:Math.ceil(R.ct)});if(R.ct<=0){R.phase='race';R.ev.push({e:'go'})}return}
 const end=LINE+T.L*R.laps;
 if(R.phase==='race'){R.t+=dt}else R.doneT+=dt;
 const pin=p.ai?think(R,p):R.phase==='done'?{gas:0}:inp||{};
 const lap0=p.lap;stepBike(R,p,pin,dt);
 if(R.phase==='race'){
  if(p.x>=end){R.phase='done';R.time=R.t;R.laps_t.push(R.t);R.ev.push({e:'finish'})}
  else if(p.lap>lap0&&p.lap>0){R.laps_t.push(R.t);R.ev.push({e:'lap',n:p.lap+1})}}
 /* online: the other riders are real people, moved by the app. Each player judges only their own bike:
    run into the back of someone and you are the one who goes down. */
 if(R.net)for(const r of R.riv){if(p.st==='crash'||r.st==='crash'||r.gone||Math.abs(p.lane-r.lane)>=.62||Math.abs(p.z-r.z)>=8)continue;const dx=r.x-p.x;
  if(dx>=0&&dx<15){if(p.v-r.v>6&&p.inv<=0)crash(R,p,'rider');else if(p.v>r.v)p.v=Math.max(0,r.v-4)}}
 if(R.pack){
  for(const r of R.riv){
   if(rnd(R)<dt*.35)r.ai.wl=(rnd(R)*LANES)|0;
   stepBike(R,r,think(R,r),dt);
   /* wheel to wheel: whoever runs into the back of the other goes down */
   if(p.st!=='crash'&&r.st!=='crash'&&Math.abs(p.lane-r.lane)<.62&&Math.abs(p.z-r.z)<8){const dx=r.x-p.x;
    if(Math.abs(dx)<15){
     if(dx>=0){if(p.v-r.v>6&&p.inv<=0)crash(R,p,'rider');else if(p.v>r.v)p.v=Math.max(0,r.v-4)}
     else{if(r.v-p.v>6&&r.inv<=0){crash(R,r,'rider');R.down++;R.ev.push({e:'takedown'})}else if(r.v>p.v)r.v=Math.max(0,p.v-4)}}}}
  /* keep three riders around the player: slow ones ahead to pass, fast ones coming up from behind */
  /* R.ahead is how far the player can see, so new riders always appear off screen */
  const A=R.ahead||270;R.riv=R.riv.filter(r=>Math.abs(r.x-p.x)<Math.max(430,A+170));R.spawn-=dt;
  if(R.riv.length<3&&R.spawn<=0&&R.phase==='race'&&p.x<end-500){
   const ahead=rnd(R)<.7,x=p.x+(ahead?A+rnd(R)*90:-190),used=R.riv.map(r=>r.tl);let l=(rnd(R)*LANES)|0;if(!ahead&&l===p.tl)l=(l+2)%LANES;
   if(flat(T,x)&&x>LINE+40&&!used.includes(l)){const c=1+((rnd(R)*3)|0),r=newBike(x,l,c);r.col=c;r.v=ahead?120:205;r.vcap=ahead?115+rnd(R)*45:205+rnd(R)*20;r.ai={turbo:0,cool:false,heat:false,mash:5,err:(rnd(R)-.5)*.5,wander:1,wl:l};r.inv=.5;R.riv.push(r);R.spawn=1.2+rnd(R)*1.6}
   else R.spawn=.25}}}

const api={LANES,G,VA,VB,LINE,START,UNIT,P,PIECES,plen,TRACKS,SKILL,build,hAt,slope,lay,itemAt,newRace,newBike,step,par,place,botTime,landing};
if(typeof module!=='undefined')module.exports=api;
return api})();
