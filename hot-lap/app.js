/* Hot Lap Pizza: what you see, hear and touch. The rules of the shift are in game.js. */
(function(){'use strict';
/* Everything that makes this the Hot Lap brand is in this one block, so the game can be re-dressed for another name. */
const BRAND={name:'Hot Lap Pizza',short:'HOT LAP',hot:'#ff5a1f',navy:'#14213d',cream:'#fff3dc',cheese:'#ffc93c',basil:'#2f9e5b',codePrefix:'HOTLAP',share:'I made {tips} in tips on a Hot Lap Pizza shift. Can you beat it?'};

const $=id=>document.getElementById(id),clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const SV={best:0,sound:1};try{Object.assign(SV,JSON.parse(localStorage.getItem('hotlap1')||'{}'))}catch(e){}
const save=()=>{try{localStorage.setItem('hotlap1',JSON.stringify(SV))}catch(e){}};
const TOUCH=matchMedia('(pointer: coarse)').matches||'ontouchstart' in window;

/* ---------- sound ---------- */
let AC=null,NB=null,hum=null,humG=null;
function audioOn(){if(!SV.sound)return;if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return}}if(AC.state!=='running')AC.resume()}
function tone(f0,f1,d,type,vol,at){if(!AC||!SV.sound)return;const t=AC.currentTime+(at||0),o=AC.createOscillator(),g=AC.createGain();o.type=type||'triangle';o.frequency.setValueAtTime(f0,t);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+d);g.gain.setValueAtTime(vol||.14,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d+.02)}
function hiss(d,vol,fc,at){if(!AC||!SV.sound)return;if(!NB){NB=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const a=NB.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}const t=AC.currentTime+(at||0),s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=NB;f.type='bandpass';f.frequency.value=fc||1200;g.gain.setValueAtTime(vol||.2,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(f).connect(g).connect(AC.destination);s.start(t,Math.random()*.5,d+.05)}
const SFX={hot:()=>{tone(784,784,.09,'triangle',.14);tone(1175,1175,.16,'triangle',.14,.08)},warm:()=>{tone(587,587,.12,'triangle',.12)},cold:()=>{tone(330,247,.2,'sine',.12)},pickup:()=>{[523,659,784,1047].forEach((f,i)=>tone(f,f,.09,'square',.07,i*.055))},
 crash:()=>{hiss(.3,.34,500);tone(160,50,.3,'sawtooth',.18)},bump:()=>{tone(120,70,.12,'square',.12);hiss(.08,.16,900)},boost:()=>{tone(300,1200,.5,'sawtooth',.09);hiss(.5,.14,2600)},miss:()=>tone(300,220,.14,'sine',.07),
 tick:()=>tone(1200,1200,.04,'square',.05),over:()=>{[523,659,784,1047,1319].forEach((f,i)=>tone(f,f,.22,'triangle',.12,i*.12))},ui:()=>tone(660,660,.05,'square',.05),go:()=>{tone(440,440,.1,'square',.08);tone(880,880,.25,'square',.09,.16)}};
const sfx=n=>{if(SFX[n])SFX[n]()};
function engine(on,speed){if(!AC||!SV.sound){return}if(!hum){hum=AC.createOscillator();humG=AC.createGain();hum.type='sawtooth';const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=420;humG.gain.value=0;hum.connect(f).connect(humG).connect(AC.destination);hum.start()}
 humG.gain.setTargetAtTime(on?.028:0,AC.currentTime,.08);hum.frequency.setTargetAtTime(70+speed*.5,AC.currentTime,.06)}

/* ---------- the canvas ---------- */
const cv=$('game'),ctx=cv.getContext('2d');let S=2,VW=200,VH=420,RY=300,DPR=1;
function resize(){const sw=innerWidth,sh=innerHeight;DPR=Math.min(devicePixelRatio||1,2,Math.sqrt(2.4e6/(sw*sh)));cv.width=Math.round(sw*DPR);cv.height=Math.round(sh*DPR);S=Math.min(sw/216,sh/300);VW=sw/S;VH=sh/S;RY=VH*.74}
addEventListener('resize',resize);addEventListener('orientationchange',()=>setTimeout(resize,200));resize();
const hash=n=>{n=(n^61)^(n>>>16);n=n+(n<<3);n=n^(n>>>4);n=Math.imul(n,0x27d4eb2d);n=n^(n>>>15);return n>>>0};
function rr(c,x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,r)}
const SKIN=['#f2c9a0','#d9a070','#a8703f','#7a4a2a','#f6dcc0','#c08552'],SHIRT=['#3f7fd0','#e0483c','#2f9e5b','#8a5ad0','#f2b632','#e86aa0'],CARCOL=['#2f8fb0','#f2c230','#f4f4f0','#d0423a','#3f5fb8','#3f9a62'];
const ROOF=['#b5533c','#5f6f8a','#7a5a44','#4f7a62','#8a4a5a','#6a6a72'];

