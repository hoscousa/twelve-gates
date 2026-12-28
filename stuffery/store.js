/* Stuffery: the shop, sponsors and adverts. Nothing here draws the game; app.js asks it what is locked and what to show.
   What is for sale lives in store.json, who is sponsoring in sponsors.json. Three ways a copy of the game can run:
     free   everything is open and there is no shop (the arcade copy)
     demo   the shop works but takes no money (for trying it out)
     live   the shop sends buyers to Stripe, through the checkout service that sits beside the site at /api
     closed things are locked but nothing can be bought here; the shop points to where the game is sold, if store.json says
     app    inside the iPhone app: prices, purchases and restoring all go through Apple, by way of the app itself
   store.json can name sites that are always free under "hosts". Anywhere else, a copy is live when the checkout service
   answers, and otherwise does what store.json says under "fallback". A slow connection must never turn a paid copy into a
   free one, so the fallback for the real site is "closed". */
const KEY='stuffery_store',GAME='stuffery',day=864e5;
const get=async(u,ms)=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),ms||5000);try{const r=await fetch(u,{cache:'no-store',signal:c.signal});return r.ok?await r.json():null}catch(e){return null}finally{clearTimeout(t)}};
const today=()=>new Date().toISOString().slice(0,10);
/* the iPhone app leaves a door open for the shop: one message in, one answer back */
const door=()=>{try{return window.webkit&&window.webkit.messageHandlers&&window.webkit.messageHandlers.stufferyStore||null}catch(e){return null}};
const ask=async(op,more)=>{try{return await door().postMessage(Object.assign({op},more||{}))}catch(e){return null}};
/* the price list is asked for three times before giving up, and giving up never makes the game free: without a list,
   part two stays shut and the shop says it cannot be reached */
