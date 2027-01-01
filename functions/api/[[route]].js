/* The checkout service for the arcade's games. It runs on Cloudflare Pages beside the site and is the only
   thing that talks to Stripe. It needs one secret, STRIPE_SECRET_KEY, typed into the Cloudflare project's
   own settings by the owner. Prices are never taken from the browser: they are read from the game's own
   store.json on this site.
     GET  /api/store?game=stuffery            is the shop open here, and is it taking test payments
     POST /api/checkout  {game, product}      start a card payment; answers with the Stripe page to go to
     GET  /api/claim?game=stuffery&code=cs_…  is this purchase paid for and not refunded; which product, and when it was made */
const json=(o,status)=>new Response(JSON.stringify(o),{status:status||200,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store'}});
const GAME=/^[a-z0-9-]{1,40}$/,CODE=/^cs_(test|live)_[A-Za-z0-9]{8,200}$/;
async function catalogue(env,request,game){if(!GAME.test(game||''))return null;try{const r=await env.ASSETS.fetch(new URL('/'+game+'/store.json',request.url));if(!r.ok)return null;const c=await r.json();return c&&Array.isArray(c.products)?c:null}catch(e){return null}}
async function stripe(env,method,path,params){const r=await fetch('https://api.stripe.com/v1/'+path,{method,headers:Object.assign({authorization:'Bearer '+env.STRIPE_SECRET_KEY},params?{'content-type':'application/x-www-form-urlencoded'}:{}),body:params?new URLSearchParams(params).toString():undefined}),j=await r.json().catch(()=>({}));if(!r.ok){const e=new Error(j&&j.error&&j.error.message||'Stripe said no');e.status=r.status;throw e}return j}
export async function onRequest(context){const {request,env,params}=context,route=[].concat(params.route||[]).join('/'),url=new URL(request.url),key=env.STRIPE_SECRET_KEY||'';
 if(!/^sk_(test|live)_/.test(key))return json({ok:false,error:'The shop is not set up on this site yet.'},503);
 try{
  if(route==='store'&&request.method==='GET'){const c=await catalogue(env,request,url.searchParams.get('game'));return c?json({ok:true,test:key.startsWith('sk_test_')}):json({ok:false,error:'No such game.'},404)}
  if(route==='checkout'&&request.method==='POST'){let b={};try{b=await request.json()}catch(e){}const c=await catalogue(env,request,b.game),p=c&&c.products.find(q=>q.id===b.product);
   if(!p||!Number.isInteger(p.price)||p.price<50||p.price>100000)return json({ok:false,error:'That is not for sale.'},400);
   const s=await stripe(env,'POST','checkout/sessions',{mode:'payment','line_items[0][quantity]':'1','line_items[0][price_data][currency]':String(c.currency||'usd').toLowerCase(),'line_items[0][price_data][unit_amount]':String(p.price),'line_items[0][price_data][product_data][name]':(c.title||b.game)+': '+p.name,
    success_url:url.origin+'/'+b.game+'/?paid={CHECKOUT_SESSION_ID}',cancel_url:url.origin+'/'+b.game+'/?shop=1','metadata[game]':b.game,'metadata[product]':p.id});
   return s&&s.url?json({ok:true,url:s.url}):json({ok:false,error:'The checkout could not be opened.'},502)}
  if(route==='claim'&&request.method==='GET'){const game=url.searchParams.get('game'),code=url.searchParams.get('code')||'';if(!GAME.test(game||'')||!CODE.test(code))return json({ok:false,error:'That does not look like a purchase code.'},400);
   /* a code from the test till is no good to the real one, and the other way round */
   if(code.startsWith('cs_test_')!==key.startsWith('sk_test_'))return json({ok:false});
   let s;try{s=await stripe(env,'GET','checkout/sessions/'+encodeURIComponent(code)+'?expand[]=payment_intent.latest_charge')}catch(e){if(e.status===404)return json({ok:false});throw e}
   const m=s.metadata||{},ch=s.payment_intent&&typeof s.payment_intent==='object'?s.payment_intent.latest_charge:null,refunded=!!(ch&&typeof ch==='object'&&(ch.refunded||ch.amount_refunded>0));
   if(m.game!==game||!m.product)return json({ok:false});return json({ok:s.payment_status==='paid'&&!refunded,product:m.product,refunded,created:s.created||0})}
  return json({ok:false,error:'Not found.'},404)}
 catch(e){return json({ok:false,error:'The payment service could not be reached. Try again in a moment.'},502)}}
