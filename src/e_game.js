function renderInv(){
  const grid=$('igrid');
  const list=invList();
  if(S.sel && !inventory[S.sel]) S.sel = list[0]||null;
  let html='';
  for(let i=0;i<INV_SLOTS;i++){
    const typ=list[i];
    if(!typ){ html+=`<div class="slot" data-i="${i}"></div>`; continue; }
    const sel=S.sel===typ?' sel':'';
    html+=`<div class="slot${sel}" data-type="${typ}" data-i="${i}">${ITEMS[typ].icon}<span class="cnt">${inventory[typ]}</span></div>`;
  }
  grid.innerHTML=html;
  $('selN').textContent = S.sel ? ITEMS[S.sel].icon+' '+ITEMS[S.sel].name : '';
  grid.querySelectorAll('.slot').forEach(el=>{
    el.addEventListener('pointerdown', ev=>{
      ev.preventDefault(); ev.stopPropagation();
      const t=el.dataset.type;
      if(!t) return;
      S.sel=t; SFX.click(); renderInv();
    });
  });
}

function updateScore(){
  $('scB').textContent=S.scoreB;
  $('scR').textContent=S.scoreR;
}

function setWar(on){
  S.war=!!on;
  const b=$('bWar');
  if(S.war){ b.classList.add('on'); b.textContent='✌️ PEACE'; SFX.war(); banner('⚔️ WAR!'); }
  else { b.classList.remove('on'); b.textContent='⚔️ WAR'; SFX.peace(); banner('✌️ PEACE'); }
  markDirty();
}

function nearBase(){
  const db=Math.hypot(P.x-BLUE_HOME.x, P.z-BLUE_HOME.z);
  const dr=Math.hypot(P.x-RED_HOME.x, P.z-RED_HOME.z);
  if(db<28) return 'blue';
  if(dr<28) return 'red';
  return null;
}

function updateSpawnBar(){
  const nb=nearBase();
  S.nearBase=nb;
  const bar=$('spawnBar');
  if(!nb || !P.alive){ bar.style.display='none'; return; }
  bar.style.display='block';
  const n=teamCount(nb), max=MAX_TEAM;
  $('spLb').textContent = (nb==='blue'?'🔵 Blue':'🔴 Red')+' Base — '+n+'/'+max+' soldiers';
  const btn=$('bSpawn');
  btn.className = nb==='red'?'red':'';
  btn.id='bSpawn';
  btn.style.background = nb==='red'?'#e03a3a':'#3a6cff';
  btn.textContent = n>=max ? '❌ BASE FULL' : '➕ SPAWN SOLDIER';
  btn.disabled = n>=max;
}

$('bSpawn').addEventListener('pointerdown', e=>{
  e.preventDefault(); e.stopPropagation(); unlockAudio();
  if(!S.nearBase) return;
  if(teamCount(S.nearBase)>=MAX_TEAM){ toast('Base is full!'); return; }
  spawnSoldier(S.nearBase);
  updateSpawnBar();
  markDirty();
});

$('bWar').addEventListener('pointerdown', e=>{
  e.preventDefault(); e.stopPropagation(); unlockAudio(); SFX.click();
  setWar(!S.war);
});

// ---------- Saves ----------
const SAVE_KEYS = ['bigmap-auto','bigmap-slot-1','bigmap-slot-2','bigmap-slot-3'];
const SAVE_LABELS = ['☁️ Auto-Save','💾 Slot 1','💾 Slot 2','💾 Slot 3'];
let dirty=false;
function markDirty(){ dirty=true; }

