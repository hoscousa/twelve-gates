/* Stuffery: the Ronin Bear, a ready-made bear in a straw hat and travelling coat with a sword at his side.
   His model arrives as a statue with its arms held straight out. This file gives it bones and moves them.
   Nothing is played back from a recording: every pose is worked out each frame and eased into, and the hat,
   the hanging sleeves and the sword ride on springs so they swing and settle after the body does. */
let T=null,GEOM=null,BONES=null,TEX=null,busy=null;
const dec=(s,C)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new C(u.buffer)};
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
export const roninReady=()=>!!GEOM;
/* his shape is a big file, so it is only fetched when somebody picks him */
export function loadRonin(T_){T=T_;if(!busy)busy=import('./ronin-data.js').then(m=>{const md=m.default,g=new T.BufferGeometry(),p=dec(md.pos,Int16Array),f=new Float32Array(p.length);for(let i=0;i<p.length;i++)f[i]=p[i]/32000;
  g.setAttribute('position',new T.BufferAttribute(f,3));g.setAttribute('normal',new T.BufferAttribute(dec(md.nor,Int8Array),3,true));g.setAttribute('uv',new T.BufferAttribute(dec(md.uv,Uint16Array),2,true));
  g.setAttribute('skinIndex',new T.BufferAttribute(new Uint16Array(dec(md.si,Uint8Array)),4));g.setAttribute('skinWeight',new T.BufferAttribute(dec(md.sw,Uint8Array),4,true));g.setIndex(new T.BufferAttribute(dec(md.idx,Uint16Array),1));
  return new Promise(ok=>new T.TextureLoader().load('ronin.jpg',t=>{t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;TEX=t;BONES=md.bones;GEOM=g;ok(true)},undefined,()=>{BONES=md.bones;GEOM=g;ok(true)}))}).catch(()=>{busy=null;return false});return busy}
/* a bear the same size as one you build: feet at the bottom of the bear's box, the hat standing above it */
export function makeRonin(U){const g=new T.Group(),inner=new T.Group(),S=37,list=[],b={};
 BONES.forEach(([nm,par,p])=>{const o=new T.Bone();o.name=nm;list.push(o);b[nm]=o;if(par<0)o.position.set(p[0],p[1],p[2]);else{const pp=BONES[par][2];o.position.set(p[0]-pp[0],p[1]-pp[1],p[2]-pp[2]);list[par].add(o)}});
 const mat=new T.MeshStandardMaterial({map:TEX,color:TEX?0xffffff:0xc98a4b,roughness:.92,metalness:0}),mesh=new T.SkinnedMesh(GEOM,mat);mesh.add(list[0]);mesh.bind(new T.Skeleton(list));mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.keep=true;
 const blade=new T.Mesh(new T.BoxGeometry(1,.07,.016),new T.MeshStandardMaterial({color:0xe2e8ef,metalness:.85,roughness:.22}));blade.position.set(-.58,0,0);blade.visible=false;b.handR.add(blade);inner.scale.setScalar(S);inner.position.y=-27+.95*S;inner.add(mesh);g.add(inner);const q={};for(const k in b)q[k]=new T.Quaternion();
 g.userData={ronin:true,blade,b,q,mat,hip0:list[0].position.clone(),hat0:b.hat.position.clone(),st:{run:0,air:0,grab:0,hang:0,turn:0,hat:[0,0,0,0,0,0],slv:[0,0,0,0,0,0],swd:[0,0],first:true}};g.scale.setScalar(U);return g}

