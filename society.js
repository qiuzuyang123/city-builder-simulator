const additions=[
 ['警务室','policeBox',250,-2,'通电后为周围 3 格提供 25 治安'],
 ['派出所','policeStation',650,-5,'通电后为周围 6 格提供 50 治安'],
 ['拘留所','detentionHouse',800,-6,'通电后六格内治安增加 15'],
 ['特警总部','swatHeadquarter',1500,-12,'通电后为周围 8 格提供 70 治安'],
 ['公寓','apartment',550,24,'提供 24 人住房'],
 ['养老院','nursingHome',650,-5,'缓解周边老龄化，提高住房入住率'],
 ['体育馆','stadium',950,-8,'通电后繁荣度增加 6'],
 ['垃圾处理站','garbageStation',600,-5,'通电后六格内污染减少 60%'],
 ['酒店','hotel',750,38,'通电后繁荣度增加 4'],
 ['娱乐街','entertainmentStreet',850,42,'公园和治安配套提高收入'],
 ['税务局','taxOffice',800,-6,'通电后税收乘以 1.2'],
 ['规划局','planOffice',780,-5,'运作时扩建费用减少 10%'],
 ['应急中心','emergencyCenter',1100,-8,'延长处置窗口，降低火灾和地震损失'],
 ['防护墙','wallDefense',250,-1,'三格内骚乱影响概率降低 60%'],
 ['应急储备库','reserveHouse',650,-3,'六格内救灾资金支出减少 15%'],
 ['城市地标','cityLandmark',1600,10,'通电后繁荣度增加 10'],
 ['信号塔','signalTower',750,-4,'通电后七格内犯罪概率下降 12%'],
 ['农场','farm',380,0,'供水后每天收获 8 粮食，可出售或供牧场使用'],
 ['牧场','ranch',480,0,'供水后每天消耗 4 粮食，产出 3 畜产品'], 
 ['建设公司','recoveryStation',700,-5,'每座提供一支工程队，可修复震损建筑、填湖或平整山地'], ['农贸市场','farmMarket',560,-2,'把四格内的粮食和畜产品转入五格内的物流仓库。接入的仓库全满时，相关农场和牧场暂停产出。附近没有仓库时，农产品进入城市农业库存，可手动出售。']
];
const typeKeys={0:'residence',1:'shop',2:'office',3:'park',7:'cafe',8:'flower',9:'shop',10:'shop',11:'fireStation',12:'hospital',17:'factory',18:'factory',21:'factory',22:'factory',23:'school',24:'supermarket',26:'busStop',28:'warehouse',29:'powerStation',30:'waterPlant'};
for(const [i,[name,kind,price,income,help]] of additions.entries()){
  const id=31+i;typeKeys[id]=kind;
  facilities.push([name,price,kind==='policeBox'?2:8,kind==='policeBox'?2:6,0,income,help]);
  const r=CONFIG.buildRule[kind];
  utilityRules[id]=r?[r.needPower,r.needWater,r.powerPenalty,r.waterPenalty]:[false,true,1,0];
}
delete utilityRules[50];delete utilityRules[51];
facilities[STEEL_MILL-FIRST_FACILITY]=['钢铁厂',780,12,14,0,0,'接通电力后每天生产 4 单位钢材，供办公楼、公寓和部分公共设施施工。'];
facilities[STEEL_PROCESSING-FIRST_FACILITY]=['钢铁加工中心',1350,16,20,2,0,'通电后，五格内每座钢铁厂每天增产 3 单位钢材。',8];
typeKeys[STEEL_MILL]='factory';
const prosperityServices={
  [ZOO]:{range:5,bonus:5,facility:['动物园',1050,16,12,0,-6],utilities:[true,true,0,0]},
  [BOTANICAL_GARDEN]:{range:5,bonus:4,facility:['植物园',820,12,10,0,-4],utilities:[false,true,1,0]},
  [MARINE_PARK]:{range:6,bonus:7,facility:['海洋公园',1450,14,20,0,-8],utilities:[true,true,0,0],steel:6},
  [LOCAL_GOVERNMENT]:{range:6,bonus:6,facility:['地方政府',1280,18,22,1,-10],utilities:[true,false,0,1],steel:8},
  [CENTRAL_GOVERNMENT]:{range:9,bonus:10,facility:['中央人民政府',2600,30,36,2,-18],utilities:[true,false,0,1],steel:16}
};
for(const [id,{range,bonus,facility,utilities,steel}] of Object.entries(prosperityServices)){
  facilities[id-FIRST_FACILITY]=[
    ...facility,'正常运营时，为 '+range+' 格内的商业建筑提供 '+bonus+' 点繁荣加成。每日维护 '+(-facility[5])+'。',steel
  ];
  utilityRules[id]=utilities;
}
Object.assign(stock,{grain:0,livestock:0});
let society={riots:{},satisfaction:{},penalties:{},log:[],disasterNotices:{}},report=null;
function recordEvent(msg){society.log.unshift('第 '+day+' 天 · '+msg);society.log.length=Math.min(12,society.log.length)}
function calcAreaSecurity(map,pos,powerSet){
  let sum=0;
  for(const [kind,{radius,value}] of Object.entries(CONFIG.policeConfig.buildings)){
    if(Object.entries(map).some(([k,c])=>{
      if(c.type!==kind||!powerSet.has(k))return false;
      const [x,y]=k.split(',').map(Number);
      return serviceReaches(k,[pos.x,pos.y].join());
    }))sum+=value;
  }
  return Math.min(100,sum);
}
function survey(){
  const map={},local={},power=supplies.power;
  for(const [k,t] of Object.entries(cells))if(isStructure(t)||t===3){
    map[k]={type:typeKeys[t]||'other',pop:t===0?12:t===35?24:0};
  }
  const active=kind=>Object.entries(map).some(([k,c])=>c.type===kind&&power.has(k)&&operatingRate(k,cells[k])===1);
  const buff=getGlobalBuffs(map,power);
  
  let sec=0,poll=0,support=0,sat=0,n=0;
  const entries=Object.entries(map);
  const activeFactories=entries.filter(([k,c])=>c.type==='factory'&&serviceActive(k,cells[k])).map(([k])=>k);
  for(const [k,c] of entries){
    const [x,y]=k.split(',').map(Number),pos={x,y};
    const security=Math.max(0,calcAreaSecurity(map,pos,power)-(society.penalties[k]?.until>=day?15:0));
    const pollution=calcAreaPollution(k,activeFactories),needs=CONFIG.supportRequire[c.type]||[];
    const met=needs.filter(need=>need==='police'?security>=15:entries.some(([j,other])=>other.type===need&&serviceReaches(j,k)&&serviceActive(j,cells[j])));
    const coverage=needs.length?met.length/needs.length:1;
    const satisfaction=Math.max(0,(society.satisfaction[k]??65)-getPollutionMod(pollution).satDrop);
    local[k]={security,pollution,satisfaction,coverage,rate:(.5+.5*coverage)*Math.max(.2,security/100)*getPollutionMod(pollution).rate};
    if(needs.length){sec+=security;poll+=pollution;support+=100*coverage;sat+=satisfaction;n++}
  }
  const avg=v=>n?v/n:0;
  const residents=entries.filter(([,c])=>c.pop>0);
  const aging=residents.length?.4*residents.reduce((sum,[k,c])=>sum+(hasService(k,36)?0:c.pop),0)/residents.reduce((sum,[,c])=>sum+c.pop,0):0;
  const businesses=entries.filter(([,c])=>CONFIG.supportRequire[c.type]);
  const localBonus=businesses.reduce((sum,[k])=>{
    const serviceBonus=Object.entries(prosperityServices).reduce((bonus,[type,service])=>
      bonus+(hasService(k,Number(type))?service.bonus:0),0);
    return sum+6*hasService(k,37)+4*hasService(k,39)+10*hasService(k,46)+serviceBonus;
  },0)/Math.max(1,businesses.length);
  const prosperity=Math.min(100,avg(sec)*.35+avg(support)*.35+(100-avg(poll))*.3+localBonus);
  return {map,local,buff,active,prosperity,aging,sec:avg(sec),poll:avg(poll),sat:avg(sat),support:avg(support)};
}
const FARM_MARKET=51,MARKET_RANGE=4;
function feedRanch(required){
  if(materialTotal('grain')<required)return false;
  let remaining=required-Math.min(required,stock.grain);
  stock.grain-=required-remaining;
  for(const inventory of Object.values(warehouseStock)){
    if(!remaining)break;
    const amount=Math.min(remaining,inventory.grain);
    inventory.grain-=amount;remaining-=amount;
  }
  return true;
}
function farmDay(){
  const marketLots=Object.keys(cells).filter(k=>cells[k]===FARM_MARKET);
  const warehouses=warehouseLots();
  const storageByMarket=new Map(marketLots.map(market=>[
    market,warehouses.filter(k=>serviceReaches(k,market,WAREHOUSE))
  ]));
  const herds=[];
  for(const [k,t] of Object.entries(cells)){
    if(t!==48&&t!==49)continue;
    if(!supplies.water.has(k))continue;
    const markets=marketLots.filter(market=>serviceReaches(market,k,FARM_MARKET));
    const destinations=[...new Set(markets.flatMap(market=>storageByMarket.get(market)))];
    if(t===48){
      if(destinations.length)storeMarketGoods(destinations,'grain',8);
      else stock.grain+=8;
    }else herds.push(destinations);
  }
  for(const destinations of herds){
    const available=destinations.reduce((sum,k)=>sum+warehouseCapacity-warehouseLoad(warehouseStock[k]),0);
    const amount=destinations.length?Math.min(3,available):3;
    if(!amount||!feedRanch(Math.ceil(amount*4/3)))continue;
    if(destinations.length)storeMarketGoods(destinations,'livestock',amount);
    else stock.livestock+=amount;
  }
}
async function socialDay(){
  const r=survey(),power=supplies.power;
  if(!securityRiskEnabled())society.riots={};
  for(const [k,riot] of Object.entries(society.riots)){
    const assessment={...riot,cleared:false};
    const result=assessRiot(assessment,day,r.map,power,hasService(k,43)?2:0);
    if(assessment.cleared){
      const station=closestResponseStation(k,[31,32,33,34]);
      if(station&&riot.respondingFrom!==station){
        riot.respondingFrom=station;
        showEvent('警队出发','警车从'+names[cells[station]]+'（'+station+'）驶向现场。',k);
      }
      if(!responseReady(startResponse('police',station,k)))continue;
    }else delete riot.respondingFrom;
    await warnEvent("骚乱动态","片区（"+k+"） · "+result.msg,k);recordEvent(result.msg);
    for(const j of result.affected){
      society.satisfaction[j]=Math.max(0,(society.satisfaction[j]??65)-12);
      const penalty=society.penalties[j]??={};
      penalty.until=day+1;
    }
    if(result.expired||assessment.cleared) delete society.riots[k];
  }
  for(const k of Object.keys(ruins)){
    const [x,y]=k.split(',').map(Number),pos={x,y},log=[];
    const pending={...society.riots};trySpawnRiot(calcAreaSecurity(r.map,pos,power),pos,true,log,day,pending);if(log.length){await warnEvent("骚乱预警","废墟附近（"+k+"）即将出现骚乱",k);Object.assign(society.riots,pending)}
    log.forEach(recordEvent);
  }
  for(const [k,l] of Object.entries(r.local)){
    if(!isStructure(cells[k]))continue;
    const factory=r.map[k].type==='factory';
    if(!CONFIG.supportRequire[r.map[k].type]&&!factory)continue;
    const [x,y]=k.split(',').map(Number);
    const event=checkCrimeEvent(l.security,!power.has(k),!supplies.water.has(k),false,l.satisfaction,{x,y},society.riots,day,[],1-(1-(hasService(k,47)?.12:0))*(factory?1.6:1));
    society.satisfaction[k]=Math.max(0,Math.min(100,(society.satisfaction[k]??65)+(hasService(k,38)?1:-.03)));
    if(!event)continue;await warnEvent("治安预警","片区（"+k+"）即将发生："+event.name,k);
    recordEvent(districtName(k)+'（'+k+'） '+event.msg);
    if(event.effect==='satisfyDrop')society.satisfaction[k]=Math.max(0,society.satisfaction[k]-20);
    else{
      const penalty=society.penalties[k]??={};
      if(event.effect==='incomeZero')penalty.theft=day;
      if(event.effect==='securityDrop')penalty.until=day+1;
    }
  }
  for(const k of Object.keys(society.penalties))if(Math.max(society.penalties[k].theft||0,society.penalties[k].until||0)<day)delete society.penalties[k];
  farmDay();
}
function socialPanel(){
  const r=report;
  $('cityHealth').textContent='繁荣 '+Math.round(r.prosperity)+' · 治安 '+Math.round(r.sec)+' · 污染 '+Math.round(r.poll)+' · 满意度 '+Math.round(r.sat)+' · 配套 '+Math.round(r.support)+'% · 老龄系数 '+Math.round(r.aging*100)+'%';
  $('foodStock').textContent='可直接出售 · 粮食 '+stock.grain+' · 畜产品 '+stock.livestock;
  $('dailyLog').textContent=society.log.slice(0,5).join('\n')||'暂无治安事件';
  for(const [id,item] of [['sellGrain','grain'],['sellMilk','livestock']]){
    const price=warehouseGoods[item][1];
    $(id).textContent='卖'+warehouseGoods[item][0]+' · '+price+'/份';
    $(id).disabled=!stock[item];
    $(id).onclick=()=>{
      const qty=Math.min(10,stock[item]),payment=qty*price;
      if(!qty)return;
      stock[item]-=qty;money+=payment;
      missionState.harvestSales+=qty;
      recordUndo(item==='grain'?'出售粮食':'出售畜产品',()=>{
        if(money<payment)return false;
        money-=payment;stock[item]+=qty;
        missionState.harvestSales-=qty;
        return true;
      });
      hud();save();
    };
  }
}









