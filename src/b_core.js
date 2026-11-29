import * as THREE from './three.module.min.js';

const $ = id => document.getElementById(id);
const clamp = (v,a,b) => Math.max(a, Math.min(b, v));
const lerp = (a,b,t) => a + (b-a)*t;
const rnd = (a,b) => a + Math.random()*(b-a);
const PI = Math.PI;

const HALF = 450;
const BLUE_HOME = {x:-220, z:20};
const RED_HOME = {x:220, z:20};
const MAX_TEAM = 16;
const START_TEAM = 8;
const MAX_RAG = 24;
const NUKE_CD = 15;

function hash2(i,j){
  const n = Math.sin(i*127.1 + j*311.7) * 43758.5453123;
  return n - Math.floor(n);
}
function vnoise(x,z,s){
  x*=s; z*=s;
  const i=Math.floor(x), j=Math.floor(z);
  const fx=x-i, fz=z-j;
  const u=fx*fx*(3-2*fx), v=fz*fz*(3-2*fz);
  return lerp(lerp(hash2(i,j),hash2(i+1,j),u), lerp(hash2(i,j+1),hash2(i+1,j+1),u),v);
}

function zoneAt(x,z){
  if(Math.hypot(x-10, z+300) < 155) return 'lake';
  if(z > 220 || (z>180 && vnoise(x,z,0.02) > 0.4)) return 'mountains';
  if(x < -250 && z < 170) return 'desert';
  if(Math.hypot(x-260, z+160) < 125) return 'town';
  if(x>50 && z>20 && z<270 && x<400) return 'forest';
  return 'fields';
}
const ZONE_META = {
  fields:{name:'🌿 Fields', color:'#8ec65a'},
  forest:{name:'🌲 Forest', color:'#3d8a3a'},
  mountains:{name:'⛰️ Mountains', color:'#9aa0a8'},
  lake:{name:'🌊 Lake', color:'#3aa0d8'},
  desert:{name:'🌵 Desert', color:'#e2c36a'},
  town:{name:'🏠 Town', color:'#c4a07a'}
};

function heightAt(x,z){
  let h = (vnoise(x,z,0.03)-0.5)*1.4 + (vnoise(x,z,0.08)-0.5)*0.7;
  // Peaky mountains in the north, with valleys so peaks stay visible
  if(z > 200){
    const t = Math.min(1, (z-200)/240);
    const peak = Math.max(0, vnoise(x, z, 0.008)-0.22);
    h += t * Math.pow(peak, 1.08) * 60;
    h += t * Math.max(0, vnoise(x+99,z,0.02)-0.38) * 24;
  }
  h += 5 * Math.max(0, vnoise(x,z,0.015)-0.55) * (z>0?1:0.35);
  const ld = Math.hypot(x-10, z+300);
  if(ld < 175){
    const basin = lerp(-5.6, 1.3, (ld/175)*(ld/175));
    h = Math.min(h, basin);
  }
  const flatten = (cx,cz,inner,outer)=>{
    const d = Math.hypot(x-cx, z-cz);
    if(d < outer){
      const t = d<inner ? 0 : (d-inner)/(outer-inner);
      h = lerp(0.15, h, t);
    }
  };
  flatten(-220,20,36,58);
  flatten(220,20,36,58);
  const dt = Math.hypot(x-260, z+160);
  if(dt < 130) h = lerp(0.45, h, Math.max(0,(dt-85)/45));
  if(x < -250) h += (vnoise(x,z,0.05)-0.5)*1.4;
  return h;
}

