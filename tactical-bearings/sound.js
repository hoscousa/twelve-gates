/* Tactical Bearings: every sound is made here from tones and hiss; there are no sound files. */
let AC=null,out=null,mus=null,NB=null,sOn=true,mOn=true,seq=null,step=0,nextT=0,root=55,kind='';
export function unlock(){if(AC){if(AC.state==='suspended')AC.resume();return}try{AC=new (window.AudioContext||window.webkitAudioContext)();out=AC.createGain();out.gain.value=.9;const c=AC.createDynamicsCompressor();out.connect(c);c.connect(AC.destination);mus=AC.createGain();mus.gain.value=.16;mus.connect(out);
  NB=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;loadAll()}catch(e){AC=null}}
/* recorded sounds, when their files are there: weapons, impacts. Anything missing falls back to the made-up tone below. */
const SMP={},NAMES=['saw','sawcut','hammer','blade','harpoon','reel','rocket','boom','flame','shotgun','cannon','ram','flail','swing','whack','punch','clang'];let asked=false;
function loadAll(){if(asked||!AC)return;asked=true;for(const n of NAMES)fetch('snd/'+n+'.mp3').then(r=>r.ok?r.arrayBuffer():null).then(b=>b?new Promise((ok,no)=>AC.decodeAudioData(b,ok,no)):null).then(buf=>{if(buf)SMP[n]=buf}).catch(()=>{})}
function play(n,v,o){const b=SMP[n];if(!b)return false;o=o||{};const t=AC.currentTime+(o.at||0),s=AC.createBufferSource(),g=AC.createGain(),from=o.from||0,d=Math.min(o.dur||9,b.duration-from);s.buffer=b;s.playbackRate.value=(o.rate||1)*(1+(Math.random()-.5)*(o.vary==null?.08:o.vary));
 g.gain.setValueAtTime(v,t);if(o.dur&&o.dur<b.duration-from){g.gain.setValueAtTime(v,t+d*.7);g.gain.exponentialRampToValueAtTime(.001,t+d)}s.connect(g);g.connect(out);s.start(t,from);s.stop(t+d+.05);return true}
export const samples=()=>Object.keys(SMP);
export function setOn(s,m){sOn=s;mOn=m;if(mus)mus.gain.value=m?.16:0;if(!s&&window.speechSynthesis)speechSynthesis.cancel()}
function tone(f0,f1,d,ty,v,at,dst){if(!AC)return;const t=AC.currentTime+(at||0),o=AC.createOscillator(),g=AC.createGain();o.type=ty||'sine';o.frequency.setValueAtTime(f0,t);if(f1&&f1!==f0)o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g);g.connect(dst||out);o.start(t);o.stop(t+d+.03)}
function hiss(d,f0,f1,v,ty,at,q,dst){if(!AC)return;const t=AC.currentTime+(at||0),s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=NB;s.loop=true;f.type=ty||'lowpass';f.Q.value=q||1;f.frequency.setValueAtTime(f0,t);if(f1)f.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(f);f.connect(g);g.connect(dst||out);s.start(t,Math.random()*.5);s.stop(t+d+.03)}
export function sfx(n,e,w){if(!AC||!sOn)return;e=e||{};const mv=e.mv||'',saw=w==='chainsaw'||w==='buzzsaw';
 /* w is the weapon of the bear making the sound. A recorded sound plays if there is one. */
 switch(n){
 case 'swing':if(/slash|smash|slam|thrust|ender/.test(mv)){if(saw?play('sawcut',.5):w==='flail'?play('flail',.5,{dur:.7,from:.15}):play('swing',.6))return}break;
 case 'special':if(mv==='rush'&&play('saw',.85,{dur:1.5,vary:0}))return;if(mv==='whirl'&&play('flail',.85,{dur:1.9,vary:0}))return;if(mv==='ram'&&play('ram',.95,{vary:0,at:.46})){hiss(.3,300,2600,.1,'bandpass');return}break;
 case 'hit':if(e.wp?play('whack',.75):play('punch',.75)){hiss(.05,1500,500,.16);return}break;
 case 'hitH':if(e.wp){if(saw)play('sawcut',.45);if(play('whack',1,{rate:.85})){hiss(.1,2400,500,.26);return}}else if(play('punch',1,{rate:.8})){hiss(.1,2000,400,.26);return}break;
 case 'block':if(play('clang',e.heavy?.6:.4,{rate:e.heavy?.85:1.1}))return;break;
 case 'fire_blast':if(play('shotgun',1,{vary:.03}))return;break;case 'fire_ball':if(play('cannon',1,{vary:.03})){hiss(.3,1900,300,.4);return}break;case 'fire_rocket':if(play('rocket',.9,{vary:.03}))return;break;
 case 'fire_hook':if(play('harpoon',.9))return;break;case 'fire_blade':if(play('blade',.8))return;break;case 'fire_wave':if(play('hammer',1,{vary:.03})){hiss(.25,1400,300,.3);return}break;
 case 'fire_flame':if(play('flame',.85,{dur:1.45,vary:0}))return;break;case 'boom':if(play('boom',1,{vary:.05})){hiss(.5,1600,200,.4);return}break;case 'hook':if(play('reel',.7,{dur:1}))return;break}
 switch(n){
 case 'swing':{const m=e.mv||'',w=/slash|smash|slam|thrust|ender|rush|ram|whirl/.test(m);hiss(w?.2:.11,w?350:700,w?1500:2200,w?.16:.1,'bandpass',0,1.2);break}
 case 'hit':tone(170,55,.12,'sine',.55);hiss(.06,1400,500,.3);break;
 case 'hitH':tone(120,34,.24,'sine',.8);tone(72,40,.09,'square',.18);hiss(.13,2200,400,.5);break;
 case 'block':tone(e.heavy?620:880,e.heavy?580:840,.06,'square',.1);tone(e.heavy?930:1320,1200,.05,'square',.07);hiss(.04,5000,3000,.14,'highpass');break;
 case 'thud':tone(95,38,.2,'sine',.6);hiss(.12,600,200,.3);break;
 case 'wall':tone(420,400,.28,'triangle',.25);tone(633,610,.22,'triangle',.18);tone(951,900,.16,'triangle',.12);hiss(.1,3000,800,.4);break;
 case 'launch':tone(220,900,.2,'sine',.25);hiss(.2,500,3000,.12,'bandpass');break;
 case 'special':tone(220,440,.4,'sawtooth',.12);tone(277,554,.4,'sawtooth',.1);tone(330,660,.4,'sawtooth',.1);hiss(.4,400,6000,.14,'bandpass');break;
 case 'fire_blast':hiss(.25,5000,500,.95);tone(100,36,.22,'sine',.8);break;
 case 'fire_ball':tone(75,28,.45,'sine',1);hiss(.32,900,150,.7);break;
 case 'fire_rocket':hiss(.55,400,2600,.4,'bandpass',0,.8);tone(140,60,.3,'sawtooth',.14);break;
 case 'fire_hook':tone(1300,300,.13,'square',.14);hiss(.1,3000,6000,.12,'highpass');break;
 case 'fire_blade':tone(500,950,.22,'sawtooth',.14);hiss(.22,2500,5000,.14,'bandpass',0,3);break;
 case 'fire_wave':tone(64,28,.6,'sine',.9);hiss(.5,320,90,.6);break;
 case 'fire_flame':hiss(.95,900,700,.4,'bandpass',0,.6);hiss(.95,200,160,.3);break;
 case 'boom':hiss(.6,1500,90,.95);tone(62,24,.55,'sine',1);break;
 case 'grab':hiss(.07,900,400,.3);tone(210,150,.08,'triangle',.3);break;
 case 'hook':tone(300,900,.25,'square',.08);break;
 case 'rage':tone(110,112,.7,'sawtooth',.16);tone(165,170,.7,'sawtooth',.12);hiss(.7,300,2400,.14,'bandpass');break;
 case 'thrown':hiss(.3,400,2600,.5,'bandpass',0,1.2);tone(190,80,.26,'sine',.4);break;
 case 'rip':hiss(.2,3200,700,.45,'bandpass',0,2.5);hiss(.1,6000,2200,.22,'highpass',.04);break;
 case 'ko':hiss(.5,4200,500,.5,'bandpass',.02,1.5);hiss(.8,1800,70,1);tone(300,36,1.1,'sine',.8);tone(64,24,.8,'sine',1);break;
 case 'bell':tone(1250,1240,.7,'triangle',.3);tone(1880,1870,.5,'sine',.14);break;
 case 'ui':tone(700,700,.04,'square',.08);break;
 case 'ok':tone(660,660,.06,'square',.09);tone(990,990,.08,'square',.09,.06);break}}
