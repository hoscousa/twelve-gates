/* Ronin Road: drawing, sound, controls and screens. The rules live in RR (road.js). */
(()=>{'use strict';
const $=id=>document.getElementById(id),cv=$('game'),g=cv.getContext('2d');
/* The world is 224 units tall and as wide as the screen allows. GY is the line the travellers' feet stand on. */
const W=256,VH=224,GY=178,STEP=1/60;
let VW=256,S=3,VS=224,YO=0,VB=224;
const UI="system-ui,-apple-system,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif";
const SV={stage:null,carry:null,best:0,sound:1,won:0};
try{Object.assign(SV,JSON.parse(localStorage.getItem('roninroad1')||'{}'))}catch(e){}
const save=()=>{try{localStorage.setItem('roninroad1',JSON.stringify(SV))}catch(e){}};
const hash=n=>{n=(n^61)^(n>>>16);n=n+(n<<3);n=n^(n>>>4);n=Math.imul(n,0x27d4eb2d);return (n^(n>>>15))>>>0};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,ease=t=>t<0?0:t>1?1:t*t*(3-2*t);

/* ---------- sound: small synthesised effects and a plucked five-note tune ---------- */
let AC=null,NB=null;
function audioOn(){if(!SV.sound)return;if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return}}if(AC.state!=='running')AC.resume()}
function tone(f0,f1,d,type,vol,at){if(!AC||!SV.sound)return;const t=AC.currentTime+(at||0),o=AC.createOscillator(),gn=AC.createGain();o.type=type||'triangle';o.frequency.setValueAtTime(f0,t);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+d);
 gn.gain.setValueAtTime(vol||.08,t);gn.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(gn);gn.connect(AC.destination);o.start(t);o.stop(t+d+.02)}
function noise(d,vol,fc,at,hp){if(!AC||!SV.sound)return;if(!NB){NB=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const a=NB.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}
 const t=AC.currentTime+(at||0),s=AC.createBufferSource(),f=AC.createBiquadFilter(),gn=AC.createGain();s.buffer=NB;f.type=hp?'highpass':'lowpass';f.frequency.value=fc||1200;gn.gain.setValueAtTime(vol||.12,t);gn.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(f);f.connect(gn);gn.connect(AC.destination);s.start(t);s.stop(t+d+.02)}
const PENTA=[294,330,392,440,494,588,660,784];
const pluck=(i,at,v)=>{tone(PENTA[i],PENTA[i]*.995,.5,'triangle',v||.07,at);tone(PENTA[i]*2,PENTA[i]*2,.12,'sine',.02,at)};
const SFX={
 ui(){pluck(4,0,.05)},bow(){pluck(1,0,.05);pluck(3,.1,.04)},good(){pluck(3);pluck(5,.09);pluck(6,.18)},bad(){tone(196,147,.4,'sawtooth',.06);tone(139,104,.45,'sawtooth',.05,.08)},
 coin(){tone(1568,1568,.07,'square',.04);tone(2093,2093,.16,'square',.04,.06)},lose(){tone(300,180,.3,'triangle',.07)},eat(){pluck(2);pluck(4,.12);pluck(5,.24);pluck(7,.36)},
 draw(){noise(.18,.09,3500,0,1);tone(1800,3200,.16,'sine',.03)},sheathe(){noise(.12,.06,2500,0,1);tone(900,500,.1,'sine',.03,.08)},
 swing(){noise(.13,.1,1800,0,1)},eswing(){noise(.15,.08,1200,0,1)},whiff(){},hit(){noise(.1,.16,900);tone(180,80,.14,'sawtooth',.08)},clang(){tone(2400,2300,.2,'square',.05);tone(3150,3000,.28,'triangle',.05);noise(.06,.1,5000,0,1)},
 kill(){noise(.22,.14,700);tone(140,50,.35,'sawtooth',.08)},hurt(){noise(.16,.18,600);tone(220,110,.2,'square',.07)},die(){[5,4,2,1,0].forEach((n,i)=>pluck(n,i*.16,.08))},
 jump(){tone(300,520,.12,'triangle',.05)},land(){noise(.06,.07,400)},fall(){tone(500,90,.5,'triangle',.08)},chop(){noise(.12,.14,1400);tone(300,150,.1,'triangle',.06)},
 ambush(){noise(.25,.1,2600,0,1);tone(700,1400,.12,'square',.05)},reveal(){tone(500,1100,.14,'square',.06);noise(.2,.08,3000,0,1)},alarm(){tone(660,660,.09,'square',.05);tone(520,520,.14,'square',.05,.1)},
 say(){tone(880,880,.03,'sine',.025)},path(){pluck(2);pluck(5,.12)},shame(){[4,3,1,0].forEach((n,i)=>tone(PENTA[n]/2,PENTA[n]/2,.7,'triangle',.08,i*.3))},
 win(){[0,2,4,5,7,5,7].forEach((n,i)=>pluck(n,i*.15,.09))},stage(){[0,3,4,6].forEach((n,i)=>pluck(n,i*.14,.07))}};
const sfx=n=>{if(SFX[n])SFX[n]()};

