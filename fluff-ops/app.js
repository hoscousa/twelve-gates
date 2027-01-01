/* Fluff Ops: menus, controls for keyboard, mouse and touch, the heads-up display, and the loop that runs a match. */
import * as V from './view.js?v=1';
import * as F from './game.js?v=1';
import * as Snd from './sound.js?v=1';
const $=id=>document.getElementById(id),TOUCH=V.SMALL||('ontouchstart' in window&&navigator.maxTouchPoints>0),TEST=location.search.includes('fotest'),W=F.WEAPONS;
const KEY='fluffops_save';let save={xp:0,primary:'ar',secondary:'pistol',skill:'regular',sens:10,af:true,snd:true};try{Object.assign(save,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(save))}catch(e){}};
let G=null,state='menu',paused=false,frozen=false,last=0,locked=false;
const keys=new Set(),taps={},T={mx:0,mz:0,fire:false,fire2:false,ads:false,spr:false};let fireM=false,adsM=false,onT=0,hitT=0,hurtF=0,bigT=0,lastFeed=-1,hintS='';
document.body.classList.toggle('touch',!!TOUCH);V.init($('cv'));function layout(){V.resize(innerWidth,innerHeight);$('turn').classList.toggle('hide',!(TOUCH&&innerHeight>innerWidth&&state==='play'))}addEventListener('resize',layout);addEventListener('orientationchange',()=>setTimeout(layout,200));layout();
/* ---------- screens ---------- */
const SCR=['title','load','how','pause','end','lock'];function show(id){for(const s of SCR)$(s).classList.toggle('hide',s!==id)}
function rankLine(){const r=F.rankOf(save.xp),a=F.RANKS[r-1],b=F.RANKS[r]||a,k=b>a?(save.xp-a)/(b-a):1;$('rank').innerHTML=`RANK ${r}<i><u style="width:${Math.round(k*100)}%"></u></i>${b>a?(b-save.xp)+' TO RANK '+(r+1):'TOP RANK'}`}
function chips(host,list,cur,pick){for(const c of [...host.querySelectorAll('.chip')])c.remove();for(const [id,label,sub,lock] of list){const b=document.createElement('button');b.className='chip'+(id===cur?' on':'')+(lock?' lock':'');b.innerHTML=label+(sub?`<small>${sub}</small>`:'');b.onclick=()=>{Snd.unlock();if(lock){Snd.sfx('dry');return}Snd.sfx('ok');pick(id)};host.appendChild(b)}}
function menu(){state='menu';paused=false;show('title');$('hud').classList.add('hide');$('tc').classList.add('hide');rankLine();chips($('skills'),Object.entries(F.SKILL).map(([id,s])=>[id,s.n.toUpperCase()]),save.skill,id=>{save.skill=id;store();menu()});$('bSnd').textContent=save.snd?'SOUND ON':'SOUND OFF';if(document.exitPointerLock&&locked)document.exitPointerLock();layout()}
function loadout(){show('load');const r=F.rankOf(save.xp),mk=sec=>Object.entries(W).filter(([,w])=>w.lvl&&!!w.sec===sec).map(([id,w])=>[id,w.n,w.lvl>r?'RANK '+w.lvl:w.cls,w.lvl>r]);
 chips($('prim'),mk(false),save.primary,id=>{save.primary=id;store();loadout()});chips($('seco'),mk(true),save.secondary,id=>{save.secondary=id;store();loadout()});const w=W[save.primary];
 $('winfo').innerHTML=`<b>${w.n}</b> · ${w.cls}<br>Damage ${w.dmg}${w.pel>1?' × '+w.pel+' pellets':''} · ${w.rpm} rounds a minute · ${w.mag} in the magazine · reloads in ${w.shell?w.rel+' s a shell':w.rel+' s'}${w.scope?' · scoped':''}`;
 $('sinfo').innerHTML=F.STREAKS.map(s=>`<br><b>${s.need} · ${s.n}</b> ${s.t}`).join('')}
