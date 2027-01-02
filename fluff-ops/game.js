/* Fluff Ops: the rules. A first-person team shooter in the toy world: the map and what blocks what, how soldiers move,
   how guns behave, how the computer's soldiers think, streak rewards and the score. No drawing here. */
const clamp=(v,a,b)=>v<a?a:v>b?b:v,hyp=Math.hypot,TAU=Math.PI*2;
export const EYE=1.5,EYEC=1.0,RADIUS=.42,GRAV=16,STEP=.36;
/* a map with decks has floor only on them: step off and you fall */
const onDeck=(M,x,z,m)=>{m=m||0;for(const d of M.decks)if(x>=d.x0+m&&x<=d.x1-m&&z>=d.z0+m&&z<=d.z1-m)return true;return false};
/* dmg: per pellet; head: headshot multiplier; rpm; mag; res: spare rounds; rel: reload seconds (per shell for a shotgun);
   hip / ads: spread in degrees from the hip and down the sights; kick / kh: recoil up and sideways in degrees;
   r0..r1: damage falls to 55% between these distances; zoom: how far the sights zoom; move: speed while carrying it. */
export const WEAPONS={
 ar:{n:'RATCHET AR',cls:'Assault rifle',auto:1,dmg:27,head:1.5,rpm:620,mag:30,res:150,rel:2.0,hip:2.4,ads:.22,kick:.95,kh:.38,r0:28,r1:55,adsT:.22,zoom:1.35,move:.95,pel:1,snd:'ar',lvl:1},
 smg:{n:'ZIPPER SMG',cls:'Submachine gun',auto:1,dmg:20,head:1.4,rpm:860,mag:32,res:192,rel:1.7,hip:2.0,ads:.45,kick:.6,kh:.45,r0:12,r1:28,adsT:.16,zoom:1.2,move:1.04,pel:1,snd:'smg',lvl:2},
 sg:{n:'BUCKSHOT 12',cls:'Shotgun',auto:0,dmg:13,head:1.2,rpm:78,mag:6,res:36,rel:.55,shell:1,hip:4.2,ads:3.2,kick:3.2,kh:.8,r0:7,r1:17,adsT:.2,zoom:1.15,move:.98,pel:9,snd:'sg',lvl:3},
 dmr:{n:'NEEDLE DMR',cls:'Marksman rifle',auto:0,dmg:62,head:2.0,rpm:230,mag:10,res:60,rel:2.4,hip:4.5,ads:.04,kick:2.3,kh:.5,r0:60,r1:90,adsT:.3,zoom:3.2,scope:1,move:.92,pel:1,snd:'dmr',lvl:4},
 pistol:{n:'THIMBLE 9',cls:'Pistol',auto:0,dmg:30,head:1.5,rpm:420,mag:12,res:72,rel:1.3,hip:1.8,ads:.3,kick:1.3,kh:.4,r0:14,r1:30,adsT:.12,zoom:1.15,move:1.06,pel:1,snd:'pistol',sec:1,lvl:1},
 /* what the computer's soldiers carry: the bears fire their own arms, the henchmen carry scrap guns */
 armsg:{n:'Shotgun arm',auto:0,dmg:11,head:1.2,rpm:66,mag:6,rel:2.2,hip:4.6,r0:7,r1:16,pel:8,snd:'sg',pref:[3,11]},
 cannon:{n:'Cannon arm',auto:0,proj:'ball',rpm:32,mag:1,rel:1.9,snd:'cannon',pref:[9,26]},
 hr:{n:'Scrap rifle',auto:1,dmg:16,head:1.4,rpm:470,mag:24,rel:2.3,hip:2.2,r0:22,r1:45,pel:1,snd:'ar',pref:[7,24]},
 hsg:{n:'Scrap scattergun',auto:0,dmg:10,head:1.2,rpm:62,mag:5,rel:2.5,hip:4.8,r0:6,r1:15,pel:8,snd:'sg',pref:[3,10]},
 hsmg:{n:'Scrap buzzer',auto:1,dmg:9,head:1.3,rpm:640,mag:24,rel:2.0,hip:2.8,r0:10,r1:22,pel:1,snd:'smg',pref:[4,14]},
 hcan:{n:'Scrap mortar',auto:0,proj:'ball',pv:{sp:21,up:.16,g:9,r:3.2,dmg:70},rpm:26,mag:1,rel:2.4,snd:'cannon',r1:34,pref:[10,26]},
 hlaser:{n:'Laser eye',auto:0,dmg:20,head:1.2,rpm:64,mag:6,rel:2.2,hip:1.6,r0:30,r1:50,pel:1,snd:'laser',pref:[8,26]},
 hneedle:{n:'Needles',auto:0,proj:'needle',pv:{sp:30,up:.01,g:1,r:0,dmg:0,direct:24},rpm:120,mag:5,rel:2.1,snd:'blade',r1:40,pref:[7,22]},
 hcan2:{n:'Ironside launcher',auto:0,proj:'rocket',pv:{sp:23,up:0,g:0,r:3.6,dmg:62},rpm:58,mag:3,rel:2.7,snd:'rocket',r1:42,pref:[9,24]},
 /* the ten bears' own weapons: what each is built with. arm: part of the body; melee: a swing with reach (rng) and half-angle (arc);
    proj + pv: it throws something (speed, lift, gravity, blast radius, blast damage, damage of a direct hit); flame: short, wide, constant */
 'a-shotgun':{n:'SHOTGUN ARM',cls:'Built-in shotgun',arm:1,auto:0,dmg:14,head:1.2,rpm:74,mag:6,res:42,rel:.5,shell:1,hip:3.8,ads:3.0,kick:3.0,kh:.8,r0:8,r1:18,adsT:.18,zoom:1.12,move:1,pel:9,snd:'sg',pref:[3,11]},
 'a-cannon':{n:'CANNON ARM',cls:'Built-in cannon',arm:1,auto:0,proj:'ball',pv:{sp:21,up:.16,g:9,r:3.8,dmg:115},rpm:34,mag:1,res:16,rel:1.7,hip:1.2,ads:.6,kick:4,kh:.6,adsT:.25,zoom:1.15,move:.95,pel:1,snd:'cannon',r1:34,pref:[9,26]},
 'a-rocket':{n:'ROCKET ARM',cls:'Built-in launcher',arm:1,auto:0,proj:'rocket',pv:{sp:30,up:0,g:0,r:4.2,dmg:125},rpm:75,mag:4,res:16,rel:2.8,hip:1.5,ads:.4,kick:3,kh:.8,adsT:.25,zoom:1.25,move:.95,pel:1,snd:'rocket',r1:45,pref:[10,30]},
 'a-harpoon':{n:'HARPOON ARM',cls:'Built-in harpoon',arm:1,auto:0,dmg:96,head:1.8,rpm:52,mag:1,res:24,rel:1.35,hip:2.2,ads:.05,kick:2.5,kh:.4,r0:50,r1:80,adsT:.24,zoom:2.2,move:1,pel:1,snd:'harpoon',pull:7,pref:[8,30]},
 'a-buzzsaw':{n:'SAW ARM',cls:'Built-in blade thrower',arm:1,auto:0,proj:'blade',pv:{sp:36,up:.01,g:1.5,r:0,dmg:0,direct:72},rpm:150,mag:6,res:48,rel:1.9,hip:1.6,ads:.3,kick:1.4,kh:.5,adsT:.18,zoom:1.2,move:1.04,pel:1,snd:'blade',r1:40,pref:[5,22]},
 'a-flamethrower':{n:'FLAME ARM',cls:'Built-in flamethrower',arm:1,auto:1,flame:1,dmg:7.5,head:1,rpm:840,mag:120,res:360,rel:2.4,hip:7,ads:5,kick:.04,kh:.04,r0:5,r1:9,max:9.5,adsT:.18,zoom:1.05,move:1,pel:2,snd:'flame',pref:[2,7]},
 'a-chainsaw':{n:'CHAINSAW ARM',cls:'Built-in chainsaw',arm:1,melee:1,auto:1,dmg:26,head:1,rpm:560,rng:2.7,arc:.6,mag:1,res:0,rel:1,hip:0,ads:0,kick:.15,kh:.25,adsT:.2,zoom:1,move:1.06,pel:1,snd:'saw',r0:3,r1:3,pref:[0,1.6]},
 'a-hammer':{n:'HAMMER ARM',cls:'Built-in sledgehammer',arm:1,melee:1,auto:0,dmg:125,head:1,rpm:62,rng:3.0,arc:.75,splash:2.8,mag:1,res:0,rel:1,hip:0,ads:0,kick:2.2,kh:.3,adsT:.2,zoom:1,move:1,pel:1,snd:'thud',r0:3,r1:3,pref:[0,1.8]},
 'a-piledriver':{n:'PILE DRIVER ARM',cls:'Built-in pile driver',arm:1,melee:1,auto:0,dmg:160,head:1,rpm:50,rng:2.6,arc:.45,push:9,mag:1,res:0,rel:1,hip:0,ads:0,kick:2.6,kh:.3,adsT:.2,zoom:1,move:1.02,pel:1,snd:'ram',r0:3,r1:3,pref:[0,1.5]},
 'a-flail':{n:'FLAIL ARM',cls:'Built-in flail',arm:1,melee:1,auto:0,dmg:78,head:1,rpm:98,rng:3.6,arc:1.25,mag:1,res:0,rel:1,hip:0,ads:0,kick:1.2,kh:.6,adsT:.2,zoom:1,move:1.04,pel:1,snd:'whoosh',r0:4,r1:4,pref:[0,2.2]}};
const BALL={sp:21,up:.16,g:9,r:3.4,dmg:85};
/* upgrades: up to three levels on each line */
export const UPG={dmg:{n:'Damage',t:'+8% damage a level'},mag:{n:'Capacity',t:'+15% rounds a level'},hand:{n:'Handling',t:'10% faster reload and aim a level'},stab:{n:'Stability',t:'12% less recoil and spread a level'},reach:{n:'Reach',t:'+7% reach a level'},rate:{n:'Tempo',t:'+7% swing speed a level'}};
export const upgOf=w=>w.melee?['dmg','reach','rate']:w.mag===1&&!w.flame?['dmg','hand','stab','mag']:['dmg','mag','hand','stab'];
export function tune(id,u){const b=WEAPONS[id];if(!u)return b;const w={...b},d=1+.08*(u.dmg||0);w.dmg=b.dmg*d;if(b.pv)w.pv={...b.pv,dmg:b.pv.dmg*d,direct:(b.pv.direct||0)*d};
 if(u.mag&&!b.melee){if(b.mag>1)w.mag=Math.round(b.mag*(1+.15*u.mag));w.res=Math.round(b.res*(1+.15*u.mag))}
 if(u.hand){const k=1-.1*u.hand;w.rel=b.rel*k;w.adsT=b.adsT*k}if(u.stab){const k=1-.12*u.stab;w.kick=b.kick*k;w.kh=b.kh*k;w.hip=b.hip*k;w.ads=b.ads*k}
 if(u.reach)w.rng=b.rng*(1+.07*u.reach);if(u.rate)w.rpm=b.rpm*(1+.07*u.rate);return w}
const wS=s=>s.w||WEAPONS[s.id];
/* the ten weapon bears as soldiers: each carries what he is built with, plus one gun from his stash */
export const CHARS=[
 {id:'chainsaw',n:'RIPSAW',model:'apoc-chainsaw',sig:'a-chainsaw',hp:150,spd:1.12,role:'Breacher',bio:'Gets in close with the saw running. Tough and quick on his feet, and he needs a sidearm for anything past arm\'s length.'},
 {id:'hammer',n:'MAUL',model:'apoc-hammer',sig:'a-hammer',hp:175,spd:1,role:'Heavy',bio:'One swing, one shockwave. The slowest hands in the squad and the most stuffing.'},
 {id:'buzzsaw',n:'SPROCKET',model:'apoc-buzzsaw',sig:'a-buzzsaw',hp:95,spd:1.1,role:'Skirmisher',bio:'Throws spinning blades as fast as he can load them. Light, fast, never stands still.'},
 {id:'harpoon',n:'BARB',model:'apoc-harpoon',sig:'a-harpoon',hp:95,spd:1.02,role:'Marksman',bio:'One harpoon at a time, dead straight, and whoever it hits is dragged toward her.'},
 {id:'rocket',n:'BOOMER',model:'apoc-rocket',sig:'a-rocket',hp:105,spd:.95,role:'Demolitions',bio:'Four rockets in the rack. Clears a doorway, a wagon or a gunship, then spends a long time reloading.'},
 {id:'flamethrower',n:'CINDER',model:'apoc-flamethrower',sig:'a-flamethrower',hp:115,spd:1,role:'Area denial',bio:'A wall of fire nine metres long. Nothing walks through it twice.'},
 {id:'shotgun',n:'BUCK',model:'apoc-shotgun',sig:'a-shotgun',hp:110,spd:1,role:'Point bear',bio:'First through every gate. Nine pellets a shell, and worst of all up close.'},
 {id:'cannon',n:'MORTAR',model:'apoc-cannon',sig:'a-cannon',hp:125,spd:.93,role:'Artillery',bio:'Lobs a cannonball over cover. One shot, one crater, one slow reload.'},
 {id:'piledriver',n:'RAMROD',model:'apoc-piledriver',sig:'a-piledriver',hp:180,spd:1.04,role:'Wrecker',bio:'The hardest single hit in the toy world. It sends them flying.'},
 {id:'flail',n:'THISTLE',model:'apoc-flail',sig:'a-flail',hp:150,spd:1.08,role:'Sweeper',bio:'Swings the ball all the way round and hits everything in reach.'}];
