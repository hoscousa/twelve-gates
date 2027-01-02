/* Fluff Ops: the player's side of things. Profiles, each soldier's arsenal and stock, scrap, packs, and what a fight pays. */
import {CHARS,WEAPONS,upgOf,MISSIONS,rankOf} from './game.js?v=5';
const KEY='fluffops_profiles',GAME='fluff-ops';
/* the stash guns any soldier can buy and carry, and what each costs in scrap */
export const GUNS={pistol:{cost:0},ar:{cost:400},smg:{cost:450},sg:{cost:500},dmr:{cost:650},mpk:{cost:500},sk:{cost:600},ak:{cost:800},fifty:{cost:1500},gat:{cost:1800}};
export const UPCOST=[120,260,480],MAXUP=3;
/* gear is worn, one piece to a place on the body; fx is what it does in a fight */
export const GEAR={helmet:{n:'THIMBLE HELMET',slot:'head',t:'Headshots on you do 35% less.',cost:350,fx:{helm:.65}},goggles:{n:'RECON GOGGLES',slot:'face',t:'Enemies within 16 metres show on your map.',cost:300,fx:{scan:16}},
 pack:{n:'STUFFING PACK',slot:'back',t:'25 more stuffing.',cost:400,fx:{hp:25}},plate:{n:'BUTTON PLATE',slot:'chest',t:'All damage to you is cut by 12%.',cost:450,fx:{armor:.88}},satchel:{n:'AMMO SATCHEL',slot:'belt',t:'Half as many spare rounds again, and one more grenade.',cost:300,fx:{resK:1.5,nades:1}}};
/* supplies are used up: one each fight, if you choose to bring it */
export const SUPPLY={kite:{n:'KITE VOUCHER',t:'Start with a recon kite ready to fly.',cost:60},patch:{n:'PATCH KIT',t:'Stitches you back up once when you would fall.',cost:90}};
/* packs: bought with scrap where a scrap price is given, or with a card where the shop is open */
export const PACKS=[{id:'starter',n:'STARTER STASH',t:'1,200 scrap to spend as you like.',usd:'1.99',give:{scrap:1200}},
 {id:'quarter',n:'QUARTERMASTER PACK',t:'The four standard stash guns: rifle, SMG, shotgun and marksman rifle.',usd:'3.99',scrap:1500,give:{guns:['ar','smg','sg','dmr']}},
 {id:'heavy',n:'HEAVY ARMS PACK',t:'The five heavy hitters: MPK, SK Carbine, AK, Big Fifty and Gatling Gun.',scrap:3900,give:{guns:['mpk','sk','ak','fifty','gat']}},
 {id:'field',n:'FIELD GEAR PACK',t:'All five pieces of gear, with 3 patch kits and 3 kite vouchers.',usd:'3.99',scrap:1500,give:{gear:['helmet','goggles','pack','plate','satchel'],supply:{patch:3,kite:3}}},
 {id:'vault',n:'BARON\'S VAULT',t:'The four standard stash guns, every piece of gear, 5 of each supply and 3,000 scrap.',usd:'7.99',give:{scrap:3000,guns:['ar','smg','sg','dmr'],gear:['helmet','goggles','pack','plate','satchel'],supply:{patch:5,kite:5}}}];
/* the bears you can make your own from: the first is free, the others stay locked until bought with scrap or earned in the story */
export const STYLES=[{id:'brass',n:'BRASSWORK',model:'cyborg',t:'Half patchwork plush, half brass machine.'},{id:'frost',n:'FROSTLINE',model:'cyborg-frost',t:'White plush and cold chrome, with ice-blue eyes.',scrap:900},{id:'night',n:'NIGHTSHIFT',model:'cyborg-night',t:'Black plush, gunmetal and red.',story:true}];
export const FURS=[['ORIGINAL',0xffffff],['HONEY',0xd9a860],['COCOA',0x8a5a36],['CREAM',0xf0e2c4],['ASH',0x9a9aa2],['RUST',0xc0623a],['MOSS',0x7f9a5c]];
let DB={cur:null,list:[],claimed:[]};try{const d=JSON.parse(localStorage.getItem(KEY)||'null');if(d&&Array.isArray(d.list))DB=Object.assign(DB,d)}catch(e){}
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(DB))}catch(e){}};
/* ---------- admin: the passcode's fingerprint is kept here, never the passcode. It is checked in the browser, so it keeps ordinary players out and no more.
   With the switch on, every soldier on this device has every gun and piece of gear, full upgrades, every bear style, every mission and supplies that do not run out.
   Nothing he really owns is changed: what he carried before is put aside and comes back when the switch goes off. ---------- */
