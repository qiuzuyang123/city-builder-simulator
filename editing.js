const operationHistory=[];
function recordUndo(label,revert){
  operationHistory.push({label,revert});
  updateUndoButton();
}
function updateUndoButton(){
  $('undoBuild').disabled=!districtStart&&!operationHistory.length;
}
function undoConstruction(){
  if(drag)return;
  if(planning&&districtStart){
    districtStart=null;
    $('districtHint').textContent='点击新的起点。';
    updateUndoButton();draw();return;
  }
  const operation=operationHistory.pop();
  if(!operation)return;
  if(operation.revert()){
    $('tip').textContent='已撤销 · '+operation.label;
    refreshRoutes();renderDistrictOptions();hud();save();draw();
  }else{
    $('tip').textContent='当前城市状态已变化，无法撤销 · '+operation.label;
  }
  updateUndoButton();
}
function lotState(k){
  return {cell:cells[k],ruin:ruins[k],quaked:recovery.quakeSites[k],burning:fire===k,footprint:facilityFootprints[k]};
}
function restoreLot(k,state){
  cells[k]=state.cell;
  setFacilityFootprint(k,state.footprint);
  if(state.ruin===undefined)delete ruins[k];else ruins[k]=state.ruin;
  if(state.quaked===undefined)delete recovery.quakeSites[k];else recovery.quakeSites[k]=state.quaked;
  if(fire===k)fire=null;
  if(state.burning&&!fire)fire=k;
}
function editLot(k,action,{demolition=false}={}){
  const salvageRate=.4;
  const before=lotState(k),cash=money,debits=[];
  const message=action(debits),after=lotState(k);
  if(before.cell===after.cell&&before.ruin===after.ruin)return message;
  const canSalvage=demolition&&before.ruin===undefined&&(isStructure(before.cell)||before.cell===3);
  const salvage=canSalvage?materials(before.cell).map(amount=>Math.floor(amount*salvageRate)):[0,0,0];
  if(canSalvage){
    money+=Math.floor(cost[before.cell]*salvageRate);
    materialKinds.forEach((kind,i)=>{stock[kind]+=salvage[i]});
  }
  if(!isStructure(after.cell)&&after.ruin===undefined)setFacilityFootprint(k,null);
  const transferred=before.cell===WAREHOUSE&&after.cell!==WAREHOUSE?releaseWarehouse(k):null;
  const refund=cash-money;
  recordUndo(message,()=>{
    if(cells[k]!==after.cell||ruins[k]!==after.ruin||repairJobAt(k))return false;
    if(money+refund<0||materialKinds.some((kind,i)=>stock[kind]<salvage[i]))return false;
    materialKinds.forEach((kind,i)=>{stock[kind]-=salvage[i]});
    if(after.cell===WAREHOUSE&&before.cell!==WAREHOUSE)releaseWarehouse(k);
    restoreLot(k,before);
    if(transferred){
      const restored=warehouseStock[k]=emptyWarehouse();
      for(const kind of warehouseKinds){
        restored[kind]=Math.min(stock[kind],transferred[kind]);
        stock[kind]-=restored[kind];
      }
    }
    money+=refund;refundMaterials(debits);
    return true;
  });
  const returned=materialKinds.flatMap((kind,i)=>salvage[i]?[materialInfo[kind][0]+' '+salvage[i]]:[]);
  if(refund<0)return message+' · 返还 '+['¤ '+(-refund).toLocaleString(),...returned].join('、');
  return message;
}
function renderDistrictOptions(){
  const select=$('districtList'),previous=select.value;
  select.replaceChildren(...districts.map((district,i)=>new Option(district.name,String(i))));
  select.value=districts[Number(previous)]?previous:String(districts.length-1);
  if(select.selectedIndex<0&&districts.length)select.selectedIndex=districts.length-1;
  $('removeDistrict').disabled=!districts.length;
}
function removeDistrict(){
  const i=$('districtList').selectedIndex;
  if(i<0)return;
  const [district]=districts.splice(i,1);
  recordUndo('撤销地区 · '+district.name,()=>{
    districts.splice(i,0,district);
    return true;
  });
  $('tip').textContent='已撤回地区 '+district.name;
  renderDistrictOptions();renderNotices();renderMissions();save();draw();
}
document.getElementById('undoBuild').onclick=undoConstruction;
document.getElementById('cancelDistrict').onclick=cancelDistrictDraft;
document.getElementById('removeDistrict').onclick=removeDistrict;
addEventListener('keydown',e=>{
  if(e.target.matches?.('input,textarea,[contenteditable]'))return;
  if(e.key==='Escape'&&planning&&!street){setPlanning(false);draw()}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!street){
    e.preventDefault();
    undoConstruction();
  }
});
function inspectCoverage(k){
  const type=cells[k],source=type===POWER_PLANT?'power':type===WATER_PLANT?'water':'';
  if(type===STATION)return {
    tiles:new Set(Object.keys(cells).filter(tile=>stationReaches(k,tile,false))),
    roads:connectedStationRoads([k]),
    text:'住房范围（青色） · 距车站 '+stationRoadRange+' 格\n通车道路（金色） · 沿道路最多 '+stationRoadRange+' 格'
  };
  if(source)return {tiles:connectedUtilityTiles(source,[k]),text:(source==='power'?'供电':'供水')+' · 从厂区边缘沿管线最多 '+utilityReach[source]+' 格'};
  const radius=serviceRadii[type];if(!radius)return null;
  const active=type===WAREHOUSE||serviceActive(k,type);
  const tiles=new Set(active?Object.keys(cells).filter(tile=>serviceReaches(k,tile,type,false)):[]);
  const label=factoryOutput[type]?'污染范围':type===WAREHOUSE?'收储范围':type===FARM_MARKET?'收购范围':'作用范围';
  return {tiles,text:label+' · '+radius+' 格'+(facilityFootprints[k]?'（从占地边缘算起）':'')+(active?'':' · 设施停运')};
}
let currentCoverage=null;
function updateCoverage(){
  currentCoverage=inspected!==null?inspectCoverage(inspected):null;
  $('infoRange').textContent=currentCoverage?.text||'';
}




