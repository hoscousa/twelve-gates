/* Fluff Ops: the rules. A first-person team shooter in the toy world: the map and what blocks what, how soldiers move,
   how guns behave, how the computer's soldiers think, streak rewards and the score. No drawing here. */
const clamp=(v,a,b)=>v<a?a:v>b?b:v,hyp=Math.hypot,TAU=Math.PI*2;
export const EYE=1.5,EYEC=1.0,RADIUS=.42,GRAV=16,STEP=.36;
/* dmg: per pellet; head: headshot multiplier; rpm; mag; res: spare rounds; rel: reload seconds (per shell for a shotgun);
   hip / ads: spread in degrees from the hip and down the sights; kick / kh: recoil up and sideways in degrees;
   r0..r1: damage falls to 55% between these distances; zoom: how far the sights zoom; move: speed while carrying it. */
export const WEAPONS={
 ar:{n:'RATCHET AR',cls:'Assault rifle',auto:1,dmg:27,head:1.5,rpm:620,mag:30,res:150,rel:2.0,hip:2.4,ads:.22,kick:.95,kh:.38,r0:28,r1:55,adsT:.22,zoom:1.35,move:.95,pel:1,snd:'ar',lvl:1},
 smg:{n:'ZIPPER SMG',cls:'Submachine gun',auto:1,dmg:20,head:1.4,rpm:860,mag:32,res:192,rel:1.7,hip:2.0,ads:.45,kick:.6,kh:.45,r0:12,r1:28,adsT:.16,zoom:1.2,move:1.04,pel:1,snd:'smg',lvl:2},
 sg:{n:'BUCKSHOT 12',cls:'Shotgun',auto:0,dmg:13,head:1.2,rpm:78,mag:6,res:36,rel:.55,shell:1,hip:4.2,ads:3.2,kick:3.2,kh:.8,r0:7,r1:17,adsT:.2,zoom:1.15,move:.98,pel:9,snd:'sg',lvl:3},
 dmr:{n:'NEEDLE DMR',cls:'Marksman rifle',auto:0,dmg:62,head:2.0,rpm:230,mag:10,res:60,rel:2.4,hip:4.5,ads:.04,kick:2.3,kh:.5,r0:60,r1:90,adsT:.3,zoom:3.2,scope:1,move:.92,pel:1,snd:'dmr',lvl:4},
 pistol:{n:'THIMBLE 9',cls:'Pistol',auto:0,dmg:30,head:1.5,rpm:420,mag:12,res:72,rel:1.3,hip:1.8,ads:.3,kick:1.3,kh:.4,r0:14,r1:30,adsT:.12,zoom:1.15,move:1.06,pel:1,snd:'pistol',sec:1,lvl:1},
 /* what the computer's soldiers carry: the bears fire their own arms, the henchmen carry scrap guns */
 armsg:{n:'Shotgun arm',auto:0,dmg:11,head:1.2,rpm:66,mag:6,rel:2.2,hip:4.6,r0:7,r1:16,pel:8,snd:'sg',pref:[3,11]},
 cannon:{n:'Cannon arm',auto:0,proj:'ball',rpm:32,mag:1,rel:1.9,snd:'cannon',pref:[9,26]},
 hr:{n:'Scrap rifle',auto:1,dmg:16,head:1.4,rpm:470,mag:24,rel:2.3,hip:2.2,r0:22,r1:45,pel:1,snd:'ar',pref:[7,24]},
 hsg:{n:'Scrap scattergun',auto:0,dmg:10,head:1.2,rpm:62,mag:5,rel:2.5,hip:4.8,r0:6,r1:15,pel:8,snd:'sg',pref:[3,10]}};
