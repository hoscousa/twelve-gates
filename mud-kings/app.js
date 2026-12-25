/* Mud Kings: drawing, sound, controls, screens and the track builder. The rules live in MK (race.js). */
(()=>{'use strict';
const $=id=>document.getElementById(id),cv=$('game'),g=cv.getContext('2d');
/* The world is measured in units: 224 tall, and as wide as the screen allows (256 to 520). TOP and BOT are the far and near edges of the track. */
const W=256,VH=224,TOP=104,LH=17,BOT=TOP+4*LH,STEP=1/60,LY=l=>TOP+l*LH+13,PXF=.27;
let VW=256,S=3,VS=224,YO=0,VB=224; /* VS: units of screen height; YO: how far the world is pushed down to show more sky; VB: lowest world line on screen */
const UI="system-ui,-apple-system,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif";
const SV={open:1,best:{},custom:{code:'3B3E4P3D5M3C4',laps:2},cbest:{},sound:1,mode:'solo'};
try{Object.assign(SV,JSON.parse(localStorage.getItem('mudkings1')||'{}'))}catch(e){}
const save=()=>{try{localStorage.setItem('mudkings1',JSON.stringify(SV))}catch(e){}};
const fmt=t=>t==null||!isFinite(t)?'-:--.--':(t/60|0)+':'+(Math.floor(t%60)+'').padStart(2,'0')+'.'+(Math.floor(t*100)%100+'').padStart(2,'0');
const hash=n=>{n=(n^61)^(n>>>16);n=n+(n<<3);n=n^(n>>>4);n=Math.imul(n,0x27d4eb2d);return (n^(n>>>15))>>>0};

/* ---------- sound ---------- */
let AC=null,eng=null;
function audioOn(){if(!SV.sound)return;
 if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return}
  const o=AC.createOscillator(),o2=AC.createOscillator(),f=AC.createBiquadFilter(),gn=AC.createGain();o.type='sawtooth';o2.type='square';f.type='lowpass';f.frequency.value=700;gn.gain.value=0;
  o.connect(f);o2.connect(f);f.connect(gn);gn.connect(AC.destination);o.start();o2.start();eng={o,o2,gn}}
 if(AC.state!=='running')AC.resume()}
function tone(f0,f1,d,type,vol,at){if(!AC||!SV.sound)return;const t=AC.currentTime+(at||0),o=AC.createOscillator(),gn=AC.createGain();o.type=type||'square';o.frequency.setValueAtTime(f0,t);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+d);
 gn.gain.setValueAtTime(vol||.08,t);gn.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(gn);gn.connect(AC.destination);o.start(t);o.stop(t+d+.02)}
let NB=null;
function noise(d,vol,fc,at){if(!AC||!SV.sound)return;if(!NB){NB=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const a=NB.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}
 const t=AC.currentTime+(at||0),s=AC.createBufferSource(),f=AC.createBiquadFilter(),gn=AC.createGain();s.buffer=NB;f.type='lowpass';f.frequency.value=fc||1200;gn.gain.setValueAtTime(vol||.12,t);gn.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(f);f.connect(gn);gn.connect(AC.destination);s.start(t);s.stop(t+d+.02)}
const SFX={
 beep(){tone(440,440,.13,'square',.09)},go(){tone(880,880,.4,'square',.1)},ui(){tone(660,880,.07,'square',.06)},tick(){tone(300,360,.04,'square',.05)},
 jump(){tone(260,620,.16,'square',.06)},land(){noise(.09,.1,500)},rough(){noise(.2,.16,700);tone(120,70,.2,'sawtooth',.08)},hop(){tone(500,760,.08,'square',.05)},
 crash(){noise(.55,.22,1800);tone(400,60,.5,'sawtooth',.1)},hot(){for(let i=0;i<4;i++)tone(980,980,.1,'square',.09,i*.16)},warn(){tone(1200,1200,.05,'square',.05)},
 cool(){[660,880,1320].forEach((f,i)=>tone(f,f,.09,'triangle',.11,i*.06))},mud(){noise(.3,.14,350)},lap(){tone(660,660,.1,'square',.08);tone(990,990,.18,'square',.08,.11)},
 takedown(){noise(.25,.14,1500);tone(700,1100,.15,'square',.06,.05)},
 finish(){[523,659,784,1047,784,1047].forEach((f,i)=>tone(f,f,i===5?.5:.12,'square',.09,i*.13))},
 start(){[392,523,659,784].forEach((f,i)=>tone(f,f,.1,'square',.07,i*.09))}};
const sfx=n=>{if(SFX[n])SFX[n]()};

