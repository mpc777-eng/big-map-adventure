function mkWeapon(type, team){
  const g=new THREE.Group();
  const col = team==='blue'?'#3a6cff':'#e03a3a';
  const acc = team==='blue'?'#9ad0ff':'#ffb0a0';
  if(type==='sword'){
    mesh(BOX, '#c0a060', 0.12,0.16,0.22, 0,-0.02,0, g);
    mesh(BOX, col, 0.08,0.06,0.4, 0,0,0, g);
    mesh(BOX, acc, 0.08,0.55,0.12, 0,0.32,0, g);
    mesh(BOX, '#e8f0ff', 0.04,0.48,0.04, 0,0.32,0.04, g);
  } else if(type==='goo'){
    mesh(BOX, col, 0.18,0.2,0.32, 0,0,0.05, g);
    mesh(SPH, team==='blue'?'#7dff5a':'#ff80c0', 0.16,0.16,0.16, 0,0.16,-0.02, g);
    mesh(CYL, acc, 0.07,0.28,0.07, 0,0.04,0.28, g).rotation.x=PI/2;
    mesh(SPH, team==='blue'?'#7dff5a':'#ff80c0', 0.08,0.08,0.08, 0,0.04,0.42, g);
  } else {
    // foam blaster
    mesh(BOX, col, 0.16,0.18,0.36, 0,0,0.04, g);
    mesh(CYL, acc, 0.07,0.32,0.07, 0,0.02,0.32, g).rotation.x=PI/2;
    mesh(BOX, '#ffd21a', 0.1,0.1,0.1, 0.12,0.02,0, g);
    mesh(BOX, '#eee', 0.06,0.08,0.12, 0,-0.12,0.02, g);
  }
  return g;
}

function mkPerson(kind, weapon){
  // kind: 'hero' | 'blue' | 'red'
  const team = kind==='red'?'red':'blue';
  const hero = kind==='hero';
  const g=new THREE.Group();
  const sc = hero?1.15:0.78;
  g.scale.setScalar(sc);
  const skin = hero?'#f0c4a0':'#e8b898';
  const shirt = hero?'#3a7bff':(team==='blue'?'#3a6cff':'#e03a3a');
  const pants = hero?'#3d4a6a':(team==='blue'?'#243a8a':'#7a2020');
  const hair = hero?'#5a3a1a':'#3a2a18';
  const shoe = hero?'#f5f5f5':'#2a2a2a';

  const hips=new THREE.Group(); hips.position.y=0.72; g.add(hips);
  const torso=mesh(BOX, shirt, 0.42,0.46,0.26, 0,0.12,0, hips);
  const headG=new THREE.Group(); headG.position.y=0.48; hips.add(headG);
  const head=mesh(SPH, skin, 0.26,0.26,0.26, 0,0.1,0, headG);
  mesh(SPH, hair, 0.27,0.16,0.27, 0,0.22,-0.02, headG);
  if(hero) mesh(BOX, hair, 0.3,0.1,0.12, 0,0.28,0.1, headG);
  mesh(SPH, '#1a1a1a', 0.05,0.06,0.05, -0.09,0.12,0.2, headG);
  mesh(SPH, '#1a1a1a', 0.05,0.06,0.05,  0.09,0.12,0.2, headG);
  mesh(SPH, '#fff', 0.035,0.035,0.02, -0.08,0.13,0.23, headG);
  mesh(SPH, '#fff', 0.035,0.035,0.02,  0.08,0.13,0.23, headG);
  mesh(BOX, '#d07070', 0.1,0.03,0.03, 0,0.02,0.23, headG);

  function limb(parent, col, sx,sy,sz, px,py,pz){
    const piv=new THREE.Group(); piv.position.set(px,py,pz); parent.add(piv);
    const m=mesh(BOX, col, sx,sy,sz, 0,-sy/2,0, piv);
    return {piv, m};
  }
  const larm=limb(hips, shirt, 0.12,0.42,0.12, -0.28,0.28,0);
  const rarm=limb(hips, shirt, 0.12,0.42,0.12,  0.28,0.28,0);
  const lleg=limb(g, pants, 0.14,0.5,0.14, -0.12,0.72,0);
  const rleg=limb(g, pants, 0.14,0.5,0.14,  0.12,0.72,0);
  mesh(BOX, shoe, 0.16,0.1,0.22, 0,-0.5,0.04, lleg.piv);
  mesh(BOX, shoe, 0.16,0.1,0.22, 0,-0.5,0.04, rleg.piv);

  const wpn=mkWeapon(weapon, team);
  wpn.position.set(0,-0.4,0.18);
  wpn.rotation.x=-0.2;
  rarm.piv.add(wpn);

  // blob shadow
  const sh=new THREE.Mesh(new THREE.CircleGeometry(0.45,10), new THREE.MeshBasicMaterial({color:'#000', transparent:true, opacity:0.28, depthWrite:false}));
  sh.rotation.x=-PI/2; sh.position.y=0.03; g.add(sh);

  g.userData = {torso, head:headG, larm:larm.piv, rarm:rarm.piv, lleg:lleg.piv, rleg:rleg.piv, wpn, sh, parts:{
    head:head, torso:torso, larm:larm.m, rarm:rarm.m, lleg:lleg.m, rleg:rleg.m, wpn
  }};
  return g;
}

