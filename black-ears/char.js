/* Black Ears: the fighters.
   A model arrives as a statue with its arms held straight out. This file gives it bones and moves them:
   running, three sword cuts, three power moves, a guard, a dash, a flinch and a fall. Nothing here knows the rules of the game. */
import * as T from './three.module.min.js';

const dec=(s,C)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new C(u.buffer)};
const GEO={};
export function geo(name){if(GEO[name])return GEO[name];
 const md=window.MD[name],g=new T.BufferGeometry(),p=dec(md.pos,Int16Array),f=new Float32Array(p.length);let lo=9;
 for(let i=0;i<p.length;i++){f[i]=p[i]/32000;if(i%3===1&&f[i]<lo)lo=f[i]}
 g.setAttribute('position',new T.BufferAttribute(f,3));
 g.setAttribute('normal',new T.BufferAttribute(dec(md.nor,Int8Array),3,true));
 g.setAttribute('uv',new T.BufferAttribute(dec(md.uv,Uint16Array),2,true));
 g.setAttribute('skinIndex',new T.BufferAttribute(new Uint16Array(dec(md.si,Uint8Array)),4));
 g.setAttribute('skinWeight',new T.BufferAttribute(dec(md.sw,Uint8Array),4,true));
 g.setIndex(new T.BufferAttribute(dec(md.idx,Uint16Array),1));
 g.userData={lo,bones:md.bones};return GEO[name]=g}

const X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1);
const v1=new T.Vector3(),v2=new T.Vector3(),q1=new T.Quaternion(),q2=new T.Quaternion();
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>v<a?a:v>b?b:v,ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};

let SWORD=null;
function swordGeo(){if(SWORD)return SWORD;
 const blade=new T.BoxGeometry(.012,.05,.86).translate(0,0,.53),tip=new T.ConeGeometry(.026,.09,4).rotateX(Math.PI/2).scale(.46,1,1).translate(0,0,1.0);
 const grip=new T.CylinderGeometry(.021,.021,.25,8).rotateX(Math.PI/2).translate(0,0,-.03),guard=new T.CylinderGeometry(.052,.052,.014,10).rotateX(Math.PI/2).translate(0,0,.1);
 return SWORD={blade,tip,grip,guard}}

/* The three cuts, each as a wind-up pose and a finishing pose for the sword arm and the body.
   dir is where the sword arm points (x across, y up, z ahead); flex bends the elbow; wy turns the wrist. */
const CUTS={
 1:{w:{cy:-.75,cx:.05,dir:[-.85,.3,-.42],flex:.55,wy:0,roll:0},h:{cy:.8,cx:.16,dir:[.62,-.12,.78],flex:.12,wy:.1,roll:0},lean:.2},
 2:{w:{cy:.75,cx:.08,dir:[.55,.2,.78],flex:.95,wy:-1.5,roll:0},h:{cy:-.7,cx:.16,dir:[-.93,-.14,.34],flex:.08,wy:-1.7,roll:0},lean:.2},
 3:{w:{cy:-.1,cx:-.3,dir:[-.3,.95,-.25],flex:.9,wy:0,roll:-1.2},h:{cy:.1,cx:.55,dir:[-.14,-.5,.86],flex:.1,wy:0,roll:-1.5},lean:.45},
 /* the power moves: 4 a long thrust, 5 the sword held out for a spin, 6 a two-handed drop from overhead */
 4:{w:{cy:-.7,cx:.1,dir:[-.62,-.12,-.3],flex:1.5,wy:.8,roll:0},h:{cy:.5,cx:.34,dir:[-.2,.4,1],flex:0,wy:-.75,roll:0},lean:.6},
 5:{w:{cy:-.9,cx:.12,dir:[-.8,0,-.55],flex:.3,wy:0,roll:0},h:{cy:.25,cx:.2,dir:[-.97,-.2,.16],flex:.04,wy:.1,roll:0},lean:.3},
 6:{w:{cy:0,cx:-.5,dir:[-.18,1,-.22],flex:.7,wy:0,roll:-1.2},h:{cy:0,cx:.8,dir:[-.1,-.72,.68],flex:.04,wy:0,roll:-1.5},lean:.6}};

