function terrainColor(x,z,y,nx,ny,nz){
  const zn = zoneAt(x,z);
  const slope = 1-Math.abs(ny);
  let c;
  if(zn==='lake'){
    if(y < -0.2) c=[0.35,0.62,0.28]; // reeds / wet
    else c=[0.82,0.74,0.48]; // sand
  } else if(zn==='desert'){
    c=[0.86,0.74,0.42];
    if(vnoise(x,z,0.06)>0.7) c=[0.78,0.62,0.32];
  } else if(zn==='mountains'){
    if(y>28) c=[0.93,0.95,0.97];
    else if(slope>0.4 || y>14) c=[0.66,0.67,0.70];
    else c=[0.42,0.58,0.36];
  } else if(zn==='town'){
    c=[0.62,0.58,0.5];
    if(vnoise(x*2,z*2,0.2)>0.55) c=[0.7,0.66,0.56];
  } else if(zn==='forest'){
    c=[0.28,0.52,0.22];
  } else {
    c=[0.48,0.72,0.32];
    if(vnoise(x,z,0.05)>0.65) c=[0.62,0.76,0.34];
  }
  // dirt path between bases
  const onPath = Math.abs(z-20)<7 && x>-210 && x<210;
  if(onPath && y>-0.5) c=[0.62,0.5,0.3];
  // slope darken
  const sh = 0.72 + 0.28*Math.max(0, ny);
  c[0]*=sh; c[1]*=sh; c[2]*=sh;
  return c;
}

function buildTerrain(){
  const SEG=96, size=HALF*2;
  const geo = new THREE.PlaneGeometry(size, size, SEG, SEG);
  geo.rotateX(-PI/2);
  const pos = geo.attributes.position;
  const col = new Float32Array(pos.count*3);
  const nrm = geo.attributes.normal;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i), z=pos.getZ(i);
    const y=heightAt(x,z);
    pos.setY(i, y);
  }
  geo.computeVertexNormals();
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i);
    const c=terrainColor(x,z,y, nrm.getX(i), nrm.getY(i), nrm.getZ(i));
    col[i*3]=c[0]; col[i*3+1]=c[1]; col[i*3+2]=c[2];
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col,3));
  const mat = new THREE.MeshLambertMaterial({vertexColors:true});
  const meshT = new THREE.Mesh(geo, mat);
  scene.add(meshT);

  // water
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(165, 24),
    new THREE.MeshLambertMaterial({color:'#3aaaee', transparent:true, opacity:0.78})
  );
  water.rotation.x = -PI/2;
  water.position.set(10, -1.15, -300);
  scene.add(water);
  S._water = water;
}

function placeInstance(im, i, x,y,z, sx,sy,sz, rotY){
  dummy.position.set(x,y,z);
  dummy.rotation.set(0, rotY||0, 0);
  dummy.scale.set(sx,sy,sz);
  dummy.updateMatrix();
  im.setMatrixAt(i, dummy.matrix);
}

