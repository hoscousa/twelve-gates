/* Black Ears: a hunted ronin crosses five villages while hired blades close in.
   This file holds the world, the rules of the fight, the controls and the screens. char.js moves the fighters. */
import * as T from './three.module.min.js';
import {Char} from './char.js';

const $=id=>document.getElementById(id),clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,rand=(a,b)=>a+Math.random()*(b-a);
const SV={village:0,best:0,sound:1,won:0};try{Object.assign(SV,JSON.parse(localStorage.getItem('blackears1')||'{}'))}catch(e){}
const save=()=>{try{localStorage.setItem('blackears1',JSON.stringify(SV))}catch(e){}};
const TOUCH=matchMedia('(pointer: coarse)').matches||'ontouchstart' in window;if(TOUCH)document.body.classList.add('touch');

/* ---------- sound: everything is made on the spot from simple tones and hiss ---------- */
let AC=null,NB=null;
function audioOn(){if(!SV.sound)return;if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return}}if(AC.state!=='running')AC.resume()}
function tone(f0,f1,d,type,vol,at){if(!AC||!SV.sound)return;const t=AC.currentTime+(at||0),o=AC.createOscillator(),g=AC.createGain();o.type=type||'triangle';o.frequency.setValueAtTime(f0,t);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+d);g.gain.setValueAtTime(vol||.15,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d+.02)}
function hiss(d,vol,fc,at,q){if(!AC||!SV.sound)return;if(!NB){NB=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const a=NB.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}
 const t=AC.currentTime+(at||0),s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=NB;f.type='bandpass';f.frequency.setValueAtTime(fc||1200,t);f.Q.value=q||1;g.gain.setValueAtTime(vol||.2,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(f).connect(g).connect(AC.destination);s.start(t,Math.random()*.5,d+.05)}
const SFX={shame:()=>{[330,247,196].forEach((f,i)=>tone(f,f*.97,.3,'sawtooth',.13,i*.13));hiss(.2,.2,600)},swing:()=>{hiss(.16,.16,2400,0,.8);tone(520,180,.12,'sine',.05)},hit:()=>{hiss(.12,.32,900,0,1.2);tone(170,60,.14,'square',.16)},kill:()=>{hiss(.2,.34,700);tone(140,40,.3,'sawtooth',.18);tone(880,440,.25,'triangle',.06,.03)},
 clang:()=>{tone(1900,1500,.22,'square',.09);tone(2850,2500,.3,'triangle',.08);hiss(.06,.2,5200)},block:()=>{tone(700,500,.1,'square',.1);hiss(.07,.2,3200)},hurt:()=>{tone(260,90,.22,'sawtooth',.2);hiss(.12,.22,500)},
 dash:()=>hiss(.2,.14,1500,0,.5),warn:()=>tone(980,980,.07,'square',.05),heal:()=>{tone(660,660,.1,'sine',.12);tone(990,990,.16,'sine',.12,.09)},ui:()=>tone(620,620,.05,'square',.05),
 wave:()=>{tone(196,196,.9,'triangle',.14);tone(98,98,1.2,'sine',.16)},clear:()=>{[523,659,784,1047].forEach((f,i)=>tone(f,f,.22,'triangle',.12,i*.11))},won:()=>{[392,523,659,784,1047,1319].forEach((f,i)=>tone(f,f,.3,'triangle',.13,i*.14))},
 power:()=>{tone(220,880,.28,'sawtooth',.1);tone(440,1760,.3,'triangle',.08,.04);hiss(.25,.12,3000)},wheel:()=>{hiss(.34,.26,1800,0,.6);tone(700,220,.3,'sine',.08)},gale:()=>{hiss(.3,.24,3600,0,.7);tone(1200,300,.24,'triangle',.07)},slam:()=>{tone(110,38,.5,'sawtooth',.24);hiss(.34,.36,260);tone(60,40,.5,'sine',.2,.02)},orb:()=>{tone(784,784,.1,'sine',.1);tone(1175,1175,.22,'sine',.1,.09)},charge:()=>{tone(300,520,.4,'sawtooth',.07);tone(304,526,.4,'sawtooth',.07)},no:()=>tone(180,150,.1,'square',.06),
 fall:()=>{[392,330,262,196].forEach((f,i)=>tone(f,f,.3,'sawtooth',.1,i*.16))},gate:()=>{tone(130,90,.6,'sawtooth',.12);hiss(.5,.12,400)}};
const sfx=n=>{if(SFX[n])SFX[n]()};

/* ---------- the stage ---------- */
const cv=$('game'),R=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});R.outputColorSpace=T.SRGBColorSpace;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(46,1,.5,260);
const hemi=new T.HemisphereLight(0xffffff,0x556655,1.5),sun=new T.DirectionalLight(0xffffff,1.9);scene.add(hemi,sun);scene.fog=new T.Fog(0xdddddd,26,95);
let PORT=false;
function resize(){const w=innerWidth,h=innerHeight;R.setPixelRatio(Math.min(devicePixelRatio||1,1.75));R.setSize(w,h,false);cam.aspect=w/h;PORT=h>w;cam.fov=PORT?60:46;cam.updateProjectionMatrix()}
addEventListener('resize',resize);addEventListener('orientationchange',()=>setTimeout(resize,200));resize();

/* buildings, trees and fences are all poured into one coloured mesh so a whole village costs one draw */
const UNIT={box:new T.BoxGeometry(1,1,1).toNonIndexed(),cyl:new T.CylinderGeometry(1,1,1,8).toNonIndexed(),cone:new T.ConeGeometry(1,1,8).toNonIndexed(),ball:new T.IcosahedronGeometry(1,1),
 roof:(()=>{const p=[-.5,0,-.5,.5,0,-.5,0,1,-.5, .5,0,.5,-.5,0,.5,0,1,.5, -.5,0,.5,-.5,0,-.5,0,1,-.5,-.5,0,.5,0,1,-.5,0,1,.5, .5,0,-.5,.5,0,.5,0,1,.5,.5,0,-.5,0,1,.5,0,1,-.5];
  /* every face is turned to point outwards, so the roof takes the light */
  for(let i=0;i<p.length;i+=9){const ax=p[i+3]-p[i],ay=p[i+4]-p[i+1],az=p[i+5]-p[i+2],bx=p[i+6]-p[i],by=p[i+7]-p[i+1],bz=p[i+8]-p[i+2],nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx,cx=(p[i]+p[i+3]+p[i+6])/3,cy=(p[i+1]+p[i+4]+p[i+7])/3-.3,cz=(p[i+2]+p[i+5]+p[i+8])/3;
   if(nx*cx+ny*cy+nz*cz<0)for(let k=0;k<3;k++){const t=p[i+3+k];p[i+3+k]=p[i+6+k];p[i+6+k]=t}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();return g})()};
const _m=new T.Matrix4(),_n=new T.Matrix3(),_v=new T.Vector3(),_q=new T.Quaternion(),_s=new T.Vector3(),_e=new T.Euler(),_c=new T.Color();
class Build{constructor(){this.p=[];this.n=[];this.c=[]}
 add(g,x,y,z,sx,sy,sz,col,ry,rx,rz){_e.set(rx||0,ry||0,rz||0,'YXZ');_q.setFromEuler(_e);_m.compose(_v.set(x,y,z),_q,_s.set(sx,sy,sz));_n.getNormalMatrix(_m);_c.set(col);const P=g.attributes.position,N=g.attributes.normal,sh=.9+Math.random()*.2;
  for(let i=0;i<P.count;i++){_v.fromBufferAttribute(P,i).applyMatrix4(_m);this.p.push(_v.x,_v.y,_v.z);_v.fromBufferAttribute(N,i).applyMatrix3(_n).normalize();this.n.push(_v.x,_v.y,_v.z);this.c.push(_c.r*sh,_c.g*sh,_c.b*sh)}}
 box(x,y,z,w,h,d,col,ry,rx,rz){this.add(UNIT.box,x,y+h/2,z,w,h,d,col,ry,rx,rz)}
 cyl(x,y,z,r,h,col,rx,rz){this.add(UNIT.cyl,x,y+h/2,z,r,h,r,col,0,rx,rz)}
 cone(x,y,z,r,h,col){this.add(UNIT.cone,x,y+h/2,z,r,h,r,col)}
 ball(x,y,z,rx,ry,rz,col){this.add(UNIT.ball,x,y,z,rx,ry,rz,col)}
 roof(x,y,z,w,h,d,col,ry){this.add(UNIT.roof,x,y,z,w,h,d,col,ry)}
 mesh(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));return new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true}))}}

const RAD=13,GATE_Z=13.6;
/* the five villages: light, colours, what stands in them, who is waiting. g: swordsman, f: quick blade, h: big bruiser, B: the general */
const VILLAGES=[
 {name:'Reedwater',sub:'Dawn over the paddies',sky:[0x4f8fd8,0xf6d8b0],fog:0xead6b8,grass:0x6c9c48,dirt:0xb8996a,sun:0xfff0d6,amb:[0xdfeaff,0x70804e],wall:0xe9dfc6,roof:0x7a5a3a,kind:'paddy',hue:null,motes:'petal',
  waves:[['g','g'],['g','g','g'],['g','f','g','g']]},
 {name:'Lantern Market',sub:'Sunset, and the stalls are shut',sky:[0x4a3a78,0xf6a25c],fog:0xe8a070,grass:0x7a8a44,dirt:0xb08a62,sun:0xffc890,amb:[0xffd8b0,0x6a5a50],wall:0xe6d2b0,roof:0x4a4e60,kind:'market',hue:215,motes:'ember',
  waves:[['g','g','f'],['f','f','g','g'],['h','g','g','f']]},
 {name:'Greenwhisper',sub:'Mist in the bamboo',sky:[0x3f7a66,0xcfe6c8],fog:0xc4dcc0,grass:0x4f8a3e,dirt:0x8f8a5c,sun:0xe8ffe0,amb:[0xd6f0d6,0x3f6a3c],wall:0xd9d6b8,roof:0x3e5a40,kind:'bamboo',hue:130,motes:'leaf',
  waves:[['f','f','g','g'],['h','f','f','g'],['h','h','g','f','f']]},
 {name:'Frostgate',sub:'Snow on the high road',sky:[0x6f90b8,0xeef3f8],fog:0xe6edf4,grass:0xeef3f8,dirt:0xd2dce8,sun:0xffffff,amb:[0xf0f6ff,0x8a98b0],wall:0xd8d2c4,roof:0xf4f7fb,kind:'snow',hue:280,motes:'snow',
  waves:[['g','g','f','f','g'],['h','h','f','f'],['h','f','f','g','g','h']]},
 {name:'Ravenhold',sub:'Night. The general is waiting',sky:[0x070a1e,0x2a2c58],fog:0x1a1c3a,grass:0x2c3a34,dirt:0x5c5c72,sun:0x9fb0ff,amb:[0x6a78c0,0x1a1c2c],wall:0x3a3c52,roof:0x1a1c2a,kind:'fort',hue:175,motes:'fly',
  waves:[['f','f','g','g','h'],['h','h','f','f','g','g'],['B','g','g','f','f']]}];
const KIND={g:{hp:36,spd:3.3,dmg:10,wind:.62,rec:.8,reach:2.15,scale:1,sp:'thrust',name:'swordsman'},f:{hp:26,spd:4.8,dmg:8,wind:.42,rec:.55,reach:2.05,scale:.9,sp:'flicker',name:'quick blade'},
 h:{hp:92,spd:2.6,dmg:20,wind:.9,rec:1.1,reach:2.6,scale:1.24,heavy:1,sp:'slam',name:'bruiser'},B:{hp:340,spd:3.5,dmg:17,wind:.52,rec:.7,reach:2.9,scale:1.5,heavy:1,boss:1,sp:'boss',name:'general'}};

