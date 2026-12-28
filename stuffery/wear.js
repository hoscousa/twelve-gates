/* Stuffery: outfits made from full 3D models. Each one is a small shape file and a colour picture in the wear folder,
   fetched only when a bear puts it on. This file knows where each one sits on a bear and how big it should be.
   Sizes are in the bear's own units (the bear is about 55 tall). fat is how firmly the bear is stuffed. */
let T=null;const cache=new Map();
const dec=(s,C)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new C(u.buffer)};
/* to: which part of the bear carries it. s: size. p: place. cut: where a jacket's sleeves begin. arm: how far the arms are held out to fill the sleeves. */
export const WEAR={
 hat_cap:{slot:'hat',name:'Bear-ear cap',to:'head',s:[18.5,12,16.5],p:[0,12,3.3],noEars:1,loose:1},
 hat_royal:{slot:'hat',name:'Royal crown',to:'head',s:[10.5,10.5,10.5],p:[0,15.5,0],r:[0,0,.1]},
 face_aviators:{slot:'face',name:'Aviators',to:'head',s:[11.5,11.5,11.5],p:[0,3.2,13]},
 face_round:{slot:'face',name:'Tortoise glasses',to:'head',s:[11.5,11.5,11.5],p:[0,3,5.2],drop:(x,y,z)=>z>.5&&Math.hypot(Math.abs(x)-.5,y)<.25},
 face_ski:{slot:'face',name:'Ski goggles',to:'head',s:[14.4,14.4,17.6],p:[0,3.6,0]},
 back_cape:{slot:'back',name:'Super cape',to:'body',s:[31,17.5,46],p:[0,-5.9,.5],wide:1,hang:1,cape:1},
 back_pack:{slot:'back',name:'Teddy backpack',to:'body',s:[12,12,12],p:[0,-6.5,-18],r:[0,3.1416,0],back:1},
 feet_sneakers:{slot:'feet',name:'High-top sneakers',to:'legs',s:[17,13.5,12],z:2.5},
 feet_rain:{slot:'feet',name:'Rain boots',to:'legs',s:[16.5,10.5,12.5],z:2.5},
 feet_hiking:{slot:'feet',name:'Hiking boots',to:'legs',s:[16,13,12],z:2.5},
 top_hoodie:{slot:'top',name:'Red hoodie',to:'body',s:[29,15,38],p:[0,-2.5,.5],wide:1,cut:.52,arm:.9,hang:1,ball:0xd62a26},
 top_varsity:{slot:'top',name:'Varsity jacket',to:'body',s:[29,16,36],p:[0,-3.5,.5],wide:1,cut:.52,arm:.68,hang:1,ball:0xe9e6df},
 top_leather:{slot:'top',name:'Leather jacket',to:'body',s:[29,15,38],p:[0,-4.3,.5],wide:1,cut:.52,arm:.7,hang:1,ball:0x1d1d1f},
 top_denim:{slot:'top',name:'Denim overalls',to:'body',s:[25,15,38],p:[0,-8.25,.5],wide:1}};
export const wearReady=id=>{const c=cache.get(id);return !!(c&&c.geo)};
export function loadWear(T_,id){T=T_;let c=cache.get(id);if(!c){c={parts:{}};cache.set(id,c);c.p=import('./wear/'+id+'.js').then(m=>{const md=m.default,p=dec(md.pos,Int16Array),f=new Float32Array(p.length);for(let i=0;i<p.length;i++)f[i]=p[i]/32000;
   const raw={pos:f,nor:dec(md.nor,Int8Array),uv:dec(md.uv,Uint16Array),min:md.min,max:md.max};return new Promise(ok=>new T.TextureLoader().load('wear/'+id+'.jpg',t=>{t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=false;t.minFilter=T.LinearFilter;t.magFilter=T.LinearFilter;c.tex=t;c.raw=raw;c.geo=true;ok(true)},undefined,()=>ok(false)))}).catch(()=>{cache.delete(id);return false})}return c.p}
/* The models were not cut for this bear, so each piece is fitted when it is first worn: moved into place, its bigger
   triangles split, and any point that would sink into the bear pushed back out to just above the fur. */