/* ---------- art: smooth shapes drawn at the screen's own resolution ---------- */
const COLS=[{c:'#ff3b30',c2:'#a8120b',j:'#ffffff',p:'#20242e',h:'#ff3b30'},{c:'#2f7bff',c2:'#113fa8',j:'#ffd60a',p:'#20242e',h:'#2f7bff'},{c:'#27c24c',c2:'#0e7a2a',j:'#ffffff',p:'#20242e',h:'#ff9f0a'},{c:'#a550ff',c2:'#5f1fb0',j:'#5ee7ff',p:'#20242e',h:'#f4f6fb'}];
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function layer(w,h,sc,draw){const c=document.createElement('canvas');c.width=Math.round(w*sc);c.height=Math.round(h*sc);const x=c.getContext('2d');x.scale(sc,sc);draw(x);return c}
function seeded(n){let s=n>>>0;return ()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
/* scenery that never changes is painted once, at the sharpness this screen needs, and then scrolled */
let LS=0,LK='',L_MOUNT,L_HILL,L_STAND,L_BOARD,L_TIRE,L_SKY,L_GRASS,NOISE,NPAT,BALE;
function paintSky(c,w){let gr=c.createLinearGradient(0,-YO,0,TOP);gr.addColorStop(0,'#2a66d0');gr.addColorStop(.55,'#84c4f7');gr.addColorStop(1,'#ffe7bd');c.fillStyle=gr;c.fillRect(0,-YO-1,w,TOP+YO+3);
 const sunx=w*.78;gr=c.createRadialGradient(sunx,24,2,sunx,24,74);gr.addColorStop(0,'rgba(255,252,230,.98)');gr.addColorStop(.1,'rgba(255,244,200,.6)');gr.addColorStop(1,'rgba(255,240,190,0)');c.fillStyle=gr;c.fillRect(0,-YO,w,TOP+YO)}
function paintGrass(c,w){c.fillStyle='#4f9d3c';c.fillRect(0,99,w,TOP-97);const gr=c.createLinearGradient(0,BOT,0,VB);gr.addColorStop(0,'#5ab044');gr.addColorStop(1,'#2f7a2c');c.fillStyle=gr;c.fillRect(0,BOT-1,w,VB-BOT+2)}
function buildLayers(){
 /* sky and grass fill most of the screen, so they are painted once for this screen size and copied each frame */
 const key=cv.width+'x'+cv.height;if(key!==LK){LK=key;
  L_SKY=document.createElement('canvas');L_SKY.width=cv.width;L_SKY.height=Math.ceil((TOP+YO+2)*S);let x=L_SKY.getContext('2d');x.setTransform(S,0,0,S,0,YO*S);paintSky(x,VW+1);
  L_GRASS=document.createElement('canvas');L_GRASS.width=cv.width;L_GRASS.height=Math.ceil((VB-98)*S);x=L_GRASS.getContext('2d');x.setTransform(S,0,0,S,0,-98*S);paintGrass(x,VW+1)}
 const sc=Math.max(1.5,Math.min(6,S));if(Math.abs(sc-LS)<.01)return;LS=sc;const TAU=Math.PI*2/512;
 const haze=(c,y0,y1,a)=>{c.globalCompositeOperation='source-atop';const gr=c.createLinearGradient(0,y0,0,y1);gr.addColorStop(0,'rgba(255,238,205,0)');gr.addColorStop(1,'rgba(255,238,205,'+a+')');c.fillStyle=gr;c.fillRect(0,y0,512,y1-y0);c.globalCompositeOperation='source-over'};
 const ridge=(x,a,b,d,e)=>Math.sin(x*TAU*3+a)*13+Math.sin(x*TAU*7+b)*7+Math.sin(x*TAU*13+d)*3.5+Math.sin(x*TAU*29+e)*1.5;
 L_MOUNT=layer(512,72,sc,c=>{let gr=c.createLinearGradient(0,0,0,72);gr.addColorStop(0,'#9db4e6');gr.addColorStop(1,'#cbdaf3');c.fillStyle=gr;c.beginPath();c.moveTo(0,72);for(let x=0;x<=512;x+=2)c.lineTo(x,27-ridge(x,1,2,3,4));c.lineTo(512,72);c.fill();
  gr=c.createLinearGradient(0,20,0,72);gr.addColorStop(0,'#7b95d2');gr.addColorStop(1,'#b6c8ec');c.fillStyle=gr;c.beginPath();c.moveTo(0,72);for(let x=0;x<=512;x+=2)c.lineTo(x,43-ridge(x,4,1,5,2)*.8);c.lineTo(512,72);c.fill();haze(c,34,72,.38)});
 L_HILL=layer(512,52,sc,c=>{const rnd=seeded(7),hy=x=>24-Math.sin(x*TAU*2+1)*7-Math.sin(x*TAU*5+2)*3.5;
  const gr=c.createLinearGradient(0,10,0,52);gr.addColorStop(0,'#5fae5c');gr.addColorStop(1,'#418f48');c.fillStyle=gr;c.beginPath();c.moveTo(0,52);for(let x=0;x<=512;x+=2)c.lineTo(x,hy(x));c.lineTo(512,52);c.fill();
  for(let i=0;i<48;i++){const x=rnd()*512,hgt=7+rnd()*8,dark=rnd()<.5,y=hy(x)+3;for(const dx of[0,-512,512]){const X=x+dx;c.fillStyle='#4a3524';c.fillRect(X-.6,y-3,1.2,4);c.fillStyle=dark?'#2c6b36':'#38813f';
    c.beginPath();c.moveTo(X-hgt*.36,y-2);c.lineTo(X,y-hgt-2);c.lineTo(X+hgt*.36,y-2);c.fill();c.beginPath();c.moveTo(X-hgt*.28,y-2-hgt*.4);c.lineTo(X,y-hgt*1.25-2);c.lineTo(X+hgt*.28,y-2-hgt*.4);c.fill()}}haze(c,4,52,.3)});
 L_STAND=layer(512,56,sc,c=>{const rnd=seeded(21),tops=['#ff5a4f','#4db5ff','#ffd84a','#ffffff','#63d471','#c08bff','#ff9d3c','#ff7ac0','#f2e1c8','#8ad5ff'],skin=['#f1d2b0','#d9a877','#9b6a45','#6e4a30'];
  for(let s=0;s<2;s++){const x0=s*256+8,w=240;c.fillStyle='#232a44';c.fillRect(x0,10,w,40);
   for(let r=0;r<6;r++){const y=14+r*6;c.fillStyle=r&1?'#2b3353':'#27304d';c.fillRect(x0,y,w,6);
    for(let x=x0+2;x<x0+w-1;x+=2.5){if(rnd()<.07)continue;c.fillStyle=tops[(rnd()*tops.length)|0];c.beginPath();c.arc(x+rnd()*.6,y+3.7,1.05,0,7);c.fill();c.fillStyle=skin[(rnd()*4)|0];c.beginPath();c.arc(x+.2,y+1.9,.75,0,7);c.fill()}}
   const gr=c.createLinearGradient(0,2,0,12);gr.addColorStop(0,'#5d6989');gr.addColorStop(1,'#353d5a');c.fillStyle=gr;c.beginPath();c.moveTo(x0-4,12);c.lineTo(x0+4,3);c.lineTo(x0+w-4,3);c.lineTo(x0+w+4,12);c.closePath();c.fill();
   c.fillStyle='rgba(0,0,0,.28)';c.fillRect(x0,12,w,3);c.fillStyle='#39425f';for(let px=x0;px<=x0+w;px+=60)c.fillRect(px-1,10,2,40);
   c.fillStyle='#e9edf5';c.fillRect(x0-2,50,w+4,2.2);c.fillStyle='#ff3b30';c.fillRect(x0-2,52.2,w+4,1.4)}
  for(const mx of[0,256,512]){c.fillStyle='#4a536f';c.fillRect(mx-.9,0,1.8,56);c.fillStyle='#dfe6f5';rr(c,mx-6,0,12,5,1);c.fill();c.fillStyle='#fffbe0';for(let i=0;i<4;i++){c.beginPath();c.arc(mx-4.5+i*3,2.5,1,0,7);c.fill()}}});
 L_BOARD=layer(480,16,sc,c=>{const words=['MUD KINGS','ZAP PLUGS','GRIT TIRE CO','REDLINE OIL','TWELVE GATES','HOT LAP FUEL'],cols=[['#ffffff','#ff3b30'],['#1f6dff','#ffffff'],['#ffc53d','#241300'],['#12162a','#ffc53d'],['#ff3b30','#ffffff'],['#1fa84a','#ffffff']];
  words.forEach((w,i)=>{const x=i*80;c.fillStyle='#1a1f33';c.fillRect(x+4,12,2,4);c.fillRect(x+74,12,2,4);c.fillStyle=cols[i][0];rr(c,x+1,1,78,12,1.5);c.fill();c.fillStyle='rgba(0,0,0,.13)';c.fillRect(x+1,9.5,78,3.5);
   c.fillStyle=cols[i][1];c.font='italic 900 7.4px '+UI;c.textAlign='center';c.textBaseline='middle';c.fillText(w,x+40,7.3,72)})});
 L_TIRE=layer(60,8,sc,c=>{for(let i=0;i<10;i++){const x=i*6+3,wh=i%5===0;c.fillStyle='rgba(0,0,0,.22)';c.beginPath();c.ellipse(x,7,3.2,.9,0,0,7);c.fill();c.fillStyle=wh?'#e9edf5':'#1c1f27';rr(c,x-2.9,1,5.8,5.6,1.6);c.fill();c.fillStyle=wh?'#b9c0cf':'#343946';c.fillRect(x-2.9,2.4,5.8,.7);c.fillRect(x-2.9,4.4,5.8,.7);c.fillStyle='rgba(255,255,255,.18)';c.fillRect(x-2,1.3,4,.6)}});
 NOISE=layer(128,128,2,c=>{const rnd=seeded(99);for(let i=0;i<900;i++){c.fillStyle=rnd()<.5?'rgba(70,35,10,.35)':'rgba(255,225,180,.28)';c.beginPath();c.arc(rnd()*128,rnd()*128,.3+rnd()*.7,0,7);c.fill()}
  for(let i=0;i<40;i++){c.fillStyle='rgba(60,30,8,.5)';c.beginPath();c.ellipse(rnd()*128,rnd()*128,1.2+rnd(),.7+rnd()*.5,rnd()*3,0,7);c.fill()}});NPAT=null;
 BALE=layer(14,12,sc,c=>{c.fillStyle='rgba(0,0,0,.25)';c.beginPath();c.ellipse(7,11,6.5,1.2,0,0,7);c.fill();const gr=c.createLinearGradient(0,1,0,11);gr.addColorStop(0,'#ffe27a');gr.addColorStop(1,'#d9a52e');c.fillStyle=gr;rr(c,1,1,12,10,2);c.fill();
  c.strokeStyle='rgba(150,100,20,.55)';c.lineWidth=.35;const rnd=seeded(5);for(let i=0;i<26;i++){const x=1.5+rnd()*9,y=1.8+rnd()*8.5;c.beginPath();c.moveTo(x,y);c.lineTo(x+1.2+rnd()*1.6,y+(rnd()-.5));c.stroke()}
  c.strokeStyle='#8a5a12';c.lineWidth=.7;c.beginPath();c.moveTo(4.5,1);c.lineTo(4.5,11);c.moveTo(9.5,1);c.lineTo(9.5,11);c.stroke();c.strokeStyle='rgba(255,255,255,.5)';c.lineWidth=.5;c.beginPath();c.moveTo(2.6,1.7);c.lineTo(11.4,1.7);c.stroke()})}
/* helmet, facing right (dir 1) or left (dir -1) */
function helmet(c,col,x,y,dir){c.save();c.translate(x,y);c.scale(dir,1);
 c.fillStyle=col.h;c.beginPath();c.arc(0,0,2.9,0,7);c.fill();c.strokeStyle='rgba(0,0,0,.45)';c.lineWidth=.35;c.stroke();
 c.fillStyle=col.h;c.beginPath();c.moveTo(.4,.9);c.lineTo(3.5,1.1);c.lineTo(2.3,2.9);c.lineTo(-.2,2.7);c.closePath();c.fill();c.stroke();
 c.fillStyle='#12141a';c.beginPath();c.moveTo(.5,-1.6);c.lineTo(3.1,-1.1);c.lineTo(3,1);c.lineTo(.7,1);c.closePath();c.fill();
 c.fillStyle='rgba(120,210,255,.8)';c.beginPath();c.moveTo(1.4,-1.1);c.lineTo(2.8,-.8);c.lineTo(2.7,.2);c.lineTo(1.5,.2);c.closePath();c.fill();
 c.fillStyle=col.c2;c.beginPath();c.moveTo(.2,-2.8);c.lineTo(4.5,-2.3);c.lineTo(2.6,-1.4);c.closePath();c.fill();
 c.fillStyle='rgba(255,255,255,.4)';c.beginPath();c.arc(-.9,-1.1,1.1,0,7);c.fill();c.restore()}
/* a bike and its rider. Origin: the ground, midway between the wheels. lean runs from -1 (back) to 1 (forward); stand lifts the rider off the seat. */
function drawBike(c,col,lean,stand,spin,turbo,rider){
 const R0=4.7,RX=-8.5,FX=8.5,AY=-R0;c.lineCap='round';c.lineJoin='round';
 if(turbo){const f=5+3*Math.sin(clock*71)+2*Math.sin(clock*113);c.fillStyle='rgba(255,150,20,.9)';c.beginPath();c.moveTo(-9,-11);c.lineTo(-10-f*1.5,-9.8);c.lineTo(-9,-8.6);c.fill();c.fillStyle='rgba(255,240,160,.95)';c.beginPath();c.moveTo(-9,-10.5);c.lineTo(-10-f*.8,-9.8);c.lineTo(-9,-9.1);c.fill()}
 for(const wx of[RX,FX]){c.beginPath();c.arc(wx,AY,R0-.95,0,7);c.lineWidth=1.9;c.strokeStyle='#15171c';c.stroke();
  c.beginPath();c.arc(wx,AY,R0-2.1,0,7);c.lineWidth=.5;c.strokeStyle='#c9ced8';c.stroke();
  c.lineWidth=.32;c.strokeStyle='#aeb4c0';c.beginPath();for(let k=0;k<4;k++){const a=spin+k*Math.PI/4,dx=Math.cos(a)*(R0-2.1),dy=Math.sin(a)*(R0-2.1);c.moveTo(wx+dx,AY+dy);c.lineTo(wx-dx,AY-dy)}c.stroke();
  c.beginPath();c.arc(wx,AY,.85,0,7);c.fillStyle='#e8ebf0';c.fill()}
 c.strokeStyle='#8a909c';c.lineWidth=1.1;c.beginPath();c.moveTo(RX,AY);c.lineTo(-1.5,-7.2);c.stroke();
 c.strokeStyle='#d5d9e0';c.lineWidth=1.25;c.beginPath();c.moveTo(FX,AY);c.lineTo(5.2,-14.2);c.stroke();
 c.strokeStyle='#b9bec8';c.lineWidth=1.35;c.beginPath();c.moveTo(1.5,-7);c.quadraticCurveTo(-3,-6,-9.4,-9.8);c.stroke();
 c.fillStyle='#3a3f4b';rr(c,-2.2,-9.6,5.6,4.6,1);c.fill();c.fillStyle='#5b6170';rr(c,-1.2,-8.8,2.6,2.6,.6);c.fill();
 c.strokeStyle=col.c2;c.lineWidth=1.2;c.beginPath();c.moveTo(-1.5,-7.2);c.lineTo(-5,-11.6);c.moveTo(3.2,-6.4);c.lineTo(5,-12.5);c.stroke();
 c.fillStyle=col.c;c.beginPath();c.moveTo(-13.4,-12.6);c.quadraticCurveTo(-8,-13.6,-3,-12);c.lineTo(-3.5,-10);c.quadraticCurveTo(-8,-10.9,-13.2,-11.5);c.closePath();c.fill();
 c.fillStyle='#1b1e26';c.beginPath();c.moveTo(-8,-12.7);c.quadraticCurveTo(-3,-13.7,1.2,-13);c.lineTo(1,-11.6);c.lineTo(-7.6,-11.4);c.closePath();c.fill();
 c.fillStyle=col.c;c.beginPath();c.moveTo(.4,-13.6);c.quadraticCurveTo(3.4,-15.5,5.6,-13.6);c.lineTo(6.3,-10.4);c.lineTo(2.4,-8.1);c.lineTo(-.5,-10);c.closePath();c.fill();
 c.fillStyle='rgba(255,255,255,.38)';c.beginPath();c.moveTo(1.2,-13.4);c.quadraticCurveTo(3.2,-14.7,4.8,-13.4);c.lineTo(4.4,-12.5);c.lineTo(1.6,-12.5);c.closePath();c.fill();
 c.fillStyle=col.c;c.beginPath();c.moveTo(4.6,-10.7);c.quadraticCurveTo(9,-12.2,13.2,-9.4);c.lineTo(12.8,-8.6);c.quadraticCurveTo(9,-10.5,5.2,-9.4);c.closePath();c.fill();
 c.fillStyle='#f4f6fb';rr(c,5.1,-15.8,2.3,3.1,.5);c.fill();
 c.strokeStyle='#22252d';c.lineWidth=.9;c.beginPath();c.moveTo(5.2,-14.2);c.lineTo(4.2,-16);c.stroke();
 if(rider===false)return;
 const hipX=-3.2+lean*1.2,hipY=-13.4-stand*2.2,shX=.6+lean*2.6,shY=-19.6-stand*2.6+Math.abs(lean)*.6,handX=4.2,handY=-16,footX=-.6,footY=-7.2,
  kneeX=2.6+lean*.6,kneeY=-11.6-stand*1.2,elX=(shX+handX)/2-.7,elY=(shY+handY)/2+1.5;
 c.strokeStyle=col.p;c.lineWidth=2.5;c.beginPath();c.moveTo(hipX,hipY);c.lineTo(kneeX,kneeY);c.lineTo(footX,footY);c.stroke();
 c.strokeStyle='#0f1116';c.lineWidth=2.2;c.beginPath();c.moveTo(footX-.1,footY-1.7);c.lineTo(footX,footY);c.lineTo(footX+1.9,footY+.2);c.stroke();
 c.strokeStyle=col.j;c.lineWidth=3.5;c.beginPath();c.moveTo(hipX,hipY);c.lineTo(shX,shY);c.stroke();
 c.strokeStyle=col.c;c.lineWidth=1.1;c.beginPath();c.moveTo(hipX+.4,hipY-1.3);c.lineTo(shX+.3,shY+1.2);c.stroke();
 c.strokeStyle=col.j;c.lineWidth=1.95;c.beginPath();c.moveTo(shX,shY+.4);c.lineTo(elX,elY);c.lineTo(handX,handY);c.stroke();
 c.fillStyle='#15171c';c.beginPath();c.arc(handX,handY,.95,0,7);c.fill();
 helmet(c,col,shX+1.3+lean*.8,shY-3.1,1)}
function drawRunner(c,col,ph){const s=Math.sin(ph),k=Math.cos(ph);c.lineCap='round';c.lineJoin='round';
 c.strokeStyle=col.p;c.lineWidth=2.3;c.beginPath();c.moveTo(0,-8);c.lineTo(-3*s,-4.2);c.lineTo(-3.4*s+1.6,-Math.max(0,-k)*1.6);c.moveTo(0,-8);c.lineTo(3*s,-4.2);c.lineTo(3.4*s+1.6,-Math.max(0,k)*1.6);c.stroke();
 c.strokeStyle=col.j;c.lineWidth=3.3;c.beginPath();c.moveTo(0,-8.4);c.lineTo(-1,-14);c.stroke();
 c.lineWidth=1.85;c.beginPath();c.moveTo(-1,-13.6);c.lineTo(-1+3.2*k,-10.4);c.moveTo(-1,-13.6);c.lineTo(-1-3.2*k,-10.6);c.stroke();helmet(c,col,-1.7,-17.3,-1)}
function drawTumble(c,col){c.lineCap='round';c.strokeStyle=col.p;c.lineWidth=2.3;c.beginPath();c.moveTo(0,2);c.lineTo(-3.5,6);c.moveTo(0,2);c.lineTo(3.6,5.2);c.stroke();
 c.strokeStyle=col.j;c.lineWidth=3.3;c.beginPath();c.moveTo(0,2);c.lineTo(0,-3.4);c.stroke();c.lineWidth=1.85;c.beginPath();c.moveTo(0,-3);c.lineTo(-4.4,-5);c.moveTo(0,-3);c.lineTo(4.4,-4.4);c.stroke();helmet(c,col,0,-6.6,1)}

/* ---------- state ---------- */
const IN={u:0,d:0,l:0,r:0,gas:0,turbo:0,gp:0,tp:0};
let R=null,T=MK.TRACKS[0],cur={id:0,custom:false},paused=false,acc=0,last=0,shown=false,parts=[],msg=null,frame=0,warn=0,shake=0,screenOn='menu',clock=0;
const say=(s,c,d)=>{msg={s,c:c||'#fff',t:d||1.2,d:d||1.2}};
function puff(x,y,n,c,sp){for(let i=0;i<n;i++)parts.push({x,y,vx:-(20+Math.random()*50)*(sp||1),vy:-(10+Math.random()*45)*(sp||1),t:.3+Math.random()*.35,c,r:1.3+Math.random()*1.2})}

/* ---------- drawing ---------- */
const hx=new Float32Array(400),hh=new Float32Array(400);let hn=0;
function sample(T,cam){hn=0;for(let x=-4;x<=VW+4&&hn<399;x+=2){hx[hn]=x;hh[hn]=MK.hAt(T,cam+x);hn++}}
function hS(x){const q=(x+4)/2,i=Math.max(0,Math.min(hn-2,Math.floor(q))),f=Math.max(0,Math.min(1,q-i));return hh[i]*(1-f)+hh[i+1]*f}
function edge(c,off){for(let i=0;i<hn;i++)c.lineTo(hx[i],off-hh[i])}
function edgeB(c,off){for(let i=hn-1;i>=0;i--)c.lineTo(hx[i],off-hh[i])}
/* scenery layers are copied pixel for pixel when they match the screen's scale, which is the cheap way to draw them */
function tile(c,img,off,y,w,h){const ex=Math.abs(img.width/w-S)<.02,pw=ex?img.width/S:w,ph=ex?img.height/S:h;for(let x=-(((off%pw)+pw)%pw);x<VW;x+=pw)c.drawImage(img,ex?Math.round(x*S)/S:x,ex?Math.round(y*S)/S:y,ex?pw:pw+.4,ph)}
function lanePoly(c,a,b,l,pad){a=Math.max(-4,a);b=Math.min(VW+4,b);if(b-a<.5)return false;const y0=TOP+l*LH+pad,y1=TOP+(l+1)*LH-pad;c.beginPath();
 for(let x=a;;x+=2){const xx=Math.min(x,b);c.lineTo(xx,y0-hS(xx));if(xx>=b)break}
 for(let x=b;;x-=2){const xx=Math.max(x,a);c.lineTo(xx,y1-hS(xx));if(xx<=a)break}
 c.closePath();return true}
function big(c,s,x,y,sz,col){c.font='italic 900 '+sz+'px '+UI;c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=sz*.24;c.strokeStyle='rgba(8,12,28,.92)';c.strokeText(s,x,y);c.fillStyle=col;c.fillText(s,x,y)}
function label(c,s,x,y,sz,col,al,w){c.font='italic '+(w||800)+' '+sz+'px '+UI;c.textAlign=al||'left';c.textBaseline='alphabetic';c.fillStyle=col;c.fillText(s,x,y)}
function digits(c,s,x,y,sz,col){c.font='italic 900 '+sz+'px '+UI;c.textAlign='center';c.textBaseline='alphabetic';c.fillStyle=col;for(const ch of s){const w=ch===':'||ch==='.'?sz*.34:sz*.62;c.fillText(ch,x+w/2,y);x+=w}}

function drawScene(c,T,cam,R,plain){
 const L=T.L;let gr;
 /* sky, sun, clouds */
 if(plain)paintSky(c,VW);else c.drawImage(L_SKY,0,-YO,L_SKY.width/S,L_SKY.height/S);
 c.fillStyle='rgba(255,255,255,.86)';for(let i=0;i<6;i++){const h2=hash(i*131+7),span=VW+240,x=(((i*span/6-cam*.03-clock*1.5)%span)+span)%span-120,y=9+(h2%24)-(i&1?YO*.8:0),w=26+(h2>>>5)%22;
  c.beginPath();c.ellipse(x,y,w*.5,3.6,0,0,7);c.fill();c.beginPath();c.ellipse(x-w*.18,y-2.6,w*.22,4,0,0,7);c.fill();c.beginPath();c.ellipse(x+w*.14,y-3.6,w*.26,5,0,0,7);c.fill()}
 /* far to near: mountains, wooded hills, haze, grandstands, trackside boards */
 tile(c,L_MOUNT,cam*.05,22,512,72);tile(c,L_HILL,cam*.14,52,512,52);
 tile(c,L_STAND,cam*.42,29,512,56);
 c.fillStyle='#fff';for(let i=0;i<3;i++){const h2=hash(frame*7+i*13);if(h2&3)continue;c.globalAlpha=.9;c.beginPath();c.arc((h2>>>4)%Math.ceil(VW),45+((h2>>>14)%32),.9,0,7);c.fill()}c.globalAlpha=1;
 tile(c,L_BOARD,cam,84,480,16);
 /* grass behind and in front of the track */
 if(plain)paintGrass(c,VW);else c.drawImage(L_GRASS,0,98,L_GRASS.width/S,L_GRASS.height/S);
 c.fillStyle='rgba(255,255,255,.055)';for(let k=Math.floor(cam/48)-1;k<=Math.floor((cam+VW)/48)+1;k++)if(k&1){const x=k*48-cam;c.beginPath();c.moveTo(x,BOT);c.lineTo(x+48,BOT);c.lineTo(x+48-(VB-BOT)*.35,VB+1);c.lineTo(x-(VB-BOT)*.35,VB+1);c.fill()}
 for(let k=Math.floor(cam/40)-1;k<=Math.floor((cam+VW)/40)+1;k++){const h1=hash(k*7919+11),x=k*40+(h1&31)-cam,y=BOT+14+((h1>>>5)%Math.max(8,VB-BOT-22));
  c.strokeStyle='#2c6e2a';c.lineWidth=.7;c.beginPath();c.moveTo(x,y);c.lineTo(x-1.2,y-3);c.moveTo(x,y);c.lineTo(x+.3,y-3.6);c.moveTo(x,y);c.lineTo(x+1.6,y-2.8);c.stroke();
  if(((h1>>>12)&7)===0){const cx=x+14,cy=BOT+15;c.fillStyle='rgba(0,0,0,.2)';c.beginPath();c.ellipse(cx,cy,3,.9,0,0,7);c.fill();c.fillStyle='#ff7a1a';c.beginPath();c.moveTo(cx-2.2,cy);c.lineTo(cx,cy-5.5);c.lineTo(cx+2.2,cy);c.fill();c.fillStyle='#fff';c.fillRect(cx-1.1,cy-3.2,2.2,.9)}}
 sample(T,cam);
 /* the gate at the line, with its start lights */
 const k0=Math.floor((cam-MK.LINE)/L);
 for(let k=k0;k<=k0+1;k++){const x=MK.LINE+k*L-cam;if(k<0||x<-50||x>VW+50)continue;const hy=TOP-hS(x),fin=R&&k===R.laps,lab=fin?'FINISH':k===0?'START':'LAP '+(k+1);
  c.fillStyle='#39425f';c.fillRect(x-25,hy-44,1.8,46);c.fillRect(x+29,hy-44,1.8,46);c.fillStyle='#12162a';c.fillRect(x-28,hy-55,62,15);
  for(let i=0;i<31;i++){c.fillStyle=i&1?'#f4f6fb':'#12162a';c.fillRect(x-28+i*2,hy-55,2,2);c.fillStyle=i&1?'#12162a':'#f4f6fb';c.fillRect(x-28+i*2,hy-42,2,2)}
  c.fillStyle=fin?'#ffc53d':'#fff';c.font='italic 900 8px '+UI;c.textAlign='center';c.textBaseline='middle';c.fillText(lab,x+3,hy-47.2);
  if(R&&R===RACE()&&k===0&&(R.phase==='count'||R.t<1.3)){const n=R.phase==='count'?Math.ceil(R.ct):0;for(let i=0;i<3;i++){const on=n>0&&n<=3&&i<4-n;c.fillStyle=n===0?'#35e06a':on?'#ff3b30':'#3a3f52';c.beginPath();c.arc(x-9+i*12,hy-32.5,3.3,0,7);c.fill();c.strokeStyle='#12162a';c.lineWidth=.9;c.stroke()}}}
 /* the track: the face of any raised ground first, then the surface */
 gr=c.createLinearGradient(0,BOT-44,0,BOT);gr.addColorStop(0,'#8a5126');gr.addColorStop(1,'#43240f');c.fillStyle=gr;c.beginPath();c.moveTo(hx[0],BOT);edge(c,BOT);c.lineTo(hx[hn-1],BOT);c.closePath();c.fill();
 c.beginPath();c.moveTo(hx[0],TOP-hh[0]);edge(c,TOP);edgeB(c,BOT);c.closePath();gr=c.createLinearGradient(0,TOP-40,0,BOT);gr.addColorStop(0,'#b6763c');gr.addColorStop(.5,'#cd9052');gr.addColorStop(1,'#dba266');c.fillStyle=gr;c.fill();
 if(!NPAT)NPAT=c.createPattern(NOISE,'repeat');try{NPAT.setTransform(new DOMMatrix([.5,0,0,.5,-(((cam%128)+128)%128),TOP-52]));c.globalAlpha=.55;c.fillStyle=NPAT;c.fill();c.globalAlpha=1}catch(e){}
 c.fillStyle='#ffe2aa';for(let i=0;i<hn-1;i++){const s=(hh[i+1]-hh[i])/2;if(s>.06){c.globalAlpha=Math.min(.4,s*.5);c.beginPath();c.moveTo(hx[i],TOP-hh[i]);c.lineTo(hx[i+1]+.25,TOP-hh[i+1]);c.lineTo(hx[i+1]+.25,BOT-hh[i+1]);c.lineTo(hx[i],BOT-hh[i]);c.fill()}}
 c.fillStyle='#2a0f00';for(let i=0;i<hn-1;i++){const s=(hh[i+1]-hh[i])/2;if(s<-.06){c.globalAlpha=Math.min(.45,-s*.5);c.beginPath();c.moveTo(hx[i],TOP-hh[i]);c.lineTo(hx[i+1]+.25,TOP-hh[i+1]);c.lineTo(hx[i+1]+.25,BOT-hh[i+1]);c.lineTo(hx[i],BOT-hh[i]);c.fill()}}
 c.globalAlpha=1;c.strokeStyle='rgba(95,52,20,.17)';c.lineWidth=2.4;for(let l=0;l<4;l++){c.beginPath();c.moveTo(hx[0],LY(l)-hh[0]);edge(c,LY(l));c.stroke()}
 c.strokeStyle='rgba(255,246,225,.62)';c.lineWidth=.75;c.setLineDash([6,5]);c.lineDashOffset=cam%11;for(let i=1;i<4;i++){c.beginPath();c.moveTo(hx[0],TOP+i*LH-hh[0]);edge(c,TOP+i*LH);c.stroke()}c.setLineDash([]);
 c.strokeStyle='#4c9a38';c.lineWidth=1.6;c.beginPath();c.moveTo(hx[0],TOP-.5-hh[0]);edge(c,TOP-.5);c.stroke();
 c.strokeStyle='#f2cb95';c.lineWidth=.9;c.beginPath();c.moveTo(hx[0],BOT-.4-hh[0]);edge(c,BOT-.4);c.stroke();
 tile(c,L_TIRE,cam,BOT+1.5,60,8);
 for(let k=k0;k<=k0+1;k++){const x=MK.LINE+k*L-cam;if(k<0||x<-8||x>VW+8)continue;for(let q=0;q<3;q++){const X=x+q*2,y0=TOP-hS(X+1);for(let r=0;r<(BOT-TOP)/2;r++){c.fillStyle=(r+q)&1?'#12162a':'#f6f8fc';c.fillRect(X,y0+r*2,2.05,2.05)}}}
 /* mud, cool strips, hay bales */
 const bales=[];
 for(let k=Math.floor(cam/L);k<=Math.floor((cam+VW)/L);k++)for(const it of T.items){const a=it.x0+k*L-cam,b=it.x1+k*L-cam;if(b<-4||a>VW+4)continue;
  for(let l=0;l<4;l++)if(it.mask>>l&1){
   if(it.t==='bale'){bales.push([a,l]);continue}
   if(!lanePoly(c,a,b,l,1.6))continue;
   if(it.t==='mud'){c.fillStyle='#3a2112';c.fill();c.strokeStyle='rgba(20,8,0,.6)';c.lineWidth=.8;c.stroke();c.save();c.clip();
    c.fillStyle='rgba(140,95,55,.5)';for(let i=0;i<7;i++){const h2=hash((it.x0+k*L)*13+l*7+i),px=a+4+(h2%40),py=TOP+l*LH+4+((h2>>>6)%9)-hS(px);c.beginPath();c.ellipse(px,py,2.5+((h2>>>10)&3),.9,0,0,7);c.fill()}
    c.fillStyle='rgba(255,255,255,.14)';c.beginPath();c.ellipse(a+14,TOP+l*LH+5-hS(a+14),9,1.3,0,0,7);c.fill();c.restore()}
   else{gr=c.createLinearGradient(a,0,b,0);gr.addColorStop(0,'rgba(50,180,255,.8)');gr.addColorStop(1,'rgba(120,232,255,.8)');c.fillStyle=gr;c.fill();c.save();c.clip();
    c.strokeStyle='rgba(255,255,255,.92)';c.lineWidth=1.5;c.lineJoin='miter';const ph=(clock*26)%9,cy=TOP+l*LH+LH/2;for(let x=a-9+ph;x<b+4;x+=9){const hy2=hS(x+2);c.beginPath();c.moveTo(x,cy-4.5-hy2);c.lineTo(x+4,cy-hy2);c.lineTo(x,cy+4.5-hy2);c.stroke()}c.restore();
    lanePoly(c,a,b,l,1.6);c.strokeStyle='rgba(215,246,255,.95)';c.lineWidth=.7;c.stroke()}}}
 for(const [x,l] of bales)c.drawImage(BALE,x-1,LY(l)-hS(x+6)-10.2,14,12);
 if(R){
  /* riders, far lane first */
  const all=[R.p].concat(R.riv).sort((a,b)=>a.lane-b.lane),live=R===RACE();
  for(const b of all){const sx=b.x-cam;if(b.gone||sx<-50||sx>VW+50)continue;
   const gh=MK.hAt(T,b.x),gy=LY(b.lane)-gh,y=LY(b.lane)-b.z,col=COLS[b.col||0],up=Math.max(0,b.z-gh),me=live&&b===R.p&&!b.ai;
   c.fillStyle='rgba(30,12,0,'+(.34/(1+up*.05)).toFixed(3)+')';c.beginPath();c.ellipse(sx,gy+.6,11/(1+up*.02),2.1/(1+up*.03),-MK.lay(T,b.x)*.9,0,7);c.fill();
   if(b.st==='crash'){const e=b.t0-b.t,run=Math.max(0,Math.min(1,b.t/Math.max(.1,b.t0-.55)));
    c.save();c.translate(sx,gy-1.5);c.rotate(1.25);drawBike(c,col,0,0,0,0,false);c.restore();
    if(e<.55){const q=e/.55;c.save();c.translate(sx+10+q*42,gy-9-Math.sin(q*Math.PI)*26);c.rotate(q*9);drawTumble(c,col);c.restore()}
    else{c.save();c.translate(sx+52*run,gy);drawRunner(c,col,clock*18);c.restore()}
    continue}
   const tl=b.st==='hot'?-.25:b.air?(me?(IN.l?-1:IN.r?1:0):Math.max(-1,Math.min(1,-b.a*1.3))):(b.w>.02?-b.w/.78:(me&&IN.r?.7:0));
   b._l=(b._l||0)+(tl-(b._l||0))*.25;b._s=(b._s||0)+((b.air?1:0)-(b._s||0))*.2;
   const turbo=b.st==='ride'&&!b.air&&(me?IN.turbo:b.v>MK.VA+25);
   c.save();if(live&&b===R.p&&b.inv>0&&(frame&4))c.globalAlpha=.45;
   if(!b.air&&b.w>.02){c.translate(sx-8.5,y);c.rotate(-b.a);c.translate(8.5,0)}else{c.translate(sx,y);c.rotate(-b.a)}
   drawBike(c,col,b._l,b._s,b.x/4.7,turbo,true);c.restore();
   if(b.tag){c.font='italic 800 5.6px '+UI;c.textAlign='center';c.textBaseline='alphabetic';c.lineWidth=1.6;c.lineJoin='round';c.strokeStyle='rgba(8,12,28,.85)';c.strokeText(b.tag,sx,y-28);c.fillStyle='#fff';c.fillText(b.tag,sx,y-28)}
   if(b.st==='hot'&&(frame&8))big(c,'!',sx,y-(b.tag?38:31),9,'#ffc53d')}
  if(live){for(const p of parts){const t0=p.t0||(p.t0=p.t),a=Math.max(0,p.t/t0);c.globalAlpha=a*(p.al||.55);c.fillStyle=p.c;c.beginPath();c.arc(p.x-cam,p.y,(p.r||1.5)*(1.9-a),0,7);c.fill()}c.globalAlpha=1}}
 /* feather flags on the near grass, then bushes close to the camera that slide past faster than the track */
 for(let k=Math.floor(cam/170)-1;k<=Math.floor((cam+VW)/170)+1;k++){const h1=hash(k*4409+17);if((h1&3)===3)continue;const x=k*170+(h1>>>2)%90-cam,y=BOT+22+((h1>>>9)%8),sway=Math.sin(clock*2.6+k)*1.2,fc=['#ff3b30','#1f6dff','#ffc53d','#1fa84a'][(h1>>>13)&3];
  c.fillStyle='rgba(0,0,0,.2)';c.beginPath();c.ellipse(x+1,y,3.5,.9,0,0,7);c.fill();c.strokeStyle='#d5d9e0';c.lineWidth=.6;c.beginPath();c.moveTo(x,y);c.lineTo(x,y-15);c.stroke();
  c.fillStyle=fc;c.beginPath();c.moveTo(x,y-3);c.lineTo(x,y-17);c.quadraticCurveTo(x+3+sway,y-18,x+5+sway,y-14);c.quadraticCurveTo(x+6+sway*.6,y-8,x,y-3);c.fill();c.fillStyle='rgba(255,255,255,.75)';c.fillRect(x+.8,y-13,2.4+sway*.3,1);c.fillRect(x+.8,y-11,1.8+sway*.2,.8)}
 for(let k=Math.floor(cam*1.5/90)-1;k<=Math.floor((cam*1.5+VW)/90)+1;k++){const h1=hash(k*31337+5);if((h1&3)===0)continue;const x=k*90+(h1>>>3)%50-cam*1.5,w=18+((h1>>>9)%20),y=VB-1;
  c.fillStyle='#1c5422';c.beginPath();c.ellipse(x,y,w,9+((h1>>>14)&3),0,0,7);c.fill();c.beginPath();c.ellipse(x+w*.6,y+1,w*.6,7.5,0,0,7);c.fill();c.fillStyle='#27682b';c.beginPath();c.ellipse(x-2,y+1.5,w*.7,6,0,0,7);c.fill()}}

/* speed lines, darkened corners, and a red warning glow when the engine is about to cook */
function fx(c){const p=R.p;
 if(p.v>180&&p.st==='ride'){c.strokeStyle='#fff';c.lineWidth=.6;c.globalAlpha=Math.min(.3,(p.v-180)/55*.3);c.beginPath();for(let i=0;i<12;i++){const h1=hash(i*977+3),y=i<6?8+(h1%(88+YO)):YO+BOT+10+(h1%Math.max(10,VB-BOT-14)),len=24+(h1>>>7)%50,span=VW+160,x=((((h1>>>3)%span)-clock*(700+(h1>>>11)%500))%span+span)%span-80;c.moveTo(x,y);c.lineTo(x+len,y)}c.stroke();c.globalAlpha=1}
 const hot=(p.temp>.84&&p.st==='ride')||p.st==='hot';if(hot!==hotOn){hotOn=hot;$('stage').classList.toggle('hot',hot)}}
let hotOn=false;

function drawHud(c){const p=R.p,laps=R.laps,cx=VW/2;
 const box=(x,y,w,h)=>{rr(c,x,y,w,h,4);c.fillStyle='rgba(8,12,28,.6)';c.fill();c.strokeStyle='rgba(255,255,255,.17)';c.lineWidth=.5;c.stroke()};
 box(5,5,70,27);label(c,'TIME',10,13.4,5,'#9fd0ff');label(c,'LAP '+Math.min(laps,Math.max(1,p.lap+1))+'/'+laps,70,13.4,5,'#ffc53d','right');digits(c,fmt(R.phase==='done'?R.time:R.t),10,27.4,13,'#fff');
 box(cx-47,5,94,17);label(c,'HEAT',cx-42,16.2,5,'#9fd0ff');
 const bx=cx-24,bw=66,hot=p.st==='hot';rr(c,bx,10.2,bw,6.6,3.3);c.fillStyle='rgba(255,255,255,.14)';c.fill();
 c.save();rr(c,bx,10.2,bw,6.6,3.3);c.clip();const gr=c.createLinearGradient(bx,0,bx+bw,0);gr.addColorStop(0,'#35e06a');gr.addColorStop(.55,'#ffd60a');gr.addColorStop(1,'#ff3b30');c.fillStyle=gr;c.fillRect(bx,10.2,bw*p.temp,6.6);
 if(p.temp>.84&&(frame&8)){c.fillStyle='rgba(255,255,255,.45)';c.fillRect(bx,10.2,bw*p.temp,6.6)}c.restore();c.fillStyle='rgba(255,255,255,.55)';c.fillRect(bx+bw*.5-.25,9.4,.5,8.2);
 if(hot)big(c,'OVERHEATED',cx,29,7,frame&8?'#ff3b30':'#fff');else if(IN.turbo&&p.st==='ride'&&!p.ai)big(c,'TURBO',cx,28.5,6,'#ff9f0a');
 box(VW-75,5,70,27);
 if(R.net){const live=R.riv.filter(r=>!r.gone);label(c,'POSITION',VW-10,13.4,5,'#9fd0ff','right');label(c,(1+live.filter(r=>r.x>p.x).length)+' / '+(live.length+1),VW-10,27.4,13,'#ffc53d','right',900)}
 else{const best=bestOf(),par=MK.par(T,laps);label(c,best!=null?'YOUR BEST':'3RD PLACE',VW-10,13.4,5,'#9fd0ff','right');c.save();c.translate(VW-10-13*.62*5-13*.34*2,0);digits(c,fmt(best!=null?best:par.third*(R.pack?1.05:1)),0,27.4,13,'#ffc53d');c.restore()}
 if(R.phase==='count'){const n=Math.ceil(R.ct);if(n<=3){const f=R.ct-Math.floor(R.ct);big(c,String(n),cx,YO*.7+70,40*(1+f*f*.45),'#ffc53d')}}
 if(msg){const age=msg.d-msg.t;big(c,msg.s,cx,YO*.7+62,Math.min(19,VW/(msg.s.length*.62+1))*(1+Math.max(0,.16-age)*2.4),msg.c)}
 if(p.st==='crash'&&!p.ai&&(frame&16))big(c,'TAP GAS TO RUN BACK',cx,YO*.7+82,7,'#fff')}

/* behind the menus, computer riders race so the game is never a still picture */
let DEMO=null,dacc=0,dn=0;const RACE=()=>R;
function newDemo(){DEMO=MK.newRace(MK.TRACKS[dn++%MK.TRACKS.length],{pack:true,seed:dn*7919+3});DEMO.p.ai=Object.assign({},MK.SKILL.steady);DEMO.ct=.05}
function demoStep(d){if(!DEMO)newDemo();DEMO.ahead=VW*.65+30;dacc=Math.min(.1,dacc+d);while(dacc>=STEP){MK.step(DEMO,null,STEP);dacc-=STEP}if(DEMO.phase==='done'&&DEMO.doneT>1.2)newDemo()}
function render(){frame++;const c=g;c.setTransform(S,0,0,S,0,0);
 if(R){R.ahead=VW*(1-PXF)+30;c.save();c.translate(0,YO);if(shake>0)c.translate(frame&2?.8:-.8,frame&1?1:-1);drawScene(c,T,R.p.x-VW*PXF,R);c.restore();fx(c);drawHud(c)}
 else{if(!DEMO)newDemo();c.save();c.translate(0,YO);drawScene(c,DEMO.T,DEMO.p.x-VW*.36,DEMO);c.restore()}}

function engine(){if(!eng||!AC)return;const t=AC.currentTime,on=R&&!paused&&!screenOn&&SV.sound&&R.phase!=='count';
 if(!on){eng.gn.gain.setTargetAtTime(0,t,.05);return}
 const p=R.p,idle=p.st==='crash'||p.v<5,f=idle?44:46+p.v*.52+(p.air?26:0);
 eng.o.frequency.setTargetAtTime(f,t,.04);eng.o2.frequency.setTargetAtTime(f/2,t,.04);eng.gn.gain.setTargetAtTime(idle?.012:IN.turbo?.05:.036,t,.05)}

/* ---------- the run of a race ---------- */
const customTrack=()=>MK.build(SV.custom.code,SV.custom.laps,'My track');
const csig=()=>SV.custom.code+'/'+SV.custom.laps;
function bestOf(){const m=SV.mode==='pack'?'p':'s';if(cur.custom)return SV.cbest.sig===csig()?SV.cbest[m]:null;return SV.best[cur.id+m]}
function startRace(){T=cur.custom?customTrack():MK.TRACKS[cur.id];R=MK.newRace(T,{laps:T.laps,pack:SV.mode==='pack',seed:(Date.now()&0xffffff)|1});
 parts=[];msg=null;paused=false;shown=false;acc=0;shake=0;warn=0;for(const k in IN)IN[k]=0;held.clear();show(null);audioOn();sfx('start')}
function tick(dt){
 clock+=dt;MK.step(R,IN,dt);IN.gp=IN.tp=0;for(const k in fresh)if(fresh[k]){fresh[k]=0;if(later[k]){later[k]=0;IN[k]=0}}const p=R.p;
 if(R.net){remotes(dt);netSend()}
 for(const e of R.ev){const me=e.b===p;
  switch(e.e){
   case 'beep':sfx('beep');break;case 'go':sfx('go');say('GO!','#ffc53d',.8);break;
   case 'jump':if(me)sfx('jump');break;
   case 'land':if(me)sfx('land');puff(e.b.x-6,LY(e.b.lane)-e.b.z,4,'#e9cfa6');break;
   case 'rough':if(me){sfx('rough');shake=.15}puff(e.b.x-6,LY(e.b.lane)-e.b.z,8,'#e9cfa6',1.3);break;
   case 'crash':if(me){sfx('crash');shake=.3;say(e.why==='bale'?'HAY BALE!':e.why==='rider'?'WHEEL CLIP!':'WIPEOUT!','#ff5a4f',1.1)}puff(e.b.x,LY(e.b.lane)-e.b.z-4,10,'#e9cfa6',1.5);break;
   case 'mash':if(me)sfx('tick');break;
   case 'hot':if(me){sfx('hot');say('OVERHEAT!','#ff5a4f',1.6)}break;
   case 'ready':if(me)sfx('ui');break;
   case 'cool':if(me){sfx('cool');say('COOL!','#8ad5ff',.7)}break;
   case 'mud':if(me)sfx('mud');puff(e.b.x,LY(e.b.lane)-e.b.z,8,'#4a2a14',1.2);break;
   case 'hop':if(me)sfx('hop');break;
   case 'lap':sfx('lap');say(e.n===R.laps?'FINAL LAP':'LAP '+e.n,'#ffc53d',1.3);break;
   case 'takedown':sfx('takedown');break;
   case 'finish':sfx('finish');say('FINISH!','#ffc53d',2.4);if(R.net&&NET)NET.send({t:'fin',time:R.time});break}}
 for(const b of [p].concat(R.riv)){if(!b.air&&b.st==='ride'&&b.v>90){b.dust-=dt;if(b.dust<=0){b.dust=b.v>180?.05:.1;const mud=MK.itemAt(T,b.x,Math.round(b.lane),'mud');parts.push({x:b.x-9,y:LY(b.lane)-b.z-1,vx:-30-Math.random()*30,vy:-8-Math.random()*22,t:.3+Math.random()*.3,c:mud?'#4a2a14':'#e9cfa6',r:mud?1.2:1.6+Math.random(),al:mud?.9:.5})}}
  if(b.st==='hot'&&(frame%6)===0)parts.push({x:b.x+2,y:LY(b.lane)-b.z-10,vx:(Math.random()-.5)*12,vy:-150,t:.7,c:'#f4f6fb',r:2,al:.5})}
 for(const q of parts){q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=120*dt;q.t-=dt}parts=parts.filter(q=>q.t>0);
 if(msg&&(msg.t-=dt)<=0)msg=null;shake=Math.max(0,shake-dt);
 if(p.temp>.84&&p.st==='ride'){warn-=dt;if(warn<=0){warn=.34;sfx('warn')}}
 if(R.phase==='done'&&R.doneT>2.5&&!shown){shown=true;result()}}

function result(){
 if(R.net){netResult();return}
 $('rAgain').style.display='';$('rMenu').textContent='Menu';
 const laps=R.laps,pack=R.pack,pm=pack?1.05:1,t=R.time,par=MK.par(T,laps),pl=MK.place(T,laps,t/pm),m=pack?'p':'s';
 const old=bestOf(),isBest=old==null||t<old;
 if(isBest){if(cur.custom){if(SV.cbest.sig!==csig())SV.cbest={sig:csig()};SV.cbest[m]=t}else SV.best[cur.id+m]=t}
 let line='';const last=cur.id===MK.TRACKS.length-1;
 if(cur.custom)line=pl?'A podium on your own track.':'Beat '+fmt(par.third*pm)+' for third place.';
 else if(pl){if(last)line=pl===1?'You are the King of the Mud.':'You made the podium on the last track. First place is still out there.';
  else{line='You qualify for '+MK.TRACKS[cur.id+1].name+'.';if(SV.open<cur.id+2)SV.open=cur.id+2}}
 else line='Beat '+fmt(par.third*pm)+' to qualify.';
 save();
 $('rTrack').textContent=T.name+' · '+(pack?'Pack race':'Solo run');
 $('rPlace').textContent=['No podium','1st place!','2nd place','3rd place'][pl];
 $('rLine').textContent=line+(pack&&R.down?' Riders you sent down: '+R.down+'.':'');
 const rows=[['Your time',fmt(t),1],[isBest&&old!=null?'Old best':'Best',fmt(isBest&&old!=null?old:isBest?t:old),0],['1st place time',fmt(par.first*pm),0],['2nd place time',fmt(par.second*pm),0],['3rd place time',fmt(par.third*pm),0]];
 $('rTable').innerHTML=rows.map(r=>'<tr'+(r[2]?' class="me"':'')+'><td>'+r[0]+(r[2]&&isBest?' (new best)':'')+'</td><td>'+r[1]+'</td></tr>').join('');
 $('rNext').style.display=!cur.custom&&pl&&!last?'':'none';
 show('result')}

/* ---------- screens ---------- */
const screens=['menu','how','result','pause','build','online','lobby'];
function show(id){screenOn=id;if(id)for(const k in IN)IN[k]=0;for(const s of screens)$(s).classList.toggle('on',s===id);document.body.classList.toggle('playing',!id);if(id&&!R)parts=[];if(id&&hotOn){hotOn=false;$('stage').classList.remove('hot')}resize();if(id==='menu')menu();if(id==='build')builder();if(id)$(id).scrollTop=0}
function menu(){
 for(const b of $('mode').children)b.classList.toggle('sel',b.dataset.m===SV.mode);
 $('modeHint').textContent=SV.mode==='pack'?'Other riders share the track. Clip a back wheel and you go down.':'Just you and the clock.';
 const m=SV.mode==='pack'?'p':'s',pm=SV.mode==='pack'?1.05:1,ul=$('tracks');ul.innerHTML='';
 MK.TRACKS.forEach((t,i)=>{const lock=i>=SV.open,par=MK.par(t,t.laps),b=SV.best[i+m],li=document.createElement('li');if(lock)li.className='lock';
  const pl=b!=null?MK.place(t,t.laps,b/pm):0;
  li.innerHTML='<button><span class="n">'+(i+1)+'</span><span class="nm">'+t.name+'<small>'+(lock?'Locked. Qualify on track '+i+' first.':'2 laps · qualify in '+fmt(par.third*pm))+'</small></span><span class="bt">'+(b!=null?'<b>'+fmt(b)+'</b>'+['no podium','1st','2nd','3rd'][pl]:'no time yet')+'</span></button>';
  li.firstChild.onclick=()=>{audioOn();if(lock){sfx('warn');return}cameFromBuild=false;cur={id:i,custom:false};startRace()};ul.appendChild(li)});
 const li=document.createElement('li'),cb=SV.cbest.sig===csig()?SV.cbest[m]:null;
 li.innerHTML='<button><span class="n">+</span><span class="nm">My track<small>'+SV.custom.laps+(SV.custom.laps>1?' laps':' lap')+' · built by you</small></span><span class="bt">'+(cb!=null?'<b>'+fmt(cb)+'</b>best':'no time yet')+'</span></button>';
 li.firstChild.onclick=()=>{audioOn();cameFromBuild=false;cur={id:0,custom:true};startRace()};ul.appendChild(li);
 $('snd').textContent=$('snd2').textContent='Sound: '+(SV.sound?'on':'off')}
for(const b of $('mode').children)b.onclick=()=>{audioOn();sfx('ui');SV.mode=b.dataset.m;save();menu()};
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{audioOn();sfx('ui');R=null;show(b.dataset.go)});
$('toOnline').onclick=()=>{audioOn();sfx('ui');onNote('');show('online')};
$('toHow').onclick=()=>{audioOn();sfx('ui');show('how')};$('toBuild').onclick=()=>{audioOn();sfx('ui');show('build')};
const sndT=()=>{SV.sound=SV.sound?0:1;save();if(SV.sound){audioOn();sfx('ui')}$('snd').textContent=$('snd2').textContent='Sound: '+(SV.sound?'on':'off')};$('snd').onclick=$('snd2').onclick=sndT;
$('rAgain').onclick=()=>{if(NET){if(NET.host)hostStart()}else startRace()};
$('rMenu').onclick=()=>{sfx('ui');if(NET){if(NET.host){NET.state='lobby';R=null;NET.all({t:'tolobby'});lobbySend();show('lobby')}else netOff('')}else{R=null;show(cur.custom&&cameFromBuild?'build':'menu')}};$('rNext').onclick=()=>{cur={id:cur.id+1,custom:false};startRace()};
function pause(on){if(!R||(R.phase==='done'&&!R.net)||(screenOn&&screenOn!=='pause'))return;const n=!!R.net;$('pRestart').style.display=n?'none':'';$('pHint').style.display=n?'':'none';$('pTitle').textContent=n?'Race menu':'Paused';$('pQuit').textContent=n?'Leave race':'Quit';
 paused=on&&!n;show(on?'pause':null);if(!on)acc=0}