function how(back){show('how');$('how').dataset.back=back||'title';$('afw').style.display=TOUCH?'flex':'none';$('sens').value=save.sens;$('af').checked=save.af;
 $('howT').innerHTML=TOUCH?`<b>MOVE</b> left thumb anywhere on the left side. Push it all the way forward to sprint.<br><b>LOOK</b> drag anywhere on the right side.<br><b>FIRE</b> the red button (you can drag on it to aim while firing). <b>AIM</b> looks down the sights: steadier and zoomed.<br><b>DUCK</b> while sprinting to slide. <b>LOAD</b> reloads, <b>SWAP</b> changes gun, <b>NADE</b> throws a grenade.<br><b>STREAKS</b> light up on the right after 3, 5 and 7 kills in one life: tap to use.`
  :`<b>W A S D</b> move · <b>MOUSE</b> look · <b>LEFT CLICK</b> fire · <b>RIGHT CLICK</b> aim down sights<br><b>SHIFT</b> sprint · <b>C</b> or <b>CTRL</b> duck (while sprinting: slide) · <b>SPACE</b> jump<br><b>R</b> reload · <b>Q</b> or <b>1 / 2</b> swap gun · <b>G</b> grenade<br><b>3 4 5</b> use a streak reward · <b>ESC</b> or <b>P</b> pause`}
$('bPlay').onclick=()=>{Snd.unlock();Snd.sfx('ok');start()};$('bLoad').onclick=()=>{Snd.unlock();loadout()};$('bLoadOk').onclick=()=>menu();$('bHow').onclick=()=>{Snd.unlock();how('title')};$('bHow2').onclick=()=>how('pause');
$('bHowOk').onclick=()=>{save.sens=+$('sens').value;save.af=$('af').checked;store();if($('how').dataset.back==='pause')show('pause');else menu()};$('bSnd').onclick=()=>{save.snd=!save.snd;store();Snd.unlock();Snd.mute(!save.snd);$('bSnd').textContent=save.snd?'SOUND ON':'SOUND OFF'};
$('bRes').onclick=()=>pause(false);$('bQuit').onclick=()=>menu();$('bAgain').onclick=()=>start();$('bMenu').onclick=()=>menu();$('bPause').onclick=()=>pause(true);
$('lock').onclick=()=>grab();
/* ---------- a match ---------- */
function start(o){o=o||{};const r=F.rankOf(save.xp);if(W[save.primary].lvl>r)save.primary='ar';Snd.mute(!save.snd);G=F.newMatch({skill:save.skill,loadout:{primary:save.primary,secondary:save.secondary},limit:30,time:360,seed:o.seed});V.buildMap(G);state='play';paused=false;show('');$('hud').classList.remove('hide');$('tc').classList.toggle('hide',!TOUCH);$('feed').innerHTML='';$('msg').innerHTML='';lastFeed=-1;T.ads=false;$('tAds').classList.remove('on');streakUI();last=performance.now();layout();if(!TOUCH&&!TEST)grab()}
function grab(){const c=$('cv');if(c.requestPointerLock&&!TOUCH){try{const p=c.requestPointerLock();if(p&&p.catch)p.catch(()=>{})}catch(e){}}}
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===$('cv');if(state==='play'&&!TOUCH&&!TEST){if(locked){if(!paused)show('')}else if(!paused&&G.phase!=='over')pause(true)}});
function pause(v){if(state!=='play'||(G&&G.phase==='over'))return;paused=v;if(v){show('pause');if(locked&&document.exitPointerLock)document.exitPointerLock()}else{show('');last=performance.now();if(!TOUCH&&!TEST)grab()}}
function finish(){const P=G.ents[0],won=G.win===0,gain=P.pts+(won?400:150),r0=F.rankOf(save.xp);save.xp+=gain;store();const r1=F.rankOf(save.xp);state='end';if(locked&&document.exitPointerLock)document.exitPointerLock();
 $('eT').textContent=G.win<0?'DRAW':won?'VICTORY':'DEFEAT';$('eT').style.color=won?'var(--y)':'var(--r)';$('eS').textContent=`BEARS ${G.score[0]} · MOB ${G.score[1]}`;
 const rows=[...G.ents].sort((a,b)=>b.kills-a.kills||a.deaths-b.deaths);$('eB').innerHTML='<tr><th>SOLDIER</th><th>KILLS</th><th>FALLS</th></tr>'+rows.map(e=>`<tr class="${e.id===0?'me':e.team===0?'a':'b'}"><td>${e.name}</td><td class="n">${e.kills}</td><td class="n">${e.deaths}</td></tr>`).join('');
 const un=r1>r0?Object.values(W).filter(w=>w.lvl>r0&&w.lvl<=r1).map(w=>w.n):[];$('eX').innerHTML=`+${gain} POINTS · RANK ${r1}${r1>r0?' · PROMOTED':''}${un.length?' · UNLOCKED '+un.join(', '):''}`;show('end');$('tc').classList.add('hide');$('hud').classList.add('hide');Snd.sfx(won?'win':'lose')}
