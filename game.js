const $=id=>document.getElementById(id),map=$('map'),ctx=map.getContext('2d'),N=13,W=32,H=16;
const names=['住宅','商店','办公楼','公园','道路','拆除',null,'咖啡馆','花店','面包房','书店','消防站','医院','法院',null,null,null,'木材厂','砖厂'],cost=[150,320,550,90,30,0,0,420,260,360,480,650,800,720,0,0,0,480,520];
const embeddedSave = $('offlineCitySave');
let importedSave;
try {
  if (embeddedSave) importedSave = JSON.parse(embeddedSave.textContent);
} catch {}
const key = importedSave?.id ? 'pinebay-offline-'+importedSave.id : 'pinebay-starter-v5';
setupFacilities();
let gameStarted=false;
let expansion=0,rotation=0,street=false; let cells={},money=3200,day=1,paused=false,selected=0,z=1,px=0,py=0,hover='',drag,scale,ox,oy,g=ctx;
const hash=(a,b)=>Math.abs(Math.sin(a*55.31+b*71.77)*43758)%1;
function land(a,b){return a>=0&&b>=0&&a<N&&b<N&&a+b>2&&a+b<23&&Math.abs(a-b)<11}
for(let a=0;a<N;a++)for(let b=0;b<N;b++)if(land(a,b)){
 let v=-1;if((a===5||b===6)&&a+b>4&&a+b<21)v=4;
 else if((a===4||a===6)&&b>2&&b<10||b===5&&a>2&&a<10)v=hash(a,b)>.48?1:0;
 else if(hash(a,b)>.55)v=6;cells[[a,b]]=v===6||v===-1?wildTile(a,b,v):v}
function removePreviousCitySaves(){
  const previous=[];
  for(let i=0;i<localStorage.length;i++){
    const name=localStorage.key(i);
    if(/^pinebay-(?:v\d+|medium-v\d+)(?:-before-large-facilities)?$/.test(name)||
      name===key+'-before-large-facilities')previous.push(name);
  }
  for(const name of previous)localStorage.removeItem(name);
}
let s=importedSave?.city;
try{
  removePreviousCitySaves();
  const existing=localStorage.getItem(key);
  if(existing)s=JSON.parse(existing);
 }catch{}