function buildNature(){
  // trees: trunks + crowns (round and pine)
  const N_ROUND=160, N_PINE=140, N_CACT=70, N_ROCK=110, N_GRASS=420, N_REED=50, N_FLOW=80;
  const trunkGeo = new THREE.CylinderGeometry(0.22,0.32,1,6);
  const crownGeo = new THREE.SphereGeometry(1,7,6);
  const pineGeo = new THREE.ConeGeometry(1,1,7);
  const cactusGeo = new THREE.CylinderGeometry(0.28,0.32,1,7);
  const rockGeo = new THREE.DodecahedronGeometry(1,0);
  const grassGeo = new THREE.ConeGeometry(0.18,0.7,4);
  const reedGeo = new THREE.CylinderGeometry(0.05,0.08,1,4);

  const trunkM = new THREE.MeshLambertMaterial({color:'#6a4424'});
  const leafM = new THREE.MeshLambertMaterial({color:'#3d9a3a'});
  const leafM2 = new THREE.MeshLambertMaterial({color:'#2e7a2c'});
  const pineM = new THREE.MeshLambertMaterial({color:'#2b6b38'});
  const cactM = new THREE.MeshLambertMaterial({color:'#3a9a4a'});
  const rockM = new THREE.MeshLambertMaterial({color:'#8a8680'});
  const grassM = new THREE.MeshLambertMaterial({color:'#5ab03a'});
  const reedM = new THREE.MeshLambertMaterial({color:'#6a9a3a'});

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkM, N_ROUND+N_PINE);
  const crowns = new THREE.InstancedMesh(crownGeo, leafM, N_ROUND);
  const pines = new THREE.InstancedMesh(pineGeo, pineM, N_PINE);
  const cacti = new THREE.InstancedMesh(cactusGeo, cactM, N_CACT);
  const rocks = new THREE.InstancedMesh(rockGeo, rockM, N_ROCK);
  const grasses = new THREE.InstancedMesh(grassGeo, grassM, N_GRASS);
  const reeds = new THREE.InstancedMesh(reedGeo, reedM, N_REED);
  const flowers = new THREE.InstancedMesh(crownGeo, new THREE.MeshLambertMaterial({color:'#ff80c0'}), N_FLOW);

  let it=0, ic=0, ip=0, ica=0, ir=0, ig=0, ire=0, iff=0;
  function okTree(x,z){
    if(Math.abs(x)>HALF-8 || Math.abs(z)>HALF-8) return false;
    if(Math.hypot(x+220,z-20)<60 || Math.hypot(x-220,z-20)<60) return false;
    if(Math.hypot(x-260,z+160)<70) return false;
    if(Math.abs(z-20)<10 && x>-210 && x<210) return false;
    const y=heightAt(x,z);
    if(y<-0.4) return false;
    return y;
  }
  // round trees mostly fields + town edges + some forest
  let guard=0;
  while(ic<N_ROUND && guard++<8000){
    const x=rnd(-HALF+20,HALF-20), z=rnd(-HALF+20,HALF-20);
    const zn=zoneAt(x,z);
    if(zn==='desert'||zn==='lake'||zn==='mountains') continue;
    if(zn==='fields' && Math.random()>0.35) continue;
    const y=okTree(x,z); if(y===false) continue;
    const sc=rnd(1.1,1.9);
    placeInstance(trunks,it++, x,y+sc*0.7,z, sc,sc*1.4,sc, rnd(0,6));
    placeInstance(crowns,ic++, x,y+sc*1.7,z, sc*1.5,sc*1.3,sc*1.5, rnd(0,6));
  }
  guard=0;
  while(ip<N_PINE && guard++<8000){
    const x=rnd(40,400), z=rnd(20,420);
    const zn=zoneAt(x,z);
    if(zn!=='forest' && zn!=='mountains' && Math.random()>0.15) continue;
    const y=okTree(x,z); if(y===false) continue;
    const sc=rnd(1.3,2.3);
    placeInstance(trunks,it++, x,y+sc*0.6,z, sc*0.7,sc*1.2,sc*0.7, rnd(0,6));
    placeInstance(pines,ip++, x,y+sc*1.8,z, sc*1.4,sc*2.2,sc*1.4, rnd(0,6));
  }
  trunks.count=it; crowns.count=ic; pines.count=ip;
  trunks.instanceMatrix.needsUpdate=true;
  crowns.instanceMatrix.needsUpdate=true;
  pines.instanceMatrix.needsUpdate=true;
  scene.add(trunks,crowns,pines);
  S._trees = {trunks,crowns,pines,cacti,rocks};

  guard=0;
  while(ica<N_CACT && guard++<5000){
    const x=rnd(-440,-250), z=rnd(-200,160);
    if(zoneAt(x,z)!=='desert') continue;
    const y=heightAt(x,z); if(y<0) continue;
    const sc=rnd(0.9,1.8);
    placeInstance(cacti,ica++, x,y+sc*0.7,z, sc,sc*1.4,sc, rnd(0,6));
  }
  cacti.count=ica; cacti.instanceMatrix.needsUpdate=true; scene.add(cacti);

  guard=0;
  while(ir<N_ROCK && guard++<6000){
    const x=rnd(-HALF+10,HALF-10), z=rnd(-HALF+10,HALF-10);
    const zn=zoneAt(x,z);
    if(zn==='lake'||zn==='town') continue;
    if(zn!=='mountains' && zn!=='desert' && Math.random()>0.25) continue;
    if(Math.hypot(x+220,z-20)<55 || Math.hypot(x-220,z-20)<55) continue;
    const y=heightAt(x,z); if(y<-0.2) continue;
    const sc=rnd(0.5,1.8);
    placeInstance(rocks,ir++, x,y+sc*0.35,z, sc,sc*0.7,sc*0.9, rnd(0,6));
  }
  rocks.count=ir; rocks.instanceMatrix.needsUpdate=true; scene.add(rocks);

  guard=0;
  while(ig<N_GRASS && guard++<9000){
    const x=rnd(-HALF+10,HALF-10), z=rnd(-HALF+10,HALF-10);
    const zn=zoneAt(x,z);
    if(zn==='desert'||zn==='lake'||zn==='town') continue;
    const y=heightAt(x,z); if(y<0.1||y>16) continue;
    placeInstance(grasses,ig++, x,y+0.3,z, rnd(.8,1.5),rnd(.7,1.4),rnd(.8,1.5), rnd(0,6));
  }
  grasses.count=ig; grasses.instanceMatrix.needsUpdate=true; scene.add(grasses);

  guard=0;
  while(ire<N_REED && guard++<3000){
    const ang=rnd(0,6.28), rad=rnd(130,165);
    const x=10+Math.cos(ang)*rad, z=-300+Math.sin(ang)*rad;
    const y=heightAt(x,z);
    placeInstance(reeds,ire++, x,y+0.7,z, 1,rnd(1.2,2.2),1, rnd(0,6));
  }
  reeds.count=ire; reeds.instanceMatrix.needsUpdate=true; scene.add(reeds);

  guard=0;
  while(iff<N_FLOW && guard++<4000){
    const x=rnd(-200,200), z=rnd(-180,180);
    if(zoneAt(x,z)!=='fields') continue;
    if(Math.abs(z-20)<12) continue;
    const y=heightAt(x,z); if(y<0.2) continue;
    placeInstance(flowers,iff++, x,y+0.35,z, .28,.22,.28, 0);
  }
  flowers.count=iff; flowers.instanceMatrix.needsUpdate=true; scene.add(flowers);

  // store instanced meshes for nuke wobble (rotate whole groups slightly)
  S._nature = [trunks,crowns,pines,cacti,rocks,grasses,flowers];
  S._wobT = 0;
}