let world=null,gateBars=null,motes=null,glows=[],solids=[],spots=[];
function soft(col,size){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
const TEX_SHADOW=soft('rgba(0,0,0,.62)'),TEX_GLOW=soft('rgba(255,200,110,1)'),TEX_SPARK=soft('rgba(255,255,255,1)');
const shadowGeo=new T.CircleGeometry(1,20).rotateX(-Math.PI/2),shadowMat=new T.MeshBasicMaterial({map:TEX_SHADOW,transparent:true,depthWrite:false});

function buildVillage(V){LEAF.cols=LEAFCOL[V.kind];LEAF.dur=0;LEAF.next=rand(4,6.5);WIND.x=WIND.z=0;for(const q of LEAF.on)q.life=0;if(world){scene.remove(world);world.traverse(o=>{if(o.geometry&&o.geometry!==shadowGeo)o.geometry.dispose()})}
 world=new T.Group();scene.add(world);glows=[];solids=[];spots=[];const B=new Build(),night=V.kind==='fort',snow=V.kind==='snow';
 scene.fog.color.set(V.fog);scene.fog.near=night?18:26;scene.fog.far=night?70:95;scene.background=new T.Color(V.fog);hemi.color.set(V.amb[0]);hemi.groundColor.set(V.amb[1]);hemi.intensity=night?1.7:1.55;sun.color.set(V.sun);sun.intensity=night?1.1:1.9;sun.position.set(-6,12,-7);
 /* sky dome fading from zenith to horizon */
 {const g=new T.SphereGeometry(180,20,10),P=g.attributes.position,col=[],a=new T.Color(V.sky[0]),b=new T.Color(V.sky[1]);for(let i=0;i<P.count;i++){const t=clamp(P.getY(i)/110,0,1);_c.copy(b).lerp(a,Math.pow(t,.6));col.push(_c.r,_c.g,_c.b)}g.setAttribute('color',new T.Float32BufferAttribute(col,3));world.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,fog:false,depthWrite:false})))}
 /* ground: grass all round, a trodden clearing in the middle, a path to the gate */
 const gr=new T.Mesh(new T.CircleGeometry(140,40).rotateX(-Math.PI/2),new T.MeshLambertMaterial({color:V.grass}));world.add(gr);
 {const g=new T.CircleGeometry(RAD+1.2,48).rotateX(-Math.PI/2),P=g.attributes.position,col=[],a=new T.Color(V.dirt),b=new T.Color(V.grass);for(let i=0;i<P.count;i++){const r=Math.hypot(P.getX(i),P.getZ(i))/(RAD+1.2);_c.copy(a).lerp(b,Math.pow(r,5));const n=.94+Math.random()*.1;col.push(_c.r*n,_c.g*n,_c.b*n)}g.setAttribute('color',new T.Float32BufferAttribute(col,3));const m=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true}));m.position.y=.02;world.add(m)}
 B.box(0,.0,GATE_Z+9,3.4,.03,18,V.dirt);B.box(0,.0,-RAD-8,3.4,.03,16,V.dirt);
 for(let i=0;i<26;i++){const a=Math.random()*6.283,r=Math.random()*RAD;B.ball(Math.sin(a)*r,.03,Math.cos(a)*r,.16+Math.random()*.2,.05,.14+Math.random()*.16,snow?0xb9c6d6:0x8a7a5a)}
 const dark=night?0x24263a:0x4a3626,beam=night?0x1c1e30:0x5a4230,paper=night?0xffc86a:0xf4ecd6,stone=snow?0xc4ccd8:night?0x3c3e54:0x9a958a,wood=night?0x2c2e44:0x8a6a48,straw=0xc9a85a,cloths=[0x2f5fae,0xa8452f,0x3f7a55,0x6a4a8a,0xc8962e];
 /* anything solid standing in the square: fighters and villagers walk round it */
 const solid=(x,z,r)=>{if(Math.hypot(x,z)<RAD+1)solids.push({x,z,r})},spot=(x,z)=>spots.push([x,z]);
 /* a house: a stone footing, plastered walls in a timber frame, boarded below the sill, latticed paper windows, a sliding door under a split cloth, and a tiled or thatched roof with its ridge along the front */
 const tint=(c,k)=>{_c.set(c);return ((Math.min(255,_c.r*255*k)|0)<<16)|((Math.min(255,_c.g*255*k)|0)<<8)|(Math.min(255,_c.b*255*k)|0)},plank=night?0x222438:snow?0x5c4c40:0x6b4c32;
 const house=(x,z,ry,w,d,h,o)=>{o=o||{};const fx=Math.sin(ry),fz=Math.cos(ry),sx=Math.cos(ry),sz=-Math.sin(ry),f=d/2,hs=(Math.abs(x*13+z*7)|0),rc=o.roof||V.roof,wc=tint(o.wall||V.wall,.93+(hs%5)*.035),dr=o.door||0,det=!o.far;
  const put=(a,b,y,bw,bh,bd,col,rx)=>B.box(x+fx*b+sx*a,y,z+fz*b+sz*a,bw,bh,bd,col,ry,rx),top=(a,b,y,bw,bh,bd,col)=>B.roof(x+fx*b+sx*a,y,z+fz*b+sz*a,bd,bh,bw,col,ry+Math.PI/2),gab=(a,b,y,bw,bh,bd,col)=>B.roof(x+fx*b+sx*a,y,z+fz*b+sz*a,bw,bh,bd,col,ry);
  put(0,0,0,w+.34,.34,d+.34,stone);put(0,0,.3,w,h,d,wc);
  for(const a of[-w/2,w/2])for(const b of[-f,f])put(a,b,.3,.18,h,.18,beam);put(0,f,.3+h-.16,w,.16,.12,beam);
  const hk=Math.min(.85,h*.33),lit0=night&&Math.random()<.65;
  if(det){put(0,-f,.3+h-.16,w,.16,.12,beam);for(const a of[-w/2,w/2])put(a,0,.3+h-.16,.12,.16,d,beam);if(Math.abs(dr)>.7)put(0,f+.02,.3,.13,h,.1,beam);
   /* boards below the sill, with battens */
   put(0,f+.025,.3,w,hk,.05,plank);put(0,-f-.025,.3,w,hk,.05,plank);for(const a of[-1,1])put(a*(w/2+.025),0,.3,.05,hk,d,plank);
   for(let a=-w/2+.28;a<w/2-.1;a+=.5){if(Math.abs(a-dr)<.75)continue;put(a,f+.055,.3,.045,hk,.03,beam)}for(const a of[-1,1])for(let b=-f+.3;b<f-.1;b+=.62)put(a*(w/2+.055),b,.3,.03,hk,.045,beam);
   put(0,f+.04,.3+hk,w,.08,.07,beam);for(const a of[-1,1]){put(a*(w/2+.04),0,.3+hk,.07,.08,d,beam);put(a*(w/2+.02),0,.3+h*.74,.08,.09,d,beam)}put(0,f+.02,.3+h*.74,w,.09,.08,beam)}
  else{put(0,f,.3+h*.45,w,.09,.08,beam)}
  /* the door: two sliding panels, paper on a grid for the better houses and plain boards for the rest */
  put(dr,f+.035,.3,1.36,1.9,.07,beam);const shoji=!!o.porch,dc=shoji?(night&&!lit0?0x14162a:paper):0x3a2a1e;for(const k of[-1,1])put(dr+k*.33,f+.06,.38,.6,1.74,.04,dc);
  if(det&&shoji){for(let k=1;k<=3;k++)put(dr,f+.085,.38+k*.44,1.24,.035,.02,beam);for(const k of[-.48,-.18,.18,.48])put(dr+k,f+.085,.38,.03,1.74,.02,beam);if(lit0)glows.push([x+fx*(f+.5)+sx*dr,1.3,z+fz*(f+.5)+sz*dr,3])}
  if(!o.porch&&det)put(dr,f+.62,0,1.3,.15,.7,stone);
  {const cl=o.cloth||cloths[hs%5];for(const k of[-1,0,1])put(dr+k*.42,f+.1,1.82,.39,.4,.03,cl);put(dr,f+.1,2.22,1.36,.05,.05,beam)}
  /* windows: paper behind a wooden lattice, under a little hood */
  for(const a of[-w*.31,w*.31]){if(Math.abs(a-dr)<1.05)continue;const lit=night&&Math.random()<.65;put(a,f+.03,1.2,1.1,.8,.06,night&&!lit?0x14162a:paper);for(let k=-2;k<=2;k++)put(a+k*.2,f+.06,1.2,.04,.8,.04,beam);put(a,f+.06,2,1.26,.07,.07,beam);put(a,f+.06,1.13,1.26,.07,.09,beam);
   if(det){for(const k of[-1,1])put(a+k*.59,f+.06,1.2,.07,.8,.07,beam);put(a,f+.06,1.58,1.1,.035,.04,beam);put(a,f+.24,2.1,1.4,.05,.44,tint(rc,.8),.38)}
   if(lit)glows.push([x+fx*(f+.5)+sx*a,1.6,z+fz*(f+.5)+sz*a,3])}
  for(const a of[-1,1]){put(a*(w/2+.03),0,1.25,.06,.7,d*.34,a<0&&night?0x14162a:paper);if(det){for(let k=-1;k<=1;k++)put(a*(w/2+.06),k*d*.1,1.25,.04,.7,.045,beam);put(a*(w/2+.06),0,1.95,.07,.06,d*.38,beam);put(a*(w/2+.06),0,1.2,.07,.06,d*.38,beam)}}
  /* a covered walk along the front */
  if(o.porch){put(0,f+.7,0,w*.92,.22,1.4,wood);put(0,f+1.38,.02,w*.92,.2,.06,tint(wood,.7));put(0,f+1.55,0,1.2,.12,.5,stone);for(const a of[-w*.42,0,w*.42]){if(!a&&Math.abs(dr)<.7)continue;put(a,f+1.3,.22,.12,h*.74,.12,beam)}put(0,f+1.3,.22+h*.74-.1,w*.9,.1,.1,beam);
   put(0,f+.82,.3+h*.72,w*1.0,.09,1.7,rc,.2);if(!snow)for(let a=-w*.45;a<=w*.451;a+=w*.15)put(a,f+.82,.3+h*.72+.07,.06,.05,1.7,tint(rc,1.22),.2)}
  /* a lean-to store against one side */
  if(o.shed){const a=(hs&1?1:-1)*(w/2+.85);put(a,-d*.1,0,1.6,1.65,d*.62,plank);put(a,-d*.1+d*.31+.02,.1,.8,1.3,.05,tint(plank,.7));put(a,-d*.1,1.72,1.9,.09,d*.78,tint(rc,.9),.24);for(const k of[-.5,.5])put(a+k*1.5,-d*.1+d*.31,0,.1,1.5,.1,beam)}
  let y=.3+h;if(o.up){top(0,0,y,w*1.28,.5,d*1.3,rc);put(0,f*1.3,y-.05,w*1.28,.09,.1,beam);if(det&&!snow)for(let a=-w*.6;a<=w*.601;a+=w*.15)put(a,f*1.02,y+.14,.06,.05,d*.34,tint(rc,1.22),.6);y+=.12;const u=h*.72;put(0,0,y,w*.8,u,d*.8,wc);for(const a of[-w*.4,w*.4])for(const b of[-f*.8,f*.8])put(a,b,y,.14,u,.14,beam);put(0,f*.8,y+u-.12,w*.8,.12,.1,beam);
   for(const a of[-w*.2,w*.2]){put(a,f*.8+.03,y+u*.3,w*.26,u*.45,.06,night&&Math.random()<.4?0x14162a:paper);for(const k of[-1,0,1])put(a+k*w*.065,f*.8+.06,y+u*.3,.04,u*.45,.04,beam);put(a,f*.8+.06,y+u*.3+u*.45,w*.3,.06,.06,beam);put(a,f*.8+.06,y+u*.3-.05,w*.3,.06,.07,beam)}
   put(0,f*.8+.3,y,w*.8,.06,.06,beam);for(let k=-3;k<=3;k++)put(k*w*.12,f*.8+.3,y,.05,.42,.05,beam);put(0,f*.8+.3,y+.4,w*.8,.06,.06,beam);y+=u;w*=.8;d*=.8}
  /* the roof */
  const rh=h*(o.thatch?.82:.62),W=w*1.3,hr=d*.67,ph=Math.atan2(rh,hr),SL=Math.hypot(hr,rh);top(0,0,y,W,rh,d*1.34,rc);put(0,d*.67,y-.04,W,.09,.1,beam);put(0,-d*.67,y-.04,W,.09,.1,beam);
  if(o.thatch){/* thick eaves, a bound ridge and crossed poles */for(const k of[-1,1])put(0,k*(hr-.3),y+rh*.3/hr-.02,W*1.01,.2,.62,tint(rc,.8),k*ph);put(0,0,y+rh-.16,W*.98,.26,.56,tint(rc,.72));if(det)for(let a=-W*.4;a<=W*.401;a+=W*.2)for(const k of[-1,1])put(a,0,y+rh-.06,.07,.07,1.15,beam,k*.75)}
  else{put(0,0,y+rh-.07,W+.08,.17,.3,tint(rc,snow?.8:.68));for(const a of[-1,1])put(a*W/2,0,y+rh-.02,.16,.3,.4,tint(rc,snow?.7:.55));
   /* rows of tiles running down both slopes */if(det&&!snow)for(let a=-W/2+.22;a<W/2-.1;a+=.56)for(const k of[-1,1])put(a,k*hr/2,y+rh/2-.005,.075,.06,SL,tint(rc,1.24),k*ph)}
  if(det){/* plastered gable ends behind their barge boards */for(const a of[-1,1]){top(a*(W/2+.015),0,y+.02,.03,rh*.8,d*1.34*.8,wc);put(a*(W/2+.05),0,y+rh*.26,.04,.3,.34,beam);for(const k of[-1,1])put(a*(W/2+.03),k*hr/2,y+rh/2-.07,.09,.14,SL,dark,k*ph)}}
  /* a small gable over the door of the larger houses */
  if(o.gable&&!o.up){const gl=hr+.5;gab(dr,gl/2+.1,y-.02,2.3,rh*.62,gl,rc);if(!snow&&!o.thatch)for(const k of[-1,1])for(let b=.5;b<gl;b+=.56)put(dr+k*.575,b+.1,y+rh*.31+.02,Math.hypot(1.15,rh*.62),.05,.07,tint(rc,1.24),0);put(dr,gl+.12,y-.02,2.3,.09,.1,beam);gab(dr,gl+.105,y+.03,2.3*.8,rh*.62*.8,.03,wc);put(dr,gl+.13,y+rh*.14,.3,.3,.03,beam)}
  if(snow){for(const k of[-1,1])put(0,k*hr*.5,y+rh*.5+.02,W*.96,.13,SL*.72,0xffffff,k*ph);put(w*.3,-d*.2,y+rh*.4,.5,1.2,.5,0x6a6460);B.ball(x+sx*w*.3-fx*d*.2,y+rh*.4+1.6,z+sz*w*.3-fz*d*.2,.4,.3,.4,0xe6ecf4);B.ball(x+sx*w*.3-fx*d*.2+.3,y+rh*.4+2.2,z+sz*w*.3-fz*d*.2,.55,.4,.55,0xeef2f8)}
  if(o.sign){put(w*.5-.2,f+.55,1.9,.07,.7,.55,o.sign);put(w*.5-.2,f+.3,2.62,.07,.07,.6,beam)}
  if(o.lamp){put(-w*.5+.3,f+.3,1.75,.26,.36,.26,0xffb84a);put(-w*.5+.3,f+.3,2.11,.32,.06,.32,0x2a1c16);glows.push([x+fx*(f+.35)-sx*(w*.5-.3),1.95,z+fz*(f+.35)-sz*(w*.5-.3),2.4])}
  /* a rain barrel at the corner, and stepping stones from the door to the square */
  if(det&&hs%3===0){const a=(hs&1?-1:1)*(w/2-.05),bx=x+fx*(f+.42)+sx*a,bz=z+fz*(f+.42)+sz*a;B.cyl(bx,0,bz,.3,.72,0x6a4a2e);B.cyl(bx,.2,bz,.315,.05,0x35353c);B.cyl(bx,.54,bz,.315,.05,0x35353c);B.cyl(bx,.72,bz,.25,.02,snow?0xdfe8f2:0x3a5a6a)}
  if(o.path)for(let k=0;k<3;k++){const b=f+(o.porch?2.3:1.5)+k*.95,a=dr+(k&1?.14:-.12);B.box(x+fx*b+sx*a,0,z+fz*b+sz*a,.62,.06,.46,stone,ry+(k-1)*.3)}};
 const tree=(x,z,s)=>{B.cyl(x,0,z,.2*s,2.2*s,0x5a4028);const c=snow?0x9fb4a6:V.kind==='bamboo'?0x3f8a3c:night?0x1c3028:0x4c9a45;B.ball(x,2.9*s,z,1.5*s,1.25*s,1.5*s,c);B.ball(x+.8*s,2.4*s,z+.3*s,1*s,.9*s,1*s,c);B.ball(x-.7*s,2.5*s,z-.4*s,1.05*s,.9*s,1.05*s,c);if(snow)B.ball(x,3.6*s,z,1.1*s,.5*s,1.1*s,0xf4f8fc);solid(x,z,.45)};
 const pine=(x,z,s)=>{B.cyl(x,0,z,.18*s,1.2*s,0x4a3524);for(let k=0;k<3;k++){B.cone(x,1+k*1.15*s,z,(1.5-k*.38)*s,1.9*s,night?0x16282a:0x2f5f48);if(snow)B.cone(x,1.75+k*1.15*s,z,(1.02-k*.3)*s,1.1*s,0xf4f8fc)}solid(x,z,.5)};
 const bamboo=(x,z)=>{for(let k=0;k<5;k++){const bx=x+rand(-.7,.7),bz=z+rand(-.7,.7),h=rand(6,9.5);B.cyl(bx,0,bz,.085,h,k&1?0x6aa84e:0x4f9244,rand(-.05,.05),rand(-.05,.05));for(let j=0;j<4;j++)B.ball(bx+rand(-.5,.5),h*rand(.55,1),bz+rand(-.5,.5),.75,.12,.3,0x5aa648)}};
 const lantern=(x,z)=>{B.box(x,0,z,.14,2.3,.14,0x3a2a20);B.box(x,2.3,z,.9,.1,.14,0x3a2a20);B.box(x+.3,1.72,z,.36,.5,.36,0xffb84a);B.box(x+.3,2.2,z,.44,.08,.44,0x2a1c16);glows.push([x+.3,1.95,z,2.6]);solid(x,z,.3)};
 const fence=(a0,a1,r)=>{const n=Math.max(2,Math.round((a1-a0)*r/1.5));for(let i=0;i<=n;i++){const a=lerp(a0,a1,i/n),x=Math.sin(a)*r,z=Math.cos(a)*r;B.box(x,0,z,.14,1.05,.14,night?0x24263a:0x6a5038);if(i<n){const b=lerp(a0,a1,(i+.5)/n),L=(a1-a0)*r/n;B.box(Math.sin(b)*r,.72,Math.cos(b)*r,L,.09,.07,wood,b+Math.PI/2);B.box(Math.sin(b)*r,.36,Math.cos(b)*r,L,.09,.07,wood,b+Math.PI/2)}}};
 const well=(x,z)=>{B.cyl(x,0,z,.85,.75,stone);B.cyl(x,.74,z,.62,.03,0x2a3a4a);for(const s of[-1,1])B.box(x+s*.75,0,z,.12,2.1,.12,beam);B.roof(x,2.05,z,1.3,.55,2.1,V.roof,Math.PI/2);B.box(x,1.75,z,1.5,.08,.08,beam);B.cyl(x+.2,1.05,z,.14,.24,0x6a5038);solid(x,z,1.05);spot(x*.82,z*.82)};
 const stall=(x,z,col)=>{const ry=Math.atan2(-x,-z),sx=Math.cos(ry),sz=-Math.sin(ry),fx=Math.sin(ry),fz=Math.cos(ry);B.box(x,0,z,2.5,.9,1.05,wood,ry);B.box(x,.9,z,2.6,.07,1.15,0x5a4230,ry);for(const a of[-1.2,1.2])for(const b of[-.5,.5])B.box(x+sx*a+fx*b,0,z+sz*a+fz*b,.1,2.3,.1,beam,ry);
  B.box(x+fx*.15,2.3,z+fz*.15,2.9,.08,1.9,col,ry,.2);B.box(x+fx*1.02,2.02,z+fz*1.02,2.9,.26,.05,col,ry);for(let k=0;k<4;k++){const a=-.9+k*.6,c=[0xd9772e,0x8fc15a,0xe8d27a,0xc8463a][k];B.box(x+sx*a,.97,z+sz*a,.42,.18,.6,0x8a6a3a,ry);B.ball(x+sx*a,1.2,z+sz*a,.17,.13,.24,c)}solid(x,z,1.45);spot(x+fx*1.9,z+fz*1.9)};
 const cart=(x,z,ry)=>{const sx=Math.cos(ry),sz=-Math.sin(ry),fx=Math.sin(ry),fz=Math.cos(ry);B.box(x,.62,z,1.2,.12,2,wood,ry);for(const a of[-.6,.6])B.box(x+sx*a,.74,z+sz*a,.07,.38,2,beam,ry);B.box(x-fx*1,.74,z-fz*1,1.2,.38,.07,beam,ry);
  for(const a of[-.72,.72]){B.add(UNIT.cyl,x+sx*a,.5,z+sz*a,.5,.09,.5,0x3a2a20,ry,0,Math.PI/2);B.add(UNIT.cyl,x+sx*a*1.05,.5,z+sz*a*1.05,.1,.12,.1,0x8a6a48,ry,0,Math.PI/2)}
  for(const a of[-.45,.45])B.box(x+sx*a+fx*1.7,.42,z+sz*a+fz*1.7,.07,.07,1.5,beam,ry,.16);B.ball(x-fx*.3,.98,z-fz*.3,.42,.3,.5,snow?0xf4f8fc:0xd9c9a0);B.ball(x+fx*.4+sx*.15,.95,z+fz*.4+sz*.15,.36,.26,.4,snow?0xe6ecf4:0xc9b68a);solid(x,z,1.3);spot(x*.8,z*.8)};
 const barrels=(x,z,n)=>{for(let i=0;i<n;i++){const a=i*2.1,r=i?.62:0,bx=x+Math.cos(a)*r,bz=z+Math.sin(a)*r;B.cyl(bx,0,bz,.3,.74,0x7a5230);B.cyl(bx,.16,bz,.315,.06,0x3a3a40);B.cyl(bx,.5,bz,.315,.06,0x3a3a40);B.cyl(bx,.74,bz,.27,.02,0x5a3c22)}solid(x,z,n>1?.95:.45)};
 const crates=(x,z)=>{B.box(x,0,z,.8,.7,.8,0x9a7a4a,.3);B.box(x+.78,0,z+.2,.7,.6,.7,0x8a6a3a,-.2);B.box(x+.3,.7,z+.1,.6,.55,.6,0xa8854f,.6);solid(x+.35,z+.1,1)};
 const hay=(x,z)=>{B.ball(x,.5,z,1,.75,1,straw);B.ball(x,1.05,z,.7,.5,.7,0xd9b96a);B.cone(x,1.3,z,.5,.5,0xe0c478);solid(x,z,1.05)};
 const stoneLamp=(x,z)=>{const lit=night||V.kind==='market'||V.kind==='bamboo';B.box(x,0,z,.5,.18,.5,stone);B.box(x,.18,z,.2,.8,.2,stone);B.box(x,.98,z,.46,.1,.46,stone);B.box(x,1.08,z,.3,.3,.3,lit?0xffc86a:0xd9d2bc);B.roof(x,1.38,z,.62,.24,.62,stone,0);B.roof(x,1.38,z,.62,.24,.62,stone,Math.PI/2);if(lit)glows.push([x,1.25,z,2]);solid(x,z,.42)};
 const flag=(x,z,col)=>{B.box(x,0,z,.09,4.4,.09,beam);B.box(x+.34,1.6,z,.58,2.6,.04,col);B.box(x+.34,2.6,z+.03,.3,.3,.02,0xf4ecd6);B.box(x+.3,4.2,z,.75,.07,.07,beam);solid(x,z,.25)};
 const bench=(x,z,ry)=>{const sx=Math.cos(ry),sz=-Math.sin(ry);B.box(x,.38,z,1.6,.08,.44,wood,ry);for(const a of[-.62,.62])B.box(x+sx*a,0,z+sz*a,.1,.38,.38,beam,ry);solid(x,z,.8);spot(x*.86,z*.86)};
 const shrine=(x,z)=>{const ry=Math.atan2(-x,-z),fx=Math.sin(ry),fz=Math.cos(ry);B.box(x,0,z,2.2,.5,2.2,stone,ry);B.box(x+fx*1.25,0,z+fz*1.25,1.2,.25,.5,stone,ry);B.box(x,.5,z,1.3,1.1,1.1,0x8a2f2a,ry);B.box(x+fx*.56,.6,z+fz*.56,.6,.8,.05,0x2a1e16,ry);B.roof(x,1.6,z,1.5,.7,1.9,0x3a4a3a,ry+Math.PI/2);B.box(x,2.26,z,1.95,.1,.16,0xc8a23a,ry);
  const gx=x+fx*2.5,gz=z+fz*2.5,sx=Math.cos(ry),sz=-Math.sin(ry);for(const a of[-.8,.8])B.cyl(gx+sx*a,0,gz+sz*a,.09,2.1,0xb3362e);B.box(gx,2.05,gz,2.2,.13,.16,0xb3362e,ry);B.box(gx,1.7,gz,1.8,.1,.12,0xb3362e,ry);solid(x,z,1.5);solid(gx+sx*.8,gz+sz*.8,.25);solid(gx-sx*.8,gz-sz*.8,.25);spot(x+fx*3.6,z+fz*3.6)};
 const woodpile=(x,z,ry)=>{const sx=Math.cos(ry),sz=-Math.sin(ry);for(let r=0;r<3;r++)for(let k=0;k<5-r;k++){const a=(k-(4-r)/2)*.34;B.add(UNIT.cyl,x+sx*a,.17+r*.3,z+sz*a,.16,1.3,.16,r&1?0x8a6238:0x7a5230,ry,Math.PI/2,0)}if(snow)B.box(x,1,z,1.5,.1,1.2,0xffffff,ry);solid(x,z,1.1)};
 const garden=(x,z,ry)=>{B.box(x,0,z,4.4,.1,2.8,snow?0xe2e8f0:0x5a4630,ry);const sx=Math.cos(ry),sz=-Math.sin(ry),fx=Math.sin(ry),fz=Math.cos(ry);for(let r=-1;r<=1;r++)for(let k=-4;k<=4;k++)B.ball(x+sx*k*.46+fx*r*.85,.2,z+sz*k*.46+fz*r*.85,.17,.16,.17,snow?0xcfdccf:r?0x5aa648:0x8fc15a)};
 const laundry=(x,z,ry)=>{const sx=Math.cos(ry),sz=-Math.sin(ry);for(const a of[-1.7,1.7])B.box(x+sx*a,0,z+sz*a,.09,2.1,.09,beam);B.box(x,2,z,3.4,.03,.03,0x2a2a2a,ry);[0xf4ecd6,0x5a7fae,0xa8553f,0xf4ecd6].forEach((c,k)=>B.box(x+sx*(-1.1+k*.72),1.3,z+sz*(-1.1+k*.72),.55,.7,.03,c,ry))};
 /* streets east and west, and paving in the busier squares */
 B.box(RAD+9,0,0,18,.03,3.6,V.dirt);B.box(-RAD-9,0,0,18,.03,3.6,V.dirt);
 if(V.kind==='market'||night)for(let k=0;k<4;k++){const r=1.6+k*2.5,n=5+k*5;for(let i=0;i<n;i++){const a=i/n*6.283+k*.4;B.box(Math.sin(a)*r,0,Math.cos(a)*r,1.2,.035,1.2,stone,a)}}
 /* an inner ring of houses faces the square, an outer ring stands behind it, and more lie beyond. Nothing tall stands south, where the camera looks from. */
 const thatch=V.kind==='paddy',shop=V.kind==='market';
 [.42,.86,1.27,1.87,2.28].forEach((a,i)=>{for(const s of[1,-1]){const r=RAD+5.4+(i===4?.8:0),x=Math.sin(s*a)*r,z=Math.cos(s*a)*r;house(x,z,s*a+Math.PI,i===0?5.4:4.6+(i%2)*.5,i===0?4.2:3.7,i===0?2.9:2.5+(i%3)*.15,{up:i===0||(shop&&i<3)||(night&&i%2===0),porch:i!==4,path:i!==4,gable:i===1||i===3,shed:i===2,thatch,roof:thatch?0x9a7a48:null,sign:i===0||shop?cloths[(i+(s>0?0:2))%5]:0,lamp:i<3,door:i%2?.9:-.9})}});
 [.22,.62,1.0,1.36,1.78,2.15].forEach((a,i)=>{for(const s of[1,-1]){const r=RAD+12.6+(i%2)*1.6,x=Math.sin(s*a)*r,z=Math.cos(s*a)*r;house(x,z,s*a+Math.PI+(i%2?.2:-.15),4.4+(i%3)*.5,3.6,2.4+(i%2)*.25,{up:(shop||night)&&i%3===0,thatch,roof:thatch?0x8f7242:null,porch:i%2===0,shed:i%3===1,gable:i%3===2,door:i%2?-.8:.8})}});
 for(let i=0;i<12;i++){const a=rand(-2.2,2.2),r=RAD+22+Math.random()*16,x=Math.sin(a)*r,z=Math.cos(a)*r;if(Math.abs(x)<5||Math.abs(z)<4)continue;house(x,z,a+Math.PI+rand(-.5,.5),4.2+Math.random(),3.5,2.4,{far:1,thatch,roof:thatch?0x8f7242:null})}
 fence(.16,.3,RAD+1.5);fence(-.3,-.16,RAD+1.5);for(const s of[1,-1]){fence(s*.6,s*.72,RAD+1.6);fence(s*1.02,s*1.14,RAD+1.6);fence(s*1.72,s*1.76,RAD+1.6);fence(s*2.0,s*2.14,RAD+1.6);fence(s*2.42,s*2.98,RAD+1.7)}
 for(const s of[1,-1]){garden(s*8.5,-RAD-6,0);garden(s*15,-RAD-3,s*.3);laundry(s*(RAD+3.4),s>0?7.6:-7.4,s>0?.5:-.4);woodpile(s*(RAD+2.6),s>0?-6.6:6.8,s*1.1);hay(s*5.5,-RAD-10)}
 for(let i=0;i<34;i++){const a=Math.random()*6.283,r=RAD+9+Math.random()*34,x=Math.sin(a)*r,z=Math.cos(a)*r;if(Math.abs(x)<4||Math.abs(z)<3.4||(z<-RAD&&Math.abs(x)<12&&r<RAD+16))continue;if(V.kind==='bamboo')bamboo(x,z);else if(snow||night)pine(x,z,rand(.9,1.5));else tree(x,z,rand(.8,1.4))}
 if(V.kind==='bamboo')for(let i=0;i<30;i++){const a=rand(-2.3,2.3),r=RAD+2.8+Math.random()*2.2;if(Math.abs(Math.sin(a)*r)<3.2||Math.abs(Math.cos(a)*r)<3)continue;bamboo(Math.sin(a)*r,Math.cos(a)*r)}
 for(const s of[1,-1]){lantern(s*2.7,GATE_Z-.5);stoneLamp(s*3.6,-RAD+.9)}
 /* what stands in the square itself differs from village to village */
 if(V.kind==='paddy'){well(-7.4,6.6);cart(8.2,6,-.9);hay(9.6,-4.6);hay(-10.2,-3.4);barrels(10.4,3.4,3);crates(-10.6,3);tree(-9.2,-6.6,1.05);bench(-7.6,-7.6,.8);stoneLamp(4,12.3);stoneLamp(-4,12.3);
  for(let i=0;i<10;i++){const a=.9+i*.5,r=RAD+24+(i%3)*6;if(Math.abs(Math.cos(a)*r)<5)continue;B.box(Math.sin(a)*r,0,Math.cos(a)*r,8,.05,5.6,i&1?0x7fc4d8:0x8fd0b0,a);for(let k=0;k<7;k++)B.box(Math.sin(a)*r+rand(-3.5,3.5),.05,Math.cos(a)*r+rand(-2.4,2.4),.06,.5,.06,0x5aa648)}}
 if(shop){stall(8.4,7.2,0xc8463a);stall(-8.4,7.2,0x2f5fae);stall(10.6,-4,0x3f8a55);stall(-10.6,-4,0xd9a52e);barrels(5.6,10.6,3);crates(-5.8,10.6);flag(11.8,3.3,0xc8463a);flag(-11.8,3.3,0x2f5fae);stoneLamp(4,12.3);stoneLamp(-4,12.3);cart(-8.6,-8.2,2.2);
  for(let k=0;k<=14;k++){const zz=9.4,t=k/14,x=-11+t*22,y=5-Math.sin(t*Math.PI)*.9,x2=-11+(k+1)/14*22,y2=5-Math.sin((k+1)/14*Math.PI)*.9;if(k===0||k===14)B.box(x,0,zz,.12,5,.12,beam);if(k<14)B.box((x+x2)/2,(y+y2)/2,zz,Math.hypot(x2-x,y2-y),.025,.025,0x2a2a2a,0,0,Math.atan2(y2-y,x2-x));if(k%2&&k<14){B.box(x,y-.4,zz,.3,.36,.3,[0xff8a4a,0xffd27a,0xff6a5a][k%3]);glows.push([x,y-.2,zz,2])}}}
 if(V.kind==='bamboo'){shrine(-8.8,6.2);tree(8.6,6.8,1.1);bench(7,6.2,-.9);barrels(10.4,3.4,2);B.ball(9.4,.5,-5,1,.7,.9,0x7a8a72);solid(9.4,-5,1);B.ball(-9.8,.45,-4.6,.9,.6,1.1,0x6f8068);B.ball(-10.6,.3,-3.6,.5,.35,.5,0x7a8a72);solid(-9.9,-4.4,1.1);stoneLamp(4,12.3);stoneLamp(-4,12.3);stoneLamp(-6.2,9.2);stoneLamp(11.6,-3.2);crates(-10.8,3.2)}
 if(snow){well(-7.4,6.6);woodpile(8.6,6.4,.9);cart(-8.8,-7,2.4);barrels(10.4,3.4,3);crates(-10.6,3);pine(9.2,-6.4,.9);stoneLamp(4,12.3);stoneLamp(-4,12.3);
  for(let i=0;i<16;i++){const a=rand(-2.3,2.3),r=RAD+.8+Math.random()*3;if(Math.abs(Math.cos(a)*r)<2.6||Math.abs(Math.sin(a)*r)<2.6)continue;B.ball(Math.sin(a)*r,.1,Math.cos(a)*r,rand(.8,1.8),.35,rand(.7,1.5),0xf8fbff)}
  B.ball(6.4,.55,-8.4,.7,.7,.7,0xffffff);B.ball(6.4,1.45,-8.4,.48,.48,.48,0xffffff);B.box(6.4,1.9,-8.4,.5,.3,.5,0x2a2a30);B.cone(6.4,1.4,-8,.07,.3,0xff8a2a);solid(6.4,-8.4,.8)}
 if(night){for(const s of[1,-1]){B.box(s*9.5,0,GATE_Z+1.2,13,4.2,1,0x2c2e44);for(let k=0;k<7;k++)B.box(s*(4+k*1.9),4.2,GATE_Z+1.2,.9,.7,1,0x2c2e44);B.box(s*16.4,0,GATE_Z+1.2,2.6,6.4,2.6,0x26283c);B.roof(s*16.4,6.4,GATE_Z+1.2,3.6,1.6,3.4,0x14162a);flag(s*4.4,11.6,0x8f2026);
   /* a rack of spears */B.box(s*9,0,6.6,.1,1.5,.1,beam);B.box(s*9,0,8.2,.1,1.5,.1,beam);B.box(s*9,1.3,7.4,.08,.08,1.7,beam);for(let k=0;k<4;k++){B.box(s*9+.12,0,6.8+k*.4,.05,2.6,.05,0x6a5038,0,0,.12);B.cone(s*9+.42,2.55,6.8+k*.4,.07,.3,0xcfd6e2)}solid(s*9,7.4,1.1);barrels(s*10.6,-3.6,3);crates(s*10.4,3)}
  for(let i=0;i<7;i++){const a=-2.25+i*.75;if(Math.abs(a)<.3||Math.abs(Math.abs(a)-1.5)<.2)continue;const x=Math.sin(a)*(RAD+.4),z=Math.cos(a)*(RAD+.4);B.box(x,0,z,.12,1.9,.12,0x2a1c16);B.cone(x,1.9,z,.18,.5,0xffa040);glows.push([x,2.2,z,3.4])}
  /* the keep beyond the wall */let y=0;[[11,5,9],[8.4,3.6,7],[6,3.2,5]].forEach((t,i)=>{B.box(0,y,GATE_Z+24,t[0],t[1],t[2],i?0x3e4058:0x2c2e44);y+=t[1];B.box(0,y,GATE_Z+24,t[0]*1.25,.2,t[2]*1.3,0x14162a);for(let k=-1;k<=1;k++){B.box(k*t[0]*.28,y-t[1]*.55,GATE_Z+24-t[2]/2-.05,.7,.9,.06,0xffc86a);glows.push([k*t[0]*.28,y-t[1]*.4,GATE_Z+24-t[2]/2-.6,4])}y+=.2});B.roof(0,y,GATE_Z+24,7,2.2,6.4,0x14162a,Math.PI/2)}
 for(const p of[[RAD-.6,0],[-RAD+.6,0],[3,10.6],[-3,10.6],[2.6,-11],[-2.6,-11],[5,4],[-5,4],[5,-4.5],[-5,-4.5],[0,6.5],[0,-5.5],[0,0]])spot(p[0],p[1]);
 /* the gate out of the village */
 const gc=night?0x5a1a1e:0xb3362e;for(const s of[1,-1])B.cyl(s*1.9,0,GATE_Z,.2,4.4,gc);B.box(0,4.3,GATE_Z,5.4,.3,.4,gc);B.box(0,3.5,GATE_Z,4.4,.22,.3,gc);B.box(0,4.6,GATE_Z,6,.16,.5,0x2a1c16);
 /* far hills */
 for(let i=0;i<16;i++){const a=i/16*6.283+.2,r=70+(i%4)*10,h=14+(i*7%5)*5;B.cone(Math.sin(a)*r,-1,Math.cos(a)*r,16+(i%3)*6,h,snow?0xcfdcea:night?0x16183a:V.kind==='market'?0x8a5a6a:0x7f9ac0);if(snow||V.kind==='paddy')B.cone(Math.sin(a)*r,-1+h*.62,Math.cos(a)*r,(16+(i%3)*6)*.38,h*.4,0xf6f9ff)}
 world.add(B.mesh());
 /* bars across the gate until the village is quiet */
 gateBars=new T.Group();const bm=new T.MeshLambertMaterial({color:0x4a3524});for(let i=0;i<5;i++){const m=new T.Mesh(UNIT.box,bm);m.scale.set(.14,2.6,.14);m.position.set(-1.4+i*.7,1.3,GATE_Z);gateBars.add(m)}for(const y of[.7,1.9]){const m=new T.Mesh(UNIT.box,bm);m.scale.set(3.4,.12,.16);m.position.set(0,y,GATE_Z);gateBars.add(m)}world.add(gateBars);
 /* warm light pooled round lanterns and windows */
 if(glows.length){const g=new T.BufferGeometry(),p=[];glows.forEach(q=>p.push(q[0],q[1],q[2]));g.setAttribute('position',new T.Float32BufferAttribute(p,3));world.add(new T.Points(g,new T.PointsMaterial({map:TEX_GLOW,size:night?5.5:V.kind==='market'?4:2.2,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:night?.9:V.kind==='market'?.75:.35,fog:false})))}
 if(night){const moon=new T.Mesh(new T.CircleGeometry(7,24),new T.MeshBasicMaterial({color:0xf2f4ff,fog:false}));moon.position.set(-40,62,120);moon.lookAt(0,0,0);world.add(moon)}
 /* things drifting in the air */
 {const n=V.motes==='snow'?260:130,g=new T.BufferGeometry(),p=new Float32Array(n*3);for(let i=0;i<n;i++){p[i*3]=rand(-22,22);p[i*3+1]=rand(0,11);p[i*3+2]=rand(-22,22)}g.setAttribute('position',new T.BufferAttribute(p,3));
  const col={petal:0xffd0de,ember:0xffa050,leaf:0xa8d870,snow:0xffffff,fly:0xe6ff96}[V.motes];motes=new T.Points(g,new T.PointsMaterial({map:TEX_SPARK,color:col,size:V.motes==='snow'?.22:V.motes==='fly'?.3:.2,transparent:true,depthWrite:false,opacity:.9,blending:V.motes==='fly'||V.motes==='ember'?T.AdditiveBlending:T.NormalBlending}));motes.userData={kind:V.motes,n};world.add(motes)}}

