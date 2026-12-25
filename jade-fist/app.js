/* Jade Fist: drawing, controls, sound and the run of the game. The rules live in KF (fight.js).
   The picture is drawn small (320 by 240), snapped to a fixed set of colours, and blown up in hard pixels, like an arcade board. */
(()=>{'use strict';
const $=id=>document.getElementById(id),cv=$('game'),ctx=cv.getContext('2d'),LW=320,LH=240,SC=.4,GY=KF.GY,INK='#15121c',PAPER='#f6f1e7',GOLD='#ffc83d',JADE='#35c98a',RED='#e8573f';
const lo=document.createElement('canvas');lo.width=LW;lo.height=LH;const lctx=lo.getContext('2d',{willReadFrequently:true});
let F=null,MODE='menu',TOUCH=false,last=0,paused=false,fx=[],floats=[],shake=0,tally=null,moveTxt=null,bigTxt=null;
const GM={idx:0,loop:0,lives:2,score:0,best:0,reach:0,nextLife:30000,used:{}};
const KEY={},IN={mx:0,my:0,pb:0,kb:0};
try{const s=JSON.parse(localStorage.getItem('jadefist2')||'{}');GM.best=s.best|0;GM.reach=Math.max(0,Math.min(KF.C.length-1,s.reach|0))}catch(e){}
const save=()=>{try{localStorage.setItem('jadefist2',JSON.stringify({best:GM.best,reach:GM.reach}))}catch(e){}};
const rad=a=>a*Math.PI/180,shade=(h,k)=>{const n=parseInt(h.slice(1),16),x=v=>('0'+Math.min(255,v*k|0).toString(16)).slice(-2);return'#'+x(n>>16)+x((n>>8)&255)+x(n&255)};

/* ---------- sound: small synth, no files ---------- */
let AC=null,SOUND=true,MUSIC=true,noise=null,mTimer=null,mStep=0,mNext=0,mGain=null;
function audioOn(){if(AC)return;try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;AC=new A();const b=AC.createBuffer(1,AC.sampleRate*.4,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;noise=b;mGain=AC.createGain();mGain.gain.value=.5;mGain.connect(AC.destination)}catch(e){AC=null}}
function tone(type,f0,f1,d,v,dl,dest){if(!AC)return;try{const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime+(dl||0);o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(dest||AC.destination);o.start(t);o.stop(t+d+.02)}catch(e){}}
function burst(d,v,f,q,dl){if(!AC||!noise)return;try{const s=AC.createBufferSource(),g=AC.createGain(),fl=AC.createBiquadFilter(),t=AC.currentTime+(dl||0);s.buffer=noise;fl.type='bandpass';fl.frequency.value=f;fl.Q.value=q||1;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(fl).connect(g).connect(AC.destination);s.start(t);s.stop(t+d+.02)}catch(e){}}
function sfx(n){if(!SOUND||!AC)return;
 if(n==='swingP')burst(.09,.12,1800,1.2);else if(n==='swingE')burst(.08,.06,900,1);else if(n==='swingK')burst(.12,.14,1100,1);
 else if(n==='hit'){burst(.1,.5,900,.8);tone('square',190,70,.1,.2)}else if(n==='heavy'){burst(.16,.6,600,.7);tone('square',150,45,.2,.28);tone('sawtooth',90,40,.22,.2)}
 else if(n==='hurt'){burst(.12,.5,500,.8);tone('sawtooth',240,90,.16,.2)}else if(n==='block'){tone('square',1400,900,.07,.12);tone('triangle',2300,1800,.12,.1);burst(.05,.2,3000,2)}
 else if(n==='jump')tone('triangle',260,520,.12,.08);else if(n==='throw')burst(.1,.12,2600,2);else if(n==='burst'){burst(.35,.4,400,.5);tone('sawtooth',160,50,.3,.15)}
 else if(n==='thud'){tone('sine',110,40,.2,.4);burst(.1,.3,200,.6)}else if(n==='ko'){tone('square',300,60,.5,.25);burst(.4,.4,700,.6)}
 else if(n==='go'){tone('square',660,660,.1,.12);tone('square',990,990,.2,.12,.1)}else if(n==='pick')tone('square',700,900,.07,.1);
 else if(n==='win')[523,659,784,1047,1319].forEach((f,i)=>tone('square',f,f,.14,.12,i*.1));else if(n==='lose')[392,330,262,196].forEach((f,i)=>tone('triangle',f,f*.97,.2,.16,i*.17));
 else if(n==='life')[784,988,1175,1568].forEach((f,i)=>tone('square',f,f,.09,.1,i*.07));
}
// an original loop: lead line and bass on a five-note scale
const LEAD=[9,0,12,0,14,12,9,0,7,0,9,12,14,0,16,0,14,0,12,0,9,7,9,0,4,0,7,9,12,0,9,0,16,0,14,0,12,14,16,0,19,0,16,14,12,0,9,0,12,0,14,12,9,7,4,0,7,0,9,0,9,0,0,0],BASS=[-15,-15,-8,-15,-12,-12,-5,-12,-17,-17,-10,-17,-15,-15,-8,-3];
function music(on){if(mTimer){clearInterval(mTimer);mTimer=null}if(!on||!MUSIC||!AC)return;mNext=AC.currentTime+.06;mStep=0;
 mTimer=setInterval(()=>{if(!AC)return;while(mNext<AC.currentTime+.2){const i=mStep%64,n=LEAD[i],dl=mNext-AC.currentTime,st=.098;if(n){const f=220*Math.pow(2,n/12);tone('square',f,f,st*1.6,.035,dl,mGain)}if(i%2===0){const b=BASS[(i>>2)%16],f=220*Math.pow(2,b/12);tone('triangle',f,f,st*1.8,.09,dl,mGain)}if(i%4===2)burstAt(dl);mStep++;mNext+=st}},60)}
function burstAt(dl){if(!SOUND)return;burst(.03,.035,6000,3,dl)}

const FONT={};'A:01110,10001,10001,11111,10001,10001,10001|B:11110,10001,10001,11110,10001,10001,11110|C:01110,10001,10000,10000,10000,10001,01110|D:11110,10001,10001,10001,10001,10001,11110|E:11111,10000,10000,11110,10000,10000,11111|F:11111,10000,10000,11110,10000,10000,10000|G:01110,10001,10000,10111,10001,10001,01111|H:10001,10001,10001,11111,10001,10001,10001|I:01110,00100,00100,00100,00100,00100,01110|J:00111,00010,00010,00010,00010,10010,01100|K:10001,10010,10100,11000,10100,10010,10001|L:10000,10000,10000,10000,10000,10000,11111|M:10001,11011,10101,10101,10001,10001,10001|N:10001,11001,10101,10011,10001,10001,10001|O:01110,10001,10001,10001,10001,10001,01110|P:11110,10001,10001,11110,10000,10000,10000|Q:01110,10001,10001,10001,10101,10010,01101|R:11110,10001,10001,11110,10100,10010,10001|S:01111,10000,10000,01110,00001,00001,11110|T:11111,00100,00100,00100,00100,00100,00100|U:10001,10001,10001,10001,10001,10001,01110|V:10001,10001,10001,10001,10001,01010,00100|W:10001,10001,10001,10101,10101,11011,10001|X:10001,10001,01010,00100,01010,10001,10001|Y:10001,10001,01010,00100,00100,00100,00100|Z:11111,00001,00010,00100,01000,10000,11111|0:01110,10001,10001,10001,10001,10001,01110|1:00100,01100,00100,00100,00100,00100,01110|2:01110,10001,00001,00010,00100,01000,11111|3:11110,00001,00001,01110,00001,00001,11110|4:00010,00110,01010,10010,11111,00010,00010|5:11111,10000,11110,00001,00001,10001,01110|6:00110,01000,10000,11110,10001,10001,01110|7:11111,00001,00010,00100,01000,01000,01000|8:01110,10001,10001,01110,10001,10001,01110|9:01110,10001,10001,01111,00001,00010,01100|.:00000,00000,00000,00000,00000,00110,00110|!:00100,00100,00100,00100,00100,00000,00100|-:00000,00000,00000,11111,00000,00000,00000|+:00000,00100,00100,11111,00100,00100,00000|;:00000,00110,00110,00000,00110,00110,00000|\':00100,00100,01000,00000,00000,00000,00000|,:00000,00000,00000,00000,00110,00100,01000|?:01110,10001,00001,00010,00100,00000,00100|/:00001,00010,00010,00100,01000,01000,10000|x:00000,10001,01010,00100,01010,10001,00000'.split('|').forEach(g=>{const i=g.indexOf(':');FONT[g.slice(0,i)]=g.slice(i+1).split(',').map(r=>parseInt(r,2))});
FONT[':']=FONT[';'];
// lettering on whole pixels of the small picture
function pix(c,s,x,y,d,col,align,sh){s=String(s).toUpperCase().replace(/×/g,'x');const w=s.length*6*d-d;x=Math.round(align==='center'?x-w/2:align==='right'?x-w:x);y=Math.round(y);
 const pass=(ox,oy,cl)=>{c.fillStyle=cl;for(let i=0;i<s.length;i++){const g=FONT[s[i]];if(!g)continue;for(let r=0;r<7;r++){const row=g[r];if(!row)continue;for(let b=0;b<5;b++)if(row&(16>>b))c.fillRect(x+ox+(i*6+b)*d,y+oy+r*d,d,d)}}};
 if(sh!==0){pass(d,d,INK);if(d>=2){pass(-d,0,INK);pass(0,-d,INK);pass(d,0,INK);pass(0,d,INK)}}pass(0,0,col);return w}

/* ---------- three yards, painted once each in hard pixels ---------- */
const scenes=[],SHADOW=['#8f7350','#6f6a62','#24274a'];
function scene(i){if(scenes[i])return scenes[i];const s=document.createElement('canvas');s.width=LW;s.height=LH;const c=s.getContext('2d'),R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x|0,y|0,w|0,h|0)},FL=212;
 const peak=(cx,base,h,w,col,snow)=>{for(let y=0;y<h;y++){const ww=Math.round(w*(y+1)/h);R(cx-ww,base-h+y,ww*2,1,col);if(snow&&y<h*.28)R(cx-ww+1,base-h+y,Math.max(1,ww*2-2),1,snow)}};
 const pine=(x,base,h,col)=>{R(x-1,base-4,2,4,'#5a3d22');for(let t=0;t<3;t++){const hh=h/3;for(let y=0;y<hh+2;y++){const ww=Math.round((y+1)*(5+t*1.5)/hh);R(x-ww,base-4-h+t*hh+y,ww*2,1,col)}}};
 if(i===0){ // riverside terrace, morning
  R(0,0,LW,LH,'#2f6f4a');R(0,0,LW,150,'#6fb7e8');R(0,96,LW,54,'#9fd3f2');for(const [x,y,w] of[[30,52,34],[120,44,46],[214,60,30],[270,48,38]]){R(x,y,w,5,'#ffffff');R(x+5,y-4,w-12,4,'#ffffff');R(x+3,y+5,w-8,2,'#d8eefb')}
  peak(60,150,70,62,'#6d93ad','#e8f4fb');peak(168,150,92,80,'#4f7892','#e8f4fb');peak(262,150,64,58,'#6d93ad','#e8f4fb');peak(118,150,40,50,'#3f6f5a');peak(226,150,34,44,'#3f6f5a');
  R(0,150,LW,34,'#3a8fc8');for(let k=0;k<26;k++)R((k*53)%LW,153+(k*7)%28,10+(k%3)*6,1,'#9fd3f2');
  for(const x of[8,24,300,314,286])pine(x,186,34+(x%3)*6,'#2f6f4a');for(const x of[40,270])pine(x,188,26,'#3f8f5a');
  R(0,184,LW,22,'#3f8f5a');R(0,194,LW,12,'#2f6f4a');
  R(0,190,LW,3,'#a8322d');R(0,200,LW,2,'#a8322d');for(let x=6;x<LW;x+=22){R(x,186,3,22,'#7a1f1c');R(x-1,184,5,2,'#ffc83d')}
  R(0,206,LW,34,'#c9a26a');R(0,206,LW,2,'#e3c58f');for(let y=214;y<LH;y+=8)R(0,y,LW,1,'#a8834f');for(let k=0;k<14;k++)R(12+k*24+((k*7)%9),208+((k*5)%4)*8,1,7,'#a8834f')}
 else if(i===1){ // temple court, dusk
  R(0,0,LW,LH,'#f9d39a');R(0,0,LW,120,'#f6b26b');R(0,70,LW,50,'#f9d39a');for(let y=-14;y<=14;y++){const ww=Math.round(Math.sqrt(196-y*y));R(248-ww,52+y,ww*2,1,'#fff3c4')}
  peak(50,130,46,70,'#c98a6a');peak(280,130,38,60,'#c98a6a');
  R(0,146,LW,4,'#2f7f66');R(0,150,LW,40,'#e9dcc0');for(let x=0;x<LW;x+=16)R(x,146,1,4,'#1f5a4a');R(0,186,LW,4,'#c9b79a');
  for(let y=0;y<26;y++){const ww=110+y*2;R(160-ww,84+y,ww*2,1,y%4===3?'#1f5a4a':'#2f7f66')}R(40,110,240,4,'#ffc83d');R(46,114,228,6,'#7a1f1c');
  R(52,120,216,70,'#e9dcc0');for(const x of[52,104,208,260])R(x,120,10,70,'#a8322d');R(128,134,64,56,'#7a1f1c');R(132,138,27,52,'#a8322d');R(161,138,27,52,'#a8322d');R(156,160,3,5,'#ffc83d');R(161,160,3,5,'#ffc83d');
  for(const x of[70,226]){R(x,140,24,22,'#3a2a22');R(x+2,142,20,18,'#f9d39a');R(x+11,142,2,18,'#3a2a22');R(x+2,150,20,2,'#3a2a22')}
  R(0,190,LW,6,'#8a8f9a');R(100,186,120,4,'#a9afb9');R(88,190,144,4,'#8a8f9a');
  for(const x of[20,292]){R(x,166,10,24,'#6b7280');R(x-3,160,16,8,'#8a8f9a');R(x-1,154,12,6,'#ffb347');R(x+2,150,6,4,'#ffc83d')}
  R(0,196,LW,10,'#8a8f9a');R(0,206,LW,34,'#a9a59c');R(0,206,LW,2,'#c9c5bc');for(let y=214;y<LH;y+=9)R(0,y,LW,1,'#8a857c');for(let k=0;k<16;k++)R(k*22+((k%2)*11),206+((k*3)%4)*9,1,9,'#8a857c')}
 else{ // moonlit roof
  R(0,0,LW,LH,'#14153a');for(let k=0;k<70;k++)R((k*97)%LW,(k*53)%170,1,1,k%3?'#9fa8ff':'#ffffff');
  for(let y=-22;y<=22;y++){const ww=Math.round(Math.sqrt(22*22-y*y));R(236-ww,60+y,ww*2,1,'#f4f0d8')}R(228,52,6,4,'#d9d4b8');R(242,66,5,3,'#d9d4b8');
  for(const [x,w,h] of[[20,44,60],[92,30,44],[150,52,70],[262,40,50]]){R(x,196-h,w,h,'#22244f');for(let t=0;t<3;t++){const yy=196-h+t*18;for(let y=0;y<6;y++)R(x-6+y-t*2,yy-6+y,w+12-2*y+t*4,1,'#2e3166')}}
  R(0,196,LW,10,'#2e3166');R(0,206,LW,34,'#3a3f6a');R(0,206,LW,2,'#565c94');for(let r=0;r<5;r++){const y=210+r*7;for(let x=(r%2)*8;x<LW;x+=16){R(x,y,14,1,'#24274a');R(x,y,1,5,'#24274a')}}}
 return scenes[i]=s}

