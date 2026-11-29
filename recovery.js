const RECOVERY_STATION=50;
const terrainOrders={
  [POND]:{name:'填湖造地',fee:210,wood:0,brick:8,days:1},
  [MOUNTAIN]:{name:'平整山地',fee:260,wood:0,brick:0,days:2}
};
let recovery={quakeSites:{},jobs:[]},selectedRepair=null,workMode=0;
function repairJobAt(k){return recovery.jobs.find(job=>job.k===k)}
function availableCrews(target=null){
  const stations=Object.keys(cells).filter(k=>cells[k]===RECOVERY_STATION);
  const idle=stations.filter(k=>!recovery.jobs.some(job=>job.station===k));
  const capacity=Math.max(0,stations.length-recovery.jobs.length);
  return idle.filter(k=>!target||serviceReaches(k,target)).slice(0,capacity);
}
function recoverySites(){return Object.keys(recovery.quakeSites).filter(k=>Object.hasOwn(ruins,k))}
function choosingTerrain(){return workMode!==0&&!$('recovery').hidden}
function selectTerrain(k){
  if(cells[k]!==workMode){
    $('terrainHint').textContent=workMode===POND?'请选择湖面。':'请选择山地。';return;
  }
  selectedRepair=k;renderRecovery();
}
function openRecovery(k){
  $('recovery').hidden=false;$('inspector').hidden=true;inspected=null;updateCoverage();
  const job=repairJobAt(k);
  if(job?.terrain){workMode=job.terrain;selectedRepair=k}
  else if(k&&Object.hasOwn(ruins,k)){workMode=0;selectedRepair=k}
  renderRecovery();
}
function repairQuote(k){
  if(workMode)return cells[k]===workMode?{...terrainOrders[workMode],terrain:workMode}:null;
  if(!recoverySites().includes(k))return null;
  const type=ruins[k],[wood,brick,steel]=materials(type,true);
  return {name:names[type]+'修复',type,wood,brick,steel,fee:Math.ceil(cost[type]*.6),days:cost[type]<=320?1:cost[type]<=800?2:3};
}
function renderRecovery(){
  if($('recovery').hidden)return;
  const sites=recoverySites(),idle=availableCrews(),list=$('repairLots');
  $('terrainHint').hidden=!workMode;
  $('terrainHint').textContent=selectedRepair&&cells[selectedRepair]===workMode
    ?'已选地块 '+selectedRepair+' · '+districtName(selectedRepair):'点击地图上的目标地块。';
  if(!workMode&&!sites.includes(selectedRepair))selectedRepair=sites[0]??null;
  list.replaceChildren();list.hidden=!!workMode;
  if(!workMode)for(const k of sites){
    const btn=document.createElement('button');btn.type='button';btn.textContent=names[ruins[k]]+' · '+districtName(k)+(repairJobAt(k)?' · 施工中':'');
    btn.setAttribute('aria-pressed',String(k===selectedRepair));
    btn.onclick=()=>{selectedRepair=k;renderRecovery()};list.append(btn);
  }
  for(const [id,mode] of [['repairMode',0],['lakeMode',POND],['hillMode',MOUNTAIN]])
    $(id).setAttribute('aria-pressed',String(workMode===mode));
  $('crew').textContent=idle.length+' 队待命 · '+recovery.jobs.length+' 队施工中';
  $('workQueue').textContent=recovery.jobs.map(job=>(job.terrain?terrainOrders[job.terrain].name:names[job.type])+'（'+districtName(job.k)+'） · 第 '+job.finish+' 天完工').join(' / ')||'暂无施工工单';
  const dispatch=$('dispatchRepair'),q=repairQuote(selectedRepair);
  dispatch.disabled=true;
  if(!q){$('quote').textContent=workMode?'选择目标地块后显示费用与工期。':'目前没有待修复的震损建筑。';return}
  const shortage=materialShortage([q.wood,q.brick,q.steel??0]);
  $('quote').textContent=q.name+'工单 · 资金 '+q.fee+' / 木材 '+q.wood+' / 砖块 '+q.brick+(q.steel?' / 钢材 '+q.steel:'')+' · 工期 '+q.days+' 天';
  if(!availableCrews(selectedRepair).length&&!repairJobAt(selectedRepair))$('quote').textContent+=' · 8 格内没有空闲施工队';
  if(shortage)$('quote').textContent+=' · '+shortage;
  if(money<q.fee)$('quote').textContent+=' · 资金不足';
  dispatch.disabled=!!repairJobAt(selectedRepair)||!availableCrews(selectedRepair).length||money<q.fee||!!shortage;
}
function dispatchRepair(){
  const k=selectedRepair,station=availableCrews(selectedRepair)[0],q=repairQuote(k);
  if(!station||repairJobAt(k)||!q||money<q.fee)return;
  const debits=[];
  if(spendMaterials([q.wood,q.brick,q.steel??0],debits))return;
  money-=q.fee;
  const original=lotState(k);
  const job={k,station,type:q.type,terrain:q.terrain,finish:day+q.days,round:expansion};
  recovery.jobs.push(job);
  startResponse('construction',station,k,job);
  showEvent('工程队出发',q.name+' · 来自建设公司（'+station+'）',k);
  recordUndo(q.name+'工单',()=>{
    const index=recovery.jobs.indexOf(job);
    if(index>=0)recovery.jobs.splice(index,1);
    else{
      if(!job.completed||cells[k]!== (job.terrain?-1:job.type)||Object.hasOwn(ruins,k)||repairJobAt(k))return false;
      restoreLot(k,original);
      if(job.counted)missionState[job.terrain?'terrainFinished':'repaired']--;
    }
    money+=q.fee;refundMaterials(debits);
    return true;
  });
  eventNote='工程队已出发 · '+q.name;hud();save();draw();
}
function completeRepair(){
  const due=recovery.jobs.filter(job=>day>=job.finish&&responseReady(startResponse('construction',job.station,job.k,job)));
  if(!due.length)return;
  for(const job of due){
    if(job.terrain){
      if(cells[job.k]!==job.terrain)continue;
      const order=terrainOrders[job.terrain];
      cells[job.k]=-1;eventNote=order.name+'已完成，地块可建造';
      if(job.round===expansion)missionState.terrainFinished++;
    }else{
      if(ruins[job.k]!==job.type)continue;
      cells[job.k]=job.type;delete ruins[job.k];delete recovery.quakeSites[job.k];
      if(job.round===expansion)missionState.repaired++;
      eventNote=names[job.type]+'已完成修复并恢复运营';
    }
    job.completed=true;
    job.counted=job.round===expansion;
    showEvent('施工完工',eventNote,job.k);recordEvent(districtName(job.k)+' · '+eventNote);
  }
  recovery.jobs=recovery.jobs.filter(job=>!due.includes(job));refreshRoutes();
}
for(const [id,mode] of [['repairMode',0],['lakeMode',POND],['hillMode',MOUNTAIN]]){
  document.getElementById(id).onclick=()=>{
    if(street)toggleStreet();
    setPlanning(false);workMode=mode;selectedRepair=null;renderRecovery();
  };
}
document.getElementById('closeRecovery').onclick=()=>document.getElementById('recovery').hidden=true;
document.getElementById('dispatchRepair').onclick=dispatchRepair;
document.getElementById('openRecovery').onclick=()=>openRecovery();