/* ---------- drawing ---------- */
let G=null,clock=0,parts=[],floats=[],shake=0,DEMO=true,flash=0;
const X=x=>VW/2+x,Y=d=>RY-(d-G.d);
function house(c,side,k){const h=hash(k*7+(side>0?3:11)),x0=side>0?78:-78,w=44+(h&7),dep=58+((h>>>3)&15),d=k*100+50,cx=x0+side*(12+w/2+((h>>>8)&7)),y=Y(d);if(y<-80||y>VH+80)return;
 /* lawn path, the house roof seen from above, a tree and a mailbox */
 c.fillStyle='rgba(255,255,255,.07)';c.fillRect(X(Math.min(x0,x0+side*200)),y-49,200,98);
 c.fillStyle='#d9cdb4';c.fillRect(X(side>0?x0:cx),y-4,Math.abs(cx-x0),8);
 c.fillStyle='rgba(0,0,0,.22)';rr(c,X(cx-w/2)+4,y-dep/2+5,w,dep,3);c.fill();
 const rc=ROOF[(h>>>12)%6];c.fillStyle=rc;rr(c,X(cx-w/2),y-dep/2,w,dep,3);c.fill();c.fillStyle='rgba(255,255,255,.16)';c.fillRect(X(cx-w/2),y-dep/2,w/2,dep);c.fillStyle='rgba(0,0,0,.25)';c.fillRect(X(cx)-.7,y-dep/2+2,1.4,dep-4);
 c.fillStyle='#7a6a5e';c.fillRect(X(cx+side*w*.2)-3,y-dep*.3,6,6);c.fillStyle='#2a2420';c.fillRect(X(cx+side*w*.2)-1.6,y-dep*.3+1.4,3.2,3.2);
 const tx=X(x0+side*(8+((h>>>16)&7))),ty=y+(((h>>>20)&1)?32:-34);c.fillStyle='rgba(0,0,0,.2)';c.beginPath();c.arc(tx+3,ty+4,11,0,7);c.fill();c.fillStyle='#3f8a4a';c.beginPath();c.arc(tx,ty,11,0,7);c.fill();c.fillStyle='#57a85e';c.beginPath();c.arc(tx-3,ty-3,6.5,0,7);c.fill();
 c.fillStyle='#5a4a3e';c.fillRect(X(side*71)-1,y+12,2,5);c.fillStyle=(h>>>22)&1?'#d0423a':'#3f5fb8';c.fillRect(X(side*71)-2.4,y+9,4.8,3.6)}