/* ---------- snap every pixel of the small picture to the nearest colour of a fixed set ---------- */
const PAL=[];{const add=h=>{if(typeof h!=='string'||!/^#[0-9a-f]{6}$/i.test(h))return;const n=parseInt(h.slice(1),16),r=n>>16,g=(n>>8)&255,b=n&255;if(!PAL.some(p=>p[0]===r&&p[1]===g&&p[2]===b))PAL.push([r,g,b])};
 for(const ch of[KF.HERO,...KF.C])for(const k in ch.look){add(ch.look[k]);if(typeof ch.look[k]==='string'&&ch.look[k][0]==='#')add(shade(ch.look[k],.68))}
 ['#15121c','#ffffff','#f6f1e7','#ffc83d','#35c98a','#e8573f','#26222e','#b08a5a','#e3c56b','#b9963f','#a8322d','#8a5a2b','#ffb347','#fff3c4','#9a6a3c','#6b4526','#7d8694','#b6bfcc','#7d5430','#3a2a22','#e6edf5','#ff9ad5','#9aa3b2','#6b7280','#c2452d','#dfe6ee','#7a4a2a','#ff7a2a','#bfe6ff','#f0e1c8','#3a1a1a','#8a93a3','#c9d1dc','#7a3b2e',
  '#6fb7e8','#9fd3f2','#d8eefb','#6d93ad','#e8f4fb','#4f7892','#3f6f5a','#3a8fc8','#2f6f4a','#3f8f5a','#5a3d22','#7a1f1c','#c9a26a','#e3c58f','#a8834f','#8f7350','#f6b26b','#f9d39a','#c98a6a','#1f5a4a','#2f7f66','#e9dcc0','#8a8f9a','#a9afb9','#a9a59c','#c9c5bc','#8a857c','#6f6a62','#14153a','#9fa8ff','#f4f0d8','#d9d4b8','#22244f','#2e3166','#3a3f6a','#565c94','#24274a','#c9b79a'].forEach(add)}
const LUT=new Int16Array(32768).fill(-1);
function snap(){const im=lctx.getImageData(0,0,LW,LH),d=im.data;for(let i=0;i<d.length;i+=4){const key=(d[i]>>3)<<10|(d[i+1]>>3)<<5|(d[i+2]>>3);let j=LUT[key];if(j<0){const r=d[i],g=d[i+1],b=d[i+2];let bd=1e9;for(let q=0;q<PAL.length;q++){const p=PAL[q],dr=r-p[0],dg=g-p[1],db=b-p[2],dd=dr*dr*.9+dg*dg*1.2+db*db;if(dd<bd){bd=dd;j=q}}LUT[key]=j}const p=PAL[j];d[i]=p[0];d[i+1]=p[1];d[i+2]=p[2];d[i+3]=255}lctx.putImageData(im,0,0)}

/* ---------- drawing a fighter: shaped limbs, a real head, clothes ---------- */
const OL=2.7;let SHCOL='#8f7350';
function taper(c,a,b,w0,w1){const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l,an=Math.atan2(dy,dx);c.moveTo(a[0]+nx*w0,a[1]+ny*w0);c.lineTo(b[0]+nx*w1,b[1]+ny*w1);c.arc(b[0],b[1],w1,an+Math.PI/2,an-Math.PI/2,true);c.lineTo(a[0]-nx*w0,a[1]-ny*w0);c.arc(a[0],a[1],w0,an-Math.PI/2,an+Math.PI/2,true);c.closePath()}
function blob(c,p){const n=p.length,m=i=>[(p[i][0]+p[(i+1)%n][0])/2,(p[i][1]+p[(i+1)%n][1])/2];let q=m(n-1);c.moveTo(q[0],q[1]);for(let i=0;i<n;i++){q=m(i);c.quadraticCurveTo(p[i][0],p[i][1],q[0],q[1])}c.closePath()}
function group(c,parts){c.lineJoin='round';c.lineCap='round';c.strokeStyle=INK;c.lineWidth=OL*2;for(const p of parts){c.beginPath();p[0](c);c.stroke()}for(const p of parts){c.beginPath();p[0](c);c.fillStyle=p[1];c.fill()}}
const mixp=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];
function weapon(c,f,J,col){const w=f.ch.weapon;if(!w)return;const fc=f.face,a=J.hf,b=J.wt,dx=Math.sin(rad(J.wdir))*fc,dy=Math.cos(rad(J.wdir)),px=-dy,py=dx,t=performance.now()/1000;c.lineCap='round';
 const line=(x0,y0,x1,y1,wd,cl)=>{c.strokeStyle=INK;c.lineWidth=wd+OL*2;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();c.strokeStyle=col(cl);c.lineWidth=wd;c.stroke()};
 if(w.type==='broom'){line(a[0]-dx*22,a[1]-dy*22,b[0],b[1],4.5,'#b08a5a');const e=[b[0]+dx*20,b[1]+dy*20];group(c,[[q=>{q.moveTo(b[0]-px*5,b[1]-py*5);q.lineTo(e[0]-px*13,e[1]-py*13);q.lineTo(e[0]+px*13,e[1]+py*13);q.lineTo(b[0]+px*5,b[1]+py*5);q.closePath()},col('#e3c56b')]]);c.strokeStyle=col('#b9963f');c.lineWidth=1.3;for(let k=-2;k<=2;k++){c.beginPath();c.moveTo(b[0]+px*k*2,b[1]+py*k*2);c.lineTo(e[0]+px*k*5.5,e[1]+py*k*5.5);c.stroke()}line(b[0]-px*6,b[1]-py*6,b[0]+px*6,b[1]+py*6,3,'#a8322d')}
 else if(w.type==='staff'){line(a[0]-dx*30,a[1]-dy*30,b[0],b[1],4.5,'#8a5a2b');group(c,[[q=>q.rect(b[0]-7,b[1]+1,14,17),col('#ffb347')]]);c.fillStyle=col('#a8322d');c.fillRect(b[0]-8,b[1],16,3.5);c.fillRect(b[0]-8,b[1]+16,16,3.5);c.fillStyle=col('#fff3c4');c.fillRect(b[0]-3,b[1]+6,6,7)}
 else if(w.type==='sticks'){line(a[0]-dx*5,a[1]-dy*5,b[0],b[1],4.5,'#9a6a3c');const d2x=Math.sin(rad(f.pose[4]))*fc,d2y=Math.cos(rad(f.pose[4]));line(J.hb[0]-d2x*5,J.hb[1]-d2y*5,J.hb[0]+d2x*w.len,J.hb[1]+d2y*w.len,4.5,'#6b4526')}
 else if(w.type==='hammer'){line(a[0]-dx*10,a[1]-dy*10,b[0],b[1],5.5,'#8a5a2b');group(c,[[q=>{q.moveTo(b[0]-px*15-dx*8,b[1]-py*15-dy*8);q.lineTo(b[0]+px*15-dx*8,b[1]+py*15-dy*8);q.lineTo(b[0]+px*15+dx*8,b[1]+py*15+dy*8);q.lineTo(b[0]-px*15+dx*8,b[1]-py*15+dy*8);q.closePath()},col('#7d8694')]]);c.strokeStyle=col('#b6bfcc');c.lineWidth=2;c.beginPath();c.moveTo(b[0]-px*11-dx*4,b[1]-py*11-dy*4);c.lineTo(b[0]+px*11-dx*4,b[1]+py*11-dy*4);c.stroke()}
 else if(w.type==='club'){group(c,[[q=>taper(q,a,b,3.2,6.5),col('#7d5430')]]);c.fillStyle=col('#3a2a22');for(let k=1;k<=3;k++){c.beginPath();c.arc(a[0]+(b[0]-a[0])*(.45+k*.15)+px*(k%2?3:-3),a[1]+(b[1]-a[1])*(.45+k*.15)+py*(k%2?3:-3),1.6,0,7);c.fill()}}
 else if(w.type==='saber'){const tip=[b[0]+px*5,b[1]+py*5];group(c,[[q=>{q.moveTo(a[0]-px*2.5,a[1]-py*2.5);q.quadraticCurveTo((a[0]+b[0])/2-px*5,(a[1]+b[1])/2-py*5,tip[0],tip[1]);q.quadraticCurveTo((a[0]+b[0])/2+px*4,(a[1]+b[1])/2+py*4,a[0]+px*3.5,a[1]+py*3.5);q.closePath()},col('#e6edf5')]]);line(a[0]-px*8,a[1]-py*8,a[0]+px*8,a[1]+py*8,3.5,GOLD);line(a[0]-dx*11,a[1]-dy*11,a[0]-dx*3,a[1]-dy*3,4,'#a8322d')}
 else if(w.type==='fan'){group(c,[[q=>{q.moveTo(a[0],a[1]);q.lineTo(b[0]+px*15-dx*2,b[1]+py*15-dy*2);q.quadraticCurveTo(b[0]+dx*9,b[1]+dy*9,b[0]-px*15-dx*2,b[1]-py*15-dy*2);q.closePath()},col('#e8573f')]]);c.strokeStyle=col('#fff3c4');c.lineWidth=1.3;for(let k=-1;k<=1;k++){c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0]+px*k*9+dx*3,b[1]+py*k*9+dy*3);c.stroke()}}
 else if(w.type==='ribbon'){const pts=[a];if(f.st==='atk'&&f.mt>=f.pre){for(let k=1;k<=12;k++){const u=k/12,wv=Math.sin(u*9+Math.floor(t*14)*1.6)*9*(1-u*.4);pts.push([a[0]+(b[0]-a[0])*u+px*wv,a[1]+(b[1]-a[1])*u+py*wv])}}else{for(let k=1;k<=12;k++){const u=k/12;pts.push([a[0]-fc*(u*30+Math.sin(u*7+t*4)*7),a[1]+(GY-6-a[1])*u])}}
  for(const [wd,cl] of[[7.5,INK],[4.5,col('#ff9ad5')]]){c.strokeStyle=cl;c.lineWidth=wd;c.lineJoin='round';c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(const q of pts)c.lineTo(q[0],q[1]);c.stroke()}}
}
function drawHead(c,f,L,col,part){
 const r=15,hair=col(L.style==='cap'?L.top:L.hair),skin=col(L.skin),dkskin=col(shade(L.skin,.82)),t=performance.now()/1000,hurt=f.st==='hit'||f.st==='fall'||f.st==='down',kiai=f.st==='atk'&&f.mv&&f.mt>=f.pre;
 if(part==='back'){
  if(L.style==='long')group(c,[[q=>blob(q,[[-4,-18],[-17,-10],[-21,10],[-19+Math.sin(t*3)*2,40],[-9,42],[-7,10],[-3,-2]]),hair]]);
  if(L.style==='tail')group(c,[[q=>blob(q,[[-10,-12],[-22,-8],[-27+Math.sin(t*4)*2,10],[-22,24],[-17,10],[-12,-2]]),hair]]);
  if(L.style==='band'){const bc=col(L.bandc||L.belt);for(const [wd,cl] of[[6.5,INK],[3.6,bc]]){c.strokeStyle=cl;c.lineWidth=wd;c.lineCap='round';c.beginPath();c.moveTo(-13,-6);c.quadraticCurveTo(-24,-5+Math.sin(t*5)*3,-31,3+Math.sin(t*5+1)*5);c.moveTo(-13,-5);c.quadraticCurveTo(-21,3,-25,14+Math.sin(t*5+2)*4);c.stroke()}}
  return}
 group(c,[[q=>blob(q,[[-13,-2],[-11,-14],[1,-17.5],[11,-13],[14,-3],[13.5,3],[16.5,6],[13,8.5],[12,13],[5,16.5],[-5,14],[-11,8]]),skin]]);
  group(c,[[q=>q.ellipse(-4,2,3.2,4.6,0,0,7),dkskin]]);
 if(L.style==='helmet'){group(c,[[q=>{q.moveTo(-15.5,-2);q.quadraticCurveTo(-16,-20,0,-20);q.quadraticCurveTo(15,-20,15.5,-4);q.closePath()},col('#8a93a3')],[q=>q.rect(-17,-5,35,5),col('#6b7280')]]);c.fillStyle=col('#c9d1dc');c.fillRect(-9,-16,3,10);group(c,[[q=>blob(q,[[-13,-1],[-13,11],[-6,12],[-7,0]]),col('#6b7280')]])}
 else if(L.style!=='bald'){group(c,[[q=>blob(q,[[-15,-1],[-15,-13],[-5,-20],[8,-19],[15,-11],[12,-8],[6,-12],[-2,-10.5],[-7,-4],[-9,4],[-13,5]]),hair]]);if(L.style==='cap'){c.fillStyle=col(L.trim);c.fillRect(4,-11,13,4)}}
 if(L.style==='bun')group(c,[[q=>q.arc(-9,-19,6.5,0,7),hair]]);
 if(L.style==='buns'){group(c,[[q=>q.arc(-10,-19,6.5,0,7),hair]]);c.fillStyle=col(L.belt);c.fillRect(-14,-15,8,3)}
 if(L.style==='topknot'){group(c,[[q=>q.ellipse(-2,-23,4.5,6,0,0,7),hair]]);c.fillStyle=col(L.belt);c.fillRect(-6,-19.5,8,3)}
 if(L.style==='band'){c.strokeStyle=INK;c.lineWidth=7;c.lineCap='butt';c.beginPath();c.moveTo(-14.5,-5);c.quadraticCurveTo(0,-9.5,14,-7.5);c.stroke();c.strokeStyle=col(L.bandc||L.belt);c.lineWidth=4.2;c.stroke()}
 // face
 const eyeC=L.glow||'#15121c';
 if(hurt){c.fillStyle=INK;c.fillRect(4,-4.5,7,3);c.fillStyle='#3a1a1a';c.fillRect(7,6,6,7)}
 else{c.fillStyle=eyeC;c.fillRect(5,-6,5.5,6.5);
  if(kiai){c.fillStyle='#3a1a1a';c.fillRect(7.5,6,5,6)}}
 c.strokeStyle=L.browc?col(L.browc):INK;c.lineWidth=3.2;c.lineCap='round';c.beginPath();c.moveTo(3,-8.5);c.lineTo(12,-6.2+(hurt?-3:0));c.stroke();
 if(L.mustache){group(c,[[q=>blob(q,[[9,5],[16,7],[13,17],[9,9]]),col(L.mustache)]]);group(c,[[q=>blob(q,[[4,14],[9,15],[8,29],[4,20]]),col(L.mustache)]])}
 if(L.beard)group(c,[[q=>blob(q,[[-9,6],[-6,16],[4,21],[13,15],[12,9],[6,12],[-2,10]]),col(L.beard)]]);
 if(L.scar){c.strokeStyle='#a8322d';c.lineWidth=1.5;c.beginPath();c.moveTo(3,-11);c.lineTo(8,5);c.stroke()}
}
function drawFighter(c,f){
 const J=KF.joints(f),L=f.ch.look,sc=f.ch.sc||1,bk=f.ch.bulk||1,fc=f.face,k=sc*Math.sqrt(bk),fl=f.flash>0&&Math.floor(f.flash*40)%2===0,col=x=>fl?'#ffffff':x,dk=x=>fl?'#ffffff':shade(x,.68),t=performance.now()/1000;
 c.save();c.fillStyle=SHCOL;c.beginPath();c.ellipse(f.x,GY+5,30*bk*Math.max(.45,1-f.air/300),6,0,0,7);c.fill();
 if(f.isP&&f.inv>0&&f.st!=='fall'&&f.st!=='down'&&f.st!=='hit'&&Math.floor(f.inv*20)%2){c.restore();return}
 const tx=J.sh[0]-J.hip[0],ty=J.sh[1]-J.hip[1],tl=Math.hypot(tx,ty)||1,u=[tx/tl,ty/tl],fr=[-u[1]*fc,u[0]*fc],T=(tt,off)=>[J.hip[0]+u[0]*tl*tt+fr[0]*off*bk*sc,J.hip[1]+u[1]*tl*tt+fr[1]*off*bk*sc];
 const sleeve=L.top2==='long'?'long':L.top2==='bare'||L.top2==='vest'?'none':'short';
 const arm=(s,e,h,shadeF)=>{const sk=shadeF(L.skin),tp=shadeF(L.top),parts=[[q=>taper(q,s,e,7.4*k,6*k),sleeve==='none'?sk:tp],[q=>taper(q,e,h,6*k,4.8*k),sleeve==='long'?tp:sk],[q=>q.arc(h[0],h[1],6.6*sc,0,7),sk]];group(c,parts);
  if(L.wrap&&sleeve!=='long'){c.beginPath();taper(c,mixp(e,h,.66),mixp(e,h,.9),5.4*k,5*k);c.fillStyle=shadeF(L.wrap);c.fill()}
};
 const leg=(hp,kn,an,shadeF)=>{const d=[an[0]-kn[0],an[1]-kn[1]],l=Math.hypot(d[0],d[1])||1,dn=[d[0]/l,d[1]/l],to=[dn[1]*fc,-dn[0]*fc],pc=shadeF(L.pants),bare=L.legs==='bare',fp=[an[0]+dn[0]*3*sc+to[0]*6.5*sc,an[1]+dn[1]*3*sc+to[1]*6.5*sc];
  group(c,[[q=>taper(q,hp,kn,10.5*k,8.6*k),pc],[q=>taper(q,kn,an,8.6*k,(L.legs==='tight'?5.6:7.2)*k),bare?shadeF(L.skin):pc],[q=>q.ellipse(fp[0],fp[1],12.5*sc,5.8*sc,Math.atan2(to[1],to[0]),0,7),shadeF(L.shoe||'#26222e')]]);
  if(!bare){c.beginPath();taper(c,mixp(kn,an,.78),mixp(kn,an,.9),(L.legs==='tight'?6:7.3)*k,(L.legs==='tight'?5.8:7)*k);c.fillStyle=shadeF(L.cuff||L.belt);c.fill()}
  };
 // back arm, back leg
 arm(T(.96,-3),J.eb,J.hb,dk);leg(T(.02,-3),J.knb,J.ftb,dk);
 // sash tails and long hair behind the body
 {const kn=T(.2,-9),sw=Math.sin(t*3+f.x*.02)*3-f.vx*.02*fc;for(const [dx,ln] of[[0,26],[5,20]]){group(c,[[q=>{q.moveTo(kn[0]-2,kn[1]);q.quadraticCurveTo(kn[0]-fc*(8+dx)+sw*.5,kn[1]+ln*.5,kn[0]-fc*(12+dx)+sw,kn[1]+ln);q.lineTo(kn[0]-fc*(6+dx)+sw,kn[1]+ln+2);q.quadraticCurveTo(kn[0]-fc*(2+dx),kn[1]+ln*.5,kn[0]+3,kn[1]);q.closePath()},dk(L.belt)]])}}
 const headT=()=>{c.translate(J.head[0],J.head[1]);c.scale(fc*sc,sc);c.rotate(rad(Math.max(-50,Math.min(40,f.pose[0]*.35))))};
 c.save();headT();drawHead(c,f,L,col,'back');c.restore();
 // torso
 const tors=q=>blob(q,[T(-.06,0),T(0,-10.5),T(.3,-9.2),T(.75,-10.8),T(1.02,-9.5),T(1.1,-2),T(1.02,7.5),T(.78,12.8),T(.34,8.8),T(0,10.5)]);
 group(c,[[tors,col(L.top2==='bare'?L.skin:L.top)]]);
 c.save();c.beginPath();tors(c);c.clip();
 c.fillStyle=col(shade(L.top2==='bare'?L.skin:L.top,.68));c.beginPath();blob(c,[T(-.1,-12),T(.5,-13),T(1.15,-12),T(1.1,-6),T(.5,-5.5),T(-.1,-5)]);c.fill();
 if(L.top2==='vest'||L.top2==='bare'){c.fillStyle=col(L.skin);c.beginPath();blob(c,[T(1.12,1),T(1,9),T(.78,14),T(.36,10),T(.32,4.5),T(.7,5.5)]);c.fill();}
 if(L.top2!=='bare'){c.strokeStyle=col(L.trim||shade(L.top,.6));c.lineWidth=3;c.lineCap='round';c.beginPath();const a=T(1.08,-1),b=T(.34,L.top2==='vest'?4.5:7);c.moveTo(a[0],a[1]);c.quadraticCurveTo(T(.75,L.top2==='vest'?4.5:3)[0],T(.75,L.top2==='vest'?4.5:3)[1],b[0],b[1]);c.stroke()}
 if(L.apron){c.fillStyle=col(L.apron);c.beginPath();blob(c,[T(.86,2),T(.84,14),T(.3,12),T(-.1,12),T(-.1,0),T(.3,1)]);c.fill()}
 if(L.beads){for(let i=0;i<6;i++){const p=T(.98-i*.07,1+i*2.1);c.fillStyle=col('#7a3b2e');c.beginPath();c.arc(p[0],p[1],2.4,0,7);c.fill()}}
 c.fillStyle=col(L.belt);c.beginPath();blob(c,[T(.12,-12),T(.3,-11),T(.33,11),T(.13,12.5)]);c.fill();
 c.restore();
 // front leg, then any long robe over the legs
 leg(T(.02,2.5),J.knf,J.ftf,col);
 if(L.robe){const h0=T(.14,-11),h1=T(.14,11.5),ln=L.robe*sc,sw=Math.sin(t*2.5)*2-f.vx*.03*fc,mid=[(J.knf[0]+J.knb[0])/2,0];group(c,[[q=>{q.moveTo(h0[0],h0[1]);q.quadraticCurveTo(h0[0]-fc*5,h0[1]+ln*.6,Math.min(h0[0],J.knb[0])-fc*6+sw-(fc>0?4:-4),h0[1]+ln);q.lineTo(Math.max(h1[0],J.knf[0])+fc*6+sw*.6+(fc>0?4:-4),h1[1]+ln*.96);q.quadraticCurveTo(h1[0]+fc*6,h1[1]+ln*.5,h1[0],h1[1]);q.closePath()},col(L.top)]]);
  c.strokeStyle=col(L.trim||shade(L.top,.6));c.lineWidth=2.4;c.beginPath();c.moveTo(h1[0]-fc*4,h1[1]+2);c.lineTo(h1[0]-fc*2+sw*.5,h1[1]+ln*.92);c.stroke();c.fillStyle=col(L.belt);c.beginPath();blob(c,[T(.12,-11.5),T(.3,-10.5),T(.33,11),T(.13,12.5)]);c.fill()}
 // sash knot
 {const kn=T(.22,9.5);group(c,[[q=>q.ellipse(kn[0],kn[1],4.2*sc,3.4*sc,0,0,7),col(L.belt)]])}
 // neck and head
 group(c,[[q=>taper(q,T(1.02,0),mixp(T(1.02,0),J.head,.75),5.2*k,5*k),dk(L.skin)]]);
 c.save();headT();drawHead(c,f,L,col,'front');c.restore();
 // weapon and the front arm
 weapon(c,f,J,col);arm(T(.97,2.5),J.ef,J.hf,col);
 if(f.ch.shield){const p=[J.hb[0]+fc*5,J.hb[1]];group(c,[[q=>q.ellipse(p[0],p[1],16,25,0,0,7),col('#9aa3b2')]]);c.strokeStyle=col('#6b7280');c.lineWidth=3;c.beginPath();c.ellipse(p[0],p[1],11,19,0,0,7);c.stroke();group(c,[[q=>q.arc(p[0],p[1],6,0,7),col(f.blockT>0?'#ffffff':'#c2452d')]])}
 c.restore();
}
/* ---------- one frame ---------- */
function drawProj(c,pj){const t=pj.sp;c.save();c.translate(pj.x,pj.y);
 if(pj.kind==='dart'){c.rotate(Math.floor(t*16)*Math.PI/4);group(c,[[q=>{for(let k=0;k<4;k++){const a=k*Math.PI/2;q.lineTo(Math.cos(a)*13,Math.sin(a)*13);q.lineTo(Math.cos(a+.8)*5,Math.sin(a+.8)*5)}q.closePath()},'#dfe6ee']])}
 else if(pj.kind==='fan'){c.rotate(Math.floor(t*12)*Math.PI/4);group(c,[[q=>{q.moveTo(0,0);q.arc(0,0,18,-.9,.9);q.closePath()},RED],[q=>{q.moveTo(0,0);q.arc(0,0,18,Math.PI-.9,Math.PI+.9);q.closePath()},RED]])}
 else{group(c,[[q=>q.arc(0,0,10,0,7),'#7a4a2a']]);c.fillStyle='#ffb347';c.beginPath();c.moveTo(-5,-8);c.lineTo(0,-22-(Math.floor(t*14)%2)*5);c.lineTo(5,-8);c.fill()}
 c.restore()}
