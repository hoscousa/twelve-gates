/* Tactical Bearings: everything you see. The rules (fight.js) say where the bears are and what they are doing;
   this draws the arena, poses the bears, moves the camera and throws the sparks. */
import * as T from './three.module.min.js';
import {plushFighter,plushSet,plushDur,plushAim,plushTip,plushBone,plushSpawn,plushPlay,plushLift,plushFloor,plushProbes,plushSpot,plushMuzzle} from './plush.js?v=13';
import PROBES from './probes.js?v=9';
import {BEARS,MOVES,RAD,frames,FPS,EXT,NEAR,THROWS} from './fight.js?v=12';
/* How each bear's over-the-shoulder throw looks. c, a, b: the thrower's clip and the stretch of it played from the grab to the let-go;
   peak: how high the thrown bear passes over him; flips: how many times he turns over on the way; lean: how far the thrower arches back;
   twist: how far he turns his shoulders; fx: what goes off as he lets go. */
const TST={
 chainsaw:{c:'smash',a:1.05,b:.3,peak:2.5,flips:1,lean:.3,twist:.25,fx:'spark'},
 hammer:{c:'smash',a:1.05,b:.22,peak:3.1,flips:1,lean:.42,twist:0,fx:'dust'},
 buzzsaw:{c:'slam',a:.76,b:.25,peak:2.1,flips:2,lean:.2,twist:.9,fx:'spark'},
 harpoon:{c:'smash',a:1.05,b:.3,peak:2.4,flips:1,lean:.25,twist:.55,fx:'blue'},
 rocket:{c:'upper',a:.08,b:.52,peak:3.0,flips:1,lean:.5,twist:0,fx:'fire'},
 flamethrower:{c:'slam',a:.76,b:.25,peak:2.5,flips:1,lean:.32,twist:.3,fx:'fire'},
 shotgun:{c:'upper',a:.08,b:.52,peak:2.2,flips:1,lean:.45,twist:-.3,fx:'spark'},
 cannon:{c:'smash',a:1.05,b:.22,peak:3.3,flips:1,lean:.35,twist:0,fx:'smoke'},
 piledriver:{c:'upper',a:.08,b:.55,peak:2.3,flips:1,lean:.8,twist:0,fx:'dust'},
 flail:{c:'slam',a:.76,b:.22,peak:2.7,flips:2,lean:.25,twist:1.05,fx:'spark'}};
const _q=new T.Quaternion();
const SMALL=typeof matchMedia!=='undefined'&&matchMedia('(pointer:coarse)').matches;
/* each fight movement: how long the clip is, and the moment in it that the blow lands */
const CLIP={jab:[.75,.33],straight:[.95,.30],upper:[.65,.32],elbow:[1,.27],kick:[.95,.47],hikick:[1.4,.52],round:[1.7,.8],sweep:[1,.37],knee:[1.2,.43],shove:[1.4,.57],slash:[1.05,.35],smash:[1.33,1.07],thrust:[1.5,.53],slam:[1.8,.78],idle:[1,.5]};
/* the arenas. base says which of the first three it borrows its bones from; anything else named here replaces that arena's own value */
export const ARENAS=[{id:'scrapyard',name:'The Scrapyard',sub:'Dusk, and nobody to stop it',base:0},{id:'works',name:'The Stuffing Works',sub:'Night shift on the factory floor',base:1},{id:'roof',name:'Tower Roof',sub:'Storm coming in',base:2},
 {id:'camp',name:"The Henchmen's Camp",sub:'Firelight, and a crowd that wants you to lose',base:0,junk:0,floor:['#6b6a58','#3f4034','#7a5a3a'],sky:[[0,'#04060f'],[.5,'#0c1630'],[.68,'#1d2f4a'],[.74,'#0f1a1c'],[1,'#080c0c']],rimC:0x3a3226,gnd:0x1a2016,fog:[0x0f1a1e,24,90],post:0x6b4a32,hemi:[0x8fa8ff,0x1a140c,.55],key:[0xa8c0ff,1.5,-7,13,5],rimL:[0xff8a3a,1.6,6],motes:[1,.1,.7]},
 {id:'yard',name:'The Rail Yard',sub:'First light between the freight lines',base:0,floor:['#8a8f93','#62676c','#8d6a45'],sky:[[0,'#3f78c2'],[.45,'#8fc0ee'],[.66,'#f4e2c0'],[.72,'#f7c98a'],[.75,'#6a665e'],[1,'#3a3833']],rimC:0x55504a,gnd:0x5a5348,fog:[0xcfd8e2,34,170],post:0x7a4a2c,hemi:[0xdfeeff,0x6a5a48,1.15],key:[0xfff0d8,3.1,8,15,7],rimL:[0xa8d0ff,.9,-8],motes:[0,.06,.25]},
 {id:'playroom',name:'The Playroom',sub:'An hour past bedtime',base:1,junk:0,floor:['#9a6a3e','#6e4526','#b98a52'],sky:[[0,'#1a1410'],[.6,'#3a2a1c'],[1,'#1a1410']],rimC:0x5a3a22,gnd:0x3a2616,fog:[0x2a1c14,26,80],post:0xb23a26,hemi:[0xffe2b8,0x3a2416,.85],key:[0xffd9a8,2.2,5,14,7],rimL:[0x9fb8ff,.7,-8],motes:[0,.07,.3]}];
