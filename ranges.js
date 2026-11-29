const serviceRadii={3:4,11:4,12:4,21:5,22:5,23:4,[STATION]:stationRoadRange,27:4,28:5,31:3,32:6,33:6,34:8,36:5,37:6,38:6,39:5,42:6,43:6,44:3,45:6,46:6,47:7,50:8,51:4,[STEEL_PROCESSING]:5};
const squareServices=new Set([...Object.keys(factoryOutput).map(Number),31,32,33,34,44]);
for(const id of Object.keys(factoryOutput))serviceRadii[id]=CONFIG.specialBuff.factoryPolluteRadius;
for(const [id,service] of Object.entries(prosperityServices))serviceRadii[id]=service.range;
function footprintDistance(source,target,square=false,targetIsFacility=true){
  const [a,b]=source.split(',').map(Number),[x,y]=target.split(',').map(Number);
  const [width,depth]=facilityFootprints[source]??[1,1];
  const [targetWidth,targetDepth]=(targetIsFacility?facilityFootprints[target]:null)??[1,1];
  const dx=Math.max(0,a-x-targetWidth+1,x-a-width+1);
  const dy=Math.max(0,b-y-targetDepth+1,y-b-depth+1);
  return square?Math.max(dx,dy):dx+dy;
}
function serviceReaches(source,target,type=cells[source],targetIsFacility=true){
  const radius=serviceRadii[type];
  if(!radius||!source||!target)return false;
  return footprintDistance(source,target,squareServices.has(type),targetIsFacility)<=radius;
}
function serviceActive(k,t){
  if(factoryOutput[t]||[21,22,28,31,32,33,34,36,37,38,39,47,STEEL_PROCESSING].includes(t))return supplies.power.has(k);
  return operatingRate(k,t)===1;
}
function nearbyServices(target,type){
  return Object.keys(cells).filter(k=>cells[k]===type&&serviceActive(k,type)&&serviceReaches(k,target,type));
}
function hasService(target,type){return nearbyServices(target,type).length>0}