function drawWorld(c,Fx){
 c.setTransform(1,0,0,1,0,0);c.fillStyle=INK;c.fillRect(0,0,LW,LH);c.drawImage(scene(Fx.ch.yard),0,0);
 const sx=shake>0?Math.round((Math.random()-.5)*shake*6):0,sy=shake>0?Math.round((Math.random()-.5)*shake*4):0;c.setTransform(SC,0,0,SC,sx,sy);
 SHCOL=SHADOW[Fx.ch.yard];
 for(const fl of Fx.fire){const t=Math.floor(performance.now()/90);for(let k=-2;k<=2;k++){const h=30+((t+k*3)%4)*8+fl.t*20;c.fillStyle=(k+t)%2?'#ff7a2a':'#ffc83d';c.beginPath();c.moveTo(fl.x+k*11-9,GY);c.lineTo(fl.x+k*11,GY-h);c.lineTo(fl.x+k*11+9,GY);c.fill()}}
 const all=[...Fx.foes].sort((a,b)=>(a.st==='atk')-(b.st==='atk'));if(Fx.p.st==='atk'){for(const e of all)drawFighter(c,e);drawFighter(c,Fx.p)}else{drawFighter(c,Fx.p);for(const e of all)drawFighter(c,e)}
 for(const pj of Fx.proj)drawProj(c,pj);
 for(const s of fx){const k=s.t/s.d;c.save();c.translate(s.x,s.y);
  if(s.kind==='spark'||s.kind==='block'){const n=8,R0=(14+s.big*8)*(.6+k*.5),R1=(34+s.big*16)*(.7+k*.5);c.rotate(s.r);c.fillStyle=s.kind==='block'?'#bfe6ff':k<.5?'#ffffff':GOLD;c.beginPath();for(let a=0;a<n*2;a++){const an=a*Math.PI/n,rr=a%2?R0:R1;c.lineTo(Math.cos(an)*rr,Math.sin(an)*rr)}c.closePath();c.fill();c.strokeStyle=INK;c.lineWidth=4;c.stroke();c.fillStyle=k<.5?GOLD:'#ffffff';c.beginPath();c.arc(0,0,R0*.6,0,7);c.fill()}
  else if(s.kind==='dust'){c.fillStyle='#f0e1c8';for(let a=0;a<5;a++){c.beginPath();c.arc((a-2)*16*(1+k),-8*k*(1+a%2),Math.max(2,9*(1-k)),0,7);c.fill()}}c.restore()}
 c.setTransform(1,0,0,1,0,0);
}
function bar(c,x,y,n,col,right){for(let i=0;i<KF.HP;i++){const px=right?x-(i+1)*10:x+i*10;c.fillStyle='#f6f1e7';c.fillRect(px,y,9,6);c.fillStyle=i<n?col:'#26222e';c.fillRect(px+1,y+1,7,4)}}
function drawHud(c){
 if(!F)return;const sc6=n=>String(n).padStart(6,'0');
 c.fillStyle=INK;c.fillRect(0,0,LW,37);
 pix(c,'1UP',22,2,1,RED,'left',0);pix(c,sc6(GM.score+F.score),8,10,1,PAPER,'left',0);pix(c,'HI-SCORE',LW/2,2,1,RED,'center',0);pix(c,sc6(Math.max(GM.best,GM.score+F.score)),LW/2,10,1,PAPER,'center',0);
 pix(c,'MASTER',LW-8,2,1,RED,'right',0);pix(c,(GM.idx+1)+'/'+KF.C.length+(GM.loop?' R'+(GM.loop+1):''),LW-8,10,1,PAPER,'right',0);
 pix(c,'YOU',8,20,1,JADE,'left',0);for(let i=0;i<GM.lives;i++){c.fillStyle=JADE;c.fillRect(30+i*7,21,5,5)}pix(c,F.ch.name,LW-8,20,1,GOLD,'right',0);
 bar(c,8,29,F.p.hp,JADE,false);bar(c,LW-7,29,F.ehp,RED,true);pix(c,'VS',LW/2,28,1,PAPER,'center',0);
 for(const f of floats){if(f.t<.7||Math.floor(f.t*20)%2)pix(c,f.pts,f.x*SC,f.y*SC-f.t*16,1,PAPER,'center')}
 if(moveTxt&&moveTxt.t<1.4)pix(c,moveTxt.s,LW/2,229,1,moveTxt.warn?'#ffb347':PAPER,'center');
 if(F.phase==='intro'){c.fillStyle=INK;c.fillRect(40,56,240,56);c.fillStyle=GOLD;c.fillRect(40,56,240,1);c.fillRect(40,111,240,1);const nm=F.ch.name;pix(c,'MASTER '+(GM.idx+1),LW/2,62,1,GOLD,'center',0);pix(c,nm,LW/2,74,nm.length>12?2:3,PAPER,'center',0);if(nm.length>12)pix(c,F.ch.tag,LW/2,98,1,'#bdb3cc','center',0);else pix(c,F.ch.tag,LW/2,100,1,'#bdb3cc','center',0)}
 if(bigTxt&&bigTxt.t<bigTxt.d&&(bigTxt.t<bigTxt.d-.3||Math.floor(bigTxt.t*16)%2))pix(c,bigTxt.s,LW/2,70,bigTxt.size||4,bigTxt.col||GOLD,'center');
 if(tally){c.fillStyle=INK;c.fillRect(50,60,220,100);c.fillStyle=GOLD;c.fillRect(50,60,220,1);c.fillRect(50,159,220,1);pix(c,tally.title,LW/2,68,tally.title.length>17?1:2,GOLD,'center',0);let y=94;for(const [a,b] of tally.rows){if(tally.t>(y-94)/16*.35+.3){pix(c,a,62,y,1,PAPER,'left',0);pix(c,b,258,y,1,GOLD,'right',0)}y+=16}}
 if(paused){c.fillStyle=INK;c.fillRect(100,96,120,36);pix(c,'PAUSED',LW/2,104,3,PAPER,'center',0)}
}
function render(){
 if(F){drawWorld(lctx,F);snap();drawHud(lctx)}else{lctx.setTransform(1,0,0,1,0,0);lctx.fillStyle=INK;lctx.fillRect(0,0,LW,LH)}
 ctx.setTransform(1,0,0,1,0,0);ctx.imageSmoothingEnabled=false;ctx.drawImage(lo,0,0,cv.width,cv.height);
}

