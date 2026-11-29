const FIRE_STATION=11,HOSPITAL=12,COURT=13,MOUNTAIN=14,POND=15,SAND=16;
const services={
  17:['松湾木材厂','TIMBER MILL','#805d43',.7,0],18:['松湾砖厂','BRICK WORKS','#924d3b',.76,0],
  11:['松湾消防站','FIRE & RESCUE','#8a4538',.68,-6],
  12:['松湾医院','PINE BAY HOSPITAL','#568981',1.03,-8],
  13:['松湾法院','DISTRICT COURT','#86745a',.84,-4]
};
let ruins={},fire=null,nextEventDay=8,eventNote='',cars=[],carsByTile=new Map();
function wildTile(a,b,fallback){
  // Broad patches keep adjoining parcels visually connected.
  const ridge=Math.sin((a-7)*.53)+Math.cos((b-1)*.49);
  if(ridge>1.46)return MOUNTAIN;
  if(Math.sin(a*.56+.8)+Math.cos(b*.69+.32)>1.66)return POND;
  if((Math.abs(a-6)+Math.abs(b-6)>8)&&ridge<.5)return SAND;
  return fallback;
}
function civicTexture(type){
  if(textures.has(type))return textures.get(type);
  const [name,en,color,height]=services[type],c=document.createElement('canvas');
  c.width=360;c.height=Math.round(height*480);
  const p=c.getContext('2d'),h=c.height;
  function rect(x,y,w,d,fill){p.fillStyle=fill;p.fillRect(x,y,w,d)}
  rect(0,0,360,h,type===HOSPITAL?'#cddbd4':type===COURT?'#c7b79b':'#965b4b');
  for(let y=8;y<h-158;y+=50)for(let x=14;x<340;x+=56){
    rect(x,y,42,34,'#e7deca');rect(x+3,y+3,36,28,'#57767d');rect(x+20,y+3,2,28,'#b0b9ae');
  }
  rect(0,h-160,360,62,color);p.textAlign='center';p.fillStyle='#fff0cd';
  p.font='bold 27px sans-serif';p.fillText(name,180,h-129);p.font='12px Georgia';p.fillText(en,180,h-109);
  if(type===SAWMILL||type===BRICKWORKS){
    rect(10,h-90,340,85,'#484542');
    for(let row=0;row<4;row++)for(let col=0;col<6;col++){
      rect(15+col*52+(row%2)*8,h-24-row*16,48,13,type===SAWMILL?'#c79965':'#be795e');
    }
  }else if(type===FIRE_STATION){
    for(let x=12;x<350;x+=114){rect(x,h-93,105,88,'#4d5351');for(let n=0;n<7;n++)rect(x+4,h-85+n*11,97,2,'#9baba5')}
  }else if(type===48||type===49){
    rect(0,h-95,360,95,type===48?'#7d925a':'#749765');
    for(let i=0;i<8;i++){
      if(type===48){rect(10+i*44,h-45,5,32,'#dcc479');rect(5+i*44,h-50,14,9,'#f3d478')}
      else{rect(i*45,h-50,5,45,'#ead7af');rect(i*45,h-37,45,5,'#c9ac81')}
    }
  }else if(type>=21){
    rect(14,h-96,332,88,'#334850');
    const industrial=[21,22,28].includes(type);
    for(let i=0;i<(industrial?7:4);i++){
      if(industrial)rect(22,h-88+i*11,310,3,'#899492');
      else rect(22+i*79,h-85,68,59,type===26?'#77a1ae':'#d1b589');
    }
    if(type===26)rect(38,h-25,275,9,'#a77a54');
    if(type===27)for(let i=0;i<28;i++)rect(23+i*11,h-43,6,20,['#85574a','#627763','#9e8054'][i%3]);
  }else if(type===HOSPITAL){
    rect(110,h-92,140,86,'#587b7c');rect(179,h-91,3,85,'#dae7df');
    rect(42,h-72,15,46,'#ac4a43');rect(26,h-57,47,15,'#ac4a43');
  }else{
    rect(0,h-94,360,90,'#655d50');
    for(let x=18;x<350;x+=64){rect(x,h-93,20,85,'#e5d7b9');rect(x-4,h-96,28,7,'#f3e2c0')}
    rect(0,h-10,360,10,'#b09e80');
  }
  textures.set(type,c);return c;
}
function canBuild(v){return v===-1||v===6||v===SAND}
function isStructure(v){return v===0||v===2||!!shops[v]||!!services[v]}
function distance(k,j){const [a,b]=k.split(',').map(Number),[x,y]=j.split(',').map(Number);return Math.abs(a-x)+Math.abs(b-y)}
function protectedBy(k,type){return hasService(k,type)}
function rebuild(k,debits){
  if(!Object.hasOwn(ruins,k))return '';
  if(recovery.quakeSites[k]){openRecovery(k);return '请选择工单并派遣工程队'}
  const type=ruins[k],fee=Math.ceil(cost[type]*.6);
  if(money<fee)return '重建'+names[type]+'还需 ¤ '+(fee-money);
  const missing=spendMaterials(materials(type,true),debits);if(missing)return missing;
  cells[k]=type;delete ruins[k];money-=fee;
  return names[type]+'已重建 · 花费 ¤ '+fee;
}
function damage(k,kind){
  const type=cells[k];
  if(!isStructure(type))return;
  const rescueCost=Math.ceil(cost[type]*.4*(protectedBy(k,HOSPITAL)?.65:1)*
    (kind==='地震'&&hasService(k,43)?.7:1)*(hasService(k,45)?.85:1));
  if(type===WAREHOUSE)releaseWarehouse(k);
  if(kind==='地震'){recovery.quakeSites[k]=true;collapses.set(k,effectTime)}
  ruins[k]=type;cells[k]=-1;
  const loss=Math.min(money,rescueCost);money-=loss;
  eventNote=kind+'损毁 1 栋建筑（'+names[type]+'），救灾支出 ¤ '+loss;
}
function announceCityRisks(){
  const announced=society.disasterNotices??={};
  let changed=false;
  for(const [kind,type,label] of [['fire',FIRE_STATION,'火灾'],['quake',RECOVERY_STATION,'地震'],['riot',POLICE_BOX,'治安']]){
    if(announced[kind]||unlockNotice(type))continue;
    announced[kind]=true;
    const eventNames=kind==='riot'?'盗窃、骚乱等治安事件':label;
    showEvent(label+'风险已开启',names[type]+'已解锁，今后城市有概率发生'+eventNames+'。',null);
    changed=true;
  }
  if(changed)save();
}
async function disasterDay(){
  if(fire){
    const k=fire;
    const station=closestResponseStation(k,[FIRE_STATION]);
    if(!responseReady(startResponse('fire',station,k)))return;
    await warnEvent("火情处置",names[cells[k]]+"（"+k+"）即将进行灭火与损失结算",k);
    if(fire!==k)return;
    fire=null;
    if(isStructure(cells[k])){
      if(protectedBy(k,FIRE_STATION)){
        const fee=Math.min(35,money);money-=fee;eventNote='消防站及时扑灭火情，建筑保全 · 支出 ¤ '+fee;
      }else damage(k,'火灾');
    }
  }else if(day>=nextEventDay){
    const canFire=!unlockNotice(FIRE_STATION),canQuake=!unlockNotice(RECOVERY_STATION);
    if(!canFire&&!canQuake)return;
    nextEventDay=day+7+Math.floor(Math.random()*6);
    const fireEvent=Math.random()<.6;
    if(fireEvent?!canFire:!canQuake)return;
    const sites=Object.keys(cells).filter(k=>isStructure(cells[k]));
    if(sites.length){
      let k=sites[Math.floor(Math.random()*sites.length)];
      if(fireEvent){
        const weight=j=>typeKeys[cells[j]]==='factory'?CONFIG.specialBuff.factoryFireRate:1;
        let draw=Math.random()*sites.reduce((total,j)=>total+weight(j),0);
        k=sites.find(j=>(draw-=weight(j))<0)??k;
        const type=cells[k];await warnEvent("火情预警",names[cells[k]]+"（"+k+"）出现起火迹象",k);if(cells[k]!==type)return;if(Math.random()<(hasService(k,43)?.5:1)){
          fire=k;const station=closestResponseStation(k,[FIRE_STATION]);
          if(station){
            startResponse('fire',station,k);
            showEvent('消防队出发','消防车从消防站（'+station+'）驶向火场。',k);
          }
          eventNote=names[cells[k]]+'起火！四格内的消防站可派车灭火';
        }else eventNote='应急中心及时处置了火情'}
      else{
        const type=cells[k];
        await warnEvent('地震预警',names[type]+'（'+k+'）即将受到震动',k);
        if(cells[k]===type)damage(k,'地震');
      }
    }
  }
  refreshRoutes();updateIncident();
}
function updateIncident(){
  const notice=$('incident'),button=$('repair'),k=Object.keys(ruins)[0];
  notice.textContent=eventNote;
  button.hidden=!k;
  if(k&&recovery.quakeSites[k])button.textContent='查看震后修复工单';else if(k)button.textContent='重建'+names[ruins[k]]+' · ¤ '+Math.ceil(cost[ruins[k]]*.6);
  button.onclick=()=>{if(!k)return;eventNote=editLot(k,debits=>rebuild(k,debits));refreshRoutes();hud();save();draw()};
}
function terrainIcon(t){
  if(t===MOUNTAIN){poly([[-28,3],[-4,-39],[18,3],[0,14]],'#88968a');poly([[-4,-39],[28,1],[0,14]],'#647971');poly([[-14,-23],[-4,-39],[6,-22],[-1,-26],[-6,-22]],'#d4dace')}
  if(t===POND){slab(0,0,31,15,0,'#679aa3','#649299','#649299');poly([[-14,1],[1,-5],[9,-5],[-5,1]],'#9dc7c2')}
  if(t===SAND)slab(0,0,32,16,0,'#d8c597','#b9a77e','#b9a77e');
}
function refreshCars(){
  const openRoads=roads.filter(road=>trafficRoads.has(road.k));
  cars=cars.filter(c=>trafficRoads.has([c.a,c.b].join())&&trafficRoads.has([c.toA,c.toB].join()));
  const count=Math.min(10,Math.ceil(openRoads.length/3));
  cars.length=Math.min(cars.length,count);
  while(cars.length<count){
    const i=cars.length,r=openRoads[Math.floor(hash(i,33)*openRoads.length)];
    const c={a:r.a,b:r.b,toA:r.a,toB:r.b,t:hash(i,6),speed:.48+hash(i,7)*.18,color:['#d97d56','#5a92ad','#d1ac59','#c4c8b7'][i%4]};
    nextRoad(c,trafficRoads);cars.push(c);
  }
  moveCars(0);
}
function moveCars(dt){
  carsByTile.clear();
  for(const c of cars){
    c.t+=dt*c.speed;if(c.t>=1){c.t--;nextRoad(c,trafficRoads)}
    const dx=c.toA-c.a,dy=c.toB-c.b;
    c.x=c.a+dx*c.t+dy*.1;c.y=c.b+dy*c.t-dx*.1;
    const k=[Math.round(c.x),Math.round(c.y)].join();
    if(!carsByTile.has(k))carsByTile.set(k,[]);
    carsByTile.get(k).push(c);
  }
}
function drawTraffic(k,a,b){
  for(const c of carsByTile.get(k)||[]){
    const [x,y]=turn(c.x-a,c.y-b,rotation),[dx,dy]=turn(c.toA-c.a,c.toB-c.b,rotation);
    g.save();g.translate((x-y)*W,(x+y)*H);g.scale((dx-dy)*(dx+dy)<0?-1:1,1);
    poly([[-8,-5],[5,1],[8,-1],[-5,-7]],c.color);poly([[-8,-5],[5,1],[5,4],[-8,-2]],c.color);
    poly([[-4,-6],[1,-9],[6,-6],[2,-3]],'#58757c');g.fillStyle='#273738';g.fillRect(-6,-2,2,3);g.fillRect(3,2,2,3);g.restore();
  }
}