function snapshot(){
  return {
    v:1, t:Date.now(),
    war:S.war, scoreB:S.scoreB, scoreR:S.scoreR, sel:S.sel,
    player:{x:P.x,z:P.z,face:P.face,hp:P.hp},
    inv:{...inventory},
    units: units.map(u=>({
      team:u.team, x:u.x, z:u.z, face:u.face, hp:u.hp, wpn:u.wpn, alive:!!u.alive
    }))
  };
}
function applySnap(data){
  if(!data||!data.v) return false;
  // clear dynamic
  for(const u of units) scene.remove(u.g);
  units.length=0;
  for(const r of ragdolls){ for(const p of r.parts) scene.remove(p.m); }
  ragdolls.length=0;
  pendingRespawn.length=0;
  for(const s of shots) scene.remove(s.g);
  shots.length=0;
  S.war=!!data.war;
  S.scoreB=data.scoreB||0; S.scoreR=data.scoreR||0;
  S.sel=data.sel||null;
  for(const k of Object.keys(inventory)) delete inventory[k];
  if(data.inv) for(const k of Object.keys(data.inv)) inventory[k]=data.inv[k];
  if(data.player){
    P.x=data.player.x; P.z=data.player.z; P.face=data.player.face||0;
    P.hp=data.player.hp||P.max; P.y=heightAt(P.x,P.z); P.vy=0;
    P.alive=true; P.rag=false; P.g.visible=true; placePerson(P);
  }
  if(data.units){
    for(const u of data.units){
      const nu=makeUnit(u.team, u.x, u.z, u.wpn);
      nu.face=u.face; nu.hp=u.hp; nu.alive=u.alive!==false;
      if(!nu.alive){ nu.g.visible=false; scheduleRespawn(nu, 0.4); }
      placePerson(nu);
    }
  }
  const b=$('bWar');
  if(S.war){ b.classList.add('on'); b.textContent='✌️ PEACE'; }
  else { b.classList.remove('on'); b.textContent='⚔️ WAR'; }
  renderInv(); updateScore(); updateSpawnBar();
  return true;
}
function writeSave(key, data){
  try{ localStorage.setItem(key, JSON.stringify(data)); return true; }
  catch(e){ return false; }
}
function readSave(key){
  try{ return JSON.parse(localStorage.getItem(key)||'null'); }
  catch(e){ return null; }
}
function autoSave(force){
  if(S.mode!=='play') return;
  if(!force && !dirty && S.t-S.lastAuto<25) return;
  if(!force && S.t-S.lastAuto<8) return;
  writeSave('bigmap-auto', snapshot());
  S.lastAuto=S.t; dirty=false;
}
function fmtTime(t){
  if(!t) return 'Empty';
  const d=new Date(t);
  const p=n=>String(n).padStart(2,'0');
  return (d.getMonth()+1)+'/'+d.getDate()+' '+p(d.getHours())+':'+p(d.getMinutes());
}
function renderSaves(){
  const el=$('saveSlots');
  let html='';
  SAVE_KEYS.forEach((key,i)=>{
    const data=readSave(key);
    const isAuto=i===0;
    const info=data ? ((data.war?'⚔️ War':'✌️ Peace')+' · 🔵'+((data.units||[]).filter(u=>u.team==='blue').length)+'  🔴'+((data.units||[]).filter(u=>u.team==='red').length)+' · '+fmtTime(data.t)) : 'Empty slot';
    html+=`<div class="sv"><div class="info"><b>${SAVE_LABELS[i]}</b><span>${info}</span></div>`;
    if(!isAuto) html+=`<button style="background:#3ad16b" data-save="${key}">SAVE</button>`;
    html+=`<button style="background:#2fb6ff" data-load="${key}" ${data?'':'disabled style="background:#889;opacity:.5"'}>LOAD</button></div>`;
  });
  el.innerHTML=html;
  el.querySelectorAll('[data-save]').forEach(b=>b.addEventListener('pointerdown', ev=>{
    ev.preventDefault(); ev.stopPropagation();
    writeSave(b.dataset.save, snapshot());
    SFX.save(); toast('Game saved!');
    renderSaves();
  }));
  el.querySelectorAll('[data-load]').forEach(b=>b.addEventListener('pointerdown', ev=>{
    ev.preventDefault(); ev.stopPropagation();
    const data=readSave(b.dataset.load);
    if(!data){ toast('Empty slot'); return; }
    applySnap(data);
    SFX.save(); toast('Game loaded!');
    $('pSaves').style.display='none';
  }));
}
$('bSaves').addEventListener('pointerdown', e=>{
  e.preventDefault(); e.stopPropagation(); unlockAudio(); SFX.click();
  renderSaves(); $('pSaves').style.display='flex';
});
$('svClose').addEventListener('pointerdown', e=>{
  e.preventDefault(); $('pSaves').style.display='none';
});

