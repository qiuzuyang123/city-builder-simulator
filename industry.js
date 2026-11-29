const SAWMILL=17,BRICKWORKS=18,WAREHOUSE=28,STEEL_MILL=52,STEEL_PROCESSING=53;
const ZOO=54,BOTANICAL_GARDEN=55,MARINE_PARK=56;
const LOCAL_GOVERNMENT=57,CENTRAL_GOVERNMENT=58;
const POLICE_BOX=31;
const largeFootprints={
  2:[2,2],11:[2,2],12:[2,2],13:[2,2],21:[2,2],22:[2,2],23:[2,2],24:[2,2],27:[2,2],
  28:[2,2],29:[2,2],30:[2,2],32:[2,2],33:[2,2],34:[3,2],35:[2,2],36:[2,2],37:[3,2],
  38:[2,2],39:[2,2],40:[3,2],41:[2,2],42:[2,2],43:[2,2],45:[2,2],46:[2,2],50:[2,2],51:[2,2],
  [STEEL_MILL]:[2,2],[STEEL_PROCESSING]:[2,2],[ZOO]:[3,2],[BOTANICAL_GARDEN]:[2,2],[MARINE_PARK]:[3,3],
  [LOCAL_GOVERNMENT]:[2,2],[CENTRAL_GOVERNMENT]:[3,3]
};
const largeFacilityUnlocks=new Map([
  [2,[11,23,29,30,32,50,51,STEEL_MILL]],
  [3,[2,12,21,22,24,27,28,35,36,38,41,42,45,LOCAL_GOVERNMENT]],
  [4,[13,33,37,39,40,43,STEEL_PROCESSING,ZOO,BOTANICAL_GARDEN]],
  [5,[34,46,MARINE_PARK,CENTRAL_GOVERNMENT]]
].flatMap(([level,types])=>types.map(type=>[type,level])));
const facilityFootprints={},footprintOwners=new Map();
let facilityLayoutVersion=0;
function footprintTiles(k,[width,depth]){
  const [x,y]=k.split(',').map(Number),tiles=[];
  for(let dx=0;dx<width;dx++)for(let dy=0;dy<depth;dy++)tiles.push([x+dx,y+dy].join());
  return tiles;
}
function footprintCenter(k){
  const [x,y]=k.split(',').map(Number),[width,depth]=facilityFootprints[k]??[1,1];
  return [x+(width-1)/2,y+(depth-1)/2];
}
function setFacilityFootprint(k,size){
  if(facilityFootprints[k]){
    for(const tile of footprintTiles(k,facilityFootprints[k]))footprintOwners.delete(tile);
    delete facilityFootprints[k];
  }
  if(!size)return;
  facilityFootprints[k]=size;
  for(const tile of footprintTiles(k,size).slice(1))footprintOwners.set(tile,k);
}
function canPlaceOn(k){
  return canBuild(cells[k])&&!footprintOwners.has(k)&&!Object.hasOwn(ruins,k)&&!repairJobAt(k);
}
function facilityPlacementPreview(){
  const size=largeFootprints[selected];
  if(!size||!hover||cells[hover]===undefined||planning||choosingTerrain()||$('dock').hidden)return null;
  const keys=footprintTiles(hover,size);
  return {keys,valid:keys.every(canPlaceOn)};
}
function restoreFootprints(saved){
  for(const [k,size] of Object.entries(saved??{})){
    const expected=largeFootprints[ruins[k]??cells[k]];
    if(!expected||!Array.isArray(size)||size[0]!==expected[0]||size[1]!==expected[1])continue;
    if(footprintTiles(k,expected).slice(1).every(canPlaceOn))setFacilityFootprint(k,expected);
  }
}
function reconnectMovedFacility(kind,from,to,type,wasConnected){
  const sourceType=kind==='power'?POWER_PLANT:WATER_PLANT,movingSource=type===sourceType;
  if(!movingSource&&!wasConnected)return;
  const sources=Object.keys(cells).filter(k=>cells[k]===sourceType);
  const covered=movingSource?new Map([[from,0]]):utilityDistances(kind,sources);
  const queue=[[to,0]],previous=new Map([[to,null]]);
  for(let i=0;i<queue.length;i++){
    const [k,steps]=queue[i];
    if(covered.has(k)&&covered.get(k)+steps<=utilityReach[kind]){
      for(let tile=k;tile!==null;tile=previous.get(tile))lines[kind].add(tile);
      return;
    }
    if(steps>=utilityReach[kind])continue;
    const [x,y]=k.split(',').map(Number);
    for(const [dx,dy] of directions){
      const next=[x+dx,y+dy].join();
      if(cells[next]===undefined||previous.has(next))continue;
      previous.set(next,k);queue.push([next,steps+1]);
    }
  }
}
function migrateFacilityLayout(){
  if(facilityLayoutVersion>=1)return false;
  facilityLayoutVersion=1;
  const sites=Object.keys(cells).filter(k=>largeFootprints[ruins[k]??cells[k]]&&!facilityFootprints[k]);
  if(!sites.length)return true;
  try{
    const previous=localStorage.getItem(key);
    if(previous)localStorage.setItem(key+'-before-large-facilities',previous);
  }catch{}
  const area=k=>largeFootprints[ruins[k]??cells[k]].reduce((a,b)=>a*b);
  sites.sort((a,b)=>area(b)-area(a));
  refreshUtilities();
  let moved=0,retained=0;
  for(const source of sites){
    const type=ruins[source]??cells[source],size=largeFootprints[type];
    const anchors=Object.keys(cells).filter(k=>
      footprintTiles(k,size).every(tile=>tile===source||canPlaceOn(tile))
    );
    // Keep the existing anchor whenever possible, then prefer close, serviced sites.
    const [width,depth]=size,[sx,sy]=source.split(',').map(Number);
    const siteScore=k=>{
      const [x,y]=k.split(',').map(Number);
      return 3*(Math.abs(x+(width-1)/2-sx)+Math.abs(y+(depth-1)/2-sy))
        +Number(supplies.power.has(source)&&!supplies.power.has(k))*2
        +Number(supplies.water.has(source)&&!supplies.water.has(k))*2;
    };
    const target=anchors.includes(source)?source:anchors.sort((a,b)=>siteScore(a)-siteScore(b))[0];
    if(!target){retained++;continue}
    if(target!==source){
      cells[target]=cells[source];cells[source]=-1;
      for(const records of [ruins,recovery.quakeSites,warehouseStock,society.satisfaction,society.penalties]){
        if(!Object.hasOwn(records,source))continue;
        records[target]=records[source];delete records[source];
      }
      for(const job of recovery.jobs){
        if(job.station===source)job.station=target;
        if(job.k===source)job.k=target;
      }
      if(fire===source)fire=target;
      for(const notice of notices)if(notice.k===source)notice.k=target;
      for(const kind of Object.keys(lines))reconnectMovedFacility(kind,source,target,type,supplies[kind].has(source));
      refreshUtilities();
      moved++;
    }
    setFacilityFootprint(target,size);
  }
  const status='大型设施已按新占地布局，搬移 '+moved+' 座。';
  showEvent('城市布局已更新',status+(retained?'另有 '+retained+' 座因缺少连续用地保留原占地。':''),null);
  return true;
}
const stock={wood:24,brick:18,steel:0};
const materialInfo={wood:['木材',4],brick:['砖块',6],steel:['钢材',10]};
const warehouseGoods={...materialInfo,grain:['粮食',2],livestock:['畜产品',7]};
const materialKinds=Object.keys(materialInfo),warehouseKinds=Object.keys(warehouseGoods);
const warehouseCapacity=1000,warehouseStock={};
const factoryOutput={
  [SAWMILL]:['wood',6,21],
  [BRICKWORKS]:['brick',5,22],
  [STEEL_MILL]:['steel',4,STEEL_PROCESSING]
};
const recipes={
  0:[6,4],1:[6,7],2:[8,14,6],7:[7,6],8:[5,4],9:[6,8],10:[8,6],
  11:[8,12,3],12:[10,16,6],13:[10,14]
};
function materials(type,repair=false){
  return materialKinds.map((_,i)=>{
    const amount=recipes[type]?.[i]??0;
    return repair?Math.ceil(amount*.6):amount;
  });
}
function emptyMaterials(){return {wood:0,brick:0,steel:0}}
function emptyWarehouse(){return {...emptyMaterials(),grain:0,livestock:0}}
function warehouseLoad(inventory){return warehouseKinds.reduce((sum,kind)=>sum+(inventory?.[kind]??0),0)}
function warehouseLots(){return Object.keys(cells).filter(k=>cells[k]===WAREHOUSE)}
function materialTotal(kind){
  return stock[kind]+Object.values(warehouseStock).reduce((sum,inventory)=>sum+(inventory[kind]??0),0);
}
function materialShortage(amounts){
  const missing=materialKinds.flatMap((kind,i)=>{
    const short=amounts[i]-materialTotal(kind);
    return short>0?[materialInfo[kind][0]+' '+short]:[];
  });
  return missing.length?'材料不足，还缺'+missing.join('、'):'';
}
function spendMaterials(amounts,debits=[]){
  const error=materialShortage(amounts);
  if(error)return error;
  for(const [i,kind] of materialKinds.entries()){
    let remaining=amounts[i];
    for(const [k,inventory] of Object.entries(warehouseStock)){
      const amount=Math.min(remaining,inventory[kind]);
      if(!amount)continue;
      inventory[kind]-=amount;remaining-=amount;
      debits.push({k,kind,amount});
    }
    if(remaining){stock[kind]-=remaining;debits.push({kind,amount:remaining})}
  }
  return '';
}
function refundMaterials(debits){
  for(const {k,kind,amount} of debits){
    const inventory=cells[k]===WAREHOUSE?(warehouseStock[k]??=emptyWarehouse()):null;
    const stored=inventory?Math.min(amount,warehouseCapacity-warehouseLoad(inventory)):0;
    if(stored)inventory[kind]+=stored;
    stock[kind]+=amount-stored;
  }
}
function releaseWarehouse(k){
  const inventory=warehouseStock[k];
  if(!inventory)return;
  for(const kind of warehouseKinds)stock[kind]+=inventory[kind]??0;
  delete warehouseStock[k];
  return inventory;
}
function restoreWarehouseStock(saved){
  for(const [k,inventory] of Object.entries(saved??{})){
    if(cells[k]!==WAREHOUSE||!inventory)continue;
    const goods=Object.fromEntries(warehouseKinds.map(kind=>[kind,inventory[kind]??0]));
    if(!warehouseKinds.every(kind=>Number.isSafeInteger(goods[kind])&&goods[kind]>=0))continue;
    if(warehouseLoad(goods)<=warehouseCapacity)warehouseStock[k]=goods;
  }
}
function quoteWarehouseSale(lots,kinds=warehouseKinds,limit=Infinity){
  const entries=[];
  let quantity=0,payment=0,produce=0;
  for(const k of lots){
    if(cells[k]!==WAREHOUSE)continue;
    const goods=emptyWarehouse();
    for(const kind of kinds){
      const amount=Math.min(limit,warehouseStock[k]?.[kind]??0);
      goods[kind]=amount;
      quantity+=amount;
      payment+=amount*warehouseGoods[kind][1];
    }
    const load=warehouseLoad(goods);
    if(load)entries.push({k,goods,load});
    produce+=goods.grain+goods.livestock;
  }
  return {entries,quantity,payment,produce};
}
function sellWarehouseQuote({entries,quantity,payment,produce},label){
  if(!quantity)return;
  for(const {k,goods} of entries)
    for(const kind of warehouseKinds)warehouseStock[k][kind]-=goods[kind];
  money+=payment;missionState.harvestSales+=produce;
  recordUndo(label,()=>{
    if(money<payment||entries.some(({k,load})=>cells[k]!==WAREHOUSE||warehouseLoad(warehouseStock[k])+load>warehouseCapacity))return false;
    for(const {k,goods} of entries){
      const inventory=warehouseStock[k]??=emptyWarehouse();
      for(const kind of warehouseKinds)inventory[kind]+=goods[kind];
    }
    money-=payment;missionState.harvestSales-=produce;
    return true;
  });
  $('tip').textContent='已出售 '+quantity.toLocaleString()+' 单位货物 · 收入 ¤ '+payment.toLocaleString();
  hud();save();
}
function sellWarehouseGoods(k,kind){
  sellWarehouseQuote(quoteWarehouseSale(k?[k]:[],[kind],10),'仓库出售'+warehouseGoods[kind][0]);
}
function warehouseFullNotice(k){
  showEvent('物流仓库已满','已达 '+warehouseCapacity+' 单位。只有接入该仓且没有其他可用仓位的生产点会暂停。点击仓库可出售库存。',k);
}
function storeMarketGoods(warehouses,kind,quantity){
  let stored=0;
  for(const k of warehouses){
    const load=warehouseLoad(warehouseStock[k]);
    const amount=Math.min(quantity-stored,warehouseCapacity-load);
    if(!amount)continue;
    (warehouseStock[k]??=emptyWarehouse())[kind]+=amount;
    stored+=amount;
    if(load+amount===warehouseCapacity)warehouseFullNotice(k);
    if(stored===quantity)break;
  }
  return stored;
}
function production(commit=false){
  const output=emptyMaterials(),warehouses=warehouseLots();
  const available=new Map(warehouses.map(k=>[k,warehouseCapacity-warehouseLoad(warehouseStock[k])]));
  const previouslyFull=new Set(warehouses.filter(k=>available.get(k)===0));
  for(const [k,type] of Object.entries(cells)){
    const factory=factoryOutput[type];
    if(!factory||!serviceActive(k,type))continue;
    const [kind,base,upgrade]=factory;
    const covered=warehouses.filter(j=>serviceReaches(j,k,WAREHOUSE)).sort((a,b)=>footprintDistance(a,k)-footprintDistance(b,k));
    let remaining=base+(upgrade?3*nearbyServices(k,upgrade).length:0)+covered.filter(j=>serviceActive(j,WAREHOUSE)).length;
    if(!covered.length){
      output[kind]+=remaining;
      if(commit)stock[kind]+=remaining;
    }
    for(const j of covered){
      const amount=Math.min(remaining,available.get(j));
      if(!amount)continue;
      available.set(j,available.get(j)-amount);
      output[kind]+=amount;remaining-=amount;
      if(commit)(warehouseStock[j]??=emptyWarehouse())[kind]+=amount;
    }
  }
  if(commit){
    for(const [k,space] of available)if(!space&&!previouslyFull.has(k)){
      warehouseFullNotice(k);
    }
  }
  return output;
}
function produceDay(){
  const output=production(true);
  missionState.permitOutput.wood+=output.wood;
  missionState.permitOutput.brick+=output.brick;
}
function showStock(){
  const output=production();
  for(const kind of materialKinds)$(kind+'Stock').textContent=materialTotal(kind)+'（+'+output[kind]+'/天）';
}
function buildStructure(k,type,debits){
  if(unlockNotice(type))return unlockNotice(type);
  const footprint=largeFootprints[type];
  if(footprint&&!footprintTiles(k,footprint).every(canPlaceOn))return names[type]+'需要 '+footprint.join('×')+' 格连续可建用地';
  if(!canPlaceOn(k))return '这块土地无法建造';
  if((type===0||type===35)&&!hasStationCoverage(k,footprint))return '住宅和公寓须建在车站 '+stationRoadRange+' 格范围内';
  const missingSupply=utilityRequirement(k,type);if(missingSupply)return missingSupply;
  if(money<cost[type])return '资金不足，等待下一次税收';
  const error=spendMaterials(materials(type),debits);
  if(error)return error;
  money-=cost[type];cells[k]=type;
  if(footprint)setFacilityFootprint(k,footprint);
  return names[type]+'建造完成';
}
const FIRST_FACILITY=19,STATION=26,stationRoadRange=6;
function isRoute(t){return t===4}
// name, price, wood, brick, expansion requirement, daily net income, description, optional steel
const facilities=[
 null,
 null,
 ['木材加工中心',900,16,12,1,0,'每座使五格内每家木材厂日产量增加 3'],
 ['自动化砖窑',1200,14,22,2,0,'每座使五格内每家砖厂日产量增加 3'],
 ['小学',620,12,10,0,-5,'提供学位，每所可为最多四栋住宅各增加 2 位居民'],
 ['超市',500,8,10,0,24,'供应日常商品，每日净收入 24'],
 ['邮局',440,8,8,0,10,'提供邮政服务，每日净收入 10'],
 ['车站',220,4,3,0,-2,'开局可建。接入至少两格相连的道路即可通车，覆盖范围内可新建住宅和公寓。每日维护 2。'],
 ['图书馆',650,14,12,0,-4,'提供公共阅读空间，每日维护 4'],
 ['物流仓库',850,15,16,1,0,'收储五格内工厂的建材及农贸市场转运的农产品，每仓共 1000 单位。通电后为覆盖工厂增加 1 单位日产量。'],
 ['发电站',480,0,0,0,-6,'沿电线供电，最长 24 格 · 每日维护 6'], 
 ['自来水厂',420,0,0,0,-4,'沿水管供水，最长 22 格 · 每日维护 4']
];
function facility(t){return facilities[t-FIRST_FACILITY]}
let peakPopulation=0;
const populationGoals={9:96,8:108,7:120,11:132,23:144,10:156,2:180,24:192,25:204,12:216,27:240,13:276};
function unlockNotice(t){
  const level=Math.max(facility(t)?.[4]??0,largeFacilityUnlocks.get(t)??0,t===POLICE_BOX?1:0);
  if(expansion<level)return '扩建 '+level+' 次后解锁';
  const goal=populationGoals[t];
  if(goal&&peakPopulation<goal)return goal+' 人解锁';
  return '';
}
function utilityDemolitionLock(type){
  if(type!==POWER_PLANT&&type!==WATER_PLANT)return '';
  return unlockNotice(type);
}
function setupFacilities(){
  const labels=['','','TIMBER WORKS','INDUSTRIAL KILN','PRIMARY SCHOOL','SUPERMARKET','POST OFFICE','STATION','PUBLIC LIBRARY','LOGISTICS DEPOT','POWER STATION','WATER WORKS'];
  facilities.forEach((entry,i)=>{
    if(!entry)return;
    const [name,price,wood,brick,,,,steel=0]=entry;
    const t=i+FIRST_FACILITY;names[t]=name;cost[t]=price;recipes[t]=[wood,brick,t===35?4:steel];
    services[t]=[name,labels[i]||typeKeys[t]?.toUpperCase()||name,['#55796d','#9c6244','#577892'][i%3],t===STATION?.38:.76,0];
  });
}
function updateLocks(){
  for(const btn of $('menu').children){
    const type=Number(btn.dataset.type),lock=unlockNotice(type);
    if(!facility(type)&&!populationGoals[type]&&!largeFootprints[type])continue;
    btn.disabled=!!lock;btn.querySelector('small').textContent=lock||'¤ '+cost[type];
  }
}







