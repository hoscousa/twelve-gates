/* Stuffery level maker: draw your own level on a grid and dress it with the stitched models.
   The level is a row of columns. Each column has a ground height (0 is a pit). On top go ledges, bubbles, checkpoints,
   bugs, the finish, and any of the stitched models as scenery behind the path. Up to four levels are kept in this browser. */
import IDS0,{DIM} from './props/thumbs.js';
/* the scrap bears are characters, not set pieces: they have a tile on the sheet after the models, and come alive on Play */
const IDS=IDS0.concat(['chainsaw','hammer','buzzsaw','harpoon','rocket','flamethrower','shotgun','cannon','piledriver','flail'].map(n=>'scrap-'+n));
const $=id=>document.getElementById(id),KEY='stuffery.maker.v1';
const KINDS=[['table','Sewing table'],['shelf','Toy shelf'],['attic','Attic'],['garden','Garden'],['kitchen','Kitchen'],['bedroom','Bedroom'],['library','Library'],['roof','Rooftops'],['street','Street at night'],['sewer','Under the city'],['toyshop','Toy shop'],['depot','Parcel depot'],['laundry','Laundry'],['gates','Factory gates'],['factory','Factory']];
const SKY={table:['#f3e2c4','#e9c79a'],shelf:['#f6d9a8','#e7b777'],attic:['#5b4a58','#8a6a5a'],garden:['#bfe6f5','#e8f5d0'],kitchen:['#f4ead6','#e6cfa8'],bedroom:['#33407a','#5a5a9a'],library:['#6b3b2a','#99603c'],roof:['#1c2452','#4a3f7a'],street:['#232a55','#514a80'],sewer:['#24372c','#3f5a44'],toyshop:['#f1c9c0','#e8a48f'],depot:['#c9b18a','#a88a5e'],laundry:['#cfe7ee','#eef6f7'],gates:['#2a2f4a','#6a4a4a'],factory:['#d9a45a','#b8763a']};
const TOOLS=[['up','Raise ground'],['down','Lower / pit'],['ledge','Ledge'],['bub','Bubble'],['cp','Checkpoint'],['bug','Bug'],['end','Finish'],['model','Models'],['erase','Erase'],['long','+ Longer'],['short','\u2212 Shorter']];
const nice=id=>{const s=id.replace(/-(platform|on-wheels|props)$/,'').replace(/^universal-/,'').replace(/-/g,' ');return s[0].toUpperCase()+s.slice(1)};
/* what a model does once you press Play, for the ones that do something */
const live=id=>{const A=(window.SF&&SF.ALIVE)||[],S2=(window.SF&&SF.SHOOTS)||[];return A.includes(id)?(/^scrap-/.test(id)?' It attacks with its weapon when you press Play.':id==='tin-robot'?' It patrols and fires a laser when you press Play.':id==='henchmen-camp'?' Two grunts come out of it when you press Play.':/cloud/.test(id)?' It follows you and strikes when you press Play.':id==='baron-mothball'?' He attacks and flies overhead throwing things when you press Play. Spools appear to throw back.':/^henchman-(grunt|windup|brute)$/.test(id)?' It patrols and attacks when you press Play.':id==='henchman-sneak'?' He throws cotton reels across the path when you press Play.':/^baron/.test(id)?' He attacks when you press Play.':' It attacks when you press Play.'):S2.includes(id)?' It shoots stuffing across the path when you press Play.':''};
const blank=n=>({name:'My level '+n,kind:'table',cols:Array(24).fill(2),items:[]});
let H={},S={slots:[null,null,null,null],cur:0},mem=null,spec=null,tool='up',model=IDS[0],msize=1,mlane=true,sc=0,cell=40,cv,cx,thumbs=null,MK=null,note='';