const HEAD={c:[0,0,0],r:[14.3,13.3,13.3]},BODY={c:[0,-8,0],r:[14.7,15.7,13.2]},COAT={c:[0,-8,0],r:[14.7,15.7,13.2],hang:1};
/* where an arm sits when it is held out by a sleeve: a rounded rod from shoulder to paw */
const armRod=(sd,a,rad)=>({a:[sd*12.4+sd*Math.sin(a),-Math.cos(a),1],b:[sd*12.4+sd*Math.sin(a)*9.5,-Math.cos(a)*9.5,1],rad:rad||5.1});
/* a ball the jacket's colour sits in each shoulder, so no fur shows when an arm lifts away from its armhole */
const JOINT=5.6,joint=(sd,rad)=>({a:[sd*12.4,0,1],b:[sd*12.4,0,1],rad:rad||JOINT+.15});
function fitPart(id,key,keep,M,wrap,post,drop,clip){const c=cache.get(id),fk=key+(globalThis.__fit?JSON.stringify(globalThis.__fit[id]||0):'');if(c.parts[fk])return c.parts[fk];
 const r=c.raw,n=r.pos.length/9,e=M.elements,nm=new T.Matrix3().getNormalMatrix(M).elements,tri=[];
 for(let t=0;t<n;t++){const cx=(r.pos[t*9]+r.pos[t*9+3]+r.pos[t*9+6])/3;if(keep&&!keep(cx))continue;if(drop&&drop(cx,(r.pos[t*9+1]+r.pos[t*9+4]+r.pos[t*9+7])/3,(r.pos[t*9+2]+r.pos[t*9+5]+r.pos[t*9+8])/3))continue;const v=[];
  for(let k=0;k<3;k++){const x=r.pos[t*9+k*3],y=r.pos[t*9+k*3+1],z=r.pos[t*9+k*3+2],a=r.nor[t*9+k*3],b=r.nor[t*9+k*3+1],d=r.nor[t*9+k*3+2];
   let nx=nm[0]*a+nm[3]*b+nm[6]*d,ny=nm[1]*a+nm[4]*b+nm[7]*d,nz=nm[2]*a+nm[5]*b+nm[8]*d;const l=Math.hypot(nx,ny,nz)||1;
   v.push([e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14],nx/l,ny/l,nz/l,r.uv[t*6+k*2]/65535,r.uv[t*6+k*2+1]/65535,x,y,z])}tri.push(v)}
 /* split long triangles so a flat panel can bend round the bear */
 if(wrap)for(let i=0;i<tri.length&&tri.length<24000;i++){const v=tri[i];let bk=-1,bl=4.2*4.2;for(let k=0;k<3;k++){const a=v[k],b=v[(k+1)%3],l=(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2;if(l>bl){bl=l;bk=k}}
  if(bk<0)continue;const a=v[bk],b=v[(bk+1)%3],o=v[(bk+2)%3],m=a.map((q,j)=>(q+b[j])/2);tri[i]=[a,m,o];tri.push([m,b,o]);i--}
 /* trim each triangle to the part the bear wears, with a clean edge */
 if(clip){const all=tri.splice(0);for(const v of all){const fv=v.map(q=>clip(q[8],q[9],q[10])),ins=fv.filter(f=>f>0).length;if(!ins)continue;if(ins===3){tri.push(v);continue}
   const cut=(a,b)=>{const t=fv[a]/(fv[a]-fv[b]);return v[a].map((q,j)=>q+(v[b][j]-q)*t)};
   if(ins===1){const a=fv.findIndex(f=>f>0),b=(a+1)%3,c2=(a+2)%3;tri.push([v[a],cut(a,b),cut(a,c2)])}else{const c2=fv.findIndex(f=>!(f>0)),a=(c2+1)%3,b=(c2+2)%3,pa=cut(a,c2),pb=cut(b,c2);tri.push([v[a],v[b],pb],[v[a],pb,pa])}}}
 /* push sunk points out. Layers keep their order (an inner lining stays under the cloth), and a lining that had to be moved is left out, since it would only fight the cloth over it */
 const out=[],lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
 for(const v of tri){let moved=0,inward=0;const w3=[];
  for(const q0 of v){const q=q0.slice();
   if(wrap)for(const w of wrap){if(w.rad){const ax=w.b[0]-w.a[0],ay=w.b[1]-w.a[1],az=w.b[2]-w.a[2],t=Math.max(0,Math.min(1,((q[0]-w.a[0])*ax+(q[1]-w.a[1])*ay+(q[2]-w.a[2])*az)/(ax*ax+ay*ay+az*az||1))),cx=w.a[0]+ax*t,cy=w.a[1]+ay*t,cz=w.a[2]+az*t,dx=q[0]-cx,dy=q[1]-cy,dz=q[2]-cz,d=Math.hypot(dx,dy,dz)/w.rad;
      if(d<1.0638&&d>1e-4&&q[3]*dx+q[4]*dy+q[5]*dz>0){const k=(1+.06*d)/d;q[0]=cx+dx*k;q[1]=cy+dy*k;q[2]=cz+dz*k;const l=Math.hypot(dx,dy,dz);q[3]=dx/l;q[4]=dy/l;q[5]=dz/l}continue}
     const dx=(q[0]-w.c[0])/w.r[0],dy0=(q[1]-w.c[1])/w.r[1],dy=w.hang&&dy0<0?0:dy0,dz=(q[2]-w.c[2])/w.r[2],d=Math.hypot(dx,dy,dz);
     if(d<1.0638&&d>1e-4){const k=(1+.06*d)/d;if(q[3]*dx+q[4]*dy+q[5]*dz<0)inward++;q[0]=w.c[0]+dx*k*w.r[0];if(dy)q[1]=w.c[1]+dy*k*w.r[1];q[2]=w.c[2]+dz*k*w.r[2];const gx=dx/w.r[0],gy=dy/w.r[1],gz=dz/w.r[2],gl=Math.hypot(gx,gy,gz);q[3]=gx/gl;q[4]=gy/gl;q[5]=gz/gl;moved++}}
   w3.push(q)}
  if(!post&&moved>=3&&inward>=2)continue;for(const q of w3){if(post)post(q);for(let a=0;a<3;a++){if(q[a]<lo[a])lo[a]=q[a];if(q[a]>hi[a])hi[a]=q[a]}out.push(q)}}
 const P=new Float32Array(out.length*3),N=new Float32Array(out.length*3),U=new Float32Array(out.length*2);out.forEach((q,j)=>{P[j*3]=q[0];P[j*3+1]=q[1];P[j*3+2]=q[2];N[j*3]=q[3];N[j*3+1]=q[4];N[j*3+2]=q[5];U[j*2]=q[6];U[j*2+1]=q[7]});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('uv',new T.BufferAttribute(U,2));g.userData={lo,hi};c.parts[fk]=g;return g}
