/* Stuffery: the rules. A physics side-scroller on three layers, with nothing drawn here.
   The physics is done by matter.js (MIT licence), loaded before this file. */
(function(root){
const M=root.Matter||require('matter-js'),{Engine,Bodies,Body,Composite,Constraint,Query}=M;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const PW=34,PH=54,SPEED=4,JUMP=7.6,CLIMB=2.5,ROLLT=2.6,BIT=[1,2,4],ALL=7;
/* ---- levels ----
   Everything is written as short rows. Layers are bits: 1 back, 2 middle, 4 front, 7 all three.
   s  solid          x,y,w,h,layers,material      d  loose block   x,y,w,h,layers,material (sponge can be grabbed)
   ball swinging sponge ball  x,y,r,layers,anchorX,anchorY          see seesaw x,y,w,layers
   mov moving platform x,y,w,h,layers,dx,dy,seconds                 door x,y,w,h,layers,id    btn x,y,layers,id
   fire / zap  x,y,w,h,layers      bounce x,y,w,layers      cp checkpoint x,y,layer,double      end x,y
   ramp sloping plank x1,y1,x2,y2,layers,material   bridge rope bridge x1,x2,y,planks,layers   bug wind-up bug x1,x2,y,layer
   ride cart on rails width,layers,speed,then x,y points   cog turning wheel x,y,r,layers,turn   belt conveyor x,y,w,h,layers,speed   crumb biscuit that gives way x,y,w,layers
   ladder / rope  x,top,bottom,layers,exit (0 a floor at the top, 1 or -1 a ledge to that side),'hatch'   roll something that rolls out of the background x,y,r,seconds,offset
   pop a drawer that slides out of the back wall x,y,w,h,seconds,offset   secret a hidden room x,y,w,h   d with 'trunk' is heavy: it will not shove, but it can be hauled
   b bubble x,y,layer   bl row of bubbles x1,y,x2,count,layer   ba arc of bubbles cx,cy,r,count,layer   p prize x,y,layer,id   txt x,y,words */
const LEVELS=[];
/* the scrap bears, half teddy and half weapon. rng: how near the bear must be before one attacks; wind: the warning before it does; rest: how long it is spent afterwards */
const WPN={chainsaw:{rng:250,wind:.55,rest:3},hammer:{rng:230,wind:.6,rest:3.2},buzzsaw:{rng:380,wind:.5,rest:3.6},harpoon:{rng:380,wind:.5,rest:3.4},rocket:{rng:520,wind:.7,rest:4.4},flame:{rng:175,wind:.5,rest:3.3},shotgun:{rng:235,wind:.7,rest:3.4},cannon:{rng:520,wind:.6,rest:3.8},piledriver:{rng:170,wind:.55,rest:3},flail:{rng:125,wind:.4,rest:3.5}};

/* the big stage models and what in each is solid. Everything is a fraction of the model's width: across from its left edge, and up from its base.
   f is how high its own floor stands; tops are ledges [from,to,height,thickness]; pads throw the bear up; pits and ladders are where the model shows them */
const STG={
 'tower-floor-1':{w:1000,f:.166,lead:.04,tail:.945,tops:[[.175,.225,.242],[.18,.275,.303],[.415,.505,.337],[.575,.665,.302],[.8,.93,.358]],lads:[[.862,.166,.358,1]],bubs:[[.2,.242],[.23,.303],[.46,.337],[.62,.302],[.83,.358],[.9,.358],[.52,.166],[.72,.166]]},
 'tower-floor-2':{w:900,f:.145,lead:.045,tail:.955,floor:[[.045,.2],[.285,.6],[.64,.685],[.735,.775],[.812,.955]],pits:[[.2,.285],[.6,.64],[.685,.735],[.775,.812]],tops:[[.065,.115,.275],[.155,.2,.21,.065],[.285,.335,.235,.09],[.335,.385,.272,.127],[.385,.428,.302,.157],[.44,.48,.215,.07],[.525,.572,.227,.082],[.572,.6,.2,.055],[.64,.675,.215,.07],[.735,.775,.305],[.78,.815,.265],[.82,.87,.305],[.85,.955,.39]],lads:[[.932,.145,.39,1]],hops:[.19,.592,.676,.8],bubs:[[.09,.275],[.31,.235],[.36,.272],[.405,.302],[.46,.215],[.55,.227],[.755,.305],[.8,.265],[.845,.305],[.88,.39]]},
 'tower-floor-3':{w:1000,f:.1,lead:.01,tail:.95,tops:[[.465,.56,.15,.05],[.77,.9,.232],[.33,.97,.347]],lads:[[.935,.1,.347,1]],pads:[[.66]],bubs:[[.51,.15],[.4,.347],[.5,.347],[.6,.347],[.7,.347],[.83,.232],[.25,.1]]},
 'tower-floor-4':{w:1000,f:.061,tops:[[.265,.375,.106,.045],[.575,.68,.106,.045],[.03,.4,.336],[.55,.83,.336],[.83,.97,.356],[.4,.57,.246]],pads:[[.32,.106],[.63,.106]],bubs:[[.1,.336],[.2,.336],[.3,.336],[.62,.336],[.72,.336],[.9,.356],[.485,.246]]},
 'tower-floor-5':{w:900,f:.121,floor:[[0,.47],[.63,1]],pits:[[.47,.63]],pitAs:'slime',tops:[[.245,.4,.241],[.37,.44,.281],[.045,.275,.291],[.67,1,.321]],bubs:[[.32,.241],[.4,.281],[.16,.291],[.75,.321],[.85,.321]]},
 'sewing-machine-stage':{w:1000,f:.175,tops:[[.03,.35,.236,.061],[.47,.54,.246,.071],[.41,.47,.286,.111],[.35,.42,.326,.151],[.54,.6,.241,.066],[.6,.7,.215,.04],[.14,.3,.436],[.06,.12,.456],[.91,.99,.311]],pads:[[.575,.241]],bubs:[[.2,.236],[.385,.326],[.22,.436],[.09,.456],[.95,.311],[.575,.36]]},
 'toy-shelf-stage':{w:1100,f:.03,tops:[[.28,.4,.1,.07],[.83,.94,.1,.07],[.69,.73,.11,.08],[0,1,.207],[.59,.69,.281],[.89,.97,.251]],lads:[[.45,.03,.207,0]],bubs:[[.1,.207],[.25,.207],[.34,.1],[.64,.281],[.8,.207],[.93,.251]]},
 'attic-station-stage':{w:1000,f:.05,tops:[[.51,.7,.125,.075],[.71,.9,.12,.07],[.56,.73,.165,.115],[.57,.64,.21],[.1,.34,.19],[.17,.34,.225]],bubs:[[.6,.21],[.8,.12],[.25,.225],[.4,.09]]},
 'tea-party-stage':{w:1000,f:.146,tops:[[.01,.1,.221,.075],[.17,.25,.191,.045],[.35,.41,.216,.07],[.47,.57,.236,.09],[.57,.71,.181,.035],[.6,.7,.226,.08],[.61,.69,.271,.125],[.76,.83,.191,.045],[.91,.99,.221,.075]],bubs:[[.05,.221],[.38,.216],[.51,.236],[.65,.271],[.65,.33],[.95,.221]]},
 'kitchen-stove-stage':{w:1000,f:.162,tops:[[.1,.18,.237,.075],[.24,.34,.222,.06],[.34,.45,.263,.1],[.45,.56,.222,.06],[.56,.67,.207,.045],[.81,.91,.273,.11],[.47,.91,.429]],pads:[[.14,.237]],bubs:[[.385,.263],[.55,.429],[.65,.429],[.75,.429],[.85,.429],[.86,.273]]},
 'library-wall-stage':{w:1100,f:.02,tops:[[.11,.17,.1,.08],[.48,.56,.08,.06],[.04,.91,.122],[.07,.2,.27],[.25,.45,.27],[.78,.96,.27],[.43,.99,.407]],lads:[[.8,.02,.407,0]],bubs:[[.2,.122],[.4,.122],[.65,.122],[.5,.407],[.62,.407],[.92,.407]]},
 'rooftop-row-stage':{w:1100,f:.12,tops:[[.32,.75,.181,.061],[.75,1,.216,.096],[.03,.09,.196,.076],[.33,.39,.24],[.8,.94,.3,.084]],bubs:[[.06,.196],[.2,.14],[.5,.181],[.7,.181],[.87,.3]]},
 'piano-bridge':{w:1500,f:.03,zoom:1.5,floor:[[0,.04],[.96,1]],ramps:[[.035,.03,.3,.083],[.72,.083,.965,.03]],tops:[[.3,.72,.083]],tune:{x0:.04,x1:.93,h:.083,n:28,keys:[.36,.435,.51,.585],seq:[0,2,1,3],door:.9},bubs:[[.2,.1],[.8,.1]]}};
function track(name,sub,kind,story){const R=[],H=[],EX={},HZ=kind==='sewer'?'slime':kind==='sky'?'air':'zap';let x=-200,y=600,nm=0,nr=0,np=0,low=0,nt=0,vx=null;const V=[];
 /* a stretch of floor. In the sky it is a bank of cloud; anywhere else it goes down out of sight. hy is where the bottom of a pit lies */
 const fl=w=>{if(y>600)low=Math.max(low,y+260);R.push(EX.cloudy?['s',x,y,w,70,7,'m:stuffing-puff']:['s',x,y,w,Math.max(200,800-y),7,y<600?'card':'wood'])},hy=()=>Math.max(720,y+120),arc=(cx,cy)=>R.push(['ba',cx,cy,85,5,1]);
 const T={
  run(w,o){o=o||{};fl(w);const x0=x,a=x0<0?260:0;if(o.cp)R.push(['cp',x0+a+70,y,1,o.cp>1?1:0]);if(o.txt)R.push(['txt',x0+a+w*.4,y-170,o.txt]);
   if(o.fire){const fx=x0+a+(w-a)*.3;R.push(['fire',fx,y-12,90,12,7]);arc(fx+45,y-100)}
   for(let i=0;i<(o.bug||0);i++){const p=x0+a+(w-a)*(.25+i*.2),q=p+(w-a)*.2;R.push(['bug',p,q,y,1,o.bugType||''])}
   if(o.prize){H.push({k:'jump',x:x0+a+110});R.push(['p',x0+a+266,y-186,1,o.prize])}
   if(o.b!==0)R.push(['bl',x0+a+60,y-40,x0+w-60,Math.max(2,Math.floor((w-a-120)/120)),1]);
   if(o.baron)R.push(['baron',x0+a+(w-a)*.7,y,x0+a+(w-a)*.15,'taunt']);x+=w;return T},
  gap(w,hz){w=w||170;R.push([hz||HZ,x,hy(),w,60,7]);arc(x+w/2,y-110);x+=w;return T},
  up(d,w){d=d||120;w=w||300;R.push(['ramp',x,y,x+w,y-d,7,'wood']);x+=w;y-=d;return T},
  down(d,w){d=d||120;w=w||300;R.push(['ramp',x,y,x+w,y+d,7,'wood']);x+=w;y+=d;return T},
  swing(){R.push([HZ,x,hy(),520,60,7],['ball',x+140,y-160,26,2,x+140,y-430],['ball',x+370,y-160,26,2,x+370,y-430]);H.push({k:'swing',x});x+=520;return T},
  crumbs(){R.push(['s',x,y+40,630,760-y,7,'wood'],['fire',x,y+28,630,12,7],['crumb',x+60,y-40,110,7],['crumb',x+240,y-70,110,7],['crumb',x+420,y-40,110,7],['b',x+115,y-100,1],['b',x+295,y-130,1],['b',x+475,y-100,1]);H.push({k:'crumbs',x});x+=630;return T},
  movers(){R.push(['s',x,y+40,620,760-y,7,'wood'],['fire',x,y+28,620,12,7],['mov',x+30,y-60,130,22,7,170,0,3.2],['mov',x+380,y-80,130,22,7,-150,0,2.8],['bl',x+60,y-120,x+560,6,1]);H.push({k:'movers',x,i:nm});nm+=2;x+=620;return T},
  cogs(){/* the two logs overlap, so there is a dip between them and no gap to fall into */R.push([HZ,x,hy(),470,60,7],['cog',x+140,y+50,112,7,.018],['cog',x+340,y+50,112,7,.018],['ba',x+140,y-130,80,5,1],['ba',x+340,y-130,80,5,1]);x+=470;return T},
  bridge(w,hz){w=w||500;R.push([hz||HZ,x,hy(),w,60,7],['bridge',x,x+w,y,Math.round(w/55),7],['bl',x+60,y-50,x+w-60,Math.floor(w/90),1]);x+=w;return T},
  ride(){R.push([HZ,x,hy(),1090,60,7],['ride',170,7,3.2,x+90,y,x+320,y,x+520,y-90,x+760,y-90,x+1000,y],['bl',x+180,y-50,x+300,3,1],['bl',x+560,y-140,x+740,4,1]);H.push({k:'ride',x,i:nr++});x+=1090;return T},
  /* the roof of a train: it sets off when you step on, and signals hang low over two of the three layers */
  train(k,cars){k=k||3;cars=cars||3;const cw=300,st=cw+24,span=(cars-1)*st+cw,len=2*span+224+(k-1)*420,obs=[],id=++nt;R.push(['zap',x,hy(),len+260,60,7]);for(let j=0;j<cars;j++)R.push(['tr',cw,7,6,id,x+155+j*st,y,x+len+105-(cars-1-j)*st,y]);/* the engine pulls them: it ends its run inside the far platform, which is level with its top */R.push(['tr',190,7,6,id,x+424+(cars-1)*st,y,x+len+374,y]);for(let i=0;i<k;i++){const ox=x+span+340+i*420,lm=i%2?3:6;obs.push([ox,lm===6?0:2]);R.push(['s',ox,y-262,44,250,lm,'sign'],['bl',ox-170,y-60,ox-50,2,lm===6?0:2])}H.push({k:'train',x,i:nr,obs,cars});nr+=cars+1;V.push([x-60,x+len+200,60]);x+=len+260;return T},
  /* things that bob in the slime, and fat pipes to cross on */
  floats(){R.push([HZ,x,hy(),610,60,7],['mov',x+40,y-10,130,22,7,0,-60,2.6],['mov',x+240,y-60,130,22,7,0,60,3.1],['mov',x+440,y-10,130,22,7,0,-60,2.4],['bl',x+100,y-120,x+510,5,1]);H.push({k:'floats',x});nm+=3;x+=610;return T},
  pipes(){R.push([HZ,x,hy(),560,60,7],['cog',x+100,y+72,92,7,0],['cog',x+280,y+40,92,7,0],['cog',x+460,y+72,92,7,0],['ba',x+280,y-150,90,5,1]);x+=560;return T},
  /* a belt; with a third number it changes its mind and runs the other way every so many seconds */
  belt(w,sp,per){R.push(['belt',x,y,w,800-y,7,sp,per||0],['bl',x+50,y-40,x+w-50,Math.floor(w/110),1]);x+=w;return T},
  pad(){fl(300);R.push(['bounce',x+90,y,90,7],['ba',x+140,y-260,70,5,1]);x+=300;y-=270;return T},
  walls(){fl(640);R.push(['s',x+200,y-220,50,220,6,'card'],['s',x+440,y-220,50,220,3,'card'],['bl',x+250,y-40,x+400,3,0],['bl',x+510,y-40,x+600,2,2]);H.push({k:'walls',x});x+=640;return T},
  books(n,mat){n=n||3;fl(760);H.push({k:'books',x});R.push(['ledge',x+290,y-200,n*95+60],['baron',x+270,y-200,x+110,'push']);for(let i=0;i<n;i++)R.push(['fall',x+110,x+330+i*95,y-264,70,64,7,mat||'book',.35+i*.28]);x+=760;return T},
  /* ---- things made from the stitched models, to hop on ---- */
  /* cotton reels lying on the table, low and high by turns */
  reels(n,o){o=o||{};n=n||3;const w=n*200+180,x0=x;fl(w);for(let i=0;i<n;i++){const h=76;R.push(['s',x0+120+i*200,y-h,120,h,7,'m:cotton-reel-platform'],['b',x0+180+i*200,y-h-56,1])}if(o.txt)R.push(['txt',x0+150,y-230,o.txt]);if(o.cp)R.push(['cp',x0+60,y,1,0]);x+=w;return T},
  /* books left in piles: steps up and down again, spines to the front */
  stack(n,o){o=o||{};n=n||3;const w=n*170+230,x0=x;fl(w);for(let i=0;i<n;i++){const k=Math.min(i,n-1-i)+1,h=k*58;R.push(['s',x0+130+i*170,y-h,170,h,7,'m:book-stack-platform'],['b',x0+215+i*170,y-h-56,1])}if(o.txt)R.push(['txt',x0+150,y-260,o.txt]);x+=w;return T},
  /* a crate light enough to drag about */
  crate(o){o=o||{};const x0=x;fl(460);R.push(['d',x0+250,y-70,70,70,2,'sponge']);if(o.txt)R.push(['txt',x0+120,y-230,o.txt]);x+=460;return T},
  /* a toy chest standing in the way: over the top */
  chest(o){o=o||{};const x0=x;fl(420);R.push(['s',x0+150,y-92,112,92,7,'m:toy-chest'],['ba',x0+206,y-150,70,5,1]);if(o.txt)R.push(['txt',x0+120,y-250,o.txt]);x+=420;return T},
  /* ---- chapters four to six ---- */
  /* how this level differs from the rest: what its carts, platforms and thrown things are, and any rule of its own */
  set(o){Object.assign(EX,o);return T},
  /* storm clouds over the path: each darkens, then throws a bolt straight down */
  clouds(n,o){o=o||{};n=n||3;const w=n*300+200,x0=x,xs=[];fl(w);for(let i=0;i<n;i++){const cx=x0+250+i*300;xs.push(cx);R.push(['claw',cx,y-225,y,3.4,i*1.25,'cloud'],['b',cx,y-46,1])}if(o.txt)R.push(['txt',x0+110,y-230,o.txt]);H.push({k:'claws',x:x0,xs});x+=w;return T},
  /* drones hang overhead, each with a boulder that it lets go */
  drones(n,o){o=o||{};n=n||3;const w=n*300+200,x0=x,xs=[];fl(w);for(let i=0;i<n;i++){const cx=x0+250+i*300;xs.push(cx);R.push(['claw',cx,y-250,y,3.4,i*1.25,'drone'],['b',cx,y-46,1])}if(o.txt)R.push(['txt',x0+110,y-230,o.txt]);H.push({k:'claws',x:x0,xs});x+=w;return T},
  /* gates that lift and drop on a timer */
  gates(n,o){o=o||{};n=n||2;const w=n*340+220,x0=x,xs=[];fl(w);for(let i=0;i<n;i++){const gx=x0+280+i*340;xs.push(gx);R.push(['door',gx,y-300,44,300,7,'timed',3.8,i*1.3],['b',gx+22,y-46,1])}if(o.txt)R.push(['txt',x0+110,y-230,o.txt]);H.push({k:'gates',x:x0,xs});x+=w;return T},
  /* keys that sink as they sound, over a drop */
  piano(n){n=n||4;const w=n*150+70,x0=x;R.push([HZ,x,hy(),w,60,7]);for(let i=0;i<n;i++)R.push(['crumb',x0+50+i*150,y-(i%2?70:40),110,7],['b',x0+105+i*150,y-(i%2?130:100),1]);H.push({k:'keys',x:x0,n,w});x+=w;return T},
  /* cages with a bear in each: reach one and it springs open */
  cages(n,o){o=o||{};n=n||3;const w=n*300+200,x0=x;fl(w);for(let i=0;i<n;i++)R.push(['cage',x0+230+i*300,y],['b',x0+230+i*300,y-120,1]);if(o.txt)R.push(['txt',x0+110,y-250,o.txt]);x+=w;return T},
  /* the bear's own stuffing, waiting to be picked up */
  stuff(o){o=o||{};const x0=x;fl(420);R.push(['stuff',x0+210,y-50]);if(o.txt)R.push(['txt',x0+120,y-230,o.txt]);x+=420;return T},
  /* the Brute fills the gateway; the gate stays shut until he has been jumped on three times */
  foe(type,w,txt){w=w||800;const x0=x;T.run(w,{cp:1,txt});R.push(['bug',x0+250,x0+w-160,y,1,type,40]);return T},
  brute(){fl(1300);const a=x+120;R.push(['bug',a+160,a+960,y,1,'brute'],['s',a-90,y-640,40,470,7,'card'],['door',a+1080,y-300,40,300,7,'boss'],['s',a+1080,y-640,40,340,7,'card']);H.push({k:'brute',x:a});x+=1300;return T},
  /* ---- the four scenes from the storyboard ---- */
  /* the toy shop's grabbing hooks hang over the path and snatch at whatever stands under them */
  claws(n,o){o=o||{};n=n||3;const w=n*300+200,x0=x,xs=[];fl(w);for(let i=0;i<n;i++){const cx=x0+250+i*300;xs.push(cx);R.push(['claw',cx,y-330,y,3.4,i*1.25],['b',cx,y-46,1])}if(o.txt)R.push(['txt',x0+110,y-230,o.txt]);H.push({k:'claws',x:x0,xs});x+=w;return T},
  /* the laundry chute: a slide that carries you down */
  chute(d,w){d=d||270;w=w||560;R.push(['slide',x,y,x+w,y+d,7],['bl',x+60,y-10,x+w-60,5,1]);H.push({k:'chute',x});x+=w;y+=d;return T},
  /* the guards' lamps: each shines on one lane at a time, front, middle, back and round again */
  lamps(n,o){o=o||{};n=n||3;const w=n*380+160,x0=x,xs=[];fl(w);for(let i=0;i<n;i++){const lx=x0+300+i*380;xs.push(lx);R.push(['lamp',lx,y,170,1.7,i*1.1],['b',lx,y-46,0],['b',lx,y-46,2])}if(o.txt)R.push(['txt',x0+110,y-230,o.txt]);H.push({k:'lamps',x:x0,xs});x+=w;return T},
  /* ---- up, down and out of the background ---- */
  /* a wall too high to jump, with a ladder or a rope up it */
  wall(d,rope){d=d||230;R.push([rope?'rope':'ladder',x-21,y-d,y,7,1]);H.push({k:'wall',x:x-21,top:y-d});y-=d;return T},
  /* a cliff to step off, with a rope down it for anyone who wants to go back */
  cliff(d){d=d||230;R.push(['rope',x+21,y,y+d-30,7,-1]);y+=d;return T},
  /* an upper floor over the path: a ladder up at one end, a rope down at the other, and the bugs left below */
  loft(w,o){o=o||{};w=w||1100;fl(w);const x0=x,py=y-236,n=o.bug==null?2:o.bug;R.push(['s',x0+230,py,w-460,26,7,'card'],['ladder',x0+280,py,y,7,0],['rope',x0+w-280,py,y-30,7,0],['bl',x0+350,py-40,x0+w-350,Math.max(3,Math.floor((w-700)/90)),1]);
   if(o.cp)R.push(['cp',x0+90,y,1,o.cp>1?1:0]);if(o.txt)R.push(['txt',x0+150,y-170,o.txt]);if(o.prize)R.push(['p',x0+w/2,py-80,1,o.prize]);
   for(let i=0;i<n;i++){const a=x0+400+i*(w-800)/n;R.push(['bug',a,a+(w-800)/n-40,y,1])}R.push(['bl',x0+w-200,y-40,x0+w-60,2,1]);H.push({k:'loft',x:x0,w,top:py});x+=w;return T},
  /* a room under the floor. One trapdoor has something heavy standing on it; the other is at the far end */
  cellar(w,o){o=o||{};w=w||1000;const x0=x,ry=y+250,m=y<600?'card':'wood';low=Math.max(low,ry+150);
   R.push(['s',x0,y,w,40,7,m,'top'],['s',x0,y+40,26,ry-y-40,7,'card','under'],['s',x0+w-26,y+40,26,ry-y-40,7,'card','under'],['s',x0,ry,w,220,7,'wood','under'],['secret',x0+26,y+40,w-52,ry-y-40],
    ['ladder',x0+150,y,ry,7,0,'hatch'],['ladder',x0+w-150,y,ry,7,0,'hatch'],['d',x0+108,y-78,84,78,7,'trunk'],['bl',x0+250,ry-40,x0+w-250,Math.max(4,Math.floor((w-500)/70)),1],['ba',x0+w/2,ry-110,90,7,1],['ba',x0+w/2,ry-150,60,5,1]);
   if(o.cp)R.push(['cp',x0+50,y,1,o.cp>1?1:0]);if(o.txt)R.push(['txt',x0+330,y-170,o.txt]);if(o.fire!==0)R.push(['fire',x0+w/2-80,y-12,160,12,7],['ba',x0+w/2,y-110,95,5,1]);
   for(let i=0;i<(o.bug||0);i++){const a=x0+w/2+140+i*90;R.push(['bug',a,Math.min(a+170,x0+w-230),y,1])}H.push({k:'cellar',x:x0,w,y,ry});x+=w;return T},
  /* things roll out of the background and across the path, one lane after another */
  rollers(n,o){o=o||{};n=n||2;const w=300+n*250,x0=x,lanes=[];fl(w);if(o.cp)R.push(['cp',x0+70,y,1,o.cp>1?1:0]);if(o.txt)R.push(['txt',x0+170,y-170,o.txt]);for(let i=0;i<n;i++){const lx=x0+290+i*250;lanes.push(lx);R.push(['roll',lx,y,30,3.7,i*1.3],['b',lx,y-110,1],['b',lx+125,y-40,1])}H.push({k:'rolls',x:x0,lanes});x+=w;return T},
  /* a pit crossed on drawers that slide out of the back wall, one after another, and slide home again */
  drawers(n,hz){n=n||3;const w=n*190+50;R.push([hz||HZ,x,hy(),w,60,7]);for(let i=0;i<n;i++)R.push(['pop',x+55+i*190,y,130,26,5,-i*1.1],['b',x+120+i*190,y-60,1]);H.push({k:'pops',x,n,i:np});np+=n;x+=w;return T},
  /* a low doorway with a heavy trunk wedged in it. It will not push through; it has to be hauled back out */
  plug(o){o=o||{};const w=860,x0=x;fl(w);R.push(['s',x0+520,y-520,100,432,7,'card'],['s',x0+622,y-22,w-622,22,7,'card'],['d',x0+528,y-80,84,80,7,'trunk'],['txt',x0+300,y-170,o.txt||'Too heavy to push. Hold GRAB and haul it out.'],['bl',x0+660,y-62,x0+w-40,2,1]);if(o.cp)R.push(['cp',x0+70,y,1,o.cp>1?1:0]);H.push({k:'plug',x:x0});x+=w;return T},
  boss(){fl(1300);const a=x+120;R.push(['boss',a+60,a+1000,y-310,y,a+820,a+240,a+560],['s',a-90,y-640,40,470,7,'card'],['door',a+1080,y-300,40,300,7,'boss'],['s',a+1080,y-640,40,340,7,'card']);H.push({k:'boss'});x+=1300;return T},
  /* view(deg) starts a stretch seen over the bear's shoulder; view(0) ends it */
  view(a){if(vx)V.push([vx[0],x,vx[1]]);vx=a?[x,a]:null;return T},
  /* a sign anywhere, measured from here */
  sign(dx,dy,t,z){R.push(['txt',x+dx,y+dy,t,z]);return T},
  /* four coloured plates in the floor and a locked door after them: stood on in the one right order, they open it */
  plates(seq,cols){const w=900,x0=x,ks=[0,1,2,3].map(i=>x0+250+i*112);fl(w);R.push(['tune',x0+150,x0+700,y,46,ks,seq,{cols,nodots:1}],['door',x0+800,y-300,44,300,7,'tune']);H.push({k:'tune',xs:seq.map(i=>ks[i])});x+=w;return T},
  /* the Baron flies in over the next w of the level; spools to throw at him lie along the next run */
  raid(w){R.push(['raid',x,x+w,y]);return T},
  spools(n){for(let i=0;i<(n||2);i++)R.push(['spool',x+140+i*150,y]);return T},
  /* one of the big stage models, played on: its floor, ledges, ladders and soft landings are made solid, unseen, just where the model shows them */
  stage(id,o){o=o||{};const c=STG[id],W=c.w,ld=c.lead||0,tl=c.tail||1,x0=x-ld*W,f=c.f,at=a=>x0+a*W,up=h=>y-(h-f)*W;
   for(const [a,b] of c.floor||[[ld,tl]])R.push(['s',at(a),y,(b-a)*W,Math.max(200,800-y),7,'hide']);
   for(const [a,b] of c.pits||[])R.push([c.pitAs||HZ,at(a),y+34,(b-a)*W,60,7,'hide']);
   for(const [a,b,h,t] of c.tops||[])R.push(['s',at(a),up(h),(b-a)*W,t?t*W:14,7,'hide',0,t?0:'up']);
   for(const [a,h0,b,h1] of c.ramps||[])R.push(['ramp',at(a),up(h0),at(b),up(h1),7,'hide']);
   for(const [a,h0,h1,ex] of c.lads||[])R.push(['ladder',at(a),up(h1),up(h0),7,ex||0,0,'hide']);
   for(const [a,h] of c.pads||[])R.push(['bounce',at(a)-45,up(h==null?f:h),90,7,'hide']);
   for(const [a,h] of c.bubs||[])R.push(['b',at(a),up(h)-34,1]);
   for(const a of c.hops||[])H.push({k:'jump',x:at(a)});
   if(c.tune){const k=c.tune;R.push(['tune',at(k.x0),at(k.x1),up(k.h),W/k.n,k.keys.map(at),k.seq],['door',at(k.door),y-300,44,300,7,'tune']);H.push({k:'tune',xs:k.seq.map(i=>at(k.keys[i]))})}
   if(o.txt)R.push(['txt',at(ld+.1),y-200,o.txt]);
   (EX.decor=EX.decor||[]).push([id,(x0+W/2)*.02,W*.02,0,-(y+f*W)*.02]);(EX.stages=EX.stages||[]).push([at(ld),at(tl),c.zoom||1.45]);x=at(tl);return T},
  /* one of the big models standing behind the path at this spot, sunk so its own floor is level with the ground */
  back(id,dx,size,z,sink){(EX.decor=EX.decor||[]).push([id,(x+dx)*.02,size,z,0,sink||0]);return T},
  end(){if(vx)V.push([vx[0],x,vx[1]]);fl(700);R.push(['end',x+420,y]);x+=700;return Object.assign({name,sub,kind,story,w:x+100,h:760,low:low||0,start:[80,560,1],rows:R,hints:H,views:V},EX)}};return T}
LEVELS.push(
 track('The Sewing Table','Learn the ropes, and the threads','table','Fresh off the needle. Before any adventure, learn what paws are for.').run(900,{cp:1,txt:'Run, and jump'}).reels(3,{txt:'Hop across the cotton reels'}).run(520,{cp:1,prize:'hat_party'}).crate({txt:'Hold GRAB to drag things about'}).run(420,{txt:'Up and down step between layers'}).walls().run(520,{cp:1,txt:'UP climbs ropes and ladders'}).wall(200).run(560,{prize:'top_scarf'}).cliff(200).run(600,{cp:1,fire:1,txt:'Hot! One touch singes. Two pops.'}).run(420,{txt:'Jump, hold GRAB, swing, let go'}).swing().run(500,{cp:1}).chest({txt:'Over the toy chest'}).spools(3).raid(2000).run(520,{cp:1,txt:'The Baron! Pick up spools and THROW them at him. Three hits send him off.'}).stage('sewing-machine-stage').run(480,{cp:1,bug:1,txt:'Land on a robot to wind it down'}).gates(1,{txt:'Gates rise and fall. Go as one lifts.'}).run(520,{cp:1,bug:1,bugType:'grunt',txt:'Henchmen charge when they see you. Come down on their heads.'}).run(600).end(),
 track('Toy Shelf Tumble','The front of the shelf, and the back','shelf','A note on the toy shelf: every bear in town has vanished in the night.').run(800,{cp:1}).stack(3,{txt:'Up the books and down again'}).run(450,{cp:1,prize:'face_specs'}).walls().run(480,{cp:1,txt:'Drawers slide out of the wall. Wait for them.'}).drawers(3).run(450,{cp:1,bug:1}).reels(4).run(420,{prize:'top_cape'}).loft(1100,{cp:1,bug:1,prize:'hat_crown',txt:'A shelf above the shelf'}).run(400).gap(150).run(500,{cp:1,bug:1}).crumbs().spools(3).raid(2100).run(520,{cp:1,txt:'UP climbs the ladder to the top shelf'}).stage('toy-shelf-stage').run(420,{cp:1,txt:'A soft pad throws you high'}).pad().run(560,{cp:1,bug:1,bugType:'laser',txt:'Red-eyed robots fire a beam. Jump it, then land on the robot.'}).lamps(2,{txt:'Stay out of the lamplight. Step back a layer and slip past.'}).spools(2).raid(1100).run(520,{cp:1,bug:2,bugType:'grunt'}).run(600).end(),
 track('Attic Express','Everything at once, and a train','attic','The old toys whisper of a moth-eaten thief called Baron Mothball.').run(800,{cp:1,prize:'hat_beanie'}).chest().movers().run(450,{cp:1,bug:1}).wall(230,1).run(520,{prize:'face_stache'}).cliff(230).run(420,{cp:1,txt:'All aboard the Attic Express'}).train(2,2).run(600,{cp:2,bug:1}).crumbs().run(450,{cp:1,prize:'top_overalls'}).stack(3).gap(160).spools(3).raid(2000).run(520,{cp:1}).stage('attic-station-stage').run(560,{cp:1,bug:2,bugType:'windup',txt:'Guards march in step. Go over them.'}).chute().run(520,{cp:1,bug:1,bugType:'laser',txt:'Slides are quick. Mind what waits at the bottom.'}).gates(2).run(520,{cp:1,bug:1,bugType:'grunt'}).run(600,{bug:1}).end(),
 track('Garden Party','Bugs, a rope bridge and rolling reels','garden','A trail of loose stuffing leads out across the garden.').run(900,{cp:1,bug:1,txt:'Land on a bug to wind it down'}).up().run(450,{prize:'hat_flower'}).bridge(500).run(500,{cp:2,bug:1}).down().cellar(1000,{cp:1,txt:'A burrow under the lawn. Haul the trunk off its door.'}).run(420,{txt:'Keep your feet moving on the reels'}).cogs().run(500,{cp:1,bug:2}).crumbs().run(500,{cp:1,prize:'top_bow',bug:1}).gap(170).spools(3).raid(2000).run(520,{cp:1}).stage('tea-party-stage').run(420,{cp:1}).clouds(2,{txt:'Storm clouds follow you. When one crackles, get out from under it.'}).run(520,{cp:1,bug:1,bugType:'grunt'}).cages(2,{txt:'Friends in cages. Jump on a cage to spring it.'}).spools(2).raid(1150).run(560,{cp:1,bug:2,bugType:'laser',txt:'Two beams. Time your jumps.'}).run(600,{bug:1}).end(),
 track('Clockwork Kitchen','Belts, a cart on rails and a long way up','kitchen','Through the kitchen and out by the cat flap. The chase is on.').run(800,{cp:1,txt:'Run against the belt'}).belt(500,-1.7).belt(400,1.9).run(500,{cp:1,fire:1,bug:1}).rollers(2,{txt:'Mind what rolls off the shelf'}).run(420,{cp:1,txt:'All aboard'}).ride().run(600,{cp:2,bug:2,prize:'face_shades'}).wall(230).run(500).belt(450,-1.6).run(420,{cp:1}).bridge(470,'fire').run(450,{prize:'hat_chef',bug:1}).cliff(230).spools(3).raid(2000).run(520,{cp:1,txt:'The toaster pops you up to the shelf'}).stage('kitchen-stove-stage').run(420,{cp:1}).gates(2).run(560,{cp:1,bug:2,bugType:'laser'}).claws(2,{txt:'The claw drops, then lifts. Slip under as it rises.'}).run(520,{cp:1,bug:2,bugType:'grunt'}).spools(2).raid(1100).run(520,{cp:1,bug:2,bugType:'windup'}).run(600).end(),
 track('Midnight Bedroom','The night the bears went missing','bedroom','A child sleeps beside an empty space where a bear should be. He was just here.').run(900,{cp:1,txt:'Baron Mothball was here',baron:1}).gap(160).loft(1100,{cp:1,txt:'UP climbs ladders and ropes'}).run(500,{bug:1,cp:1}).up().run(500,{prize:'hat_nightcap'}).bridge(500).run(500,{cp:2,bug:1}).down().rollers(2,{cp:1,txt:'Mind what rolls out of the back'}).run(500,{fire:1}).pad().run(600,{cp:1}).crumbs().run(500,{cp:1}).down(270,500).cellar(1000,{cp:1,txt:'Something heavy is standing on a trapdoor'}).run(600,{bug:2}).end(),
 track('The Long Library','He does not like visitors','library','The Baron hides his sacks among the books, and he will throw the whole shelf at you.').run(800,{cp:1,txt:'Look up. Books fall where he pushes them.'}).books(3).run(400,{cp:1,bug:1}).wall(230).run(520,{cp:1,txt:'Drawers slide out of the wall. Wait for them.'}).drawers(3).run(420).cliff(230).run(300).walls().books(4).run(500,{cp:2,prize:'face_monocle'}).swing().run(500,{cp:1}).plug({cp:1}).up().bridge(500,'fire').run(400,{cp:1}).down().spools(3).raid(2100).run(520,{cp:1}).stage('library-wall-stage').run(520,{cp:1,bug:2,bugType:'windup'}).claws(2).run(560,{cp:1,bug:2,bugType:'laser'}).books(4).run(500,{bug:2,fire:1}).end(),
 track('Rooftop Run','From chimney to chimney','roof','He flutters from roof to roof with a sack of bears on his back.').run(800,{cp:1,baron:1}).gap(170).run(420,{bug:1}).gap(180).run(420).gap(190).run(500,{cp:2}).rollers(3).run(300).swing().run(500,{cp:1,prize:'top_kerchief'}).cogs().run(500,{cp:1}).wall(230,1).run(460).drawers(3).run(420,{cp:1}).cliff(230).run(300).movers().run(500,{cp:2,bug:1}).pad().run(300).bridge(500).run(400,{cp:1}).crumbs().spools(3).raid(2100).run(520,{cp:1}).stage('rooftop-row-stage').run(420,{cp:1}).drones(2,{txt:'Drones drop boulders. Keep moving.'}).run(520,{cp:1,bug:2,bugType:'grunt'}).spools(2).raid(1000).run(560,{cp:1,bug:2,bugType:'laser'}).down(270,500).run(600,{bug:2}).end(),
 track('Lamplight Lane','Down among the lamp posts','street','He drops from the rooftops into the street below. Follow the tufts of stuffing between the lamp posts.').run(800,{cp:1,baron:1}).gap(170).run(450,{bug:1}).belt(450,-1.8).cellar(1000,{cp:1}).run(300).ride().run(700,{cp:2,bug:2}).books(3,'crate').run(420,{prize:'hat_flatcap'}).rollers(2,{cp:1}).swing().run(450,{cp:1}).crumbs().run(420,{bug:1}).bridge(500).run(400,{cp:1,fire:1}).down(180,420).run(600,{bug:2}).end(),
 track('The Night Line','On the roof of the last train','subway','He rides the last train out of town. So will you: on its roof. Mind the signals.').run(800,{cp:1,txt:'Step BACK or FRONT to slip past the signals'}).train(3).loft(1000,{cp:2,bug:1}).run(300).movers().run(450,{cp:1,prize:'face_goggles'}).drawers(3).run(400,{cp:1}).train(5).run(700,{cp:2,bug:2}).gap(180).run(420).crumbs().run(450,{cp:1,baron:1}).train(7).run(600,{bug:1}).end(),
 track('Under the City','The quick way, and the sticky one','sewer','The tunnels under the city are the quickest way to the toy shop, and the stickiest. Do not fall in.').run(800,{cp:1}).pipes().run(450,{bug:1}).wall(230,1).run(450,{cp:1}).rollers(2).run(300).cliff(230).run(300).floats().run(450,{cp:1}).plug().run(300,{cp:1}).gap(180).run(400,{bug:1}).cogs().run(450,{cp:2,prize:'hat_duck'}).floats().run(380).swing().run(450,{cp:1,bug:2}).pipes().run(380).bridge(500).run(400,{cp:1}).crumbs().run(420).floats().run(600,{bug:2}).end(),
 track('Toy Shop Heist','Bare shelves after dark','toyshop','The toy shop shelves are bare. He has been here too, and he left things wound up.').run(800,{cp:1,baron:1}).belt(500,-1.7).run(400,{fire:1,cp:1}).loft(1200,{cp:1}).run(300).ride().run(500,{cp:2,bug:2}).rollers(3).run(300,{cp:1}).books(3,'block').run(400,{cp:1,prize:'hat_propeller'}).run(380,{cp:1,txt:'The hook grabs whatever stands under it. Go when it lifts.'}).claws(3).run(300).drawers(3).run(350).crumbs().run(450,{cp:1}).swing().run(700,{cp:1,bug:2}).movers().run(500,{bug:1}).end(),
 track('Parcel Depot','Follow the sacks','depot','Sacks of bears are being posted somewhere. Follow the parcels down the line.').run(800,{cp:1,txt:'The sorting belts keep changing their minds'}).belt(450,-2,3).belt(400,2.3,3).run(450,{fire:1,cp:1}).plug().run(300,{cp:1}).cogs().cellar(1100,{cp:1,bug:1}).run(300).rollers(3).run(300,{cp:1}).ride().run(450,{cp:2,prize:'hat_postcap'}).movers().run(400).gap(190).run(400,{bug:1,cp:1}).up().bridge(550,'fire').run(400,{cp:1}).crumbs().run(400).down().run(500,{bug:2}).end(),
 track('Steam Laundry','A short cut, and a hot one','laundry','A short cut through the steam laundry, where everything spins, hisses or burns.').run(800,{cp:1}).pad().run(700,{bug:1}).swing().run(450,{cp:2}).crumbs().run(400).cogs().run(450,{cp:1,prize:'hat_shower',txt:'Down the laundry chute'}).chute(270,560).run(400,{fire:1}).wall(230,1).run(460,{cp:1}).drawers(4).run(420).cliff(230).run(320).loft(1100,{cp:1,bug:3}).swing().run(450,{cp:1}).movers().run(400).gap(190).run(450,{bug:2,fire:1}).end(),
 track('Factory Gates','Where all the parcels go','gates','Every parcel goes to one place: the gates of the Stuffery factory. He is taking it over.').run(800,{cp:1,baron:1}).belt(500,-2.1).run(380,{bug:1}).gap(190).run(420,{fire:1}).ride().run(700,{cp:2,bug:2}).rollers(3).run(300,{cp:1}).swing().run(400).crumbs().run(420,{cp:1,prize:'hat_hard'}).run(380,{cp:1,txt:'The guards have lamps. Keep to a lane the light is not on.'}).lamps(3).run(300).plug().cellar(1000,{cp:1,bug:2}).run(300).books(4,'crate').run(380).movers().run(400,{cp:1}).cogs().run(400,{bug:2}).up().bridge(600,'fire').run(380).down().run(500,{bug:2,fire:1}).end(),
 track('The Great Stuffery','Set the bears free','factory','Baron Mothball has seized the factory and its stuffing machines. Shut down his grabbing machine and set every bear free.').run(800,{cp:1}).belt(450,-2.2).belt(350,2.4).run(380,{fire:1}).crumbs().run(700,{cp:1,bug:2}).wall(230).run(460,{cp:1}).drawers(4).run(400).cliff(230).run(560).swing().run(380).ride().run(700,{cp:2,bug:1}).rollers(4).run(300,{cp:1}).movers().run(380).plug({cp:1}).cogs().run(420,{cp:1,bug:2}).books(4,'crate').run(380).gap(190).run(520,{cp:2,txt:'Stand on each lit pad until it fills, to shut his machine down'}).boss().end(),
 /* ---------- chapter four: the storm road ---------- */
 track('Smokestack Scramble','Drones that drop boulders','roof','The Baron climbs for his balloon with the last sack, and the first drones circle.').set({dress:'stacks'}).run(800,{cp:1,txt:'Drones. Watch the shadow, and go when the boulder has dropped.'}).drones(2).run(450,{cp:1}).gap(170).run(400).wall(230).run(500,{cp:1,bug:1}).drones(3).run(450,{cp:1,prize:'hat_topper'}).movers().run(420).cliff(230).run(450,{cp:1,baron:1}).gap(190).run(400).drones(2).run(500,{cp:1}).swing().run(600).foe('rocket',880,'A scrap bear with a rocket. It follows you, but it turns slowly.').end(),
 track('The Getaway','A rope in the wind','roof','The balloon lifts off. The bear leaps, and catches the rope.').set({dress:'getaway',rideAs:'balloon'}).run(800,{cp:1,txt:'Jump, hold GRAB, swing, let go'}).swing().run(380,{cp:1}).swing().run(400,{cp:1,txt:'Step on. The balloon does the rest.'}).ride().run(420,{cp:1,prize:'hat_flyer'}).gap(190).run(360).swing().run(380,{cp:1}).ride().run(400,{cp:1}).swing().run(380).swing().run(600).end(),
 track('Thundercloud Alley','Clouds that charge up, then strike','wild','Across a swaying bridge, with scowling clouds hurling lightning at his heels.').run(800,{cp:1,txt:'Storm clouds follow you. When one crackles, get out from under it.'}).clouds(2).run(400,{cp:1}).bridge(520).run(400,{cp:1}).clouds(3).run(420,{cp:1,bug:1}).bridge(600).run(380,{cp:1}).gap(180).run(360).clouds(2).run(420,{cp:1,prize:'top_bolt'}).crumbs().run(420,{cp:1}).clouds(3).run(600).foe('hammer',880,'A scrap bear with a hammer. Jump the wave.').end(),
 track('Boulder Pass','Falling boulders, and rock to haul aside','wild','A line of drones overhead. Each one lets go.').set({dress:'pass',trunkAs:'rock'}).run(800,{cp:1}).drones(3).run(420,{cp:1}).rollers(2,{txt:'Boulders roll out of the hills'}).run(420,{cp:1}).plug({txt:'Broken rock. Hold GRAB and haul it aside.'}).run(400,{cp:1,prize:'hat_miner'}).up().run(380).drones(2).down().run(420,{cp:1}).rollers(3).run(400,{cp:1}).gap(180).run(380).drones(3).run(600).foe('cannon',880,'A scrap bear with a cannon. Do not stand where the ring is.').end(),
 track('The Piano Bridge','Keys that sink as they sound','wild','Every key sinks and sounds under his feet. A cloud waits at the far end.').set({dress:'piano',crumbAs:'piano'}).run(800,{cp:1,txt:'Every key sinks as it sounds. Keep moving.'}).piano(4).run(400,{cp:1}).piano(5).run(400,{cp:1,prize:'top_keys'}).stage('piano-bridge',{txt:'Every key sings. Stand on the glowing ones in the order of their dots.'}).run(380,{cp:1}).piano(6).run(420,{cp:1,txt:'A storm cloud waits at the far end, and it will come for you'}).clouds(2).run(380,{cp:1}).piano(5).run(400).clouds(1).run(600).end(),
 track('The Lost Toy Yard','A patrol to slip past','wild','A wind-up tin robot patrols the heaps of forgotten toys.').set({dress:'yard'}).run(900,{cp:1,bug:2,txt:'Land on a robot to wind it down'}).chest().run(450,{cp:1,bug:2}).stack(3).run(420,{cp:1,txt:'The patrol has lamps. Keep to a lane the light is not on.'}).lamps(2).run(420,{cp:1,bug:2}).cellar(1000,{cp:1}).run(420,{bug:1}).reels(4).run(450,{cp:1,bug:3}).lamps(3).run(420,{cp:1,bug:2}).gap(170).run(600,{bug:1}).run(420,{prize:'hat_bucket'}).foe('buzzsaw',880,'A scrap bear with a buzzsaw. The blade comes back.').end(),
 track("Henchmen's Camp",'Grunts that charge, and thrown cotton reels','wild','Grunts at the lantern. The Sneak with his satchel of cotton reels.').set({dress:'camp',rollAs:'reel'}).back('henchmen-camp',1500,26,-3.7,.9).run(900,{cp:1,bug:1,bugType:'grunt',txt:'Grunts charge when they see you. Come down on their heads.'}).run(500,{cp:1,bug:2,bugType:'grunt'}).rollers(2,{txt:'The Sneak throws cotton reels'}).run(450,{cp:1,bug:1,bugType:'grunt'}).lamps(2).run(420,{cp:1,bug:2,bugType:'grunt'}).rollers(3).back('henchmen-camp',900,26,-3.7,.9).run(420,{cp:1,prize:'face_bandit'}).plug().run(420,{cp:1,bug:2,bugType:'grunt'}).gap(170).run(600,{bug:1,bugType:'grunt'}).end(),
 track('The Brute at the Gate','The first boss','wild','He fills the gateway, saucepan on his head, club raised.').set({dress:'gate'}).run(900,{cp:1,bug:1,bugType:'grunt'}).rollers(2).run(450,{cp:1}).gap(170).run(520,{cp:2,txt:'The Brute. Three jumps on his saucepan, and mind the club.'}).brute().run(600,{prize:'hat_pan'}).end(),
 /* ---------- chapter five: the Tower of Bearbal ---------- */
 track('The Tower Gate','Gates on a timer','tower','The knitting-needle portcullis comes down a whisker behind him.').run(800,{cp:1,txt:'The gates rise and fall. Go as one lifts.'}).stage('tower-floor-1').run(420,{cp:1}).gates(2).run(420,{cp:1}).drawers(3).run(420,{cp:1}).gates(3).run(420,{cp:1,bug:1,bugType:'windup'}).wall(230).run(450).gates(2).run(420,{cp:1,prize:'hat_thimble'}).movers().run(420).cliff(230).run(420,{cp:1}).gates(3).run(600).foe('piledriver',880,'A scrap bear with a piledriver. Keep out of its reach.').end(),
 track('The Spiral Ramp','Ropes to swing on, slides to ride','tower','Out around the curve of the tower on a rope, the ground a long way down.').set({dress:'spiral'}).run(800,{cp:1}).stage('tower-floor-2').run(420,{cp:1}).view(55).up(140,360).run(400).up(140,360).run(400,{cp:1,prize:'top_rope'}).view(0).swing().run(380,{cp:1,txt:'Down the slide'}).chute(270,560).run(400,{cp:1}).swing().run(380).view(55).up(140,360).run(380,{cp:1}).up(140,360).run(300).view(0).swing().run(380,{cp:1}).chute(270,560).run(380).swing().run(600).foe('harpoon',880,'A scrap bear with a harpoon. Tap JUMP twice to snap the line.').end(),
 track('The Sack Room','Caged bears to set free','tower','Dozens of cages, and a face at every one.').set({dress:'sacks'}).run(800,{cp:1,txt:'Reach a cage and it springs open. They will follow you.'}).cages(3).run(420,{cp:1,bug:1,bugType:'windup'}).stage('tower-floor-4').run(420,{cp:1}).gates(2).run(420,{cp:1}).cages(3).run(420,{cp:1,prize:'top_key'}).crumbs().run(420,{cp:1,bug:2,bugType:'windup'}).cages(4).run(420,{cp:1}).claws(2).run(420).cages(3).run(600).foe('chainsaw',880,'A scrap bear with a chainsaw. It revs, then it charges.').end(),
 track('The Clockwork Guard','Guards that march in step','tower','They march in step, keys turning in their backs. He walks against the flow.').set({dress:'guard'}).run(900,{cp:1,bug:3,bugType:'windup',txt:'They march in step. Wind them down from above.'}).run(700,{cp:1,bug:3,bugType:'windup'}).lamps(2).run(700,{cp:1,bug:3,bugType:'windup'}).gates(2).run(800,{cp:1,bug:3,bugType:'windup'}).walls().run(700,{cp:1,bug:3,bugType:'windup'}).lamps(3).run(800,{bug:3,bugType:'windup'}).run(420,{prize:'top_windup'}).foe('shotgun',880,'A scrap bear with a shotgun. Back off while it aims.').end(),
 track('The Claw Crane','A claw to ride between ledges','tower','The great claw swings out over empty air.').set({dress:'crane',rideAs:'claw'}).run(800,{cp:1,txt:'Step onto the claw. It carries you across.'}).ride().run(420,{cp:1}).stage('tower-floor-3').run(400,{cp:1}).claws(2).run(400,{cp:1}).ride().run(420,{cp:1,prize:'face_patch'}).floats().run(420,{cp:1}).claws(3).run(400).ride().run(420,{cp:1}).swing().run(600).foe('flail',880,'A scrap bear with a flail. Wait for it to tire.').end(),
 track('Storm Crown','Clouds and drones at once','wild','Clouds and drones close in together. The cabin door stands open.').set({dress:'crown'}).run(800,{cp:1,txt:'Clouds and drones together'}).clouds(2).drones(2).run(420,{cp:1}).bridge(520).run(400,{cp:1}).drones(2).clouds(2).run(420,{cp:1,prize:'hat_storm'}).movers().run(420,{cp:1}).clouds(3).run(300).drones(3).run(420,{cp:1}).gap(180).run(400).clouds(2).drones(2).run(600).foe('hammer',880,'Another hammer. Jump the wave.').end(),
 /* ---------- chapter six: the Baron's last stand ---------- */
 track('The Giant Stuffing Machine','Stuffing cannons, and pipes to cross','tower','Three drums, four nozzles, and every one of them aimed at him.').set({dress:'machine',rollAs:'puff'}).run(800,{cp:1,txt:'The nozzles fire stuffing across the path'}).rollers(3).run(420,{cp:1}).pipes().run(420,{cp:1}).belt(450,-2,3).run(400,{cp:1}).rollers(3).run(400).pipes().run(420,{cp:1,prize:'hat_tuft'}).claws(2).run(400,{cp:1}).belt(450,2.2,2.6).rollers(2).run(420,{cp:1}).cogs().run(600).foe('flame',880,'A scrap bear with a flamethrower. Go in while it cools.').end(),
 track('Unstuffed','A light, floaty bear','tower','The machine takes his stuffing. Thin and light, he floats up on the hot air.').set({dress:'machine',floaty:1}).run(800,{cp:1,txt:'Thin and light. You float, so jump far.'}).gap(300).run(400,{cp:1}).stage('tower-floor-5').run(400,{cp:1}).gap(330).run(380).gap(300).run(400,{cp:1}).floats().run(400,{cp:1,prize:'top_patch'}).gap(330).run(380,{cp:1}).stuff({txt:'Your stuffing!'}).run(420,{cp:1}).gap(170).run(400,{bug:1,bugType:'windup'}).crumbs().run(420,{cp:1}).gap(180).run(600).end(),
 track('Baron Mothball','The last fight','tower','Tin-funnel helmet, biscuit-tin armour, and a cane levelled at the bear.').set({dress:'top'}).run(900,{cp:1,baron:1}).gates(2).run(450,{cp:1}).claws(2).run(520,{cp:2,txt:'Baron Mothball. Stand on each lit pad until it fills, to shut his machine down.'}).back('tower-floor-6',530,27,-3.7,2.6).boss().run(700,{prize:'hat_funnel'}).end(),
 track('The Falling Tower','Down, against the clock','wild','The tower comes apart, and everyone rides the slide down together.').set({dress:'fall',chase:2.3}).run(900,{cp:1,txt:'The tower is coming down. Run!'}).chute(270,560).run(380).gap(170).run(360,{cp:1}).down(140,360).run(300).chute(270,560).run(380,{cp:1}).gap(180).run(340).down(140,360).run(320,{cp:1}).chute(270,560).run(360).gap(170).run(600).run(420,{prize:'top_whistle'}).end(),
 track('Balloon Duel','A chase across the sky','sky',"At dawn, one last sack hangs under the Baron's balloon.").set({cloudy:1,rideAs:'balloon',moverAs:'cloud'}).run(800,{cp:1,txt:'Cloud to cloud. The Baron is just ahead.'}).gap(180).run(400).floats().run(400,{cp:1}).ride().run(400,{cp:1}).clouds(2).run(380).swing().run(400,{cp:1,prize:'hat_balloon'}).floats().run(380).drones(2).run(400,{cp:1}).ride().run(400).gap(190).run(380,{cp:1,baron:1}).swing().run(600).end(),
 track('Home Again','A lap of honour','bedroom','Back under the quilt as the child stirs. On every windowsill, a bear.').set({dress:'home',friends:8}).run(1200,{cp:1,txt:'Home. Everyone you freed is right behind you.'}).reels(3).run(700,{cp:1}).stack(3).run(700).chest().run(800,{cp:1,prize:'top_heart'}).pad().run(600).down(270,500).run(900).end());
function build(G){const L=G.L,W=G.engine.world,add=b=>{Composite.add(W,b);return b};
 const filt=(b,lm)=>{b.collisionFilter={group:0,category:lm,mask:lm};b.lm=lm;return b};
 for(const r of L.rows){const k=r[0];
  if(k==='s'){const b=filt(Bodies.rectangle(r[1]+r[3]/2,r[2]+r[4]/2,r[3],r[4],{isStatic:true,friction:.6}),r[5]);b.kind='s';b.mat=r[6];b.w=r[3];b.h=r[4];b.flag=r[7];G.solids.push(add(b));if(r[8]==='up'){b.lm0=b.lm;(G.oneway=G.oneway||[]).push(b)}}
  else if(k==='d'){const sp=r[6]==='sponge',hv=r[6]==='trunk',b=filt(Bodies.rectangle(r[1]+r[3]/2,r[2]+r[4]/2,r[3],r[4],{friction:hv?.9:.5,frictionStatic:hv?1.4:.6,frictionAir:.02,density:sp?.0009:hv?.0042:.003,chamfer:{radius:hv?4:6}}),r[5]);if(hv)Body.setInertia(b,Infinity);b.kind='d';b.mat=r[6];b.w=r[3];b.h=r[4];b.grab=sp||hv;b.heavy=hv;b.home={x:b.position.x,y:b.position.y};G.loose.push(add(b))}
  else if(k==='ball'){const b=filt(Bodies.circle(r[1],r[2],r[3],{friction:.4,frictionAir:.012,density:.0016}),r[4]);b.kind='ball';b.r=r[3];b.grab=true;b.anchor={x:r[5],y:r[6]};add(b);add(Constraint.create({pointA:{x:r[5],y:r[6]},bodyB:b,stiffness:1,length:Math.hypot(r[1]-r[5],r[2]-r[6])}));G.loose.push(b)}
  else if(k==='see'){const b=filt(Bodies.rectangle(r[1],r[2],r[3],16,{friction:.8,density:.004,frictionAir:.04}),r[4]);b.kind='see';b.w=r[3];b.h=16;add(b);add(Constraint.create({pointA:{x:r[1],y:r[2]},bodyB:b,stiffness:1,length:0}));G.loose.push(b)}
  else if(k==='mov'){const b=filt(Bodies.rectangle(r[1]+r[3]/2,r[2]+r[4]/2,r[3],r[4],{isStatic:true,friction:.8}),r[5]);b.kind='mov';b.w=r[3];b.h=r[4];b.base={x:b.position.x,y:b.position.y};b.d={x:r[6],y:r[7]};b.per=r[8];b.vel={x:0,y:0};G.movers.push(add(b))}
  else if(k==='raid')(G.raids=G.raids||[]).push({x0:r[1],x1:r[2],y:r[3],hp:3,st:'off',x:r[1],yy:r[3]-900,cd:1.4,n:0,away:0,hurt:0});
  else if(k==='spool')(G.spools=G.spools||[]).push({x:r[1],y:r[2],t:0});
  else if(k==='tune')G.tune={x0:r[1],x1:r[2],y:r[3],kw:r[4],keys:r[5],seq:r[6],opt:r[7]||{},lit:r[5].map(()=>false),at:0,on:-1,last:-1,done:false};
  else if(k==='door'){const b=filt(Bodies.rectangle(r[1]+r[3]/2,r[2]+r[4]/2,r[3],r[4],{isStatic:true}),r[5]);b.kind='door';b.w=r[3];b.h=r[4];b.id=r[6];b.per=r[7]||0;b.off=r[8]||0;b.base={x:b.position.x,y:b.position.y};b.open=0;b.vel={x:0,y:0};G.doors.push(add(b))}
  else if(k==='btn')G.btns.push({x:r[1],y:r[2],lm:r[3],id:r[4],down:0});
  else if(k==='fire'||k==='zap'||k==='slime'){const b=filt(Bodies.rectangle(r[1]+r[3]/2,r[2]+r[4]/2,r[3],r[4],{isStatic:true}),r[5]);b.kind=k;b.w=r[3];b.h=r[4];b.hid=r[6]==='hide';G.haz.push(add(b))}
  else if(k==='bounce')G.pads.push({x:r[1]+r[3]/2,y:r[2],w:r[3],lm:r[4],t:0,hid:r[5]==='hide'});
  else if(k==='slide'){const a=Math.atan2(r[4]-r[2],r[3]-r[1]),L=Math.hypot(r[3]-r[1],r[4]-r[2]),b=filt(Bodies.rectangle((r[1]+r[3])/2-Math.sin(a)*15,(r[2]+r[4])/2+Math.cos(a)*15,L,30,{isStatic:true,angle:a,friction:.2}),r[5]);b.kind='s';b.mat='slide';b.slide=true;b.w=L;b.h=30;b.ends=[r[1],r[2],r[3],r[4]];b.vel={x:3.4*Math.cos(a),y:3.4*Math.sin(a)};G.solids.push(add(b))}
  else if(k==='claw')G.claws.push({x:r[1],y0:r[2],fy:r[3],per:r[4],off:r[5]||0,y:r[2],f:0,kind:r[6]||'hook',dx:0});
  else if(k==='cage')G.cages.push({x:r[1],y:r[2],open:false});
  else if(k==='stuff')G.stuffs.push({x:r[1],y:r[2],got:false});
  else if(k==='lamp')G.lamps.push({x:r[1],y:r[2],w:r[3],dw:r[4],off:r[5]||0,lane:0,lit:false});
  else if(k==='ramp'){const a=Math.atan2(r[4]-r[2],r[3]-r[1]),L=Math.hypot(r[3]-r[1],r[4]-r[2]),b=filt(Bodies.rectangle((r[1]+r[3])/2-Math.sin(a)*15,(r[2]+r[4])/2+Math.cos(a)*15,L,30,{isStatic:true,angle:a,friction:.6}),r[5]);b.kind='s';b.mat=r[6];b.w=L;b.h=30;G.solids.push(add(b))}
  else if(k==='bridge'){const n=r[4],pw=(r[2]-r[1])/n,grp=-(G.loose.length+2);let prev=null;for(let i=0;i<n;i++){const b=filt(Bodies.rectangle(r[1]+pw*(i+.5),r[3]+6,pw-4,12,{friction:.8,density:.0025,frictionAir:.03}),r[5]);b.collisionFilter.group=grp;b.kind='plank';b.w=pw-4;b.h=12;add(b);G.loose.push(b);
    if(!prev)add(Constraint.create({pointA:{x:r[1],y:r[3]+6},bodyB:b,pointB:{x:-pw/2+2,y:0},stiffness:.9,length:3}));else add(Constraint.create({bodyA:prev,pointA:{x:pw/2-2,y:0},bodyB:b,pointB:{x:-pw/2+2,y:0},stiffness:.9,length:5}));prev=b}
   add(Constraint.create({pointA:{x:r[2],y:r[3]+6},bodyB:prev,pointB:{x:pw/2-2,y:0},stiffness:.9,length:3}));G.posts.push({x:r[1],y:r[3],lm:r[5]},{x:r[2],y:r[3],lm:r[5]})}
  else if(k==='bug')G.bugs.push({x:(r[1]+r[2])/2,y:r[3],x1:r[1],x2:r[2],layer:r[4],dir:1,dead:0,type:r[5]||'',hp:r[5]==='brute'?3:WPN[r[5]]?2:1,hurt:0,rush:false,ext:r[6]==null?90:r[6]});
  else if(k==='ride'||k==='tr'){const pts=[];for(let i=k==='tr'?5:4;i<r.length;i+=2)pts.push({x:r[i],y:r[i+1]});const b=filt(Bodies.rectangle(pts[0].x,pts[0].y+11,r[1],22,{isStatic:true,friction:.8}),r[2]);b.kind='ride';b.w=r[1];b.h=22;b.pts=pts;b.sp=r[3];b.link=k==='tr'?r[4]:0;b.s=0;b.v=0;b.go=false;b.vel={x:0,y:0};b.len=0;for(let i=1;i<pts.length;i++)b.len+=Math.hypot(pts[i].x-pts[i-1].x,pts[i].y-pts[i-1].y);G.rides.push(add(b))}
  else if(k==='cog'){const b=filt(Bodies.circle(r[1],r[2],r[3],{isStatic:true,friction:.8},40),r[4]);b.kind='cog';b.r=r[3];b.spin=r[5];G.cogs.push(add(b))}
  else if(k==='belt'){const b=filt(Bodies.rectangle(r[1]+r[3]/2,r[2]+r[4]/2,r[3],r[4],{isStatic:true,friction:.6}),r[5]);b.kind='belt';b.w=r[3];b.h=r[4];b.vel={x:r[6],y:0};b.sp0=r[6];b.per=r[7]||0;b.dir=1;G.belts.push(add(b))}
  else if(k==='crumb'){const b=filt(Bodies.rectangle(r[1]+r[3]/2,r[2]+9,r[3],18,{isStatic:true,friction:.6}),r[4]);b.kind='crumb';b.w=r[3];b.h=18;b.lm0=r[4];b.shake=0;b.gone=0;b.drop=0;G.crumbs.push(add(b))}
  else if(k==='fall'){const b=filt(Bodies.rectangle(r[2]+r[4]/2,r[3]+r[5]/2,r[4],r[5],{friction:.7,frictionAir:.01,density:.004,chamfer:{radius:3}}),r[6]);Body.setStatic(b,true);b.kind='fall';b.mat=r[7];b.w=r[4];b.h=r[5];b.trig=r[1];b.delay=r[8]||0;b.st=0;b.t=0;G.falls.push(add(b))}
  else if(k==='ledge')G.ledges.push({x:r[1],y:r[2],w:r[3]});
  else if(k==='ladder'||k==='rope')G.ladders.push({x:r[1],y1:r[2],y2:r[3],lm:r[4],ex:r[5]||0,rope:k==='rope',hatch:r[6]==='hatch',hid:r[7]==='hide',top:false});
  else if(k==='roll')G.rolls.push({x:r[1],y:r[2],r:r[3],per:r[4],off:r[5]||0,lam:null,was:false,as:r[6]||'',from:r[7]==null?-6:r[7]});
  else if(k==='pop'){const b=filt(Bodies.rectangle(r[1]+r[3]/2,r[2]+r[4]/2,r[3],r[4],{isStatic:true,friction:.8}),7);b.kind='pop';b.w=r[3];b.h=r[4];b.per=r[5];b.off=r[6]||0;b.ext=1;b.left=9;G.pops.push(add(b))}
  else if(k==='secret')G.secrets.push({x:r[1],y:r[2],w:r[3],h:r[4],found:false});
  else if(k==='baron')G.barons.push({x:r[1],y:r[2],trig:r[3],act:r[4],t:0,on:false});
  else if(k==='boss')G.boss={x:(r[1]+r[2])/2,x1:r[1],x2:r[2],y:r[3],fy:r[4],btn:[r[5],r[6],r[7]],hp:3,t:0,next:1.8,crates:[],on:false,done:false,hurt:0,hold:0,was:false};
  else if(k==='cp')G.cps.push({x:r[1],y:r[2],layer:r[3],max:r[4]?6:3,lives:0,on:false});
  else if(k==='end')G.end={x:r[1],y:r[2]};
  else if(k==='b')G.bubbles.push({x:r[1],y:r[2],layer:r[3]});
  else if(k==='bl'){for(let i=0;i<r[4];i++)G.bubbles.push({x:r[4]>1?lerp(r[1],r[3],i/(r[4]-1)):r[1],y:r[2],layer:r[5]})}
  else if(k==='ba'){for(let i=0;i<r[4];i++){const a=Math.PI*(1-(i+.5)/r[4]);G.bubbles.push({x:r[1]+Math.cos(a)*r[3],y:r[2]-Math.sin(a)*r[3]*.6,layer:r[5]})}}
  else if(k==='p')G.prizes.push({x:r[1],y:r[2],layer:r[3],id:r[4]});
  else if(k==='txt')G.signs.push({x:r[1],y:r[2],s:r[3],z:r[4]})}
 /* a ladder that comes up through a floor lets you step off onto it */
 for(const l of G.ladders)l.top=!l.ex&&G.solids.some(b=>!b.angle&&(b.lm&l.lm)&&Math.abs(b.position.y-b.h/2-l.y1)<5&&Math.abs(b.position.x-l.x)<b.w/2)}

/* the room the bear lives in between adventures */
const HUB={name:'Home',sub:'',kind:'hub',story:'',w:1500,h:760,start:[560,560,1],rows:[['s',-600,600,2800,200,7,'wood']],hints:[]};
function newGame(n){const L=n<0?HUB:n===CN?api.custom:LEVELS[n],G={n,L,engine:Engine.create({gravity:{x:0,y:1,scale:.0014}}),solids:[],loose:[],movers:[],claws:[],lamps:[],cages:[],stuffs:[],freed:0,bruteDown:false,floaty:!!L.floaty,chaseX:-900,doors:[],btns:[],haz:[],pads:[],cps:[],bubbles:[],prizes:[],signs:[],bugs:[],rides:[],cogs:[],belts:[],crumbs:[],posts:[],falls:[],ledges:[],barons:[],ladders:[],rolls:[],pops:[],secrets:[],climb:null,climbT:0,atLadder:0,pull:0,pullT:0,pullPh:0,mant:0,mantD:0,noL:null,noLT:0,boss:null,end:null,ev:[],
  t:0,score:0,got:0,found:[],deaths:0,chainN:0,chainT:0,mult:1,layer:L.start[2],ground:null,air:0,coy:0,face:1,walk:0,singed:0,inv:0,dead:0,grab:null,hang:false,layerT:0,cp:null,done:null,over:false,pj:0,pl:0,pg:0,bounceT:0};
 G.engine.positionIterations=8;G.engine.velocityIterations=6;build(G);G.probe=Bodies.rectangle(0,0,PW-12,7);
 const p=Bodies.rectangle(L.start[0],L.start[1],PW,PH,{chamfer:{radius:15},inertia:Infinity,friction:0,frictionStatic:0,frictionAir:0,restitution:0,density:.0022});p.kind='bear';G.p=p;setLayer(G,G.layer);Composite.add(G.engine.world,p);
 G.total=G.bubbles.length;G.cp={x:L.start[0],y:L.start[1]+PH/2,layer:L.start[2],max:3,lives:3,on:true,start:true};return G}
function setLayer(G,l){G.layer=l;G.p.collisionFilter={group:0,category:BIT[l],mask:BIT[l]};G.p.lm=BIT[l]}
const world=G=>G.solids.concat(G.loose,G.movers,G.doors,G.haz,G.rides,G.cogs,G.belts,G.crumbs,G.falls,G.pops);
function region(G,x0,y0,x1,y1,lm,list){return Query.region(list||world(G),{min:{x:x0,y:y0},max:{x:x1,y:y1}}).filter(b=>b.lm&lm)}
/* is there room for the bear on another layer, here? */
function roomOn(G,l){const p=G.p.position;return !region(G,p.x-PW/2+3,p.y-PH/2+3,p.x+PW/2-3,p.y+PH/2-4,BIT[l]).some(b=>M.Collision.collides(G.p,b))}
/* a hook hangs, drops, holds and lifts: how far down it is, 0 to 1, at a given moment */
const LAMPSEQ=[0,1,2,1];function clawF(c,t){const ph=(((t+c.off)%c.per)+c.per)%c.per/c.per;if(c.kind==='cloud')return ph>=.5&&ph<.6?1:0;if(c.kind==='drone')return ph<.5?0:ph<.66?Math.pow((ph-.5)/.16,1.6):0;return ph<.5?0:ph<.58?(ph-.5)/.08:ph<.74?1:1-(ph-.74)/.26}
function drop(G,flung){if(G.grab){Composite.remove(G.engine.world,G.grab.c);if(flung){G.noB=G.grab.b;G.noT=.45}G.grab=null;G.hang=false}}
function die(G,why){if(G.dead||G.done||G.over)return;drop(G);G.climb=null;G.pull=0;G.dead=.001;G.deaths++;G.chainN=0;G.mult=1;G.ev.push({k:'die',why});Body.setVelocity(G.p,{x:0,y:-5})}
function respawn(G){const c=G.cp;if(c.lives<=0){G.over=true;G.ev.push({k:'fail'});return}c.lives--;G.dead=0;G.singed=0;G.wound=0;G.reel=null;G.inv=1.5;setLayer(G,c.layer);Body.setPosition(G.p,{x:c.x,y:c.y-PH/2-2});Body.setVelocity(G.p,{x:0,y:0});
 for(const b of G.loose)if(b.kind==='d'&&(b.position.y>G.L.h+100)){Body.setPosition(b,b.home);Body.setVelocity(b,{x:0,y:0})}for(const b of G.rides){b.s=0;b.v=0;b.go=false;Body.setPosition(b,{x:b.pts[0].x,y:b.pts[0].y+11})}G.ev.push({k:'respawn'})}

function step(G,dt,IN){if(G.done||G.over){G.ev.length=G.ev.length;return}G.t+=dt;const p=G.p,ev=G.ev,jp=IN.jump&&!G.pj,iy=IN.y||0;let lp=IN.layer&&!G.pl?IN.layer:0;G.pj=IN.jump;G.pl=IN.layer;G.noLT=Math.max(0,G.noLT-dt);
 G.singed=Math.max(0,G.singed-dt);G.wound=Math.max(0,(G.wound||0)-dt);G.inv=Math.max(0,G.inv-dt);G.layerT=Math.max(0,G.layerT-dt);G.bounceT=Math.max(0,G.bounceT-dt);G.noT=Math.max(0,(G.noT||0)-dt);
 if(G.chainT>0){G.chainT-=dt;if(G.chainT<=0){if(G.mult>1)ev.push({k:'chain',mult:G.mult});G.chainN=0;G.mult=1}}
 /* things that move by themselves */
 /* the Baron shoves things off high places as you come near; they are deadly only while they fall */
 for(const b of G.falls){if(b.st===0&&p.position.x>b.trig){b.st=1;b.t=b.delay;ev.push({k:'push',x:b.position.x,y:b.position.y})}else if(b.st===1){b.t-=dt;if(b.t<=0){b.st=2;Body.setStatic(b,false);Body.setVelocity(b,{x:.6,y:0});Body.setAngularVelocity(b,.02)}}}
 /* things thrown at the bear: lobbed to come down where he stands, so a bear who keeps moving is missed */
 const SH=G.shots||(G.shots=[]),lob=(x0,y0,kind)=>{const dx=p.position.x-x0,n=clamp(Math.abs(dx)/5.4,38,74);SH.push({x:x0,y:y0,vx:dx/n,vy:(p.position.y-y0)/n-.15*n,r:kind==='rock'?15:11,kind,layer:G.layer,t:0,gy:Math.max(y0,p.position.y)+70});ev.push({k:'throw',x:x0,y:y0,kind})};
 for(const q of G.barons){if(q.act==='attack'){q.on=Math.abs(p.position.x-q.x)<560;if(q.on&&!q.seen){q.seen=true;ev.push({k:'baron',act:'taunt'})}}else if(!q.on&&p.position.x>q.trig){q.on=true;ev.push({k:'baron',act:q.act})}if(q.on)q.t+=dt;if(q.on&&!G.dead&&(q.act==='attack'||(q.act==='taunt'&&q.t<1.5))){q.cd=(q.cd==null?.7:q.cd)-dt;if(q.cd<=0&&Math.abs(p.position.x-q.x)<620){q.cd=q.act==='attack'?2.6:.6;lob(q.x,q.y-150,'moth')}}}
 {const g=G.ground;if(g&&g.kind==='ride'&&g.link&&!g.go)for(const b of G.rides)if(b.link===g.link)b.go=true}
 for(const b of G.rides){/* a cart sets off when you step on it, and follows its rails */if(!b.go&&G.ground===b)b.go=true;if(b.go&&b.s<b.len){b.v=Math.min(b.sp,b.v+.05,Math.max(.4,(b.len-b.s)*.06));b.s=Math.min(b.len,b.s+b.v)}let d=b.s,i=1;while(i<b.pts.length-1&&d>Math.hypot(b.pts[i].x-b.pts[i-1].x,b.pts[i].y-b.pts[i-1].y)){d-=Math.hypot(b.pts[i].x-b.pts[i-1].x,b.pts[i].y-b.pts[i-1].y);i++}
  const A=b.pts[i-1],B=b.pts[i],L=Math.hypot(B.x-A.x,B.y-A.y)||1,nx=A.x+(B.x-A.x)*d/L,ny=A.y+(B.y-A.y)*d/L+11;b.vel.x=nx-b.position.x;b.vel.y=ny-b.position.y;Body.setPosition(b,{x:nx,y:ny});Body.setVelocity(b,b.vel)}
 for(const b of G.cogs){Body.setAngle(b,b.angle+b.spin);Body.setAngularVelocity(b,b.spin)}
 for(const b of G.crumbs){if(b.gone>0){b.gone-=dt;b.drop+=dt;if(b.gone<=0){b.lm=b.lm0;b.collisionFilter.mask=b.lm0;b.shake=0;b.drop=0;ev.push({k:'crumbback'})}}else if(b.shake>0){b.shake-=dt;if(b.shake<=0){b.gone=3;b.drop=0;b.lm=0;b.collisionFilter.mask=0;ev.push({k:'crumb',x:b.position.x,y:b.position.y})}}else if(G.ground===b)b.shake=.5}
 /* what a scrap bear's weapon does. Zones are stretches of air that hurt while they are on (flame, a ram, a spinning flail, a blast);
    one that is not on yet is only the warning. Being hurt works as it does for anything thrown: the first knock singes, a second soon after is the end */
 const ZN=G.zones=[],hurtBear=vx=>{if(G.inv>0||G.dead)return;if((G.singed>0&&G.singed<2.4)||(G.wound>0&&G.wound<5.4))die(G,'hit');else if(G.singed<=0){G.singed=3;G.wound=6;drop(G);if(G.climb){G.climb=null;setLayer(G,G.layer)}Body.setVelocity(p,{x:vx>0?3:-3,y:-6});ev.push({k:'bonk'})}},
  zone=(q,a,b,up,lo,on,kind)=>ZN.push({x0:q.x+(q.dir>0?a:-b),x1:q.x+(q.dir>0?b:-a),y0:q.y-up,y1:q.y-lo,layer:q.layer,on,kind,q}),
  wfire=q=>{const d=q.dir,fy=q.y,ty=q.type,S=(o)=>SH.push(Object.assign({vy:0,g:0,layer:q.layer,t:0,gy:1e9,own:q},o));ev.push({k:'wfire',type:ty,x:q.x,y:q.y});
   if(ty==='chainsaw'){q.atk=1.1}
   else if(ty==='hammer'){q.atk=.25;for(const s of[-1,1])S({x:q.x+s*34,y:fy-13,vx:s*5,r:12,kind:'wave',life:.85})}
   else if(ty==='buzzsaw'){q.atk=.2;S({x:q.x+d*28,y:fy-15,vx:d*5.6,d,r:13,kind:'blade',life:2.6,turn:1.05})}
   else if(ty==='harpoon'){q.atk=.8;const x0=q.x+d*22,y0=fy-42,dx=p.position.x-x0,dy=p.position.y-y0,n=Math.hypot(dx,dy)/11||1;S({x:x0,y:y0,vx:dx/n,vy:dy/n,r:9,kind:'hook',life:.8})}
   else if(ty==='rocket'){q.atk=.3;S({x:q.x+d*26,y:fy-58,vx:d*3.7,vy:-.5,r:10,kind:'rocket',life:3.3,home:1,fl:fy})}
   else if(ty==='flame'){q.atk=1.3}
   else if(ty==='shotgun'){q.atk=.25;for(const vy of[0,-1.1,-2.2])S({x:q.x+d*28,y:fy-30,vx:d*7.4,vy,r:6,kind:'pellet',life:.55});q.x=clamp(q.x-d*10,q.x1,q.x2)}
   else if(ty==='cannon'){q.atk=.3;const x0=q.x+d*28,y0=fy-52,tx=p.position.x,dx=tx-x0,n=clamp(Math.abs(dx)/5.2,42,80),ty2=Math.abs(p.position.y+PH/2-fy)<110?fy:p.position.y+PH/2;S({x:x0,y:y0,vx:dx/n,vy:(ty2-y0)/n-.15*n,g:.3,r:15,kind:'ball',fy:ty2,tx});q.x=clamp(q.x-d*12,q.x1,q.x2)}
   else if(ty==='piledriver'){q.atk=.38}
   else if(ty==='flail'){q.atk=1.5}};
 for(const q of G.bugs){if(q.dead){q.dead+=dt;continue}if(q.hurt>0){q.hurt-=dt;if(WPN[q.type]){q.w=q.atk=0;q.swing=null;q.oy=0;q.rest=1.2}continue}let sp=1.15;const dx=p.position.x-q.x,ad=Math.abs(dx),near=!G.dead&&Math.abs(p.position.y+PH/2-q.y)<90,same=q.layer===G.layer,inb=p.position.x>q.x1-40&&p.position.x<q.x2+40,smart=G.n>=8||G.n===CN;
  /* each kind notices the bear, says so, and then does what its kind does: grunts charge and throw reels, wind-up guards turn about,
     robots with a red eye stop, take aim and fire a beam along the floor, the Brute throws rocks, and the rest come after him */
  const sees=!G.dead&&ad<430&&Math.abs(p.position.y+PH/2-q.y)<230;if(sees&&!q.saw&&smart&&q.type){q.saw=true;q.wait=q.type==='grunt'?.4:.25;ev.push({k:'alert',x:q.x,y:q.y})}else if(!sees&&ad>620)q.saw=false;
  if(q.wait>0){q.wait-=dt;if(ad>6)q.dir=dx<0?-1:1;continue}
  q.cd=(q.cd==null?1.1:q.cd)-(sees?dt:0);
  if(q.type==='grunt'){q.rush=near&&same&&ad<300&&inb;if(q.rush){q.dir=dx<0?-1:1;sp=2.1}else if(sees&&ad>280&&q.cd<=0){q.cd=3.3;q.dir=dx<0?-1:1;lob(q.x,q.y-46,'reel')}}
  else if(q.type==='windup'){sp=1.45;if(smart&&near&&same&&ad<150&&ad>20&&(dx<0?-1:1)!==q.dir){q.turn=(q.turn||0)+dt;if(q.turn>.55){q.dir=dx<0?-1:1;q.turn=0}}else q.turn=0}
  else if(q.type==='laser'){sp=.9;if(q.aim>0){q.aim-=dt;sp=0;if(q.aim<=0){SH.push({x:q.x+q.dir*18,y:q.y-22,vx:q.dir*8,vy:0,g:0,r:8,kind:'laser',layer:q.layer,t:0,gy:1e9});ev.push({k:'laser',x:q.x,y:q.y})}}else if(!G.dead&&same&&ad<430&&ad>70&&Math.abs(p.position.y+PH/2-q.y)<60&&q.cd<=0){q.dir=dx<0?-1:1;q.aim=.7;q.cd=2.6;ev.push({k:'alert',x:q.x,y:q.y})}}
  else if(q.type==='brute'){sp=1.3+(3-q.hp)*.45;if(near&&ad>6)q.dir=dx<0?-1:1;if(sees&&ad>230&&q.cd<=0){q.cd=3.8;lob(q.x,q.y-96,'rock')}}
  else if(WPN[q.type]){const W=WPN[q.type],ty=q.type,fy=q.y,lvl=Math.abs(p.position.y+PH/2-fy)<(ty==='cannon'||ty==='rocket'||ty==='harpoon'?200:72),can=!G.dead&&same&&lvl&&ad>24&&p.position.x>q.x1-W.rng&&p.position.x<q.x2+W.rng;sp=.95;q.rest=Math.max(0,(q.rest||0)-dt);
   if(q.swing){/* the harpoon bear hooks the roof and is hauled over to a new spot */const w=q.swing;w.t+=dt;const k=Math.min(1,w.t/1.05),e=(1-Math.cos(Math.PI*k))/2;q.x=w.a+(w.b-w.a)*e;q.oy=-Math.sin(Math.PI*k)*150;sp=0;if(k>=1){q.swing=null;q.oy=0;q.rest=.9;ev.push({k:'thud',x:q.x,y:q.y})}}
   else if(q.atk>0){q.atk-=dt;sp=0;
    if(ty==='chainsaw'){q.x=clamp(q.x+q.dir*3.5,q.x1-q.ext,q.x2+q.ext);q.rush=true}
    else if(ty==='flame')zone(q,22,185,82,0,true,'flame')
    else if(ty==='piledriver')zone(q,18,178,66,14,true,'ram')
    else if(ty==='flail'){ZN.push({x0:q.x-104,x1:q.x+104,y0:fy-128,y1:fy,layer:q.layer,on:true,kind:'flail',q});if(!G.dead&&ad>30)q.x=clamp(q.x+(dx<0?-1:1)*.8,q.x1,q.x2)}
    else if(ty==='harpoon'&&G.reel&&G.reel.q===q)q.atk=.1;
    if(q.atk<=0){q.atk=0;q.rush=false;q.rest=W.rest;ev.push({k:'wdone',type:ty,x:q.x,y:q.y})}}
   else if(q.w>0){q.w-=dt;sp=0;if(ty==='flame')zone(q,22,185,82,0,false,'flame');else if(ty==='piledriver')zone(q,18,178,66,14,false,'ram');else if(ty==='shotgun')zone(q,20,262,125,0,false,'shot');else if(ty==='flail')ZN.push({x0:q.x-104,x1:q.x+104,y0:fy-128,y1:fy,layer:q.layer,on:false,kind:'flail',q});if(q.w<=0){q.w=0;wfire(q)}}
   else if(q.rest>W.rest-1.7)sp=0;
   else if(q.rest<=0&&can&&ad<W.rng){q.dir=dx<0?-1:1;q.w=W.wind;ev.push({k:'wind',type:ty,x:q.x,y:q.y})}
   else if(ty==='harpoon'&&q.rest<=0&&!G.dead&&same&&ad>W.rng&&ad<900){const tx=clamp(p.position.x-(dx<0?-1:1)*170,q.x1,q.x2);if(Math.abs(tx-q.x)>110){q.dir=tx<q.x?-1:1;q.swing={a:q.x,b:tx,t:0};ev.push({k:'swing',x:q.x,y:q.y})}}
   else if(sees&&ad>30)q.dir=dx<0?-1:1;
   if(sp===0){continue}}
  else if(smart&&near&&same&&ad<190&&ad>10&&inb){q.dir=dx<0?-1:1;sp=1.5}
  q.x+=q.dir*sp;if(q.x>q.x2){q.x=q.x2;q.dir=-1}else if(q.x<q.x1){q.x=q.x1;q.dir=1}}
 for(let i=SH.length-1;i>=0;i--){const h=SH[i];h.t+=dt;h.vy+=h.g==null?.3:h.g;h.x+=h.vx;h.y+=h.vy;if(h.kind==='laser'&&h.t>1.5){SH.splice(i,1);continue}
  if(h.life&&(h.t>h.life||(h.own&&h.own.dead))){SH.splice(i,1);if(h.kind==='rocket')ev.push({k:'boom',x:h.x,y:h.y,small:1});continue}
  if(h.kind==='blade'&&h.t>h.turn){h.vx=clamp(h.vx-h.d*.4,-5.6,5.6);if(Math.abs(h.x-h.own.x)<24&&h.vx*h.d<0){SH.splice(i,1);continue}}
  if(h.home&&!G.dead){const a=Math.atan2(h.vy,h.vx),b=Math.atan2(p.position.y-h.y,p.position.x-h.x),d=Math.atan2(Math.sin(b-a),Math.cos(b-a)),n=a+clamp(d,-.04,.04);h.vx=Math.cos(n)*3.7;h.vy=Math.sin(n)*3.7;if(h.y>h.fl-13){h.y=h.fl-13;h.vy=Math.min(0,h.vy)}}
  if(h.kind==='ball'&&!h.land&&h.vy>0&&h.y>=h.fy-h.r){SH.splice(i,1);(G.blasts||(G.blasts=[])).push({x:h.x,y:h.fy,t:.3,layer:h.layer});ev.push({k:'boom',x:h.x,y:h.fy});continue}
  if(h.kind==='hook'&&G.inv<=0&&!G.dead&&!G.reel&&h.layer===G.layer&&Math.abs(h.x-p.position.x)<PW/2+6&&Math.abs(h.y-p.position.y)<PH/2+6){SH.splice(i,1);G.reel={q:h.own,t:0,n:0};drop(G);if(G.climb){G.climb=null;setLayer(G,G.layer)}ev.push({k:'hooked'});continue}
  /* what the Baron throws comes to rest: a needle sticks in the floor, a button spins where it falls, and then each is gone */
  if(h.fy!=null&&!h.land&&h.vy>0&&h.y>=h.fy-h.r){h.a=Math.atan2(h.vy,h.vx);h.land=h.kind==='needle'?1.1:h.kind==='button'?1.4:.02;h.y=h.fy-(h.kind==='needle'?6:h.r*.5);h.vx=h.vy=0;h.g=0;ev.push({k:'thud',x:h.x,y:h.y})}
  if(h.land){h.land-=dt;if(h.land<=0){SH.splice(i,1);continue}if(h.kind!=='button')continue}if(h.y>h.gy||h.t>4){SH.splice(i,1);ev.push({k:'thud',x:h.x,y:h.y});continue}
  if(G.inv<=0&&!G.dead&&h.layer===G.layer&&Math.abs(h.x-p.position.x)<PW/2+h.r-5&&Math.abs(h.y-p.position.y)<PH/2+h.r-5){SH.splice(i,1);if(h.kind==='rocket')ev.push({k:'boom',x:h.x,y:h.y,small:1});if((G.singed>0&&G.singed<2.4)||(h.own&&G.wound>0&&G.wound<5.4))die(G,'hit');else if(G.singed<=0){G.singed=3;if(h.own)G.wound=6;drop(G);if(G.climb){G.climb=null;setLayer(G,G.layer)}Body.setVelocity(p,{x:h.vx>0?3:-3,y:-6});ev.push({k:'bonk'})}}}
 /* hooked: the harpoon bear winds the line in and the bear comes with it. Two taps of JUMP snap the line; if he is hauled all the way in he takes a knock */
 if(G.reel){const R=G.reel,q=R.q,d=q.x-p.position.x;R.t+=dt;if(jp)R.n++;
  if(q.dead||q.hurt>0||G.dead||G.done){G.reel=null}
  else if(R.n>=2){G.reel=null;q.atk=0;q.rest=WPN.harpoon.rest;ev.push({k:'snap',x:p.position.x,y:p.position.y})}
  else if(Math.abs(d)<50||R.t>2.4){G.reel=null;q.atk=0;q.rest=WPN.harpoon.rest;if(Math.abs(d)<50)hurtBear(-d)}
  else{Body.setPosition(p,{x:p.position.x+(d<0?-1:1)*5.2,y:p.position.y});Body.setVelocity(p,{x:0,y:p.velocity.y})}}
 for(let i=(G.blasts||[]).length-1;i>=0;i--){const b=G.blasts[i];b.t-=dt;if(b.t<=0){G.blasts.splice(i,1);continue}ZN.push({x0:b.x-64,x1:b.x+64,y0:b.y-96,y1:b.y,layer:b.layer,on:true,kind:'blast',q:b})}
 if(G.inv<=0&&!G.dead)for(const z of ZN)if(z.on&&z.layer===G.layer&&p.position.x+PW/2-4>z.x0&&p.position.x-PW/2+4<z.x1&&p.position.y+PH/2-4>z.y0&&p.position.y-PH/2+4<z.y1){hurtBear(p.position.x-z.q.x);break}
 /* the Baron on the wing: over certain stretches he comes in, keeps just ahead of the bear and throws needles, buttons and thimbles in turn.
    Three spools on the nose send him off; he is back before long. Leave his stretch and he gives up the chase */
 for(const b of G.raids||[]){const px=p.position.x,inz=!G.dead&&px>b.x0&&px<b.x1;b.hurt=Math.max(0,b.hurt-dt);
  if(b.st==='off'){if(b.away>0)b.away-=dt;else if(inz){b.st='on';if(b.hp<=0)b.hp=3;b.x=px+460;b.yy=b.y-820;b.cd=1.5;ev.push({k:'raid'})}continue}
  const on=b.st==='on',tx=on?clamp(px+170*G.face,b.x0-100,b.x1+100):b.x+6,ty=on?b.y-250+Math.sin(G.t*2.3)*24:b.y-950;
  b.x+=clamp(tx-b.x,-3.4,3.4);b.yy+=clamp(ty-b.yy,-6,6);
  if(!on){if(b.yy<b.y-880){b.st='off';b.away=b.hp>0?4:13}continue}
  if(!inz){b.st='flee';continue}
  b.cd-=dt;if(b.cd<=0&&Math.abs(b.x-px)<520&&b.yy>b.y-420){const kd=['needle','button','thimble'][b.n++%3],fy=p.position.y+PH/2,x0=b.x,y0=b.yy+30,dx=px-x0;b.cd=kd==='needle'?1.3:1.7;
   if(kd==='needle'){const dy=fy-8-y0,n=Math.hypot(dx,dy)/11;SH.push({x:x0,y:y0,vx:dx/n,vy:dy/n,g:0,r:7,kind:kd,layer:G.layer,t:0,gy:1e9,fy})}
   else{const n=clamp(Math.abs(dx)/5,40,70);SH.push({x:x0,y:y0,vx:dx/n,vy:(fy-y0)/n-.15*n,r:kd==='button'?12:10,kind:kd,layer:G.layer,t:0,gy:1e9,fy})}
   ev.push({k:'throw',x:x0,y:y0,kind:kd})}}
 /* spools lie about to be picked up, three at most in the paws. The ACT button throws one: at the Baron if he is overhead, else ahead.
    With no spool in hand, a bear who carries a sword draws it and cuts down what stands in front of him */
 for(const q of G.spools||[]){if(q.t>0){q.t-=dt;continue}if(!G.dead&&(G.ammo||0)<3&&Math.abs(q.x-p.position.x)<32&&Math.abs(q.y-PH/2-p.position.y)<60){G.ammo=(G.ammo||0)+1;q.t=7;ev.push({k:'pick',n:G.ammo})}}
 {const act=IN.act&&!G.actWas;G.actWas=!!IN.act;G.slash=Math.max(0,(G.slash||0)-dt);G.actCd=Math.max(0,(G.actCd||0)-dt);const PSH=G.pshots||(G.pshots=[]);
  if(act&&!G.dead&&!G.done&&G.actCd<=0){const px=p.position.x,py=p.position.y,f=G.face;
   if(G.ammo>0){G.ammo--;G.actCd=.3;const b=(G.raids||[]).find(b=>b.st==='on');let vx=f*6.5,vy=-7.5;if(b){const dx=b.x-px,dy=b.yy-(py-20),n=clamp(Math.hypot(dx,dy)/11,16,46);vx=dx/n;vy=dy/n-.15*n}PSH.push({x:px,y:py-20,vx,vy,t:0,layer:G.layer});ev.push({k:'toss'})}
   else if(IN.sword){G.slash=.3;G.actCd=.42;ev.push({k:'slash'});
    for(const q of G.bugs){if(q.dead||q.layer!==G.layer||q.type==='brute')continue;const d=(q.x-px)*f;if(d>-14&&d<98&&Math.abs(q.y-(py+PH/2))<80){q.dead=.001;G.score+=30;ev.push({k:'stomp',x:q.x,y:q.y-15})}}
    for(let i=SH.length-1;i>=0;i--){const h=SH[i],d=(h.x-px)*f;if(d>-10&&d<95&&Math.abs(h.y-py)<70){SH.splice(i,1);ev.push({k:'thud',x:h.x,y:h.y})}}}}
  for(let i=PSH.length-1;i>=0;i--){const h=PSH[i];h.t+=dt;h.vy+=.3;h.x+=h.vx;h.y+=h.vy;let gone=h.t>2.2;
   for(const b of G.raids||[])if(b.st==='on'&&Math.abs(h.x-b.x)<54&&Math.abs(h.y-b.yy)<60){gone=true;b.hp--;b.hurt=.5;ev.push({k:'bhit',x:b.x,y:b.yy,hp:b.hp});if(b.hp<=0){b.st='flee';ev.push({k:'bflee'})}break}
   if(!gone)for(const q of G.bugs)if(!q.dead&&q.type!=='brute'&&q.layer===h.layer&&Math.abs(q.x-h.x)<30&&Math.abs(q.y-30-h.y)<40){gone=true;q.dead=.001;G.score+=30;ev.push({k:'stomp',x:q.x,y:q.y-15});break}
   if(gone)PSH.splice(i,1)}}
 /* the piano bridge: every key sounds underfoot; the glowing ones, stood on in the order of their dots, open the door */
 if(G.tune&&G.ground&&!G.dead){const u=G.tune,x=p.position.x;if(x>u.x0&&x<u.x1){const n=Math.floor((x-u.x0)/u.kw);if(n!==u.last){u.last=n;ev.push({k:'key',n})}
   const m=u.keys.findIndex(k=>Math.abs(x-k)<40);if(m!==u.on){u.on=m;if(m>=0&&!u.done&&!u.lit[m]){if(u.seq[u.at]===m){u.lit[m]=true;u.at++;ev.push({k:'keyok',n:u.at});if(u.at===u.seq.length){u.done=true;ev.push({k:'tune'})}}else{const first=u.seq[0]===m;u.lit=u.lit.map(()=>false);u.at=0;if(first){u.lit[m]=true;u.at=1;ev.push({k:'keyok',n:1})}else ev.push({k:'keybad'})}}}}else{u.last=-1;u.on=-1}}
 for(const b of G.belts)if(b.per){const d=Math.floor(G.t/b.per)%2?-1:1;if(d!==b.dir){b.dir=d;b.vel.x=b.sp0*d;if(Math.abs(b.position.x-p.position.x)<900)ev.push({k:'beltflip',x:b.position.x})}}
 for(const c of G.claws){c.f=clawF(c,G.t);c.y=c.y0+(c.fy-46-c.y0)*c.f;if(c.kind==='cloud'){const ph=(((G.t+c.off)%c.per)+c.per)%c.per/c.per,d=p.position.x-c.x;/* a storm cloud goes after the bear while he is on its patch, and drifts home when he leaves. It holds still from the moment it starts to crackle until it has struck, so a bear who keeps moving gets out from under it */
  if(!(ph>.36&&ph<.62))c.dx+=clamp((!G.dead&&Math.abs(d)<300?clamp(d,-260,260):0)-c.dx,-2.4,2.4)}}
 for(const q of G.lamps){const u=(G.t+q.off)/q.dw;q.lane=LAMPSEQ[Math.floor(u)%4];q.lit=u%1>.22}
 for(const b of G.movers){const u=.5-.5*Math.cos(G.t/b.per*Math.PI*2),nx=b.base.x+b.d.x*u,ny=b.base.y+b.d.y*u;b.vel.x=nx-b.position.x;b.vel.y=ny-b.position.y;Body.setPosition(b,{x:nx,y:ny});Body.setVelocity(b,b.vel)}
 for(const t of G.btns){const was=t.down;t.down=region(G,t.x-26,t.y-26,t.x+26,t.y-2,t.lm,G.loose).some(b=>b.kind==='d')||(!G.dead&&(BIT[G.layer]&t.lm)&&Math.abs(p.position.x-t.x)<30&&Math.abs(p.position.y+PH/2-t.y)<10)?1:0;if(t.down&&!was)ev.push({k:'btn'})}
 for(const b of G.doors){const want=G.btns.some(t=>t.id===b.id&&t.down)||(b.id==='boss'&&((G.boss&&G.boss.done)||G.bruteDown))||(b.id==='tune'&&G.tune&&G.tune.done)||(b.id==='timed'&&(((G.t+b.off)%b.per)+b.per)%b.per<b.per*.5)?1:0,o=clamp(b.open+(want?dt*1.6:-dt*.9),0,1);if(want&&b.open===0&&Math.abs(b.base.x-p.position.x)<700)ev.push({k:'door'});b.open=o;const ny=b.base.y-o*(b.h-8);b.vel.y=ny-b.position.y;Body.setPosition(b,{x:b.base.x,y:ny});Body.setVelocity(b,b.vel)}
 for(const b of G.pads)b.t=Math.max(0,b.t-dt);
 /* heavy things stand like furniture: walking into one does nothing. They only move while they are being hauled, or when there is nothing under them */
 for(const b of G.loose)if(b.heavy){const held=!!(G.grab&&G.grab.b===b&&!G.dead),rest=!held&&region(G,b.position.x-b.w/2+5,b.position.y+b.h/2-1,b.position.x+b.w/2-5,b.position.y+b.h/2+4,b.lm).some(o=>o!==b&&o!==p&&o.kind!=='fire'&&o.kind!=='zap'&&o.kind!=='slime');if(rest!==b.isStatic)Body.setStatic(b,rest)}
 /* drawers slide out of the back wall, reaching the back layer first and the front one last, and slide home again */
 for(const b of G.pops){const ph=((G.t+b.off)%b.per+b.per)%b.per,out=b.per*.58,tr=.5,e=ph<tr?ph/tr:ph<out?1:ph<out+tr?1-(ph-out)/tr:0,m=(e>.33?1:0)|(e>.66?2:0)|(e>.97?4:0);b.ext=e;b.left=ph<out?out-ph:0;if(m!==b.lm){if(m===7&&Math.abs(b.position.x-p.position.x)<600)ev.push({k:'pop',x:b.position.x,y:b.position.y});b.lm=m;b.collisionFilter.category=m;b.collisionFilter.mask=m}}
 /* things that roll out of the background, through the back layer, the middle and the front, and off the edge */
 for(const q of G.rolls){/* most roll out from the far wall; one shot by a machine or thrown by a henchman starts where he stands, at the same speed */const ph=((G.t+q.off)%q.per+q.per)%q.per,T=ROLLT*(4-q.from)/10;q.lam=ph<T?q.from+ph/T*(4-q.from):null;if(q.lam!==null&&!q.was&&Math.abs(q.x-p.position.x)<700)ev.push({k:'roll',x:q.x,y:q.y});q.was=q.lam!==null}
 if(G.dead){G.dead+=dt;p.collisionFilter.mask=0;if(G.dead>1.1){respawn(G);if(G.L.chase)G.chaseX=Math.min(G.chaseX,p.position.x-520)}Engine.update(G.engine,1000/60);return}
 /* feet */
 const px=p.position.x,py=p.position.y;Body.setPosition(G.probe,{x:px,y:py+PH/2+1.5});const under=region(G,px-PW/2+6,py+PH/2-2,px+PW/2-6,py+PH/2+5,BIT[G.layer]).filter(b=>b!==p&&b.kind!=='fire'&&b.kind!=='zap'&&!(G.grab&&G.grab.b===b&&b.kind==='ball')&&((b.angle===0&&!b.circleRadius)||!!M.Collision.collides(G.probe,b)));
 const was=!!G.ground;G.ground=p.velocity.y>-1.5&&under.length?under[0]:null;if(G.ground){if(!was&&G.air>.25)ev.push({k:'land'});G.air=0;G.coy=.1}else{G.air+=dt;G.coy=Math.max(0,G.coy-dt)}
 /* ladders and ropes: UP or DOWN beside one takes hold of it, and from then on nothing else is solid until you step or hop off */
 {const feet=py+PH/2;let lad=null;for(const l of G.ladders)if((l.lm&BIT[G.layer])&&Math.abs(px-l.x)<24&&feet>l.y1-6&&py-PH/2<l.y2){lad=l;break}
  G.atLadder=G.climb?2:lad?1:0;
  if(!G.climb&&lad&&!G.hang&&!(G.noL===lad&&G.noLT>0)&&((iy<0&&feet>lad.y1+8)||(iy>0&&feet<lad.y2-10&&(!G.ground||feet<lad.y1+8)))){drop(G);G.climb=lad;G.climbT=0;G.rung=0;ev.push({k:'climb'})}
  if(G.climb){const l=G.climb;lp=0;G.ground=null;G.air=0;G.coy=0;G.pull=0;p.collisionFilter.mask=0;const vy=iy*CLIMB,off=()=>{G.climb=null;setLayer(G,G.layer)};
   if(iy){G.climbT+=dt;G.rung+=dt;if(G.rung>.26){G.rung=0;ev.push({k:'rung'})}}
   if(jp&&roomOn(G,G.layer)){off();G.noL=l;G.noLT=.4;Body.setVelocity(p,{x:IN.x*SPEED,y:-JUMP*.84});ev.push({k:'jump'})}
   else if(iy<0&&feet+vy<=l.y1&&l.top){Body.setPosition(p,{x:l.x,y:l.y1-PH/2-1});Body.setVelocity(p,{x:0,y:0});off();ev.push({k:'land'})}
   else if(iy<0&&feet+vy<=l.y1&&l.ex){/* over the top and onto the ledge beside it */Body.setPosition(p,{x:px,y:l.y1-PH/2-3});off();G.mant=.3;G.mantD=l.ex;G.noL=l;G.noLT=.5;Body.setVelocity(p,{x:l.ex*3.4,y:-2.5})}
   else if(iy>0&&feet+vy>=l.y2){Body.setPosition(p,{x:l.x,y:l.y2-PH/2-1});Body.setVelocity(p,{x:0,y:0});off();G.noL=l;G.noLT=.25}
   else{const top=l.top||l.ex?l.y1:l.y1+PH*.8,stop=iy<0&&feet+vy<top;Body.setPosition(p,{x:px+(l.x-px)*.3,y:py});Body.setVelocity(p,{x:0,y:stop?0:vy});Body.applyForce(p,p.position,{x:0,y:-p.mass*G.engine.gravity.y*G.engine.gravity.scale})}}}
 if(!G.climb){
 /* stepping between layers */
 if(lp){const l=G.layer+lp;if(l>=0&&l<=2&&roomOn(G,l)){drop(G);setLayer(G,l);G.layerT=.22;ev.push({k:'layer',to:l})}else ev.push({k:'bump'})}
 /* grabbing; letting go of a swing flings you off it */
 let fl=false;if(IN.grab&&!G.grab){let best=null,bd=1e9;for(const b of region(G,px-PW/2-12,py-PH/2-14,px+PW/2+12,py+PH/2+4,BIT[G.layer],G.loose)){if(!b.grab||(b===G.noB&&G.noT>0))continue;const d=Math.hypot(b.position.x-px,b.position.y-py);if(d<bd){bd=d;best=b}}
  if(best){const c=Constraint.create({bodyA:p,pointA:{x:0,y:-8},bodyB:best,pointB:{x:0,y:0},stiffness:.7,damping:.1,length:Math.max(20,Math.min(bd,best.kind==='ball'?46:62))});Composite.add(G.engine.world,c);G.grab={c,b:best};ev.push({k:'grab'})}}
 else if(!IN.grab&&G.grab){if(G.hang)fl=true;else drop(G)}
 G.hang=!!(G.grab&&!G.ground&&G.grab.b.kind==='ball');if(fl&&!G.hang){drop(G);fl=false}
 /* running, and pumping a swing */
 const gr=G.ground;let carry=0;if(gr){if(gr.spin)carry=-gr.spin*(py+PH/2-gr.position.y);else if(gr.vel)carry=gr.vel.x;else if(!gr.isStatic)carry=clamp(gr.velocity.x,-6,6)}let vx=p.velocity.x,vy=p.velocity.y;
 if(G.hang){Body.applyForce(G.grab.b,G.grab.b.position,{x:IN.x*.0011,y:0});Body.applyForce(p,p.position,{x:IN.x*.0009,y:0})}
 else{/* dragging: he faces what he holds. A heavy thing comes in heaves, a little at a time, and only while he keeps hauling */
  const hb=G.grab&&G.ground&&G.grab.b.kind==='d'?G.grab.b:null;let slow=G.grab&&G.ground?.6:1;G.pull=0;
  if(hb){const side=hb.position.x>px?1:-1;G.face=side;G.pull=IN.x?(IN.x*side<0?-1:1):0;
   if(hb.heavy){if(IN.x)G.pullT+=dt;const ph=(G.pullT*1.25)%1,surge=IN.x&&ph<.6?Math.sin(ph/.6*Math.PI):0;slow=.03+.4*surge;if(IN.x&&ph<G.pullPh)ev.push({k:'heave',x:hb.position.x-side*hb.w/2,y:hb.position.y+hb.h/2,dir:G.pull});G.pullPh=ph;G.surge=surge}}
  else G.surge=0;
  vx=lerp(vx-carry,IN.x*SPEED*slow,G.ground?.34:.13)+carry;if(G.mant>0){G.mant-=dt;vx=G.mantD*3.4}
  if(hb&&hb.heavy)Body.setVelocity(hb,{x:IN.x?vx:hb.velocity.x*.5,y:hb.velocity.y})}
 if(IN.x){if(!G.pull)G.face=IN.x>0?1:-1;if(G.ground)G.walk+=dt*Math.abs(IN.x)*(G.pull?5:9)}
 /* jumping: hold for a higher, floatier hop */
 if((jp||fl)&&(G.ground||G.coy>0||G.hang)){if(G.hang){vx=p.velocity.x*1.25+IN.x*1.2;vy=Math.min(p.velocity.y,0)-JUMP*.72;drop(G,1)}else vy=-JUMP+(G.ground&&G.ground.vel?Math.min(0,G.ground.vel.y):0);G.coy=0;G.ground=null;ev.push({k:'jump'})}
 if(IN.jump&&vy<0&&!G.hang&&G.bounceT<=0)Body.applyForce(p,p.position,{x:0,y:-p.mass*G.engine.gravity.scale*.5});
 if(!G.hang)Body.setVelocity(p,{x:vx,y:vy})}
 /* thin ledges on the big stages let the bear up through them from below, and hold him once he is above */
 for(const b of G.oneway||[]){const lm=G.p.position.y+PH/2>b.position.y-b.h/2+6?0:b.lm0;if(b.lm!==lm){b.lm=lm;b.collisionFilter.category=lm;b.collisionFilter.mask=lm}}
 Engine.update(G.engine,1000/60);
 /* emptied of stuffing, the bear is light: he falls slowly and so jumps far */
 if(G.floaty&&p.velocity.y>2.1&&!G.climb)Body.setVelocity(p,{x:p.velocity.x,y:2.1});
 const x=p.position.x,y=p.position.y,bit=BIT[G.layer];
 /* the tower coming down behind him: it starts when he sets off, and anything it reaches is gone */
 if(G.L.chase){if(x>520||G.chaseX>-900)G.chaseX=Math.max(G.chaseX,-400)+G.L.chase;if(G.inv<=0&&x<G.chaseX){die(G,'collapse')}}
 /* springs */
 for(const b of G.pads)if((b.lm&bit)&&Math.abs(x-b.x)<b.w/2&&Math.abs(y+PH/2-b.y)<8&&p.velocity.y>=-1){Body.setVelocity(p,{x:p.velocity.x,y:-16});b.t=.3;G.bounceT=.9;G.ground=null;ev.push({k:'bounce'})}
 /* what hurts */
 if(G.inv<=0)for(const b of region(G,x-PW/2-2,y-PH/2-2,x+PW/2+2,y+PH/2+3,bit,G.haz)){if(b.kind==='zap'||b.kind==='slime'){die(G,b.kind);break}if(G.singed>0&&G.singed<2.4){die(G,'fire');break}if(G.singed<=0){G.singed=3;drop(G);if(G.climb){G.climb=null;setLayer(G,G.layer)}Body.setVelocity(p,{x:-G.face*1.5,y:-8.4});ev.push({k:'singe'})}}
 if(G.inv<=0&&!G.dead)for(const q of G.rolls)if(q.lam!==null&&Math.abs(q.lam-G.layer)<.62&&Math.abs(q.x-x)<q.r+PW/2-7&&y+PH/2>q.y-q.r*2+10&&y-PH/2<q.y){die(G,'roll');break}
 if(G.inv<=0&&!G.dead){for(const c of G.claws)if(c.f>(c.kind==='drone'?.25:.5)&&Math.abs(c.x+(c.dx||0)-x)<PW/2+24&&c.y>y-PH/2-6){die(G,c.kind==='hook'?'claw':c.kind);break}
  for(const q of G.cages)if(!q.open&&Math.abs(q.x-x)<54&&Math.abs(y+PH/2-q.y)<90){q.open=true;G.freed++;G.score+=100;ev.push({k:'free',x:q.x,y:q.y,n:G.freed})}
  for(const q of G.stuffs)if(!q.got&&Math.abs(q.x-x)<40&&Math.abs(q.y-y)<60){q.got=true;G.floaty=false;G.score+=200;ev.push({k:'restuff',x:q.x,y:q.y})}
  for(const q of G.lamps)if(q.lit&&q.lane===G.layer&&Math.abs(q.x-x)<q.w/2&&Math.abs(y+PH/2-q.y)<150){die(G,'lamp');break}}
 for(const q of G.bugs){const big=q.type==='brute',tall=!!WPN[q.type];if(q.dead||q.hurt>0||(!big&&q.layer!==G.layer)||Math.abs(q.x-x)>PW/2+(big?40:tall?22:20)||Math.abs(q.y+(q.oy||0)-(big?52:tall?46:15)-y)>PH/2+(big?56:tall?46:15))continue;
  if(p.velocity.y>.8&&y+PH/2<q.y+(q.oy||0)-(big?62:tall?52:9)){Body.setVelocity(p,{x:p.velocity.x,y:IN.jump?-9.4:-6.5});G.ground=null;if(--q.hp>0){q.hurt=1.4;G.score+=50;ev.push({k:'brutehit',hp:q.hp,x:q.x,y:q.y})}else{q.dead=.001;G.score+=big?300:30;if(big){G.bruteDown=true;ev.push({k:'brutedown',x:q.x,y:q.y})}}ev.push({k:'stomp',x:q.x,y:q.y-(big?100:tall?92:15)})}else if(tall){hurtBear(x-q.x)}else if(G.inv<=0){die(G,big?'brute':'bug');break}}
 for(const b of G.falls)if(b.st===2&&b.velocity.y>3&&G.inv<=0&&(b.lm&bit)&&Math.abs(b.position.x-x)<b.w/2+PW/2-4&&b.position.y<y&&y-b.position.y<PH/2+b.h/2+6){die(G,'crush');break}
 /* the last fight: his grabbing machine follows you and drops crates; stand on each lit button to shut it down */
 {const B=G.boss;if(B&&!B.done){if(!B.on&&x>B.x1-70){B.on=true;ev.push({k:'bossin'})}if(B.on){B.t+=dt;B.hurt=Math.max(0,B.hurt-dt);const sp=4.4+(3-B.hp)*.4;if(B.hurt<=0)B.x+=clamp(clamp(x,B.x1,B.x2)-B.x,-sp,sp);B.next-=dt;
   if(B.next<=0&&B.hurt<=0){B.next=[0,1.15,1.4,1.7][B.hp];B.crates.push({x:B.x,y:B.y+50,vy:0});ev.push({k:'crate'})}
   for(const c of B.crates){c.vy+=.3;c.y+=c.vy;if(c.y>B.fy-24){c.dead=1;ev.push({k:'smash',x:c.x,y:B.fy})}else if(!G.dead&&G.inv<=0&&Math.abs(c.x-x)<PW/2+18&&Math.abs(c.y-y)<PH/2+18)die(G,'crate')}B.crates=B.crates.filter(c=>!c.dead);
   /* a stop-button has to be stood on for a moment, which is long enough for the machine to come over */const bx=B.btn[3-B.hp],onb=!G.dead&&!!G.ground&&B.hurt<=0&&Math.abs(x-bx)<46&&Math.abs(y+PH/2-B.fy)<14;if(onb&&!B.was)ev.push({k:'btn'});B.was=onb;if(G.dead)B.hold=0;B.hold=clamp(B.hold+(onb?dt:-dt*.3),0,1.5);if(B.hold>=1.5){B.hold=0;B.hp--;B.hurt=.8;B.next=.5;B.crates.length=0;ev.push({k:'bosshit',hp:B.hp,x:bx});if(B.hp<=0){B.done=true;ev.push({k:'bossdown'})}}}}}
 if(y>(G.L.low||G.L.h)+160)die(G,'fall');
 for(const q of G.secrets)if(!q.found&&x>q.x&&x<q.x+q.w&&y>q.y&&y<q.y+q.h){q.found=true;G.score+=100;ev.push({k:'secret',x,y})}
 /* what you collect */
 for(const q of G.bubbles)if(!q.got&&q.layer===G.layer&&Math.abs(q.x-x)<PW/2+13&&Math.abs(q.y-y)<PH/2+13){q.got=1;G.got++;G.chainN++;G.chainT=1.7;G.mult=Math.min(5,1+Math.floor(G.chainN/5));G.score+=10*G.mult;ev.push({k:'bubble',x:q.x,y:q.y,mult:G.mult})}
 for(const q of G.prizes)if(!q.got&&q.layer===G.layer&&Math.abs(q.x-x)<PW/2+24&&Math.abs(q.y-y)<PH/2+24){q.got=1;G.score+=50;G.found.push(q.id);ev.push({k:'prize',id:q.id,x:q.x,y:q.y})}
 for(const c of G.cps)if(!c.on&&Math.abs(c.x-x)<44&&Math.abs(c.y-(y+PH/2))<90){for(const o of G.cps)o.on=false;c.on=true;c.lives=c.max;G.cp=c;ev.push({k:'cp'})}
 if(G.end&&Math.abs(G.end.x-x)<50&&Math.abs(G.end.y-(y+PH/2))<60&&G.ground){drop(G);G.done={score:G.score,aced:G.deaths===0,bubbles:G.got,total:G.total,prizes:G.found.slice(),prizeTotal:G.prizes.length,time:G.t};ev.push({k:'end'})}}

/* more tries at the checkpoint that ran out */
function revive(G,n){if(!G.over)return;G.over=false;G.cp.lives=Math.max(1,n);respawn(G)}
/* ---------- a level the player made ----------
   The level maker draws on a grid: columns 100 wide, rows 60 tall. spec = {name, kind, cols:[ground height of each column in rows, 0 = a pit],
   items:[{t:'ledge'|'bub'|'cp'|'bug'|'end'|'m', c:column, r:row, id:model, s:size}]}. This turns it into a level like the built-in ones. */
const CN=900,MK={CW:100,RH:60,MAXC:80,MAXH:8,top:h=>720-h*60};
/* models in the level maker that are enemies, and the kind each one is; and those that are overhead hazards */
const LIVE={'henchman-grunt':'grunt','henchman-windup':'windup','henchman-brute':'brute','tin-robot':'laser','scrap-chainsaw':'chainsaw','scrap-hammer':'hammer','scrap-buzzsaw':'buzzsaw','scrap-harpoon':'harpoon','scrap-rocket':'rocket','scrap-flamethrower':'flame','scrap-shotgun':'shotgun','scrap-cannon':'cannon','scrap-piledriver':'piledriver','scrap-flail':'flail'},HAZ={'boulder-drone':'drone','friendly-cloud':'cloud','lightning-cloud':'cloud','lightning-cloud-charging':'cloud','grabbing-claw':''};
function makeLevel(spec){const R=[],D=[],cols=(spec.cols||[]).slice(0,MK.MAXC).map(h=>Math.max(0,Math.min(MK.MAXH,h|0)));while(cols.length<8)cols.push(2);cols[0]=cols[0]||2;cols[1]=cols[1]||cols[0];
 const N=cols.length,items=(spec.items||[]).filter(i=>i&&i.c>=0&&i.c<N),endIt=items.find(i=>i.t==='end'),ec=endIt?endIt.c:N-1;if(!cols[ec])cols[ec]=2;
 const ground=cols.concat([cols[N-1]||2,cols[N-1]||2,cols[N-1]||2]),topAt=c=>MK.top(ground[Math.max(0,Math.min(ground.length-1,c))]||0);
 R.push(['s',-300,topAt(0),300,800-topAt(0),7,'wood']);
 for(let c=0;c<ground.length;){let e=c;while(e<ground.length&&ground[e]===ground[c])e++;const x=c*MK.CW,w=(e-c)*MK.CW;if(ground[c])R.push(['s',x,MK.top(ground[c]),w,800-MK.top(ground[c]),7,'wood']);else R.push(['zap',x,720,w,60,7]);c=e}
 /* ledges: neighbours in a row join into one plank */
 const led=items.filter(i=>i.t==='ledge').sort((a,b)=>a.r-b.r||a.c-b.c);for(let i=0;i<led.length;){let j=i;while(j+1<led.length&&led[j+1].r===led[i].r&&led[j+1].c===led[j].c+1)j++;R.push(['s',led[i].c*MK.CW,MK.top(led[i].r),(j-i+1)*MK.CW,22,7,'card']);i=j+1}
 for(const i of items){const x=i.c*MK.CW+50,gy=topAt(i.c);if(i.t==='bub')R.push(['b',x,MK.top(i.r)-28,1]);else if(i.t==='cp'&&ground[i.c])R.push(['cp',x,gy,1,0]);
  else if(i.t==='bug'&&ground[i.c]){let a=i.c,b=i.c;while(a>0&&ground[a-1]===ground[i.c]&&i.c-a<2)a--;while(b<ground.length-1&&ground[b+1]===ground[i.c]&&b-i.c<2)b++;if(b>a)R.push(['bug',a*MK.CW+24,(b+1)*MK.CW-24,gy,1])}
  else if(i.t==='m'&&i.id){const id=String(i.id).replace(/[^a-z0-9-]/g,''),sz=[1.6,2.8,4.6][i.s|0]||2.8,on=ground[i.c],back=()=>D.push([id,x*.02,sz,-3.7,-(on?gy:720)*.02]);
    /* models that do something: henchmen and the tin robot patrol and attack, the Baron brings his drones or his hooks, drones, storm clouds and claws
       work as they do in the story, the Sneak throws cotton reels, the camp sends out two grunts, and a stuffing machine shoots stuffing across the path
       wherever it was put. Every cloud is a storm cloud, and the tin robot fires its laser */
    if(on&&LIVE[id]!==undefined){const span=id==='henchman-brute'||id==='scrap-harpoon'?4:/^scrap-/.test(id)?3:2;let a=i.c,b=i.c;while(a>0&&ground[a-1]===on&&i.c-a<span)a--;while(b<ground.length-1&&ground[b+1]===on&&b-i.c<span)b++;R.push(['bug',a*MK.CW+24,(b+1)*MK.CW-24,gy,1,LIVE[id],0]);continue}
    if(on&&id==='baron-mothball'){R.push(['raid',x-700,x+700,gy],['spool',x-260,gy],['spool',x-170,gy],['spool',x+170,gy],['baron',x,gy,x,'attack'],['claw',x-180,gy-250,gy,3.4,0,'drone'],['claw',x+180,gy-250,gy,3.4,1.7,'drone']);continue}
    if(on&&id==='baron-boss'){back();R.push(['claw',x-170,gy-330,gy,3.4,0],['claw',x+170,gy-330,gy,3.4,1.7]);continue}
    if(on&&HAZ[id]!==undefined){R.push(['claw',x,gy-(HAZ[id]?250:330),gy,3.4,(i.c%4)*.85,HAZ[id]]);continue}
    if(on&&id==='henchman-sneak'){back();R.push(['roll',x,gy,30,3.7,(i.c%3)*1.2,'reel',-1.2]);continue}
    if(on&&id==='henchmen-camp'){back();for(const d of[-1,1]){const a=Math.max(0,i.c+(d<0?-3:1)),b=Math.min(ground.length-1,i.c+(d<0?-1:3));R.push(['bug',a*MK.CW+24,(b+1)*MK.CW-24,gy,1,'grunt'])}continue}
    if(on&&(id==='giant-stuffing-machine'||id==='bear-stuffing-machine'||id==='stuffing-station')){back();R.push(['roll',x,gy,30,3.7,(i.c%3)*1.2,'puff',-1.2]);continue}
   /* in the path it is solid, the size of the model, and the bear can stand on it; otherwise it is scenery behind the path */
   if(i.lane&&ground[i.c]){const w=Math.max(30,Math.min(600,i.w|0)),h=Math.max(20,Math.min(500,i.h|0));R.push(['s',x-w/2,gy-h,w,h,7,'hide']);D.push([id,x*.02,sz,0,-gy*.02])}else D.push([id,x*.02,sz,-3.7,-(ground[i.c]?gy:720)*.02])}}
 /* there is always a checkpoint where the bear starts, so a fall never ends the level outright */
 R.push(['cp',130,topAt(1),1,0]); R.push(['end',ec*MK.CW+50,topAt(ec)]);
 return {name:String(spec.name||'My level').slice(0,28),sub:'A level you made',kind:spec.kind||'table',story:'',w:ground.length*MK.CW+100,h:760,low:0,start:[80,topAt(0)-40,1],rows:R,hints:[],views:[],decor:D,custom:true}}
/* the bonus level, outside the story: an escape room. The order of the four plates is written in two halves, one up on the loft and one under the trunk */
const BONUS=track('The Locked Workshop','An escape room: four plates, one order','attic','The door has locked behind you. Somewhere in this room is the order of the four coloured plates.')
 .run(700,{cp:1,txt:'Locked in. Four coloured plates open the door, in one order only. Search the room.'})
 .loft(1000,{bug:0}).sign(-500,-356,'Half a note, pinned up high: FIRST YELLOW, THEN RED.')
 .run(360,{cp:1})
 .cellar(1000,{fire:0,txt:'Something is under that trunk. Hold GRAB and haul it off.'}).sign(-500,120,'The other half, hidden below: THEN GREEN. BLUE COMES LAST.',-1.95)
 .run(420,{cp:1,txt:'Stand on the plates in the right order. A wrong one starts you again.'})
 .plates([1,3,2,0],[0x3f6fb0,0xf2c531,0x4c9a57,0xd9485a])
 .run(500).end();
/* a second bonus level: the scrapyard, where each of the ten scrap bears waits in turn with its weapon */
const SCRAP=track('The Scrapyard','Ten scrap bears, ten weapons','depot','Out past the depot the Baron keeps what he has built from scrap: ten bears, each stitched to a weapon.')
 .run(620,{cp:1,txt:'Each scrap bear warns you before it strikes, and is spent afterwards. That is when to land on it. Twice.'})
 .foe('chainsaw',820,'CHAINSAW. It revs, then charges. Jump it.')
 .foe('hammer',820,'HAMMER. The slam sends a wave along the floor each way. Jump the wave.')
 .foe('buzzsaw',900,'BUZZSAW. The blade runs out along the floor and comes back. Jump it twice.')
 .foe('harpoon',1100,'HARPOON. It hooks you and winds you in: tap JUMP twice to snap the line. It also hooks the roof and swings across.')
 .foe('rocket',1000,'ROCKET. It follows you, but it turns slowly and soon burns out.')
 .foe('flame',820,'FLAMETHROWER. Stay out of reach while it burns, then go in while it cools.')
 .foe('shotgun',900,'SHOTGUN. Back off while it takes aim. It is slow to reload.')
 .foe('cannon',1000,'CANNON. The ball bursts where it lands. Keep moving.')
 .foe('piledriver',820,'PILEDRIVER. The ram punches straight out. Keep clear, or be above it.')
 .foe('flail',820,'FLAIL. Nothing gets near while it spins. Wait for it to tire.')
 .run(520,{cp:1,prize:'hat_bucket'}).end();
const api={WPN,SCRAP,BONUS,clawF,LAMPSEQ,LEVELS,HUB,newGame,step,revive,setLayer,roomOn,region,PW,PH,BIT,SPEED,JUMP,CLIMB,ROLLT,CN,MK,makeLevel,custom:null,ALIVE:Object.keys(LIVE).concat(Object.keys(HAZ),['baron-mothball','baron-boss','henchman-sneak','henchmen-camp']),SHOOTS:['giant-stuffing-machine','bear-stuffing-machine','stuffing-station']};
if(typeof module!=='undefined'&&module.exports)module.exports=api;root.SF=api;
})(typeof window!=='undefined'?window:globalThis);
