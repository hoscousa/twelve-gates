/* The ground. Every floor, step, wall and ceiling of a level, and the deep floor running back behind the play strip,
   is laid from the ground blocks made for the game as 3D models: whole blocks, set side by side and stacked like
   building bricks, turned where that fits better, so the ground has real thickness, a real top and real ends.
   The plain boxes the game draws first stay only as a dark core that shows in the cracks between blocks. */
import {propLoad} from './props.js';
/* which block each kind of place is built from. top: what you walk on. fill: what lies under it (the same block if not said).
   wall: walls, ceilings and steps (the top block if not said). under: hidden rooms below the floor. */
const KIND={
 hub:{top:'sewing-table-ground'},table:{top:'sewing-table-ground'},shelf:{top:'sewing-table-ground'},attic:{top:'sewing-table-ground'},bedroom:{top:'sewing-table-ground'},library:{top:'sewing-table-ground'},toyshop:{top:'sewing-table-ground'},
 garden:{top:'underground-earth'},sewer:{top:'underground-earth',wall:'city-street-ground'},
 street:{top:'city-street-ground',fill:'underground-earth',under:'underground-earth'},subway:{top:'city-street-ground',fill:'underground-earth',wall:'city-street-ground'},
 roof:{top:'rooftop-ground'},wild:{top:'underground-earth'},tower:{top:'sewing-table-ground'},
 kitchen:{top:'factory-floor-ground'},laundry:{top:'factory-floor-ground'},depot:{top:'factory-floor-ground'},factory:{top:'factory-floor-ground'},
 gates:{top:'factory-floor-ground',fill:'underground-earth',under:'underground-earth'}};
/* a block that needs turning or reshaping before it can be walked on. The rooftop block has a pitched roof with its ridge
   running front to back: it is turned so the ridge runs along the path, and the pitch is eased so paws stay on the tiles. */
const TUNE={'rooftop-ground':{turn:1,eaves:.685,pitch:.2}};
const shaped=new Map(),relief=new Map();
function shape(T,id,m){let s=shaped.get(id);if(s&&s.src===m)return s;if(s&&s.geo!==s.src.geo)s.geo.dispose();const t=TUNE[id.replace(/-(lo|xl|xx)$/,'')];let g=m.geo,x=m.size[0],y=m.size[1],z=m.size[2],stack=1;
 if(t){g=g.clone();if(t.turn){g.rotateY(Math.PI/2);[x,z]=[z,x]}
  if(t.eaves){const e=t.eaves*y,p=g.attributes.position;for(let i=0;i<p.count;i++){const v=p.getY(i);if(v>e)p.setY(i,e+(v-e)*t.pitch)}p.needsUpdate=true;const ny=e+(y-e)*t.pitch;stack=e/ny;y=ny}
  g.computeBoundingBox();g.computeBoundingSphere()}
 s={geo:g,x,y,z,stack,mat:m.mat,src:m};shaped.set(id,s);return s}
/* the best way to fill a space W wide, H tall and D deep with whole blocks: lying flat or stood on end, one to three deep,
   stretched as little as possible and without using a silly number of them */
function fit(W,H,D,m,o){o=o||{};let best=null;for(const end of o.flat?[0]:[0,1])for(let nz=1;nz<=(o.maxZ||3);nz++){const s=D/(nz*m.z),ax=(end?m.y:m.x)*s,ay=(end?m.x:m.y)*s;
  for(const nx of new Set([Math.max(1,Math.floor(W/ax)),Math.ceil(W/ax)]))for(const ny of new Set([Math.max(1,Math.floor(H/ay)),Math.ceil(H/ay)])){const fx=W/(nx*ax),fy=H/(ny*ay),n=nx*ny*nz;if(n>72)continue;
   const cost=Math.abs(Math.log(fx))+Math.abs(Math.log(fy))+.012*n+(end?.12:0);if(!best||cost<best.cost)best={cost,end,nx,ny,nz,s,fx,fy,n}}}return best}
/* fill a box W wide, H tall and D deep, centred on its parent, with whole copies of one model lying flat and facing the camera:
   cotton reels to hop on, piles of books with their spines to the front, a conveyor under a belt */