/* the announcer, in whatever voice the phone or computer has */
export function say(t){if(!sOn||!window.speechSynthesis)return;try{const u=new SpeechSynthesisUtterance(t);u.rate=.95;u.pitch=.55;u.volume=.9;speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){}}
/* a driving loop under the fight: kick, snare, hats and a growling bass line, different in each arena */
const RIFF={fight0:[0,0,12,0,3,0,12,10,0,0,12,0,5,3,0,10],fight1:[0,12,0,7,0,12,3,0,0,12,0,7,10,8,7,3],fight2:[0,0,0,12,0,3,5,0,0,0,7,0,8,7,5,3],menu:[0,-1,7,-1,12,-1,7,-1,3,-1,10,-1,7,-1,5,-1]};
function tick(){if(!AC||!mOn||!kind)return;while(nextT<AC.currentTime+.12){const f=kind==='menu',s=step%16,st=f?.2:.118,t=nextT-AC.currentTime,r=RIFF[kind],n=r[s];
  if(!f){if(s%4===0){tone(130,40,.14,'sine',.9,t,mus)}if(s===4||s===12){hiss(.12,2400,900,.5,'bandpass',t,.7,mus);tone(190,120,.07,'triangle',.3,t,mus)}if(s%2===0)hiss(.03,8000,7000,.16,'highpass',t,1,mus);if(s%4===2)hiss(.05,9000,6000,.1,'highpass',t,1,mus)}
  if(n>=0){const fq=root*Math.pow(2,n/12);tone(fq,fq,st*(f?1.6:.9),f?'triangle':'sawtooth',f?.3:.34,t,mus);if(!f)tone(fq*2,fq*2,st*.5,'square',.07,t,mus)}
  if(!f&&(step%64)>=32&&s%8===6){const fq=root*4*Math.pow(2,[0,3,7,10][(step>>3)%4]/12);tone(fq,fq*1.01,.22,'square',.09,t,mus)}
  nextT+=st;step++}}
export function music(k,th){if(k===kind&&(th==null||root===[55,49,61.7][th]))return;kind=k||'';root=k==='menu'?65.4:[55,49,61.7][th||0];if(k&&k!=='menu')kind='fight'+(th||0);step=0;if(AC)nextT=AC.currentTime+.05;if(!seq)seq=setInterval(tick,40)}