export const STREAKS=[{id:'recon',n:'RECON KITE',need:3,t:'Shows every enemy on the map for 30 seconds.'},{id:'barrage',n:'BUTTON BARRAGE',need:5,t:'Seven shells rain down where you point.'},{id:'gunship',n:'TIN GUNSHIP',need:7,t:'A tin helicopter circles and fires on enemies in the open for 22 seconds.'}];
/* how sharp the computer's soldiers are: aim error in degrees, seconds to react, how fast they turn */
/* sk: in story missions, how much of the mob's damage reaches the bears */
export const SKILL={recruit:{err:4.6,react:.62,turn:5.5,sk:.3,n:'Recruit'},regular:{err:3.1,react:.42,turn:7.5,sk:.45,n:'Regular'},veteran:{err:2.0,react:.28,turn:10,sk:.7,n:'Veteran'}};
/* ---------- the map: boxes on a flat floor. [x, z, width, depth, height, kind] ---------- */
function depot(){const B=[],b=(x,z,w,d,h,k)=>{B.push({x,z,w,d,h,k})},both=(x,z,w,d,h,k)=>{b(x,z,w,d,h,k);b(-x,-z,w,d,h,k)};
 b(0,-24.5,66,1,5,'wall');b(0,24.5,66,1,5,'wall');b(-32.5,0,1,50,5,'wall');b(32.5,0,1,50,5,'wall');
 b(0,-8,2.9,9.5,3,'wagon');b(0,8,2.9,9.5,1.05,'flat');
 both(-12,-12,7.2,2.7,2.8,'cont');both(12,-12,2.7,7.2,2.8,'cont');
 both(-5.5,2.6,4.8,3.8,3.2,'hut');
 both(-6,-3,1.2,1.2,1,'crate');both(-6,-1.7,1.2,1.2,1,'crate');both(-7.3,-2.4,1.2,1.2,2.1,'crate');
 both(-18,-4,1.3,1.3,2.1,'crate');both(-18,-2.6,1.2,1.2,1,'crate');both(-20,10,1.2,1.2,1,'crate');both(-22,-12,1.2,1.2,1,'crate');both(-21,-13.2,1.2,1.2,1,'crate');
 both(-8,-18,1.2,1.2,1,'crate');both(-3,16.5,1.2,1.2,1,'crate');both(-15,5,1.2,1.2,1,'crate');both(-14,18,1.2,1.2,2.1,'crate');both(-26,17,1.2,1.2,1,'crate');
 both(-9.5,-7,4,.5,1.1,'low');both(-16,-17,.5,4,1.1,'low');both(0,-20,6,.5,1.1,'low');both(-25,0,.5,5,1.1,'low');both(-11,8.5,.5,4,1.1,'low');
 both(-20,19.5,6.5,1.3,3,'rack');both(-27,-20,1,1,1.1,'barrel');both(-10.5,1,1,1,1.1,'barrel');both(-2.6,-14.5,1,1,1.1,'barrel');
 for(const q of B){q.x0=q.x-q.w/2;q.x1=q.x+q.w/2;q.z0=q.z-q.d/2;q.z1=q.z+q.d/2}
 return {id:'depot',name:'SCRAP DEPOT',w:64,d:48,boxes:B,
  spawn:[[[-28,-16,0],[-28,-6,0],[-28,6,0],[-28,16,0],[-22,-21,0],[-22,21,0]],[[28,16,Math.PI],[28,6,Math.PI],[28,-6,Math.PI],[28,-16,Math.PI],[22,21,Math.PI],[22,-21,Math.PI]]],
  hot:[[0,0],[0,-16],[0,17],[-9,-3],[9,3],[-14,-17],[14,17],[-15,10],[15,-10],[-21,0],[21,0],[-4,21],[4,-21],[-9,14],[9,-14]]}}
function fin(id,name,w,d,B,open,spawn,hot){B=B.filter(q=>!(q.br&&open&&open.includes(q.br)));for(const q of B){q.x0=q.x-q.w/2;q.x1=q.x+q.w/2;q.z0=q.z-q.d/2;q.z1=q.z+q.d/2}return {id,name,w,d,boxes:B,spawn,hot}}
/* a long rail yard in three parts, with two gates that can be blown open */
function sidings(open){const B=[],b=(x,z,w,d,h,k,br)=>{B.push({x,z,w,d,h,k,br:br||0})};
 b(0,-16.5,98,1,5,'wall');b(0,16.5,98,1,5,'wall');b(-48.5,0,1,34,5,'wall');b(48.5,0,1,34,5,'wall');
 for(const [gx,g] of [[-14,1],[18,2]]){b(gx,-10,1,12,5,'wall');b(gx,10,1,12,5,'wall');b(gx,0,1,8,4,'gate',g)}
 b(-36,-7,7.2,2.7,2.8,'cont');b(-30,7,9.5,2.9,3,'wagon');b(-24,-10,1.2,1.2,1,'crate');b(-24,-8.8,1.2,1.2,2.1,'crate');b(-22,1,4,.5,1.1,'low');b(-27,-2,.5,4,1.1,'low');b(-19,9,4.8,3.8,3.2,'hut');b(-18,-5,1,1,1.1,'barrel');b(-40,4,1.2,1.2,1,'crate');b(-33,-13,6.5,1.3,3,'rack');
 b(-6,4,9.5,2.9,1.05,'flat');b(2,-4,9.5,2.9,3,'wagon');b(10,3,2.7,7.2,2.8,'cont');b(-8,-9,1.2,1.2,1,'crate');b(-8,-7.8,1.2,1.2,1,'crate');b(4,10,4,.5,1.1,'low');b(-2,-12,.5,4,1.1,'low');b(13,-11,1.2,1.2,2.1,'crate');b(6,-10,1,1,1.1,'barrel');b(-10,12,6.5,1.3,3,'rack');b(14,11,1.2,1.2,1,'crate');
 b(26,-6,4.8,3.8,3.2,'hut');b(30,7,7.2,2.7,2.8,'cont');b(38,-9,2.7,7.2,2.8,'cont');b(24,4,.5,4,1.1,'low');b(34,0,4,.5,1.1,'low');b(42,6,1.2,1.2,1,'crate');b(42,7.2,1.2,1.2,2.1,'crate');b(28,-13,1.2,1.2,1,'crate');b(36,12,1,1,1.1,'barrel');b(44,-2,1.2,1.2,1,'crate');
 return fin('sidings','THE SIDINGS',96,32,B,open,[[[-44,-4,Math.PI/2],[-44,0,Math.PI/2],[-44,4,Math.PI/2]],[[44,4,-Math.PI/2],[44,0,-Math.PI/2],[44,-4,-Math.PI/2]]],[[-30,0],[-20,-6],[0,0],[8,-8],[30,0],[40,3]])}
/* the Baron's factory yard, built round the great stuffing machine */
function works(open){const B=[],b=(x,z,w,d,h,k,br)=>{B.push({x,z,w,d,h,k,br:br||0})};
 b(0,-28.5,58,1,5,'wall');b(0,28.5,58,1,5,'wall');b(-28.5,0,1,58,5,'wall');b(28.5,0,1,58,5,'wall');b(0,0,8,8,7,'machine');
 b(-14,-14,7.2,2.7,2.8,'cont');b(14,14,7.2,2.7,2.8,'cont');b(-14,13,2.7,7.2,2.8,'cont');b(14,-13,2.7,7.2,2.8,'cont');b(0,-15,9.5,2.9,3,'wagon');b(0,15,9.5,2.9,1.05,'flat');
 b(-20,0,.5,5,1.1,'low');b(20,0,.5,5,1.1,'low');b(-8,-7,4,.5,1.1,'low');b(8,7,4,.5,1.1,'low');b(-8,8,.5,4,1.1,'low');b(8,-8,.5,4,1.1,'low');
 b(-22,-22,6.5,1.3,3,'rack');b(22,22,6.5,1.3,3,'rack');b(22,-21,4.8,3.8,3.2,'hut');b(-22,21,4.8,3.8,3.2,'hut');
 for(const [x,z,h] of [[-10,-20,1],[-10,-21.2,2.1],[10,20,1],[10,21.2,2.1],[-24,8,1],[24,-8,1],[-5,10,1],[5,-10,1],[-18,-5,2.1],[18,5,2.1],[-24,-10,1],[24,10,1]])b(x,z,1.2,1.2,h,'crate');
 for(const [x,z] of [[-12,4],[12,-4],[-3,-22],[3,22]])b(x,z,1,1,1.1,'barrel');
 return fin('works','MOTHBALL WORKS',56,56,B,open,[[[-25,-17,Math.PI/2],[-25,-14,Math.PI/2],[-25,-20,Math.PI/2]],[[25,17,-Math.PI/2],[25,14,-Math.PI/2],[25,20,-Math.PI/2]]],[[-18,-18],[18,18],[-18,18],[18,-18],[0,-22],[0,22],[-22,0],[22,0]])}
/* the henchmen's camp at night: tents, fires and watchtowers inside a hedge */
function camp(open){const B=[],b=(x,z,w,d,h,k,p)=>{B.push({x,z,w,d,h,k,p:p||'',br:0})};
 b(0,-24.5,62,1,4,'wall');b(0,24.5,62,1,4,'wall');b(-30.5,0,1,50,4,'wall');b(30.5,0,1,50,4,'wall');
 for(const [x,z,t] of [[-12,-10,0],[-10,9,1],[4,17,1],[12,-6,1],[22,-16,1],[24,3,0]])b(x,z,t?3:3.6,t?3.6:3,2.3,'tent','camp-tent');
 b(0,-18,5.2,5,3,'tent','camp-bigtent');b(16.5,10.5,5,5.2,3,'tent','camp-bigtent');b(-24,-2.6,.7,2.4,4.5,'post');b(-24,2.6,.7,2.4,4.5,'post');
 for(const [x,z] of [[-22,3],[-9,-5],[-1,2.5],[9,-3],[13,4],[21,-11],[3,13],[23,8]])b(x,z,.7,.85,3.2,'lamp','camp-lantern');
 for(const [x,z] of [[-20,-18],[-20,18],[27,19],[27,-21]])b(x,z,2.2,2.2,5.5,'wtower','camp-watchtower');
 for(const [x,z] of [[-4,-4],[6,5],[16,-12],[19,-1]])b(x,z,1.4,1.4,.75,'fire','camp-fire');
 for(const [x,z,w,d] of [[-16,0,.9,5],[-2,7,4,.9],[8,-10,.9,4],[12,15,4,.9],[22,-8,4,.9],[-8,-17,4,.9],[2,-8,.9,3.4]])b(x,z,w,d,1.1,'low','camp-barricade');
 for(const [x,z,h] of [[-22,-6,1],[-22,-4.8,2.1],[-14,14,1],[-6,0,1],[10,0,1],[10,1.2,1],[14,-18,2.1],[20,14,1],[26,-10,1],[-3,20,1],[25,10,2.1]])b(x,z,1.2,1.2,h,'crate');
 for(const [x,z] of [[-10,-2],[2,12],[18,6],[8,-19]])b(x,z,1,1,1.1,'barrel');
 const M=fin('camp','HENCHMEN\'S CAMP',60,48,B,open,[[[-27,-4,Math.PI/2],[-27,0,Math.PI/2],[-27,4,Math.PI/2],[-26,-12,Math.PI/2],[-26,12,Math.PI/2]],[[27,4,-Math.PI/2],[27,0,-Math.PI/2],[27,-4,-Math.PI/2],[26,12,-Math.PI/2],[26,-12,-Math.PI/2]]],[[8,0],[0,0],[-8,-14],[12,12],[20,-6],[-14,6],[4,-12],[22,8]]);M.look='night';M.flag=[8,0];return M}
