/* Tactical Bearings: scrap, what is owned, what is fitted to each bear, and the till. Nothing here draws anything; app.js asks it.
   What is for sale lives in store.json. Packs cost scrap, which is earned by fighting. A few things cost real money, and those
   can only be bought where the checkout service sits beside the site at /api (the same one Stuffery uses):
     live    the checkout service answers: scrap bundles and the money items go to Stripe
     demo    the till works but takes no money (for trying it out; set "fallback" or a host to "demo" in store.json)
     coins   no checkout here (the GitHub arcade): scrap is earned and spent, and the money items say where they are sold
   If store.json cannot be fetched at all, nothing that has to be bought is unlocked: a bad connection never gives things away.
   Everything a player owns is kept in this browser. There are no accounts, so clearing the browser's data clears it,
   and somebody who edits the page's storage can help himself. */
const KEY='tacbear_shop',GAME='tactical-bearings',day=864e5;
const get=async(u,ms)=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),ms||5000);try{const r=await fetch(u,{cache:'no-store',signal:c.signal});return r.ok?await r.json():null}catch(e){return null}finally{clearTimeout(t)}};
const today=()=>new Date().toISOString().slice(0,10);
const sha=async t=>{try{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}catch(e){return ''}};
/* what nobody has to buy */
const FREE={rule:['bighead','turbo'],arena:['scrapyard','works','roof'],mod:[],paint:[],fx:[]};
const POWER=['off','offline','all'];
const blank=()=>({coins:0,own:[],codes:[],demo:[],eq:{},rules:[],day:'',checked:0,adm:null});
export const Shop={cfg:{packs:[],products:[],earn:{},power:'offline'},shut:false,mode:'coins',test:false,ready:false,S:blank(),justPaid:null,onChange:null,
 load(){try{const o=JSON.parse(localStorage.getItem(KEY)||'{}'),S=blank();S.coins=Math.max(0,Math.floor(+o.coins||0));for(const k of['own','demo','rules'])if(Array.isArray(o[k]))S[k]=o[k].filter(x=>typeof x==='string');
   if(Array.isArray(o.codes))S.codes=o.codes.filter(c=>c&&typeof c.code==='string'&&typeof c.product==='string');if(o.eq&&typeof o.eq==='object')S.eq=o.eq;S.day=String(o.day||'');S.checked=+o.checked||0;if(o.adm&&typeof o.adm==='object')S.adm={power:POWER.includes(o.adm.power)?o.adm.power:null,all:!!o.adm.all};this.S=S}catch(e){this.S=blank()}},
 keep(){try{localStorage.setItem(KEY,JSON.stringify(this.S))}catch(e){}if(this.onChange)this.onChange()},
 async init(){this.load();const got=(await get('store.json?v=6',7000))||(await get('store.json?v=6',12000)),cfg=got&&Array.isArray(got.packs)&&Array.isArray(got.products)?got:null;
  if(cfg)this.cfg=Object.assign({earn:{},power:'offline'},cfg);else this.shut=true;
  const here=cfg&&cfg.hosts&&cfg.hosts[location.hostname],fb=cfg&&cfg.fallback==='demo'?'demo':'coins';
  if(here==='coins'||here==='demo')this.mode=here;else if(cfg){const api=await get('/api/store?game='+GAME,6000);if(api&&api.ok===true){this.mode='live';this.test=!!api.test}else this.mode=fb}
  /* back from the checkout with a purchase code in the address */
  try{const u=new URL(location.href),code=u.searchParams.get('paid'),shop=u.searchParams.get('shop');if(code||shop){u.searchParams.delete('paid');u.searchParams.delete('shop');history.replaceState(null,'',u.pathname+(u.search||'')+u.hash);
    if(code&&this.mode==='live'){const r=await this.claim(code);this.justPaid=r.ok?{product:r.product}:{failed:true,why:r.why}}else if(shop)this.justPaid={cancelled:true}}}catch(e){}
  /* once a day, ask whether each lasting purchase still stands (a refund takes it away). Scrap already spent is not taken back. */
  if(this.mode==='live'&&Date.now()-this.S.checked>day){let any=false;for(const c of this.S.codes.slice()){const p=this.product(c.product);if(!p||p.kind==='coins')continue;const r=await get('/api/claim?game='+GAME+'&code='+encodeURIComponent(c.code),6000);if(r){any=true;if(r.ok!==true)this.S.codes=this.S.codes.filter(q=>q!==c)}}if(any){this.S.checked=Date.now();this.keep()}}
  this.ready=true;if(this.onChange)this.onChange();return this},
 product(id){return this.cfg.products.find(p=>p.id===id)||null},pack(id){return this.cfg.packs.find(p=>p.id===id)||null},
 /* the money items this browser holds */
 paid(id){return this.S.codes.some(c=>c.product===id)||this.S.demo.includes(id)},
 crate(){return this.cfg.products.some(p=>p.kind==='all'&&this.paid(p.id))},
 doubled(){return this.cfg.products.some(p=>p.kind==='double'&&this.paid(p.id))},
 admin(){return !!this.S.adm},
 hasPack(id){return this.S.own.includes(id)||this.crate()||!!(this.S.adm&&this.S.adm.all)},
 packOf(kind,id){return this.cfg.packs.find(p=>p.kind===kind&&(p.items||[]).includes(id))||null},
 /* may this player use this thing? Something in no pack is free, unless the price list never arrived. */
 owns(kind,id){if((FREE[kind]||[]).includes(id))return true;if(this.S.adm&&this.S.adm.all)return true;if(this.shut)return false;const p=this.packOf(kind,id);return p?this.hasPack(p.id):true},
 price(p){if(!p.price)return '';const n=p.price/100,c=(this.cfg.currency||'usd').toUpperCase();try{return new Intl.NumberFormat(undefined,{style:'currency',currency:c}).format(n)}catch(e){return '$'+n.toFixed(2)}},
 /* ---- scrap ---- */
 earn(n,first){n=Math.max(0,Math.round(n));let bonus=0;if(first&&this.S.day!==today()){this.S.day=today();bonus=Math.round(this.cfg.earn.firstWinOfDay||0)}const got=(n+bonus)*(this.doubled()?2:1);this.S.coins+=got;this.keep();return {got,bonus:bonus*(this.doubled()?2:1),doubled:this.doubled()}},
 buyPack(id){const p=this.pack(id);if(!p||this.shut)return {ok:false,why:'That is not for sale.'};if(this.hasPack(id))return {ok:true};const c=Math.max(0,Math.round(+p.coins||0));if(this.S.coins<c)return {ok:false,why:'You need '+(c-this.S.coins).toLocaleString()+' more scrap.'};this.S.coins-=c;this.S.own.push(id);this.keep();return {ok:true}},
 /* a money item has been paid for (or pretend-paid, in demo) */
 grant(id,code){const p=this.product(id);if(!p)return false;if(this.mode==='demo'&&!code){if(p.kind==='coins')this.S.coins+=Math.round(+p.coins||0);else if(!this.S.demo.includes(id))this.S.demo.push(id);this.keep();return true}
  if(!code||this.S.codes.some(c=>c.code===code))return false;this.S.codes.push({code,product:id});if(p.kind==='coins')this.S.coins+=Math.round(+p.coins||0);this.keep();return true},
 /* live: off to Stripe. demo: the caller shows its own pretend till, then calls grant. coins: this site does not sell it. */
 async buy(id){const p=this.product(id);if(!p||this.shut)return {ok:false,why:'That is not for sale.'};
  if(this.mode==='coins'){if(/^https:\/\//.test(this.cfg.storeUrl||'')){location.href=this.cfg.storeUrl;return {ok:true}}return {ok:false,why:'Card payments are not open on this site. Everything else in the shop can be bought with scrap you earn.'}}
  if(this.mode!=='live')return {ok:false,why:'demo'};
  try{const r=await fetch('/api/checkout',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({game:GAME,product:id})}),j=await r.json();if(r.ok&&j.url&&/^https:\/\/[a-z0-9.-]*stripe\.com\//.test(j.url)){location.href=j.url;return {ok:true}}return {ok:false,why:j.error||'The checkout could not be opened.'}}catch(e){return {ok:false,why:'The checkout could not be reached. Check the connection and try again.'}}},
 /* a purchase code: straight back from the checkout, or typed in on another phone. A code for scrap only counts for an hour after it was bought. */
 async claim(code){code=String(code||'').trim();if(!/^cs_(test|live)_[A-Za-z0-9]{8,200}$/.test(code))return {ok:false,why:'That does not look like a purchase code.'};if(this.mode!=='live')return {ok:false,why:'Purchases can only be checked where the game is sold.'};
  if(this.S.codes.some(c=>c.code===code))return {ok:false,why:'That code has already been used here.'};
  const r=await get('/api/claim?game='+GAME+'&code='+encodeURIComponent(code),8000);if(!r)return {ok:false,why:'The shop could not be reached. Try again in a moment.'};const p=r.ok===true?this.product(r.product):null;if(!p)return {ok:false,why:r.refunded?'That purchase was refunded.':'That purchase could not be found.'};
  if(p.kind==='coins'&&!(r.created&&Date.now()/1000-r.created<3600))return {ok:false,why:'A code for scrap only works for an hour after it was bought, on the phone that bought it.'};
  this.grant(p.id,code);return {ok:true,product:p.id}},
 /* ---- what is fitted to each bear ---- */
 fit(bear){const e=this.S.eq[bear]||{};return {w:e.w||null,f:e.f||null,paint:e.paint||null,fx:e.fx||null}},
 setFit(bear,slot,id){const e=this.S.eq[bear]||(this.S.eq[bear]={});if(id)e[slot]=id;else delete e[slot];this.keep()},
 /* only what he still owns leaves the garage */
 look(bear){const e=this.fit(bear);return {paint:e.paint&&this.owns('paint',e.paint)?e.paint:null,fx:e.fx&&this.owns('fx',e.fx)?e.fx:null}},
 mods(bear){const e=this.fit(bear),o=[];if(e.w&&this.owns('mod',e.w))o.push(e.w);if(e.f&&this.owns('mod',e.f))o.push(e.f);return o},
 rules(){return this.S.rules.filter(r=>this.owns('rule',r))},
 setRule(id,on){const s=new Set(this.S.rules);if(on)s.add(id);else s.delete(id);this.S.rules=[...s];this.keep()},
 /* ---- where bought power counts: 'off' nowhere, 'offline' against the computer and on one device, 'all' online too ---- */
 power(){return (this.S.adm&&this.S.adm.power)||(POWER.includes(this.cfg.power)?this.cfg.power:'offline')},
 /* ---- admin: the passcode's fingerprint is in store.json. This is checked in the browser, so it keeps ordinary players out and no more. ---- */
 async unlock(pass){const h=this.cfg.adminHash;if(!h||this.shut)return false;if((await sha(String(pass||'')))!==h)return false;if(!this.S.adm)this.S.adm={power:null,all:false};this.keep();return true},
 lock(){this.S.adm=null;this.keep()},
 setPower(p){if(this.S.adm){this.S.adm.power=POWER.includes(p)?p:null;this.keep()}},
 setAll(on){if(this.S.adm){this.S.adm.all=!!on;this.keep()}},
 addCoins(n){if(this.S.adm){this.S.coins+=n;this.keep()}},
 reset(){const adm=this.S.adm;this.S=blank();this.S.adm=adm?{power:adm.power,all:false}:null;this.keep()}};