function house(x,z, wall, roof, w,d,h){
  const g=new THREE.Group();
  const y=heightAt(x,z);
  mesh(BOX, wall, w,h,d, 0,h/2,0, g);
  mesh(BOX, roof, w*1.18,0.4,d*1.18, 0,h+0.15,0, g);
  mesh(CONE, roof, Math.max(w,d)*0.72,2.4,Math.max(w,d)*0.72, 0,h+1.5,0, g);
  mesh(BOX, '#8a4a3a', 0.5,1.4,0.5, w*0.25,h+1.5,d*0.15, g);
  mesh(BOX, '#6a3e22', 0.7,1.3,0.12, 0,0.7,d/2+0.05, g);
  mesh(BOX, '#cfeeff', 0.7,0.7,0.1, w*0.28,h*0.55,d/2+0.05, g);
  g.position.set(x,y,z);
  g.rotation.y = Math.round(rnd(0,4))*PI/2;
  scene.add(g);
  addProp(g,x,z,'house');
  solids.push({x,z,r:Math.max(w,d)*0.65, y, h:h+1.5});
  return g;
}

const solids = []; // simple collision cylinders {x,z,r}

function buildTown(){
  const buildings=[
    [230,-130,'#f2e6c8','#c43a2a',7,6,5],
    [255,-125,'#e8d8a8','#5a6a8a',6,7,4.5],
    [280,-145,'#f6efe0','#d45a2a',8,6,5.5],
    [245,-175,'#e8c8a0','#3a6a3a',6,6,4.5],
    [290,-175,'#f0e0c0','#8a3a6a',7,6,5],
    [310,-145,'#efe4c4','#c43a2a',6,8,5],
    [225,-160,'#f4ecd4','#5a5a62',5,5,4],
    [270,-200,'#e8dcc0','#2a6a8a',9,7,6]
  ];
  for(const b of buildings) house(b[0],b[1],b[2],b[3],b[4],b[5],b[6]);
  // well
  const well=new THREE.Group();
  const wx=265, wz=-155, wy=heightAt(wx,wz);
  mesh(CYL,'#8a8680',1.2,0.8,1.2, 0,0.4,0, well);
  mesh(CYL,'#3a6aaa',0.8,0.2,0.8, 0,0.7,0, well);
  mesh(BOX,'#6a4424',0.12,2.2,0.12, -1.1,1.3,0, well);
  mesh(BOX,'#6a4424',0.12,2.2,0.12, 1.1,1.3,0, well);
  mesh(BOX,'#6a4424',2.6,0.15,0.15, 0,2.4,0, well);
  well.position.set(wx,wy,wz);
  scene.add(well);
  addProp(well,wx,wz,'well');
  // plaza posts
  for(let i=0;i<6;i++){
    const a=i/6*PI*2, x=260+Math.cos(a)*18, z=-160+Math.sin(a)*18;
    const p=mesh(CYL,'#d8c070',0.18,1.6,0.18, x,heightAt(x,z)+0.8,z, scene);
    addProp(p,x,z,'post');
  }
  // dock at lake
  const dock=new THREE.Group();
  const dx=10, dz=-175;
  mesh(BOX,'#8a6238',10,0.25,3.5, 0,0.2,0, dock);
  mesh(BOX,'#8a6238',1.2,1.4,0.3, -4.5,-0.4,1.6, dock);
  mesh(BOX,'#8a6238',1.2,1.4,0.3, 4.5,-0.4,1.6, dock);
  mesh(BOX,'#8a6238',1.2,1.4,0.3, -4.5,-0.4,-1.6, dock);
  dock.position.set(dx, heightAt(dx,dz)+0.1, dz);
  scene.add(dock);
  addProp(dock,dx,dz,'dock');
}