function walkAnim(g, t, moving, swing){
  const u=g.userData;
  const sp = moving? t*10 : t*2;
  const a = moving? 0.7 : 0.08;
  u.lleg.rotation.x = Math.sin(sp)*a;
  u.rleg.rotation.x = Math.sin(sp+PI)*a;
  u.larm.rotation.x = Math.sin(sp+PI)*a*0.8;
  u.rarm.rotation.x = swing ? -1.4+Math.sin(t*20)*0.4 : Math.sin(sp)*a*0.8;
  u.torso.rotation.y = moving? Math.sin(sp)*0.08 : 0;
  u.head.rotation.y = moving? Math.sin(sp*0.5)*0.1 : 0;
}

const units = [];
const pickups = [];
const shots = [];
const ragdolls = [];
const puffs = [];
const confetti = [];
const floaters = [];
let bombFX = null;
let cloudFX = null;

const P = {
  x:-140, z:20, y:0, vy:0, face:PI/2, alive:true, hp:6, max:6,
  g:null, onGround:true, ifr:0, rag:false
};

function spawnPlayer(){
  if(P.g) scene.remove(P.g);
  P.g = mkPerson('hero', 'foam');
  scene.add(P.g);
  P.x=-140; P.z=20; P.face=PI/2; P.vy=0; P.alive=true; P.hp=6; P.rag=false; P.ifr=0;
  P.y = heightAt(P.x,P.z);
  placePerson(P);
}

function placePerson(e){
  const y = (e.y!=null)?e.y:heightAt(e.x,e.z);
  e.g.position.set(e.x, y, e.z);
  e.g.rotation.y = e.face;
  if(e.g.userData.sh){
    e.g.userData.sh.position.y = 0.03;
    e.g.userData.sh.visible = !!e.alive;
  }
}

function makeUnit(team, x, z, wpn){
  const weapons = ['foam','goo','sword'];
  if(!wpn) wpn = weapons[Math.floor(Math.random()*3)];
  const g=mkPerson(team, wpn);
  scene.add(g);
  const u={
    team, x, z, y:heightAt(x,z), face: team==='blue'?PI/2:-PI/2,
    hp:3, max:3, g, wpn, alive:true, cd:rnd(0,0.8),
    home: team==='blue'?BLUE_HOME:RED_HOME,
    wx:x, wz:z, wait:rnd(0,2), swingT:0, vel:0, name:team
  };
  placePerson(u);
  units.push(u);
  return u;
}

function teamCount(team){ return units.filter(u=>u.team===team).length; }
function livingCount(team){ return units.filter(u=>u.team===team && u.alive).length; }

function seedArmies(){
  for(const u of units) scene.remove(u.g);
  units.length=0;
  for(let i=0;i<START_TEAM;i++){
    const ba=rnd(-16,16), br=rnd(-16,16);
    makeUnit('blue', BLUE_HOME.x+ba, BLUE_HOME.z+br);
    const ra=rnd(-16,16), rr=rnd(-16,16);
    makeUnit('red', RED_HOME.x+ra, RED_HOME.z+rr);
  }
}