const patient=async u=>(await get(u,6000))||(await get(u,10000))||(await get(u,15000));
const SHUT={products:[{id:'full',kind:'levels',name:'The Full Adventure',blurb:'',price:0,levels:[5,999]}],soon:[],freeLevels:5,ads:{},fallback:'closed'};
export const Store={cfg:{products:[],soon:[],freeLevels:99,ads:{}},mode:'free',test:false,ready:false,sponsors:[],live:new Set(),demo:new Set(),app:new Set(),appPrice:{},onChange:null,codes:[],checked:0,adsOn:false,levelsDone:0,justPaid:null,
 load(){try{const o=JSON.parse(localStorage.getItem(KEY)||'{}');this.codes=Array.isArray(o.codes)?o.codes.filter(c=>c&&typeof c.code==='string'&&typeof c.product==='string'):[];this.demo=new Set(Array.isArray(o.demo)?o.demo:[]);this.checked=+o.checked||0}catch(e){}this.live=new Set(this.codes.map(c=>c.product))},
 keep(){try{localStorage.setItem(KEY,JSON.stringify({codes:this.codes,demo:[...this.demo],checked:this.checked}))}catch(e){}},
 async init(){this.load();const [got,sp]=await Promise.all([patient('store.json'),get('sponsors.json',8000)]),cfg=got&&Array.isArray(got.products)?got:null;this.cfg=cfg?Object.assign({soon:[],ads:{}},cfg):SHUT;
  const d=today();this.sponsors=(sp&&Array.isArray(sp.sponsors)?sp.sponsors:[]).filter(s=>s&&s.active!==false&&s.advertiser&&Array.isArray(s.spots)&&(!s.from||s.from<=d)&&(!s.to||s.to>=d)&&(!s.link||/^https:\/\//.test(s.link))).map(s=>Object.assign({},s,{advertiser:String(s.advertiser).slice(0,40),line:String(s.line||'').slice(0,60)}));
  if(door()){/* in the app there is no website shop to look for */this.mode='app';const [pr,own]=await Promise.all([ask('products',{ids:this.cfg.products.map(p=>p.id)}),ask('owned')]);for(const q of Array.isArray(pr)?pr:[])if(q&&q.id)this.appPrice[q.id]=String(q.price||'');this.app=new Set(Array.isArray(own)?own:[]);
   /* the app calls this when something changes outside the shop: a refund, or a purchase a parent approved later */
   window.stufferyOwned=list=>{this.app=new Set(Array.isArray(list)?list:[]);if(this.onChange)this.onChange()};this.ready=true;return this}
  const M=['free','demo','closed'],fb=M.includes(this.cfg.fallback)?this.cfg.fallback:'closed',here=cfg&&this.cfg.hosts&&this.cfg.hosts[location.hostname];
  if(M.includes(here))this.mode=here;else{let api=cfg?await get('/api/store?game='+GAME,7000):null;if(!api&&cfg&&fb==='closed')api=await get('/api/store?game='+GAME,9000);if(api&&api.ok===true){this.mode='live';this.test=!!api.test}else this.mode=fb}
  /* back from the checkout with a purchase code in the address */
  try{const u=new URL(location.href),code=u.searchParams.get('paid'),shop=u.searchParams.get('shop');if(code||shop){u.searchParams.delete('paid');u.searchParams.delete('shop');history.replaceState(null,'',u.pathname+(u.search||'')+u.hash);if(code&&this.mode==='live'){const r=await this.claim(code);this.justPaid=r.ok?{product:r.product,code}:{failed:true,why:r.why}}else if(shop)this.justPaid={cancelled:true}}}catch(e){}
  /* once a day, ask whether each purchase still stands (a refund takes it away) */
  if(this.mode==='live'&&this.codes.length&&Date.now()-this.checked>day){let any=false;for(const c of this.codes.slice()){const r=await get('/api/claim?game='+GAME+'&code='+encodeURIComponent(c.code),6000);if(r){any=true;if(r.ok!==true)this.codes=this.codes.filter(q=>q!==c)}}if(any){this.checked=Date.now();this.live=new Set(this.codes.map(c=>c.product));this.keep()}}
  this.ads();this.ready=true;return this},
 selling(){return this.mode!=='free'},
 product(id){return this.cfg.products.find(p=>p.id===id)||null},
 /* owning a bundle is owning what is in it */
 has(id){const set=this.mode==='app'?this.app:this.mode==='live'?this.live:this.mode==='demo'?this.demo:new Set();if(set.has(id))return true;return this.cfg.products.some(p=>p.kind==='bundle'&&set.has(p.id)&&(p.includes||[]).includes(id))},
 levelProduct(i){if(!this.selling()||i<this.cfg.freeLevels)return null;return this.cfg.products.find(p=>p.kind==='levels'&&i>=p.levels[0]&&i<=p.levels[1])||null},
 levelLocked(i){const p=this.levelProduct(i);return !!p&&!this.has(p.id)},
 itemProduct(id){return this.cfg.products.find(p=>p.kind==='outfits'&&(p.items||[]).includes(id))||null},
 itemLocked(id){if(!this.selling())return false;const p=this.itemProduct(id);return !!p&&!this.has(p.id)},
 price(p){if(this.mode==='app')return this.appPrice[p.id]||'';if(!p.price)return '';const n=p.price/100,c=(this.cfg.currency||'usd').toUpperCase();try{return new Intl.NumberFormat(undefined,{style:'currency',currency:c}).format(n)}catch(e){return '$'+n.toFixed(2)}},
 /* a bundle is not worth offering once everything in it is owned */
 owned(p){return this.has(p.id)||(p.kind==='bundle'&&(p.includes||[]).every(q=>this.has(q)))},
 grant(id,code){if(this.mode==='demo')this.demo.add(id);else if(code&&!this.codes.some(c=>c.code===code)){this.codes.push({code,product:id});this.live=new Set(this.codes.map(c=>c.product))}this.keep()},
 /* live: off to Stripe. demo: the caller shows its own pretend till and then calls grant. teaser: off to where it is sold */
 async buy(id){const p=this.product(id);if(!p)return {ok:false,why:'That is not for sale.'};
  if(this.mode==='app'){const r=await ask('buy',{id});if(r&&r.ok===true){this.app.add(id);return {ok:true,done:true}}return {ok:false,cancelled:!!(r&&r.cancelled),why:r&&r.why||'The App Store could not be reached.'}}if(this.mode==='closed'){if(/^https:\/\//.test(this.cfg.storeUrl||'')){location.href=this.cfg.storeUrl;return {ok:true}}return {ok:false,why:'The shop cannot be reached right now. Check the connection and open the game again.'}}
  if(this.mode!=='live')return {ok:false,why:'demo'};
  try{const r=await fetch('/api/checkout',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({game:GAME,product:id})}),j=await r.json();if(r.ok&&j.url&&/^https:\/\/[a-z0-9.-]*stripe\.com\//.test(j.url)){location.href=j.url;return {ok:true}}return {ok:false,why:j.error||'The checkout could not be opened.'}}catch(e){return {ok:false,why:'The checkout could not be reached. Check the connection and try again.'}}},
 /* in the app: ask Apple what this person has already bought */
 async restore(){if(this.mode!=='app')return {ok:false,why:''};const list=await ask('restore');if(!Array.isArray(list))return {ok:false,why:'The App Store could not be reached.'};this.app=new Set(list);return {ok:true,count:list.length}},
 async claim(code){code=String(code||'').trim();if(!/^cs_(test|live)_[A-Za-z0-9]{8,200}$/.test(code))return {ok:false,why:'That does not look like a purchase code.'};if(this.mode!=='live')return {ok:false,why:'Purchases can only be checked where the game is sold.'};
  const r=await get('/api/claim?game='+GAME+'&code='+encodeURIComponent(code),8000);if(!r)return {ok:false,why:'The shop could not be reached. Try again in a moment.'};if(r.ok!==true||!this.product(r.product))return {ok:false,why:r.refunded?'That purchase was refunded.':'That purchase could not be found.'};this.grant(r.product,code);return {ok:true,product:r.product}},
 /* ---- sponsors ---- */
 spot(name,n){const a=this.sponsors.filter(s=>s.spots.includes(name));return a.length?a[(n==null?Math.floor(Math.random()*a.length):n)%a.length]:null},
 levelSponsor(i){return this.sponsors.find(s=>s.spots.includes('level')&&(s.level===i+1||(Array.isArray(s.levels)&&s.levels.includes(i+1))))||null},
 /* ---- adverts between levels, and one to watch for more tries. Off until store.json names an ad account ---- */
 noAds(){return this.cfg.products.some(p=>p.noAds&&this.has(p.id))},
 ads(){const a=this.cfg.ads||{};if(this.adsOn||a.provider!=='adsense'||!/^ca-pub-\d{6,20}$/.test(a.client||'')||!this.selling())return;const s=document.createElement('script');s.async=true;s.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+a.client;s.crossOrigin='anonymous';s.setAttribute('data-ad-frequency-hint','120s');if(a.test!==false)s.setAttribute('data-adbreak-test','on');if(a.childDirected!==false)s.setAttribute('data-tag-for-child-directed-treatment','1');document.head.append(s);window.adsbygoogle=window.adsbygoogle||[];this.push({preloadAdBreaks:'on',sound:'on'});this.adsOn=true},
 push(o){(window.adsbygoogle=window.adsbygoogle||[]).push(o)},
 /* call when a level is finished; done() runs when the advert is over, or at once if there is none to show */
 between(hooks,done){this.levelsDone++;const a=this.cfg.ads||{},every=Math.max(1,a.everyLevels||2);if(!this.adsOn||this.noAds()||this.levelsDone%every){done();return}let fin=false;const end=()=>{if(!fin){fin=true;clearTimeout(t);done()}},t=setTimeout(end,3500);
  try{this.push({type:'next',name:'level-complete',beforeAd:()=>{clearTimeout(t);hooks.quiet(true)},afterAd:()=>hooks.quiet(false),adBreakDone:end})}catch(e){end()}},
 /* offer(show) is called only if an advert is ready; earned() only if it was watched to the end */
 reward(hooks,offer,earned){if(!this.adsOn)return;try{this.push({type:'reward',name:'more-tries',beforeAd:()=>hooks.quiet(true),afterAd:()=>hooks.quiet(false),beforeReward:show=>offer(show),adDismissed:()=>{},adViewed:()=>earned(),adBreakDone:()=>{}})}catch(e){}},
 tries(){return Math.max(1,Math.min(6,(this.cfg.ads||{}).rewardTries||3))}};
