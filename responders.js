const responders={
  fire:{vehicle:'#b93b39',uniform:'#d5ad55',lights:['#ff5151','#ffdf9c'],label:'灭火'},
  construction:{vehicle:'#e2a43e',uniform:'#f4ad42',lights:['#ffca55','#fff1bd'],label:'施工'},
  police:{vehicle:'#3b6298',uniform:'#4d80b6',lights:['#71b9ff','#ff6b6b'],label:'现场处置'}
};
const activeResponses=new Map(),responseTiles=new Map();
let responseActors=[];
function closestResponseStation(target,types){
  return Object.keys(cells).filter(k=>types.includes(cells[k])&&serviceActive(k,cells[k])&&serviceReaches(k,target))
    .sort((a,b)=>footprintDistance(a,target)-footprintDistance(b,target))[0];
}
function responsePath(source,target,roadsOnly){
  const queue=[source],previous=new Map([[source,null]]);
  for(let i=0;i<queue.length;i++){
    const k=queue[i];
    if(k===target){
      const path=[];
      for(let step=k;step!==null;step=previous.get(step))path.push(step);
      return path.reverse();
    }
    const [x,y]=k.split(',').map(Number);
    for(const [dx,dy] of directions){
      const next=[x+dx,y+dy].join(),type=cells[next];
      if(previous.has(next)||type===undefined)continue;
      const passable=roadsOnly?isRoute(type):!footprintOwners.has(next)&&[-1,3,4,6,SAND].includes(type);
      if(!passable&&next!==target)continue;
      previous.set(next,k);queue.push(next);
    }
  }
  return null;
}
function startResponse(kind,source,target,job=null){
  if(!source)return null;
  const id=kind+':'+target,existing=activeResponses.get(id);
  if(existing?.source===source&&existing.job===job)return existing;
  const path=responsePath(source,target,true)??responsePath(source,target,false)??[source,target];
  const points=path.map(k=>k.split(',').map(Number));
  const response={kind,source,target,job,points,age:0,travel:Math.min(7,Math.max(1.6,(points.length-1)*.32))};
  activeResponses.set(id,response);
  return response;
}
function responseReady(response){
  return !response||response.age>=response.travel+2;
}
function responsePosition(response,delay=0){
  const points=response.points;
  if(points.length===1)return points[0];
  const position=Math.max(0,Math.min(1,(response.age-delay)/response.travel))*(points.length-1);
  const i=Math.min(points.length-2,Math.floor(position)),fraction=position-i;
  const [x,y]=points[i],[nx,ny]=points[i+1];
  return [x+(nx-x)*fraction,y+(ny-y)*fraction];
}
function advanceResponses(dt){
  const firefighter=fire&&closestResponseStation(fire,[FIRE_STATION]);
  if(firefighter)startResponse('fire',firefighter,fire);
  for(const job of recovery.jobs)startResponse('construction',job.station,job.k,job);
  const riots=securityRiskEnabled()?society.riots:{};
  for(const [k,riot] of Object.entries(riots)){
    if(riot.respondingFrom)startResponse('police',riot.respondingFrom,k);
  }
  responseTiles.clear();responseActors=[];
  function add(actor){
    responseActors.push(actor);
    const k=[Math.round(actor.x),Math.round(actor.y)].join();
    if(!responseTiles.has(k))responseTiles.set(k,[]);
    responseTiles.get(k).push(actor);
  }
  for(const [id,response] of activeResponses){
    const {kind,source,target,job}=response;
    if((kind==='fire'&&(fire!==target||firefighter!==source))||
      (kind==='construction'&&!recovery.jobs.includes(job))||
      (kind==='police'&&riots[target]?.respondingFrom!==source)){
      activeResponses.delete(id);continue;
    }
    response.age+=dt;
    const [x,y]=responsePosition(response),working=response.age>=response.travel;
    const approach=response.points.at(-2)??[x-1,y];
    const [targetX,targetY]=response.points.at(-1);
    const length=Math.hypot(approach[0]-targetX,approach[1]-targetY)||1;
    const pullUp=Math.max(0,Math.min(1,response.age/response.travel-.75))*2.2;
    add({x:x+pullUp*(approach[0]-targetX)/length,
      y:y+pullUp*(approach[1]-targetY)/length+.16,kind,vehicle:true,working});
    for(let i=0;i<2;i++){
      const [a,b]=responsePosition(response,.22+.16*i);
      add({x:a-.20+i*.16,y:b+.22,kind,working,crew:i});
    }
    if(working)add({x,y,kind,worksite:true,age:response.age-response.travel});
  }
  for(const k of Object.keys(riots)){
    const [x,y]=k.split(',').map(Number);
    for(let i=0;i<4;i++)add({x:x-.29+i*.14,y:y-.27+Math.sin(effectTime*4+i)*.055,crowd:true,crew:i});
  }
}
function paintResponse(actor,x,y,size){
  const style=responders[actor.kind],beat=effectTime*7+(actor.crew??0);
  g.save();g.translate(x,y);g.scale(size,size);
  if(actor.vehicle){
    g.fillStyle='#15202a';g.fillRect(-.23,-.075,.46,.07);
    g.fillStyle=style.vehicle;g.fillRect(-.24,-.19,.48,.115);
    g.fillRect(.03,-.25,.17,.09);
    g.fillStyle='#abc4cc';g.fillRect(.07,-.23,.105,.048);
    g.fillStyle='#fcdfaa';g.fillRect(.205,-.15,.035,.04);
    g.fillStyle=style.lights[Math.floor(effectTime*8)%2];g.fillRect(-.025,-.245,.09,.04);
    if(actor.kind==='fire'){
      g.fillStyle='#e8dfca';g.fillRect(-.22,-.20,.18,.022);
      for(let i=0;i<4;i++)g.fillRect(-.215+.043*i,-.205,.012,.052);
    }
    if(actor.kind==='police'){
      g.fillStyle='#d9e4ee';g.fillRect(-.21,-.145,.4,.023);
    }
    if(actor.kind==='construction'&&actor.working){
      g.strokeStyle='#efbc53';g.lineWidth=.036;g.beginPath();g.moveTo(-.12,-.18);
      g.lineTo(-.28,-.31);g.lineTo(-.44,-.13-.06*Math.sin(beat));g.stroke();
    }
  }else if(actor.worksite){
    if(actor.kind==='construction'){
      g.strokeStyle='#efc372';g.lineWidth=.022;
      g.strokeRect(-.31,-.34,.62,.34);
      g.beginPath();g.moveTo(-.31,0);g.lineTo(.31,-.34);g.moveTo(-.31,-.34);g.lineTo(.31,0);g.stroke();
      for(let i=0;i<7;i++){
        const life=(effectTime*1.7+i*.17)%1;
        puff(Math.cos(i*2.4)*life*.38,-life*.24,.014+life*.045,'rgba(225,184,116,'+(.55*(1-life))+')');
      }
    }else if(actor.kind==='fire'){
      for(let i=0;i<10;i++){
        const t=(effectTime*2+i/10)%1;
        puff(-.29+.6*t,-.11-.35*Math.sin(t*2.2),.014+t*.018,'rgba(137,220,252,'+(.85-t*.55)+')');
      }
    }else{
      g.strokeStyle='#8dc5ff';g.lineWidth=.02;g.beginPath();
      g.moveTo(-.3,-.025);g.lineTo(.3,-.025);g.stroke();
    }
    g.font='bold .15px "Microsoft YaHei", sans-serif';g.textAlign='center';
    g.fillStyle='#162731';g.fillRect(-.33,-.66,.66,.20);
    g.fillStyle='#fff1c8';g.fillText(style.label,0,-.51);
  }else{
    const step=Math.sin(beat)*.046;
    g.strokeStyle='#273c48';g.lineWidth=.037;g.beginPath();
    g.moveTo(0,-.12);g.lineTo(step,0);g.moveTo(0,-.12);g.lineTo(-step,0);g.stroke();
    g.fillStyle=actor.crowd?['#b88177','#887fb0','#b49855','#79976f'][actor.crew]:style.uniform;
    g.fillRect(-.048,-.262,.096,.145);
    puff(0,-.294,.043,'#e1b494');
    if(!actor.crowd){
      g.fillStyle=actor.kind==='police'?'#223650':'#edcb6d';g.fillRect(-.051,-.337,.102,.032);
      if(actor.working){
        g.strokeStyle=style.uniform;g.lineWidth=.028;g.beginPath();g.moveTo(.031,-.23);
        g.lineTo(.104,-.20+step);g.stroke();
      }
    }
  }
  g.restore();
}
function drawIsoResponses(k,a,b){
  for(const actor of responseTiles.get(k)||[]){
    const [u,v]=turn(actor.x-a,actor.y-b,rotation);
    paintResponse(actor,(u-v)*W,(u+v)*H,48);
  }
}