function spawnSoldier(team){
  if(teamCount(team)>=MAX_TEAM) return null;
  const home=team==='blue'?BLUE_HOME:RED_HOME;
  const x=home.x+rnd(-10,10), z=home.z+rnd(-10,10);
  const u=makeUnit(team,x,z);
  poof(x, heightAt(x,z)+1, z, team==='blue'?'#3a6cff':'#e03a3a');
  SFX.spawn();
  toast((team==='blue'?'🔵':'🔴')+' Soldier spawned! ('+teamCount(team)+'/'+MAX_TEAM+')');
  return u;
}

function fireShot(from, team, face, type, owner, pitch){
  const spd = type==='goo'?14:22;
  const col = type==='goo'?(team==='blue'?'#7dff5a':'#ff80c0'):(team==='blue'?'#d0e8ff':'#ffd0d0');
  const g = type==='goo'? mesh(SPH, col, 0.18,0.18,0.18, 0,0,0, scene)
                        : mesh(CYL, col, 0.07,0.32,0.07, 0,0,0, scene);
  if(type!=='goo') g.rotation.x=PI/2;
  pitch = pitch||0;
  const cy=Math.cos(pitch), sy=Math.sin(pitch);
  const dist= (S.fp?0.85:0.6);
  const y0= (S.fp? (from.y||0)+1.35 : (from.y||heightAt(from.x,from.z))+1.1);
  const s={
    x:from.x+Math.sin(face)*dist*cy, y:y0-sy*dist, z:from.z+Math.cos(face)*dist*cy,
    vx:Math.sin(face)*cy*spd, vz:Math.cos(face)*cy*spd, vy:-sy*spd,
    team, type, g, life:1.4, dmg: type==='goo'?1:1, owner
  };
  g.position.set(s.x,s.y,s.z);
  shots.push(s);
  SFX.shoot();
}

function updateShots(dt){
  for(let i=shots.length-1;i>=0;i--){
    const s=shots[i];
    s.life-=dt; s.x+=s.vx*dt; s.y+=s.vy*dt; s.z+=s.vz*dt;
    s.g.position.set(s.x,s.y,s.z);
    s.g.rotation.z += dt*8;
    const gy=heightAt(s.x,s.z);
    let hit=false;
    if(s.y<=gy+0.2 || s.life<=0 || Math.abs(s.x)>HALF || Math.abs(s.z)>HALF) hit='ground';
    if(!hit){
      if(s.team==='red' && P.alive && !P.rag && P.ifr<=0){
        if(Math.hypot(s.x-P.x,s.z-P.z)<0.7 && Math.abs(s.y-(P.y+1))<0.8) hit=P;
      }
      if(!hit){
        for(const u of units){
          if(!u.alive || u.team===s.team) continue;
          if(Math.hypot(s.x-u.x,s.z-u.z)<0.7 && Math.abs(s.y-(u.y+0.8))<0.8){ hit=u; break; }
        }
      }
    }
    if(hit){
      scene.remove(s.g); shots.splice(i,1);
      if(hit!=='ground'){
        hurt(hit, s.dmg, {x:s.vx, z:s.vz});
        poof(s.x,s.y,s.z, s.type==='goo'?(s.team==='blue'?'#7dff5a':'#ff80c0'):'#fff');
      }
    }
  }
}

function hurt(e, dmg, dir){
  if(!e.alive) return;
  e.hp -= dmg;
  SFX.hit();
  if(e===P){ P.ifr=0.6; flashTint('#ffb0b0',0.15); }
  if(e.hp<=0){
    e.hp=0; e.alive=false;
    const imp={x:(dir&&dir.x||0)*0.35+rnd(-3,3), y:rnd(6,11), z:(dir&&dir.z||0)*0.35+rnd(-3,3)};
    if(e===P) startPlayerRagdoll(imp, 'war');
    else {
      if(e.team==='red') S.scoreB++; else S.scoreR++;
      startRagdoll(e, imp);
    }
    updateScore();
  }
}