/* the night train: a yard to fight through, steps up to the last carriage, then five carriage roofs and the tender with a plank across each gap */
function train(open){const B=[],H=4.5,D=[],b=(x,z,w,d,h,k,p,o)=>{const q=Object.assign({x,z,w,d,h,k,p:p||'',br:0},o||{});B.push(q);return q},r=(x,z,w,d,h,k,p)=>b(x,z,w,d,H+h,k,p,{y0:H}),y=(x,z,w,d,h,k,p,o)=>b(x,z,w,d,h,k,p,Object.assign({yard:1},o||{}));
 for(let i=0;i<5;i++){const x0=-58+i*23;D.push({x0,x1:x0+20.5,z0:-3.5,z1:3.5,car:1});b(x0+10.25,0,20.5,7,H,'car','',{fl:1,cv:1});if(i<4){D.push({x0:x0+19.7,x1:x0+23.8,z0:-.8,z1:.8,plank:1});b(x0+21.75,0,2.5,1.6,H,'plank','',{fl:1})}}
 D.push({x0:54.5,x1:61,z0:-3,z1:3,car:2});b(57.75,0,6.5,6,H,'car','',{fl:1});r(58.6,0,4,4.2,2.8,'cab','train-vent');
 for(const [x,z,h] of [[-48,1.8,1],[-44,-2,2.1],[-26,2,1],[-24.8,2,1],[-7,-2,2.1],[4,2,1],[19,2.2,1],[19,-2.2,1],[23,0,2.1],[38,-2,1],[45,2,2.1]])r(x,z,1.2,1.2,h,'crate');
 let lw=0;for(const [x,z,w,d] of [[-41,0,.9,3],[-30,-1.5,.9,3],[-18,1,3,.9],[-3,1.5,.9,3],[6,-1,3,.9],[15,0,.9,3.4],[28,-1.5,.9,3],[41,1.5,.9,3]])r(x,z,w,d,1.1,'low',lw++%2?'sandbag-wall':'train-crates');
 for(const [x,z] of [[-20,-2],[1,-1.5],[27,2],[50,-2.2]])r(x,z,1,1,1.1,'barrel');
 /* the yard behind the train; all of it is left behind when she pulls out */
 y(-72,-15.5,30,1,3,'wall');y(-72,15.5,30,1,3,'wall');y(-87.5,0,1,32,3,'wall');y(-57,-9.75,1,12.5,3,'wall');y(-57,9.75,1,12.5,3,'wall');
 for(let i=0;i<13;i++)y(-64.25+i*.5,0,.5,3.4,H/13*(i+1),'stair','',{fl:1});
 y(-79,-10.5,5.4,4.2,6,'hut','town-signalbox');y(-73,9.5,11,3.4,4.4,'flat','town-goods');y(-66,-9,4,.9,1.1,'low','sandbag-wall');y(-76,1.5,.9,4,1.1,'low','train-crates');y(-69,4,3.6,.9,1.1,'low','sandbag-wall');y(-70,-4.5,.9,3.4,1.1,'low','train-crates');
 for(const [x,z,h] of [[-83,8,1],[-83,9.2,2.1],[-80,-3,1],[-74,-7,2.1],[-66,10,1],[-62,-5,1],[-62,5.6,2.1],[-84,-12,1]])y(x,z,1.2,1.2,h,'crate');for(const [x,z] of [[-78,6],[-71,-11],[-64,-12],[-67,7.5]])y(x,z,1,1,1.1,'barrel');
 const M=fin('train','THE NIGHT TRAIN',176,32,B,open,[[[-55,-1.5,Math.PI/2],[-55,1.5,Math.PI/2],[-52,0,Math.PI/2]],[[51,1.5,-Math.PI/2],[51,-1.5,-Math.PI/2],[48,0,-Math.PI/2]]],[[-46,0],[-25,0],[-2,0],[21,0],[44,0]]);M.look='train';M.decks=D;M.roof=H;return M}
/* the Baron's tower: three halls, each a storey higher than the last, with ten book steps up to each door; the doors must be blown */
function tower(open){const B=[],WH=15,lv=x=>x<-14.5?0:x<13.5?3:6,b=(x,z,w,d,h,k,br,p,o)=>{const raw=k==='wall'||k==='floor'||k==='stair',y0=raw?0:lv(x),q=Object.assign({x,z,w,d,h:y0+h,k,br:br||0,p:p||''},o||{});if(y0)q.y0=y0;B.push(q);return q};
 b(0,-13.5,88,1,WH,'wall');b(0,13.5,88,1,WH,'wall');b(-43.5,0,1,28,WH,'wall');b(43.5,0,1,28,WH,'wall');
 b(-.5,0,28,26,3,'floor',0,'',{fl:1});b(28.25,0,29.5,26,6,'floor',0,'',{fl:1});
 for(let i=0;i<10;i++){b(-19.25+i*.5,0,.5,8,.3*(i+1),'stair',0,'',{fl:1});b(8.75+i*.5,0,.5,8,3+.3*(i+1),'stair',0,'',{fl:1})}
 for(const [gx,g] of [[-14,1],[14,2]]){b(gx,-8.5,1,9,WH,'wall');b(gx,8.5,1,9,WH,'wall');b(gx,0,1,8,6,'gate',g)}
 for(const [x,z,h] of [[-34,-5,1.2],[-34,5,2.2],[-26,0,1.2],[-20,-7,1.2],[-20,7,2.2],[-9,5,1.2],[0,0,2.2],[2,-4.5,2.2],[-7,-8,1.2],[22,-6,1.2],[22,6,2.2],[26,-9,1.2],[26,9,1.2]])b(x,z,2.4,2.4,h,'books',0,'book-stack-platform');
 for(const [x,z] of [[-6,-6],[-6,6],[6,-6],[6,6],[38,-9],[38,9]])b(x,z,1.6,1.6,WH-lv(x),'pillar');
 b(34,0,8,10,.34,'dais');for(const [x,z,w,d] of [[-24,-4,.9,4],[-29,7,4,.9],[-3,9,4,.9],[3,-9,4,.9],[20,0,.9,5]])b(x,z,w,d,1.1,'low',0,'sandbag-wall');b(34,-5.25,8,.45,1.15,'low',0,'tower-railing');b(34,5.25,8,.45,1.15,'low',0,'tower-railing');b(40.4,0,3.2,3.6,5.2,'throne',0,'tower-throne').ry=-Math.PI/2;
 b(0,-12,6.5,1.3,3,'rack');b(0,12,6.5,1.3,3,'rack');b(-36,11,7.2,2.7,2.8,'cont');
 for(const [x,z,h] of [[-30,-10,1],[-30,-8.8,2.1],[-17,11,1],[11,10,1],[11,-11,2.1],[18,-11,1],[18,11,1],[-39,-3,1]])b(x,z,1.2,1.2,h,'crate');
 for(const [x,z] of [[-28,3],[-10,-3],[4,4],[30,-11],[30,11]])b(x,z,1,1,1.1,'barrel');
 const M=fin('tower','TOWER OF BEARBUL',86,26,B,open,[[[-39,-3,Math.PI/2],[-39,0,Math.PI/2],[-39,3,Math.PI/2]],[[39,3,-Math.PI/2],[39,0,-Math.PI/2],[39,-3,-Math.PI/2]]],[[-28,0],[-22,5],[0,5],[5,8],[24,0],[36,-4]]);M.look='tower';M.storeys=[[-43,-14.5,0],[-14.5,13.5,3],[13.5,43,6]];M.wallH=WH;return M}
export const MAPS={depot,sidings,works,camp,train,tower};
/* the walking grid: which half-metre squares a soldier's body fits in */
/* floors can stand at different heights: the top of the highest floor box under a spot (a carriage roof falls away towards its edges) */
const cvDrop=(b,z)=>{const a=Math.abs(z-b.z)-2.2;return a>0?.7*Math.min(1,a/1.3)**2:0},topOf=(b,z)=>b.cv?b.h-cvDrop(b,z):b.h;
export function floorAt(M,x,z){let h=0;for(const b of M.boxes)if(b.fl&&x>=b.x0&&x<=b.x1&&z>=b.z0&&z<=b.z1){const t=topOf(b,z);if(t>h)h=t}return h}
function grid(M){const C=.5,nx=Math.round(M.w/C),nz=Math.round(M.d/C),g=new Uint8Array(nx*nz),hh=new Float32Array(nx*nz);
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=-M.w/2+(i+.5)*C,z=-M.d/2+(j+.5)*C;const fh=floorAt(M,x,z);hh[j*nx+i]=fh;let bl=0;for(const b of M.boxes)if(topOf(b,z)>fh+STEP&&x>b.x0-RADIUS-.08&&x<b.x1+RADIUS+.08&&z>b.z0-RADIUS-.08&&z<b.z1+RADIUS+.08){bl=1;break}g[j*nx+i]=bl}
 return {C,nx,nz,g,h:hh,ci:x=>clamp(Math.floor((x+M.w/2)/C),0,nx-1),cj:z=>clamp(Math.floor((z+M.d/2)/C),0,nz-1),cx:i=>-M.w/2+(i+.5)*C,cz:j=>-M.d/2+(j+.5)*C}}
/* the nearest open square to a spot, on the same floor as the one standing there (not up on the stairs beside him) */
function freeCell(N,i,j,h){const ok=q=>!N.g[q]&&(h==null||Math.abs(N.h[q]-h)<.6);if(ok(j*N.nx+i))return [i,j];for(let r=1;r<8;r++)for(let dj=-r;dj<=r;dj++)for(let di=-r;di<=r;di++){const a=i+di,b=j+dj;if(a>=0&&b>=0&&a<N.nx&&b<N.nz&&ok(b*N.nx+a))return [a,b]}return h==null?[i,j]:freeCell(N,i,j)}
function walk(N,x0,z0,x1,z1){const d=hyp(x1-x0,z1-z0),n=Math.ceil(d/.25);let ph=N.h[N.cj(z0)*N.nx+N.ci(x0)];for(let k=1;k<=n;k++){const t=k/n,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t,c=N.cj(z)*N.nx+N.ci(x);if(N.g[c]||Math.abs(N.h[c]-ph)>STEP+.02)return false;ph=N.h[c]}return true}
/* the shortest way on foot from one spot to another, as a few straight legs */
export function path(G,x0,z0,x1,z1){const N=G.nav,[si,sj]=freeCell(N,N.ci(x0),N.cj(z0),floorAt(G.map,x0,z0)),[ti,tj]=freeCell(N,N.ci(x1),N.cj(z1),floorAt(G.map,x1,z1)),nx=N.nx,S=sj*nx+si,E=tj*nx+ti;if(S===E)return [[x1,z1]];
 const gs=G._gs||(G._gs=new Float32Array(nx*N.nz)),from=G._from||(G._from=new Int32Array(nx*N.nz)),st=G._st||(G._st=new Uint32Array(nx*N.nz)),tag=G._tag=(G._tag||0)+1,heap=[[0,S]];gs[S]=0;st[S]=tag;from[S]=-1;let found=false,guard=0;
 const push=(f,c)=>{heap.push([f,c]);let i=heap.length-1;while(i>0){const p=(i-1)>>1;if(heap[p][0]<=heap[i][0])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p}},pop=()=>{const t=heap[0],l=heap.pop();if(heap.length){heap[0]=l;let i=0;for(;;){const a=2*i+1,b=a+1;let m=i;if(a<heap.length&&heap[a][0]<heap[m][0])m=a;if(b<heap.length&&heap[b][0]<heap[m][0])m=b;if(m===i)break;[heap[m],heap[i]]=[heap[i],heap[m]];i=m}}return t};
 while(heap.length&&guard++<9000){const [,c]=pop();if(c===E){found=true;break}const ci=c%nx,cj=(c-ci)/nx,g0=gs[c];
  for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const a=ci+di,b=cj+dj;if(a<0||b<0||a>=nx||b>=N.nz)continue;const q=b*nx+a;if(N.g[q]||Math.abs(N.h[q]-N.h[c])>STEP+.02)continue;if(di&&dj&&(N.g[cj*nx+a]||N.g[b*nx+ci]||Math.abs(N.h[cj*nx+a]-N.h[c])>STEP+.02||Math.abs(N.h[b*nx+ci]-N.h[c])>STEP+.02))continue;
   const g1=g0+(di&&dj?1.414:1);if(st[q]===tag&&gs[q]<=g1)continue;st[q]=tag;gs[q]=g1;from[q]=c;push(g1+hyp(a-ti,b-tj),q)}}
 if(!found)return [[x1,z1]];const pts=[];for(let c=E;c>=0;c=from[c]){const ci=c%nx;pts.push([N.cx(ci),N.cz((c-ci)/nx)])}pts.reverse();pts[pts.length-1]=[N.cx(ti),N.cz(tj)];
 /* pull the string tight */
 const out=[];let ax=x0,az=z0,i=0;while(i<pts.length){let k=pts.length-1;while(k>i&&!walk(N,ax,az,pts[k][0],pts[k][1]))k--;out.push(pts[k]);ax=pts[k][0];az=pts[k][1];i=k+1}return out}