export const STREAKS=[{id:'recon',n:'RECON KITE',need:3,t:'Shows every enemy on the map for 30 seconds.'},{id:'barrage',n:'BUTTON BARRAGE',need:5,t:'Seven shells rain down where you point.'},{id:'gunship',n:'TIN GUNSHIP',need:7,t:'A tin helicopter circles and fires on enemies in the open for 22 seconds.'}];
/* how sharp the computer's soldiers are: aim error in degrees, seconds to react, how fast they turn */
export const SKILL={recruit:{err:4.6,react:.62,turn:5.5,n:'Recruit'},regular:{err:3.1,react:.42,turn:7.5,n:'Regular'},veteran:{err:2.0,react:.28,turn:10,n:'Veteran'}};
/* ---------- the map: boxes on a flat floor. [x, z, width, depth, height, kind] ---------- */
function depot(){const B=[],b=(x,z,w,d,h,k)=>{B.push({x,z,w,d,h,k})},both=(x,z,w,d,h,k)=>{b(x,z,w,d,h,k);b(-x,-z,w,d,h,k)};
 b(0,-24.5,66,1,5,'wall');b(0,24.5,66,1,5,'wall');b(-32.5,0,1,50,5,'wall');b(32.5,0,1,50,5,'wall');
 b(0,-8,2.9,9.5,3,'wagon');b(0,8,2.9,9.5,1.05,'flat');
 both(-12,-12,7.2,2.7,2.8,'cont');both(12,-12,2.7,7.2,2.8,'cont');
 both(-5.5,2.6,4.8,3.8,3.2,'hut');
 both(-6,-3,1.2,1.2,1,'crate');both(-6,-1.7,1.2,1.2,1,'crate');both(-7.3,-2.4,1.2,1.2,2.1,'crate');
 both(-18,-4,1.3,1.3,2.1,'crate');both(-18,-2.6,1.2,1.2,1,'crate');both(-20,10,1.2,1.2,1,'crate');both(-22,-12,1.2,1.2,1,'crate');both(-21,-13.2,1.2,1.2,1,'crate');
 both(-8,-18,1.2,1.2,1,'crate');both(-3,16.5,1.2,1.2,1,'crate');both(-15,5,1.2,1.2,1,'crate');both(-14,18,1.2,1.2,2.1,'crate');both(-26,17,1.2,1.2,1,'crate');
 both(-9.5,-7,4,.5,1.1,'low');both(-16,-17,.5,4,1.1,'low');both(0,-20,6,.5,1.1,'low');both(-25,0,.5,5,1.1,'low');both(-11,8.5,.5,4,1.1,'low');
 both(-20,19.5,6.5,1.3,3,'rack');both(-27,-20,1,1,1.1,'barrel');both(-10.5,1,1,1,1.1,'barrel');both(-2.6,-14.5,1,1,1.1,'barrel');
 for(const q of B){q.x0=q.x-q.w/2;q.x1=q.x+q.w/2;q.z0=q.z-q.d/2;q.z1=q.z+q.d/2}
 return {id:'depot',name:'SCRAP DEPOT',w:64,d:48,boxes:B,
  spawn:[[[-28,-16,0],[-28,-6,0],[-28,6,0],[-28,16,0],[-22,-21,0],[-22,21,0]],[[28,16,Math.PI],[28,6,Math.PI],[28,-6,Math.PI],[28,-16,Math.PI],[22,21,Math.PI],[22,-21,Math.PI]]],
  hot:[[0,0],[0,-16],[0,17],[-9,-3],[9,3],[-14,-17],[14,17],[-15,10],[15,-10],[-21,0],[21,0],[-4,21],[4,-21],[-9,14],[9,-14]]}}
export const MAPS={depot};
/* the walking grid: which half-metre squares a soldier's body fits in */
function grid(M){const C=.5,nx=Math.round(M.w/C),nz=Math.round(M.d/C),g=new Uint8Array(nx*nz);
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=-M.w/2+(i+.5)*C,z=-M.d/2+(j+.5)*C;let bl=0;for(const b of M.boxes)if(b.h>STEP&&x>b.x0-RADIUS-.08&&x<b.x1+RADIUS+.08&&z>b.z0-RADIUS-.08&&z<b.z1+RADIUS+.08){bl=1;break}g[j*nx+i]=bl}
 return {C,nx,nz,g,ci:x=>clamp(Math.floor((x+M.w/2)/C),0,nx-1),cj:z=>clamp(Math.floor((z+M.d/2)/C),0,nz-1),cx:i=>-M.w/2+(i+.5)*C,cz:j=>-M.d/2+(j+.5)*C}}
function freeCell(N,i,j){if(!N.g[j*N.nx+i])return [i,j];for(let r=1;r<8;r++)for(let dj=-r;dj<=r;dj++)for(let di=-r;di<=r;di++){const a=i+di,b=j+dj;if(a>=0&&b>=0&&a<N.nx&&b<N.nz&&!N.g[b*N.nx+a])return [a,b]}return [i,j]}
function walk(N,x0,z0,x1,z1){const d=hyp(x1-x0,z1-z0),n=Math.ceil(d/.25);for(let k=1;k<=n;k++){const t=k/n,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t;if(N.g[N.cj(z)*N.nx+N.ci(x)])return false}return true}
/* the shortest way on foot from one spot to another, as a few straight legs */
export function path(G,x0,z0,x1,z1){const N=G.nav,[si,sj]=freeCell(N,N.ci(x0),N.cj(z0)),[ti,tj]=freeCell(N,N.ci(x1),N.cj(z1)),nx=N.nx,S=sj*nx+si,E=tj*nx+ti;if(S===E)return [[x1,z1]];
 const gs=G._gs||(G._gs=new Float32Array(nx*N.nz)),from=G._from||(G._from=new Int32Array(nx*N.nz)),st=G._st||(G._st=new Uint32Array(nx*N.nz)),tag=G._tag=(G._tag||0)+1,heap=[[0,S]];gs[S]=0;st[S]=tag;from[S]=-1;let found=false,guard=0;
 const push=(f,c)=>{heap.push([f,c]);let i=heap.length-1;while(i>0){const p=(i-1)>>1;if(heap[p][0]<=heap[i][0])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p}},pop=()=>{const t=heap[0],l=heap.pop();if(heap.length){heap[0]=l;let i=0;for(;;){const a=2*i+1,b=a+1;let m=i;if(a<heap.length&&heap[a][0]<heap[m][0])m=a;if(b<heap.length&&heap[b][0]<heap[m][0])m=b;if(m===i)break;[heap[m],heap[i]]=[heap[i],heap[m]];i=m}}return t};
 while(heap.length&&guard++<9000){const [,c]=pop();if(c===E){found=true;break}const ci=c%nx,cj=(c-ci)/nx,g0=gs[c];
  for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const a=ci+di,b=cj+dj;if(a<0||b<0||a>=nx||b>=N.nz)continue;const q=b*nx+a;if(N.g[q])continue;if(di&&dj&&(N.g[cj*nx+a]||N.g[b*nx+ci]))continue;
   const g1=g0+(di&&dj?1.414:1);if(st[q]===tag&&gs[q]<=g1)continue;st[q]=tag;gs[q]=g1;from[q]=c;push(g1+hyp(a-ti,b-tj),q)}}
 if(!found)return [[x1,z1]];const pts=[];for(let c=E;c>=0;c=from[c]){const ci=c%nx;pts.push([N.cx(ci),N.cz((c-ci)/nx)])}pts.reverse();pts[pts.length-1]=[N.cx(ti),N.cz(tj)];
 /* pull the string tight */
 const out=[];let ax=x0,az=z0,i=0;while(i<pts.length){let k=pts.length-1;while(k>i&&!walk(N,ax,az,pts[k][0],pts[k][1]))k--;out.push(pts[k]);ax=pts[k][0];az=pts[k][1];i=k+1}return out}