/* paint jobs and impact effects: looks only */
export const PAINTS={rust:{n:'Rust Red',c:[1.2,.5,.4]},toxic:{n:'Toxic Green',c:[.55,1.15,.5]},midnight:{n:'Midnight Blue',c:[.42,.6,1.3]},hazard:{n:'Hazard Yellow',c:[1.35,1.1,.28]},chrome:{n:'Chrome',c:[.86,.88,.93],metal:1,rough:.2,flat:1},gold:{n:'Gold Plate',c:[1.55,1.12,.34],metal:.9,rough:.3},bubblegum:{n:'Bubblegum',c:[1.55,.55,1.2]},ghost:{n:'Ghost',c:[.78,.93,1.1],emi:0x4f9fe0,ei:.5,flat:1,rough:.55,metal:.1}};
export const FXS={volt:{n:'Volt',c:0x1f7cff},acid:{n:'Acid',c:0x3dff12},plasma:{n:'Plasma',c:0xb030ff},frost:{n:'Frost',c:0x8fe4ff}};
for(const k in PAINTS)PAINTS[k].id=k;for(const k in FXS)FXS[k].id=k;
let R,scene,cam,env,arena=null,theme=0,FV=[],fx=[],rings=[],shotV=new Map(),shake=0,camP=new T.Vector3(0,2,9),camT=new T.Vector3(0,1,0),clock=0,flashL=null,lamps=[],clouds=[],rain=null,motes=null,orbit=0,fires=[],bigHead=false,crowd=[],showL=null,snapNow=false,fluff=[],fluffTex=null,seamGeo=null,seamMat=null,seamFluff=null,said=[];
const V3=()=>new T.Vector3(),_a=V3(),_b=V3(),_c=V3(),_d=V3();
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function rng(s){return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
/* ---------- pictures painted in code ---------- */
function floorPic(S,th,pal){const c=canvas(S,S),g=c.getContext('2d'),b=canvas(S,S),h=b.getContext('2d'),r=rng(11+th),P=pal||[['#6f7377','#4b4f54','#8d6a45'],['#5d6f70','#3f5052','#7b6a3f'],['#4a4f63','#2f3346','#6a5a7a']][th];
 const gr=g.createRadialGradient(S/2,S/2,S*.05,S/2,S/2,S*.52);gr.addColorStop(0,P[0]);gr.addColorStop(1,P[1]);g.fillStyle=gr;g.fillRect(0,0,S,S);h.fillStyle='#808080';h.fillRect(0,0,S,S);
 const n=10,u=S/n;for(let i=0;i<n;i++)for(let j=0;j<n;j++){const v=(r()-.5)*26;g.fillStyle=`rgba(${v>0?255:0},${v>0?255:0},${v>0?255:0},${Math.abs(v)/255})`;g.fillRect(i*u,j*u,u,u)}
 for(let k=0;k<70;k++){const x=r()*S,y=r()*S,q=u*(.3+r()*1.1),rg=g.createRadialGradient(x,y,0,x,y,q);rg.addColorStop(0,P[2]+'aa');rg.addColorStop(1,P[2]+'00');g.fillStyle=rg;g.fillRect(x-q,y-q,q*2,q*2)}
 g.strokeStyle='rgba(0,0,0,.55)';g.lineWidth=S/340;h.strokeStyle='#202020';h.lineWidth=S/300;for(let i=0;i<=n;i++){for(const q of[g,h]){q.beginPath();q.moveTo(i*u,0);q.lineTo(i*u,S);q.moveTo(0,i*u);q.lineTo(S,i*u);q.stroke()}}
 for(let i=0;i<=n;i++)for(let j=0;j<=n;j++)for(const [dx,dy] of[[.1,.1],[-.1,.1],[.1,-.1],[-.1,-.1]]){const x=i*u+dx*u,y=j*u+dy*u,q=S/260;g.fillStyle='rgba(20,20,22,.7)';g.beginPath();g.arc(x+1,y+1,q,0,7);g.fill();g.fillStyle='rgba(210,214,220,.75)';g.beginPath();g.arc(x,y,q*.8,0,7);g.fill();h.fillStyle='#e8e8e8';h.beginPath();h.arc(x,y,q,0,7);h.fill()}
 g.strokeStyle='rgba(255,255,255,.10)';g.lineWidth=1;for(let k=0;k<260;k++){const x=r()*S,y=r()*S,a=r()*7,l=u*(.1+r()*.5);g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}
 /* the warning ring at the edge, and the mark in the middle */
 const c0=S/2,r0=S*.5*(RAD-.9)/(RAD+.3),r1=S*.5*(RAD-.25)/(RAD+.3),seg=72;for(let k=0;k<seg;k++){g.fillStyle=k%2?'#151515':'#f2b90f';g.beginPath();g.arc(c0,c0,r1,k/seg*6.2832,(k+1)/seg*6.2832);g.arc(c0,c0,r0,(k+1)/seg*6.2832+.05,k/seg*6.2832+.05,true);g.closePath();g.fill()}
 g.strokeStyle='rgba(0,0,0,.6)';g.lineWidth=S/200;g.beginPath();g.arc(c0,c0,r0,0,7);g.stroke();g.beginPath();g.arc(c0,c0,r1,0,7);g.stroke();
 g.strokeStyle='rgba(242,185,15,.8)';g.lineWidth=S/120;g.beginPath();g.arc(c0,c0,S*.085,0,7);g.stroke();g.lineWidth=S/260;g.beginPath();g.arc(c0,c0,S*.2,0,7);g.stroke();
 g.fillStyle='rgba(242,185,15,.85)';g.beginPath();g.ellipse(c0,c0+S*.012,S*.03,S*.026,0,0,7);g.fill();for(let k=-1.5;k<=1.5;k++){g.beginPath();g.ellipse(c0+k*S*.019,c0-S*.03-(1.5-Math.abs(k))*S*.006,S*.0085,S*.011,k*.2,0,7);g.fill()}
 for(let k=0;k<4;k++){const a=k*1.5708;g.fillRect(c0+Math.cos(a)*S*.1-S*.004,c0+Math.sin(a)*S*.1-S*.004,S*.008+Math.abs(Math.cos(a))*S*.05,S*.008+Math.abs(Math.sin(a))*S*.05)}
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;const bt=new T.CanvasTexture(b);return [tex,bt]}
function skyPic(th,stops){const c=canvas(16,512),g=c.getContext('2d'),S=stops||[[[0,'#17122b'],[.45,'#4a2848'],[.62,'#c2563a'],[.7,'#ffa24a'],[.74,'#3a2630'],[1,'#1c1418']],[[0,'#06100f'],[.5,'#0e2a28'],[.72,'#1f4a44'],[1,'#0a1413']],[[0,'#03040b'],[.45,'#0c1230'],[.68,'#27305e'],[.74,'#111428'],[1,'#07080f']]][th],gr=g.createLinearGradient(0,0,0,512);
 for(const [p,col] of S)gr.addColorStop(p,col);g.fillStyle=gr;g.fillRect(0,0,16,512);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
function dot(col,soft){const c=canvas(64,64),g=c.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,col);gr.addColorStop(soft||.35,col);gr.addColorStop(1,col.slice(0,7)+'00');g.fillStyle=gr;g.fillRect(0,0,64,64);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
function puffPic(){const c=canvas(96,96),g=c.getContext('2d'),r=rng(5);for(let k=0;k<9;k++){const x=48+(r()-.5)*40,y=48+(r()-.5)*40,q=14+r()*16,gr=g.createRadialGradient(x,y,0,x,y,q);gr.addColorStop(0,'rgba(255,252,244,.95)');gr.addColorStop(.6,'rgba(240,232,214,.7)');gr.addColorStop(1,'rgba(230,220,200,0)');g.fillStyle=gr;g.fillRect(0,0,96,96)}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
function sheetPic(col,paper){const c=canvas(128,128),g=c.getContext('2d');for(let x=0;x<128;x+=16){const gr=g.createLinearGradient(x,0,x+16,0);gr.addColorStop(0,paper||'#2a2622');gr.addColorStop(.5,col);gr.addColorStop(1,paper||'#2a2622');g.fillStyle=gr;g.fillRect(x,0,16,128)}const r=rng(3);for(let k=0;k<(paper?0:30);k++){g.fillStyle=`rgba(120,60,20,${r()*.35})`;g.fillRect(r()*128,r()*128,r()*30,r()*50)}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;return t}
let TX=null;const CUT=new T.Plane(new T.Vector3(0,0,-1),1e4),cut=m=>{m.clippingPlanes=[CUT];return m};
/* ---------- the Meshy set pieces ---------- */
const pcache=new Map(),PM={'giant-stuffing-machine':[.55,.45],'bear-stuffing-machine':[.6,.35],'factory-shelving-rack':[.7,.3],'bear-cage':[.6,.4],'street-lamp':[.55,.5],'universal-conveyor-belt':[.65,.3],'factory-chimney':[.85,.05]};
function prop(id){let p=pcache.get(id);if(!p){p=import('./props/'+id+'.js').then(m=>{const s=atob(m.default),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);const buf=u.buffer,dv=new DataView(buf),hl=dv.getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,hl))),nv=h.v;let o=4+hl;
   const q=new Uint16Array(buf.slice(o,o+nv*6));o+=nv*6;const uv=new Uint16Array(buf.slice(o,o+nv*4));o+=nv*4;const nor=new Int8Array(buf.slice(o,o+nv*3));o+=nv*3+(4-(nv*3)%4)%4;
   const idx=h.i===2?new Uint16Array(buf.slice(o,o+h.t*6)):new Uint32Array(buf.slice(o,o+h.t*12)),e=[0,1,2].map(k=>h.max[k]-h.min[k]),P=new Float32Array(nv*3);
   for(let i=0;i<nv;i++){P[i*3]=(q[i*3]/65535-.5)*e[0];P[i*3+1]=q[i*3+1]/65535*e[1];P[i*3+2]=(q[i*3+2]/65535-.5)*e[2]}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(nor,3,true));g.setAttribute('uv',new T.BufferAttribute(uv,2,true));g.setIndex(new T.BufferAttribute(idx,1));
   const pm=PM[id]||[.85,0],mat=cut(new T.MeshStandardMaterial({roughness:pm[0],metalness:pm[1]})),tl=new T.TextureLoader();
   return new Promise(ok=>{tl.load('props/'+id+'-hd.webp',t=>{t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;mat.map=t;mat.needsUpdate=true;ok({geo:g,mat,size:e})},undefined,()=>ok({geo:g,mat,size:e}));
    if(!SMALL)tl.load('props/'+id+'-n.webp',t=>{t.flipY=false;mat.normalMap=t;mat.normalScale=new T.Vector2(1,-1);mat.needsUpdate=true},undefined,()=>{})})});pcache.set(id,p)}return p}