/* a straight line through the world: how far it gets before the floor or a box stops it */
export function ray(G,ox,oy,oz,dx,dy,dz,max){let t=max,hit=null,ny=0,nx=0,nz=0;if(dy<0){const tf=-oy/dy;if(tf<t){t=tf;hit='floor';nx=0;ny=1;nz=0}}
 for(const b of G.map.boxes){let t0=0,t1=t,ax=0,sg=0;
  if(Math.abs(dx)<1e-9){if(ox<b.x0||ox>b.x1)continue}else{let a=(b.x0-ox)/dx,c=(b.x1-ox)/dx,s=-1;if(a>c){const q=a;a=c;c=q;s=1}if(a>t0){t0=a;ax=0;sg=s}if(c<t1)t1=c;if(t0>t1)continue}
  if(Math.abs(dy)<1e-9){if(oy<0||oy>b.h)continue}else{let a=(0-oy)/dy,c=(b.h-oy)/dy,s=-1;if(a>c){const q=a;a=c;c=q;s=1}if(a>t0){t0=a;ax=1;sg=s}if(c<t1)t1=c;if(t0>t1)continue}
  if(Math.abs(dz)<1e-9){if(oz<b.z0||oz>b.z1)continue}else{let a=(b.z0-oz)/dz,c=(b.z1-oz)/dz,s=-1;if(a>c){const q=a;a=c;c=q;s=1}if(a>t0){t0=a;ax=2;sg=s}if(c<t1)t1=c;if(t0>t1)continue}
  if(t0<t&&t0>0){t=t0;hit=b;nx=ax===0?sg:0;ny=ax===1?sg:0;nz=ax===2?sg:0}}
 return {t,hit,nx,ny,nz}}
const clear=(G,ax,ay,az,bx,by,bz)=>{const dx=bx-ax,dy=by-ay,dz=bz-az,d=hyp(dx,dy,dz);if(d<1e-4)return true;return !ray(G,ax,ay,az,dx/d,dy/d,dz/d,d-.05).hit};
let SEED=1;const rnd=()=>{SEED=(SEED*1664525+1013904223)>>>0;return SEED/4294967296},gauss=()=>(rnd()+rnd()+rnd()+rnd()-2)*1.22;
/* ---------- a match ---------- */
const ROSTER=[[{n:'BUCK',model:'apoc-shotgun',w:'armsg'},{n:'MORTAR',model:'apoc-cannon',w:'cannon'},{n:'SLUG',model:'apoc-shotgun',w:'armsg',tint:1}],
 [{n:'GRUNT',model:'grunt',w:'hr'},{n:'MOOK',model:'grunt',w:'hr',tint:1},{n:'BRUTE',model:'brute',w:'hsg',hp:130,slow:.86},{n:'THUG',model:'grunt',w:'hr',tint:2}]];
function mkEnt(G,team,d,slot,inv){const sc=d.sc||1,h=(d.h||1.7)*sc,wid=d.w||'hr';return {id:G.ents.length,team,name:d.n,model:d.model||null,tint:d.tint||0,bot:d.bot!==undefined?d.bot:!!d.model,fk:d.fk||null,obj:d.obj||null,rad:d.rad||1,sc,boss:!!d.boss,once:!!d.once,nogun:!!d.nogun,guard:false,hx:0,hz:0,
  x:0,y:0,z:0,vx:0,vy:0,vz:0,yaw:0,pitch:0,rp:0,ry:0,hp:100,max:d.hp||100,slow:d.slow||1,armor:d.armor||1,helm:d.helm||1,scan:d.scan||0,nade0:d.nades==null?2:d.nades,resK:d.resK||1,patch:d.patch||0,alive:false,dead:0,h,h0:h,onGround:true,crouch:false,sprint:false,slideT:0,slx:0,slz:0,hurtT:9,kills:0,deaths:0,streak:0,best:0,pts:0,heads:0,
  inv:inv||[{id:wid,ammo:d.obj?0:WEAPONS[wid].mag,res:d.obj?0:1e9}],cur:0,fireT:0,relT:0,swapT:0,adsK:0,bloom:0,nades:2,trig:false,shotT:9,have:[0,0,0],
  prot:0,ai:{tg:null,seen:0,lkx:0,lkz:0,lkT:9,look:rnd()*.15,path:null,pi:0,rep:0,goal:null,st:rnd()<.5?1:-1,stT:0,burst:0,rest:0,react:0,stuck:0,px:0,pz:0},slot}}
/* o: seed, skill, limit, time, name, map; char {model, tint, hp, spd, inv:[{id, ups}], gear:{hp, spd, armor, helm, scan, nades, resK}};
   story: a mission from MISSIONS; kite, patch: things brought from the stock; auto: the computer plays the player (for testing) */
export function newMatch(o){o=o||{};SEED=(o.seed>>>0)||((Math.random()*1e9)|0)||7;const D=o.story||null,M=MAPS[o.map||(D&&D.map)||'depot'](D&&D.open),G={map:M,nav:null,mode:D?'story':'match',story:D,st:null,cart:null,t:0,phase:'warm',pt:3.2,limit:o.limit||25,time:o.time||300,score:[0,0],ents:[],shots:[],ev:[],recon:[0,0],ship:null,shells:[],skill:SKILL[o.skill]||SKILL.regular,feed:[]};G.nav=grid(M);
 const lo=o.loadout||{primary:'ar',secondary:'pistol'},ch=o.char||{},g=ch.gear||{},list=ch.inv||[{id:lo.primary},{id:lo.secondary}],resK=g.resK||1;
 const inv=list.map(s=>{const w=tune(s.id,s.ups);return {id:s.id,w,ammo:w.mag,res:Math.round((w.res||0)*resK)}});
 G.ents.push(mkEnt(G,0,{n:o.name||'YOU',model:ch.model||null,tint:ch.tint||0,bot:!!o.auto,hp:(ch.hp||100)+(g.hp||0),slow:(ch.spd||1)*(g.spd||1),armor:g.armor,helm:g.helm,scan:g.scan,nades:2+(g.nades||0),resK,patch:o.patch||0},0,inv));
 if(D){G.st={i:-1,cur:null,t:0,k:0,lives:D.lives==null?3:D.lives,cp:D.start,tg:null,prog:0,txt:'',total:0,killed:0,objs:0,objK:0,wave:0,wt:0,fxq:[],deaths:0,boss:null,out:false,half:false};ROSTER[0].slice(0,2).forEach((d,i)=>G.ents.push(mkEnt(G,0,d,i+1)))}
 else{ROSTER[0].forEach((d,i)=>G.ents.push(mkEnt(G,0,d,i+1)));ROSTER[1].forEach((d,i)=>G.ents.push(mkEnt(G,1,d,i)))}
 if(o.kite)G.ents[0].have[0]=1;
 for(const e of G.ents)spawn(G,e,true);return G}
const wOf=e=>wS(e.inv[e.cur]);
function arise(G,e,x,z,yaw){e.x=x;e.z=z;e.y=floorAt(G.map,x,z);e.climb=0;e.vx=e.vy=e.vz=0;e.yaw=yaw;e.pitch=0;e.rp=e.ry=0;e.hp=e.max;e.alive=true;e.dead=0;e.crouch=false;e.slideT=0;e.h=e.h0;e.hurtT=9;e.relT=0;e.fireT=.3;e.swapT=0;e.bloom=0;e.nades=e.nade0;e.streak=0;e.prot=G.mode==='story'&&e.team===0&&G.phase==='live'?2.5:0;
 for(const s of e.inv){const w=wS(s);s.ammo=w.mag;if(!e.bot)s.res=Math.round((w.res||0)*e.resK)}e.cur=0;e.ai.tg=null;e.ai.path=null;e.ai.lkT=9;G.ev.push({k:'spawn',id:e.id})}
function spawn(G,e,first){if(G.mode==='story'){const c=G.st.cp,o=e.slot===1?-1.5:e.slot===2?1.5:0,b=e.slot?1.3:0;arise(G,e,c[0]-o*Math.cos(c[2])-b*Math.sin(c[2]),c[1]+o*Math.sin(c[2])-b*Math.cos(c[2]),c[2]);return}
 const S=G.map.spawn[e.team];let best=S[e.slot%S.length];if(!first){let bd=-1;for(const s of S){let d=1e9;for(const q of G.ents)if(q.alive&&q.id!==e.id)d=Math.min(d,hyp(q.x-s[0],q.z-s[1])*(q.team===e.team?2.5:1));d+=rnd()*3;if(d>bd){bd=d;best=s}}}
 arise(G,e,best[0]+(first?0:gauss()*.4),best[1]+(first?0:gauss()*.4),best[2])}
/* ---------- moving a body through the map ---------- */
function move(G,e,wx,wz,dt,acc){const k=Math.min(1,acc*dt);e.vx+=(wx-e.vx)*k;e.vz+=(wz-e.vz)*k;e.vy-=GRAV*dt;let nx=e.x+e.vx*dt,nz=e.z+e.vz*dt,ny=e.y+e.vy*dt;const top=e.y+e.h;
 for(let it=0;it<2;it++)for(const b of G.map.boxes){if(topOf(b,nz)<=e.y+STEP||top<=0)continue;const cx=clamp(nx,b.x0,b.x1),cz=clamp(nz,b.z0,b.z1),dx=nx-cx,dz=nz-cz,d2=dx*dx+dz*dz;if(d2>=RADIUS*RADIUS)continue;
   if(d2>1e-8){const d=Math.sqrt(d2),p=(RADIUS-d)/d;nx+=dx*p;nz+=dz*p}else{const l=nx-b.x0,r=b.x1-nx,n=nz-b.z0,f=b.z1-nz,m=Math.min(l,r,n,f);if(m===l)nx=b.x0-RADIUS;else if(m===r)nx=b.x1+RADIUS;else if(m===n)nz=b.z0-RADIUS;else nz=b.z1+RADIUS}}
 let ground=0;for(const b of G.map.boxes){const tb=topOf(b,nz);if(tb<=e.y+STEP+.001&&nx>b.x0-RADIUS*.55&&nx<b.x1+RADIUS*.55&&nz>b.z0-RADIUS*.55&&nz<b.z1+RADIUS*.55&&tb>ground)ground=tb}
 if(ny<=ground){ny=ground;if(e.vy<0)e.vy=0;e.onGround=true}else e.onGround=false;/* what a wall took away is gone from his speed too */if(dt>1e-5){e.vx=(nx-e.x)/dt;e.vz=(nz-e.z)/dt}e.x=nx;e.z=nz;e.y=ny}
const eyeOf=e=>e.sc>1?e.y+e.h*.86:e.y+(e.h>1.5?EYE:e.h>1.2?EYEC:.7);
export const aimDir=(e,o)=>{const p=e.pitch+e.rp,y=e.yaw+e.ry,c=Math.cos(p);o[0]=Math.sin(y)*c;o[1]=Math.sin(p);o[2]=Math.cos(y)*c;return o};
/* ---------- shooting ---------- */
const _d=[0,0,0];
function hitEnt(G,sh,ox,oy,oz,dx,dy,dz,max){let best=null,bt=max,head=false;for(const e of G.ents){if(!e.alive||e.team===sh.team)continue;const s=e.h/1.7,R=e.sc*e.rad,parts=[[e.y+e.h*.86,.25*Math.max(.9,s)*R,e.obj?0:1],[e.y+e.h*.6,.37*R,0],[e.y+e.h*.33,.34*R,0],[e.y+e.h*.12,.27*R,0]];
   for(const [cy,r,hd] of parts){const mx=e.x-ox,my=cy-oy,mz=e.z-oz,tc=mx*dx+my*dy+mz*dz;if(tc<0||tc-r>bt)continue;const d2=mx*mx+my*my+mz*mz-tc*tc;if(d2>r*r)continue;const t=tc-Math.sqrt(r*r-d2);if(t<bt&&t>0){bt=t;best=e;head=!!hd}}}
 return best?{e:best,t:bt,head}:null}
