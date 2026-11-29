const referenceModels={
  0:['house',.62],1:['store',.54],2:['office',1.32],7:['cafe',.49],
  8:['florist',.51],11:['fire-station',.76],12:['hospital',.83]
};
const referenceTextures=new Map();
const facadeLoads=Object.entries(referenceModels).map(async ([id,[file]])=>{
  const image=new Image();
  image.src=file+'.jpg';
  await image.decode();
  const type=Number(id);
  referenceTextures.set(type,image);
  const button=document.querySelector('#menu button[data-type="'+id+'"]');
  if(button&&button.querySelector('canvas')?.dataset.preview!=='3d'){
    const ctx=button.querySelector('canvas').getContext('2d');
    const previous=g;
    g=ctx;ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,112,80);
    ctx.translate(56,57);ctx.scale(1.35,1.35);
    slab(0,0,24,12,4,'#92b57e','#728f64','#597553');shopIcon(ctx,type);
    ctx.restore();g=previous;
  }
});
function drawRain(w,h){
  const t=effectTime;
  g.save();g.lineWidth=1;
  for(let layer=0;layer<2;layer++){
    g.strokeStyle=layer?'rgba(206,219,237,.26)':'rgba(165,188,214,.16)';
    g.beginPath();
    for(let i=0;i<90;i++){
      const speed=layer?510:320,seed=i+layer*90;
      const y=(hash(seed,44)*h+t*speed)%(h+30)-20;
      const x=((hash(seed,47)*w-t*speed*.12)%(w+12)+w+12)%(w+12);
      g.moveTo(x,y);g.lineTo(x-1-layer,y+8+layer*7);
    }
    g.stroke();
  }
  g.restore();
}


