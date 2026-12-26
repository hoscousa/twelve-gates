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
const SFX={swing:()=>{hiss(.16,.16,2400,0,.8);tone(520,180,.12,'sine',.05)},hit:()=>{hiss(.12,.32,900,0,1.2);tone(170,60,.14,'square',.16)},kill:()=>{hiss(.2,.34,700);tone(140,40,.3,'sawtooth',.18);tone(880,440,.25,'triangle',.06,.03)},
 clang:()=>{tone(1900,1500,.22,'square',.09);tone(2850,2500,.3,'triangle',.08);hiss(.06,.2,5200)},block:()=>{tone(700,500,.1,'square',.1);hiss(.07,.2,3200)},hurt:()=>{tone(260,90,.22,'sawtooth',.2);hiss(.12,.22,500)},
 dash:()=>hiss(.2,.14,1500,0,.5),warn:()=>tone(980,980,.07,'square',.05),heal:()=>{tone(660,660,.1,'sine',.12);tone(990,990,.16,'sine',.12,.09)},ui:()=>tone(620,620,.05,'square',.05),
 wave:()=>{tone(196,196,.9,'triangle',.14);tone(98,98,1.2,'sine',.16)},clear:()=>{[523,659,784,1047].forEach((f,i)=>tone(f,f,.22,'triangle',.12,i*.11))},won:()=>{[392,523,659,784,1047,1319].forEach((f,i)=>tone(f,f,.3,'triangle',.13,i*.14))},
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
 roof:(()=>{const g=new T.BufferGeometry(),p=[-.5,0,-.5,.5,0,-.5,0,1,-.5, .5,0,.5,-.5,0,.5,0,1,.5, -.5,0,.5,-.5,0,-.5,0,1,-.5,-.5,0,.5,0,1,-.5,0,1,.5, .5,0,-.5,.5,0,.5,0,1,.5,.5,0,-.5,0,1,.5,0,1,-.5];g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();return g})()};