function hurt(G,v,by,dmg,head,wid,px,py,pz){if(!v.alive||G.phase!=='live'||v.prot>0)return;dmg*=v.armor*(head?v.helm:1);if(G.mode==='story'&&v.team===0&&(!by||by.team===1))dmg*=G.skill.sk;v.hp-=dmg;v.hurtT=0;G.ev.push({k:'hit',v:v.id,by:by?by.id:-1,head,dmg,x:px,y:py,z:pz,fx:by?by.x:px,fz:by?by.z:pz});
 if(v.bot&&by&&by.alive){const a=v.ai;a.lkx=by.x;a.lkz=by.z;a.lkT=0;if(!a.tg)a.look=0}
 if(v.hp<=0&&v.patch>0){v.patch--;v.hp=v.max*.5;G.ev.push({k:'patched',id:v.id});return}
 if(v.hp<=0){v.hp=0;v.alive=false;v.dead=0;v.deaths++;v.streak=0;G.score[1-v.team]++;if(G.mode==='story'){const S=G.st;if(v.id===0)S.deaths++;if(v.once){if(v.obj)S.objK++;else S.killed++}}if(by){by.kills++;by.streak++;by.best=Math.max(by.best,by.streak);by.heads+=head?1:0;by.pts+=v.boss?1000:v.obj?60:head?150:100;if(!by.bot)for(let k=0;k<STREAKS.length;k++)if(by.streak===STREAKS[k].need){by.have[k]++;G.ev.push({k:'earn',id:by.id,s:k})}}
  G.ev.push({k:'kill',v:v.id,by:by?by.id:-1,head,w:wid,x:v.x,y:v.y,z:v.z});G.feed.push({t:G.t,by:by?by.name:'',bt:by?by.team:-1,v:v.name,vt:v.team,head,w:wid});if(G.feed.length>5)G.feed.shift()}}
function shipHit(G,H,e,dmg,x,y,z){H.hp-=dmg;G.ev.push({k:'hit',v:-2,by:e?e.id:-1,head:false,dmg,x,y,z,fx:x,fz:z});if(H.hp<=0){G.ev.push({k:'shipdown',x:H.x,y:H.y,z:H.z});G.ev.push({k:'boom',x:H.x,y:H.y,z:H.z,r:7});G.ship=null}}
function fire(G,e,err){const slot=e.inv[e.cur],w=wS(slot),oy=eyeOf(e);if(!w.melee)slot.ammo--;e.fireT=60/w.rpm;e.shotT=0;
 const kickback=()=>{if(!e.bot){e.rp+=w.kick*(1-.35*e.adsK)*Math.PI/180;e.ry+=gauss()*w.kh*(1-.3*e.adsK)*Math.PI/180;e.bloom=Math.min(1.6,e.bloom+(w.auto?.16:.3))}};
 if(w.melee){const ya=e.yaw+e.ry;let any=false;aimDir(e,_d);for(const q of G.ents){if(!q.alive||q.team===e.team)continue;const dx=q.x-e.x,dz=q.z-e.z,d=hyp(dx,dz);if(d>w.rng+.42*q.sc*q.rad||Math.abs(q.y-e.y)>2)continue;let da=Math.atan2(dx,dz)-ya;while(da>Math.PI)da-=TAU;while(da<-Math.PI)da+=TAU;
    if(Math.abs(da)>w.arc&&d>1)continue;if(!clear(G,e.x,oy,e.z,q.x,q.y+q.h*.6,q.z))continue;any=true;hurt(G,q,e,w.dmg,false,slot.id,q.x,q.y+q.h*.6,q.z);if(w.push&&d>1e-3&&!q.obj&&!q.boss){q.vx+=dx/d*w.push;q.vz+=dz/d*w.push;q.vy=Math.max(q.vy,3)}}
  if(w.splash)boom(G,e.x+_d[0]*1.9,.2,e.z+_d[2]*1.9,w.splash,45,e,'quake');G.ev.push({k:'swing',id:e.id,w:slot.id,hit:any,x:e.x,y:oy,z:e.z});kickback();return}
 if(w.proj){aimDir(e,_d);const v=w.pv||BALL,sp=v.sp;G.shots.push({k:w.proj,o:e.id,team:e.team,w:slot.id,x:e.x+_d[0]*.6,y:oy-.15,z:e.z+_d[2]*.6,vx:_d[0]*sp+gauss()*err*.25,vy:_d[1]*sp+sp*v.up,vz:_d[2]*sp+gauss()*err*.25,g:v.g,r:v.r,dmg:v.dmg,direct:v.direct||0,fuse:5,bounce:0});G.ev.push({k:'shot',id:e.id,w:slot.id,proj:1,x:e.x,y:oy,z:e.z});kickback();return}
 const spread=(e.bot?w.hip*.45+err:(w.hip+(w.ads-w.hip)*e.adsK)*(1+e.bloom)+(e.onGround?hyp(e.vx,e.vz)*.14*(1-e.adsK*.6):2.5))*Math.PI/180,far=w.max||140,H=G.ship&&G.ship.hp&&G.ship.team!==e.team?G.ship:null;
 for(let k=0;k<w.pel;k++){const p=e.pitch+e.rp+gauss()*spread*.5,y=e.yaw+e.ry+gauss()*spread*.5,c=Math.cos(p),dx=Math.sin(y)*c,dy=Math.sin(p),dz=Math.cos(y)*c,wr=ray(G,e.x,oy,e.z,dx,dy,dz,far),he=hitEnt(G,e,e.x,oy,e.z,dx,dy,dz,wr.t);let t=he?he.t:wr.t,air=false;
  if(H&&G.ship){const mx=H.x-e.x,my=H.y-oy,mz=H.z-e.z,tc=mx*dx+my*dy+mz*dz,d2=mx*mx+my*my+mz*mz-tc*tc;if(tc>0&&tc<t&&d2<7.3){t=tc;air=true;shipHit(G,H,e,w.dmg,e.x+dx*t,oy+dy*t,e.z+dz*t)}}
  const hx=e.x+dx*t,hy=oy+dy*t,hz=e.z+dz*t;
  if(air){}else if(he){const f=t<=w.r0?1:t>=w.r1?.55:1-.45*(t-w.r0)/(w.r1-w.r0);hurt(G,he.e,e,w.dmg*f*(he.head?w.head:1),he.head,slot.id,hx,hy,hz);if(w.pull&&he.e.alive&&!he.e.obj&&!he.e.boss){he.e.vx-=dx*w.pull;he.e.vz-=dz*w.pull;he.e.vy=Math.max(he.e.vy,3)}}else if(wr.hit)G.ev.push({k:'impact',x:hx,y:hy,z:hz,nx:wr.nx,ny:wr.ny,nz:wr.nz,m:wr.hit==='floor'?'floor':wr.hit.k});
  G.ev.push({k:'shot',id:e.id,w:slot.id,x:e.x,y:oy,z:e.z,tx:hx,ty:hy,tz:hz,first:k===0,fl:w.flame?1:0})}
 kickback()}
function boom(G,x,y,z,r,dmg,by,q){G.ev.push({k:'boom',x,y,z,r,q:q||''});for(const e of G.ents){if(!e.alive||(by&&e.team===by.team&&(e.id!==by.id||q)))continue;const cy=e.y+e.h*.55,d=hyp(e.x-x,cy-y,e.z-z);if(d>r||!clear(G,x,y+.25,z,e.x,cy,e.z))continue;hurt(G,e,by,dmg*(1-.75*d/r)*(by&&e.id===by.id?.5:1),false,'boom',e.x,cy,e.z)}}
function shotsStep(G,dt){for(const s of G.shots){s.fuse-=dt;s.vy-=s.g*dt;const sp=hyp(s.vx,s.vy,s.vz),d=sp*dt,dx=s.vx/sp,dy=s.vy/sp,dz=s.vz/sp,r=ray(G,s.x,s.y,s.z,dx,dy,dz,d+.12),by=G.ents[s.o];
  const he=s.bounce?null:hitEnt(G,by,s.x,s.y,s.z,dx,dy,dz,Math.min(d,r.t));
  if(he){s.x+=dx*he.t;s.y+=dy*he.t;s.z+=dz*he.t;s.dead=true;if(s.direct)hurt(G,he.e,by,s.direct,he.head,s.w||s.k,s.x,s.y,s.z)}else if(r.hit){s.x+=dx*Math.max(0,r.t-.12);s.y+=dy*Math.max(0,r.t-.12);s.z+=dz*Math.max(0,r.t-.12);
    if(s.bounce){const dn=s.vx*r.nx+s.vy*r.ny+s.vz*r.nz;s.vx=(s.vx-2*dn*r.nx)*.42;s.vy=(s.vy-2*dn*r.ny)*.42;s.vz=(s.vz-2*dn*r.nz)*.42;if(r.ny>0&&Math.abs(s.vy)<1.2){s.vy=0;s.vx*=.8;s.vz*=.8}G.ev.push({k:'clink',x:s.x,y:s.y,z:s.z})}else s.dead=true}
  else{s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt}
  const H=G.ship;if(!s.dead&&H&&H.hp&&by&&H.team!==by.team&&hyp(s.x-H.x,s.y-H.y,s.z-H.z)<3){shipHit(G,H,by,s.dmg+s.direct,s.x,s.y,s.z);s.dead=true}
  if(s.fuse<=0)s.dead=true;if(s.dead){if(s.r>0)boom(G,s.x,Math.max(.1,s.y),s.z,s.r,s.dmg,by);else G.ev.push({k:'impact',x:s.x,y:s.y,z:s.z,nx:0,ny:1,nz:0,m:'blade'})}}
 G.shots=G.shots.filter(s=>!s.dead)}
/* ---------- the player ---------- */
/* inp: mx, mz (-1..1, sideways and forward), fire, ads, jump, crouch, sprint, reload, swap, nade (the last four as taps) */
export function playerStep(G,e,inp,dt){if(!e.alive)return;const slot=e.inv[e.cur],w=wS(slot),live=G.phase==='live';let mx=clamp(inp.mx||0,-1,1),mz=clamp(inp.mz||0,-1,1);const ml=hyp(mx,mz);if(ml>1){mx/=ml;mz/=ml}
 const wantAds=!!inp.ads&&e.relT<=0&&e.swapT<=0&&e.slideT<=0;e.adsK=clamp(e.adsK+(wantAds?1:-1)*dt/w.adsT,0,1);
 /* slide: crouch while sprinting */
 if(inp.crouchTap&&e.sprint&&e.onGround&&e.slideT<=0&&hyp(e.vx,e.vz)>4.5){e.slideT=.7;const s=hyp(e.vx,e.vz);e.slx=e.vx/s;e.slz=e.vz/s;e.crouch=true}else if(inp.crouchTap)e.crouch=!e.crouch;
 if(inp.jump&&e.onGround&&e.slideT<=0){if(e.crouch)e.crouch=false;else{e.vy=5.9;e.onGround=false}}
 e.sprint=!!inp.sprint&&mz>.5&&!wantAds&&!e.crouch&&e.onGround&&e.slideT<=0;if(e.sprint)e.sprT=.18;else e.sprT=Math.max(0,(e.sprT||0)-dt);
 const th=e.crouch?1.25:1.7;e.h+=(th-e.h)*Math.min(1,dt*12);
 const sp=(e.sprint?6.4:e.crouch?2.3:4.3)*w.move*e.slow*(1-.42*e.adsK),sy=Math.sin(e.yaw),cy=Math.cos(e.yaw);let wx=(sy*mz-cy*mx)*sp,wz=(cy*mz+sy*mx)*sp;
 if(e.slideT>0){e.slideT-=dt;const v=3.5+7*(e.slideT/.7);wx=e.slx*v;wz=e.slz*v;if(e.slideT<=0&&!inp.crouch)e.crouch=false}
 move(G,e,wx,wz,dt,e.onGround?(e.slideT>0?30:13):2.5);
 /* the gun */
 e.fireT-=dt;e.shotT+=dt;e.swapT-=dt;e.bloom=Math.max(0,e.bloom-dt*(w.auto?2.6:3.4));const rec=Math.min(1,dt*(e.shotT>.1?9:2.5));e.rp-=e.rp*rec*.8;e.ry-=e.ry*rec;
 if(e.rp>.001&&e.shotT<.1){/* the climb stays in the aim while the burst goes on */const k=e.rp*Math.min(1,dt*5);e.pitch=clamp(e.pitch+k,-1.45,1.45);e.rp-=k}
 if(inp.swap&&e.inv.length>1){e.cur=1-e.cur;e.swapT=.45;e.relT=0;e.adsK=0;G.ev.push({k:'swap',id:e.id});return}
 if(e.relT>0){e.relT-=dt;if(w.shell&&inp.fire&&slot.ammo>0&&e.relT<w.rel-.12){e.relT=0}else if(e.relT<=0){if(w.shell){slot.ammo++;slot.res--;G.ev.push({k:'shell',id:e.id});if(slot.ammo<w.mag&&slot.res>0)e.relT=w.rel}else{const n=Math.min(w.mag-slot.ammo,slot.res);slot.ammo+=n;slot.res-=n}}}
 else if((inp.reload||(slot.ammo<=0&&(inp.fire||e.shotT>.25)))&&slot.ammo<w.mag&&slot.res>0&&e.swapT<=0){e.relT=w.shell?w.rel+.3:w.rel;e.adsK=Math.min(e.adsK,.3);G.ev.push({k:'reload',id:e.id,w:slot.id})}
 const pull=!!inp.fire&&live;if(pull&&e.relT<=0&&e.swapT<=0&&e.fireT<=0&&(e.sprT||0)<=0&&e.slideT<=.25&&(w.auto||!e.trig)){if(slot.ammo>0)fire(G,e,0);else if(!e.trig)G.ev.push({k:'dry',id:e.id})}e.trig=pull;
 if(inp.nade&&e.nades>0&&live){e.nades--;aimDir(e,_d);const oy=eyeOf(e);G.shots.push({k:'nade',o:e.id,team:e.team,x:e.x+_d[0]*.5,y:oy-.1,z:e.z+_d[2]*.5,vx:_d[0]*15+e.vx*.5,vy:_d[1]*15+3.2,vz:_d[2]*15+e.vz*.5,g:13,r:5.2,dmg:135,fuse:2.3,bounce:1});G.ev.push({k:'throw',id:e.id})}}