/* ---------- small drawing helpers ---------- */
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function layer(w,h,sc,draw){const c=document.createElement('canvas');c.width=Math.round(w*sc);c.height=Math.round(h*sc);const x=c.getContext('2d');x.scale(sc,sc);draw(x);return c}
function seeded(n){let s=n>>>0;return ()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
function poly(c,pts,fill){c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.closePath();if(fill){c.fillStyle=fill;c.fill()}}
function oval(c,x,y,rx,ry,fill,rot){c.beginPath();c.ellipse(x,y,rx,ry,rot||0,0,7);if(fill){c.fillStyle=fill;c.fill()}}
function line(c,x0,y0,x1,y1,col,w){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke()}
function big(c,s,x,y,sz,col,al){c.font='italic 900 '+sz+'px '+UI;c.textAlign=al||'center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=sz*.24;c.strokeStyle='rgba(8,12,28,.9)';c.strokeText(s,x,y);c.fillStyle=col;c.fillText(s,x,y)}
function label(c,s,x,y,sz,col,al,w){c.font=(w||800)+' '+sz+'px '+UI;c.textAlign=al||'left';c.textBaseline='alphabetic';c.fillStyle=col;c.fillText(s,x,y)}

/* ---------- the six places on the road ---------- */
const TH={
 field:{sky:['#3477d8','#96cdf8','#fdeccb'],sun:[.8,30],far:'peak',mid:'farms',road:['#d2ac74','#b38c56'],verge:'#5aa846',dark:'#3e8a36',haze:'255,238,205'},
 village:{sky:['#e99a5a','#f6cc8c','#fdeed2'],sun:[.22,58],far:'hills',mid:'houses',road:['#c9a67c','#a8865c'],verge:'#86a04c',dark:'#63803a',haze:'255,226,190'},
 bamboo:{sky:['#4f927a','#a6d2ae','#e6f3d6'],far:'canes2',mid:'canes',road:['#9a9462','#77744a'],verge:'#4f8a3c',dark:'#356a2c',haze:'220,240,210'},
 snow:{sky:['#7fa6d1','#cadded','#f6f9fc'],far:'peaks',mid:'pines',road:['#f1f5f9','#cdd9e6'],verge:'#e3ebf3',dark:'#b9c8d8',haze:'240,246,252',snow:1},
 night:{sky:['#080c28','#19224e','#3a3c70'],moon:1,far:'hills',mid:'houses',road:['#50506a','#36364e'],verge:'#34463e',dark:'#243430',haze:'90,100,160',night:1},
 dusk:{sky:['#33204f','#c4506a','#f8b06a'],sun:[.5,74],far:'peaks',mid:'camp',road:['#8f6e58','#6c5040'],verge:'#6a6238',dark:'#4c4628',haze:'250,170,120'},
 dojo:{sky:['#3a2a20','#5a4030','#6a4c38'],far:'hall',mid:'none',road:['#b88a58','#96703f'],verge:'#7a5a34',dark:'#5e4426',haze:'0,0,0',indoor:1}};
let LS=0,LK='',LT='',L_FAR,L_MID,L_SKY,L_FORE;
function paintSky(c,w,th){let gr=c.createLinearGradient(0,-YO,0,GY);th.sky.forEach((s,i)=>gr.addColorStop(i/2,s));c.fillStyle=gr;c.fillRect(0,-YO-1,w,GY+YO+3);
 if(th.sun){const sx=w*th.sun[0];gr=c.createRadialGradient(sx,th.sun[1],2,sx,th.sun[1],80);gr.addColorStop(0,'rgba(255,252,232,.98)');gr.addColorStop(.11,'rgba(255,244,205,.62)');gr.addColorStop(1,'rgba(255,240,190,0)');c.fillStyle=gr;c.fillRect(0,-YO,w,GY+YO)}
 if(th.moon){const sx=w*.74;gr=c.createRadialGradient(sx,34,8,sx,34,60);gr.addColorStop(0,'rgba(220,230,255,.5)');gr.addColorStop(1,'rgba(220,230,255,0)');c.fillStyle=gr;c.fillRect(0,-YO,w,GY+YO);oval(c,sx,34,10,10,'#f2f4ff');oval(c,sx+4,31,8.5,8.5,th.sky[0]);
  const rnd=seeded(4);c.fillStyle='#fff';for(let i=0;i<90;i++){c.globalAlpha=.3+rnd()*.7;c.fillRect(rnd()*w,-YO+rnd()*(100+YO),.7,.7)}c.globalAlpha=1}}
function buildLayers(th,name){
 const key=cv.width+'x'+cv.height+name;if(key!==LK){LK=key;L_SKY=document.createElement('canvas');L_SKY.width=cv.width;L_SKY.height=Math.ceil((GY+YO+2)*S);const x=L_SKY.getContext('2d');x.setTransform(S,0,0,S,0,YO*S);paintSky(x,VW+1,th)}
 const sc=clamp(S,1.5,6);if(Math.abs(sc-LS)<.01&&LT===name)return;LS=sc;LT=name;const TAU=Math.PI*2/512,N=th.night;
 const ridge=(x,a,b,d)=>Math.sin(x*TAU*2+a)*14+Math.sin(x*TAU*5+b)*7+Math.sin(x*TAU*11+d)*3;
 const haze=(c,y0,y1,a)=>{c.globalCompositeOperation='source-atop';const gr=c.createLinearGradient(0,y0,0,y1);gr.addColorStop(0,'rgba('+th.haze+',0)');gr.addColorStop(1,'rgba('+th.haze+','+a+')');c.fillStyle=gr;c.fillRect(0,y0,512,y1-y0);c.globalCompositeOperation='source-over'};
 const pine=(c,X,y,hgt,col,snow)=>{c.fillStyle='#4a3524';c.fillRect(X-.7,y-3,1.4,4);for(let k=0;k<3;k++){const w=hgt*(.42-k*.09),yy=y-2-k*hgt*.3;poly(c,[X-w,yy,X,yy-hgt*.5,X+w,yy],col);if(snow)poly(c,[X-w*.6,yy-hgt*.2,X,yy-hgt*.5,X+w*.6,yy-hgt*.2],'#f4f8fc')}};
 /* far: 512 by 120, its bottom edge on the horizon */
 L_FAR=layer(512,120,sc,c=>{const rnd=seeded(31);
  if(th.far==='hall'){for(let i=0;i<8;i++){c.fillStyle=i&1?'#6b4a32':'#74523a';c.fillRect(i*64,0,64,120);c.fillStyle='#3e2a1c';c.fillRect(i*64,0,2.5,120)}c.fillStyle='#3e2a1c';c.fillRect(0,38,512,3);c.fillRect(0,96,512,4);
   for(let i=0;i<4;i++){const x=40+i*128;c.fillStyle='#f3ead6';c.fillRect(x,48,22,40);c.fillStyle='#8a2a22';c.fillRect(x,48,22,2);c.fillRect(x,86,22,2);c.strokeStyle='#1c1a18';c.lineWidth=1.6;c.beginPath();c.moveTo(x+11,54);c.quadraticCurveTo(x+4,64,x+12,70);c.quadraticCurveTo(x+18,76,x+9,82);c.stroke()}return}
  if(th.far==='peak'||th.far==='peaks'){const many=th.far==='peaks',cols=N?['#252c52','#1c2244']:name==='dusk'?['#6a3f6a','#4e2f58']:name==='snow'?['#a9bfd9','#8fa9c8']:['#a3b8e6','#8198d2'];
   c.fillStyle=cols[0];c.beginPath();c.moveTo(0,120);for(let x=0;x<=512;x+=2)c.lineTo(x,74-ridge(x,1,2,3));c.lineTo(512,120);c.fill();
   const pk=many?[[90,24,70],[250,10,95],[400,30,64]]:[[300,8,110]];for(const [px,py,pw] of pk){poly(c,[px-pw,104,px-pw*.18,py+12,px,py,px+pw*.2,py+14,px+pw,104],cols[1]);poly(c,[px-pw*.3,py+30,px-pw*.18,py+12,px,py,px+pw*.2,py+14,px+pw*.34,py+32,px+pw*.12,py+24,px,py+34,px-pw*.12,py+22],name==='dusk'?'#f6c9a6':'#f6f9ff')}
   c.fillStyle=cols[1];c.beginPath();c.moveTo(0,120);for(let x=0;x<=512;x+=2)c.lineTo(x,92-ridge(x,4,1,5)*.7);c.lineTo(512,120);c.fill();haze(c,50,120,.45)}
  else if(th.far==='hills'){const cols=N?['#1a2046','#141a3a']:['#c79a72','#a98a5c'];for(let k=0;k<2;k++){c.fillStyle=cols[k];c.beginPath();c.moveTo(0,120);for(let x=0;x<=512;x+=2)c.lineTo(x,64+k*22-ridge(x,k*3+1,k+2,3)*(1-k*.3));c.lineTo(512,120);c.fill()}
   for(let i=0;i<40;i++){const x=rnd()*512;pine(c,x,96+rnd()*10,8+rnd()*6,N?'#0f1630':'#6f8a48')}haze(c,40,120,.4)}
  else{for(let k=0;k<70;k++){const x=rnd()*512,w=1.6+rnd()*1.6;c.fillStyle=k&1?'#9cc79a':'#86b98a';c.fillRect(x,0,w,120);c.fillStyle='rgba(255,255,255,.25)';for(let y=10+rnd()*20;y<120;y+=18+rnd()*8)c.fillRect(x,y,w,.6)}haze(c,0,120,.5)}});
 /* middle: 512 by 96, standing just behind the road */
 L_MID=layer(512,96,sc,c=>{const rnd=seeded(77);
  if(th.mid==='none')return;
  if(th.mid==='farms'){c.fillStyle='#6db45a';c.beginPath();c.moveTo(0,96);for(let x=0;x<=512;x+=2)c.lineTo(x,58-Math.sin(x*TAU*2+1)*8-Math.sin(x*TAU*5)*3);c.lineTo(512,96);c.fill();
   c.fillStyle='#58a24c';c.fillRect(0,74,512,22);for(let i=0;i<9;i++){c.fillStyle=i&1?'#7fc4d8':'#9ad2a0';poly(c,[i*60-6,80,i*60+44,80,i*60+52,94,i*60-14,94]);c.fill();c.fillStyle='rgba(255,255,255,.3)';c.fillRect(i*60,85,40,.7)}
   for(let i=0;i<4;i++){const x=50+i*128+rnd()*30;c.fillStyle='#e9dcc0';c.fillRect(x,56,22,12);poly(c,[x-5,57,x+11,45,x+27,57],'#b78a4a');c.fillStyle='#5a4028';c.fillRect(x+8,61,5,7)}
   for(let i=0;i<10;i++){const x=rnd()*512,y=60+rnd()*14;for(const dx of[0,-512,512]){c.fillStyle='#5a4028';c.fillRect(x+dx-.8,y-10,1.6,12);oval(c,x+dx,y-13,7,6,'#4c9a45');oval(c,x+dx-4,y-10,5,5,'#5aa84e');oval(c,x+dx+4,y-10,5,4.5,'#418a3d')}}return}
  if(th.mid==='houses'){c.fillStyle=N?'#1a2238':'#9fae6a';c.fillRect(0,80,512,16);
   for(let i=0;i<7;i++){const x=6+i*73+rnd()*8,w=52+rnd()*14,hh=30+rnd()*12,y=84-hh,wall=N?'#262c44':['#efe3c8','#e6d7b6','#f3ead4'][i%3],roof=N?'#12162a':['#4e5568','#7a4a34','#5a5f52'][i%3];
    c.fillStyle=wall;c.fillRect(x,y,w,hh);c.fillStyle=N?'#1a1f34':'#6a4a30';c.fillRect(x,y,2,hh);c.fillRect(x+w-2,y,2,hh);c.fillRect(x,y+hh*.45,w,1.6);
    poly(c,[x-8,y+2,x+6,y-13,x+w-6,y-13,x+w+8,y+2],roof);c.fillStyle='rgba(255,255,255,.12)';c.fillRect(x+4,y-12,w-8,1.2);
    const lit=N?rnd()<.45:false;c.fillStyle=N?(lit?'#ffcf6a':'#10142a'):'#3b2a1c';c.fillRect(x+w*.14,y+hh*.55,w*.26,hh*.4);c.fillStyle=N?(rnd()<.4?'#ffcf6a':'#10142a'):'#f8f0dc';c.fillRect(x+w*.55,y+8,w*.3,hh*.28);
    c.strokeStyle=N?'#0c1022':'#6a4a30';c.lineWidth=.7;c.strokeRect(x+w*.55,y+8,w*.3,hh*.28);line(c,x+w*.7,y+8,x+w*.7,y+8+hh*.28,N?'#0c1022':'#6a4a30',.7);
    if(!N||lit){c.fillStyle=['#c8463a','#2f5fae','#3f8a55'][i%3];for(let k=0;k<3;k++)c.fillRect(x+w*.14+k*(w*.09),y+hh*.5,w*.075,7)}
    oval(c,x+w*.48,y+hh*.5,2.2,3,N?'#ffb84a':'#e8503c');if(N&&lit){const gr=c.createRadialGradient(x+w*.48,y+hh*.5,1,x+w*.48,y+hh*.5,16);gr.addColorStop(0,'rgba(255,190,90,.5)');gr.addColorStop(1,'rgba(255,190,90,0)');c.fillStyle=gr;c.fillRect(x+w*.48-16,y+hh*.5-16,32,32)}}return}
  if(th.mid==='canes'){for(let k=0;k<54;k++){const x=rnd()*512,w=2.4+rnd()*2.6,col=['#4f9a4a','#3f8a40','#63ad57','#2f7436'][k&3];for(const dx of[0,-512,512]){c.fillStyle=col;c.fillRect(x+dx,0,w,96);c.fillStyle='rgba(255,255,255,.22)';c.fillRect(x+dx,0,w*.3,96);c.fillStyle='rgba(20,50,20,.45)';for(let y=(k*7)%19;y<96;y+=19)c.fillRect(x+dx-.3,y,w+.6,.9)}
    if(k%3===0)for(let j=0;j<4;j++){const y=8+rnd()*50;c.fillStyle='#56a64e';c.beginPath();c.ellipse(x+w+5,y,6,1.4,.5-rnd(),0,7);c.fill()}}return}
  if(th.mid==='pines'){c.fillStyle='#e6edf4';c.beginPath();c.moveTo(0,96);for(let x=0;x<=512;x+=2)c.lineTo(x,70-Math.sin(x*TAU*3)*7-Math.sin(x*TAU*7+1)*3);c.lineTo(512,96);c.fill();
   for(let i=0;i<34;i++){const x=rnd()*512,hgt=20+rnd()*22,y=78+rnd()*12;for(const dx of[0,-512,512])pine(c,x+dx,y,hgt,i&1?'#2f5f48':'#3a6f54',1)}return}
  if(th.mid==='camp'){c.fillStyle='#4a3a30';c.fillRect(0,78,512,18);for(let x=0;x<512;x+=7){c.fillStyle=(x/7)&1?'#5e4632':'#6c5238';poly(c,[x,84,x,52+((x*13)%7),x+3.4,47+((x*13)%7),x+6.8,52+((x*13)%7),x+6.8,84]);c.fill()}
   for(let i=0;i<4;i++){const x=40+i*128;poly(c,[x-30,84,x,50,x+30,84],i&1?'#d8c9a6':'#c9b890');poly(c,[x-6,84,x,62,x+6,84],'#3a2c22');line(c,x,50,x,36,'#3a2c22',1);poly(c,[x,36,x+13,40,x,45],'#a8242a')}
   for(let i=0;i<3;i++){const x=104+i*150,gr=c.createRadialGradient(x,78,1,x,78,30);gr.addColorStop(0,'rgba(255,170,60,.75)');gr.addColorStop(1,'rgba(255,120,40,0)');c.fillStyle=gr;c.fillRect(x-30,48,60,48);poly(c,[x-3,84,x,70,x+3,84],'#ffd27a')}}});
 /* near: 512 by 48, dark shapes close to the eye */
 L_FORE=th.indoor?null:layer(512,48,sc,c=>{const rnd=seeded(211),base=name==='snow'?'#dfe8f2':N?'#0c1220':name==='dusk'?'#2a1c26':name==='bamboo'?'#1f4a26':name==='village'?'#4a5a2a':'#2f6a2c',tip=name==='snow'?'#ffffff':N?'#16203a':name==='dusk'?'#4a2c34':name==='bamboo'?'#3a7a36':name==='village'?'#6a7c38':'#4c9440';
  for(let i=0;i<26;i++){const x=rnd()*512,big=rnd()<.35,hgt=(big?26:12)+rnd()*12,n=5+((rnd()*5)|0);for(const dx of[0,-512,512]){
    if(name==='snow'){oval(c,x+dx,50,22+hgt,8+hgt*.35,base);oval(c,x+dx-6,47,10+hgt*.4,4,tip);if(big)for(let k=0;k<3;k++)line(c,x+dx+k*3-3,42-hgt*.3,x+dx+k*4-5,26-hgt*.4,'#8a7a66',.8);continue}
    for(let k=0;k<n;k++){const a=(k/(n-1)-.5)*1.5,l=hgt*(.6+((k*37)%10)/25),bx=x+dx+(k-n/2)*1.6;c.fillStyle=k&1?base:tip;c.beginPath();c.moveTo(bx-1.6,49);c.quadraticCurveTo(bx+Math.sin(a)*l*.35,49-l*.6,bx+Math.sin(a)*l,49-Math.cos(a)*l);c.quadraticCurveTo(bx+Math.sin(a)*l*.3+1.5,49-l*.5,bx+1.6,49);c.fill()}
    if(name==='field'&&i%3===0){for(let k=0;k<3;k++){const fx=x+dx-6+k*6,fy=49-hgt*.7-k*2;line(c,fx,49,fx,fy,'#2f6a2c',.7);oval(c,fx,fy,2.1,2.1,['#ffd75a','#ff8fb0','#fff']  [k]);oval(c,fx,fy,.8,.8,'#c8761e')}}
    if(name==='bamboo'&&big){c.fillStyle='#2c6a30';for(let k=0;k<4;k++){c.beginPath();c.ellipse(x+dx+k*5-8,49-hgt*.8+k*3,9,2.2,-.5+k*.35,0,7);c.fill()}}}}
  const gr=c.createLinearGradient(0,10,0,48);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,N?'rgba(0,0,10,.35)':'rgba(0,0,0,.16)');c.globalCompositeOperation='source-atop';c.fillStyle=gr;c.fillRect(0,0,512,48);c.globalCompositeOperation='source-over'})}

/* ---------- people ----------
   Every traveller is built from the same jointed figure: legs, a robe, two arms, a head and perhaps a sword.
   LOOKS says which animal they are and what they wear. A pose says where the hands and blade are. */
const LOOKS={
 hero:null,
 /* masterless swordsmen met on the road */
 r_crane:{sp:'crane',fur:'#f4f2ec',robe:'#6f7a8c',trim:'#f1e6cf',legs:'#3a3f4c',sword:1,long:1,sc:1.08},
 r_bear:{sp:'bear',fur:'#7a5234',robe:'#4f6a4a',trim:'#e6d9b8',legs:'#2e3a2c',hat:'kasa',sword:1,wide:1,sc:1.18},
 r_stag:{sp:'stag',fur:'#b98a5a',robe:'#7a4a34',trim:'#f1e6cf',legs:'#3e2c22',sword:1},
 r_toad:{sp:'frog',fur:'#8a7a4a',robe:'#3f5a7a',trim:'#d9d2b8',legs:'#2a3444',hat:'kasa',sword:1,wide:1},
 r_fox:{sp:'fox',fur:'#c8642a',robe:'#5a4a7a',trim:'#f1e6cf',legs:'#2e2a40',hat:'knot',sword:1,tail:'bushy'},
 r_tiger:{sp:'tiger',fur:'#e89a3a',robe:'#2c2c34',trim:'#c8a23a',legs:'#1c1c24',sword:1,wide:1,long:1,sc:1.1},
 r_crow:{sp:'crow',fur:'#22222c',robe:'#5a5f6c',trim:'#b0362e',legs:'#2a2c36',hat:'kasa',sword:1,scarf:1},
 r_ox:{sp:'ox',fur:'#6a4a3a',robe:'#8a6a3a',trim:'#f1e6cf',legs:'#3a2c22',sword:1,wide:1,sc:1.2},
 /* swords for hire */
 x_weasel:{sp:'weasel',fur:'#b9895a',robe:'#3e3a34',trim:'#b0362e',legs:'#2a2620',hat:'band',sword:1,scarf:1},
 x_rat:{sp:'rat',fur:'#8a8a94',robe:'#5a4a3a',trim:'#3a3024',legs:'#3a3028',hat:'band',sword:1,short:1,sc:.92},
 peasant:{sp:'frog',fur:'#7fb55a',robe:'#9a7a52',trim:'#c9b08a',legs:'#6a5238',hat:'kasa'},
 monk:{sp:'tortoise',fur:'#9aa56a',robe:'#e08a2a',trim:'#f6d27a',legs:'#b86a1e',beads:1,staff:1},
 samurai:{sp:'dog',fur:'#dba560',robe:'#5c6f8f',trim:'#e9edf5',legs:'#2e3444',hat:'knot',sword:1,wide:1},
 lord:{sp:'cat',fur:'#f1ece4',robe:'#6a3fa0',trim:'#f3c94a',legs:'#3a2460',hat:'tall',sword:1,wide:1},
 guard:{sp:'dog',fur:'#8a6a4a',robe:'#8a2f2a',trim:'#2a2c3a',legs:'#2a2c3a',hat:'jingasa',sword:1,armor:1},
 toll:{sp:'dog',fur:'#c9a070',robe:'#3f6a5a',trim:'#e9edf5',legs:'#2e3444',hat:'jingasa',sword:1},
 ninja:{sp:'hood',fur:'#e2b98a',robe:'#1d2238',trim:'#3a4266',legs:'#1d2238',sword:1,short:1},
 bandit:{sp:'boar',fur:'#8a5a3c',robe:'#6a5a3a',trim:'#3a3024',legs:'#4a3a2a',hat:'band',sword:1,rough:1},
 hunter:{sp:'wolf',fur:'#8f95a3',robe:'#4a4a52',trim:'#b0362e',legs:'#30303a',hat:'kasa',sword:1,scarf:1},
 captain:{sp:'wolf',fur:'#3a3c48',robe:'#1e2030',trim:'#c8a23a',legs:'#14151f',hat:'crest',sword:1,armor:1,long:1},
 ogre:{sp:'oni',fur:'#c8483a',robe:'#d9a83a',trim:'#3a2a1a',legs:'#c8483a',club:1,bare:1,sc:1.6},
 keeper:{sp:'cat',fur:'#e8b47a',robe:'#3f7a6a',trim:'#f3ead6',legs:'#2e4a44',apron:1},
 gambler:{sp:'monkey',fur:'#9a6a44',robe:'#a8362e',trim:'#f1d27a',legs:'#3a2a24',hat:'band',sit:1},
 captive:{sp:'fox',fur:'#e8853a',robe:'#f1e6cf',trim:'#c8463a',legs:'#c8463a',sc:.68,tail:'bushy'}};
/* the ronin you can play. They differ in looks only: every one walks, bows and cuts alike. */
const HEROES=[
 {id:'badger',name:'Honey Badger',note:'Wandering ronin',L:{sp:'badger',fur:'#25222a',robe:'#3d4460',trim:'#ece4d2',legs:'#1c1d28',hat:'band',band:'#c8362e',sash:'#c8362e',sword:1,two:1,tail:'brush'}},
 {id:'iron',name:'Iron Badger',note:'Armoured samurai',L:{sp:'badger',fur:'#25222a',robe:'#211f29',trim:'#d4ad42',legs:'#2c2d3e',hat:'kabuto',sash:'#c8362e',lace:'#b3262b',armor:1,sword:1,tail:'brush',tailf:'#aeb2bb',tailc:'#eceef2'}},
 {id:'fox',name:'Ember Fox',note:'Swift duellist',L:{sp:'fox',fur:'#d9772e',robe:'#27262f',trim:'#ece4d2',legs:'#1b1b23',hat:'band',band:'#c8362e',sash:'#c8362e',sword:1,two:1,tail:'bushy'}},
 {id:'wolf',name:'Grey Wolf',note:'Old campaigner',L:{sp:'wolf',fur:'#9aa0ae',robe:'#2f4f96',trim:'#f1e6cf',legs:'#2a2c3a',hat:'kasa',sword:1,tail:'bushy'}}];
function pickHero(id){const H=HEROES.find(q=>q.id===id)||HEROES[0];SV.hero=H.id;LOOKS.hero=H.L;return H}
pickHero(SV.hero);
const INK='#1d1722';let BLINK=false;
function head(c,L,x,y,mood){const f=L.fur,dk='rgba(0,0,0,.35)';c.save();c.translate(x,y);
 oval(c,0,L.sp==='frog'?1:0,L.sp==='frog'||L.sp==='oni'?8.3:7.2,L.sp==='oni'?7.7:L.sp==='frog'?5.9:6.8,INK);
 const eye=(ex,ey,r)=>{if(BLINK){line(c,ex-1.3,ey+.2,ex+1.4,ey+.2,'#16161c',.75);return}oval(c,ex,ey,r||1.25,r||1.25,'#fff');oval(c,ex+.35,ey,(r||1.25)*.55,(r||1.25)*.6,'#16161c');if(mood==='fierce')poly(c,[ex-1.8,ey-2.2,ex+1.9,ey-.9,ex+1.9,ey-1.7,ex-1.8,ey-3],'#16161c')};
 switch(L.sp){
  case 'tanuki':oval(c,-4.2,-5.4,2.3,2.3,'#6a4a32');oval(c,2.6,-6,2.3,2.3,'#6a4a32');oval(c,0,0,6.6,6.1,f);oval(c,3.6,2.2,4,3,'#f3e2c6');poly(c,[-2.5,-3.2,5.8,-2.6,6.3,.6,2,1.6,-2.5,.2],'#4c3828');eye(2.6,-1);oval(c,6.5,1.5,1.2,1,'#1c1410');break;
  case 'badger':oval(c,-4.4,-4.8,2,2,'#1a181c');oval(c,2.2,-5.8,1.8,1.8,'#1a181c');oval(c,0,0,6.6,6.1,'#1f1c22');c.save();c.beginPath();c.ellipse(0,0,6.6,6.1,0,0,7);c.clip();poly(c,[-8,-8,8,-8,8,-2.8,3,-2,-8,-.4],'#ece9e2');poly(c,[-8,-.4,3,-2,8,-2.8,8,-2,3,-1.1,-8,.6],'#aaa69e');c.restore();oval(c,4.6,2.5,3.5,2.5,'#2e2a31');eye(2.9,-.1,1.3);oval(c,7.5,1.8,1.25,1,'#0a090b');line(c,4.6,3.9,7.4,3.6,'rgba(255,255,255,.25)',.45);break;
  case 'crane':poly(c,[-4.6,1,-1,2.6,-2.4,6.4,-5.2,4.6],'#2a2a30');oval(c,0,0,5.8,5.7,f);oval(c,.4,-4.1,3.7,2,'#c8362e');poly(c,[4,-1.4,15,1.3,4,2.8],'#d9b45a');line(c,5,.9,13.4,1.3,'rgba(0,0,0,.3)',.4);eye(2.2,-.9,1.15);break;
  case 'bear':oval(c,-4.8,-5,2.7,2.7,f);oval(c,-4.8,-5,1.4,1.4,'#3a2416');oval(c,3,-6,2.5,2.5,f);oval(c,0,0,6.9,6.4,f);oval(c,5,2.3,3.9,3,'#d9b58a');oval(c,7.9,.9,1.5,1.2,'#1c1410');eye(2.4,-1.6,1.1);line(c,5.4,3.7,8,3.3,dk,.5);break;
  case 'stag':{c.strokeStyle='#efe2c6';c.lineWidth=1.15;c.lineCap='round';for(const q of[-1,1]){const bx=q<0?-2.6:1.4;c.beginPath();c.moveTo(bx,-5);c.lineTo(bx+q*1.4-1,-11);c.lineTo(bx+q*3-2,-14.6);c.moveTo(bx+q*1.4-1,-11);c.lineTo(bx+q*4.6,-11.6);c.moveTo(bx+q*.8-.5,-8);c.lineTo(bx-q*1.6-2.4,-10);c.stroke()}
   poly(c,[-5.4,-2.4,-9.4,-5,-4,-5.2],f);oval(c,0,0,6,5.9,f);poly(c,[1.5,-1.2,10,1,9.6,4.2,2,5],f);poly(c,[3,3.5,9.2,3.7,8.8,4.7,3,5.1],'#f3e6d0');oval(c,9.5,2.2,1.5,1.4,'#2a1c14');eye(2.6,-1.4,1.3);break}
  case 'tiger':poly(c,[-5.6,-2,-4.8,-8.6,-1,-4.8],f);poly(c,[.6,-5,3.2,-9,5.2,-3],f);oval(c,0,0,6.6,6.1,f);oval(c,4.4,2.5,3.4,2.5,'#fff6e6');eye(2.4,-1.4);oval(c,6.9,1.5,1,.8,'#e88a8a');for(const q of[[-5.8,-1,-3,-.4],[-5.6,1.7,-3,1.4],[-2.6,-5.8,-1.8,-3.4],[.3,-6,.1,-3.8],[-4.4,3.7,-2.4,2.9]])line(c,q[0],q[1],q[2],q[3],'#2a1c14',1.05);break;
  case 'crow':poly(c,[-3,-5,-7.8,-7.6,-5.4,-3],f);oval(c,0,0,6.2,6,f);poly(c,[4,-1.8,12.4,1.4,4,3.3],'#3c3c48');line(c,5,1,11.4,1.5,'rgba(255,255,255,.25)',.4);eye(2.4,-1.2,1.3);line(c,-2.4,-4.2,2.6,-5,'rgba(130,150,255,.4)',.8);break;
  case 'ox':poly(c,[-4,-5,-8.6,-10.2,-2.4,-6.4],'#f3ead6');poly(c,[1.6,-6,6.6,-10.8,4.4,-4.6],'#f3ead6');oval(c,-5.9,-2.6,2.7,1.6,f);oval(c,0,0,6.8,6.3,f);oval(c,5.2,2.7,4.2,3.2,'#e6c9a8');oval(c,7,2,.8,1,'#4a2a1c');oval(c,7,3.9,.8,.9,'#4a2a1c');c.strokeStyle='#c8a23a';c.lineWidth=.75;c.beginPath();c.arc(7.8,4.7,1.5,0,Math.PI);c.stroke();eye(2.2,-1.6);break;
  case 'weasel':oval(c,-4.4,-5,1.7,1.7,f);oval(c,2,-5.8,1.6,1.6,f);oval(c,0,0,6.2,5.8,f);poly(c,[1,-.8,9.6,1.7,3,5,-3,5],'#f6ead6');poly(c,[0,-2.9,6.6,-1.9,6.8,-.4,0,-.8],'#4a3020');eye(2.8,-1.4,1.1);oval(c,9.3,1.7,1,.9,'#1c1410');break;
  case 'rat':oval(c,-4.6,-5,3.2,3.2,f);oval(c,-4.6,-5,2,2,'#e8a6a6');oval(c,2.6,-6.2,2.8,2.8,f);oval(c,2.6,-6.2,1.7,1.7,'#e8a6a6');oval(c,0,0,6,5.8,f);poly(c,[2,-1.5,10.8,1.6,2,4.7],f);oval(c,10.3,1.6,1.1,1,'#e88a8a');c.fillStyle='#fff';c.fillRect(7.2,3,1.3,1.9);eye(2.6,-1.4,1.2);break;
  case 'dog':poly(c,[-5.5,-2,-4.5,-9.5,-1,-4.6],f);poly(c,[.5,-5,3,-10,5,-3.6],f);oval(c,0,0,6.2,6,f);oval(c,5,2,4.4,2.9,'#f6e9d2');eye(2.4,-1.4);oval(c,8.6,1.2,1.2,1,'#1c1410');line(c,5,3.6,8,3.4,dk,.5);break;
  case 'wolf':poly(c,[-5.5,-2,-5,-10.5,-1,-4.6],f);poly(c,[.5,-5,2.6,-11,5,-3.6],f);oval(c,0,0,6.3,6,f);poly(c,[2,-.5,10.5,1,9.5,4,2,4.8],f);poly(c,[3,3,9.5,3.2,9.2,4.2,3,4.8],'#e6e6ea');eye(2.6,-1.6);oval(c,10.2,1.4,1.2,1,'#101014');line(c,-.5,-4.5,3,1,'rgba(255,255,255,.55)',.7);break;
  case 'cat':poly(c,[-5.6,-2,-4.6,-9,-1,-4.8],f);poly(c,[.6,-5,3.4,-9.4,5.2,-3],f);poly(c,[-4.6,-3.4,-4.2,-7.4,-2.2,-4.6],'#f2a6a0');oval(c,0,0,6.4,5.9,f);oval(c,4.2,2.2,3,2.2,'#fff');eye(2.4,-1.2);oval(c,6.4,1.3,.8,.6,'#e88a8a');c.strokeStyle=dk;c.lineWidth=.35;c.beginPath();c.moveTo(5,2.4);c.lineTo(10,1.4);c.moveTo(5,3);c.lineTo(10,3.6);c.stroke();break;
  case 'fox':poly(c,[-5.6,-2,-5,-10.5,-1,-4.8],f);poly(c,[.6,-5,3,-11,5.2,-3],f);poly(c,[-5,-8,-5,-10.5,-3.6,-8],'#2a2020');poly(c,[2.2,-9,3,-11,3.9,-8.4],'#2a2020');oval(c,0,0,6.4,5.9,f);poly(c,[1,1,9.5,2,3,5.6,-2,4.6],'#fff');eye(2.4,-1.2,1.5);oval(c,9.2,2,1,.9,'#1c1410');break;
  case 'frog':oval(c,0,1,7.6,5.2,f);oval(c,-2.6,-4.2,2.8,2.8,f);oval(c,3.4,-4.4,2.8,2.8,f);eye(-2.2,-4.4,1.6);eye(3.8,-4.6,1.6);oval(c,1,3.2,5.6,2.2,'#d7e8a8');c.strokeStyle='#3d6a2a';c.lineWidth=.6;c.beginPath();c.moveTo(-3,2);c.quadraticCurveTo(3,4.4,8,1.6);c.stroke();break;
  case 'tortoise':c.fillStyle=f;c.fillRect(-2.6,2,5,7);oval(c,.6,0,6,5.6,f);poly(c,[4,.6,8.6,1.6,4.4,4.2],'#c9c48a');eye(2.6,-1.4);c.strokeStyle='rgba(40,50,20,.5)';c.lineWidth=.45;c.beginPath();c.moveTo(-2,-3.4);c.lineTo(1.4,-4.2);c.moveTo(-3,3);c.lineTo(0,3.6);c.stroke();break;
  case 'boar':oval(c,-4.6,-4.6,2.2,2.6,f);oval(c,0,0,6.8,6.2,f);oval(c,6,2,3.6,3,'#b98a6a');oval(c,7.8,1.4,.7,.9,'#4a2a1c');oval(c,7.8,3,.7,.9,'#4a2a1c');poly(c,[3.6,4.6,4.6,.2,5.6,4.6],'#fffbe8');eye(2,-1.6);poly(c,[-6,-5,-3,-8,-1,-5.6,1,-8.4,3,-5.4],'#5a3a26');break;
  case 'monkey':oval(c,-5.6,.2,2.2,2.6,'#e2b98a');oval(c,0,0,6.2,6,f);oval(c,2.4,1,4.4,4.6,'#f0cf9f');eye(2,-1);eye(4.8,-1);c.strokeStyle='#6a3a24';c.lineWidth=.6;c.beginPath();c.arc(3.6,2.4,2,.3,2.6);c.stroke();break;
  case 'oni':poly(c,[-5,-5,-7.5,-12.5,-2,-6.5],'#f3ead6');poly(c,[2,-6.5,6.5,-12.5,5.2,-4.6],'#f3ead6');oval(c,0,0,7.6,7,f);poly(c,[-1,-3,7.5,-1.4,7.5,-3.4,-1,-5.4],'#5a1a14');eye(3.4,-1,1.5);poly(c,[1.2,3,7,3,6.4,5.4,1.8,5.6],'#3a0f0c');poly(c,[2,3,3,5.8,4,3],'#fffbe8');poly(c,[5,3,5.8,5.6,6.6,3],'#fffbe8');oval(c,7.2,1.4,1.4,1.1,'#8a2a22');break;
  case 'hood':oval(c,0,0,6.3,6.2,L.robe);poly(c,[-.5,-2.8,6.2,-2.2,6.2,.9,-.5,.9],f);eye(3,-1,1.3);poly(c,[.8,-3.3,5.6,-1.5,5.6,-2.5,.8,-4.2],'#12141f');poly(c,[-5.5,2,-9,5.5,-4.6,4.4],L.robe);break}
 switch(L.hat){
  case 'kasa':poly(c,[-11.5,-3.2,.4,-11.4,12,-3.2,.4,-5.4],L.sp==='wolf'?'#a8895a':'#d9bb7a');line(c,-11.5,-3.2,12,-3.2,'#8a6a3a',.7);line(c,.4,-11.4,.4,-5.4,'rgba(120,90,40,.5)',.4);break;
  case 'jingasa':poly(c,[-9.5,-3.6,0,-8.8,9.8,-3.6,0,-5],'#22242e');oval(c,2.4,-5.2,1.2,1.2,'#c8a23a');break;
  case 'tall':poly(c,[-3.4,-5,-2.4,-15,3.6,-15,4.2,-5],'#16161c');c.fillStyle='#16161c';c.fillRect(-5,-6,10.4,1.6);break;
  case 'knot':oval(c,-1.6,-7.2,1.6,2.4,'#2a2420');c.fillStyle='#2a2420';c.fillRect(-4.6,-6,7,1.5);break;
  case 'band':{const bc=L.band||L.trim,w=Math.sin(clock*6)*.8;c.fillStyle=bc;c.fillRect(-6.2,-4.2,12.4,1.7);poly(c,[-6,-4.2,-11,-2.8+w,-10.4,-1.2+w,-6,-2.6],bc);poly(c,[-6,-3.4,-9.6,.4+w,-8.4,1+w,-5.6,-2.4],bc);break}
  case 'kabuto':poly(c,[-7.6,-2.4,-12,2.8,-6.2,3.8,-4.4,-2.4],'#8f2026');line(c,-10.4,1.2,-5.6,1.7,'#d4ad42',.5);line(c,-8.8,-.6,-5,-.3,'#d4ad42',.5);
   poly(c,[-7.6,-2.2,-6.6,-7.6,-2,-10.2,3,-9.8,6.8,-6.6,8,-2.6,0,-3.7],INK);poly(c,[-7,-2.6,-6,-7.2,-2,-9.6,2.8,-9.2,6.2,-6.2,7.3,-3,0,-4.2],'#262430');line(c,-2.6,-9.2,-3.4,-3.9,'#d4ad42',.5);line(c,1.6,-9.3,2,-4,'#d4ad42',.5);
   poly(c,[1.6,-3.9,10,-2.8,9,-1.3,1.6,-2.2],'#15141b');c.strokeStyle=INK;c.lineWidth=2.4;c.lineCap='round';c.beginPath();c.moveTo(5,-6.6);c.quadraticCurveTo(10,-9,9,-14.4);c.moveTo(2.8,-7.8);c.quadraticCurveTo(.8,-12.4,-3.6,-14.8);c.stroke();c.strokeStyle='#e8c452';c.lineWidth=1.4;c.stroke();oval(c,4,-6.8,1.9,1.9,INK);oval(c,4,-6.8,1.4,1.4,'#e8c452');break;
  case 'crest':poly(c,[-7,-2.4,-5,-8,5,-8.4,7.6,-2.6,0,-4],'#1a1c28');poly(c,[-2,-8,0,-15,2.4,-8],L.trim);poly(c,[-7,-2.4,-10.5,1.5,-6.4,.6],'#1a1c28');c.fillStyle=L.trim;c.fillRect(-7,-3.2,14.6,1.2);break}
 c.restore()}
/* Every figure keeps a little memory of where its hands, feet and body were, so it moves smoothly from one pose
   to the next instead of jumping. Knees and elbows are worked out from where the feet and hands need to be. */
const SCALE=1.2,UP=3.4,LEG=11.4;
function ik(ax,ay,bx,by,l1,l2,dir){const dx=bx-ax,dy=by-ay,d=Math.max(.01,Math.min(Math.hypot(dx,dy),l1+l2-.01)),a=Math.atan2(dy,dx),k=Math.acos(clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1));return [ax+Math.cos(a+k*dir)*l1,ay+Math.sin(a+k*dir)*l1]}
function limb(c,pts,col,w){c.lineCap='round';c.lineJoin='round';c.beginPath();c.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.strokeStyle=INK;c.lineWidth=w+1.3;c.stroke();c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function shape(c,pts,fill){poly(c,pts,fill);c.strokeStyle=INK;c.lineWidth=.65;c.stroke()}
function rig(e){return e._g||(e._g={hx:3,hy:-18,h2x:-2,h2y:-16,blade:50,has:0,bend:0,lean:0,crouch:0,f1x:3.4,f1y:0,f2x:-3.4,f2y:0,bob:0,tail:0,tv:0,sl:0,blink:1+Math.random()*4,seed:Math.random()*9,stepN:0})}
function settle(e,P,dt,wx){const g=rig(e),k=1-Math.exp(-dt*(P.snap||15)),kf=1-Math.exp(-dt*24);
 const hand=P.hand||[3,-18],h2=P.hand2||[hand[0]-5,hand[1]+2],t={hx:hand[0],hy:hand[1],h2x:h2[0],h2y:h2[1],bend:P.bend||0,lean:P.lean||0,crouch:P.kneel?8.5+UP:P.sit?11.5+UP:P.air?2.5:P.wide?1.2:0};
 for(const q in t)g[q]+=(t[q]-g[q])*k;
 if(P.blade!=null){g.blade=g.has?g.blade+(P.blade-g.blade)*Math.min(1,k*1.6):P.blade;g.has=1}else g.has=0;
 /* feet: a real walking cycle, one foot planted while the other swings through */
 let f1,f2,bob=0;
 if(P.air){f1=[5,-5.5];f2=[-4.5,-2.5]}else if(P.kneel){f1=[6.5,0];f2=[-7,0]}else if(P.sit){f1=[8.5,0];f2=[5,0]}
 else if(P.moving){const Ls=P.run?31:19,lift=P.run?7.5:3.8,ph=((P.walk/Ls)%1+1)%1,foot=q=>{q=((q%1)+1)%1;if(q<.5)return [(.25-q)*Ls*.92+(P.run?2.5:.5),0];const u=(q-.5)/.5;return [(-.25+ease(u)*.5)*Ls*.92+(P.run?2.5:.5),-Math.sin(u*Math.PI)*lift]};
  f1=foot(ph);f2=foot(ph+.5);bob=Math.cos(ph*4*Math.PI)*(P.run?1.4:.75);
  const n=Math.floor(P.walk/Ls*2);if(n!==g.stepN){g.stepN=n;if(wx!=null&&P.run)parts.push({x:wx-4,y:GY-1,vx:-14,vy:-12,t:.32,c:'rgba(255,255,255,.4)',r:1.5,grow:1,g:0})}}
 else{f1=[3.6+(P.wide?3:0),0];f2=[-3.6-(P.wide?2.6:0),0];bob=Math.sin(clock*2.2+g.seed)*.35}
 g.f1x+=(f1[0]-g.f1x)*kf;g.f1y+=(f1[1]-g.f1y)*kf;g.f2x+=(f2[0]-g.f2x)*kf;g.f2y+=(f2[1]-g.f2y)*kf;g.bob+=(bob-g.bob)*kf;
 /* things that trail behind: the tail and the sleeves lag, then catch up */
 const want=(P.moving?(P.run?-.55:-.25):0)+(P.air?.5:0)-g.bend*.6;g.tv+=((want-g.tail)*60-g.tv*9)*dt;g.tail+=g.tv*dt;g.sl+=(((P.moving?(P.run?-2.4:-1):0))-g.sl)*kf;
 g.blink-=dt;if(g.blink<-.12)g.blink=2+Math.random()*3.5;
 const tr=g.tr||(g.tr=[]);for(const q of tr)q.t-=dt;while(tr.length&&tr[0].t<=0)tr.shift();
 if(g.has&&P.arc&&dt>0){const prev=g.pv;if(prev&&Math.abs(prev.a-g.blade)>3){const n=Math.min(8,Math.ceil(Math.abs(prev.a-g.blade)/9));for(let i=1;i<=n;i++){const u=i/n;tr.push({a:lerp(prev.a,g.blade,u),x:lerp(prev.x,g.hx,u),y:lerp(prev.y,g.hy,u),t:.16*(.6+.4*u),c:P.arc})}}g.pv={a:g.blade,x:g.hx,y:g.hy}}else g.pv=g.has?{a:g.blade,x:g.hx,y:g.hy}:null;
 return g}
function ribbon(c,g,len){const tr=g.tr;if(!tr||tr.length<2)return;for(let i=1;i<tr.length;i++){const p=tr[i-1],q=tr[i],al=clamp(q.t/.16,0,1),pa=p.a*Math.PI/180,qa=q.a*Math.PI/180,r0=len*.42,r1=len+1.5;
  c.globalAlpha=al*.8;c.fillStyle=q.c===2?'#ffd9c2':'#f2fbff';c.beginPath();c.moveTo(p.x+Math.cos(pa)*r0,p.y-Math.sin(pa)*r0);c.lineTo(p.x+Math.cos(pa)*r1,p.y-Math.sin(pa)*r1);c.lineTo(q.x+Math.cos(qa)*r1,q.y-Math.sin(qa)*r1);c.lineTo(q.x+Math.cos(qa)*r0,q.y-Math.sin(qa)*r0);c.fill();
  c.globalAlpha=al;c.strokeStyle=q.c===2?'#ff8a5a':'#9fe3ff';c.lineWidth=.9;c.beginPath();c.moveTo(p.x+Math.cos(pa)*r1,p.y-Math.sin(pa)*r1);c.lineTo(q.x+Math.cos(qa)*r1,q.y-Math.sin(qa)*r1);c.stroke()}c.globalAlpha=1}
function person(c,L,x,y,face,P,g,alpha){const sc=(L.sc||1)*SCALE;c.save();c.translate(x,y);c.scale(face*sc,sc);if(alpha!=null)c.globalAlpha=alpha;
 if(P.down){const d=P.down;c.translate(-3*d,-2.6*d-Math.sin(Math.min(1,d)*Math.PI)*3);c.rotate(-Math.PI/2*d)}
 c.translate(0,-UP);
 const hipY=-18.6+g.crouch+g.bob,bend=g.bend*1.15+g.lean,cb=Math.cos(bend),sb=Math.sin(bend),tr=(px,py)=>{const ry=py-hipY;return [px*cb-ry*sb,hipY+px*sb+ry*cb]};
 const robe=L.bare?L.fur:L.robe,hand=[g.hx,g.hy],h2=[g.h2x,g.h2y],legW=L.bare?5:6.3;
 /* back arm */
 const s2=tr(-2.6,-30),e2a=ik(s2[0],s2[1],h2[0],h2[1],7.8,7.8,1),e2b=ik(s2[0],s2[1],h2[0],h2[1],7.8,7.8,-1),e2=e2a[1]>e2b[1]?e2a:e2b;
 c.globalAlpha=(alpha==null?1:alpha);limb(c,[s2[0],s2[1],e2[0],e2[1],h2[0],h2[1]],robe,4.1);c.fillStyle='rgba(0,0,0,.2)';c.beginPath();c.arc(e2[0],e2[1],2.6,0,7);c.fill();
 /* back leg */
 const F1=g.f1y+UP,F2=g.f2y+UP,kB=P.kneel?[-1.5,hipY+8]:ik(-1.6,hipY,g.f2x,F2-1.8,LEG,LEG,-1);limb(c,[-1.6,hipY,kB[0],kB[1],g.f2x,F2-1.8],L.legs,legW);c.fillStyle='rgba(0,0,0,.22)';c.beginPath();c.arc(kB[0],kB[1],3,0,7);c.fill();
 oval(c,g.f2x+1.8,F2-1,3.6,1.6,INK);oval(c,g.f2x+1.8,F2-1.2,3,1.1,'#3a2a20');
 /* tail */
 if(L.tail){const br=L.tail==='brush',bu=L.tail==='bushy',tf=L.tailf||L.fur,TL=br?10:15,b=tr(-5.5,hipY-1.5),pts=[],n=br?5:7;for(let i=0;i<n;i++){const q=i/(n-1),ang=Math.PI*((br?1.02:bu?1.0:.93)-q*(br?.2:bu?.3:.42))+g.tail*(.5+q*.7)+Math.sin(clock*2.4+q*2)*.05;pts.push([b[0]+Math.cos(ang)*q*TL,b[1]-Math.sin(ang)*q*TL])}
  const rad=i=>(br?2.2:2.4)+Math.sin(i/(n-1)*Math.PI*.85)*(br?2:2.6);for(let i=n-1;i>=0;i--)oval(c,pts[i][0],pts[i][1],rad(i)+.7,rad(i)+.7,INK);for(let i=n-1;i>=0;i--)oval(c,pts[i][0],pts[i][1],rad(i),rad(i),tf);
  if(br){for(let i=1;i<n;i++)oval(c,pts[i][0]+.4,pts[i][1]-rad(i)*.45,rad(i)*.7,rad(i)*.42,L.tailc||'#d9d5cc')}
  else if(bu){oval(c,pts[n-1][0],pts[n-1][1],rad(n-1)*.95,rad(n-1)*.95,'#f6efe2');oval(c,pts[n-2][0]-.6,pts[n-2][1]-.4,rad(n-2)*.6,rad(n-2)*.6,'#f6efe2')}
  else{for(let i=2;i<n;i+=2)oval(c,pts[i][0],pts[i][1],rad(i)*.96,rad(i)*.5,'#5a3e2a',Math.atan2(pts[i][1]-pts[i-1][1],pts[i][0]-pts[i-1][0])+Math.PI/2);oval(c,pts[n-1][0],pts[n-1][1],rad(n-1)*.8,rad(n-1)*.8,'#3e2a1e')}}
 /* scabbard */
 if(L.two){const q=tr(-1.6,-18.2);limb(c,[q[0]+2,q[1],q[0]-10,q[1]+7+g.sl*.4],'#3a2a30',1.5);limb(c,[q[0]+2,q[1],q[0]+6.5,q[1]-2.6],'#6a2a26',1.6);line(c,q[0]+2.6,q[1]-1.6,q[0]+2.6,q[1]+1.3,'#c8a23a',1.1)}
 if(L.sword&&!L.club){const q=tr(-1,-19.5);limb(c,[q[0]+2,q[1],q[0]-15,q[1]+7+g.sl*.4],'#2a2630',1.7);if(!g.has){limb(c,[q[0]+2,q[1],q[0]+8,q[1]-2.4],'#4a3428',1.8);line(c,q[0]+2.7,q[1]-1.7,q[0]+2.7,q[1]+1.5,'#c8a23a',1.2)}}
 /* front leg */
 const kF=P.kneel?[8.5,hipY+1.5]:ik(1.6,hipY,g.f1x,F1-1.8,LEG,LEG,-1);limb(c,[1.6,hipY,kF[0],kF[1],g.f1x,F1-1.8],L.legs,legW+.3);
 oval(c,g.f1x+1.8,F1-1,3.6,1.6,INK);oval(c,g.f1x+1.8,F1-1.2,3,1.1,'#3a2a20');
 if(P.tell){line(c,kB[0],kB[1]+2,g.f2x,F2-2,'#1d2238',5.6);line(c,kF[0],kF[1]+2,g.f1x,F1-2,'#1d2238',5.8)}
 /* robe: body, the skirt of the kimono over the legs, collar and sash, with a soft shadow down the back */
 const a=tr(-5.9,hipY+1.5),b=tr(5.9,hipY+1.5),d=tr(6.9,-31.6),e=tr(-6.5,-31.6),wide=L.wide?3.2:0;
 if(!L.bare&&!P.kneel&&!P.sit)shape(c,[-6.2,hipY-2,6.4,hipY-2,7.6-g.sl*.5,hipY+8.5,1,hipY+7.4,-7.2+g.sl,hipY+8.2],robe);
 shape(c,[a[0],a[1],b[0],b[1],d[0]+wide,d[1],e[0]-wide,e[1]],robe);
 {const m1=tr(-1.6,hipY+1.5),m2=tr(-1,-31.6);poly(c,[a[0],a[1],m1[0],m1[1],m2[0],m2[1],e[0]-wide,e[1]],'rgba(0,0,0,.17)');const l1=tr(5.4,hipY-4),l2=tr(6.2,-29);line(c,l1[0],l1[1],l2[0],l2[1],'rgba(255,255,255,.22)',.9)}
 if(L.bare){const p1=tr(-6,hipY+2),p2=tr(6,hipY+2),p3=tr(6.4,hipY-7),p4=tr(-6,hipY-7);shape(c,[p1[0],p1[1]+5,p2[0],p2[1]+5,p3[0],p3[1],p4[0],p4[1]],L.robe);for(let i=0;i<3;i++){const q=tr(-3+i*3.4,hipY-2.6);oval(c,q[0],q[1],.9,1.7,L.trim)}}
 else{const n1=tr(1.5,-31.6),n2=tr(4.6,-24),n3=tr(5.9,-31.6);poly(c,[n1[0],n1[1],n2[0],n2[1],n3[0],n3[1]],L.trim);const o1=tr(-5.9,hipY-3.6),o2=tr(5.9,hipY-3.6),o3=tr(5.9,hipY+.4),o4=tr(-5.9,hipY+.4);poly(c,[o1[0],o1[1],o2[0],o2[1],o3[0],o3[1],o4[0],o4[1]],L.sash||(L.armor?L.trim:'rgba(0,0,0,.32)'));if(L.sash){const k1=tr(-5.9,hipY-1.6);shape(c,[k1[0],k1[1]-1.6,k1[0]-3.4+g.sl,k1[1]+5.5,k1[0]-1.4+g.sl,k1[1]+6.5,k1[0]+1.4,k1[1]+.6],L.sash)}
  if(L.armor){for(let i=0;i<3;i++){const q1=tr(-5.6,-29+i*3.6),q2=tr(6.4,-29+i*3.6);line(c,q1[0],q1[1],q2[0],q2[1],'rgba(0,0,0,.38)',.8)}const sp=tr(-6.5-wide,-31);shape(c,[sp[0]-3,sp[1]+1,sp[0]+4,sp[1]-2,sp[0]+5,sp[1]+4,sp[0]-2,sp[1]+6],L.lace||L.trim);
   if(L.lace){for(let i=0;i<3;i++){const q1=tr(-5.4,-28.2+i*3.6),q2=tr(6.2,-28.2+i*3.6);line(c,q1[0],q1[1],q2[0],q2[1],L.lace,1.25)}line(c,sp[0]-2,sp[1]+2.4,sp[0]+4.4,sp[1]+.6,L.trim,.6);line(c,sp[0]-1.6,sp[1]+4.4,sp[0]+4.8,sp[1]+2.6,L.trim,.6);
    if(!P.kneel&&!P.sit)for(let k=0;k<3;k++){line(c,-6.4+g.sl*(k/3),hipY+2.2+k*2.2,7-g.sl*.3*(k/3),hipY+2.2+k*2.2,k&1?L.trim:L.lace,k&1?.55:1.3)}const cr=tr(1.4,-25.2);oval(c,cr[0],cr[1],2.5,2.5,INK);oval(c,cr[0],cr[1],2,2,L.trim);oval(c,cr[0],cr[1],.8,.8,L.robe)}}
  if(L.apron){const q1=tr(-1,-27),q2=tr(6.5,-27),q3=tr(6.5,hipY+6),q4=tr(-1,hipY+6);shape(c,[q1[0],q1[1],q2[0],q2[1],q3[0],q3[1],q4[0],q4[1]],L.trim)}
  if(L.beads){for(let i=0;i<6;i++){const q=tr(-2+i*1.7,-27+Math.sin(i/5*Math.PI)*4);oval(c,q[0],q[1],1,1,'#5a3a22')}}
  if(L.scarf){const q=tr(-6,-31),w=Math.sin(clock*7)*1.6+g.sl;shape(c,[q[0],q[1],q[0]-10+g.sl,q[1]+2+w,q[0]-8+g.sl,q[1]+5.5+w*.6,q[0],q[1]+3],L.trim)}}
 /* head */
 const hp=tr(1.2,-38.6);BLINK=g.blink<0&&!P.down;head(c,L,hp[0],hp[1],P.mood);BLINK=false;
 /* blade */
 const s1=tr(3,-30);
 if(g.tr&&g.tr.length>1){const a0=c.globalAlpha;ribbon(c,g,L.club?30:L.long?28:L.short?19:25);c.globalAlpha=a0}
 if(g.has){const len=L.club?30:L.long?28:L.short?19:25,ang=g.blade*Math.PI/180,ca=Math.cos(ang),sa=Math.sin(ang),tx=hand[0]+ca*len,ty=hand[1]-sa*len;
  if(L.club){limb(c,[hand[0]-ca*4,hand[1]+sa*4,tx,ty],'#4a382a',2.6);limb(c,[hand[0]+ca*12,hand[1]-sa*12,tx,ty],'#34343c',6.2);for(let i=0;i<3;i++){const k=15+i*6;oval(c,hand[0]+ca*k,hand[1]-sa*k,1.3,1.3,'#d5d9e2')}}
  else{limb(c,[hand[0]-ca*5.5,hand[1]+sa*5.5,hand[0],hand[1]],'#4a3428',1.7);line(c,hand[0],hand[1],tx,ty,INK,2.6);line(c,hand[0],hand[1],tx,ty,P.glow?'#fff3b8':'#dfe6f1',1.6);line(c,hand[0]+ca*3,hand[1]-sa*3,tx-ca,ty+sa,'#ffffff',.55);
   const nx=-sa,ny=-ca;line(c,hand[0]+nx*2.4,hand[1]+ny*2.4,hand[0]-nx*2.4,hand[1]-ny*2.4,INK,2.2);line(c,hand[0]+nx*2.2,hand[1]+ny*2.2,hand[0]-nx*2.2,hand[1]-ny*2.2,'#c8a23a',1.3);
   if(P.glow){const gr=c.createRadialGradient(tx,ty,0,tx,ty,7);gr.addColorStop(0,'rgba(255,250,200,.9)');gr.addColorStop(1,'rgba(255,250,200,0)');c.fillStyle=gr;c.fillRect(tx-7,ty-7,14,14)}}}
 if(L.staff&&!g.has)limb(c,[hand[0]+1,hand[1]-17,hand[0]+1,UP-1],'#8a6a40',1.4);
 /* front arm, a hanging sleeve, and the hand */
 const e1a=ik(s1[0],s1[1],hand[0],hand[1],7.8,7.8,1),e1b=ik(s1[0],s1[1],hand[0],hand[1],7.8,7.8,-1),e1=e1a[1]>e1b[1]?e1a:e1b;
 if(!L.bare&&!L.armor&&!L.short)shape(c,[e1[0]-1,e1[1]-1,hand[0]-1.5,hand[1]-.5,hand[0]-2+g.sl*.5,hand[1]+5.5,e1[0]-2.5+g.sl,e1[1]+5],robe);
 limb(c,[s1[0],s1[1],e1[0],e1[1],hand[0],hand[1]],robe,4.5);oval(c,hand[0],hand[1],2.6,2.6,INK);oval(c,hand[0],hand[1],2,2,L.sp==='hood'?'#1d2238':L.fur);
 if(P.coin){oval(c,hand[0]+3,hand[1]-1,2.5,2.5,INK);oval(c,hand[0]+3,hand[1]-1,2,2,'#ffcf5a');oval(c,hand[0]+3,hand[1]-1,.8,.8,'#a8761e')}
 c.restore()}
function lizard(c,x,y,ph,dead){c.save();c.translate(x,y);if(dead){c.scale(1,-1);c.translate(0,3)}c.scale(-1,1);const w=Math.sin(ph)*1.5;c.lineCap='round';
 c.strokeStyle='#4f9a4a';c.lineWidth=1.4;c.beginPath();c.moveTo(-5,-2);c.quadraticCurveTo(-10,-2+w,-14,-1-w);c.stroke();line(c,-3,-2,-5-w,0,'#4f9a4a',1);line(c,3,-2,5+w,0,'#4f9a4a',1);
 oval(c,0,-2.4,5.4,2.2,'#5cb054');oval(c,5.6,-3,2.6,2,'#5cb054');oval(c,6.4,-3.6,.6,.6,'#12141a');for(let i=0;i<3;i++)oval(c,-2.4+i*2.2,-3.6,.6,.5,'#f2d24a');c.restore()}

/* ---------- state ---------- */
const IN={l:0,r:0,u:0,a:0,b:0,s:0,ap:0,bp:0,sp:0,up:0};
let R=null,cur=null,paused=false,acc=0,last=0,clock=0,frame=0,screenOn='menu',parts=[],shake=0,card=null,leaving=null,ended=false,flash=0,th=TH.field,DEMO=null,dacc=0,FD=1/60,stop=0,camY=0;
function spark(x,y,n,col,sp,up){for(let i=0;i<n;i++)parts.push({x,y,vx:(Math.random()-.5)*(sp||90),vy:-(up||40)-Math.random()*(sp||90)*.6,t:.3+Math.random()*.35,c:col,r:.8+Math.random()*1.1,g:260})}

/* ---------- what each person is doing, turned into a pose ---------- */
function heroPose(h){const A=h.act,P={walk:h.walk,moving:h.moving&&!A&&h.y<=0,run:h.run,mood:h.mode==='fight'?'fierce':null};if(P.moving&&h.run)P.lean=.16;
 if(h.st==='dead'){P.down=ease(Math.min(1,(R?R.overT:1)*2.2));return P}
 if(h.st==='shame'){P.kneel=1;P.bend=.5;P.hand=[7,-12];return P}
 if(h.y>0){P.moving=0;P.air=1;P.lean=h.vy>0?-.16:.12;P.hand=h.mode==='fight'?[9,-29]:[7,-25];P.hand2=[-6,-24];if(h.mode==='fight')P.blade=h.vy>0?80:30;return P}
 if(h.mode==='fight'&&(!A||A.k==='hurt')){const q=clamp(h.hold/RR.T_SIDE,0,1.15);P.wide=1;P.hand=[10-q*7,-24-q*10];P.hand2=[7-q*6,-22-q*9];P.blade=52+q*84+(q>1?Math.sin(clock*40)*2:0);P.glow=h.hold>=RR.T_SIDE;P.lean=(P.lean||0)-q*.1;if(A){P.lean=-.32;P.snap=40}return P}
 if(!A){const sw=Math.sin(h.walk/(h.run?31:19)*Math.PI*2);P.hand=P.moving?(h.run?[4+sw*7,-21-Math.abs(sw)*2]:[3+sw*5,-18]):[3.5,-19];P.hand2=P.moving?(h.run?[-1-sw*7,-21]:[-2-sw*5,-17]):[-2.5,-17.5];return P}
 const t=A.t/A.d;
 switch(A.k){
  case 'bow':P.bend=Math.sin(Math.min(1,t)*Math.PI)**.6;P.hand=[6,-14];break;
  case 'give':case 'loot':P.hand=[lerp(4,15,ease(t*3)),-24];P.coin=A.k==='give';if(A.k==='loot'){P.bend=.7;P.hand=[10,-6]}break;
  case 'eat':P.hand=[8,-30+Math.sin(t*20)*2];P.hand2=[5,-26];break;
  case 'draw':P.hand=[lerp(4,10,t),lerp(-19,-24,t)];P.blade=lerp(150,52,ease(t));break;
  case 'sheathe':P.hand=[lerp(10,4,t),lerp(-24,-19,t)];P.blade=t<.8?lerp(52,170,ease(t)):null;break;
  case 'parry':P.hand=[11,-29];P.hand2=[9,-25];P.blade=96;P.glow=1;P.lean=-.08;P.wide=1;P.snap=60;break;
  case 'side':{const w=clamp(A.t/A.hit,0,1),q=w<.45?-ease(w/.45)*.18:ease((w-.45)/.55),f=clamp((A.t-A.hit)/(A.d-A.hit),0,1);P.hand=[lerp(2,15,Math.max(0,q))-f*3,-25+f*2];P.hand2=[lerp(-3,10,Math.max(0,q)),-23];P.blade=lerp(165,-32,q)+f*14;P.lean=q*.26-f*.1;P.wide=1;P.snap=70;if(w>.45&&f<.5)P.arc=1;break}
  case 'over':{const w=clamp(A.t/A.hit,0,1),q=w<.55?-ease(w/.55)*.2:ease((w-.55)/.45),f=clamp((A.t-A.hit)/(A.d-A.hit),0,1);P.hand=[lerp(0,14,Math.max(0,q)),lerp(-37,-20,Math.max(0,q))+f*2];P.hand2=[lerp(-2,11,Math.max(0,q)),lerp(-35,-19,Math.max(0,q))];P.blade=lerp(148,-44,q)+f*10;P.lean=q*.34-f*.12;P.wide=1;P.crouch=q*2;P.snap=70;if(w>.55&&f<.5)P.arc=1;break}
  case 'hurt':P.lean=-.38;P.hand=[1,-21];P.hand2=[-6,-24];P.snap=40;break}
 return P}
function actPose(a){const K=RR.KIND[a.k],P={walk:a.walk,moving:a.moving&&a.st==='idle'&&a.y<=0,run:a.ai==='flee'||(a.hostile&&K.spd>60)};if(a.ai==='flee')P.moving=1;
 if(a.st==='dead'){P.down=ease(Math.min(1,a.t*2.4));return P}
 if(a.k==='gambler'){P.sit=1;P.hand=[9,-12+Math.sin(clock*5)*1.5];return P}
 if(a.k==='captive'){P.hand=a.free?[6,-26+Math.sin(clock*9)*3]:[7,-22];return P}
 if(a.st==='bowing'){P.bend=Math.sin(clamp(1-a.t/.8,0,1)*Math.PI)**.6;P.hand=[6,-14];return P}
 if(a.st==='yield'){P.kneel=1;P.bend=.55;P.hand=[8,-9];return P}
 if(!a.hostile){const sw=P.moving?Math.sin(a.walk/19*Math.PI*2):0;if(a.begs&&!a.paid&&Math.abs(a.x-R.h.x)<60){P.hand=[12,-23+Math.sin(clock*4)*1];P.hand2=[9,-21]}else{P.hand=[3+sw*5,-18];P.hand2=[-2-sw*5,-17]}if(a.ai==='flee'){P.hand=[6,-34];P.hand2=[-4,-33];P.lean=.2}if(a.duel==='offer'){P.hand=[5,-21];P.mood='fierce'}return P}
 P.mood='fierce';P.wide=1;const big=K.big;
 if(a.y>0){P.air=1;P.hand=[8,-30];P.blade=110;P.lean=.2;return P}
 switch(a.st){
  case 'wind':{const q=1-a.t/K.wind;P.hand=[lerp(8,-3,q),lerp(-24,-36,q)];P.hand2=[lerp(5,-5,q),lerp(-22,-33,q)];P.blade=lerp(60,big?150:138,ease(q));P.glow=q>.55;P.lean=-.16*q;P.snap=40;break}
  case 'strike':{const q=ease(1-a.t/.16);P.hand=[lerp(0,15,q),lerp(-35,-21,q)];P.hand2=[lerp(-3,11,q),lerp(-33,-20,q)];P.blade=lerp(138,-36,q);P.lean=.3;P.snap=80;P.arc=2;break}
  case 'recover':P.hand=[12,-20];P.blade=-25;P.lean=.12;break;
  case 'stun':P.hand=[3,-15];P.blade=-70;P.lean=-.34;P.snap=30;break;
  case 'guard':P.hand=[11,-29];P.blade=96;P.glow=1;break;
  case 'reveal':P.hand=[6,-28];P.blade=120;break;
  default:P.hand=[9,-24];P.blade=big?70:55}
 return P}

/* ---------- drawing the world ---------- */
function tile(c,img,off,y,w,h){const ex=Math.abs(img.width/w-S)<.02,pw=ex?img.width/S:w,ph=ex?img.height/S:h;for(let x=-(((off%pw)+pw)%pw);x<VW;x+=pw)c.drawImage(img,ex?Math.round(x*S)/S:x,ex?Math.round(y*S)/S:y,ex?pw:pw+.4,ph)}
function fixture(c,f,x,front){const N=th.night;
 switch(f.k){
  case 'tree':if(!front){line(c,x,GY,x-2,GY-58,'#5a4028',7);line(c,x-2,GY-40,x+14,GY-58,'#5a4028',3.4);const r=f.ninja&&f._r?Math.sin(clock*38)*1.2*f._r:0;
    for(const [dx,dy,rx,ry,col] of [[-14,-62,20,13,th.dark],[10,-70,22,14,th.verge],[-2,-80,18,12,th.dark],[16,-56,15,10,th.dark],[-6,-66,16,10,th.verge]])oval(c,x+dx+r,GY+dy,rx,ry,N?'#16263a':name==='snow'?'#3a6f54':col);
    if(name==='snow'){oval(c,x-2,GY-88,14,4,'#f4f8fc');oval(c,x+12,GY-78,12,3.4,'#f4f8fc')}
    if(f.ninja&&f._r>.15){oval(c,x+2,GY-68,1.6,.9,'#fff');oval(c,x+8,GY-68,1.6,.9,'#fff')}}break;
  case 'bush':if(front){const r=f.ninja&&f._r?Math.sin(clock*38)*1.1*f._r:0;for(const [dx,rx,ry,col] of [[-10,13,10,th.dark],[8,14,11,th.verge],[0,12,13,th.dark]])oval(c,x+dx+r,GY-ry+3,rx,ry,N?'#182a3a':col);
    if(f.ninja&&f._r>.15){oval(c,x-3,GY-12,1.5,.8,'#fff');oval(c,x+3,GY-12,1.5,.8,'#fff')}}break;
  case 'rock':if(front){poly(c,[x-18,GY+2,x-12,GY-20,x+2,GY-27,x+15,GY-18,x+19,GY+2],'#8f9bab');poly(c,[x-12,GY-20,x+2,GY-27,x+15,GY-18,x+4,GY-21],'#f4f8fc');if(f.ninja&&f._r>.15){oval(c,x-3,GY-29,1.5,.8,'#fff');oval(c,x+3,GY-29,1.5,.8,'#fff')}}break;
  case 'shrine':if(!front){c.fillStyle='#9aa3ad';c.fillRect(x-7,GY-6,14,6);c.fillRect(x-4.5,GY-20,9,14);poly(c,[x-9,GY-20,x,GY-29,x+9,GY-20],'#7d8791');oval(c,x,GY-13,2.6,3,'#5d6670');
    oval(c,x,GY-13,1.6,2,f.used?'#ffcf5a':'#3a4048');if(f.used){const gr=c.createRadialGradient(x,GY-13,1,x,GY-13,16);gr.addColorStop(0,'rgba(255,207,90,.55)');gr.addColorStop(1,'rgba(255,207,90,0)');c.fillStyle=gr;c.fillRect(x-16,GY-29,32,32)}
    poly(c,[x-6,GY-6,x-3,GY-11,x,GY-6],'#c8463a')}break;
  case 'inn':if(!front){const w=92,x0=x-30;c.fillStyle=N?'#2a3046':'#efe3c8';c.fillRect(x0,GY-56,w,56);c.fillStyle='#6a4a30';c.fillRect(x0,GY-56,3,56);c.fillRect(x0+w-3,GY-56,3,56);c.fillRect(x0,GY-30,w,2);
    poly(c,[x0-12,GY-54,x0+8,GY-76,x0+w-8,GY-76,x0+w+12,GY-54],'#4e5568');c.fillStyle='rgba(255,255,255,.15)';c.fillRect(x0+8,GY-75,w-16,1.5);
    c.fillStyle='#2a1c14';c.fillRect(x0+26,GY-30,34,30);for(let i=0;i<4;i++){c.fillStyle='#2f5fae';c.fillRect(x0+26+i*8.7,GY-30,7.8,13);c.fillStyle='#fff';c.fillRect(x0+29+i*8.7,GY-25,2,4)}
    c.fillStyle='#f8f0dc';c.fillRect(x0+66,GY-48,18,14);c.strokeStyle='#6a4a30';c.lineWidth=.8;c.strokeRect(x0+66,GY-48,18,14);
    c.fillStyle='#3a2a1c';c.fillRect(x0+6,GY-50,13,18);label(c,'INN',x0+12.5,GY-39,4.6,'#f3ead6','center',900);
    oval(c,x0+22,GY-40,3,4,'#e8503c');const gr=c.createRadialGradient(x0+22,GY-40,1,x0+22,GY-40,14);gr.addColorStop(0,'rgba(255,170,90,.5)');gr.addColorStop(1,'rgba(255,170,90,0)');c.fillStyle=gr;c.fillRect(x0+8,GY-54,28,28)}break;
  case 'gamble':if(!front){c.fillStyle='#a8362e';poly(c,[x-16,GY,x+20,GY,x+16,GY-3,x-12,GY-3]);c.fill();c.fillStyle='#6a4a30';c.fillRect(x+6,GY-8,7,5);oval(c,x+17,GY-2,1.4,1.4,'#fff');oval(c,x+2,GY-2,1.4,1.4,'#fff')}break;
  case 'toll':{const g=f.gate,lift=g.open?1:0;if(!front){c.fillStyle='#5a4028';c.fillRect(x-2,GY-44,4,44);c.fillRect(x+30,GY-44,4,44);poly(c,[x-8,GY-44,x+16,GY-56,x+40,GY-44],'#4e5568');c.fillStyle='#3a2a1c';c.fillRect(x+8,GY-50,16,8);label(c,'TOLL',x+16,GY-44,4,'#f3ead6','center',900)}
    else{f._l=(f._l||0)+(lift-(f._l||0))*.12;c.save();c.translate(x,GY-22);c.rotate(-f._l*1.25);c.fillStyle='#c8463a';c.fillRect(0,-1.6,34,3.2);c.fillStyle='#f3ead6';for(let i=0;i<4;i++)c.fillRect(4+i*8,-1.6,4,3.2);c.restore()}break}
  case 'sign':if(!front){line(c,x,GY,x,GY-40,'#6a4a30',3);c.fillStyle='#e6d7b6';poly(c,[x-22,GY-52,x+12,GY-52,x+12,GY-42,x-22,GY-42,x-28,GY-47]);c.fill();poly(c,[x-12,GY-38,x+20,GY-38,x+26,GY-33,x+20,GY-28,x-12,GY-28]);c.fill();
    label(c,'\u25B2 PASS',x-6,GY-44.6,4.6,'#3a2a1c','center',900);label(c,'ROAD \u25B6',x+5,GY-30.8,4.6,'#3a2a1c','center',900)}break;
  case 'cage':{const free=R&&R.freed;if(front&&!free){c.strokeStyle='#6a4a30';c.lineWidth=2;for(let i=0;i<5;i++){c.beginPath();c.moveTo(x-14+i*7,GY);c.lineTo(x-14+i*7,GY-38);c.stroke()}c.fillStyle='#5a4028';c.fillRect(x-17,GY-40,34,3)}if(!front){c.fillStyle='rgba(0,0,0,.25)';c.fillRect(x-17,GY-38,34,38)}break}
  case 'bale':break}}
function drawScene(c,R,cam){const S0=R.S,L=R.len;name=S0.theme;th=TH[name];
 c.drawImage(L_SKY,0,-YO,L_SKY.width/S,L_SKY.height/S);
 if(!th.indoor&&!th.night){c.fillStyle='rgba(255,255,255,.85)';for(let i=0;i<5;i++){const h2=hash(i*131+7),span=VW+240,x=(((i*span/5-cam*.03-clock*1.4)%span)+span)%span-120,y=10+(h2%30)-(i&1?YO*.7:0),w=26+(h2>>>5)%22;const sh=name==='dusk'?'rgba(214,120,130,.75)':name==='village'?'rgba(240,196,150,.8)':'rgba(196,214,238,.8)',hi=name==='dusk'?'rgba(255,214,190,.92)':'rgba(255,255,255,.93)';oval(c,x,y+1.3,w*.52,3.8,sh);oval(c,x+w*.16,y-1.8,w*.28,5,sh);oval(c,x,y,w*.5,3.2,hi);oval(c,x-w*.18,y-2.6,w*.22,4,hi);oval(c,x+w*.14,y-3.8,w*.26,4.8,hi);oval(c,x+w*.36,y-1,w*.16,2.6,hi)}}
 tile(c,L_FAR,cam*(th.indoor?.6:.08),GY-126,512,120);if(th.mid!=='none')tile(c,L_MID,cam*.42,GY-98,512,96);
 if(th.sun||name==='bamboo'){const sx=th.sun?VW*th.sun[0]:VW*.62,sy=th.sun?th.sun[1]:-30,n=name==='bamboo'?7:5;c.save();c.globalCompositeOperation='lighter';for(let i=0;i<n;i++){const a=Math.PI*(.5+(i-(n-1)/2)*.11)+Math.sin(clock*.23+i*1.7)*.02,l=260,w=.035+((i*7)%3)*.012,x0=sx+Math.cos(a-w)*l,x1=sx+Math.cos(a+w)*l,y1=sy+Math.sin(a)*l,gr2=c.createLinearGradient(sx,sy,sx+Math.cos(a)*l,y1);
   const k=(name==='bamboo'?.16:.08)*(.75+.25*Math.sin(clock*.5+i*2.1));gr2.addColorStop(0,'rgba(255,246,214,'+k.toFixed(3)+')');gr2.addColorStop(1,'rgba(255,246,214,0)');c.fillStyle=gr2;c.beginPath();c.moveTo(sx,sy);c.lineTo(x0,y1);c.lineTo(x1,y1);c.fill()}c.restore()}
 /* things standing behind the road */
 for(const f of R.fixt){const x=f.x-cam;if(x<-120||x>VW+120)continue;if(f.ninja){const a=R.acts.find(a=>a.spot===f&&a.ai==='hide');f._r=a?clamp((a.rustle||0)*1.6,0,1):0}fixture(c,f,x,false)}
 /* the road */
 let gr=c.createLinearGradient(0,GY-6,0,VB);gr.addColorStop(0,th.road[0]);gr.addColorStop(1,th.road[1]);c.fillStyle=gr;c.fillRect(0,GY-5,VW,VB-GY+7);
 c.fillStyle=th.verge;c.fillRect(0,GY-7,VW,3.2);gr=c.createLinearGradient(0,GY-4,0,GY+5);gr.addColorStop(0,'rgba(0,0,0,.2)');gr.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=gr;c.fillRect(0,GY-4,VW,9);
 if(!th.indoor){c.strokeStyle='rgba(0,0,0,.07)';c.lineWidth=2.2;for(let r=0;r<2;r++){const y0=GY+10+r*15;c.beginPath();for(let x=-((cam)%24);x<VW+24;x+=24)c.lineTo(x,y0+Math.sin((x+cam)*.021+r)*1.6);c.stroke()}
  c.fillStyle='rgba(255,255,255,.1)';for(let k=Math.floor(cam/31)-1;k<=Math.floor((cam+VW)/31)+1;k++){const h1=hash(k*3571+11);oval(c,k*31+(h1&15)-cam,GY+4+((h1>>>5)%Math.max(6,VB-GY-14)),1.3+((h1>>>12)&3)*.5,.7,'rgba(255,255,255,.1)')}}
 for(let k=Math.floor(cam/14)-1;k<=Math.floor((cam+VW)/14)+1;k++){const h1=hash(k*7919+3),x=k*14+(h1&7)-cam;c.fillStyle=(h1>>>4)&1?th.verge:th.dark;if(!th.indoor){const sway=Math.sin(clock*1.7+k*.9)*1.3,top=GY-10-((h1>>>6)&3);c.beginPath();c.moveTo(x-2.6,GY-4);c.quadraticCurveTo(x-.5,GY-7,x+sway,top);c.quadraticCurveTo(x+1.2,GY-7,x+2.6,GY-4);c.fill();c.beginPath();c.moveTo(x+1,GY-4);c.quadraticCurveTo(x+3,GY-6,x+4.5+sway*.7,top+3.5);c.quadraticCurveTo(x+4,GY-6,x+4.6,GY-4);c.fill();
   if((name==='field'||name==='village')&&(h1>>>11)%5===0){oval(c,x-4+sway*.4,GY-8.5,1.3,1.3,(h1>>>15)&1?'#fff6d8':'#ffb0c8');oval(c,x-4+sway*.4,GY-8.5,.5,.5,'#e0902a')}}
  c.fillStyle='rgba(0,0,0,.1)';oval(c,x+5,GY+6+((h1>>>9)%Math.max(6,VB-GY-12)),2+((h1>>>14)&3),.8,'rgba(0,0,0,.1)')}
 if(th.indoor){c.fillStyle='rgba(0,0,0,.14)';for(let k=Math.floor(cam/46);k<=Math.floor((cam+VW)/46)+1;k++)c.fillRect(k*46-cam,GY-5,1,VB-GY+6)}
 for(const ch of R.chasms){const x0=ch.x0-cam,x1=ch.x1-cam;if(x1<-10||x0>VW+10)continue;gr=c.createLinearGradient(0,GY-7,0,VB);gr.addColorStop(0,'#3b4a66');gr.addColorStop(.5,'#141a2a');gr.addColorStop(1,'#05070f');poly(c,[x0-2,GY-7,x1+2,GY-7,x1-4,VB+2,x0+4,VB+2]);c.fillStyle=gr;c.fill();
  poly(c,[x0-2,GY-7,x0+4,GY-7,x0+1,GY+8,x0+5,GY+20,x0,GY+20],'#b9c8d8');poly(c,[x1+2,GY-7,x1-4,GY-7,x1-1,GY+10,x1-5,GY+22,x1,GY+22],'#b9c8d8')}
 /* the end of this stretch */
 if(S0.next){const x=L-18-cam;if(x<VW+30){c.fillStyle='#8f9bab';poly(c,[x-4,GY-6,x-3,GY-26,x+3,GY-26,x+4,GY-6]);c.fill();c.fillStyle='#c8463a';c.fillRect(x-3,GY-24,6,3)}}
 /* people: the fallen first, then the living, then the traveller */
 const hero=R.h,list=R.acts.filter(a=>a.st!=='hide'&&a.x>cam-50&&a.x<cam+VW+50).sort((a,b)=>(a.st==='dead'?0:1)-(b.st==='dead'?0:1));
 for(const a of list){const x=a.x-cam,y=GY-a.y;
  if(a.k==='bale'){const cut=a.st==='dead';line(c,x,GY,x,GY-16,'#6a4a30',2.6);c.save();c.translate(x,GY-16);if(cut){c.fillStyle='#d9a52e';c.fillRect(-7,-9,14,9);c.save();c.translate(10+a.t*18,-12+a.t*a.t*90-a.t*30);c.rotate(a.t*5);c.fillStyle='#e8bd4a';c.fillRect(-7,-10,14,a.cut==='over'?18:12);c.restore()}else{const gr2=c.createLinearGradient(0,-30,0,0);gr2.addColorStop(0,'#ffe27a');gr2.addColorStop(1,'#d9a52e');c.fillStyle=gr2;rr(c,-7.5,-30,15,30,3);c.fill();c.fillStyle='#8a5a12';c.fillRect(-7.5,-22,15,1.2);c.fillRect(-7.5,-10,15,1.2)}c.restore();continue}
  if(a.k==='lizard'){lizard(c,x,GY,a.walk*.6,a.st==='dead');continue}
  const Lk=LOOKS[a.look]||LOOKS[a.k],P=actPose(a);if(a.k==='ninja'&&a.disguise&&!a.shown)P.tell=1;
  let al=a.st==='dead'?clamp(1.6-a.t*.12,.55,1):null;shadow(c,x,a.y,(Lk.sc||1)*(P.down?1.5:1));person(c,Lk,x,y,a.face,P,settle(a,P,FD,a.x),al);
  if(a.st==='wind'&&P.glow)big(c,'!',x,y-56*(Lk.sc||1),9,'#ff5a4f');
  if(a.st==='dead'&&a.loot>0&&Math.abs(a.x-hero.x)<40){oval(c,x,GY-9+Math.sin(clock*5),2.4,2.4,'#ffcf5a');oval(c,x,GY-9+Math.sin(clock*5),1,1,'#a8761e')}}
 const hx=hero.x-cam,hy=GY-hero.y;{const P=heroPose(hero),gg=settle(hero,P,FD,hero.x);shadow(c,hx,hero.y,P.down?1.5:1);person(c,LOOKS.hero,hx,hy,hero.face,P,gg,hero.inv>0&&hero.st==='ok'?(.55+.35*Math.sin(clock*38)):null)}
 if(hero.mode==='fight'&&hero.hold>.05&&hero.st==='ok'){const q=hero.hold,tier=q<RR.T_PARRY?0:q<RR.T_SIDE?1:2,w=30;rr(c,hx-w/2,hy-64,w,4.4,2.2);c.fillStyle='rgba(8,12,28,.7)';c.fill();c.fillStyle=['#8ad5ff','#ffcf5a','#ff5a4f'][tier];rr(c,hx-w/2+.6,hy-63.4,Math.max(2,(w-1.2)*clamp(q/(RR.T_SIDE+.12),0,1)),3.2,1.6);c.fill();
  c.fillStyle='#fff';c.fillRect(hx-w/2+w*RR.T_PARRY/(RR.T_SIDE+.12),hy-64,.5,4.4);c.fillRect(hx-w/2+w*RR.T_SIDE/(RR.T_SIDE+.12),hy-64,.5,4.4);big(c,['GUARD','SIDE CUT','HIGH CUT'][tier],hx,hy-69.5,5,['#8ad5ff','#ffcf5a','#ff5a4f'][tier])}
 /* things standing in front */
 for(const f of R.fixt){const x=f.x-cam;if(x<-120||x>VW+120)continue;fixture(c,f,x,true)}
 for(const p of parts){const a=Math.max(0,p.t/(p.t0||(p.t0=p.t)));c.globalAlpha=a;
  if(p.k==='ring'){c.strokeStyle=p.c;c.lineWidth=1.6*a+.3;c.beginPath();c.ellipse(p.x-cam,p.y,p.r*(1.2-a)+3,(p.r*(1.2-a)+3)*(p.flat||1),0,0,7);c.stroke()}
  else if(p.k==='cut'){const l=p.r*(1.25-a*.25),dx=Math.cos(p.a)*l,dy=Math.sin(p.a)*l,w=3.4*a;c.fillStyle=p.c;c.beginPath();c.moveTo(p.x-cam-dx,p.y-dy);c.quadraticCurveTo(p.x-cam-dy*.0+w*Math.sin(p.a),p.y-w*Math.cos(p.a),p.x-cam+dx,p.y+dy);c.quadraticCurveTo(p.x-cam-w*Math.sin(p.a),p.y+w*Math.cos(p.a),p.x-cam-dx,p.y-dy);c.fill()}
  else if(p.k==='leaf'){c.save();c.translate(p.x-cam,p.y);c.rotate(p.a+=p.va*FD);c.fillStyle=p.c;c.beginPath();c.ellipse(0,0,p.r*1.5,p.r*.6,0,0,7);c.fill();c.restore()}
  else{c.fillStyle=p.c;c.beginPath();c.arc(p.x-cam,p.y,p.r*(p.grow?2-a:1),0,7);c.fill()}}c.globalAlpha=1;
 if(L_FORE&&VB-GY>40)tile(c,L_FORE,cam*1.5,VB-46,512,48);
 if(!th.indoor&&!th.snow){const kind=th.night?'fly':name==='dusk'?'ember':name==='bamboo'?'leaf':'petal',n=th.night?22:kind==='ember'?26:20;for(let i=0;i<n;i++){const h1=hash(i*613+29),sp=10+(h1>>>10)%16,ph=(h1>>>3)%628/100;
   if(kind==='fly'){const x=(((h1%1000)/1000*VW*1.3-cam*.8+Math.sin(clock*.5+ph)*14)%VW+VW)%VW,y=GY-14-((h1>>>6)%70)+Math.sin(clock*.9+ph)*6,a=.5+.5*Math.sin(clock*2.2+ph*3);if(a<.15)continue;const gr2=c.createRadialGradient(x,y,0,x,y,5);gr2.addColorStop(0,'rgba(230,255,150,'+(a*.9).toFixed(3)+')');gr2.addColorStop(1,'rgba(230,255,150,0)');c.fillStyle=gr2;c.fillRect(x-5,y-5,10,10);oval(c,x,y,.8,.8,'rgba(250,255,210,'+a.toFixed(3)+')')}
   else if(kind==='ember'){const life=((clock*(.18+(h1>>>12)%10/60)+ph)%1),x=(((h1%1000)/1000*VW*1.3-cam*.9)%VW+VW)%VW+Math.sin(clock*1.3+ph)*5,y=GY-6-life*(90+(h1>>>7)%50);c.globalAlpha=(1-life)*.9;oval(c,x,y,1-life*.5,1-life*.5,life<.4?'#ffe08a':'#ff8a3a')}
   else{const x=(((h1%1000)/1000*VW*1.4-cam*.95-clock*sp)%VW+VW)%VW,y=((((h1>>>4)%1000)/1000*(GY+YO)+clock*(9+(h1>>>14)%12)+Math.sin(clock*1.4+ph)*5)%(GY+YO+10))-YO;c.save();c.translate(x,y);c.rotate(clock*(1.2+ph*.3)+ph);c.globalAlpha=.85;c.fillStyle=kind==='leaf'?((h1>>>8)&1?'#8fcf62':'#d6e27a'):((h1>>>8)&1?'#ffd0de':'#fff0f4');c.beginPath();c.ellipse(0,0,kind==='leaf'?2.6:1.9,(kind==='leaf'?.9:1.2)*Math.abs(Math.cos(clock*2+ph))+.25,0,0,7);c.fill();c.restore()}}c.globalAlpha=1}
 if(th.sun){const sx=VW*th.sun[0],gr2=c.createRadialGradient(sx,th.sun[1],10,sx,th.sun[1],Math.max(VW,VS)*.9);gr2.addColorStop(0,'rgba(255,236,190,.16)');gr2.addColorStop(.5,'rgba(255,236,190,.04)');gr2.addColorStop(1,'rgba(40,30,80,.14)');c.fillStyle=gr2;c.fillRect(0,-YO,VW,VS)}
 if(th.snow){c.fillStyle='#fff';for(let i=0;i<70;i++){const h1=hash(i*977+1),x=(((h1%1000)/1000*VW*1.4-cam*.9-clock*(14+(h1>>>10)%20))%VW+VW)%VW,y=((((h1>>>4)%1000)/1000*VS+clock*(26+(h1>>>14)%26))%VS)-YO;c.globalAlpha=.5+((h1>>>8)&3)*.15;c.beginPath();c.arc(x,y,.7+((h1>>>18)&3)*.25,0,7);c.fill()}c.globalAlpha=1}
 if(th.night){const gr2=c.createRadialGradient(hx,hy-26,30,hx,hy-26,Math.max(VW,VS)*.7);gr2.addColorStop(0,'rgba(6,8,26,0)');gr2.addColorStop(1,'rgba(6,8,26,.5)');c.fillStyle=gr2;c.fillRect(0,-YO,VW,VS)}}
let name='field';
function shadow(c,x,h,k){const q=clamp(1-h/70,.35,1);oval(c,x,GY+1.2,11*k*q,2.6*q,'rgba(0,0,0,'+(.26*q).toFixed(3)+')')}

/* words spoken on the road appear over the speaker's head */
function bubble(c,text,x,y){c.font='700 6.3px '+UI;const words=text.split(' '),lines=[];let ln='';const maxw=Math.min(150,VW-20);for(const w of words){const t=ln?ln+' '+w:w;if(c.measureText(t).width>maxw&&ln){lines.push(ln);ln=w}else ln=t}if(ln)lines.push(ln);
 const w=Math.max(...lines.map(l=>c.measureText(l).width))+12,h=lines.length*8+8,bx=clamp(x-w/2,5,VW-w-5),by=Math.max(36,y-h-8);
 rr(c,bx,by,w,h,4.5);c.fillStyle='rgba(252,248,238,.96)';c.fill();c.strokeStyle='rgba(30,24,20,.75)';c.lineWidth=.7;c.stroke();const tx=clamp(x,bx+8,bx+w-8);poly(c,[tx-4,by+h-.4,tx+4,by+h-.4,tx,by+h+5],'rgba(252,248,238,.96)');
 c.fillStyle='#231a14';c.textAlign='left';c.textBaseline='alphabetic';lines.forEach((l,i)=>c.fillText(l,bx+6,by+10.5+i*8))}
function drawHud(c){const h=R.h,fight=h.mode==='fight';
 const box=(x,y,w,hh)=>{rr(c,x,y,w,hh,4);c.fillStyle='rgba(8,12,28,.6)';c.fill();c.strokeStyle='rgba(255,255,255,.17)';c.lineWidth=.5;c.stroke()};
 /* the face in the corner shows which way you are: calm or ready to fight */
 box(5,5,96,27);oval(c,19,18.5,10.5,10.5,fight?'#b3261e':'#2f5fae');c.save();c.beginPath();c.arc(19,18.5,10,0,7);c.clip();head(c,LOOKS.hero,17.5,21,fight?'fierce':null);c.restore();c.strokeStyle='#fff';c.lineWidth=.8;c.beginPath();c.arc(19,18.5,10.5,0,7);c.stroke();
 label(c,fight?'FIGHTING':'PEACEFUL',34,14,5.4,fight?'#ff8a80':'#8ad5ff','left',900);
 for(let i=0;i<RR.HPMAX;i++){c.fillStyle=i<h.hp?(h.hp<=3?'#ff5a4f':'#5fe08a'):'rgba(255,255,255,.16)';rr(c,34+i*6.3,19,5.2,8,1.4);c.fill()}
 box(VW-101,5,96,27);label(c,'KARMA',VW-94,14,5,'#9fd0ff');label(c,String(h.karma),VW-94,27.5,13,h.karma<=3?'#ff5a4f':'#ffcf5a','left',900);
 label(c,'RYO',VW-12,14,5,'#9fd0ff','right');oval(c,VW-44,22.5,4.4,4.4,'#ffcf5a');c.fillStyle='#a8761e';c.fillRect(VW-45.4,21.1,2.8,2.8);label(c,String(h.ryo),VW-12,27.5,13,'#fff','right',900);
 if(R.line){const a=R.acts.find(a=>a.id===R.line.id);if(a&&a.st!=='hide')bubble(c,R.line.text,a.x-R.cam,YO+GY-a.y-52*((LOOKS[a.look]||{}).sc||1))}
 if(R.note){const t=R.note.t,al=clamp(t*2,0,1),bad=/^-/.test(R.note.text);c.globalAlpha=al;c.font='800 7px '+UI;const w=c.measureText(R.note.text).width+14;rr(c,VW/2-w/2,36,w,12,6);c.fillStyle=bad?'rgba(150,24,20,.9)':/^\+/.test(R.note.text)?'rgba(24,110,60,.9)':'rgba(8,12,28,.8)';c.fill();c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.fillText(R.note.text,VW/2,42.3);c.globalAlpha=1}
 if(card&&card.t>0){const al=clamp(Math.min(card.t,card.d-card.t)*2.2,0,1);c.globalAlpha=al;big(c,card.s,VW/2,YO*.6+78,Math.min(20,VW/(card.s.length*.6+1)),'#fff');if(card.sub)big(c,card.sub,VW/2,YO*.6+96,7,'#ffcf5a');c.globalAlpha=1}
 const f=R.S.fork;if(f&&Math.abs(h.x-f.x)<22&&h.st==='ok')big(c,TOUCH?'TAP \u25B2 FOR THE MOUNTAIN PASS':'PRESS UP FOR THE MOUNTAIN PASS',VW/2,YO+GY-74,6.5,'#fff')}
function render(){frame++;const c=g;c.setTransform(S,0,0,S,0,0);const RD=R||DEMO;if(!RD)return;RD.view=VW;buildLayers(TH[RD.S.theme],RD.S.theme);
 c.save();c.translate(0,YO);if(shake>0){const k=Math.min(1,shake*7)*1.9;c.translate(Math.sin(clock*71)*k,Math.cos(clock*93)*k*.8)}drawScene(c,RD,RD.cam);c.restore();
 if(flash>0){c.fillStyle='rgba(255,255,255,'+(flash*.5).toFixed(3)+')';c.fillRect(0,0,VW,VS)}
 if(R)drawHud(c)}

/* ---------- the run of the journey ---------- */
const TOUCH=matchMedia('(pointer: coarse)').matches||'ontouchstart' in window;
function startStage(id,carry){cur={id,carry:carry?Object.assign({},carry):null};R=RR.newStage(id,carry,(Date.now()&0xffffff)|1);R.view=VW;parts=[];paused=false;acc=0;shake=0;flash=0;leaving=null;ended=false;for(const k in IN)IN[k]=0;held.clear();
 const n=RR.ORDER.indexOf(id);card={s:R.S.name,sub:id==='dojo'?'Cut the bales. A touch, a short hold, a long hold.':id==='pass'?'The high path':'Part '+(n+1)+' of '+RR.ORDER.length,t:3.2,d:3.2};
 if(id!=='dojo'){SV.stage=id;SV.carry=cur.carry;save()}show(null);$('fade').classList.remove('on');audioOn();sfx('stage')}
function tick(dt){clock+=dt;const h=R.h;RR.step(R,IN,dt);IN.ap=IN.bp=IN.sp=IN.up=0;for(const k in fresh)if(fresh[k]){fresh[k]=0;if(later[k]){later[k]=0;IN[k]=0}}
 for(const e of R.ev){sfx(e.e==='swing'?'swing':e.e);
  switch(e.e){
   case 'hit':{const x=(e.x||h.x+h.face*20);spark(x,GY-28,9,'#fff3c4',130);parts.push({k:'cut',x,y:GY-28,a:(h.face>0?-.6:.6)+(Math.random()-.5)*.5,r:19,t:.18,c:'#ffffff'},{k:'ring',x,y:GY-28,r:16,t:.22,c:'rgba(255,240,190,.9)'});shake=.1;stop=.055;break}
   case 'kill':{const x=(e.x||h.x+h.face*20);parts.push({k:'cut',x,y:GY-26,a:h.face>0?-.5:.5,r:30,t:.26,c:'#ffffff'},{k:'cut',x,y:GY-26,a:h.face>0?.7:-.7,r:22,t:.22,c:'#ffe9a0'});shake=.18;stop=.11;flash=Math.max(flash,.35);break}
   case 'clang':spark(h.x+h.face*14,GY-32,14,'#ffe9a0',190);parts.push({k:'ring',x:h.x+h.face*14,y:GY-32,r:22,t:.25,c:'#fff6d0'},{k:'ring',x:h.x+h.face*14,y:GY-32,r:12,t:.18,c:'#9fe3ff'});flash=.5;shake=.12;stop=.07;break;
   case 'hurt':spark(h.x,GY-26,12,'#ff6a5a',140);parts.push({k:'cut',x:h.x,y:GY-27,a:h.face>0?.6:-.6,r:20,t:.2,c:'#ff8a7a'});shake=.22;stop=.06;break;
   case 'coin':spark(h.x+h.face*10,GY-26,5,'#ffcf5a',60,70);break;
   case 'good':spark(h.x,GY-46,6,'#8dffb0',50,60);break;
   case 'chop':spark(h.x+h.face*22,GY-28,12,'#ffe27a',120);break;
   case 'fall':shake=.3;break;case 'ambush':shake=.12;break;
   case 'land':for(let i=0;i<6;i++)parts.push({x:h.x+(i-2.5)*3,y:GY-1,vx:(i-2.5)*16,vy:-12,t:.34,c:'rgba(255,255,255,.5)',r:1.7,grow:1,g:0});parts.push({k:'ring',x:h.x,y:GY,r:14,flat:.25,t:.25,c:'rgba(255,255,255,.55)'});break}}
 for(const p of parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=(p.g==null?260:p.g)*dt;p.t-=dt}parts=parts.filter(p=>p.t>0);
 shake=Math.max(0,shake-dt);flash=Math.max(0,flash-dt*3);if(card)card.t-=dt;
 const low=h.hp<=3&&h.st==='ok';if(low!==hotOn){hotOn=low;$('stage').classList.toggle('hot',low)}
 labels();
 if(R.goto&&!leaving){leaving=R.goto;$('fade').classList.add('on');const carry={hp:Math.min(RR.HPMAX,h.hp+2),karma:h.karma,ryo:h.ryo};setTimeout(()=>{if(leaving&&R)startStage(leaving,carry)},520)}
 if(R.over&&!ended&&R.overT>(R.over==='won'?3.4:1.9)){ended=true;finish()}}
let hotOn=false;
function finish(){const h=R.h,won=R.over==='won';
 if(won){SV.best=Math.max(SV.best|0,h.karma);SV.won=1;SV.stage=null;SV.carry=null;save()}
 $('oTag').textContent=won?'The road ends well':R.S.name;
 $('oHead').textContent=won?'The child is free':R.over==='shame'?'Honour lost':'Cut down';
 $('oLine').textContent=won?(h.karma>=95?'Lord Aki rides home on your shoulders. The Maple Clan will speak your name for a hundred years.':h.karma>=65?'Lord Aki is safe. Your name is spoken with respect along the road.':'Lord Aki is safe. You walk on, a ronin still, a little less alone.')
  :R.over==='shame'?'Your karma fell to nothing. A swordsman without honour has no road left to walk.':'You fell on the road. The dust settles, and the child still waits.';
 $('oKarma').textContent=h.karma;$('oRyo').textContent=h.ryo;$('oFoes').textContent=R.stats.slain;
 $('oRetry').textContent=won?'Walk the road again':'Walk this stretch again';show('over')}
function retry(){if(R&&R.over==='won'){startStage('road',null);return}const c=cur.carry?Object.assign({},cur.carry):null;if(c){c.hp=Math.max(c.hp,7);c.karma=Math.max(c.karma,6)}startStage(cur.id,c)}

/* ---------- screens ---------- */
const screens=['menu','how','over','pause'];
function show(id){screenOn=id;if(id)for(const k in IN)IN[k]=0;for(const s of screens)$(s).classList.toggle('on',s===id);document.body.classList.toggle('playing',!id);if(id&&hotOn){hotOn=false;$('stage').classList.remove('hot')}resize();if(id==='menu')menu();if(id)$(id).scrollTop=0}
function picker(){const box=$('pick');box.innerHTML='';for(const H of HEROES){const b=document.createElement('button');b.className='pk'+(H.id===SV.hero?' on':'');b.setAttribute('aria-pressed',H.id===SV.hero);const cv2=document.createElement('canvas');cv2.width=150;cv2.height=186;const x=cv2.getContext('2d');x.setTransform(2.4,0,0,2.4,0,0);
  const e={},P={hand:[3.5,-19],hand2:[-2.5,-17.5]},gg=settle(e,P,0);gg.blink=1;oval(x,31,73,13,2.6,'rgba(0,0,0,.3)');person(x,H.L,30,72.5,1,P,gg);
  const nm=document.createElement('b');nm.textContent=H.name;const nt=document.createElement('span');nt.textContent=H.note;b.append(cv2,nm,nt);b.onclick=()=>{audioOn();sfx('ui');pickHero(H.id);save();picker()};box.appendChild(b)}}
function menu(){picker();const st=SV.stage&&RR.STAGES[SV.stage]&&SV.stage!=='road';$('bCont').style.display=st?'':'none';if(st)$('bCont').textContent='Continue: '+RR.STAGES[SV.stage].name;
 $('best').textContent=SV.best?'Best karma at journey\u2019s end: '+SV.best:'';$('snd').textContent=$('snd2').textContent='Sound: '+(SV.sound?'on':'off')}
$('bStart').onclick=()=>{audioOn();startStage('road',null)};$('bCont').onclick=()=>{audioOn();startStage(SV.stage,SV.carry)};$('bDojo').onclick=()=>{audioOn();startStage('dojo',null);R.h.mode='fight'};
$('bHow').onclick=()=>{audioOn();sfx('ui');show('how')};document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{audioOn();sfx('ui');R=null;show(b.dataset.go)});
const sndT=()=>{SV.sound=SV.sound?0:1;save();if(SV.sound){audioOn();sfx('ui')}menu()};$('snd').onclick=$('snd2').onclick=sndT;
$('oRetry').onclick=()=>{audioOn();retry()};$('oMenu').onclick=()=>{sfx('ui');R=null;show('menu')};
function pause(on){if(!R||R.over||(screenOn&&screenOn!=='pause'))return;paused=on;show(on?'pause':null);if(!on)acc=0}
$('pauseBtn').onclick=()=>pause(true);$('pResume').onclick=()=>{sfx('ui');pause(false)};$('pRetry').onclick=()=>{paused=false;const c=cur.carry;startStage(cur.id,c)};$('pQuit').onclick=()=>{sfx('ui');R=null;paused=false;show('menu')};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&R&&!screenOn)pause(true)});

