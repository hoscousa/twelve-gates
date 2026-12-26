/* Hot Lap Pizza: the rules of a delivery shift. Nothing here draws or listens to the screen, so the rules can be tested alone. */
(function(root){'use strict';
const BLOCK=1100,HALF=60,LANES=[-45,-15,15,45],SHIFT=75,COOL=16,STACK=4,CRUISE=112;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
function rng(seed){let s=(seed>>>0)||1;return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296}}
/* one block of the street: a shop at the start, customers at the kerbs, things in the road */
function block(b,seed){const r=rng((seed*7919+b*104729+13)>>>0),d0=b*BLOCK,o={b,d0,shop:{d0:d0+60,d1:d0+200,done:false},cust:[],haz:[],chili:null};
 const slots=[];for(let d=330;d<=1010;d+=85)if(Math.abs(d-640)>60)slots.push(d);for(let i=slots.length-1;i>0;i--){const j=(r()*(i+1))|0,t=slots[i];slots[i]=slots[j];slots[j]=t}
 const n=b===0?3:3+(r()<.6?1:0);slots.slice(0,n).sort((a,c)=>a-c).forEach((d,i)=>o.cust.push({d:d0+d,side:b===0?1:(r()<.6?1:-1),look:(r()*6)|0,done:false,missed:false,tip:0}));
 const hz=b===0?1:Math.min(4,1+b);for(let i=0;i<hz;i++){const d=d0+260+r()*780;if(o.haz.some(h=>Math.abs(h.d-d)<70))continue;o.haz.push({d,lane:(r()*4)|0,kind:r()<.5?'hole':'cone',hit:false})}
 if(b>=1&&r()<.85)o.chili={d:d0+380+r()*560,lane:1+((r()*3)|0),taken:false};return o}
function newGame(seed){return {seed:seed||1,t:0,left:SHIFT,d:0,x:45,tx:45,lean:0,speed:0,pies:[],tips:0,streak:0,mult:1,delivered:0,hotOnes:0,missed:0,crashes:0,crash:0,inv:0,slow:0,boost:0,blocks:{},cars:[],carT:2.2,lap:0,over:false,ev:[],go:1.1}}
function blk(G,b){return G.blocks[b]||(G.blocks[b]=block(b,G.seed))}
function reward(tips){return tips>=300?{tier:3,name:'Gold',perk:'Buy one pizza, get one free'}:tips>=200?{tier:2,name:'Silver',perk:'Free garlic knots with any pizza'}:tips>=110?{tier:1,name:'Bronze',perk:'10% off your next order'}:{tier:0,name:'',perk:''}}
function step(G,dt,inp){const ev=G.ev;if(G.over)return;G.t+=dt;if(G.go>0){G.go-=dt;if(G.go>0)return}
 G.inv=Math.max(0,G.inv-dt);G.slow=Math.max(0,G.slow-dt);G.boost=Math.max(0,G.boost-dt);
 if(G.crash>0){G.crash-=dt;G.speed=Math.max(0,G.speed-600*dt)}else{const want=(CRUISE+Math.min(40,G.lap*6))*(G.slow>0?.5:1)*(G.boost>0?1.55:1);G.speed+=(want-G.speed)*(1-Math.exp(-dt*3.2))
  if(inp&&inp.tx!=null)G.tx=clamp(inp.tx,-HALF+6,HALF-6);const dx=clamp(G.tx-G.x,-200*dt,200*dt);G.x+=dx;G.lean+=((dx/dt)/200-G.lean)*(1-Math.exp(-dt*12))}
 const d0=G.d;G.d+=G.speed*dt;G.lap=Math.floor(G.d/BLOCK);
 for(let i=0;i<G.pies.length;i++)G.pies[i]=G.boost>0?1:Math.max(0,G.pies[i]-dt/COOL);
 for(let b=G.lap;b<=G.lap+1;b++){const B=blk(G,b);
  if(!B.shop.done&&G.d>=B.shop.d0&&G.d<=B.shop.d1&&G.x>8&&G.crash<=0){B.shop.done=true;const had=G.pies.length;G.pies=[];for(let i=0;i<STACK;i++)G.pies.push(1);ev.push({k:'pickup',n:STACK-had})}
  for(const c of B.cust){if(c.done||c.missed)continue;
   if(Math.abs(G.d-c.d)<16&&G.x*c.side>28&&G.pies.length&&G.crash<=0){let hi=0;for(let i=1;i<G.pies.length;i++)if(G.pies[i]>G.pies[hi])hi=i;const h=G.pies.splice(hi,1)[0],hot=h>=.6;
    G.streak=hot?G.streak+1:0;G.mult=1+Math.min(G.streak,8)*.25;const tip=Math.round((2+6*h)*(c.side<0?1.5:1)*G.mult);G.tips+=tip;G.delivered++;if(hot)G.hotOnes++;c.done=true;c.tip=tip;c.heat=h;ev.push({k:'deliver',tip,heat:h,side:c.side,d:c.d,streak:G.streak})}
   else if(G.d>c.d+20){c.missed=true;G.missed++;if(G.streak>0)ev.push({k:'lost'});G.streak=0;G.mult=1;ev.push({k:'miss',side:c.side,d:c.d})}}
  for(const h of B.haz)if(!h.hit&&Math.abs(G.d-h.d)<10&&Math.abs(G.x-LANES[h.lane])<11&&G.boost<=0&&G.crash<=0){h.hit=true;G.slow=.75;ev.push({k:'bump',kind:h.kind})}
  const ch=B.chili;if(ch&&!ch.taken&&Math.abs(G.d-ch.d)<12&&Math.abs(G.x-LANES[ch.lane])<14){ch.taken=true;G.boost=3.2;for(let i=0;i<G.pies.length;i++)G.pies[i]=1;ev.push({k:'boost'})}}
 /* traffic: two lanes come towards you on the left, two go your way on the right */
 G.carT-=dt;if(G.carT<=0){G.carT=clamp(2-G.t*.012,1.05,2)*(.7+Math.random()*.6);const lane=(Math.random()*4)|0,dir=lane<2?-1:1,d=G.d+470+Math.random()*60,x=LANES[lane];
  const near=G.cars.some(c=>Math.abs(c.d-d)<110&&(c.lane===lane||(dir>0&&c.lane>=2&&Math.abs(c.d-d)<95)));
  if(!near)G.cars.push({d,x,lane,dir,v:dir>0?45+Math.random()*30:-(70+Math.random()*40),kind:(Math.random()*5)|0,hue:(Math.random()*6)|0})}
 for(let i=G.cars.length-1;i>=0;i--){const c=G.cars[i];c.d+=c.v*dt;if(c.d<G.d-160||c.d>G.d+900){G.cars.splice(i,1);continue}
  if(Math.abs(c.d-G.d)<24&&Math.abs(c.x-G.x)<13.5&&G.inv<=0&&G.boost<=0&&G.crash<=0){G.crash=.9;G.inv=2.2;G.crashes++;G.streak=0;G.mult=1;let lost=0;if(G.pies.length){let lo=0;for(let k=1;k<G.pies.length;k++)if(G.pies[k]<G.pies[lo])lo=k;G.pies.splice(lo,1);lost=1}ev.push({k:'crash',lost})}}
 G.left-=dt;if(G.left<=0){G.left=0;G.over=true;ev.push({k:'over'})}}
const api={BLOCK,HALF,LANES,SHIFT,COOL,STACK,CRUISE,newGame,step,block,blk,reward};
if(typeof module!=='undefined')module.exports=api;root.HL=api})(typeof window!=='undefined'?window:globalThis);