/* stand a set piece in the arena: how tall, at what angle round the ring (0 is straight behind the fighters), how far out, how high */
function place(G,id,h,deg,rad,y,o){o=o||{};const a=deg*Math.PI/180,x=Math.sin(a)*rad,z=-Math.cos(a)*rad,my=arena;prop(id).then(m=>{if(arena!==my)return;const ms=new T.Mesh(m.geo,m.mat),s=h/m.size[1];ms.userData.keep=true;ms.scale.setScalar(s);ms.position.set(x,y||0,z);ms.rotation.y=Math.atan2(-x,-z)+(o.ry||0);if(o.rz)ms.rotation.z=o.rz;ms.castShadow=!o.far;ms.receiveShadow=!o.far;if(o.bob){ms.userData.bob=y;clouds.push(ms)}G.add(ms)}).catch(()=>{})}
/* ---------- build an arena ---------- */
export function setArena(id){const A=ARENAS[id]||ARENAS[0],th=A.base,X=(k,arr)=>A[k]!==undefined?A[k]:arr[th];theme=id;fires=[];crowd=[];if(arena){scene.remove(arena);arena.traverse(o=>{if(o.isMesh&&!o.userData.keep){o.geometry.dispose();const m=o.material;if(m){for(const k of['map','bumpMap'])if(m[k]&&!m[k].userData.keep)m[k].dispose();m.dispose()}}})}lamps=[];clouds=[];rain=null;motes=null;flashL=null;
 const G=arena=new T.Group();scene.add(G);if(!TX)TX={white:dot('#ffffff',.2),spark:dot('#fff6c8'),fire:dot('#ffb43a',.2),blue:dot('#bfe6ff'),red:dot('#ff5a3a',.2),dust:dot('#b49a7a',.15),smoke:dot('#5a5a5a',.15),puff:puffPic(),sheet:sheetPic('#8a7a66')};for(const k in TX)TX[k].userData.keep=true;
 const S=SMALL?1024:2048,[ft,bt]=floorPic(S,th,A.floor),fm=new T.MeshStandardMaterial({map:ft,bumpMap:bt,bumpScale:SMALL?.6:1.2,roughness:th===2?.42:.62,metalness:th===2?.5:.6,envMapIntensity:.9});
 const fl=new T.Mesh(new T.CircleGeometry(RAD+.3,72),fm);fl.rotation.x=-Math.PI/2;fl.receiveShadow=true;G.add(fl);
 const rim=new T.Mesh(new T.CylinderGeometry(RAD+.3,RAD+.5,.5,72,1,true),new T.MeshStandardMaterial({color:X('rimC',[0x3a3632,0x2c3a3a,0x2a2c3c]),roughness:.8,metalness:.4}));rim.position.y=-.25;G.add(rim);
 const gnd=new T.Mesh(new T.CircleGeometry(90,48),new T.MeshStandardMaterial({color:X('gnd',[0x2a2220,0x16201f,0x0c0e18]),roughness:1}));gnd.rotation.x=-Math.PI/2;gnd.position.y=th===2?-9:-.5;gnd.receiveShadow=true;G.add(gnd);
 const sky=new T.Mesh(new T.SphereGeometry(180,24,16),new T.MeshBasicMaterial({map:skyPic(th,A.sky),side:T.BackSide,fog:false}));G.add(sky);
 {const f=X('fog',[[0x3a2630,26,120],[0x10201f,22,70],[0x0d1024,30,140]]);scene.fog=new T.Fog(f[0],f[1],f[2])}
 /* posts and two ropes of chain round the ring */
 const pm=cut(new T.MeshStandardMaterial({color:X('post',[0x6b4a32,0x55605e,0x4a4c5e]),roughness:.6,metalness:.7})),pg=new T.CylinderGeometry(.08,.1,1.3,8),cap=new T.SphereGeometry(.13,10,8),NP=24,posts=new T.InstancedMesh(pg,pm,NP),caps=new T.InstancedMesh(cap,cut(new T.MeshStandardMaterial({color:0xf2b90f,roughness:.5,metalness:.3})),NP),M=new T.Matrix4();
 for(let k=0;k<NP;k++){const a=k/NP*6.2832,x=Math.sin(a)*(RAD+.12),z=Math.cos(a)*(RAD+.12);M.makeTranslation(x,.65,z);posts.setMatrixAt(k,M);M.makeTranslation(x,1.32,z);caps.setMatrixAt(k,M)}posts.castShadow=caps.castShadow=true;G.add(posts,caps);
 for(const y of[.55,1.05]){const t=new T.Mesh(new T.TorusGeometry(RAD+.12,.035,6,120),cut(new T.MeshStandardMaterial({color:0x2a2a2c,roughness:.45,metalness:.9})));t.rotation.x=Math.PI/2;t.position.y=y;G.add(t)}
 /* junk beyond the ring: heaps of boxes that rise toward the horizon, drums and sheets of tin close by */
 const r=rng(40+th*9),pal=[[0x7a4a2c,0x5a5048,0x8a6a3a,0x444a50,0x6a3a2a],[0x3f5a58,0x4a4a44,0x6a6a50,0x2f4040,0x555a48],[0x2c3048,0x3a3a50,0x4a4460,0x23263a,0x50506a]][th],NB=SMALL?150:320,bx=new T.InstancedMesh(new T.BoxGeometry(1,1,1),cut(new T.MeshStandardMaterial({roughness:.9,metalness:.15,map:TX.sheet})),NB),col=new T.Color(),q=new T.Quaternion(),e=new T.Euler(),sc=V3(),ps=V3();
 for(let k=0;k<NB;k++){const a=r()*6.2832,d=(th===1?13:13.5)+r()*r()*(th===1?11:34),hgt=.5+r()*(d-11)*.36,w=.7+r()*2.2;e.set((r()-.5)*.3,r()*6.28,(r()-.5)*.3);q.setFromEuler(e);sc.set(w,hgt,.8+r()*2.4);ps.set(Math.sin(a)*d,(th===2?-9:-.5)+hgt/2,Math.cos(a)*d);M.compose(ps,q,sc);bx.setMatrixAt(k,M);col.setHex(pal[(r()*pal.length)|0]).multiplyScalar(.28+r()*.3);bx.setColorAt(k,col)}
 bx.castShadow=false;bx.receiveShadow=true;const junk=th!==2&&A.junk!==0;if(junk)G.add(bx);
 const dm=cut(new T.MeshStandardMaterial({color:0xb23a26,roughness:.55,metalness:.6})),dg=new T.CylinderGeometry(.33,.33,.95,14),ND=14,dr=new T.InstancedMesh(dg,dm,ND);for(let k=0;k<ND;k++){const a=r()*6.2832,d=RAD+1+r()*1.8;e.set(r()<.25?1.57:0,r()*6,0);q.setFromEuler(e);ps.set(Math.sin(a)*d,r()<.25?.33:.47,Math.cos(a)*d);sc.set(1,1,1);M.compose(ps,q,sc);dr.setMatrixAt(k,M);col.setHex([0xb23a26,0x2f6a7a,0xd9a514,0x4a4a4a][(r()*4)|0]);dr.setColorAt(k,col)}dr.castShadow=true;if(junk)G.add(dr);
 const sm=cut(new T.MeshStandardMaterial({map:TX.sheet,roughness:.7,metalness:.6,side:T.DoubleSide}));for(let k=0;k<(junk?9:0);k++){const a=(k+r()*.6)/9*6.2832,d=RAD+1.5+r()*.8,p=new T.Mesh(new T.PlaneGeometry(2.4,1.7),sm);p.position.set(Math.sin(a)*d,.8,Math.cos(a)*d);p.rotation.set((r()-.5)*.2,a+Math.PI,(r()-.5)*.25);p.castShadow=true;G.add(p)}
 /* light */
 const hv=X('hemi',[[0xffc9a0,0x2a1c18,.75],[0x9fd8d0,0x101a18,.6],[0x8fa0ff,0x0a0a14,.5]]),hemi=new T.HemisphereLight(hv[0],hv[1],hv[2]);G.add(hemi);
 const kv=X('key',[[0xffb070,2.6,-9,9,7],[0xe8fff4,1.7,3,16,6],[0xa8b8ff,2.0,6,14,8]]),key=new T.DirectionalLight(kv[0],kv[1]);key.position.set(kv[2],kv[3],kv[4]);key.castShadow=true;const sh=key.shadow;sh.mapSize.set(SMALL?1024:2048,SMALL?1024:2048);sh.camera.left=-11;sh.camera.right=11;sh.camera.top=11;sh.camera.bottom=-11;sh.camera.near=1;sh.camera.far=50;sh.bias=-.0004;sh.normalBias=.03;G.add(key,key.target);
 const rv=X('rimL',[[0x6a8cff,1.3,8],[0x40ffd0,.9,-8],[0xffe0a0,.9,-7]]),rimL=new T.DirectionalLight(rv[0],rv[1]);rimL.position.set(rv[2],6,-9);G.add(rimL);
 flashL=new T.PointLight(0xffffff,0,30,1.6);flashL.position.set(0,2,0);G.add(flashL);
 const mg=new T.BufferGeometry(),NM=SMALL?70:160,mp=new Float32Array(NM*3);for(let k=0;k<NM;k++){mp[k*3]=(r()-.5)*30;mp[k*3+1]=r()*9;mp[k*3+2]=(r()-.5)*30}mg.setAttribute('position',new T.BufferAttribute(mp,3));
 const mv=X('motes',[[1,.12,.8],[0,.12,.35],[0,.05,.35]]);motes=new T.Points(mg,new T.PointsMaterial({map:mv[0]?TX.fire:TX.spark,size:mv[1],transparent:true,opacity:mv[2],depthWrite:false,blending:T.AdditiveBlending}));G.add(motes);
 if(id===0){for(const d of[45,135,225,315]){place(G,'street-lamp',4.6,d,RAD+1.3,0);const a=d*Math.PI/180,l=new T.PointLight(0xffd9a0,d===45||d===315?26:14,22,1.8);l.position.set(Math.sin(a)*(RAD+.9),4.2,-Math.cos(a)*(RAD+.9));G.add(l);lamps.push(l)}
  for(const [d,ra,h] of[[20,10.6,1.4],[28,11.3,1.2],[-35,10.8,1.5],[-150,10.7,1.3],[160,11.2,1.6],[100,10.9,1.2],[-95,11.1,1.4]])place(G,'falling-crate',h,d,ra,0,{ry:d});
  place(G,'papier-mache-boulder',2.2,-12,12.2,0);place(G,'papier-mache-boulder',1.6,70,11.4,0);place(G,'bear-cage',2.8,10,12.5,0);place(G,'bear-cage',2.6,-62,12,0,{ry:.4});
  place(G,'factory-chimney',19,-28,34,-1,{far:1});place(G,'factory-chimney',15,38,40,-1,{far:1});place(G,'crooked-toy-tower',13,8,36,-1,{far:1});
  for(const d of[0,-75,75,150,-150])place(G,'far-skyline',20,d,62,-2,{far:1})}
 if(id===1){const wall=new T.Mesh(new T.CylinderGeometry(27,27,16,48,1,true),new T.MeshStandardMaterial({map:sheetPic('#55706a'),side:T.BackSide,roughness:.8,metalness:.4}));wall.material.map.repeat.set(24,3);wall.position.y=7.5;G.add(wall);
  const roof=new T.Mesh(new T.CircleGeometry(27,32),new T.MeshStandardMaterial({color:0x0c1514,roughness:1}));roof.rotation.x=Math.PI/2;roof.position.y=15.5;G.add(roof);
  place(G,'giant-stuffing-machine',10,0,17,-.5);place(G,'bear-stuffing-machine',5.4,-38,14.5,-.5);place(G,'bear-stuffing-machine',5.4,40,14.5,-.5);
  for(const d of[-78,-112,82,118,165,-165])place(G,'factory-shelving-rack',6,d,15.5,-.5);place(G,'universal-conveyor-belt',2.2,-20,12.6,-.5,{ry:1.57});place(G,'universal-conveyor-belt',2.2,22,12.6,-.5,{ry:1.57});
  for(const d of[-60,60,140,-140])place(G,'bear-cage',2.6,d,12.2,5.2,{bob:1});for(const d of[-18,18,180])place(G,'wall-panel',5,d,26,3,{far:1});
  for(const [x,z] of[[-5,-4],[5,-4],[0,5]]){const l=new T.SpotLight(0xd8fff0,85,30,.62,.5,1.4);l.position.set(x,11,z);l.target.position.set(x*.5,0,z*.5);G.add(l,l.target);const c=new T.Mesh(new T.ConeGeometry(.9,.8,16,1,true),new T.MeshStandardMaterial({color:0x20302c,emissive:0xbfffe6,emissiveIntensity:.25,side:T.DoubleSide,metalness:.7,roughness:.4}));c.position.set(x,11.2,z);G.add(c);const d=new T.Mesh(new T.CircleGeometry(.7,16),new T.MeshBasicMaterial({color:0xeafff6}));d.rotation.x=Math.PI/2;d.position.set(x,10.85,z);G.add(d)}}
 if(id===2){place(G,'tower-of-bearbal-whole',70,-14,60,-40,{far:1});place(G,'paper-moon',9,26,80,26,{far:1});for(const [d,ra,y] of[[-40,15,8],[30,17,9.5],[150,16,8.5],[-140,18,10],[85,20,9]])place(G,'lightning-cloud',3.4,d,ra,y,{bob:1,far:1});
  for(const d of[-50,-10,35,80,130,175,-135,-95])place(G,'cardboard-townhouses',9,d,24+((d*7)%9+9)%9,-9,{far:1});for(const d of[0,72,144,-144,-72])place(G,'far-skyline',22,d,66,-9,{far:1});
  const par=new T.Mesh(new T.CylinderGeometry(RAD+.75,RAD+.75,.7,72,1,true),cut(new T.MeshStandardMaterial({color:0x3a3c4e,roughness:.8,side:T.DoubleSide})));par.position.y=.05;G.add(par);
  const rg=new T.BufferGeometry(),NR=SMALL?260:600,rp=new Float32Array(NR*6);for(let k=0;k<NR;k++){const x=(r()-.5)*34,y=r()*14,z=(r()-.5)*34;rp.set([x,y,z,x+.05,y-.55,z],k*6)}rg.setAttribute('position',new T.BufferAttribute(rp,3));rain=new T.LineSegments(rg,new T.LineBasicMaterial({color:0x9fb4ff,transparent:true,opacity:.35}));G.add(rain)}
 /* a fire to fight beside: logs, a light that flickers, and flames fed every frame */
 const fire=(deg,rad,pw)=>{const a=deg*Math.PI/180,x=Math.sin(a)*rad,z=-Math.cos(a)*rad,lm=new T.MeshStandardMaterial({color:0x2a1c12,roughness:1});for(let k=0;k<4;k++){const l=new T.Mesh(new T.CylinderGeometry(.09,.11,1.1,7),lm);l.position.set(x,.25,z);l.rotation.set(1.05,k*1.57,0);G.add(l)}const l=new T.PointLight(0xff8a3a,pw,26,1.7);l.position.set(x,1.3,z);G.add(l);fires.push([x,.35,z,l,pw])};
 if(id===3){place(G,'henchmen-camp',7.5,0,16.5,-.5);place(G,'henchmen-camp',6,128,17,-.5);place(G,'henchmen-camp',6,-122,17.5,-.5);
  for(const [d,ra,h] of[[-28,13,6.5],[30,13.5,7.5],[62,15,6],[-64,14.5,7],[95,13,6.5],[-98,13.5,6],[158,14,7],[-160,15,6.5],[180,19,9],[14,22,10],[-45,23,11],[75,24,10],[-125,22,10]])place(G,'craft-tree',h,d,ra,-.5,{ry:d*.7});
  /* the crowd: henchmen who shift on their feet. Anyone standing between the camera and the fight is cut away like the fence. */
  for(const [d,cid,h] of(SMALL?[[-17,'brute',2.5],[-6,'grunt',2],[10,'sneak',2],[52,'grunt',2],[-50,'sneak',2]]:[[-17,'brute',2.5],[-6,'grunt',2],[10,'sneak',2],[21,'grunt',2.1],[52,'sneak',2],[-50,'grunt',2],[118,'brute',2.5],[-112,'sneak',2],[170,'grunt',2]])){const a=d*Math.PI/180,ra=RAD+1.5+((d*13)%7+7)%7*.08,x=Math.sin(a)*ra,z=-Math.cos(a)*ra,my=arena;
   const g=plushSpawn(cid,h,q=>{q.traverse(o=>{if(o.isMesh){o.castShadow=true;const m=o.material;if(!m.clippingPlanes||!m.clippingPlanes.length){m.clippingPlanes=[CUT];m.needsUpdate=true}}})});g.position.set(x,-.02,z);g.rotation.y=Math.atan2(-x,-z)+(((d*7)%5)-2)*.08;G.add(g);crowd.push({g,r:.8+(((d*11)%9+9)%9)*.05})}
  for(const [d,ra,h] of[[38,11,1.3],[-36,11.2,1.2],[140,11,1.4],[-142,11.3,1.2]])place(G,'falling-crate',h,d,ra,0,{ry:d});
  place(G,'paper-moon',10,-30,85,30,{far:1});for(const d of[-80,-20,45,110,170,-140])place(G,'village-rooftops',11,d,46,-3,{far:1});fire(36,12.3,60);fire(-140,12.6,45)}
 if(id===4){for(const [d,id2,ra,h] of[[-27,'train-engine_facing',14.2,4.4],[4,'passenger-train-car',14.2,4.2],[34,'open-wagon-train-car',14.2,3.6],[-58,'flatbed-train-car',14.2,3],[148,'open-wagon-train-car',15,3.6],[178,'flatbed-train-car',15,3],[-152,'passenger-train-car',15,4.2]])place(G,id2,h,d,ra,-.5);
  for(const d of[60,120,240,300])place(G,'street-lamp',4.6,d,RAD+1.3,0);for(const [d,ra,h] of[[70,11,1.4],[84,11.6,1.2],[-88,11,1.5],[-100,11.7,1.2],[112,11.2,1.3]])place(G,'falling-crate',h,d,ra,0,{ry:d});
  place(G,'factory-chimney',20,-20,38,-1,{far:1});place(G,'factory-chimney',16,24,44,-1,{far:1});place(G,'factory-chimney',17,160,42,-1,{far:1});for(const d of[0,-72,72,144,-144])place(G,'far-skyline',20,d,64,-2,{far:1});
  for(const [d,ra,y] of[[-35,30,15],[20,36,18],[100,32,16],[-120,34,17],[170,30,15]])place(G,'friendly-cloud',5,d,ra,y,{bob:1,far:1})}
 if(id===5){const wp=sheetPic('#d8b890','#b8946a');wp.repeat.set(30,3);const wall=new T.Mesh(new T.CylinderGeometry(27,27,16,48,1,true),new T.MeshStandardMaterial({map:wp,side:T.BackSide,roughness:.95}));wall.position.y=7.5;G.add(wall);
  const sk=new T.Mesh(new T.CylinderGeometry(26.9,26.9,1.2,48,1,true),new T.MeshStandardMaterial({color:0xf3ead6,side:T.BackSide,roughness:.7}));sk.position.y=.1;G.add(sk);
  const roof=new T.Mesh(new T.CircleGeometry(27,32),new T.MeshStandardMaterial({color:0x2a1e16,roughness:1}));roof.rotation.x=Math.PI/2;roof.position.y=15.5;G.add(roof);
  place(G,'toy-shelf-stage',9,0,18,-.5);place(G,'toy-chest',4.4,-34,14,-.5,{ry:.3});place(G,'childs-bed_facing',5.5,48,16.5,-.5);place(G,'tin-robot',4.6,-66,13.5,-.5);place(G,'tin-robot',3.6,122,14,-.5);
  place(G,'toy-chest',3.6,160,14.5,-.5,{ry:-.4});place(G,'toy-shelf-stage',8,-150,19,-.5);place(G,'childs-bed_facing',5,-105,17,-.5);
  for(const [d,ra,h] of[[22,12,2.2],[-18,12.4,1.8],[86,12.2,2.4],[-88,12.6,2],[142,12.3,1.9],[-128,12.2,2.2],[188,12.5,2]])place(G,k5(d)?'book-stack-platform':'cotton-reel-platform',h,d,ra,-.5,{ry:d});
  for(const [d,ra,y] of[[-25,17,7.5],[70,18,8.5],[-140,17,8]])place(G,'getaway-balloon',4.2,d,ra,y,{bob:1});
  for(const [x,z] of[[-5,-4],[5,-4],[0,5]]){const l=new T.SpotLight(0xffdfb0,70,30,.7,.6,1.4);l.position.set(x,12,z);l.target.position.set(x*.5,0,z*.5);G.add(l,l.target)}}}
