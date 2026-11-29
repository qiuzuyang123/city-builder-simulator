let districts=[],notices=[],districtStart=null,planning=false,located=null,eventsCollapsed=false;
function districtName(k){
  if(!k)return '';
  const [x,y]=k.split(',').map(Number);
  return districts.findLast(d=>x>=d.x1&&x<=d.x2&&y>=d.y1&&y<=d.y2)?.name||'未规划区域';
}
function locateEvent(k){
  if(cells[k]===undefined)return;
  if(street)toggleStreet();
  const [u,v]=aroundCenter(...k.split(',').map(Number),rotation);
  px=-(u-v)*W*scale;py=(170-(u+v)*H+4)*scale;
  located=k;draw();
}
function renderNotices(){
  const list=$('noticeList');list.replaceChildren();
  for(const n of notices){
    const row=document.createElement('div'),link=document.createElement('button'),dismiss=document.createElement('button');
    link.type=dismiss.type='button';link.className='noticeLink';
    const title=document.createElement('strong'),body=document.createElement('small');
    title.textContent=[n.title,districtName(n.k)].filter(Boolean).join(' · ');
    body.textContent=n.text+(n.k?' · 定位':'');link.append(title,body);
    link.onclick=()=>locateEvent(n.k);link.disabled=!n.k;
    dismiss.textContent='×';dismiss.setAttribute('aria-label','隐藏此通知');
    dismiss.onclick=()=>{notices=notices.filter(item=>item!==n);renderNotices();save()};
    row.append(link,dismiss);list.append(row);
  }
  labelTool('eventsToggle',$('events').hidden?'查看事件（'+notices.length+' 条）':'隐藏事件');
  if($('events').hidden&&notices.length)$('eventsToggle').dataset.count=notices.length;
  else delete $('eventsToggle').dataset.count;
}
function showEvent(title,text,k){
  notices.unshift({title,text,k});notices=notices.slice(0,12);
  if(!silent&&!eventsCollapsed){
    $('events').hidden=false;
    clearTimeout(noticeTimer);
    noticeTimer=setTimeout(hideEventPreview,6500);
  }
  renderNotices();
}
function setPlanning(on){
  if(!on){$('districtForm').hidden=true;$('districtToggle').setAttribute('aria-pressed','false')}
  planning=on;districtStart=null;
  $('districtName').disabled=!on;
  $('cancelDistrict').disabled=!on;
  $('newDistrict').disabled=on;
  $('districtHint').textContent=on?'填写名称，再点击区域的两个对角地块。':'选择「新建地区」开始划区。';
  updateUndoButton();
}
function openDistrictPanel(){
  $('districtForm').hidden=false;
  $('districtToggle').setAttribute('aria-pressed','true');
  renderDistrictOptions();
}
function cancelDistrictDraft(){
  setPlanning(false);
  $('districtName').value='';
  openDistrictPanel();
  draw();
}
function pickDistrict(k){
  if(cells[k]===undefined)return;
  const name=$('districtName').value.trim();
  if(!name){$('districtName').focus();return}
  if(!districtStart){districtStart=k;updateUndoButton();$('districtHint').textContent='点击另一角，确定区域范围。';return}
  const [a,b]=districtStart.split(',').map(Number),[x,y]=k.split(',').map(Number);
  const district={name,x1:Math.min(a,x),y1:Math.min(b,y),x2:Math.max(a,x),y2:Math.max(b,y)};
  districts.push(district);
  missionState.newDistricts++;
  recordUndo('新建地区 · '+name,()=>{
    districts.splice(districts.indexOf(district),1);
    missionState.newDistricts--;
    return true;
  });
  cancelDistrictDraft();renderNotices();renderMissions();save();
}
function drawDistrictTile(k){
  const name=districtName(k);
  if(name==='未规划区域'&&located!==k&&districtStart!==k)return;
  g.save();g.strokeStyle=located===k||districtStart===k?'#fff3a2':'#a3d1cb70';g.lineWidth=located===k?3:1;
  g.beginPath();g.moveTo(-32,0);g.lineTo(0,-16);g.lineTo(32,0);g.lineTo(0,16);g.closePath();g.stroke();g.restore();
}
function drawDistrictNames(){
  g.save();g.textAlign='center';g.font='bold 12px sans-serif';
  for(const d of districts){
    const [u,v]=aroundCenter((d.x1+d.x2)/2,(d.y1+d.y2)/2,rotation);
    const x=(u-v)*W,y=(u+v)*H-5;
    g.strokeStyle='#13252c';g.lineWidth=3;g.strokeText(d.name,x,y);g.fillStyle='#d6f1e0';g.fillText(d.name,x,y);
  }
  g.restore();
}
document.getElementById('districtToggle').onclick=()=>{
  if($('districtForm').hidden)openDistrictPanel();
  else{setPlanning(false);draw()}
};
document.getElementById('newDistrict').onclick=()=>{
  if(street)toggleStreet();
  setPlanning(true);
  $('districtName').focus();
};
document.getElementById('eventsToggle').onclick=()=>{
  clearTimeout(noticeTimer);eventsCollapsed=!$('events').hidden;
  $('events').hidden=eventsCollapsed;
  renderNotices();
};
for(const [id,panel,label] of [['buildToggle','dock','建造栏'],['cityToggle','cityInfo','城市信息']]){
  document.getElementById(id).onclick=()=>{
    const target=$(panel);target.hidden=!target.hidden;if(id==="cityToggle")document.querySelector("header .stats").hidden=target.hidden;labelTool(id,(target.hidden?'显示':'隐藏')+label);
  };
}





let noticeTimer;
function hideEventPreview(){
  const panel=$('events');
  if(panel.matches(':hover')||panel.contains(document.activeElement)){
    noticeTimer=setTimeout(hideEventPreview,1000);return;
  }
  panel.hidden=true;renderNotices();
}
function labelTool(id,label){
  const button=document.getElementById(id);
  button.title=label;button.setAttribute('aria-label',label);
}
function iconToolbar(){
  const icons={missionToggle:'☷',undoBuild:'↶',eventsToggle:'♧',districtToggle:'⛶',buildToggle:'⚒',cityToggle:'▤',openRecovery:'⚙',muteDialogs:'◫',rotate:'↻',enter:'♟'};
  for(const [id,icon] of Object.entries(icons)){
    const button=$(id);labelTool(id,button.getAttribute('aria-label')||button.title||button.textContent.trim());
    const symbol=document.createElement('span');symbol.setAttribute('aria-hidden','true');symbol.textContent=icon;button.replaceChildren(symbol);
  }
  labelTool('muteDialogs',silent?'显示弹窗':'隐藏弹窗');
}