/* ---------- the computer's soldiers ---------- */
function botStep(G,e,dt){const a=e.ai,w=wOf(e),slot=e.inv[e.cur],S=G.skill,ey=eyeOf(e);e.fireT-=dt;e.shotT+=dt;a.lkT+=dt;a.look-=dt;a.rep-=dt;a.stT-=dt;
 if(a.look<=0){a.look=.14+rnd()*.06;let best=null,bd=1e9;for(const q of G.ents){if(!q.alive||q.team===e.team)continue;const dx=q.x-e.x,dz=q.z-e.z,d=hyp(dx,dz);if(d>70)continue;let da=Math.atan2(dx,dz)-e.yaw;while(da>Math.PI)da-=TAU;while(da<-Math.PI)da+=TAU;
    if(Math.abs(da)>1.15&&d>5&&a.tg!==q&&e.hurtT>1.2&&!(G.recon[e.team]>0))continue;if(!clear(G,e.x,ey,e.z,q.x,q.y+q.h*.7,q.z))continue;const sc=d*(a.tg===q?.7:1);if(sc<bd){bd=sc;best=q}}
  if(best){if(a.tg!==best){a.react=S.react*(.7+rnd()*.6);a.burst=0}a.tg=best;a.lkx=best.x;a.lkz=best.z;a.lkT=0}else a.tg=null}
 if(a.tg&&!a.tg.alive)a.tg=null;
 /* reload */
 if(e.relT>0){e.relT-=dt;if(e.relT<=0)slot.ammo=w.mag}else if(slot.ammo<=0||(!a.tg&&slot.ammo<w.mag*.4&&a.lkT>3)){e.relT=w.rel;G.ev.push({k:'reload',id:e.id,w:slot.id})}
 let gx=null,gz=null,wantYaw=null,wantPitch=0,mvx=0,mvz=0,speed=4.3*e.slow;
 if(a.tg){const q=a.tg,dx=q.x-e.x,dz=q.z-e.z,d=hyp(dx,dz);wantYaw=Math.atan2(dx,dz);let ty=q.y+q.h*.62;if(w.proj){const v=w.pv||BALL;ty=q.y+(v.r?.2:q.h*.6)+(v.g?d*d*v.g/(2*v.sp*v.sp):0)-d*v.up}wantPitch=Math.atan2(ty-ey,d);a.react-=dt;
  const [p0,p1]=w.pref;if(a.stT<=0){a.stT=.5+rnd()*1;a.st=rnd()<.5?1:-1;if(rnd()<.18)a.st=0}
  const fx=dx/d,fz=dz/d;let adv=d>p1?1:d<p0?-.8:0;mvx=fx*adv+fz*a.st*.75;mvz=fz*adv-fx*a.st*.75;speed=3.4*e.slow;
  let da=wantYaw-e.yaw;while(da>Math.PI)da-=TAU;while(da<-Math.PI)da+=TAU;
  if(G.phase==='live'&&a.react<=0&&Math.abs(da)<.16&&e.relT<=0&&e.fireT<=0&&slot.ammo>0&&d<(w.melee?w.rng:w.max||(w.proj?(w.r1||34):w.r1+12))){if(a.rest>0)a.rest-=dt;else{const err=S.err*(1+hyp(q.vx,q.vz)*.11)*(q.crouch?1.12:1)*(.75+d*.012);fire(G,e,err*.55);if(w.auto){a.burst++;if(a.burst>=4+((rnd()*5)|0)){a.burst=0;a.rest=.22+rnd()*.4}}else{e.pitch+=gauss()*S.err*.01;e.yaw+=gauss()*S.err*.012}}}
  else if(a.rest>0)a.rest-=dt}
 else{if(a.lkT<5&&hyp(a.lkx-e.x,a.lkz-e.z)>1.5&&e.id!==0){gx=a.lkx;gz=a.lkz}else if(G.mode==='story'){const g=storyGoal(G,e);gx=g[0];gz=g[1]}else{if(!a.goal||hyp(a.goal[0]-e.x,a.goal[1]-e.z)<1.6||a.stuck>1.5){const H=G.map.hot;let pick=H[(rnd()*H.length)|0];for(let k=0;k<2;k++){const c=H[(rnd()*H.length)|0];if((e.team===0?c[0]:-c[0])>(e.team===0?pick[0]:-pick[0])-6&&rnd()<.6)pick=c}a.goal=[pick[0]+gauss()*1.2,pick[1]+gauss()*1.2];a.path=null;a.stuck=0}gx=a.goal[0];gz=a.goal[1]}
  if(!a.path||a.rep<=0||a.pi>=a.path.length){a.path=path(G,e.x,e.z,gx,gz);a.pi=0;a.rep=.9+rnd()*.5}
  let wp=a.path[Math.min(a.pi,a.path.length-1)];if(hyp(wp[0]-e.x,wp[1]-e.z)<.55&&a.pi<a.path.length-1){a.pi++;wp=a.path[a.pi]}const dx=wp[0]-e.x,dz=wp[1]-e.z,d=hyp(dx,dz)||1;mvx=dx/d;mvz=dz/d;wantYaw=Math.atan2(dx,dz);speed=(a.lkT<5?5.2:4.4)*e.slow;if(hyp(gx-e.x,gz-e.z)<.7){mvx=mvz=0;wantYaw=null}}
 /* keep apart from others */
 for(const q of G.ents){if(q===e||!q.alive)continue;const dx=e.x-q.x,dz=e.z-q.z,d=hyp(dx,dz);if(d<1.1&&d>1e-4){mvx+=dx/d*(1.1-d)*2;mvz+=dz/d*(1.1-d)*2}}
 const ml=hyp(mvx,mvz);if(ml>1){mvx/=ml;mvz/=ml}
 /* do not strafe into a wall */
 if(a.tg){const N=G.nav,tx=e.x+mvx*.7,tz=e.z+mvz*.7;if(N.g[N.cj(tz)*N.nx+N.ci(tx)]){a.st=-a.st;mvx*=.1;mvz*=.1}}
 if(wantYaw!=null){let da=wantYaw-e.yaw;while(da>Math.PI)da-=TAU;while(da<-Math.PI)da+=TAU;const k=Math.min(1,S.turn*dt);e.yaw+=da*k;e.pitch+=(wantPitch-e.pitch)*k}
 e.sprint=!a.tg&&speed>4.8;move(G,e,mvx*speed,mvz*speed,dt,12);
 const mvd=hyp(e.x-a.px,e.z-a.pz);a.px=e.x;a.pz=e.z;if(!a.tg&&mvd<dt*1.2)a.stuck+=dt;else a.stuck=Math.max(0,a.stuck-dt*2)}
/* ---------- streak rewards ---------- */
export function useStreak(G,e,k,tx,tz){if(!e.alive||e.have[k]<=0||G.phase!=='live')return false;const id=STREAKS[k].id;
 if(id==='recon')G.recon[e.team]=30;else if(id==='barrage'){for(let i=0;i<7;i++)G.shells.push({t:1.1+i*.42,x:tx+gauss()*3.2,z:tz+gauss()*3.2,by:e.id})}else if(id==='gunship'){if(G.ship)return false;G.ship={team:e.team,by:e.id,t:22,a:rnd()*TAU,x:0,y:15,z:0,ft:1.5,tg:null}}
 e.have[k]--;G.ev.push({k:'streak',id:e.id,s:k,x:tx,z:tz});return true}
function streakStep(G,dt){for(let t=0;t<2;t++)G.recon[t]=Math.max(0,G.recon[t]-dt);
 for(const s of G.shells){const was=s.t;s.t-=dt;if(was>.9&&s.t<=.9)G.ev.push({k:'incoming',x:s.x,z:s.z});if(s.t<=0){boom(G,s.x,floorAt(G.map,s.x,s.z)+.2,s.z,5.5,s.dmg||150,G.ents[s.by]);s.dead=true}}G.shells=G.shells.filter(s=>!s.dead);
 const H=G.ship;if(H){H.t-=dt;H.a+=dt*.42;H.x=Math.sin(H.a)*19;H.z=Math.cos(H.a)*15;H.ft-=dt;if(H.ft<=0){H.ft=.13;if(!H.tg||!H.tg.alive||rnd()<.06){H.tg=null;let bd=1e9;for(const q of G.ents){if(!q.alive||q.team===H.team)continue;const d=hyp(q.x-H.x,q.z-H.z);if(d<bd&&clear(G,H.x,H.y,H.z,q.x,q.y+1,q.z)){bd=d;H.tg=q}}}
    const q=H.tg,own=G.ents[H.by]||null;if(q&&clear(G,H.x,H.y,H.z,q.x,q.y+1,q.z)){const tx=q.x+gauss()*.9,ty=q.y+.9+gauss()*.5,tz=q.z+gauss()*.9,dx=tx-H.x,dy=ty-H.y,dz=tz-H.z,d=hyp(dx,dy,dz),r=ray(G,H.x,H.y,H.z,dx/d,dy/d,dz/d,d+3),he=hitEnt(G,own||H,H.x,H.y,H.z,dx/d,dy/d,dz/d,r.t),t=he?he.t:r.t;
     G.ev.push({k:'shot',id:-2,w:'ship',x:H.x,y:H.y,z:H.z,tx:H.x+dx/d*t,ty:H.y+dy/d*t,tz:H.z+dz/d*t,first:true});if(he)hurt(G,he.e,own,H.dmg||19,false,'ship',he.e.x,he.e.y+1,he.e.z);else if(r.hit)G.ev.push({k:'impact',x:H.x+dx/d*t,y:H.y+dy/d*t,z:H.z+dz/d*t,nx:0,ny:1,nz:0,m:'floor'})}}
  if(H.t<=0){G.ship=null;G.ev.push({k:'shipgone'})}}}
/* ---------- one tick of the match. inp is the player's input ---------- */
/* ---------- story missions ---------- */
export const FOES={grunt:{n:'GRUNT',model:'grunt',w:'hr',hp:100},mook:{n:'MOOK',model:'grunt',w:'hr',hp:100,tint:1},thug:{n:'THUG',model:'grunt',w:'hsg',hp:100,tint:2},sneak:{n:'SNEAK',model:'sneak',w:'hsmg',hp:75,slow:1.15},
 brute:{n:'BRUTE',model:'brute',w:'hsg',hp:170,slow:.86},gunner:{n:'GUNNER',model:'brute',w:'hcan',hp:190,slow:.8,tint:1},boss:{n:'IRONSIDE',model:'brute',w:'hcan2',hp:4200,slow:.72,sc:1.75,tint:2,boss:1},
 windup:{n:'WINDUP',model:'windup',w:'hlaser',hp:120,slow:.9,nogun:1},baron:{n:'BARON MOTHBALL',model:'baron',w:'hneedle',hp:5000,slow:.95,sc:1.6,boss:1,nogun:1},
 cache:{n:'SUPPLY CACHE',obj:'cache',hp:260,h:1.8,rad:1.7},valve:{n:'BRAKE VALVE',obj:'valve',hp:320,h:1.6,rad:1.5},
 mast:{n:'SIGNAL MAST',obj:'mast',hp:260,h:3.4,rad:1.5},pump:{n:'STUFFING PUMP',obj:'pump',hp:380,h:2.4,rad:2.2}};