const _m=new T.Matrix4(),_n=new T.Matrix3(),_v=new T.Vector3(),_q=new T.Quaternion(),_s=new T.Vector3(),_e=new T.Euler(),_c=new T.Color();
class Build{constructor(){this.p=[];this.n=[];this.c=[]}
 add(g,x,y,z,sx,sy,sz,col,ry,rx,rz){_e.set(rx||0,ry||0,rz||0);_q.setFromEuler(_e);_m.compose(_v.set(x,y,z),_q,_s.set(sx,sy,sz));_n.getNormalMatrix(_m);_c.set(col);const P=g.attributes.position,N=g.attributes.normal,sh=.9+Math.random()*.2;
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
const KIND={g:{hp:36,spd:3.3,dmg:10,wind:.62,rec:.8,reach:2.15,scale:1,name:'swordsman'},f:{hp:26,spd:4.8,dmg:8,wind:.42,rec:.55,reach:2.05,scale:.9,name:'quick blade'},
 h:{hp:92,spd:2.6,dmg:20,wind:.9,rec:1.1,reach:2.6,scale:1.24,heavy:1,name:'bruiser'},B:{hp:340,spd:3.5,dmg:17,wind:.52,rec:.7,reach:2.9,scale:1.5,heavy:1,boss:1,name:'general'}};

let world=null,gateBars=null,motes=null,glows=[];
function soft(col,size){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
const TEX_SHADOW=soft('rgba(0,0,0,.62)'),TEX_GLOW=soft('rgba(255,200,110,1)'),TEX_SPARK=soft('rgba(255,255,255,1)');
const shadowGeo=new T.CircleGeometry(1,20).rotateX(-Math.PI/2),shadowMat=new T.MeshBasicMaterial({map:TEX_SHADOW,transparent:true,depthWrite:false});

function buildVillage(V){if(world){scene.remove(world);world.traverse(o=>{if(o.geometry&&o.geometry!==shadowGeo)o.geometry.dispose()})}
 world=new T.Group();scene.add(world);glows=[];const B=new Build(),night=V.kind==='fort',snow=V.kind==='snow';
 scene.fog.color.set(V.fog);scene.fog.near=night?18:26;scene.fog.far=night?70:95;scene.background=new T.Color(V.fog);hemi.color.set(V.amb[0]);hemi.groundColor.set(V.amb[1]);hemi.intensity=night?1.7:1.55;sun.color.set(V.sun);sun.intensity=night?1.1:1.9;sun.position.set(-6,12,-7);
 /* sky dome fading from zenith to horizon */
 {const g=new T.SphereGeometry(180,20,10),P=g.attributes.position,col=[],a=new T.Color(V.sky[0]),b=new T.Color(V.sky[1]);for(let i=0;i<P.count;i++){const t=clamp(P.getY(i)/110,0,1);_c.copy(b).lerp(a,Math.pow(t,.6));col.push(_c.r,_c.g,_c.b)}g.setAttribute('color',new T.Float32BufferAttribute(col,3));world.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,fog:false,depthWrite:false})))}
 /* ground: grass all round, a trodden clearing in the middle, a path to the gate */
 const gr=new T.Mesh(new T.CircleGeometry(140,40).rotateX(-Math.PI/2),new T.MeshLambertMaterial({color:V.grass}));world.add(gr);
 {const g=new T.CircleGeometry(RAD+1.2,48).rotateX(-Math.PI/2),P=g.attributes.position,col=[],a=new T.Color(V.dirt),b=new T.Color(V.grass);for(let i=0;i<P.count;i++){const r=Math.hypot(P.getX(i),P.getZ(i))/(RAD+1.2);_c.copy(a).lerp(b,Math.pow(r,5));const n=.94+Math.random()*.1;col.push(_c.r*n,_c.g*n,_c.b*n)}g.setAttribute('color',new T.Float32BufferAttribute(col,3));const m=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true}));m.position.y=.02;world.add(m)}
 B.box(0,.0,GATE_Z+9,3.4,.03,18,V.dirt);B.box(0,.0,-RAD-8,3.4,.03,16,V.dirt);
 for(let i=0;i<26;i++){const a=Math.random()*6.283,r=Math.random()*RAD;B.ball(Math.sin(a)*r,.03,Math.cos(a)*r,.16+Math.random()*.2,.05,.14+Math.random()*.16,snow?0xb9c6d6:0x8a7a5a)}
 const house=(x,z,ry,w,d,h)=>{B.box(x,0,z,w,h,d,V.wall,ry);B.box(x,0,z,w+.12,.35,d+.12,night?0x24263a:0x6a5038,ry);B.roof(x,h,z,w*1.28,h*.62,d*1.22,V.roof,ry);B.box(x,h-.02,z,w*1.3,.1,d*1.24,snow?0xe6ecf4:0x3a2c22,ry);
  const fx=Math.sin(ry),fz=Math.cos(ry),sx=Math.cos(ry),sz=-Math.sin(ry),f=d/2+.03;B.box(x+fx*f,0,z+fz*f,1,1.75,.08,0x2e2218,ry);B.box(x+fx*f+sx*w*.3,1,z+fz*f+sz*w*.3,.9,.75,.08,night?0xffc86a:0xf4ecd6,ry);B.box(x+fx*f-sx*w*.3,1,z+fz*f-sz*w*.3,.9,.75,.08,night&&Math.random()<.5?0x14162a:night?0xffc86a:0xf4ecd6,ry);
  if(night)glows.push([x+fx*(f+.4)+sx*w*.3,1.4,z+fz*(f+.4)+sz*w*.3,3.2])};
 const tree=(x,z,s)=>{B.cyl(x,0,z,.2*s,2.2*s,0x5a4028);const c=snow?0x9fb4a6:V.kind==='bamboo'?0x3f8a3c:night?0x1c3028:0x4c9a45;B.ball(x,2.9*s,z,1.5*s,1.25*s,1.5*s,c);B.ball(x+.8*s,2.4*s,z+.3*s,1*s,.9*s,1*s,c);B.ball(x-.7*s,2.5*s,z-.4*s,1.05*s,.9*s,1.05*s,c);if(snow)B.ball(x,3.6*s,z,1.1*s,.5*s,1.1*s,0xf4f8fc)};
 const pine=(x,z,s)=>{B.cyl(x,0,z,.18*s,1.2*s,0x4a3524);for(let k=0;k<3;k++){B.cone(x,1+k*1.15*s,z,(1.5-k*.38)*s,1.9*s,night?0x16282a:0x2f5f48);if(snow)B.cone(x,1.75+k*1.15*s,z,(1.02-k*.3)*s,1.1*s,0xf4f8fc)}};
 const bamboo=(x,z)=>{for(let k=0;k<5;k++){const bx=x+rand(-.7,.7),bz=z+rand(-.7,.7),h=rand(6,9.5);B.cyl(bx,0,bz,.085,h,k&1?0x6aa84e:0x4f9244,rand(-.05,.05),rand(-.05,.05));for(let j=0;j<4;j++)B.ball(bx+rand(-.5,.5),h*rand(.55,1),bz+rand(-.5,.5),.75,.12,.3,0x5aa648)}};
 const lantern=(x,z)=>{B.box(x,0,z,.14,2.3,.14,0x3a2a20);B.box(x,2.3,z,.9,.1,.14,0x3a2a20);B.box(x+.3,1.72,z,.36,.5,.36,0xffb84a);B.box(x+.3,2.2,z,.44,.08,.44,0x2a1c16);glows.push([x+.3,1.95,z,2.6])};
 const fence=(a0,a1,r)=>{const n=Math.max(2,Math.round((a1-a0)*r/1.5));for(let i=0;i<=n;i++){const a=lerp(a0,a1,i/n),x=Math.sin(a)*r,z=Math.cos(a)*r;B.box(x,0,z,.14,1.05,.14,night?0x24263a:0x6a5038);if(i<n){const b=lerp(a0,a1,(i+.5)/n);B.box(Math.sin(b)*r,.72,Math.cos(b)*r,1.5*((a1-a0)*r/n)/1.5,.09,.07,night?0x2c2e44:0x8a6a48,b+Math.PI/2);B.box(Math.sin(b)*r,.36,Math.cos(b)*r,1.5*((a1-a0)*r/n)/1.5,.09,.07,night?0x2c2e44:0x8a6a48,b+Math.PI/2)}}};
 /* houses stand in a ring round the clearing, leaving the gate and the road in clear */
 const ring=[.62,1.25,1.9,2.55,-.62,-1.25,-1.9,-2.55];ring.forEach((a,i)=>{const r=RAD+6+(i%3)*1.6,x=Math.sin(a)*r,z=Math.cos(a)*r;house(x,z,a+Math.PI,4.4+(i%2)*1.2,3.8,2.5+(i%3)*.35)});
 fence(.16,.42,RAD+1.5);fence(-.42,-.16,RAD+1.5);for(const s of[1,-1]){fence(s*.86,s*1.05,RAD+1.6);fence(s*1.5,s*1.68,RAD+1.6);fence(s*2.16,s*2.34,RAD+1.6);fence(s*2.8,s*3.0,RAD+1.6)}
 for(let i=0;i<30;i++){const a=Math.random()*6.283,r=RAD+10+Math.random()*30,x=Math.sin(a)*r,z=Math.cos(a)*r;if(Math.abs(x)<3.2)continue;if(V.kind==='bamboo')bamboo(x,z);else if(snow||night)pine(x,z,rand(.9,1.5));else tree(x,z,rand(.8,1.4))}
 if(V.kind==='bamboo')for(let i=0;i<34;i++){const a=Math.random()*6.283,r=RAD+2.6+Math.random()*7;if(Math.abs(Math.sin(a)*r)<3)continue;bamboo(Math.sin(a)*r,Math.cos(a)*r)}
 for(const s of[1,-1])lantern(s*2.6,GATE_Z-.6);
 if(V.kind==='paddy'){for(let i=0;i<10;i++){const a=.9+i*.5,r=RAD+15+(i%3)*5;B.box(Math.sin(a)*r,.0,Math.cos(a)*r,7,.05,5,i&1?0x7fc4d8:0x8fd0b0,a);for(let k=0;k<5;k++)B.box(Math.sin(a)*r+rand(-3,3),.05,Math.cos(a)*r+rand(-2,2),.06,.5,.06,0x5aa648)}B.cyl(-6,0,5.2,.8,.7,0x8a8a8a);B.box(-6,.7,5.2,.12,1.3,.12,0x5a4028);B.box(-6,2,5.2,2,.1,.6,0x7a5a3a)}
 if(V.kind==='market'){const cols=[0xc8463a,0x2f5fae,0x3f8a55,0xd9a52e];for(let i=0;i<6;i++){const a=(i<3?1:-1)*(.95+(i%3)*.62),r=RAD-.2,x=Math.sin(a)*r,z=Math.cos(a)*r;B.box(x,0,z,2.4,.9,1.1,0x7a5a3a,a);for(const q of[-1,1])B.box(x+Math.cos(a)*q*1.1,0,z-Math.sin(a)*q*1.1,.1,2.2,.1,0x4a3524);B.box(x,2.2,z,2.7,.08,1.6,cols[i%4],a,.0);B.box(x,.9,z,1.6,.3,.7,cols[(i+2)%4],a)}
  for(let i=0;i<7;i++){const a=-2.2+i*.733;if(Math.abs(a)<.3)continue;lantern(Math.sin(a)*(RAD+.6),Math.cos(a)*(RAD+.6))}}
 if(snow){for(let i=0;i<14;i++){const a=rand(-2.1,2.1),r=RAD+.6+Math.random()*3;B.ball(Math.sin(a)*r,.1,Math.cos(a)*r,rand(.8,1.8),.35,rand(.7,1.5),0xf8fbff)}B.ball(5,.55,-4,.7,.7,.7,0xffffff);B.ball(5,1.45,-4,.48,.48,.48,0xffffff);B.box(5,1.9,-4,.5,.3,.5,0x2a2a30)}
 if(night){for(const s of[1,-1]){B.box(s*9.5,0,GATE_Z+1.2,13,4.2,1,0x2c2e44);for(let k=0;k<7;k++)B.box(s*(4+k*1.9),4.2,GATE_Z+1.2,.9,.7,1,0x2c2e44);B.box(s*16.4,0,GATE_Z+1.2,2.6,6.4,2.6,0x26283c);B.roof(s*16.4,6.4,GATE_Z+1.2,3.6,1.6,3.4,0x14162a)}
  for(let i=0;i<7;i++){const a=-2.25+i*.75;if(Math.abs(a)<.3)continue;const x=Math.sin(a)*(RAD+.4),z=Math.cos(a)*(RAD+.4);B.box(x,0,z,.12,1.9,.12,0x2a1c16);B.cone(x,1.9,z,.18,.5,0xffa040);glows.push([x,2.2,z,3.4])}}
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
  const k=on?1:0;c[0]=c[1]=c[2]=0;c[3]=this.col.r*k*.34;c[4]=this.col.g*k*.34;c[5]=this.col.b*k*.34;for(let i=6;i<c.length;i++)c[i]*=.7;this.mesh.geometry.attributes.position.needsUpdate=true;this.mesh.geometry.attributes.color.needsUpdate=true}}
