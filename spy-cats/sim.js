/* Spy Cats: the rules of the game. Pure logic with no drawing and no network.
   A solo game or the host of an online game runs this; everyone else just draws what it reports. */
const SC=(()=>{
const ITEMS=['passport','cash','key','plans'];
const TRAPS=[
 {id:'spring',on:'f',fix:'pliers',n:2,name:'Spring glove'},{id:'cracker',on:'f',fix:'pistol',n:2,name:'Firecracker'},
 {id:'bomb',on:'f',fix:'extinguisher',n:1,name:'Bomb',ko:8,cost:30,splash:.34},{id:'gas',on:'f',fix:'mask',n:1,name:'Sleeping gas',ko:10,cost:15},
 {id:'bucket',on:'d',fix:'umbrella',n:2,name:'Water bucket'},{id:'zap',on:'d',fix:'scissors',n:2,name:'Zap wire'},{id:'anvil',on:'d',fix:'helmet',n:1,name:'Anvil'},
 {id:'mouse',on:'p',fix:'broom',n:2,name:'Mousetrap'},{id:'alarm',on:'r',fix:null,n:1,name:'Time bomb'}];
const STASH=TRAPS.length,FIX=TRAPS.filter(t=>t.fix).map(t=>t.fix);
const FURN=['desk','cabinet','shelf','safe','tank','tree','crate','clock'];
const DOORPT={l:[.05,.56],r:[.95,.56],u:[.5,.17],d:[.5,.97]},OPP={l:'r',r:'l',u:'d',d:'u'},ARRIVE={l:[.88,.56],r:[.12,.56],u:[.5,.9],d:[.5,.24]};
const FIXPT=[.34,.2],EXITPT=[.5,.2];
const rng=seed=>{let s=(seed>>>0)||1;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}};
const shuffle=(a,R)=>{for(let i=a.length-1;i>0;i--){const j=(R()*(i+1))|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const ekey=(a,b)=>Math.min(a,b)+'-'+Math.max(a,b);

function build(seed,n){
 const R=rng(seed),[W,H]=n<=2?[4,2]:[4,3],N=W*H,rooms=[];
 for(let i=0;i<N;i++)rooms.push({i,cx:i%W,cy:(i/W)|0,door:{l:-1,r:-1,u:-1,d:-1},furn:[],fix:null,wall:(R()*6)|0,exit:false});
 const link=(a,b)=>{const A=rooms[a],B=rooms[b];if(B.cy===A.cy){if(B.cx>A.cx){A.door.r=b;B.door.l=a}else{A.door.l=b;B.door.r=a}}else if(B.cy>A.cy){A.door.d=b;B.door.u=a}else{A.door.u=b;B.door.d=a}};
 const nb=i=>{const o=[],x=i%W,y=(i/W)|0;if(x>0)o.push(i-1);if(x<W-1)o.push(i+1);if(y>0)o.push(i-W);if(y<H-1)o.push(i+W);return o};
 const seen=[(R()*N)|0];while(seen.length<N){const a=seen[(R()*seen.length)|0],c=nb(a).filter(b=>!seen.includes(b));if(!c.length)continue;const b=c[(R()*c.length)|0];link(a,b);seen.push(b)}
 for(let k=0;k<Math.ceil(N/3);k++){const a=(R()*N)|0,c=nb(a);link(a,c[(R()*c.length)|0])}
 const top=rooms.filter(r=>r.cy===0),ex=top[(R()*top.length)|0];ex.exit=true;
 const SPOTS=[[.19,.12],[.81,.12],[.13,.74],[.87,.74]],furn=[];
 for(const r of rooms){const sp=shuffle(SPOTS.slice(),R).slice(0,2+(R()<.55?1:0));for(const [x,y] of sp){const f={id:furn.length,room:r.i,x,y,type:FURN[(R()*FURN.length)|0],item:null,trap:null,by:-1};furn.push(f);r.furn.push(f.id)}}
 const pool=shuffle(furn.map(f=>f.id),R);['case',...ITEMS].forEach((it,k)=>{furn[pool[k]].item=it});
 const rs=shuffle(rooms.map(r=>r.i),R);FIX.forEach((f,k)=>{rooms[rs[k]].fix=f});
 return{W,H,rooms,furn,exit:ex.i};
}
function newGame(seed,seats,lv){
 const w=build(seed,seats.length),R=rng((seed^0x9e3779b9)>>>0),starts=shuffle(w.rooms.map(r=>r.i).filter(i=>i!==w.exit),R),clock0=seats.length<=2?300:seats.length===3?400:480;
 const cats=seats.map((s,k)=>({seat:k,name:s.name,bot:!!s.bot,room:starts[k%starts.length],x:.4+.2*R(),y:.6,dir:1,hold:null,fix:null,kit:TRAPS.map(t=>t.n),st:4,clock:clock0,ko:0,safe:2,out:false,won:false,swing:0,cool:0,busy:0,walk:0,mem:null}));
 return{t:0,w,cats,bag:[],alarms:[],dt:{},fl:[],ev:[],over:false,winner:-1,seed,lv:lv===0||lv===2?lv:1,R:rng((seed*7+13)>>>0)};
}
const ev=(g,k,o)=>g.ev.push(Object.assign({k},o||{}));
function scatter(g,c){   // whatever a cat was carrying gets tucked into furniture nearby
 if(!c.hold)return;const w=g.w,here=w.rooms[c.room].furn.map(i=>w.furn[i]).filter(f=>!f.item),any=here.length?here:w.furn.filter(f=>!f.item);
 if(any.length){const f=any[(g.R()*any.length)|0];f.item=c.hold}else if(c.hold!=='case')g.bag=g.bag.filter(x=>x!==c.hold);
 c.hold=null;
}
function knock(g,c,cause,by,ko,cost){
 if(c.ko>0||c.out)return;ko=ko||6;cost=cost||15;c.ko=ko;c.clock-=cost;c.st=0;c.fix=null;scatter(g,c);ev(g,'ko',{seat:c.seat,room:c.room,cause,by:by===undefined?-1:by,ko,cost});
 if(c.mem){for(const i of g.w.rooms[c.room].furn)delete c.mem.seen[i];c.mem.know={};c.mem.calm=12;c.mem.angry=0}
 if(cause==='bonk'&&by>=0&&g.cats[by].mem)g.cats[by].mem.calm=8;
}
function search(g,c,f){
 c.busy=.35;const m=c.mem;if(m)m.seen[f.id]=1;
 if(f.trap){const t=TRAPS.find(x=>x.id===f.trap),by=f.by;f.trap=null;f.by=-1;for(const o of g.cats)if(o.mem){delete o.mem.mine[f.id];delete o.mem.sus['f'+f.id]}if(c.fix===t.fix){c.fix=null;ev(g,'disarm',{seat:c.seat,room:c.room,trap:t.id})}else{knock(g,c,t.id,by,t.ko,t.cost);if(t.splash)for(const o of g.cats)if(o!==c&&!o.out&&o.ko<=0&&o.safe<=0&&o.room===c.room&&d2(o.x,o.y,f.x,f.y+.1)<t.splash)knock(g,o,t.id,by,t.ko,t.cost)}return}
 const it=f.item;let got=null;
 if(it){
  if(c.hold==='case'&&it!=='case'){g.bag.push(it);f.item=null;got=it}
  else if(!c.hold){c.hold=it;f.item=null;got=it}
  else if(it==='case'){const y=c.hold;c.hold='case';f.item=null;if(!g.bag.includes(y))g.bag.push(y);got='case'}
  else{f.item=c.hold;c.hold=it;got=it}
 }
 if(m){for(const k in m.know)if(m.know[k]===f.id)delete m.know[k];if(f.item)m.know[f.item]=f.id;if(got)delete m.know[got];m.last=f.id}
 ev(g,got?'found':'empty',{seat:c.seat,room:c.room,item:got,f:f.id});
}
function pass(g,c,side){
 const w=g.w,to=w.rooms[c.room].door[side],k=ekey(c.room,to),tr=g.dt[k];
 if(tr&&c.safe<=0&&tr.by!==c.seat){const t=TRAPS.find(x=>x.id===tr.id);delete g.dt[k];for(const o of g.cats)if(o.mem)delete o.mem.sus[k];if(c.fix===t.fix){c.fix=null;ev(g,'disarm',{seat:c.seat,room:c.room,trap:t.id})}else{knock(g,c,t.id,tr.by,t.ko,t.cost);return}}
 c.room=to;c.x=ARRIVE[side][0];c.y=ARRIVE[side][1];ev(g,'door',{seat:c.seat,room:to});
}
const d2=(ax,ay,bx,by)=>Math.hypot(ax-bx,(ay-by)*.8);
function act(g,c,kit){
 const w=g.w,r=w.rooms[c.room],fs=r.furn.map(i=>w.furn[i]);let nf=null,nd=9;for(const f of fs){const d=d2(c.x,c.y,f.x,f.y+.1);if(d<nd){nd=d;nf=f}}
 if(kit>=0&&kit<STASH){const t=TRAPS[kit];if(c.kit[kit]<=0){ev(g,'none',{seat:c.seat});return}
  if(t.on==='f'){if(nf&&nd<.24){nf.trap=t.id;nf.by=c.seat;c.kit[kit]--;c.busy=.4;if(c.mem)c.mem.mine[nf.id]=1;ev(g,'set',{seat:c.seat,room:c.room,trap:t.id})}else ev(g,'far',{seat:c.seat})}
  else if(t.on==='d'){let bs=null,bd=9;for(const s in DOORPT){if(r.door[s]<0)continue;const d=d2(c.x,c.y,DOORPT[s][0],DOORPT[s][1]);if(d<bd){bd=d;bs=s}}
   if(bs&&bd<.26){g.dt[ekey(c.room,r.door[bs])]={id:t.id,by:c.seat};c.kit[kit]--;c.busy=.4;ev(g,'set',{seat:c.seat,room:c.room,trap:t.id})}else ev(g,'far',{seat:c.seat})}
  else if(t.on==='p'){g.fl.push({room:c.room,x:+c.x.toFixed(3),y:+c.y.toFixed(3),by:c.seat,id:t.id});c.kit[kit]--;c.busy=.4;ev(g,'set',{seat:c.seat,room:c.room,trap:t.id})}
  else{g.alarms.push({room:c.room,t:8,by:c.seat});c.kit[kit]--;c.busy=.4;ev(g,'set',{seat:c.seat,room:c.room,trap:t.id})}
  return}
 if(kit===STASH){if(nf&&nd<.24&&!nf.item&&c.hold){nf.item=c.hold;c.hold=null;c.busy=.35;if(c.mem)c.mem.know[nf.item]=nf.id;ev(g,'stash',{seat:c.seat,room:c.room})}else ev(g,'far',{seat:c.seat});return}
 let foe=null,fd=9;for(const o of g.cats){if(o===c||o.out||o.ko>0||o.room!==c.room)continue;const d=d2(c.x,c.y,o.x,o.y);if(d<fd){fd=d;foe=o}}
 if(foe&&fd<.17&&fd<=nd){if(c.cool>0)return;c.swing=.3;c.cool=.5;c.dir=foe.x>=c.x?1:-1;ev(g,'bonk',{seat:c.seat,room:c.room,hit:foe.safe<=0});if(foe.safe<=0){foe.st-=1;if(foe.mem)foe.mem.angry=5;if(foe.st<=0)knock(g,foe,'bonk',c.seat)}return}
 const atExit=r.exit&&d2(c.x,c.y,EXITPT[0],EXITPT[1])<.17;
 if(atExit&&c.hold==='case'&&g.bag.length===4){c.won=true;g.over=true;g.winner=c.seat;ev(g,'win',{seat:c.seat});return}
 const xd=r.fix&&c.fix!==r.fix?d2(c.x,c.y,FIXPT[0],FIXPT[1]):9;
 if(xd<.16&&xd<nd){c.fix=r.fix;c.busy=.25;ev(g,'fix',{seat:c.seat,room:c.room,fix:r.fix});return}
 if(nf&&nd<.22){search(g,c,nf);return}
 if(xd<.16){c.fix=r.fix;c.busy=.25;ev(g,'fix',{seat:c.seat,room:c.room,fix:r.fix});return}
 if(atExit){ev(g,'guard',{seat:c.seat,room:c.room});return}
 if(c.cool<=0){c.swing=.3;c.cool=.5;ev(g,'swish',{seat:c.seat,room:c.room})}
}
/* ---------- computer cats ---------- */
function route(w,from,to,avoid){if(from===to)return null;const prev={},q=[from];prev[from]=[-1,''];while(q.length){const a=q.shift();if(a===to)break;for(const s in w.rooms[a].door){const b=w.rooms[a].door[s];if(b<0||prev[b]||(avoid&&avoid[ekey(a,b)]))continue;prev[b]=[a,s];q.push(b)}}
 if(!prev[to])return avoid?route(w,from,to,null):null;let n=to;while(prev[n][0]!==from)n=prev[n][0];return prev[n][1]}
function hops(w,from,to){const d={};d[from]=0;const q=[from];while(q.length){const a=q.shift();if(a===to)return d[a];for(const s in w.rooms[a].door){const b=w.rooms[a].door[s];if(b>=0&&d[b]===undefined){d[b]=d[a]+1;q.push(b)}}}return 99}
function think(g,c,dt){
 const w=g.w,m=c.mem||(c.mem={seen:{},know:{},mine:{},dm:{},sus:{},er:null,calm:0,angry:0,t:.6,plan:-1,last:-1}),I={mx:0,my:0,a:false,kit:-1};m.t-=dt;
 const go=(x,y)=>{const dx=x-c.x,dy=y-c.y,d=Math.hypot(dx,dy);if(d>.02){I.mx=dx/d;I.my=dy/d}return d};
 const foe=g.cats.find(o=>o!==c&&!o.out&&o.ko<=0&&o.safe<=0&&o.room===c.room);
 m.calm-=dt;m.angry-=dt;
 if(foe&&(foe.hold==='case'||(d2(c.x,c.y,foe.x,foe.y)<.28&&m.calm<=0&&(foe.hold||m.angry>0||(g.lv>0&&c.hold!=='case'))))){const d=go(foe.x,foe.y);if(d<.14){I.mx=I.my=0;if(c.cool<=0&&m.t<=0){I.a=true;m.t=[.75,.3,.12][g.lv]+g.R()*.4}}return I}
 if(m.lr!==c.room){m.came=m.lr;m.lr=c.room;   // just came through a door: maybe leave something behind
  if(m.came!==undefined&&w.rooms[c.room].door&&Object.values(w.rooms[c.room].door).includes(m.came)&&g.R()<[.05,.12,.22][g.lv]){const ks=[];TRAPS.forEach((t,i)=>{if((t.on==='p'||t.on==='d')&&c.kit[i]>0)ks.push(i)});
   if(ks.length){const k=ks[(g.R()*ks.length)|0];if(TRAPS[k].on==='d'&&g.dt[ekey(c.room,m.came)])return I;I.a=true;I.kit=k;m.t=.5;return I}}}
 if(m.plan>=0){   // just searched somewhere quiet: leave a surprise behind
  const f=w.furn[m.plan];m.plan=-1;const ks=[];TRAPS.forEach((t,i)=>{if(t.on==='f'&&c.kit[i]>0)ks.push(i)});const k=ks.length?ks[(g.R()*ks.length)|0]:0;if(f&&f.room===c.room&&!f.trap&&!f.item&&c.kit[k]>0&&d2(c.x,c.y,f.x,f.y+.1)<.22){I.a=true;I.kit=k;m.t=.5;return I}}
 let tr=-1,tx=.5,ty=.5,what='';
 if(c.hold==='case'&&g.bag.length===4){tr=w.exit;tx=EXITPT[0];ty=EXITPT[1]+.03;what='exit'}
 else{
  let want=-1;
  if(m.er){const f=w.furn[m.er.f];if(!f.trap||m.er.need!==TRAPS.find(x=>x.id===f.trap).fix)m.er=null}
  if(m.er)want=m.er.f;
  else if(c.hold!=='case'&&m.know.case!==undefined)want=m.know.case;
  else if(c.hold==='case')for(const it of ITEMS)if(!g.bag.includes(it)&&m.know[it]!==undefined){want=m.know[it];break}
  if(want<0){let bd=99;for(const f of w.furn){if(m.seen[f.id]||m.mine[f.id])continue;const d=hops(w,c.room,f.room)*2+(f.room===c.room?d2(c.x,c.y,f.x,f.y):1);if(d<bd){bd=d;want=f.id}}}
  if(want<0){const thief=g.cats.find(o=>o!==c&&!o.out&&o.hold);if(thief){tr=thief.room;tx=thief.x;ty=thief.y;what='cat'}else{m.seen={};return I}}
  else{const f=w.furn[want];tr=f.room;tx=f.x;ty=Math.max(.2,f.y+.1);what='f';
   if(f.trap&&f.by!==c.seat){const k='f'+f.id;if(m.sus[k]===undefined)m.sus[k]=g.R()<[.15,.45,.8][g.lv];const need=TRAPS.find(x=>x.id===f.trap).fix;
    if(m.sus[k]&&c.fix!==need){const fr=w.rooms.find(r=>r.fix===need);if(fr){m.er={f:f.id,need};tr=fr.i;tx=FIXPT[0];ty=FIXPT[1]+.02;what='fix'}}}}
 }
 if(c.room!==tr){const av={};for(const k in g.dt){if(g.dt[k].by===c.seat)continue;if(m.sus[k]===undefined)m.sus[k]=g.R()<[.15,.45,.8][g.lv];if(m.sus[k])av[k]=1}
  const s=route(w,c.room,tr,av);if(!s)return I;const p=DOORPT[s],d=go(p[0],p[1]);if(d<.07){I.mx=s==='l'?-1:s==='r'?1:0;I.my=s==='u'?-1:s==='d'?1:0}return I}
 const d=go(tx,ty);if(d<.07&&what!=='cat'){I.mx=I.my=0;const at=what+tr+'/'+tx+'/'+ty;if(m.at!==at){m.at=at;m.t=Math.max(m.t,[1.9,.9,.3][g.lv])}if(m.t<=0){I.a=true;m.t=[.95,.55,.4][g.lv];if(what==='f'&&g.R()<[.08,.22,.4][g.lv])m.plan=-2}}
 return I;
}
function step(g,inputs,dt){
 if(g.over)return;g.t+=dt;const w=g.w;
 for(const c of g.cats){
  if(c.out)continue;
  c.clock-=dt;if(c.clock<=0){c.clock=0;c.out=true;scatter(g,c);ev(g,'out',{seat:c.seat});continue}
  if(c.ko>0){c.ko-=dt;if(c.ko<=0){c.ko=0;c.safe=2.5;c.st=4}continue}
  c.safe=Math.max(0,c.safe-dt);c.cool=Math.max(0,c.cool-dt);c.swing=Math.max(0,c.swing-dt);c.st=Math.min(4,c.st+dt*.12);
  if(c.busy>0){c.busy-=dt;continue}
  const I=c.bot?think(g,c,dt):(inputs[c.seat]||{});let mx=+I.mx||0,my=+I.my||0;const l=Math.hypot(mx,my);if(l>1){mx/=l;my/=l}
  const sp=c.bot?[.35,.45,.54][g.lv]:.58,r=w.rooms[c.room];c.x+=mx*sp*dt;c.y+=my*sp*1.25*dt;if(mx)c.dir=mx>0?1:-1;c.walk+=l>.1?dt:0;
  let went=false;
  if(mx<-.3&&c.x<=.07&&Math.abs(c.y-.56)<.2&&r.door.l>=0){pass(g,c,'l');went=true}
  else if(mx>.3&&c.x>=.93&&Math.abs(c.y-.56)<.2&&r.door.r>=0){pass(g,c,'r');went=true}
  else if(my<-.3&&c.y<=.19&&Math.abs(c.x-.5)<.1&&r.door.u>=0){pass(g,c,'u');went=true}
  else if(my>.3&&c.y>=.95&&Math.abs(c.x-.5)<.14&&r.door.d>=0){pass(g,c,'d');went=true}
  if(!went){c.x=Math.min(.94,Math.max(.06,c.x));c.y=Math.min(.96,Math.max(.18,c.y))}
  if(I.a&&c.ko<=0){const before=c.mem?c.mem.last:-1;act(g,c,I.kit===undefined?-1:I.kit);if(c.mem&&c.mem.plan===-2)c.mem.plan=c.mem.last!==before||c.mem.last>=0?c.mem.last:-1}
  if(g.over)return;
 }
 for(let i=g.fl.length-1;i>=0;i--){const f=g.fl[i],t=TRAPS.find(x=>x.id===f.id);for(const c of g.cats){if(c.out||c.ko>0||c.safe>0||c.seat===f.by||c.room!==f.room||d2(c.x,c.y,f.x,f.y)>.07)continue;
   g.fl.splice(i,1);if(c.fix===t.fix){c.fix=null;ev(g,'disarm',{seat:c.seat,room:c.room,trap:t.id})}else knock(g,c,t.id,f.by,t.ko,t.cost);break}}
 for(const a of g.alarms){a.t-=dt;if(a.t<=0){ev(g,'boom',{room:a.room});for(const c of g.cats)if(!c.out&&c.ko<=0&&c.safe<=0&&c.room===a.room)knock(g,c,'alarm',a.by)}}
 g.alarms=g.alarms.filter(a=>a.t>0);
 const live=g.cats.filter(c=>!c.out);if(live.length<=1&&g.cats.length>1){g.over=true;g.winner=live.length?live[0].seat:-1;ev(g,'last',{seat:g.winner})}
}
return{ITEMS,TRAPS,STASH,FIX,FURN,DOORPT,FIXPT,EXITPT,newGame,step,ekey};
})();
if(typeof module!=='undefined')module.exports=SC;
