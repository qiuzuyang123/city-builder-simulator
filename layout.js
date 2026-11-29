const cityMain=document.querySelector('main');
const cityDock=document.getElementById('dock');
const toolPanels=['missions','recovery','districtForm'].map(id=>document.getElementById(id));
cityMain.append(document.getElementById('districtForm'));
function updateDockSpace(){
  const bottom=cityMain.getBoundingClientRect().bottom;
  const space=cityDock.hidden?8:bottom-cityDock.getBoundingClientRect().top+8;
  const value=Math.ceil(space)+'px';
  if(cityMain.style.getPropertyValue('--dock-space')!==value)cityMain.style.setProperty('--dock-space',value);
}
updateDockSpace();
const dockObserver=new ResizeObserver(updateDockSpace);
dockObserver.observe(cityDock);
dockObserver.observe(cityMain);
document.getElementById('startGame').onclick=()=>{
  if(gameStarted)return;
  gameStarted=true;
  document.body.classList.remove('starting');
  document.querySelector('header').inert=false;
  cityMain.inert=false;
  document.getElementById('startScreen').hidden=true;
  map.focus({preventScroll:true});
  beginCityDays();
  updateDockSpace();draw();
};
for(const panel of toolPanels){
  new MutationObserver(()=>{
    if(panel.hidden)return;
    for(const other of toolPanels){
      if(other===panel||other.hidden)continue;
      if(other.id==='districtForm')setPlanning(false);
      else other.hidden=true;
    }
  }).observe(panel,{attributes:true,attributeFilter:['hidden']});
}
document.getElementById('eventsToggle').addEventListener('click',()=>{
  if(document.getElementById('events').hidden)return;
  for(const panel of toolPanels){
    if(panel.hidden)continue;
    if(panel.id==='districtForm')setPlanning(false);
    else panel.hidden=true;
  }
});

$('resetCity').onclick=()=>replaceCity(false);
$('undoCityReset').hidden=!beforeReset;
$('undoCityReset').onclick=()=>replaceCity(true);
if(!firstVisit)$('startGame').textContent='继续游戏';
save();
try{
  if(sessionStorage.getItem(key+'-resume')==='1'){
    sessionStorage.removeItem(key+'-resume');
    $('startGame').click();
  }
}catch{}