function fighter(name,tex,scale,trailCol){const mat=new T.MeshLambertMaterial({map:tex,emissiveMap:tex,emissive:0x000000}),ch=new Char(name,mat,{scale,sword:name==='badger'?1.05:1});const f={ch,mat,x:0,z:0,yaw:0,vx:0,vz:0,hp:1,max:1,flash:0,trail:new Trail(trailCol),sh:new T.Mesh(shadowGeo,shadowMat)};
 f.sh.scale.setScalar(.95*scale);scene.add(ch.root,f.trail.mesh,f.sh);return f}
let hero=null,foes=[],pool=[];
function foeGet(V,k){const K=KIND[k];let f=pool.pop();if(!f){f=fighter('badger',texBadger,1,0xff7a50);f.ring=new T.Mesh(ringGeo,new T.MeshBasicMaterial({color:0xff3a2a,transparent:true,opacity:0,depthWrite:false}));scene.add(f.ring);
  f.bar=new T.Group();const bg=new T.Mesh(barGeo,new T.MeshBasicMaterial({color:0x10131f,depthTest:false,transparent:true,opacity:.8})),fg=new T.Mesh(barGeo,new T.MeshBasicMaterial({color:0xe0483c,depthTest:false}));bg.scale.set(1.2,.13,1);bg.position.x=-.6;fg.scale.set(1.16,.085,1);fg.position.set(-.58,0,.001);f.bar.add(bg,fg);f.fg=fg;f.bar.renderOrder=5;scene.add(f.bar)}
 f.mat.map=f.mat.emissiveMap=K.boss?clan(45):clan(V.hue);f.mat.color.set(k==='f'?0xfff2e0:k==='h'?0xb8bcc8:0xffffff);f.mat.emissive.set(0);f.mat.needsUpdate=true;f.k=k;f.K=K;f.ch.root.scale.setScalar(K.scale);f.sh.scale.setScalar(.95*K.scale);f.ring.scale.setScalar(K.reach*.92);
 f.hp=f.max=K.hp;f.st='enter';f.t=0;f.cd=rand(.3,1.2);f.slot=Math.random()*6.283;f.stun=0;f.flash=0;f.dead=0;const s=f.ch.st;s.dead=0;s.hurt=0;s.act=null;s.wind=0;s.guard=0;s.speed=0;f.ch.tilt.rotation.x=0;f.ch.root.visible=f.sh.visible=f.bar.visible=f.ring.visible=true;f.ch.root.position.y=0;return f}