const k5=d=>((Math.round(d)%2)+2)%2===0;
/* ---------- start ---------- */
export function init(cv){R=new T.WebGLRenderer({canvas:cv,antialias:!SMALL,powerPreference:'high-performance',preserveDrawingBuffer:false});R.setPixelRatio(Math.min(devicePixelRatio||1,SMALL?1.6:2));R.outputColorSpace=T.SRGBColorSpace;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.08;R.shadowMap.enabled=true;R.localClippingEnabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
 scene=new T.Scene();cam=new T.PerspectiveCamera(36,1,.1,400);
 /* something for the steel to reflect: a small room of coloured light */
 const es=new T.Scene(),bm=(c,x,y,z,s)=>{const m=new T.Mesh(new T.BoxGeometry(s,s,s),new T.MeshBasicMaterial({color:c}));m.position.set(x,y,z);es.add(m)};es.background=new T.Color(0x16161c);bm(0xffc890,-6,5,3,4);bm(0x88a8ff,6,3,-4,4);bm(0xffffff,0,8,0,3);bm(0x403020,0,-6,0,8);
 const pg=new T.PMREMGenerator(R);env=pg.fromScene(es,.05).texture;scene.environment=env;pg.dispose();
 for(let k=0;k<(SMALL?70:130);k++){const s=new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false}));s.visible=false;scene.add(s);fx.push({s,life:0})}
 for(let k=0;k<(SMALL?56:130);k++){const s=new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false}));s.visible=false;scene.add(s);fluff.push({s,life:0})}
 for(let k=0;k<6;k++){const m=new T.Mesh(new T.RingGeometry(.82,1,40),new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}));m.visible=false;scene.add(m);rings.push({m,life:0})}
 /* a lamp for the garage, so paint can be judged in any arena */
 showL=new T.DirectionalLight(0xfff2e2,0);showL.position.set(2.5,4,5);scene.add(showL,showL.target);showL.target.position.set(0,1,0);
 return {R,scene,cam}}
