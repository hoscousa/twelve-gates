/* Fluff Ops: what you hear. Gunshots, reloads and hits are made here from noise and tones; the big bangs are recordings. */
let ac=null,out=null,nb=null;const bufs={},want=['shotgun','cannon','boom','punch','rocket','blade','flame','hammer','harpoon','ram','saw','flail'],last={};export let on=true;
export function unlock(){if(ac){if(ac.state==='suspended')ac.resume();return}try{ac=new (window.AudioContext||window.webkitAudioContext)();out=ac.createDynamicsCompressor();out.threshold.value=-14;out.ratio.value=6;const g=ac.createGain();g.gain.value=.9;out.connect(g);g.connect(ac.destination);
  const n=ac.sampleRate*1.2|0;nb=ac.createBuffer(1,n,ac.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
  for(const k of want)fetch('snd/'+k+'.mp3').then(r=>r.arrayBuffer()).then(a=>ac.decodeAudioData(a)).then(b=>{bufs[k]=b}).catch(()=>{})}catch(e){ac=null}}
export function mute(v){on=!v}
function chain(v,pan,when){const g=ac.createGain();g.gain.value=v;let last=g;if(ac.createStereoPanner&&pan){const p=ac.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,pan));g.connect(p);last=p}last.connect(out);return g}
function hiss(d,f0,f1,v,type,q,pan,at){if(!ac||!on)return;const t=ac.currentTime+(at||0),s=ac.createBufferSource();s.buffer=nb;s.loop=true;const f=ac.createBiquadFilter();f.type=type||'bandpass';f.Q.value=q||.8;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+d);const g=chain(1,pan);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(f);f.connect(g);s.start(t,Math.random());s.stop(t+d+.02)}
function tone(f0,f1,d,type,v,pan,at){if(!ac||!on)return;const t=ac.currentTime+(at||0),o=ac.createOscillator();o.type=type||'sine';o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+d);const g=chain(1,pan);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g);o.start(t);o.stop(t+d+.02)}
/* some sounds run on while the trigger is held: start them only so often */
function due(k,gap){const t=ac.currentTime;if(t-(last[k]||-9)<gap)return false;last[k]=t;return true}
function rec(k,v,pan,rate){if(!ac||!on||!bufs[k])return false;const s=ac.createBufferSource();s.buffer=bufs[k];s.playbackRate.value=rate||1;s.connect(chain(v,pan));s.start();return true}
/* a gunshot: which gun, how far away (metres), and to which side (-1 left .. 1 right) */
export function gun(k,dist,pan){if(!ac||!on)return;const v=1/(1+(dist||0)*.11),far=Math.min(1,(dist||0)/40),lp=1-far*.6;
 if(k==='ar'||k==='hr'){hiss(.11,2600*lp,500,.75*v,'bandpass',.7,pan);tone(190,55,.09,'triangle',.7*v,pan);hiss(.32,900,200,.16*v,'lowpass',.5,pan,.02)}
 else if(k==='smg'){hiss(.07,3400*lp,800,.6*v,'bandpass',.8,pan);tone(240,80,.06,'triangle',.5*v,pan)}
 else if(k==='mpk'){hiss(.055,3800*lp,900,.55*v,'bandpass',.9,pan);tone(270,90,.05,'triangle',.45*v,pan)}
 else if(k==='sk'){hiss(.15,2400*lp,300,.85*v,'bandpass',.6,pan);tone(165,45,.13,'triangle',.8*v,pan);hiss(.45,800,150,.18*v,'lowpass',.5,pan,.03)}
 else if(k==='ak'){hiss(.13,2100*lp,380,.85*v,'bandpass',.65,pan);tone(150,45,.11,'triangle',.8*v,pan);hiss(.36,800,160,.2*v,'lowpass',.5,pan,.02)}
 else if(k==='fifty'){hiss(.28,1600*lp,120,1*v,'bandpass',.5,pan);tone(95,26,.4,'sine',1*v,pan);tone(60,30,.5,'triangle',.7*v,pan,.02);hiss(1.1,500,80,.3*v,'lowpass',.5,pan,.05)}
 else if(k==='gat'){if(due('gat',.045)){hiss(.05,3000*lp,700,.5*v,'bandpass',.8,pan);tone(200,90,.045,'sawtooth',.4*v,pan)}}
 else if(k==='dmr'){hiss(.18,2200*lp,260,.95*v,'bandpass',.6,pan);tone(150,40,.16,'triangle',.9*v,pan);hiss(.6,700,120,.22*v,'lowpass',.5,pan,.03)}
 else if(k==='pistol'){hiss(.09,2900*lp,600,.65*v,'bandpass',.9,pan);tone(210,70,.07,'triangle',.55*v,pan)}
 else if(k==='sg'||k==='armsg'||k==='hsg'){if(!rec('shotgun',.8*v,pan,k==='sg'?1:.92)){hiss(.2,1800*lp,180,.95*v,'bandpass',.5,pan);tone(120,36,.2,'triangle',.9*v,pan)}}
 else if(k==='cannon'){if(!rec('cannon',.8*v,pan)){hiss(.3,900,90,.9*v,'lowpass',.6,pan);tone(90,28,.35,'sine',.9*v,pan)}}
 else if(k==='rocket'){if(!rec('rocket',.8*v,pan)){hiss(.5,700,2400,.6*v,'bandpass',1,pan);tone(140,60,.3,'sawtooth',.4*v,pan)}}
 else if(k==='laser'){tone(1900,320,.16,'sawtooth',.4*v,pan);tone(2600,900,.09,'square',.18*v,pan)}
 else if(k==='blade'){if(!rec('blade',.7*v,pan)){hiss(.16,3000,6000,.4*v,'bandpass',3,pan)}}
 else if(k==='flame'){if(due('flame',.5)&&!rec('flame',.6*v,pan))hiss(.55,900,300,.5*v,'lowpass',.5,pan)}
 else if(k==='saw'){if(due('saw',.3)&&!rec('saw',.55*v,pan))hiss(.3,1800,900,.5*v,'bandpass',3,pan)}
 else if(k==='thud'){if(!rec('hammer',.9*v,pan)){tone(90,30,.3,'sine',.9*v,pan);hiss(.2,500,100,.6*v,'lowpass',.5,pan)}}
 else if(k==='ram'){if(!rec('ram',.9*v,pan)){tone(110,30,.25,'square',.5*v,pan);hiss(.2,700,100,.7*v,'lowpass',.5,pan)}}
 else if(k==='whoosh'){if(!rec('flail',.8*v,pan))hiss(.25,400,1600,.4*v,'bandpass',1,pan)}
 else if(k==='harpoon'){if(!rec('harpoon',.8*v,pan)){hiss(.14,2000,300,.8*v,'bandpass',.7,pan);tone(300,90,.12,'triangle',.6*v,pan)}}
 else if(k==='ship'){hiss(.08,1500,300,.5*v,'bandpass',.7,pan);tone(120,45,.08,'square',.3*v,pan)}}
