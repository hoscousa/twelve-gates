/* Tactical Bearings: menus, buttons, the clock that drives a fight, and two players on one device or two. */
import * as V from './view.js?v=13';
import * as F from './fight.js?v=12';
import * as Snd from './sound.js?v=12';
import {Shop} from './shop.js?v=8';
const {L,R,U,D,A,B,C,S,BEARS,MOVES,FPS,MODS,RULES}=F;
const $=id=>document.getElementById(id),TOUCH=matchMedia('(pointer:coarse)').matches,TEST=location.search.includes('tbtest');
let SV={snd:true,mus:true,lvl:1,rounds:2,best:-1};try{Object.assign(SV,JSON.parse(localStorage.getItem('tacbear')||'{}'))}catch(e){}
const save=()=>{try{localStorage.setItem('tacbear',JSON.stringify(SV))}catch(e){}};
V.init($('cv'));Snd.setOn(SV.snd,SV.mus);
const menuG={F:[{x:-1.6,z:0,y:0},{x:1.6,z:0,y:0}],cx:1,cz:0,phase:'menu',shots:[],pt:0,rw:-1,ev:[]};
let mode='',G=null,picks=[0,1],arena=0,arenaSel=-1,ladder=[],stage=0,lvl=1,paused=false,net=null,run=false,acc=0,last=performance.now(),endAt=0,dummy=0,coT=[0,0],wasMoves=false,cur={mods:[[],[]],looks:[{},{}],rules:[]},turbo=false,garOn=false,koT=0;
const SCR=['cover','title','pick','lobby','how','pause','end','load','shop','garage','admin'];
function show(id){for(const s of SCR)$(s).classList.toggle('hide',s!==id)}
const LV=['Easy','Normal','Hard'];
function opts(){$('oLvl').textContent='Computer: '+LV[SV.lvl];$('oRounds').textContent='First to '+SV.rounds;$('oSnd').textContent='Sound '+(SV.snd?'on':'off');$('oMus').textContent='Music '+(SV.mus?'on':'off')}
$('oLvl').onclick=()=>{SV.lvl=(SV.lvl+1)%3;save();opts();Snd.sfx('ui')};$('oRounds').onclick=()=>{SV.rounds=SV.rounds%3+1;save();opts();Snd.sfx('ui')};
$('oSnd').onclick=()=>{SV.snd=!SV.snd;Snd.setOn(SV.snd,SV.mus);save();opts();Snd.sfx('ui')};$('oMus').onclick=()=>{SV.mus=!SV.mus;Snd.setOn(SV.snd,SV.mus);save();opts()};opts();
/* ---------- buttons: keyboard, game pad, touch ---------- */
const keys=new Set(),taps=new Set(),tb=[0,0],tl=[0,0];/* taps and tl remember a press until the fight has read it once, so a quick tap is never lost between two frames */
addEventListener('keydown',e=>{if(e.target&&e.target.tagName==='INPUT')return;if(e.repeat)return;keys.add(e.code);taps.add(e.code);Snd.unlock();if(e.code==='Escape'||e.code==='KeyP')pause();if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault()});
addEventListener('keyup',e=>keys.delete(e.code));
/* a phone must never zoom or scroll the page, however fast the taps come: during a fight every touch outside a button is ours alone, a pinch does nothing, and a second tap right after the first cannot count as a double-tap */
const VP=document.querySelector('meta[name=viewport]'),VPC='width=device-width,initial-scale=1,minimum-scale=1,maximum-scale=1,viewport-fit=cover,user-scalable=no';let lastTap=0;
const ours=e=>run&&!paused&&!(e.target&&e.target.closest&&e.target.closest('button,input'));
for(const ev of['touchstart','touchmove'])document.addEventListener(ev,e=>{if(e.cancelable&&(ours(e)||ev==='touchmove'&&e.touches.length>1))e.preventDefault()},{passive:false});
document.addEventListener('touchend',e=>{const t=e.target,inp=t&&t.tagName==='INPUT',now=performance.now(),quick=now-lastTap<420;lastTap=now;if(e.cancelable&&!inp&&(ours(e)||quick&&!(t&&t.closest&&t.closest('button,.face,.chip,.purse,#logo'))))e.preventDefault()},{passive:false});
for(const ev of['gesturestart','gesturechange','gestureend'])document.addEventListener(ev,e=>e.preventDefault(),{passive:false});
document.addEventListener('dblclick',e=>e.preventDefault(),{passive:false});
/* and if the browser zooms the page anyway, the game shrinks itself by the same amount and moves to the part of the page on show, so the whole screen stays in view */
const vv=window.visualViewport;function fit(){if(!vv)return;const z=vv.scale||1,b=document.body.style;if(z>1.01){b.transformOrigin='0 0';b.transform='translate('+vv.offsetLeft+'px,'+vv.offsetTop+'px) scale('+(1/z)+')';if(!fit.t){fit.t=1;unzoom()}}else{b.transform='';fit.t=0}}
if(vv){vv.addEventListener('resize',fit);vv.addEventListener('scroll',fit)}
/* if the page was already zoomed when a fight starts, setting the page scale again puts it back */
function unzoom(){if(!VP)return;VP.setAttribute('content',VPC+',shrink-to-fit=no');requestAnimationFrame(()=>VP.setAttribute('content',VPC))}
addEventListener('blur',()=>keys.clear());addEventListener('pointerdown',()=>Snd.unlock(),{passive:true});
const KA={KeyA:L,KeyD:R,KeyW:U,KeyS:D,KeyF:A,KeyG:B,KeyH:C,KeyT:S,KeyR:A|B},KB={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,KeyK:A,KeyL:B,Semicolon:C,KeyO:S,KeyI:A|B,Numpad1:A,Numpad2:B,Numpad3:C,Numpad5:S,Numpad4:A|B},KS={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,KeyJ:A,KeyK:B,KeyL:C,KeyI:S,KeyU:A|B,KeyZ:A,KeyX:B,KeyC:C,KeyV:S,KeyB:A|B};
const kb=m=>{let b=0;for(const k of keys)if(m[k])b|=m[k];for(const k of taps)if(m[k])b|=m[k];return b};
function gp(i){const p=navigator.getGamepads?navigator.getGamepads()[i]:null;if(!p||!p.connected)return 0;let b=0;const ax=p.axes,pr=n=>p.buttons[n]&&p.buttons[n].pressed;if(ax[0]<-.45||pr(14))b|=L;if(ax[0]>.45||pr(15))b|=R;if(ax[1]<-.55||pr(12))b|=U;if(ax[1]>.55||pr(13))b|=D;if(pr(2))b|=A;if(pr(0))b|=B;if(pr(3)||pr(1))b|=C;if(pr(4)||pr(5)||pr(7))b|=S;if(pr(6))b|=A|B;return b}
let fake=null,frozen=false;
function input(i){if(fake)return fake[i]|0;const two=mode==='versus';let b=tb[i]|tl[i]|gp(i);if(i===0)b|=kb(KA)|(two?0:kb(KS));else b|=kb(KB);if((b&L)&&(b&R))b&=~(L|R);if((b&U)&&(b&D))b&=~(U|D);return b}
function buildPad(two){const pad=$('pad');pad.innerHTML='';tb[0]=tb[1]=0;if(!TOUCH){pad.classList.add('hide');return}pad.classList.remove('hide');
 const mk=(i,cls)=>{const set=document.createElement('div');set.className='set '+cls;set.innerHTML=`<div class="stick"><b></b></div><div class="keys"><div class="key sp" data-b="${S}">SPCL</div><div class="key pa" data-b="${A}">PAW</div><div class="key we" data-b="${C}">WEAPON</div><div class="key th" data-b="${A|B}">THROW</div><div class="key ki" data-b="${B}">KICK</div></div>`;pad.appendChild(set);
  const st=set.querySelector('.stick'),nub=st.firstChild;let pid=null;
  const mv=e=>{const r=st.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),d=Math.hypot(dx,dy),m=r.width*.3,k=d>m?m/d:1;nub.style.transform=`translate(${dx*k}px,${dy*k}px)`;let b=0;
   if(d>r.width*.13){const o=((Math.round(Math.atan2(dy,dx)/(Math.PI/4))%8)+8)%8;if(o===0||o===1||o===7)b|=R;if(o>=3&&o<=5)b|=L;if(o>=1&&o<=3)b|=D;if(o>=5&&o<=7)b|=U}tb[i]=(tb[i]&~15)|b};
  st.addEventListener('pointerdown',e=>{e.preventDefault();pid=e.pointerId;try{st.setPointerCapture(pid)}catch(x){}mv(e)});st.addEventListener('pointermove',e=>{if(e.pointerId===pid)mv(e)});
  const up=e=>{if(e.pointerId===pid){pid=null;nub.style.transform='';tb[i]&=~15}};st.addEventListener('pointerup',up);st.addEventListener('pointercancel',up);
  for(const k of set.querySelectorAll('.key')){const bit=+k.dataset.b;k.addEventListener('pointerdown',e=>{e.preventDefault();try{k.setPointerCapture(e.pointerId)}catch(x){}tb[i]|=bit;tl[i]|=bit;k.classList.add('dn')});const u=()=>{tb[i]&=~bit;k.classList.remove('dn')};k.addEventListener('pointerup',u);k.addEventListener('pointercancel',u)}
  set.sp=set.querySelector('.sp');return set};
 pad.sets=two?[mk(0,'a'),mk(1,'b')]:[mk(0,'solo')];const sm=two||Math.min(innerWidth,innerHeight)<380;pad.style.setProperty('--s',sm?'104px':'132px');pad.style.setProperty('--k',sm?'46px':'58px')}
