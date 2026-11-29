const streetHits=[],mapHits=[];
let inspected=null,silent=false;
let selectedWarehouse=null,selectedWarehouseGoods='wood';
try{silent=localStorage.getItem('pinebay-hide-dialogs')==='yes'}catch{}
const baseUses={0:'为居民提供住房。',1:'经营日用商品，获得商业收入。',2:'出租办公空间，获得办公收入。',3:'提供休闲绿地，改善周边生活配套。',4:'连接街区，供居民和车辆通行。',7:'供应咖啡和简餐。',8:'出售鲜花与盆栽。',9:'烘焙和销售面包。',10:'出售书籍，获得零售收入。',11:'扑灭四格内的建筑火灾。',12:'提供医疗配套，降低附近救灾支出。',13:'提供司法服务。',17:'生产木材，供建筑施工使用。',18:'烧制砖块，供建筑施工使用。'};
function inspectBuilding(k){
  if(inspected!==k)selectedWarehouse=cells[k]===WAREHOUSE?k:null;
  inspected=k;updateInspector();
}
function updateInspector(){
  const panel=document.getElementById('inspector');
  const t=cells[inspected];
  if(inspected===null||(!isStructure(t)&&!isRoute(t)&&t!==3)){panel.hidden=true;inspected=null;updateCoverage();return}
  panel.hidden=false;document.getElementById("infoRepair").hidden=t!==RECOVERY_STATION;
  $('warehouseInfo').hidden=t!==WAREHOUSE&&t!==FARM_MARKET;
  if(!$('warehouseInfo').hidden)renderWarehouseInfo();
  document.getElementById('infoName').textContent=names[t];
  const use=facility(t)?.[6]||baseUses[t]||'供居民步行和车辆通行。';
  let status='';
  if(t===4||t===STATION)status=(t===4?trafficRoads.has(inspected):hasTrafficAccess(inspected))?' 当前已通车。':' 当前未通车。';
  if(t===0||t===35)status=hasStationCoverage(inspected)?' 位于车站范围内。':' 位于车站范围外。';
  const demolitionLock=utilityDemolitionLock(t);
  if(demolitionLock)status+=' 拆除保护中 · '+demolitionLock;
  const footprint=facilityFootprints[inspected];
  document.getElementById('infoUse').textContent=use+status+(footprint?' 占地 '+footprint.join('×')+' 格。':'');
  const amount=buildingIncome(inspected,t);
  document.getElementById('infoMoney').textContent='每日净资金 '+(amount>0?'+':'')+Number(amount.toFixed(2))+' ¤';updateCoverage();positionInspector();
}
function renderWarehouseInfo(){
  const lots=warehouseLots(),list=$('warehouseLots'),select=$('warehouseGoods'),sell=$('warehouseSell');
  if(!lots.includes(selectedWarehouse))selectedWarehouse=lots[0]??null;
  const total=lots.reduce((sum,k)=>sum+warehouseLoad(warehouseStock[k]),0);
  $('warehouseLoad').textContent=lots.length?'全市仓储 '+total.toLocaleString()+' / '+(lots.length*warehouseCapacity).toLocaleString():'全市尚无物流仓库';
  const scroll=list.scrollTop;
  list.replaceChildren(...lots.map(k=>{
    const button=document.createElement('button'),load=warehouseLoad(warehouseStock[k]);
    button.type='button';
    button.textContent=districtName(k)+'（'+k+'） · '+load+' / '+warehouseCapacity+(load===warehouseCapacity?' · 已满':'');
    button.setAttribute('aria-pressed',String(k===selectedWarehouse));
    button.onclick=()=>{selectedWarehouse=k;renderWarehouseInfo()};
    return button;
  }));
  list.scrollTop=scroll;
  const inventory=warehouseStock[selectedWarehouse]??emptyWarehouse();
  select.replaceChildren(...warehouseKinds.map(kind=>new Option(
    warehouseGoods[kind][0]+' · '+inventory[kind]+' 单位',kind
  )));
  select.value=selectedWarehouseGoods;
  select.disabled=!selectedWarehouse;
  select.onchange=()=>{selectedWarehouseGoods=select.value;renderWarehouseInfo()};
  const quantity=Math.min(10,inventory[selectedWarehouseGoods]);
  sell.disabled=!quantity;
  sell.textContent=quantity?'出售 '+quantity+' 单位 · ¤ '+quantity*warehouseGoods[selectedWarehouseGoods][1]:'所选货物无库存';
  sell.onclick=()=>sellWarehouseGoods(selectedWarehouse,selectedWarehouseGoods);
  const sellAll=$('warehouseSellAll'),quote=quoteWarehouseSale(lots);
  sellAll.disabled=!quote.quantity;
  sellAll.textContent='一键出售全市仓储'+(quote.quantity?' · ¤ '+quote.payment.toLocaleString():'');
  sellAll.onclick=()=>sellWarehouseQuote(quoteWarehouseSale(warehouseLots()),'一键出售全市仓储');
  positionInspector();
}
function insideShape(points,x,y){
  let inside=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const a=points[i],b=points[j];
    if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  }
  return inside;
}
function inspectStreet(e){
  if(typeof city3D!=='undefined'&&city3D&&!city3DUnavailable){
    const k=city3D.pick(e,true);
    if(k)inspectBuilding(k);
    return;
  }
  for(let i=streetHits.length-1;i>=0;i--){
    const f=streetHits[i];if(!insideShape(f.pts,e.offsetX,e.offsetY))continue;
    if(f.hitKey&&isStructure(cells[f.hitKey]))inspectBuilding(f.hitKey);
    return;
  }
}
function mapBuildingAt(e){
  if(typeof city3D!=='undefined'&&city3D&&!city3DUnavailable)return city3D.pick(e,true);
  if(!mapHits.length)return null;
  const x=(e.offsetX-ox)/scale,y=(e.offsetY-oy)/scale;
  for(let i=mapHits.length-1;i>=0;i--){
    const h=mapHits[i];if(insideShape(h.points,x-h.x,y-h.y))return h.k;
  }
  return null;
}
function toggleSilence(){
  silent=!silent;
  try{localStorage.setItem('pinebay-hide-dialogs',silent?'yes':'no')}catch{}
  labelTool('muteDialogs',silent?'显示弹窗':'隐藏弹窗');
  if(silent){document.getElementById("recovery").hidden=true;inspected=null;updateInspector();document.getElementById("events").hidden=true;renderNotices()}
}
document.getElementById('closeInfo').onclick=()=>{inspected=null;updateInspector()};