function startRagdoll(u, imp){
  if(u.g) u.g.visible=false;
  u.alive=false;
  if(ragdolls.length>=MAX_RAG){
    poof(u.x, (u.y||heightAt(u.x,u.z))+1, u.z);
    scheduleRespawn(u);
    return;
  }
  const parts=[];
  const defs=[
    ['head', SPH, 0.22],
    ['torso', BOX, 0.22],
    ['larm', BOX, 0.14],
    ['rarm', BOX, 0.14],
    ['lleg', BOX, 0.16],
    ['rleg', BOX, 0.16],
    ['wpn', BOX, 0.12]
  ];
  const bones=u.g.userData.parts;
  for(const [key,geo,half] of defs){
    const src=bones[key]; if(!src) continue;
    const m=new THREE.Mesh(src.geometry, src.material);
    src.getWorldPosition(_v); src.getWorldScale(_v2); src.getWorldQuaternion(_q);
    m.position.copy(_v); m.quaternion.copy(_q); m.scale.copy(_v2);
    scene.add(m);
    parts.push({
      m, half: Math.max(0.08, half*u.g.scale.x),
      vx:imp.x+rnd(-2.5,2.5), vy:imp.y+rnd(0,3), vz:imp.z+rnd(-2.5,2.5),
      ax:rnd(-10,10), ay:rnd(-10,10), az:rnd(-10,10)
    });
  }
  ragdolls.push({unit:u, parts, t:0, life:2.3+rnd(0,0.5), isPlayer:false, stay:false});
}

function startPlayerRagdoll(imp, why){
  P.alive=false; P.rag=true; P.g.visible=false;
  const parts=[];
  const bones=P.g.userData.parts;
  const defs=[['head',SPH,0.24],['torso',BOX,0.24],['larm',BOX,0.15],['rarm',BOX,0.15],['lleg',BOX,0.17],['rleg',BOX,0.17],['wpn',BOX,0.12]];
  for(const [key,geo,half] of defs){
    const src=bones[key]; if(!src) continue;
    const m=new THREE.Mesh(src.geometry, src.material);
    src.getWorldPosition(_v); src.getWorldScale(_v2); src.getWorldQuaternion(_q);
    m.position.copy(_v); m.quaternion.copy(_q); m.scale.copy(_v2);
    scene.add(m);
    parts.push({m, half, vx:imp.x+rnd(-2,2), vy:imp.y+rnd(0,2), vz:imp.z+rnd(-2,2), ax:rnd(-9,9), ay:rnd(-9,9), az:rnd(-9,9)});
  }
  ragdolls.push({unit:P, parts, t:0, life:2.2, isPlayer:true, stay: why==='nuke'});
}

function updateRagdolls(dt){
  for(let i=ragdolls.length-1;i>=0;i--){
    const r=ragdolls[i];
    r.t+=dt;
    for(const p of r.parts){
      p.vy -= 32*dt;
      p.m.position.x += p.vx*dt;
      p.m.position.y += p.vy*dt;
      p.m.position.z += p.vz*dt;
      p.m.rotation.x += p.ax*dt;
      p.m.rotation.y += p.ay*dt;
      p.m.rotation.z += p.az*dt;
      const gy=heightAt(p.m.position.x, p.m.position.z)+p.half;
      if(p.m.position.y<gy){
        p.m.position.y=gy;
        if(p.vy<0) p.vy*=-0.4;
        p.vx*=0.68; p.vz*=0.68;
        p.ax*=0.64; p.ay*=0.64; p.az*=0.64;
      }
    }
    if(r.t>=r.life){
      const mid=r.parts[0].m.position;
      poof(mid.x, mid.y+0.4, mid.z, '#fff');
      SFX.poof();
      floater(mid.x, mid.y+1.2, mid.z, 'POOF!', '#fff');
      for(const p of r.parts) scene.remove(p.m);
      ragdolls.splice(i,1);
      if(r.isPlayer){
        if(r.stay){
          P.x=mid.x; P.z=mid.z; P.y=heightAt(P.x,P.z);
        } else {
          P.x=BLUE_HOME.x+rnd(-6,6); P.z=BLUE_HOME.z+rnd(-6,6); P.y=heightAt(P.x,P.z);
          toast('Poof! Back to Blue Base');
        }
        P.alive=true; P.rag=false; P.hp=P.max; P.ifr=1.5; P.vy=0;
        P.g.visible=true; placePerson(P);
      } else {
        scheduleRespawn(r.unit);
      }
    }
  }
}