function shop(c,B){const y0=Y(B.shop.d0-20),y1=Y(B.shop.d1+20);if(y0<-60||y1>VH+60)return;const h=y0-y1,x=X(78);
 c.fillStyle='#e6dcc6';c.fillRect(X(76),y1,VW,h);c.fillStyle='rgba(0,0,0,.25)';c.fillRect(x+5,y1+7,96,h-8);c.fillStyle=BRAND.navy;rr(c,x+2,y1+3,96,h-8,4);c.fill();c.fillStyle='rgba(255,255,255,.09)';c.fillRect(x+2,y1+3,48,h-8);
 /* striped awning over the pavement and a round sign on the roof */
 for(let i=0;i<Math.ceil(h/10);i++){c.fillStyle=i&1?BRAND.cream:BRAND.hot;c.fillRect(X(62),y1+3+i*10,18,Math.min(10,h-8-i*10))}c.fillStyle='rgba(0,0,0,.16)';c.fillRect(X(62),y1+3,3,h-8);
 const sy=(y0+y1)/2,sx=x+50;c.fillStyle=BRAND.cream;c.beginPath();c.arc(sx,sy,26,0,7);c.fill();c.fillStyle='#e9a13b';c.beginPath();c.arc(sx,sy,22,0,7);c.fill();c.fillStyle=BRAND.cheese;c.beginPath();c.arc(sx,sy,18,0,7);c.fill();
 c.fillStyle=BRAND.hot;for(const p of[[-7,-6],[6,-8],[8,6],[-5,8],[0,0]]){c.beginPath();c.arc(sx+p[0],sy+p[1],3.2,0,7);c.fill()}
 c.save();c.translate(sx,sy);c.rotate(-Math.PI/2);c.font='italic 900 11px system-ui,sans-serif';c.textAlign='center';c.fillStyle=BRAND.cream;c.fillText(BRAND.short,0,-32);c.restore();
}
function person(c,x,y,cu,side){const bob=cu.done?Math.abs(Math.sin(clock*9))*2.5:0,w=cu.done||cu.missed?0:Math.sin(clock*8+cu.d)*3;c.fillStyle='rgba(0,0,0,.22)';c.beginPath();c.ellipse(x+2,y+3,6.5,4.5,0,0,7);c.fill();
 c.fillStyle=SHIRT[cu.look];c.beginPath();c.ellipse(x,y-bob,6.2,4.4,0,0,7);c.fill();c.fillStyle=SKIN[(cu.look*5+2)%6];c.beginPath();c.arc(x-side*5.4,y-bob-4-w,1.9,0,7);c.arc(x-side*5.4,y-bob+4+w*.3,1.9,0,7);c.fill();c.beginPath();c.arc(x,y-bob,3.6,0,7);c.fill();
 c.fillStyle=['#2a1c14','#5a3a1e','#d9b060','#1c1c22','#8a3a1e','#bfbfc6'][cu.look];c.beginPath();c.arc(x+side*.8,y-bob,3.5,side>0?-1.4:1.75,side>0?1.4:4.55);c.fill();
 if(cu.done){c.fillStyle=BRAND.cream;c.strokeStyle=BRAND.navy;c.lineWidth=.8;c.fillRect(x-side*10-3.5,y-bob-3.5,7,7);c.strokeRect(x-side*10-3.5,y-bob-3.5,7,7);c.fillStyle=BRAND.hot;c.beginPath();c.arc(x-side*10,y-bob,1.6,0,7);c.fill()}
 else{/* a thought bubble pointing at the road */const bx=x-side*15,by=y-13+Math.sin(clock*3+cu.d)*1.2;c.fillStyle=cu.missed?'#c9cdd6':'#fff';c.strokeStyle=BRAND.navy;c.lineWidth=1;c.beginPath();c.arc(bx,by,7.5,0,7);c.fill();c.stroke();c.beginPath();c.arc(bx+side*6,by+8,1.8,0,7);c.fill();c.stroke();
  if(cu.missed){c.fillStyle='#5a6070';for(let i=-1;i<=1;i++){c.beginPath();c.arc(bx+i*3,by,1,0,7);c.fill()}}else{c.fillStyle='#e9a13b';c.beginPath();c.moveTo(bx-5,by-3.6);c.lineTo(bx+5.4,by);c.lineTo(bx-5,by+3.6);c.closePath();c.fill();c.fillStyle=BRAND.cheese;c.beginPath();c.moveTo(bx-3.6,by-2.4);c.lineTo(bx+3.6,by);c.lineTo(bx-3.6,by+2.4);c.closePath();c.fill();c.fillStyle=BRAND.hot;c.beginPath();c.arc(bx-1.6,by-.4,1,0,7);c.arc(bx+.6,by+.6,.8,0,7);c.fill()}}}
function car(c,k){const x=X(k.x),y=Y(k.d),van=k.kind===2,L=van?46:40,W=van?23:21;if(y<-40||y>VH+40)return;c.save();c.translate(x,y);if(k.dir<0)c.rotate(Math.PI);
 c.fillStyle='rgba(0,0,0,.25)';rr(c,-W/2+3,-L/2+4,W,L,5);c.fill();c.fillStyle='#1c1c22';for(const sx of[-1,1])for(const sy of[-1,1])c.fillRect(sx*(W/2-1)-2,sy*L*.3-4,4,8);
 c.fillStyle=k.kind===1?'#f2c230':CARCOL[k.hue];rr(c,-W/2,-L/2,W,L,van?4:6);c.fill();c.fillStyle='rgba(255,255,255,.2)';rr(c,-W/2,-L/2,W/2,L,van?4:6);c.fill();
 c.fillStyle='#22304a';rr(c,-W/2+2.5,-L/2+(van?5:9),W-5,van?7:8,2);c.fill();if(!van){rr(c,-W/2+2.5,L/2-11,W-5,5,2);c.fill()}c.fillStyle='rgba(255,255,255,.28)';rr(c,-W/2+3.5,-L/2+(van?13:18),W-7,van?L-20:L-31,3);c.fill();
 if(k.kind===1){c.fillStyle='#14213d';c.fillRect(-4,-3,8,5)}c.fillStyle='#fff6c8';c.fillRect(-W/2+2,-L/2,4,1.8);c.fillRect(W/2-6,-L/2,4,1.8);c.fillStyle='#e0483c';c.fillRect(-W/2+2,L/2-1.8,4,1.8);c.fillRect(W/2-6,L/2-1.8,4,1.8);c.restore()}