/* a straight line through the world: how far it gets before the floor or a box stops it */
export function ray(G,ox,oy,oz,dx,dy,dz,max){let t=max,hit=null,ny=0,nx=0,nz=0;if(dy<0){const tf=-oy/dy;if(tf<t){t=tf;hit='floor';nx=0;ny=1;nz=0}}
 for(const b of G.map.boxes){let t0=0,t1=t,ax=0,sg=0;
  if(Math.abs(dx)<1e-9){if(ox<b.x0||ox>b.x1)continue}else{let a=(b.x0-ox)/dx,c=(b.x1-ox)/dx,s=-1;if(a>c){const q=a;a=c;c=q;s=1}if(a>t0){t0=a;ax=0;sg=s}if(c<t1)t1=c;if(t0>t1)continue}
  if(Math.abs(dy)<1e-9){if(oy<0||oy>b.h)continue}else{let a=(0-oy)/dy,c=(b.h-oy)/dy,s=-1;if(a>c){const q=a;a=c;c=q;s=1}if(a>t0){t0=a;ax=1;sg=s}if(c<t1)t1=c;if(t0>t1)continue}
  if(Math.abs(dz)<1e-9){if(oz<b.z0||oz>b.z1)continue}else{let a=(b.z0-oz)/dz,c=(b.z1-oz)/dz,s=-1;if(a>c){const q=a;a=c;c=q;s=1}if(a>t0){t0=a;ax=2;sg=s}if(c<t1)t1=c;if(t0>t1)continue}
  if(t0<t&&t0>0){t=t0;hit=b;nx=ax===0?sg:0;ny=ax===1?sg:0;nz=ax===2?sg:0}}
 return {t,hit,nx,ny,nz}}
const clear=(G,ax,ay,az,bx,by,bz)=>{const dx=bx-ax,dy=by-ay,dz=bz-az,d=hyp(dx,dy,dz);if(d<1e-4)return true;return !ray(G,ax,ay,az,dx/d,dy/d,dz/d,d-.05).hit};
let SEED=1;const rnd=()=>{SEED=(SEED*1664525+1013904223)>>>0;return SEED/4294967296},gauss=()=>(rnd()+rnd()+rnd()+rnd()-2)*1.22;
/* ---------- a match ---------- */
const ROSTER=[[{n:'BUCK',model:'apoc-shotgun',w:'armsg'},{n:'MORTAR',model:'apoc-cannon',w:'cannon'},{n:'SLUG',model:'apoc-shotgun',w:'armsg',tint:1}],
 [{n:'GRUNT',model:'grunt',w:'hr'},{n:'MOOK',model:'grunt',w:'hr',tint:1},{n:'BRUTE',model:'brute',w:'hsg',hp:130,slow:.86},{n:'THUG',model:'grunt',w:'hr',tint:2}]];
export function newMatch(o){o=o||{};SEED=(o.seed>>>0)||((Math.random()*1e9)|0)||7;const M=MAPS[o.map||'depot'](),G={map:M,nav:null,t:0,phase:'warm',pt:3.2,limit:o.limit||25,time:o.time||300,score:[0,0],ents:[],shots:[],ev:[],recon:[0,0],ship:null,shells:[],skill:SKILL[o.skill]||SKILL.regular,feed:[]};G.nav=grid(M);
 const lo=o.loadout||{primary:'ar',secondary:'pistol'},mk=(team,d,i)=>({id:G.ents.length,team,name:d.n,model:d.model||null,tint:d.tint||0,bot:!!d.model,x:0,y:0,z:0,vx:0,vy:0,vz:0,yaw:0,pitch:0,rp:0,ry:0,hp:100,max:d.hp||100,slow:d.slow||1,alive:false,dead:0,h:1.7,onGround:true,crouch:false,sprint:false,slideT:0,slx:0,slz:0,hurtT:9,kills:0,deaths:0,streak:0,pts:0,
   inv:d.model?[{id:d.w,ammo:WEAPONS[d.w].mag,res:1e9}]:[{id:lo.primary,ammo:WEAPONS[lo.primary].mag,res:WEAPONS[lo.primary].res},{id:lo.secondary,ammo:WEAPONS[lo.secondary].mag,res:WEAPONS[lo.secondary].res}],cur:0,fireT:0,relT:0,swapT:0,adsK:0,bloom:0,nades:2,trig:false,shotT:9,have:[0,0,0],
   ai:{tg:null,seen:0,lkx:0,lkz:0,lkT:9,look:rnd()*.15,path:null,pi:0,rep:0,goal:null,st:rnd()<.5?1:-1,stT:0,burst:0,rest:0,react:0,stuck:0,px:0,pz:0},slot:i});
 G.ents.push(mk(0,{n:o.name||'YOU'},0));ROSTER[0].forEach((d,i)=>G.ents.push(mk(0,d,i+1)));ROSTER[1].forEach((d,i)=>G.ents.push(mk(1,d,i)));
 for(const e of G.ents)spawn(G,e,true);return G}