function flagMesh(col){
  const g=new THREE.Group();
  mesh(CYL,'#c0c0c0',0.08,7,0.08, 0,3.5,0, g);
  const fl=mesh(BOX, col, 2.2,1.3,0.08, 1.15,6.1,0, g);
  g.userData.flag=fl;
  return g;
}

function buildBase(team){
  const home = team==='blue'?BLUE_HOME:RED_HOME;
  const col = team==='blue'?'#3a6cff':'#e03a3a';
  const colD = team==='blue'?'#1e3a9a':'#8a1818';
  const wall = team==='blue'?'#c8c4b8':'#b8b0a4';
  const g=new THREE.Group();
  const W=32, gate=8;
  // parade ground
  const pad=mesh(BOX, team==='blue'?'#6a8ab8':'#b88a6a', 58,0.12,58, 0,0.08,0, g);
  // palisade
  const posts=[];
  function wallSeg(x1,z1,x2,z2){
    const d=Math.hypot(x2-x1,z2-z1), n=Math.ceil(d/1.4);
    for(let i=0;i<=n;i++){
      const t=i/n, x=lerp(x1,x2,t), z=lerp(z1,z2,t);
      // skip gate on east (blue) or west (red) side center
      mesh(BOX, '#7a5a32', 0.7,4.2,0.7, x,2.1,z, g);
    }
  }
  // walls with a gate facing inward battlefield
  // square from -29 to 29
  const s=29;
  wallSeg(-s,-s, s,-s);
  wallSeg(-s, s, s, s);
  if(team==='blue'){
    wallSeg(-s,-s, -s,s);
    wallSeg(s,-s, s,-gate);
    wallSeg(s,gate, s,s);
  } else {
    wallSeg(s,-s, s,s);
    wallSeg(-s,-s, -s,-gate);
    wallSeg(-s,gate, -s,s);
  }
  // barracks
  mesh(BOX, wall, 14,5,8, -10,2.6,12, g);
  mesh(BOX, colD, 15,0.8,9, -10,5.3,12, g);
  mesh(BOX, '#6a3e22', 1.2,2.4,0.15, -10,1.3,16.1, g);
  // second barracks
  mesh(BOX, wall, 10,4.5,7, 12,2.3,12, g);
  mesh(BOX, colD, 11,0.7,8, 12,4.8,12, g);
  // watchtower
  const tx = team==='blue'?18:-18, tz=-18;
  mesh(BOX, wall, 4,9,4, tx,4.5,tz, g);
  mesh(BOX, col, 5.2,0.6,5.2, tx,9.2,tz, g);
  mesh(BOX, '#cfeeff', 1.2,1.2,0.15, tx,7.2,tz+(team==='blue'?2.1:-2.1), g);
  // crates
  mesh(BOX, '#c4a05a', 1.6,1.6,1.6, 8,0.9,-6, g);
  mesh(BOX, '#b89048', 1.4,1.4,1.4, 9.5,0.8,-5, g);
  mesh(BOX, '#c4a05a', 1.5,1.2,1.5, -8,0.7,-8, g);
  // flag
  const fl=flagMesh(col);
  fl.position.set(0,0,-16);
  g.add(fl);
  g.userData.flag = fl.userData.flag;
  // spawn pad
  const disc=mesh(CYL, col, 5.5,0.2,5.5, 0,0.22,0, g);
  const ring=mesh(CYL, '#ffd21a', 6.2,0.08,6.2, 0,0.3,0, g);
  // sign
  mesh(BOX, col, 6,1.6,0.2, 0,3.2, team==='blue'?s-1:-(s-1), g);
  g.position.set(home.x, heightAt(home.x,home.z), home.z);
  scene.add(g);
  addProp(g, home.x, home.z, 'base');
  // collision for walls (approximate as 4 sides, leave gate open)
  const cx=home.x, cz=home.z;
  // block corners / walls as several solids
  const wallSolids = [
    {x:cx, z:cz-s, r:s*0.9}, // will be too big - use segments instead
  ];
  // better: add a list of boxes. Use many small cylinders along walls except gate
  function addWallSolids(x1,z1,x2,z2){
    const d=Math.hypot(x2-x1,z2-z1), n=Math.ceil(d/4);
    for(let i=0;i<=n;i++){
      const t=i/n;
      solids.push({x:cx+lerp(x1,x2,t), z:cz+lerp(z1,z2,t), r:1.2});
    }
  }
  addWallSolids(-s,-s,s,-s);
  addWallSolids(-s,s,s,s);
  if(team==='blue'){
    addWallSolids(-s,-s,-s,s);
    addWallSolids(s,-s,s,-gate);
    addWallSolids(s,gate,s,s);
  } else {
    addWallSolids(s,-s,s,s);
    addWallSolids(-s,-s,-s,-gate);
    addWallSolids(-s,gate,-s,s);
  }
  // buildings
  solids.push({x:cx-10,z:cz+12,r:8});
  solids.push({x:cx+12,z:cz+12,r:6});
  solids.push({x:cx+tx,z:cz+tz,r:3});
  return {team, x:home.x, z:home.z, g, disc, flag:g.userData.flag};
}