function scooter(c){const x=X(G.x),y=RY,spin=G.crash>0?(0.9-G.crash)*14:0;if(G.inv>0&&G.crash<=0&&Math.sin(clock*40)>0.3)c.globalAlpha=.45;c.save();c.translate(x,y);
 c.scale(1.22,1.22);c.fillStyle='rgba(0,0,0,.28)';c.beginPath();c.ellipse(2.5,4,6,12,0,0,7);c.fill();c.rotate(G.lean*.3+spin);
 if(G.boost>0){for(let i=0;i<3;i++){c.fillStyle=['rgba(255,200,60,.9)','rgba(255,120,40,.8)','rgba(255,60,30,.6)'][i];c.beginPath();c.moveTo(-3.2+i,11);c.lineTo(0,19+i*5+Math.random()*5);c.lineTo(3.2-i,11);c.fill()}}
 c.fillStyle='#1c1c22';rr(c,-1.8,-13,3.6,7,1.5);c.fill();rr(c,-2,7,4,7,1.5);c.fill();
 c.fillStyle='#fff8ea';rr(c,-4.2,-10,8.4,21,4);c.fill();c.fillStyle=BRAND.hot;c.fillRect(-4.2,-2,8.4,2.2);c.fillStyle='rgba(0,0,0,.12)';rr(c,0,-10,4.2,21,4);c.fill();
 c.strokeStyle='#2a2a30';c.lineWidth=1.6;c.lineCap='round';c.beginPath();c.moveTo(-6.5,-8.4);c.lineTo(6.5,-8.4);c.stroke();
 /* the rider, then the stack of boxes behind */
 c.fillStyle=BRAND.navy;c.beginPath();c.ellipse(0,-.5,5.4,4.6,0,0,7);c.fill();c.fillStyle='#d9a070';c.beginPath();c.arc(-5.6,-6.6,1.5,0,7);c.arc(5.6,-6.6,1.5,0,7);c.fill();
 c.fillStyle=BRAND.hot;c.beginPath();c.arc(0,-2.6,3.9,0,7);c.fill();c.fillStyle=BRAND.cream;c.fillRect(-.8,-6.4,1.6,7.6);c.fillStyle='rgba(255,255,255,.4)';c.beginPath();c.arc(-1.3,-3.6,1.3,0,7);c.fill();
 for(let i=0;i<G.pies.length;i++){const o=i*1.1;c.fillStyle='rgba(0,0,0,.2)';c.fillRect(-5.4+o*.3,5.2-o,11.6,11.6);c.fillStyle=BRAND.cream;c.strokeStyle=BRAND.navy;c.lineWidth=.7;c.fillRect(-5.8-o*.25,4.4-o,11.6,11.6);c.strokeRect(-5.8-o*.25,4.4-o,11.6,11.6)}
 if(G.pies.length){const o=(G.pies.length-1)*1.1;c.fillStyle=BRAND.hot;c.beginPath();c.arc(-o*.25,10.2-o,2.9,0,7);c.fill();c.fillStyle=BRAND.cheese;c.beginPath();c.arc(-o*.25,10.2-o,1.5,0,7);c.fill()}
 c.restore();c.globalAlpha=1}