const wOf=e=>WEAPONS[e.inv[e.cur].id];
function spawn(G,e,first){const S=G.map.spawn[e.team];let best=S[e.slot%S.length];if(!first){let bd=-1;for(const s of S){let d=1e9;for(const q of G.ents)if(q.alive&&q.id!==e.id)d=Math.min(d,hyp(q.x-s[0],q.z-s[1])*(q.team===e.team?2.5:1));d+=rnd()*3;if(d>bd){bd=d;best=s}}}
 e.x=best[0]+(first?0:gauss()*.4);e.z=best[1]+(first?0:gauss()*.4);e.y=0;e.vx=e.vy=e.vz=0;e.yaw=best[2];e.pitch=0;e.rp=e.ry=0;e.hp=e.max;e.alive=true;e.dead=0;e.crouch=false;e.slideT=0;e.h=1.7;e.hurtT=9;e.relT=0;e.fireT=.3;e.swapT=0;e.bloom=0;e.nades=2;e.streak=0;
 for(const s of e.inv){const w=WEAPONS[s.id];s.ammo=w.mag;if(!e.bot)s.res=w.res}e.cur=0;e.ai.tg=null;e.ai.path=null;e.ai.lkT=9;G.ev.push({k:'spawn',id:e.id})}
/* ---------- moving a body through the map ---------- */
function move(G,e,wx,wz,dt,acc){const k=Math.min(1,acc*dt);e.vx+=(wx-e.vx)*k;e.vz+=(wz-e.vz)*k;e.vy-=GRAV*dt;let nx=e.x+e.vx*dt,nz=e.z+e.vz*dt,ny=e.y+e.vy*dt;const top=e.y+e.h;
 for(let it=0;it<2;it++)for(const b of G.map.boxes){if(b.h<=e.y+STEP||top<=0)continue;const cx=clamp(nx,b.x0,b.x1),cz=clamp(nz,b.z0,b.z1),dx=nx-cx,dz=nz-cz,d2=dx*dx+dz*dz;if(d2>=RADIUS*RADIUS)continue;
   if(d2>1e-8){const d=Math.sqrt(d2),p=(RADIUS-d)/d;nx+=dx*p;nz+=dz*p}else{const l=nx-b.x0,r=b.x1-nx,n=nz-b.z0,f=b.z1-nz,m=Math.min(l,r,n,f);if(m===l)nx=b.x0-RADIUS;else if(m===r)nx=b.x1+RADIUS;else if(m===n)nz=b.z0-RADIUS;else nz=b.z1+RADIUS}}
 let ground=0;for(const b of G.map.boxes)if(b.h<=e.y+STEP+.001&&nx>b.x0-RADIUS*.55&&nx<b.x1+RADIUS*.55&&nz>b.z0-RADIUS*.55&&nz<b.z1+RADIUS*.55&&b.h>ground)ground=b.h;
 if(ny<=ground){ny=ground;if(e.vy<0)e.vy=0;e.onGround=true}else e.onGround=false;/* what a wall took away is gone from his speed too */if(dt>1e-5){e.vx=(nx-e.x)/dt;e.vz=(nz-e.z)/dt}e.x=nx;e.z=nz;e.y=ny}
const eyeOf=e=>e.y+(e.h>1.5?EYE:e.h>1.2?EYEC:.7);
export const aimDir=(e,o)=>{const p=e.pitch+e.rp,y=e.yaw+e.ry,c=Math.cos(p);o[0]=Math.sin(y)*c;o[1]=Math.sin(p);o[2]=Math.cos(y)*c;return o};
/* ---------- shooting ---------- */
const _d=[0,0,0];
function hitEnt(G,sh,ox,oy,oz,dx,dy,dz,max){let best=null,bt=max,head=false;for(const e of G.ents){if(!e.alive||e.team===sh.team)continue;const s=e.h/1.7,parts=[[e.y+e.h*.86,.25*Math.max(.9,s),1],[e.y+e.h*.6,.37,0],[e.y+e.h*.33,.34,0],[e.y+e.h*.12,.27,0]];
   for(const [cy,r,hd] of parts){const mx=e.x-ox,my=cy-oy,mz=e.z-oz,tc=mx*dx+my*dy+mz*dz;if(tc<0||tc-r>bt)continue;const d2=mx*mx+my*my+mz*mz-tc*tc;if(d2>r*r)continue;const t=tc-Math.sqrt(r*r-d2);if(t<bt&&t>0){bt=t;best=e;head=!!hd}}}
 return best?{e:best,t:bt,head}:null}
function hurt(G,v,by,dmg,head,wid,px,py,pz){if(!v.alive||G.phase!=='live')return;v.hp-=dmg;v.hurtT=0;G.ev.push({k:'hit',v:v.id,by:by?by.id:-1,head,dmg,x:px,y:py,z:pz,fx:by?by.x:px,fz:by?by.z:pz});
 if(v.bot&&by&&by.alive){const a=v.ai;a.lkx=by.x;a.lkz=by.z;a.lkT=0;if(!a.tg)a.look=0}
 if(v.hp<=0){v.hp=0;v.alive=false;v.dead=0;v.deaths++;v.streak=0;G.score[1-v.team]++;if(by){by.kills++;by.streak++;by.pts+=head?150:100;if(!by.bot)for(let k=0;k<STREAKS.length;k++)if(by.streak===STREAKS[k].need){by.have[k]++;G.ev.push({k:'earn',id:by.id,s:k})}}
  G.ev.push({k:'kill',v:v.id,by:by?by.id:-1,head,w:wid,x:v.x,y:v.y,z:v.z});G.feed.push({t:G.t,by:by?by.name:'',bt:by?by.team:-1,v:v.name,vt:v.team,head,w:wid});if(G.feed.length>5)G.feed.shift()}}