function layout(){const w=innerWidth,h=innerHeight,port=h>w,below=TOUCH&&port&&run;let cw=w,ch=below?Math.round(h*.56):h;if(garOn){if(port)ch=Math.round(h*.38);else cw=Math.round(w*.52)}$('stage').style.height=ch+'px';$('stage').style.width=cw+'px';V.resize(cw,ch);$('garage').classList.toggle('port',garOn&&port);$('garage').classList.toggle('land',garOn&&!port);const pad=$('pad');pad.classList.toggle('below',below);pad.style.height=(below?h-ch:Math.min(h*.6,250))+'px';
 $('turn').classList.toggle('hide',!(TOUCH&&port&&mode==='versus'&&run))}
addEventListener('resize',layout);addEventListener('orientationchange',()=>setTimeout(layout,200));
/* ---------- the words on screen during a fight ---------- */
function big(t,cls,d){const e=$('big');e.className='';void e.offsetWidth;e.textContent=t;e.style.setProperty('--d',(d||1.3)+'s');e.className='on '+(cls||'')}
function sub(t){const e=$('sub');e.className='';void e.offsetWidth;e.textContent=t;e.className='on'}
function note(i,t){const e=$('no'+i);e.classList.remove('on');void e.offsetWidth;e.textContent=t;e.classList.add('on')}
function hudNames(){for(const i of[0,1]){const b=BEARS[G.F[i].bear];$('n'+i).textContent=b.name;$('sl'+i).textContent=b.spn.toUpperCase()+' READY';$('w'+i).innerHTML=G.need>5?'':'<b></b>'.repeat(G.need);$('co'+i).className='combo '+(i?'r':'l')}$('wait').classList.add('hide')}
function hud(){const pad=$('pad');for(const i of[0,1]){const f=G.F[i];$('hp'+i).style.width=Math.max(0,f.hp/f.max*100)+'%';$('hr'+i).style.width=Math.max(0,f.red/f.max*100)+'%';$('hb'+i).classList.toggle('rage',f.rage);$('sp'+i).style.width=f.sp+'%';const full=f.sp>=100;$('sb'+i).classList.toggle('full',full);$('sl'+i).classList.toggle('on',full);
  const ps=$('w'+i).children;for(let k=0;k<ps.length;k++)ps[k].classList.toggle('on',k<f.wins);if(coT[i]&&G.f>coT[i]){$('co'+i).classList.remove('on');coT[i]=0}
  if(pad.sets&&pad.sets[i])pad.sets[i].sp.classList.toggle('full',full)}
 $('clk').textContent=G.time?Math.max(0,Math.ceil(G.clock/FPS)):'∞'}
const ORD=['ONE','TWO','THREE','FOUR','FIVE'];
function after(){V.events(G.ev,G,(n,e)=>{const who=e?(e.by!=null?e.by:e.i):null;if(e&&e.mv&&MOVES[e.mv])e.wp=!!MOVES[e.mv].w;Snd.sfx(n,e,who!=null&&G.F[who]?BEARS[G.F[who].bear].id:null)});
 for(const e of G.ev)switch(e.k){
  case 'ready':{const fin=G.F[0].wins===G.need-1&&G.F[1].wins===G.need-1&&G.need>1;big(fin?'FINAL ROUND':'ROUND '+(ORD[e.n-1]||e.n),'',1.5);Snd.say(fin?'Final round':'Round '+e.n);break}
  case 'fight':big('FIGHT!','y',.9);Snd.sfx('bell');Snd.say('Fight!');break;
  case 'ko':koT=1.5;big(e.w<0?'DOUBLE K.O.':'K.O.','rd',2.2);Snd.say(e.w<0?'Double K O':'K O');if(e.perfect)setTimeout(()=>{if(run){big('PERFECT','y',1.6);Snd.say('Perfect')}},1500);break;
  case 'timeup':big('TIME UP','',2);Snd.say('Time up');break;
  case 'special':{const b=BEARS[G.F[e.i].bear],fl=$('flash');fl.className='';void fl.offsetWidth;fl.className='on';note(e.i,b.spn.toUpperCase());break}
  case 'hit':{const v=G.F[e.i];if(e.ch)note(e.by,'COUNTER');if(v.cn>=2){const c=$('co'+e.by);c.innerHTML=v.cn+' HITS<small>'+v.cd+' DAMAGE</small>';c.classList.add('on');coT[e.by]=G.f+80}break}
  case 'rage':note(e.i,'RAGE');break;case 'grab':note(e.by,F.throwOf(G.F[e.by]).n);break;case 'break':sub('THROW BROKEN');break;case 'wall':note(1-e.i,'WALL SPLAT');break;case 'launch':note(1-e.i,'LAUNCH');break;case 'hooked':note(1-e.i,'HOOKED');break;
  case 'match':endAt=performance.now()+2600;break}}
