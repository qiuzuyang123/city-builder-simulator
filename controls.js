const lineTools={
  101:{kind:'power',price:10},102:{kind:'water',price:12},
  103:{kind:'power',price:0,erase:true},104:{kind:'water',price:0,erase:true}
};
function drawLineTile(k,a,b,kind){
  const net=lines[kind];if(!net.has(k))return;
  g.strokeStyle=supplies[kind].has(k)?(kind==='power'?'#ffe37f':'#8de4ff'):'#aa8897';
  g.lineWidth=3;g.beginPath();
  for(const [dx,dy] of directions){
    const j=[a+dx,b+dy].join();
    if(!net.has(j)&&cells[footprintOwners.get(j)||j]!== (kind==='power'?POWER_PLANT:WATER_PLANT))continue;
    const [u,v]=turn(dx,dy,rotation);g.moveTo(0,0);g.lineTo((u-v)*W/2,(u+v)*H/2);
  }
  g.stroke();g.fillStyle=g.strokeStyle;g.fillRect(-2,-2,4,4);
}
for(const [id,tool] of Object.entries(lineTools)){
  const btn=document.createElement('button'),name=tool.kind==='power'?'电线':'水管';
  btn.dataset.type=id;btn.innerHTML='<b>'+(tool.erase?'拆':'铺')+name+'</b><small>'+(tool.price?'¤ '+tool.price+'/格':'免费')+'</small>';
  btn.onclick=()=>{
    selected=Number(id);utilityLayer=tool.kind;
    for(const item of $('menu').children)item.classList.toggle('on',item===btn);
    $('tip').textContent=tool.erase?'拖过要拆除的'+name:'从厂站旁开始，拖动铺设'+name+'至目标地块';
    showUtilities();draw();
  };
  $('menu').append(btn);
}
const groups={
  '居住':[0,35],'商业':[1,2,7,8,9,10,24,39],'休闲娱乐':[3,37,40,ZOO,BOTANICAL_GARDEN,MARINE_PARK],'工业':[17,18,STEEL_MILL,21,22,STEEL_PROCESSING,28],
  '公共服务':[11,12,13,23,25,27],'农业':[48,49,51],'治安应急':[31,32,33,34,43,44,45,47,50],'市政':[36,38,41,42,46,LOCAL_GOVERNMENT,CENTRAL_GOVERNMENT],'交通':[4,26],
  '水电':[29,30,101,102,103,104],'拆除':[5]
};
for(const [label,ids] of Object.entries(groups)){
  const tab=document.createElement('button');tab.textContent=label;
  tab.onclick=()=>{
    for(const other of $('categories').children)other.setAttribute('aria-pressed',String(other===tab));
    for(const item of $('menu').children)item.hidden=!ids.includes(Number(item.dataset.type));
    if(!ids.includes(selected))$('menu').querySelector('button:not([hidden]):not(:disabled)')?.click();
    $('menu').scrollLeft=0;
  };
  $('categories').append(tab);
}
$('categories').firstChild.click();
function zoomAt(next,x,y){
  const old=z;z=Math.min(4,Math.max(.35,next));
  const ratio=z/old;
  px=(px+map.clientWidth/2-x)*ratio+x-map.clientWidth/2;
  py=(py+(map.clientHeight-90)/2-y)*ratio+y-(map.clientHeight-90)/2;
  draw();
}
map.addEventListener('wheel',e=>{
  if(street)return;e.preventDefault();zoomAt(z*Math.exp(-Math.sign(e.deltaY)*.13),e.offsetX,e.offsetY);
},{passive:false});
const fingers=new Map();let pinch=false,span=0;
function touchEvent(e){
  if(e.pointerType!=='touch'||street)return;
  if(e.type==='pointerdown')map.setPointerCapture(e.pointerId);
  if(e.type==='pointermove'&&!fingers.has(e.pointerId))return;
  if(e.type==='pointerdown'||e.type==='pointermove')fingers.set(e.pointerId,[e.offsetX,e.offsetY]);
  else fingers.delete(e.pointerId);
  if(fingers.size===2){
    const [a,b]=fingers.values(),length=Math.hypot(a[0]-b[0],a[1]-b[1]);
    if(!pinch){if(drag?.brush?.count)finishRoad();drag=null;pinch=true}
    else if(span&&length)zoomAt(z*length/span,(a[0]+b[0])/2,(a[1]+b[1])/2);
    span=length;
  }
  if(pinch){
    e.stopImmediatePropagation();span=fingers.size===2?span:0;
    if(!fingers.size)pinch=false;
  }
}
for(const event of ['pointerdown','pointermove','pointerup','pointercancel'])
  map.addEventListener(event,touchEvent,true);