function foeFree(f){f.ch.root.visible=f.sh.visible=f.bar.visible=f.ring.visible=false;f.trail.mesh.visible=false;pool.push(f)}

/* sparks */
const SP={n:220,i:0,p:null,c:null,v:[],life:new Float32Array(220)};{const g=new T.BufferGeometry();SP.p=new Float32Array(SP.n*3).fill(-999);SP.c=new Float32Array(SP.n*3);g.setAttribute('position',new T.BufferAttribute(SP.p,3));g.setAttribute('color',new T.BufferAttribute(SP.c,3));for(let i=0;i<SP.n;i++)SP.v.push(0,0,0);SP.mesh=new T.Points(g,new T.PointsMaterial({map:TEX_SPARK,size:.34,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}));SP.mesh.frustumCulled=false;scene.add(SP.mesh)}
function sparks(x,y,z,n,col,sp){_c.set(col);for(let k=0;k<n;k++){const i=SP.i=(SP.i+1)%SP.n;SP.p[i*3]=x;SP.p[i*3+1]=y;SP.p[i*3+2]=z;const a=Math.random()*6.283,u=Math.random();SP.v[i*3]=Math.cos(a)*sp*u;SP.v[i*3+1]=rand(.5,1)*sp*.8;SP.v[i*3+2]=Math.sin(a)*sp*u;SP.life[i]=rand(.25,.55);SP.c[i*3]=_c.r;SP.c[i*3+1]=_c.g;SP.c[i*3+2]=_c.b}}
/* rice cakes dropped by the fallen */
const cakes=[],cakeGeo=new T.SphereGeometry(.22,10,8).scale(1,.75,1),cakeMat=new T.MeshLambertMaterial({color:0xfdfdf6,emissive:0x555544});
function cake(x,z){let m=cakes.find(c=>!c.visible);if(!m){m=new T.Mesh(cakeGeo,cakeMat);const b=new T.Mesh(new T.BoxGeometry(.24,.16,.46),new T.MeshLambertMaterial({color:0x1c2a1c}));b.position.y=-.07;m.add(b);scene.add(m);cakes.push(m)}m.visible=true;m.position.set(x,.5,z);m.userData.t=0}

/* ---------- controls ---------- */
const IN={x:0,y:0,cut:0,guard:0,dash:0,guardAt:-9},keys={};
addEventListener('keydown',e=>{if(e.repeat)return;const k=e.key.toLowerCase();keys[k]=1;if(S.on&&!S.paused){if(k==='j'||k==='z')IN.cut=1;if(k==='k'||k==='x'){IN.guard=1;IN.guardAt=S.time}if(k==='l'||k==='c'||k===' ')IN.dash=1;if(k==='p'||k==='escape')pause(true)}else if(S.paused&&(k==='p'||k==='escape'))pause(false);if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();audioOn()});
addEventListener('keyup',e=>{const k=e.key.toLowerCase();keys[k]=0;if(k==='k'||k==='x')IN.guard=0});
function keyMove(){const x=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),y=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0);if(x||y){const l=Math.hypot(x,y);IN.x=x/l;IN.y=y/l;IN.kb=1}else if(IN.kb){IN.x=IN.y=0;IN.kb=0}}
{const zone=$('stickZone'),stick=$('stick'),nub=$('nub');let id=null,ox=0,oy=0;const R0=46;
 const place=(x,y)=>{stick.style.left=x+'px';stick.style.top=y+'px'};
 zone.addEventListener('pointerdown',e=>{if(id!==null)return;id=e.pointerId;const r=zone.getBoundingClientRect();ox=e.clientX;oy=e.clientY;place(ox-r.left,oy-r.top);zone.setPointerCapture(id);audioOn();e.preventDefault()});
 zone.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;let dx=e.clientX-ox,dy=e.clientY-oy;const l=Math.hypot(dx,dy);if(l>R0){dx*=R0/l;dy*=R0/l}nub.style.transform='translate('+dx+'px,'+dy+'px)';const m=Math.min(1,l/R0);IN.x=l>6?dx/Math.max(l,1)*m:0;IN.y=l>6?-dy/Math.max(l,1)*m:0});
 const up=e=>{if(e.pointerId!==id)return;id=null;IN.x=IN.y=0;nub.style.transform='';stick.style.left='';stick.style.top=''};zone.addEventListener('pointerup',up);zone.addEventListener('pointercancel',up);
 const btn=(el,dn,upf)=>{el.addEventListener('pointerdown',e=>{e.preventDefault();el.classList.add('down');audioOn();dn()});const u=e=>{el.classList.remove('down');if(upf)upf()};el.addEventListener('pointerup',u);el.addEventListener('pointercancel',u);el.addEventListener('pointerleave',u)};
 btn($('bCut'),()=>{IN.cut=1});btn($('bGuard'),()=>{IN.guard=1;IN.guardAt=S.time},()=>{IN.guard=0});btn($('bDash'),()=>{IN.dash=1})}
document.addEventListener('contextmenu',e=>e.preventDefault());

/* ---------- the fight ---------- */
const S={on:false,paused:false,time:0,vi:0,wave:0,queue:[],phase:'idle',pt:0,stop:0,shake:0,kills:0,clock:0,gateOpen:false,leaving:0,ended:false};
const H={hp:100,max:100,cut:0,queued:0,cutT:0,hitDone:0,dash:0,dashCd:0,inv:0,hurt:0,dx:0,dz:1,dead:0,chain:0,chainT:0};
function banner(a,b,d){$('bnHead').textContent=a;$('bnSub').textContent=b||'';$('banner').classList.add('on');clearTimeout(banner.t);banner.t=setTimeout(()=>$('banner').classList.remove('on'),(d||2)*1000)}
function hud(){const r=clamp(H.hp/H.max,0,1);$('hpFill').style.width=(r*100)+'%';$('hpFill').classList.toggle('low',r<.3);const V=VILLAGES[S.vi];$('iName').textContent=V.name;const left=foes.filter(f=>!f.dead).length+S.queue.length;
 $('iWave').textContent=S.gateOpen?'The village is quiet':'Wave '+Math.min(S.wave+1,V.waves.length)+' of '+V.waves.length+(left?' · '+left+' left':'')}