function scene(){const c=ctx;c.setTransform(S*DPR,0,0,S*DPR,0,0);const HL=window.HL,top=G.d+RY+60,bot=G.d-(VH-RY)-60;
 let sx=0,sy=0;if(shake>0){sx=Math.sin(clock*90)*shake*8;sy=Math.cos(clock*77)*shake*8}c.translate(sx,sy);
 /* lawns, then pavements, then the road */
 c.fillStyle='#7fbf6a';c.fillRect(-10,-10,VW+20,VH+20);c.fillStyle='rgba(255,255,255,.06)';for(let k=Math.floor(bot/46);k<=Math.floor(top/46);k++){if(k&1)c.fillRect(0,Y(k*46+46),VW,46)}
 for(let k=Math.floor(bot/100)-1;k<=Math.floor(top/100)+1;k++){const within=k*100+50-Math.floor((k*100+50)/HL.BLOCK)*HL.BLOCK;if(Math.abs(within-640)<60)continue;house(c,-1,k);if(within>230||within<10)house(c,1,k)}
 for(let b=Math.floor(bot/HL.BLOCK);b<=Math.floor(top/HL.BLOCK);b++){if(b<0)continue;const yc=Y(b*HL.BLOCK+640);c.fillStyle='#4a4e58';c.fillRect(0,yc-38,VW,76);c.fillStyle='#d6d0c2';c.fillRect(0,yc-46,X(-76),8);c.fillRect(0,yc+38,X(-76),8);c.fillRect(X(76),yc-46,VW,8);c.fillRect(X(76),yc+38,VW,8)}
 c.fillStyle='#d6d0c2';c.fillRect(X(-76),-10,16,VH+20);c.fillRect(X(60),-10,16,VH+20);c.fillStyle='rgba(0,0,0,.07)';for(let k=Math.floor(bot/14);k<=Math.floor(top/14);k++){const y=Y(k*14);c.fillRect(X(-76),y,16,.7);c.fillRect(X(60),y,16,.7)}
 c.fillStyle='#b9b2a2';c.fillRect(X(-61.5),-10,1.5,VH+20);c.fillRect(X(60),-10,1.5,VH+20);
 for(let b=Math.floor(bot/HL.BLOCK);b<=Math.floor(top/HL.BLOCK);b++)if(b>=0)shop(c,HL.blk(G,b));
 c.fillStyle='#50545f';c.fillRect(X(-60),-10,120,VH+20);c.fillStyle='rgba(255,255,255,.035)';for(let k=Math.floor(bot/9);k<=Math.floor(top/9);k++){const h=hash(k);c.fillRect(X(-58+(h%116)),Y(k*9),1.4,1.4)}
 for(let b=Math.floor(bot/HL.BLOCK);b<=Math.floor(top/HL.BLOCK);b++){if(b<0)continue;const yc=Y(b*HL.BLOCK+640);c.fillStyle='#50545f';c.fillRect(0,yc-38,VW,76);c.fillStyle='rgba(255,255,255,.85)';for(let i=-6;i<6;i++){c.fillRect(X(i*10+2.5),yc-46,5,8);c.fillRect(X(i*10+2.5),yc+38,5,8)}}
 c.fillStyle='rgba(255,255,255,.75)';for(let k=Math.floor(bot/30);k<=Math.floor(top/30);k++){const within=k*30-Math.floor(k*30/HL.BLOCK)*HL.BLOCK;if(Math.abs(within-640)<52)continue;const y=Y(k*30+14);c.fillRect(X(-30)-.8,y,1.6,14);c.fillRect(X(30)-.8,y,1.6,14)}
 c.fillStyle='#f2c230';c.fillRect(X(-1.6),-10,1.1,VH+20);c.fillRect(X(.5),-10,1.1,VH+20);
 for(let b=Math.floor(bot/HL.BLOCK);b<=Math.floor(top/HL.BLOCK);b++){if(b<0)continue;const B=HL.blk(G,b);if(!B.shop.done){const p=.5+.5*Math.sin(clock*6);c.fillStyle='rgba(255,90,31,'+(.2+.2*p)+')';c.fillRect(X(8),Y(B.shop.d1),52,B.shop.d1-B.shop.d0);c.strokeStyle='rgba(255,243,220,.9)';c.lineWidth=1.6;c.setLineDash([6,5]);c.strokeRect(X(8),Y(B.shop.d1),52,B.shop.d1-B.shop.d0);c.setLineDash([]);c.save();c.translate(X(34),Y((B.shop.d0+B.shop.d1)/2));c.rotate(-Math.PI/2);c.font='italic 900 14px system-ui,sans-serif';c.textAlign='center';c.fillStyle='rgba(255,243,220,.95)';c.fillText('PICK UP  ▲',0,5);c.restore()}
  for(const h of B.haz){const x=X(HL.LANES[h.lane]),y=Y(h.d);if(y<-20||y>VH+20)continue;if(h.kind==='hole'){c.fillStyle='#2e3038';c.beginPath();c.ellipse(x,y,9,6,0,0,7);c.fill();c.fillStyle='#1c1d22';c.beginPath();c.ellipse(x+1,y+1,6,3.6,0,0,7);c.fill()}else{for(const o of[-6,0,6]){c.fillStyle='rgba(0,0,0,.22)';c.beginPath();c.arc(x+o+1.5,y+2,3.6,0,7);c.fill();c.fillStyle=h.hit?'#b0764a':'#ff7a1f';c.beginPath();c.arc(x+o,y,3.4,0,7);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(x+o,y,1.9,0,7);c.fill();c.fillStyle='#ff7a1f';c.beginPath();c.arc(x+o,y,.9,0,7);c.fill()}}}
  const ch=B.chili;if(ch&&!ch.taken){const x=X(HL.LANES[ch.lane]),y=Y(ch.d)+Math.sin(clock*5)*1.5;if(y>-20&&y<VH+20){const g=c.createRadialGradient(x,y,1,x,y,15);g.addColorStop(0,'rgba(255,220,90,.8)');g.addColorStop(1,'rgba(255,120,40,0)');c.fillStyle=g;c.fillRect(x-15,y-15,30,30);c.save();c.translate(x,y);c.rotate(-.5+Math.sin(clock*3)*.15);c.fillStyle='#e0261c';c.beginPath();c.moveTo(-2.6,-6);c.quadraticCurveTo(4.6,-4,3.4,4);c.quadraticCurveTo(2.4,9,-1.6,10.4);c.quadraticCurveTo(.6,4,-3,-1.5);c.closePath();c.fill();c.fillStyle='#2f9e5b';c.fillRect(-3.6,-8.4,3.6,3);c.fillStyle='rgba(255,255,255,.5)';c.fillRect(.4,-3.6,1.1,4);c.restore()}}
  for(const cu of B.cust){const y=Y(cu.d);if(y>-30&&y<VH+30)person(c,X(cu.side*68),y,cu,cu.side)}}
 for(const k of G.cars)car(c,k);
 /* dust, steam and sparks */
 for(const p of parts){const a=clamp(p.t/p.t0,0,1);c.globalAlpha=a*(p.a||1);c.fillStyle=p.c;c.beginPath();c.arc(X(p.x),Y(p.d),p.r*(p.grow?1.8-a*.8:1),0,7);c.fill()}c.globalAlpha=1;
 scooter(c);
 for(const f of floats){const a=clamp(f.t/.9,0,1),y=Y(f.d)-(1-a)*26;c.globalAlpha=Math.min(1,a*2.2);c.font='italic 900 '+f.size+'px system-ui,sans-serif';c.textAlign='center';c.lineWidth=3.2;c.strokeStyle=BRAND.navy;c.strokeText(f.s,X(f.x),y);c.fillStyle=f.c;c.fillText(f.s,X(f.x),y)}c.globalAlpha=1;
 /* evening comes on as the shift runs out */
 const eve=DEMO?.15:clamp(1-G.left/HL.SHIFT,0,1);if(eve>.02){const g=c.createLinearGradient(0,0,0,VH);g.addColorStop(0,'rgba(255,130,60,'+(eve*.2)+')');g.addColorStop(1,'rgba(60,40,120,'+(eve*.22)+')');c.fillStyle=g;c.fillRect(-10,-10,VW+20,VH+20)}
 if(flash>0){c.fillStyle='rgba(255,243,220,'+(flash*.5)+')';c.fillRect(-10,-10,VW+20,VH+20)}}