function loadAll(){try{const t=localStorage.getItem(KEY);if(t){const d=JSON.parse(t);if(d&&Array.isArray(d.slots))S={slots:d.slots.slice(0,4).concat([null,null,null,null]).slice(0,4),cur:Math.max(0,Math.min(3,d.cur|0))}}}catch(_){if(mem)S=mem}}
function saveAll(){S.slots[S.cur]=spec;mem=S;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(_){}}
function clean(s,n){const b=blank(n);if(!s||!Array.isArray(s.cols))return b;return {name:String(s.name||b.name).slice(0,24),kind:KINDS.some(k=>k[0]===s.kind)?s.kind:'table',cols:s.cols.slice(0,MK.MAXC).map(h=>Math.max(0,Math.min(MK.MAXH,h|0))),items:(Array.isArray(s.items)?s.items:[]).filter(i=>i&&typeof i.t==='string'&&i.c>=0).slice(0,400)}}
function pick(n){S.cur=n;spec=clean(S.slots[n],n+1);sc=0;$('mkName').value=spec.name;$('mkKind').value=spec.kind;$('mkSlot').value=String(n);say('');draw()}
function say(t){note=t;$('mkMsg').textContent=t;$('mkMsg').classList.toggle('on',!!t)}

/* ---------- drawing ---------- */
function size(){const r=cv.getBoundingClientRect(),d=Math.min(2,window.devicePixelRatio||1);if(!r.width||!r.height)return;cv.width=Math.round(r.width*d);cv.height=Math.round(r.height*d);cx.setTransform(d,0,0,d,0,0);cv._w=r.width;cv._h=r.height;cell=Math.max(22,Math.min(64,Math.floor(r.height/12.4)))}
const base=()=>cv._h-cell*1.25,X=c=>(c-sc)*cell,Yr=r=>base()-r*cell;
function thumb(id,x,y,w,h){const k=IDS.indexOf(id);if(k<0||!thumbs||!thumbs.complete||!thumbs.naturalWidth)return false;cx.drawImage(thumbs,(k%8)*96+2,(k/8|0)*96+2,92,92,x,y,w,h);return true}
function draw(){if(!cv||!spec||!cv._w)return;const W=cv._w,Hh=cv._h,N=spec.cols.length,g=cx.createLinearGradient(0,0,0,Hh),sk=SKY[spec.kind]||SKY.table;g.addColorStop(0,sk[0]);g.addColorStop(1,sk[1]);cx.fillStyle=g;cx.fillRect(0,0,W,Hh);
 const c0=Math.max(0,Math.floor(sc)),c1=Math.min(N,Math.ceil(sc+W/cell)+1);
 /* grid */
 cx.strokeStyle='rgba(23,16,13,.10)';cx.lineWidth=1;cx.beginPath();for(let c=c0;c<=c1;c++){cx.moveTo(X(c)+.5,0);cx.lineTo(X(c)+.5,Hh)}for(let r=0;r<=11;r++){cx.moveTo(0,Yr(r)+.5);cx.lineTo(W,Yr(r)+.5)}cx.stroke();
 /* the models stand behind the path */
 const models=lane=>{for(const i of spec.items)if(i.t==='m'&&!i.lane===!lane&&i.c>=c0-6&&i.c<=c1+6){const s=[2,3.3,5][i.s|0]*cell,gy=Yr(spec.cols[i.c]||2),x=X(i.c)+cell/2-s/2;cx.globalAlpha=lane?1:.55;if(!thumb(i.id,x,gy-s,s,s)){cx.fillStyle='#c9a36e';cx.fillRect(x+s*.2,gy-s*.8,s*.6,s*.8)}cx.globalAlpha=1;if(live(i.id)&&(lane?!/stuffing-machine/.test(i.id):true)){const bx=x+s-cell*.2,by=gy-s+cell*.2;cx.fillStyle='#d9485a';cx.beginPath();cx.arc(bx,by,cell*.2,0,6.3);cx.fill();cx.fillStyle='#fff';cx.font='900 '+Math.round(cell*.3)+'px system-ui,sans-serif';cx.textAlign='center';cx.textBaseline='middle';cx.fillText('!',bx,by+1);cx.textAlign='left';cx.textBaseline='alphabetic'}}};models(false);
 /* the ground and the pits */
 for(let c=c0;c<c1;c++){const h=spec.cols[c],x=X(c);if(h){const y=Yr(h);cx.fillStyle='#9a6234';cx.fillRect(x,y,cell+.5,Hh-y);cx.fillStyle='#6cbf52';cx.fillRect(x,y,cell+.5,Math.max(4,cell*.14));cx.strokeStyle='rgba(255,244,220,.75)';cx.setLineDash([cell*.14,cell*.12]);cx.beginPath();cx.moveTo(x+2,y+cell*.34);cx.lineTo(x+cell-2,y+cell*.34);cx.stroke();cx.setLineDash([])}
  else{cx.fillStyle='#7a3fd0';cx.fillRect(x,Yr(0),cell+.5,Hh);cx.fillStyle='#c9a0ff';cx.beginPath();cx.moveTo(x,Yr(0));for(let k=0;k<=4;k++)cx.lineTo(x+k*cell/4,Yr(0)-(k&1?cell*.18:0));cx.lineTo(x+cell,Yr(0));cx.fill()}}
 models(true);
 /* the things on top */
 for(const i of spec.items){if(i.c<c0-1||i.c>c1)continue;const x=X(i.c),gy=Yr(spec.cols[i.c]||0),m=x+cell/2;
  if(i.t==='ledge'){cx.fillStyle='#e2b877';cx.fillRect(x,Yr(i.r),cell+.5,cell*.3);cx.strokeStyle='#17100d';cx.lineWidth=1.5;cx.strokeRect(x+.5,Yr(i.r)+.5,cell,cell*.3)}
  else if(i.t==='bub'){cx.fillStyle='rgba(255,255,255,.55)';cx.strokeStyle='#fff';cx.lineWidth=2;cx.beginPath();cx.arc(m,Yr(i.r)-cell*.45,cell*.26,0,6.3);cx.fill();cx.stroke()}
  else if(i.t==='cp'){cx.strokeStyle='#17100d';cx.lineWidth=3;cx.beginPath();cx.moveTo(m,gy);cx.lineTo(m,gy-cell*1.3);cx.stroke();cx.fillStyle='#ffd04a';cx.beginPath();cx.moveTo(m,gy-cell*1.3);cx.lineTo(m+cell*.55,gy-cell*1.05);cx.lineTo(m,gy-cell*.8);cx.fill()}
  else if(i.t==='bug'){cx.fillStyle='#d9485a';cx.beginPath();cx.arc(m,gy-cell*.24,cell*.26,3.14,0);cx.fill();cx.fillStyle='#17100d';for(const dx of[-.1,.1]){cx.beginPath();cx.arc(m+dx*cell,gy-cell*.3,cell*.04,0,6.3);cx.fill()}}
  else if(i.t==='end'){cx.strokeStyle='#17100d';cx.lineWidth=cell*.12;cx.beginPath();cx.arc(m,gy-cell*.6,cell*.42,0,6.3);cx.stroke();cx.strokeStyle='#ffd04a';cx.lineWidth=cell*.06;cx.beginPath();cx.arc(m,gy-cell*.6,cell*.42,0,6.3);cx.stroke()}}
 /* where the bear starts */
 if(c0===0){const m=X(0)+cell*.8,gy=Yr(spec.cols[0]);cx.fillStyle='#c98a4b';cx.beginPath();cx.arc(m,gy-cell*.42,cell*.3,0,6.3);cx.arc(m-cell*.22,gy-cell*.68,cell*.12,0,6.3);cx.arc(m+cell*.22,gy-cell*.68,cell*.12,0,6.3);cx.fill();cx.fillStyle='#17100d';for(const dx of[-.1,.1]){cx.beginPath();cx.arc(m+dx*cell,gy-cell*.46,cell*.035,0,6.3);cx.fill()}}
 /* the end of the level */
 if(c1>=N){cx.fillStyle='rgba(23,16,13,.35)';cx.fillRect(X(N),0,W,Hh)}
 $('mkL').disabled=sc<=0;$('mkR').disabled=sc>=maxSc()}