/* ---------- keyboard and mouse ---------- */
addEventListener('keydown',e=>{if(e.target&&e.target.tagName==='INPUT')return;if(e.repeat)return;keys.add(e.code);Snd.unlock();if(state!=='play')return;
 if(e.code==='Escape'||e.code==='KeyP'){pause(!paused);return}if(e.code==='Space'){taps.jump=1;e.preventDefault()}if(e.code==='KeyC'||e.code==='ControlLeft')taps.crouch=1;if(e.code==='KeyR')taps.reload=1;if(e.code==='KeyQ'||e.code==='Digit1'||e.code==='Digit2'){const P=G.ents[0];if(e.code==='KeyQ'||(e.code==='Digit1')!==(P.cur===0))taps.swap=1}
 if(e.code==='KeyG')taps.nade=1;if(e.code==='Digit3')streak(0);if(e.code==='Digit4')streak(1);if(e.code==='Digit5')streak(2);if(e.code==='Tab')e.preventDefault()});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>{keys.clear();fireM=adsM=false});
$('cv').addEventListener('mousedown',e=>{Snd.unlock();if(state!=='play'||TOUCH)return;if(!locked&&!TEST){grab();return}if(e.button===0)fireM=true;if(e.button===2)adsM=true});addEventListener('mouseup',e=>{if(e.button===0)fireM=false;if(e.button===2)adsM=false});addEventListener('contextmenu',e=>e.preventDefault());
function look(dx,dy,k){if(!G||state!=='play'||paused)return;const P=G.ents[0];if(!P.alive)return;const w=W[P.inv[P.cur].id],z=1/(1+(w.zoom-1)*P.adsK),s=k*save.sens/10*z*(TOUCH&&onT>0?.55:1);P.yaw-=dx*s;P.pitch=Math.max(-1.45,Math.min(1.45,P.pitch-dy*s))}
addEventListener('mousemove',e=>{if(locked)look(e.movementX,e.movementY,.0022)});
/* ---------- touch ---------- */
if(TOUCH){const zl=$('zl'),zr=$('zr'),st=$('stick'),nub=st.firstElementChild;let lp=null,ox=0,oy=0,rp=null,rx=0,ry=0;
 zl.addEventListener('pointerdown',e=>{e.preventDefault();Snd.unlock();if(lp!==null)return;lp=e.pointerId;ox=e.clientX;oy=e.clientY;st.style.left=ox+'px';st.style.top=oy+'px';try{zl.setPointerCapture(lp)}catch(x){}});
 zl.addEventListener('pointermove',e=>{if(e.pointerId!==lp)return;const dx=e.clientX-ox,dy=e.clientY-oy,d=Math.hypot(dx,dy),m=52,k=d>m?m/d:1;nub.style.transform=`translate(${dx*k}px,${dy*k}px)`;const q=Math.min(1,d/m);T.mx=d>6?dx/d*q:0;T.mz=d>6?-dy/d*q:0;T.spr=q>.93&&-dy/d>.75});
 const lu=e=>{if(e.pointerId!==lp)return;lp=null;T.mx=T.mz=0;T.spr=false;nub.style.transform='';st.style.left='';st.style.top=''};zl.addEventListener('pointerup',lu);zl.addEventListener('pointercancel',lu);
 const drag=(el,hold)=>{let id=null,px=0,py=0;el.addEventListener('pointerdown',e=>{e.preventDefault();Snd.unlock();if(id!==null)return;id=e.pointerId;px=e.clientX;py=e.clientY;try{el.setPointerCapture(id)}catch(x){}if(hold){T[hold]=true;el.classList.add('dn')}});
  el.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;look(e.clientX-px,e.clientY-py,.0052);px=e.clientX;py=e.clientY});const up=e=>{if(e.pointerId!==id)return;id=null;if(hold){T[hold]=false;el.classList.remove('dn')}};el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up)};
 drag(zr);drag($('tFire'),'fire');const f2=$('tFire2');f2.addEventListener('pointerdown',e=>{e.preventDefault();T.fire2=true;f2.classList.add('dn');try{f2.setPointerCapture(e.pointerId)}catch(x){}});const f2u=()=>{T.fire2=false;f2.classList.remove('dn')};f2.addEventListener('pointerup',f2u);f2.addEventListener('pointercancel',f2u);
 const tap=(id,fn)=>$(id).addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();Snd.unlock();fn()});tap('tAds',()=>{T.ads=!T.ads;$('tAds').classList.toggle('on',T.ads)});tap('tJump',()=>{taps.jump=1});tap('tCr',()=>{taps.crouch=1});tap('tRel',()=>{taps.reload=1});tap('tSw',()=>{taps.swap=1});tap('tNd',()=>{taps.nade=1})}