/* ---------- the run of the game ---------- */
function startBout(){F=KF.newBout(GM.idx,GM.loop,(Math.random()*1e9)|0);fx=[];floats=[];tally=null;bigTxt=null;moveTxt=null;MODE='bout';IN.pb=IN.kb=0;if(GM.idx>GM.reach){GM.reach=GM.idx;save()}show(null);music(true)}
function newRun(from){GM.idx=from||0;GM.loop=0;GM.lives=2;GM.score=0;GM.nextLife=30000;GM.used={};startBout()}
function onEvents(){
 for(const e of F.ev){
  if(e.k==='swing')sfx(e.kick?'swingK':'swingP');else if(e.k==='eswing')sfx('swingE');else if(e.k==='jump')sfx('jump');else if(e.k==='throw')sfx('throw');else if(e.k==='go'){sfx('go');bigTxt={s:'FIGHT!',t:0,d:.8,size:4}}
  else if(e.k==='hit'){sfx(e.byP?(e.heavy?'heavy':'hit'):'hurt');fx.push({kind:'spark',x:e.x,y:e.y,t:0,d:.16,r:Math.random()*3,big:e.heavy?1:0});shake=Math.max(shake,e.heavy||!e.byP?.5:.25)}
  else if(e.k==='armor'){sfx('hit');fx.push({kind:'spark',x:e.x,y:e.y,t:0,d:.12,r:.4,big:0})}
  else if(e.k==='block'){sfx('block');fx.push({kind:'block',x:e.x,y:e.y,t:0,d:.16,r:.4,big:0});moveTxt={s:'Blocked. Go low.',t:0,warn:1}}
  else if(e.k==='clink'){sfx('block');fx.push({kind:'block',x:e.x,y:e.y,t:0,d:.14,r:1,big:0})}
  else if(e.k==='pts'){floats.push({x:e.x,y:e.y,pts:e.pts,t:0});moveTxt={s:e.n+' '+e.pts,t:0};GM.used[e.n]=1}
  else if(e.k==='burst'){sfx('burst');fx.push({kind:'dust',x:e.x,y:GY,t:0,d:.3})}else if(e.k==='thud'){sfx('thud');shake=.5;fx.push({kind:'dust',x:e.x,y:GY,t:0,d:.35})}
  else if(e.k==='ko'){sfx('ko');bigTxt={s:'K.O.',t:0,d:1.8,size:5,col:e.pWin?GOLD:RED};shake=.8;music(false)}
 }
 F.ev.length=0;
}
function tick(dt){
 if(MODE==='tally'){tally.t+=dt;if(tally.t>tally.d){const nx=tally.next;tally=null;nx()}return}
 if(MODE!=='bout'||paused||!F)return;
 const kx=(KEY.r?1:0)-(KEY.l?1:0),ky=(KEY.d?1:0)-(KEY.u?1:0),mx=kx||IN.mx,my=ky||IN.my;IN.pb-=dt;IN.kb-=dt;
 const inp={l:mx<-.4,r:mx>.4,u:my<-.5,d:my>.5,p:IN.pb>0,k:IN.kb>0&&!(IN.pb>0)},was=F.p.mv;
 KF.step(F,inp,dt);if(F.p.mv&&F.p.mv!==was||F.p.st==='atk'&&F.p.mt<=dt*1.5){IN.pb=IN.kb=0}
 onEvents();
 for(const s of fx)s.t+=dt;fx=fx.filter(s=>s.t<s.d);for(const f of floats)f.t+=dt;floats=floats.filter(f=>f.t<.9);if(moveTxt)moveTxt.t+=dt;if(bigTxt)bigTxt.t+=dt;shake=Math.max(0,shake-dt*3);
 if(F.phase==='done')endBout();
}
function addScore(n){GM.score+=n;if(GM.score>GM.best){GM.best=GM.score;save()}while(GM.score>=GM.nextLife){GM.lives++;GM.nextLife+=GM.nextLife<50000?50000:60000;sfx('life');moveTxt={s:'Extra life!',t:0}}}
function endBout(){
 const won=F.result==='win',pts=F.score,bonus=won?F.bonus:0;MODE='tally';
 if(won){sfx('win');const rows=[['Hits landed',String(pts)],['Health left '+F.p.hp+' x 300',String(F.p.hp*300)]];if(F.perfect)rows.push(['Perfect!',String(5000)]);rows.push(['Total',String(GM.score+pts+bonus)]);
  tally={title:F.ch.name+' down',rows,t:0,d:3.1,next:()=>{F.score=0;addScore(pts+bonus);GM.idx++;if(GM.idx>=KF.C.length)ending();else startBout()}}}
 else{sfx('lose');tally={title:GM.lives>0?'Try again':'Game over',rows:[['Hits landed',String(pts)],['Lives left',String(Math.max(0,GM.lives-1))]],t:0,d:2.4,next:()=>{F.score=0;addScore(pts);if(GM.lives>0){GM.lives--;startBout()}else gameOver()}}}
}
function gameOver(){MODE='menu';F=null;music(false);$('overScore').textContent=GM.score.toLocaleString('en-US');$('overBest').textContent=GM.best.toLocaleString('en-US');$('overWho').textContent='Stopped by '+KF.C[GM.idx].name+', master '+(GM.idx+1)+' of '+KF.C.length+'.';$('overRetry').textContent='Fight '+KF.C[GM.idx].name+' again';show('over')}
function ending(){MODE='menu';F=null;music(false);sfx('win');GM.idx=0;$('endScore').textContent=GM.score.toLocaleString('en-US');$('endBest').textContent=GM.best.toLocaleString('en-US');const n=Object.keys(GM.used).filter(k=>KF.MOVELIST.some(m=>KF.H[m].n===k)).length;$('endMoves').textContent=n>=16?'You landed all sixteen moves.':'You landed '+n+' of your sixteen moves.';show('end')}
function menu(){MODE='menu';F=null;paused=false;music(false);$('pauseBtn').textContent='Pause';$('bCont').style.display=GM.reach>0?'':'none';$('bCont').textContent='Start at master '+(GM.reach+1)+': '+KF.C[GM.reach].name;$('best').textContent=GM.best?'Best score '+GM.best.toLocaleString('en-US'):'';show('menu')}