function fire(G,e,err){const slot=e.inv[e.cur],w=WEAPONS[slot.id],oy=eyeOf(e);slot.ammo--;e.fireT=60/w.rpm;e.shotT=0;
 if(w.proj){aimDir(e,_d);const sp=21,up=.16;G.shots.push({k:w.proj,o:e.id,team:e.team,x:e.x+_d[0]*.6,y:oy-.15,z:e.z+_d[2]*.6,vx:_d[0]*sp+gauss()*err*.25,vy:_d[1]*sp+sp*up,vz:_d[2]*sp+gauss()*err*.25,g:9,r:3.4,dmg:85,fuse:5,bounce:0});G.ev.push({k:'shot',id:e.id,w:slot.id,proj:1,x:e.x,y:oy,z:e.z});return}
 const spread=(e.bot?w.hip*.45+err:(w.hip+(w.ads-w.hip)*e.adsK)*(1+e.bloom)+(e.onGround?hyp(e.vx,e.vz)*.14*(1-e.adsK*.6):2.5))*Math.PI/180;
 for(let k=0;k<w.pel;k++){const p=e.pitch+e.rp+gauss()*spread*.5,y=e.yaw+e.ry+gauss()*spread*.5,c=Math.cos(p),dx=Math.sin(y)*c,dy=Math.sin(p),dz=Math.cos(y)*c,wr=ray(G,e.x,oy,e.z,dx,dy,dz,140),he=hitEnt(G,e,e.x,oy,e.z,dx,dy,dz,wr.t),t=he?he.t:wr.t,hx=e.x+dx*t,hy=oy+dy*t,hz=e.z+dz*t;
  if(he){const f=t<=w.r0?1:t>=w.r1?.55:1-.45*(t-w.r0)/(w.r1-w.r0);hurt(G,he.e,e,w.dmg*f*(he.head?w.head:1),he.head,slot.id,hx,hy,hz)}else if(wr.hit)G.ev.push({k:'impact',x:hx,y:hy,z:hz,nx:wr.nx,ny:wr.ny,nz:wr.nz,m:wr.hit==='floor'?'floor':wr.hit.k});
  G.ev.push({k:'shot',id:e.id,w:slot.id,x:e.x,y:oy,z:e.z,tx:hx,ty:hy,tz:hz,first:k===0})}
 if(!e.bot){e.rp+=w.kick*(1-.35*e.adsK)*Math.PI/180;e.ry+=gauss()*w.kh*(1-.3*e.adsK)*Math.PI/180;e.bloom=Math.min(1.6,e.bloom+(w.auto?.16:.3))}}
function boom(G,x,y,z,r,dmg,by){G.ev.push({k:'boom',x,y,z,r});for(const e of G.ents){if(!e.alive||(by&&e.team===by.team&&e.id!==by.id))continue;const cy=e.y+e.h*.55,d=hyp(e.x-x,cy-y,e.z-z);if(d>r||!clear(G,x,y+.25,z,e.x,cy,e.z))continue;hurt(G,e,by,dmg*(1-.75*d/r)*(by&&e.id===by.id?.5:1),false,'boom',e.x,cy,e.z)}}
function shotsStep(G,dt){for(const s of G.shots){s.fuse-=dt;s.vy-=s.g*dt;const sp=hyp(s.vx,s.vy,s.vz),d=sp*dt,dx=s.vx/sp,dy=s.vy/sp,dz=s.vz/sp,r=ray(G,s.x,s.y,s.z,dx,dy,dz,d+.12),by=G.ents[s.o];
  const he=s.bounce?null:hitEnt(G,by,s.x,s.y,s.z,dx,dy,dz,Math.min(d,r.t));
  if(he){s.x+=dx*he.t;s.y+=dy*he.t;s.z+=dz*he.t;s.dead=true}else if(r.hit){s.x+=dx*Math.max(0,r.t-.12);s.y+=dy*Math.max(0,r.t-.12);s.z+=dz*Math.max(0,r.t-.12);
    if(s.bounce){const dn=s.vx*r.nx+s.vy*r.ny+s.vz*r.nz;s.vx=(s.vx-2*dn*r.nx)*.42;s.vy=(s.vy-2*dn*r.ny)*.42;s.vz=(s.vz-2*dn*r.nz)*.42;if(r.ny>0&&Math.abs(s.vy)<1.2){s.vy=0;s.vx*=.8;s.vz*=.8}G.ev.push({k:'clink',x:s.x,y:s.y,z:s.z})}else s.dead=true}
  else{s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt}
  if(s.fuse<=0)s.dead=true;if(s.dead)boom(G,s.x,Math.max(.1,s.y),s.z,s.r,s.dmg,by)}
 G.shots=G.shots.filter(s=>!s.dead)}
