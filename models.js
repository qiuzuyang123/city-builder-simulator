/* Local coordinates in tile units: x, y, half-width, half-depth, height. */
const architecture={
  [LOCAL_GOVERNMENT]:['townHall',.73,'#bbb1a1'],
  [CENTRAL_GOVERNMENT]:['government',1.02,'#c9b4a0'],
  [ZOO]:['zoo',.48,'#9c704e'],
  [BOTANICAL_GARDEN]:['greenhouse',.52,'#9cc4ae'],
  [MARINE_PARK]:['aquarium',.59,'#4e94aa'],
  52:['kiln',.74,'#596777','stacks'],
  53:['twin',.66,'#637c81','crates'],
  51:['shelter',.4,'#bd7e58','market'],
  50:['shed',.48,'#497968','crane'],
  9:['gable',.50,'#a36c4b','oven'],10:['wing',.78,'#556a74','shelves'],
  13:['temple',.66,'#ae9e84','columns'],17:['shed',.38,'#946b48','logs'],
  18:['kiln',.42,'#a25942','chimney'],21:['twin',.53,'#667c70','logs'],
  22:['kiln',.62,'#84554c','stacks'],23:['wing',.56,'#d5af79','flag'],
  24:['shed',.43,'#69978b','canopy'],25:['gable',.42,'#54806a','mail'],
  26:['shelter',.32,'#508b9c','bench'],27:['wing',.67,'#92775f','shelves'],
  28:['shed',.57,'#708598','crates'],29:['twin',.52,'#656b77','stacks'],
  30:['tank',.36,'#739aa6','basins'],31:['gable',.34,'#637c95','beacon'],
  32:['wing',.65,'#526c8a','beacon'],33:['court',.55,'#7c8286','fence'],
  34:['tower',.78,'#495969','antenna'],35:['tower',1.18,'#ad9383','balconies'],
  36:['court',.45,'#ba9c87','garden'],37:['arena',.38,'#8eafba','pitch'],
  38:['shed',.40,'#66806a','bins'],39:['tower',1.06,'#937e90','canopy'],
  40:['twin',.53,'#99587d','neon'],41:['temple',.61,'#9eab99','clock'],
  42:['wing',.71,'#6c8899','skylight'],43:['tower',.61,'#a45948','helipad'],
  44:['wall',.35,'#788889','buttress'],45:['shed',.44,'#a69764','crates'],
  46:['spire',1.2,'#ceaf73','plinth'],47:['mast',1.13,'#7e8a98','aerial'],
  48:['farm',.3,'#c5a166','crops'],49:['ranch',.36,'#ac6758','cattle']
};
const meshes=new Map();
function buildingMesh(t){
  if(meshes.has(t))return meshes.get(t);
  const [form,h,color,feature]=architecture[t],faces=[];
  function ring(x,y,w,d,z){return [[x-w,y-d,z],[x+w,y-d,z],[x+w,y+d,z],[x-w,y+d,z]]}
  function shade(col,f){return '#'+[1,3,5].map(i=>Math.round(parseInt(col.slice(i,i+2),16)*f).toString(16).padStart(2,'0')).join('')}
  function solid(base,roof,col){
    for(let i=0;i<base.length;i++){const j=(i+1)%base.length;faces.push([[base[i],base[j],roof[j],roof[i]],shade(col,[.72,.9,.83,.65][i%4])])}
    faces.push([roof,col]);
  }
  function box(x,y,w,d,z,height,col){solid(ring(x,y,w,d,z),ring(x,y,w,d,z+height),col)}
  function drum(x,y,r,z,height,col,top=r){
    const circle=(radius,level)=>Array.from({length:10},(_,i)=>[x+radius*Math.cos(i*Math.PI/5),y+radius*Math.sin(i*Math.PI/5),level]);
    solid(circle(r,z),circle(top,z+height),col);
  }
  function hall(x,y,w,d,height,windows=true){
    box(x,y,w,d,0,height,color);box(x,y,w+.012,d+.012,height,.025,'#647276');
    if(windows)for(let level=.09;level+.045<height;level+=.16)for(let i=-1;i<=1;i++){
      box(x+i*w*.6,y+d+.005,w*.17,.006,level,.065,'#e2c391');
      box(x+w+.005,y+i*d*.6,.006,d*.17,level,.065,'#9ab9bf');
    }
  }
  function smallTree(x,y){
    drum(x,y,.018,.025,.16,'#826548');
    drum(x,y,.075,.11,.20,'#558062',.008);
  }
  box(0,0,.44,.43,0,.025,['farm','ranch','court','zoo','greenhouse'].includes(form)?'#798b60':'#777e79');
  switch(form){
    case 'townHall':{
      hall(0,-.12,.31,.19,.47);
      hall(0,-.12,.095,.103,.66);
      box(0,-.12,.12,.12,.66,.04,'#647a75');
      solid(ring(0,-.12,.12,.12,.70),ring(0,-.12,.015,.015,h),'#6b827b');
      box(0,-.012,.043,.012,.533,.083,'#e0cfab');
      box(0,.19,.21,.14,.027,.041,'#c6bcad');
      for(const x of [-.17,-.056,.056,.17])drum(x,.192,.021,.064,.25,'#e3d6bf');
      box(0,.192,.226,.094,.315,.039,'#d4c8b3');
      box(0,.082,.046,.015,.067,.14,'#57727b');
      smallTree(-.33,.23);smallTree(.33,.23);
      break;
    }
    case 'government':{
      hall(-.287,-.11,.111,.21,.48);
      hall(.287,-.11,.111,.21,.48);
      hall(0,-.16,.195,.175,.76);
      box(0,-.16,.162,.14,.76,.08,'#b39d84');
      box(0,-.16,.152,.135,.84,.036,'#70847e');
      box(0,-.16,.007,.008,.875,h-.875,'#e4d4b7');
      box(.055,-.16,.056,.006,.936,.065,'#bb5d50');
      for(let step=0;step<3;step++){
        box(0,.228-step*.028,.25-step*.018,.13-step*.021,.026+step*.022,.02,'#c7b4a0');
      }
      for(const x of [-.161,-.097,-.032,.032,.097,.161])drum(x,.145,.017,.08,.34,'#eddbbe');
      box(0,.143,.215,.077,.421,.047,'#d5c6ad');
      box(0,.145,.177,.07,.468,.09,'#c2ad92');
      for(const x of [-.335,.335]){
        box(x,.23,.066,.107,.027,.032,'#8a9c70');smallTree(x,.23);
      }
      break;
    }
    case 'zoo':{
      box(0,-.055,.37,.28,.025,.022,'#ac986e');
      box(0,.30,.12,.13,.028,.016,'#cfba92');
      for(const x of [-.39,.39]){
        box(x,-.075,.018,.265,.135,.025,'#8b694d');
        for(const y of [-.30,-.09,.15])box(x,y,.018,.020,.025,.17,'#d1aa79');
      }
      for(const x of [-.25,.25]){
        box(x,.185,.10,.018,.128,.023,'#8b694d');
        box(x,.185,.014,.019,.026,.14,'#c89d6b');
      }
      box(-.28,-.19,.10,.11,.025,.16,'#a57b57');
      solid(ring(-.28,-.19,.12,.13,.185),ring(-.28,-.19,.12,.007,.27),'#6b4f3f');
      for(const x of [.16,.23])for(const y of [-.07,.045])box(x,y,.012,.014,.05,.105,'#d6aa5c');
      box(.195,-.014,.046,.081,.145,.067,'#d9aa59');
      box(.192,.055,.024,.025,.185,.25,'#dcac56');
      box(.192,.078,.032,.047,.415,.052,'#e8bc72');
      for(const x of [.176,.207])box(x,.073,.007,.008,.46,.024,'#845b45');
      box(.148,.03,.007,.02,.20,.045,'#9f704c');
      box(.0,.205,.105,.025,.26,.058,'#a77c4b');
      for(const x of [-.095,.095])box(x,.20,.018,.019,.025,.25,'#cfaa72');
      smallTree(-.28,.06);smallTree(.29,-.25);
      break;
    }
    case 'greenhouse':{
      const roofBase=ring(0,-.085,.30,.24,.302);
      const roofRidge=ring(0,-.085,.016,.24,h);
      box(0,-.085,.296,.237,.035,.265,color);
      solid(roofBase,roofRidge,'#70a58f');
      for(const y of [-.32,-.20,-.08,.04,.15]){
        for(const x of [-.298,.298])box(x,y,.012,.010,.045,.27,'#dae0c7');
        box(0,y,.012,.010,.49,.035,'#d9e6ca');
        for(const side of [-1,1]){
          const a=[side*.31,y-.006,.30],b=[side*.31,y+.006,.30];
          const c=[0,y+.006,.53],d=[0,y-.006,.53];
          faces.push([[a,b,c,d],'#d7e5d2']);
        }
      }
      for(const x of [-.29,-.145,0,.145,.29])box(x,.155,.009,.012,.04,.27,'#e0e5cc');
      box(0,.206,.062,.018,.053,.15,'#427663');
      box(0,.31,.12,.129,.026,.011,'#d0ba9a');
      for(const x of [-.27,.27]){
        box(x,.29,.083,.082,.026,.043,'#a8876d');
        for(let i=0;i<4;i++)drum(x+(i%2-.5)*.059,.27+Math.floor(i/2)*.048,.027,.068,.047,
          ['#e5adbd','#efd29a','#bb8cbd','#d691a3'][i],.018);
      }
      break;
    }
    case 'aquarium':{
      drum(0,-.08,.32,.025,.31,color,.29);
      drum(0,-.08,.305,.335,.11,'#86bec8',.25);
      drum(0,-.08,.255,.445,.14,'#a8d8db',.075);
      drum(0,-.08,.078,.575,.016,'#dbeddf');
      box(0,.22,.23,.104,.026,.082,'#c0cace');
      box(0,.233,.17,.078,.105,.155,'#397d98');
      for(const x of [-.12,0,.12])box(x,.314,.009,.008,.114,.135,'#b8dbe2');
      box(0,.252,.209,.110,.259,.036,'#dce9dc');
      for(const x of [-.31,.31]){
        drum(x,.27,.091,.025,.084,'#a8c9ce');
        drum(x,.27,.073,.109,.004,'#529cb6');
        drum(x,.27,.012,.112,.068,'#c4e4e5',.007);
      }
      for(const y of [-.24,-.11,.02])box(.31,y,.009,.039,.15,.125,'#bae4dd');
      break;
    }
    case 'farm':case 'ranch':hall(-.22,-.21,.14,.13,h);solid(ring(-.22,-.21,.16,.15,h),ring(-.22,-.21,.16,.009,h+.09),'#91584d');break;
    case 'mast':case 'spire':drum(0,0,.24,0,.14,color);drum(0,0,.14,.14,h-.14,color,.018);break;
    case 'tank':hall(-.2,-.2,.16,.17,h);break;
    case 'wall':box(0,0,.41,.085,0,h,color);break;
    case 'shelter':for(const x of [-.29,.29])box(x,0,.016,.017,0,h,'#637579');box(0,0,.34,.14,h,.035,color);break;
    case 'arena':drum(0,0,.39,0,h,color,.42);break;
    case 'twin':hall(-.20,-.03,.16,.29,h);hall(.16,-.10,.14,.22,h*.77);break;
    case 'wing':case 'court':hall(-.2,-.02,.13,.32,h);hall(.06,-.21,.23,.12,h*.75);break;
    case 'tower':hall(0,0,.32,.28,h*.28);hall(-.04,-.03,.22,.21,h);break;
    case 'temple':hall(0,-.12,.29,.20,h);solid(ring(0,0,.36,.35,h),ring(0,0,.35,.01,h+.12),'#a69981');break;
    case 'kiln':drum(-.12,-.10,.24,0,h,color,.18);break;
    default:hall(0,-.10,.32,.22,h);solid(ring(0,-.1,.34,.24,h),ring(0,-.1,.34,.01,h+.11),'#6f7774');
  }
  const row=(n,fn)=>{for(let i=0;i<n;i++)fn(i)};
  switch(feature){
    case 'crane':box(.26,.21,.028,.03,0,.78,'#cba250');box(.07,.21,.22,.026,.77,.05,'#d4ae5b');box(-.14,.21,.007,.007,.56,.22,'#49535a');break;
    case 'logs':case 'crates':row(4,i=>box(-.27+i*.16,.25,.063,.10,0,i%2?.10:.16,feature==='logs'?'#bb925f':'#aa8863'));break;
    case 'chimney':case 'stacks':row(feature==='stacks'?2:1,i=>{drum(.19,.15-i*.34,.063,0,h+.24,'#9b6e59');drum(.19,.15-i*.34,.065,h+.16,.04,'#d9cdbb')});break;
    case 'oven':drum(.23,.2,.12,0,.28,'#b68160',.06);break;
    case 'columns':row(4,i=>drum(-.27+i*.18,.23,.035,0,h,'#e0d0b4'));break;
    case 'flag':case 'beacon':case 'antenna':case 'aerial':box(.20,.18,.014,.014,0,h+.16,'#83939b');box(.20,.18,.065,.028,h+.13,.04,feature==='flag'?'#d47c56':'#73b4cf');if(feature==='aerial')row(3,i=>box(0,0,.13-i*.025,.023,.55+i*.19,.025,'#d4dce0'));break;
    case 'basins':row(2,i=>{drum(.19,-.19+i*.4,.16,0,.19,'#8fa3a3');drum(.19,-.19+i*.4,.14,.19,.002,'#66a4ac')});break;
    case 'fence':case 'cattle':row(7,i=>box(-.36+i*.12,.36,.013,.015,0,.13,'#bdac8d'));box(0,.36,.38,.012,.08,.02,'#cdbb97');if(feature==='cattle')row(3,i=>{box(-.18+i*.16,.12,.065,.036,.04,.064,'#e2d9c7');box(-.12+i*.16,.12,.027,.032,.09,.045,'#594f47')});break;
    case 'crops':row(6,i=>box(-.34+i*.13,.15,.037,.19,.025,.05,i%2?'#c6a855':'#879849'));break;
    case 'pitch':box(0,0,.25,.15,h,.008,'#64916a');box(0,0,.006,.15,h+.01,.005,'#eee5ca');break;
    case 'shelves':case 'balconies':row(3,i=>box(0,feature==='balconies'?.19:-.09,.21,.055,h*(.25+i*.22),.035,'#c2b49e'));break;
    case 'helipad':box(-.04,-.03,.14,.14,h+.03,.012,'#537571');for(const x of [-.06,.06])box(x,-.03,.016,.08,h+.043,.005,'#eae4c2');box(0,-.03,.06,.014,h+.043,.005,'#eae4c2');break;
    case 'garden':case 'bins':row(3,i=>drum(-.1+i*.14,.23,.06,.02,.12,feature==='bins'?'#678b85':'#719152'));break;
    case 'buttress':row(4,i=>box(-.32+i*.21,0,.035,.16,0,h+.04,'#9ba49c'));break;
    case 'plinth':drum(0,0,.33,0,.09,'#ab9883');break;
    case 'neon':box(-.2,-.03,.17,.30,h+.03,.022,'#f19cba');break;
    case 'mail':box(.24,.28,.045,.04,0,.18,'#408769');break;
    case 'clock':drum(0,0,.10,h+.06,.12,'#d5c78f');break;
    case 'skylight':box(-.2,0,.09,.15,h+.03,.06,'#88b0c0');break;
    case 'canopy':box(0,.17,.26,.11,h*.35,.03,'#d4bd8f');break;
    case 'market':row(5,i=>box(-.27+i*.135,0,.063,.16,h,.046,i%2?'#e7d3a7':'#ae6049'));box(0,.04,.28,.06,.08,.09,'#986e4a');row(4,i=>box(-.21+i*.13,.05,.036,.04,.17,.048,i%2?'#a4a95b':'#dc9a57'));break;
    case 'bench':box(0,.04,.22,.05,.08,.04,'#bd936c');break;
  }
  meshes.set(t,faces);return faces;
}
function isoModel(type,angle=0){
  const faces=buildingMesh(type).map(([pts,col])=>{
    const points=pts.map(([a,b,z])=>{const [x,y]=[[a,b],[-b,a],[-a,-b],[b,-a]][angle];return [(x-y)*32,(x+y)*16-z*40,x+y+z]});
    return {points,col,depth:points.reduce((s,p)=>s+p[2],0)/points.length};
  }).sort((a,b)=>a.depth-b.depth);
  for(const f of faces)poly(f.points,f.col);
}



