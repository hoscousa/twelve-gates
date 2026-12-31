/* Stitched characters that move: a character file holds the plush model, its skeleton and its movements.
   It is fetched once, and a copy is made for each place the character appears. Until it arrives (or if it cannot be
   fetched) the older hand-built figure is shown instead. */
import * as T from './three.module.min.js';
import {clone as copy} from './lib-skel.js';
const SMALL=typeof matchMedia!=='undefined'&&matchMedia('(pointer:coarse)').matches;
/* read a character file: one skinned mesh, its skeleton, one colour picture, and movements stored as plain keyframes */
function parse(buf){const dv=new DataView(buf),jl=dv.getUint32(12,true),J=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,jl))),b0=20+jl+8,CT={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},CN={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
 const acc=i=>{const a=J.accessors[i],v=J.bufferViews[a.bufferView],n=CN[a.type],C=CT[a.componentType],o=b0+(v.byteOffset||0)+(a.byteOffset||0);return {a:new C(buf.slice(o,o+a.count*n*C.BYTES_PER_ELEMENT)),n,norm:!!a.normalized}},attr=i=>{const q=acc(i);return new T.BufferAttribute(q.a,q.n,q.norm)};
 const skin=J.skins[0],isBone=new Set(skin.joints),nodes=J.nodes.map((d,i)=>{const o=isBone.has(i)?new T.Bone():d.mesh!=null?null:new T.Group();return o});
 /* the pictures: colour always; relief and shine if the file carries them */
 const pic=(k,srgb)=>{const im=J.images[k],iv=J.bufferViews[im.bufferView],url=URL.createObjectURL(new Blob([new Uint8Array(buf,b0+(iv.byteOffset||0),iv.byteLength)],{type:im.mimeType||'image/jpeg'}));return new Promise((ok,no)=>new T.TextureLoader().load(url,t=>{URL.revokeObjectURL(url);/* on a phone a picture this large only costs memory: keep it to a size the screen can show */
   const cap=SMALL?(srgb?1024:512):4096,im2=t.image;if(im2&&im2.width>cap){const c=document.createElement('canvas');c.width=c.height=cap;c.getContext('2d').drawImage(im2,0,0,cap,cap);t.dispose();t=new T.CanvasTexture(c)}t.flipY=false;if(srgb)t.colorSpace=T.SRGBColorSpace;ok(t)},undefined,no))};
 const M0=(J.materials&&J.materials[0])||{},nt=M0.normalTexture,rt=M0.pbrMetallicRoughness&&M0.pbrMetallicRoughness.metallicRoughnessTexture;
 return Promise.all([pic(0,true),nt?pic(J.textures[nt.index].source):null,rt?pic(J.textures[rt.index].source):null]).then(([tex,nm,rm])=>{const mat=new T.MeshStandardMaterial({map:tex,roughness:.88,metalness:0});if(nm){nm.anisotropy=4;mat.normalMap=nm;mat.normalScale=new T.Vector2(1.25,-1.25)}if(rm){mat.roughnessMap=mat.metalnessMap=rm;mat.roughness=1;mat.metalness=1;mat.envMapIntensity=1.5}
  J.nodes.forEach((d,i)=>{if(d.mesh!=null){const p=J.meshes[d.mesh].primitives[0],g=new T.BufferGeometry();g.setAttribute('position',attr(p.attributes.POSITION));g.setAttribute('normal',attr(p.attributes.NORMAL));g.setAttribute('uv',attr(p.attributes.TEXCOORD_0));
     const ji=acc(p.attributes.JOINTS_0);g.setAttribute('skinIndex',new T.BufferAttribute(new Uint16Array(ji.a),4));g.setAttribute('skinWeight',attr(p.attributes.WEIGHTS_0));g.setIndex(attr(p.indices));g.computeBoundingSphere();g.computeBoundingBox();nodes[i]=new T.SkinnedMesh(g,mat)}
   const o=nodes[i];o.name='n'+i;o.userData.nm=(d.name||'').split(':').pop();if(d.matrix){o.matrix.fromArray(d.matrix);o.matrix.decompose(o.position,o.quaternion,o.scale)}else{if(d.translation)o.position.fromArray(d.translation);if(d.rotation)o.quaternion.fromArray(d.rotation);if(d.scale)o.scale.fromArray(d.scale)}});
  J.nodes.forEach((d,i)=>{for(const c of d.children||[])nodes[i].add(nodes[c])});const scene=new T.Group();for(const i of J.scenes[J.scene||0].nodes)scene.add(nodes[i]);scene.updateMatrixWorld(true);
  const ibm=acc(skin.inverseBindMatrices).a,inv=skin.joints.map((_,k)=>new T.Matrix4().fromArray(ibm,k*16)),sk=new T.Skeleton(skin.joints.map(i=>nodes[i]),inv);scene.traverse(o=>{if(o.isSkinnedMesh)o.bind(sk,o.matrixWorld)});
  const animations=(J.animations||[]).map(A=>new T.AnimationClip(A.name,-1,A.channels.map(ch=>{const sm=A.samplers[ch.sampler],t=acc(sm.input).a,v=acc(sm.output).a,nm='n'+ch.target.node,pa=ch.target.path;return pa==='rotation'?new T.QuaternionKeyframeTrack(nm+'.quaternion',t,v):new T.VectorKeyframeTrack(nm+(pa==='scale'?'.scale':'.position'),t,v)})));
  return {scene,animations}})}