/* ---------- controls ---------- */
const KEYS={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowUp:'u',KeyW:'u',KeyZ:'a',KeyJ:'a',KeyX:'b',KeyK:'b',KeyC:'s',KeyL:'s',Space:'s'};
/* a tap shorter than one frame still counts: the release waits until the game has seen the press */
const fresh={},later={};
function press(k){if(!IN[k]){if(k==='a')IN.ap=1;if(k==='b')IN.bp=1;if(k==='s')IN.sp=1;if(k==='u')IN.up=1;fresh[k]=1}IN[k]=1;later[k]=0}
function release(k){if(fresh[k])later[k]=1;else IN[k]=0}
addEventListener('keydown',e=>{if(e.code==='KeyP'||e.code==='Escape'){if(R&&(!screenOn||screenOn==='pause'))pause(screenOn!=='pause');return}
 if(e.code==='Enter'&&screenOn==='over'){retry();return}
 const k=KEYS[e.code];if(k&&!screenOn){e.preventDefault();if(!e.repeat){audioOn();press(k)}}});
addEventListener('keyup',e=>{const k=KEYS[e.code];if(k)release(k)});
addEventListener('blur',()=>{for(const k in IN)IN[k]=0;held.clear();sync()});
const held=new Map(),pads=$('pads');
function sync(){const down={};for(const k of held.values())if(k)down[k]=1;for(const k of['l','r','u','a','b','s']){if(down[k]&&!IN[k])press(k);else if(!down[k]&&IN[k])release(k)}pads.querySelectorAll('[data-k]').forEach(b=>b.classList.toggle('on',!!down[b.dataset.k]))}
function track(e){const el=document.elementFromPoint(e.clientX,e.clientY),b=el&&el.closest?el.closest('#pads [data-k]'):null;held.set(e.pointerId,b?b.dataset.k:null);sync()}
pads.addEventListener('pointerdown',e=>{e.preventDefault();audioOn();try{pads.setPointerCapture(e.pointerId)}catch(_){}track(e)});
pads.addEventListener('pointermove',e=>{if(held.has(e.pointerId))track(e)});
for(const n of['pointerup','pointercancel','lostpointercapture'])pads.addEventListener(n,e=>{held.delete(e.pointerId);sync()});
addEventListener('contextmenu',e=>e.preventDefault());
/* the buttons always say what they will do right now */
let lab='';
function labels(){if(!R)return;const h=R.h,fight=h.mode==='fight',near=(f,d)=>R.acts.some(a=>f(a)&&Math.abs(a.x-h.x)<d),f=R.S.fork;
 const B=fight?'':near(a=>a.st==='dead'&&a.loot>0,18)?'SEARCH':near(a=>a.gate&&!a.gate.open&&!a.hostile&&a.st!=='dead',40)?'PAY':near(a=>a.k==='captive',34)?'FREE':near(a=>a.k==='gambler',36)?'BET':'GIVE';
 const A=fight?'CUT':R.fixt.some(f=>f.k==='shrine'&&!f.used&&Math.abs(f.x-h.x)<34)?'PRAY':'BOW',U=f&&Math.abs(h.x-f.x)<22?'PASS':'JUMP',key=A+B+U+fight;
 if(key===lab)return;lab=key;$('lA').textContent=A;$('lB').textContent=B||'GIVE';$('bB').classList.toggle('dim',fight);$('lS').textContent=fight?'SHEATHE':'DRAW';$('lU').textContent=U}

