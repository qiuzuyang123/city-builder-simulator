const residentFrames=new Map();
// Paint at a fixed resolution so the close-up and map views share the same artwork.
function residentFrame(style,frame){
  const key=style*12+frame;
  if(residentFrames.has(key))return residentFrames.get(key);
  const sprite=document.createElement('canvas');
  sprite.width=256;sprite.height=320;
  const c=sprite.getContext('2d');c.scale(2,2);c.translate(64,151);
  const witch=style===2,rain=style===1,step=Math.sin(frame*Math.PI/6);
  const hair=rain?'#d9bfb4':'#cec9e8',edge=rain?'#806f75':'#77738c',skin='#ffe0cd';
  function shape(path,fill,stroke,width=1){
    const p=new Path2D(path);
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.stroke(p)}
  }
  function oval(x,y,rx,ry,color){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*Math.PI);c.fill();
  }
  function flower(x,y){
    for(let i=0;i<5;i++)oval(x+2.2*Math.cos(i*1.257),y+2.2*Math.sin(i*1.257),1.8,2.1,'#e49a50');
    oval(x,y,1.4,1.4,'#ffe29b');
  }
  c.translate(0,witch?-8+step*2:-Math.abs(step)*1.6);
  if(witch){
    shape('M-48 -30 Q-4 -36 37 -49',null,'#966743',3);
    shape('M27 -47 Q37 -58 54 -57 L48 -52 L59 -55 Q54 -45 38 -40 L48 -41 Q38 -35 27 -43Z','#cd9c67','#8d664a');flower(28,-45);
  }
  for(let i=0;i<2;i++){
    const stride=witch?(i?4:-1):step*(i?7:-7);
    c.save();c.translate((i?5:-5)+stride,-2);
    shape('M-4 -43 Q-6 -25 -2 -5 L3 -4 Q6 -28 5 -43Z',witch?'#383444':skin,edge,.7);
    shape(witch?'M-4 -21 L5 -21 L4 -5 Q7 -2 6 0 L-6 1 Q-10 0 -4 -6Z':'M-4 -7 L4 -7 L5 -2 Q8 1 5 2 L-6 2 Q-10 1 -4 -3Z',rain?'#f2e8df':witch?'#302e38':'#403845',edge);
    c.restore();
  }
  c.save();c.rotate(step*.025);
  shape('M-13 -92 Q-18 -77 -20 -64 Q-23 -42 -33 -47 Q-31 -39 -20 -43 Q-8 -48 -6 -72 L10 -68 Q19 -43 33 -49 Q39 -52 40 -59 Q32 -53 27 -62 Q20 -89 10 -98Z',hair,edge);
  for(const x of [-16,-12,17,22])shape('M'+x+' -87 q-2 19 '+(x<0?-6:9)+' 35',null,'#f4ebfc',1.2);
  c.restore();
  if(rain){
    shape('M-13 -54 L13 -54 L15 -37 L2 -35 L0 -41 L-2 -35 L-16 -37Z','#7791a8','#52687d');
    shape('M-11 -81 Q0 -85 10 -80 L16 -45 Q4 -41 -12 -45Z','#fff0de','#b2a294');
    shape('M-9 -82 L-4 -77 L-8 -47 L-7 -34 L-21 -38 Q-17 -53 -18 -66Z','#f5d483','#bb985f');
    shape('M8 -81 L15 -78 L22 -43 L12 -38 L8 -64Z','#f3ce72','#bb985f');
    shape('M-12 -81 Q0 -89 12 -81 L5 -72 L-1 -77 L-5 -72Z','#f9eee2','#b7a9a0');
  }else{
    const cloth=witch?'#363447':'#f6edf3';
    shape('M-10 -81 Q0 -85 10 -80 L9 -65 Q12 -55 24 -39 Q19 -33 13 -36 Q7 -31 0 -35 Q-8 -31 -14 -35 Q-20 -33 -24 -39 Q-11 -56 -9 -65Z',cloth,witch?'#b39467':'#a69bae',1.3);
    for(const x of [-14,-7,5,14])shape('M'+(x*.38)+' -61 Q'+(x*.45)+' -49 '+x+' -38',null,witch?'#625771':'#d8cadb',1.4);
    shape('M-22 -40 Q-8 -35 0 -38 Q10 -35 21 -41',null,witch?'#d1ac70':'#fffafa',2.4);
    shape('M-9 -68 Q0 -65 9 -68',null,witch?'#bb9859':'#c7b7c9',2);
    if(witch)shape('M-10 -84 L9 -85 Q15 -67 31 -63 Q16 -59 1 -69 L-16 -70Z','#29293b','#bd9c6d');
    else for(const x of [-12,11]){shape('M'+x+' -77 l-5 -3 l1 6 l4 -3 l4 5 l2 -5Z','#403a49');flower(x,-76)}
  }
  for(let i=0;i<2;i++){
    c.save();c.translate(i?11:-11,-75);c.rotate((i?-1:1)*(.14+step*.16));
    shape('M-3 0 Q-5 9 -3 18 Q-1 25 2 24 Q5 22 3 18 L4 0Z',skin,'#b99596',.8);
    shape('M-4 -3 Q0 -6 4 -3 L6 8 L-5 9Z',rain?'#f6d88c':witch?'#39354a':'#fbf2f6',edge,.8);
    c.restore();
  }
  oval(0,-97,16.3,18.5,skin);
  for(const x of [-6.9,5.8]){
    oval(x,-96,3.6,3.7,'#fff8f5');oval(x-.5,-96,2.5,3.5,rain?'#98632f':'#7760ac');oval(x-1,-97.4,1,1,'#fff');
    shape('M'+(x-3.8)+' -97 q3 -4 7.4 -.6',null,'#60505e',1.3);
  }
  shape('M-2 -88 Q0 -87 2 -88',null,'#b9797c',.9);
  shape('M-17 -92 Q-22 -112 -7 -118 Q8 -124 16 -112 Q21 -102 14 -87 L11 -102 Q7 -102 3 -108 Q2 -103 -5 -100 L-4 -106 Q-9 -99 -14 -96 L-14 -88Z',hair,edge);
  shape('M-14 -106 Q-6 -118 6 -115 M0 -113 Q6 -108 10 -107',null,'#fff6fa',1.5);
  if(witch){
    shape('M-24 -111 Q-13 -115 -9 -119 Q-7 -132 5 -140 L18 -139 L12 -144 L25 -140 L14 -133 L8 -122 Q17 -117 25 -111 Q5 -106 -24 -111Z','#343244','#a28671',1.2);flower(10,-116);
  }else if(rain){
    oval(-15,-101,4,3,'#839bcb');
    shape('M20 -56 Q25 -52 24 -61 L9 -125',null,'#858990',1.5);
    shape('M-33 -115 Q-26 -135 7 -138 Q34 -141 47 -122 Q37 -126 29 -120 Q17 -125 9 -119 Q-1 -123 -11 -117 Q-22 -121 -33 -115Z','rgba(219,233,248,.43)','#dde6ed',1.3);
    shape('M-12 -118 Q-9 -131 7 -138 Q22 -134 29 -121',null,'#a3a7b0',.85);
  }else flower(14,-106);
  residentFrames.set(key,sprite);return sprite;
}
function paintResident(ctx,p,x,y,height,horizontal){
  const sprite=residentFrame(p.style,Math.floor(p.t*24)%12);
  ctx.save();ctx.translate(x,y);ctx.scale(horizontal>0?-1:1,1);
  ctx.drawImage(sprite,-height*.4,-height*151/160,height*.8,height);ctx.restore();
}