/* ---------- wind ----------
   Every so often a gust crosses the village, and leaves ride it across the square. */
const WIND={x:0,z:0},LEAF={n:150,on:[],t:0,dur:0,next:5,dx:1,dz:0,acc:0,cols:[0x8fbf4a],mesh:null},_lm=new T.Matrix4(),_lq=new T.Quaternion(),_le=new T.Euler(),_lp=new T.Vector3(),_ls=new T.Vector3();
{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-.17,0,0,0,0,.075,.17,0,0,-.17,0,0,.17,0,0,0,0,-.075],3));LEAF.mesh=new T.InstancedMesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}),LEAF.n);LEAF.mesh.frustumCulled=false;LEAF.mesh.count=0;scene.add(LEAF.mesh);
 for(let i=0;i<LEAF.n;i++)LEAF.on.push({life:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,a:0,b:0,c:0,wa:0,wb:0,wc:0,s:1,ph:0,col:0})}
const LEAFCOL={paddy:[0x8fbf4a,0xb9d05a,0xe6c85a,0xffc8d8,0x6fa83e],market:[0xd9772e,0xc8463a,0xe8b23a,0x9a5a2a,0xf0903a],bamboo:[0x6aa84e,0x9fd06a,0x4f9244,0xc8dc7a],snow:[0xb08a5a,0x8a6a48,0xffffff,0xf4f8fc,0xc9a070],fort:[0x8a4030,0x6a5a48,0xa86038,0x4a5a4a]};
function windSfx(d){if(!AC||!SV.sound)return;if(!NB){NB=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const a=NB.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}
 const t=AC.currentTime,s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=NB;s.loop=true;f.type='bandpass';f.Q.value=.6;f.frequency.setValueAtTime(260,t);f.frequency.linearRampToValueAtTime(820,t+d*.45);f.frequency.linearRampToValueAtTime(300,t+d);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.085,t+d*.4);g.gain.linearRampToValueAtTime(.0001,t+d);s.connect(f).connect(g).connect(AC.destination);s.start(t);s.stop(t+d+.1)}