const pendingRespawn=[];
function scheduleRespawn(u, delay){
  pendingRespawn.push({u, t: delay==null?1.1:delay});
}
function updateRespawns(dt){
  for(let i=pendingRespawn.length-1;i>=0;i--){
    const p=pendingRespawn[i];
    p.t-=dt;
    if(p.t<=0){
      const u=p.u;
      u.x=u.home.x+rnd(-12,12);
      u.z=u.home.z+rnd(-12,12);
      u.y=heightAt(u.x,u.z);
      u.hp=u.max; u.alive=true; u.cd=0.4; u.face=u.team==='blue'?PI/2:-PI/2;
      u.g.visible=true;
      placePerson(u);
      poof(u.x,u.y+1,u.z, u.team==='blue'?'#3a6cff':'#e03a3a');
      pendingRespawn.splice(i,1);
    }
  }
}

function updateUnits(dt){
  for(const u of units){
    if(!u.alive) continue;
    u.cd=Math.max(0,u.cd-dt);
    if(u.swingT>0) u.swingT=Math.max(0,u.swingT-dt);
    let mx=0, mz=0, moving=false;
    if(!S.war){
      u.wait-=dt;
      if(u.wait<=0){
        if(Math.random()<0.4){ u.wait=rnd(0.8,2.2); u.wx=u.x; u.wz=u.z; }
        else {
          const a=rnd(0,6.28), r=rnd(4,28);
          u.wx=u.home.x+Math.cos(a)*r;
          u.wz=u.home.z+Math.sin(a)*r;
          u.wait=rnd(1.5,3.5);
        }
      }
      mx=u.wx-u.x; mz=u.wz-u.z;
    } else {
      let best=null, bd=1e9;
      if(u.team==='red' && P.alive && !P.rag){
        const d=Math.hypot(P.x-u.x,P.z-u.z);
        if(d<bd){bd=d;best=P;}
      }
      for(const o of units){
        if(!o.alive||o.team===u.team) continue;
        const d=Math.hypot(o.x-u.x,o.z-u.z);
        if(d<bd){bd=d;best=o;}
      }
      if(best){
        mx=best.x-u.x; mz=best.z-u.z;
        const dist=bd;
        u.face=Math.atan2(mx,mz);
        if(u.wpn==='sword' && dist<2.3){
          mx=0; mz=0;
          if(u.cd<=0){
            u.cd=0.8; u.swingT=0.25; SFX.swing();
            hurt(best, 2, {x:Math.sin(u.face)*8, z:Math.cos(u.face)*8});
          }
        } else if(u.wpn!=='sword' && dist<20){
          if(dist<12){ mx=0; mz=0; } // stand and shoot
          if(u.cd<=0 && dist<20){
            u.cd = u.wpn==='goo'?1.3:1.0;
            fireShot(u, u.team, u.face, u.wpn, u);
          }
        }
      } else {
        const eh=u.team==='blue'?RED_HOME:BLUE_HOME;
        mx=eh.x-u.x; mz=eh.z-u.z;
      }
    }
    const mag=Math.hypot(mx,mz);
    if(mag>0.35){
      const spd=S.war?18:3.6;
      const vx=mx/mag*spd, vz=mz/mag*spd;
      u.face=Math.atan2(vx,vz);
      let nx=u.x+vx*dt, nz=u.z+vz*dt;
      const rs=resolveSolid(nx,nz,0.4);
      u.x=rs.x; u.z=rs.z;
      moving=true;
    }
    u.y=heightAt(u.x,u.z);
    if(u.y<-1.5) u.y=-1.5;
    placePerson(u);
    walkAnim(u.g, S.t+u.cd, moving, u.swingT>0);
  }
}

function poof(x,y,z, col){
  const c = col||'#ffffff';
  for(let i=0;i<10;i++){
    const m=mesh(SPH, c, 0.25,0.25,0.25, x,y,z, scene);
    m.material = new THREE.MeshLambertMaterial({color:c, transparent:true, opacity:0.9});
    puffs.push({m, x,y,z, vx:rnd(-3,3), vy:rnd(1,5), vz:rnd(-3,3), t:0, life:0.55+rnd(0,0.25)});
  }
}
function updatePuffs(dt){
  for(let i=puffs.length-1;i>=0;i--){
    const p=puffs[i];
    p.t+=dt; const k=p.t/p.life;
    p.m.position.set(p.x+p.vx*p.t, p.y+p.vy*p.t, p.z+p.vz*p.t);
    const s=0.3+k*1.4;
    p.m.scale.setScalar(s);
    p.m.material.opacity=Math.max(0,0.9*(1-k));
    if(p.t>=p.life){ scene.remove(p.m); puffs.splice(i,1); }
  }
}