/* ---------- starting and ending fights ---------- */
/* what the computer's bear takes into fight number st of the ladder: paint from the second fight, parts from the fourth */
const PK=Object.keys(V.PAINTS),FK=Object.keys(V.FXS),FM=['plate','springs','charger'];
function cpuKit(st,bear){const pw=Shop.power()!=='off',m=[];if(pw&&st>=6)m.push('mk_'+BEARS[bear].id);if(pw&&st>=3)m.push(FM[st%3]);return {mods:m,look:{paint:st>=2?PK[(st*3+bear)%PK.length]:null,fx:st>=5?FK[(st+bear)%FK.length]:null}}}
/* what each bear takes into a fight on this device: the player's own fittings from the garage */
function setup(bs){const pw=Shop.power()!=='off',id=i=>BEARS[bs[i]].id,mine=i=>({mods:pw?Shop.mods(id(i)):[],look:Shop.look(id(i))}),a=mine(0),b=mode==='versus'?mine(1):mode==='arcade'?cpuKit(stage,bs[1]):{mods:[],look:Shop.look(id(1))};
 return {mods:[a.mods,b.mods],looks:[a.look,b.look],rules:Shop.rules()}}
const ruleNames=r=>r.map(x=>RULES[x].n).join(', ');
function fight(bs,th,seed,rounds,x){koT=0;picks=bs;arena=th=V.ARENAS[th]?th:0;run=false;paused=false;endAt=0;cur=x=x||setup(bs);turbo=x.rules.includes('turbo');show('load');$('loadMsg').textContent=BEARS[bs[0]].name+' against '+BEARS[bs[1]].name+' in '+V.ARENAS[th].name+(x.rules.length?'. '+ruleNames(x.rules)+'.':'');$('hud').classList.add('hide');
 G=F.newMatch({bears:bs,rounds:mode==='practice'?99:(rounds||SV.rounds),seed:seed||((Math.random()*1e9)|0)+1,time:mode==='practice'?0:60,mods:x.mods,rules:x.rules});V.setArena(th);const my=G;V.setFighters(bs,()=>{if(G===my)begin()},{looks:x.looks,big:x.rules.includes('bighead')})}
function begin(){unzoom();show('');$('hud').classList.remove('hide');$('bPause').textContent=mode==='online'?'Leave':'Pause';run=true;buildPad(mode==='versus');hudNames();acc=0;last=performance.now();Snd.music('fight',V.ARENAS[arena].base);layout();after();V.frame(G,0,{snap:1})}
function toTitle(){run=false;mode='';G=null;if(net)netClose();$('hud').classList.add('hide');$('pad').classList.add('hide');purse();show('title');Snd.music('menu');layout()}
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const NA=V.ARENAS.length,myArenas=()=>V.ARENAS.map((a,i)=>i).filter(i=>Shop.owns('arena',V.ARENAS[i].id));
const pickArena=()=>{const o=myArenas();return o.includes(arenaSel)?arenaSel:o[(Math.random()*o.length)|0]};
function nextArcade(){const opp=ladder[stage],o=myArenas();lvl=Math.max(0,Math.min(2,SV.lvl+(stage>=6?1:0)-(stage<2?1:0)));fight([picks[0],opp],o.includes(arenaSel)?arenaSel:o[stage%o.length])}
/* scrap for a finished match */
function pay(){const E=Shop.cfg.earn||{},w=G.winner;let n=0,first=false;
 if(mode==='arcade'){if(w===0){n=(E.arcadeWin||0)+(E.arcadeStep||0)*stage+(stage+1>=ladder.length?(E.champion||0):0);first=true}else n=E.arcadeLoss||0;n*=[.75,1,1.25][SV.lvl];if(cur.rules.some(r=>r!=='bighead'&&r!=='turbo'))n*=.5}
 else if(mode==='online'){const me=net?net.seat:0;n=w===me?(E.onlineWin||0):(E.onlineLoss||0);first=w===me}
 else if(mode==='versus')n=E.versus||0;
 if(n<=0||Shop.shut)return '';const r=Shop.earn(n,first);purse();return '+'+r.got.toLocaleString()+' SCRAP'+(r.bonus?' · FIRST WIN TODAY':'')+(r.doubled?' · DOUBLED':'')}
function showEnd(){endAt=0;$('endCoin').textContent=pay();const w=G.winner,T=$('endT'),Su=$('endSub'),a=$('eA'),b=$('eB');b.textContent='Menu';b.onclick=()=>{Snd.sfx('ui');toTitle()};a.disabled=false;
 if(mode==='arcade'){if(w===0){stage++;if(stage>=ladder.length){T.textContent='CHAMPION';Su.textContent=BEARS[picks[0]].name+' beat all nine on '+LV[SV.lvl]+'.';a.textContent='Play again';a.onclick=()=>start('arcade');if(SV.lvl>SV.best){SV.best=SV.lvl;save()}Snd.say('Champion')}
   else{const o=BEARS[ladder[stage]];T.textContent='YOU WIN';const ck=cpuKit(stage,ladder[stage]).mods;Su.textContent='Next, fight '+(stage+1)+' of '+ladder.length+': '+o.name+' with the '+o.wn.toLowerCase()+(ck.length?', fitted with '+ck.map(m=>MODS[m].n).join(' and '):'')+'.';a.textContent='Next fight';a.onclick=()=>{Snd.sfx('ok');nextArcade()};Snd.say('You win')}}
  else{T.textContent=w<0?'DRAW':'YOU LOSE';Su.textContent=BEARS[picks[1]].name+' holds the ring. Fight '+(stage+1)+' of '+ladder.length+'.';a.textContent='Try again';a.onclick=()=>{Snd.sfx('ok');nextArcade()};Snd.say(w<0?'Draw':'You lose')}}
 else if(mode==='versus'){T.textContent=w<0?'DRAW':'PLAYER '+(w+1)+' WINS';Su.textContent=w<0?'Nobody gave way.':BEARS[picks[w]].name+' takes it.';a.textContent='Rematch';a.onclick=()=>{Snd.sfx('ok');fight(picks,pickArena())};Snd.say(w<0?'Draw':'Player '+(w+1)+' wins')}
 else if(mode==='online'){const me=net?net.seat:0;T.textContent=w<0?'DRAW':w===me?'YOU WIN':'YOU LOSE';Su.textContent='';a.textContent='Rematch';a.onclick=()=>{Snd.sfx('ok');a.disabled=true;Su.textContent='Waiting for the other player…';net.again=true;net.send({t:'again'});netAgain()};Snd.say(w<0?'Draw':w===me?'You win':'You lose')}
 show('end')}