function gust(){const L=LEAF,a=(Math.random()<.5?1:-1)*rand(1.15,2);L.dx=Math.sin(a);L.dz=Math.cos(a);L.dur=rand(4.5,7);L.t=0;L.acc=0;windSfx(L.dur+1)}
function stepLeaves(dt){const L=LEAF,cx=hero?hero.x:0,cz=hero?hero.z:0;let k=0;
 if(L.dur>0){L.t+=dt;k=Math.sin(Math.PI*clamp(L.t/L.dur,0,1));if(L.t>=L.dur){L.dur=0;L.next=rand(11,22)}
  /* new leaves come in on the upwind side, a few at a time */
  L.acc+=dt*(10+k*42);while(L.acc>=1){L.acc-=1;const q=L.on.find(q=>q.life<=0);if(!q)break;const side=rand(-10,10),up=rand(9,14);q.x=cx-L.dx*up-L.dz*side;q.z=cz+3.5-L.dz*up+L.dx*side;q.y=rand(.15,4.2);const v=rand(6.5,11.5);q.vx=L.dx*v;q.vz=L.dz*v;q.vy=rand(-.6,1.6);
   q.a=rand(0,6.28);q.b=rand(0,6.28);q.c=rand(0,6.28);q.wa=rand(-9,9);q.wb=rand(-7,7);q.wc=rand(-9,9);q.s=rand(1.1,2.2);q.ph=rand(0,6.28);q.life=rand(3.2,4.6);q.col=L.cols[(Math.random()*L.cols.length)|0]}}
 else if(S.phase!=='intro'||!hero){L.next-=dt;if(L.next<=0)gust()}
 WIND.x=L.dx*k*5;WIND.z=L.dz*k*5;
 let n=0;for(const q of L.on){if(q.life<=0)continue;q.life-=dt;const air=q.y>.07,w=3+k*8;
  q.vx+=(L.dx*w-q.vx)*dt*(air?.9:2.2);q.vz+=(L.dz*w-q.vz)*dt*(air?.9:2.2);q.vy+=(-1.5+Math.sin(S.time*3.1+q.ph)*2.6*(.3+k))*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;
  if(q.y<.06){q.y=.06;q.vy=k>.4&&Math.random()<dt*2?rand(.8,2.2):0;q.wa*=.9;q.wc*=.9;if(k<.25){q.vx*=.86;q.vz*=.86}}
  const sp=air?1:.25+k*.6;q.a+=q.wa*dt*sp;q.b+=q.wb*dt*sp;q.c+=q.wc*dt*sp;if(!air){q.a*=.9;q.c*=.9}
  const sc=q.s*Math.min(1,q.life*1.6);_le.set(q.a,q.b,q.c);_lq.setFromEuler(_le);_lm.compose(_lp.set(q.x,q.y,q.z),_lq,_ls.set(sc,sc,sc));L.mesh.setMatrixAt(n,_lm);L.mesh.setColorAt(n,_c.set(q.col));n++}
 L.mesh.count=n;if(n){L.mesh.instanceMatrix.needsUpdate=true;if(L.mesh.instanceColor)L.mesh.instanceColor.needsUpdate=true}}

/* ---------- fighters ---------- */
let texBunny=null,texBadger=null;const clanTex={};
/* the hired blades wear the same armour in a different colour in each village: the red lacing is turned to another hue */
function clan(hue){if(hue==null)return texBadger;if(clanTex[hue])return clanTex[hue];const img=texBadger.image,c=document.createElement('canvas');c.width=img.width;c.height=img.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0);const d=x.getImageData(0,0,c.width,c.height),a=d.data;
 for(let i=0;i<a.length;i+=4){const r=a[i],g=a[i+1],b=a[i+2],mx=Math.max(r,g,b),mn=Math.min(r,g,b);if(mx<50||mx-mn<mx*.42||r!==mx||g>b+50)continue;const v=mx/255,s=(mx-mn)/mx,h=hue/60,k=Math.floor(h),f=h-k,p=v*(1-s),q=v*(1-s*f),t=v*(1-s*(1-f)),o=[[v,t,p],[q,v,p],[p,v,t],[p,q,v],[t,p,v],[v,p,q]][k%6];a[i]=o[0]*255;a[i+1]=o[1]*255;a[i+2]=o[2]*255}
 x.putImageData(d,0,0);const t=new T.CanvasTexture(c);t.flipY=false;t.colorSpace=T.SRGBColorSpace;return clanTex[hue]=t}
const ringGeo=new T.RingGeometry(.7,1,24).rotateX(-Math.PI/2),barGeo=new T.PlaneGeometry(1,1).translate(.5,0,0);
class Trail{constructor(col){this.n=14;const g=new T.BufferGeometry();this.p=new Float32Array(this.n*6);this.c=new Float32Array(this.n*6);g.setAttribute('position',new T.BufferAttribute(this.p,3));g.setAttribute('color',new T.BufferAttribute(this.c,3));const ix=[];for(let i=0;i<this.n-1;i++){const a=i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}g.setIndex(ix);
  this.mesh=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}));this.mesh.frustumCulled=false;this.col=new T.Color(col);this.live=0;this.a=new T.Vector3();this.b=new T.Vector3()}
 push(ch,on){ch.tipM.getWorldPosition(this.a);ch.baseM.getWorldPosition(this.b);const p=this.p,c=this.c;p.copyWithin(6,0,(this.n-1)*6);c.copyWithin(6,0,(this.n-1)*6);p[0]=this.b.x;p[1]=this.b.y;p[2]=this.b.z;p[3]=this.a.x;p[4]=this.a.y;p[5]=this.a.z;
  const k=on?1:0;c[0]=c[1]=c[2]=0;const q=k*.34*(this.gain||1);c[3]=this.col.r*q;c[4]=this.col.g*q;c[5]=this.col.b*q;for(let i=6;i<c.length;i++)c[i]*=.7;this.mesh.geometry.attributes.position.needsUpdate=true;this.mesh.geometry.attributes.color.needsUpdate=true}}
function fighter(name,tex,scale,trailCol){const mat=new T.MeshLambertMaterial({map:tex,emissiveMap:tex,emissive:0x000000}),ch=new Char(name,mat,{scale,sword:name==='badger'?1.05:1});const f={ch,mat,x:0,z:0,yaw:0,vx:0,vz:0,hp:1,max:1,flash:0,trail:new Trail(trailCol),sh:new T.Mesh(shadowGeo,shadowMat)};
 f.sh.scale.setScalar(.95*scale);scene.add(ch.root,f.trail.mesh,f.sh);return f}
let hero=null,foes=[],pool=[];
function foeGet(V,k){const K=KIND[k];let f=pool.pop();if(!f){f=fighter('badger',texBadger,1,0xff7a50);f.ring=new T.Mesh(ringGeo,new T.MeshBasicMaterial({color:0xff3a2a,transparent:true,opacity:0,depthWrite:false}));scene.add(f.ring);f.mark=new T.Mesh(barGeo,new T.MeshBasicMaterial({color:0xffb040,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide}));f.mark.rotation.order='YXZ';f.mark.rotation.x=-Math.PI/2;f.zone=new T.Mesh(shadowGeo,new T.MeshBasicMaterial({color:0xb050ff,transparent:true,opacity:0,depthWrite:false}));scene.add(f.mark,f.zone);
  f.bar=new T.Group();const bg=new T.Mesh(barGeo,new T.MeshBasicMaterial({color:0x10131f,depthTest:false,transparent:true,opacity:.8})),fg=new T.Mesh(barGeo,new T.MeshBasicMaterial({color:0xe0483c,depthTest:false}));bg.scale.set(1.2,.13,1);bg.position.x=-.6;fg.scale.set(1.16,.085,1);fg.position.set(-.58,0,.001);f.bar.add(bg,fg);f.fg=fg;f.bar.renderOrder=5;scene.add(f.bar)}
 f.mat.map=f.mat.emissiveMap=K.boss?clan(45):clan(V.hue);f.mat.color.set(k==='f'?0xfff2e0:k==='h'?0xb8bcc8:0xffffff);f.mat.emissive.set(0);f.mat.needsUpdate=true;f.k=k;f.K=K;f.ch.root.scale.setScalar(K.scale);f.sh.scale.setScalar(.95*K.scale);f.ring.scale.setScalar(K.reach*.92);
 f.hp=f.max=K.hp;f.st='enter';f.t=0;f.cd=rand(.3,1.2);f.spCd=rand(2.5,6);f.spK=null;f.fx=0;f.snapYaw=0;f.combo=0;f.mark.visible=f.zone.visible=false;f.slot=Math.random()*6.283;f.stun=0;f.flash=0;f.dead=0;const s=f.ch.st;s.dead=0;s.hurt=0;s.act=null;s.wind=0;s.guard=0;s.speed=0;f.ch.tilt.rotation.x=0;f.ch.root.visible=f.sh.visible=f.bar.visible=f.ring.visible=true;f.ch.root.position.y=0;return f}