function startVillage(i,fresh){S.vi=i;const V=VILLAGES[i];buildVillage(V);for(const f of foes)foeFree(f);foes=[];for(const c of cakes)c.visible=false;
 if(fresh){H.hp=H.max;S.kills=0;S.clock=0}else H.hp=Math.min(H.max,H.hp+40);if(H.hp<=0)H.hp=H.max;
 hero.x=0;hero.z=-RAD+3.5;hero.yaw=0;Object.assign(H,{cut:0,queued:0,dash:0,dashCd:0,inv:1,hurt:0,dead:0,chain:0});const s=hero.ch.st;s.dead=0;s.hurt=0;s.act=null;s.guard=0;s.dash=0;hero.ch.tilt.rotation.x=0;hero.ch.root.position.set(hero.x,0,hero.z);hero.ch.settle();
 Object.assign(S,{on:true,paused:false,wave:0,queue:[],phase:'intro',pt:2.1,stop:0,shake:0,gateOpen:false,leaving:0,ended:false});gateBars.visible=true;$('arrow').style.display='none';camPos.set(hero.x,6.9,hero.z-8.6);
 SV.village=i;save();show(null);$('fade').classList.remove('on');banner(V.name,'Village '+(i+1)+' of '+VILLAGES.length+' · '+V.sub,2.6);sfx('wave');hud();audioOn()}
function nextWave(){const V=VILLAGES[S.vi];S.queue=V.waves[S.wave].slice();S.phase='fight';if(S.wave>0)banner('Wave '+(S.wave+1),S.queue.includes('B')?'The general draws his sword':'More blades from the road',1.7);sfx('wave');hud()}
function spawnFoe(){const V=VILLAGES[S.vi],k=S.queue.shift(),f=foeGet(V,k);let a;for(let n=0;n<12;n++){a=Math.random()*6.283;const x=Math.sin(a)*(RAD+3),z=Math.cos(a)*(RAD+3);if(Math.hypot(x-hero.x,z-hero.z)>9&&!(Math.abs(Math.sin(a))<.35&&Math.cos(a)>0))break}
 f.x=Math.sin(a)*(RAD+3.5);f.z=Math.cos(a)*(RAD+3.5);f.yaw=Math.atan2(hero.x-f.x,hero.z-f.z);f.ch.root.position.set(f.x,0,f.z);f.ch.root.rotation.y=f.yaw;f.ch.settle();foes.push(f)}
const angDiff=(a,b)=>{let d=a-b;while(d>Math.PI)d-=6.283185;while(d<-Math.PI)d+=6.283185;return d};
function hurtFoe(f,dmg,strong){if(f.dead)return;if(f.stun>0)dmg*=1.5;f.hp-=dmg;f.flash=.12;const dx=f.x-hero.x,dz=f.z-hero.z,l=Math.hypot(dx,dz)||1,kb=f.K.heavy?(strong?1.1:.35):strong?2.4:1.3;f.vx+=dx/l*kb*4;f.vz+=dz/l*kb*4;
 sparks(f.x,1.25*f.K.scale,f.z,strong?16:10,0xfff0c0,5);S.stop=strong?.09:.055;S.shake=Math.max(S.shake,strong?.2:.11);
 if(f.hp<=0){f.dead=.001;f.st='dead';f.t=0;f.ch.st.act=null;f.ch.st.wind=0;S.kills++;sfx('kill');sparks(f.x,1.2,f.z,22,0xffd27a,7);S.stop=.12;S.shake=.26;if(Math.random()<(H.hp<45?.5:.24))cake(f.x,f.z);hud()}
 else{sfx('hit');if(!f.K.heavy||strong){if(f.st==='wind'||f.st==='strike'){f.ch.st.act=null;f.ch.st.wind=0}f.st='hurt';f.t=f.K.heavy?.22:.34;f.ch.st.hurt=f.t}}}
function hurtHero(f,dmg){if(H.inv>0||H.dead)return;const face=Math.atan2(f.x-hero.x,f.z-hero.z),front=Math.abs(angDiff(face,hero.yaw))<1.25;
 if(IN.guard&&front&&!H.cut&&H.dash<=0){if(S.time-IN.guardAt<.2){/* turned aside */f.st='stun';f.t=f.stun=f.K.boss?1.0:1.5;f.ch.st.act=null;f.ch.st.wind=0;f.ch.st.hurt=.3;sfx('clang');sparks(hero.x+Math.sin(hero.yaw)*.8,1.4,hero.z+Math.cos(hero.yaw)*.8,24,0xfff6c8,8);S.stop=.1;S.shake=.2;banner.flash=1;return}
  dmg*=f.K.heavy?.5:.18;sfx('block');sparks(hero.x+Math.sin(hero.yaw)*.7,1.3,hero.z+Math.cos(hero.yaw)*.7,10,0xcfe6ff,5);const l=Math.hypot(hero.x-f.x,hero.z-f.z)||1;hero.vx+=(hero.x-f.x)/l*(f.K.heavy?9:5);hero.vz+=(hero.z-f.z)/l*(f.K.heavy?9:5);H.hp-=dmg;S.shake=Math.max(S.shake,.1)}
 else{H.hp-=dmg;H.hurt=.3;H.inv=.55;H.cut=0;H.queued=0;hero.ch.st.act=null;hero.ch.st.hurt=.3;const l=Math.hypot(hero.x-f.x,hero.z-f.z)||1;hero.vx+=(hero.x-f.x)/l*8;hero.vz+=(hero.z-f.z)/l*8;sfx('hurt');sparks(hero.x,1.2,hero.z,12,0xff6a5a,5);S.shake=.3;S.stop=.07;$('hurt').style.opacity=1;setTimeout(()=>$('hurt').style.opacity=0,160)}
 if(H.hp<=0){H.hp=0;H.dead=.001;hero.ch.st.act=null;sfx('fall');S.ended=true;setTimeout(()=>finish(false),1900)}hud()}