function pause(){if(!run||!G||G.phase==='over')return;if(mode==='online'){if(confirm('Leave this duel?'))toTitle();return}paused=!paused;$('uDummy').classList.toggle('hide',mode!=='practice');dumLabel();show(paused?'pause':'');if(!paused)last=performance.now()}
const DUM=['Partner: stands still','Partner: crouches','Partner: guards','Partner: fights back'];function dumLabel(){$('uDummy').textContent=DUM[dummy]}
$('bPause').onclick=pause;$('uResume').onclick=pause;$('uQuit').onclick=toTitle;$('uDummy').onclick=()=>{dummy=(dummy+1)%4;dumLabel()};$('uMoves').onclick=()=>{wasMoves=true;how()};
/* ---------- how to fight ---------- */
function how(){const k=(a,b)=>`<span class="k">${TOUCH?a:b}</span>`,P=k('PAW','F'),K=k('KICK','G'),W=k('WEAPON','H'),X=k('SPCL','T'),fw=k('→','toward'),bk=k('←','away'),dn=k('↓','down'),up=k('↑','up');
 const rows=[['Move',TOUCH?'The stick. Toward him walks in, away walks back.':'<b>W A S D</b> to move, <b>F G H T</b> for paw, kick, weapon, special. <b>R</b> throws. (Arrow keys with <b>J K L I</b> and <b>U</b> to throw also work for one player. Player two: arrows with <b>K L ; O</b>, <b>I</b> to throw. Game pads work too: left trigger throws.)'],
  ['Guard','Stand still or hold '+bk+' to block high and middle blows. Hold '+dn+' to duck high blows and block low ones. Nothing blocks a throw.'],
  ['Sidestep','Tap '+up+' or '+dn+' to step round a straight attack. Hold '+up+' to jump. Double-tap '+fw+' or '+bk+' to dash.'],
  ['Paw',P+' jab · '+fw+P+' elbow · '+dn+P+' uppercut, which launches him for an air combo · '+P+P+W+' three-hit string'],
  ['Kick',K+' front kick · '+fw+K+' high kick · '+bk+K+' roundhouse, which follows a sidestep · '+dn+K+' sweep, which is low · '+K+K+' kick then knee'],
  ['Weapon',W+' slash · '+fw+W+' long thrust · '+bk+W+' overhead smash · '+dn+W+' ground slam, which bounces him up and hits a bear lying down'],
  ['Throw',k('THROW','R')+' up close, or '+P+' and '+K+' at about the same time. You heave him over your shoulder and drop him behind you, so the two of you swap sides; every bear has his own throw. He cannot block it; he can only duck it or break out. To break out of one yourself, press '+P+' or '+K+' at once.'],
  ['Special',X+' when the blue bar is full. Every bear has its own: '+BEARS.map(b=>b.spn).join(', ')+'.'],
  ['Rage','Below a quarter health you hit harder and your special fills at once.'],
  ['Getting up','On the floor, hold '+up+' or '+dn+' to roll aside, or press '+K+' for a rising kick.'],
  ['Walls','Knock a bear into the edge of the ring while he is in the air and he sticks there for a free hit.'],
  ['Scrap','Fights pay scrap. Spend it in the shop on weapon mods, paint, effects, match modifiers and arenas, then fit them in the garage.']];
 $('howT').innerHTML=rows.map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('');show('how')}
$('bHow').onclick=()=>{wasMoves=false;Snd.sfx('ui');how()};$('hBack').onclick=()=>{Snd.sfx('ui');show(wasMoves?'pause':'title')};
/* ---------- choosing a bear ---------- */
let pk={sel:0,cb:null,taken:-1,p2:false};
const grid=$('grid');BEARS.forEach((b,i)=>{const d=document.createElement('div');d.className='face';d.style.backgroundPosition=(i*100/9)+'% 0';d.innerHTML='<span>'+b.name+'</span>';d.onclick=()=>{pk.sel=i;card();Snd.sfx('ui')};d.ondblclick=()=>$('pGo').click();grid.appendChild(d)});
const ar=$('arenas'),rl=$('rules'),pkNote=t=>{$('pickNote').textContent=t||''},inShop=(kind,id,n)=>{const p=Shop.packOf(kind,id);return p?n+' is in the shop'+(p.name===n?' for ':': '+p.name+', ')+(+p.coins).toLocaleString()+' scrap.':n+' is not unlocked.'};
[...V.ARENAS.map(a=>a.name),'Any arena'].forEach((n,i)=>{const c=document.createElement('span');c.className='chip';c.textContent=n;c.onclick=()=>{Snd.sfx('ui');if(i<NA&&!Shop.owns('arena',V.ARENAS[i].id)){pkNote(inShop('arena',V.ARENAS[i].id,n));return}arenaSel=i===NA?-1:i;pkNote(i<NA?V.ARENAS[i].sub+'.':'');chips()};ar.appendChild(c)});
Object.values(RULES).forEach(r=>{const c=document.createElement('span');c.className='chip';c.textContent=r.n;c.dataset.id=r.id;c.onclick=()=>{Snd.sfx('ui');if(!Shop.owns('rule',r.id)){pkNote(inShop('rule',r.id,r.n));return}const on=!Shop.S.rules.includes(r.id);Shop.setRule(r.id,on);pkNote(on?r.t+(mode==='arcade'&&r.id!=='bighead'&&r.id!=='turbo'?' Arcade pays half the scrap with this on.':''):'');chips()};rl.appendChild(c)});
function chips(){if(arenaSel>=0&&!Shop.owns('arena',V.ARENAS[arenaSel].id))arenaSel=-1;[...ar.children].forEach((c,i)=>{c.classList.toggle('on',(i===NA?-1:i)===arenaSel);c.classList.toggle('lock',i<NA&&!Shop.owns('arena',V.ARENAS[i].id))});const on=Shop.rules();[...rl.children].forEach(c=>{c.classList.toggle('on',on.includes(c.dataset.id));c.classList.toggle('lock',!Shop.owns('rule',c.dataset.id))})}
/* does bought power count in the kind of fight being set up? */
const powerOn=()=>{const p=Shop.power();return p==='all'||p==='offline'&&mode!=='online'};
function card(){const b=BEARS[pk.sel];[...grid.children].forEach((d,i)=>{d.classList.toggle('on',i===pk.sel&&!pk.p2);d.classList.toggle('p2',i===pk.sel&&pk.p2);d.classList.toggle('taken',i===pk.taken)});
 $('body').style.backgroundPosition=(pk.sel*100/9)+'% 0';$('cName').textContent=b.name;$('cWeap').textContent=b.wn.toUpperCase();$('cTag').textContent=b.tag+'.';
 const ms=powerOn()?Shop.mods(b.id):[],k=F.kit(pk.sel,ms),pc=v=>Math.max(8,Math.min(100,v))+'%',lk=Shop.look(b.id),fit=[...ms.map(m=>MODS[m].n),lk.paint?V.PAINTS[lk.paint].n+' paint':'',lk.fx?V.FXS[lk.fx].n+' effect':''].filter(Boolean),held=Shop.mods(b.id).length&&!ms.length;
 $('sReach').style.width=pc(30+(k.reach-1.8)/.7*70);$('sPow').style.width=pc(30+(k.pow-.9)/.4*70);$('sSpd').style.width=pc(30+(k.spd-2.6)/.55*70);$('sHp').style.width=pc(40+(k.hp-164)/18*60);
 $('cFit').textContent=(fit.length?'Fitted: '+fit.join(' · ')+'. ':'')+(held?(mode==='online'?'Weapon and frame mods do not count online.':'Weapon and frame mods are switched off for now.'):'');
 $('cSp').innerHTML='<b>SPECIAL: '+b.spn.toUpperCase()+'</b><br>'+SPT[b.sp]}