/* ---------- screens and controls ---------- */
const screens=['menu','how','moves','over','end'];
function show(id){for(const s of screens)$(s).classList.toggle('on',s===id);document.body.classList.toggle('playing',!id);resize();if(id){const h=$(id).querySelector('h1,h2');if(h){h.tabIndex=-1;try{h.focus({preventScroll:true})}catch(e){}}}}
function moveTable(){const box=$('moveGrid');if(box.childElementCount)return;const DIR={f:'→',u:'↑',d:'↓',b:'←',uf:'↗',ub:'↖',df:'↘',db:'↙'},LV={h:'high',m:'middle',l:'low'};
 for(const k of KF.MOVELIST){const m=KF.H[k],li=document.createElement('li'),d=k.slice(0,-1),b=document.createElement('b'),s=document.createElement('span'),e=document.createElement('em');b.textContent=DIR[d]+' + '+(k.endsWith('P')?'Punch':'Kick');s.textContent=m.n;e.textContent=LV[m.lv]+' · '+m.pts+(m.air?' · leaps':'');li.append(b,s,e);box.appendChild(li)}}
const KM={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d'};
addEventListener('keydown',e=>{if(MODE!=='bout'&&MODE!=='tally')return;audioOn();
 if(KM[e.code]){KEY[KM[e.code]]=1;e.preventDefault()}else if(e.code==='KeyJ'||e.code==='KeyZ'){if(!e.repeat)IN.pb=.12;e.preventDefault()}else if(e.code==='KeyK'||e.code==='KeyX'){if(!e.repeat)IN.kb=.12;e.preventDefault()}
 else if(e.code==='KeyP'||e.code==='Escape'){if(MODE==='bout')togglePause()}});
addEventListener('keyup',e=>{if(KM[e.code])KEY[KM[e.code]]=0});
function togglePause(){paused=!paused;music(!paused);$('pauseBtn').textContent=paused?'Resume':'Pause'}
addEventListener('blur',()=>{for(const k in KEY)KEY[k]=0;IN.mx=IN.my=0;if(MODE==='bout'&&!paused)togglePause()});
{const d=$('dpad');let held=false;
 const set=e=>{e.preventDefault();const q=d.getBoundingClientRect();let x=(e.clientX-q.left-q.width/2)/(q.width/2),y=(e.clientY-q.top-q.height/2)/(q.height/2);const l=Math.hypot(x,y);if(l<.22){x=y=0}else{const a=Math.round(Math.atan2(y,x)/(Math.PI/4))*(Math.PI/4);x=Math.cos(a);y=Math.sin(a)}IN.mx=Math.abs(x)<.01?0:x;IN.my=Math.abs(y)<.01?0:y;$('nub').style.transform='translate('+IN.mx*30+'px,'+IN.my*30+'px)'},up=e=>{e.preventDefault();held=false;IN.mx=IN.my=0;$('nub').style.transform=''};
 d.addEventListener('pointerdown',e=>{audioOn();held=true;try{d.setPointerCapture(e.pointerId)}catch(_){}set(e)});d.addEventListener('pointermove',e=>{if(held)set(e)});d.addEventListener('pointerup',up);d.addEventListener('pointercancel',up);d.addEventListener('contextmenu',e=>e.preventDefault());
 for(const [id,key] of[['punchBtn','pb'],['kickBtn','kb']]){const a=$(id);a.addEventListener('pointerdown',e=>{e.preventDefault();audioOn();IN[key]=.12;a.classList.add('on')});for(const ev of['pointerup','pointercancel','pointerleave'])a.addEventListener(ev,()=>a.classList.remove('on'));a.addEventListener('contextmenu',e=>e.preventDefault())}}
function resize(){const pw=innerWidth,ph=innerHeight,port=ph>pw*1.05;document.body.classList.toggle('portrait',port);const mid=$('mid');let aw=mid.clientWidth,ah=mid.clientHeight;if(TOUCH&&port)ah=Math.max(120,ph-300);if(!aw||!ah)return;
 const dpr=window.devicePixelRatio||1;let w=aw,h=aw*LH/LW;if(h>ah){h=ah;w=ah*LW/LH}const n=Math.floor(w*dpr/LW);if(n>=2&&n*LW>=w*dpr*.86){w=n*LW/dpr;h=n*LH/dpr}   // whole-number pixels when that costs little size
 const st=$('stage');st.style.width=Math.floor(w)+'px';st.style.height=Math.floor(h)+'px';cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr)}