$('pauseBtn').onclick=()=>pause(true);$('pResume').onclick=()=>{sfx('ui');pause(false)};$('pRestart').onclick=()=>startRace();$('pQuit').onclick=()=>{sfx('ui');if(NET){netOff('');return}R=null;paused=false;show(cur.custom&&cameFromBuild?'build':'menu')};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&R&&!R.net&&!screenOn)pause(true)});

/* ---------- online: one rider hosts and shares a room code; up to three more join. Every player runs their own bike
   and tells the room where it is, so your controls never wait on the network. Times decide the finishing order. ---------- */
let NET=null;const SEATC=COLS.map(c=>c.c),CODEC='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const clean=(s,n)=>String(s==null?'':s).toUpperCase().replace(/[^A-Z0-9 ']/g,'').trim().slice(0,n||10);
const myName=()=>clean(SV.name)||'RIDER';
/* what is happening online is always said at the top of the screen, where it cannot be missed */
function onNote(t,kind){const n=$('onNote');n.textContent=t||'';n.className='status'+(t?' on':'')+(kind?' '+kind:'');$('online').scrollTop=0}
function busy(which){$('hostBtn').disabled=$('joinBtn').disabled=!!which;$('hostBtn').textContent=which==='host'?'Connecting…':'Host a race';$('joinBtn').textContent=which==='join'?'Joining…':'Join'}
function peerLib(){return new Promise((ok,no)=>{if(window.Peer)return ok();const s=document.createElement('script');s.src='peerjs.min.js';s.onload=()=>ok();s.onerror=()=>{s.remove();no()};document.head.appendChild(s)})}
function netOff(note){if(NET){const n=NET;NET=null;try{n.peer&&n.peer.destroy()}catch(e){}}R=null;paused=false;busy(null);if(note!=null){onNote(note,note?'bad':'');show('online')}}
/* The connection service is free and shared, and it is sometimes slow to answer or does not answer at all.
   So reaching it is tried four times, eight seconds each, and the screen says which try it is on. */