const SPT={rush:'Charges forward with the saw running, cutting all the way.',wave:'Slams the floor and sends a shockwave along it. Jump it or step round it.',blade:'Throws a spinning sawblade across the ring.',hook:'Fires the harpoon. If it lands, he reels you in for a free hit.',rocket:'A slow rocket that turns to follow you. Block it or get hit into the air.',flame:'A long burst of fire in front of him.',blast:'A wide blast that hits hardest close up.',ball:'One heavy cannonball that carries you toward the wall.',ram:'A slow ram that cannot be blocked. Step aside.',whirl:'Whirls the ball in a full circle, then launches you.'};
function openPick(title,cb,o){o=o||{};pk.cb=cb;pk.taken=o.taken==null?-1:o.taken;pk.p2=!!o.p2;$('pickT').textContent=title;$('arenaBox').classList.toggle('hide',!!o.noArena);pkNote('');$('pGo').textContent=o.go||'Fight';chips();card();show('pick')}
$('pGo').onclick=()=>{Snd.sfx('ok');const cb=pk.cb;if(cb)cb(pk.sel)};$('pBack').onclick=()=>{Snd.sfx('ui');toTitle()};
function start(m){mode=m;Snd.unlock();Snd.sfx('ok');
 if(m==='arcade')openPick('Choose your bear',me=>{picks=[me,0];ladder=shuffle(BEARS.map((_,i)=>i).filter(i=>i!==me));stage=0;nextArcade()});
 else if(m==='versus')openPick('Player one, choose',a=>openPick('Player two, choose',b=>fight([a,b],pickArena()),{taken:a,p2:true}),{go:'Next'});
 else if(m==='practice')openPick('Choose your bear',a=>openPick('Choose a sparring partner',b=>{dummy=0;fight([a,b],pickArena())},{taken:a,p2:true}),{go:'Next'});
 else if(m==='online'){lobShow('A');lobMsg(typeof Peer==='undefined'?'Online play could not load on this device.':'Two players, two devices. One hosts a room, the other joins with its code.');show('lobby')}}
$('bArcade').onclick=()=>start('arcade');$('bVersus').onclick=()=>start('versus');$('bPractice').onclick=()=>start('practice');$('bOnline').onclick=()=>start('online');
/* ---------- online: both machines run the same fight and swap buttons, a few frames ahead ---------- */
const lobMsg=t=>{$('lobMsg').textContent=t};const CH='ABCDEFGHJKLMNPQRSTUVWXYZ';
const lobShow=w=>{$('lobA').classList.toggle('hide',w!=='A');$('lobH').classList.toggle('hide',w!=='H');$('lobJ').classList.toggle('hide',w!=='J')};
function netClose(){const n=net;net=null;if(!n)return;clearTimeout(n.timer);try{n.send({t:'bye'})}catch(e){}setTimeout(()=>{try{n.peer.destroy()}catch(e){}},300)}
function mkNet(host,peer,code){return net={host,seat:host?0:1,peer,code,conn:null,mine:null,theirs:null,delay:3,rtt:[],again:false,againThem:false,li:new Map(),ri:new Map(),hs:new Map(),rh:new Map(),sim:0,sent:0,stall:0,live:false,timer:0,send(m){try{if(this.conn&&this.conn.open)this.conn.send(m)}catch(e){}}}}
/* The two players find each other through a free, shared connection service, then talk straight to each other.
   The service is sometimes slow or does not answer, so reaching it is tried four times, eight seconds each, and the screen says which try it is on. */
const TRIES=4,giveUp=why=>'The connection service did not answer after '+TRIES+' tries. It is a free shared service and is sometimes overloaded. Wait a minute and try again, or switch between Wi-Fi and mobile data. (Reason: '+why+')';
const ICE=(()=>{let a=[];try{a=peerjs.util.defaultConfig.iceServers.slice()}catch(e){}return a.concat([{urls:'stun:stun1.l.google.com:19302'},{urls:'stun:stun.cloudflare.com:3478'}])})();
const peerOpt=()=>window.TB_PEER||{config:{iceServers:ICE,sdpSemantics:'unified-plan'}};
function openPeer(n,id,say){return new Promise((ok,no)=>{let k=0,last='no answer';
 const attempt=()=>{if(net!==n)return no('cancel');if(++k>TRIES)return no(last);say(k);let peer,done=false,timer=0;try{peer=id?new Peer(id(k,last),peerOpt()):new Peer(peerOpt())}catch(e){last='could not start';setTimeout(attempt,600);return}n.peer=peer;
  const again=why=>{if(done)return;done=true;clearTimeout(timer);last=why;try{peer.destroy()}catch(e){}setTimeout(attempt,why==='unavailable-id'?50:700)};timer=setTimeout(()=>again('no answer'),8000);
  peer.on('open',()=>{if(done)return;done=true;clearTimeout(timer);if(net!==n){try{peer.destroy()}catch(e){}no('cancel')}else ok(peer)});peer.on('error',e=>again(e&&e.type||'error'))};
 attempt()})}
/* one line between the two players. If a newer line replaces it, the old one's goodbyes are ignored. */
function wire(c){const n=net;n.conn=c;const mine=()=>net===n&&n.conn===c;
 c.on('open',()=>{if(!mine())return;clearTimeout(n.timer);lobMsg('Connected.');if(n.host)for(let k=0;k<5;k++)setTimeout(()=>n.send({t:'p',at:performance.now()}),k*120);
  openPick('Choose your bear',b=>{n.mine=b;n.send({t:'pick',b,v:NETV,mods:Shop.mods(BEARS[b].id),look:Shop.look(BEARS[b].id)});lobMsg(n.theirs==null?'Waiting for the other player to choose…':'Starting…');lobShow('');show('lobby');netGo()},{noArena:!n.host,go:'Ready'})});
 c.on('data',m=>{if(mine())netGot(m)});c.on('close',()=>{if(mine())netLost('The other player left.')});c.on('error',()=>{if(mine()&&c.open)netLost('The connection dropped.')})}
function netLost(why){netClose();run=false;mode='';G=null;$('hud').classList.add('hide');$('pad').classList.add('hide');lobShow('A');lobMsg(why);show('lobby');Snd.music('menu');layout()}
$('lBack').onclick=()=>{Snd.sfx('ui');toTitle()};
/* both machines must run the same rules, or the two fights drift apart: a different build is turned away */
const NETV=12,OLDV='The other player has a different version of the game. Both of you close the game, open it again, and make a new room.';
const WAIT='Room open. Your friend joins from their own phone or computer. Keep this screen open.';
/* host: open a room under a four-letter code, and keep it open. keep: the code of a room to open again after the phone was away. */
async function hostRoom(keep){if(typeof Peer==='undefined')return;if(net)netClose();const n=mkNet(true,null,keep||'');lobShow('H');$('code').textContent=keep||'····';$('lShare').classList.add('hide');
 let peer;try{peer=await openPeer(n,(k,last)=>{if(!keep||k>1&&last==='unavailable-id'||k>2){keep='';n.code=Array.from({length:4},()=>CH[Math.random()*CH.length|0]).join('')}return 'tacbear-'+n.code},k=>lobMsg(k===1?'Opening a room…':'The connection service is slow to answer. Trying again ('+k+' of '+TRIES+')…'))}
 catch(why){if(why!=='cancel'&&net===n){netClose();lobShow('A');lobMsg(giveUp(why))}return}
 $('code').textContent=n.code;$('lShare').classList.remove('hide');lobMsg(WAIT);
 peer.on('open',()=>{if(net===n&&!(n.conn&&n.conn.open))lobMsg(WAIT)});
 peer.on('connection',c=>{if(net!==n||n.conn&&n.conn.open){try{c.close()}catch(e){}return}wire(c)});
 /* the line to the connection service drops when a phone sleeps or the player leaves the page: pick it up again so the code keeps working */
 peer.on('disconnected',()=>{if(net!==n||peer.destroyed||n.conn&&n.conn.open)return;lobMsg('The room lost its line. Reconnecting…');setTimeout(()=>{try{if(net===n&&!peer.destroyed)peer.reconnect()}catch(e){}},500)});
 peer.on('error',e=>{if(net!==n||n.conn&&n.conn.open)return;const t=e&&e.type;if(t==='unavailable-id'||peer.destroyed)hostRoom(n.code);else if(t!=='peer-unavailable')lobMsg('The room lost its line. Reconnecting… ('+t+')')})}