function buildCover(){
  // hay bales and crates between bases
  for(let i=0;i<10;i++){
    const x=rnd(-160,160), z=rnd(-40,80);
    if(Math.abs(x)<20) continue;
    const y=heightAt(x,z);
    const g=new THREE.Group();
    if(Math.random()<0.5){
      const b=mesh(CYL,'#d4c05a',1.4,2.8,1.4, 0,0.9,0, g);
      b.rotation.z=PI/2; b.position.y=0.9;
      mesh(CYL,'#c8b44e',1.4,2.8,1.4, 0,2.4,0, g).rotation.z=PI/2;
    } else {
      mesh(BOX,'#c4a05a',2.2,1.8,2.2, 0,0.9,0, g);
      mesh(BOX,'#b89048',1.6,1.4,1.6, 0.4,2.2,0.2, g);
    }
    g.position.set(x,y,z);
    g.rotation.y=rnd(0,6);
    scene.add(g);
    addProp(g,x,z,'cover');
    solids.push({x,z,r:1.6});
  }
}

const bases = {blue:null, red:null};
function buildWorld(){
  buildTerrain();
  buildNature();
  buildTown();
  bases.blue = buildBase('blue');
  bases.red = buildBase('red');
  buildCover();
  // landmark peaks (visible from the foothills) + extra range
  const peaks=[[0,305,72,'#eef2f6'],[-80,298,58,'#d8dde2'],[90,318,62,'#e8eef2'],[-160,340,50,'#9aa0a8'],[150,355,54,'#c8ccd0'],[40,370,48,'#eef2f6']];
  for(const [x,z,sc,col] of peaks){
    const y=heightAt(x,z);
    mesh(CONE, col, sc*0.62, sc, sc*0.62, x, y+sc*0.4, z, scene);
  }
  for(let i=0;i<12;i++){
    const x=rnd(-300,300), z=rnd(330,445);
    const y=heightAt(x,z);
    const sc=rnd(12,28);
    mesh(CONE, y+sc>36?'#eef2f6':'#8b8d92', sc*0.6, sc, sc*0.6, x, y+sc*0.42, z, scene);
  }
  for(let i=0;i<8;i++){
    const x=rnd(-180,180), z=rnd(280,420);
    const y=heightAt(x,z);
    if(y<8) continue;
    const c=mesh(CONE,'#c9a0ff',0.8,2.4,0.8, x,y+1.2,z, scene);
    addProp(c,x,z,'crystal');
  }
}