/* ---------- streak rewards ---------- */
function streakUI(){const h=$('strk'),P=G.ents[0];h.innerHTML='';F.STREAKS.forEach((s,k)=>{const b=document.createElement('button');b.className='sk'+(P.have[k]>0?' have':'');b.innerHTML=`<b>${s.n}</b>${P.have[k]>0?(TOUCH?'TAP TO USE':'PRESS '+(k+3)):s.need+' KILLS'}`;b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();streak(k)});h.appendChild(b)})}
function streak(k){if(!G||state!=='play'||paused)return;const P=G.ents[0],a=F.aimPoint(G,P);if(F.useStreak(G,P,k,a[0],a[2])){Snd.sfx('earn');msg(F.STREAKS[k].n+' INBOUND','y');streakUI()}}
/* ---------- the heads-up display ---------- */
function msg(t,c){const d=document.createElement('div');d.className=c||'';d.textContent=t;const h=$('msg');h.appendChild(d);while(h.children.length>3)h.firstChild.remove();setTimeout(()=>d.remove(),1650)}
function big(t,col,d){const b=$('big');b.textContent=t;b.style.color=col||'var(--y)';b.style.opacity=1;bigT=d||1}
const mini=$('mini').getContext('2d');
function hud(dt){const P=G.ents[0],slot=P.inv[P.cur],w=W[slot.id];
 /* crosshair */
 const sp=((w.hip+(w.ads-w.hip)*P.adsK)*(1+P.bloom)+(P.onGround?Math.hypot(P.vx,P.vz)*.14*(1-P.adsK*.6):2.5))*Math.PI/180,px=Math.max(3,Math.tan(sp*.6)*innerHeight/(2*Math.tan(36*Math.PI/180))),c=$('cross'),L=c.children,len=9,hideL=P.adsK>.6||!P.alive||P.sprint;
 c.style.opacity=P.alive?1:0;L[1].style.cssText=`left:${-px-len}px;top:-1px;width:${len}px;height:2px;opacity:${hideL?0:1}`;L[2].style.cssText=`left:${px}px;top:-1px;width:${len}px;height:2px;opacity:${hideL?0:1}`;L[3].style.cssText=`left:-1px;top:${-px-len}px;width:2px;height:${len}px;opacity:${hideL?0:1}`;L[4].style.cssText=`left:-1px;top:${px}px;width:2px;height:${len}px;opacity:${hideL?0:1}`;L[0].style.opacity=w.scope&&P.adsK>.9?0:1;
 const u=P.alive&&G.phase==='live'?F.under(G,P):null;c.classList.toggle('en',!!u);onT=u?onT+dt:0;$('scope').style.opacity=w.scope&&P.adsK>.9&&P.alive?1:0;
 hitT=Math.max(0,hitT-dt);$('hitm').style.opacity=Math.min(1,hitT*5);hurtF=Math.max(0,hurtF-dt*1.6);$('hurt').style.opacity=Math.min(1,(1-P.hp/P.max)*.85+hurtF*.5);
 $('sA').firstChild.nodeValue=G.score[0];$('sB').firstChild.nodeValue=G.score[1];const tt=Math.max(0,Math.ceil(G.time));$('tm').textContent=(tt/60|0)+':'+String(tt%60).padStart(2,'0');
 $('wn').textContent=w.n;const am=$('am');am.textContent=slot.ammo;am.classList.toggle('low',slot.ammo<=w.mag*.25);$('ar').textContent=' / '+slot.res;$('nd').textContent='GRENADES '+P.nades;$('hp').firstElementChild.style.width=Math.round(P.hp/P.max*100)+'%';
 const hs=!P.alive?'':P.relT>0?'RELOADING':slot.ammo===0&&slot.res===0?'OUT OF AMMO · SWAP':slot.ammo<=w.mag*.25?(TOUCH?'TAP LOAD':'PRESS R TO RELOAD'):'';if(hs!==hintS){hintS=hs;const h=$('hint');h.textContent=hs;h.style.opacity=hs?1:0}
 /* the fallen view */
 const d=$('dead');if(!P.alive&&G.phase==='live'){const k=G.feed.filter(f=>f.v===P.name).pop();d.innerHTML=`<b>STUFFING OUT</b>${k&&k.by?'BY '+k.by+' · ':''}BACK IN ${Math.max(0,Math.ceil(3-P.dead))}`;d.style.opacity=1}else d.style.opacity=0;
 if(bigT>0){bigT-=dt;if(bigT<=0)$('big').style.opacity=0}if(G.phase==='warm'){const n=Math.ceil(G.pt);if(n!==hud.n){hud.n=n;big(n>3?'':String(n),'var(--c)',.9);Snd.sfx('beep')}}
 /* kill feed */
 if(G.feed.length&&G.feed[G.feed.length-1].t!==lastFeed){lastFeed=G.feed[G.feed.length-1].t;$('feed').innerHTML=G.feed.slice(-4).map(f=>`<div><span class="${f.by===P.name?'y':f.bt===0?'a':'b'}">${f.by||'?'}</span> ${f.head?'◎':'▸'} <span class="${f.v===P.name?'y':f.vt===0?'a':'b'}">${f.v}</span></div>`).join('')}
 /* the map in the corner: north up, you as the arrow */
 const M=G.map,s=3,mx=x=>(M.w/2-x)*s,mz=z=>(M.d/2-z)*s;mini.clearRect(0,0,192,144);mini.fillStyle='rgba(255,255,255,.16)';for(const b of M.boxes)if(b.k!=='wall'&&b.h>.5)mini.fillRect(mx(b.x1),mz(b.z1),b.w*s,b.d*s);
 for(const e of G.ents){if(!e.alive||e.id===0)continue;if(e.team===1&&!(G.recon[0]>0||e.shotT<1.4))continue;mini.fillStyle=e.team===0?'#8fd0ff':'#ff5a44';mini.beginPath();mini.arc(mx(e.x),mz(e.z),3.2,0,7);mini.fill()}
 if(G.ship){mini.strokeStyle=G.ship.team===0?'#8fd0ff':'#ff5a44';mini.lineWidth=2;mini.beginPath();mini.arc(mx(G.ship.x),mz(G.ship.z),5,0,7);mini.stroke()}
 mini.save();mini.translate(mx(P.x),mz(P.z));mini.rotate(Math.atan2(-Math.cos(P.yaw),-Math.sin(P.yaw)));mini.fillStyle='#ffcc24';mini.beginPath();mini.moveTo(7,0);mini.lineTo(-5,4.5);mini.lineTo(-2.5,0);mini.lineTo(-5,-4.5);mini.fill();mini.restore()}
