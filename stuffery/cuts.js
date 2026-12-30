/* Stuffery story scenes: short films.
   A scene is one directed film clip, cut/<key>.mp4, played full-screen with its own sound before or after a level.
   Keys: s01 = before level 1, e01 = after level 1. cut/list.js says which films are in the build;
   a level with no film for a slot simply has no scene there, and the game carries on as before. */
import LIST from './cut/list.js';
const $=id=>document.getElementById(id);
const H={turn(){},sound(){return true}};
let busy=null;
const key=(n,w)=>w+String(n+1).padStart(2,'0');
const has=(n,w)=>LIST.vid.includes(key(n,w));
/* ask the browser to start fetching a film ahead of time */
const WARM={};function warm(n,w){const k=key(n,w);if(!has(n,w)||WARM[k])return;WARM[k]=1;try{const l=document.createElement('link');l.rel='preload';l.as='video';l.href='cut/'+k+'.mp4';document.head.append(l)}catch(_){}}

function close(st){if(busy!==st||st.closing)return;st.closing=true;clearTimeout(st.wait);const el=$('cut'),vid=$('cutVid');el.classList.add('out');
 setTimeout(()=>{el.className='';vid.onended=vid.onerror=vid.onplaying=null;try{vid.pause()}catch(_){}vid.removeAttribute('src');try{vid.load()}catch(_){}busy=null;if(st.done)st.done()},260)}
function skip(){if(busy)close(busy)}

/* play the film for level n ('s' before it, 'e' after it), then call done. Calls done at once if there is none. */
function play(n,w,done){if(busy||!has(n,w)){if(done)done();return false}const k=key(n,w),st=busy={k,done,playing:false},el=$('cut'),vid=$('cutVid');
 el.className='on wait';vid.loop=false;vid.playsInline=true;vid.muted=!H.sound();vid.volume=1;
 vid.onplaying=()=>{if(busy!==st||st.playing)return;st.playing=true;clearTimeout(st.wait);el.className='on film'+(vid.muted&&H.sound()?' quiet':'');H.turn()};
 vid.onended=()=>close(st);vid.onerror=()=>close(st);vid.src='cut/'+k+'.mp4';
 /* a browser may refuse to start a film with sound unless the player has just pressed something: then it starts silent,
    and a "Tap for sound" button is shown; one tap on it, or anywhere on the film, turns the sound on */
 const go=()=>{const p=vid.play();if(p&&p.catch)p.catch(()=>{if(busy!==st)return;if(!vid.muted){vid.muted=true;go()}else close(st)})};go();
 st.wait=setTimeout(()=>{if(busy===st&&!st.playing)close(st)},8000);return true}

function setup(){const el=$('cut');if(!el||el.dataset.set)return;el.dataset.set='1';
 const unmute=()=>{const vid=$('cutVid');if(!busy||!vid.muted||!H.sound())return;vid.muted=false;vid.volume=1;el.classList.remove('quiet');const p=vid.play();if(p&&p.catch)p.catch(()=>{})};
 el.addEventListener('pointerup',e=>{if(!busy)return;e.preventDefault();if(e.target&&e.target.id==='cutSkip')skip();else unmute()});el.addEventListener('click',e=>{if(busy&&!(e.target&&e.target.id==='cutSkip'))unmute()});
 el.addEventListener('contextmenu',e=>e.preventDefault());
 /* keys never reach the game while a film plays; Escape or Enter skips it */
 addEventListener('keydown',e=>{if(!busy)return;const k=e.key;e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;if(k==='Escape'||k==='Enter')skip()},true)}
if(typeof document!=='undefined'){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup);else setup()}

export const Cuts={init(h){Object.assign(H,h);setup()},has,warm,play,skip,key,LIST,get on(){return !!busy},get state(){return busy}};
