const prices=[2400,4500,7500], directions=[[1,0],[0,1],[-1,0],[0,-1]];
const expansionRings=4;
let orderedTiles=[],roads=[],people=[],nearby=new Map(),population=0;
let trafficRoads=new Set();
const camera={x:5,y:6,heading:0},keys=new Set();
function turn(x,y,n){
  return [[x,y],[-y,x],[-x,-y],[y,-x]][n];
}
function aroundCenter(a,b,n){
  const [x,y]=turn(a-6,b-6,n);
  return [6+x,6+y];
}
function world(u,v){return aroundCenter(u,v,(4-rotation)%4)}
function refreshRoutes(){
  if(typeof city3D!=='undefined')city3D?.invalidate();
  refreshUtilities();
  orderedTiles=Object.keys(cells).map(k=>{
    const [a,b]=k.split(',').map(Number),[u,v]=aroundCenter(a,b,rotation);
    return {a,b,k,u,v};
  }).sort((a,b)=>a.u+a.v-b.u-b.v||a.u-b.u);
  roads=orderedTiles.filter(t=>isRoute(cells[t.k])&&neighbors(t.a,t.b).length);
  trafficRoads=connectedStationRoads(orderedTiles.filter(t=>cells[t.k]===STATION).map(t=>t.k));
  population=stats().p;
  people=people.filter(p=>isRoute(cells[[p.a,p.b]])&&isRoute(cells[[p.toA,p.toB]]));
  const limit=Math.min(24,Math.ceil(population/8),roads.length*2);
  people=people.slice(0,limit);
  while(people.length<limit){
    const i=people.length,r=roads[Math.floor(hash(i+1,12)*roads.length)];
    const p={a:r.a,b:r.b,toA:r.a,toB:r.b,t:hash(i,2),speed:.18+.16*hash(i,4),style:i%3};
    nextRoad(p);people.push(p);
  }
  moveResidents(0);refreshCars();
}
function neighbors(a,b){return directions.map(([x,y])=>[a+x,b+y]).filter(k=>isRoute(cells[k]))}
function roadAccess(k){return neighbors(...k.split(',').map(Number))}
function hasTrafficAccess(k){return roadAccess(k).some(tile=>trafficRoads.has(tile.join()))}
function stationReaches(station,k,targetIsFacility=true){return serviceReaches(station,k,STATION,targetIsFacility)}
function hasStationCoverage(k,plannedSize){
  const tiles=plannedSize?footprintTiles(k,plannedSize):[k];
  return Object.keys(cells).some(station=>cells[station]===STATION&&tiles.some(tile=>stationReaches(station,tile)));
}
function connectedStationRoads(stations){
  const reachable=new Set(stations.flatMap(roadAccess).filter(tile=>neighbors(...tile).length).map(tile=>tile.join()));
  const queue=[...reachable].map(k=>[k,1]);
  for(let i=0;i<queue.length;i++){
    const [k,distance]=queue[i];
    if(distance>=stationRoadRange)continue;
    for(const road of roadAccess(k)){
      const next=road.join();
      if(reachable.has(next))continue;
      reachable.add(next);
      queue.push([next,distance+1]);
    }
  }
  return reachable;
}
function nextRoad(p,coverage){
  const last=[p.a,p.b].join();
  p.a=p.toA;p.b=p.toB;
  const choices=neighbors(p.a,p.b).filter(k=>!coverage||coverage.has(k.join()));
  const forward=choices.filter(k=>k.join()!==last);
  const options=forward.length?forward:choices;
  [p.toA,p.toB]=options[Math.floor(Math.random()*options.length)]||[p.a,p.b];
}
function moveResidents(dt){
  nearby.clear();
  for(const p of people){
    p.t+=dt*p.speed;
    if(p.t>=1){p.t-=1;nextRoad(p)}
    const dx=p.toA-p.a,dy=p.toB-p.b;
    p.x=p.a+dx*p.t-dy*.22;p.y=p.b+dy*p.t+dx*.22;
    const k=[Math.round(p.x),Math.round(p.y)].join();
    if(!nearby.has(k))nearby.set(k,[]);
    nearby.get(k).push(p);
  }
}
function drawResidents(k,a,b){
  for(const p of nearby.get(k)||[]){
    const [u,v]=turn(p.x-a,p.y-b,rotation),x=(u-v)*W,y=(u+v)*H;
    const [dx,dy]=turn(p.toA-p.a,p.toB-p.b,rotation);
    paintResident(g,p,x,y,17,dx-dy);
  }
}
function expansionPrice(){return Math.ceil((prices[expansion]??(7500+(expansion-2)*3000))*(Object.keys(cells).some(k=>directions.some(([dx,dy])=>{const [x,y]=k.split(",").map(Number);return cells[[x+dx,y+dy]]===undefined})&&hasService(k,42))?0.9:1))}
function updateExpansion(){
  const price=expansionPrice();
  const permit=expansionTasks();
  $('expand').disabled=!permit.ready||money<price;
  $('expand').textContent='扩建 · ¤ '+price.toLocaleString();
  $('landInfo').style.whiteSpace='pre-line';
  $('landInfo').textContent=['向外扩建 '+expansionRings+' 圈',permit.label,money<price?'还需 ¤ '+(price-money).toLocaleString():'土地资金已备齐'].join('\n');
}
function addExpansionRings(){
  const added=[];
  let frontier=orderedTiles.map(({a,b})=>[a,b]);
  for(let ring=0;ring<expansionRings;ring++){
    const next=[];
    for(const [a,b] of frontier)for(const [dx,dy] of directions){
      const x=a+dx,y=b+dy,k=[x,y].join();
      if(cells[k]!==undefined)continue;
      cells[k]=wildTile(x,y,hash(x,y)>.7?6:-1);
      next.push([x,y]);added.push(k);
    }
    frontier=next;
  }
  return added;
}
$('expand').onclick=()=>{
  const price=expansionPrice();if(!expansionTasks().ready||money<price)return;
  const {roundIds,roundCompleted,roundBaseline,permitOutput}=missionState;
  const previousPeak=peakPopulation;
  const added=addExpansionRings();
  missionState.permitOutput={wood:0,brick:0};
  missionState.roundCompleted=[];
  missionState.roundBaseline=null;
  missionState.roundIds=null;
  recordUndo('扩建',()=>{
    for(const k of added){
      delete cells[k];delete ruins[k];delete recovery.quakeSites[k];
      for(const network of Object.values(lines))network.delete(k);
    }
    if(added.includes(fire))fire=null;
    notices=notices.filter(notice=>!added.includes(notice.k));
    permitOutput.wood+=missionState.permitOutput.wood;
    permitOutput.brick+=missionState.permitOutput.brick;
    Object.assign(missionState,{roundIds,roundCompleted,roundBaseline,permitOutput});
    peakPopulation=previousPeak;
    expansion--;money+=price;
    return true;
  });
  expansion++;money-=price;refreshRoutes();hud();save();draw();
  $('tip').textContent='向外扩建 '+expansionRings+' 圈，新增 '+added.length+' 格土地';
};
$('rotate').onclick=()=>{rotation=(rotation+1)%4;hover='';refreshRoutes();save();draw()};
function walkable(x,y){
  const k=[Math.round(x),Math.round(y)].join();
  return !footprintOwners.has(k)&&[-1,3,4,SAND].includes(cells[k]);
}
function toggleStreet(){
  if(!street){
    const spot=roads.find(t=>t.a===5&&t.b===6)||roads[0]||orderedTiles.find(t=>walkable(t.a,t.b));
    if(!spot){$('tip').textContent='请先清理一块空地作为漫游起点';return}
    camera.x=spot.a;camera.y=spot.b;
    const [x,y]=neighbors(spot.a,spot.b)[0]||[spot.a+1,spot.b];
    camera.heading=Math.atan2(y-spot.b,x-spot.a);
  }
  street=!street;keys.clear();drag=null;hover='';
  document.body.classList.toggle('street',street);
  labelTool('enter',street?'返回俯视':'街头漫游');
  $('tip').textContent=street?'W / S 前后移动 · A / D 或拖动转向 · Esc 返回':'选择建筑，点击草地建造 · 拖动地图可平移';
  draw();
}
$('enter').onclick=toggleStreet;
const keyMap={ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d'};
addEventListener('keydown',e=>{
  if(!street)return;
  if(e.key==='Escape'){toggleStreet();return}
  const k=keyMap[e.key]||e.key.toLowerCase();
  if(['w','a','s','d'].includes(k)){keys.add(k);e.preventDefault()}
});
addEventListener('keyup',e=>keys.delete(keyMap[e.key]||e.key.toLowerCase()));
addEventListener('blur',()=>keys.clear());
for(const btn of $('walk').children){
  btn.onpointerdown=e=>{btn.setPointerCapture(e.pointerId);keys.add(btn.dataset.key)};
  btn.onlostpointercapture=()=>keys.delete(btn.dataset.key);
}
function walk(dt){
  camera.heading+=(Number(keys.has('d'))-Number(keys.has('a')))*dt*1.7;
  const step=(Number(keys.has('w'))-Number(keys.has('s')))*dt*1.35;
  const x=camera.x+step*Math.cos(camera.heading),y=camera.y+step*Math.sin(camera.heading);
  if(walkable(x,camera.y))camera.x=x;
  if(walkable(camera.x,y))camera.y=y;
}
// Project city geometry from pedestrian eye height. Clip faces crossing the near plane.
function drawStreet(w,h){streetHits.length=0;let hitKey=null;
  const horizon=h*.46,focal=Math.min(w*.85,h*1.12),eye=.30,near=.055;
  const cos=Math.cos(camera.heading),sin=Math.sin(camera.heading),faces=[];
  const sky=g.createLinearGradient(0,0,0,horizon);
  sky.addColorStop(0,'#0d182a');sky.addColorStop(1,'#374859');
  g.fillStyle=sky;g.fillRect(0,0,w,horizon+1);g.fillStyle='#23313e';g.fillRect(0,horizon,w,h-horizon);
  let deformation=null;
  function face(points,color,ground=false,skin=null){
    const cam=points.map(([x,y,z,u=0])=>{
      if(deformation){x+=deformation.shake+z*deformation.drop*.19;z*=1-deformation.drop}
      x-=camera.x;y-=camera.y;return [-x*sin+y*cos,z-eye,x*cos+y*sin,u];
    });
    let clipped=[];
    for(let i=0;i<cam.length;i++){
      const a=cam[i],b=cam[(i+1)%cam.length];
      if(a[2]>=near)clipped.push(a);
      if((a[2]>=near)!==(b[2]>=near)){
        const t=(near-a[2])/(b[2]-a[2]);clipped.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,near,a[3]+(b[3]-a[3])*t]);
      }
    }
    if(clipped.length<3)return;
    const pts=clipped.map(([x,y,d])=>[w/2+x*focal/d,horizon-y*focal/d]);
    if(pts.every(p=>p[0]<0)||pts.every(p=>p[0]>w))return;
    faces.push({pts,color,ground,skin,clipped,hitKey:ground?null:hitKey,depth:cam.reduce((s,p)=>s+p[2],0)/cam.length});
  }
  function square(x,y,r,z){return [[x-r,y-r,z],[x+r,y-r,z],[x+r,y+r,z],[x-r,y+r,z]]}
  function block(x,y,r,bottom,top,palette,windows=false){
    const base=square(x,y,r,bottom),roof=square(x,y,r,top);
    for(let i=0;i<4;i++){
      const j=(i+1)%4,A=base[i],B=base[j];
      if((B[0]-A[0])*(camera.y-A[1])-(B[1]-A[1])*(camera.x-A[0])>=0)continue;
      face([A,B,roof[j],roof[i]],palette[i%2]);
      if(windows){
        const point=(u,z)=>[A[0]+(B[0]-A[0])*u,A[1]+(B[1]-A[1])*u,z];
        for(let z=.13;z+.13<top;z+=.26)for(const u of [.16,.44,.72])
          face([point(u,z),point(u+.13,z),point(u+.13,z+.12),point(u,z+.12)],'#526f7a');
      }
    }
    face(roof,palette[2]);
  }
  for(const {a,b,k} of orderedTiles){
    hitKey=k;deformation=null;const pose=collapsePose(k);const type=pose?ruins[k]:cells[k],depth=(a-camera.x)*cos+(b-camera.y)*sin;
    if(depth<-.8||depth>22)continue;
    face(square(a,b,.501,0),type===POND?'#344d59':type===SAND?'#756f5e':isRoute(type)?'#293039':hash(a,b)>.5?'#394a41':'#405045',true);
    if(pose?.drop===1)continue;deformation=pose;
    if(isRoute(type)){
      for(const [dx,dy] of directions)if(isRoute(cells[[a+dx,b+dy]])){
        const x=a+dx*.27,y=b+dy*.27,rx=dx?.1:.014,ry=dy?.1:.014;
        face([[x-rx,y-ry,.002],[x+rx,y-ry,.002],[x+rx,y+ry,.002],[x-rx,y+ry,.002]],'#817c6d',true);
      }
    }else if(architecture[type]){for(const [points,color] of buildingMesh(type))face(points.map(([x,y,z])=>[a+x,b+y,z]),color)}else if(type===MOUNTAIN){const base=square(a,b,.49,0);base.forEach((p,i)=>face([p,base[(i+1)%4],[a-.07,b,.95]],['#809588','#6e8177','#96a395','#728579'][i]));}else if(referenceTextures.has(type)||shops[type]||services[type]){
      const height=referenceModels[type]?.[1]??(services[type]||shops[type])[3],base=square(a,b,.36,0),roof=square(a,b,.36,height);
      const texture=referenceTextures.get(type)??(services[type]?civicTexture(type):facade(type));
      for(let i=0;i<4;i++){
        const j=(i+1)%4,A=base[i],B=base[j],dx=B[0]-A[0],dy=B[1]-A[1];
        if(dx*(camera.y-A[1])-dy*(camera.x-A[0])>=0)continue;
        face([[...A,0],[...B,1],[...roof[j],1],[...roof[i],0]],'#3a3935',false,texture);
        if(referenceTextures.has(type)||services[type])continue;const canopy=height*(182/texture.height);
        for(let n=0;n<12;n++){
          const point=(u,out,z)=>[A[0]+dx*u+dy*out,A[1]+dy*u-dx*out,z];
          const u=n/12,v=(n+1)/12;
          face([point(u,0,canopy),point(v,0,canopy),point(v,.10,canopy-.032),point(u,.10,canopy-.032)],n%2?'#ded0b0':shops[type][2]);
        }
      }
      face(roof,'#505653');
    }else if(type>=0&&type<=2){
      const top=[.52,.7,1.28+hash(a,b)*.32][type],r=.32;
      block(a,b,r,0,top,type===2?['#a1b9bd','#849fab','#c3d3d0']:['#e5ceaa','#c4b498','#e1d2b3'],true);
      if(type===0){
        const base=square(a,b,.36,top),peak=[a,b,top+.31];
        base.forEach((p,i)=>face([p,base[(i+1)%4],peak],['#ca7857','#b8694e','#e19667','#d28660'][i]));
      }
    }else if(type===6||type===3){
      for(const shift of [-.19,.17]){
        const x=a+shift,y=b+shift*.6;
        block(x,y,.038,0,.24,['#785e45','#70533e','#836b51']);
        for(const z of [.16,.34]){
          const base=square(x,y,z===.16?.18:.14,z);
          base.forEach((p,i)=>face([p,base[(i+1)%4],[x,y,z+.39]],['#538766','#39745c','#578d69','#457e5d'][i]));
        }
      }
    }
  }
  hitKey=null;deformation=null;
  hitKey=null;for(const k of Object.keys(ruins)){
    if((collapsePose(k)?.drop??1)<.7)continue;
    const [a,b]=k.split(',').map(Number);
    block(a-.12,b,.16,0,.08,['#74695e','#635c55','#91877a']);
    block(a+.16,b+.12,.09,0,.12,['#817464','#665a50','#a69784']);
  }
  function addEffect(k,burning){
    const [a,b]=k.split(',').map(Number),dx=a-camera.x,dy=b-camera.y;
    const centerDepth=dx*cos+dy*sin,depth=centerDepth-.38;
    if(depth<=near)return;
    const size=focal/depth,screenX=w/2+(-dx*sin+dy*cos)*focal/centerDepth;
    if(screenX+size<0||screenX-size>w)return;
    faces.push({ground:false,depth,paint(){
      g.save();g.translate(screenX,horizon+eye*size);g.scale(size,size);
      if(burning)burningBuilding(structureHeight(cells[k],a,b));
      else {const pose=collapsePose(k);if(pose)collapseDebris(pose)}
      g.restore();
    }});
  }
  if(fire)addEffect(fire,true);
  for(const k of collapses.keys())addEffect(k,false);
  for(const c of cars){
    const dx=c.toA-c.a,dy=c.toB-c.b;
    function carBody(length,width,lo,hi,colors){
      const base=[[-length,-width],[length,-width],[length,width],[-length,width]].map(([u,v])=>[c.x+dx*u-dy*v,c.y+dy*u+dx*v,lo]);
      const roof=base.map(([x,y])=>[x,y,hi]);
      base.forEach((p,i)=>{const j=(i+1)%4;face([p,base[j],roof[j],roof[i]],colors[0])});
      face(roof,colors[1]);
    }
    carBody(.19,.085,.025,.12,[c.color,c.color]);
    carBody(.10,.07,.12,.195,['#55727a',c.color]);
  }
  for(const p of people){
    const dx=p.x-camera.x,dy=p.y-camera.y,depth=dx*cos+dy*sin;
    if(depth<near)continue;
    const size=focal/depth,x=w/2+(-dx*sin+dy*cos)*size,y=horizon+eye*size;
    const heading=-(p.toA-p.a)*sin+(p.toB-p.b)*cos;
    if(x+size*.18<0||x-size*.18>w)continue;
    faces.push({ground:false,depth,paint(){paintResident(g,p,x,y,.38*size,heading)}});
  }
  for(const actor of responseActors){
    const dx=actor.x-camera.x,dy=actor.y-camera.y,depth=dx*cos+dy*sin;
    if(depth<near)continue;
    const size=focal/depth,x=w/2+(-dx*sin+dy*cos)*size,y=horizon+eye*size;
    if(x+size*.6<0||x-size*.6>w)continue;
    faces.push({ground:false,depth,paint(){paintResponse(actor,x,y,size)}});
  }
  faces.sort((a,b)=>Number(b.ground)-Number(a.ground)||b.depth-a.depth);
  const wetRoad=new Path2D();
  for(const f of faces){
    if(!f.ground)break;
    poly(f.pts,f.color);
    if(f.color==='#293039'){
      wetRoad.moveTo(...f.pts[0]);for(const point of f.pts.slice(1))wetRoad.lineTo(...point);
      wetRoad.closePath();
    }
  }
  g.save();g.clip(wetRoad);g.globalAlpha=.31;
  for(const f of faces)if(f.skin)paintWall(f,true);
  g.restore();
  for(const f of faces){
    if(f.ground)continue;if(f.pts)streetHits.push(f);
    if(f.paint)f.paint();
    else if(f.skin)paintWall(f,false);
    else poly(f.pts,f.color);
  }
  drawRain(w,h);
  function paintWall(f,reflection){
    const baseY=Math.min(...f.clipped.map(p=>p[1]));const wall=f.clipped.filter(p=>Math.abs(p[1]-baseY)<.000001).map(p=>p.slice()).sort((a,b)=>a[3]-b[3]);
    if(wall.length!==2)return;
    if(wall[0][0]/wall[0][2]>wall[1][0]/wall[1][2]){
      wall.reverse();
      for(const p of wall)p[3]=1-p[3];
    }
    const [left,right]=wall,texture=f.skin;
    // Paint narrow vertical strips in perspective, including walls crossing the near plane.
    const width=Math.abs((right[0]/right[2]-left[0]/left[2])*focal);
    const strips=Math.min(120,Math.max(4,Math.ceil(width/9)));
    const wallHeight=Math.max(...f.clipped.map(p=>p[1]))+eye;
    function sample(t){
      const d=left[2]+(right[2]-left[2])*t;
      return {x:w/2+(left[0]+(right[0]-left[0])*t)*focal/d,y:horizon-(wallHeight-eye)*focal/d,
        height:wallHeight*focal/d,u:(left[3]+(right[3]-left[3])*t)*texture.width};
    }
    function reflect(p){if(reflection){p.y+=p.height*2;p.height=-p.height;p.x+=Math.sin(p.y*.09+effectTime*3)*1.4}return p}
    let prev=reflect(sample(0));
    for(let i=1;i<=strips;i++){
      const next=reflect(sample(i/strips)),dx=next.x-prev.x;
      if(Math.max(prev.x,next.x)>=0&&Math.min(prev.x,next.x)<=w&&Math.abs(dx)>.001){
        g.save();g.transform(dx, next.y-prev.y,0,(next.height+prev.height)/2,prev.x,prev.y);
        g.drawImage(texture,prev.u,0,Math.max(.001,next.u-prev.u),texture.height,0,0,1+.3/Math.abs(dx),1);g.restore();
      }
      prev=next;
    }
  }
}
let last=0;
function frame(now){
  if(now-last>=40){
    const dt=Math.min(.12,(now-last)/1000);last=now;
    if(gameStarted&&!paused){advanceEffects(dt);moveResidents(dt);moveCars(dt);advanceResponses(dt)}
    if(street)walk(dt);
    draw();
  }
  requestAnimationFrame(frame);
}
const layoutMigrated=migrateFacilityLayout();
refreshRoutes();advanceResponses(0);hud();draw();iconToolbar();requestAnimationFrame(frame);
if(layoutMigrated)save();
















