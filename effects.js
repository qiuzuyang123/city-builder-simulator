let effectTime=0;
const collapses=new Map();
function advanceEffects(dt){
  effectTime+=dt;
  for(const [k,start] of collapses){
    if(effectTime-start>=3.8||!Object.hasOwn(ruins,k))collapses.delete(k);
  }
}
function collapsePose(k){
  if(!collapses.has(k)||!Object.hasOwn(ruins,k))return null;
  const age=effectTime-collapses.get(k);
  const drop=Math.min(1,Math.max(0,(age-.75)/1.25))**1.6;
  return {age,drop,shake:Math.sin(age*37)*(1-drop)*.034};
}
function structureHeight(type,a,b){
  return referenceModels[type]?.[1]??(shops[type]||services[type])?.[3]??(type===2?1.28+hash(a,b)*.32:.8);
}
function puff(x,y,size,color){
  g.fillStyle=color;g.beginPath();g.arc(x,y,size,0,Math.PI*2);g.fill();
}
// All dimensions are relative to one tile. Both cameras use the same effect clock.
function burningBuilding(height){
  const time=effectTime;
  for(let i=0;i<18;i++){
    const life=(time*.38+i*.381)%1;
    const x=Math.sin(i*2.3)*.17+life*.24+Math.sin(time+i)*.05;
    const y=-height-.02-life*.97;
    puff(x,y,.045+life*.16,'rgba(60,56,53,'+(.48*(1-life))+')');
  }
  const glow=g.createRadialGradient(0,-height*.63,0,0,-height*.63,.54);
  glow.addColorStop(0,'rgba(255,122,25,.55)');glow.addColorStop(1,'rgba(255,93,12,0)');
  g.fillStyle=glow;g.fillRect(-.54,-height*.63-.54,1.08,1.08);
  for(let i=0;i<11;i++){
    const x=Math.sin(i*8.6)*.24,y=-(i%3===0?height*.28:height*(.76+.11*Math.sin(i)));
    const wave=Math.sin(time*10+i),h=.23+.14*(1+wave),w=.068+.018*Math.cos(i);
    for(const [s,col] of [[1,'#ef5727'],[.68,'#ff9e2d'],[.34,'#ffe49a']]){
      g.fillStyle=col;g.beginPath();g.moveTo(x-w*s,y);
      g.quadraticCurveTo(x-w*s*1.3,y-h*s*.45,x+wave*.065*s,y-h*s);
      g.quadraticCurveTo(x+w*s*1.6,y-h*s*.35,x+w*s,y);g.closePath();g.fill();
    }
    const ember=(i*.37+time*.73)%1;
    puff(x+ember*.15,y-.25-.55*ember,.012*(1-ember)+.004,'#ffd078');
  }
}
function collapseDebris(pose){
  const t=pose.age;
  if(t<.82)return;
  for(let i=0;i<16;i++){
    const life=Math.min(1,Math.max(0,(t-.82-i%4*.12)/1.4));
    const x=Math.cos(i*2.4)*(.1+.43*life);
    const y=-.44*(1-life)-Math.sin(life*Math.PI)*.26+i%3*.02;
    g.save();g.translate(x,y);g.rotate(i+life*3);g.fillStyle=['#7a6b5c','#a3937e','#65615b'][i%3];
    g.fillRect(-.035,-.025,.075,.05);g.restore();
  }
  const dust=Math.max(0,(t-1.4)/2.4);
  if(!dust)return;
  for(let i=0;i<15;i++){
    const x=Math.sin(i*8.1)*(.16+.43*dust),y=-.07-dust*(.15+.22*hash(i,4));
    puff(x,y,.065+.14*dust,'rgba(166,150,126,'+(.48*Math.sin(Math.PI*Math.min(1,dust)) )+')');
  }
}
function isoDisaster(type,a,b,pose,burning){
  g.save();g.scale(40,40);
  if(burning)burningBuilding(structureHeight(type,a,b));
  if(pose)collapseDebris(pose);
  g.restore();
}