function foeFree(f){f.ch.root.visible=f.sh.visible=f.bar.visible=f.ring.visible=f.mark.visible=f.zone.visible=false;f.trail.mesh.visible=false;pool.push(f)}

/* sparks */
const SP={n:220,i:0,p:null,c:null,v:[],life:new Float32Array(220)};{const g=new T.BufferGeometry();SP.p=new Float32Array(SP.n*3).fill(-999);SP.c=new Float32Array(SP.n*3);g.setAttribute('position',new T.BufferAttribute(SP.p,3));g.setAttribute('color',new T.BufferAttribute(SP.c,3));for(let i=0;i<SP.n;i++)SP.v.push(0,0,0);SP.mesh=new T.Points(g,new T.PointsMaterial({map:TEX_SPARK,size:.34,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}));SP.mesh.frustumCulled=false;scene.add(SP.mesh)}
function sparks(x,y,z,n,col,sp){_c.set(col);for(let k=0;k<n;k++){const i=SP.i=(SP.i+1)%SP.n;SP.p[i*3]=x;SP.p[i*3+1]=y;SP.p[i*3+2]=z;const a=Math.random()*6.283,u=Math.random();SP.v[i*3]=Math.cos(a)*sp*u;SP.v[i*3+1]=rand(.5,1)*sp*.8;SP.v[i*3+2]=Math.sin(a)*sp*u;SP.life[i]=rand(.25,.55);SP.c[i*3]=_c.r;SP.c[i*3+1]=_c.g;SP.c[i*3+2]=_c.b}}
/* rice cakes dropped by the fallen */
const cakes=[],cakeGeo=new T.SphereGeometry(.22,10,8).scale(1,.75,1),cakeMat=new T.MeshLambertMaterial({color:0xfdfdf6,emissive:0x555544});
function cake(x,z){let m=cakes.find(c=>!c.visible);if(!m){m=new T.Mesh(cakeGeo,cakeMat);const b=new T.Mesh(new T.BoxGeometry(.24,.16,.46),new T.MeshLambertMaterial({color:0x1c2a1c}));b.position.y=-.07;m.add(b);scene.add(m);cakes.push(m)}m.visible=true;m.position.set(x,.5,z);m.userData.t=0}

/* ---------- villagers: they go about their day in the square, and must not be cut ---------- */
const FOLK_FUR=[0xd9a066,0xc8642a,0x9a9aa6,0xf1ead8,0x7a5234,0xe6c9a8,0x5a5a66],FOLK_ROBE=[0x5a7fae,0xa8553f,0x6a8f5a,0x8a6aa8,0xc8a23a,0x4f6a7a,0xb07a8a,0x7a8a4a];
const legGeo=new T.CylinderGeometry(.075,.07,.5,6).translate(0,-.25,0),armGeo=new T.CylinderGeometry(.06,.05,.5,6).translate(0,-.25,0),legMat=new T.MeshLambertMaterial({color:0x3a2c24});
let folk=[];
function makeFolk(i,night){const B=new Build(),fur=FOLK_FUR[i%FOLK_FUR.length],robe=FOLK_ROBE[(i*3+1)%FOLK_ROBE.length],kid=i%4===3,hat=!kid&&i%3===0,pt=i%2===0;
 B.cyl(0,.26,0,.3,.42,robe);B.cyl(0,.66,0,.245,.42,robe);B.cyl(0,.66,0,.262,.1,i%2?0x2a2a30:0xf1e6cf);B.box(0,.78,.2,.1,.3,.06,0xf1e6cf);
 B.ball(0,1.28,0,.21,.2,.21,fur);B.ball(0,1.24,.17,.1,.08,.1,0xf6ead6);B.ball(0,1.27,.26,.03,.025,.03,0x1c1410);
 for(const q of[-1,1]){B.ball(q*.08,1.33,.185,.028,.034,.02,0x16161c);if(!hat){if(pt)B.cone(q*.13,1.42,0,.07,.16,fur);else B.ball(q*.15,1.46,0,.075,.075,.05,fur)}}
 if(hat)B.cone(0,1.4,0,.42,.2,0xd9b96a);if(i%5===1)B.cyl(0,.7,-.3,.17,.32,0x8a6a3a);if(night){B.box(.36,.5,.14,.13,.17,.13,0xffc86a);B.box(.36,.67,.14,.16,.03,.16,0x2a1c16)}
 const g=new T.Group(),body=B.mesh(),am=new T.MeshLambertMaterial({color:robe});g.rotation.order='YXZ';g.add(body);
 const legs=[-1,1].map(q=>{const m=new T.Mesh(legGeo,legMat);m.position.set(q*.11,.5,0);g.add(m);return m}),arms=[-1,1].map(q=>{const m=new T.Mesh(armGeo,am);m.position.set(q*.3,1.03,0);m.rotation.z=q*.16;g.add(m);return m});
 g.scale.setScalar(kid?.68:rand(.95,1.08));const sh=new T.Mesh(shadowGeo,shadowMat);sh.scale.setScalar(kid?.4:.55);scene.add(g,sh);
 return {g,body,am,legs,arms,sh,kid,x:0,z:0,yaw:rand(0,6.28),st:'idle',t:rand(0,2),ph:0,spd:kid?2.6:rand(1.1,1.6),tx:0,tz:0,down:0,v:0,hurt:0}}
function clearFolk(){for(const v of folk){scene.remove(v.g,v.sh);v.body.geometry.dispose();v.body.material.dispose();v.am.dispose()}folk=[]}
function spawnFolk(V){clearFolk();const n={paddy:7,market:9,bamboo:6,snow:6,fort:4}[V.kind];for(let i=0;i<n;i++){const v=makeFolk(i+VILLAGES.indexOf(V)*2,V.kind==='fort');let p;for(let k=0;k<20;k++){p=spots[(Math.random()*spots.length)|0];if(Math.hypot(p[0],p[1]+RAD-3.5)>4.5)break}v.x=p[0]+rand(-1,1);v.z=p[1]+rand(-1,1);pushOut(v,.35);folk.push(v)}}
function steer(o,vx,vz){const sp=Math.hypot(vx,vz);if(sp<.05)return [vx,vz];for(const q of solids){const dx=q.x-o.x,dz=q.z-o.z,d=Math.hypot(dx,dz),m=q.r+1.5;if(d<m&&vx*dx+vz*dz>0){const cr=vx*dz-vz*dx,sd=Math.abs(cr)<.05*sp*d?(o.side||(o.side=Math.random()<.5?1:-1)):cr>0?1:-1,k=(m-d)/1.5*1.3;vx+=dz/d*sd*sp*k;vz-=dx/d*sd*sp*k}}const n=Math.hypot(vx,vz)||1;return [vx/n*sp,vz/n*sp]}
function pushOut(o,rad){for(const q of solids){const dx=o.x-q.x,dz=o.z-q.z,d=Math.hypot(dx,dz),m=q.r+rad;if(d<m){if(d<.001){o.x+=m;continue}o.x=q.x+dx/d*m;o.z=q.z+dz/d*m}}}
function strike(v){v.st='down';v.t=2.8;S.struck++;S.struckHere++;H.honour--;H.hp=Math.max(1,H.hp-10);sfx('shame');S.shake=.25;S.stop=.12;$('hurt').style.opacity=1;setTimeout(()=>$('hurt').style.opacity=0,220);
 if(H.honour<=0){H.honour=0;S.ended=true;H.shamed=1;banner('Your honour is gone','An innocent paid for your haste',2.4);setTimeout(()=>finish(false,'shame'),2100)}else banner('An innocent is struck!','Honour '+H.honour+' of 3 · mind who stands near',2.2);hud()}
function stepFolk(dt){for(const v of folk){v.t-=dt;
  if(v.st==='down'){v.down=Math.min(1,v.down+dt*3.5);v.v=0;if(v.t<=0){v.st='flee';v.t=3.2;v.hurt=1}continue}
  v.down=Math.max(0,v.down-dt*2.5);let fx=0,fz=0,scare=0;
  const look=(x,z,r,w)=>{const dx=v.x-x,dz=v.z-z,d=Math.hypot(dx,dz);if(d<r){const k=(r-d)/r*w;fx+=dx/(d||1)*k;fz+=dz/(d||1)*k;return 1}return 0};
  if(H.cut&&look(hero.x,hero.z,2.5,2))scare=1;for(const f of foes){if(f.dead)continue;if(f.st==='wind'||f.st==='strike'){if(look(f.x,f.z,3,2))scare=1}else look(f.x,f.z,1.7,.7)}look(hero.x,hero.z,1.2,.6);
  if(scare&&v.st!=='flee'&&v.st!=='startle'){v.st='startle';v.t=v.kid?.16:.3}
  if(v.st==='startle'){v.v=0;if(v.t<=0){v.st='flee';v.t=rand(.8,1.4)}continue}
  let sp=0,dx=0,dz=0;
  if(v.st==='flee'){const l=Math.hypot(fx,fz);if(l>.01){dx=fx/l;dz=fz/l}else{dx=Math.sin(v.yaw);dz=Math.cos(v.yaw)}sp=v.hurt?1.4:4;if(v.t<=0){v.st='idle';v.t=rand(.4,1.2);v.hurt=0}}
  else if(v.st==='walk'){const ex=v.tx-v.x,ez=v.tz-v.z,el=Math.hypot(ex,ez);if(el<.5||v.t<=0){v.st='idle';v.t=rand(1.2,4)*(v.kid?.3:1)}else{dx=ex/el+fx*.8;dz=ez/el+fz*.8;const sv=steer(v,dx,dz),l=Math.hypot(sv[0],sv[1])||1;dx=sv[0]/l;dz=sv[1]/l;sp=v.spd}}
  else if(v.t<=0){const p=spots[(Math.random()*spots.length)|0];v.tx=p[0]+rand(-1.2,1.2);v.tz=p[1]+rand(-1.2,1.2);v.st='walk';v.t=14}
  v.x+=dx*sp*dt;v.z+=dz*sp*dt;v.v=sp;if(sp>0){v.yaw+=angDiff(Math.atan2(dx,dz),v.yaw)*(1-Math.exp(-dt*9));v.ph+=dt*(2.5+sp*3)}
  for(const f of [hero,...foes]){if(f.dead)continue;const ax=v.x-f.x,az=v.z-f.z,d=Math.hypot(ax,az);if(d<.75&&d>.001){v.x=f.x+ax/d*.75;v.z=f.z+az/d*.75}}
  pushOut(v,.35);const r=Math.hypot(v.x,v.z);if(r>RAD+.6){v.x*=(RAD+.6)/r;v.z*=(RAD+.6)/r}}}
function drawFolk(dt){for(const v of folk){const g=v.g,mv=v.v>0?1:0,sn=Math.sin(v.ph),fl=(v.st==='flee'&&!v.hurt)||v.st==='startle';g.position.set(v.x,Math.abs(sn)*.04*mv+v.down*.16,v.z);g.rotation.y+=angDiff(v.yaw,g.rotation.y)*(1-Math.exp(-dt*14));g.rotation.x=-v.down*1.45;
  v.legs[0].rotation.x=sn*.75*mv;v.legs[1].rotation.x=-sn*.75*mv;v.arms[0].rotation.x=fl?-2.7+sn*.3:-sn*.6*mv;v.arms[1].rotation.x=fl?-2.7-sn*.3:sn*.6*mv;v.sh.position.set(v.x,.036,v.z)}}

/* ---------- controls ---------- */
const IN={x:0,y:0,cut:0,guard:0,dash:0,pow:0,guardAt:-9},keys={};
addEventListener('keydown',e=>{if(e.repeat)return;const k=e.key.toLowerCase();keys[k]=1;if(S.on&&!S.paused){if(k==='j'||k==='z')IN.cut=1;if(k==='k'||k==='x'){IN.guard=1;IN.guardAt=S.time}if(k==='l'||k==='c'||k===' ')IN.dash=1;if(k==='i'||k==='v'||k==='e')IN.pow=1;if(k==='p'||k==='escape')pause(true)}else if(S.paused&&(k==='p'||k==='escape'))pause(false);if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();audioOn()});
addEventListener('keyup',e=>{const k=e.key.toLowerCase();keys[k]=0;if(k==='k'||k==='x')IN.guard=0});
function keyMove(){const x=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),y=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0);if(x||y){const l=Math.hypot(x,y);IN.x=x/l;IN.y=y/l;IN.kb=1}else if(IN.kb){IN.x=IN.y=0;IN.kb=0}}
{const zone=$('stickZone'),stick=$('stick'),nub=$('nub');let id=null,ox=0,oy=0;const R0=46;
 const place=(x,y)=>{stick.style.left=x+'px';stick.style.top=y+'px'};
 zone.addEventListener('pointerdown',e=>{if(id!==null)return;id=e.pointerId;const r=zone.getBoundingClientRect();ox=e.clientX;oy=e.clientY;place(ox-r.left,oy-r.top);zone.setPointerCapture(id);audioOn();e.preventDefault()});
 zone.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;let dx=e.clientX-ox,dy=e.clientY-oy;const l=Math.hypot(dx,dy);if(l>R0){dx*=R0/l;dy*=R0/l}nub.style.transform='translate('+dx+'px,'+dy+'px)';const m=Math.min(1,l/R0);IN.x=l>6?dx/Math.max(l,1)*m:0;IN.y=l>6?-dy/Math.max(l,1)*m:0});
 const up=e=>{if(e.pointerId!==id)return;id=null;IN.x=IN.y=0;nub.style.transform='';stick.style.left='';stick.style.top=''};zone.addEventListener('pointerup',up);zone.addEventListener('pointercancel',up);
 const btn=(el,dn,upf)=>{el.addEventListener('pointerdown',e=>{e.preventDefault();el.classList.add('down');audioOn();dn()});const u=e=>{el.classList.remove('down');if(upf)upf()};el.addEventListener('pointerup',u);el.addEventListener('pointercancel',u);el.addEventListener('pointerleave',u)};
 btn($('bCut'),()=>{IN.cut=1});btn($('bGuard'),()=>{IN.guard=1;IN.guardAt=S.time},()=>{IN.guard=0});btn($('bDash'),()=>{IN.dash=1});btn($('bPow'),()=>{IN.pow=1})}
document.addEventListener('contextmenu',e=>e.preventDefault());

