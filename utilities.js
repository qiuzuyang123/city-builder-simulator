const POWER_PLANT=29,WATER_PLANT=30;
const supplies={power:new Set(),water:new Set()};
const lines={power:new Set(),water:new Set()};
let utilityLayer='';
// Required at construction, followed by retained output without power and water.
const utilityRules={
  0:[false,true,.5,1],1:[true,false,0,.4],2:[true,false,0,1],
  7:[true,false,0,.4],8:[true,false,0,.4],9:[true,false,0,.4],10:[true,false,0,.4],
  12:[true,true,0,0],13:[true,false,.5,1],17:[true,false,0,1],18:[true,false,0,1],
  21:[true,false,0,1],22:[true,false,0,1],24:[true,true,.4,.4],
  25:[true,false,.5,1],27:[true,false,.5,1],28:[true,false,.5,1],52:[true,false,0,1],53:[true,false,0,1]
};
const utilityReach={power:24,water:22};
function utilityDistances(kind,sources){
  const origins=new Set(sources.flatMap(k=>footprintTiles(k,facilityFootprints[k]??[1,1])));
  const queue=[...origins].map(k=>[k,0]),covered=new Map(queue);
  for(let i=0;i<queue.length;i++){
    const [site,steps]=queue[i];if(steps>=utilityReach[kind])continue;
    const [a,b]=site.split(',').map(Number);
    for(const [dx,dy] of directions){
      const k=[a+dx,b+dy].join();
      if(!lines[kind].has(k)||covered.has(k))continue;
      covered.set(k,steps+1);queue.push([k,steps+1]);
    }
  }
  return covered;
}
function connectedUtilityTiles(kind,sources){return new Set(utilityDistances(kind,sources).keys())}
function refreshUtilities(){
  for(const [kind,source] of [['power',POWER_PLANT],['water',WATER_PLANT]]){
    const connected=connectedUtilityTiles(kind,Object.keys(cells).filter(k=>cells[k]===source));
    // Mark connected facilities after tracing the actual lines.
    for(const [k,size] of Object.entries(facilityFootprints)){
      if(isStructure(cells[k])&&footprintTiles(k,size).some(tile=>connected.has(tile)))connected.add(k);
    }
    supplies[kind]=connected;
  }
}
function utilityRequirement(k,t){
  const rule=utilityRules[t];if(!rule)return '';
  const missing=[];
  const sites=footprintTiles(k,facilityFootprints[k]??largeFootprints[t]??[1,1]);
  if(rule[0]&&!sites.some(tile=>supplies.power.has(tile)))missing.push('供电');
  if(rule[1]&&!sites.some(tile=>supplies.water.has(tile)))missing.push('供水');
  return missing.length?'此地缺'+missing.join('和')+'，请从厂站铺线至此地块':'';
}
function operatingRate(k,t){
  const rule=utilityRules[t];if(!rule)return 1;
  return (supplies.power.has(k)?1:rule[2])*(supplies.water.has(k)?1:rule[3]);
}
function utilityHelp(t){
  const rule=utilityRules[t];if(!rule)return '';
  return ' · 建造需'+[rule[0]?'电':'',rule[1]?'水':''].join('')+' · 缺电收益 '+Math.round(rule[2]*100)+'%，缺水收益 '+Math.round(rule[3]*100)+'%';
}
function showUtilities(){
  const sites=Object.entries(cells).filter(([,t])=>utilityRules[t]);
  for(const [kind,label,required,penalty] of [['power','电网',0,2],['water','水网',1,3]]){
    const affected=sites.filter(([,t])=>utilityRules[t][required]||utilityRules[t][penalty]<1);
    const button=document.getElementById(kind+'Layer');
    button.textContent=label+' '+affected.filter(([k])=>supplies[kind].has(k)).length+'/'+affected.length;
    button.setAttribute('aria-pressed',String(utilityLayer===kind));
    button.onclick=()=>{utilityLayer=utilityLayer===kind?'':kind;showUtilities();draw()};
  }
}