export function resize(w,h){R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
/* ---------- the two bears ---------- */
/* Two clips carry the whole body away from the spot the bear stands on: the fall throws him a bear's length back, and he gets up back there.
   The rules know nothing of that, so a blow meant for a falling bear landed on empty floor, and the dust of his landing rose where he was not.
   Once per bear, measure where the middle of the body is through those clips, and hold the model over his spot. */
function anchors(v){const g=v.g,ms=[],tmp=V3();g.traverse(o=>{if(o.isSkinnedMesh)ms.push(o)});if(!ms.length||!ms[0].getVertexPosition)return;const px=g.position.clone(),ry=g.rotation.y;g.position.set(0,0,0);g.rotation.y=0;
 const mid=()=>{let s=0,n=0;g.updateMatrixWorld(true);for(const m of ms){const c=m.geometry.attributes.position.count;for(let i=0;i<c;i+=9){m.getVertexPosition(i,tmp);tmp.applyMatrix4(m.matrixWorld);s+=tmp.z;n++}}return n?s/n:0},set=(c,t)=>{for(let k=0;k<3;k++)plushSet(g,c,t,1,.01)};
 v.anch={};for(const c of['down','getup']){const D=plushDur(g,c),a=[];if(!(D>0))continue;for(let k=0;k<=10;k++){set(c,D*k/10);a.push(.15-mid())}v.anch[c]={D,a}}set('idle',.5);g.position.copy(px);g.rotation.y=ry;g.updateMatrixWorld(true)}
export function setFighters(ids,ready,o){o=o||{};bigHead=!!o.big;for(const f of fluff){f.life=0;f.s.visible=false}for(const f of fx){f.life=0;f.s.visible=false}for(const q of rings){q.life=0;q.m.visible=false}for(const v of FV){scene.remove(v.g);for(const m of v.mats||[])m.dispose()}for(const [,m] of shotV)scene.remove(m.g);shotV.clear();let n=0;FV=ids.map((b,i)=>{const v={i,id:BEARS[b].id,ok:false,wt:0,it:i*1.3,ry:i?-1.57:1.57,aw:0,ad:V3().set(i?-1:1,0,0),tip:V3(),x:0,z:0,y:0,spin:0,hop:0,off:0,up:0,anch:null,glow:null,line:null,mats:[],fxc:0};{const lk=(o.looks||[])[i]||{},fxd=FXS[lk.fx];v.fxc=fxd?fxd.c:0;v.paint=PAINTS[lk.paint]||null}
  v.g=plushFighter('apoc-'+v.id,1.5,()=>{try{anchors(v)}catch(e){v.anch=null}try{plushProbes(v.g,PROBES[v.id])}catch(e){}try{seams(v)}catch(e){v.seams=[]}v.ok=true;const P=v.paint;if(P)v.g.traverse(q=>{if(q.isSkinnedMesh){const m=q.material=q.material.clone();m.color.setRGB(P.c[0],P.c[1],P.c[2]);if(P.metal!=null){m.roughnessMap=m.metalnessMap=null;m.metalness=P.metal;m.roughness=P.rough;m.envMapIntensity=P.flat?2.2:1.6}if(P.emi){m.emissive.setHex(P.emi);m.emissiveIntensity=P.ei;m.emissiveMap=m.map}if(P.flat){m.map=null;m.emissiveMap=null}m.needsUpdate=true;v.mats.push(m)}});if(++n===ids.length&&ready)ready()});scene.add(v.g);
  v.glow=new T.PointLight(0xff3a20,0,5,1.5);v.g.add(v.glow);v.glow.position.y=1.1;return v});return FV}
/* ---------- stuffing: what a plush bear is full of ----------
   Tufts fly out of every blow, float down, and lie on the floor for a while. They have a pool of their own so they never crowd out sparks and smoke. */
function fluffPic(){const c=canvas(64,64),g=c.getContext('2d'),r=rng(7);for(let k=0;k<9;k++){const x=32+(r()-.5)*26,y=32+(r()-.5)*26,rad=9+r()*9,gr=g.createRadialGradient(x,y,0,x,y,rad);gr.addColorStop(0,'rgba(255,255,255,.95)');gr.addColorStop(.55,'rgba(246,240,228,.7)');gr.addColorStop(1,'rgba(230,220,200,0)');g.fillStyle=gr;g.fillRect(0,0,64,64)}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.userData.keep=true;return t}
function tuft(x,y,z,vx,vy,vz,size){if(!fluff.length)return;if(!fluffTex)fluffTex=fluffPic();let f=null;for(const q of fluff){if(q.life<=0){f=q;break}if(!f||q.life<f.life)f=q}
 const s=f.s,m=s.material;if(m.map!==fluffTex){m.map=fluffTex;m.needsUpdate=true}const w=.82+Math.random()*.18;m.color.setRGB(w,w*.97,w*.9);m.rotation=Math.random()*6.28;m.opacity=1;s.position.set(x,y,z);s.visible=true;
 f.vx=vx;f.vy=vy;f.vz=vz;f.rs=rr()*5;f.z=size*(.7+Math.random()*.6);f.life=f.max=7+Math.random()*5;f.rest=false;f.ph=Math.random()*6.28;s.scale.set(f.z,f.z,1)}
/* n tufts out of a spot, thrown mostly along (dx,dz) */
function stuff(x,y,z,dx,dz,n,pw){if(SMALL)n=Math.ceil(n*.6);for(let k=0;k<n;k++){const sp=pw*(1+Math.random()*3.2),a=rr()*1.1,c=Math.cos(a),s=Math.sin(a);tuft(x+rr()*.12,y+rr()*.15,z+rr()*.12,(dx*c-dz*s)*sp+rr()*.7,1.2+Math.random()*3.2*pw,(dx*s+dz*c)*sp+rr()*.7,.13+Math.random()*.1)}}
function fluffStep(dt){for(const f of fluff)if(f.life>0){f.life-=dt;const s=f.s;if(f.life<=0){s.visible=false;continue}
  if(!f.rest){f.vy-=5.5*dt;const d=Math.max(0,1-2.3*dt);f.vx*=d;f.vz*=d;f.vy*=Math.max(0,1-1.1*dt);f.vx+=Math.sin(clock*6+f.ph)*.9*dt;s.position.x+=f.vx*dt;s.position.y+=f.vy*dt;s.position.z+=f.vz*dt;s.material.rotation+=f.rs*dt;
   const d2=s.position.x*s.position.x+s.position.z*s.position.z;if(s.position.y<=.06&&f.vy<0&&d2<(RAD+.6)*(RAD+.6)){f.rest=true;s.position.y=.045+Math.random()*.03;f.life=Math.min(f.life,5+Math.random()*4);s.scale.set(f.z*1.15,f.z*.8,1)}else if(s.position.y<-6)f.life=0}
  s.material.opacity=Math.min(1,f.life/1.2)}}
/* ---------- torn seams: where the stuffing shows as he takes a beating ---------- */
function seamParts(){if(seamGeo)return;const P=[],C=[],N=[],r=rng(23);
 /* a lump of stuffing: a soft, uneven ball, a little flattened, pale, shaded smooth */
 const ico=new T.IcosahedronGeometry(1,2).toNonIndexed(),ip=ico.attributes.position,bump=new Map(),lump=(x,y,z)=>{const k=Math.round(x*40)+','+Math.round(y*40)+','+Math.round(z*40);if(!bump.has(k))bump.set(k,.84+r()*.3);const q=bump.get(k);return [x*q*.92,y*q*.92,z*q*.5+.12]};
 for(let i=0;i<ip.count;i++){const x=ip.getX(i),y=ip.getY(i),z=ip.getZ(i),w=.93+r()*.07;P.push(...lump(x,y,z));N.push(x,y,z);C.push(w,w*.98,w*.93)}
 /* torn cloth standing up round it */
 for(let k=0;k<9;k++){const a=k/9*6.2832+r()*.3,w=.36+r()*.12,h=.5+r()*.7,ca=Math.cos(a),sa=Math.sin(a),d=.2+r()*.1,col=[d*1.3,d*.8,d*.5],p1=[Math.cos(a-w)*.95,Math.sin(a-w)*.95,-.1],p2=[Math.cos(a+w)*.95,Math.sin(a+w)*.95,-.1],p3=[ca*(1.45+h*.55),sa*(1.45+h*.55),.3+h*.45];
  P.push(...p1,...p2,...p3);for(let q=0;q<3;q++){N.push(ca*.6,sa*.6,.55);C.push(...col)}}
 seamGeo=new T.BufferGeometry();seamGeo.setAttribute('position',new T.Float32BufferAttribute(P,3));seamGeo.setAttribute('color',new T.Float32BufferAttribute(C,3));seamGeo.setAttribute('normal',new T.Float32BufferAttribute(N,3));seamGeo.userData.keep=true;
 seamMat=new T.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0,side:T.DoubleSide,emissive:0x2c2a27});seamMat.userData.keep=true;
 if(!fluffTex)fluffTex=fluffPic();seamFluff=new T.SpriteMaterial({map:fluffTex,transparent:true,depthWrite:false,opacity:.95});seamFluff.userData.keep=true}
/* six places a seam can go: chest and thigh first, then belly and arm, then head and back */
const SEAMS=[['Spine2',[-.35,.15,1],1,.105],['RightUpLeg',[-.45,0,1],1,.085],['Spine',[.35,-.1,1],2,.11],['RightArm',[-1,.25,.35],2,.08],['Head',[-.65,.45,.65],3,.1],['Spine1',[.25,.1,-1],3,.11]];
function seams(v){const g=v.g,px=g.position.clone(),ry=g.rotation.y;v.seams=[];seamParts();g.position.set(0,0,0);g.rotation.y=0;for(let k=0;k<3;k++)plushSet(g,'idle',.5,1,.01);
 for(const [bone,dir,lvl,size] of SEAMS){const sp=plushSpot(g,bone,dir);if(!sp)continue;const m=new T.Mesh(seamGeo,seamMat),s=size/sp.scale;m.position.copy(sp.pos).addScaledVector(sp.nrm,-s*.35);m.quaternion.setFromUnitVectors(_b.set(0,0,1),sp.nrm);m.scale.setScalar(.001);m.visible=false;m.castShadow=false;m.userData.keep=true;{const q=new T.Sprite(seamFluff);q.scale.set(1.7,1.7,1);q.position.set(0,0,.45);q.userData.keep=true;m.add(q)}sp.bone.add(m);v.seams.push({m,lvl,s,on:false,k:0})}
 g.position.copy(px);g.rotation.y=ry;g.updateMatrixWorld(true)}
/* each frame: open the seams his health has earned, and let the open ones shed */
function seamStep(v,p,dt){if(!v.seams||!v.seams.length)return;const h=p.max>1?p.hp/p.max:p.hp>0?1:0,lvl=h<=.25?3:h<=.5?2:h<=.75?1:0;
 for(const t of v.seams){const want=lvl>=t.lvl;if(want&&!t.on){t.on=true;t.k=0;t.m.visible=true;t.m.getWorldPosition(_a);stuff(_a.x,_a.y,_a.z,-p.fx,-p.fz,7,.8);said.push('rip')}else if(!want&&t.on){t.on=false;t.m.visible=false}
  if(t.on&&t.k<1){t.k=Math.min(1,t.k+dt*6);const e=1-(1-t.k)*(1-t.k);t.m.scale.setScalar(t.s*(.2+.8*e)*(1+.25*Math.sin(t.k*3.14)))}}
 if(lvl>=2&&Math.random()<dt*(lvl-1)*.9){const o=v.seams.filter(t=>t.on);if(o.length){o[(Math.random()*o.length)|0].m.getWorldPosition(_a);tuft(_a.x,_a.y,_a.z,rr()*.5,.3+Math.random()*.6,rr()*.5,.11)}}}
function spawn(tex,x,y,z,o){for(const f of fx)if(f.life<=0){const s=f.s,m=s.material;m.map=tex;m.blending=o.add?T.AdditiveBlending:T.NormalBlending;m.color.setHex(o.col||0xffffff);m.rotation=o.rot||0;m.needsUpdate=true;s.position.set(x,y,z);s.visible=true;
  f.life=f.max=o.life||.4;f.vx=o.vx||0;f.vy=o.vy||0;f.vz=o.vz||0;f.g=o.g||0;f.s0=o.s0||.3;f.s1=o.s1==null?f.s0:o.s1;f.a=o.a==null?1:o.a;f.drag=o.drag||0;return f}return null}