// ---------- Nuke ----------
$('bNuke').addEventListener('pointerdown', e=>{
  e.preventDefault(); e.stopPropagation(); unlockAudio();
  if(S.nukeCD>0){ toast('Nuke cooling down… '+Math.ceil(S.nukeCD)+'s'); return; }
  if(S.nukeAim){ S.nukeAim=false; $('hint').classList.remove('show'); return; }
  SFX.click();
  $('nukePick').style.display='flex';
});
$('nCancel').addEventListener('pointerdown', e=>{
  e.preventDefault(); $('nukePick').style.display='none'; S.nukeAim=false;
});
function beginNuke(kind){
  $('nukePick').style.display='none';
  if(kind==='map'){
    S.nukeAim=true;
    const h=$('hint'); h.textContent='🗺️ Tap the ground to drop the party bomb!'; h.classList.add('show');
    toast('Tap the map!');
    return;
  }
  let x=0,z=20, rad=90, teams=null;
  if(kind==='blue'){ x=BLUE_HOME.x; z=BLUE_HOME.z; rad=70; teams='blue'; }
  else if(kind==='red'){ x=RED_HOME.x; z=RED_HOME.z; rad=70; teams='red'; }
  else { x=(BLUE_HOME.x+RED_HOME.x)/2; z=20; rad=260; teams='all'; }
  dropNuke(x,z,rad,teams);
}
function dropNuke(x,z,rad,teams){
  S.nukeAim=false;
  $('hint').classList.remove('show');
  S.nukeCD=NUKE_CD;
  startBomb(x,z,rad,teams);
  markDirty();
}
$('nBlue').addEventListener('pointerdown', e=>{ e.preventDefault(); beginNuke('blue'); });
$('nRed').addEventListener('pointerdown', e=>{ e.preventDefault(); beginNuke('red'); });
$('nAll').addEventListener('pointerdown', e=>{ e.preventDefault(); beginNuke('all'); });
$('nMap').addEventListener('pointerdown', e=>{ e.preventDefault(); beginNuke('map'); });

const ray = new THREE.Raycaster();
const _m = new THREE.Vector2();
function groundPick(cx, cy){
  _m.x = (cx/innerWidth)*2-1;
  _m.y = -(cy/innerHeight)*2+1;
  ray.setFromCamera(_m, cam);
  // intersect y=height plane iteratively
  const o=ray.ray.origin, d=ray.ray.direction;
  // march
  for(let s=2;s<400;s+=2){
    const x=o.x+d.x*s, y=o.y+d.y*s, z=o.z+d.z*s;
    const gy=heightAt(x,z);
    if(y<=gy+0.4){
      if(Math.abs(x)>HALF-4||Math.abs(z)>HALF-4) return null;
      return {x,z};
    }
  }
  return null;
}
addEventListener('pointerdown', e=>{
  if(!S.nukeAim || S.mode!=='play') return;
  if(e.target!==glc && e.target!==document.body && e.target.id!=='mmap') {
    // allow minimap tap too
    if(e.target.id!=='mmap' && e.target.id!=='mmapw') return;
  }
  if(e.target.id==='mmap' || e.target.id==='mmapw'){
    const r=$('mmapw').getBoundingClientRect();
    const u=(e.clientX-r.left)/r.width, v=(e.clientY-r.top)/r.height;
    const x=(u-0.5)*2*HALF, z=(v-0.5)*2*HALF;
    dropNuke(x,z,110,null);
    return;
  }
  const hit=groundPick(e.clientX,e.clientY);
  if(hit) dropNuke(hit.x, hit.z, 110, null);
});

function updateNukeBtn(){
  const b=$('bNuke');
  if(S.nukeCD>0){ b.classList.add('cd'); b.innerHTML='🎉 NUKE<span class="cdT">'+Math.ceil(S.nukeCD)+'s</span>'; }
  else { b.classList.remove('cd'); b.textContent='🎉 NUKE'; }
}