/* ---------- what happened this tick: sounds and messages ---------- */
function happened(){const P=G.ents[0],sy=Math.sin(P.yaw),cy=Math.cos(P.yaw),where=(x,z)=>{const dx=x-P.x,dz=z-P.z,d=Math.hypot(dx,dz);return [d,d>.5?Math.max(-1,Math.min(1,-(dx*cy-dz*sy)/d)):0]};
 for(const e of G.ev){switch(e.k){
  case 'shot':if(e.first||e.proj){if(e.id===0)Snd.gun(e.w,0,0);else{const [d,p]=where(e.x,e.z);Snd.gun(e.w,d,p)}}break;
  case 'hit':if(e.by===0&&e.v!==0){hitT=.28;$('hitm').classList.remove('k');Snd.sfx(e.head?'head':'hit')}if(e.v===0){hurtF=1;Snd.sfx('hurt');if(e.by>=0&&e.by!==0){const a=Math.atan2(e.fx-P.x,e.fz-P.z)-P.yaw,i=document.createElement('i');i.style.transform=`rotate(${-a}rad)`;$('dmg').appendChild(i);setTimeout(()=>i.remove(),1100)}}break;
  case 'kill':if(e.by===0&&e.v!==0){hitT=.45;$('hitm').classList.add('k');Snd.sfx('kill');msg(e.head?'+150 HEADSHOT':'+100 ENEMY DOWN','y')}else{const [d,p]=where(e.x,e.z);Snd.sfx('tear',p,d)}if(e.v===0)msg('YOU LOST YOUR STUFFING','r');break;
  case 'boom':{const [d,p]=where(e.x,e.z);Snd.boom(d,p);break}case 'reload':if(e.id===0)Snd.sfx('reload');break;case 'shell':Snd.sfx('shell');break;case 'dry':Snd.sfx('dry');break;case 'swap':Snd.sfx('swap');break;case 'throw':Snd.sfx('throw');break;
  case 'clink':{const [d,p]=where(e.x,e.z);Snd.sfx('clink',p,d);break}case 'incoming':{const [d,p]=where(e.x,e.z);Snd.sfx('incoming',p,d);break}
  case 'earn':Snd.sfx('earn');msg(F.STREAKS[e.s].n+' READY','y');streakUI();break;case 'spawn':if(e.id===0)streakUI();break;case 'go':big('GO','var(--y)',.8);Snd.sfx('go');break;case 'shipgone':msg('GUNSHIP LEAVING','');break;
  case 'over':big(G.win<0?'DRAW':G.win===0?'VICTORY':'DEFEAT',G.win===0?'var(--y)':'var(--r)',3);setTimeout(()=>{if(state==='play')finish()},TEST?50:2600);break}}}