function floater(x,y,z, text, col){
  // simple rising sprite via CSS? skip 3D text - use toast mostly.
  // Keep a tiny 3D billboard canvas texture
  const cv=document.createElement('canvas'); cv.width=128; cv.height=48;
  const g=cv.getContext('2d');
  g.font='bold 28px Trebuchet MS,sans-serif'; g.textAlign='center'; g.textBaseline='middle';
  g.fillStyle=col||'#fff'; g.strokeStyle='#000'; g.lineWidth=5;
  g.strokeText(text,64,24); g.fillText(text,64,24);
  const tex=new THREE.CanvasTexture(cv);
  const m=new THREE.Sprite(new THREE.SpriteMaterial({map:tex, transparent:true, depthTest:false}));
  m.scale.set(2.2,0.8,1); m.position.set(x,y,z);
  scene.add(m);
  floaters.push({m, t:0, life:1.1, y});
}
function updateFloaters(dt){
  for(let i=floaters.length-1;i>=0;i--){
    const f=floaters[i]; f.t+=dt;
    f.m.position.y=f.y+f.t*1.6;
    f.m.material.opacity=Math.max(0,1-f.t/f.life);
    if(f.t>=f.life){ scene.remove(f.m); f.m.material.map.dispose(); floaters.splice(i,1); }
  }
}

function scatterItems(){
  for(const p of pickups) if(p.g) scene.remove(p.g);
  pickups.length=0;
  const plan = [
    ['coin', 28, null],
    ['gem', 10, 'mountains'],
    ['apple', 14, 'forest'],
    ['apple', 8, 'fields'],
    ['key', 6, 'town'],
    ['star', 6, null],
    ['flower', 12, 'fields'],
    ['shell', 10, 'lake'],
    ['crystal', 8, 'mountains'],
    ['gem', 6, 'desert'],
    ['coin', 8, 'town'],
    ['coin', 6, 'desert']
  ];
  for(const [type,n,zn] of plan){
    let g=0, tries=0;
    while(g<n && tries++<2000){
      const x=rnd(-HALF+20,HALF-20), z=rnd(-HALF+20,HALF-20);
      if(zn && zoneAt(x,z)!==zn) continue;
      if(Math.hypot(x+220,z-20)<40 || Math.hypot(x-220,z-20)<40) continue;
      const y=heightAt(x,z);
      if(y<-2 || y>28) continue;
      // keep a few items near spawn so tests and first-minute play work
      addPickup(type,x,z);
      g++;
    }
  }
  // guaranteed near player spawn
  const near=[['coin',-132,24],['coin',-136,16],['apple',-128,18],['flower',-145,28],['star',-150,12],['gem',-125,30]];
  for(const [t,x,z] of near) addPickup(t,x,z);
}

function addPickup(type,x,z){
  const y=Math.max(heightAt(x,z), -0.8);
  const col = {coin:'#ffd21a',gem:'#5ad0ff',apple:'#ff4f5e',key:'#ffb020',star:'#ffe56a',flower:'#ff80c0',shell:'#ffe0c0',crystal:'#c9a0ff'}[type]||'#fff';
  const g=new THREE.Group();
  if(type==='coin'){ mesh(CYL,col,0.38,0.08,0.38,0,0,0,g).rotation.x=PI/2; }
  else if(type==='apple'){ mesh(SPH,col,0.28,0.3,0.28,0,0,0,g); mesh(BOX,'#3a8a2a',0.08,0.16,0.08,0,0.28,0,g); }
  else if(type==='key'){ mesh(CYL,col,0.12,0.08,0.12,0,0,0.1,g); mesh(BOX,col,0.1,0.08,0.36,0,0,-0.12,g); }
  else if(type==='star'){ mesh(CONE,col,0.3,0.5,0.3,0,0,0,g); mesh(CONE,col,0.3,0.5,0.3,0,0,0,g).rotation.x=PI; }
  else if(type==='flower'){ mesh(SPH,col,0.22,0.16,0.22,0,0.05,0,g); mesh(CYL,'#5ad04a',0.04,0.28,0.04,0,-0.12,0,g); }
  else if(type==='shell'){ mesh(SPH,col,0.28,0.14,0.22,0,0,0,g); }
  else { mesh(CONE,col,0.26,0.5,0.26,0,0,0,g); } // gem / crystal
  g.position.set(x, y+0.55, z);
  scene.add(g);
  pickups.push({type,x,z,y:y+0.55,g,bob:rnd(0,6), taken:false});
}