const CUT_T=[0,.4,.4,.56],CUT_DMG=[0,14,14,27];
function stepHero(dt){const s=hero.ch.st;H.inv=Math.max(0,H.inv-dt);H.hurt=Math.max(0,H.hurt-dt);H.dashCd=Math.max(0,H.dashCd-dt);H.chainT=Math.max(0,H.chainT-dt);if(H.chainT<=0&&!H.cut)H.chain=0;
 if(H.dead){H.dead=Math.min(1,H.dead+dt*1.6);s.dead=H.dead;s.speed=0;hero.vx*=.9;hero.vz*=.9;return}
 let mx=-IN.x,mz=IN.y,ml=Math.hypot(mx,mz);if(S.phase==='intro'||S.leaving){mx=0;mz=S.leaving?1:0;ml=mz}
 if(IN.dash){IN.dash=0;if(H.dashCd<=0&&H.hurt<=0&&!S.leaving){H.dash=.3;H.dashCd=.7;H.inv=Math.max(H.inv,.28);H.cut=0;H.queued=0;s.act=null;if(ml>.2){H.dx=mx/ml;H.dz=mz/ml}else{H.dx=Math.sin(hero.yaw);H.dz=Math.cos(hero.yaw)}hero.yaw=Math.atan2(H.dx,H.dz);sfx('dash');sparks(hero.x,.2,hero.z,8,0xd8d0c0,3)}}
 if(IN.cut){IN.cut=0;if(H.hurt<=0&&H.dash<=0&&!S.leaving){if(!H.cut)beginCut();else if(H.cutT>CUT_T[H.cut]*.3)H.queued=1}}
 if(H.dash>0){H.dash-=dt;const v=17*(H.dash>.1?1:H.dash/.1+.2);hero.vx=H.dx*v;hero.vz=H.dz*v;s.dash=Math.min(1,H.dash*8);s.speed=1;s.ph+=dt*16;s.guard=0;return}s.dash=0;
 if(H.cut){H.cutT+=dt;const D=CUT_T[H.cut],u=H.cutT/D;s.u=u;const lunge=u>.25&&u<.6?(H.cut===3?7:5):0;hero.vx=lerp(hero.vx,Math.sin(hero.yaw)*lunge,.4);hero.vz=lerp(hero.vz,Math.cos(hero.yaw)*lunge,.4);
  if(!H.hitDone&&u>=.44){H.hitDone=1;const reach=H.cut===3?2.9:2.55,arc=H.cut===3?.85:1.3;let any=0;for(const f of foes){if(f.dead)continue;const dx=f.x-hero.x,dz=f.z-hero.z,d=Math.hypot(dx,dz);if(d<reach+f.K.scale*.4&&Math.abs(angDiff(Math.atan2(dx,dz),hero.yaw))<arc){hurtFoe(f,CUT_DMG[H.cut],H.cut===3);any=1}}}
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
function stepFoe(f,dt,busy){const K=f.K,s=f.ch.st,dx=hero.x-f.x,dz=hero.z-f.z,d=Math.hypot(dx,dz)||1,to=Math.atan2(dx,dz);f.flash=Math.max(0,f.flash-dt);f.cd=Math.max(0,f.cd-dt);f.stun=Math.max(0,f.stun-dt);let want=0,tx=0,tz=0;
 const turn=r=>{f.yaw+=angDiff(to,f.yaw)*(1-Math.exp(-dt*r))};
 switch(f.st){
  case 'dead':f.dead=Math.min(1,f.dead+dt*1.7);s.dead=f.dead;f.t+=dt;if(f.t>2.2)f.ch.root.position.y-=dt*.9;if(f.t>3.6)f.gone=1;f.vx*=.9;f.vz*=.9;s.speed=0;break;
  case 'hurt':f.t-=dt;s.hurt=Math.max(0,f.t);if(f.t<=0)f.st='chase';break;
  case 'stun':f.t-=dt;s.hurt=.2;s.speed=0;if(f.t<=0){f.st='chase';s.hurt=0;f.cd=.5}break;
  case 'wind':f.t-=dt;s.wind=clamp(1-f.t/K.wind,0,1);turn(7);if(f.t<=0){f.st='strike';f.t=0;f.hit=0;s.wind=0;s.act={k:f.cutK,a:.03,b:.3};s.u=0;sfx('swing')}break;
  case 'strike':{f.t+=dt;const D=.46,u=f.t/D;s.u=u;const lg=u<.35?K.spd*1.7:0;f.vx=lerp(f.vx,Math.sin(f.yaw)*lg,.5);f.vz=lerp(f.vz,Math.cos(f.yaw)*lg,.5);
   if(!f.hit&&u>=.24){f.hit=1;if(d<K.reach+.5&&Math.abs(angDiff(to,f.yaw))<1.05&&!H.dead)hurtHero(f,K.dmg)}
   if(u>=1){s.act=null;if(K.boss&&f.combo>0&&f.st==='strike'){f.combo--;f.st='wind';f.t=K.wind*.55;f.cutK=1+((f.cutK)%3);s.windK=f.cutK}else if(f.st==='strike'){f.st='recover';f.t=K.rec}}break}
  case 'recover':f.t-=dt;if(f.t<=0){f.st='chase';f.cd=rand(.5,1.5)*(K.boss?.6:1)}break;
  default:{/* come in from the road, then circle and wait for an opening */
   f.slot+=dt*.25;const hold=K.reach*.86,ring=busy>=2&&f.cd<=0?K.reach+1.6:hold;tx=hero.x-Math.sin(to+Math.sin(f.slot)*.9)*ring;tz=hero.z-Math.cos(to+Math.sin(f.slot)*.9)*ring;const ex=tx-f.x,ez=tz-f.z,el=Math.hypot(ex,ez);
   if(el>.25){want=Math.min(1,el/1.2);f.vx=lerp(f.vx,ex/el*K.spd*want,1-Math.exp(-dt*8));f.vz=lerp(f.vz,ez/el*K.spd*want,1-Math.exp(-dt*8))}else{f.vx*=.8;f.vz*=.8}
   if(d>K.reach+2.5)f.yaw+=angDiff(Math.atan2(f.vx,f.vz),f.yaw)*(1-Math.exp(-dt*8));else turn(9);
   if(d<K.reach&&f.cd<=0&&busy<2&&!H.dead&&S.phase==='fight'){f.st='wind';f.t=K.wind;f.cutK=1+((Math.random()*3)|0);s.windK=f.cutK;f.combo=K.boss?1+((Math.random()*2)|0):0;f.vx*=.3;f.vz*=.3;sfx('warn')}}}
 if(f.st!=='chase'&&f.st!=='enter'&&f.st!=='strike'&&f.st!=='dead'){f.vx=lerp(f.vx,0,1-Math.exp(-dt*9));f.vz=lerp(f.vz,0,1-Math.exp(-dt*9))}
 if(f.st==='enter')f.st='chase';
 const v=Math.hypot(f.vx,f.vz);if(f.st==='chase'){s.speed=lerp(s.speed,clamp(v/K.spd,0,1),1-Math.exp(-dt*9));s.ph+=dt*(3.5+v*1.5)}else if(f.st!=='dead')s.speed=lerp(s.speed,0,.2);
 {const e=.16+f.flash*9;f.mat.emissive.setRGB(e,e,e*.95)}const glow=f.st==='wind'?s.wind:f.st==='strike'?1:0;f.ch.bladeMat.emissive.setRGB(.11+glow*1.1,.14-glow*.1,.19-glow*.15);f.ring.material.opacity=f.st==='wind'?.2+s.wind*.5:0}
function step(dt){S.time+=dt;if(!S.ended)S.clock+=dt;keyMove();
 if(S.phase==='intro'){S.pt-=dt;if(S.pt<=0)nextWave()}
 if(S.phase==='fight'){const alive=foes.filter(f=>!f.dead).length,cap=S.vi>=3?5:4;if(S.queue.length&&alive<cap){S.spawnT=(S.spawnT||0)-dt;if(S.spawnT<=0){spawnFoe();S.spawnT=.7}}
  if(!S.queue.length&&!alive){const V=VILLAGES[S.vi];S.wave++;if(S.wave>=V.waves.length){S.phase='clear';S.gateOpen=true;gateBars.visible=false;$('arrow').style.display='block';banner('The village is quiet',S.vi<VILLAGES.length-1?'Walk through the gate':'The hunt is over',2.6);sfx('clear');sfx('gate');if(S.vi===VILLAGES.length-1){S.ended=true;setTimeout(()=>finish(true),2600)}}else{S.phase='lull';S.pt=1.7;banner('Wave cleared','',1.2)}hud()}}
 if(S.phase==='lull'){S.pt-=dt;if(S.pt<=0)nextWave()}
 stepHero(dt);let busy=0;for(const f of foes)if(f.st==='wind'||f.st==='strike')busy++;for(const f of foes)stepFoe(f,dt,busy);
 /* everyone moves; nobody stands inside anybody else; nobody leaves the clearing except through the open gate */
 const all=[hero,...foes];for(const a of all){a.x+=a.vx*dt;a.z+=a.vz*dt}
 for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){const a=all[i],b=all[j];if(a.dead||b.dead||(a===hero&&H.dash>0))continue;const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz),min=.62*((a.K?a.K.scale:1)+(b.K?b.K.scale:1));if(d<min&&d>.001){const p=(min-d)/2,wa=a===hero?.35:.5;a.x-=dx/d*p*wa*2;a.z-=dz/d*p*wa*2;b.x+=dx/d*p*(1-wa)*2;b.z+=dz/d*p*(1-wa)*2}}
 const inGate=S.gateOpen&&Math.abs(hero.x)<1.6&&hero.z>RAD-1.2;if(!inGate){const r=Math.hypot(hero.x,hero.z);if(r>RAD-.4){hero.x*=(RAD-.4)/r;hero.z*=(RAD-.4)/r}}else hero.x=clamp(hero.x,-1.5,1.5);
 for(const f of foes){const r=Math.hypot(f.x,f.z),lim=f.st==='dead'?RAD+2:RAD-.2;if(r>lim&&f.entered){f.x*=lim/r;f.z*=lim/r}if(r<RAD-.6)f.entered=1}
 if(S.gateOpen&&!S.leaving&&hero.z>GATE_Z-.2&&S.vi<VILLAGES.length-1){S.leaving=1;$('fade').classList.add('on');SV.best=Math.max(SV.best,S.vi+1);save();setTimeout(()=>startVillage(S.vi+1,false),650)}
 for(const c of cakes)if(c.visible){c.userData.t+=dt;c.position.y=.45+Math.sin(c.userData.t*3)*.1;c.rotation.y+=dt*2;if(Math.hypot(c.position.x-hero.x,c.position.z-hero.z)<1&&!H.dead&&H.hp<H.max){c.visible=false;H.hp=Math.min(H.max,H.hp+20);sfx('heal');sparks(hero.x,1.3,hero.z,14,0x9fffb0,4);hud()}}
 foes=foes.filter(f=>{if(f.gone){f.gone=0;f.entered=0;foeFree(f);return false}return true});S.shake=Math.max(0,S.shake-dt)}