/* ---------- power moves ----------
   Landing cuts and turning blades aside fills the spirit meter; each full orb pays for one power move.
   Which move you get depends on what you are doing when you call for it. */
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const POW={wheel:{name:'Moonwheel',t:.62},gale:{name:'Night Gale',t:.44},drop:{name:'Sky Splitter',t:.8}};
const bursts=[];
function burst(x,z,r,col,d){let m=bursts.find(b=>!b.visible);if(!m){m=new T.Mesh(ringGeo,new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}));scene.add(m);bursts.push(m)}m.visible=true;m.material.color.set(col);m.position.set(x,.08,z);m.userData.r=r;m.userData.t=0;m.userData.d=d;m.scale.setScalar(.1)}
function moveName(t){const e=$('move');e.textContent=t;e.classList.remove('on');void e.offsetWidth;e.classList.add('on')}
function spirit(n){const b=Math.floor(H.sp+1e-6);H.sp=clamp(H.sp+n,0,3);if(Math.floor(H.sp+1e-6)>b){sfx('orb');sparks(hero.x,1.9,hero.z,10,0x9fd0ff,3)}hud()}
function endPower(){if(!H.pow)return;H.pow=null;const s=hero.ch.st;s.act=null;s.dash=0;hero.y=0;hero.fx=0;hero.snapYaw=0;hero.trail.gain=1;H.chainT=0}
function beginPower(k,mx,mz,ml){H.sp-=1;H.cut=0;H.queued=0;H.dash=0;const s=hero.ch.st;s.dash=0;s.guard=0;s.u=0;H.pow={k,t:0,hit:0,done:[]};H.inv=Math.max(H.inv,POW[k].t*.8);hero.fx=1;hero.trail.gain=2.6;moveName(POW[k].name);sfx('power');
 if(k==='wheel'){s.act={k:5,a:.2,b:.86};H.pow.yaw0=hero.yaw;hero.snapYaw=1}
 else if(k==='gale'){if(ml>.3){H.dx=mx/ml;H.dz=mz/ml}else{H.dx=Math.sin(hero.yaw);H.dz=Math.cos(hero.yaw)}hero.yaw=Math.atan2(H.dx,H.dz);s.act={k:4,a:.2,b:.78};sfx('gale')}
 else{/* leap at whoever you were cutting */let best=null,bs=9;for(const f of foes){if(f.dead)continue;const dx=f.x-hero.x,dz=f.z-hero.z,d=Math.hypot(dx,dz);if(d>7.5)continue;const a=Math.abs(angDiff(Math.atan2(dx,dz),hero.yaw)),sc=d*.4+a*1.5;if(a<1.7&&sc<bs){bs=sc;best=f}}
  let land=3.2;if(best){const dx=best.x-hero.x,dz=best.z-hero.z;hero.yaw=Math.atan2(dx,dz);land=Math.max(.2,Math.hypot(dx,dz)-1.25)}
  const P=H.pow;P.x0=hero.x;P.z0=hero.z;P.x1=hero.x+Math.sin(hero.yaw)*land;P.z1=hero.z+Math.cos(hero.yaw)*land;s.act={k:6,a:.5,b:.64}}
 hud()}
function stepPower(dt){const P=H.pow,s=hero.ch.st,D=POW[P.k].t;P.t+=dt;const u=P.t/D;s.u=Math.min(u,.999);s.speed=0;s.guard=0;
 if(P.k==='wheel'){/* two full turns with the sword held out: everyone in reach is cut, friend or foe */
  hero.vx*=.8;hero.vz*=.8;hero.yaw=P.yaw0+ease((u-.16)/.66)*Math.PI*4;
  if(!P.hit&&u>=.34){P.hit=1;burst(hero.x,hero.z,3.5,0xbfd8ff,.38);sfx('wheel');for(const f of foes){if(f.dead)continue;if(Math.hypot(f.x-hero.x,f.z-hero.z)<3.3+f.K.scale*.4)hurtFoe(f,32,true,1)}
   for(const v of folk){if(v.st==='down'||H.shamed)continue;if(Math.hypot(v.x-hero.x,v.z-hero.z)<2.5)strike(v)}}}
 else if(P.k==='gale'){/* a straight streak that cuts through everyone on the line */
  const go=u>.2&&u<.75;hero.vx=H.dx*(go?7.8/(D*.55):0);hero.vz=H.dz*(go?7.8/(D*.55):0);s.dash=go?1:Math.max(0,s.dash-dt*9);
  if(go){if(Math.random()<.7)sparks(hero.x,1,hero.z,2,0xcfe0ff,2);for(const f of foes){if(f.dead||P.done.includes(f))continue;if(Math.hypot(f.x-hero.x,f.z-hero.z)<1.5+f.K.scale*.3){P.done.push(f);hurtFoe(f,34,true,1)}}
   for(const v of folk){if(v.st==='down'||H.shamed)continue;if(Math.hypot(v.x-hero.x,v.z-hero.z)<.95)strike(v)}}}
 else{/* up, over and down on one enemy; the landing shakes the rest off their feet */
  const air=.5;hero.vx=hero.vz=0;if(u<air){const w=u/air;hero.x=lerp(P.x0,P.x1,ease(w));hero.z=lerp(P.z0,P.z1,ease(w));hero.y=Math.sin(Math.PI*w)*2.3}
  else if(!P.hit){P.hit=1;hero.y=0;burst(hero.x,hero.z,4.4,0xfff0c0,.42);burst(hero.x,hero.z,2.4,0xffffff,.25);sfx('slam');S.shake=.4;sparks(hero.x,.3,hero.z,26,0xfff0c0,7);
   for(const f of foes){if(f.dead)continue;const d=Math.hypot(f.x-hero.x,f.z-hero.z);if(d<2.4+f.K.scale*.4)hurtFoe(f,46,true,1);else if(d<4.4){f.st='stun';f.t=f.stun=f.K.boss?.7:1.3;f.snapYaw=0;f.fx=0;f.ch.st.act=null;f.ch.st.wind=0;f.ch.st.hurt=.3;f.vx+=(f.x-hero.x)/d*6;f.vz+=(f.z-hero.z)/d*6}}
   for(const v of folk){if(v.st==='down'||H.shamed)continue;if(Math.hypot(v.x-hero.x,v.z-hero.z)<1.05)strike(v)}}}
 if(u>=1)endPower()}
/* the general's crescent: a blade of air that runs along the ground. Turn it aside and it flies back at him. */
const waves=[],waveGeo=new T.RingGeometry(1.05,1.7,18,1,Math.PI*.5-.95,1.9).rotateX(-Math.PI/2);
function wave(f){let w=waves.find(x=>!x.m.visible);if(!w){w={m:new T.Mesh(waveGeo,new T.MeshBasicMaterial({color:0xb48cff,transparent:true,opacity:.9,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}))};scene.add(w.m);waves.push(w)}
 w.dx=Math.sin(f.yaw);w.dz=Math.cos(f.yaw);w.x=f.x+w.dx*1.4;w.z=f.z+w.dz*1.4;w.t=0;w.from=f;w.back=0;w.m.visible=true;w.m.material.color.set(0xb48cff);sfx('gale')}
function stepWaves(dt){for(const w of waves){if(!w.m.visible)continue;w.t+=dt;w.x+=w.dx*12.5*dt;w.z+=w.dz*12.5*dt;w.m.position.set(w.x-w.dx*1.4,.55,w.z-w.dz*1.4);w.m.rotation.y=Math.atan2(w.dx,w.dz)+Math.PI;w.m.material.opacity=.55+.35*Math.sin(w.t*40);
  if(Math.random()<.5)sparks(w.x,.4,w.z,1,w.back?0xcfe6ff:0xb48cff,2);
  if(!w.back){if(Math.hypot(hero.x-w.x,hero.z-w.z)<1.25&&(hero.y||0)<.7&&!H.dead){const r=hurtHero(w.from,18,0,1);if(r==='parry'){w.back=1;const f=w.from,dx=f.x-w.x,dz=f.z-w.z,l=Math.hypot(dx,dz)||1;w.dx=dx/l;w.dz=dz/l;w.t=0;w.m.material.color.set(0xcfe6ff)}else if(r)w.m.visible=false}}
  else{const f=w.from;if(!f.dead&&foes.includes(f)&&Math.hypot(f.x-w.x,f.z-w.z)<1.7){w.m.visible=false;hurtFoe(f,34,true,1);if(!f.dead){f.st='stun';f.t=f.stun=1.2;f.snapYaw=0;f.fx=0;f.ch.st.act=null;f.ch.st.wind=0;f.ch.st.hurt=.3}}}
  if(w.t>1.7||Math.hypot(w.x,w.z)>RAD+4)w.m.visible=false}}
/* the hunters' own power moves, one for each kind of ronin */
const SP_WIND={thrust:.78,flicker:.42,slam:1.05,whirl:.62,wave:.72},SP_POSE={thrust:4,flicker:1,slam:6,whirl:5,wave:2},SP_GATE={thrust:2,flicker:3,slam:0,boss:0};
function special(f,d,to){const K=f.K,s=f.ch.st;if(S.vi*3+S.wave<SP_GATE[K.sp])return 0;let k=K.sp;if(k==='boss')k=d>4.8?'wave':Math.random()<.5?'whirl':'slam';
 if(k==='thrust'&&(d<3.4||d>7.4))return 0;if(k==='flicker'&&(d<2.4||d>6.5))return 0;if(k==='slam'&&d>4)return 0;if(k==='whirl'&&d>5)return 0;if(k==='wave'&&d>11)return 0;
 f.spK=k;f.st='spw';f.t=f.T=SP_WIND[k];f.hit=0;f.hitT=0;f.vx*=.2;f.vz*=.2;f.yaw=to;s.windK=SP_POSE[k];s.wind=0;f.spCd=rand(5.5,8.5)*(K.boss?(f.hp<f.max*.5?.42:.62):1);sfx('charge');return 1}
function stepSpecial(f,dt,d,to){const K=f.K,s=f.ch.st,k=f.spK;
 if(f.st==='spw'){f.t-=dt;const w=clamp(1-f.t/f.T,0,1);s.wind=w;if(k==='thrust'||k==='wave'){if(w<.72)f.yaw+=angDiff(to,f.yaw)*(1-Math.exp(-dt*9))}else if(k!=='slam')f.yaw+=angDiff(to,f.yaw)*(1-Math.exp(-dt*7));
  if(f.t>0)return;f.st='spg';f.t=0;f.hit=0;s.wind=0;s.u=0;f.dx=Math.sin(f.yaw);f.dz=Math.cos(f.yaw);
  if(k==='thrust'){s.act={k:4,a:.02,b:.55};f.fx=1;sfx('gale')}
  else if(k==='slam')s.act={k:6,a:.02,b:.3};
  else if(k==='whirl'){s.act={k:5,a:.05,b:.9};f.fx=1;f.snapYaw=1;sfx('wheel')}
  else if(k==='wave')s.act={k:2,a:.02,b:.3};
  else{/* flicker: gone from in front of you, and back again behind */sparks(f.x,1.1,f.z,14,0x9fc8ff,5);let bx=hero.x-Math.sin(hero.yaw)*1.8,bz=hero.z-Math.cos(hero.yaw)*1.8;const r=Math.hypot(bx,bz);if(r>RAD-1){bx*=(RAD-1)/r;bz*=(RAD-1)/r}
   f.x=bx;f.z=bz;f.vx=f.vz=0;f.yaw=Math.atan2(hero.x-f.x,hero.z-f.z);f.ch.root.rotation.y=f.yaw;sparks(f.x,1.1,f.z,14,0x9fc8ff,5);sfx('dash');f.st='wind';f.t=.34;f.cutK=2;s.windK=2;f.combo=1}
  return}
 f.t+=dt;
 if(k==='thrust'){const D=.5,u=f.t/D;s.u=u;const v=u<.62?8.2/(D*.62):0;f.vx=f.dx*v;f.vz=f.dz*v;if(!f.hit&&u<.7&&d<1.55&&!H.dead){f.hit=1;hurtHero(f,Math.round(K.dmg*1.5))}if(u>=1&&f.st==='spg'){s.act=null;f.fx=0;f.st='recover';f.t=K.rec+.55}}
 else if(k==='slam'){const D=.55,u=f.t/D;s.u=u;f.vx*=.8;f.vz*=.8;if(!f.hit&&u>=.3){f.hit=1;burst(f.x,f.z,4.3,0xc070ff,.42);sfx('slam');S.shake=Math.max(S.shake,.34);sparks(f.x+f.dx,.3,f.z+f.dz,22,0xd9a8ff,7);if(d<4.3&&(hero.y||0)<.7&&!H.dead)hurtHero(f,K.boss?22:24,1)}
  if(u>=1){s.act=null;f.st='recover';f.t=K.rec+.65}}
 else if(k==='whirl'){const D=1.25,u=f.t/D;s.u=.25+.55*u;f.yaw+=dt*17;f.vx=lerp(f.vx,(hero.x-f.x)/d*4.5,.2);f.vz=lerp(f.vz,(hero.z-f.z)/d*4.5,.2);f.hitT-=dt;if(f.hitT<=0&&d<3&&!H.dead){f.hitT=.36;hurtHero(f,11)}
  if(u>=1&&f.st==='spg'){s.act=null;f.fx=0;f.snapYaw=0;f.yaw=to;f.ch.root.rotation.y=to;f.st='recover';f.t=K.rec+.75}}
 else{const D=.5,u=f.t/D;s.u=u;f.vx*=.8;f.vz*=.8;if(!f.hit&&u>=.3){f.hit=1;wave(f)}if(u>=1){s.act=null;f.st='recover';f.t=K.rec+.1}}}

/* ---------- the fight ---------- */
const S={on:false,paused:false,time:0,vi:0,wave:0,queue:[],phase:'idle',pt:0,stop:0,shake:0,kills:0,clock:0,gateOpen:false,leaving:0,ended:false,struck:0,struckHere:0};
const H={sp:1,pow:null,honour:3,shamed:0,hp:100,max:100,cut:0,queued:0,cutT:0,hitDone:0,dash:0,dashCd:0,inv:0,hurt:0,dx:0,dz:1,dead:0,chain:0,chainT:0};
function banner(a,b,d){$('bnHead').textContent=a;$('bnSub').textContent=b||'';$('banner').classList.add('on');clearTimeout(banner.t);banner.t=setTimeout(()=>$('banner').classList.remove('on'),(d||2)*1000)}
function hud(){const r=clamp(H.hp/H.max,0,1);$('hpFill').style.width=(r*100)+'%';$('hpFill').classList.toggle('low',r<.3);document.querySelectorAll('#hon i').forEach((e,i)=>e.classList.toggle('off',i>=H.honour));document.querySelectorAll('#sp i').forEach((e,i)=>{const f=clamp(H.sp-i,0,1);e.style.setProperty('--f',f.toFixed(2));e.classList.toggle('on',f>=.999)});$('bPow').classList.toggle('ready',H.sp>=.999);const V=VILLAGES[S.vi];$('iName').textContent=V.name;const left=foes.filter(f=>!f.dead).length+S.queue.length;
 $('iWave').textContent=S.gateOpen?'The village is quiet':'Wave '+Math.min(S.wave+1,V.waves.length)+' of '+V.waves.length+(left?' · '+left+' left':'')}
function startVillage(i,fresh){S.vi=i;const V=VILLAGES[i];buildVillage(V);for(const f of foes)foeFree(f);foes=[];for(const c of cakes)c.visible=false;
 if(fresh){H.hp=H.max;S.kills=0;S.clock=0;S.struck=0;H.honour=3;H.sp=1}else H.hp=Math.min(H.max,H.hp+40);endPower();hero.y=0;IN.pow=0;for(const m of bursts)m.visible=false;for(const w of waves)w.m.visible=false;if(H.hp<=0)H.hp=H.max;S.struckHere=0;H.shamed=0;spawnFolk(V);
 hero.x=0;hero.z=-RAD+3.5;hero.yaw=0;Object.assign(H,{cut:0,queued:0,dash:0,dashCd:0,inv:1,hurt:0,dead:0,chain:0});const s=hero.ch.st;s.dead=0;s.hurt=0;s.act=null;s.guard=0;s.dash=0;hero.ch.tilt.rotation.x=0;hero.ch.root.position.set(hero.x,0,hero.z);hero.ch.settle();
 Object.assign(S,{on:true,paused:false,wave:0,queue:[],phase:'intro',pt:2.1,stop:0,shake:0,gateOpen:false,leaving:0,ended:false});gateBars.visible=true;$('arrow').style.display='none';camPos.set(hero.x,6.9,hero.z-8.6);
 SV.village=i;save();show(null);$('fade').classList.remove('on');banner(V.name,'Village '+(i+1)+' of '+VILLAGES.length+' · '+V.sub,2.6);sfx('wave');hud();audioOn()}