/* ---------- what happened this tick ---------- */
function events(){for(const e of G.ev){switch(e.k){
  case 'pickup':if(!DEMO){sfx('pickup');toast('Loaded!','Four fresh pies',.9)}for(let i=0;i<10;i++)parts.push({x:G.x+Math.random()*10-5,d:G.d+Math.random()*10,vx:Math.random()*20-10,vd:20+Math.random()*30,t:.5,t0:.5,c:'rgba(255,243,220,.8)',r:2,grow:1});break;
  case 'deliver':{const hot=e.heat>=.6,warm=e.heat>=.3;if(!DEMO)sfx(hot?'hot':warm?'warm':'cold');floats.push({x:e.side*52,d:e.d+8,s:'+$'+e.tip,c:hot?BRAND.cheese:warm?'#ffe6b0':'#b9d6ff',size:hot?15:12,t:.9});floats.push({x:e.side*52,d:e.d-6,s:hot?'HOT!':warm?'WARM':'COLD',c:hot?BRAND.hot:warm?'#ffb070':'#8fbfff',size:8,t:.9});
    for(let i=0;i<(hot?10:4);i++)parts.push({x:e.side*64,d:e.d,vx:Math.random()*50-25,vd:Math.random()*50-10,t:.5,t0:.5,c:hot?BRAND.cheese:'#fff',r:1.6});if(!DEMO){const m=$('mult');m.textContent='x'+G.mult.toFixed(2).replace(/\.?0+$/,'');m.classList.toggle('on',G.mult>1);m.classList.add('pop');setTimeout(()=>m.classList.remove('pop'),140)}break}
  case 'miss':if(!DEMO)sfx('miss');break;
  case 'lost':if(!DEMO)$('mult').classList.remove('on');break;
  case 'bump':if(!DEMO)sfx('bump');shake=.18;for(let i=0;i<6;i++)parts.push({x:G.x+Math.random()*8-4,d:G.d-6,vx:Math.random()*40-20,vd:-20-Math.random()*30,t:.4,t0:.4,c:'rgba(90,90,100,.8)',r:2});break;
  case 'boost':if(!DEMO){sfx('boost');toast('Hot lap!','Pies reheated',.9)}flash=.6;break;
  case 'crash':if(!DEMO){sfx('crash');toast('Splat!',e.lost?'One pie lost':'',.8);$('mult').classList.remove('on')}shake=.5;for(let i=0;i<16;i++)parts.push({x:G.x,d:G.d,vx:Math.random()*120-60,vd:Math.random()*120-60,t:.6,t0:.6,c:i%3?BRAND.cheese:BRAND.hot,r:2.2});break;
  case 'over':if(!DEMO)finish();break}}G.ev.length=0}