function ring(x,y,z,col,s1,life,flat){for(const q of rings)if(q.life<=0){q.life=q.max=life;q.s1=s1;q.m.material.color.setHex(col);q.m.position.set(x,y,z);q.flat=flat;if(flat)q.m.rotation.set(-Math.PI/2,0,0);q.m.visible=true;return}}
const rr=()=>Math.random()-.5;
function burst(x,y,z,kind,n,pw,col){for(let k=0;k<n;k++){const a=Math.random()*6.28,u=Math.random(),sp=pw*(.4+Math.random());
  if(kind==='puff')spawn(TX.puff,x,y,z,{life:.6+Math.random()*.5,vx:Math.cos(a)*sp,vy:2+u*3*pw*.5,vz:Math.sin(a)*sp,g:9,s0:.14+Math.random()*.16,s1:.3,rot:Math.random()*6,drag:2});
  else if(kind==='spark')spawn(TX.spark,x,y,z,{add:1,life:.18+Math.random()*.25,vx:Math.cos(a)*sp*2.4,vy:(u-.2)*sp*3,vz:Math.sin(a)*sp*2.4,g:12,s0:col?.13:.1,s1:.02,col});
  else if(kind==='blue')spawn(TX.blue,x,y,z,{add:1,life:.15+Math.random()*.2,vx:Math.cos(a)*sp*2,vy:(u-.3)*sp*2,vz:Math.sin(a)*sp*2,g:6,s0:.12,s1:.02});
  else if(kind==='dust')spawn(TX.dust,x,y,z,{life:.5+Math.random()*.5,vx:Math.cos(a)*sp,vy:.4+u,vz:Math.sin(a)*sp,s0:.25,s1:1.0,a:.5,drag:2.5});
  else if(kind==='fire')spawn(TX.fire,x,y,z,{add:1,life:.3+Math.random()*.4,vx:Math.cos(a)*sp,vy:1+u*3,vz:Math.sin(a)*sp,s0:.5,s1:1.3,a:.9});
  else if(kind==='smoke')spawn(TX.smoke,x,y,z,{life:.8+Math.random()*.8,vx:Math.cos(a)*sp*.5,vy:1+u*1.5,vz:Math.sin(a)*sp*.5,s0:.5,s1:1.9,a:.55,drag:1})}}
/* what happened this instant, as told by the rules */
export function events(ev,G,snd){while(said.length)snd(said.pop());for(const e of ev){const y=e.y||1;
  switch(e.k){
  case 'hit':{const fc=FV[e.by]?FV[e.by].fxc:0;burst(e.x,y,e.z,'puff',e.heavy?12:6,e.heavy?3:2);burst(e.x,y,e.z,'spark',(e.heavy?10:5)+(fc?4:0),e.heavy?3:2,fc);spawn(fc?TX.white:TX.spark,e.x,y,e.z,{add:1,life:fc?.2:.14,s0:e.heavy?1.5:.9,s1:e.heavy?2.6:1.5,col:fc,a:fc?.75:1});shake=Math.max(shake,e.heavy?.3:.12);if(e.heavy||fc)ring(e.x,y,e.z,fc||0xffe08a,e.heavy?2.2:1.3,.25,false);if(e.heavy){flashL.intensity=9;flashL.position.set(e.x,y+.5,e.z);flashL.color.setHex(fc||0xffd9a0)}
   /* and the stuffing: out of him, the way the blow was going */
   {const A=G.F[e.by],B=G.F[e.i];if(A&&B){const dx=B.x-A.x,dz=B.z-A.z,l=Math.hypot(dx,dz)||1;stuff(e.x,y,e.z,dx/l,dz/l,e.heavy?11:5,e.heavy?1.5:1)}}}snd(e.heavy?'hitH':'hit',e);break;
  case 'block':burst(e.x,y,e.z,'blue',e.heavy?9:5,2);ring(e.x,y,e.z,0x9fd8ff,e.heavy?1.5:1,.18,false);shake=Math.max(shake,e.heavy?.12:.05);snd('block',e);break;
  case 'thud':burst(e.x,.1,e.z,'dust',8,2.5);stuff(e.x,.2,e.z,rr(),rr(),4,.6);shake=Math.max(shake,.15);snd('thud');break;
  case 'wall':burst(e.x,1.1,e.z,'spark',14,3.5);burst(e.x,1,e.z,'dust',8,2);{const l=Math.hypot(e.x,e.z)||1;stuff(e.x,1.1,e.z,-e.x/l,-e.z/l,9,1.1)}shake=.4;snd('wall');break;
  case 'launch':ring(G.F[e.i].x,.1,G.F[e.i].z,0xffffff,2.4,.3,true);snd('launch');break;
  case 'swing':snd('swing',e);break;
  case 'special':snd('special',e);break;
  case 'fire':{const v=FV[e.i],p=G.F[e.i],t=plushMuzzle(v.g,_d)||v.tip;if(e.mv==='blast'){for(let k=0;k<12;k++)spawn(TX.spark,t.x,t.y,t.z,{add:1,life:.16,vx:p.fx*26+rr()*9,vy:rr()*5,vz:p.fz*26+rr()*9,s0:.16,s1:.05});spawn(TX.fire,t.x,t.y,t.z,{add:1,life:.12,s0:1.6,s1:2.6});burst(t.x,t.y,t.z,'smoke',4,1.5);shake=.35;flashL.intensity=16;flashL.position.copy(t)}else if(e.mv==='ball'||e.mv==='rocket'){spawn(TX.fire,t.x,t.y,t.z,{add:1,life:.14,s0:1.2,s1:2});burst(t.x,t.y,t.z,'smoke',5,1.5);shake=.25}snd('fire_'+e.mv);break}
  case 'shothit':case 'shotend':if(e.kind==='rocket'||e.kind==='ball'&&e.k==='shothit'){burst(e.x,e.y,e.z,'fire',e.kind==='rocket'?14:6,3);burst(e.x,e.y,e.z,'smoke',8,2);ring(e.x,e.y,e.z,0xffb060,3.4,.35,false);shake=.5;flashL.intensity=22;flashL.position.set(e.x,e.y+.5,e.z);snd('boom')}else if(e.kind==='wave'){burst(e.x,.2,e.z,'dust',8,3)}break;
  case 'grab':snd('grab');break;case 'break':burst((G.F[0].x+G.F[1].x)/2,1.2,(G.F[0].z+G.F[1].z)/2,'blue',10,3);snd('block',{heavy:1});break;
  case 'thrown':{shake=.35;const a=G.F[e.by],S=TST[FV[e.by].id]||TST.chainsaw,x=e.x!=null?e.x:G.F[e.i].x,z=e.z!=null?e.z:G.F[e.i].z,yy=e.y||1.8;burst(x,yy,z,S.fx,S.fx==='fire'?12:9,3);if(S.fx==='fire'||S.fx==='smoke')burst(x,yy,z,'smoke',5,1.5);stuff(x,yy,z,-a.fx,-a.fz,7,1.2);ring(a.x,.1,a.z,0xffffff,2,.25,true);snd('thrown')}break;case 'hooked':snd('hook');break;
  case 'rage':snd('rage');break;
  case 'ko':shake=.7;flashL.intensity=20;
   /* the knockout: he bursts. Everything after this plays slowly for a moment (the game loop slows the clock). */
   for(const f of G.F)if(e.w<0||f.i!==e.w){const o=G.F[1-f.i],dx=f.x-o.x,dz=f.z-o.z,l=Math.hypot(dx,dz)||1;stuff(f.x,f.y+1,f.z,dx/l,dz/l,SMALL?34:44,2);for(let k=0;k<10;k++)tuft(f.x+rr()*.3,f.y+1+rr()*.3,f.z+rr()*.3,rr()*4,3+Math.random()*4,rr()*4,.2);ring(f.x,f.y+1,f.z,0xffffff,3.2,.4,false);flashL.position.set(f.x,f.y+1.4,f.z);flashL.color.setHex(0xffffff)}
   snd('ko');break}}}
