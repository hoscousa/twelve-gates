/* Set pieces that were made as 3D models (toy chests, street lamps, the stuffing machine...). Each level's list says
   which ones stand in the room behind the play strip. A model is fetched the first time a level needs it. */
import IDS0,{DIM,RGH,MTL} from './props/thumbs.js';
let T,gen=0,TIER=2,serial=0;const cache=new Map(),stamp=new Map();
/* how sharp the models' pictures are: 2 loads the large colour picture with its relief and shine maps, 1 the small picture with relief, 0 the small picture alone */
export function setTier(n){TIER=n}
/* a level only keeps the models it uses: the rest give their memory back, and are fetched again if a later level wants them */
export function sweep(){for(const [id,s] of stamp)if(s<serial){const p=cache.get(id);cache.delete(id);stamp.delete(id);if(p)p.then(m=>{m.geo.dispose();for(const k of['map','normalMap','roughnessMap'])if(m.mat[k])m.mat[k].dispose();m.mat.dispose()}).catch(()=>{})}}
export function nextLevel(){serial++}
function pic(url,srgb){return new Promise(ok=>new T.TextureLoader().load(url,t=>{t.flipY=false;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=8;ok(t)},undefined,()=>ok(null)))}
/* models that were made facing the wrong way for a game seen from the side have a turned copy, named _facing. Asking for the old name gets the turned one. */
const FACING={'trapdoor':1,'straight-slide':1,'laundry-chute-slide':1,'train-engine':1,'childs-bed':1,'rooftop-ground':1,'tower-top':1,'cohesive-tower-top':1};
function load(id){if(FACING[id])id+='_facing';stamp.set(id,serial);let p=cache.get(id);if(!p){p=import('./props/'+id+'.js').then(m=>{const s=atob(m.default),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u.buffer}).then(buf=>new Promise((ok,no)=>{
  const dv=new DataView(buf),hl=dv.getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,hl))),nv=h.v;let o=4+hl;
  const q=new Uint16Array(buf.slice(o,o+nv*6));o+=nv*6;const uv=new Uint16Array(buf.slice(o,o+nv*4));o+=nv*4;const nor=new Int8Array(buf.slice(o,o+nv*3));o+=nv*3+(4-(nv*3)%4)%4;
  const idx=h.i===2?new Uint16Array(buf.slice(o,o+h.t*6)):new Uint32Array(buf.slice(o,o+h.t*12)),e=[0,1,2].map(k=>h.max[k]-h.min[k]),P=new Float32Array(nv*3);
  /* stand the model on the ground, centred left to right and front to back */
  for(let i=0;i<nv;i++){P[i*3]=(q[i*3]/65535-.5)*e[0];P[i*3+1]=q[i*3+1]/65535*e[1];P[i*3+2]=(q[i*3+2]/65535-.5)*e[2]}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(nor,3,true));g.setAttribute('uv',new T.BufferAttribute(uv,2,true));g.setIndex(new T.BufferAttribute(idx,1));g.computeBoundingSphere();g.computeBoundingBox();
  /* a lighter copy of a model shares the full one's picture */
  /* ground blocks: the far, simplified copy borrows the near copy's pictures, so it fetches none of its own extras */
  const b='props/'+id.replace(/-lite$/,''),gr=/-(lo|xl)$/.exec(id),tier=gr&&gr[1]==='xl'?0:TIER;
  Promise.all([tier>1?pic(b+'-hd.webp',1):null,tier>0?pic(b+(gr&&tier<2?'-n.jpg':'-n.webp')):null,tier>1&&RGH[b.slice(6)]==null?pic(b+'-r.webp'):null]).then(([c,n,r])=>c?[c,n,r]:pic(b+'.jpg',1).then(c=>[c,n,r])).then(([c,n,r])=>{if(!c)return no(new Error('no picture'));if(gr)c.wrapS=c.wrapT=T.RepeatWrapping;
   const mat=new T.MeshStandardMaterial({map:c,roughness:r?1:(RGH[b.slice(6)]||.86),metalness:r?.6:(MTL[b.slice(6)]||0)});if(n){mat.normalMap=n;mat.normalScale=new T.Vector2(1,-1)}if(r){mat.roughnessMap=r;mat.metalnessMap=r}ok({geo:g,mat,size:e,tri:h.t})})}));
 p.catch(()=>cache.delete(id));cache.set(id,p)}return p}