/* the engine's horn as she pulls out */
export function horn(){tone(277,277,1.5,'sawtooth',.45,0);tone(349,349,1.5,'sawtooth',.36,0);tone(415,412,1.5,'square',.16,0);hiss(1.8,900,220,.45,'lowpass',.6,0)}
export function boom(dist,pan){const v=1/(1+(dist||0)*.06);if(!rec('boom',1*v,pan)){hiss(.7,1200,60,1*v,'lowpass',.5,pan);tone(80,24,.8,'sine',1*v,pan)}}
export function sfx(n,pan,dist){if(!ac||!on)return;const v=1/(1+(dist||0)*.1);
 switch(n){case 'hit':tone(1500,1100,.05,'square',.16);hiss(.04,5200,3000,.18,'highpass');break;case 'head':tone(1900,1300,.07,'square',.2);tone(2600,2000,.09,'sine',.16,0,.03);break;
 case 'kill':tone(520,520,.07,'square',.18);tone(780,780,.12,'square',.18,0,.07);break;case 'hurt':hiss(.12,700,200,.5,'lowpass');tone(110,60,.12,'sine',.5);break;
 case 'reload':hiss(.05,2400,1200,.3*v,'bandpass',2,pan);hiss(.05,1800,900,.35*v,'bandpass',2,pan,.28);tone(900,500,.03,'square',.12*v,pan,.5);break;case 'shell':hiss(.04,2600,1400,.3,'bandpass',2);tone(700,420,.03,'square',.1,0,.03);break;
 case 'dry':tone(1200,900,.03,'square',.12);break;case 'swap':hiss(.09,1600,600,.25,'bandpass',1.5);break;case 'throw':hiss(.18,500,1800,.25,'bandpass',1.2);break;case 'clink':tone(2200,1400,.05,'triangle',.18*v,pan);break;
 case 'step':hiss(.05,500,200,.1*v,'lowpass',.6,pan);break;case 'tear':hiss(.2,3200,700,.35*v,'bandpass',2.5,pan);break;
 case 'earn':tone(660,660,.09,'square',.2);tone(880,880,.09,'square',.2,0,.1);tone(1320,1320,.18,'square',.2,0,.2);break;case 'go':tone(440,440,.12,'square',.25);tone(880,880,.3,'square',.25,0,.14);break;
 case 'beep':tone(660,660,.08,'square',.18);break;case 'win':tone(523,523,.14,'square',.22);tone(659,659,.14,'square',.22,0,.15);tone(784,784,.14,'square',.22,0,.3);tone(1047,1047,.4,'square',.22,0,.45);break;case 'lose':tone(392,392,.2,'square',.2);tone(330,330,.2,'square',.2,0,.22);tone(262,262,.5,'square',.2,0,.44);break;
 case 'incoming':tone(1400,400,.8,'sawtooth',.18*v,pan);break;
 case 'spinup':tone(110,520,.8,'sawtooth',.16);hiss(.8,400,2600,.14,'bandpass',2);break;
 case 'clang':tone(190,70,.35,'square',.4*v,pan);hiss(.25,1800,300,.5*v,'bandpass',1.5,pan);break;case 'winch':for(let k=0;k<6;k++)tone(420,380,.04,'square',.12*v,pan,k*.09);hiss(.6,900,500,.18*v,'bandpass',2,pan);break;case 'lift':hiss(1.1,300,2400,.3,'bandpass',1.2);tone(220,520,1,'sine',.12);break;
 case 'zap':tone(1800,120,.5,'sawtooth',.35);hiss(.5,5000,600,.4,'highpass');tone(90,40,.6,'sine',.5,0,.05);break;case 'ping':tone(2400,1900,.06,'triangle',.14);break;case 'lob':tone(160,70,.22,'sine',.4*v,pan);hiss(.18,700,200,.3*v,'lowpass',.7,pan);break;case 'rumble':hiss(.9,160,50,.5*v,'lowpass',.6,(Math.random()-.5));tone(55,32,.8,'sine',.35*v);break;case 'ok':tone(700,900,.06,'square',.14);break}}