export class Char{
 constructor(name,mat,o){o=o||{};const g=geo(name),list=[];this.name=name;this.b={};
  g.userData.bones.forEach(([nm,par,p])=>{const b=new T.Bone();b.name=nm;list.push(b);this.b[nm]=b;
   if(par<0)b.position.set(p[0],p[1],p[2]);else{const pp=g.userData.bones[par][2];b.position.set(p[0]-pp[0],p[1]-pp[1],p[2]-pp[2]);list[par].add(b)}});
  this.mesh=new T.SkinnedMesh(g,mat);this.mesh.add(list[0]);this.mesh.bind(new T.Skeleton(list));this.mesh.frustumCulled=false;
  this.root=new T.Group();this.tilt=new T.Group();this.tilt.add(this.mesh);this.mesh.position.y=-g.userData.lo;this.root.add(this.tilt);this.root.scale.setScalar(o.scale||1);
  this.hip0=list[0].position.clone();this.height=-g.userData.lo*2;
  /* the drawn sword, in the right hand */
  const S=swordGeo(),sw=new T.Group();this.bladeMat=new T.MeshLambertMaterial({color:0xe9eef6,emissive:0x1c2430});
  const dark=new T.MeshLambertMaterial({color:o.grip||0x2a1c1c}),gold=new T.MeshLambertMaterial({color:0xc8a23a});
  sw.add(new T.Mesh(S.blade,this.bladeMat),new T.Mesh(S.tip,this.bladeMat),new T.Mesh(S.grip,dark),new T.Mesh(S.guard,gold));
  sw.position.set(-.1,0,.01);sw.rotation.y=-.82;sw.scale.setScalar(o.sword||1);this.b.handR.add(sw);this.sword=sw;
  this.tipM=new T.Object3D();this.tipM.position.set(0,0,1.03);sw.add(this.tipM);this.baseM=new T.Object3D();this.baseM.position.set(0,0,.5);sw.add(this.baseM);
  this.st={speed:0,ph:0,act:null,u:0,guard:0,hurt:0,dead:0,dash:0,t:Math.random()*9,ear:0,earV:0,lastSpeed:0,wind:0};
  this.tq={};for(const k in this.b)this.tq[k]=new T.Quaternion();this.snap=14}

 /* where an arm points, plus a roll about its own length */
 arm(side,nm,x,y,z,roll){v1.set(side,0,0);v2.set(x,y,z).normalize();const q=this.tq[nm].setFromUnitVectors(v1,v2);if(roll){q1.setFromAxisAngle(v1,roll);q.multiply(q1)}}