addEventListener('resize',resize);addEventListener('orientationchange',()=>setTimeout(resize,200));
TOUCH=matchMedia('(pointer: coarse)').matches||'ontouchstart' in window;if(TOUCH){document.body.classList.add('touch');$('padL').prepend($('sys'))}
function hero(){const h=$('hero');if(!h)return;const fake={ch:KF.C[0],p:{ch:KF.HERO,x:340,air:70,face:1,pose:KF.H.ufK.s,st:'atk',mt:.05,pre:0,inv:0,flash:0,isP:true,mv:KF.H.ufK,vx:0},foes:[{ch:KF.C[0],x:520,air:0,face:-1,pose:KF.C[0].moves[0].w,st:'atk',mt:0,pre:1,inv:0,flash:0,mv:KF.C[0].moves[0],vx:0}],proj:[],fire:[]};
 const keep=shake;shake=0;drawWorld(lctx,fake);snap();shake=keep;const c=h.getContext('2d');c.imageSmoothingEnabled=false;c.drawImage(lo,40,96,280,122,0,0,h.width,h.height)}
$('bStart').onclick=()=>{audioOn();sfx('pick');newRun(0)};$('bCont').onclick=()=>{audioOn();sfx('pick');newRun(GM.reach)};$('bHow').onclick=()=>show('how');$('bMoves').onclick=()=>{moveTable();show('moves')};$('howBack').onclick=menu;$('movesBack').onclick=menu;
$('overRetry').onclick=()=>{audioOn();const i=GM.idx;newRun(i)};$('overMenu').onclick=menu;$('endAgain').onclick=()=>{audioOn();GM.idx=0;GM.loop++;GM.lives=Math.max(GM.lives,2);startBout()};$('endMenu').onclick=menu;
$('quitBtn').onclick=menu;$('pauseBtn').onclick=()=>{if(MODE==='bout')togglePause()};
$('sndBtn').onclick=()=>{SOUND=!SOUND;MUSIC=SOUND;$('sndBtn').textContent='Sound: '+(SOUND?'on':'off');$('sndBtn').setAttribute('aria-pressed',SOUND);if(SOUND){audioOn();music(MODE==='bout'&&!paused)}else music(false)};
function advance(now){if(now-last>.25)last=now-.25;let n=0;while(now-last>=1/60&&n<12){tick(1/60);last+=1/60;n++}}
function frame(ts){advance(ts/1000);render();requestAnimationFrame(frame)}
/*HOOK*/
hero();menu();requestAnimationFrame(t=>{last=t/1000;requestAnimationFrame(frame)});
})();