/* the scrap bears are kept two to a file; and how shiny each character is, as one number for roughness and one for metal */
const AP={'apoc-chainsaw':1,'apoc-hammer':1,'apoc-buzzsaw':2,'apoc-harpoon':2,'apoc-rocket':3,'apoc-flamethrower':3,'apoc-shotgun':4,'apoc-cannon':4,'apoc-piledriver':5,'apoc-flail':5},SHINE={robot:[.5,.55],windup:[.55,.45],baron:[.8,.1],brute:[.8,.1]};
const cache=new Map();
function load(id){let p=cache.get(id);if(!p){p=import('./chars/'+(AP[id]?'apoc-'+AP[id]:id)+'.js').then(m=>{const s=atob(AP[id]?m.default[id.slice(5)]:m.default),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return parse(u.buffer)})
  .then(g=>{g.scene.updateMatrixWorld(true);const box=new T.Box3().setFromObject(g.scene);g.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;if(o.material.map)o.material.map.anisotropy=8}});
   /* the stitching's relief and shine, if the character has them */
   if(AP[id]){/* where the weapon ends, measured from the shoulder it hangs from, so it can be aimed and things can leave its tip */
    let la=null,sm=null;g.scene.traverse(o=>{if(o.userData.nm==='LeftArm')la=o;if(o.isSkinnedMesh)sm=o});
    if(la&&sm){const bi=sm.skeleton.bones.indexOf(la),ps=sm.geometry.attributes.position,si=sm.geometry.attributes.skinIndex,sw=sm.geometry.attributes.skinWeight,inv=new T.Matrix4().copy(la.matrixWorld).invert(),v=new T.Vector3(),pts=[];
     for(let i=0;i<ps.count;i++)if(si.getX(i)===bi&&sw.getX(i)>.9){v.fromBufferAttribute(ps,i).applyMatrix4(sm.matrixWorld).applyMatrix4(inv);pts.push([v.lengthSq(),v.x,v.y,v.z])}
     if(pts.length>20){pts.sort((a,b)=>b[0]-a[0]);const n=Math.max(4,pts.length*.04|0),c=[0,0,0];for(let i=0;i<n;i++){c[0]+=pts[i][1];c[1]+=pts[i][2];c[2]+=pts[i][3]}la.userData.tip=c.map(x=>x/n)}}}else{const ms=new Set(),tl=new T.TextureLoader();g.scene.traverse(o=>{if(o.isMesh)ms.add(o.material)});tl.load('chars/'+id+'-n.webp',t=>{t.flipY=false;t.anisotropy=4;for(const m of ms){m.normalMap=t;m.normalScale=new T.Vector2(1,-1);m.needsUpdate=true}},undefined,()=>{});
    {const sh=SHINE[id];if(sh)for(const m of ms){m.roughness=sh[0];m.metalness=sh[1]}}}
   return {scene:g.scene,clips:g.animations,h:box.max.y-box.min.y,y0:box.min.y}});
 p.catch(()=>cache.delete(id));cache.set(id,p)}return p}