const Q=Math.PI/2;
/* a mission: where you start, and its stages in order. Stage types: reach a place, clear everyone, hold a place for T seconds, survive T seconds,
   destroy the objects, escort the trolley along a path, bring down the boss, shoot down the gunship. spawn: who is there when the stage starts;
   more: the waves that follow (every N seconds, or when few are left); fx: what happens as it starts; cp: where you come back if you fall. */
export const MISSIONS=[
 {id:'stitch',n:'FIRST STITCH',sub:'Take the Scrap Depot back',brief:'The Baron\'s mob has dug in at the Scrap Depot. Move up to the crates, clear the yard, then hold the wagon until the line is ours.',map:'depot',start:[-28,-6,Q],pay:150,par:210,stages:[
  {type:'reach',t:'Move up to the crates',at:[-9,-3],r:4.5,spawn:[{m:'grunt',n:2,at:[3,-2],guard:1},{m:'mook',n:1,at:[8,5],guard:1}]},
  {type:'clear',t:'Clear the yard',cp:[-12,-3,Q],spawn:[{m:'grunt',n:2,at:[20,10]},{m:'mook',n:2,at:[22,-12]}],more:[[{m:'sneak',n:2,at:[27,0]}]]},
  {type:'hold',t:'Hold the wagon',at:[0,0],r:8,T:40,every:12,cp:[-6,1,Q],fx:[{k:'say',txt:'Incoming shells. Keep your head down.'},{k:'barrage',from:[12,-15],to:[12,15],n:8,gap:.5,d:2}],spawn:[{m:'grunt',n:2,at:[27,6]}],more:[[{m:'mook',n:2,at:[28,-6]},{m:'brute',n:1,at:[26,-10]}],[{m:'sneak',n:3,at:[27,12]}],[{m:'grunt',n:3,at:[28,0]}]]}]},
 {id:'rail',n:'RAIL CUT',sub:'Cut the signal line',brief:'Three signal masts keep the Baron talking to his tower. Fight through the Sidings, blow the gates and bring every mast down.',map:'sidings',start:[-44,0,Q],pay:220,par:300,stages:[
  {type:'clear',t:'Push through the first siding',spawn:[{m:'grunt',n:2,at:[-26,2],guard:1},{m:'mook',n:2,at:[-20,-8],guard:1},{m:'sneak',n:1,at:[-17,4]}]},
  {type:'reach',t:'Through the gate',fx:[{k:'say',txt:'Charge is set. Stand clear of the gate.'},{k:'breach',g:1,d:1.6}],at:[-9,0],r:4,cp:[-19,0,Q]},
  {type:'destroy',t:'Cut the three signal masts',cp:[-11,0,Q],low:2,spawn:[{m:'mast',at:[-3,-10]},{m:'mast',at:[7,13]},{m:'mast',at:[15,-5]},{m:'grunt',n:2,at:[0,1],guard:1},{m:'brute',n:1,at:[8,-9],guard:1},{m:'sneak',n:2,at:[13,8]}],more:[[{m:'grunt',n:3,at:[15,2]}]]},
  {type:'clear',t:'Finish the rear guard',fx:[{k:'breach',g:2,d:1.2}],cp:[12,0,Q],spawn:[{m:'brute',n:2,at:[30,0]},{m:'grunt',n:3,at:[36,-3]},{m:'gunner',n:1,at:[43,2],guard:1}]}]},
 {id:'powder',n:'POWDER RUN',sub:'Walk the trolley to the gate',brief:'The rear gate is too thick for a charge. Walk the powder trolley down the line. It rolls while you stand by it and stops when the mob gets close.',map:'sidings',open:[1],start:[-44,2,Q],pay:260,par:330,stages:[
  {type:'escort',t:'Walk the powder trolley to the far gate',path:[[-40,2],[-28,-2],[-14,0],[-2,0],[7,-1.6],[13,-1.6],[16.4,0]],amb:[{pi:1,spawn:[{m:'grunt',n:3,at:[-20,-9]}]},{pi:2,spawn:[{m:'sneak',n:2,at:[-4,10]},{m:'mook',n:2,at:[2,-10]}]},{pi:4,spawn:[{m:'brute',n:1,at:[13,8]},{m:'grunt',n:2,at:[14,-9]}]}],fxEnd:[{k:'say',txt:'Trolley is at the gate. Get back!'},{k:'breach',g:2,d:1.4}]},
  {type:'clear',t:'Storm the rear yard',cp:[11,-1,Q],spawn:[{m:'gunner',n:1,at:[41,0],guard:1},{m:'grunt',n:3,at:[30,-2]},{m:'sneak',n:2,at:[34,9]}]}]},
 {id:'sky',n:'TIN SKY',sub:'Bring down the gunship',brief:'They have found the depot again, and this time they brought the tin gunship. Survive the ambush, then shoot it out of the sky.',map:'depot',start:[-9,-3,Q],pay:300,par:240,stages:[
  {type:'survive',t:'Survive the ambush',T:50,every:11,spawn:[{m:'grunt',n:2,at:[26,8]},{m:'mook',n:2,at:[-26,14]}],more:[[{m:'sneak',n:2,at:[28,-14]},{m:'grunt',n:1,at:[-28,-16]}],[{m:'brute',n:1,at:[28,0]},{m:'mook',n:2,at:[-28,4]}],[{m:'grunt',n:3,at:[0,22]}],[{m:'sneak',n:3,at:[24,-20]}]]},
  {type:'ship',t:'Shoot down the tin gunship',hp:850,every:14,fx:[{k:'say',txt:'Gunship overhead! Aim high.'}],more:[[{m:'grunt',n:2,at:[28,6]}],[{m:'mook',n:2,at:[-28,-6]}],[{m:'sneak',n:2,at:[0,-22]}],[{m:'grunt',n:2,at:[28,-6]}]]}]},
 {id:'works',n:'THE WORKS',sub:'Wreck the stuffing pumps',brief:'Every bear the Baron stole is emptied here. Four pumps feed the great machine. Wreck all four, then hold off whatever comes to stop you.',map:'works',start:[-25,-17,Q],pay:340,par:360,stages:[
  {type:'reach',t:'Get into the yard',at:[-17,-8],r:4,spawn:[{m:'grunt',n:2,at:[-8,-11],guard:1},{m:'mook',n:1,at:[-12,2],guard:1}]},
  {type:'destroy',t:'Wreck the four stuffing pumps',cp:[-21,-10,Q],low:2,spawn:[{m:'pump',at:[-18,6]},{m:'pump',at:[18,-6]},{m:'pump',at:[-6,21]},{m:'pump',at:[6,-21]},{m:'brute',n:1,at:[16,-2],guard:1},{m:'grunt',n:2,at:[10,10],guard:1},{m:'sneak',n:2,at:[-4,17]},{m:'gunner',n:1,at:[21,10],guard:1}],more:[[{m:'grunt',n:3,at:[24,-25]}],[{m:'sneak',n:2,at:[-24,25]},{m:'brute',n:1,at:[24,25]}]]},
  {type:'clear',t:'Break the counter-attack',fx:[{k:'say',txt:'Pumps are down. Here they come.'}],spawn:[{m:'brute',n:2,at:[24,0]},{m:'grunt',n:3,at:[0,-25]},{m:'sneak',n:2,at:[0,25]}]}]},
 {id:'ironside',n:'IRONSIDE',sub:'The Baron\'s champion',brief:'The Baron has sent his biggest brute to take the Works back. Ironside does not stagger and does not stop. Keep moving, use the cover, and bring him down.',map:'works',start:[-25,-17,Q],pay:500,par:300,stages:[
  {type:'boss',t:'Bring down IRONSIDE',spawn:[{m:'boss',at:[18,10]},{m:'grunt',n:2,at:[10,-12]}],every:18,more:[[{m:'sneak',n:2,at:[24,-25]}],[{m:'grunt',n:3,at:[-24,25]}],[{m:'brute',n:1,at:[24,25]}],[{m:'sneak',n:3,at:[24,-25]}],[{m:'grunt',n:3,at:[-24,25]}]],half:[{k:'say',txt:'He is calling the guns in. Move!'},{k:'barrage',from:[-20,-20],to:[20,20],n:9,gap:.45,d:1}]}]},
 {id:'watch',act:2,n:'NIGHT WATCH',sub:'Raid the henchmen\'s camp',brief:'The mob sleeps in a camp at the edge of the garden. Get up to the fires, burn the three supply caches, then hold their flagpole until the camp breaks.',map:'camp',start:[-27,0,Q],pay:380,par:300,stages:[
  {type:'reach',t:'Get up to the first fire',at:[-15,-4],r:4,spawn:[{m:'grunt',n:2,at:[-5,-8],guard:1},{m:'mook',n:1,at:[-4,10],guard:1}]},
  {type:'destroy',t:'Burn the three supply caches',cp:[-17,-4,Q],low:2,spawn:[{m:'cache',at:[4,-13]},{m:'cache',at:[10,12]},{m:'cache',at:[21,-4]},{m:'grunt',n:2,at:[5,0],guard:1},{m:'sneak',n:2,at:[14,-9]},{m:'brute',n:1,at:[15,6],guard:1}],more:[[{m:'grunt',n:3,at:[26,14]}]]},
  {type:'hold',t:'Hold the flagpole',at:[8,0],r:8,T:45,every:12,cp:[4,-2,Q],fx:[{k:'say',txt:'The whole camp is awake. Hold the flag!'}],spawn:[{m:'sneak',n:2,at:[26,-14]}],more:[[{m:'brute',n:1,at:[27,14]},{m:'mook',n:2,at:[26,10]}],[{m:'grunt',n:3,at:[-26,15]}],[{m:'sneak',n:3,at:[27,-4]}]]}]},
 {id:'train',act:2,n:'NIGHT TRAIN',sub:'Catch the train and stay on it',brief:'The stolen bears are on the night train to the tower. Fight through the yard and climb the steps onto the last carriage. Once you are up she sounds her horn and moves. Henchmen will climb up between the carriages: stay on the roof, fight to the engine and break the brake valves.',map:'train',start:[-84,0,Q],pay:460,par:360,lives:4,stages:[
  {type:'reach',t:'Fight through the yard to the train',at:[-66.5,0],r:3,spawn:[{m:'grunt',n:2,at:[-73,-4],guard:1},{m:'mook',n:1,at:[-70,8],guard:1},{m:'sneak',n:1,at:[-63,-9]}]},
  {type:'reach',t:'Climb onto the roof',at:[-54,0],r:3,cp:[-68,0,Q],spawn:[{m:'grunt',n:1,at:[-49,1],guard:1}]},
  {type:'clear',t:'She is moving: hold the roof',cp:[-54,0,Q],fx:[{k:'depart'},{k:'say',txt:'She is moving! Stay on the roof.'}],spawn:[{m:'grunt',n:2,at:[-39,0],climb:1},{m:'mook',n:1,at:[-43,1],guard:1}],more:[[{m:'sneak',n:1,at:[-39,0],climb:1}]]},
  {type:'reach',t:'Cross to the next carriage',fx:[{k:'say',txt:'Mind the gaps. Use the planks, or jump.'}],at:[-30,0],r:3,cp:[-44,0,Q]},
  {type:'clear',t:'Fight up the train',cp:[-31,0,Q],spawn:[{m:'brute',n:1,at:[-16,0],climb:1},{m:'grunt',n:1,at:[-16,1],climb:1},{m:'windup',n:1,at:[-4,-2],guard:1}],more:[[{m:'sneak',n:2,at:[7,0],climb:1}]]},
  {type:'clear',t:'Clear the front carriages',cp:[-8,0,Q],spawn:[{m:'grunt',n:2,at:[30,0],climb:1},{m:'windup',n:1,at:[24,2],guard:1}]},
  {type:'destroy',t:'Break the two brake valves',cp:[15,0,Q],spawn:[{m:'valve',at:[48,2.4]},{m:'valve',at:[52.5,-2.2]},{m:'gunner',n:1,at:[43,-1],guard:1},{m:'grunt',n:2,at:[37,1]}],fxEnd:[{k:'say',txt:'Brakes are on. The train is stopping.'}]}]},
 {id:'tower',act:2,n:'THE TOWER OF BEARBUL',sub:'Face Baron Mothball',brief:'Three storeys stand between you and the Baron. Clear the entrance hall, blow the door at the top of the book stairs, fight through the gear hall, and climb again to the top floor where he is waiting with a fistful of needles.',map:'tower',start:[-39,0,Q],pay:700,par:420,lives:5,stages:[
  {type:'clear',t:'Clear the entrance hall',spawn:[{m:'windup',n:1,at:[-23,-8],guard:1},{m:'windup',n:1,at:[-22,5],guard:1},{m:'grunt',n:3,at:[-18,0]}],more:[[{m:'sneak',n:2,at:[-17,-10]}]]},
  {type:'reach',t:'Up to the gear hall',fx:[{k:'say',txt:'Charge is on the door. Stand clear.'},{k:'breach',g:1,d:1.6}],at:[-10,0],r:4,cp:[-22,0,Q]},
  {type:'clear',t:'Clear the gear hall',cp:[-11,0,Q],spawn:[{m:'brute',n:1,at:[5,1],guard:1},{m:'windup',n:1,at:[6,-9],guard:1},{m:'grunt',n:2,at:[11,8]}],more:[[{m:'sneak',n:2,at:[12,-10]}]]},
  {type:'boss',t:'Bring down Baron Mothball',cp:[6,0,Q],fx:[{k:'say',txt:'Last door. He is up there.'},{k:'breach',g:2,d:1.6}],spawn:[{m:'baron',at:[33,0]},{m:'windup',n:2,at:[22,-10]}],every:16,more:[[{m:'grunt',n:2,at:[40,10]}],[{m:'sneak',n:2,at:[40,-10]}],[{m:'windup',n:2,at:[40,10]}],[{m:'grunt',n:3,at:[40,-10]}],[{m:'sneak',n:3,at:[40,10]}]],half:[{k:'say',txt:'He is bringing the roof down. Keep moving!'},{k:'barrage',from:[18,-9],to:[40,9],n:9,gap:.45,d:1}]}]}];