const glc = $('gl');
const R = new THREE.WebGLRenderer({canvas:glc, antialias:false, preserveDrawingBuffer:true, powerPreference:'high-performance'});
R.setPixelRatio(Math.min(devicePixelRatio||1, 1.5));
R.setClearColor('#8ec8f0');
R.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#8ec8f0');
scene.fog = new THREE.Fog('#9ed4f2', 200, 500);
const cam = new THREE.PerspectiveCamera(62, 1, 0.35, 640);
scene.add(cam);
function resize(){
  const w = innerWidth, h = innerHeight;
  R.setSize(w, h, false);
  cam.aspect = w/h;
  cam.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

const hemi = new THREE.HemisphereLight('#fff4dd', '#4a7a38', 1.15);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff6dd', 1.05);
sun.position.set(-80, 140, 60);
scene.add(sun);

const BOX = new THREE.BoxGeometry(1,1,1);
const SPH = new THREE.SphereGeometry(1, 10, 8);
const CYL = new THREE.CylinderGeometry(1,1,1,8);
const CONE = new THREE.ConeGeometry(1,1,8);
const PLANE = new THREE.PlaneGeometry(1,1);
const matCache = new Map();
function M(c, opts){
  const k = c + (opts&&opts.transparent?'t':'') + (opts&&opts.flat?'f':'');
  if(matCache.has(k)) return matCache.get(k);
  const m = new THREE.MeshLambertMaterial({color:c, ...(opts||{})});
  matCache.set(k, m);
  return m;
}
function mesh(geo, col, sx,sy,sz, x,y,z, par){
  const m = new THREE.Mesh(geo, typeof col==='string' ? M(col) : col);
  m.scale.set(sx,sy,sz);
  m.position.set(x,y,z);
  if(par) par.add(m);
  return m;
}

let AC=null, master=null;
function unlockAudio(){
  if(AC){ if(AC.state!=='running') AC.resume(); return; }
  try{
    AC = new (window.AudioContext||window.webkitAudioContext)();
    master = AC.createGain(); master.gain.value = 0.7; master.connect(AC.destination);
  }catch(e){}
}
function tone(f,d,type='square',v=0.12,f2){
  if(!AC) return;
  const o=AC.createOscillator(), g=AC.createGain();
  o.type=type; o.frequency.value=f;
  if(f2) o.frequency.exponentialRampToValueAtTime(Math.max(1,f2), AC.currentTime+d);
  g.gain.setValueAtTime(v, AC.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime+d);
  o.connect(g); g.connect(master); o.start(); o.stop(AC.currentTime+d);
}
function noiseBurst(d,v,ff,type='bandpass'){
  if(!AC) return;
  const n=AC.sampleRate*d, buf=AC.createBuffer(1,n,AC.sampleRate), a=buf.getChannelData(0);
  for(let i=0;i<n;i++) a[i]=Math.random()*2-1;
  const s=AC.createBufferSource(); s.buffer=buf;
  const f=AC.createBiquadFilter(); f.type=type; f.frequency.value=ff;
  const g=AC.createGain(); g.gain.setValueAtTime(v,AC.currentTime); g.gain.exponentialRampToValueAtTime(0.001,AC.currentTime+d);
  s.connect(f); f.connect(g); g.connect(master); s.start();
}
const SFX = {
  coin(){ tone(988,.07,'square',.1); setTimeout(()=>tone(1319,.14,'square',.1),60); },
  jump(){ tone(420,.12,'square',.08,720); },
  grab(){ tone(700,.08,'triangle',.1); },
  shoot(){ tone(280,.08,'square',.07,140); noiseBurst(.06,.08,1800,'highpass'); },
  poof(){ noiseBurst(.25,.16,500,'bandpass'); tone(180,.2,'sine',.06,60); },
  hit(){ tone(160,.08,'square',.08); },
  war(){ tone(392,.2,'square',.12); setTimeout(()=>tone(523,.25,'square',.12),160); setTimeout(()=>tone(659,.35,'square',.12),320); },
  peace(){ tone(659,.15,'sine',.1); setTimeout(()=>tone(523,.3,'sine',.1),140); },
  spawn(){ tone(520,.1,'square',.1,880); },
  save(){ tone(660,.1,'sine',.1); setTimeout(()=>tone(880,.16,'sine',.1),90); },
  click(){ tone(800,.04,'square',.05); },
  whistle(){ tone(1400,.7,'sine',.09,280); },
  boom(){ noiseBurst(.5,.35,180,'lowpass'); tone(80,.45,'sawtooth',.18,30); setTimeout(()=>noiseBurst(.3,.12,600,'bandpass'),80); },
  swing(){ tone(240,.08,'sawtooth',.06,80); }
};

const keys = Object.create(null);
const joy = {ax:0, ay:0, active:false, id:-1};
const look = {yaw:0.2, pitch:0, pid:-1, lx:0, ly:0};
const btn = {jump:false, grab:false, fire:false};

function bindHold(el, key){
  const down = e=>{ e.preventDefault(); e.stopPropagation(); btn[key]=true; el.classList.add('dn'); unlockAudio(); };
  const up = e=>{ e.preventDefault(); btn[key]=false; el.classList.remove('dn'); };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointerleave', up);
  el.addEventListener('pointercancel', up);
}
bindHold($('bJump'), 'jump');
bindHold($('bGrab'), 'grab');
bindHold($('bFire'), 'fire');

const joyEl = $('joy'), knob = $('knob');
function setJoy(x,y){
  const r = joyEl.getBoundingClientRect().width/2 || joyEl.clientWidth/2 || 1;
  let dx=x, dy=y, m=Math.hypot(dx,dy);
  if(m>r){ dx=dx/m*r; dy=dy/m*r; m=r; }
  knob.style.transform = `translate(${dx}px,${dy}px)`;
  joy.ax = dx/r; joy.ay = dy/r;
}
function joyFromEvent(e){
  const r=joyEl.getBoundingClientRect();
  setJoy(e.clientX-(r.left+r.width/2), e.clientY-(r.top+r.height/2));
}
function resetJoy(){
  joy.ax=0; joy.ay=0; joy.active=false; joy.id=-1;
  knob.style.transform='';
  joyEl.style.left='4.5vh';
  joyEl.style.top='';
  joyEl.style.bottom='4.5vh';
}
function startJoy(e, relocate){
  if(joy.active) return false;
  e.preventDefault(); e.stopPropagation();
  unlockAudio();
  joy.active=true; joy.id=e.pointerId;
  if(relocate){
    const r = joyEl.offsetWidth/2;
    joyEl.style.left = (e.clientX-r)+'px';
    joyEl.style.top = (e.clientY-r)+'px';
    joyEl.style.bottom = 'auto';
    setJoy(0,0);
  } else {
    joyFromEvent(e);
  }
  try{ joyEl.setPointerCapture(e.pointerId); }catch(err){}
  return true;
}
joyEl.addEventListener('pointerdown', e=> startJoy(e, false));
// iPad: HUD used to swallow the stick, so also start a joystick from a left-side press on the canvas
glc.addEventListener('pointerdown', e=>{
  if(typeof S!=='undefined' && S.mode!=='play') return;
  if(joy.active) return;
  if(e.clientX >= innerWidth*0.42) return;
  const t=e.target;
  if(t && t.closest && t.closest('button,#inv,#spawnBar,#pSaves,#nukePick,.panel,#joy')) return;
  startJoy(e, true);
});
addEventListener('pointermove', e=>{
  if(!joy.active || e.pointerId!==joy.id) return;
  e.preventDefault();
  joyFromEvent(e);
}, {passive:false});
function endJoy(e){ if(e.pointerId===joy.id) resetJoy(); }
addEventListener('pointerup', endJoy);
addEventListener('pointercancel', endJoy);

addEventListener('keydown', e=>{
  keys[e.code]=true;
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
  unlockAudio();
});
addEventListener('keyup', e=>{ keys[e.code]=false; });

function moveInput(){
  let x=joy.ax, y=joy.ay;
  if(keys.KeyA||keys.ArrowLeft) x-=1;
  if(keys.KeyD||keys.ArrowRight) x+=1;
  if(keys.KeyW||keys.ArrowUp) y-=1;
  if(keys.KeyS||keys.ArrowDown) y+=1;
  const m=Math.hypot(x,y);
  if(m>1){ x/=m; y/=m; }
  return {x, y};
}
function jumpHeld(){ return btn.jump || keys.Space; }
function grabHeld(){ return btn.grab || keys.KeyE; }
function fireHeld(){ return btn.fire || keys.KeyF || keys.ControlLeft; }

let camDrag=-1, camLX=0, camLY=0;
addEventListener('pointerdown', e=>{
  if(e.pointerId===joy.id) return;
  if(e.target!==glc && e.target!==document.body) return;
  if(e.clientX < innerWidth*0.42) return;
  const t=e.target;
  if(t && t.closest && t.closest('button,#inv,#spawnBar,#pSaves,#nukePick,.panel,#joy')) return;
  camDrag=e.pointerId; camLX=e.clientX; camLY=e.clientY;
});
addEventListener('pointermove', e=>{
  if(e.pointerId!==camDrag || e.pointerId===joy.id) return;
  look.yaw -= (e.clientX-camLX)*0.006;
  if(S.fp) look.pitch = clamp(look.pitch+(e.clientY-camLY)*0.005, -1.15, 1.15);
  camLX=e.clientX; camLY=e.clientY;
});
addEventListener('pointerup', e=>{ if(e.pointerId===camDrag) camDrag=-1; });
addEventListener('pointercancel', e=>{ if(e.pointerId===camDrag) camDrag=-1; });

const dummy = new THREE.Object3D();
const _v = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _q = new THREE.Quaternion();

const props = []; // {g, x, z, kind, baseSX, baseSY, baseSZ, wobble}
function addProp(g, x,z, kind){
  props.push({g, x, z, kind, baseSX:g.scale.x, baseSY:g.scale.y, baseSZ:g.scale.z, wob:0, wvel:0, flat:0});
}

const S = {
  mode:'title',
  war:false,
  scoreB:0, scoreR:0,
  sel:null,
  nukeCD:0,
  nukeAim:false,
  nearBase:null,
  shake:0,
  t:0,
  lastAuto:0,
  grabWas:false,
  fireCd:0,
  bannerT:0,
  fp:false
};

const INV_SLOTS = 12;
const ITEMS = {
  coin:{icon:'🪙', name:'Coin'},
  gem:{icon:'💎', name:'Gem'},
  apple:{icon:'🍎', name:'Apple'},
  key:{icon:'🔑', name:'Key'},
  star:{icon:'⭐', name:'Star'},
  flower:{icon:'🌸', name:'Flower'},
  shell:{icon:'🐚', name:'Shell'},
  crystal:{icon:'✨', name:'Crystal'}
};
const inventory = {}; // type -> count
function invList(){
  return Object.keys(inventory).filter(k=>inventory[k]>0);
}