const maxSc=()=>Math.max(0,spec.cols.length+1-cv._w/cell);
function scroll(d){sc=Math.max(0,Math.min(maxSc(),sc+d));draw()}

/* ---------- changing the level ---------- */
function act(c,r){const N=spec.cols.length;if(c<0||c>=N){if(c>=N&&tool!=='short')grow(4);return}const it=spec.items,at=(t,rr)=>it.findIndex(i=>i.t===t&&i.c===c&&(rr==null||i.r===rr));say('');
 if(tool==='up')spec.cols[c]=Math.min(MK.MAXH,spec.cols[c]+1);
 else if(tool==='down'){if(c<2&&spec.cols[c]<=1){say('The first two columns need ground: the bear starts there.');return}spec.cols[c]=Math.max(0,spec.cols[c]-1)}
 else if(tool==='ledge'||tool==='bub'){const rr=Math.max(1,Math.min(11,r)),k=at(tool,rr);if(k>=0)it.splice(k,1);else it.push({t:tool,c,r:rr})}
 else if(tool==='cp'||tool==='bug'){if(!spec.cols[c]){say('That needs ground under it.');return}const k=at(tool);if(k>=0)it.splice(k,1);else it.push({t:tool,c})}
 else if(tool==='end'){if(!spec.cols[c]){say('The finish needs ground under it.');return}for(let k=it.length-1;k>=0;k--)if(it[k].t==='end')it.splice(k,1);it.push({t:'end',c})}
 else if(tool==='model'){const k=at('m');if(k>=0&&it[k].id===model&&(it[k].s|0)===msize)it.splice(k,1);else{if(k>=0)it.splice(k,1);const d=DIM[model]||[1,1,1],u=[1.6,2.8,4.6][msize]/Math.max(d[0],d[1]),o={t:'m',c,id:model,s:msize};if(mlane){if(!spec.cols[c]){say('Something to stand on needs ground under it.');return}o.lane=1;o.w=Math.round(d[0]*u/.02);o.h=Math.round(d[1]*u/.02);if(o.h>130)say('That is taller than the bear can jump. Add ledges, or it is a wall.')}it.push(o)}}
 else if(tool==='erase'){let k=it.findIndex(i=>i.c===c&&(i.t==='ledge'||i.t==='bub')&&Math.abs(i.r-r)<=1);if(k<0)for(let j=it.length-1;j>=0;j--)if(it[j].c===c){k=j;break}if(k>=0)it.splice(k,1)}
 saveAll();draw()}