/* ---------- the player ---------- */
/* inp: mx, mz (-1..1, sideways and forward), fire, ads, jump, crouch, sprint, reload, swap, nade (the last four as taps) */
export function playerStep(G,e,inp,dt){if(!e.alive)return;const slot=e.inv[e.cur],w=WEAPONS[slot.id],live=G.phase==='live';let mx=clamp(inp.mx||0,-1,1),mz=clamp(inp.mz||0,-1,1);const ml=hyp(mx,mz);if(ml>1){mx/=ml;mz/=ml}
 const wantAds=!!inp.ads&&e.relT<=0&&e.swapT<=0&&e.slideT<=0;e.adsK=clamp(e.adsK+(wantAds?1:-1)*dt/w.adsT,0,1);
 /* slide: crouch while sprinting */
 if(inp.crouchTap&&e.sprint&&e.onGround&&e.slideT<=0&&hyp(e.vx,e.vz)>4.5){e.slideT=.7;const s=hyp(e.vx,e.vz);e.slx=e.vx/s;e.slz=e.vz/s;e.crouch=true}else if(inp.crouchTap)e.crouch=!e.crouch;
 if(inp.jump&&e.onGround&&e.slideT<=0){if(e.crouch)e.crouch=false;else{e.vy=5.9;e.onGround=false}}
 e.sprint=!!inp.sprint&&mz>.5&&!wantAds&&!e.crouch&&e.onGround&&e.slideT<=0;if(e.sprint)e.sprT=.18;else e.sprT=Math.max(0,(e.sprT||0)-dt);
 const th=e.crouch?1.25:1.7;e.h+=(th-e.h)*Math.min(1,dt*12);
 const sp=(e.sprint?6.4:e.crouch?2.3:4.3)*w.move*(1-.42*e.adsK),sy=Math.sin(e.yaw),cy=Math.cos(e.yaw);let wx=(sy*mz-cy*mx)*sp,wz=(cy*mz+sy*mx)*sp;
 if(e.slideT>0){e.slideT-=dt;const v=3.5+7*(e.slideT/.7);wx=e.slx*v;wz=e.slz*v;if(e.slideT<=0&&!inp.crouch)e.crouch=false}
 move(G,e,wx,wz,dt,e.onGround?(e.slideT>0?30:13):2.5);
 /* the gun */
 e.fireT-=dt;e.shotT+=dt;e.swapT-=dt;e.bloom=Math.max(0,e.bloom-dt*(w.auto?2.6:3.4));const rec=Math.min(1,dt*(e.shotT>.1?9:2.5));e.rp-=e.rp*rec*.8;e.ry-=e.ry*rec;
 if(e.rp>.001&&e.shotT<.1){/* the climb stays in the aim while the burst goes on */const k=e.rp*Math.min(1,dt*5);e.pitch=clamp(e.pitch+k,-1.45,1.45);e.rp-=k}
 if(inp.swap&&e.inv.length>1){e.cur=1-e.cur;e.swapT=.45;e.relT=0;e.adsK=0;G.ev.push({k:'swap',id:e.id});return}
 if(e.relT>0){e.relT-=dt;if(w.shell&&inp.fire&&slot.ammo>0&&e.relT<w.rel-.12){e.relT=0}else if(e.relT<=0){if(w.shell){slot.ammo++;slot.res--;G.ev.push({k:'shell',id:e.id});if(slot.ammo<w.mag&&slot.res>0)e.relT=w.rel}else{const n=Math.min(w.mag-slot.ammo,slot.res);slot.ammo+=n;slot.res-=n}}}
 else if((inp.reload||(slot.ammo<=0&&(inp.fire||e.shotT>.25)))&&slot.ammo<w.mag&&slot.res>0&&e.swapT<=0){e.relT=w.shell?w.rel+.3:w.rel;e.adsK=Math.min(e.adsK,.3);G.ev.push({k:'reload',id:e.id,w:slot.id})}
 const pull=!!inp.fire&&live;if(pull&&e.relT<=0&&e.swapT<=0&&e.fireT<=0&&(e.sprT||0)<=0&&e.slideT<=.25&&(w.auto||!e.trig)){if(slot.ammo>0)fire(G,e,0);else if(!e.trig)G.ev.push({k:'dry',id:e.id})}e.trig=pull;
 if(inp.nade&&e.nades>0&&live){e.nades--;aimDir(e,_d);const oy=eyeOf(e);G.shots.push({k:'nade',o:e.id,team:e.team,x:e.x+_d[0]*.5,y:oy-.1,z:e.z+_d[2]*.5,vx:_d[0]*15+e.vx*.5,vy:_d[1]*15+3.2,vz:_d[2]*15+e.vz*.5,g:13,r:5.2,dmg:135,fuse:2.3,bounce:1});G.ev.push({k:'throw',id:e.id})}}