const TRIES=4,giveUp=why=>'The connection service did not answer after '+TRIES+' tries. It is a free shared service and is sometimes overloaded. Wait a minute and try again, or switch between Wi-Fi and mobile data. (Reason: '+why+')';
function openPeer(net,makeId){return new Promise((ok,no)=>{let n=0,last='no answer';
 const attempt=()=>{if(NET!==net)return no('cancel');if(++n>TRIES)return no(last);
  onNote(n===1?'Reaching the connection service…':'The connection service is slow to answer. Trying again ('+n+' of '+TRIES+')…','wait');
  let peer,done=false,timer=0;try{peer=makeId?new Peer(makeId(),window.MK_PEER||{}):new Peer(window.MK_PEER||{})}catch(e){last='could not start';setTimeout(attempt,600);return}
  net.peer=peer;
  const again=why=>{if(done)return;done=true;clearTimeout(timer);last=why;try{peer.destroy()}catch(e){}setTimeout(attempt,why==='unavailable-id'?50:700)};
  timer=setTimeout(()=>again('no answer'),8000);
  peer.on('open',()=>{if(done)return;done=true;clearTimeout(timer);if(NET!==net){try{peer.destroy()}catch(e){}no('cancel')}else ok(peer)});
  peer.on('error',e=>again(e&&e.type||'error'))};
 attempt()})}
