// ========== 追加到 CONFIG 全局配置（合并原有CONFIG） ==========
const CONFIG = {
  // ========== 原有保留配置 ==========
  SUPPORT_RADIUS: 4,
  dirs: [{x:0,y:-1},{x:1,y:0},{x:0,y:1},{x:-1,y:0}],
  buildRule: {
    residence: { needWater: true, needPower: false, powerPenalty: 0.5, waterPenalty: 1 },
    shop: { needWater: false, needPower: true, powerPenalty: 0, waterPenalty: 0.4 },
    cafe: { needWater: false, needPower: true, powerPenalty: 0, waterPenalty: 0.4 },
    flower: { needWater: false, needPower: true, powerPenalty: 0, waterPenalty: 0.4 },
    office: { needWater: false, needPower: true, powerPenalty: 0, waterPenalty: 1 },
    hospital: { needWater: true, needPower: true, powerPenalty: 0, waterPenalty: 0 },
    fireStation: { needWater: false, needPower: false, powerPenalty: 1, waterPenalty: 1 },
    school: { needWater: false, needPower: false, powerPenalty: 1, waterPenalty: 1 },
    park: { needWater: false, needPower: false, powerPenalty: 1, waterPenalty: 1 },
    busStop: { needWater: false, needPower: false, powerPenalty: 1, waterPenalty: 1 },
    powerStation: { needWater: false, needPower: false, powerPenalty: 1, waterPenalty: 1 },
    waterPlant: { needWater: false, needPower: false, powerPenalty: 1, waterPenalty: 1 },
    policeBox: { needWater: false, needPower: true, powerPenalty: 0, waterPenalty: 1 },
    policeStation: { needWater: false, needPower: true, powerPenalty: 0, waterPenalty: 1 },
    detentionHouse: { needWater: false, needPower: true, powerPenalty: 0, waterPenalty: 1 },
    swatHeadquarter: { needWater: false, needPower: true, powerPenalty: 0, waterPenalty: 1 },
    // ========== 新增建筑建造规则 ==========
    apartment: { needWater: true, needPower: true, powerPenalty: 0.4, waterPenalty: 0.3 },
    nursingHome: { needWater: true, needPower: true, powerPenalty: 0.5, waterPenalty: 0.4 },
    stadium: { needWater: false, needPower: true, powerPenalty: 0.6, waterPenalty: 1 },
    warehouse: { needWater: false, needPower: true, powerPenalty: 0.5, waterPenalty: 1 },
    factory: { needWater: false, needPower: true, powerPenalty: 0, waterPenalty: 1 },
    garbageStation: { needWater: true, needPower: true, powerPenalty: 0.5, waterPenalty: 0.5 },
    supermarket: { needWater: true, needPower: true, powerPenalty: 0.4, waterPenalty: 0.4 },
    hotel: { needWater: true, needPower: true, powerPenalty: 0.4, waterPenalty: 0.4 },
    entertainmentStreet: { needWater: false, needPower: true, powerPenalty: 0.5, waterPenalty: 1 },
    taxOffice: { needWater: false, needPower: true, powerPenalty: 0.5, waterPenalty: 1 },
    planOffice: { needWater: false, needPower: true, powerPenalty: 0.5, waterPenalty: 1 },
    emergencyCenter: { needWater: true, needPower: true, powerPenalty: 0, waterPenalty: 0 },
    wallDefense: { needWater: false, needPower: false, powerPenalty: 1, waterPenalty: 1 },
    reserveHouse: { needWater: true, needPower: true, powerPenalty: 0.5, waterPenalty: 0.5 },
    cityLandmark: { needWater: true, needPower: true, powerPenalty: 0, waterPenalty: 0 },
    signalTower: { needWater: false, needPower: true, powerPenalty: 0.5, waterPenalty: 1 }
  },
  supportRequire: {
    residence: ["park", "hospital", "school", "police"],
    shop: ["fireStation", "park", "police"],
    cafe: ["fireStation", "park", "police"],
    flower: ["fireStation", "park", "police"],
    office: ["fireStation", "busStop", "park", "police"],
    // 新增配套需求
    apartment: ["park", "hospital", "school", "police"],
    hotel: ["park", "police"],
    supermarket: ["fireStation", "police", "park"],
    entertainmentStreet: ["police", "fireStation"]
  },
  supportMap: {
    park: "休闲绿化",
    hospital: "医疗",
    school: "教育",
    fireStation: "安防",
    busStop: "交通",
    police: "治安"
  },
  policeConfig: {
    buildings: {
      policeBox: { radius: 3, value: 25 },
      policeStation: { radius: 6, value: 50 },
      detentionHouse: { radius: 0, value: 15 },
      swatHeadquarter: { radius: 8, value: 70 }
    },
    thresholdGood: 85,
    thresholdNormal: 30,
    thresholdBad: 15,
    rateMin: 0.2,
    rateMax: 1.1,
    riot: {
      triggerSecurityThreshold: 15,
      riotCountdownTick: 3,
      riotDamageChance: 0.35,
      riotRadius: 4
    }
  },
  crimeMultiplier: {
    noPower: 1.5,
    noWater: 1.5,
    ruinArea: 2.0,
    lowSatisfaction: 1.8
  },
  // ========== 新增全局污染、老龄化、繁荣度、特殊系数 ==========
  specialBuff: {
    factoryFireRate: 2.2,
    factoryCrimeRate: 1.6,
    factoryPolluteRadius: 3,
    factoryPolluteValue: 12,
    noGarbageSatisfactionDrop: 0.03,
    riotDefenseWall: 0.4,
    emergencyCenterRiotDelay: 2,
    emergencyCenterFireSlow: 0.5,
    emergencyCenterEarthquakeReduce: 0.3,
    landmarkGlobalBonus: 0.1,
    signalTowerCrimeReduce: 0.12,
    agingMaxPopReduce: 0.25,
    nursingHomeAgingOffset: 0.18
  },
  prosperity: {
    min:0,
    max:100
  }
}

