/* Spy Cats: drawing, controls, online play and ad slots. The rules live in SC (sim.js). */
(()=>{'use strict';
const $=id=>document.getElementById(id),cv=$('game'),ctx=cv.getContext('2d'),W=960,H=540,MV={x:0,y:0,w:704,h:396};
const FUR=['#f7f4ec','#2a2832','#e8892b','#8e97a6'],COAT=['#ece6d6','#34323d','#b9965b','#2f4f8f'],SHADE=['#d3ccb8','#25232c','#9c7c47','#263f73'],BAND=['#2a2832','#ece6d6','#5a3d2a','#ffc83d'],LINE=['#14101c','#5f5a70','#14101c','#14101c'],RING=['#9fc4f0','#f6f1e7','#ffb066','#cfd6e0'],EYE=['#3aa0e8','#f2d13a','#3c8c4a','#f2d13a'],SEATN=['White','Black','Ginger','Grey'],INK='#14101c',PAPER='#f6f1e7',GOLD='#ffc83d';
const WALLS=[['#7a5c8a','#6a4e79'],['#4f7f86','#447178'],['#8a6a4a','#7b5d40'],['#55708f','#4a6380'],['#7d8a52','#6f7b48'],['#8a5560','#7a4a55']];
const NAMES={passport:'the passport',cash:'the cash',key:'the key',plans:'the secret plans',case:'the briefcase',pliers:'pliers',pistol:'a water pistol',umbrella:'an umbrella',scissors:'scissors',extinguisher:'a fire extinguisher',mask:'a gas mask',helmet:'a hard hat',broom:'a broom',spring:'A spring glove',cracker:'A firecracker',bomb:'A bomb',gas:'Sleeping gas',bucket:'A water bucket',zap:'A zap wire',anvil:'An anvil',mouse:'A mousetrap',alarm:'A time bomb',bonk:'A bonk on the head'};
const SHORT={spring:'Spring',cracker:'Cracker',bomb:'Bomb',gas:'Gas',bucket:'Bucket',zap:'Zap wire',anvil:'Anvil',mouse:'Mousetrap',alarm:'Time bomb'};
let S=null,ME=0,MODE='menu',NET=null,TOUCH=false,scale=1,msg=null,last=0,SEL=-1,tgt={};
const IN={mx:0,my:0,a:false},KEY={};

/* ---------- sound ---------- */
let AC=null,SOUND=true;
function audioOn(){if(AC||!SOUND)return;try{const A=window.AudioContext||window.webkitAudioContext;if(A)AC=new A()}catch(e){}}
function tone(type,f0,f1,d,v,dl){if(!AC||!SOUND)return;try{const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime+(dl||0);o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d+.02)}catch(e){}}
function sfx(n){
 if(n==='found'){tone('square',660,660,.07,.07);tone('square',990,990,.12,.07,.07)}else if(n==='empty')tone('triangle',200,160,.08,.06);
 else if(n==='door')tone('triangle',140,90,.12,.08);else if(n==='set'){tone('square',300,200,.06,.05);tone('square',200,300,.06,.05,.07)}
 else if(n==='spring'){tone('sine',200,900,.25,.12)}else if(n==='gas'){tone('sine',700,180,.6,.07);tone('triangle',300,90,.6,.05,.05)}
 else if(n==='anvil'){tone('square',150,55,.22,.14);tone('triangle',1900,1500,.3,.05)}
 else if(n==='mouse'){tone('square',1100,300,.05,.12);tone('square',200,90,.08,.1,.04)}
 else if(n==='cracker'||n==='alarm'||n==='boom'||n==='bomb'){tone('sawtooth',300,40,.35,.14);tone('square',90,40,.3,.12)}
 else if(n==='bucket'){tone('sine',900,200,.3,.1);tone('triangle',400,100,.3,.08,.05)}else if(n==='zap'){for(let i=0;i<5;i++)tone('sawtooth',1200,300,.05,.06,i*.05)}
 else if(n==='bonk'){tone('square',180,90,.09,.12)}else if(n==='swish')tone('triangle',500,250,.07,.03);
 else if(n==='laugh'){for(let i=0;i<5;i++)tone('square',700-i*60,500-i*50,.07,.05,i*.09)}
 else if(n==='win'){[523,659,784,1047,784,1047].forEach((f,i)=>tone('square',f,f,.12,.08,i*.11))}else if(n==='lose'){[392,330,262,196].forEach((f,i)=>tone('square',f,f*.97,.16,.07,i*.15))}
 else if(n==='fix'||n==='disarm'){tone('square',520,780,.1,.06)}else if(n==='tick')tone('square',1000,1000,.03,.04);
}

/* ---------- ads: a simple list for now (ads.json). The same slots will read from the ad admin once that exists. ---------- */
const ADS={list:[],img:{}};
async function loadAds(){
 let data=null;try{const r=await fetch('/api/ads',{cache:'no-store'});if(r.ok)data=await r.json()}catch(e){}
 if(!data||!Array.isArray(data.ads)){try{const r=await fetch('ads.json',{cache:'no-store'});if(r.ok)data=await r.json()}catch(e){}}
 const now=Date.now(),ok=u=>typeof u==='string'&&(/^https:\/\//.test(u)||/^ads\/[\w.\-\/]+$/.test(u));
 ADS.list=((data&&data.ads)||[]).filter(a=>a&&a.active!==false&&a.advertiser&&(!a.from||Date.parse(a.from)<=now)&&(!a.to||Date.parse(a.to)+864e5>now)).map(a=>({id:String(a.id||a.advertiser),advertiser:String(a.advertiser).slice(0,40),line:String(a.line||'').slice(0,60),image:ok(a.image)?a.image:'',link:/^https:\/\//.test(a.link||'')?a.link:'',spots:Array.isArray(a.spots)?a.spots:['poster','banner','card']}));
 for(const a of ADS.list)if(a.image){const im=new Image();im.onload=()=>{ADS.img[a.id]=im};im.src=a.image}
 showAd('adBanner','banner');
}
const adsFor=spot=>ADS.list.filter(a=>a.spots.includes(spot));
function showAd(elId,spot){
 const box=$(elId),list=adsFor(spot);box.textContent='';const a=list.length?list[(Math.random()*list.length)|0]:null;
 const el=document.createElement(a&&a.link?'a':'div');el.className='ad';if(a&&a.link){el.href=a.link;el.target='_blank';el.rel='noopener sponsored'}
 const tag=document.createElement('span');tag.className='adtag';tag.textContent=a?'Sponsored':'Ad space';el.appendChild(tag);
 if(a&&a.image){const im=document.createElement('img');im.src=a.image;im.alt=a.advertiser+(a.line?': '+a.line:'');el.appendChild(im)}
 const t=document.createElement('b');t.textContent=a?a.advertiser:'Your ad could be here';el.appendChild(t);const l=document.createElement('span');l.textContent=a?a.line:'Posters in every room, this banner, and a sponsor card after each match.';el.appendChild(l);
 box.appendChild(el);return a;
}

/* ---------- drawing ---------- */
const rr=(c,x,y,w,h,r)=>{c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()};
function icon(c,k,x,y,s){
 c.save();c.translate(x,y);c.scale(s,s);c.lineWidth=2;c.strokeStyle=INK;c.lineJoin='round';
 const box=(col,x0,y0,w,h,r)=>{c.fillStyle=col;rr(c,x0,y0,w,h,r||2);c.fill();c.stroke()};
 if(k==='case'){box('#8a5a2b',-11,-6,22,15);c.beginPath();c.moveTo(-5,-6);c.lineTo(-5,-10);c.lineTo(5,-10);c.lineTo(5,-6);c.stroke();c.fillStyle=GOLD;c.fillRect(-2,-1,4,4)}
 else if(k==='passport'){box('#2f4f8f',-7,-10,14,20);c.fillStyle=GOLD;c.beginPath();c.arc(0,-2,4,0,7);c.fill()}
 else if(k==='cash'){box('#3f9b58',-11,-6,22,12);c.fillStyle='#d8f0c8';c.beginPath();c.arc(0,0,4,0,7);c.fill()}
 else if(k==='key'){c.fillStyle=GOLD;c.beginPath();c.arc(-6,0,5,0,7);c.fill();c.stroke();c.fillRect(-1,-2,12,4);c.strokeRect(-1,-2,12,4);c.fillRect(7,2,3,4)}
 else if(k==='plans'){box('#dfe9f5',-10,-7,20,14);c.strokeStyle='#3a6fc0';c.beginPath();c.moveTo(-6,-2);c.lineTo(6,-2);c.moveTo(-6,2);c.lineTo(2,2);c.stroke()}
 else if(k==='pliers'){c.strokeStyle='#c33';c.lineWidth=4;c.beginPath();c.moveTo(-6,9);c.lineTo(0,-1);c.moveTo(6,9);c.lineTo(0,-1);c.stroke();c.strokeStyle='#9aa';c.beginPath();c.moveTo(-3,-9);c.lineTo(0,-1);c.lineTo(3,-9);c.stroke()}
 else if(k==='pistol'){box('#3aa0e8',-10,-6,18,7);box('#3aa0e8',-8,1,6,8);c.fillStyle='#bfe6ff';c.fillRect(8,-5,4,3)}
 else if(k==='umbrella'){c.fillStyle='#e23d3d';c.beginPath();c.arc(0,-1,11,Math.PI,0);c.closePath();c.fill();c.stroke();c.beginPath();c.moveTo(0,-1);c.lineTo(0,9);c.arc(3,9,3,Math.PI,0,true);c.stroke()}
 else if(k==='scissors'){c.strokeStyle='#9aa';c.lineWidth=3;c.beginPath();c.moveTo(-8,-9);c.lineTo(4,5);c.moveTo(8,-9);c.lineTo(-4,5);c.stroke();c.fillStyle='#e8892b';c.beginPath();c.arc(-6,8,3.5,0,7);c.arc(6,8,3.5,0,7);c.fill()}
 else if(k==='spring'){c.strokeStyle='#9aa';c.lineWidth=2.5;c.beginPath();for(let i=0;i<4;i++){c.moveTo(-6,10-i*5);c.lineTo(6,7.5-i*5);c.lineTo(-6,5-i*5)}c.stroke();c.strokeStyle=INK;c.lineWidth=2;c.fillStyle='#e23d3d';c.beginPath();c.arc(0,-8,6.5,0,7);c.fill();c.stroke()}
 else if(k==='cracker'){c.save();c.rotate(.5);box('#e23d3d',-4,-8,8,18);c.fillStyle=GOLD;c.fillRect(-4,-3,8,3);c.restore();c.strokeStyle=INK;c.beginPath();c.moveTo(4,-8);c.quadraticCurveTo(8,-13,5,-14);c.stroke();c.fillStyle=GOLD;c.beginPath();c.arc(5,-14,2.5,0,7);c.fill()}
 else if(k==='bomb'){c.fillStyle='#26242c';c.beginPath();c.arc(-1,3,8.5,0,7);c.fill();c.stroke();c.fillStyle='#6a6678';c.beginPath();c.arc(-4,0,2.2,0,7);c.fill();c.fillStyle='#26242c';c.fillRect(1,-8,5,4);c.strokeRect(1,-8,5,4);c.beginPath();c.moveTo(4,-8);c.quadraticCurveTo(6,-13,10,-11);c.stroke();c.fillStyle=GOLD;c.beginPath();c.arc(10,-11,2.8,0,7);c.fill()}
 else if(k==='gas'){box('#5fbf6a',-6,-5,12,16,3);c.fillStyle=PAPER;c.fillRect(-6,1,12,4);box('#9aa',-3,-10,6,5,1);c.fillStyle='rgba(200,255,200,.9)';c.beginPath();c.arc(8,-9,3.2,0,7);c.arc(-8,-10,2.6,0,7);c.arc(10,-3,2.2,0,7);c.fill()}
 else if(k==='anvil'){c.fillStyle='#4b5563';c.beginPath();c.moveTo(-11,-7);c.lineTo(11,-7);c.lineTo(11,-3);c.lineTo(4,-1);c.lineTo(4,4);c.lineTo(8,9);c.lineTo(-8,9);c.lineTo(-4,4);c.lineTo(-4,-1);c.quadraticCurveTo(-9,-1,-11,-7);c.closePath();c.fill();c.stroke()}
 else if(k==='mouse'){box('#c9a26a',-11,-1,22,9);c.strokeStyle='#9aa';c.lineWidth=2.5;c.beginPath();c.moveTo(-8,3);c.lineTo(-8,-6);c.lineTo(3,-6);c.lineTo(3,3);c.stroke();c.strokeStyle=INK;c.lineWidth=1.5;c.fillStyle=GOLD;c.beginPath();c.moveTo(5,6);c.lineTo(10,6);c.lineTo(10,1);c.closePath();c.fill();c.stroke()}
 else if(k==='extinguisher'){box('#e23d3d',-5,-4,10,15,3);box('#26242c',-3,-9,6,5,1);c.beginPath();c.moveTo(3,-7);c.lineTo(9,-9);c.lineTo(10,-4);c.stroke();c.fillStyle=PAPER;c.fillRect(-5,1,10,3)}
 else if(k==='mask'){c.fillStyle='#6b7280';c.beginPath();c.ellipse(0,-2,10,9,0,0,7);c.fill();c.stroke();c.fillStyle='#bfe6ff';c.beginPath();c.arc(-4,-4,3.2,0,7);c.fill();c.stroke();c.beginPath();c.arc(4,-4,3.2,0,7);c.fill();c.stroke();box('#374151',-4,3,8,8,2)}
 else if(k==='helmet'){c.fillStyle=GOLD;c.beginPath();c.arc(0,2,9.5,Math.PI,0);c.closePath();c.fill();c.stroke();box(GOLD,-12,2,24,4,2);c.beginPath();c.moveTo(0,-7);c.lineTo(0,2);c.stroke()}
 else if(k==='broom'){c.strokeStyle='#8a5a2b';c.lineWidth=3;c.beginPath();c.moveTo(9,-11);c.lineTo(-2,2);c.stroke();c.strokeStyle=INK;c.lineWidth=2;c.fillStyle=GOLD;c.beginPath();c.moveTo(-5,-1);c.lineTo(2,5);c.lineTo(-4,11);c.lineTo(-11,5);c.closePath();c.fill();c.stroke()}
 else if(k==='bucket'){box('#9fb4d0',-8,-6,16,14);c.fillStyle='#4cc9f0';c.fillRect(-7,-5,14,4)}
 else if(k==='zap'){c.fillStyle=GOLD;c.beginPath();c.moveTo(2,-11);c.lineTo(-6,2);c.lineTo(-1,2);c.lineTo(-3,11);c.lineTo(6,-3);c.lineTo(1,-3);c.closePath();c.fill();c.stroke()}
 else if(k==='alarm'){c.fillStyle='#e23d3d';c.beginPath();c.arc(0,1,9,0,7);c.fill();c.stroke();c.fillStyle=PAPER;c.beginPath();c.arc(0,1,5,0,7);c.fill();c.fillStyle=INK;c.fillRect(-1,-3,2,5)}
 c.restore();
}
function furniture(c,type,s){
 c.lineWidth=3;c.strokeStyle=INK;c.lineJoin='round';const B=(col,x,y,w,h,r)=>{c.fillStyle=col;rr(c,x*s,y*s,w*s,h*s,(r||3)*s);c.fill();c.stroke()};
 if(type==='desk'){B('#9a6a3c',-52,-46,104,12);B('#7d5430',-46,-34,30,34);B('#7d5430',16,-34,30,34);c.fillStyle=GOLD;c.fillRect(-34*s,-20*s,6*s,4*s);c.fillRect(28*s,-20*s,6*s,4*s)}
 else if(type==='cabinet'){B('#8b98a8',-28,-92,56,92);for(let i=0;i<3;i++){B('#a9b4c2',-22,-86+i*29,44,24);c.fillStyle=INK;c.fillRect(-6*s,(-76+i*29)*s,12*s,3*s)}}
 else if(type==='shelf'){B('#7d5430',-40,-100,80,100);const bk=['#e23d3d','#3aa0e8','#ffc83d','#3f9b58','#b072d6'];for(let r=0;r<3;r++){c.fillStyle='#4a3020';c.fillRect(-34*s,(-94+r*32)*s,68*s,26*s);for(let i=0;i<6;i++){c.fillStyle=bk[(i+r*2)%5];c.fillRect((-32+i*11)*s,(-92+r*32)*s,9*s,24*s)}}}
 else if(type==='safe'){B('#4b5563',-36,-66,72,66,5);B('#374151',-28,-58,56,50);c.fillStyle='#cbd5e1';c.beginPath();c.arc(0,-33*s,11*s,0,7);c.fill();c.stroke();c.fillStyle=INK;c.fillRect(-1*s,-42*s,2*s,9*s)}
 else if(type==='tank'){B('#5a4632',-44,-28,88,28);B('#8fd8f0',-40,-76,80,48);c.fillStyle='#e8892b';const t=performance.now()/900;c.beginPath();c.ellipse((Math.sin(t)*20)*s,-52*s,9*s,5*s,0,0,7);c.fill();c.fillStyle='#3f9b58';c.fillRect(22*s,-50*s,4*s,20*s)}
 else if(type==='tree'){B('#b08a5a',-8,-104,16,104);B('#c9b79a',-40,-12,80,12);B('#c9b79a',-34,-62,50,10);B('#c9b79a',-10,-108,44,10)}
 else if(type==='crate'){B('#b88a4a',-38,-62,76,62);c.beginPath();c.moveTo(-38*s,-62*s);c.lineTo(38*s,0);c.moveTo(38*s,-62*s);c.lineTo(-38*s,0);c.stroke()}
 else{B('#6b4526',-22,-124,44,124);c.fillStyle=PAPER;c.beginPath();c.arc(0,-98*s,14*s,0,7);c.fill();c.stroke();c.fillStyle=INK;c.fillRect(-1*s,-108*s,2*s,10*s);c.fillRect(0,-99*s,8*s,2*s);c.fillStyle=GOLD;const a=Math.sin(performance.now()/400)*.35;c.save();c.translate(0,-78*s);c.rotate(a);c.fillRect(-1.5*s,0,3*s,44*s);c.beginPath();c.arc(0,46*s,8*s,0,7);c.fill();c.restore()}
}
function cat(c,k,q,s,me){
 const fur=FUR[k.seat],coat=COAT[k.seat],sh=SHADE[k.seat],band=BAND[k.seat],ln=LINE[k.seat],t=performance.now()/1000,ko=k.ko>0;
 c.save();c.fillStyle='rgba(0,0,0,.28)';c.beginPath();c.ellipse(0,2*s,28*s,8*s,0,0,7);c.fill();
 if(k.safe>0&&Math.floor(t*10)%2)c.globalAlpha=.45;
 if(ko){c.translate(0,-12*s);c.rotate(1.45*k.dir)}
 c.scale(k.dir*s,s);c.lineJoin='round';c.lineCap='round';
 const step=ko?0:Math.sin(k.walk*14)*5,bob=ko?0:Math.abs(Math.sin(k.walk*14))*1.6;
 c.strokeStyle=ln;c.lineWidth=10;c.beginPath();c.moveTo(-16,-14);c.quadraticCurveTo(-42,-16+Math.sin(t*3+k.seat)*8,-35,-46);c.stroke();c.strokeStyle=fur;c.lineWidth=5.5;c.stroke();c.strokeStyle=ln;c.lineWidth=3;
 c.fillStyle=fur;for(const sx of[-9,8]){c.beginPath();c.ellipse(sx+(sx<0?step:-step),-3,8.5,5,0,0,7);c.fill();c.stroke()}
 c.translate(0,-bob);
 c.fillStyle=coat;c.beginPath();c.moveTo(-15,-52);c.lineTo(15,-52);c.lineTo(22,-8);c.quadraticCurveTo(0,-3,-22,-8);c.closePath();c.fill();c.stroke();
 c.fillStyle=sh;c.beginPath();c.moveTo(3,-51);c.lineTo(14,-51);c.lineTo(20.5,-9);c.lineTo(6,-6.5);c.closePath();c.fill();c.beginPath();c.moveTo(3,-48);c.lineTo(6,-6);c.stroke();
 c.fillStyle=band;for(const by of[-43,-21])for(const bx of[-5,12]){c.beginPath();c.arc(bx,by,1.9,0,7);c.fill()}
 c.fillRect(-19,-34,38.5,5.5);c.fillStyle=GOLD;c.fillRect(-1,-35.5,7,8.5);
 c.fillStyle=coat;c.beginPath();c.moveTo(-16,-50);c.lineTo(-20,-63);c.lineTo(-3,-50);c.closePath();c.fill();c.stroke();c.beginPath();c.moveTo(16,-50);c.lineTo(20,-63);c.lineTo(3,-50);c.closePath();c.fill();c.stroke();
 const sw=k.swing>0?(1-k.swing/.3):-1;
 c.fillStyle=coat;c.beginPath();c.ellipse(-18,-40,5.5,9,.3,0,7);c.fill();c.stroke();c.fillStyle=fur;c.beginPath();c.arc(-20,-31,4.6,0,7);c.fill();c.stroke();
 c.save();c.translate(15,-44);c.rotate(sw>=0?-1.6+sw*2.4:.22);c.fillStyle=coat;c.beginPath();c.ellipse(4,6,5.5,9,0,0,7);c.fill();c.stroke();c.fillStyle=fur;c.beginPath();c.arc(4,15,4.6,0,7);c.fill();c.stroke();if(sw>=0){c.fillStyle='#e9e2cf';c.strokeStyle=INK;rr(c,1,-22,7,36,3);c.fill();c.stroke();c.strokeStyle=ln}c.restore();
 c.fillStyle=fur;c.beginPath();c.moveTo(-19,-76);c.lineTo(-15,-98);c.lineTo(-4,-84);c.closePath();c.fill();c.stroke();c.beginPath();c.moveTo(19,-76);c.lineTo(15,-98);c.lineTo(4,-84);c.closePath();c.fill();c.stroke();
 c.fillStyle='#f2a6b3';c.beginPath();c.moveTo(-15,-82);c.lineTo(-14,-92);c.lineTo(-9,-85);c.closePath();c.fill();c.beginPath();c.moveTo(15,-82);c.lineTo(14,-92);c.lineTo(9,-85);c.closePath();c.fill();
 c.fillStyle=fur;c.beginPath();c.ellipse(0,-66,21,17.5,0,0,7);c.fill();c.stroke();
 c.fillStyle=coat;c.beginPath();c.ellipse(1,-80,28,5.5,-.05,0,7);c.fill();c.stroke();
 c.beginPath();c.moveTo(-12,-81);c.lineTo(-10.5,-95);c.quadraticCurveTo(-5,-100,0,-95.5);c.quadraticCurveTo(5,-100,10.5,-95);c.lineTo(12,-81);c.closePath();c.fill();c.stroke();c.fillStyle=band;c.fillRect(-11.5,-87,23,4.5);
 if(ko){c.lineWidth=2.5;for(const ex of[-3,10]){c.beginPath();c.moveTo(ex-3,-70);c.lineTo(ex+3,-64);c.moveTo(ex+3,-70);c.lineTo(ex-3,-64);c.stroke()}c.lineWidth=3}
 else for(const ex of[-3,10]){c.fillStyle=EYE[k.seat];c.beginPath();c.ellipse(ex,-67,4.7,5.3,0,0,7);c.fill();c.stroke();c.fillStyle=INK;c.beginPath();c.ellipse(ex+1.2,-66.4,1.8,3.7,0,0,7);c.fill();
  c.fillStyle=fur;c.beginPath();c.ellipse(ex,-67,5.4,5.9,0,Math.PI*1.06,Math.PI*1.94);c.closePath();c.fill();c.lineWidth=2.2;c.beginPath();c.moveTo(ex-5.2,-68.1);c.lineTo(ex+5.2,-68.1);c.stroke();c.lineWidth=3}
 c.fillStyle='#f2a6b3';c.beginPath();c.moveTo(4.5,-60.5);c.lineTo(9,-60.5);c.lineTo(6.8,-57.5);c.closePath();c.fill();
 c.lineWidth=1.6;c.beginPath();c.moveTo(6.8,-57.5);c.quadraticCurveTo(9,-54.5,12,-56.5);c.stroke();
 c.strokeStyle=k.seat===1?'#cfc8dc':INK;c.beginPath();c.moveTo(12,-59);c.lineTo(26,-62);c.moveTo(12,-57);c.lineTo(26,-55);c.moveTo(1,-59);c.lineTo(-13,-62);c.moveTo(1,-57);c.lineTo(-13,-55);c.stroke();
 c.restore();
 if(k.hold&&!ko)icon(c,k.hold,k.dir*22*s,-22*s,s*1.05);
 if(ko){for(let i=0;i<3;i++){const a=t*4+i*2.1;c.fillStyle=GOLD;c.beginPath();c.arc(Math.cos(a)*22*s,-46*s+Math.sin(a)*7*s,3.5*s,0,7);c.fill()}}
 if(q.w>300){c.font='700 '+Math.round(13*s)+'px system-ui,sans-serif';c.textAlign='center';c.textBaseline='bottom';const nm=me?'YOU':k.name;c.fillStyle='rgba(20,16,28,.78)';const tw=c.measureText(nm).width+12;rr(c,-tw/2,-124*s,tw,19*s,5);c.fill();c.fillStyle=me?GOLD:PAPER;c.fillText(nm,0,-107*s)}
}
function drawRoom(c,ri,q,viewer){
 const w=S.w,r=w.rooms[ri],x=q.x,y=q.y,ww=q.w,hh=q.h,wallH=hh*.47,pal=WALLS[r.wall],k=hh/396,cx=x+ww/2;
 c.save();c.beginPath();c.rect(x,y,ww,hh);c.clip();
 c.fillStyle=pal[0];c.fillRect(x,y,ww,wallH);c.fillStyle=pal[1];for(let i=0;i<12;i++)c.fillRect(x+ww*.09+i*ww*.82/12,y,ww*.82/24,wallH);
 c.fillStyle='rgba(0,0,0,.25)';c.beginPath();c.moveTo(x,y);c.lineTo(x+ww*.09,y);c.lineTo(x+ww*.09,y+wallH);c.lineTo(x,y+hh);c.closePath();c.fill();c.beginPath();c.moveTo(x+ww,y);c.lineTo(x+ww*.91,y);c.lineTo(x+ww*.91,y+wallH);c.lineTo(x+ww,y+hh);c.closePath();c.fill();
 const fg=c.createLinearGradient(0,y+wallH,0,y+hh);fg.addColorStop(0,'#8a6a45');fg.addColorStop(1,'#b08a5c');c.fillStyle=fg;c.beginPath();c.moveTo(x+ww*.09,y+wallH);c.lineTo(x+ww*.91,y+wallH);c.lineTo(x+ww,y+hh);c.lineTo(x,y+hh);c.closePath();c.fill();
 c.strokeStyle='rgba(0,0,0,.16)';c.lineWidth=1.5;for(let i=1;i<10;i++){c.beginPath();c.moveTo(x+ww*.09+i*ww*.082,y+wallH);c.lineTo(x+i*ww*.1,y+hh);c.stroke()}
 c.fillStyle='rgba(0,0,0,.16)';c.fillRect(x+ww*.09,y+wallH*.7,ww*.82,wallH*.3);c.fillStyle='rgba(255,255,255,.16)';c.fillRect(x+ww*.09,y+wallH*.7,ww*.82,2*k);c.fillStyle='#3a2a22';c.fillRect(x+ww*.09,y+wallH-5*k,ww*.82,6*k);
 {const RUG=['#a23b4a','#2f6f8f','#3f7f5a','#9a5a2f','#5a4a9f','#8f7a2f'],ry=y+hh*.76;c.fillStyle=RUG[(r.wall+ri)%6];c.beginPath();c.ellipse(cx,ry,ww*.2,hh*.105,0,0,7);c.fill();c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=2*k;c.beginPath();c.ellipse(cx,ry,ww*.17,hh*.085,0,0,7);c.stroke();c.strokeStyle='rgba(0,0,0,.25)';c.beginPath();c.ellipse(cx,ry,ww*.2,hh*.105,0,0,7);c.stroke()}
 for(const lx of[.1,.9]){const sx=x+ww*.09+ww*.82*lx,sy=y+wallH*.2,g=c.createRadialGradient(sx,sy,2,sx,sy,70*k);g.addColorStop(0,'rgba(255,220,140,.5)');g.addColorStop(1,'rgba(255,220,140,0)');c.fillStyle=g;c.fillRect(sx-70*k,sy-70*k,140*k,140*k);c.fillStyle='#ffe9a8';c.strokeStyle=INK;c.lineWidth=2*k;c.beginPath();c.moveTo(sx-7*k,sy-6*k);c.lineTo(sx+7*k,sy-6*k);c.lineTo(sx+4*k,sy+6*k);c.lineTo(sx-4*k,sy+6*k);c.closePath();c.fill();c.stroke()}
 const P=(rx,ry)=>[cx+(rx-.5)*ww*(.8+.2*ry),y+hh*(.46+.5*ry)],SZ=ry=>k*(.78+.34*ry);
 const trapAt=s=>r.door[s]>=0?S.dt[SC.ekey(ri,r.door[s])]:null,door=(dx,dy,dw,dh,col)=>{c.fillStyle='#3a2a22';rr(c,dx-6*k,dy-6*k,dw+12*k,dh+6*k,5*k);c.fill();c.fillStyle=col;c.strokeStyle=INK;c.lineWidth=3*k;rr(c,dx,dy,dw,dh,4*k);c.fill();c.stroke();c.fillStyle='rgba(0,0,0,.14)';c.fillRect(dx+dw*.14,dy+dh*.1,dw*.72,dh*.32);c.fillRect(dx+dw*.14,dy+dh*.54,dw*.72,dh*.34);c.fillStyle=GOLD;c.beginPath();c.arc(dx+dw*.84,dy+dh*.5,4*k,0,7);c.fill()};
 if(r.door.u>=0||r.exit){const dw=72*k,dh=128*k;door(cx-dw/2,y+wallH-dh,dw,dh,r.exit?'#2f8f5b':'#7d5430');
  if(r.exit){c.fillStyle=INK;rr(c,cx-34*k,y+wallH-dh-26*k,68*k,20*k,4*k);c.fill();c.fillStyle='#8dffb0';c.font='700 '+Math.round(13*k)+'px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('WAY OUT',cx,y+wallH-dh-16*k)}
  const t=trapAt('u');if(t)icon(c,t.id,cx,y+wallH-dh-(r.exit?40:14)*k,k*1.1)}
 for(const s of['l','r']){if(r.door[s]<0)continue;const sx=s==='l'?x+ww*.012:x+ww*.988,dir=s==='l'?1:-1,y0=y+hh*.36,y1=y+hh*.79;c.fillStyle='#7d5430';c.strokeStyle=INK;c.lineWidth=3*k;c.beginPath();c.moveTo(sx,y0);c.lineTo(sx+dir*ww*.055,y0+hh*.04);c.lineTo(sx+dir*ww*.055,y1-hh*.06);c.lineTo(sx,y1);c.closePath();c.fill();c.stroke();const t=trapAt(s);if(t)icon(c,t.id,sx+dir*ww*.03,y0-12*k,k*1.1)}
 if(r.door.d>=0){const [dx,dy]=P(.5,1);c.fillStyle='#5a3d2a';rr(c,dx-58*k,dy-16*k,116*k,22*k,5*k);c.fill();c.fillStyle=PAPER;c.beginPath();c.moveTo(dx-10*k,dy-10*k);c.lineTo(dx+10*k,dy-10*k);c.lineTo(dx,dy+2*k);c.closePath();c.fill();const t=trapAt('d');if(t)icon(c,t.id,dx+76*k,dy-8*k,k*1.1)}
 if(r.fix){const fx=cx+(SC.FIXPT[0]-.5)*ww*.82,fy=y+wallH-74*k;c.fillStyle='#e8edf3';c.strokeStyle=INK;c.lineWidth=3*k;rr(c,fx-20*k,fy-20*k,40*k,40*k,5*k);c.fill();c.stroke();c.fillStyle='#e23d3d';c.fillRect(fx-20*k,fy-20*k,40*k,7*k);icon(c,r.fix,fx,fy+4*k,k*1.05)}
 {const px=cx+.16*ww*.82,py=y+wallH*.2,pw=112*k,ph=70*k,list=adsFor('poster'),a=list.length?list[ri%list.length]:null,im=a&&ADS.img[a.id];c.fillStyle='#3a2a22';rr(c,px-4*k,py-4*k,pw+8*k,ph+8*k,3*k);c.fill();c.fillStyle=PAPER;c.fillRect(px,py,pw,ph);
  if(im)c.drawImage(im,px,py,pw,ph);else{c.fillStyle=a?'#2f4f8f':'#8a8194';c.textAlign='center';c.textBaseline='middle';c.font='700 '+Math.round((a?13:12)*k)+'px system-ui,sans-serif';c.fillText(a?a.advertiser:'AD SPACE',px+pw/2,py+ph*.4,pw-8*k);c.font=Math.round(9*k)+'px system-ui,sans-serif';c.fillText(a?a.line:'your poster here',px+pw/2,py+ph*.7,pw-8*k)}}
 const things=[];for(const fi of r.furn){const f=w.furn[fi];things.push({y:f.y,f})}
 for(const k2 of S.cats)if(!k2.out&&k2.room===ri)things.push({y:k2.y,k:k2});
 for(const a of S.alarms)if(a.room===ri)things.push({y:.6,a});
 for(const m of S.fl||[])if(m.room===ri)things.push({y:m.y-.002,m});
 things.sort((a,b)=>a.y-b.y);
 for(const o of things){
  if(o.f){const [fx,fy]=P(o.f.x,Math.max(o.f.y,.02));const ph=(performance.now()/1000+o.f.id*.7)%3.2,tw=o.f.trap&&o.f.by!==viewer&&ph<.32?Math.sin(ph*60)*2.2*k:0,by=o.f.y<.3?y+wallH+10*k:fy;c.save();c.translate(fx+tw,by);furniture(c,o.f.type,SZ(o.f.y)*.95);c.restore();if(o.f.trap&&o.f.by===viewer&&o.f.trap!=='x'){c.globalAlpha=.9;c.fillStyle='rgba(20,16,28,.75)';c.beginPath();c.arc(fx,by-18*k,13*k,0,7);c.fill();icon(c,o.f.trap,fx,by-18*k,k*.8);c.globalAlpha=1}}
  else if(o.m){const [mx,my]=P(o.m.x,o.m.y),mine=o.m.by===viewer;icon(c,o.m.id,mx,my-4*k,k*(mine?1.05:.7))}
  else if(o.a){const [ax,ay]=P(.5,.6);icon(c,'alarm',ax,ay-12*k,k*2);c.fillStyle=PAPER;c.font='700 '+Math.round(20*k)+'px system-ui,sans-serif';c.textAlign='center';c.textBaseline='bottom';c.fillText(Math.ceil(o.a.t),ax,ay-36*k)}
  else{const kk=o.k,dd=tgt[kk.seat]||(tgt[kk.seat]={x:kk.x,y:kk.y,room:kk.room});const [px,py]=P(dd.room===ri?dd.x:kk.x,dd.room===ri?dd.y:kk.y);c.save();c.translate(px,py);cat(c,kk,q,SZ(kk.y)*1.05,kk.seat===viewer);c.restore()}
 }
 {const g=c.createRadialGradient(cx,y+hh*.5,hh*.35,cx,y+hh*.5,ww*.72);g.addColorStop(0,'rgba(10,6,20,0)');g.addColorStop(1,'rgba(10,6,20,.42)');c.fillStyle=g;c.fillRect(x,y,ww,hh)}
 c.restore();
}
function panel(c,k,x,y,w,big){
 c.fillStyle='rgba(20,16,28,.85)';c.fillRect(x,y,w,big?40:22);c.fillStyle=FUR[k.seat];c.strokeStyle=RING[k.seat];c.lineWidth=3;c.beginPath();c.arc(x+13,y+(big?20:11),big?9:7,0,7);c.fill();c.stroke();
 const cl=Math.max(0,Math.ceil(k.clock)),tx=(cl/60|0)+':'+String(cl%60).padStart(2,'0');c.fillStyle=k.out?'#e23d3d':cl<30?'#ff8a8a':PAPER;c.font='700 '+(big?20:13)+'px system-ui,sans-serif';c.textAlign='left';c.textBaseline='middle';
 c.fillText(k.out?'OUT':tx,x+28,y+(big?21:12));
 if(!big){c.font='600 11px system-ui,sans-serif';c.fillStyle='#cfc6dc';c.fillText(k.name.slice(0,10),x+70,y+12);if(k.hold)icon(c,k.hold,x+w-34,y+11,.7);if(k.hold==='case'){c.fillStyle=GOLD;c.font='700 11px system-ui,sans-serif';c.fillText(S.bag.length+'/4',x+w-22,y+12)}return}
 for(let i=0;i<4;i++){c.fillStyle=i<Math.round(k.st)?'#35c98a':'#3a2f4a';c.fillRect(x+92+i*13,y+13,10,14)}
 let ix=x+160;c.font='600 11px system-ui,sans-serif';c.fillStyle='#a99fb8';c.fillText('PAW',ix,y+9);c.strokeStyle='#5a4c70';c.lineWidth=2;c.strokeRect(ix,y+15,30,22);if(k.hold)icon(c,k.hold,ix+15,y+27,.85);
 ix+=44;c.fillText('CASE',ix,y+9);for(let i=0;i<4;i++){const it=SC.ITEMS[i],has=S.bag.includes(it)&&k.hold==='case';c.globalAlpha=has?1:.22;icon(c,it,ix+12+i*27,y+27,.8);c.globalAlpha=1}
 ix+=118;c.fillStyle='#a99fb8';c.fillText('FIX',ix,y+9);c.strokeRect(ix,y+15,30,22);if(k.fix)icon(c,k.fix,ix+15,y+27,.8);
}
function hud(c,k,x,y){
 const cl=Math.max(0,Math.ceil(k.clock)),tx=(cl/60|0)+':'+String(cl%60).padStart(2,'0'),lab=(t,lx,ly)=>{c.font='700 12px system-ui,sans-serif';c.fillStyle='#b9afc9';c.textAlign='left';c.textBaseline='alphabetic';c.fillText(t,lx,ly)},slot=(lx,ly,w)=>{c.fillStyle='#14101c';c.strokeStyle='#5a4c70';c.lineWidth=2;rr(c,lx,ly,w,40,7);c.fill();c.stroke()};
 c.fillStyle=FUR[k.seat];c.strokeStyle=RING[k.seat];c.lineWidth=3;c.beginPath();c.arc(x+15,y+21,11,0,7);c.fill();c.stroke();
 c.fillStyle=k.out?'#ff8a8a':cl<30?'#ff8a8a':PAPER;c.font='800 30px system-ui,sans-serif';c.textAlign='left';c.textBaseline='middle';c.fillText(k.out?'OUT':tx,x+36,y+23);
 for(let i=0;i<4;i++){c.fillStyle=i<Math.round(k.st)?'#35c98a':'#3a2f4a';rr(c,x+120+i*18,y+9,14,24,3);c.fill()}
 c.font='700 12px system-ui,sans-serif';c.fillStyle='#b9afc9';c.fillText('BONKS LEFT',x+198,y+22);
 const by=y+64;lab('PAW',x,by-6);slot(x,by,58);if(k.hold)icon(c,k.hold,x+29,by+21,1.3);
 lab('IN THE BRIEFCASE',x+70,by-6);slot(x+70,by,164);for(let i=0;i<4;i++){const it=SC.ITEMS[i],has=k.hold==='case'&&S.bag.includes(it);c.globalAlpha=has?1:.2;icon(c,it,x+70+22+i*40,by+21,1.15);c.globalAlpha=1}
 lab('TOOL',x+246,by-6);slot(x+246,by,58);if(k.fix)icon(c,k.fix,x+275,by+21,1.25);
}
function legend(c,x,y,w,cols){
 const cw=w/cols,rh=cols===3?36:27,sc=cols===3?1:.82;c.font='700 12px system-ui,sans-serif';c.fillStyle='#b9afc9';c.textAlign='left';c.textBaseline='alphabetic';c.fillText('TOOL STOPS TRAP',x,y+14);
 const cell=(i)=>[x+(i%cols)*cw,y+22+((i/cols)|0)*rh],pairs=SC.TRAPS.filter(t=>t.fix);
 pairs.forEach((t,i)=>{const [gx,gy]=cell(i);c.fillStyle='#14101c';rr(c,gx,gy,cw-6,rh-5,6);c.fill();icon(c,t.fix,gx+cw*.2,gy+(rh-5)/2+1,sc);c.fillStyle='#b9afc9';c.font='700 15px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('›',gx+(cw-6)/2,gy+(rh-5)/2);icon(c,t.id,gx+cw*.76,gy+(rh-5)/2+1,sc)});
 if(cols===3){const [gx,gy]=cell(pairs.length);c.fillStyle='#14101c';rr(c,gx,gy,cw-6,rh-5,6);c.fill();icon(c,'alarm',gx+cw*.2,gy+(rh-5)/2+1,sc);c.fillStyle=GOLD;c.font='800 13px system-ui,sans-serif';c.textAlign='left';c.textBaseline='middle';c.fillText('RUN!',gx+cw*.42,gy+(rh-5)/2+1)}
}
function render(){
 const c=ctx;c.setTransform(scale,0,0,scale,0,0);c.fillStyle='#14101c';c.fillRect(0,0,W,H);
 if(!S){return}
 const me=S.cats[ME],others=S.cats.filter(k=>k.seat!==ME);
 for(const k of S.cats){const d=tgt[k.seat]||(tgt[k.seat]={x:k.x,y:k.y,room:k.room});if(d.room!==k.room){d.room=k.room;d.x=k.x;d.y=k.y}else{d.x+=(k.x-d.x)*.35;d.y+=(k.y-d.y)*.35}}
 drawRoom(c,me.room,MV,ME);
 if(me.out){c.fillStyle='rgba(20,16,28,.7)';c.fillRect(MV.x,MV.y,MV.w,MV.h);c.fillStyle=PAPER;c.font='700 30px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('Out of time. Watching the others.',MV.w/2,MV.h/2)}
 const ch=others.length>1?MV.h/others.length:MV.h/2;others.forEach((k,i)=>{const q={x:MV.w+4,y:i*ch+(others.length>1?0:0),w:W-MV.w-4,h:ch-4};if(others.length===1)q.y=0;c.fillStyle='#0c0a12';c.fillRect(q.x,q.y,q.w,q.h);drawRoom(c,k.room,{x:q.x,y:q.y+22,w:q.w,h:q.h-22},ME);panel(c,k,q.x,q.y,q.w,false);if(k.ko>0){c.fillStyle='rgba(226,61,61,.25)';c.fillRect(q.x,q.y+22,q.w,q.h-22)}});
 if(others.length===1){const q={x:MV.w+4,y:MV.h/2+4,w:W-MV.w-4,h:MV.h/2-4};c.fillStyle='#1c1626';c.fillRect(q.x,q.y,q.w,q.h);minimap(c,q.x+18,q.y+30,q.w-36,q.h-60)}
 c.fillStyle='#1c1626';c.fillRect(0,MV.h,W,H-MV.h);c.fillStyle='#3d5fa8';c.fillRect(0,MV.h,W,3);hud(c,me,12,MV.h+8);
 if(TOUCH)legend(c,344,MV.h+8,372,3);else if(others.length===1)legend(c,730,MV.h+8,222,2);
 if(others.length!==1)minimap(c,W-236,MV.h+14,220,H-MV.h-26);
 {const A=TOUCH?'Action':'Space',WHERE={f:'stand by furniture',d:'stand by a door',p:'stand where you want it',r:'works in any room'},tip=SEL>=0?(SEL===SC.STASH?'Stash: stand by empty furniture, press '+A:SC.TRAPS[SEL].name+': '+WHERE[SC.TRAPS[SEL].on]+', press '+A):A+': search, take a tool, bonk, or leave';c.font='600 13px system-ui,sans-serif';c.textAlign='left';c.textBaseline='alphabetic';c.fillStyle=SEL>=0?GOLD:'#b9afc9';c.fillText(tip,12,H-12,320)}
 if(msg){msg.t+=1/60;const a=Math.min(1,msg.t/.15,(msg.dur-msg.t)/.3);if(msg.t>=msg.dur)msg=null;else{c.globalAlpha=Math.max(0,a);c.font='700 20px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';const tw=Math.min(MV.w-40,c.measureText(msg.text).width+36);c.fillStyle='rgba(20,16,28,.9)';const my=TOUCH?14:52;rr(c,MV.w/2-tw/2,my,tw,40,8);c.fill();c.fillStyle=msg.col||PAPER;c.fillText(msg.text,MV.w/2,my+21,tw-20);c.globalAlpha=1}}
}
function minimap(c,x,y,w,h){
 const g=S.w,cw=Math.min(w/g.W,h/g.H),ox=x+(w-cw*g.W)/2,oy=y+(h-cw*g.H)/2,me=S.cats[ME];c.lineWidth=2;
 for(const r of g.rooms){const rx=ox+r.cx*cw,ry=oy+r.cy*cw;c.fillStyle=r.i===me.room?'#3d5fa8':'#2a2136';c.strokeStyle='#5a4c70';c.fillRect(rx+3,ry+3,cw-6,cw-6);c.strokeRect(rx+3,ry+3,cw-6,cw-6);c.fillStyle='#5a4c70';if(r.door.r>=0)c.fillRect(rx+cw-3,ry+cw/2-4,6,8);if(r.door.d>=0)c.fillRect(rx+cw/2-4,ry+cw-3,8,6);
  if(r.exit){c.fillStyle='#8dffb0';c.font='700 '+Math.round(cw*.2)+'px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('OUT',rx+cw/2,ry+cw/2)}
  if(r.fix)icon(c,r.fix,rx+cw*.78,ry+cw*.26,cw/90)}
 for(const k of S.cats){if(k.out)continue;const r=g.rooms[k.room];c.fillStyle=FUR[k.seat];c.strokeStyle=RING[k.seat];c.beginPath();c.arc(ox+r.cx*cw+cw*(.25+.5*k.x),oy+r.cy*cw+cw*(.3+.5*k.y),Math.max(3,cw*.07),0,7);c.fill();c.stroke()}
}

/* ---------- messages and sounds for things that happen ---------- */
function say(text,col,dur){msg={text,t:0,dur:dur||2.4,col}}
function onEvents(evs){
 const me=S.cats[ME],here=e=>e.room===undefined||e.room===me.room,name=s=>s===ME?'You':S.cats[s].name;
 for(const e of evs){
  if(e.k==='found'){if(e.seat===ME){sfx('found');say('You found '+NAMES[e.item]+(e.item!=='case'&&me.hold==='case'?' and put it in the briefcase':''),GOLD)}else if(here(e))sfx('empty')}
  else if(e.k==='empty'&&e.seat===ME){sfx('empty');say('Nothing in there')}
  else if(e.k==='door'&&(e.seat===ME||here(e)))sfx('door');
  else if(e.k==='set'&&e.seat===ME){sfx('set');say(NAMES[e.trap]+' is set',GOLD);SEL=-1;kitBar()}
  else if(e.k==='stash'&&e.seat===ME){sfx('set');say('Hidden. Remember where');SEL=-1;kitBar()}
  else if(e.k==='far'&&e.seat===ME)say('Stand right next to it first');
  else if(e.k==='none'&&e.seat===ME){say('You are out of those');SEL=-1;kitBar()}
  else if(e.k==='fix'&&e.seat===ME){sfx('fix');say('You took '+NAMES[e.fix])}
  else if(e.k==='disarm'){if(e.seat===ME){sfx('disarm');say('Trap disarmed. That was close',GOLD)}}
  else if(e.k==='guard'&&e.seat===ME)say('Locked. You need the briefcase with all four items inside');
  else if(e.k==='bonk'&&here(e))sfx('bonk');else if(e.k==='swish'&&e.seat===ME)sfx('swish');
  else if(e.k==='boom'&&here(e))sfx('boom');
  else if(e.k==='ko'){if(e.seat===ME){sfx(e.cause==='bonk'?'bonk':e.cause);say(NAMES[e.cause]+' got you. Out for '+(e.ko||6)+' seconds and '+(e.cost||20)+' off your clock','#ff8a8a',3.2);setTimeout(()=>sfx('lose'),250)}else if(e.by===ME){sfx('laugh');say('Got '+S.cats[e.seat].name+'!',GOLD)}else if(here(e))sfx(e.cause==='bonk'?'bonk':e.cause)}
  else if(e.k==='out')say(name(e.seat)+(e.seat===ME?' are':' is')+' out of time','#ff8a8a');
 }
}

/* ---------- a match ---------- */
function begin(){MODE='play';SEL=-1;kitBar();show(null);const a=adsFor('card');say(a.length?'Tonight’s mission is brought to you by '+a[(Math.random()*a.length)|0].advertiser:'Find the briefcase and all four items, then reach the way out',PAPER,3.4)}
function finish(){
 MODE='over';const w=S.winner,won=w===ME;$('resTitle').textContent=w<0?'Nobody got out':won?'You got away!':S.cats[w].name+' got away';
 $('resText').textContent=w<0?'Every cat ran out of time.':S.cats[w].won?(won?'Briefcase, passport, cash, key and plans: all yours.':'The briefcase left the building without you.'):(won?'You are the last cat standing.':'Everyone else ran out of time.');
 sfx(won?'win':'lose');showAd('adCard','card');$('resAgain').style.display=NET&&!NET.host?'none':'';show('result');
}
function tick(dt){
 if(MODE!=='play'||!S)return;
 const kx=(KEY.r?1:0)-(KEY.l?1:0),ky=(KEY.d?1:0)-(KEY.u?1:0),mx=kx||IN.mx,my=ky||IN.my,a=IN.a;IN.a=false;
 if(NET&&!NET.host){NET.n=(NET.n|0)+1;if(a||NET.n%2===0)NET.send({t:'i',mx:+mx.toFixed(2),my:+my.toFixed(2),a,kit:a?SEL:-1});return}
 const inputs={};inputs[ME]={mx,my,a,kit:a?SEL:-1};if(NET)for(const s in NET.inp){inputs[s]=NET.inp[s];}
 SC.step(S,inputs,dt);if(NET)for(const s in NET.inp)NET.inp[s].a=false;
 const evs=S.ev;S.ev=[];onEvents(evs);if(NET){NET.evq.push(...evs);NET.tx-=dt;if(NET.tx<=0||S.over){NET.tx=1/15;NET.all({t:'s',s:snap(),ev:NET.evq});NET.evq=[]}}
 if(S.over)setTimeout(finish,900),MODE='ending';
}
const snap=()=>({cats:S.cats.map(k=>({seat:k.seat,name:k.name,room:k.room,x:+k.x.toFixed(3),y:+k.y.toFixed(3),dir:k.dir,hold:k.hold,fix:k.fix,kit:k.kit,st:k.st,clock:k.clock,ko:k.ko,safe:k.safe,out:k.out,won:k.won,swing:k.swing,walk:k.walk})),bag:S.bag,alarms:S.alarms,dt:S.dt,fl:S.fl,ft:S.w.furn.filter(f=>f.trap).map(f=>[f.id,f.by,f.trap]),over:S.over,winner:S.winner});
function applyFt(ft){if(!S||!ft)return;const m={};for(const a of ft)m[a[0]]=a;for(const f of S.w.furn){const a=m[f.id];f.trap=a?(a[1]===ME?a[2]:'x'):null;f.by=a?a[1]:-1}}
const pubWorld=()=>({W:S.w.W,H:S.w.H,exit:S.w.exit,rooms:S.w.rooms,furn:S.w.furn.map(f=>({id:f.id,room:f.room,x:f.x,y:f.y,type:f.type,item:null,trap:null,by:-1}))});

/* ---------- online: one player hosts and shares a room code; the others join it. Up to four cats. ---------- */
const CODE=()=>{const A='ABCDEFGHJKMNPQRSTUVWXYZ23456789';let s='';for(let i=0;i<5;i++)s+=A[(Math.random()*A.length)|0];return s};
function peerLib(){return new Promise((ok,no)=>{if(window.Peer)return ok();const s=document.createElement('script');s.src='peerjs.min.js';s.onload=()=>ok();s.onerror=()=>no(new Error('load'));document.head.appendChild(s)})}
const NONET='Online play could not connect. It needs the game’s own web address (it cannot run inside a preview), and some networks block it.';
const lobby={seats:[],code:'',lv:0};
function lobbyDraw(){
 const box=$('lobSeats');box.textContent='';const host=!NET||NET.host;
 lobby.seats.forEach((s,i)=>{const li=document.createElement('li');const dot=document.createElement('i');dot.style.background=FUR[i];dot.style.borderColor=RING[i];const b=document.createElement('b');b.textContent=SEATN[i]+' cat';const sp=document.createElement('span');sp.textContent=s.bot?'Computer':s.me?'You':'Player';li.append(dot,b,sp);
  if(host&&s.bot){const x=document.createElement('button');x.type='button';x.className='link';x.textContent='Remove';x.setAttribute('aria-label','Remove the '+SEATN[i]+' computer cat');x.onclick=()=>{lobby.seats.splice(i,1);if(NET)NET.conns.forEach(cn=>{if(cn.seat>i)cn.seat--});lobbySync()};li.appendChild(x)}box.appendChild(li)});
 const bots=lobby.seats.some(s=>s.bot);
 $('lobAddBot').style.display=host&&lobby.seats.length<4?'':'none';$('lobStart').style.display=host?'':'none';$('lobStart').disabled=lobby.seats.length<2;
 $('lobLv').style.display=host&&bots?'':'none';for(let i=0;i<3;i++)$('lv'+i).setAttribute('aria-pressed',lobby.lv===i);
 $('lobCode').textContent=lobby.code||'';$('lobCodeRow').style.display=lobby.code?'':'none';$('lobWait').style.display=host?'none':'';
}
function lobbySync(){lobbyDraw();if(NET&&NET.host)NET.conns.forEach(cn=>{try{cn.c.send({t:'lobby',seats:lobby.seats.map((s,i)=>({bot:!!s.bot,me:i===cn.seat}))})}catch(e){}})}
function openSolo(){NET=null;lobby.code='';if(!lobby.solo){lobby.seats=[{me:true},{bot:true}];lobby.solo=true}$('lobTitle').textContent='Play the computer';$('lobNote').textContent='Add up to three computer cats.';lobbyDraw();show('lobby')}
async function openHost(){
 $('lobTitle').textContent='Host a game';$('lobNote').textContent='Connecting…';lobby.code='';lobby.solo=false;lobby.seats=[{me:true}];NET=null;lobbyDraw();show('lobby');
 try{await peerLib()}catch(e){$('lobNote').textContent=NONET;return}
 let peer;const code=CODE();try{peer=new Peer('spycats-'+code,window.SPYCATS_PEER||{})}catch(e){$('lobNote').textContent=NONET;return}
 const net=NET={host:true,peer,conns:[],inp:{},evq:[],tx:0,send(){},all(m){this.conns.forEach(cn=>{try{cn.c.send(m)}catch(e){}})}};
 const slow=setTimeout(()=>{if(NET===net&&!lobby.code)$('lobNote').textContent=NONET},9000);
 peer.on('open',()=>{clearTimeout(slow);if(NET!==net)return;lobby.code=code;$('lobNote').textContent='Send this code to your friends. They choose Join a game and type it in.';lobbyDraw()});
 peer.on('error',e=>{if(NET!==net)return;if(e&&e.type==='peer-unavailable')return;$('lobNote').textContent=e&&e.type==='unavailable-id'?'That code was taken. Go back and host again.':lobby.code?'The connection service dropped. Players already here can keep playing.':NONET});
 peer.on('connection',c=>{c.on('open',()=>{
   if(NET!==net)return;
   if(MODE==='play'||MODE==='ending'||lobby.seats.length>=4){try{c.send({t:'full'})}catch(e){}setTimeout(()=>{try{c.close()}catch(e){}},400);return}
   const cn={c,seat:lobby.seats.length};lobby.seats.push({remote:true});net.conns.push(cn);lobbySync();
   c.on('data',m=>{if(m&&m.t==='i'&&S){const o=net.inp[cn.seat]||(net.inp[cn.seat]={mx:0,my:0,a:false,kit:-1});o.mx=Math.max(-1,Math.min(1,+m.mx||0));o.my=Math.max(-1,Math.min(1,+m.my||0));if(m.a){o.a=true;o.kit=Math.max(-1,Math.min(SC.STASH,m.kit|0))}}});
   c.on('close',()=>{if(NET!==net)return;net.conns=net.conns.filter(x=>x!==cn);
    if((MODE==='play'||MODE==='ending')&&S){const k=S.cats[cn.seat];if(k){k.bot=true;k.name=SEATN[cn.seat]+' CPU'}delete net.inp[cn.seat];say('The '+SEATN[cn.seat]+' cat left. The computer took over')}
    const i=cn.seat;if(lobby.seats[i]&&lobby.seats[i].remote){if(MODE==='play'||MODE==='ending'){lobby.seats[i]={bot:true}}else{lobby.seats.splice(i,1);net.conns.forEach(x=>{if(x.seat>i)x.seat--})}lobbySync()}})})});
}
async function openJoin(){
 const code=$('joinCode').value.trim().toUpperCase();if(!/^[A-Z0-9]{5}$/.test(code)){$('joinNote').textContent='A room code is five letters and numbers.';return}
 $('joinNote').textContent='Connecting…';try{await peerLib()}catch(e){$('joinNote').textContent=NONET;return}
 let peer;try{peer=new Peer(window.SPYCATS_PEER||{})}catch(e){$('joinNote').textContent=NONET;return}
 let c=null,got=false;const net=NET={host:false,peer,send(m){try{if(c&&c.open)c.send(m)}catch(e){}}};
 const slow=setTimeout(()=>{if(NET===net&&!got)$('joinNote').textContent=NONET},20000);
 peer.on('error',e=>{if(NET!==net||got)return;clearTimeout(slow);$('joinNote').textContent=e&&e.type==='peer-unavailable'?'No game has that code. Check it with the host.':NONET});
 // dial the host; if the link has not opened after 6 seconds, hang up and dial again (twice at most)
 const dial=tries=>{const cc=peer.connect('spycats-'+code,{reliable:true});c=cc;
  setTimeout(()=>{if(NET!==net||got||c!==cc||tries<=0)return;c=null;try{cc.close()}catch(e){}dial(tries-1)},6000);
  cc.on('data',m=>{if(!m||NET!==net||c!==cc)return;
   if(m.t==='full'){got=true;clearTimeout(slow);$('joinNote').textContent='That game is full or has already started.'}
   else if(m.t==='lobby'){got=true;clearTimeout(slow);lobby.code=code;lobby.solo=false;lobby.seats=m.seats;ME=Math.max(0,m.seats.findIndex(s=>s.me));$('lobTitle').textContent='Joined game';$('lobNote').textContent='You are the '+SEATN[ME]+' cat.';lobbyDraw();if(MODE!=='play'&&MODE!=='ending')show('lobby')}
   else if(m.t==='start'){S={w:m.w,cats:m.s.cats,bag:m.s.bag,alarms:m.s.alarms,dt:m.s.dt,fl:m.s.fl||[],over:false,winner:-1};ME=m.you;tgt={};applyFt(m.s.ft);begin()}
   else if(m.t==='s'&&S){const ft=m.s.ft;delete m.s.ft;Object.assign(S,m.s);applyFt(ft);if(m.ev&&m.ev.length)onEvents(m.ev);if(S.over&&MODE==='play'){MODE='ending';setTimeout(finish,900)}}});
  cc.on('close',()=>{if(NET!==net||c!==cc)return;try{peer.destroy()}catch(e){}NET=null;S=null;MODE='menu';show('menu');showAd('adBanner','banner');$('menuNote').textContent=got?'The host left, so that game ended.':''})};
 peer.on('open',()=>{if(NET===net)dial(2)});
}
function lobbyStart(){
 const seats=lobby.seats.map((s,i)=>({name:SEATN[i]+(s.bot?' CPU':''),bot:!!s.bot}));if(seats.length<2)return;
 S=SC.newGame((Math.random()*1e9)|0,seats,lobby.lv);ME=0;tgt={};
 if(NET&&NET.host){NET.inp={};NET.evq=[];const w=pubWorld(),s0=snap();NET.conns.forEach(cn=>{try{cn.c.send({t:'start',w,s:s0,you:cn.seat})}catch(e){}})}
 begin();
}
function leave(){if(NET){try{NET.peer.destroy()}catch(e){}NET=null}S=null;MODE='menu';$('menuNote').textContent='';show('menu');showAd('adBanner','banner')}

/* ---------- controls ---------- */
const screens=['menu','lobby','join','result','how'];
function show(id){for(const s of screens)$(s).classList.toggle('on',s===id);document.body.classList.toggle('playing',!id);resize();if(id){const h=$(id).querySelector('h1,h2');if(h){h.tabIndex=-1;try{h.focus({preventScroll:true})}catch(e){}}}}
function kitBar(){const box=$('kit');box.textContent='';if(!S)return;const me=S.cats[ME];
 [...SC.TRAPS.map((t,i)=>({i,label:t.name,n:me.kit[i],ic:t.id})),{i:SC.STASH,label:'Stash what you carry',n:-1,ic:'case'}].forEach(o=>{const b=document.createElement('button');b.type='button';b.className='kitb';b.id='kit'+o.i;b.setAttribute('aria-pressed',SEL===o.i);b.disabled=o.n===0;b.setAttribute('aria-label',o.label+(o.n>=0?', '+o.n+' left':'')+(TOUCH?'':', key '+((o.i+1)%10)));
  const cvs=document.createElement('canvas');cvs.width=cvs.height=44;cvs.setAttribute('aria-hidden','true');icon(cvs.getContext('2d'),o.ic,22,23,1.5);const sp=document.createElement('span');sp.textContent=SHORT[o.ic]||'Stash';b.append(cvs,sp);
  if(o.n>=0){const n=document.createElement('i');n.textContent=o.n;n.setAttribute('aria-hidden','true');b.appendChild(n)}b.onclick=()=>{SEL=SEL===o.i?-1:o.i;kitBar()};box.appendChild(b)})}
const KM={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d'};
addEventListener('keydown',e=>{if(e.target&&e.target.tagName==='INPUT'){if(e.key==='Enter')openJoin();return}
 if(MODE!=='play')return;
 if(KM[e.code]){KEY[KM[e.code]]=1;e.preventDefault()}else if(e.code==='Space'||(e.code==='Enter'&&!(e.target&&e.target.tagName==='BUTTON'))){if(!e.repeat)IN.a=true;e.preventDefault()}
 else if(/^Digit[0-9]$/.test(e.code)){const i=(+e.code.slice(5)+9)%10;SEL=SEL===i?-1:i;kitBar()}else if(e.code==='Escape'){SEL=-1;kitBar()}});
addEventListener('keyup',e=>{if(KM[e.code])KEY[KM[e.code]]=0});
addEventListener('blur',()=>{for(const k in KEY)KEY[k]=0;IN.mx=IN.my=0});
{const d=$('dpad');let held=false;
 const set=e=>{e.preventDefault();const q=d.getBoundingClientRect();let x=(e.clientX-q.left-q.width/2)/(q.width/2),y=(e.clientY-q.top-q.height/2)/(q.height/2);const l=Math.hypot(x,y);if(l<.18){x=y=0}else{const m=Math.min(1,l/.55);x=x/l*m;y=y/l*m}IN.mx=x;IN.my=y;$('nub').style.transform='translate('+x*28+'px,'+y*28+'px)'},up=e=>{e.preventDefault();held=false;IN.mx=IN.my=0;$('nub').style.transform=''};
 d.addEventListener('pointerdown',e=>{audioOn();held=true;try{d.setPointerCapture(e.pointerId)}catch(_){}set(e)});d.addEventListener('pointermove',e=>{if(held)set(e)});d.addEventListener('pointerup',up);d.addEventListener('pointercancel',up);d.addEventListener('contextmenu',e=>e.preventDefault());
 const a=$('actBtn');a.addEventListener('pointerdown',e=>{e.preventDefault();IN.a=true;a.classList.add('on')});a.addEventListener('pointerup',()=>a.classList.remove('on'));a.addEventListener('pointercancel',()=>a.classList.remove('on'));a.addEventListener('pointerleave',()=>a.classList.remove('on'));a.addEventListener('contextmenu',e=>e.preventDefault())}
function resize(){
 const pw=innerWidth,ph=innerHeight,port=ph>pw*1.05;document.body.classList.toggle('portrait',port);
 const mid=$('mid');let aw=mid.clientWidth,ah=mid.clientHeight;if(TOUCH&&port)ah=Math.max(120,ph-290);if(!aw||!ah)return;
 let w=aw,h=aw*H/W;if(h>ah){h=ah;w=ah*W/H}const st=$('stage');st.style.width=Math.floor(w)+'px';st.style.height=Math.floor(h)+'px';st.style.fontSize=Math.max(9,w/72)+'px';
 const dpr=Math.min(window.devicePixelRatio||1,2);cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);scale=cv.width/W}
addEventListener('resize',resize);addEventListener('orientationchange',()=>setTimeout(resize,200));
TOUCH=matchMedia('(pointer: coarse)').matches||'ontouchstart' in window;
if(TOUCH){document.body.classList.add('touch');$('padR').prepend($('kit'));$('padL').prepend($('sys'))}
function hero(){const h=$('hero');if(!h)return;const c=h.getContext('2d'),w=h.width,hh=h.height;const g=c.createLinearGradient(0,0,0,hh);g.addColorStop(0,'#3a2c55');g.addColorStop(1,'#241a36');c.fillStyle=g;c.fillRect(0,0,w,hh);
 c.fillStyle='rgba(255,255,255,.04)';for(let i=0;i<16;i++)c.fillRect(i*w/16,0,w/32,hh*.72);c.fillStyle='#8a6a45';c.fillRect(0,hh*.72,w,hh*.28);c.fillStyle='#3a2a22';c.fillRect(0,hh*.72-5,w,7);
 c.fillStyle='rgba(255,200,61,.10)';c.beginPath();c.moveTo(w*.5,0);c.lineTo(w*.24,hh);c.lineTo(w*.76,hh);c.closePath();c.fill();
 c.save();c.translate(w*.5,hh*.86);icon(c,'case',0,-16,3.2);c.restore();
 const mk=(seat,x,dir)=>{c.save();c.translate(x,hh*.93);cat(c,{seat,dir,walk:0,ko:0,safe:0,swing:0,hold:null,name:''},{w:0},1.85,false);c.restore()};mk(0,w*.24,1);mk(1,w*.76,-1)}
$('bSolo').onclick=()=>{audioOn();openSolo()};$('bHost').onclick=()=>{audioOn();openHost()};$('bJoin').onclick=()=>{audioOn();$('joinNote').textContent='';show('join')};$('bHow').onclick=()=>show('how');$('howBack').onclick=()=>show('menu');
$('joinGo').onclick=openJoin;$('joinBack').onclick=leave;$('lobBack').onclick=leave;$('lobAddBot').onclick=()=>{if(lobby.seats.length<4){lobby.seats.push({bot:true});lobbySync()}};$('lobStart').onclick=lobbyStart;
for(let i=0;i<3;i++)$('lv'+i).onclick=()=>{lobby.lv=i;lobbyDraw()};
$('lobCopy').onclick=async()=>{const url=location.href.split('#')[0]+'#join-'+lobby.code,b=$('lobCopy');try{await navigator.clipboard.writeText(url);b.textContent='Link copied'}catch(e){b.textContent='Code: '+lobby.code}setTimeout(()=>{b.textContent='Copy invite link'},2200)};
$('resAgain').onclick=()=>{MODE='menu';if(NET&&NET.host)lobbySync();else lobbyDraw();show('lobby')};$('resMenu').onclick=leave;$('quitBtn').onclick=leave;
$('sndBtn').onclick=()=>{SOUND=!SOUND;$('sndBtn').textContent='Sound: '+(SOUND?'on':'off');$('sndBtn').setAttribute('aria-pressed',SOUND);if(SOUND)audioOn()};
function advance(now){if(now-last>.25)last=now-.25;let n=0;while(now-last>=1/60&&n<16){tick(1/60);last+=1/60;n++}}
function frame(ts){advance(ts/1000);render();requestAnimationFrame(frame)}
// a hosted match keeps running when the host's tab is in the background (a hidden tab gets no animation frames)
try{const mw=new Worker(URL.createObjectURL(new Blob(['setInterval(function(){postMessage(0)},33)'],{type:'text/javascript'})));mw.onmessage=()=>{if(NET&&NET.host&&(MODE==='play'||MODE==='ending'))advance(performance.now()/1000)}}catch(e){}
/*HOOK*/
loadAds();hero();show('menu');
{const m=/^#join-([A-Za-z0-9]{5})$/.exec(location.hash||'');if(m){$('joinCode').value=m[1].toUpperCase();show('join')}}
requestAnimationFrame(t=>{last=t/1000;requestAnimationFrame(frame)});
})();