function trackSpec(v){if(v==='c')return {code:SV.custom.code,laps:SV.custom.laps,name:myName()+"'S TRACK"};const t=MK.TRACKS[+v]||MK.TRACKS[0];return {code:t.code,laps:t.laps,name:t.name}}
async function hostGame(){audioOn();SV.name=$('myName').value;save();if(NET)netOff();busy('host');onNote('Reaching the connection service…','wait');
 try{await peerLib()}catch(e){busy(null);onNote('Could not load the online part of the game. Check your internet and try again.','bad');return}
 const net=NET={host:true,peer:null,code:'',seat:0,state:'lobby',conns:[],riders:[{seat:0,name:myName(),host:true}],res:{},sent:0,track:trackSpec($('lobTrack').value),
  send(m){hostGot(0,m)},all(m,skip){for(const cn of this.conns)if(cn!==skip&&cn.ok){try{cn.c.send(m)}catch(e){}}}};
 let peer;try{peer=await openPeer(net,()=>{let c='';for(let i=0;i<5;i++)c+=CODEC[Math.random()*CODEC.length|0];net.code=c;return 'mudkings-'+c})}catch(why){if(why!=='cancel'&&NET===net)netOff(giveUp(why));return}
 net.open=true;busy(null);onNote('');lobbyDraw();show('lobby');
 peer.on('disconnected',()=>{try{if(NET===net)peer.reconnect()}catch(e){}});
 peer.on('connection',c=>{const cn={c,seat:-1,name:'RIDER',ok:false,seen:performance.now()};
  c.on('open',()=>{if(NET!==net)return;
   if(net.state!=='lobby'||net.riders.length>=4){try{c.send({t:'no',why:net.state!=='lobby'?'A race is running in that room. Try again when it ends.':'That room is full.'})}catch(e){}setTimeout(()=>{try{c.close()}catch(e){}},500);return}
   let seat=1;while(net.riders.some(r=>r.seat===seat))seat++;cn.seat=seat;cn.ok=true;net.conns.push(cn);net.riders.push({seat,name:'RIDER'});net.riders.sort((a,b)=>a.seat-b.seat);sfx('ui');lobbySend()});
  c.on('data',m=>{if(NET===net&&cn.ok&&m&&typeof m==='object'){cn.seen=performance.now();if(m.t==='bye')gone();else hostGot(cn.seat,m,cn)}});
  const gone=()=>{if(NET!==net||!cn.ok)return;cn.ok=false;net.conns=net.conns.filter(x=>x!==cn);net.riders=net.riders.filter(r=>r.seat!==cn.seat);
   if(net.state==='race'){if(!net.res[cn.seat])net.res[cn.seat]={name:cn.name,left:1};if(R)for(const r of R.riv)if(r.seat===cn.seat)r.gone=1;net.all({t:'gone',seat:cn.seat});resSend()}
   lobbySend()};
  cn.gone=gone;c.on('close',gone);c.on('error',gone)})}