/* swap a hand-built figure for the stitched one, keeping its place, size and facing. Call it before the figure is moved or resized. */
export function plushify(g,id){g.updateMatrixWorld(true);const box=new T.Box3().setFromObject(g),H=box.max.y-box.min.y,old=g.children.slice();
 load(id).then(m=>{const r=copy(m.scene),s=H/m.h;r.traverse(o=>{o.userData.keep=true});r.scale.setScalar(s);r.position.y=box.min.y-m.y0*s;for(const c of old)c.visible=false;g.add(r);
  const mixer=new T.AnimationMixer(r),acts={};for(const c of m.clips)acts[c.name]=mixer.clipAction(c);g.userData.plush={r,mixer,acts,cur:null,t:null}}).catch(()=>{});return g}
/* move the stitched figure: idle, taunt, push, or fly (leaning forward as he flaps away). Returns false if the figure is still the hand-built one. */
export function plushPose(g,mode,t){const p=g.userData.plush;if(!p)return false;const a=p.acts[mode==='taunt'?'taunt':mode==='push'?'push':'idle']||p.acts.idle;
 if(a&&p.cur!==a){a.reset().fadeIn(.2).play();if(p.cur)p.cur.fadeOut(.2);p.cur=a}const dt=p.t==null?0:Math.min(.1,Math.max(0,t-p.t));p.t=t;p.mixer.update(dt);
 p.r.rotation.x+=((mode==='fly'?.95:0)-p.r.rotation.x)*.15;return true}
/* a stitched character on its own: an empty holder now, the figure inside it as soon as its file arrives. H is how tall it stands. */
export function plushSpawn(id,H,ready){const g=new T.Group();load(id).then(m=>{const r=copy(m.scene),s=H/m.h;r.traverse(o=>{o.userData.keep=true});r.scale.setScalar(s);r.position.y=-m.y0*s;g.add(r);
  const mixer=new T.AnimationMixer(r),acts={};for(const c of m.clips)acts[c.name]=mixer.clipAction(c);g.userData.plush={r,mixer,acts,cur:null};const a=acts.idle||acts.walk;if(a){a.play();g.userData.plush.cur=a;mixer.update(0)}if(ready)ready(g)}).catch(()=>{});return g}
/* play one of its movements (walk, run, idle, attack), blending from the last. Returns false until the figure has arrived. */
export function plushPlay(g,name,dt,rate,once){const p=g.userData.plush;if(!p)return false;const a=p.acts[name]||p.acts.walk||p.acts.idle;if(a&&p.cur!==a){a.reset();a.setLoop(once?T.LoopOnce:T.LoopRepeat,once?1:Infinity);a.clampWhenFinished=!!once;a.fadeIn(once?.1:.22).play();if(p.cur)p.cur.fadeOut(once?.1:.22);p.cur=a}if(a)a.timeScale=rate==null?1:rate;p.mixer.update(dt);return true}