const ADMH='f5427efbe82f433e664072aff8a5f5e760da2d09b64f1a4d0ec82034525b37c5',sha=async t=>{try{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}catch(e){return ''}};
export const admin=()=>!!DB.adm,allOn=()=>!!(DB.adm&&DB.adm.all);
export async function unlockAdmin(pass){if((await sha(String(pass||'').trim()))!==ADMH)return false;if(!DB.adm)DB.adm={all:false};store();return true}
export const ownsGun=(p,id)=>!!GUNS[id]&&(!!p.guns[id]||allOn()),ownsGear=(p,id)=>!!GEAR[id]&&(p.gear.includes(id)||allOn()),stock=(p,id)=>allOn()?Infinity:(p.supply[id]||0);
const kitOf=p=>({prim:p.prim,sec:p.sec,side:p.side,on:Object.assign({},p.on),bring:Object.assign({},p.bring),style:p.char.style}),kitTo=(p,k)=>{p.prim=k.prim;p.sec=k.sec;p.side=k.side;p.on=Object.assign({},k.on);p.bring=Object.assign({},k.bring);if(p.char.kind==='custom'&&k.style)p.char.style=k.style};
/* put a soldier back inside what he really owns */
function fit(p){if(!p.guns[p.prim])p.prim='pistol';if(p.sec&&(!p.guns[p.sec]||p.sec===p.prim))p.sec=null;if(!p.guns[p.side])p.side='pistol';for(const s in p.on)if(p.on[s]&&!p.gear.includes(p.on[s]))p.on[s]=null;for(const k in p.bring)if(!(p.supply[k]>0))p.bring[k]=false;if(p.char.kind==='custom'&&p.char.style&&!hasStyle(p,p.char.style))p.char.style=STYLES[0].id}
export function setAll(v){v=!!v;if(!DB.adm||!!DB.adm.all===v)return;for(const p of DB.list){if(v){p.kit0=kitOf(p);if(p.kitA)kitTo(p,p.kitA)}else{p.kitA=kitOf(p);if(p.kit0)kitTo(p,p.kit0);delete p.kit0}}DB.adm.all=v;if(!v)for(const p of DB.list)fit(p);store()}
export function lockAdmin(){setAll(false);for(const p of DB.list)delete p.kitA;DB.adm=null;store()}
export function addScrap(p,n){p.scrap+=n;store()}
export const list=()=>DB.list,cur=()=>DB.list.find(p=>p.id===DB.cur)||null,select=id=>{DB.cur=id;store()},save=store;
export function remove(id){DB.list=DB.list.filter(p=>p.id!==id);if(DB.cur===id)DB.cur=DB.list.length?DB.list[0].id:null;store()}
const clean=s=>(String(s||'').replace(/[^A-Za-z0-9 _-]/g,'').trim().slice(0,14)||'SOLDIER').toUpperCase();
/* char: {kind:'bear', id} for one of the ten weapon bears, or {kind:'custom', fur} for a plain bear you kit out yourself */
export function create(name,char,xp){const own=char.kind==='custom',p={id:'p'+Date.now().toString(36)+((Math.random()*1e4)|0),name:clean(name),made:Date.now(),char,xp:xp||0,scrap:own?450:150,guns:{pistol:{}},sigUp:{},side:'pistol',prim:'pistol',sec:null,gear:[],on:{},supply:{kite:1,patch:1},bring:{kite:false,patch:false},
  stats:{matches:0,wins:0,missions:0,kills:0,falls:0,heads:0,best:0,time:0,earned:0},story:{}};DB.list.push(p);DB.cur=p.id;store();return p}