function hostGot(seat,m,cn){const net=NET;if(!net)return;
 if(m.t==='hi'){const r=net.riders.find(r=>r.seat===seat);if(r){r.name=clean(m.name)||'RIDER';if(cn)cn.name=r.name;lobbySend()}}
 else if(m.t==='s'&&Array.isArray(m.d)){if(seat!==0)remoteGot(seat,m.d);net.all({t:'s',seat,d:m.d},cn)}
 else if(m.t==='fin'){const r=net.riders.find(r=>r.seat===seat),t=+m.time;if(net.state==='race'&&r&&!net.res[seat]&&t>3&&t<3600){net.res[seat]={name:r.name,time:t};resSend()}}}
function lobbySend(){const net=NET;for(const cn of net.conns)if(cn.ok){try{cn.c.send({t:'lobby',you:cn.seat,riders:net.riders,track:net.track,state:net.state})}catch(e){}}lobbyDraw()}
function resSend(){NET.all({t:'res',res:NET.res});if(screenOn==='result')netResult()}
async function joinGame(){audioOn();SV.name=$('myName').value;save();const code=$('joinCode').value.trim().toUpperCase();
 if(!/^[A-Z0-9]{5}$/.test(code)){onNote('Type the five-letter room code the host gave you, then tap Join.','bad');return}
 if(NET)netOff();busy('join');onNote('Reaching the connection service…','wait');
 try{await peerLib()}catch(e){busy(null);onNote('Could not load the online part of the game. Check your internet and try again.','bad');return}
 let c=null,tries=0,timer=0;
 const net=NET={host:false,peer:null,code,seat:-1,state:'lobby',riders:[],res:{},sent:0,track:null,send(m){try{if(c&&c.open)c.send(m)}catch(e){}}};
 const fail=why=>{if(NET===net){clearTimeout(timer);netOff(why)}};
 let peer;try{peer=await openPeer(net,null)}catch(why){if(why!=='cancel'&&NET===net)netOff(giveUp(why));return}
 const dial=()=>{if(NET!==net)return;tries++;onNote(tries===1?'Calling room '+code+'…':'Still calling room '+code+' ('+tries+' of 3)…','wait');if(c){try{c.close()}catch(e){}}const k=c=peer.connect('mudkings-'+code,{reliable:true});
  clearTimeout(timer);timer=setTimeout(()=>{if(NET!==net||net.in)return;if(tries<3)dial();else fail('Room '+code+' did not answer. Check the code with the host, and make sure the host still has the room open.')},7000);
  k.on('open',()=>{if(c===k)k.send({t:'hi',name:myName()})});
  k.on('data',m=>{if(NET===net&&c===k&&m&&typeof m==='object'){net.seen=performance.now();if(m.t==='bye')fail('The host left, so the room has closed.');else guestGot(m)}});
  k.on('close',()=>{if(NET===net&&c===k&&net.in)fail('The host left, so the room has closed.')})};
 peer.on('error',e=>{if(NET!==net)return;if(e&&e.type==='peer-unavailable')fail('No room has the code '+code+'. Check it with the host.');else if(!net.in&&tries>=3)fail(giveUp(e&&e.type||'error'))});
 peer.on('disconnected',()=>{try{if(NET===net)peer.reconnect()}catch(e){}});
 dial()}