$('lHost').onclick=()=>{Snd.sfx('ok');hostRoom()};
$('lShare').onclick=()=>{const n=net;if(!n||!n.code)return;Snd.sfx('ui');const url=location.origin+location.pathname+'#join-'+n.code,text='Duel me in Tactical Bearings. Room code '+n.code+'.';
 if(navigator.share)navigator.share({title:'Tactical Bearings',text,url}).catch(()=>{});else if(navigator.clipboard)navigator.clipboard.writeText(text+' '+url).then(()=>lobMsg('Invite copied. Paste it to your friend, then come back to this screen.'),()=>lobMsg('Tell your friend the code '+n.code+'.'));else lobMsg('Tell your friend the code '+n.code+'.')};
$('lJoin').onclick=()=>{Snd.sfx('ui');lobShow('J');lobMsg('');$('codeIn').value='';$('codeIn').focus()};
/* guest: call the room, up to three times. "No such room" and "found it but could not get through" are different answers and say so. */
async function joinRoom(code){if(typeof Peer==='undefined')return;if(net)netClose();const n=mkNet(false,null,code);let tries=0;
 const fail=t=>{if(net!==n)return;netClose();lobShow('J');lobMsg(t)},ice=c=>{try{return ' (line: '+c.peerConnection.iceConnectionState+')'}catch(e){return ''}};
 let peer;try{peer=await openPeer(n,null,k=>lobMsg(k===1?'Reaching the connection service…':'The connection service is slow to answer. Trying again ('+k+' of '+TRIES+')…'))}catch(why){if(why!=='cancel')fail(giveUp(why));return}
 const dial=()=>{if(net!==n)return;tries++;lobMsg(tries===1?'Calling room '+code+'…':'Still calling room '+code+' ('+tries+' of 3)…');if(n.conn){const o=n.conn;n.conn=null;try{o.close()}catch(e){}}
  const c=peer.connect('tacbear-'+code,{reliable:true,serialization:'json'});wire(c);clearTimeout(n.timer);
  n.timer=setTimeout(()=>{if(net!==n||c.open)return;if(tries<3)dial();else fail('Room '+code+' was found, but the two devices could not get through to each other'+ice(c)+'. Put both on the same Wi-Fi, or take both off Wi-Fi, then try again.')},7000)};
 peer.on('error',e=>{if(net!==n||n.conn&&n.conn.open)return;const t=e&&e.type;if(t==='peer-unavailable')fail('No room is open with the code '+code+'. Check the code. The host has to stay on the room screen, on a different phone or computer from yours.');else if(tries>=3)fail(giveUp(t||'error'))});
 peer.on('disconnected',()=>{try{if(net===n&&!peer.destroyed)peer.reconnect()}catch(e){}});dial()}
$('lCall').onclick=()=>{const code=$('codeIn').value.toUpperCase().replace(/[^A-Z]/g,'');if(code.length!==4){lobMsg('The code is four letters.');return}Snd.sfx('ok');joinRoom(code)};
/* back from another app: a waiting room may have lost its line while the page was away */
document.addEventListener('visibilitychange',()=>{const n=net;if(document.hidden||!n||!n.host||!n.peer||n.conn&&n.conn.open)return;try{if(n.peer.destroyed)hostRoom(n.code);else if(n.peer.disconnected)n.peer.reconnect()}catch(e){}});
/* an invite link ends in #join-ABCD: the code is filled in ready */
const INVITE=(/^#join-([A-Za-z]{4})$/.exec(location.hash)||[])[1];
function invited(){if(!INVITE)return false;try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}mode='online';lobShow('J');$('codeIn').value=INVITE.toUpperCase();lobMsg(typeof Peer==='undefined'?'Online play could not load on this device.':'Room code '+INVITE.toUpperCase()+' is filled in. Tap Join.');show('lobby');return true}
/* the host settles the fight: arena, rules, and whether bought power counts. A guest on an older copy of the game gets a plain duel it can follow. */
function netGo(){const n=net;if(!n||!n.host||n.mine==null||n.theirs==null)return;const r=n.rtt.length?Math.min(...n.rtt):60,now=n.tv>=6,pw=now&&Shop.power()==='all',mb=BEARS[n.mine].id,ar=pickArena(),
  m={t:'go',v:NETV,bears:[n.mine,n.theirs],arena:now?ar:ar%3,seed:((Math.random()*1e9)|0)+1,rounds:SV.rounds,delay:Math.max(2,Math.min(10,Math.ceil((r/2+14)/16.7))),mods:pw?[Shop.mods(mb),n.tmods||[]]:[[],[]],looks:now?[Shop.look(mb),n.tlook||{}]:[{},{}],rules:now?Shop.rules():[]};n.send(m);netStart(m)}
const strs=(a,n)=>Array.isArray(a)?a.filter(x=>typeof x==='string').slice(0,n):[],lookOf=o=>o&&typeof o==='object'?{paint:typeof o.paint==='string'?o.paint:null,fx:typeof o.fx==='string'?o.fx:null}:{};
function netAgain(){const n=net;if(n&&n.host&&n.again&&n.againThem)netGo()}
function netStart(m){const n=net;n.delay=m.delay;n.li=new Map();n.ri=new Map();n.hs=new Map();n.rh=new Map();n.sim=0;n.sent=m.delay;n.stall=0;n.again=n.againThem=false;n.live=true;for(let f=0;f<m.delay;f++){n.li.set(f,0);n.ri.set(f,0)}mode='online';const ms=Array.isArray(m.mods)?m.mods:[],ls=Array.isArray(m.looks)?m.looks:[];fight(m.bears,m.arena|0,m.seed,m.rounds,{mods:[strs(ms[0],2),strs(ms[1],2)],looks:[lookOf(ls[0]),lookOf(ls[1])],rules:strs(m.rules,8).filter(r=>RULES[r])})}
function netGot(m){const n=net;if(Array.isArray(m)){n.ri.set(m[0],m[1]);return}
 switch(m.t){case 'p':n.send({t:'q',at:m.at});break;case 'q':n.rtt.push(performance.now()-m.at);break;
  case 'pick':if((m.v|0)!==NETV){netLost(OLDV);break}n.theirs=m.b;n.tv=m.v|0;n.tmods=strs(m.mods,2);n.tlook=lookOf(m.look);if(n.mine!=null)lobMsg('Starting…');netGo();break;case 'go':if(!n.host){if((m.v|0)!==NETV)netLost(OLDV);else netStart(m)}break;
  case 'again':n.againThem=true;if(!n.again&&$('end').classList.contains('hide')===false)$('endSub').textContent='The other player wants a rematch.';netAgain();break;
  case 'h':n.rh.set(m.f,m.h);if(n.hs.has(m.f)&&n.hs.get(m.f)!==m.h&&n.host)n.send({t:'sync',f:n.sim,g:JSON.stringify(G)});break;
  case 'sync':if(!n.host&&run){G=JSON.parse(m.g);n.sim=m.f;n.hs.clear();n.rh.clear()}break;
  case 'bye':netLost('The other player left.');break}}