// ========== 【新增模块1：污染系统】 ==========
function calcAreaPollution(target,activeFactories) {
  let pollution=activeFactories.filter(k=>serviceReaches(k,target)).length*CONFIG.specialBuff.factoryPolluteValue;
  if(hasService(target,38))pollution*=.4;
  return Math.min(100, Math.max(0, pollution));
}

/**
 * 污染收益&满意度倍率
 * @param {number} pollution
 * @returns {Object} {rate:number, satDrop:number}
 */
function getPollutionMod(pollution){
  const rate = Math.max(0.4, 1 - pollution / 100 * 0.5);
  const satDrop = pollution / 100 * 25;
  return {rate, satDrop};
}

// ========== 【新增模块2：老龄化系统】 ==========
/**
 * 计算城市老龄化系数
 * @param {Object} cellMap
 * @param {Set} powerSet
 * @returns {number} agingFactor 0~1
 */
function calcCityAging(cellMap, powerSet) {
  const {specialBuff} = CONFIG;
  const totalPop = countTotalPopulation(cellMap);
  if(totalPop <= 0) return 0;
  const hasNursingHome = Object.entries(cellMap).some(([k,cell])=>{
    return cell.type === "nursingHome" && powerSet.has(k);
  });
  let aging = 0.15;
  if(!hasNursingHome) aging += specialBuff.agingMaxPopReduce;
  else aging -= specialBuff.nursingHomeAgingOffset;
  aging = Math.max(0, Math.min(0.4, aging));
  return aging;
}

/**
 * 统计总人口（住宅+公寓）
 */
function countTotalPopulation(cellMap){
  let pop = 0;
  for(const [k,cell] of Object.entries(cellMap)){
    if(cell.type === "residence") pop += cell.pop ?? 4;
    if(cell.type === "apartment") pop += cell.pop ?? 12;
  }
  return pop;
}

// ========== 【新增模块3：城市繁荣度全局计算】 ==========
/**
 * 全局繁荣度 0~100
 * @param {Object} cellMap
 * @param {Set} powerSet
 * @param {number} avgSecurity
 * @param {number} avgPollution
 * @param {number} avgSupport
 * @returns {number} prosperity
 */
function calcCityProsperity(cellMap, powerSet, avgSecurity, avgPollution, avgSupport) {
  const {specialBuff} = CONFIG;
  let p = 0;
  p += avgSecurity * 0.35;
  p += avgSupport * 0.35;
  p += (100 - avgPollution) * 0.3;
  // 体育馆、商超、酒店加分
  const hasStadium = Object.entries(cellMap).some(([k,cell])=>cell.type==="stadium"&&powerSet.has(k));
  const hasHotel = Object.entries(cellMap).some(([k,cell])=>cell.type==="hotel"&&powerSet.has(k));
  if(hasStadium) p += 6;
  if(hasHotel) p += 4;
  // 城市地标全局加成
  const hasLandmark = Object.entries(cellMap).some(([k,cell])=>cell.type==="cityLandmark"&&powerSet.has(k));
  if(hasLandmark) p += 10;
  return Math.max(0, Math.min(100, p));
}

/**
 * 繁荣度全局收益倍率
 */
function getProsperityRate(prosperity){
  return 1 + prosperity / 100 * 0.15;
}