/* ---------- the loop ---------- */
function input(first){const k=c=>keys.has(c),P=G.ents[0],w=W[P.inv[P.cur].id];let auto=false;if(TOUCH&&save.af&&onT>.1&&P.alive){const u=F.under(G,P);if(u&&Math.hypot(u.x-P.x,u.z-P.z)<w.r1+8)auto=true}
 const inp={mx:(k('KeyD')?1:0)-(k('KeyA')?1:0)+T.mx,mz:(k('KeyW')?1:0)-(k('KeyS')?1:0)+T.mz,fire:fireM||T.fire||T.fire2||auto,ads:adsM||T.ads,sprint:k('ShiftLeft')||k('ShiftRight')||T.spr,crouch:k('KeyC')||k('ControlLeft'),jump:first&&!!taps.jump,crouchTap:first&&!!taps.crouch,reload:first&&!!taps.reload,swap:first&&!!taps.swap,nade:first&&!!taps.nade};
 if(first)for(const t in taps)delete taps[t];return inp}
function tick(now){requestAnimationFrame(tick);let dt=Math.min(.12,(now-last)/1000);last=now;if(!G||frozen)return;
 if(state==='play'&&!paused){const n=Math.max(1,Math.ceil(dt*40));for(let i=0;i<n;i++){F.step(G,input(i===0),dt/n);happened();V.events(G)}hud(dt);V.frame(G,dt)}else V.frame(G,0)}
requestAnimationFrame(t=>{last=t;tick(t)});
Snd.mute(!save.snd);menu();
if(TEST)window.__fo={get G(){return G},V,F,Snd,save,start,menu,finish,streak,set frozen(v){frozen=v},get state(){return state},step(inp,dt,n){for(let k=0;k<(n||1);k++){F.step(G,inp||{},dt||1/60);happened();V.events(G)}},draw(dt){hud(dt||0);V.frame(G,dt||0)},taps,T};