export const styleOf=p=>STYLES.find(s=>s.id===(p.char&&p.char.style))||STYLES[0];
/* p may be nobody yet: then only the free style is open */
export const hasStyle=(p,id)=>{const s=STYLES.find(q=>q.id===id);if(!s)return false;if(!s.scrap&&!s.story)return true;if(allOn())return true;if(!p)return false;return (p.styles||[]).includes(id)||(!!s.story&&MISSIONS.filter(m=>!m.act||m.act===1).every(m=>(p.story[m.id]||{}).stars))};
export function buyStyle(p,id){const s=STYLES.find(q=>q.id===id);if(!s||!s.scrap||hasStyle(p,id)||p.scrap<s.scrap)return false;p.scrap-=s.scrap;(p.styles=p.styles||[]).push(id);store();return true}
export const bearOf=p=>p.char.kind==='bear'?CHARS.find(c=>c.id===p.char.id)||CHARS[6]:null;
export function setChar(p,char){p.char=char;store()}
export function gearFx(p){const fx={};for(const s in p.on){const g=GEAR[p.on[s]];if(g&&ownsGear(p,p.on[s]))for(const k in g.fx)fx[k]=k==='hp'||k==='nades'||k==='scan'?(fx[k]||0)+g.fx[k]:(fx[k]||1)*g.fx[k]}return fx}
/* what the rules need to put this soldier on the field */
const eff=(p,id)=>id&&ownsGun(p,id)?id:null,fullUps=wid=>{const o={};for(const l of upgOf(WEAPONS[wid]))o[l]=MAXUP;return o};
export function charOf(p){const b=bearOf(p),gear=gearFx(p);if(b){const side=eff(p,p.side)||'pistol';return {model:b.model,hp:b.hp,spd:b.spd,gear,inv:[{id:b.sig,ups:upsOf(p,b.sig)},{id:side,ups:upsOf(p,side)}]}}
 const prim=eff(p,p.prim)||'pistol',sec=eff(p,p.sec),inv=[{id:prim,ups:upsOf(p,prim)}];if(sec&&sec!==prim)inv.push({id:sec,ups:upsOf(p,sec)});return {model:styleOf(p).model,hp:110,spd:1.03,gear,inv}}
/* what the turntable needs to show him */
export function showOf(p){const b=bearOf(p),worn=Object.values(p.on).filter(g=>g&&ownsGear(p,g));if(b)return {model:b.model,armed:true,att:[eff(p,p.side)||'pistol',...worn]};const prim=eff(p,p.prim)||'pistol',sec=eff(p,p.sec);return {model:styleOf(p).model,fur:p.char.fur,att:[prim,...(sec&&sec!==prim?[sec]:[]),...worn]}}
export const upsOf=(p,wid)=>allOn()?fullUps(wid):wid.startsWith('a-')?(p.sigUp[bearOf(p).id]||{}):(p.guns[wid]||{});
export function buyGun(p,id){const g=GUNS[id];if(!g||p.guns[id]||p.scrap<g.cost)return false;p.scrap-=g.cost;p.guns[id]={};if(!bearOf(p)&&p.prim==='pistol'){p.prim=id;p.sec='pistol'}store();return true}
export function equip(p,id,slot){if(!ownsGun(p,id))return false;if(bearOf(p))p.side=id;else if(slot==='sec'){if(p.prim===id)p.prim=p.sec||'pistol';p.sec=id}else{if(p.sec===id)p.sec=p.prim;p.prim=id}store();return true}
export function upgrade(p,wid,line){if(allOn())return false;let u;if(wid.startsWith('a-')){const b=bearOf(p);if(!b||b.sig!==wid)return false;u=p.sigUp[b.id]=p.sigUp[b.id]||{}}else u=p.guns[wid];if(!u||!upgOf(WEAPONS[wid]).includes(line))return false;const lv=u[line]||0;if(lv>=MAXUP||p.scrap<UPCOST[lv])return false;p.scrap-=UPCOST[lv];u[line]=lv+1;store();return true}
export function buyGear(p,id){const g=GEAR[id];if(!g||p.gear.includes(id)||p.scrap<g.cost)return false;p.scrap-=g.cost;p.gear.push(id);p.on[g.slot]=id;store();return true}
export function wear(p,id){const g=GEAR[id];if(!g||!ownsGear(p,id))return false;p.on[g.slot]=p.on[g.slot]===id?null:id;store();return true}
export function buySupply(p,id){const s=SUPPLY[id];if(!s||p.scrap<s.cost)return false;p.scrap-=s.cost;p.supply[id]=(p.supply[id]||0)+1;store();return true}
export function bring(p,id){p.bring[id]=!p.bring[id]&&stock(p,id)>0;store()}
/* taken out of the stock as a fight starts */
export function spend(p){const o={};if(allOn()){for(const k in SUPPLY)o[k]=!!p.bring[k];return o}for(const k in SUPPLY){o[k]=!!p.bring[k]&&(p.supply[k]||0)>0;if(o[k]){p.supply[k]--;if(!p.supply[k])p.bring[k]=false}}store();return o}
export function grant(p,give){if(give.scrap)p.scrap+=give.scrap;for(const g of give.guns||[])if(!p.guns[g])p.guns[g]={};for(const g of give.gear||[])if(!p.gear.includes(g))p.gear.push(g);for(const k in give.supply||{})p.supply[k]=(p.supply[k]||0)+give.supply[k];store()}
export const hasAll=(p,k)=>!k.give.scrap&&(k.give.guns||[]).every(g=>p.guns[g])&&(k.give.gear||[]).every(g=>p.gear.includes(g))&&!k.give.supply;
export function buyPack(p,id){const k=PACKS.find(q=>q.id===id);if(!k||!k.scrap||p.scrap<k.scrap||hasAll(p,k))return false;p.scrap-=k.scrap;grant(p,k.give);return true}
const SKK={recruit:.75,regular:1,veteran:1.25};
function tally(p,G,won){const P=G.ents[0],s=p.stats;s.kills+=P.kills;s.falls+=P.deaths;s.heads+=P.heads;s.best=Math.max(s.best,P.best);s.time+=Math.round(G.t);if(won)s.wins++}
/* what a bot match pays */
export function payMatch(p,G,skill){const P=G.ents[0],won=G.win===0,r0=rankOf(p.xp),scrap=Math.round(((won?120:G.win<0?80:50)+P.kills*4+P.heads*6)*(SKK[skill]||1)),xp=P.pts+(won?400:150);p.stats.matches++;tally(p,G,won);p.scrap+=scrap;p.stats.earned+=scrap;p.xp+=xp;store();return {won,scrap,xp,rank:rankOf(p.xp),up:rankOf(p.xp)>r0}}
/* what a mission pays: full pay the first time, less for a replay, and a bonus for each new star. Stars: done; done with no more than one fall; done with no fall inside the par time */
export function payMission(p,M,G,skill){const P=G.ents[0],S=G.st,won=G.win===0,r0=rankOf(p.xp),prev=p.story[M.id]||{stars:0,best:0};let stars=0,scrap=20+P.kills*3;
 if(won){stars=1+(S.deaths<=1?1:0)+(S.deaths===0&&G.t<=M.par?1:0);scrap=Math.round((prev.stars?M.pay*.4:M.pay)*(SKK[skill]||1))+Math.max(0,stars-prev.stars)*30+P.kills*3;p.story[M.id]={stars:Math.max(prev.stars,stars),best:prev.best?Math.min(prev.best,Math.round(G.t)):Math.round(G.t)};if(!prev.stars)p.stats.missions++}
 const xp=P.pts+(won?500:100);tally(p,G,false);p.scrap+=scrap;p.stats.earned+=scrap;p.xp+=xp;store();return {won,stars,scrap,xp,first:won&&!prev.stars,rank:rankOf(p.xp),up:rankOf(p.xp)>r0}}