/* ---------- the computer's soldiers ---------- */
function botStep(G,e,dt){const a=e.ai,w=wOf(e),slot=e.inv[e.cur],S=G.skill,ey=eyeOf(e);e.fireT-=dt;e.shotT+=dt;a.lkT+=dt;a.look-=dt;a.rep-=dt;a.stT-=dt;
 if(a.look<=0){a.look=.14+rnd()*.06;let best=null,bd=1e9;for(const q of G.ents){if(!q.alive||q.team===e.team)continue;const dx=q.x-e.x,dz=q.z-e.z,d=hyp(dx,dz);if(d>70)continue;let da=Math.atan2(dx,dz)-e.yaw;while(da>Math.PI)da-=TAU;while(da<-Math.PI)da+=TAU;
    if(Math.abs(da)>1.15&&d>5&&a.tg!==q&&e.hurtT>1.2&&!(G.recon[e.team]>0))continue;if(!clear(G,e.x,ey,e.z,q.x,q.y+q.h*.7,q.z))continue;const sc=d*(a.tg===q?.7:1);if(sc<bd){bd=sc;best=q}}
  if(best){if(a.tg!==best){a.react=S.react*(.7+rnd()*.6);a.burst=0}a.tg=best;a.lkx=best.x;a.lkz=best.z;a.lkT=0}else a.tg=null}
 if(a.tg&&!a.tg.alive)a.tg=null;
 /* reload */
 if(e.relT>0){e.relT-=dt;if(e.relT<=0)slot.ammo=w.mag}else if(slot.ammo<=0||(!a.tg&&slot.ammo<w.mag*.4&&a.lkT>3)){e.relT=w.rel;G.ev.push({k:'reload',id:e.id,w:slot.id})}
 let gx=null,gz=null,wantYaw=null,wantPitch=0,mvx=0,mvz=0,speed=4.3*e.slow;
 if(a.tg){const q=a.tg,dx=q.x-e.x,dz=q.z-e.z,d=hyp(dx,dz);wantYaw=Math.atan2(dx,dz);let ty=q.y+q.h*.62;if(w.proj){ty=q.y+.2+d*d*9/(2*21*21)-d*.16}wantPitch=Math.atan2(ty-ey,d);a.react-=dt;
  const [p0,p1]=w.pref;if(a.stT<=0){a.stT=.5+rnd()*1;a.st=rnd()<.5?1:-1;if(rnd()<.18)a.st=0}
  const fx=dx/d,fz=dz/d;let adv=d>p1?1:d<p0?-.8:0;mvx=fx*adv+fz*a.st*.75;mvz=fz*adv-fx*a.st*.75;speed=3.4*e.slow;
  let da=wantYaw-e.yaw;while(da>Math.PI)da-=TAU;while(da<-Math.PI)da+=TAU;
  if(G.phase==='live'&&a.react<=0&&Math.abs(da)<.16&&e.relT<=0&&e.fireT<=0&&slot.ammo>0&&d<(w.proj?34:w.r1+12)){if(a.rest>0)a.rest-=dt;else{const err=S.err*(1+hyp(q.vx,q.vz)*.11)*(q.crouch?1.12:1)*(.75+d*.012);fire(G,e,err*.55);if(w.auto){a.burst++;if(a.burst>=4+((rnd()*5)|0)){a.burst=0;a.rest=.22+rnd()*.4}}else{e.pitch+=gauss()*S.err*.01;e.yaw+=gauss()*S.err*.012}}}
  else if(a.rest>0)a.rest-=dt}
 else{if(a.lkT<5&&hyp(a.lkx-e.x,a.lkz-e.z)>1.5){gx=a.lkx;gz=a.lkz}else{if(!a.goal||hyp(a.goal[0]-e.x,a.goal[1]-e.z)<1.6||a.stuck>1.5){const H=G.map.hot;let pick=H[(rnd()*H.length)|0];for(let k=0;k<2;k++){const c=H[(rnd()*H.length)|0];if((e.team===0?c[0]:-c[0])>(e.team===0?pick[0]:-pick[0])-6&&rnd()<.6)pick=c}a.goal=[pick[0]+gauss()*1.2,pick[1]+gauss()*1.2];a.path=null;a.stuck=0}gx=a.goal[0];gz=a.goal[1]}
  if(!a.path||a.rep<=0||a.pi>=a.path.length){a.path=path(G,e.x,e.z,gx,gz);a.pi=0;a.rep=.9+rnd()*.5}
  let wp=a.path[Math.min(a.pi,a.path.length-1)];if(hyp(wp[0]-e.x,wp[1]-e.z)<.55&&a.pi<a.path.length-1){a.pi++;wp=a.path[a.pi]}const dx=wp[0]-e.x,dz=wp[1]-e.z,d=hyp(dx,dz)||1;mvx=dx/d;mvz=dz/d;wantYaw=Math.atan2(dx,dz);speed=(a.lkT<5?5.2:4.4)*e.slow}
 /* keep apart from others */
 for(const q of G.ents){if(q===e||!q.alive)continue;const dx=e.x-q.x,dz=e.z-q.z,d=hyp(dx,dz);if(d<1.1&&d>1e-4){mvx+=dx/d*(1.1-d)*2;mvz+=dz/d*(1.1-d)*2}}
 const ml=hyp(mvx,mvz);if(ml>1){mvx/=ml;mvz/=ml}
 /* do not strafe into a wall */
 if(a.tg){const N=G.nav,tx=e.x+mvx*.7,tz=e.z+mvz*.7;if(N.g[N.cj(tz)*N.nx+N.ci(tx)]){a.st=-a.st;mvx*=.1;mvz*=.1}}
 if(wantYaw!=null){let da=wantYaw-e.yaw;while(da>Math.PI)da-=TAU;while(da<-Math.PI)da+=TAU;const k=Math.min(1,S.turn*dt);e.yaw+=da*k;e.pitch+=(wantPitch-e.pitch)*k}
 e.sprint=!a.tg&&speed>4.8;move(G,e,mvx*speed,mvz*speed,dt,12);
 const mvd=hyp(e.x-a.px,e.z-a.pz);a.px=e.x;a.pz=e.z;if(!a.tg&&mvd<dt*1.2)a.stuck+=dt;else a.stuck=Math.max(0,a.stuck-dt*2)}