function foes(G,g){const S=G.st,d=FOES[g.m],P=G.ents[0];for(let k=0;k<(g.n||1);k++){let e=null;for(const q of G.ents)if(q.once&&!q.alive&&q.dead>5&&q.fk===g.m&&!q.obj){e=q;break}
  if(!e){e=mkEnt(G,1,{...d,fk:g.m,once:true},0);G.ents.push(e)}e.guard=!!g.guard;const a=k*2.4,x=g.at[0]+(k?Math.sin(a)*1.3*Math.sqrt(k):0),z=g.at[1]+(k?Math.cos(a)*1.3*Math.sqrt(k):0);arise(G,e,x,z,Math.atan2(P.x-x,P.z-z));e.hx=x;e.hz=z;if(g.climb){e.climb=1;G.ev.push({k:'climb',id:e.id})}if(d.obj)S.objs++;else S.total++;if(d.boss)S.boss=e}}
function doFx(G,f){for(const x of Array.isArray(f)?f:[f])G.st.fxq.push({...x,t:x.d||0})}
function runFx(G,f){if(f.k==='say')G.ev.push({k:'say',txt:f.txt});
 else if(f.k==='barrage'){for(let i=0;i<f.n;i++){const u=f.n>1?i/(f.n-1):0;G.shells.push({t:1.1+i*f.gap,x:f.from[0]+(f.to[0]-f.from[0])*u+gauss()*1.4,z:f.from[1]+(f.to[1]-f.from[1])*u+gauss()*1.4,by:-1,dmg:f.dmg||90})}}
 else if(f.k==='depart'){/* the train pulls out: the yard is left behind, friends are hauled up, anyone still down there is gone */G.moving=true;for(const b of G.map.boxes)if(b.yard&&!b.gone){b.gone=true;b.h=0;b.x0=b.x1=b.z0=b.z1=1e9}G.nav=grid(G.map);const P=G.ents[0],R=G.map.roof;for(const e of G.ents){if(!e.alive||e.obj||e.y>R-1)continue;if(e.team===0){e.x=clamp(P.x-1.6*(e.slot||1),-57,60);e.z=clamp(P.z,-2,2);e.y=floorAt(G.map,e.x,e.z);e.vx=e.vy=e.vz=0;if(e.ai)e.ai.path=null}else{e.alive=false;e.dead=99;e.x=-999}}G.ev.push({k:'depart'})}
 else if(f.k==='breach'){let x=0,z=0,n=0;for(const b of G.map.boxes)if(b.br===f.g&&!b.gone){b.gone=true;x+=b.x;z+=b.z;n++;b.h=0;b.x0=b.x1=b.z0=b.z1=1e9}if(n){G.nav=grid(G.map);G.ev.push({k:'breach',g:f.g,x:x/n,z:z/n});G.ev.push({k:'boom',x:x/n,y:floorAt(G.map,x/n+1,z/n)+1.6,z:z/n,r:7,q:''});for(const e of G.ents)if(e.alive&&hyp(e.x-x/n,e.z-z/n)<4.5&&!e.obj)hurt(G,e,null,45,false,'boom',e.x,e.y+1,e.z)}}}
function nearest(G,P,obj){let b=null,bd=1e9;for(const q of G.ents)if(q.once&&q.alive&&!!q.obj===obj){const d=hyp(q.x-P.x,q.z-P.z);if(d<bd){bd=d;b=q}}return b?[b.x,b.z]:null}
function stageGo(G,i){const S=G.st,D=G.story;if(i>=D.stages.length){S.cur=null;S.i=i;G.phase='over';G.win=0;G.ev.push({k:'over',w:0});return}const s=D.stages[i];
 Object.assign(S,{i,cur:s,t:0,k:0,total:0,killed:0,objs:0,objK:0,wave:0,wt:s.every||0,txt:s.t,boss:null,out:false,half:false,prog:0});if(s.cp)S.cp=s.cp;S.tg=s.at||S.tg||S.cp;
 if(s.spawn)for(const g of s.spawn)foes(G,g);if(s.fx)doFx(G,s.fx);
 if(s.type==='escort')G.cart={x:s.path[0][0],z:s.path[0][1],pi:1,path:s.path,yaw:Math.atan2(s.path[1][0]-s.path[0][0],s.path[1][1]-s.path[0][1]),go:false,done:false};
 if(s.type==='ship')G.ship={team:1,by:-1,t:1e9,a:rnd()*TAU,x:0,y:14,z:0,ft:3,tg:null,hp:s.hp||850,max:s.hp||850,dmg:8};
 G.ev.push({k:'stage',i,txt:s.t})}
function storyGoal(G,e){const P=G.ents[0],S=G.st;if(e.team===0){if(e.id===0)return S.tg||S.cp;return hyp(P.x-e.x,P.z-e.z)>5.5?[P.x+(e.slot===1?-1.7:1.7),P.z-1.2]:[e.x,e.z]}
 if(e.guard&&e.ai.lkT>6&&hyp(P.x-e.x,P.z-e.z)>17)return [e.hx,e.hz];return P.alive?[P.x,P.z]:[e.x,e.z]}
function storyStep(G,dt){const S=G.st,s=S.cur,P=G.ents[0];for(const f of S.fxq){f.t-=dt;if(f.t<=0){runFx(G,f);f.dead=1}}if(S.fxq.length)S.fxq=S.fxq.filter(f=>!f.dead);if(!s)return;S.t+=dt;
 const left=S.total-S.killed,spent=!s.more||S.wave>=s.more.length;let done=false,prog=0;S.out=false;
 if(s.more&&!spent&&s.type!=='escort'){if(s.every){S.wt-=dt;if(S.wt<=0){S.wt=s.every;for(const g of s.more[S.wave++])foes(G,g)}}else if(left<=(s.low==null?1:s.low))for(const g of s.more[S.wave++])foes(G,g)}
 switch(s.type){
  case 'reach':S.tg=s.at;done=P.alive&&hyp(P.x-s.at[0],P.z-s.at[1])<(s.r||3.5);break;
  case 'clear':prog=S.total?S.killed/S.total:0;done=left<=0&&spent;S.tg=nearest(G,P,false)||S.tg;break;
  case 'hold':case 'survive':{const inz=s.type==='survive'||hyp(P.x-s.at[0],P.z-s.at[1])<(s.r||7);if(inz&&P.alive)S.k+=dt;prog=S.k/s.T;done=S.k>=s.T;S.tg=s.at||S.cp;S.out=!inz;break}
  case 'destroy':prog=S.objs?S.objK/S.objs:0;done=S.objK>=S.objs;S.tg=nearest(G,P,true)||S.tg;break;
  case 'escort':{const C=G.cart,wp=C.path[Math.min(C.pi,C.path.length-1)],near=P.alive&&hyp(P.x-C.x,P.z-C.z)<7;let foe=false;for(const q of G.ents)if(q.alive&&q.team===1&&!q.obj&&hyp(q.x-C.x,q.z-C.z)<6){foe=true;break}C.go=near&&!foe&&C.pi<C.path.length;
   if(C.go){const dx=wp[0]-C.x,dz=wp[1]-C.z,d=hyp(dx,dz),v=1.9*dt;C.yaw=Math.atan2(dx,dz);if(d<=v){C.x=wp[0];C.z=wp[1];if(s.amb)for(const a of s.amb)if(a.pi===C.pi)for(const g of a.spawn)foes(G,g);C.pi++}else{C.x+=dx/d*v;C.z+=dz/d*v}}
   prog=(C.pi-1)/(C.path.length-1);done=C.pi>=C.path.length;if(done)C.done=true;S.tg=[C.x,C.z];S.out=!near;break}
  case 'boss':{const b=S.boss;prog=b?1-b.hp/b.max:1;done=!b||!b.alive;if(b){S.tg=[b.x,b.z];if(s.half&&!S.half&&b.hp<b.max*.5){S.half=true;doFx(G,s.half)}}break}
  case 'ship':{const H=G.ship;prog=H?1-H.hp/H.max:1;done=!H;if(H)S.tg=[H.x,H.z];break}}
 S.prog=clamp(prog,0,1);if(done){if(s.fxEnd)doFx(G,s.fxEnd);G.ev.push({k:'stagedone',i:S.i});stageGo(G,S.i+1)}}
/* ---------- one tick of the match. inp is the player's input ---------- */
export function step(G,inp,dt){G.ev.length=0;G.t+=dt;const story=G.mode==='story';
 if(G.phase==='warm'){G.pt-=dt;if(G.pt<=0){G.phase='live';G.ev.push({k:'go'});if(story)stageGo(G,0)}}
 else if(G.phase==='live'){if(story)storyStep(G,dt);else{G.time-=dt;if(G.score[0]>=G.limit||G.score[1]>=G.limit||G.time<=0){G.phase='over';G.win=G.score[0]===G.score[1]?-1:G.score[0]>G.score[1]?0:1;G.ev.push({k:'over',w:G.win})}}}
 const frozen=G.phase==='over';
 for(const e of G.ents){e.hurtT+=dt;if(e.prot>0)e.prot-=dt;if(!e.alive){e.dead+=dt;if(frozen||e.once)continue;
   if(story&&e.id===0){if(e.dead>=3){if(G.st.lives>0){G.st.lives--;spawn(G,e)}else{G.phase='over';G.win=1;G.ev.push({k:'over',w:1})}}}else if(e.dead>=(e.bot?(story?6:3.5):3))spawn(G,e);continue}
  if(e.obj)continue;
  if(e.climb>0){e.climb-=dt;if(e.bot)continue}
  if(e.y<-6||(G.moving&&e.y<G.map.roof-2.4)){e.prot=0;hurt(G,e,null,1e6,false,'fall',e.x,e.y,e.z);continue}
  if(e.hurtT>4.2&&e.hp<e.max&&!e.boss)e.hp=Math.min(e.max,e.hp+38*dt);
  if(frozen){move(G,e,0,0,dt,10);continue}
  if(e.bot){if(G.phase==='live')botStep(G,e,dt);else move(G,e,0,0,dt,10)}else if(e.id===0)playerStep(G,e,G.phase==='warm'?{...inp,fire:false,nade:false}:inp,dt);else move(G,e,0,0,dt,10)}
 if(!frozen){shotsStep(G,dt);streakStep(G,dt)}return G}

/* where the player's aim meets the world (for calling in a barrage) */
export function aimPoint(G,e){aimDir(e,_d);const oy=eyeOf(e),r=ray(G,e.x,oy,e.z,_d[0],_d[1],_d[2],80);return [e.x+_d[0]*r.t,oy+_d[1]*r.t,e.z+_d[2]*r.t]}
/* the enemy soldier under the player's crosshair, if any */
export function under(G,e){aimDir(e,_d);const oy=eyeOf(e),r=ray(G,e.x,oy,e.z,_d[0],_d[1],_d[2],120),h=hitEnt(G,e,e.x,oy,e.z,_d[0],_d[1],_d[2],r.t);return h?h.e:null}
/* ranks: how many points each one needs */
export const RANKS=[0,600,1500,2800,4500,6600,9000,12000,15500,19500];
export const rankOf=xp=>{let r=1;for(let k=1;k<RANKS.length;k++)if(xp>=RANKS[k])r=k+1;return r};
export {eyeOf,wOf};export const wSlot=wS;