function netStep(){const n=net;if(n.sent-n.sim<n.delay+12){const b=input(0);n.li.set(n.sent,b);n.send([n.sent,b]);n.sent++}
 let k=0;while(k<3&&n.li.has(n.sim)&&n.ri.has(n.sim)){const a=n.li.get(n.sim),b=n.ri.get(n.sim);F.step(G,n.host?a:b,n.host?b:a);n.li.delete(n.sim-900);n.ri.delete(n.sim-900);n.sim++;k++;after();
   if(n.sim%120===0){const h=F.hash(G);n.hs.set(n.sim,h);n.send({t:'h',f:n.sim,h});if(n.rh.has(n.sim)&&n.rh.get(n.sim)!==h&&n.host)n.send({t:'sync',f:n.sim,g:JSON.stringify(G)});n.hs.delete(n.sim-1200);n.rh.delete(n.sim-1200)}}
 n.stall=k?0:n.stall+1;const w=$('wait');if(n.stall>50){w.textContent='Waiting for the other player…';w.classList.remove('hide');if(n.stall>60*25)netLost('Lost the connection to the other player.')}else w.classList.add('hide')}
/* ---------- the clock ---------- */
function stepOnce(){step1();taps.clear();tl[0]=tl[1]=0}
function step1(){if(mode==='online'){netStep();return}const i0=input(0);let i1=0;
 if(mode==='versus')i1=input(1);else if(mode==='practice'){const q=G.F[1];q.ng=dummy<2;i1=dummy===3?F.think(G,1,1):dummy===1?D:0}else i1=fake?input(1):F.think(G,1,lvl);
 F.step(G,i0,i1);
 if(mode==='practice'&&G.phase==='fight'){G.F[0].sp=100;for(const f of G.F)if((f.st==='idle'||f.st==='crouch')&&f.t>45&&f.hp<f.max){f.hp=Math.min(f.max,f.hp+4);f.red=f.hp}}
 after()}
function tick(now){requestAnimationFrame(tick);let dt=Math.min(.1,(now-last)/1000);last=now;
 if(frozen)return;
 /* the knockout plays at a fifth of the speed for a moment, then eases back: the fight and everything drawn slow together */
 if(run&&G&&!paused){let sl=1;if(koT>0){sl=koT>.4?.2:.2+.8*(1-koT/.4);koT-=dt}acc+=dt*(turbo?1.33:1)*sl;let n=0;while(acc>=1/FPS&&n<4){stepOnce();if(!G)break;acc-=1/FPS;n++}if(acc>.2)acc=0;if(G){hud();V.frame(G,dt*sl,{slow:sl<.9});if(endAt&&now>endAt&&G.phase==='over')showEnd()}}
 else if(G&&paused)V.frame(G,0);
 else if(!G||!run)V.frame(menuG,dt,{menu:1,show:garOn})}
/* ---------- scrap, the shop, the garage ---------- */
function purse(){const t=Shop.S.coins.toLocaleString();for(const id of['scrap','scrap2','scrap3'])$(id).textContent=t}
const itemName=(kind,id)=>((kind==='mod'?MODS:kind==='paint'?V.PAINTS:kind==='fx'?V.FXS:kind==='rule'?RULES:{})[id]||{}).n||'';
const PWT={off:'Switched off for now: weapon and frame mods do not count in any fight.',offline:'Weapon and frame mods count against the computer and on one device. Online duels stay even.',all:'Weapon and frame mods count in every fight, online too.'};
function shopDraw(msg,warn){purse();const L=$('shopList'),n=$('shopNote');L.innerHTML='';n.className='snote'+(warn?' warn':'');
 n.textContent=msg||(Shop.shut?'The shop could not be reached. Check the connection and open the game again.':!Shop.ready?'Opening the shop…':Shop.mode==='live'&&Shop.test?'Test payments are on: no real money is taken.':Shop.mode==='demo'?'Demo till: the money items work here, and nothing is charged.':'Win fights to earn scrap, then spend it here.');
 const sec=(t,sub)=>{const d=document.createElement('div');d.className='sec';d.textContent=t;L.appendChild(d);if(sub){const s=document.createElement('div');s.className='snote';s.textContent=sub;L.appendChild(s)}};
 const row=(title,tag,blurb,label,own,cls,fn)=>{const d=document.createElement('div');d.className='pk'+(own?' own':'');const t=document.createElement('div');t.className='pkT';t.textContent=title;if(tag){const i=document.createElement('i');i.textContent=tag;if(tag==='POWER')i.className='pw';t.appendChild(i)}const b=document.createElement('div');b.className='pkB';b.textContent=blurb;const bt=document.createElement('button');bt.className='sm '+(own?'':cls);bt.textContent=own?'Owned':label;bt.disabled=!!own;if(!own)bt.onclick=fn;d.append(t,b,bt);L.appendChild(d)};
 for(const [kinds,title,sub] of[[['mod'],'WEAPON MODS',PWT[Shop.power()]],[['paint','fx'],'PAINT AND EFFECTS','Looks only. They show in every fight, online too.'],[['rule'],'MATCH MODIFIERS','Switch them on when you choose your bear. Big Heads and Turbo are free.'],[['arena'],'ARENAS','']]){const ps=Shop.cfg.packs.filter(p=>kinds.includes(p.kind));if(!ps.length)continue;sec(title,sub);
  for(const p of ps){const names=p.kind==='arena'?'':' '+(p.items||[]).map(i=>itemName(p.kind,i)).filter(Boolean).join(' · ')+'.';
   row(p.name,p.kind==='mod'?'POWER':'',p.blurb+names,(+p.coins).toLocaleString(),Shop.hasPack(p.id),'coin',()=>{const r=Shop.buyPack(p.id);if(r.ok){Snd.sfx('ok');shopDraw(p.name+' is yours. '+(p.kind==='rule'||p.kind==='arena'?'Pick it when you choose your bear.':'Fit it in the garage.'))}else{Snd.sfx('ui');shopDraw(r.why,1)}})}}
 if(Shop.cfg.products.length){sec('SCRAP AND EXTRAS',Shop.mode==='coins'?'These cost money, and card payments are not open on this site.':'');
  for(const p of Shop.cfg.products)row(p.name,'',p.blurb||'',Shop.price(p),p.kind!=='coins'&&Shop.paid(p.id),'red',async()=>{Snd.sfx('ui');if(Shop.mode==='demo'){Shop.grant(p.id);shopDraw('Demo till: '+p.name+' added. No money was taken.');return}shopDraw('Opening the checkout…');const r=await Shop.buy(p.id);if(!r.ok)shopDraw(r.why,1)})}
 $('shopCode').classList.toggle('hide',Shop.mode!=='live')}