function updatePickups(dt){
  for(const p of pickups){
    if(p.taken||!p.g) continue;
    p.bob+=dt;
    p.g.position.y = p.y+Math.sin(p.bob*3)*0.15;
    p.g.rotation.y += dt*1.8;
  }
}

function grabNear(radius){
  let n=0;
  for(const p of pickups){
    if(p.taken) continue;
    if(Math.hypot(P.x-p.x, P.z-p.z)<radius){
      takeItem(p); n++;
    }
  }
  return n;
}

function takeItem(p){
  p.taken=true;
  if(p.g){ scene.remove(p.g); p.g=null; }
  inventory[p.type]=(inventory[p.type]||0)+1;
  if(!S.sel) S.sel=p.type;
  SFX.coin();
  floater(p.x, p.y+0.8, p.z, '+ '+ITEMS[p.type].icon, '#fff');
  toast(ITEMS[p.type].icon+' '+ITEMS[p.type].name+'!');
  renderInv();
}

// ----- Party nuke VFX -----
const NUKE_COLORS=['#ff4f5e','#ff9d1f','#ffd21a','#7dff5a','#5ad0ff','#c9a0ff','#ff80c0','#fff'];

function startBomb(x,z, radius, teams){
  const y0=heightAt(x,z);
  const bomb=new THREE.Group();
  mesh(SPH,'#3a3a48',0.7,0.85,0.7, 0,0,0, bomb);
  mesh(BOX,'#ffd21a',0.2,0.3,0.2, 0,0.9,0, bomb);
  mesh(SPH,'#ff4f5e',0.15,0.15,0.15, 0.15,1.05,0, bomb); // smile-ish fuse blob
  mesh(SPH,'#fff',0.12,0.12,0.08, -0.22,0.15,0.55, bomb);
  mesh(SPH,'#fff',0.12,0.12,0.08,  0.22,0.15,0.55, bomb);
  mesh(BOX,'#1a1a1a',0.3,0.08,0.06, 0,-0.1,0.62, bomb);
  bomb.position.set(x, y0+55, z);
  scene.add(bomb);
  bombFX={g:bomb, x, z, y:y0+55, gy:y0+0.8, t:0, radius, teams, done:false};
  SFX.whistle();
  banner('💣 PARTY BOMB!');
}

function updateBomb(dt){
  if(!bombFX) return;
  const b=bombFX;
  b.t+=dt;
  b.y -= (40+b.t*80)*dt;
  b.g.position.set(b.x,b.y,b.z);
  b.g.rotation.x += dt*2; b.g.rotation.z += dt*1.4;
  if(b.y<=b.gy && !b.done){
    b.done=true;
    scene.remove(b.g);
    bombFX=null;
    detonate(b.x,b.z,b.radius,b.teams);
  }
}