// ---------- Minimap ----------
const mm=$('mmap'), mg=mm.getContext('2d');
function drawMinimap(){
  const W=mm.width, H=mm.height;
  mg.clearRect(0,0,W,H);
  const to=(x,z)=>({x:(x/HALF)*0.5+0.5, y:(z/HALF)*0.5+0.5});
  // zones (rough fill)
  const cells=36;
  for(let i=0;i<cells;i++) for(let j=0;j<cells;j++){
    const x=(i+0.5)/cells*2*HALF-HALF, z=(j+0.5)/cells*2*HALF-HALF;
    mg.fillStyle=ZONE_META[zoneAt(x,z)].color;
    mg.fillRect(i*(W/cells), j*(H/cells), W/cells+0.5, H/cells+0.5);
  }
  // bases
  const b=to(BLUE_HOME.x,BLUE_HOME.z), r=to(RED_HOME.x,RED_HOME.z);
  mg.fillStyle='#3a6cff'; mg.beginPath(); mg.arc(b.x*W,b.y*H,5,0,7); mg.fill();
  mg.fillStyle='#e03a3a'; mg.beginPath(); mg.arc(r.x*W,r.y*H,5,0,7); mg.fill();
  // units
  for(const u of units){
    if(!u.alive) continue;
    const p=to(u.x,u.z);
    mg.fillStyle=u.team==='blue'?'#9ad0ff':'#ffb0a0';
    mg.fillRect(p.x*W-1.5,p.y*H-1.5,3,3);
  }
  // player arrow
  const p=to(P.x,P.z);
  mg.save();
  mg.translate(p.x*W,p.y*H);
  mg.rotate(P.face); // face 0 is +z which is down on minimap? z increases downward on our map (y of canvas). rotation of face: atan2(sin,cos) where 0 looks +z (down). Good.
  mg.fillStyle='#fff';
  mg.strokeStyle='#204818'; mg.lineWidth=1.2;
  mg.beginPath(); mg.moveTo(0,-7); mg.lineTo(5,6); mg.lineTo(0,3); mg.lineTo(-5,6); mg.closePath();
  mg.fill(); mg.stroke();
  mg.restore();
}

function updateZone(){
  const z=zoneAt(P.x,P.z);
  const db=Math.hypot(P.x-BLUE_HOME.x,P.z-BLUE_HOME.z);
  const dr=Math.hypot(P.x-RED_HOME.x,P.z-RED_HOME.z);
  if(db<40) $('zone').textContent='🔵 Blue Base';
  else if(dr<40) $('zone').textContent='🔴 Red Base';
  else $('zone').textContent=ZONE_META[z].name;
}

// ---------- Player ----------
function updatePlayer(dt){
  if(!P.alive || P.rag) return;
  if(P.ifr>0) P.ifr-=dt;
  const mv=moveInput();
  const yaw=look.yaw;
  // camera-relative
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  const rx = Math.cos(yaw), rz = -Math.sin(yaw);
  // mv.y is forward (negative is up on joystick = forward)
  const fwd=-mv.y, str=mv.x;
  let vx=fx*fwd + rx*str;
  let vz=fz*fwd + rz*str;
  const mag=Math.hypot(vx,vz);
  const inWater = heightAt(P.x,P.z)<-0.6;
  const spd = inWater?5.5:9.2;
  if(mag>0.05){
    vx=vx/mag*spd; vz=vz/mag*spd;
    P.face=Math.atan2(vx,vz);
    let nx=P.x+vx*dt, nz=P.z+vz*dt;
    const rs=resolveSolid(nx,nz,0.5);
    P.x=rs.x; P.z=rs.z;
  }
  const gy=Math.max(heightAt(P.x,P.z), -1.6);
  if(jumpHeld() && P.onGround){
    P.vy=8.5; P.onGround=false; SFX.jump();
  }
  P.vy -= 22*dt;
  P.y += P.vy*dt;
  if(P.y<=gy){ P.y=gy; P.vy=0; P.onGround=true; }
  else P.onGround=false;
  placePerson(P);
  walkAnim(P.g, S.t, mag>0.05, false);
  // grab
  const gh=grabHeld();
  if(gh && !S.grabWas) grabNear(3.2);
  S.grabWas=gh;
  // auto pickup close
  grabNear(1.55);
  // fire
  S.fireCd=Math.max(0,S.fireCd-dt);
  if(fireHeld() && S.fireCd<=0 && P.alive){
    S.fireCd=0.35;
    fireShot(P, 'blue', P.face, 'foam', P);
  }
}

function updateCamera(dt){
  if(keys.KeyQ) look.yaw += 1.5*dt;
  if(keys.KeyC) look.yaw -= 1.5*dt;
  if(keys.ArrowLeft && !keys.KeyA) look.yaw += 1.5*dt;
  if(keys.ArrowRight && !keys.KeyD) look.yaw -= 1.5*dt;
  // soft follow player face when moving
  const mv=moveInput();
  if(Math.hypot(mv.x,mv.y)>0.4){
    let dy = P.face-look.yaw;
    while(dy>PI) dy-=2*PI; while(dy<-PI) dy+=2*PI;
    look.yaw += dy*1.6*dt;
  }
  const dist=11, h=6.4;
  let tx=P.x - Math.sin(look.yaw)*dist;
  let tz=P.z - Math.cos(look.yaw)*dist;
  let ty=P.y + h;
  if(S.shake>0){
    tx+=rnd(-1,1)*S.shake*1.8;
    ty+=rnd(-1,1)*S.shake*1.2;
    tz+=rnd(-1,1)*S.shake*1.8;
    S.shake=Math.max(0,S.shake-dt);
  }
  cam.position.x=lerp(cam.position.x,tx,1-Math.pow(0.001,dt));
  cam.position.y=lerp(cam.position.y,ty,1-Math.pow(0.001,dt));
  cam.position.z=lerp(cam.position.z,tz,1-Math.pow(0.001,dt));
  const lx=P.x, ly=P.y+1.7, lz=P.z;
  cam.lookAt(lx,ly,lz);
}