// ========== 【新增模块4：全局buff查询（税务局、信号塔、应急中心）】 ==========
function getGlobalBuffs(cellMap, powerSet){
  const {specialBuff} = CONFIG;
  let taxRate = 1;
  let crimeReduce = 0;
  let riotExtraDelay = 0;
  let fireMult = 1;
  let quakeMult = 1;
  const hasTaxOffice = Object.entries(cellMap).some(([k,cell])=>cell.type==="taxOffice"&&powerSet.has(k));
  const hasSignalTower = Object.entries(cellMap).some(([k,cell])=>cell.type==="signalTower"&&powerSet.has(k));
  const hasEmergencyCenter = Object.entries(cellMap).some(([k,cell])=>cell.type==="emergencyCenter"&&powerSet.has(k));
  if(hasTaxOffice) taxRate = 1.2;
  if(hasSignalTower) crimeReduce = specialBuff.signalTowerCrimeReduce;
  if(hasEmergencyCenter){
    riotExtraDelay = specialBuff.emergencyCenterRiotDelay;
    fireMult = specialBuff.emergencyCenterFireSlow;
    quakeMult = 1 - specialBuff.emergencyCenterEarthquakeReduce;
  }
  return {taxRate, crimeReduce, riotExtraDelay, fireMult, quakeMult};
}

function assessRiot(riotData, currentTick, cellMap, powerSet, extraDelay=0) {
  const { riot } = CONFIG.policeConfig;
  const tickElapsed = currentTick - riotData.startTick;
  const secValue = calcAreaSecurity(cellMap, riotData.center, powerSet);
  if (secValue >= riot.triggerSecurityThreshold) {
    riotData.cleared = true;
    return { expired: false, affected: [], msg: "暴乱被治安力量平息" };
  }
  const finalCountdown = riot.riotCountdownTick + extraDelay;
  if (tickElapsed < finalCountdown) {
    return { expired: false, affected: [], msg: `暴乱持续中，还剩${finalCountdown - tickElapsed}回合窗口期` };
  }
  const center=[riotData.center.x,riotData.center.y].join();
  const impactChance=riot.riotDamageChance*(hasService(center,44)?CONFIG.specialBuff.riotDefenseWall:1);
  const affected=Object.entries(cellMap).filter(([k,cell])=>
    !Object.hasOwn(CONFIG.policeConfig.buildings,cell.type)&&
    footprintDistance(center,k,true)<=riot.riotRadius&&Math.random()<impactChance
  ).map(([k])=>k);
  return { expired: true, affected, msg: "骚乱结束，受影响街区的满意度和治安短期下降" };
}

// ========== 修改checkCrimeEvent，接入全局犯罪衰减 ==========
function checkCrimeEvent(securityValue, noPower, noWater, isRuin, satisfaction, pos, riotMap, currentTick, logList, globalCrimeReduce=0) {
  if(!securityRiskEnabled()||securityValue>=CONFIG.policeConfig.thresholdBad)return null;
  let baseProb = 0.08;
  baseProb *= (1 - globalCrimeReduce);
  if(noPower) baseProb *= CONFIG.crimeMultiplier.noPower;
  if(noWater) baseProb *= CONFIG.crimeMultiplier.noWater;
  if(isRuin) baseProb *= CONFIG.crimeMultiplier.ruinArea;
  if(satisfaction < 40) baseProb *= CONFIG.crimeMultiplier.lowSatisfaction;
  trySpawnRiot(securityValue, pos, isRuin, logList, currentTick, riotMap);
  const rand = Math.random();
  if(rand > baseProb) return null;
  const eventList = [
    {name:"商铺失窃", msg:"【犯罪事件】商铺遭到偷窃，本回合收入归零", effect:"incomeZero"},
    {name:"居民闹事", msg:"【犯罪事件】片区发生骚乱，居民满意度下降20", effect:"satisfyDrop"},
    {name:"逃犯游荡", msg:"【犯罪事件】逃犯在片区游荡，本片区治安值临时-15", effect:"securityDrop"}
  ]
  const evt = eventList[Math.floor(Math.random() * eventList.length)];
  return evt;
}
function securityRiskEnabled(){return !unlockNotice(POLICE_BOX)}
function trySpawnRiot(securityValue, pos, isRuin, logList, currentTick, riotMap) {
  if(!securityRiskEnabled())return;
  if(securityValue >= CONFIG.policeConfig.riot.triggerSecurityThreshold) return;
  if(!isRuin) return;
  const riotSpawnProb = 0.18;
  if(Math.random() < riotSpawnProb){
    const riotKey = `${pos.x},${pos.y}`;
    if(!riotMap[riotKey]){
      riotMap[riotKey] = createRiotEvent(currentTick, pos);
      logList.push(`⚠️【灾后暴乱爆发】坐标【${pos.x},${pos.y}】，${CONFIG.policeConfig.riot.riotCountdownTick}回合内需要治安覆盖制止！`);
    }
  }
}
function createRiotEvent(currentTick, centerPos) {
  return {
    startTick: currentTick,
    center: { ...centerPos },
    cleared: false
  };
}