function resolveSolid(x,z,r){
  for(const s of solids){
    const d=Math.hypot(x-s.x, z-s.z);
    const min=r+s.r;
    if(d<min && d>1e-4){
      const k=(min-d)/d;
      x += (x-s.x)*k;
      z += (z-s.z)*k;
    }
  }
  x=clamp(x, -HALF+4, HALF-4);
  z=clamp(z, -HALF+4, HALF-4);
  return {x,z};
}

function updateFlags(t){
  if(bases.blue&&bases.blue.flag) bases.blue.flag.scale.y = 1+Math.sin(t*3)*0.08, bases.blue.flag.rotation.y=Math.sin(t*2)*0.15;
  if(bases.red&&bases.red.flag) bases.red.flag.scale.y = 1+Math.sin(t*3+1)*0.08, bases.red.flag.rotation.y=Math.sin(t*2+1)*0.15;
}

function wobbleProps(dt){
  // used after nuke: props with flat/wobble spring back
  for(const p of props){
    if(p.flat>0 || p.wob || p.wvel){
      p.flat = Math.max(0, p.flat-dt);
      p.wvel += (-p.wob)*18*dt;
      p.wvel *= Math.pow(0.2, dt);
      p.wob += p.wvel*dt;
      const squash = p.flat>0 ? 0.25+0.75*(1-Math.min(1,p.flat/0.8)) : 1;
      p.g.scale.set(p.baseSX*(2-squash), p.baseSY*squash, p.baseSZ*(2-squash));
      p.g.rotation.z = p.wob;
      if(p.flat<=0 && Math.abs(p.wob)<0.01 && Math.abs(p.wvel)<0.05){
        p.wob=0; p.wvel=0;
        p.g.scale.set(p.baseSX,p.baseSY,p.baseSZ);
        p.g.rotation.z=0;
      }
    }
  }
  // instanced nature slight group tilt after nuke
  if(S._wobT>0){
    S._wobT -= dt;
    const a = Math.sin(S._wobT*14)*0.04*Math.min(1,S._wobT);
    for(const im of (S._nature||[])) im.rotation.z = a;
    if(S._wobT<=0) for(const im of (S._nature||[])) im.rotation.z=0;
  }
}

function flattenPropsNear(x,z,rad){
  S._wobT = 1.6;
  for(const p of props){
    const d=Math.hypot(p.x-x,p.z-z);
    if(d<rad){
      p.flat = 0.7 + (1-d/rad)*0.5;
      p.wob = 0;
      p.wvel = rnd(-8,8)*(1-d/rad);
    }
  }
}