 update(dt,time){const s=this.st,b=this.b,tq=this.tq;s.t+=dt;
  const sp=s.speed,ph=s.ph,sn=Math.sin(ph),cs=Math.cos(ph),br=Math.sin(s.t*2.1)*.02;
  let hipY=-Math.abs(sn)*.045*sp-.015,cx=.16*sp+br,cy=sn*.22*sp,sx=.06*sp,hx=-.1*sp,hy=0;
  let tL=-sn*.95*sp-.04,tR=sn*.95*sp-.04,kL=(Math.max(0,cs)*1.35+.1)*sp+.06,kR=(Math.max(0,-cs)*1.35+.1)*sp+.06,fL=.0,fR=.0,spread=.05;
  let aL=[.2,-1,-sn*.62*sp-.05],flL=.4+.55*sp,rollL=0;
  let aR=[-.3,-.9,.18+sn*.2*sp],flR=1.05,wy=0,rollR=0,snap=14,tiltX=0,tiltZ=0;
  if(s.guard>0){const g=s.guard;aR=[lerp(aR[0],-.1,g),lerp(aR[1],.05,g),lerp(aR[2],1,g)];flR=lerp(flR,1.25,g);wy=lerp(wy,-.95,g);aL=[lerp(aL[0],.35,g),lerp(aL[1],-.35,g),lerp(aL[2],.85,g)];flL=lerp(flL,1.3,g);cx+=.12*g;hipY-=.05*g;kL+=.3*g;kR+=.3*g;tL-=.3*g;tR+=.12*g;spread+=.1*g;snap=22}
  if(s.wind>0&&!s.act){/* an enemy drawing back before it strikes */const g=ease(s.wind),C=CUTS[s.windK||1].w;aR=[lerp(aR[0],C.dir[0],g),lerp(aR[1],C.dir[1],g),lerp(aR[2],C.dir[2],g)];flR=lerp(flR,C.flex,g);wy=lerp(wy,C.wy,g);rollR=lerp(0,C.roll,g);cy=lerp(cy,C.cy,g);cx=lerp(cx,C.cx,g);snap=16}
  if(s.act){const A=s.act,C=CUTS[A.k],u=s.u,a=A.a||.34,bb=A.b||.56;let w,h;/* w: how far into the wind-up, h: how far through the cut */
   if(u<a){w=ease(u/a);h=0}else if(u<bb){w=1;h=ease((u-a)/(bb-a))}else{w=1-ease((u-bb-.18)/(1-bb-.18));h=w}
   const mix=(k)=>lerp(C.w[k],C.h[k],h),d=[0,1,2].map(i=>lerp(C.w.dir[i],C.h.dir[i],h));
   aR=[lerp(aR[0],d[0],w),lerp(aR[1],d[1],w),lerp(aR[2],d[2],w)];flR=lerp(flR,mix('flex'),w);wy=lerp(wy,mix('wy'),w);rollR=lerp(0,mix('roll'),w);cy=lerp(cy,mix('cy'),w);cx=lerp(cx,mix('cx'),w);
   aL=[lerp(aL[0],.5,w),lerp(aL[1],-.6,w),lerp(aL[2],-.3-h*.3,w)];const st=C.lean*w;tL=lerp(tL,-.55*st/.3,w*.6);tR=lerp(tR,.35,w*.6);kL=lerp(kL,.5,w*.6);kR=lerp(kR,.25,w*.6);hipY-=.07*w;spread+=.08*w;snap=u>=a&&u<bb+.05?46:26}
  if(s.dash>0){const g=s.dash;cx=lerp(cx,.75,g);hipY-=.16*g;tL=lerp(tL,-1.1,g);tR=lerp(tR,.5,g);kL=lerp(kL,1.5,g);kR=lerp(kR,1.1,g);if(!s.act){aL=[.4,-.5,-.75];aR=[-.5,-.45,-.7];flR=.3;flL=.3}hx=-.4*g;snap=24}
  if(s.hurt>0){const g=Math.min(1,s.hurt*5);cx=lerp(cx,-.38,g);hx=lerp(hx,-.3,g);aL=[.7,-.5,-.35];aR=[-.75,-.45,-.3];flR=.5;kL+=.25*g;kR+=.25*g;hipY-=.05*g;snap=30}
  if(s.dead>0){const g=ease(s.dead);tiltX=-Math.PI/2*g*.97;cx=-.2;hx=-.4;aL=[.9,-.1,-.3];aR=[-.9,.1,-.25];flR=.3;flL=.3;tL=-.2;tR=.25;kL=.3;kR=.5;snap=10}
  /* into bone turns */
  tq.hips.setFromAxisAngle(Y,cy*-.35);tq.spine.setFromAxisAngle(X,sx+cx*.45);q1.setFromAxisAngle(Y,cy*.6);tq.spine.multiply(q1);
  tq.chest.setFromAxisAngle(Y,cy*.75);q1.setFromAxisAngle(X,cx*.55);tq.chest.multiply(q1);tq.head.setFromAxisAngle(X,hx);q1.setFromAxisAngle(Y,hy-cy*.7);tq.head.multiply(q1);
  this.arm(1,'armL',aL[0],aL[1],aL[2],rollL);this.arm(-1,'armR',aR[0],aR[1],aR[2],rollR);tq.foreL.setFromAxisAngle(Y,-flL);tq.foreR.setFromAxisAngle(Y,flR);tq.handL.identity();tq.handR.setFromAxisAngle(Y,wy);
  tq.thighL.setFromAxisAngle(X,tL);q1.setFromAxisAngle(Z,spread);tq.thighL.multiply(q1);tq.thighR.setFromAxisAngle(X,tR);q1.setFromAxisAngle(Z,-spread);tq.thighR.multiply(q1);
  tq.shinL.setFromAxisAngle(X,kL);tq.shinR.setFromAxisAngle(X,kR);tq.footL.setFromAxisAngle(X,fL-kL*.25-tL*.3);tq.footR.setFromAxisAngle(X,fR-kR*.25-tR*.3);
  /* ears and tails lag behind and spring back */
  const acc=(sp-s.lastSpeed)/Math.max(dt,1e-3);s.lastSpeed=sp;s.earV+=((-(sp*.55)-acc*.02-(s.dash>0?.5:0)-s.ear)*90-s.earV*11)*dt;s.ear+=s.earV*dt;s.ear=clamp(s.ear,-1.2,.6);
  if(tq.earL){tq.earL.setFromAxisAngle(X,s.ear+Math.sin(s.t*1.3)*.03);q1.setFromAxisAngle(Z,-.06-s.ear*.15);tq.earL.multiply(q1);tq.earR.setFromAxisAngle(X,s.ear*.9+Math.sin(s.t*1.1+1)*.03);q1.setFromAxisAngle(Z,.06+s.ear*.15);tq.earR.multiply(q1)}
  if(tq.tail){tq.tail.setFromAxisAngle(X,-s.ear*.7+.1);q1.setFromAxisAngle(Z,Math.sin(ph)*.25*sp+Math.sin(s.t*1.7)*.06);tq.tail.multiply(q1);tq.tail2.setFromAxisAngle(X,-s.ear*.6);q1.setFromAxisAngle(Z,Math.sin(ph-.8)*.3*sp);tq.tail2.multiply(q1)}
  const k=1-Math.exp(-dt*snap);for(const nm in b)b[nm].quaternion.slerp(tq[nm],k);
  b.hips.position.y+=(this.hip0.y+hipY-b.hips.position.y)*k;this.tilt.rotation.x+=(tiltX-this.tilt.rotation.x)*Math.min(1,k*1.4);this.tilt.position.y=Math.sin(Math.min(1,s.dead)*Math.PI)*.0;}
 /* put every bone where it wants to be at once (used when a fighter first appears) */
 settle(){this.update(0,0);for(const nm in this.b)this.b[nm].quaternion.copy(this.tq[nm])}
}