function detonate(x,z,radius,teams){
  SFX.boom();
  S.shake=0.9;
  flashTint('#fff',0.55);
  flattenPropsNear(x,z,radius*0.85);
  // mushroom cloud (high cap, thin stem, see-through so the camera is not swallowed)
  const cloud=new THREE.Group();
  const parts=[];
  function puffMat(col,op){ return new THREE.MeshLambertMaterial({color:col, transparent:true, opacity:op, depthWrite:false}); }
  const stem=new THREE.Mesh(CYL, puffMat('#ffb0e0',0.45));
  stem.position.set(0,8,0);
  cloud.add(stem);
  parts.push({m:stem, sx:1.8, sy:16, sz:1.8, delay:0});
  const cap=new THREE.Mesh(SPH, puffMat('#ffd21a',0.62));
  cap.position.set(0,18,0);
  cloud.add(cap);
  parts.push({m:cap, sx:11, sy:6, sz:11, delay:0.06});
  for(let i=0;i<12;i++){
    const ang=i/12*Math.PI*2, col=NUKE_COLORS[i%NUKE_COLORS.length];
    const m=new THREE.Mesh(SPH, puffMat(col,0.62));
    m.position.set(Math.cos(ang)*6.5, 18+((i%3)-1)*1.8, Math.sin(ang)*6.5);
    cloud.add(m);
    parts.push({m, sx:4.2, sy:3.2, sz:4.2, delay:0.08+i*0.02});
  }
  const y=heightAt(x,z);
  cloud.position.set(x,y,z);
  scene.add(cloud);
  cloudFX={g:cloud, parts, t:0, life:3.2};
  // confetti burst
  for(let i=0;i<90;i++){
    const col=NUKE_COLORS[i%NUKE_COLORS.length];
    const m=mesh(BOX,col, 0.18,0.12,0.05, x,y+2,z, scene);
    confetti.push({
      m, x, y:y+2, z,
      vx:rnd(-18,18), vy:rnd(8,26), vz:rnd(-18,18),
      ax:rnd(-8,8), ay:rnd(-8,8), az:rnd(-8,8),
      t:0, life:rnd(1.6,2.8)
    });
  }
  // launch units
  const want = !teams || teams==='all' ? null : teams;
  const launch=(e,isP)=>{
    if(!e.alive && !isP) return;
    const d=Math.hypot(e.x-x, e.z-z);
    if(d>radius) return;
    const k=1-d/radius;
    const ang=Math.atan2(e.x-x, e.z-z);
    const imp={x:Math.sin(ang)*18*k+rnd(-3,3), y:10+16*k, z:Math.cos(ang)*18*k+rnd(-3,3)};
    if(isP){ if(P.alive&&!P.rag) startPlayerRagdoll(imp,'nuke'); }
    else {
      if(want && e.team!==want) return;
      e.alive=false; e.hp=0;
      startRagdoll(e, imp);
    }
  };
  if(want!=='red') launch(P,true);
  for(const u of units) launch(u,false);
  banner('🌈 BOOM!');
}

function updateCloud(dt){
  if(!cloudFX) return;
  cloudFX.t+=dt;
  const t=cloudFX.t;
  for(const p of cloudFX.parts){
    const k=clamp((t-p.delay)/0.45,0,1);
    const ease=1-Math.pow(1-k,2);
    p.m.scale.set(p.sx*ease, p.sy*ease, p.sz*ease);
    if(p.m.material) p.m.material.opacity = (t>cloudFX.life-1) ? Math.max(0, (cloudFX.life-t)) * 0.85 : 0.85;
  }
  cloudFX.g.position.y = heightAt(cloudFX.g.position.x, cloudFX.g.position.z) + t*1.4;
  if(t>=cloudFX.life){
    scene.remove(cloudFX.g);
    cloudFX=null;
  }
}
function updateConfetti(dt){
  for(let i=confetti.length-1;i>=0;i--){
    const c=confetti[i];
    c.t+=dt; c.vy-=22*dt;
    c.m.position.x+=c.vx*dt; c.m.position.y+=c.vy*dt; c.m.position.z+=c.vz*dt;
    c.m.rotation.x+=c.ax*dt; c.m.rotation.y+=c.ay*dt; c.m.rotation.z+=c.az*dt;
    const gy=heightAt(c.m.position.x,c.m.position.z)+0.05;
    if(c.m.position.y<gy){ c.m.position.y=gy; c.vy*=-0.25; c.vx*=0.6; c.vz*=0.6; }
    if(c.t>=c.life){ scene.remove(c.m); confetti.splice(i,1); }
  }
}

function flashTint(col, amt){
  const el=$('flash');
  el.style.background=col||'#fff';
  el.style.opacity=String(amt==null?0.8:amt);
}
function fadeFlash(dt){
  const el=$('flash');
  const o=parseFloat(el.style.opacity||'0');
  if(o>0) el.style.opacity=String(Math.max(0,o-dt*1.6));
}

let toastT=0;
function toast(msg){
  const el=$('toast'); el.textContent=msg; el.classList.add('show'); toastT=1.6;
}
function banner(msg){
  const el=$('banner'); el.textContent=msg; el.classList.add('show'); S.bannerT=1.4;
}