/* point a scrap bear's weapon: after its movement has been played, turn the weapon arm so the weapon lies along dir (a direction in the world), by weight w from 0 to 1 */
const _q1=new T.Quaternion(),_q2=new T.Quaternion(),_q3=new T.Quaternion(),_v1=new T.Vector3(),_v2=new T.Vector3();
function arm(g){const p=g.userData.plush;if(!p)return null;if(p.arm===undefined){p.arm=null;p.r.traverse(o=>{if(o.userData.nm==='LeftArm'&&o.userData.tip)p.arm=o})}return p.arm}
export function plushAim(g,dir,w){const b=arm(g);if(!b||w<=0)return false;b.parent.getWorldQuaternion(_q1);_v1.fromArray(b.userData.tip).normalize();_v2.copy(_v1).applyQuaternion(b.quaternion).applyQuaternion(_q1);
 _q2.setFromUnitVectors(_v2,_v1.copy(dir).normalize());_q3.copy(_q1).invert().multiply(_q2).multiply(_q1).multiply(b.quaternion);b.quaternion.slerp(_q3,Math.min(1,w));return true}
/* where the weapon's tip is in the world just now */
export function plushTip(g,out){const b=arm(g);if(!b)return null;b.updateWorldMatrix(true,false);return out.fromArray(b.userData.tip).applyMatrix4(b.matrixWorld)}

/* ---- for the fighting game: show one movement at an exact moment, blending from whatever was showing ---- */
export function plushSet(g,name,time,dt,fade){const p=g.userData.plush;if(!p)return false;const a=p.acts[name]||p.acts.idle;if(!a)return false;if(!p.on){p.on=new Map();if(p.cur){p.cur.stop();p.cur=null}}
 if(p.cur!==a){if(!p.on.has(a)){a.reset();a.play();a.paused=true;p.on.set(a,p.on.size?0:1)}p.cur=a;p.fd=fade||.1}
 let w=p.on.get(a);w=Math.min(1,w+dt/p.fd);p.on.set(a,w);let rest=0;for(const [k,v] of p.on)if(k!==a)rest+=v;
 for(const [k,v] of p.on){if(k===a){k.setEffectiveWeight(w);continue}const nv=rest>1e-5?v/rest*(1-w):0;if(nv<.004){k.stop();p.on.delete(k)}else{p.on.set(k,nv);k.setEffectiveWeight(nv)}}
 const d=a.getClip().duration;a.time=Math.max(0,Math.min(d-.002,time));p.mixer.update(0);return true}
export function plushDur(g,name){const p=g.userData.plush;if(!p)return 1;const a=p.acts[name];return a?a.getClip().duration:1}
export function plushBone(g,name){const p=g.userData.plush;if(!p)return null;if(!p.bones)p.bones={};if(p.bones[name]===undefined){p.bones[name]=null;p.r.traverse(o=>{if(o.userData.nm===name)p.bones[name]=o})}return p.bones[name]}
export function plushReady(id){return load(id).then(()=>true)}
/* a fighter: sized by its body, not by how far its weapon sticks out, so every bear's head is at the same height (headY) and its feet are on the floor */
export function plushFighter(id,headY,ready){const g=new T.Group();load(id).then(m=>{const r=copy(m.scene);let hd=null,ft=[];m.scene.updateMatrixWorld(true);const v=new T.Vector3();m.scene.traverse(o=>{const n=o.userData.nm;if(n==='Head')hd=o.getWorldPosition(new T.Vector3()).y;if(n==='LeftToeBase'||n==='RightToeBase'||n==='LeftFoot'||n==='RightFoot')ft.push([n,o.getWorldPosition(v).y])});
  const toe=ft.filter(f=>f[0].includes('Toe')).map(f=>f[1]),ank=ft.filter(f=>f[0].includes('Foot')).map(f=>f[1]);let y0=m.y0;if(toe.length)y0=Math.max(m.y0,Math.min(...toe)-.045);else if(ank.length)y0=Math.max(m.y0,Math.min(...ank)-.11);
  const s=hd!=null?headY/(hd-y0):1.9/m.h;r.traverse(o=>{o.userData.keep=true});r.scale.setScalar(s);r.position.y=-y0*s;g.add(r);
  const mixer=new T.AnimationMixer(r),acts={};for(const c of m.clips)acts[c.name]=mixer.clipAction(c);g.userData.plush={r,mixer,acts,cur:null,scale:s};if(ready)ready(g)}).catch(e=>{console.error(e);if(ready)ready(g)});return g}