function openShop(msg,warn){if(garOn)closeGarage();shopDraw(msg,warn);show('shop')}
$('pcodeGo').onclick=async()=>{shopDraw('Checking the code…');const r=await Shop.claim($('pcode').value);if(r.ok){$('pcode').value='';Snd.sfx('ok');shopDraw(Shop.product(r.product).name+' is yours.')}else shopDraw(r.why,1)};
$('bShop').onclick=$('purse').onclick=()=>{Snd.sfx('ui');openShop()};$('sBack').onclick=()=>{Snd.sfx('ui');toTitle()};$('sGarage').onclick=()=>{Snd.sfx('ui');openGarage()};
let gSel=0;const gf=$('gFaces');BEARS.forEach((b,i)=>{const d=document.createElement('div');d.className='face';d.style.backgroundPosition=(i*100/9)+'% 0';d.innerHTML='<span>'+b.name+'</span>';d.onclick=()=>{gSel=i;Snd.sfx('ui');garDraw();garShow()};gf.appendChild(d)});
function garShow(){V.setFighters([gSel],null,{looks:[Shop.look(BEARS[gSel].id)]})}
function garDraw(note){purse();const b=BEARS[gSel],e=Shop.fit(b.id),box=$('gSlots');$('gName').textContent=b.name;[...gf.children].forEach((d,i)=>d.classList.toggle('on',i===gSel));box.innerHTML='';
 const W=Object.values(MODS).filter(m=>m.slot==='w'&&(!m.only||m.only===b.id)),Fr=Object.values(MODS).filter(m=>m.slot==='f');
 for(const [slot,kind,title,list] of[['w','mod','WEAPON MOD',W],['f','mod','FRAME MOD',Fr],['paint','paint','PAINT',Object.values(V.PAINTS)],['fx','fx','IMPACT EFFECT',Object.values(V.FXS)]]){const s=document.createElement('div');s.className='slot';const h=document.createElement('b');h.textContent=title;const cs=document.createElement('div');cs.className='chips';s.append(h,cs);
  const chip=(label,id,own,t)=>{const c=document.createElement('span'),on=id?e[slot]===id&&own:!e[slot]||!Shop.owns(kind,e[slot]);c.className='chip'+(on?' fit':'')+(own?'':' lock');c.textContent=label;c.onclick=()=>{Snd.sfx('ui');if(!own){garDraw(inShop(kind,id,label)+(t?' '+t:''));return}Shop.setFit(b.id,slot,id);garDraw(t||'');garShow()};cs.appendChild(c)};
  chip(slot==='paint'?'Factory':'None',null,true,'');for(const m of list)chip(m.n,m.id,Shop.owns(kind,m.id),m.t||'');box.appendChild(s)}
 $('gNote').textContent=note||PWT[Shop.power()]+' Paint and effects show in every fight.'}
function openGarage(){garOn=true;show('garage');layout();garDraw();garShow()}
function closeGarage(){garOn=false;V.setFighters([],null);layout()}
$('bGarage').onclick=()=>{Snd.sfx('ui');openGarage()};$('gBack').onclick=()=>{Snd.sfx('ui');closeGarage();toTitle()};$('gShop').onclick=()=>{Snd.sfx('ui');openShop()};
/* ---------- admin: five taps on the title, then the passcode ---------- */
const PWN={off:'nowhere',offline:'offline only',all:'everywhere, online too'},PWO=['off','offline','all'];let lt=[];
function adminDraw(msg){const on=Shop.admin();$('aLock').classList.toggle('hide',on);$('aOpen').classList.toggle('hide',!on);$('aMsg').textContent=msg||'';$('aPass').value='';if(!on)return;
 $('aPower').textContent='Bought power counts: '+PWN[Shop.power()];$('aAll').textContent='Everything unlocked on this device: '+(Shop.S.adm.all?'yes':'no');
 $('aInfo').textContent='The power switch is kept on this device. It decides your own fights and every online room you host. Other players get the setting in store.json, which is "'+(Shop.cfg.power||'offline')+'" now. Shop: '+(Shop.shut?'price list not loaded':Shop.mode==='live'?(Shop.test?'taking test payments':'taking real payments'):Shop.mode==='demo'?'demo till':'scrap only, no card payments here')+'.'}
$('logo').onclick=()=>{const n=performance.now();lt=lt.filter(t=>n-t<4000);lt.push(n);if(lt.length>=5){lt=[];adminDraw('');show('admin')}};
$('aGo').onclick=async()=>{const ok=await Shop.unlock($('aPass').value);adminDraw(ok?'':Shop.cfg.adminHash?'That is not the passcode.':'Admin cannot be turned on here.')};$('aPass').addEventListener('keydown',e=>{if(e.key==='Enter')$('aGo').click();e.stopPropagation()});
$('aCancel').onclick=$('aBack').onclick=()=>{Snd.sfx('ui');toTitle()};$('aOff').onclick=()=>{Shop.lock();toTitle()};
$('aPower').onclick=()=>{Shop.setPower(PWO[(PWO.indexOf(Shop.power())+1)%3]);adminDraw('')};$('aAll').onclick=()=>{Shop.setAll(!Shop.S.adm.all);adminDraw('')};
$('aCoins').onclick=()=>{Shop.addCoins(1000);purse();adminDraw('1,000 scrap added. You have '+Shop.S.coins.toLocaleString()+'.')};$('aReset').onclick=()=>{Shop.reset();purse();adminDraw('The shop on this device is back to the start: no scrap, nothing owned, nothing fitted.')};
Shop.onChange=purse;Shop.init().then(()=>{purse();chips();if(Shop.justPaid){const j=Shop.justPaid;Shop.justPaid=null;show('');openShop(j.failed?j.why:j.cancelled?'The checkout was closed. Nothing was charged.':Shop.product(j.product).name+' is yours. Thank you.',!!j.failed)}else if(new URLSearchParams(location.search).get('admin')==='1'){adminDraw('');show('admin')}});
V.setArena((Math.random()*3)|0);V.setFighters([],null);layout();show('cover');requestAnimationFrame(tick);
/* the cover: one tap or key opens the menu, and that first touch is also what lets the phone play sound */
{const go=e=>{if($('cover').classList.contains('hide'))return;if(e)e.preventDefault();Snd.unlock();Snd.sfx('ok');if(!invited())show('title');Snd.music('menu')};$('cover').addEventListener('pointerup',go);addEventListener('keydown',e=>{if(!$('cover').classList.contains('hide')&&!e.repeat){keys.clear();taps.clear();go()}})}
if(TEST)window.__tb={get G(){return G},V,F,Snd,BEARS,Shop,get cur(){return cur},openShop,openGarage,closeGarage,set gSel(v){gSel=v},set stage(v){stage=v},set arenaSel(v){arenaSel=v},show,fight(a,b,th,m){mode=m||'arcade';lvl=1;ladder=[b];stage=0;fight([a,b],th||0)},set fake(v){fake=v},set frozen(v){frozen=v},draw(dt,snap){hud();V.frame(G,dt||0,{snap})},get run(){return run},step(n){for(let k=0;k<n;k++)stepOnce()},setMode(m){mode=m},toTitle,start,get net(){return net},set dummy(v){dummy=v}};