/* ---------- streak rewards ---------- */
export function useStreak(G,e,k,tx,tz){if(!e.alive||e.have[k]<=0||G.phase!=='live')return false;const id=STREAKS[k].id;
 if(id==='recon')G.recon[e.team]=30;else if(id==='barrage'){for(let i=0;i<7;i++)G.shells.push({t:1.1+i*.42,x:tx+gauss()*3.2,z:tz+gauss()*3.2,by:e.id})}else if(id==='gunship'){if(G.ship)return false;G.ship={team:e.team,by:e.id,t:22,a:rnd()*TAU,x:0,y:15,z:0,ft:1.5,tg:null}}
 e.have[k]--;G.ev.push({k:'streak',id:e.id,s:k,x:tx,z:tz});return true}
function streakStep(G,dt){for(let t=0;t<2;t++)G.recon[t]=Math.max(0,G.recon[t]-dt);
 for(const s of G.shells){const was=s.t;s.t-=dt;if(was>.9&&s.t<=.9)G.ev.push({k:'incoming',x:s.x,z:s.z});if(s.t<=0){boom(G,s.x,.2,s.z,5.5,150,G.ents[s.by]);s.dead=true}}G.shells=G.shells.filter(s=>!s.dead);
 const H=G.ship;if(H){H.t-=dt;H.a+=dt*.42;H.x=Math.sin(H.a)*19;H.z=Math.cos(H.a)*15;H.ft-=dt;if(H.ft<=0){H.ft=.13;if(!H.tg||!H.tg.alive||rnd()<.06){H.tg=null;let bd=1e9;for(const q of G.ents){if(!q.alive||q.team===H.team)continue;const d=hyp(q.x-H.x,q.z-H.z);if(d<bd&&clear(G,H.x,H.y,H.z,q.x,q.y+1,q.z)){bd=d;H.tg=q}}}
    const q=H.tg;if(q&&clear(G,H.x,H.y,H.z,q.x,q.y+1,q.z)){const tx=q.x+gauss()*.9,ty=q.y+.9+gauss()*.5,tz=q.z+gauss()*.9,dx=tx-H.x,dy=ty-H.y,dz=tz-H.z,d=hyp(dx,dy,dz),r=ray(G,H.x,H.y,H.z,dx/d,dy/d,dz/d,d+3),he=hitEnt(G,G.ents[H.by],H.x,H.y,H.z,dx/d,dy/d,dz/d,r.t),t=he?he.t:r.t;
     G.ev.push({k:'shot',id:-2,w:'ship',x:H.x,y:H.y,z:H.z,tx:H.x+dx/d*t,ty:H.y+dy/d*t,tz:H.z+dz/d*t,first:true});if(he)hurt(G,he.e,G.ents[H.by],19,false,'ship',he.e.x,he.e.y+1,he.e.z);else if(r.hit)G.ev.push({k:'impact',x:H.x+dx/d*t,y:H.y+dy/d*t,z:H.z+dz/d*t,nx:0,ny:1,nz:0,m:'floor'})}}
  if(H.t<=0){G.ship=null;G.ev.push({k:'shipgone'})}}}
/* ---------- one tick of the match. inp is the player's input ---------- */
export function step(G,inp,dt){G.ev.length=0;G.t+=dt;const P=G.ents[0];
 if(G.phase==='warm'){G.pt-=dt;if(G.pt<=0){G.phase='live';G.ev.push({k:'go'})}}
 else if(G.phase==='live'){G.time-=dt;if(G.score[0]>=G.limit||G.score[1]>=G.limit||G.time<=0){G.phase='over';G.win=G.score[0]===G.score[1]?-1:G.score[0]>G.score[1]?0:1;G.ev.push({k:'over',w:G.win})}}
 const frozen=G.phase==='over';
 for(const e of G.ents){e.hurtT+=dt;if(!e.alive){e.dead+=dt;if(e.dead>=(e.bot?3.5:3)&&!frozen)spawn(G,e);continue}
  if(e.hurtT>4.2&&e.hp<e.max)e.hp=Math.min(e.max,e.hp+38*dt);
  if(frozen){move(G,e,0,0,dt,10);continue}
  if(e.bot){if(G.phase==='live')botStep(G,e,dt);else move(G,e,0,0,dt,10)}else if(e.id===0)playerStep(G,e,G.phase==='warm'?{...inp,fire:false,nade:false}:inp,dt);else move(G,e,0,0,dt,10)}
 if(!frozen){shotsStep(G,dt);streakStep(G,dt)}return G}
/* where the player's aim meets the world (for calling in a barrage) */
export function aimPoint(G,e){aimDir(e,_d);const oy=eyeOf(e),r=ray(G,e.x,oy,e.z,_d[0],_d[1],_d[2],80);return [e.x+_d[0]*r.t,oy+_d[1]*r.t,e.z+_d[2]*r.t]}
/* the enemy soldier under the player's crosshair, if any */
export function under(G,e){aimDir(e,_d);const oy=eyeOf(e),r=ray(G,e.x,oy,e.z,_d[0],_d[1],_d[2],120),h=hitEnt(G,e,e.x,oy,e.z,_d[0],_d[1],_d[2],r.t);return h?h.e:null}
/* ranks: how many points each one needs */
export const RANKS=[0,600,1500,2800,4500,6600,9000,12000,15500,19500];
export const rankOf=xp=>{let r=1;for(let k=1;k<RANKS.length;k++)if(xp>=RANKS[k])r=k+1;return r};
export {eyeOf,wOf};