let toastT=0;function toast(a,b,d){const t=$('toast');t.innerHTML='';t.append(a);if(b){const s=document.createElement('small');s.textContent=b;t.append(s)}t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),(d||1)*1000)}

/* ---------- controls ---------- */
const IN={tx:45},keys={};let lastTick=-1;
function pointer(e){if(DEMO||paused)return;IN.tx=clamp(e.clientX/S-VW/2,-54,54)}
cv.addEventListener('pointerdown',e=>{audioOn();pointer(e);e.preventDefault()});cv.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&!e.buttons&&TOUCH)return;pointer(e)});
addEventListener('keydown',e=>{const k=e.key.toLowerCase();keys[k]=1;if([' ','arrowleft','arrowright','arrowup','arrowdown'].includes(k))e.preventDefault();if(!DEMO&&(k==='p'||k==='escape'))pause(!paused);if(DEMO&&screenOn==='menu'&&(k==='enter'||k===' '))start()});addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=0});
document.addEventListener('contextmenu',e=>e.preventDefault());

/* ---------- running a shift ---------- */
let paused=false,screenOn='menu',acc=0,last=0,HOLD=false;const STEP=1/60;
function autopilot(){/* the rider you see behind the menu */const HL=window.HL,dang=x=>G.cars.some(c=>Math.abs(c.x-x)<17&&c.d-G.d>-12&&c.d-G.d<(c.dir>0?75:150));let want=15,next=null;for(let b=G.lap;b<=G.lap+1;b++)for(const c of HL.blk(G,b).cust)if(!c.done&&!c.missed&&c.d>G.d&&(!next||c.d<next.d))next=c;
 const sh=HL.blk(G,G.lap+(G.d-G.lap*HL.BLOCK>300?1:0)).shop;if(next&&G.pies.length&&next.d-G.d<170&&next.side>0)want=45;if(!sh.done&&sh.d0-G.d<160&&sh.d1>G.d)want=40;if(dang(want)){const o=HL.LANES.filter(x=>!dang(x)).sort((a,b)=>Math.abs(a-want)-Math.abs(b-want));if(o.length)want=o[0]}IN.tx=want}
function tick(dt){if(DEMO)autopilot();else{const k=(keys.arrowright||keys.d?1:0)-(keys.arrowleft||keys.a?1:0);if(k)IN.tx=clamp(IN.tx+k*190*dt,-54,54)}
 window.HL.step(G,dt,IN);events();if(DEMO&&G.over){G=window.HL.newGame((Math.random()*1e6)|0);G.go=0}
 if(Math.random()<.5&&G.speed>40&&G.crash<=0)parts.push({x:G.x+Math.random()*3-1.5,d:G.d-12,vx:Math.random()*8-4,vd:-G.speed*.25,t:.35,t0:.35,c:G.boost>0?'rgba(255,170,70,.7)':'rgba(255,255,255,.35)',r:1.6,grow:1});
 for(const p of parts){p.t-=dt;p.x+=p.vx*dt;p.d+=p.vd*dt}parts=parts.filter(p=>p.t>0);for(const f of floats)f.t-=dt;floats=floats.filter(f=>f.t>0);shake=Math.max(0,shake-dt*1.6);flash=Math.max(0,flash-dt*1.8);
 if(!DEMO){const s=Math.ceil(G.left);if(s<=5&&s!==lastTick&&s>0){lastTick=s;sfx('tick')}}}