const loop=(t,d)=>((t%d)+d)%d;
/* choose the movement and the moment in it for one bear, from what the rules say he is doing */
function pose(v,p,o,G,dt){const g=v.g;let c='idle',t=0,fade=.12,aim=0,spin=0,lean=0,twist=0,carry=null;v.it+=dt;const D=n=>plushDur(g,n);
 const over=G.phase==='ko'&&G.pt>70,won=over&&G.rw===p.i&&p.st==='idle';
 if(won){c='win';t=loop((G.pt-70)/FPS*.33*3,D('win'));fade=.3}
 else switch(p.st){
 case 'idle':if(G.phase==='intro'&&G.pt>12&&G.pt<96){c='taunt';t=Math.min(D('taunt')-.02,(G.pt-12)/84*D('taunt'));fade=.2}
  else if(p.dir>0){c='walk';v.wt+=dt*1.35;t=loop(v.wt,D('walk'))}else if(p.dir<0){c='walk';v.wt-=dt*1.15;t=loop(v.wt,D('walk'))}else{c='idle';t=loop(v.it,D('idle'));fade=.18}break;
 case 'crouch':c='crouch';t=.05;fade=.07;break;
 case 'pj':c='jump';t=p.t/7*.1;fade=.05;break;
 case 'jump':c='jump';t=.12+Math.max(0,Math.min(1,(7.8-p.vy*FPS)/15.6))*.95;fade=.06;break;
 case 'land':c='jump';t=1.1+p.t/5*.25;fade=.05;break;
 case 'ss':c='dodge';t=Math.min(D('dodge')-.02,p.t/18*1.1);fade=.06;break;
 case 'dash':c='walk';v.wt+=dt*3.4;t=loop(v.wt,D('walk'));fade=.06;break;
 case 'bdash':c='walk';v.wt-=dt*3.2;t=loop(v.wt,D('walk'));fade=.06;break;
 case 'atk':{const m=MOVES[p.mv],[su,ae,end]=frames(p,m),ci=CLIP[m.clip]||CLIP.idle;
  if(m.aim){c='idle';t=loop(v.it,D('idle'));aim=p.t<=su?p.t/su:p.t<=ae+6?1:Math.max(0,1-(p.t-ae-6)/(end-ae-6))}
  else{c=m.clip;if(m.air)t=ci[1]*Math.min(1.15,.55+p.t/22);else if(m.tick){t=p.t<=su?ci[1]*p.t/su:p.t<=ae?ci[1]+.05*Math.sin(p.t*.9):ci[1]+(ci[0]-ci[1])*(p.t-ae)/(end-ae);if(m.all&&p.t>su&&p.t<=ae)spin=1;if(m.run)aim=p.t>su&&p.t<=ae?.85:0}
   else t=p.t<=su?ci[1]*p.t/su:ci[1]+(ci[0]-ci[1])*(p.t-su)/(end-su);fade=.07;if(p.mv==='thrust'||(m.base||p.mv)==='ram')aim=p.t>su*.5&&p.t<=ae+4?.7:0}break}
 case 'hstun':c=p.why==='h'?'hithi':p.why==='l'?'hit':'hitmid';t=Math.min(D(c)-.02,.05+p.t/FPS*1.25);fade=.05;break;
 case 'bstun':if(p.crouch){c='crouch';t=.05}else{c='block';t=Math.min(.55,.2+p.t/FPS*1.2)}fade=.05;break;
 case 'wall':c='hithi';t=Math.min(D('hithi')-.02,.1+p.t/FPS*.5);fade=.06;break;
 case 'reel':c='hitmid';t=.15+.1*Math.sin(p.t*.5);fade=.06;break;
 case 'held':c='hithi';t=.12;fade=.08;if(o.st==='throw'){const ov=FV[1-p.i],R=THROWS[ov.id],S=TST[ov.id];if(R&&S)carry={R,S,u:Math.min(1,o.t/R.rel)}}break;
 case 'throw':{const R=THROWS[v.id],S=TST[v.id];if(R&&S){const u=Math.min(1,p.t/R.rel),w=u*u*(3-2*u),r=p.t<=R.rel?w:Math.max(0,1-(p.t-R.rel)/(R.end-R.rel));c=S.c;t=S.a+(S.b-S.a)*w;fade=.07;lean=S.lean*r*r*(3-2*r);twist=S.twist*r}else{c='shove';t=.3}break}
 case 'air':if(p.air0>5){c='air';t=Math.min(D('air')*.62,.05+p.t/FPS*.9)}else{c='down';t=Math.min(D('down')*.55,.1+p.t/FPS*1.5)}fade=.08;break;
 case 'down':c='down';t=Math.min(D('down')-.02,D('down')*.55+p.t/FPS*2.2);fade=.14;break;
 case 'getup':c='getup';t=p.t/24*(D('getup')-.05);fade=.1;break}
 plushSet(g,c,t,dt,fade);if(bigHead){const hd=plushBone(g,'Head');if(hd)hd.scale.setScalar(1.8)}
 /* where he stands and which way he faces */
 /* a blow whose limb does not get far from the body is carried in by the model itself, the same distance the rules count on */
 let hop=0;if(p.st==='atk'){const m=MOVES[p.mv];if(m&&!m.aim&&!m.shot){const raw=(EXT[BEARS[p.bear].id]||{})[m.clip],h=raw!=null?Math.max(0,NEAR-raw):0;if(h){const [su,ae,end]=frames(p,m),w=p.t<=su?p.t/su:p.t<=ae?1:Math.max(0,1-(p.t-ae)/Math.max(1,end-ae));hop=h*w*w*(3-2*w)}}}v.hop+=(hop-v.hop)*(snapNow?1:.6);const fl=snapNow?1:.7;
 let off=0;{const an=v.anch&&v.anch[c];if(an){const u=Math.max(0,Math.min(1,t/an.D))*10,k=Math.min(9,u|0);off=an.a[k]+(an.a[k+1]-an.a[k])*(u-k)}}v.off+=(off-v.off)*(snapNow?1:.3);
 v.x+=(p.x-v.x)*fl;v.z+=(p.z-v.z)*fl;v.y=p.y;g.position.set(v.x+p.fx*(v.hop+v.off),v.y,v.z+p.fz*(v.hop+v.off));let ry=Math.atan2(p.fx,p.fz);if(spin){v.spin+=dt*17;ry+=v.spin}else v.spin=0;let d=ry-v.ry;while(d>Math.PI)d-=6.2832;while(d<-Math.PI)d+=6.2832;v.ry+=spin||snapNow?d:d*.35;g.rotation.set(0,v.ry+twist,0);
 /* the thrower arches back as he heaves */
 if(lean>.001)g.quaternion.premultiply(_q.setFromAxisAngle(_a.set(p.fz,0,-p.fx),-lean));
 /* the bear being thrown: carried up from in front, over the shoulder and out behind, turning over as he goes */
 if(carry){const {R,S,u}=carry,s=u*u*(1.6-.6*u),k=1-s,d1=k*k*1.05+2*k*s*.35-s*s*1.0,hh=k*k*.9+2*k*s*(S.peak*1.25)+s*s*(R.h+.9);v.tum=S.flips*6.2832*.84*s;v.tumEnd=S.flips*6.2832;v.cx=o.x+o.fx*d1;v.cz=o.z+o.fz*d1;v.cy=hh;v.x=v.cx;v.z=v.cz;v.tumOn=2}
 else if(v.tum>0&&(p.st==='air'||p.st==='wall')){v.tum+=dt*13;if(v.tum>=v.tumEnd||p.st==='wall')v.tum=0;v.cx=g.position.x;v.cy=p.y+.9;v.cz=g.position.z;v.tumOn=1}
 else{v.tum=0;v.tumOn=0}
 v.vh=v.tumOn?Math.max(0,v.cy-.9)+1.1:p.y;
 if(v.tumOn&&v.tum>0){_q.setFromAxisAngle(_a.set(p.fz,0,-p.fx),v.tum);g.quaternion.premultiply(_q);_b.set(0,.9,0).applyQuaternion(_q);g.position.set(v.cx-_b.x,v.cy-_b.y,v.cz-_b.z)}else if(v.tumOn===2)g.position.set(v.cx,v.cy-.9,v.cz);
 /* point the weapon when a move needs it pointed */
 v.aw+=(aim-v.aw)*(aim>v.aw?.35:.15);if(v.aw>.02){const dy=(o.y+1.05-1.25)/Math.max(1.2,Math.hypot(o.x-p.x,o.z-p.z));_a.set(p.fx,Math.max(-.5,Math.min(.6,dy)),p.fz).normalize();v.ad.lerp(_a,.4).normalize();g.updateMatrixWorld(true);plushAim(g,v.ad,Math.min(1,v.aw))}
 /* on the floor, not in it: lift him if any of his body is under the boards, then swing the weapon arm up if the weapon still is */
 {const lift=plushLift(g,.02);v.up+=(lift-v.up)*(snapNow?1:.5);if(v.up>.002)g.position.y=(v.tumOn?g.position.y:v.y)+v.up;const left=plushFloor(g,.03);if(left)g.position.y+=left}
 g.updateMatrixWorld(true);seamStep(v,p,dt);if(!plushTip(g,v.tip))v.tip.set(p.x+p.fx*.8,1.2,p.z+p.fz*.8);
 v.glow.intensity+=((p.rage?4+Math.sin(clock*9)*1.5:0)-v.glow.intensity)*.1;if(p.rage&&Math.random()<.25)spawn(TX.red,p.x+rr()*.6,.4+Math.random()*1.3,p.z+rr()*.6,{add:1,life:.5,vy:1.4,s0:.12,s1:.02})}
/* weapons in use: flame, the saw rush, the whirl */
function weaponFx(v,p,dt){if(p.st!=='atk')return;const m=MOVES[p.mv],mv=m.base||p.mv,[su,ae]=frames(p,m),on=p.t>su&&p.t<=ae,t=v.tip,fc=v.fxc,far=mv!==p.mv?1.25:1;
 if(mv==='flame'&&on){for(let k=0;k<3;k++){const s=(10+Math.random()*5)*far;spawn(fc?TX.white:TX.fire,t.x,t.y,t.z,{add:1,life:.28+Math.random()*.1,vx:p.fx*s+rr()*2.2,vy:rr()*1.6+.8,vz:p.fz*s+rr()*2.2,s0:.3,s1:1.5,a:fc?.5:.95,col:fc||(Math.random()<.3?0xffe9a0:0xffffff)})}if(Math.random()<.3)spawn(TX.smoke,t.x+p.fx*2.6,t.y+.4,t.z+p.fz*2.6,{life:.8,vy:1.6,s0:.5,s1:1.6,a:.4});flashL.intensity=Math.max(flashL.intensity,7);flashL.color.setHex(fc||0xff9a40);flashL.position.set(t.x+p.fx*1.4,t.y,t.z+p.fz*1.4)}
 if(mv==='rush'&&on){for(let k=0;k<2;k++)spawn(TX.spark,t.x,t.y,t.z,{add:1,life:.2,vx:rr()*6-p.fx*2,vy:1+Math.random()*4,vz:rr()*6-p.fz*2,g:14,s0:.09,s1:.02});if(p.t%4===0)burst(p.x,.1,p.z,'dust',1,1.5)}
 if(mv==='whirl'&&on&&p.t%2===0){spawn(TX.spark,t.x,t.y,t.z,{add:1,life:.22,s0:.5,s1:.1,a:.7});if(p.t%6===0)burst(p.x,.1,p.z,'dust',1,2)}
 if((mv==='ram'||mv==='slam'||mv==='wave')&&p.t===su+1){ring(p.x+p.fx*1.3,.08,p.z+p.fz*1.3,0xffe0a0,3.2,.4,true);burst(p.x+p.fx*1.3,.15,p.z+p.fz*1.3,'dust',10,3.5);shake=Math.max(shake,.4)}
 if(m.heavy&&m.w&&p.t>su-4&&p.t<=ae&&p.t%2===0)spawn(TX.spark,t.x,t.y,t.z,{add:1,life:.16,s0:.34,s1:.05,a:.5});
 /* a bought effect leaves its colour along every weapon swing */
 if(fc&&m.w&&p.t>su-6&&p.t<=ae+2)spawn(TX.white,t.x,t.y,t.z,{add:1,life:.3,s0:.42,s1:.04,a:.8,col:fc})}