// ---------- Loop / start ----------
let last=performance.now(), mmAcc=0, zAcc=0;
function frame(now){
  requestAnimationFrame(frame);
  const dt=clamp((now-last)/1000, 0.001, 0.05);
  last=now;
  if(S.mode!=='play'){ R.render(scene,cam); return; }
  S.t += dt;
  if(S.nukeCD>0){ S.nukeCD=Math.max(0,S.nukeCD-dt); updateNukeBtn(); }
  if(S.bannerT>0){ S.bannerT-=dt; if(S.bannerT<=0) $('banner').classList.remove('show'); }
  if(toastT>0){ toastT-=dt; if(toastT<=0) $('toast').classList.remove('show'); }
  updatePlayer(dt);
  updateUnits(dt);
  updateShots(dt);
  updateRagdolls(dt);
  updateRespawns(dt);
  updatePickups(dt);
  updatePuffs(dt);
  updateFloaters(dt);
  updateBomb(dt);
  updateCloud(dt);
  updateConfetti(dt);
  updateFlags(S.t);
  wobbleProps(dt);
  fadeFlash(dt);
  if(S._water) S._water.position.y = -1.15+Math.sin(S.t*1.3)*0.12;
  updateCamera(dt);
  zAcc+=dt; if(zAcc>0.25){ zAcc=0; updateZone(); updateSpawnBar(); }
  mmAcc+=dt; if(mmAcc>0.12){ mmAcc=0; drawMinimap(); }
  if(S.t-S.lastAuto>25) autoSave(false);
  R.render(scene,cam);
}

function startGame(){
  if(S.mode==='play') return;
  unlockAudio();
  $('title').style.display='none';
  $('hud').style.display='block';
  S.mode='play';
  if(!P.g){
    spawnPlayer();
    seedArmies();
    scatterItems();
    renderInv(); updateScore();
  }
  look.yaw=P.face;
  cam.position.set(P.x-Math.sin(look.yaw)*11, P.y+6.4, P.z-Math.cos(look.yaw)*11);
  cam.lookAt(P.x,P.y+1.7,P.z);
  drawMinimap(); updateZone(); updateSpawnBar();
  autoSave(true);
}

$('play').addEventListener('pointerdown', e=>{ e.preventDefault(); startGame(); });
$('play').addEventListener('click', ()=>startGame());

// Build world immediately under the title
buildWorld();
$('title').style.display='flex';
cam.position.set(-140, 18, 70);
cam.lookAt(-140, 1, 20);
requestAnimationFrame(frame);

if('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js');

// Test / debug API
window.GAME = {
  get S(){ return S; },
  get P(){ return P; },
  get units(){ return units; },
  get inventory(){ return inventory; },
  get pickups(){ return pickups; },
  get ragdolls(){ return ragdolls; },
  start: startGame,
  setWar, setPos(x,z,yaw){
    P.x=x; P.z=z; P.y=heightAt(x,z); P.vy=0;
    if(yaw!=null){ P.face=yaw; look.yaw=yaw; }
    placePerson(P);
    cam.position.set(P.x-Math.sin(look.yaw)*11, P.y+6.4, P.z-Math.cos(look.yaw)*11);
    cam.lookAt(P.x,P.y+1.7,P.z);
  },
  grab: (r)=>grabNear(r||3),
  spawn: spawnSoldier,
  nuke: (kind,x,z)=>{
    if(kind==='blue'||kind==='red'||kind==='all') beginNuke(kind);
    else dropNuke(x,z,110,null);
  },
  dropNuke,
  save: (slot)=>writeSave('bigmap-slot-'+(slot||1), snapshot()),
  load: (slot)=>applySnap(readSave(slot===0||slot==='auto'?'bigmap-auto':'bigmap-slot-'+slot)),
  snapshot, applySnap, heightAt, zoneAt,
  BLUE_HOME, RED_HOME
};