let E=null,Q=null,V1=null,V2=null;
const spring=(a,i,target,dt,K,D)=>{a[i+1]+=((target-a[i])*K-a[i+1]*D)*dt;a[i]+=a[i+1]*dt};
/* P: walk (stride clock), air, moving, grab, hang, singed, vy (falling speed), t (time). */
export function poseRonin(g,P,dt){if(!E){E=new T.Euler();Q=new T.Quaternion();V1=new T.Vector3();V2=new T.Vector3()}
 const u=g.userData,b=u.b,q=u.q,s=u.st,t=P.t||0;dt=clamp(dt||1/60,0,.05);const snap=s.first;s.first=false;
 const ease=r=>snap?1:1-Math.exp(-dt*r),set=(nm,x,y,z)=>{q[nm].setFromEuler(E.set(x,y,z));b[nm].quaternion.slerp(q[nm],ease(16))};
 s.run+=((P.moving&&!P.air?1:0)-s.run)*ease(9);s.air+=((P.air?1:0)-s.air)*ease(13);s.grab+=(((P.grab||P.pull)&&!P.hang?1:0)-s.grab)*ease(10);s.hang+=((P.hang||P.climb!=null?1:0)-s.hang)*ease(10);s.pl=(s.pl||0)+((P.pull?P.pull.lean:0)-(s.pl||0))*ease(10);const cw=P.climb!=null?Math.sin(P.climb*9):0;
 const air=s.air,run=s.run*(1-air),idle=(1-s.run)*(1-air),rise=clamp(-(P.vy||0)/7,-1,1),up=Math.max(0,rise),dn=Math.max(0,-rise);
 const ph=(P.walk||0)*1.5,sn=Math.sin(ph),cs=Math.cos(ph),br=Math.sin(t*2.2),sway=Math.sin(t*.9);
 /* the body: a bob and a twist on every step, a lean into the run, a stretch on the way up and a tuck on the way down */
 b.hips.position.y=lerp(b.hips.position.y,u.hip0.y-Math.abs(sn)*.04*run+br*.006*idle+air*up*.02,ease(18));
 set('hips',.15*run-.1*air*rise+.05*s.grab,sn*.2*run,cs*.06*run+sway*.02*idle);set('spine',.07*run+br*.014+s.pl*.55,-sn*.12*run,-cs*.035*run-sway*.012*idle);set('chest',.05*run+br*.02+.12*s.grab-.12*s.hang+s.pl*.5,-sn*.17*run,-sway*.01*idle);
 set('head',-.07*run-air*rise*.24+Math.sin(t*.6)*.03*idle-.1*s.grab-.25*s.hang+s.pl*.6,sn*.07*run+Math.sin(t*.45)*.24*idle,Math.sin(t*.7+1)*.04*idle);
 /* legs: short quick steps; one knee up on the way up, both feet reaching for the ground on the way down */
 const tL=-sn*.9*run+air*(up*.45-dn*.4),tR=sn*.9*run+air*(-up*.6-dn*.2),kL=(Math.max(0,cs)*1.05+.08)*run+air*(up*.3+dn*.25),kR=(Math.max(0,-cs)*1.05+.08)*run+air*(up*.75+dn*.2);
 set('thighL',tL,0,.03);set('thighR',tR,0,-.03);set('shinL',kL,0,0);set('shinR',kR,0,0);set('footL',-(tL+kL)*.6+air*.3,0,0);set('footR',-(tR+kR)*.6+air*.3,0,0);
 /* arms: down and a little out at rest, swinging against the legs, thrown up in the air, out in front to drag, overhead to hang */
 for(const sd of[1,-1]){const L=sd>0,sw=(L?-sn:sn),fl=Math.sin(t*19+(L?0:2))*.1*air*dn;
  let x=.6*idle+.5*run+air*(up*.74+dn*.6),y=-.8*idle-.78*run+air*(up*.62+dn*.8+fl),z=.08*idle+sw*.78*run+air*.08;
  x=lerp(lerp(x,.28,s.grab),.26,s.hang);y=lerp(lerp(y,.02,s.grab),1,s.hang);z=lerp(lerp(z,1,s.grab),.12,s.hang);
  /* the sword arm: up and back, then down through whatever stands in front */
  if(!L&&P.slash>0){const k=clamp(1-P.slash/.3,0,1),e=k*k*(3-2*k);x=.15;y=lerp(.95,-.45,e);z=lerp(-.3,.95,e)}
  const A=L?'armL':'armR',F=L?'foreL':'foreR',H=L?'handL':'handR',SL=L?'sleeveL':'sleeveR',n=Math.hypot(x,y,z)||1;
  V1.set(sd,0,0);V2.set(sd*x/n,y/n,z/n);q[A].setFromUnitVectors(V1,V2);b[A].quaternion.slerp(q[A],ease(15));
  const flex=.28*idle+(.5+.4*Math.max(0,sw))*run+.3*air+.12*s.grab+.2*s.hang;set(F,0,-sd*flex,0);set(H,0,-sd*.2,sd*-.15*idle);
  /* the hanging part of the sleeve keeps pointing at the floor whatever the arm does, and swings behind it */
  const drop=Math.asin(clamp(-y/n,-1,1)),i=L?0:3;spring(s.slv,i,z/n*.45+sw*.1*run,dt,150,9);s.slv[i+2]=lerp(s.slv[i+2],air*dn*.55,ease(8));
  b[SL].quaternion.setFromEuler(E.set(clamp(s.slv[i],-.9,.9),0,sd*(drop*.78+s.slv[i+2])))}
 /* the hat sits loose: it rocks with each step, tips back when he drops and settles after he lands */
 spring(s.hat,0,air*(up*.1-dn*.3)+cs*.05*run+.05*s.grab,dt,170,8);spring(s.hat,2,-sn*.07*run+sway*.015*idle,dt,170,8);s.hat[4]=lerp(s.hat[4],air*dn*.035,ease(10));
 b.hat.quaternion.setFromEuler(E.set(clamp(s.hat[0],-.5,.4),0,clamp(s.hat[2],-.3,.3)));b.hat.position.y=u.hat0.y+s.hat[4];
 u.blade.visible=P.slash>0;
 /* the sword swings from the belt */
 spring(s.swd,0,-sn*.2*run+air*(up*.25-dn*.2),dt,120,7);b.sword.quaternion.setFromEuler(E.set(clamp(s.swd[0],-.6,.6),0,clamp(-s.swd[0]*.25,-.2,.2)));
 u.mat.color.setScalar(P.singed?.42:1)}