function guestGot(m){const net=NET;if(!net)return;
 if(m.t==='no'){netOff(String(m.why||'That room is not open.').slice(0,90));return}
 if(m.t==='lobby'&&Array.isArray(m.riders)){net.in=true;net.seat=m.you|0;net.riders=m.riders;net.track=m.track;lobbyDraw();if(screenOn==='online'){busy(null);onNote('');sfx('ui');show('lobby')}}
 else if(m.t==='start'&&Array.isArray(m.riders)&&m.track){net.riders=m.riders;net.track=m.track;net.res={};netStart()}
 else if(m.t==='s'&&Array.isArray(m.d))remoteGot(m.seat,m.d);
 else if(m.t==='gone'){if(R)for(const r of R.riv)if(r.seat===m.seat)r.gone=1}
 else if(m.t==='res'&&m.res){net.res=m.res;if(screenOn==='result')netResult()}
 else if(m.t==='tolobby'){net.state='lobby';R=null;lobbyDraw();show('lobby')}}
function lobbyDraw(){const net=NET;if(!net)return;$('lobCode').textContent=net.code;const ul=$('riders');ul.innerHTML='';
 for(let s=0;s<4;s++){const r=net.riders.find(r=>r.seat===s),li=document.createElement('li');
  if(r){li.innerHTML='<i style="background:'+SEATC[s]+'"></i><span></span><small></small>';li.children[1].textContent=clean(r.name)||'RIDER';li.children[2].textContent=[r.host?'host':'',s===net.seat?'you':''].filter(Boolean).join(', ')}
  else{li.className='open';li.innerHTML='<i></i><span>Open seat</span>'}
  ul.appendChild(li)}
 $('lobHost').style.display=net.host?'':'none';
 $('lobNote').textContent=net.host?(net.riders.length<2?'Share the code. Friends choose Play online, type it in and tap Join.':'Everyone starts together when you press Start race.'):'Waiting for the host to start. Track: '+(net.track?clean(net.track.name,24):'')+'.'}
function hostStart(){const net=NET;if(!net||!net.host)return;net.track=trackSpec($('lobTrack').value);net.state='race';net.res={};
 for(const cn of net.conns)if(cn.ok){try{cn.c.send({t:'start',riders:net.riders,track:net.track})}catch(e){}}netStart()}
function netStart(){const net=NET,tr=net.track,laps=Math.max(1,Math.min(9,tr.laps|0));net.state='race';net.sent=0;cameFromBuild=false;
 T=MK.build(String(tr.code).slice(0,200),laps,clean(tr.name,24));R=MK.newRace(T,{net:true,seat:Math.max(0,Math.min(3,net.seat)),laps});
 for(const r of net.riders)if(r.seat!==net.seat&&r.seat>=0&&r.seat<4){const b=MK.newBike(MK.START,r.seat,r.seat);b.col=r.seat;b.seat=r.seat;b.tag=(clean(r.name)||'RIDER').slice(0,6);b.n=null;R.riv.push(b)}
 parts=[];msg=null;paused=false;shown=false;acc=0;shake=0;warn=0;for(const k in IN)IN[k]=0;held.clear();show(null);audioOn();sfx('start')}
function netSend(){const net=NET;if(!net||!R||(++net.sent%4))return;const p=R.p,q=v=>Math.round(v*100)/100;
 net.send({t:'s',d:[q(p.x),q(p.lane),q(p.z),q(p.a),q(p.w),q(p.v),q(p.vz),p.air?1:0,p.st==='crash'?1:p.st==='hot'?2:0,q(p.t),q(p.t0)]})}
function remoteGot(seat,d){if(!R||!R.net)return;const r=R.riv.find(r=>r.seat===seat);if(!r||d.length<11||!d.every(v=>typeof v==='number'&&isFinite(v)))return;
 const first=!r.n;r.n={x:d[0],lane:Math.max(0,Math.min(3,d[1])),z:d[2],a:d[3],w:d[4],v:Math.max(0,Math.min(400,d[5])),vz:d[6],air:d[7],st:d[8],t:d[9],t0:d[10],at:performance.now()};if(first){r.x=r.n.x;r.z=r.n.z;r.lane=r.n.lane}}
/* a quiet line means someone has gone: both ends say hello every two seconds, and say goodbye when the page closes */
setInterval(()=>{const net=NET,now=performance.now();if(!net)return;
 if(net.host){net.all({t:'k'});for(const cn of net.conns.slice())if(cn.ok&&now-cn.seen>12000){try{cn.c.close()}catch(e){}cn.gone()}}
 else if(net.in){net.send({t:'k'});if(now-net.seen>12000)netOff('Lost the connection to the host.')}},2000);
addEventListener('pagehide',()=>{const net=NET;if(!net)return;if(net.host)net.all({t:'bye'});else net.send({t:'bye'})});
/* between messages, each remote bike keeps rolling the way it was last heard going */
function remotes(dt){const now=performance.now(),k=1-Math.exp(-22*dt);
 for(const r of R.riv){const n=r.n;if(!n||r.gone)continue;const age=Math.min(.35,(now-n.at)/1000),tx=n.x+(n.st===1?0:n.v*age),gh=MK.hAt(T,tx),tz=n.air?Math.max(gh,n.z+n.vz*age-.5*MK.G*age*age):gh;
  if(Math.abs(tx-r.x)>90)r.x=tx;else r.x+=(tx-r.x)*k;
  r.air=!!n.air;r.z=r.air?r.z+(tz-r.z)*Math.min(1,k*1.8):MK.hAt(T,r.x);
  r.lane+=(n.lane-r.lane)*k;r.tl=Math.round(n.lane);r.a+=(n.a-r.a)*Math.min(1,k*1.6);r.w=n.w;r.v=n.v;r.st=n.st===1?'crash':n.st===2?'hot':'ride';r.t0=n.t0||2.3;r.t=Math.max(0,n.t-age)}}
function netResult(){const net=NET;if(!net||!R)return;const rows=[];
 for(const r of net.riders){const x=net.res[r.seat];rows.push({seat:r.seat,name:clean(r.name)||'RIDER',time:x&&x.time>0?+x.time:null,left:0})}
 for(const s in net.res)if(net.res[s]&&net.res[s].left)rows.push({seat:+s,name:clean(net.res[s].name)||'RIDER',time:null,left:1});
 rows.sort((a,b)=>(a.left-b.left)||((a.time==null)-(b.time==null))||((a.time||0)-(b.time||0)));
 const mine=rows.findIndex(r=>r.seat===net.seat&&!r.left),here=rows.filter(r=>!r.left),done=here.filter(r=>r.time!=null).length;
 $('rTrack').textContent=T.name+' · Online race';
 $('rPlace').textContent=mine>=0&&rows[mine].time!=null?['1st','2nd','3rd','4th'][mine]+' place'+(mine===0&&here.length>1?'!':''):'Finished';
 $('rLine').textContent=done<here.length?'Waiting for the other riders to finish.':net.host?'Race again, or go back to the room to pick another track.':'The host can start the next race.';
 $('rTable').innerHTML=rows.map((r,i)=>'<tr'+(r.seat===net.seat&&!r.left?' class="me"':'')+'><td>'+(r.time!=null?(i+1)+'. ':'')+r.name+(r.seat===net.seat&&!r.left?' (you)':'')+'</td><td>'+(r.left?'left':r.time!=null?fmt(r.time):'racing')+'</td></tr>').join('');
 $('rNext').style.display='none';$('rAgain').style.display=net.host?'':'none';$('rMenu').textContent=net.host?'Room':'Leave';
 if(screenOn!=='result')show('result')}