function nextWave(){const V=VILLAGES[S.vi];S.queue=V.waves[S.wave].slice();S.phase='fight';if(S.wave>0)banner('Wave '+(S.wave+1),S.queue.includes('B')?'The general draws his sword':'More blades from the road',1.7);sfx('wave');hud()}
function spawnFoe(){const V=VILLAGES[S.vi],k=S.queue.shift(),f=foeGet(V,k);let a;for(let n=0;n<12;n++){a=Math.random()*6.283;const x=Math.sin(a)*(RAD+3),z=Math.cos(a)*(RAD+3);if(Math.hypot(x-hero.x,z-hero.z)>9&&!(Math.abs(Math.sin(a))<.35&&Math.cos(a)>0))break}
 f.x=Math.sin(a)*(RAD+3.5);f.z=Math.cos(a)*(RAD+3.5);f.yaw=Math.atan2(hero.x-f.x,hero.z-f.z);f.ch.root.position.set(f.x,0,f.z);f.ch.root.rotation.y=f.yaw;f.ch.settle();foes.push(f)}
const angDiff=(a,b)=>{let d=a-b;while(d>Math.PI)d-=6.283185;while(d<-Math.PI)d+=6.283185;return d};
function hurtFoe(f,dmg,strong,pow){if(f.dead)return;if(f.stun>0)dmg*=1.5;f.hp-=dmg;if(!pow)spirit(strong?.15:.09);f.flash=.12;const dx=f.x-hero.x,dz=f.z-hero.z,l=Math.hypot(dx,dz)||1,kb=f.K.heavy?(strong?1.1:.35):strong?2.4:1.3;f.vx+=dx/l*kb*4;f.vz+=dz/l*kb*4;
 sparks(f.x,1.25*f.K.scale,f.z,strong?16:10,0xfff0c0,5);S.stop=strong?.09:.055;S.shake=Math.max(S.shake,strong?.2:.11);
 if(f.hp<=0){f.dead=.001;f.st='dead';f.t=0;f.ch.st.act=null;f.ch.st.wind=0;f.fx=0;f.snapYaw=0;if(!pow)spirit(.06);S.kills++;sfx('kill');sparks(f.x,1.2,f.z,22,0xffd27a,7);S.stop=.12;S.shake=.26;if(Math.random()<(H.hp<45?.5:.24))cake(f.x,f.z);hud()}
 else{sfx('hit');if(!f.K.heavy||strong){if(f.st==='wind'||f.st==='strike'||f.st==='spw'||f.st==='spg'){f.ch.st.act=null;f.ch.st.wind=0;f.fx=0;f.snapYaw=0}f.st='hurt';f.t=f.K.heavy?.22:.34;f.ch.st.hurt=f.t}}}
function hurtHero(f,dmg,unb,ranged){if(H.inv>0||H.dead||H.shamed)return;let res='hit';const face=Math.atan2(f.x-hero.x,f.z-hero.z),front=Math.abs(angDiff(face,hero.yaw))<1.25;
 if(IN.guard&&front&&!H.cut&&H.dash<=0&&!H.pow&&!unb){if(S.time-IN.guardAt<.2){/* turned aside */if(!ranged){f.st='stun';f.t=f.stun=f.K.boss?1.0:1.5;f.fx=0;f.snapYaw=0;f.ch.st.act=null;f.ch.st.wind=0;f.ch.st.hurt=.3}spirit(.5);sfx('clang');sparks(hero.x+Math.sin(hero.yaw)*.8,1.4,hero.z+Math.cos(hero.yaw)*.8,24,0xfff6c8,8);S.stop=.1;S.shake=.2;banner.flash=1;return 'parry'}res='block';
  dmg*=f.K.heavy?.5:.18;sfx('block');sparks(hero.x+Math.sin(hero.yaw)*.7,1.3,hero.z+Math.cos(hero.yaw)*.7,10,0xcfe6ff,5);const l=Math.hypot(hero.x-f.x,hero.z-f.z)||1;hero.vx+=(hero.x-f.x)/l*(f.K.heavy?9:5);hero.vz+=(hero.z-f.z)/l*(f.K.heavy?9:5);H.hp-=dmg;S.shake=Math.max(S.shake,.1)}
 else{endPower();H.hp-=dmg;H.hurt=.3;H.inv=.55;H.cut=0;H.queued=0;hero.ch.st.act=null;hero.ch.st.hurt=.3;const l=Math.hypot(hero.x-f.x,hero.z-f.z)||1;hero.vx+=(hero.x-f.x)/l*8;hero.vz+=(hero.z-f.z)/l*8;sfx('hurt');sparks(hero.x,1.2,hero.z,12,0xff6a5a,5);S.shake=.3;S.stop=.07;$('hurt').style.opacity=1;setTimeout(()=>$('hurt').style.opacity=0,160)}
 if(H.hp<=0){H.hp=0;H.dead=.001;hero.ch.st.act=null;sfx('fall');S.ended=true;setTimeout(()=>finish(false),1900)}hud();return res}
const CUT_T=[0,.4,.4,.56],CUT_DMG=[0,14,14,27];
function stepHero(dt){const s=hero.ch.st;H.inv=Math.max(0,H.inv-dt);H.hurt=Math.max(0,H.hurt-dt);H.dashCd=Math.max(0,H.dashCd-dt);H.chainT=Math.max(0,H.chainT-dt);if(H.chainT<=0&&!H.cut)H.chain=0;
 if((H.dead||H.shamed)&&H.pow)endPower();
 if(H.dead){H.dead=Math.min(1,H.dead+dt*1.6);s.dead=H.dead;s.speed=0;hero.vx*=.9;hero.vz*=.9;return}
 if(H.shamed){s.speed=0;s.guard=0;s.act=null;s.hurt=.3;H.cut=0;hero.vx*=.8;hero.vz*=.8;IN.cut=IN.dash=IN.pow=0;return}
 let mx=-IN.x,mz=IN.y,ml=Math.hypot(mx,mz);if(S.phase==='intro'||S.leaving){mx=0;mz=S.leaving?1:0;ml=mz}
 if(IN.pow){IN.pow=0;if(!H.pow&&H.hurt<=0&&!S.leaving&&S.phase!=='intro'){if(H.sp>=.999)beginPower(H.cut?'drop':(ml>.3||H.dash>0)?'gale':'wheel',mx,mz,ml);else sfx('no')}}
 if(H.pow){IN.cut=IN.dash=0;stepPower(dt);return}
 if(IN.dash){IN.dash=0;if(H.dashCd<=0&&H.hurt<=0&&!S.leaving){H.dash=.3;H.dashCd=.7;H.inv=Math.max(H.inv,.28);H.cut=0;H.queued=0;s.act=null;if(ml>.2){H.dx=mx/ml;H.dz=mz/ml}else{H.dx=Math.sin(hero.yaw);H.dz=Math.cos(hero.yaw)}hero.yaw=Math.atan2(H.dx,H.dz);sfx('dash');sparks(hero.x,.2,hero.z,8,0xd8d0c0,3)}}
 if(IN.cut){IN.cut=0;if(H.hurt<=0&&H.dash<=0&&!S.leaving){if(!H.cut)beginCut();else if(H.cutT>CUT_T[H.cut]*.3)H.queued=1}}
 if(H.dash>0){H.dash-=dt;const v=17*(H.dash>.1?1:H.dash/.1+.2);hero.vx=H.dx*v;hero.vz=H.dz*v;s.dash=Math.min(1,H.dash*8);s.speed=1;s.ph+=dt*16;s.guard=0;return}s.dash=0;
 if(H.cut){H.cutT+=dt;const D=CUT_T[H.cut],u=H.cutT/D;s.u=u;const lunge=u>.25&&u<.6?(H.cut===3?7:5):0;hero.vx=lerp(hero.vx,Math.sin(hero.yaw)*lunge,.4);hero.vz=lerp(hero.vz,Math.cos(hero.yaw)*lunge,.4);
  if(!H.hitDone&&u>=.44){H.hitDone=1;const reach=H.cut===3?2.9:2.55,arc=H.cut===3?.85:1.3;let any=0;for(const f of foes){if(f.dead)continue;const dx=f.x-hero.x,dz=f.z-hero.z,d=Math.hypot(dx,dz);if(d<reach+f.K.scale*.4&&Math.abs(angDiff(Math.atan2(dx,dz),hero.yaw))<arc){hurtFoe(f,CUT_DMG[H.cut],H.cut===3);any=1}}
   for(const v of folk){if(v.st==='down'||H.shamed)continue;const dx=v.x-hero.x,dz=v.z-hero.z;if(Math.hypot(dx,dz)<reach-.45&&Math.abs(angDiff(Math.atan2(dx,dz),hero.yaw))<arc*.85)strike(v)}}
  if(u>=1||(H.queued&&u>.72)){if(H.queued&&H.cut<3){H.queued=0;const n=H.cut+1;beginCut(n)}else{H.cut=0;H.queued=0;s.act=null;H.chainT=.35}}
  s.speed=lerp(s.speed,0,.3);s.guard=0;return}
 const g=IN.guard&&H.hurt<=0?1:0;s.guard=lerp(s.guard,g,1-Math.exp(-dt*18));
 const spd=(g?2.4:6.3)*(H.hurt>0?.3:1);if(ml>.12){const k=Math.min(1,ml);hero.vx=lerp(hero.vx,mx/ml*spd*k,1-Math.exp(-dt*14));hero.vz=lerp(hero.vz,mz/ml*spd*k,1-Math.exp(-dt*14));if(!g||!nearest(5)){const want=Math.atan2(mx,mz);hero.yaw+=angDiff(want,hero.yaw)*(1-Math.exp(-dt*13))}}
 else{hero.vx=lerp(hero.vx,0,1-Math.exp(-dt*12));hero.vz=lerp(hero.vz,0,1-Math.exp(-dt*12))}
 if(g){const f=nearest(6);if(f)hero.yaw+=angDiff(Math.atan2(f.x-hero.x,f.z-hero.z),hero.yaw)*(1-Math.exp(-dt*12))}
 const v=Math.hypot(hero.vx,hero.vz);s.speed=lerp(s.speed,clamp(v/6.3,0,1),1-Math.exp(-dt*10));s.ph+=dt*(4.5+v*1.25)}
function nearest(r){let best=null,bd=r;for(const f of foes){if(f.dead)continue;const d=Math.hypot(f.x-hero.x,f.z-hero.z);if(d<bd){bd=d;best=f}}return best}
function beginCut(n){H.cut=n||(H.chain%3)+1;if(!n&&H.chainT<=0)H.cut=1;H.chain=H.cut;H.cutT=0;H.hitDone=0;H.queued=0;hero.ch.st.act={k:H.cut,a:.3,b:.54};hero.ch.st.u=0;sfx('swing');
 /* turn to whoever is closest to where you are facing or pushing */
 const ax=-IN.x,az=IN.y,al=Math.hypot(ax,az),want=al>.3?Math.atan2(ax,az):hero.yaw;let best=null,bs=9;for(const f of foes){if(f.dead)continue;const dx=f.x-hero.x,dz=f.z-hero.z,d=Math.hypot(dx,dz);if(d>5.2)continue;const a=Math.abs(angDiff(Math.atan2(dx,dz),want)),sc=d*.5+a*1.6;if(a<1.9&&sc<bs){bs=sc;best=f}}
 if(best)hero.yaw=Math.atan2(best.x-hero.x,best.z-hero.z);else if(al>.3)hero.yaw=want}
function stepFoe(f,dt,busy){const K=f.K,s=f.ch.st,dx=hero.x-f.x,dz=hero.z-f.z,d=Math.hypot(dx,dz)||1,to=Math.atan2(dx,dz);f.flash=Math.max(0,f.flash-dt);f.cd=Math.max(0,f.cd-dt);f.spCd=Math.max(0,f.spCd-dt);f.stun=Math.max(0,f.stun-dt);let want=0,tx=0,tz=0;
 const turn=r=>{f.yaw+=angDiff(to,f.yaw)*(1-Math.exp(-dt*r))};
 switch(f.st){
  case 'dead':f.dead=Math.min(1,f.dead+dt*1.7);s.dead=f.dead;f.t+=dt;if(f.t>2.2)f.ch.root.position.y-=dt*.9;if(f.t>3.6)f.gone=1;f.vx*=.9;f.vz*=.9;s.speed=0;break;
  case 'hurt':f.t-=dt;s.hurt=Math.max(0,f.t);if(f.t<=0)f.st='chase';break;
  case 'stun':f.t-=dt;s.hurt=.2;s.speed=0;if(f.t<=0){f.st='chase';s.hurt=0;f.cd=.5}break;
  case 'spw':case 'spg':stepSpecial(f,dt,d,to);break;
  case 'wind':f.t-=dt;s.wind=clamp(1-f.t/K.wind,0,1);turn(7);if(f.t<=0){f.st='strike';f.t=0;f.hit=0;s.wind=0;s.act={k:f.cutK,a:.03,b:.3};s.u=0;sfx('swing')}break;
  case 'strike':{f.t+=dt;const D=.46,u=f.t/D;s.u=u;const lg=u<.35?K.spd*1.7:0;f.vx=lerp(f.vx,Math.sin(f.yaw)*lg,.5);f.vz=lerp(f.vz,Math.cos(f.yaw)*lg,.5);
   if(!f.hit&&u>=.24){f.hit=1;if(d<K.reach+.5&&Math.abs(angDiff(to,f.yaw))<1.05&&!H.dead)hurtHero(f,K.dmg)}
   if(u>=1){s.act=null;if(f.combo>0&&f.st==='strike'){f.combo--;f.st='wind';f.t=K.wind*.55;f.cutK=1+((f.cutK)%3);s.windK=f.cutK}else if(f.st==='strike'){f.st='recover';f.t=K.rec}}break}
  case 'recover':f.t-=dt;if(f.t<=0){f.st='chase';f.cd=rand(.5,1.5)*(K.boss?.6:1)}break;
  default:{/* come in from the road, then circle and wait for an opening */
   f.slot+=dt*.25;const hold=K.reach*.86,ring=busy>=2&&f.cd<=0?K.reach+1.6:hold;tx=hero.x-Math.sin(to+Math.sin(f.slot)*.9)*ring;tz=hero.z-Math.cos(to+Math.sin(f.slot)*.9)*ring;const ex=tx-f.x,ez=tz-f.z,el=Math.hypot(ex,ez);
   if(el>.25){want=Math.min(1,el/1.2);const sv=steer(f,ex/el*K.spd*want,ez/el*K.spd*want);f.vx=lerp(f.vx,sv[0],1-Math.exp(-dt*8));f.vz=lerp(f.vz,sv[1],1-Math.exp(-dt*8))}else{f.vx*=.8;f.vz*=.8}
   if(d>K.reach+2.5)f.yaw+=angDiff(Math.atan2(f.vx,f.vz),f.yaw)*(1-Math.exp(-dt*8));else turn(9);
   if(f.spCd<=0&&busy<2&&f.entered&&!H.dead&&S.phase==='fight'&&special(f,d,to)){}
   else if(d<K.reach&&f.cd<=0&&busy<2&&!H.dead&&S.phase==='fight'){f.st='wind';f.t=K.wind;f.cutK=1+((Math.random()*3)|0);s.windK=f.cutK;f.combo=K.boss?1+((Math.random()*2)|0):0;f.vx*=.3;f.vz*=.3;sfx('warn')}}}
 if(f.st!=='chase'&&f.st!=='enter'&&f.st!=='strike'&&f.st!=='spg'&&f.st!=='dead'){f.vx=lerp(f.vx,0,1-Math.exp(-dt*9));f.vz=lerp(f.vz,0,1-Math.exp(-dt*9))}
 if(f.st==='enter')f.st='chase';
 const v=Math.hypot(f.vx,f.vz);if(f.st==='chase'){s.speed=lerp(s.speed,clamp(v/K.spd,0,1),1-Math.exp(-dt*9));s.ph+=dt*(3.5+v*1.5)}else if(f.st!=='dead')s.speed=lerp(s.speed,0,.2);
 {const e=.16+f.flash*9;f.mat.emissive.setRGB(e,e,e*.95)}const spw=f.st==='spw',sp=spw||f.st==='spg',glow=f.st==='wind'||spw?s.wind:f.st==='strike'||f.st==='spg'?1:0;if(sp)f.ch.bladeMat.emissive.setRGB(.11+glow*.75,.14+glow*.05,.19+glow*1.1);else f.ch.bladeMat.emissive.setRGB(.11+glow*1.1,.14-glow*.1,.19-glow*.15);
 /* what is coming is drawn on the ground: a red ring for a cut, an amber lane for a thrust or crescent, a purple circle for a blow no guard will stop */
 const k=f.spK,w=s.wind;f.ring.scale.setScalar(spw&&k==='whirl'?2.9:spw&&k==='flicker'?1.3:K.reach*.92);f.ring.material.color.setHex(spw?(k==='flicker'?0x6fb0ff:0xffb040):0xff3a2a);f.ring.material.opacity=f.st==='wind'?.2+w*.5:spw&&(k==='whirl'||k==='flicker')?.25+w*.55:0;
 const lane=spw&&(k==='thrust'||k==='wave');f.mark.visible=lane;if(lane){const L=k==='thrust'?8.4:11;f.mark.rotation.y=f.yaw-Math.PI/2;f.mark.scale.set(L,k==='thrust'?.9:1.9,1);f.mark.position.set(f.x,.06,f.z);f.mark.material.color.setHex(k==='thrust'?0xffb040:0xb48cff);f.mark.material.opacity=.14+w*.42}
 const zone=(spw||(f.st==='spg'&&!f.hit))&&k==='slam';f.zone.visible=zone;if(zone){f.zone.position.set(f.x,.055,f.z);f.zone.scale.setScalar(4.3);f.zone.material.opacity=spw?.1+w*.38:.5}}
