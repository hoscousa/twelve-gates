/* Stuffery: the rules. A physics side-scroller on three layers, with nothing drawn here.
   The physics is done by matter.js (MIT licence), loaded before this file. */
(function(root){
const M=root.Matter||require('matter-js'),{Engine,Bodies,Body,Composite,Constraint,Query}=M;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const PW=34,PH=54,SPEED=4,JUMP=7.6,BIT=[1,2,4],ALL=7;
/* ---- levels ----
   Everything is written as short rows. Layers are bits: 1 back, 2 middle, 4 front, 7 all three.
   s  solid          x,y,w,h,layers,material      d  loose block   x,y,w,h,layers,material (sponge can be grabbed)
   ball swinging sponge ball  x,y,r,layers,anchorX,anchorY          see seesaw x,y,w,layers
   mov moving platform x,y,w,h,layers,dx,dy,seconds                 door x,y,w,h,layers,id    btn x,y,layers,id
   fire / zap  x,y,w,h,layers      bounce x,y,w,layers      cp checkpoint x,y,layer,double      end x,y
   ramp sloping plank x1,y1,x2,y2,layers,material   bridge rope bridge x1,x2,y,planks,layers   bug wind-up bug x1,x2,y,layer
   ride cart on rails width,layers,speed,then x,y points   cog turning wheel x,y,r,layers,turn   belt conveyor x,y,w,h,layers,speed   crumb biscuit that gives way x,y,w,layers
   b bubble x,y,layer   bl row of bubbles x1,y,x2,count,layer   ba arc of bubbles cx,cy,r,count,layer   p prize x,y,layer,id   txt x,y,words */
const LEVELS=[
{name:'The Sewing Table',sub:'Learn the ropes, and the threads',w:3700,h:760,start:[80,560,1],rows:[
 ['s',-200,600,1100,200,7,'wood'],['txt',150,470,'Run, and jump'],['bl',240,560,520,6,1],
 ['s',620,540,160,60,7,'card'],['ba',700,470,80,5,1],
 ['s',1040,600,1460,200,7,'wood'],['ba',970,500,90,5,1],['cp',1110,600,1],
 ['txt',1290,440,'Up and down step between layers'],['s',1400,380,60,220,6,'card'],['bl',1380,560,1620,5,0],['p',1540,430,0,'hat_party'],
 ['txt',1700,440,'Hold GRAB to drag soft things'],['d',1680,530,70,70,2,'sponge'],['s',1900,430,600,170,7,'card'],['bl',1960,390,2300,6,1],['cp',2010,430,1],
 ['p',2420,300,1,'top_scarf'],
 ['s',2500,600,900,200,7,'wood'],['txt',2610,440,'Hot! One touch singes. Two pops.'],['fire',2700,588,100,12,7],['ba',2750,500,90,5,1],
 ['bounce',2980,600,90,7],['txt',2990,440,'Bouncy'],['ba',3030,330,70,5,1],['s',3190,330,410,40,7,'card'],['s',3400,330,300,470,7,'wood'],['bl',3230,290,3400,4,1],['end',3520,330]]},
{name:'Toy Shelf Tumble',sub:'See-saws, swings and a stubborn door',w:4700,h:760,start:[80,560,1],rows:[
 ['s',-200,600,960,200,7,'wood'],['cp',130,600,1],['bl',260,560,640,7,1],
 ['zap',760,700,380,60,7],['see',950,604,372,7],['s',772,640,14,60,7,'hide'],['s',1114,640,14,60,7,'hide'],['bl',820,540,1080,5,1],
 ['s',1140,600,760,200,7,'wood'],['cp',1230,600,1,1],['p',1500,410,2,'face_specs'],['s',1400,520,200,80,4,'card'],['bl',1380,560,1820,6,1],
 ['txt',1700,430,'Jump, hold GRAB, swing, let go'],['zap',1900,700,520,60,7],['ball',2040,440,26,2,2040,170],['ball',2270,440,26,2,2270,170],
 ['s',2420,600,820,200,7,'wood'],['cp',2500,600,1],['txt',2640,430,'The button wants something heavy'],['d',2610,530,70,70,2,'sponge'],['btn',2800,600,7,'a'],['door',3000,300,40,300,7,'a'],['s',3000,0,40,300,7,'card'],['p',2800,345,1,'top_cape'],
 ['bl',3080,560,3200,3,1],
 ['s',3240,640,620,160,7,'wood'],['fire',3240,628,620,12,7],['mov',3270,540,130,22,7,170,0,3.2],['mov',3620,520,130,22,7,-150,0,2.8],['bl',3300,480,3800,7,1],
 ['s',3860,600,900,200,7,'wood'],['cp',3930,600,1],['s',4180,520,120,80,7,'card'],['ba',4240,440,80,5,1],['p',4240,335,0,'hat_crown'],['end',4500,600]]},
{name:'Attic Express',sub:'Everything at once, and a train',w:5200,h:760,start:[80,560,1],rows:[
 ['s',-200,600,1300,200,7,'wood'],['cp',130,600,1],['bl',240,560,460,5,1],
 ['s',520,380,50,220,6,'card'],['s',760,380,50,220,3,'card'],['bl',560,560,740,4,0],['bl',800,560,980,4,2],['p',650,410,0,'hat_beanie'],
 ['zap',1100,700,760,60,7],['mov',1104,600,190,24,7,550,0,8.4],['bl',1200,540,1800,8,1],['fire',1470,470,44,44,7],['s',1470,0,44,470,7,'hide'],
 ['s',1860,600,600,200,7,'wood'],['cp',1940,600,1,1],
 ['bounce',2140,600,90,7],['s',2260,400,200,30,7,'card'],['ba',2190,330,70,5,1],['bounce',2360,400,80,7],['s',2460,200,500,600,7,'wood'],['ba',2410,150,70,5,1],['p',2505,70,1,'face_stache'],
 ['bl',2540,160,2900,6,1],['cp',2560,200,1],
 ['zap',2960,700,500,60,7],['ball',3100,60,26,2,3100,-200],['ball',3320,60,26,2,3320,-200],['s',3460,200,340,600,7,'wood'],
 ['s',3800,600,1500,200,7,'wood'],['bl',3840,300,3840,1,1],['cp',3900,600,1,1],
 ['txt',4060,430,'One last door'],['d',4020,530,70,70,2,'sponge'],['btn',4420,600,7,'z'],['door',4640,300,40,300,7,'z'],['s',4640,0,40,300,7,'card'],['p',4250,410,2,'top_overalls'],
 ['bl',4700,560,4900,4,1],['end',5000,600]]},
{name:'Garden Party',sub:'Bugs, a rope bridge and rolling logs',w:6200,h:760,start:[80,560,1],rows:[
 ['s',-200,600,900,200,7,'wood'],['cp',130,600,1],['bl',220,560,340,3,1],['txt',300,430,'Land on a bug to wind it down'],['bug',400,640,600,1],
 ['ramp',700,600,1000,480,7,'wood'],['bl',740,560,980,5,1],['s',1000,480,400,320,7,'card'],['p',1160,330,0,'hat_flower'],['bl',1060,440,1340,5,1],
 ['zap',1400,720,500,60,7],['bridge',1400,1900,480,9,7],['bl',1460,430,1840,7,1],
 ['s',1900,480,500,320,7,'card'],['cp',1980,480,1,1],['bug',2120,2340,480,1],
 ['ramp',2400,480,2700,600,7,'wood'],['bl',2440,460,2680,5,1],['s',2700,600,700,200,7,'wood'],['bug',2860,3140,600,1],['bl',2800,560,3300,8,1],['cp',3300,600,1],
 ['txt',3200,430,'Keep your feet moving on the logs'],['zap',3400,720,500,60,7],['cog',3540,650,112,7,.018],['cog',3740,650,112,7,.018],['ba',3540,470,80,5,1],['ba',3740,470,80,5,1],
 ['s',3870,600,630,200,7,'wood'],['cp',3980,600,1,1],['bl',4080,560,4380,5,1],
 ['txt',4300,430,'Biscuits do not hold for long'],['s',4500,640,630,160,7,'wood'],['fire',4500,628,630,12,7],['crumb',4560,560,110,7],['crumb',4740,530,110,7],['crumb',4920,560,110,7],['b',4615,500,1],['b',4795,470,1],['b',4975,500,1],
 ['s',5130,600,1200,200,7,'wood'],['cp',5210,600,1],['bug',5420,5700,600,1],['bug',5500,5780,600,1],['p',5600,410,2,'top_bow'],['bl',5320,560,5800,8,1],['end',5980,600]]},
{name:'Clockwork Kitchen',sub:'Conveyors, a cart on rails and a long way up',w:6900,h:760,start:[80,560,1],rows:[
 ['s',-200,600,800,200,7,'wood'],['cp',130,600,1],['bl',240,560,520,5,1],
 ['txt',700,430,'Run against the belt'],['belt',600,600,500,200,7,-1.7],['bl',660,560,1060,6,1],['belt',1100,600,400,200,7,2.2],['bl',1160,560,1440,4,1],
 ['s',1500,600,700,200,7,'wood'],['fire',1570,588,80,12,7],['ba',1610,500,90,5,1],['cp',1760,600,1,1],['bug',1880,2120,600,1],
 ['txt',2080,430,'All aboard'],['zap',2200,720,1090,60,7],['ride',170,7,3.2,2290,600,2520,600,2720,510,2960,510,3200,600],['bl',2380,550,2500,3,1],['bl',2760,460,2940,4,1],['p',2850,320,1,'face_shades'],
 ['s',3290,600,800,200,7,'wood'],['cp',3360,600,1,1],['bug',3560,3800,600,1],['bug',3700,3960,600,1],['bl',3480,560,4000,8,1],
 ['ramp',4090,600,4430,420,7,'wood'],['bl',4130,560,4400,5,1],['s',4430,420,100,380,7,'card'],['belt',4530,420,300,380,7,-2],['s',4830,420,200,380,7,'card'],['cp',4880,420,1],['bl',4560,380,4800,5,1],
 ['fire',5030,700,470,60,7],['bridge',5030,5500,420,9,7],['p',5265,290,1,'hat_chef'],['bl',5090,370,5440,6,1],
 ['s',5500,420,300,380,7,'card'],['ramp',5800,420,6100,600,7,'wood'],['bug',5560,5760,420,1],['s',6100,600,700,200,7,'wood'],['bl',6160,560,6400,5,1],['end',6540,600]]}];

function track(name,sub,kind,story){const R=[],H=[],HZ=kind==='sewer'?'slime':'zap';let x=-200,y=600,nm=0,nr=0;const fl=w=>R.push(['s',x,y,w,800-y,7,y<600?'card':'wood']),arc=(cx,cy)=>R.push(['ba',cx,cy,85,5,1]);
 const T={
  run(w,o){o=o||{};fl(w);const x0=x,a=x0<0?260:0;if(o.cp)R.push(['cp',x0+a+70,y,1,o.cp>1?1:0]);if(o.txt)R.push(['txt',x0+a+w*.4,y-170,o.txt]);
   if(o.fire){const fx=x0+a+(w-a)*.3;R.push(['fire',fx,y-12,90,12,7]);arc(fx+45,y-100)}
   for(let i=0;i<(o.bug||0);i++){const p=x0+a+(w-a)*(.25+i*.2),q=p+(w-a)*.2;R.push(['bug',p,q,y,1])}
   if(o.prize){H.push({k:'jump',x:x0+a+110});R.push(['p',x0+a+266,y-186,1,o.prize])}
   if(o.b!==0)R.push(['bl',x0+a+60,y-40,x0+w-60,Math.max(2,Math.floor((w-a-120)/120)),1]);
   if(o.baron)R.push(['baron',x0+a+(w-a)*.7,y,x0+a+(w-a)*.15,'taunt']);x+=w;return T},
  gap(w,hz){w=w||170;R.push([hz||HZ,x,720,w,60,7]);arc(x+w/2,y-110);x+=w;return T},
  up(d,w){d=d||120;w=w||300;R.push(['ramp',x,y,x+w,y-d,7,'wood']);x+=w;y-=d;return T},
  down(d,w){d=d||120;w=w||300;R.push(['ramp',x,y,x+w,y+d,7,'wood']);x+=w;y+=d;return T},
  swing(){R.push([HZ,x,720,520,60,7],['ball',x+140,y-160,26,2,x+140,y-430],['ball',x+370,y-160,26,2,x+370,y-430]);H.push({k:'swing',x});x+=520;return T},
  crumbs(){R.push(['s',x,y+40,630,760-y,7,'wood'],['fire',x,y+28,630,12,7],['crumb',x+60,y-40,110,7],['crumb',x+240,y-70,110,7],['crumb',x+420,y-40,110,7],['b',x+115,y-100,1],['b',x+295,y-130,1],['b',x+475,y-100,1]);H.push({k:'crumbs',x});x+=630;return T},
  movers(){R.push(['s',x,y+40,620,760-y,7,'wood'],['fire',x,y+28,620,12,7],['mov',x+30,y-60,130,22,7,170,0,3.2],['mov',x+380,y-80,130,22,7,-150,0,2.8],['bl',x+60,y-120,x+560,6,1]);H.push({k:'movers',x,i:nm});nm+=2;x+=620;return T},
  cogs(){/* the two logs overlap, so there is a dip between them and no gap to fall into */R.push([HZ,x,720,470,60,7],['cog',x+140,y+50,112,7,.018],['cog',x+340,y+50,112,7,.018],['ba',x+140,y-130,80,5,1],['ba',x+340,y-130,80,5,1]);x+=470;return T},
  bridge(w,hz){w=w||500;R.push([hz||HZ,x,720,w,60,7],['bridge',x,x+w,y,Math.round(w/55),7],['bl',x+60,y-50,x+w-60,Math.floor(w/90),1]);x+=w;return T},
  ride(){R.push([HZ,x,720,1090,60,7],['ride',170,7,3.2,x+90,y,x+320,y,x+520,y-90,x+760,y-90,x+1000,y],['bl',x+180,y-50,x+300,3,1],['bl',x+560,y-140,x+740,4,1]);H.push({k:'ride',x,i:nr++});x+=1090;return T},
  /* the roof of a train: it sets off when you step on, and signals hang low over two of the three layers */
  train(k){k=k||3;const len=560+k*420,obs=[];R.push(['zap',x,720,len+260,60,7],['ride',300,7,3.4,x+155,y,x+len+105,y]);for(let i=0;i<k;i++){const ox=x+640+i*420,lm=i%2?3:6;obs.push([ox,lm===6?0:2]);R.push(['s',ox,y-262,44,250,lm,'sign'],['bl',ox-170,y-60,ox-50,2,lm===6?0:2])}H.push({k:'train',x,i:nr++,obs});x+=len+260;return T},
  /* things that bob in the slime, and fat pipes to cross on */
  floats(){R.push([HZ,x,720,610,60,7],['mov',x+40,y-10,130,22,7,0,-60,2.6],['mov',x+240,y-60,130,22,7,0,60,3.1],['mov',x+440,y-10,130,22,7,0,-60,2.4],['bl',x+100,y-120,x+510,5,1]);H.push({k:'floats',x});nm+=3;x+=610;return T},
  pipes(){R.push([HZ,x,720,560,60,7],['cog',x+100,y+72,92,7,0],['cog',x+280,y+40,92,7,0],['cog',x+460,y+72,92,7,0],['ba',x+280,y-150,90,5,1]);x+=560;return T},
  belt(w,sp){R.push(['belt',x,y,w,800-y,7,sp],['bl',x+50,y-40,x+w-50,Math.floor(w/110),1]);x+=w;return T},
  pad(){fl(300);R.push(['bounce',x+90,y,90,7],['ba',x+140,y-260,70,5,1]);x+=300;y-=270;return T},
  walls(){fl(640);R.push(['s',x+200,y-220,50,220,6,'card'],['s',x+440,y-220,50,220,3,'card'],['bl',x+250,y-40,x+400,3,0],['bl',x+510,y-40,x+600,2,2]);H.push({k:'walls',x});x+=640;return T},
  books(n,mat){n=n||3;fl(760);H.push({k:'books',x});R.push(['ledge',x+290,y-200,n*95+60],['baron',x+270,y-200,x+110,'push']);for(let i=0;i<n;i++)R.push(['fall',x+110,x+330+i*95,y-264,70,64,7,mat||'book',.35+i*.28]);x+=760;return T},
  boss(){fl(1300);const a=x+120;R.push(['boss',a+60,a+1000,y-310,y,a+820,a+240,a+560],['s',a-90,y-640,40,470,7,'card'],['door',a+1080,y-300,40,300,7,'boss'],['s',a+1080,y-640,40,340,7,'card']);H.push({k:'boss'});x+=1300;return T},
  end(){fl(700);R.push(['end',x+420,y]);x+=700;return {name,sub,kind,story,w:x+100,h:760,start:[80,560,1],rows:R,hints:H}}};return T}
[['table','Fresh off the needle. Before any adventure, learn what paws are for.'],['shelf','A note on the toy shelf: every bear in town has vanished in the night.'],['attic','The old toys whisper of a moth-eaten thief called Baron Mothball.'],['garden','A trail of loose stuffing leads out across the garden.'],['kitchen','Through the kitchen and out by the cat flap. The chase is on.']].forEach((q,i)=>{LEVELS[i].kind=q[0];LEVELS[i].story=q[1]});
LEVELS.push(
 track('Midnight Bedroom','The night the bears went missing','bedroom','A child sleeps beside an empty space where a bear should be. He was just here.').run(900,{cp:1,txt:'Baron Mothball was here',baron:1}).gap(160).run(700,{bug:1,cp:1}).up().run(500,{prize:'hat_nightcap'}).bridge(500).run(500,{cp:2,bug:1}).down().run(600,{fire:1}).pad().run(600,{cp:1}).crumbs().run(500,{cp:1}).down(270,500).run(600,{bug:2}).end(),
 track('The Long Library','He does not like visitors','library','The Baron hides his sacks among the books, and he will throw the whole shelf at you.').run(800,{cp:1,txt:'Look up. Books fall where he pushes them.'}).books(3).run(400,{cp:1,bug:1}).walls().books(4).run(500,{cp:2,prize:'face_monocle'}).swing().run(500,{cp:1}).up().bridge(500,'fire').run(400,{cp:1}).down().books(4).run(500,{bug:2,fire:1}).end(),
 track('Rooftop Run','From chimney to chimney','roof','He flutters from roof to roof with a sack of bears on his back.').run(800,{cp:1,baron:1}).gap(170).run(420,{bug:1}).gap(180).run(420).gap(190).run(500,{cp:2}).swing().run(500,{cp:1,prize:'top_kerchief'}).cogs().run(500,{cp:1}).movers().run(500,{cp:2,bug:1}).pad().run(300).bridge(500).run(400,{cp:1}).crumbs().run(400).down(270,500).run(600,{bug:2}).end(),
 track('Lamplight Lane','Down among the lamp posts','street','He drops from the rooftops into the street below. Follow the tufts of stuffing between the lamp posts.').run(800,{cp:1,baron:1}).gap(170).run(450,{bug:1}).belt(450,-1.8).run(420,{cp:1}).ride().run(700,{cp:2,bug:2}).books(3,'crate').run(420,{prize:'hat_flatcap'}).swing().run(450,{cp:1}).crumbs().run(420,{bug:1}).bridge(500).run(400,{cp:1,fire:1}).down(180,420).run(600,{bug:2}).end(),
 track('The Night Line','On the roof of the last train','subway','He rides the last train out of town. So will you: on its roof. Mind the signals.').run(800,{cp:1,txt:'Step BACK or FRONT to slip past the signals'}).train(2).run(700,{cp:2,bug:1}).movers().run(450,{cp:1,prize:'face_goggles'}).train(3).run(700,{cp:2,bug:2}).gap(180).run(420).crumbs().run(450,{cp:1,baron:1}).train(4).run(600,{bug:1}).end(),
 track('Under the City','The quick way, and the sticky one','sewer','The tunnels under the city are the quickest way to the toy shop, and the stickiest. Do not fall in.').run(800,{cp:1}).pipes().run(450,{bug:1}).floats().run(450,{cp:1}).gap(180).run(400,{bug:1}).cogs().run(450,{cp:2,prize:'hat_duck'}).floats().run(380).swing().run(450,{cp:1,bug:2}).pipes().run(380).bridge(500).run(400,{cp:1}).crumbs().run(420).floats().run(600,{bug:2}).end(),
 track('Toy Shop Heist','Bare shelves after dark','toyshop','The toy shop shelves are bare. He has been here too, and he left things wound up.').run(800,{cp:1,baron:1}).belt(500,-1.7).run(400,{fire:1,cp:1}).ride().run(500,{cp:2,bug:2}).books(3,'block').run(400,{cp:1,prize:'hat_propeller'}).crumbs().run(450,{cp:1}).swing().run(700,{cp:1,bug:2}).movers().run(500,{bug:1}).end(),
 track('Parcel Depot','Follow the sacks','depot','Sacks of bears are being posted somewhere. Follow the parcels down the line.').run(800,{cp:1}).belt(450,-2).belt(400,2.3).run(450,{fire:1,cp:1}).cogs().run(700,{cp:1,bug:2}).ride().run(450,{cp:2,prize:'hat_postcap'}).movers().run(400).gap(190).run(400,{bug:1,cp:1}).up().bridge(550,'fire').run(400,{cp:1}).crumbs().run(400).down().run(500,{bug:2}).end(),
 track('Steam Laundry','A short cut, and a hot one','laundry','A short cut through the steam laundry, where everything spins, hisses or burns.').run(800,{cp:1}).pad().run(700,{bug:1}).swing().run(450,{cp:2}).crumbs().run(400).cogs().run(450,{cp:1,prize:'hat_shower'}).down(270,500).run(400,{fire:1}).swing().run(450,{cp:1}).movers().run(400).gap(190).run(450,{bug:2,fire:1}).end(),
 track('Factory Gates','Where all the parcels go','gates','Every parcel goes to one place: the gates of the Stuffery factory. He is taking it over.').run(800,{cp:1,baron:1}).belt(500,-2.1).run(380,{bug:1}).gap(190).run(420,{fire:1}).ride().run(700,{cp:2,bug:2}).swing().run(400).crumbs().run(420,{cp:1,prize:'hat_hard'}).books(4,'crate').run(380).movers().run(400,{cp:1}).cogs().run(400,{bug:2}).up().bridge(600,'fire').run(380).down().run(500,{bug:2,fire:1}).end(),
 track('The Great Stuffery','Set the bears free','factory','Baron Mothball has seized the factory and its stuffing machines. Shut down his grabbing machine and set every bear free.').run(800,{cp:1}).belt(450,-2.2).belt(350,2.4).run(380,{fire:1}).crumbs().run(700,{cp:1,bug:2}).swing().run(380).ride().run(700,{cp:2,bug:1}).movers().run(380).cogs().run(420,{cp:1,bug:2}).books(4,'crate').run(380).gap(190).run(520,{cp:2,txt:'Stand on each lit button to shut his machine down'}).boss().end());
function build(G){const L=G.L,W=G.engine.world,add=b=>{Composite.add(W,b);return b};
 const filt=(b,lm)=>{b.collisionFilter={group:0,category:lm,mask:lm};b.lm=lm;return b};
 for(const r of L.rows){const k=r[0];
  if(k==='s'){const b=filt(Bodies.rectangle(r[1]+r[3]/2,r[2]+r[4]/2,r[3],r[4],{isStatic:true,friction:.6}),r[5]);b.kind='s';b.mat=r[6];b.w=r[3];b.h=r[4];G.solids.push(add(b))}
  else if(k==='d'){const sp=r[6]==='sponge',b=filt(Bodies.rectangle(r[1]+r[3]/2,r[2]+r[4]/2,r[3],r[4],{friction:.5,frictionStatic:.6,frictionAir:.02,density:sp?.0009:.003,chamfer:{radius:6}}),r[5]);b.kind='d';b.mat=r[6];b.w=r[3];b.h=r[4];b.grab=sp;b.home={x:b.position.x,y:b.position.y};G.loose.push(add(b))}
  else if(k==='ball'){const b=filt(Bodies.circle(r[1],r[2],r[3],{friction:.4,frictionAir:.012,density:.0016}),r[4]);b.kind='ball';b.r=r[3];b.grab=true;b.anchor={x:r[5],y:r[6]};add(b);add(Constraint.create({pointA:{x:r[5],y:r[6]},bodyB:b,stiffness:1,length:Math.hypot(r[1]-r[5],r[2]-r[6])}));G.loose.push(b)}
  else if(k==='see'){const b=filt(Bodies.rectangle(r[1],r[2],r[3],16,{friction:.8,density:.004,frictionAir:.04}),r[4]);b.kind='see';b.w=r[3];b.h=16;add(b);add(Constraint.create({pointA:{x:r[1],y:r[2]},bodyB:b,stiffness:1,length:0}));G.loose.push(b)}
  else if(k==='mov'){const b=filt(Bodies.rectangle(r[1]+r[3]/2,r[2]+r[4]/2,r[3],r[4],{isStatic:true,friction:.8}),r[5]);b.kind='mov';b.w=r[3];b.h=r[4];b.base={x:b.position.x,y:b.position.y};b.d={x:r[6],y:r[7]};b.per=r[8];b.vel={x:0,y:0};G.movers.push(add(b))}
  else if(k==='door'){const b=filt(Bodies.rectangle(r[1]+r[3]/2,r[2]+r[4]/2,r[3],r[4],{isStatic:true}),r[5]);b.kind='door';b.w=r[3];b.h=r[4];b.id=r[6];b.base={x:b.position.x,y:b.position.y};b.open=0;b.vel={x:0,y:0};G.doors.push(add(b))}
  else if(k==='btn')G.btns.push({x:r[1],y:r[2],lm:r[3],id:r[4],down:0});
  else if(k==='fire'||k==='zap'||k==='slime'){const b=filt(Bodies.rectangle(r[1]+r[3]/2,r[2]+r[4]/2,r[3],r[4],{isStatic:true}),r[5]);b.kind=k;b.w=r[3];b.h=r[4];G.haz.push(add(b))}
  else if(k==='bounce')G.pads.push({x:r[1]+r[3]/2,y:r[2],w:r[3],lm:r[4],t:0});
  else if(k==='ramp'){const a=Math.atan2(r[4]-r[2],r[3]-r[1]),L=Math.hypot(r[3]-r[1],r[4]-r[2]),b=filt(Bodies.rectangle((r[1]+r[3])/2-Math.sin(a)*15,(r[2]+r[4])/2+Math.cos(a)*15,L,30,{isStatic:true,angle:a,friction:.6}),r[5]);b.kind='s';b.mat=r[6];b.w=L;b.h=30;G.solids.push(add(b))}
  else if(k==='bridge'){const n=r[4],pw=(r[2]-r[1])/n,grp=-(G.loose.length+2);let prev=null;for(let i=0;i<n;i++){const b=filt(Bodies.rectangle(r[1]+pw*(i+.5),r[3]+6,pw-4,12,{friction:.8,density:.0025,frictionAir:.03}),r[5]);b.collisionFilter.group=grp;b.kind='plank';b.w=pw-4;b.h=12;add(b);G.loose.push(b);
    if(!prev)add(Constraint.create({pointA:{x:r[1],y:r[3]+6},bodyB:b,pointB:{x:-pw/2+2,y:0},stiffness:.9,length:3}));else add(Constraint.create({bodyA:prev,pointA:{x:pw/2-2,y:0},bodyB:b,pointB:{x:-pw/2+2,y:0},stiffness:.9,length:5}));prev=b}
   add(Constraint.create({pointA:{x:r[2],y:r[3]+6},bodyB:prev,pointB:{x:pw/2-2,y:0},stiffness:.9,length:3}));G.posts.push({x:r[1],y:r[3],lm:r[5]},{x:r[2],y:r[3],lm:r[5]})}
  else if(k==='bug')G.bugs.push({x:(r[1]+r[2])/2,y:r[3],x1:r[1],x2:r[2],layer:r[4],dir:1,dead:0});
  else if(k==='ride'){const pts=[];for(let i=4;i<r.length;i+=2)pts.push({x:r[i],y:r[i+1]});const b=filt(Bodies.rectangle(pts[0].x,pts[0].y+11,r[1],22,{isStatic:true,friction:.8}),r[2]);b.kind='ride';b.w=r[1];b.h=22;b.pts=pts;b.sp=r[3];b.s=0;b.v=0;b.go=false;b.vel={x:0,y:0};b.len=0;for(let i=1;i<pts.length;i++)b.len+=Math.hypot(pts[i].x-pts[i-1].x,pts[i].y-pts[i-1].y);G.rides.push(add(b))}
  else if(k==='cog'){const b=filt(Bodies.circle(r[1],r[2],r[3],{isStatic:true,friction:.8},40),r[4]);b.kind='cog';b.r=r[3];b.spin=r[5];G.cogs.push(add(b))}
  else if(k==='belt'){const b=filt(Bodies.rectangle(r[1]+r[3]/2,r[2]+r[4]/2,r[3],r[4],{isStatic:true,friction:.6}),r[5]);b.kind='belt';b.w=r[3];b.h=r[4];b.vel={x:r[6],y:0};G.belts.push(add(b))}
  else if(k==='crumb'){const b=filt(Bodies.rectangle(r[1]+r[3]/2,r[2]+9,r[3],18,{isStatic:true,friction:.6}),r[4]);b.kind='crumb';b.w=r[3];b.h=18;b.lm0=r[4];b.shake=0;b.gone=0;b.drop=0;G.crumbs.push(add(b))}
  else if(k==='fall'){const b=filt(Bodies.rectangle(r[2]+r[4]/2,r[3]+r[5]/2,r[4],r[5],{friction:.7,frictionAir:.01,density:.004,chamfer:{radius:3}}),r[6]);Body.setStatic(b,true);b.kind='fall';b.mat=r[7];b.w=r[4];b.h=r[5];b.trig=r[1];b.delay=r[8]||0;b.st=0;b.t=0;G.falls.push(add(b))}
  else if(k==='ledge')G.ledges.push({x:r[1],y:r[2],w:r[3]});
  else if(k==='baron')G.barons.push({x:r[1],y:r[2],trig:r[3],act:r[4],t:0,on:false});
  else if(k==='boss')G.boss={x:(r[1]+r[2])/2,x1:r[1],x2:r[2],y:r[3],fy:r[4],btn:[r[5],r[6],r[7]],hp:3,t:0,next:1.8,crates:[],on:false,done:false,hurt:0,hold:0,was:false};
  else if(k==='cp')G.cps.push({x:r[1],y:r[2],layer:r[3],max:r[4]?6:3,lives:0,on:false});
  else if(k==='end')G.end={x:r[1],y:r[2]};
  else if(k==='b')G.bubbles.push({x:r[1],y:r[2],layer:r[3]});
  else if(k==='bl'){for(let i=0;i<r[4];i++)G.bubbles.push({x:r[4]>1?lerp(r[1],r[3],i/(r[4]-1)):r[1],y:r[2],layer:r[5]})}
  else if(k==='ba'){for(let i=0;i<r[4];i++){const a=Math.PI*(1-(i+.5)/r[4]);G.bubbles.push({x:r[1]+Math.cos(a)*r[3],y:r[2]-Math.sin(a)*r[3]*.6,layer:r[5]})}}
  else if(k==='p')G.prizes.push({x:r[1],y:r[2],layer:r[3],id:r[4]});
  else if(k==='txt')G.signs.push({x:r[1],y:r[2],s:r[3]})}}

/* the room the bear lives in between adventures */
const HUB={name:'Home',sub:'',kind:'hub',story:'',w:1500,h:760,start:[560,560,1],rows:[['s',-600,600,2800,200,7,'wood']],hints:[]};
function newGame(n){const L=n<0?HUB:LEVELS[n],G={n,L,engine:Engine.create({gravity:{x:0,y:1,scale:.0014}}),solids:[],loose:[],movers:[],doors:[],btns:[],haz:[],pads:[],cps:[],bubbles:[],prizes:[],signs:[],bugs:[],rides:[],cogs:[],belts:[],crumbs:[],posts:[],falls:[],ledges:[],barons:[],boss:null,end:null,ev:[],
  t:0,score:0,got:0,found:[],deaths:0,chainN:0,chainT:0,mult:1,layer:L.start[2],ground:null,air:0,coy:0,face:1,walk:0,singed:0,inv:0,dead:0,grab:null,hang:false,layerT:0,cp:null,done:null,over:false,pj:0,pl:0,pg:0,bounceT:0};
 G.engine.positionIterations=8;G.engine.velocityIterations=6;build(G);G.probe=Bodies.rectangle(0,0,PW-12,7);
 const p=Bodies.rectangle(L.start[0],L.start[1],PW,PH,{chamfer:{radius:15},inertia:Infinity,friction:0,frictionStatic:0,frictionAir:0,restitution:0,density:.0022});p.kind='bear';G.p=p;setLayer(G,G.layer);Composite.add(G.engine.world,p);
 G.total=G.bubbles.length;G.cp={x:L.start[0],y:L.start[1]+PH/2,layer:L.start[2],max:3,lives:3,on:true,start:true};return G}
function setLayer(G,l){G.layer=l;G.p.collisionFilter={group:0,category:BIT[l],mask:BIT[l]};G.p.lm=BIT[l]}
const world=G=>G.solids.concat(G.loose,G.movers,G.doors,G.haz,G.rides,G.cogs,G.belts,G.crumbs,G.falls);
function region(G,x0,y0,x1,y1,lm,list){return Query.region(list||world(G),{min:{x:x0,y:y0},max:{x:x1,y:y1}}).filter(b=>b.lm&lm)}
/* is there room for the bear on another layer, here? */
function roomOn(G,l){const p=G.p.position;return !region(G,p.x-PW/2+3,p.y-PH/2+3,p.x+PW/2-3,p.y+PH/2-4,BIT[l]).some(b=>M.Collision.collides(G.p,b))}
function drop(G,flung){if(G.grab){Composite.remove(G.engine.world,G.grab.c);if(flung){G.noB=G.grab.b;G.noT=.45}G.grab=null;G.hang=false}}
function die(G,why){if(G.dead||G.done||G.over)return;drop(G);G.dead=.001;G.deaths++;G.chainN=0;G.mult=1;G.ev.push({k:'die',why});Body.setVelocity(G.p,{x:0,y:-5})}
function respawn(G){const c=G.cp;if(c.lives<=0){G.over=true;G.ev.push({k:'fail'});return}c.lives--;G.dead=0;G.singed=0;G.inv=1.5;setLayer(G,c.layer);Body.setPosition(G.p,{x:c.x,y:c.y-PH/2-2});Body.setVelocity(G.p,{x:0,y:0});
 for(const b of G.loose)if(b.kind==='d'&&(b.position.y>G.L.h+100)){Body.setPosition(b,b.home);Body.setVelocity(b,{x:0,y:0})}for(const b of G.rides){b.s=0;b.v=0;b.go=false;Body.setPosition(b,{x:b.pts[0].x,y:b.pts[0].y+11})}G.ev.push({k:'respawn'})}

function step(G,dt,IN){if(G.done||G.over){G.ev.length=G.ev.length;return}G.t+=dt;const p=G.p,ev=G.ev,jp=IN.jump&&!G.pj,lp=IN.layer&&!G.pl?IN.layer:0;G.pj=IN.jump;G.pl=IN.layer;
 G.singed=Math.max(0,G.singed-dt);G.inv=Math.max(0,G.inv-dt);G.layerT=Math.max(0,G.layerT-dt);G.bounceT=Math.max(0,G.bounceT-dt);G.noT=Math.max(0,(G.noT||0)-dt);
 if(G.chainT>0){G.chainT-=dt;if(G.chainT<=0){if(G.mult>1)ev.push({k:'chain',mult:G.mult});G.chainN=0;G.mult=1}}
 /* things that move by themselves */
 /* the Baron shoves things off high places as you come near; they are deadly only while they fall */
 for(const b of G.falls){if(b.st===0&&p.position.x>b.trig){b.st=1;b.t=b.delay;ev.push({k:'push',x:b.position.x,y:b.position.y})}else if(b.st===1){b.t-=dt;if(b.t<=0){b.st=2;Body.setStatic(b,false);Body.setVelocity(b,{x:.6,y:0});Body.setAngularVelocity(b,.02)}}}
 for(const q of G.barons){if(!q.on&&p.position.x>q.trig){q.on=true;ev.push({k:'baron',act:q.act})}if(q.on)q.t+=dt}
 for(const b of G.rides){/* a cart sets off when you step on it, and follows its rails */if(!b.go&&G.ground===b)b.go=true;if(b.go&&b.s<b.len){b.v=Math.min(b.sp,b.v+.05,Math.max(.4,(b.len-b.s)*.06));b.s=Math.min(b.len,b.s+b.v)}let d=b.s,i=1;while(i<b.pts.length-1&&d>Math.hypot(b.pts[i].x-b.pts[i-1].x,b.pts[i].y-b.pts[i-1].y)){d-=Math.hypot(b.pts[i].x-b.pts[i-1].x,b.pts[i].y-b.pts[i-1].y);i++}
  const A=b.pts[i-1],B=b.pts[i],L=Math.hypot(B.x-A.x,B.y-A.y)||1,nx=A.x+(B.x-A.x)*d/L,ny=A.y+(B.y-A.y)*d/L+11;b.vel.x=nx-b.position.x;b.vel.y=ny-b.position.y;Body.setPosition(b,{x:nx,y:ny});Body.setVelocity(b,b.vel)}
 for(const b of G.cogs){Body.setAngle(b,b.angle+b.spin);Body.setAngularVelocity(b,b.spin)}
 for(const b of G.crumbs){if(b.gone>0){b.gone-=dt;b.drop+=dt;if(b.gone<=0){b.lm=b.lm0;b.collisionFilter.mask=b.lm0;b.shake=0;b.drop=0;ev.push({k:'crumbback'})}}else if(b.shake>0){b.shake-=dt;if(b.shake<=0){b.gone=3;b.drop=0;b.lm=0;b.collisionFilter.mask=0;ev.push({k:'crumb',x:b.position.x,y:b.position.y})}}else if(G.ground===b)b.shake=.5}
 for(const q of G.bugs){if(q.dead){q.dead+=dt;continue}q.x+=q.dir*1.15;if(q.x>q.x2){q.x=q.x2;q.dir=-1}else if(q.x<q.x1){q.x=q.x1;q.dir=1}}
 for(const b of G.movers){const u=.5-.5*Math.cos(G.t/b.per*Math.PI*2),nx=b.base.x+b.d.x*u,ny=b.base.y+b.d.y*u;b.vel.x=nx-b.position.x;b.vel.y=ny-b.position.y;Body.setPosition(b,{x:nx,y:ny});Body.setVelocity(b,b.vel)}
 for(const t of G.btns){const was=t.down;t.down=region(G,t.x-26,t.y-26,t.x+26,t.y-2,t.lm,G.loose).some(b=>b.kind==='d')||(!G.dead&&(BIT[G.layer]&t.lm)&&Math.abs(p.position.x-t.x)<30&&Math.abs(p.position.y+PH/2-t.y)<10)?1:0;if(t.down&&!was)ev.push({k:'btn'})}
 for(const b of G.doors){const want=G.btns.some(t=>t.id===b.id&&t.down)||(b.id==='boss'&&G.boss&&G.boss.done)?1:0,o=clamp(b.open+(want?dt*1.6:-dt*.9),0,1);if(want&&b.open===0)ev.push({k:'door'});b.open=o;const ny=b.base.y-o*(b.h-8);b.vel.y=ny-b.position.y;Body.setPosition(b,{x:b.base.x,y:ny});Body.setVelocity(b,b.vel)}
 for(const b of G.pads)b.t=Math.max(0,b.t-dt);
 if(G.dead){G.dead+=dt;p.collisionFilter.mask=0;if(G.dead>1.1)respawn(G);Engine.update(G.engine,1000/60);return}
 /* feet */
 const px=p.position.x,py=p.position.y;Body.setPosition(G.probe,{x:px,y:py+PH/2+1.5});const under=region(G,px-PW/2+6,py+PH/2-2,px+PW/2-6,py+PH/2+5,BIT[G.layer]).filter(b=>b!==p&&b.kind!=='fire'&&b.kind!=='zap'&&!(G.grab&&G.grab.b===b&&b.kind==='ball')&&((b.angle===0&&!b.circleRadius)||!!M.Collision.collides(G.probe,b)));
 const was=!!G.ground;G.ground=p.velocity.y>-1.5&&under.length?under[0]:null;if(G.ground){if(!was&&G.air>.25)ev.push({k:'land'});G.air=0;G.coy=.1}else{G.air+=dt;G.coy=Math.max(0,G.coy-dt)}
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
 else{const slow=G.grab&&G.ground?.6:1;vx=lerp(vx-carry,IN.x*SPEED*slow,G.ground?.34:.13)+carry}
 if(IN.x){G.face=IN.x>0?1:-1;if(G.ground)G.walk+=dt*Math.abs(IN.x)*9}
 /* jumping: hold for a higher, floatier hop */
 if((jp||fl)&&(G.ground||G.coy>0||G.hang)){if(G.hang){vx=p.velocity.x*1.25+IN.x*1.2;vy=Math.min(p.velocity.y,0)-JUMP*.72;drop(G,1)}else vy=-JUMP+(G.ground&&G.ground.vel?Math.min(0,G.ground.vel.y):0);G.coy=0;G.ground=null;ev.push({k:'jump'})}
 if(IN.jump&&vy<0&&!G.hang&&G.bounceT<=0)Body.applyForce(p,p.position,{x:0,y:-p.mass*G.engine.gravity.scale*.5});
 if(!G.hang)Body.setVelocity(p,{x:vx,y:vy});
 Engine.update(G.engine,1000/60);
 const x=p.position.x,y=p.position.y,bit=BIT[G.layer];
 /* springs */
 for(const b of G.pads)if((b.lm&bit)&&Math.abs(x-b.x)<b.w/2&&Math.abs(y+PH/2-b.y)<8&&p.velocity.y>=-1){Body.setVelocity(p,{x:p.velocity.x,y:-16});b.t=.3;G.bounceT=.9;G.ground=null;ev.push({k:'bounce'})}
 /* what hurts */
 if(G.inv<=0)for(const b of region(G,x-PW/2-2,y-PH/2-2,x+PW/2+2,y+PH/2+3,bit,G.haz)){if(b.kind==='zap'||b.kind==='slime'){die(G,b.kind);break}if(G.singed>0&&G.singed<2.4){die(G,'fire');break}if(G.singed<=0){G.singed=3;drop(G);Body.setVelocity(p,{x:-G.face*1.5,y:-8.4});ev.push({k:'singe'})}}
 for(const q of G.bugs){if(q.dead||q.layer!==G.layer||Math.abs(q.x-x)>PW/2+20||Math.abs(q.y-15-y)>PH/2+15)continue;if(p.velocity.y>.8&&y+PH/2<q.y-9){q.dead=.001;G.score+=30;Body.setVelocity(p,{x:p.velocity.x,y:IN.jump?-9.4:-6.5});G.ground=null;ev.push({k:'stomp',x:q.x,y:q.y-15})}else if(G.inv<=0){die(G,'bug');break}}
 for(const b of G.falls)if(b.st===2&&b.velocity.y>3&&G.inv<=0&&(b.lm&bit)&&Math.abs(b.position.x-x)<b.w/2+PW/2-4&&b.position.y<y&&y-b.position.y<PH/2+b.h/2+6){die(G,'crush');break}
 /* the last fight: his grabbing machine follows you and drops crates; stand on each lit button to shut it down */
 {const B=G.boss;if(B&&!B.done){if(!B.on&&x>B.x1-70){B.on=true;ev.push({k:'bossin'})}if(B.on){B.t+=dt;B.hurt=Math.max(0,B.hurt-dt);const sp=4.4+(3-B.hp)*.4;if(B.hurt<=0)B.x+=clamp(clamp(x,B.x1,B.x2)-B.x,-sp,sp);B.next-=dt;
   if(B.next<=0&&B.hurt<=0){B.next=[0,1.15,1.4,1.7][B.hp];B.crates.push({x:B.x,y:B.y+50,vy:0});ev.push({k:'crate'})}
   for(const c of B.crates){c.vy+=.3;c.y+=c.vy;if(c.y>B.fy-24){c.dead=1;ev.push({k:'smash',x:c.x,y:B.fy})}else if(!G.dead&&G.inv<=0&&Math.abs(c.x-x)<PW/2+18&&Math.abs(c.y-y)<PH/2+18)die(G,'crate')}B.crates=B.crates.filter(c=>!c.dead);
   /* a stop-button has to be stood on for a moment, which is long enough for the machine to come over */const bx=B.btn[3-B.hp],onb=!G.dead&&!!G.ground&&B.hurt<=0&&Math.abs(x-bx)<34&&Math.abs(y+PH/2-B.fy)<14;if(onb&&!B.was)ev.push({k:'btn'});B.was=onb;if(G.dead)B.hold=0;B.hold=clamp(B.hold+(onb?dt:-dt*.3),0,1.5);if(B.hold>=1.5){B.hold=0;B.hp--;B.hurt=.8;B.next=.5;B.crates.length=0;ev.push({k:'bosshit',hp:B.hp,x:bx});if(B.hp<=0){B.done=true;ev.push({k:'bossdown'})}}}}}
 if(y>G.L.h+160)die(G,'fall');
 /* what you collect */
 for(const q of G.bubbles)if(!q.got&&q.layer===G.layer&&Math.abs(q.x-x)<PW/2+13&&Math.abs(q.y-y)<PH/2+13){q.got=1;G.got++;G.chainN++;G.chainT=1.7;G.mult=Math.min(5,1+Math.floor(G.chainN/5));G.score+=10*G.mult;ev.push({k:'bubble',x:q.x,y:q.y,mult:G.mult})}
 for(const q of G.prizes)if(!q.got&&q.layer===G.layer&&Math.abs(q.x-x)<PW/2+24&&Math.abs(q.y-y)<PH/2+24){q.got=1;G.score+=50;G.found.push(q.id);ev.push({k:'prize',id:q.id,x:q.x,y:q.y})}
 for(const c of G.cps)if(!c.on&&Math.abs(c.x-x)<44&&Math.abs(c.y-(y+PH/2))<90){for(const o of G.cps)o.on=false;c.on=true;c.lives=c.max;G.cp=c;ev.push({k:'cp'})}
 if(G.end&&Math.abs(G.end.x-x)<50&&Math.abs(G.end.y-(y+PH/2))<60&&G.ground){drop(G);G.done={score:G.score,aced:G.deaths===0,bubbles:G.got,total:G.total,prizes:G.found.slice(),prizeTotal:G.prizes.length,time:G.t};ev.push({k:'end'})}}

const api={LEVELS,HUB,newGame,step,setLayer,roomOn,region,PW,PH,BIT,SPEED,JUMP};
if(typeof module!=='undefined'&&module.exports)module.exports=api;root.SF=api;
})(typeof window!=='undefined'?window:globalThis);