function hud(){const HL=window.HL;$('tipN').textContent='$'+G.tips;$('clockFill').style.transform='scaleX('+clamp(G.left/HL.SHIFT,0,1)+')';$('clockN').textContent=Math.ceil(G.left);$('clock').classList.toggle('low',G.left<=10);
 const el=document.querySelectorAll('#pies i');for(let i=0;i<el.length;i++){const h=G.pies[i];el[i].classList.toggle('on',h!=null);if(h!=null)el[i].style.setProperty('--heat',h>=.6?'#ff5a1f':h>=.3?'#f2a23a':'#6aa6e8')}}
function loop(now){requestAnimationFrame(loop);if(HOLD)return;const d=Math.min(.1,(now-last)/1000);last=now;clock+=d;if(!paused){acc+=d;while(acc>=STEP){tick(STEP);acc-=STEP}}scene();if(!DEMO){hud();engine(!paused&&!G.over,G.speed)}else engine(false,0)}
function show(id){screenOn=id;for(const s of['menu','over','pause'])$(s).classList.toggle('on',s===id);document.body.classList.toggle('playing',!id&&!DEMO)}
function menu(){$('best').textContent=SV.best?'Your best shift: $'+SV.best:'';$('snd').textContent=$('snd2').textContent='Sound: '+(SV.sound?'on':'off');$('ctl').textContent=(TOUCH?'Drag left and right to steer.':'Steer with the mouse or the arrow keys.')+' One shift lasts 75 seconds.'}
function start(){audioOn();sfx('go');DEMO=false;paused=false;G=window.HL.newGame((Math.random()*1e9)|0);IN.tx=45;parts=[];floats=[];lastTick=-1;$('mult').classList.remove('on');show(null);hud();toast('Ride!','Pass the shop to load up',1.3)}
function code(){const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let s='';for(let i=0;i<4;i++)s+=A[(Math.random()*A.length)|0];return BRAND.codePrefix+'-'+s}
let lastCode='';
function finish(){const R=window.HL.reward(G.tips),isBest=G.tips>SV.best;if(isBest){SV.best=G.tips;save()}sfx('over');engine(false,0);
 $('oTips').textContent='$'+G.tips;$('oBest').textContent=isBest&&G.tips>0?'A new best shift!':'Your best: $'+SV.best;$('oDel').textContent=G.delivered;$('oHot').textContent=G.hotOnes;$('oCrash').textContent=G.crashes;
 const box=$('reward');box.classList.toggle('none',!R.tier);if(R.tier){lastCode=code();$('rTier').textContent=R.name+' reward';$('rPerk').textContent=R.perk;$('rCode').textContent=lastCode;$('rNote').textContent='Sample code for this demo. It is not a real offer.'}
 else{lastCode='';$('rTier').textContent='So close';$('rPerk').textContent='Earn $110 in tips to unlock a reward';$('rNote').textContent='Keep the pies hot: hot deliveries in a row multiply your tips.'}
 $('oCopy').style.display=R.tier?'':'none';DEMO=true;const keep=G;G=window.HL.newGame((Math.random()*1e6)|0);G.go=0;G.d=keep.d;G.lap=keep.lap;G.x=keep.x;show('over')}
function pause(on){if(DEMO)return;paused=on;show(on?'pause':null);$('snd2').textContent='Sound: '+(SV.sound?'on':'off');if(on)engine(false,0)}
$('bStart').onclick=start;$('oAgain').onclick=start;$('pauseBtn').onclick=()=>pause(true);$('pResume').onclick=()=>{sfx('ui');pause(false)};$('pQuit').onclick=()=>{paused=false;G.left=0;G.over=true;finish()};
const sndT=()=>{SV.sound=SV.sound?0:1;save();if(SV.sound){audioOn();sfx('ui')}else engine(false,0);menu()};$('snd').onclick=$('snd2').onclick=sndT;
$('oShare').onclick=async()=>{const text=BRAND.share.replace('{tips}',$('oTips').textContent),b=$('oShare');try{if(navigator.share){await navigator.share({title:BRAND.name,text,url:location.href});return}await navigator.clipboard.writeText(text+' '+location.href);b.textContent='Copied!'}catch(e){b.textContent='Could not share'}setTimeout(()=>b.textContent='Share score',1600)};
$('oCopy').onclick=async()=>{const b=$('oCopy');try{await navigator.clipboard.writeText(lastCode);b.textContent='Copied!'}catch(e){b.textContent='Press and hold the code'}setTimeout(()=>b.textContent='Copy code',1600)};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!DEMO&&!paused)pause(true)});
G=window.HL.newGame(7);G.go=0;menu();show('menu');requestAnimationFrame(t=>{last=t;loop(t)});
/*HOOK*/
})();