(()=>{const sel=$('lobTrack');MK.TRACKS.forEach((t,i)=>{const o=document.createElement('option');o.value=i;o.textContent=(i+1)+'. '+t.name;sel.appendChild(o)});const o=document.createElement('option');o.value='c';o.textContent='My track';sel.appendChild(o);
 sel.onchange=()=>{if(NET&&NET.host){NET.track=trackSpec(sel.value);lobbySend()}};
 $('myName').value=clean(SV.name);$('hostBtn').onclick=hostGame;$('joinBtn').onclick=joinGame;$('lobStart').onclick=hostStart;
 $('onBack').onclick=()=>{sfx('ui');netOff();show('menu')};$('lobLeave').onclick=()=>{sfx('ui');netOff('')};
 $('lobCopy').onclick=()=>{if(!NET)return;const link=location.href.split('#')[0]+'#join-'+NET.code,ok=()=>{$('lobCopy').textContent='Invite link copied';setTimeout(()=>{$('lobCopy').textContent='Copy invite link'},1800)},no=()=>{$('lobNote').textContent=link};
  try{navigator.clipboard.writeText(link).then(ok,no)}catch(e){no()}};
 const m=/^#join-([A-Za-z0-9]{5})$/.exec(location.hash);if(m){$('joinCode').value=m[1].toUpperCase();setTimeout(()=>{onNote('Room code '+m[1].toUpperCase()+' is filled in. Type your name, then tap Join.');show('online')},0)}})();

/* ---------- track builder ---------- */
let bcam=0,cameFromBuild=false;const MAXP=60;
function pieceIcon(k){const c=document.createElement('canvas');c.width=120;c.height=54;const x=c.getContext('2d'),p=MK.P[k];x.scale(3,3);
 const gr=x.createLinearGradient(0,0,0,18);gr.addColorStop(0,'#5aa8ee');gr.addColorStop(1,'#bfe0fb');x.fillStyle=gr;x.fillRect(0,0,40,18);x.fillStyle='#cd9052';x.fillRect(0,13,40,5);
 if(p.pts){const len=MK.plen(k),sc=Math.min(36/len,.3),ox=(40-len*sc)/2;x.fillStyle='#cd9052';x.beginPath();x.moveTo(ox,13.2);for(const [px,py] of p.pts)x.lineTo(ox+px*sc,13-py*sc*1.05);x.closePath();x.fill();x.strokeStyle='#6b3d1c';x.lineWidth=.8;x.lineJoin='round';x.beginPath();x.moveTo(0,13);x.lineTo(ox,13);for(const [px,py] of p.pts)x.lineTo(ox+px*sc,13-py*sc*1.05);x.lineTo(40,13);x.stroke()}
 else{x.fillStyle='#cd9052';x.fillRect(0,1,40,17);for(let l=0;l<4;l++){if(l){x.fillStyle='rgba(255,246,225,.7)';x.fillRect(0,1+l*4.25,40,.5)}if(p.mask>>l&1){x.fillStyle=p.item==='mud'?'#3a2112':p.item==='cool'?'#32b4ff':'#ffd84a';if(p.item==='bale'){rr(x,17,1.9+l*4.25,6,3,.8);x.fill()}else{rr(x,8,1.9+l*4.25,24,3,1.2);x.fill()}}}}
 return c}
(()=>{const pal=$('pal');for(const k of MK.PIECES){const b=document.createElement('button');b.appendChild(pieceIcon(k));b.appendChild(document.createTextNode(k+' '+MK.P[k].n.split(',')[0]));b.title=MK.P[k].n;b.onclick=()=>addPiece(k);pal.appendChild(b)}})();
function setCode(c){SV.custom.code=c;save();const Tb=customTrack();bcam=Math.max(0,Math.min(Tb.L-W,Tb.L-96-210));builder()}
function addPiece(k){audioOn();const n=SV.custom.code.replace(/[0-9]/g,'').length;if(SV.custom.code.length>=MAXP*2||n>=MAXP){sfx('warn');return}sfx('ui');setCode(SV.custom.code+k)}
$('bGap').onclick=()=>{audioOn();sfx('ui');const c=SV.custom.code,l=c[c.length-1];if(l>='1'&&l<'9')setCode(c.slice(0,-1)+(+l+1));else if(c.length<MAXP*2)setCode(c+'1')};
$('bUndo').onclick=()=>{audioOn();sfx('ui');const c=SV.custom.code,l=c[c.length-1];if(!c)return;if(l>'1'&&l<='9')setCode(c.slice(0,-1)+(+l-1));else setCode(c.slice(0,-1))};
$('bClear').onclick=()=>{audioOn();sfx('ui');setCode('')};
$('bLaps').onclick=()=>{audioOn();sfx('ui');SV.custom.laps=SV.custom.laps%9+1;save();builder()};
$('bLeft').onclick=()=>{bcam=Math.max(0,bcam-96);builder()};$('bRight').onclick=()=>{const Tb=customTrack();bcam=Math.max(0,Math.min(Tb.L-W,bcam+96));builder()};
$('bRide').onclick=()=>{audioOn();cur={id:0,custom:true};cameFromBuild=true;startRace()};
function builder(){
 const Tb=customTrack(),n=SV.custom.code.replace(/[0-9]/g,'').length;bcam=Math.max(0,Math.min(Tb.L-W,bcam));
 /* the preview is the real track drawing, cropped to the strip around the lanes */
 const bc=$('bprev'),bx=bc.getContext('2d'),s=bc.width/W,keep=[VW,YO,VB];VW=W;YO=0;VB=VH;bx.setTransform(s,0,0,s,0,-60*s);drawScene(bx,Tb,bcam,null,true);[VW,YO,VB]=keep;
 const bm=$('bmap').getContext('2d'),mw=$('bmap').width,mh=$('bmap').height;bm.setTransform(1,0,0,1,0,0);bm.fillStyle='#84c4f7';bm.fillRect(0,0,mw,mh);
 for(let x=0;x<mw;x++){const wx=x/mw*Tb.L,h=MK.hAt(Tb,wx)/40*(mh-5);bm.fillStyle='#cd9052';bm.fillRect(x,mh-4-h,1,4+h);for(let l=0;l<4;l++){const t=MK.itemAt(Tb,wx,l,'mud')?'#3a2112':MK.itemAt(Tb,wx,l,'cool')?'#32b4ff':MK.itemAt(Tb,wx,l,'bale')?'#ffe27a':null;if(t){bm.fillStyle=t;bm.fillRect(x,mh-3,1,3)}}}
 bm.strokeStyle='#fff';bm.lineWidth=2;bm.strokeRect(Math.round(bcam/Tb.L*mw)+1,1,Math.max(6,Math.round(W/Tb.L*mw)),mh-2);
 $('binfo').textContent=n+' of '+MAXP+' pieces. Tap a piece to add it to the end of the track. Leave flat gaps after big jumps so there is room to land.';
 $('bLaps').textContent='Laps: '+SV.custom.laps}

/* ---------- controls ---------- */
const KEYS={ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d',ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',KeyZ:'gas',KeyJ:'gas',Space:'gas',KeyX:'turbo',KeyK:'turbo',ShiftLeft:'turbo',ShiftRight:'turbo'};
/* a tap shorter than one frame still counts: the release waits until the game has seen the press */
const fresh={},later={};
const press=k=>{if(!IN[k]){if(k==='gas')IN.gp=1;if(k==='turbo')IN.tp=1;fresh[k]=1}IN[k]=1;later[k]=0},release=k=>{if(fresh[k])later[k]=1;else IN[k]=0};
addEventListener('keydown',e=>{if(e.code==='KeyP'||e.code==='Escape'){if(R&&(!screenOn||screenOn==='pause'))pause(screenOn!=='pause');return}
 if(e.code==='Enter'&&screenOn==='result'&&!NET){startRace();return}
 const k=KEYS[e.code];if(k&&!screenOn){e.preventDefault();if(!e.repeat){audioOn();press(k)}}});
addEventListener('keyup',e=>{const k=KEYS[e.code];if(k)release(k)});
addEventListener('blur',()=>{for(const k in IN)IN[k]=0;held.clear();document.querySelectorAll('#pads .on').forEach(b=>b.classList.remove('on'))});
/* touch: a finger can slide from one button to the next without lifting */
const held=new Map(),pads=$('pads');
function sync(){const down={};for(const k of held.values())if(k)down[k]=1;for(const k of['u','d','l','r','gas','turbo']){if(down[k]&&!IN[k])press(k);else if(!down[k]&&IN[k])release(k)}
 pads.querySelectorAll('[data-k]').forEach(b=>b.classList.toggle('on',!!down[b.dataset.k]))}
function track(e){const el=document.elementFromPoint(e.clientX,e.clientY),b=el&&el.closest?el.closest('#pads [data-k]'):null;held.set(e.pointerId,b?b.dataset.k:null);sync()}
pads.addEventListener('pointerdown',e=>{e.preventDefault();audioOn();try{pads.setPointerCapture(e.pointerId)}catch(_){}track(e)});
pads.addEventListener('pointermove',e=>{if(held.has(e.pointerId))track(e)});
for(const n of['pointerup','pointercancel','lostpointercapture'])pads.addEventListener(n,e=>{held.delete(e.pointerId);sync()});
addEventListener('contextmenu',e=>e.preventDefault());

/* ---------- layout and the frame loop ---------- */
function resize(){const port=innerHeight>innerWidth*1.05,touch=matchMedia('(pointer: coarse)').matches||'ontouchstart' in window;
 document.body.classList.toggle('portrait',port);document.body.classList.toggle('land',!port);document.body.classList.toggle('touch',touch);
 /* Wide screens see further down the track. Tall screens get more sky above and more grass below. */
 const mid=$('mid'),aw=mid.clientWidth,ah=mid.clientHeight,st=$('stage');if(!aw||!ah)return;let sw,sh;
 if(aw/ah>=W/VH){sh=ah;sw=Math.min(aw,Math.round(ah*520/VH));VS=VH}else{sw=aw;sh=Math.min(ah,Math.round(aw*380/W));VS=sh/sw*W}
 st.style.width=sw+'px';st.style.height=sh+'px';
 const dpr=Math.min(2,window.devicePixelRatio||1,Math.sqrt(1.9e6/(sw*sh))),cw=Math.round(sw*dpr),ch=Math.round(sh*dpr);if(cv.width!==cw||cv.height!==ch){cv.width=cw;cv.height=ch}
 S=cv.height/VS;VW=cv.width/S;YO=Math.round((VS-VH)*.45);VB=VS-YO;buildLayers()}
addEventListener('resize',resize);addEventListener('orientationchange',()=>setTimeout(resize,200));
function loop(now){requestAnimationFrame(loop);const d=Math.min(.25,(now-last)/1000);last=now;
 if(R&&(R.net||(!paused&&!screenOn))){acc+=d;while(acc>=STEP&&R){tick(STEP);acc-=STEP}}else{clock+=d;if(!R)demoStep(d)}
 render();engine()}
if(matchMedia('(pointer: coarse)').matches||'ontouchstart' in window)$('kbHint').style.display='none';
show('menu');requestAnimationFrame(t=>{last=t;loop(t)});
/*HOOK*/
})();