/* ---------- layout and the frame loop ---------- */
function resize(){const port=innerHeight>innerWidth*1.05;document.body.classList.toggle('portrait',port);document.body.classList.toggle('land',!port);document.body.classList.toggle('touch',TOUCH);
 const mid=$('mid'),aw=mid.clientWidth,ah=mid.clientHeight,st=$('stage');if(!aw||!ah)return;let sw,sh;
 if(aw/ah>=W/VH){sh=ah;sw=Math.min(aw,Math.round(ah*520/VH));VS=VH}else{sw=aw;sh=Math.min(ah,Math.round(aw*360/W));VS=sh/sw*W}
 st.style.width=sw+'px';st.style.height=sh+'px';
 const dpr=Math.min(2,window.devicePixelRatio||1,Math.sqrt(1.9e6/(sw*sh))),cw=Math.round(sw*dpr),ch=Math.round(sh*dpr);if(cv.width!==cw||cv.height!==ch){cv.width=cw;cv.height=ch}
 S=cv.height/VS;VW=cv.width/S;
 /* sideways on a phone the road is lifted so the travellers stand clear of the row of buttons */
 YO=port||!TOUCH?Math.round((VS-VH)*.5):-Math.round(Math.max(0,100/(sh/VS)-(VH-GY)+2));VB=VS-YO}