function grow(n){if(spec.cols.length>=MK.MAXC){say('That is as long as a level can be.');return}const h=spec.cols[spec.cols.length-1]||2;for(let i=0;i<n&&spec.cols.length<MK.MAXC;i++)spec.cols.push(h);saveAll();draw()}
function shrink(n){const N=Math.max(8,spec.cols.length-n);spec.cols.length=N;spec.items=spec.items.filter(i=>i.c<N);saveAll();sc=Math.min(sc,maxSc());draw()}
function setTool(t){if(t==='long'){grow(4);scroll(4);return}if(t==='short'){shrink(4);return}if(t==='model'){openPick();return}tool=t;paint()}
function paint(){for(const b of $('mkTools').children){const on=b.dataset.t===tool;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false')}const mb=$('mkTools').querySelector('[data-t=model]');if(mb)mb.textContent='Models: '+nice(model)}
function openPick(){const g=$('mkGrid');if(!g.children.length){const rows=Math.ceil(IDS.length/8);IDS.map((id,k)=>[id,k]).sort((a,b)=>(live(b[0])?1:0)-(live(a[0])?1:0)||a[1]-b[1]).forEach(([id,k])=>{const b=document.createElement('button');b.type='button';b.className='mkm';b.dataset.id=id;b.title=nice(id);b.setAttribute('aria-label',nice(id));const p=document.createElement('span');p.className='mkp';p.style.backgroundImage="url('props/thumbs.webp')";p.style.backgroundSize='800% auto';p.style.backgroundPosition=((k%8)/7*100)+'% '+((k/8|0)/Math.max(1,rows-1)*100)+'%';const t=document.createElement('span');t.textContent=nice(id);b.append(p,t);g.append(b)})}
 for(const b of g.children)b.classList.toggle('on',b.dataset.id===model);for(const b of $('mkSizes').children)b.classList.toggle('on',+b.dataset.s===msize);for(const b of $('mkWhere').children)b.classList.toggle('on',(b.dataset.l==='1')===mlane);$('mkPick').classList.add('on')}

/* ---------- playing it ---------- */
function play(){spec.name=($('mkName').value||'').trim()||spec.name;saveAll();if(!spec.items.some(i=>i.t==='end'))say('Tip: no finish placed, so it goes at the far end.');H.play(JSON.parse(JSON.stringify(spec)))}

export const Maker={
 init(h){H=h;MK=h.MK;cv=$('mkCv');cx=cv.getContext('2d');thumbs=new Image();thumbs.onload=()=>draw();thumbs.src='props/thumbs.webp';
  for(const [k,n] of KINDS){const o=document.createElement('option');o.value=k;o.textContent=n;$('mkKind').append(o)}for(let i=0;i<4;i++){const o=document.createElement('option');o.value=String(i);o.textContent='Level '+(i+1);$('mkSlot').append(o)}
  for(const [t,n] of TOOLS){const b=document.createElement('button');b.type='button';b.className='mkb';b.dataset.t=t;b.textContent=n;b.onclick=()=>{H.sfx&&H.sfx('ui');setTool(t)};$('mkTools').append(b)}
  for(const [s,n] of [[0,'Small'],[1,'Medium'],[2,'Large']]){const b=document.createElement('button');b.type='button';b.className='mkb';b.dataset.s=String(s);b.textContent=n;b.onclick=()=>{msize=s;for(const q of $('mkSizes').children)q.classList.toggle('on',+q.dataset.s===msize)};$('mkSizes').append(b)}
  for(const [l,n] of [['1','In the path: stand on it'],['0','Behind the path: scenery']]){const b=document.createElement('button');b.type='button';b.className='mkb';b.dataset.l=l;b.textContent=n;b.onclick=()=>{mlane=l==='1';for(const q of $('mkWhere').children)q.classList.toggle('on',(q.dataset.l==='1')===mlane)};$('mkWhere').append(b)}
  $('mkGrid').addEventListener('click',e=>{const b=e.target.closest('.mkm');if(!b)return;model=b.dataset.id;tool='model';$('mkPick').classList.remove('on');paint();say('Tap a column to put '+nice(model).toLowerCase()+(mlane?' in the path.':' behind the path.')+' Tap it again to take it away.'+live(model))});
  $('mkPickX').onclick=()=>$('mkPick').classList.remove('on');$('mkBack').onclick=()=>{saveAll();H.menu()};$('mkPlay').onclick=play;$('mkL').onclick=()=>scroll(-4);$('mkR').onclick=()=>scroll(4);
  $('mkName').addEventListener('change',()=>{spec.name=($('mkName').value||'').trim().slice(0,24)||spec.name;saveAll()});$('mkKind').addEventListener('change',()=>{spec.kind=$('mkKind').value;saveAll();draw()});$('mkSlot').addEventListener('change',()=>{saveAll();pick(+$('mkSlot').value);saveAll()});
  /* a tap places; a sideways drag slides the view */
  let dn=null;cv.addEventListener('pointerdown',e=>{dn={x:e.clientX,y:e.clientY,sc,mv:false,id:e.pointerId};try{cv.setPointerCapture(e.pointerId)}catch(_){}});
  cv.addEventListener('pointermove',e=>{if(!dn||e.pointerId!==dn.id)return;const dx=e.clientX-dn.x;if(Math.abs(dx)>10||dn.mv){dn.mv=true;sc=Math.max(0,Math.min(maxSc(),dn.sc-dx/cell));draw()}});
  const up=e=>{if(!dn||e.pointerId!==dn.id)return;const d=dn;dn=null;if(d.mv)return;const r=cv.getBoundingClientRect();act(Math.floor(sc+(e.clientX-r.left)/cell),Math.round((base()-(e.clientY-r.top))/cell))};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',()=>{dn=null});
  cv.addEventListener('wheel',e=>{e.preventDefault();scroll((Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)/cell)},{passive:false});addEventListener('resize',()=>{if($('maker').classList.contains('on')){size();draw()}})},
 /* open the maker; after a test play, results tells the player how it went */
 open(results){loadAll();H.show('maker');size();pick(S.cur);paint();if(results)say(results);requestAnimationFrame(()=>{size();draw()})},
 get spec(){return spec},get state(){return {tool,model,msize,mlane,sc,cell,slot:S.cur,note}},act,setTool,scroll,models:IDS};
