function createStarterCitySave(){
  const size=10,cells={},facilityFootprints={},network=new Set(),occupied=new Set(),buildings=[];
  const roadX=4+Math.floor(Math.random()*2),roadY=4+Math.floor(Math.random()*2);
  const directions=[[1,0],[-1,0],[0,1],[0,-1]];
  const choose=list=>list[Math.floor(Math.random()*list.length)];
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const k=[x,y].join();
    const road=x===roadX||y===roadY;
    cells[k]=road?4:-1;
    if(road)network.add(k);
  }
  function place(x,y,type){
    const k=[x,y].join(),size=largeFootprints[type];
    for(const tile of footprintTiles(k,size??[1,1]))occupied.add(tile);
    cells[k]=type;
    if(size)facilityFootprints[k]=size;
    buildings.push(k);
  }
  function lots(minX,maxX,minY,maxY,frontage=2){
    const candidates=[];
    for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
      if(Math.min(Math.abs(x-roadX),Math.abs(y-roadY))<=frontage)candidates.push([x,y]);
    }
    return candidates;
  }
  function placeFrom(candidates,type){
    const available=candidates.filter(point=>cells[point]===-1&&!occupied.has(point.join()));
    place(...choose(available),type);
  }

  const utilitySites=[[0,Math.floor(Math.random()*(roadY-1))],[roadX-2,Math.floor(Math.random()*(roadY-1))]];
  const swap=Math.random()<.5;
  place(...utilitySites[0],swap?POWER_PLANT:WATER_PLANT);
  place(...utilitySites[1],swap?WATER_PLANT:POWER_PLANT);
  const station=choose([[roadX+1,roadY-1],[roadX+2,roadY-1],[roadX+1,roadY-2]]);
  place(...station,STATION);

  const neighborhood=lots(roadX+1,size-1,0,roadY-1)
    .filter(([x,y])=>Math.abs(x-station[0])+Math.abs(y-station[1])<=stationRoadRange);
  const storefronts=lots(roadX+1,size-1,1,roadY-1,1);
  for(let i=0;i<2;i++)placeFrom(storefronts,1);
  for(let i=0;i<6;i++)placeFrom(neighborhood,0);
  const industry=lots(0,roadX-1,roadY+1,size-1);
  placeFrom(industry,SAWMILL);
  placeFrom(industry,BRICKWORKS);
  const agriculture=lots(roadX+1,size-1,roadY+1,size-1);
  placeFrom(agriculture,48);
  placeFrom(agriculture,49);

  function connectUtility(k){
    const queue=[k],previous=new Map([[k,null]]);
    for(let i=0;i<queue.length;i++){
      const tile=queue[i];
      if(network.has(tile)){
        for(let next=tile;next!==null;next=previous.get(next))network.add(next);
        return;
      }
      const [x,y]=tile.split(',').map(Number);
      for(const [dx,dy] of directions){
        const next=[x+dx,y+dy].join();
        if(previous.has(next)||cells[next]===undefined)continue;
        previous.set(next,tile);queue.push(next);
      }
    }
  }
  for(const k of buildings)connectUtility(k);
  for(const k of Object.keys(cells)){
    if(cells[k]===-1&&!occupied.has(k)&&!network.has(k)&&Math.random()<.11)cells[k]=6;
  }
  const utilityTiles=[...network];
  return {
    cells,facilityFootprints,facilityLayoutVersion:1,districts:[],
    lines:{power:utilityTiles,water:utilityTiles},
    money:5000,stock:{wood:105,brick:85,steel:0,grain:24,livestock:4},
    day:1,peakPopulation:0,expansion:0,rotation:0,ruins:{},fire:null,nextEventDay:11
  };
}