/* things in flight: rocket, cannonball, sawblade, hook, shockwave */
function shotsView(G,dt){const seen=new Set();for(const s of G.shots){const key=s.o+':'+s.seq;seen.add(key);let m=shotV.get(key);
  if(!m){const g=new T.Group();let b;const st=(c,r,me)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:me});
   if(s.k==='rocket'){b=new T.Mesh(new T.CylinderGeometry(.11,.11,.7,10),st(0xb8b8b0,.4,.8));b.rotation.x=Math.PI/2;const n=new T.Mesh(new T.ConeGeometry(.11,.26,10),st(0xc22a1a,.5,.4));n.rotation.x=Math.PI/2;n.position.z=.48;g.add(n)}
   else if(s.k==='ball')b=new T.Mesh(new T.SphereGeometry(.3,16,12),st(0x26262a,.35,.9));
   else if(s.k==='blade'){b=new T.Mesh(new T.CylinderGeometry(.48,.48,.04,22),st(0xc8ccd2,.25,1));const tg=new T.Mesh(new T.TorusGeometry(.48,.05,4,22),st(0x8a4a2a,.5,.8));tg.rotation.x=Math.PI/2;b.add(tg)}
   else if(s.k==='hook'){b=new T.Mesh(new T.ConeGeometry(.12,.5,8),st(0xb0b4b8,.3,.9));b.rotation.x=Math.PI/2;const ln=new T.Line(new T.BufferGeometry().setFromPoints([V3(),V3()]),new T.LineBasicMaterial({color:0x2a2a2a}));ln.frustumCulled=false;scene.add(ln);g.userData.line=ln}
   else b=new T.Mesh(new T.TorusGeometry(.6,.12,6,20,Math.PI),new T.MeshBasicMaterial({color:0xffe0a0,transparent:true,opacity:.7,blending:T.AdditiveBlending}));
   if(b){b.castShadow=s.k!=='wave';g.add(b)}scene.add(g);m={g,b,ox:0,oy:0,oz:0,age:0};shotV.set(key,m);
   /* it leaves from the mouth of the weapon, wherever the bear is holding that just now, and settles onto its true path over the first moments of flight */
   const fv=FV[s.o];if(fv&&fv.ok&&s.k!=='wave'){const back=s.k==='rocket'?.3:s.k==='ball'?.15:0,gun=s.k==='rocket'||s.k==='ball'||s.k==='hook',mz=(gun&&plushMuzzle(fv.g,_c,s.k==='rocket'?s.seq:null))||fv.tip;m.ox=mz.x-s.dx*back-s.x;m.oy=mz.y-s.y;m.oz=mz.z-s.dz*back-s.z}}
  m.age+=dt;let ow=Math.max(0,1-m.age/.4);ow=ow*ow*(3-2*ow);const sx=s.x+m.ox*ow,sy=s.y+m.oy*ow,sz=s.z+m.oz*ow;
  m.g.position.set(sx,sy,sz);m.g.rotation.y=Math.atan2(s.dx,s.dz);
  if(s.k==='blade')m.b.rotation.y+=dt*40;if(s.k==='ball')m.b.rotation.x+=dt*9;
  if(s.k==='rocket'){spawn(TX.fire,sx-s.dx*.5,sy,sz-s.dz*.5,{add:1,life:.2,s0:.45,s1:.1});if(Math.random()<.7)spawn(TX.smoke,sx-s.dx*.6,sy,sz-s.dz*.6,{life:.9,vy:.5,s0:.25,s1:.9,a:.5})}
  if(s.k==='wave'){m.g.rotation.y+=Math.PI/2;m.b.rotation.set(0,0,0);if(s.t%2===0)burst(s.x,.12,s.z,'dust',2,2.2);spawn(TX.spark,s.x,.25,s.z,{add:1,life:.2,s0:1.2,s1:.3,a:.5,col:0xffd080})}
  if(s.k==='ball'&&s.t%2===0)spawn(TX.smoke,sx,sy,sz,{life:.5,s0:.25,s1:.6,a:.35});
  if(m.g.userData.line){const a=m.g.userData.line.geometry.attributes.position,t=FV[s.o].tip;a.setXYZ(0,t.x,t.y,t.z);a.setXYZ(1,sx,sy,sz);a.needsUpdate=true}}
 for(const [k,m] of shotV)if(!seen.has(k)){if(m.g.userData.line)scene.remove(m.g.userData.line);scene.remove(m.g);shotV.delete(k)}
 /* the harpoon's line stays on while it reels someone in */
 for(const v of FV){const p=G.F[v.i],o=G.F[1-v.i];if(o.st==='reel'&&BEARS[p.bear].sp==='hook'){if(!v.line){v.line=new T.Line(new T.BufferGeometry().setFromPoints([V3(),V3()]),new T.LineBasicMaterial({color:0x2a2a2a}));v.line.frustumCulled=false;scene.add(v.line)}const a=v.line.geometry.attributes.position;a.setXYZ(0,v.tip.x,v.tip.y,v.tip.z);a.setXYZ(1,o.x,1.1,o.z);a.needsUpdate=true;v.line.visible=true}else if(v.line)v.line.visible=false}}
/* ---------- draw one picture of the fight ---------- */
export function frame(G,dt,opt){clock+=dt;opt=opt||{};snapNow=!!opt.snap;const [p,q]=G.F;
 if(FV.length===2&&FV[0].ok&&FV[1].ok){pose(FV[0],p,q,G,dt);pose(FV[1],q,p,G,dt);weaponFx(FV[0],p,dt);weaponFx(FV[1],q,dt);shotsView(G,dt)}
 for(const f of fx)if(f.life>0){f.life-=dt;const s=f.s,k=1-f.life/f.max;if(f.life<=0){s.visible=false;continue}f.vy-=f.g*dt;if(f.drag){const d=Math.max(0,1-f.drag*dt);f.vx*=d;f.vz*=d;f.vy*=d}s.position.x+=f.vx*dt;s.position.y+=f.vy*dt;s.position.z+=f.vz*dt;if(s.position.y<.03&&f.g){s.position.y=.03;f.vy*=-.3}const z=f.s0+(f.s1-f.s0)*k;s.scale.set(z,z,1);s.material.opacity=f.a*(1-k*k)}
 for(const r of rings)if(r.life>0){r.life-=dt;const k=1-r.life/r.max;if(r.life<=0){r.m.visible=false;continue}const z=.2+r.s1*k;r.m.scale.set(z,z,z);r.m.material.opacity=.9*(1-k);if(!r.flat)r.m.lookAt(cam.position)}
 fluffStep(dt);if(flashL)flashL.intensity*=.8;if(showL)showL.intensity=opt.show?2.4:0;
 for(const c of crowd)plushPlay(c.g,'idle',dt*c.r);
 for(const f of fires){if(Math.random()<.4)spawn(TX.fire,f[0]+rr()*.35,f[1],f[2]+rr()*.35,{add:1,life:.45+Math.random()*.25,vy:2.1+Math.random(),s0:.75,s1:.12,a:.9});f[3].intensity=f[4]*(.72+Math.random()*.4)}
 if(motes){motes.rotation.y+=dt*.03;motes.position.y=Math.sin(clock*.3)*.3}
 if(rain){const a=rain.geometry.attributes.position;for(let k=0;k<a.count;k+=2){let y=a.getY(k)-dt*18;if(y<0)y+=14;a.setY(k,y);a.setY(k+1,y-.55)}a.needsUpdate=true}
 for(const c of clouds)c.position.y=c.userData.bob+Math.sin(clock*.6+c.position.x)*.25;
 if(theme===2&&flashL&&Math.random()<.004){flashL.intensity=70;flashL.color.setHex(0xbfd0ff);flashL.position.set(rr()*20,12,rr()*20)}
 /* the camera stands side-on to the two bears and backs away as they part */
 const mx=(p.x+q.x)/2,mz=(p.z+q.z)/2,sep=Math.hypot(q.x-p.x,q.z-p.z),nx=-G.cz,nz=G.cx,fov=cam.aspect<1.25?48:36,th=Math.tan(fov*Math.PI/360)*cam.aspect;if(cam.fov!==fov)cam.fov=fov;const hy=Math.max(p.y,q.y,FV[0]&&FV[0].vh||0,FV[1]&&FV[1].vh||0);let dist=Math.max(4.3,(sep/2+1.6)/th)+hy*.9,hgt=1.5+sep*.06+hy*.5,tx=mx,ty=1.05+hy*.45,tz=mz,ang=0;
 if(G.phase==='intro'){const k=1-Math.min(1,G.pt/100);ang=k*k*1.1;dist+=k*3;hgt+=k*1.2}
 if(G.phase==='ko'||G.phase==='over'){orbit+=dt*.25;const w=G.rw,f=w>=0&&G.pt>70?G.F[w]:w>=0?G.F[1-w]:null;if(f){tx+=(f.x-mx)*.7;tz+=(f.z-mz)*.7}dist*=opt.slow?.74:.8;ang=Math.sin(orbit)*.5}else orbit=0;
 if(opt.menu){orbit+=dt*.12;ang=orbit;dist=11;hgt=3;tx=0;tz=0;ty=1}
 /* the garage: one bear on show, turning slowly */
 if(opt.show){ang=0;dist=cam.aspect<1?3.7:3.3;hgt=1.2;ty=.86;if(FV.length===1&&FV[0].ok){const g=FV[0].g;plushSet(g,'idle',loop(clock,plushDur(g,'idle')),dt,.2);if(bigHead){const hd=plushBone(g,'Head');if(hd)hd.scale.setScalar(1.8)}g.position.set(0,0,0);g.rotation.y=.3+Math.sin(clock*.45)*.75;g.position.y=plushLift(g,.02);g.position.y+=plushFloor(g,.03)}}
 cam.updateProjectionMatrix();const cutAt=opt.menu?-50:dist-.5;
 const ca=Math.cos(ang),sa=Math.sin(ang),ox=nx*ca-nz*sa,oz=nz*ca+nx*sa;_a.set(tx+ox*dist,hgt,tz+oz*dist);_b.set(tx,ty,tz);const k=opt.snap?1:.12;if(opt.show){camP.lerp(_a,.25);camT.lerp(_b,.3)}else{camP.lerp(_a,k);camT.lerp(_b,k*1.3>1?1:k*1.3)}
 if(shake>.002){cam.position.set(camP.x+rr()*shake*.5,camP.y+rr()*shake*.5,camP.z+rr()*shake*.5);shake*=.86}else cam.position.copy(camP);cam.lookAt(camT);
 /* whatever stands between the camera and the fight (posts, crates, sheets of tin) is cut away, but never the floor or the bears */
 _c.set(camT.x-camP.x,0,camT.z-camP.z).normalize();_d.copy(camP).addScaledVector(_c,cutAt);CUT.setFromNormalAndCoplanarPoint(_c,_d);
 R.render(scene,cam)}
export const tips=()=>FV;
/* a still picture of one bear for the choosing screen: kind is 'face' or 'body' */
export function shot(i,kind){const v=FV[i],g=v.g;scene.fog=null;arena.traverse(o=>{if(o.isMesh||o.isPoints||o.isLine)o.visible=false});for(const w of FV)w.g.visible=w===v;scene.background=new T.Color(kind==='face'?0x2b2724:0x1b1a1c);
 plushSet(g,'idle',.6,1,.01);g.position.set(0,0,0);g.rotation.y=kind==='face'?-.25:.35;g.updateMatrixWorld(true);const h=plushBone(g,'Head').getWorldPosition(new T.Vector3());
 if(kind==='face'){cam.position.set(h.x-.3,h.y+.1,h.z+1.5);cam.lookAt(h.x+.04,h.y+.02,h.z)}else{cam.position.set(.9,1.2,3.55);cam.lookAt(.22,.86,0)}R.render(scene,cam)}
/* one picture from wherever you like: the bears keep the poses the last frame() gave them. pos and look are [x,y,z]. */
export function still(pos,look,fov){cam.fov=fov||36;cam.near=.1;cam.position.set(pos[0],pos[1],pos[2]);cam.updateProjectionMatrix();cam.lookAt(look[0],look[1],look[2]);CUT.constant=1e4;CUT.normal.set(0,0,-1);R.render(scene,cam)}