const firstVisit=!s;
const initialCity=s?.initialCity??createStarterCitySave();
let beforeReset=s?.beforeReset??null;
let replacingCity=false;
s??=JSON.parse(JSON.stringify(initialCity));
try{if(s&&s.cells&&Object.keys(s.cells).length>0&&Object.keys(s.cells).every(k=>Number.isInteger(s.cells[k])&&s.cells[k]>=-1&&s.cells[k]<names.length)&&Number.isFinite(s.money)&&Number.isInteger(s.day)){for(const m of Object.keys(stock))if(Number.isSafeInteger(s.stock?.[m])&&s.stock[m]>=0)stock[m]=s.stock[m];cells=s.cells;restoreWarehouseStock(s.warehouseStock);Object.assign(missionState,s.missionState||{});Object.assign(society,s.society||{});for(const kind of Object.keys(lines))for(const k of (s.lines?.[kind]||[]))if(cells[k]!==undefined)lines[kind].add(k);peakPopulation=Number.isSafeInteger(s.peakPopulation)?s.peakPopulation:0;money=s.money;day=s.day;ruins=s.ruins??{};if(s.recovery)recovery={quakeSites:s.recovery.quakeSites||{},jobs:s.recovery.jobs||(s.recovery.job?[s.recovery.job]:[])};facilityLayoutVersion=s.facilityLayoutVersion??0;restoreFootprints(s.facilityFootprints);districts=s.districts||[];notices=s.notices||[];fire=s.fire??null;nextEventDay=s.nextEventDay??(day+7);eventNote=s.eventNote??"";expansion=Number.isSafeInteger(s.expansion)&&s.expansion>=0?s.expansion:0;rotation=[1,2,3].includes(s.rotation)?s.rotation:0}}catch{}
function currentCity(){return {cells,facilityFootprints,facilityLayoutVersion,society,recovery,missionState,districts,notices,lines:{power:[...lines.power],water:[...lines.water]},stock,warehouseStock,money,day,peakPopulation,expansion,rotation,ruins,fire,nextEventDay,eventNote}}
function writeCity(city,backup){
  try{
    localStorage.setItem(key,JSON.stringify({...city,initialCity,beforeReset:backup}));
    return true;
  }catch{
    $('tip').textContent='存档写入失败，请检查浏览器剩余存储空间';
    return false;
  }
}
function save(){
  if(!replacingCity)return writeCity(currentCity(),beforeReset);
}
function replaceCity(undo){
  if(replacingCity||undo&&!beforeReset)return;
  if(!writeCity(undo?beforeReset:initialCity,undo?null:currentCity()))return;
  replacingCity=true;
  try{sessionStorage.setItem(key+'-resume','1')}catch{}
  location.reload();
}
for(const k of Object.keys(cells)){
  if(cells[k]===19)cells[k]=POND;
  else if(cells[k]===20)cells[k]=MOUNTAIN;
}
function poly(points,color){g.fillStyle=color;g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill()}
function slab(x,y,w,d,h,top,left,right){poly([[x-w,y],[x-w,y+h],[x,y+d+h],[x,y+d]],left);poly([[x,y+d],[x,y+d+h],[x+w,y+h],[x+w,y]],right);poly([[x-w,y],[x,y-d],[x+w,y],[x,y+d]],top)}
function pine(x,y,s){g.save();g.translate(x,y);g.scale(s,s);g.fillStyle='#71583e';g.fillRect(-2,-9,4,10);for(let i=0;i<3;i++){let w=9-i*1.8,t=-i*6;poly([[-w,t-4],[0,t-20],[0,t]],'#4e8964');poly([[0,t-20],[w,t-4],[0,t]],'#31694f')}g.restore()}
function building(t,v=0,angle=0){if(architecture[t]){isoModel(t,angle);return}if(t>=MOUNTAIN&&t<=SAND){terrainIcon(t);return}if(referenceTextures.has(t)||shops[t]||services[t]){shopIcon(g,t);return}
if(t===6||t===3){pine(-10,0,.85);pine(6,-3,1.12);if(t===3){slab(7,5,5,2,2,'#e2b784','#86664e','#a17e51')}return}
if(t===4){slab(0,0,32,16,0,'#697779','#555','#555');return}
if(t===5){poly([[-14,6],[8,-16],[15,-10],[-8,12]],'#e9b293');return}
let w=t===2?18:20,d=w/2,h=[16,22,37+v*10][t];slab(0,-h,w,d,h,t===0?'#f1d8ac':'#dbdbca',t===2?'#9eb5b6':'#e6d3ac',t===2?'#6c8c99':'#baac93');
for(let i=0;i<3;i++)for(let j=0;j<(t===2?4:1);j++){let x=3+i*5,y=-h+5+d-x*.5+j*7;poly([[x,y],[x+3,y-1.5],[x+3,y+3],[x,y+4.5]],'#4b6875');poly([[-x,y],[-x-3,y-1.5],[-x-3,y+3],[-x,y+4.5]],'#72878a')}
if(t===0){poly([[-23,-h],[-3,-h-12],[0,-h-20],[20,-h-10],[0,-h+11]],'#c97051');poly([[-23,-h],[-21,-h-13],[0,-h-23],[0,-h-12]],'#efaa72');poly([[-21,-h-13],[0,-h-23],[21,-h-11],[0,-h+1]],'#e29365');}
else{slab(0,-h-2,w+1,d+1,3,t===1?'#9aaeb2':'#ced8d1','#92a7a7','#718a91');slab(-3,-h-6,6,3,4,'#dce2d6','#96a4a1','#819491');if(t===1)for(let i=0;i<5;i++){let x=-20+i*4;poly([[x,-9+(x+20)/2],[x+4,-7+(x+20)/2],[x,-4+(x+20)/2],[x-4,-6+(x+20)/2]],i%2?'#f2ddba':'#bd6551')}}
}
function populationCapacity(){return 180+120*expansion}
const operatingIncomeRate=.8;
function buildingIncome(k,t){
  const amount=shops[t]?.[4]??facility(t)?.[5]??({0:12,2:30,3:-2,11:-6,12:-8,13:12}[t]||0);
  if(amount<=0)return amount;
  if(society.penalties[k]?.theft===day)return 0;
  const demand=t===0||t===35?report.occupancy:Math.min(1,report.population/300);
  return amount*operatingIncomeRate*demand*operatingRate(k,t)*(report.local[k]?.rate??1)*getProsperityRate(report.prosperity)*report.buff.taxRate;
}
function stats(){
  report=survey();const vals=Object.values(cells),count=t=>vals.filter(v=>v===t).length;
  const taught=new Set();
  for(const [k,t] of Object.entries(cells))if(t===23){
    const homes=Object.keys(cells).filter(j=>cells[j]===0&&!taught.has(j)&&serviceReaches(k,j)).slice(0,4);
    homes.forEach(j=>taught.add(j));
  }
  const housing=count(0)*12+count(35)*24+taught.size*2;
  const capacity=populationCapacity();
  const p=Math.min(capacity,Math.floor(housing*(1-report.aging/4)));
  report.population=p;
  report.occupancy=housing?p/housing:0;
  const residentTax=Math.floor(p*operatingIncomeRate/2);
  let income=10+residentTax;
  for(const [k,t] of Object.entries(cells)){
    income+=buildingIncome(k,t);
  }
  report.netIncome=Math.floor(income);
  return {p,capacity,residentTax,income:report.netIncome};
}
function hud(){
  const {p,capacity,residentTax,income}=stats();
  peakPopulation=Math.max(peakPopulation,p);
  captureMissionBaseline();
  $('cash').textContent='¤ '+money.toLocaleString();
  $('pop').textContent=p;
  $('inc').textContent=(income>=0?'+':'')+income;
  $('day').textContent=day;
  $('goal').textContent=p<150?'初具规模':p<300?'滨海小镇':p<600?'繁荣街区':'海湾都会';
  $('progress').style.width=p/capacity*100+'%';
  $('count').textContent=p+' / '+capacity+' 人'+(p===capacity?' · 扩建增加上限':'');
  $('residentTax').textContent='每日居民税 ¤ '+residentTax;
  announceCityRisks();
  showStock();socialPanel();updateInspector();showUtilities();updateLocks();updateExpansion();
  updateIncident();renderRecovery();renderNotices();renderMissions();
}
function draw(){let w=map.clientWidth,h=map.clientHeight,r=devicePixelRatio;scale=Math.max(.08,Math.min((w-16)/780,(h-130)/420,1.5)*z*13/(13+Math.min(expansion,4)*2));ox=w/2+px;oy=(h-90)/2-170*scale+py;if(drawCity3D())return;if(map.width!==Math.round(w*r)||map.height!==Math.round(h*r)){map.width=Math.round(w*r);map.height=Math.round(h*r)}g=ctx;g.setTransform(r,0,0,r,0,0);g.clearRect(0,0,w,h);if(street){drawStreet(w,h);positionInspector();return}
for(let i=0;i<260;i++){let x=hash(i,1)*w,y=hash(i,2)*h;g.fillStyle='#aecfd21b';g.fillRect(x,y,4+hash(i,3)*15,1)}
g.translate(ox,oy);g.scale(scale,scale);
const placement=facilityPlacementPreview(),previewTiles=new Set(placement?.keys??[]);
mapHits.length=0;for(const {a,b,k,u,v:row} of orderedTiles){
  const sx=ox+(u-row)*W*scale,sy=oy+(u+row)*H*scale;
  if(sx< -W*scale||sx>w+W*scale||sy< -32*scale||sy>h+130*scale)continue;
  const pose=collapsePose(k),t=pose?ruins[k]:cells[k],v=hash(a,b);
  g.save();g.translate((u-row)*W,(u+row)*H);
  slab(0,0,W,H,13,'#d5bb87','#aa8d65','#8c785e');
  slab(0,-4,W,H,6,['#90b77c','#9bc387','#a4c787','#94be80'][Math.floor(v*4)],'#77995e','#698c60');g.translate(0,-4);
  if(previewTiles.has(k))poly([[-32,0],[0,-16],[32,0],[0,16]],placement.valid?'#91d894':'#df8580');
  if(inspected!==null&&currentCoverage?.tiles.has(k)){
    const color=currentCoverage.roads?.has(k)?'rgba(255,208,108,.65)':'rgba(74,235,216,.45)';
    poly([[-32,0],[0,-16],[32,0],[0,16]],color);
  }
  if(isStructure(t)&&!pose){
    const top=architecture[t]?.[1]*40||structureHeight(t,a,b)*36;
    mapHits.push({k,x:(u-row)*W,y:(u+row)*H-4,points:[[-16,-top],[0,-top-7],[16,-top],[16,0],[0,8],[-16,0]]});
  }
  if(isRoute(t)){
    building(t);
    for(const [da,db] of directions)if(isRoute(cells[[a+da,b+db]])){
      const [du,dv]=turn(da,db,rotation),x=(du-dv)*16,y=(du+dv)*8;
      poly([[x*.35,y*.35],[x*.35+2,y*.35],[x*1.45+2,y*1.45],[x*1.45,y*1.45]],trafficRoads.has(k)?'#d8cca6':'#829197');
    }
  }else if(pose){
    if(pose.drop<1){g.save();g.transform(1,0,pose.drop*.26,1-pose.drop,pose.shake*45,0);building(t,v,rotation);g.restore()}
  }else if(t>=0&&!footprintOwners.has(k)){
    const footprint=facilityFootprints[k];
    if(footprint){
      const [du,dv]=turn((footprint[0]-1)/2,(footprint[1]-1)/2,rotation);
      g.save();g.translate((du-dv)*W,(du+dv)*H);g.scale((footprint[0]+footprint[1])/2,1);
      building(t,v,rotation);g.restore();
    }else building(t,v,rotation);
  }
  else for(let i=0;i<4;i++){let x=(hash(a+i,b)-.5)*25,y=(hash(b+i,a)-.5)*12;g.fillStyle='#769e68';g.fillRect(x,y,2,2)}
  if(Object.hasOwn(ruins,k)&&(!pose||pose.drop>.7)){slab(-6,0,11,6,4,'#857769','#665c53','#4e4b44');slab(8,4,7,4,3,'#a4927b','#746554','#635747')}
  if(recovery.quakeSites[k]&&Object.hasOwn(ruins,k)){g.fillStyle="#f0be69";g.font="bold 14px sans-serif";g.fillText(repairJobAt(k)?"修":"◆",-5,-12)}
  if(repairJobAt(k)?.terrain){g.fillStyle="#f0be69";g.font="bold 14px sans-serif";g.fillText("施工",-13,-12)}
  if(pose||fire===k)isoDisaster(t,a,b,pose,fire===k);
  if(utilityLayer&&supplies[utilityLayer].has(k)){
    poly([[-32,0],[0,-16],[32,0],[0,16]],utilityLayer==='water'?'rgba(84,193,248,.47)':'rgba(255,204,76,.47)');
  }
  if(utilityLayer)drawLineTile(k,a,b,utilityLayer);
  drawDistrictTile(k);drawTraffic(k,a,b);drawResidents(k,a,b);
  drawIsoResponses(k,a,b);
  if(k===hover){g.strokeStyle='#ffedaa';g.lineWidth=2;g.beginPath();[[0,-16],[32,0],[0,16],[-32,0]].forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.stroke()}
  g.restore();
}drawDistrictNames();positionInspector()}
names.forEach((name,t)=>{if(!name)return;let btn=document.createElement('button');btn.dataset.type=t;btn.innerHTML='<canvas width="112" height="80"></canvas><b>'+name+'</b><small>'+(cost[t]?'¤ '+cost[t]:'免费')+'</small>';btn.title=({11:'扑灭四格内建筑火灾 · 每日维护 6',12:'四格内救灾支出减少 35% · 每日维护 8',13:'每日司法服务净收入 12',17:'每个游戏日生产 6 木材',18:'每个游戏日生产 5 砖块'})[t]||facility(t)?.[6]||name;btn.title+=utilityHelp(t);if(largeFootprints[t]){const badge=document.createElement('span');badge.className='buildingFootprint';badge.textContent=largeFootprints[t].join('×')+' 格';btn.title+=' · '+badge.textContent;btn.append(badge)}if(recipes[t])btn.title+=materials(t).map((amount,i)=>amount?' · '+materialInfo[materialKinds[i]][0]+' '+amount:'').join('');btn.onclick=()=>{selected=t;[...$('menu').children].forEach((b,i)=>b.classList.toggle('on',b===btn));$('tip').textContent=t===4?'按住拖动铺路，每格 ¤ 30 · 右键拖动平移':t===5?'点击建筑或道路拆除 · 拆除建筑返还 40% 建造费用和材料':'点击空地建造 · '+btn.title};$('menu').append(btn);btn.classList.toggle('on',t===0);g=btn.firstChild.getContext('2d');g.translate(56,57);g.scale(1.35,1.35);slab(0,0,24,12,4,'#92b57e','#728f64','#597553');building(t)});
function tile(e){if(city3D&&!city3DUnavailable)return city3D.pick(e);let x=(e.offsetX-ox)/scale/W,y=((e.offsetY-oy)/scale+4)/H;return world(Math.round((x+y)/2),Math.round((y-x)/2)).join()}
function layRoadTo(target){
  const brush=drag.brush;
  const before=brush.before??=new Map();
  let [x,y]=brush.last;
  const [endX,endY]=target,dx=Math.abs(endX-x),dy=Math.abs(endY-y);
  let ix=0,iy=0;
  function paint(){
    const k=[x,y].join(),v=cells[k];
    if(brush.kind){
      if(v===undefined){brush.blocked=true;return}
      const network=lines[brush.kind];
      if(brush.erase){if(network.delete(k)){before.set(k,true);brush.count++}return}
      if(network.has(k))return;
      if(money<brush.price){brush.short=true;return}
      before.set(k,false);network.add(k);money-=brush.price;brush.count++;return;
    }
    if(isRoute(v))return;
    if(!canPlaceOn(k)){brush.blocked=true;return}
    if(money<cost[4]){brush.short=true;return}
    before.set(k,v);cells[k]=4;money-=cost[4];brush.count++;
  }
  paint();
  while(ix<dx||iy<dy){
    if(ix<dx&&(iy===dy||(2*ix+1)*dy<=(2*iy+1)*dx)){x+=Math.sign(endX-x);ix++}
    else{y+=Math.sign(endY-y);iy++}
    paint();
  }
  brush.last=target;
  $('cash').textContent='¤ '+money.toLocaleString();
}
function finishRoad(){
  const b=drag.brush;
  const label=(b.erase?'拆除':'铺设')+(b.kind==='water'?'水管':b.kind==='power'?'电线':'道路');
  if(b.count)recordUndo(label,()=>{
    if(b.kind){
      const network=lines[b.kind];
      for(const [k,wasPresent] of b.before){
        if(wasPresent)network.add(k);else network.delete(k);
      }
    }else{
      for(const k of b.before.keys())if(cells[k]!==4||Object.hasOwn(ruins,k))return false;
      for(const [k,type] of b.before)cells[k]=type;
    }
    money+=b.count*(b.price??cost[4]);
    return true;
  });
  $('tip').textContent=(b.erase?'拆除 ':'铺设 ')+b.count+' 格'+(b.kind==='water'?'水管':b.kind==='power'?'电线':'道路')+' · 花费 ¤ '+(b.count*(b.price??cost[4]))+(b.short?' · 资金不足':'')+(b.blocked?' · 已跳过不可施工地块':'');
  drag=null;refreshRoutes();hud();save();draw();
}
map.oncontextmenu=e=>e.preventDefault();
map.onpointerdown=e=>{if(!e.isPrimary||drag)return;drag={heading:camera.heading,x:e.clientX,y:e.clientY,px,py,moved:false};map.setPointerCapture(e.pointerId);if(!street&&!planning&&!choosingTerrain()&&!$("dock").hidden&&(selected===4||lineTools[selected])&&e.button===0){const start=tile(e).split(',').map(Number);drag.brush={last:start,count:0,...lineTools[selected]};}};
map.onpointermove=e=>{if(!e.isPrimary)return;if(drag?.brush){hover=tile(e);if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>4)drag.moved=true;if(drag.moved)layRoadTo(hover.split(',').map(Number));return}if(drag){let x=e.clientX-drag.x,y=e.clientY-drag.y;if(Math.hypot(x,y)>4)drag.moved=true;if(street){camera.heading=drag.heading+x*.008;return}if(drag.moved){px=drag.px+x;py=drag.py+y}}if(!street)hover=tile(e)};
map.onpointercancel=()=>{if(drag?.brush)finishRoad();else drag=null};map.onpointerup=e=>{if(!drag||!e.isPrimary)return;if(drag.brush){const k=tile(e),hit=mapBuildingAt(e)??footprintOwners.get(k)??(isStructure(cells[k])||cells[k]===3?k:null);if(!drag.moved&&hit){drag=null;inspectBuilding(hit);draw();return}layRoadTo(k.split(',').map(Number));finishRoad();return}if(e.button!==0){drag=null;return}let moved=drag.moved;drag=null;if(moved)return;if(street){inspectStreet(e);return}let k=tile(e),msg;if(planning){pickDistrict(k);return}if(choosingTerrain()){selectTerrain(k);return}k=(selected===5?mapBuildingAt(e):null)||footprintOwners.get(k)||k;const v=cells[k];if(repairJobAt(k)?.terrain){openRecovery(k);return}if($("dock").hidden){const hit=mapBuildingAt(e)||k;if(Object.hasOwn(ruins,hit))openRecovery(hit);else inspectBuilding(hit);return}if(selected!==5){const hit=mapBuildingAt(e)??(isStructure(v)||v===3?k:null);if(hit){inspectBuilding(hit);draw();return}}const occupied=isStructure(v)||v===3||isRoute(v);
if(occupied&&selected!==5){inspectBuilding(k);return}
msg=editLot(k,debits=>{
  if(v===undefined)return '请在岛上的地块操作';
  if(Object.hasOwn(ruins,k)){
    if(repairJobAt(k)){openRecovery(k);return '施工进行中'}
    if(selected===5){delete recovery.quakeSites[k];delete ruins[k];return '废墟已清理'}
    return rebuild(k,debits);
  }
  if(v===MOUNTAIN||v===POND)return v===MOUNTAIN?'山地需先由建设公司平整':'湖面需先由建设公司填湖';
  if(selected===5){
    if(v===-1)return '这块土地已经空置';
    const demolitionLock=utilityDemolitionLock(v);
    if(demolitionLock)return names[v]+'暂不可拆除 · '+demolitionLock;
    if(fire===k){fire=null;eventNote='起火建筑已拆除'}
    cells[k]=-1;
    return '地块已清理';
  }
  if(!canBuild(v))return '地块已使用，可先拆除建筑';
  return buildStructure(k,selected,debits);
},{demolition:selected===5});
$('tip').textContent=msg;
refreshRoutes();hud();save();draw()};
$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'▶':'Ⅱ'};
let settling=false;
function beginCityDays(){
  setInterval(async()=>{
    if(paused||settling)return;
    settling=true;
    try{
      day++;completeRepair();await socialDay();
      money=Math.max(0,money+stats().income);
      produceDay();await disasterDay();hud();save();
    }finally{settling=false}
  },12000);
}


