/* what stands where: [model, how tall, how far back, how far apart, where the first one goes, extras]
   extras: y lifts it off the floor, w sizes it by width instead of height, wall puts it on the far wall, ry turns it, bob makes it float,
   fx keeps exact spacing and facing, for things that stand in a row such as lamp posts or the cars of a train */
const SET={
 /* 1 fresh off the needle: cotton reels, books, blocks and thimbles, the toy chest and a rail of tiny clothes on the sewing table */
 table:[['cotton-reel-platform',1.5,-3.7,13,5],['stuffing-puff',.7,-3.5,23,19],['book-stack-platform',1.5,-4.5,17,11],['toy-obstacle-props',2,-5.3,21,16],['clothes-rail-on-wheels',3.4,-7.2,31,9],['toy-chest',2.8,-7.8,37,24],['pencil-ladder',3.8,-9.8,29,14,{rz:.1}]],
 /* 2 the toy shelf: bare ledges where the bears used to sit, and the toys that were left */
 shelf:[['upper-ledge',5,0,24,8,{y:4.8,wall:1,w:1}],['upper-ledge',5,0,28,19,{y:7.6,wall:1,w:1}],['toy-obstacle-props',1.9,-4.1,19,5],['book-stack-platform',1.4,-3.8,21,14],['cotton-reel-platform',1.3,-3.7,25,24],['toy-chest',2.4,-5,27,9],['falling-crate',1.5,-6.2,29,20],['crooked-toy-tower',3.8,-7,23,15]],
 /* 3 the attic: forgotten toys, an old cage, crates, and the toy train standing on its track */
 attic:[['train-engine',2.3,-4.6,84,22,{fx:1}],['passenger-train-car',3.5,-4.6,84,18.6,{fx:1,w:1}],['open-wagon-train-car',3.4,-4.6,84,15,{fx:1,w:1}],['flatbed-train-car',3.4,-4.6,84,11.4,{fx:1,w:1}],['book-stack-platform',1.5,-4.1,23,30],['falling-crate',1.6,-5.8,19,6],['toy-chest',2.4,-6.6,29,36],['crooked-toy-tower',3.4,-7.2,31,44],['clothes-rail-on-wheels',3.2,-8.4,37,52],['bear-cage',3,-7.4,56,60],['rope-ladder',4.6,-9.4,27,12,{y:.3}],['paper-moon',2.6,-10.5,64,28,{y:7}]],
 /* 4 the garden: button trees, tufts of lost stuffing, paper clouds and cardboard houses over the fence */
 garden:[['stuffing-puff',.6,-3.5,13,8],['craft-tree',5.2,-5.8,13,6],['papier-mache-boulder',1.3,-4.1,27,18],['craft-tree',7.6,-9.6,17,11],['friendly-cloud',2.6,-12,22,12,{y:9,bob:1}],['cardboard-townhouses',9,-13,34,10,{w:1}]],
 /* 5 the kitchen: belts, crates, pantry racks, and a wall of cogs and pipes */
 kitchen:[['wall-panel',4.4,0,30,7,{y:2.8,wall:1}],['upper-ledge',5,0,38,22,{y:6.4,wall:1,w:1}],['book-stack-platform',1.4,-3.9,29,5],['stuffing-puff',.6,-3.5,19,14],['falling-crate',1.5,-4.6,23,12],['universal-conveyor-belt',5,-6.6,33,20,{w:1}],['factory-shelving-rack',5.4,-9.4,21,8]],
 /* 6 the bedroom: the child's bed, the toy chest, toys on the floor, and a sack the Baron left by the window */
 bedroom:[['teddy-bedroom',11,-8.4,900,26,{w:1}],['childs-bed',2.6,-6.2,44,10],['book-stack-platform',1.5,-4.2,23,5],['toy-obstacle-props',1.8,-4.4,29,17],['toy-chest',2.4,-4.8,31,26],['crooked-toy-tower',3.2,-7.4,37,33],['baron-sack',1.5,-4,96,62],['paper-moon',2.6,-11,70,36,{y:7.5}]],
 /* 7 the library: piles of books with their spines out, ladders against the shelves, and his sacks hidden among them */
 library:[['book-stack-platform',1.5,-3.8,11,4],['book-stack-platform',2.3,-4.6,13,9],['book-stack-platform',3.2,-6.8,17,2],['falling-crate',1.4,-5.6,37,16],['toy-chest',2.2,-5.6,47,30],['baron-sack',1.6,-4.9,44,25],['pencil-ladder',6.4,-11.2,19,7,{rz:.07}],['upper-ledge',5,0,32,20,{y:6,wall:1,w:1}]],
 /* 8 the rooftops: chimneys, more roofs, the far town, and his balloon waiting in the distance */
 roof:[['factory-chimney',4.6,-4.4,29,18],['rooftop-ground',2.4,-4.6,34,26],['factory-chimney',6.5,-6.4,36,10],['rooftop-ground',3.6,-8,21,12],['friendly-cloud',3,-18,40,8,{y:10,bob:1}],['getaway-balloon',5,-14,120,70,{y:8,bob:1}],['far-skyline',30,-34,60,20,{w:1,y:-6}],['paper-moon',4.4,-30,400,44,{y:12}]],
 /* 9 Lamplight Lane: lamp posts, the row of houses, crates on the kerb, and a sack dropped at a corner */
 street:[['village-rooftops',15,-7.4,96,40,{w:1}],['street-lamp',5.2,-3.8,22,4,{fx:1}],['falling-crate',1.4,-4.3,37,14],['baron-sack',1.5,-4.2,88,50],['craft-tree',4.6,-6.8,23,20],['cardboard-townhouses',13,-12.5,15,8,{w:1,fx:1}],['friendly-cloud',3,-20,48,16,{y:12,bob:1}],['getaway-balloon',4,-26,170,96,{y:12,bob:1}]],
 /* 10 the Night Line: lamps and luggage on the platforms, and a train standing on the far track */
 subway:[['street-lamp',4.6,-4.2,30,8],['falling-crate',1.5,-4.4,21,18],['toy-chest',2,-4.7,58,30],['baron-sack',1.7,-4.8,66,34],['flatbed-train-car',5.6,-9,120,40,{w:1,fx:1}],['open-wagon-train-car',5.6,-9,120,46.2,{w:1,fx:1}],['passenger-train-car',5.6,-9,120,52.4,{w:1,fx:1}]],
 /* 11 under the city: earth, boulders whole and broken, and a way up */
 sewer:[['papier-mache-boulder',1.7,-4.2,17,8],['broken-boulder',1.4,-4.7,23,14],['falling-crate',1.4,-4.4,64,44],['underground-earth',3.2,-6.4,19,18],['rope-ladder',5,-6.1,41,22,{y:.5}]],
 /* 12 the toy shop: bare shelves, the few toys he missed, a toy train on the floor, and the grabbing hook overhead */
 toyshop:[['upper-ledge',5,0,22,8,{y:4.6,wall:1,w:1}],['upper-ledge',5,0,26,19,{y:7.4,wall:1,w:1}],['book-stack-platform',1.4,-3.9,31,6],['toy-obstacle-props',1.9,-4.2,21,12],['toy-chest',2.4,-4.8,29,10],['crooked-toy-tower',3.6,-6.8,27,17],['flatbed-train-car',3.2,-8.4,76,40,{w:1,fx:1}],['train-engine',2.2,-8.4,76,43.6,{fx:1}],['grabbing-claw',2.6,-7,80,34,{y:6.2,bob:1}]],
 /* 13 the parcel depot: sacks riding the belts like parcels, crates, racks, and wagons at the dock */
 depot:[['teddy-warehouse',12,-8.2,900,40,{w:1}],['falling-crate',1.6,-4.2,17,20],['universal-conveyor-belt',5.4,-5,26,10,{w:1,fx:1}],['baron-sack',1.5,-5,26,10,{y:.9,fx:1}],['bear-cage',3,-7,80,52],['open-wagon-train-car',5.4,-8.6,70,30,{w:1,fx:1}],['flatbed-train-car',5.4,-8.6,70,36,{w:1,fx:1}],['factory-shelving-rack',5.6,-10.2,23,14]],
 /* 14 the steam laundry: rails of tiny bear clothes, heaps of stuffing, crates, and pipes on the wall */
 laundry:[['stuffing-puff',.7,-3.6,19,30],['clothes-rail-on-wheels',3.4,-4.8,26,8],['falling-crate',1.5,-5.4,33,16],['clothes-rail-on-wheels',3.8,-7.6,23,19],['factory-shelving-rack',5.2,-9.8,37,24],['wall-panel',4.2,0,40,14,{y:3.2,wall:1}]],
 /* 15 the factory gates: chimneys, lamps, crates of sacks, cages, and far off the crooked tower */
 gates:[['street-lamp',5,-3.8,26,4,{fx:1}],['falling-crate',1.7,-4.4,23,18],['baron-sack',1.6,-4.6,31,30],['bear-cage',3,-5.8,70,44],['papier-mache-boulder',1.5,-5.2,41,12],['factory-chimney',9,-12.5,34,12],['far-skyline',34,-36,70,30,{w:1,y:-7}],['tower-of-bearbal-whole',26,-30,900,74]],
 /* 16 the Great Stuffery: the machines, the belts, shelves of unfinished bears, and cages of stolen ones overhead */
 factory:[['stuffing-station',12,-8,900,44,{w:1}],['stuffing-puff',.5,-3.4,17,9],['falling-crate',1.5,-4.4,43,22],['clothes-rail-on-wheels',3,-5.2,42,38],['bear-stuffing-machine',5.2,-6.8,37,14],['universal-conveyor-belt',5,-5.8,51,30,{w:1}],['factory-shelving-rack',5.6,-8.8,24,26],['bear-cage',2.6,-6,44,20,{y:6.6,bob:1}],['grabbing-claw',2.6,-7.2,96,48,{y:6.4,bob:1}],['wall-panel',4.4,0,60,34,{y:3.4,wall:1}],['giant-stuffing-machine',8.4,-10.8,150,56]],
 /* ---- chapters four to six. A level names its list with "dress"; without one it takes the list for its kind of place ---- */
 /* 17 the factory roofs: chimneys, drones circling, his balloon tied up and the tower on the horizon */
 stacks:[['factory-chimney',5.4,-4.6,23,12],['factory-chimney',8,-7.4,29,6],['rooftop-ground',2.6,-5.2,37,22],['boulder-drone-lite',2.4,-9,47,30,{y:8,bob:1}],['getaway-balloon',6,-13,150,90,{y:8,bob:1}],['far-skyline',30,-34,60,20,{w:1,y:-6}],['tower-of-bearbal-whole',22,-32,900,140],['paper-moon',4.4,-30,400,44,{y:12}]],
 /* 18 the getaway: roofs falling away below, clouds, and the balloon ahead */
 getaway:[['rooftop-ground',2.6,-5,27,14],['factory-chimney',5,-6.6,33,8],['friendly-cloud',3,-9,24,10,{y:8,bob:1}],['getaway-balloon',5.5,-11,110,60,{y:9,bob:1}],['lightning-cloud-lite',3.4,-20,70,40,{y:12,bob:1}],['far-skyline',30,-34,60,20,{w:1,y:-6}],['paper-moon',4.4,-30,400,44,{y:12}]],
 /* 19 the storm road: trees, boulders, and storm clouds stacked up over the tower */
 wild:[['craft-tree',5,-5.6,21,8],['papier-mache-boulder-lite',1.6,-4.3,29,16],['craft-tree',7.4,-10,27,14],['lightning-cloud-lite',3.6,-12,34,10,{y:9,bob:1}],['lightning-cloud-charging-lite',3.2,-17,58,36,{y:11,bob:1}],['tower-of-bearbal-whole',24,-30,900,120],['far-skyline',34,-36,70,30,{w:1,y:-7}]],
 /* 20 the pass: boulders whole and broken, earth banks, drones waiting */
 pass:[['papier-mache-boulder-lite',2.2,-4.6,17,8],['broken-boulder-lite',1.6,-4,23,14],['underground-earth',3.4,-7,19,10],['papier-mache-boulder-lite',3.6,-9.6,31,20],['boulder-drone-lite',2.4,-10,41,24,{y:8,bob:1}],['craft-tree',6,-12,37,30],['tower-of-bearbal-whole',26,-30,900,110],['far-skyline',34,-36,70,30,{w:1,y:-7}]],
 /* 21 the piano bridge: pianos and books in the grass, and one cloud waiting */
 piano:[['piano-bridge-diorama',18,-12,900,70,{w:1}],['wide-piano-platform',4.4,-5.2,27,12,{w:1}],['book-stack-platform',1.6,-4.2,31,20],['craft-tree',5,-7.4,29,6],['friendly-cloud',2.8,-10,26,14,{y:8,bob:1}],['lightning-cloud-lite',3.6,-14,90,60,{y:10,bob:1}],['tower-of-bearbal-whole',28,-30,900,100],['far-skyline',34,-36,70,30,{w:1,y:-7}]],
 /* 22 the lost toy yard: heaps of forgotten toys and a rusting toy train */
 yard:[['toy-obstacle-props',2,-4.2,15,6],['cotton-reel-platform',1.5,-4,33,28],['falling-crate',1.6,-4.6,27,18],['toy-chest',2.4,-5,23,12],['book-stack-platform',1.6,-5.6,31,24],['crooked-toy-tower',3.8,-6.6,19,9],['flatbed-train-car',3.4,-8.4,64,30,{w:1,fx:1}],['train-engine',2.3,-8.4,64,33.8,{fx:1}],['street-lamp',5,-9.6,37,16],['craft-tree',6.4,-12,41,22],['tower-of-bearbal-whole',30,-30,900,90]],
 /* 23 the henchmen's camp: lanterns, crates and sacks, cages, the Sneak, and a club left lying */
 camp:[['street-lamp',4.6,-4,33,10],['falling-crate',1.6,-4.4,21,6],['cotton-reel-platform',1.4,-4,37,26],['baron-sack',1.6,-4.8,27,14],['henchman-sneak',1.7,-5.6,60,34],['brute-club',1.8,-4.3,70,48,{rz:.5}],['bear-cage',2.8,-6.2,39,20],['craft-tree',6,-9.6,29,12],['tower-of-bearbal-whole',34,-30,900,80]],
 /* 24 the gate: the foot of the tower itself */
 gate:[['street-lamp',5,-4,30,8],['falling-crate',1.7,-4.4,23,14],['baron-sack',1.6,-4.8,35,20],['papier-mache-boulder-lite',1.6,-4.3,41,34],['bear-cage',2.8,-6,47,28],['craft-tree',6,-9.6,33,4],['tower-base',14,-12,400,84],['tower-of-bearbal-whole',40,-28,900,70]],
 /* 25 inside the tower: crates, cages, racks, ladders and cog panels */
 tower:[['wall-panel',4.6,0,26,8,{y:3,wall:1}],['upper-ledge',5,0,30,20,{y:6.6,wall:1,w:1}],['falling-crate',1.6,-4.4,21,8],['book-stack-platform',1.6,-4.2,37,26],['toy-chest',2.4,-5,33,16],['bear-cage-lite',2.8,-6.4,29,12],['factory-shelving-rack',5.6,-9.6,27,6],['pencil-ladder',6,-11,23,14,{rz:.07}]],
 /* 26 the spiral ramp */
 spiral:[['wall-panel',4.6,0,26,8,{y:3,wall:1}],['falling-crate',1.6,-4.4,25,8],['toy-chest',2.4,-5,41,26],['rope-ladder',5.4,-6.4,29,12,{y:.4}],['bear-cage-lite',2.8,-6.6,37,20],['laundry-chute-slide',5,-8.6,55,30],['factory-shelving-rack',5.6,-10,31,6]],
 /* 27 the sack room: cages on the floor and cages overhead */
 sacks:[['baron-sack',1.7,-4.4,15,8],['bear-cage-lite',2.8,-5.6,13,6],['bear-cage-lite',2.6,-7.6,17,10,{y:5.6,bob:1}],['falling-crate',1.6,-4.6,29,20],['wall-panel',4.6,0,34,12,{y:3,wall:1}],['factory-shelving-rack',5.6,-10,25,4]],
 /* 28 the clockwork guard: more of them standing ready behind the path */
 guard:[['street-lamp',4.8,-4.2,31,14],['falling-crate',1.6,-4.4,27,20],['henchman-windup-lite',1.6,-5.6,23,8],['bear-cage-lite',2.8,-7,41,26],['wall-panel',4.6,0,26,8,{y:3,wall:1}],['factory-shelving-rack',5.6,-10,29,6]],
 /* 29 the crane room */
 crane:[['falling-crate',1.7,-4.4,19,6],['bear-cage-lite',2.8,-6,35,16],['grabbing-claw',3,-7,31,10,{y:6,bob:1}],['wall-panel',4.6,0,28,8,{y:3,wall:1}],['factory-shelving-rack',5.6,-9.6,27,12],['tower-top',8,-11,120,60]],
 /* 30 the storm crown: the top of the tower, with clouds and drones all round it */
 crown:[['falling-crate',1.6,-4.4,29,10],['bear-cage-lite',2.8,-6,43,22],['boulder-drone-lite',2.4,-8,31,18,{y:7.4,bob:1}],['lightning-cloud-lite',3.6,-9,23,8,{y:8,bob:1}],['tower-top',10,-10,160,60],['cohesive-tower-top',9,-13,160,140],['lightning-cloud-charging-lite',3.4,-14,37,24,{y:10,bob:1}],['far-skyline',34,-40,70,30,{w:1,y:-16}]],
 /* 31 and 32 the giant stuffing machine */
 machine:[['stuffing-puff',.7,-3.6,11,5],['universal-conveyor-belt',5,-5.6,43,30,{w:1}],['bear-stuffing-machine',5.4,-6.8,37,10],['bear-cage-lite',2.6,-6,47,20,{y:6.6,bob:1}],['factory-shelving-rack',5.6,-9.4,33,46],['giant-stuffing-machine',9,-10,60,24],['wall-panel',4.6,0,40,16,{y:3.4,wall:1}]],
 /* 33 the Baron's own room */
 top:[['stuffing-puff',.7,-3.6,17,6],['baron-cane',2.4,-4.4,90,20,{rz:.3}],['baron-sack',1.7,-4.6,29,14],['bear-cage-lite',2.6,-6,23,10,{y:6.4,bob:1}],['giant-stuffing-machine',10,-10,70,30],['wall-panel',4.6,0,30,12,{y:3.2,wall:1}]],
 /* 34 the tower coming down: pieces of it lying where they fell */
 fall:[['broken-boulder-lite',2.2,-4.6,17,8],['falling-crate',1.8,-4.4,23,12],['papier-mache-boulder-lite',2,-5.6,29,16],['tower-middle-section',9,-9,60,20,{rz:.25}],['tower-top',8,-11,90,60,{rz:-.4}],['tower-base',10,-12,120,100,{rz:.15}],['lightning-cloud-lite',3.4,-15,60,30,{y:10,bob:1}]],
 /* 35 the sky at dawn */
 sky:[['friendly-cloud',3.2,-5,17,6,{y:1.5,bob:1}],['friendly-cloud',4.6,-9,23,12,{y:4,bob:1}],['friendly-cloud',6,-16,31,4,{y:-3,bob:1}],['getaway-balloon',6,-8,200,150,{y:6,bob:1}],['lightning-cloud-lite',3.4,-12,70,50,{y:8,bob:1}],['boulder-drone-lite',2.2,-10,90,70,{y:7,bob:1}],['paper-moon',4,-30,400,60,{y:14}]],
 /* 36 home: the bed, and a bear or a rabbit on everything */
 home:[['childs-bed',2.6,-6.2,44,10],['patchwork-teddy-lite',1.4,-4.4,9,4],['patchwork-rabbit-lite',1.4,-4.9,11,8],['book-stack-platform',1.5,-4.2,23,5],['toy-obstacle-props',1.8,-4.4,29,17],['toy-chest',2.4,-4.8,31,26],['crooked-toy-tower',3.2,-7.4,37,33],['paper-moon',2.6,-11,70,36,{y:7.5}]]};