export const unlocked=(p,i)=>i===0||allOn()||!!(p.story[MISSIONS[i-1].id]||{}).stars;
/* ---------- card payments: only where the arcade's checkout service is running beside the game ---------- */
let open=null;
export async function shopOpen(){if(open!==null)return open;try{const c=new AbortController(),t=setTimeout(()=>c.abort(),5000),r=await fetch('/api/store?game='+GAME,{cache:'no-store',signal:c.signal});clearTimeout(t);const j=await r.json();open=r.ok&&j&&j.ok?{test:!!j.test}:false}catch(e){open=false}return open}
export async function checkout(id){try{const r=await fetch('/api/checkout',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({game:GAME,product:id})}),j=await r.json().catch(()=>({}));if(j.ok&&j.url){location.href=j.url;return ''}return j.error||'The checkout could not be opened.'}catch(e){return 'The payment service could not be reached.'}}
/* coming back from the card page: ask the service whether it was paid, then add the pack once */
export async function claim(){let code='';try{code=new URLSearchParams(location.search).get('paid')||''}catch(e){}if(!code)return null;try{history.replaceState(null,'',location.pathname)}catch(e){}
 if(DB.claimed.includes(code))return {ok:false,msg:'That purchase was already added.'};const p=cur();if(!p)return {ok:false,msg:'Make a profile first, then open the purchase link again.'};
 try{const r=await fetch('/api/claim?game='+GAME+'&code='+encodeURIComponent(code),{cache:'no-store'}),j=await r.json(),k=j&&j.ok&&PACKS.find(q=>q.id===j.product);if(k){grant(p,k.give);DB.claimed.push(code);store();return {ok:true,msg:k.n+' added to '+p.name+'.'}}return {ok:false,msg:'That purchase could not be confirmed.'}}catch(e){return {ok:false,msg:'The payment service could not be reached.'}}}
