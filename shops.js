const shops={
  1:['松湾杂货','PINE BAY SUPPLY','#516056',.77,18],
  7:['雨夜咖啡','RAINY NIGHT CAFE','#354c43',.92,24],
  8:['苔庭花房','MOSS & BLOOM','#546d48',.68,16],
  9:['金麦烘焙','GOLDEN LOAF','#955c42',.78,21],
  10:['夜航书局','NIGHTFALL BOOKS','#405461',1.07,26]
};
const textures=new Map();
function facade(type){
  if(textures.has(type))return textures.get(type);
  const [name,en,stripe,height]=shops[type],canvas=document.createElement('canvas');
  canvas.width=360;canvas.height=Math.round(height*480);
  const c=canvas.getContext('2d'),h=canvas.height,top=h-236;
  function rect(x,y,w,d,color){c.fillStyle=color;c.fillRect(x,y,w,d)}
  function oval(x,y,rx,ry,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill()}
  function plant(x,y,s){
    rect(x-12*s,y-11*s,24*s,12*s,'#554b3c');
    for(let i=0;i<17;i++)oval(x+Math.sin(i*8)*11*s,y-(13+i%5*4)*s,4*s,6*s,['#547143','#81924b','#394e37'][i%3]);
  }
  rect(0,0,360,h,'#2c2b29');
  for(let y=0;y<h;y+=9)for(let x=-20;x<360;x+=39)rect(x+y%2*19,y,36,7,['#363430','#37332f','#302e2b'][Math.abs(x+y)%3]);
  for(let y=14;y+35<top;y+=59)for(let x=36;x<340;x+=104){
    rect(x-3,y-3,65,43,'#161e22');rect(x,y,59,36,'#bc8655');rect(x+3,y,20,35,'#55504b');rect(x+34,y,3,37,'#272a2a');rect(x-5,y+37,70,4,'#565550');
  }
  rect(16,top,328,53,'#191e1f');rect(20,top+2,320,2,'#8d7855');
  c.textAlign='center';c.fillStyle='#ffe3a1';c.shadowColor='#ffc56c';c.shadowBlur=5;c.font='bold 23px Microsoft YaHei,sans-serif';c.fillText(name,180,top+28);
  c.shadowBlur=0;c.font='bold 10px Georgia';c.fillText(en,180,top+43);
  const y=top+74,light=c.createLinearGradient(0,y,0,y+125);
  light.addColorStop(0,'#9e6338');light.addColorStop(.45,'#ecc17d');light.addColorStop(1,'#795c42');
  rect(15,y,330,140,'#161e1e');rect(23,y+4,314,122,light);
  for(let row=0;row<2;row++)for(let i=0;i<9;i++){
    const x=30+i*24,base=y+77+row*37;
    if(type===8)plant(x+8,base,.6);
    else if(type===9){oval(x+8,base-4,10,5,'#c08138');rect(x+5,base-7,6,2,'#f4d19a')}
    else if(type===10){for(let j=0;j<3;j++)rect(x+j*6,base-13-j%2*5,5,13+j%2*5,['#70493e','#435a52','#e6cb89'][j])}
    else if(type===7){rect(x+3,base-8,10,7,'#efe2bd');oval(x+8,base,9,2,'#d2c8a2')}
    else rect(x+3,base-13,14,13,i%2?'#b1a574':'#b9754e');
    rect(x,base+2,25,3,'#564132');
  }
  for(const x of [49,130,214,294]){rect(x,y+2,2,18,'#534331');oval(x,y+22,9,4,'#4c4234');oval(x,y+26,5,4,'#ffdf91')}
  for(const x of [20,97,177,253,335])rect(x,y,5,134,'#343736');
  rect(263,y+85,3,15,'#f2d7a0');
  for(let i=0;i<12;i++){const x=6+i*29,col=i%2?'#e4d7b7':stripe;rect(x,top+54,29,20,col);oval(x+14.5,top+73,14.5,6,col)}
  rect(0,h-12,360,12,'#656259');plant(37,h-9,.95);plant(226,h-9,.8);
  textures.set(type,canvas);return canvas;
}
function shopIcon(ctx,type){
  const img=referenceTextures.get(type)??(services[type]?civicTexture(type):facade(type));const height=(referenceModels[type]?.[1]??(services[type]||shops[type])[3])*36;
  for(const side of [-1,1]){
    ctx.save();ctx.transform(24/img.width,side*12/img.width,0,height/img.height,side<0?0:-24,side<0?12-height:-height);
    ctx.drawImage(img,0,0);ctx.restore();
  }
  slab(0,-height,24,12,2,'#525551','#313937','#242c2c');
  slab(-4,-height-4,7,3.5,4,'#75817b','#4f5957','#414b4a');
}