document.getElementById('muteDialogs').onclick=toggleSilence;
function warnEvent(title,text,k){showEvent(title,text,k);if(!silent&&!eventsCollapsed&&/火情|地震/.test(title))return new Promise(done=>setTimeout(done,1300))}


document.getElementById('infoRepair').onclick=()=>openRecovery();
function positionInspector(){
  if(inspected===null)return;
  const panel=$('inspector');let x,y;
  if(typeof city3D!=='undefined'&&city3D&&!city3DUnavailable){
    const projected=city3D.inspectorPosition(inspected);
    if(!projected.visible){panel.hidden=true;return}
    ({x,y}=projected);
  }else if(street){
    const faces=streetHits.filter(f=>f.hitKey===inspected);
    if(faces.length){
      const points=faces.flatMap(f=>f.pts);
      const left=Math.min(...points.map(p=>p[0])),right=Math.max(...points.map(p=>p[0]));
      x=(left+right)/2;y=Math.min(...points.map(p=>p[1]));
    }
  }else{
    const [u,v]=aroundCenter(...footprintCenter(inspected),rotation);
    const hit=mapHits.find(h=>h.k===inspected);
    x=ox+(u-v)*W*scale;
    y=oy+((u+v)*H-4+(hit?Math.min(...hit.points.map(p=>p[1])):0))*scale;
  }
  const visible=Number.isFinite(x)&&x>=0&&x<=map.clientWidth&&y<map.clientHeight;
  panel.hidden=!visible;
  if(!visible)return;
  const width=panel.offsetWidth,left=Math.max(6,Math.min(x-width/2,map.clientWidth-width-6));
  const top=Math.max(y,panel.offsetHeight+17);
  panel.style.left=left+'px';panel.style.top=top+'px';
  panel.style.setProperty('--pin-x',Math.max(5,Math.min(width-5,x-left))+'px');
}