/* ---------- drawing ---------- */
const camPos=new T.Vector3(0,9.5,-12),look=new T.Vector3();
function place(f,dt){const r=f.ch.root;r.position.x=f.x;r.position.z=f.z;r.rotation.y+=angDiff(f.yaw,r.rotation.y)*(1-Math.exp(-dt*22));f.ch.update(dt,S.time);f.sh.position.set(f.x,.035,f.z);
 const cutting=!!f.ch.st.act&&f.ch.st.u>.3&&f.ch.st.u<.7;f.trail.mesh.visible=true;f.trail.push(f.ch,cutting)}
function frame(dt,sim){if(hero){place(hero,sim);{const fl=H.inv>0&&!H.dead&&H.dash<=0?.5+.5*Math.sin(S.time*40):0;hero.mat.emissive.setRGB(.55+fl*.9,.55+fl*.2,.6+fl*.2)}hero.ch.bladeMat.emissive.setRGB(.11+hero.ch.st.guard*.1,.14+hero.ch.st.guard*.2,.19+hero.ch.st.guard*.5);
  for(const f of foes){place(f,sim);f.ring.position.set(f.x,.05,f.z);f.bar.position.set(f.x,f.ch.height*f.K.scale+.35,f.z);f.bar.quaternion.copy(cam.quaternion);f.bar.visible=!f.dead&&f.hp<f.max;f.fg.scale.x=1.16*clamp(f.hp/f.max,0,1)}
  const back=PORT?12:8.6,up=PORT?11:6.9,tx=clamp(hero.x*.86,-RAD,RAD),tz=hero.z;camPos.x+=(tx-camPos.x)*(1-Math.exp(-dt*4));camPos.z+=(tz-back-camPos.z)*(1-Math.exp(-dt*4));camPos.y=up;cam.position.copy(camPos);
  if(S.shake>0){const k=Math.min(1,S.shake*6)*.22;cam.position.x+=Math.sin(S.time*83)*k;cam.position.y+=Math.cos(S.time*97)*k}look.set(camPos.x,1.1,camPos.z+back+1.6);cam.lookAt(look)}
 else{/* the menu: a slow turn round an empty village */const a=performance.now()*.00007;cam.position.set(Math.sin(a)*17,7,Math.cos(a)*17);cam.lookAt(0,1.5,0)}
 /* sparks and drifting things */
 if(sim>0){for(let i=0;i<SP.n;i++)if(SP.life[i]>0){SP.life[i]-=sim;SP.v[i*3+1]-=14*sim;SP.p[i*3]+=SP.v[i*3]*sim;SP.p[i*3+1]+=SP.v[i*3+1]*sim;SP.p[i*3+2]+=SP.v[i*3+2]*sim;if(SP.life[i]<=0||SP.p[i*3+1]<0)SP.p[i*3+1]=-999,SP.life[i]=0}SP.mesh.geometry.attributes.position.needsUpdate=true;SP.mesh.geometry.attributes.color.needsUpdate=true}
 if(motes){const p=motes.geometry.attributes.position.array,k=motes.userData.kind,n=motes.userData.n,cx=hero?hero.x:0,cz=hero?hero.z:0,t=performance.now()*.001;for(let i=0;i<n;i++){const j=i*3;
   if(k==='fly'){p[j]+=Math.sin(t*.7+i)*dt*.5;p[j+1]=1+((i*37)%50)/14+Math.sin(t+i)*.3;p[j+2]+=Math.cos(t*.6+i*2)*dt*.5}else if(k==='ember'){p[j+1]+=dt*(.8+(i%5)*.25);p[j]+=Math.sin(t+i)*dt*.3;if(p[j+1]>11)p[j+1]=0}
   else{p[j+1]-=dt*(k==='snow'?1.5+(i%4)*.35:.7+(i%3)*.3);p[j]+=dt*(k==='snow'?.5:1.1)+Math.sin(t*1.3+i)*dt*.5;if(p[j+1]<0)p[j+1]=11}
   if(p[j]-cx>22)p[j]-=44;else if(p[j]-cx<-22)p[j]+=44;if(p[j+2]-cz>22)p[j+2]-=44;else if(p[j+2]-cz<-22)p[j+2]+=44}motes.geometry.attributes.position.needsUpdate=true}
 R.render(scene,cam)}