/* fetch one model for something the game draws itself, such as the train */
export function propLoad(T_,id){T=T_;return load(id)}
/* characters that stand about as scenery are the rigged figures, breathing on the spot, not a still model with its arms out */
const CHAR={'henchman-windup-lite':'windup','henchman-windup':'windup','henchman-sneak':'sneak','patchwork-teddy-lite':'teddy','patchwork-rabbit-lite':'rabbit','henchman-grunt-lite':'grunt','henchman-grunt':'grunt'};
export function setDress(T_,{L,add,U,gh,WZ,seed,figure,clear}){T=T_;const my=++gen,list=SET[L.dress]||SET[L.kind],W=L.w*U,out={n:0,ready:0,want:0,tri:0,anim:[]};
 /* a level the player made: only the models they placed, each standing behind the path where they put it */
 if(L.decor){for(const [id,x,h,z,y,sink] of L.decor){if(CHAR[id]&&figure&&z<=-2.3){const g=figure(CHAR[id],h,false);g.position.set(x,gh?gh(x):0,Math.min(z,-3.1));add(g);out.n++;out.anim.push((t,dt,px)=>g.userData.tick&&Math.abs(px-x)<20&&g.userData.tick(dt));continue}out.want++;load(id).then(m=>{if(my!==gen)return;const lane=z>-2.3,s=h/Math.max(m.size[0],m.size[1]),deep=m.size[2]*s,q=new T.Mesh(m.geo,m.mat),zz=lane?0:Math.min(z,-2.5-deep/2);q.userData.keep=true;q.castShadow=true;q.receiveShadow=true;q.scale.set(s,s,lane?Math.min(s,4.3/m.size[2]):s);q.position.set(x,lane?y:(gh?gh(x):0)-(sink||0),zz);if(zz<-6.2)q.layers.set(1);add(q);out.n++;out.ready++;out.tri+=m.tri||0}).catch(()=>{})}if(L.custom)return out}
 if(!list||!gh)return out;
 let sd=(seed+11)*48271%2147483647||7;const r=()=>{sd=sd*16807%2147483647;return sd/2147483647};
 /* nothing stands inside anything else: each piece claims its patch of floor, and a later piece that would overlap it, or a place the game
    needs clear, is nudged along or left out. Rows that must keep their spacing (lamp posts, the cars of a train) and things hung in the air claim no floor. */
 const taken=(clear||[]).map(c=>c.slice());for(const [id,x,h,z] of L.decor||[]){const d=DIM[id];if(d){const sc=h/Math.max(d[0],d[1]),hw=d[0]*sc/2+.3,dp=d[2]*sc;taken.push(z>-2.3?[x-hw,x+hw,-2.4-Math.max(0,dp/2-2.2),3]:[x-hw,x+hw,Math.min(z,-2.5-dp/2)-dp/2-.2,-2.3])}}
 for(const [id,h,z,gap,first,o={}] of list){const spots=[];for(let x=first;x<W-4;x+=o.fx?gap:gap*(.85+r()*.3))spots.push([o.fx?x:x+(r()-.5)*3,r()]);
  {const d=DIM[id.replace(/-lite$/,'')],air=o.wall||(o.y||0)>=2.5;if(d&&!air){const s=o.w?h/d[0]:h/d[1],hw=d[0]*s/2+.12,dp=d[2]*s,zz=CHAR[id]&&figure?Math.min(z,-2.9):Math.min(z,-2.7-dp/2),z0=zz-dp/2-.12,z1=zz+dp/2+.12,hit=x=>taken.some(t=>x+hw>t[0]&&x-hw<t[1]&&z1>t[2]&&z0<t[3]);
   for(let i=0;i<spots.length;i++){let at=null;if(o.fx)at=spots[i][0];else for(const dx of[0,1.5,-1.5,3,-3,4.5,-4.5])if(!hit(spots[i][0]+dx)){at=spots[i][0]+dx;break}if(at==null){spots.splice(i--,1);continue}spots[i][0]=at;taken.push([at-hw,at+hw,z0,z1])}}}
  if(!spots.length)continue;
  if(CHAR[id]&&figure){for(const [x,k] of spots){const zz=Math.min(z,-2.9),g=figure(CHAR[id],h,zz<-6.2);g.position.set(x,gh(x)+(o.y||0),zz);g.rotation.y=(o.ry||0)+(k-.5)*.9;add(g);out.n++;out.anim.push((t,dt,px)=>g.userData.tick&&Math.abs(px-x)<20&&g.userData.tick(dt))}continue}
  out.want++;
  load(id).then(m=>{if(my!==gen)return;const s=o.w?h/m.size[0]:h/m.size[1],deep=m.size[2]*s;
   for(const [x,k] of spots){const q=new T.Mesh(m.geo,m.mat);q.userData.keep=true;q.castShadow=!o.y;q.receiveShadow=true;q.scale.setScalar(s);
    const zz=o.wall?WZ+deep/2+.05:Math.min(z,-2.7-deep/2);q.position.set(x,gh(x)+(o.y||0),zz);q.rotation.set(0,(o.ry||0),o.rz||0);
    if(zz<-6.2)q.layers.set(1);add(q);out.n++;out.tri+=m.tri;if(o.bob){const y0=q.position.y,ph=k*6.283;out.anim.push(t=>{q.position.y=y0+Math.sin(t*.8+ph)*.22;q.rotation.z=Math.sin(t*.6+ph)*.05})}}
   out.ready++}).catch(()=>{out.ready++})}
 return out}