function piece(id,geo){const c=cache.get(id);if(!c.mat)c.mat=new T.MeshStandardMaterial({map:c.tex,roughness:.82,metalness:0,side:T.DoubleSide});const o=new T.Mesh(geo,c.mat);o.castShadow=true;o.receiveShadow=true;o.userData.keep=true;o.matrixAutoUpdate=false;return o}
/* Put every loaded outfit the bear is wearing onto it. B: {g,head,aL,aR,lL,lR,fat,ears,pads}. Returns how far to hold the arms out, if a jacket asks. */
export function dressBear(T_,B,W){T=T_;let armZ=0;const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),S=new T.Vector3(),P=new T.Vector3(),A=new T.Matrix4(),V=new T.Vector3(),fit=globalThis.__fit||{},f=B.fat;
 for(const slot of['hat','face','top','back','feet']){const id=W[slot];if(!id||!WEAR[id]||!wearReady(id))continue;const c=Object.assign({},WEAR[id],fit[id]),r=c.r||[0,0,0];
  M.compose(P.set(c.p?c.p[0]:0,c.p?c.p[1]:0,c.p?c.p[2]:0),Q.setFromEuler(E.set(r[0],r[1],r[2])),S.set(c.s[0],c.s[1],c.s[2]));
  if(c.to==='legs'){/* a pair of shoes: one on each leg, sole on the ground */
   for(const [leg,sd] of[[B.lL,-1],[B.lR,1]]){const o=piece(id,fitPart(id,sd<0?'L':'R',x=>x*sd>0,M,null,null)),u=o.geometry.userData;o.matrix.makeTranslation(-(u.lo[0]+u.hi[0])/2,-11.6-u.lo[1],(c.z||0)-(u.lo[2]+u.hi[2])/2);leg.add(o)}for(const q of B.pads)q.visible=false;continue}
  if(c.to==='head'){const o=piece(id,fitPart(id,'all',null,M,c.loose?null:[HEAD],null,c.drop));B.head.add(o);if(c.noEars)for(const q of B.ears)q.visible=false;continue}
  if(c.back){const o=piece(id,fitPart(id,'all',null,M,null,null));o.matrix.makeTranslation(0,0,-12.5*(f-1));B.g.add(o);continue}
  /* worn round the body: it grows and shrinks with the stuffing */
  const coat=W.top&&WEAR[W.top]&&WEAR[W.top].to==='body'&&wearReady(W.top)?WEAR[W.top]:null,shell=c.hang?COAT:BODY;let shapes=[shell],key='all',clip=null;
  if(c.cut){shapes=[shell,armRod(-1,c.arm),armRod(1,c.arm),joint(-1),joint(1)];key='mid'}
  else if(c.cape){/* a cape hangs from the collar down the back, behind the arms, and sits out further over a jacket */
   const back=coat?-.2:-.1,lim=y=>y>.5?.6:y>.38?back+(y-.38)/.12*(.6-back):back;clip=(x,y,z)=>lim(y)-z;if(coat){shapes=[{c:COAT.c,r:[COAT.r[0]+2.6,COAT.r[1]+2.6,COAT.r[2]+3.2],hang:1}];key='over'}}
  const o=piece(id,fitPart(id,key,c.cut?x=>Math.abs(x)<=c.cut+.05:null,M,shapes,null,null,clip));o.matrix.makeScale(f,1,f);B.g.add(o);if(slot==='top'){const ch=B.g.getObjectByName('charm');if(ch)ch.visible=false}if(!c.cut)continue;
  /* a jacket's sleeves ride on the arms so they swing with them */
  armZ=c.arm;for(const [arm,sd] of[[B.aL,-1],[B.aR,1]]){A.compose(P.set(sd*12.4,0,1),Q.setFromEuler(E.set(0,0,sd*c.arm)),S.set(1,1,1)).invert();const ae=A.elements,na=new T.Matrix3().setFromMatrix4(A).elements,J=JOINT+.15;
   const g=fitPart(id,sd<0?'sl':'sr',x=>x*sd>c.cut,M,[BODY],q=>{const x=q[0],y=q[1],z=q[2];q[0]=ae[0]*x+ae[4]*y+ae[8]*z+ae[12];q[1]=ae[1]*x+ae[5]*y+ae[9]*z+ae[13];q[2]=ae[2]*x+ae[6]*y+ae[10]*z+ae[14];const a=q[3],b=q[4],d=q[5];q[3]=na[0]*a+na[3]*b+na[6]*d;q[4]=na[1]*a+na[4]*b+na[7]*d;q[5]=na[2]*a+na[5]*b+na[8]*d;
    /* keep the cloth outside the shoulder ball and the arm inside it */const d0=Math.hypot(q[0],q[1],q[2]);if(d0<J*1.06&&d0>1e-4){const k=J*(1+.06*d0/J)/d0;q[0]*=k;q[1]*=k;q[2]*=k}
    const cy=Math.max(-9.5,Math.min(-1,q[1])),dx=q[0],dy=q[1]-cy,dz=q[2],dd=Math.hypot(dx,dy,dz);if(dd<5.3&&dd>1e-4){q[0]=dx/dd*5.3;q[1]=cy+dy/dd*5.3;q[2]=dz/dd*5.3;q[3]=dx/dd;q[4]=dy/dd;q[5]=dz/dd}});
   arm.add(piece(id,g));const bl=new T.Mesh(new T.SphereGeometry(JOINT,16,12),new T.MeshStandardMaterial({color:c.ball,roughness:.85}));bl.position.set(sd*12.4*f,0,1);bl.castShadow=true;B.g.add(bl)}}
 return armZ}