/* ---------- screens ---------- */
const screens=['menu','how','over','pause'];let screenOn='menu';
function show(id){screenOn=id;for(const s of screens)$(s).classList.toggle('on',s===id);document.body.classList.toggle('playing',!id&&S.on);if(id==='menu')menu()}
function menu(){const c=SV.village>0&&SV.village<VILLAGES.length;$('bCont').style.display=c?'':'none';if(c)$('bCont').textContent='Continue: '+VILLAGES[SV.village].name;$('best').textContent=SV.won?'You have ended the hunt.':SV.best?'Furthest reached: '+VILLAGES[Math.min(SV.best,VILLAGES.length-1)].name:'';$('snd').textContent=$('snd2').textContent='Sound: '+(SV.sound?'on':'off')}
function pause(on){if(!S.on||S.ended)return;S.paused=on;show(on?'pause':null);if(on)menu.call?0:0;$('snd2').textContent='Sound: '+(SV.sound?'on':'off')}
function quit(){S.on=false;S.paused=false;for(const f of foes)foeFree(f);foes=[];hero.ch.root.visible=hero.sh.visible=hero.trail.mesh.visible=false;heroHidden=true;show('menu')}
let heroHidden=false;
function begin(i,fresh){if(heroHidden){hero.ch.root.visible=hero.sh.visible=true;heroHidden=false}startVillage(i,fresh)}
function finish(won){S.on=true;const t=Math.floor(S.clock);$('oTag').textContent=won?'The hunt is over':'Cut down in '+VILLAGES[S.vi].name;$('oHead').textContent=won?'No one is left to collect':'The road ends here';
 $('oLine').textContent=won?'Five villages lie quiet behind you. The price on your head goes unclaimed.':'Guard the red blades, dash clear of the big ones, and strike while they recover.';$('oFoes').textContent=S.kills;$('oVil').textContent=won?VILLAGES.length:S.vi;$('oTime').textContent=Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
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