function step(dt){S.time+=dt;if(!S.ended)S.clock+=dt;keyMove();
 if(S.phase==='intro'){S.pt-=dt;if(S.pt<=0)nextWave()}
 if(S.phase==='fight'){const alive=foes.filter(f=>!f.dead).length,cap=S.vi>=3?5:4;if(S.queue.length&&alive<cap){S.spawnT=(S.spawnT||0)-dt;if(S.spawnT<=0){spawnFoe();S.spawnT=.7}}
  if(!S.queue.length&&!alive){const V=VILLAGES[S.vi];S.wave++;if(S.wave>=V.waves.length){S.phase='clear';S.gateOpen=true;gateBars.visible=false;$('arrow').style.display='block';const clean=S.struckHere===0;if(clean){H.honour=Math.min(3,H.honour+1);H.hp=Math.min(H.max,H.hp+15)}banner('The village is quiet',(clean?'No innocent harmed · ':'')+(S.vi<VILLAGES.length-1?'Walk through the gate':'The hunt is over'),2.8);sfx('clear');sfx('gate');if(S.vi===VILLAGES.length-1){S.ended=true;setTimeout(()=>finish(true),2600)}}else{S.phase='lull';S.pt=1.7;banner('Wave cleared','',1.2)}hud()}}
 if(S.phase==='lull'){S.pt-=dt;if(S.pt<=0)nextWave()}
 stepHero(dt);stepFolk(dt);stepWaves(dt);let busy=0;for(const f of foes)if(f.st==='wind'||f.st==='strike'||f.st==='spw'||f.st==='spg')busy++;for(const f of foes)stepFoe(f,dt,busy);
 /* everyone moves; nobody stands inside anybody else; nobody leaves the clearing except through the open gate */
 const all=[hero,...foes];for(const a of all){a.x+=a.vx*dt;a.z+=a.vz*dt;if(!a.dead)pushOut(a,a.K?.45*a.K.scale:.42)}
 for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){const a=all[i],b=all[j];if(a.dead||b.dead||(a===hero&&(H.dash>0||H.pow)))continue;const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz),min=.62*((a.K?a.K.scale:1)+(b.K?b.K.scale:1));if(d<min&&d>.001){const p=(min-d)/2,wa=a===hero?.35:.5;a.x-=dx/d*p*wa*2;a.z-=dz/d*p*wa*2;b.x+=dx/d*p*(1-wa)*2;b.z+=dz/d*p*(1-wa)*2}}
 const inGate=S.gateOpen&&Math.abs(hero.x)<1.6&&hero.z>RAD-1.2;if(!inGate){const r=Math.hypot(hero.x,hero.z);if(r>RAD-.4){hero.x*=(RAD-.4)/r;hero.z*=(RAD-.4)/r}}else hero.x=clamp(hero.x,-1.5,1.5);
 for(const f of foes){const r=Math.hypot(f.x,f.z),lim=f.st==='dead'?RAD+2:RAD-.2;if(r>lim&&f.entered){f.x*=lim/r;f.z*=lim/r}if(r<RAD-.6)f.entered=1}
 if(S.gateOpen&&!S.leaving&&hero.z>GATE_Z-.2&&S.vi<VILLAGES.length-1){S.leaving=1;$('fade').classList.add('on');SV.best=Math.max(SV.best,S.vi+1);save();setTimeout(()=>startVillage(S.vi+1,false),650)}
 for(const c of cakes)if(c.visible){c.userData.t+=dt;c.position.y=.45+Math.sin(c.userData.t*3)*.1;c.rotation.y+=dt*2;if(Math.hypot(c.position.x-hero.x,c.position.z-hero.z)<1&&!H.dead&&H.hp<H.max){c.visible=false;H.hp=Math.min(H.max,H.hp+20);sfx('heal');sparks(hero.x,1.3,hero.z,14,0x9fffb0,4);hud()}}
 foes=foes.filter(f=>{if(f.gone){f.gone=0;f.entered=0;foeFree(f);return false}return true});S.shake=Math.max(0,S.shake-dt)}

/* ---------- drawing ---------- */
const camPos=new T.Vector3(0,9.5,-12),look=new T.Vector3();
function place(f,dt){const r=f.ch.root;r.position.x=f.x;r.position.z=f.z;if(f.snapYaw)r.rotation.y=f.yaw;else r.rotation.y+=angDiff(f.yaw,r.rotation.y)*(1-Math.exp(-dt*22));if(f===hero){r.position.y=hero.y||0;f.sh.scale.setScalar(.95/(1+(hero.y||0)*.35))}f.ch.update(dt,S.time);f.sh.position.set(f.x,.035,f.z);
 const cutting=!!f.fx||(!!f.ch.st.act&&f.ch.st.u>.3&&f.ch.st.u<.7);f.trail.mesh.visible=true;f.trail.push(f.ch,cutting)}
function frame(dt,sim){if(hero){place(hero,sim);{const fl=H.inv>0&&!H.dead&&H.dash<=0?.5+.5*Math.sin(S.time*40):0;const pw=H.pow?.5:0;hero.mat.emissive.setRGB(.55+fl*.9*(1-pw*2)+pw*.25,.55+fl*.2+pw*.4,.6+fl*.2+pw)}hero.ch.bladeMat.emissive.setRGB(.11+hero.ch.st.guard*.1,.14+hero.ch.st.guard*.2,.19+hero.ch.st.guard*.5);
  for(const f of foes){place(f,sim);f.ring.position.set(f.x,.05,f.z);f.bar.position.set(f.x,f.ch.height*f.K.scale+.35,f.z);f.bar.quaternion.copy(cam.quaternion);f.bar.visible=!f.dead&&f.hp<f.max;f.fg.scale.x=1.16*clamp(f.hp/f.max,0,1)}
  const back=PORT?12:8.6,up=PORT?11:6.9,tx=clamp(hero.x*.86,-RAD,RAD),tz=hero.z;camPos.x+=(tx-camPos.x)*(1-Math.exp(-dt*4));camPos.z+=(tz-back-camPos.z)*(1-Math.exp(-dt*4));camPos.y=up;cam.position.copy(camPos);
  if(S.shake>0){const k=Math.min(1,S.shake*6)*.22;cam.position.x+=Math.sin(S.time*83)*k;cam.position.y+=Math.cos(S.time*97)*k}look.set(camPos.x,1.1,camPos.z+back+1.6);cam.lookAt(look)}
 else{/* the menu: a slow turn round an empty village */const a=performance.now()*.00007;cam.position.set(Math.sin(a)*17,7,Math.cos(a)*17);cam.lookAt(0,1.5,0)}
 drawFolk(dt);
 for(const m of bursts)if(m.visible){const q=m.userData;q.t+=sim;const k=q.t/q.d;if(k>=1){m.visible=false;continue}m.scale.setScalar(q.r*(.2+.8*Math.sqrt(k)));m.material.opacity=(1-k)*.85}
 /* sparks and drifting things */
 if(sim>0){for(let i=0;i<SP.n;i++)if(SP.life[i]>0){SP.life[i]-=sim;SP.v[i*3+1]-=14*sim;SP.p[i*3]+=SP.v[i*3]*sim;SP.p[i*3+1]+=SP.v[i*3+1]*sim;SP.p[i*3+2]+=SP.v[i*3+2]*sim;if(SP.life[i]<=0||SP.p[i*3+1]<0)SP.p[i*3+1]=-999,SP.life[i]=0}SP.mesh.geometry.attributes.position.needsUpdate=true;SP.mesh.geometry.attributes.color.needsUpdate=true}
 if(motes){const p=motes.geometry.attributes.position.array,k=motes.userData.kind,n=motes.userData.n,cx=hero?hero.x:0,cz=hero?hero.z:0,t=performance.now()*.001;for(let i=0;i<n;i++){const j=i*3;
   if(k==='fly'){p[j]+=Math.sin(t*.7+i)*dt*.5;p[j+1]=1+((i*37)%50)/14+Math.sin(t+i)*.3;p[j+2]+=Math.cos(t*.6+i*2)*dt*.5}else if(k==='ember'){p[j+1]+=dt*(.8+(i%5)*.25);p[j]+=Math.sin(t+i)*dt*.3;if(p[j+1]>11)p[j+1]=0}
   else{p[j+1]-=dt*(k==='snow'?1.5+(i%4)*.35:.7+(i%3)*.3);p[j]+=dt*(k==='snow'?.5:1.1)+Math.sin(t*1.3+i)*dt*.5;if(p[j+1]<0)p[j+1]=11}
   p[j]+=WIND.x*dt*.7;p[j+2]+=WIND.z*dt*.7;if(p[j]-cx>22)p[j]-=44;else if(p[j]-cx<-22)p[j]+=44;if(p[j+2]-cz>22)p[j+2]-=44;else if(p[j+2]-cz<-22)p[j+2]+=44}motes.geometry.attributes.position.needsUpdate=true}
 stepLeaves(sim);
 R.render(scene,cam)}

/* ---------- screens ---------- */
const screens=['menu','how','over','pause'];let screenOn='menu';
function show(id){screenOn=id;for(const s of screens)$(s).classList.toggle('on',s===id);document.body.classList.toggle('playing',!id&&S.on);if(id==='menu')menu()}
function menu(){const c=SV.village>0&&SV.village<VILLAGES.length;$('bCont').style.display=c?'':'none';if(c)$('bCont').textContent='Continue: '+VILLAGES[SV.village].name;$('best').textContent=SV.won?'You have ended the hunt.':SV.best?'Furthest reached: '+VILLAGES[Math.min(SV.best,VILLAGES.length-1)].name:'';$('snd').textContent=$('snd2').textContent='Sound: '+(SV.sound?'on':'off')}
function pause(on){if(!S.on||S.ended)return;S.paused=on;show(on?'pause':null);if(on)menu.call?0:0;$('snd2').textContent='Sound: '+(SV.sound?'on':'off')}
function quit(){S.on=false;S.paused=false;clearFolk();for(const f of foes)foeFree(f);foes=[];hero.ch.root.visible=hero.sh.visible=hero.trail.mesh.visible=false;heroHidden=true;show('menu')}
let heroHidden=false;
function begin(i,fresh){if(heroHidden){hero.ch.root.visible=hero.sh.visible=true;heroHidden=false}startVillage(i,fresh)}
function finish(won,why){S.on=true;const t=Math.floor(S.clock),sh=why==='shame';$('oTag').textContent=won?'The hunt is over':sh?'Honour lost in '+VILLAGES[S.vi].name:'Cut down in '+VILLAGES[S.vi].name;$('oHead').textContent=won?'No one is left to collect':sh?'An innocent paid for your haste':'The road ends here';$('oInn').textContent=S.struck;
 $('oLine').textContent=won?'Five villages lie quiet behind you. The price on your head goes unclaimed.':sh?'Villagers walk the square while you fight. Look who stands near before you swing, and draw the ronin away from them.':'Guard the red blades, dash clear of the big ones, and strike while they recover.';$('oFoes').textContent=S.kills;$('oVil').textContent=won?VILLAGES.length:S.vi;$('oTime').textContent=Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
 $('oRetry').textContent=won?'Walk the road again':'Try this village again';if(won){SV.won=1;SV.village=0;SV.best=VILLAGES.length-1;save();sfx('won')}S.paused=true;show('over');document.body.classList.remove('playing')}
$('bStart').onclick=()=>{audioOn();begin(0,true)};$('bCont').onclick=()=>{audioOn();begin(SV.village,true)};$('bHow').onclick=()=>{audioOn();sfx('ui');show('how')};
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{sfx('ui');show(b.dataset.go)});
const sndT=()=>{SV.sound=SV.sound?0:1;save();if(SV.sound){audioOn();sfx('ui')}$('snd').textContent=$('snd2').textContent='Sound: '+(SV.sound?'on':'off')};$('snd').onclick=$('snd2').onclick=sndT;
$('pauseBtn').onclick=()=>pause(true);$('pResume').onclick=()=>{sfx('ui');pause(false)};$('pRetry').onclick=()=>begin(S.vi,true);$('pQuit').onclick=()=>{sfx('ui');quit()};
$('oRetry').onclick=()=>{audioOn();begin(SV.won&&S.vi===VILLAGES.length-1&&H.hp>0?0:S.vi,true)};$('oMenu').onclick=()=>{sfx('ui');quit()};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&S.on&&!S.paused&&!screenOn)pause(true)});

/* ---------- the loop ---------- */
let last=0,acc=0,HOLD=false;const STEP=1/60;
function loop(now){requestAnimationFrame(loop);if(HOLD)return;const d=Math.min(.1,(now-last)/1000);last=now;let sim=0;
 if(S.on&&!S.paused&&!screenOn){if(S.stop>0)S.stop-=d;else{acc+=d;while(acc>=STEP){step(STEP);acc-=STEP;sim+=STEP;if(S.stop>0)break}}}
 frame(d,sim)}
const TL=new T.TextureLoader(),ld=u=>new Promise((ok,no)=>TL.load(u,t=>{t.flipY=false;t.colorSpace=T.SRGBColorSpace;ok(t)},undefined,no));
Promise.all([ld('bunny.jpg'),ld('badger.jpg')]).then(([a,b])=>{texBunny=a;texBadger=b;hero=fighter('bunny',texBunny,1,0x9fe0ff);hero.ch.root.visible=hero.sh.visible=false;heroHidden=true;buildVillage(VILLAGES[SV.best%VILLAGES.length]);$('load').remove();show('menu');requestAnimationFrame(t=>{last=t;loop(t)})})
 .catch(e=>{$('load').textContent='COULD NOT LOAD THE GAME. PLEASE REFRESH.'});
/*HOOK*/
