let missionState={claimed:[],roundCompleted:null,roundBaseline:null,newDistricts:0,harvestSales:0,repaired:0,terrainFinished:0,permitOutput:{wood:0,brick:0}};
const requiredExpansionTasks=5;
const missionsPerRound=10;
function completedExpansionTasks(){
  // Older saves recorded completed missions when the player claimed their rewards.
  return missionState.roundCompleted??=missions.filter(m=>missionState.claimed.includes(m.id)).map(m=>m.id);
}
function expansionTasks(){
  const assigned=roundMissionIds();
  const count=completedExpansionTasks().filter(id=>assigned.includes(id)).length;
  return {count,ready:count>=requiredExpansionTasks,label:'本轮任务 '+Math.min(count,requiredExpansionTasks)+' / '+requiredExpansionTasks};
}
const basicMissionIds=new Set(['streets','station','traffic','utilities','power','water','wood','brick','district','parks','reserve','budget','farms','market','produce','security','school','milkStock']);
function shuffleMissions(ids){
  const shuffled=[...ids];
  for(let i=shuffled.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];
  }
  return shuffled;
}
function roundMissionIds(){
  const ids=missions.filter(mission=>missionAvailable(mission)).map(mission=>mission.id);
  const previous=missionState.roundIds??[];
  const chosen=[...new Set(previous.filter(id=>ids.includes(id)))].slice(0,missionsPerRound);
  if(chosen.length===missionsPerRound&&chosen.length===previous.length)return previous;
  const completed=new Set(completedExpansionTasks());
  chosen.push(...ids.filter(id=>completed.has(id)&&!chosen.includes(id)).slice(0,missionsPerRound-chosen.length));
  const basics=shuffleMissions(ids.filter(id=>basicMissionIds.has(id)&&!chosen.includes(id)));
  chosen.push(...basics.slice(0,Math.max(0,7-chosen.length)));
  chosen.push(...shuffleMissions(ids.filter(id=>!chosen.includes(id))).slice(0,missionsPerRound-chosen.length));
  return missionState.roundIds=previous.length?chosen:shuffleMissions(chosen);
}
function missionAvailable(mission){
  if(mission.buildings?.some(type=>unlockNotice(type)))return false;
  if(mission.id!=='population')return true;
  const startingPopulation=missionState.roundBaseline?.population??report.population;
  return populationCapacity()-startingPopulation>=60;
}
const missions=[
  {id:'flower',title:'雨天的一束花',description:'用连续道路连接一座花店和一所医院，让居民能沿路探望朋友。',buildings:[8,12],reward:[300,10,6],progress:()=>buildingRoute(8,12)},
  ...[
    ['reading','放学后的书店',23,10,'小学','书店',320],
    ['breakfast','清晨第一炉',9,7,'面包房','咖啡馆',260],
    ['museumWalk','借一本书回家',STATION,27,'车站','图书馆',360],
    ['milkRun','鲜奶赶早班',49,24,'牧场','超市',400],
    ['dispatch','救援通道',11,12,'消防站','医院',450],
    ['parcel','办公室的包裹',25,2,'邮局','办公楼',380]
  ].map(([id,title,from,to,start,end,cash])=>({
    id,title,description:'用连续道路连接'+start+'和'+end+'。',buildings:[from,to],reward:[cash,6,6],progress:()=>buildingRoute(from,to)
  })),
  {id:'utilities',title:'灯亮了，水来了',description:'给至少 6 栋住房同时通水通电。',buildings:[POWER_PLANT,WATER_PLANT],reward:[360,8,8],progress(){
    return countLots(6,(t,k)=>[0,35].includes(t)&&supplies.power.has(k)&&supplies.water.has(k));
  }},
  {id:'produce',title:'松湾赶集',description:'本轮从城市农业库存或物流仓库手动出售共 20 份粮食或畜产品。',reward:[420,6,10],progress(){
    return {count:missionState.harvestSales,target:20,k:Object.keys(cells).find(k=>cells[k]===FARM_MARKET)};
  }},
  {id:'district',title:'给街区取个名字',description:'用「规划地区」划定并命名一个街区。',reward:[180,6,4],progress(){
    const d=districts.at(-1);
    return {count:missionState.newDistricts,target:1,k:d?[d.x1,d.y1].join():null};
  }},
  {id:'repair',title:'重新开门',description:'派建设公司的工程队完成一次震后建筑修复。',buildings:[RECOVERY_STATION],reward:[550,12,12],progress(){
    return {count:missionState.repaired,target:1,k:Object.keys(cells).find(k=>cells[k]===RECOVERY_STATION)};
  }},
  ...[
    ['streets','纵横街巷','铺设 24 格普通道路。',()=>countLots(24,t=>t===4)],
    ['station','车站启用','本轮让 1 个车站接入可通车路网。',()=>countLots(1,(t,k)=>t===STATION&&hasTrafficAccess(k)),[STATION]],
    ['traffic','新路通车','本轮让 12 格道路新接入车站路网。',()=>countLots(12,(t,k)=>trafficRoads.has(k)),[STATION]],
    ['population','新邻入住','让常住人口比本轮开始时净增 60 人。',()=>({count:report.population,target:60})],
    ['power','万家灯火','给 15 栋建筑接通电力。',()=>countLots(15,(t,k)=>isStructure(t)&&supplies.power.has(k))],
    ['water','清水到家','给 15 栋建筑接通自来水。',()=>countLots(15,(t,k)=>isStructure(t)&&supplies.water.has(k))],
    ['wood','木料交付','本轮由工厂生产 24 单位木材。',()=>({count:missionState.permitOutput.wood,target:24}),[SAWMILL]],
    ['brick','烧窑出货','本轮由工厂生产 20 单位砖块。',()=>({count:missionState.permitOutput.brick,target:20}),[BRICKWORKS]],
    ['security','安心夜归','让警务室覆盖 8 栋住房。',()=>countHomesWithService(8,[POLICE_BOX]),[POLICE_BOX]],
    ['parks','窗外见绿','让公园覆盖 8 栋住宅或公寓。',()=>countHomesWithService(8,[3])],
    ['school','就近入学','让小学覆盖 4 栋住房。',()=>countHomesWithService(4,[23]),[23]],
    ['health','社区就医','让医院覆盖 4 栋住房。',()=>countHomesWithService(4,[12]),[12]],
    ['market','就地销售','让 2 处农场或牧场接通供水并处于农贸市场收购范围内。',()=>countLots(2,(t,k)=>[48,49].includes(t)&&supplies.water.has(k)&&hasService(k,FARM_MARKET)),[FARM_MARKET,48,49]],
    ['farms','丰收在望','给 2 座农场接通自来水。',()=>countLots(2,(t,k)=>t===48&&supplies.water.has(k)),[48]],
    ['milkStock','牧场备货','让畜产品库存净增 9 份。',()=>({count:materialTotal('livestock'),target:9}),[49]],
    ['budget','城市有盈余','让每日净收入比本轮开始时增加 80。',()=>({count:report.netIncome,target:80})],
    ['reserve','建材储备','让木材库存净增 30、砖块库存净增 25。',()=>({amounts:[materialTotal('wood'),materialTotal('brick')],targets:[30,25],target:2})],
    ['earthwork','开出一块新地','由建设公司完成 1 次填湖或平整山地。',()=>({count:missionState.terrainFinished,target:1}),[RECOVERY_STATION]],
    ['crews','双队施工','同时执行 2 个本轮新派遣的施工工单。',()=>({keys:recovery.jobs.map(job=>job.k+':'+job.finish),target:2,k:recovery.jobs[0]?.k}),[RECOVERY_STATION]]
  ].map(([id,title,description,progress,buildings])=>({id,title,description,progress,buildings,reward:[240,6,6]}))
];
function countLots(target,matches){
  const keys=Object.keys(cells).filter(k=>matches(cells[k],k));
  return {keys,target,k:keys[0]};
}
function countHomesWithService(target,types){
  return countLots(target,(t,k)=>[0,35].includes(t)&&types.some(type=>hasService(k,type)));
}
function buildingRoute(from,to){
  const starts=Object.keys(cells).filter(k=>cells[k]===from);
  const ends=Object.keys(cells).filter(k=>cells[k]===to);
  const access=k=>footprintTiles(k,facilityFootprints[k]??[1,1])
    .flatMap(tile=>roadAccess(tile).map(next=>next.join()));
  function connectedEndpoints(source,destination){
    const route=[...new Set(source.flatMap(access))],seen=new Set(route);
    for(let i=0;i<route.length;i++){
      for(const next of access(route[i]))if(!seen.has(next)){seen.add(next);route.push(next)}
    }
    return destination.filter(k=>access(k).some(road=>seen.has(road)));
  }
  const keys=starts.length&&ends.length
    ?[...connectedEndpoints(starts,ends),...connectedEndpoints(ends,starts)]
    :[];
  return {keys,target:1,k:keys[0]||starts[0]||ends[0]};
}
function captureMissionBaseline(){
  const replacements={bridge:'station',tunnel:'traffic'};
  const migrate=ids=>ids?.map(id=>replacements[id]??id);
  const needsMigration=[missionState.roundIds,missionState.roundCompleted,missionState.claimed]
    .some(ids=>ids?.some(id=>Object.hasOwn(replacements,id)));
  if(needsMigration){
    missionState.roundIds=migrate(missionState.roundIds);
    missionState.roundCompleted=migrate(missionState.roundCompleted);
    missionState.claimed=migrate(missionState.claimed);
  }
  const needsDraw=missionState.roundIds!==roundMissionIds();
  const baseline=missionState.roundBaseline??={};
  let changed=needsMigration||needsDraw;
  for(const mission of missions){
    if(Object.hasOwn(baseline,mission.id))continue;
    const {keys,amounts,count}=mission.progress();
    baseline[mission.id]=keys??amounts??count;
    changed=true;
  }
  if(changed)save();
}
function roundMissionProgress(mission){
  const current=mission.progress(),baseline=missionState.roundBaseline[mission.id];
  let count,k=current.k;
  if(current.keys){
    const previous=new Set(baseline??[]);
    const fresh=current.keys.filter(key=>!previous.has(key));
    count=fresh.length;
    if(fresh.length&&mission.id!=='crews')k=fresh[0];
  }else if(current.amounts){
    count=current.amounts.filter((amount,i)=>amount-(baseline?.[i]??0)>=current.targets[i]).length;
  }else{
    count=Math.max(0,current.count-(baseline??0));
  }
  return {count,target:current.target,k};
}
function claimMission(mission){
  const completed=completedExpansionTasks();
  if(completed.includes(mission.id)||!roundMissionIds().includes(mission.id))return;
  const progress=roundMissionProgress(mission);
  if(progress.count<progress.target)return;
  const [cash,wood,brick]=mission.reward;
  completed.push(mission.id);
  money+=cash;stock.wood+=wood;stock.brick+=brick;
  recordUndo('任务奖励 · '+mission.title,()=>{
    if(money<cash||stock.wood<wood||stock.brick<brick)return false;
    completed.splice(completed.indexOf(mission.id),1);
    money-=cash;stock.wood-=wood;stock.brick-=brick;
    return true;
  });
  $('tip').textContent='已领取任务奖励 · '+mission.title;
  hud();save();
}
function renderMissions(){
  if($('missions').hidden)return;
  const list=$('missionList');list.replaceChildren();
  const permit=expansionTasks(),header=document.createElement('h3'),steps=document.createElement('p');
  header.textContent='第 '+(expansion+1)+' 次扩建 · '+permit.label;
  steps.style.whiteSpace='pre-line';
  steps.textContent='只计本轮新增成果。任选 '+requiredExpansionTasks+' 项完成并领取奖励，备齐土地费用后即可扩建。\n土地费用 ¤ '+expansionPrice().toLocaleString();
  const optional=document.createElement('h3');optional.textContent='本轮任务 · 随机抽取 '+roundMissionIds().length+' 项';
  list.append(header,steps,optional);
  for(const id of roundMissionIds()){
    const mission=missions.find(item=>item.id===id);
    const {count,target,k}=roundMissionProgress(mission),claimed=completedExpansionTasks().includes(mission.id);
    const card=document.createElement('article'),title=document.createElement('h3'),description=document.createElement('p');
    title.textContent=mission.title;description.textContent=mission.description;
    const status=document.createElement('small'),[cash,wood,brick]=mission.reward;
    status.textContent=(claimed?'已完成':Math.min(count,target)+' / '+target)+' · 奖励 ¤ '+cash+' / 木材 '+wood+' / 砖块 '+brick;
    const claim=document.createElement('button');claim.textContent=claimed?'已领取':'领取奖励';
    claim.disabled=claimed||count<target;claim.onclick=()=>claimMission(mission);
    card.append(title,description,status,claim);
    if(k){const locate=document.createElement('button');locate.textContent='地图定位';locate.onclick=()=>locateEvent(k);card.append(locate)}
    list.append(card);
  }
}
document.getElementById('missionToggle').onclick=()=>{
  const panel=$('missions');panel.hidden=!panel.hidden;renderMissions();
};
document.getElementById('expandMissions').onclick=()=>{
  $('missions').hidden=false;
  renderMissions();
};
document.getElementById('closeMissions').onclick=()=>$('missions').hidden=true;