export function fillBox(T,id,W,H,D){return propLoad(T,id).then(m=>{const f=fit(W,H,D,{x:m.size[0],y:m.size[1],z:m.size[2]},{flat:1,maxZ:6});if(!f)return null;
 const im=new T.InstancedMesh(m.geo,m.mat,f.n),M=new T.Matrix4(),P=new T.Vector3(),Q=new T.Quaternion(),S=new T.Vector3(f.s*f.fx,f.s*f.fy,f.s),tx=W/f.nx,ty=H/f.ny,dz=D/f.nz;let n=0;
 for(let k=0;k<f.nz;k++)for(let i=0;i<f.nx;i++)for(let j=0;j<f.ny;j++){P.set(-W/2+tx*(i+.5),H/2-ty*(j+1),-D/2+dz*(k+.5));M.compose(P,Q,S);im.setMatrixAt(n++,M)}
 im.instanceMatrix.needsUpdate=true;im.userData.keep=true;im.castShadow=im.receiveShadow=true;im.computeBoundingSphere();im.computeBoundingBox();return im})}
export function layGround(T,C){const {G,L,U,X,Y,zOf,add,gh,WZ,out:outdoors,stale,floorBoxes}=C,K=KIND[L.kind],V={n:0,tri:0,ready:false,kind:K?K.top:null,ids:[]};if(!K)return V;
 const fill=K.fill||K.top,wall=K.wall||K.top,under=K.under||fill,bases=[...new Set([K.top,fill,wall,under])],ids=[];for(const b of bases)ids.push(b+'-lo',b+'-xl');
 Promise.all(ids.map(id=>propLoad(T,id))).then(ms=>{if(stale())return;const S={};ids.forEach((id,i)=>S[id]=shape(T,id,ms[i]));
  const bag={},M4=()=>new T.Matrix4(),P=new T.Vector3(),Q=new T.Quaternion(),Sc=new T.Vector3(),E=new T.Euler(),I4=M4();
  /* one block. (x,y,z) is the middle of the bottom of the box it fills when flat; stood on end, the middle of the side it stands against */
  const put=(id,base,x,y,z,sx,sy,sz,yaw,roll)=>{P.set(x,y,z);E.set(0,yaw||0,roll||0,'ZYX');Q.setFromEuler(E);Sc.set(sx,sy,sz);const m=M4().compose(P,Q,Sc);if(base)m.premultiply(base);(bag[id]||(bag[id]=[])).push(m)};
  const flip=(i,j)=>((i*7+j*13+G.n*3)%5)<2?Math.PI:0,cover=[];
  /* one stretch of floor: a row of the top block, then rows beneath it, down past the bottom of the picture */
  const floor=(cx,W,top,q,hid,box)=>{const D=q.d,tid=(hid?under:K.top)+'-lo',mt=S[tid],s=D/mt.z,ax=mt.x*s,nx=Math.max(1,Math.round(W/ax)),tl=W/nx,hT=mt.y*s;
   for(let i=0;i<nx;i++)put(tid,null,cx-W/2+tl*(i+.5),top-hT,q.z,s*tl/ax,s,s,flip(i,0));
   const fid=(hid?under:fill)+'-xl',mf=S[fid],sf=D/mf.z,af=mf.x*sf,nf=Math.max(1,Math.round(W/af)),tf=W/nf,hF=mf.y*sf*mf.stack,need=hid?3.2:(top-Y(600))+7.4,rows=Math.max(0,Math.min(7,Math.ceil((need-hT)/hF)));
   for(let r=0;r<rows;r++)for(let i=0;i<nf;i++)put(fid,null,cx-W/2+tf*(i+.5),top-hT-(r+1)*hF,q.z,sf*tf/af,sf,sf,flip(i,r+1));
   if(box)box.userData.core=[.14,hT*.5];return hT};
  for(const b of G.solids){if(b.mat==='hide'||b.mat==='sign'||b.vis||!b.box)continue;const q=zOf(b.lm),W=b.w*U,D=q.d,cx=X(b.position.x),top=Y(b.position.y-b.h/2),isFloor=!b.angle&&b.position.y+b.h/2>=795&&W>=2.2,hid=b.flag==='under'||b.flag==='top';
   if(isFloor){const hT=floor(cx,W,top,q,hid,b.box);if(!hid)cover.push([cx-W/2,cx+W/2])}
   else{const H=b.h*U,base0=hid?under:wall,f=fit(W,H,D,S[base0+'-lo']);if(!f)continue;const id=base0+(f.n>10?'-xl':'-lo'),m=S[id],base=M4().makeTranslation(cx,Y(b.position.y),q.z);if(b.angle)base.multiply(M4().makeRotationZ(-b.angle));
    const tx=W/f.nx,ty=H/f.ny,dz=D/f.nz;for(let k=0;k<f.nz;k++)for(let i=0;i<f.nx;i++)for(let j=0;j<f.ny;j++){const z=-D/2+dz*(k+.5);
     if(f.end){const r=(i+j+k)%2;put(id,base,-W/2+tx*(i+(r?0:1)),H/2-ty*(j+.5),z,f.s*f.fy,f.s*f.fx,f.s,0,r?-Math.PI/2:Math.PI/2)}
     else put(id,base,-W/2+tx*(i+.5),H/2-ty*(j+1),z,f.s*f.fx,f.s*f.fy,f.s,flip(i+k,j))}
    b.box.userData.core=[.12,.12]}}
  for(const b of G.belts){if(!b.box||b.position.y+b.h/2<795)continue;const q=zOf(b.lm),W=b.w*U,cx=X(b.position.x);floor(cx,W,Y(b.position.y-b.h/2)-.62,q,false,b.box);b.box.userData.core=[.14,1.2];cover.push([cx-W/2,cx+W/2])}
  /* the floor running back behind the play strip, stepping up and down with it: the same blocks, row behind row */
  if(gh){const mt=S[K.top+'-lo'],s=4.46/mt.z,ax=mt.x*s,hT=mt.y*s,z0=-2.3,zf=WZ+(outdoors?14:0),nzr=Math.max(1,Math.round((z0-zf)/4.46)),dz=(z0-zf)/nzr,W0=L.w*U,mf=S[fill+'-xl'],sf=4.46/mf.z,af=mf.x*sf,hF=mf.y*sf*mf.stack;
   const runs=[];let a=-13,h=gh(-12);for(let x=-10;x<=W0+16;x+=2){const v=x>W0+13?NaN:gh(x);if(v!==h){runs.push([a,x-1,h]);a=x-1;h=v}}
   runs.forEach(([x0,x1,y],ri)=>{const W=x1-x0,nx=Math.max(1,Math.round(W/ax)),tl=W/nx,lo=Math.min(ri?runs[ri-1][2]:y,ri<runs.length-1?runs[ri+1][2]:y),step=y-lo;
    for(let k=0;k<nzr;k++){const id=K.top+(k?'-xl':'-lo'),z=z0-dz*(k+.5);for(let i=0;i<nx;i++){const x=x0+tl*(i+.5);put(id,null,x,y-hT,z,s*tl/ax,s,s*dz/4.46,flip(i+k*3,k));
      /* under it: wherever there is a drop beside this stretch, and along the front wherever the path in front is a pit */
      const pit=k===0&&!cover.some(c=>x>c[0]-.2&&x<c[1]+.2),end=step>hT+.3&&(i===0||i===nx-1),rows=pit?Math.min(6,Math.ceil(7/hF)):end?Math.min(6,Math.ceil((step-hT)/hF)):0;
      for(let r=0;r<rows;r++)put(fill+'-xl',null,x,y-hT-(r+1)*hF,z,sf*tl/af,sf,sf*dz/4.46,flip(i,r+k))}}})}
  /* build: one batch per block and stretch of level, so stretches that are off screen are not drawn */
  const CH=26;for(const id in bag){const m=S[id],mat=S[id.replace(/-x[lx]$/,'-lo')].mat,by={};for(const mx of bag[id]){const c=Math.floor(mx.elements[12]/CH);(by[c]||(by[c]=[])).push(mx)}
   for(const c in by){const im=new T.InstancedMesh(m.geo,mat,by[c].length);by[c].forEach((mx,i)=>im.setMatrixAt(i,mx));im.instanceMatrix.needsUpdate=true;im.userData.keep=true;im.castShadow=false;im.receiveShadow=true;im.computeBoundingSphere();im.computeBoundingBox();add(im);V.n+=by[c].length;V.tri+=by[c].length*m.geo.index.count/3}V.ids.push(id)}
  /* what was drawn first becomes a core, pulled in a little so it only shows in the gaps. It wears the blocks' own picture, darkened, so a gap reads as more of the same stuff and not as a hole */
  const core=new T.MeshStandardMaterial({color:0x8a8a8a,map:S[fill+'-lo'].mat.map,roughness:1});
  for(const b of G.solids.concat(G.belts)){const o=b.box,c=o&&o.userData.core;if(!c)continue;o.material=core;o.castShadow=false;const p=o.geometry.parameters;o.scale.set(Math.max(.2,1-2*c[0]/p.width),Math.max(.2,1-2*c[1]/p.height),Math.max(.2,1-2*c[0]/p.depth));for(const t of o.userData.trim||[])t.visible=false}
  for(const o of floorBoxes||[]){o.material=core;o.position.y-=.3;o.position.z-=.1}
  V.ready=true}).catch(e=>{V.err=String(e)});
 return V}