addEventListener('resize',resize);addEventListener('orientationchange',()=>setTimeout(resize,200));
/* behind the menu, a quiet stretch of road scrolls by */
function demo(d){if(!DEMO||DEMO.h.x>DEMO.len-60){DEMO=RR.newStage(['road','village','forest'][(Math.random()*3)|0],null,5);DEMO.q.length=0;DEMO.acts=DEMO.acts.filter(a=>a.ai!=='hide'&&a.k!=='toll');DEMO.gates.forEach(g=>g.open=true);DEMO.wall=DEMO.len}
 dacc=Math.min(.1,dacc+d);while(dacc>=STEP){DEMO.view=VW;RR.step(DEMO,{r:1},STEP);DEMO.h.runT=0;dacc-=STEP}}
let HOLD=false;
function loop(now){requestAnimationFrame(loop);if(HOLD)return;const d=Math.min(.25,(now-last)/1000);last=now;FD=(paused||(screenOn&&R))?0:Math.min(.05,d);
 if(R&&!paused&&!screenOn){if(stop>0){stop-=d;FD=0}else{acc+=d;while(acc>=STEP&&R&&stop<=0){tick(STEP);acc-=STEP}}}else{clock+=d;if(!R)demo(d)}
 render()}
if(TOUCH)$('kbHint').style.display='none';
show('menu');requestAnimationFrame(t=>{last=t;loop(t)});
/*HOOK*/
})();
