let city3D=null,city3DUnavailable=false;
function drawCity3D(){
  if(city3DUnavailable)return false;
  if(!city3D){
    if(!globalThis.THREE)return false;
    try{city3D=createCity3D()}
    catch(error){city3DUnavailable=true;console.warn('3D 渲染初始化失败',error);return false}
  }
  try{city3D.render();return true}
  catch(error){
    city3DUnavailable=true;
    for(const id of ['city3d','city3dLabels'])document.getElementById(id)?.remove();
    console.warn('已切回兼容渲染',error);
    return false;
  }
}

function createCity3D(){
  const T=THREE,scene=new T.Scene(),sky=new T.Color('#263b56');
  let renderer;
  try{renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'})}
  catch(error){throw error}
  renderer.domElement.id='city3d';
  renderer.domElement.setAttribute('aria-hidden','true');
  renderer.domElement.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    renderer.domElement.hidden=true;
    labels.hidden=true;
    city3DUnavailable=true;
  });
  map.after(renderer.domElement);
  const labels=document.createElement('div');
  labels.id='city3dLabels';
  renderer.domElement.after(labels);
  renderer.setClearColor(sky);
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.23;
  const overview=new T.OrthographicCamera(),streetView=new T.PerspectiveCamera(55,1,.065,85);
  let view=overview,width=0,height=0,dpr=0,layoutDirty=true;
  const ray=new T.Raycaster(),cursor=new T.Vector2(),projected=new T.Vector3(),origin=new T.Vector3();
  const plane=new T.Plane(new T.Vector3(0,1,0),0);
  const landscape=new T.Group(),buildings=new T.Group(),overlays=new T.Group(),actors=new T.Group();
  scene.add(landscape,buildings,overlays,actors);
  scene.add(new T.HemisphereLight('#cfe0ff','#526553',2.05));
  const keyLight=new T.DirectionalLight('#ffe5bf',2.1);keyLight.position.set(-9,15,-5);scene.add(keyLight);
  const rim=new T.DirectionalLight('#7baaff',.65);rim.position.set(11,5,9);scene.add(rim);
  const previewScene=new T.Scene();
  const previewCamera=new T.OrthographicCamera(-1,1,1,-1,.1,20);
  for(const light of scene.children.filter(object=>object.isLight))previewScene.add(light.clone());
  const fog=new T.FogExp2(sky,.043);
  const rainGeometry=new T.BufferGeometry(),rainPoints=new Float32Array(105*6);
  rainGeometry.setAttribute('position',new T.BufferAttribute(rainPoints,3));
  const rain=new T.LineSegments(rainGeometry,new T.LineBasicMaterial({
    color:'#adcce5',transparent:true,opacity:.24,depthWrite:false
  }));
  rain.frustumCulled=false;scene.add(rain);
  const geometry={
    cube:new T.BoxGeometry(1,1,1),deck:new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),
    tree:new T.ConeGeometry(.5,1,7),stone:new T.DodecahedronGeometry(.5,0),
    ball:new T.IcosahedronGeometry(.5,0),pole:new T.CylinderGeometry(.5,.5,1,8),
    bank:new T.ConeGeometry(.54,1,5)
  };
  const mats=new Map(),models=new Map(),landInstances=[],lots=new Map(),dynamicPools=new Map(),districtLabels=new Map();
  const dummy=new T.Object3D();
  const waterColor='#407c95';
  function material(color,glow=0,roughness=.83){
    const id=[color,glow,roughness].join(':');
    if(!mats.has(id))mats.set(id,new T.MeshStandardMaterial({
      color,roughness,emissive:glow?color:0x000000,emissiveIntensity:glow
    }));
    return mats.get(id);
  }
  function part(group,shape,color,x,y,z,sx,sy,sz,glow=0,roughness=.83){
    const mesh=new T.Mesh(geometry[shape],material(color,glow,roughness));
    mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);group.add(mesh);return mesh;
  }
  function box(group,color,x,y,z,sx,sy,sz,glow=0,roughness=.83){
    return part(group,'cube',color,x,y,z,sx,sy,sz,glow,roughness);
  }
  function batch(id,shape,mat,entries){
    if(!entries.length)return;
    const mesh=new T.InstancedMesh(geometry[shape],mat,entries.length);
    mesh.name=id;
    entries.forEach(([x,y,z,sx,sy,sz,angle,color],i)=>{
      dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);
      dummy.rotation.set(0,angle??0,0);dummy.updateMatrix();
      mesh.setMatrixAt(i,dummy.matrix);if(color)mesh.setColorAt(i,new T.Color(color));
    });
    mesh.computeBoundingSphere();landscape.add(mesh);landInstances.push(mesh);
  }
  const flatMat=material('#ffffff'),asphalt=material('#394751',0,.41);
  const lakeMat=new T.MeshStandardMaterial({color:waterColor,roughness:.28,metalness:.23,emissive:'#123b50',emissiveIntensity:.42});
  function buildTerrain(){
    for(const mesh of landInstances){landscape.remove(mesh);mesh.dispose()}
    landInstances.length=0;
    const soil=[],ground=[],streets=[],marks=[],water=[],ripples=[],gravel=[],banks=[],trunks=[],trees=[],lamps=[],bulbs=[],adjoins=[];
    for(const {a,b,k} of orderedTiles){
      const tile=cells[k],variation=hash(a,b);
      soil.push([a,tile===POND?-.37:-.29,b,.998,.46,.998,0,'#64635a']);
      if(tile===POND){
        ground.push([a,-.115,b,.999,1,.999,0,'#344f52']);
        water.push([a,-.092,b,.999,1,.999]);
        for(let i=0;i<3;i++)ripples.push([
          a+(hash(a+i*2,b)-.5)*.48,-.088,b+(hash(a,b+i*3)-.5)*.76,.11+hash(a+i,b)*.32,1,.012,0,
          i%2?'#5d94a4':'#75a9b5'
        ]);
        for(const [dx,dz] of directions)if(cells[[a+dx,b+dz]]!==POND)
          gravel.push([a+dx*.46,-.045,b+dz*.46,dx?.065:.98,.08,dz?.065:.98,0,'#648280']);
        continue;
      }
      ground.push([a,0,b,.999,1,.999,0,tile===SAND?'#b6a47e':['#78896a','#849773','#758669','#84926e'][Math.floor(variation*4)]]);
      if(footprintOwners.has(k))continue;
      if(tile===MOUNTAIN){
        banks.push([a,.43,b,.94,.94,.94,variation*5,'#777f7e'],[a-.16,.23,b+.15,.78,.50,.68,variation*4,'#909a95']);
      }else if(tile===6||tile===3){
        const count=tile===3?3:4;
        if(tile===3)adjoins.push([a,.005,b,.18,1,.91,0,'#b2a68d']);
        for(let i=0;i<count;i++){
          const x=a+(hash(a+i*3,b)-.5)*.7,z=b+(hash(a,b-i*2)-.5)*.7,h=.34+hash(a+i,b+i)*.31;
          trunks.push([x,h*.23,z,.048,h*.47,.048]);
          trees.push([x,h*.63,z,h*.46,h*.69,h*.46,variation*6,i%2?'#375b50':'#4b745e']);
          trees.push([x,h*.83,z,h*.38,h*.54,h*.38,variation*6,i%2?'#50735c':'#63866c']);
        }
      }else if(isRoute(tile)){
        streets.push([a,.012,b,.99,1,.99]);
        for(const [dx,dz] of directions){
          if(isRoute(cells[[a+dx,b+dz]])){
            marks.push([a+dx*.27,.019,b+dz*.27,dx?.21:.022,1,dz?.21:.022,0,trafficRoads.has(k)?'#c9b77f':'#7a888e']);
          }else{
            adjoins.push([a+dx*.39,.026,b+dz*.39,dx?.19:.98,1,dz?.19:.98,0,'#8b9292']);
          }
        }
        if(variation>.73){
          const x=a+.39,z=b+.39;
          lamps.push([x,.26,z,.021,.52,.021],[x-.045,.52,z,.106,.02,.02]);
          bulbs.push([x-.082,.498,z,.06,.03,.055]);
        }
      }
    }
    batch('soil','cube',flatMat,soil);batch('ground','deck',flatMat,ground);
    batch('pavement','deck',flatMat,adjoins);batch('streets','deck',asphalt,streets);
    batch('markings','deck',flatMat,marks);batch('lake','deck',lakeMat,water);
    batch('lake ripples','deck',flatMat,ripples);
    batch('shore','cube',flatMat,gravel);batch('mountains','bank',flatMat,banks);
    batch('tree trunks','pole',material('#685648'),trunks);batch('foliage','tree',flatMat,trees);
    batch('streetlight poles','cube',material('#48616a'),lamps);
    batch('streetlight bulbs','cube',material('#ffd092',2.2),bulbs);
  }
  function facesModel(type){
    const groups=new Map(),glows=new Set(['#e2c391','#f19cba','#73b4cf','#9ab9bf']);
    for(const [points,color] of buildingMesh(type)){
      if(!groups.has(color))groups.set(color,[]);
      const target=groups.get(color);
      for(let i=1;i<points.length-1;i++)for(const [x,y,h] of [points[0],points[i+1],points[i]])target.push(x,h,y);
    }
    const group=new T.Group();
    for(const [color,positions] of groups){
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      geometry.computeVertexNormals();
      const mat=material(color,glows.has(color)?color==='#e2c391'?.9:.3:0);
      mat.side=T.DoubleSide;
      group.add(new T.Mesh(geometry,mat));
    }
    return group;
  }
  function facadeModel(type){
    const group=new T.Group();
    const home=type===0,office=type===2,firehouse=type===11,hospital=type===12;
    const height=home?.69:office?1.38:hospital?.95:firehouse?.71:.70;
    const wall=home?'#617074':office?'#485f74':hospital?'#8a9b9e':firehouse?'#8f5751':'#61544b';
    const trim=hospital?'#d4dcd9':'#3c454c';
    box(group,'#777d7e',0,.025,0,.91,.05,.90);
    box(group,wall,0,height/2,-.064,.70,height,.64);
    box(group,trim,0,height+.022,-.064,.77,.044,.71);
    box(group,'#445159',-.15,height+.06,-.15,.20,.045,.21);
    const floors=office?5:hospital?3:2;
    for(let floor=0;floor<floors;floor++){
      const y=height*(floor+.57)/floors;
      for(let i=0;i<3;i++){
        const x=(i-1)*.19,lit=(i+floor+type)%4!==0;
        const glazing=lit?(hospital?'#fff1be':office?'#d7d6ad':'#ffc589'):'#718b9b';
        if(floor||home||office||hospital){
          box(group,trim,x,y,.265,.16,.14,.026);
          box(group,glazing,x,y,.281,.131,.108,.010,lit?1.10:.08,.30);
          box(group,trim,x,y,.287,.009,.115,.009);
        }
        for(const side of [-1,1])
          box(group,glazing,side*.354,y,-.06+x,.012,.095,.11,lit?.56:.1,.33);
        box(group,glazing,x,y,-.389,.14,.10,.011,lit?.52:.09);
      }
    }
    if(firehouse){
      for(const x of [-.17,.17]){
        box(group,'#be4940',x,.166,.277,.27,.25,.034);
        for(let i=0;i<3;i++)box(group,'#dda373',x+(i-1)*.068,.204,.297,.052,.041,.011,.36);
      }
      box(group,'#ff6260',0,.39,.283,.61,.017,.023,1.2);
    }else if(!home&&!office&&!hospital){
      for(let i=0;i<3;i++){
        const x=(i-1)*.194;
        box(group,'#ffcd91',x,.163,.279,.172,.202,.020,1.11,.33);
        box(group,trim,x-.085,.163,.295,.014,.23,.017);
        box(group,'#8c6142',x,.075,.303,.165,.028,.025);
      }
      const awning=type===8?'#54866d':type===7?'#3e735f':'#775a60';
      for(let i=0;i<7;i++){
        const stripe=box(group,i%2?'#dfcba7':awning,(i-3)*.097,.281,.338,.095,.024,.163);
        stripe.rotation.x=.22;
      }
      box(group,'#d3a469',0,.368,.277,.42,.041,.028,.75);
      for(const x of [-.31,.29]){
        part(group,'pole','#a17c61',x,.061,.37,.073,.11,.074);
        part(group,'ball','#4c8566',x,.148,.37,.13,.14,.14);
        if(type===8)part(group,'ball','#e3a0a7',x,.21,.37,.065,.065,.065,.12);
      }
    }
    if(home||office||hospital){
      box(group,'#516575',0,.123,.286,.122,.205,.039);
      box(group,'#eecb94',0,.143,.309,.091,.135,.007,.63);
      box(group,trim,0,.047,.343,.30,.052,.105);
      if(home)for(const x of [-.27,.27]){
        box(group,'#687d6d',x,.055,.37,.14,.055,.095);
        part(group,'ball','#43836b',x,.107,.37,.12,.11,.12);
      }
      if(hospital){
        box(group,'#5f898b',0,.33,.345,.59,.043,.19);
        box(group,'#e3f5e4',0,.82,.278,.13,.037,.018,1);
        box(group,'#e3f5e4',0,.82,.282,.039,.12,.018,1);
      }
    }
    return group;
  }
  function bakeModel(source){
    const group=new T.Group(),buckets=new Map(),vector=new T.Vector3(),normal=new T.Vector3();
    const normalMatrix=new T.Matrix3();
    source.updateMatrixWorld(true);
    source.traverse(mesh=>{
      if(!mesh.isMesh)return;
      const glow=mesh.material.emissiveIntensity*(mesh.material.emissive.getHex()?1:0);
      if(!buckets.has(glow))buckets.set(glow,{vertices:[],normals:[],colors:[]});
      const bucket=buckets.get(glow);
      const {position,normal:normals}=mesh.geometry.attributes,index=mesh.geometry.index;
      const color=mesh.material.color;
      normalMatrix.getNormalMatrix(mesh.matrixWorld);
      for(let i=0;i<(index?.count??position.count);i++){
        const j=index?index.getX(i):i;
        vector.fromBufferAttribute(position,j).applyMatrix4(mesh.matrixWorld);
        normal.fromBufferAttribute(normals,j).applyNormalMatrix(normalMatrix);
        bucket.vertices.push(vector.x,vector.y,vector.z);
        bucket.normals.push(normal.x,normal.y,normal.z);
        bucket.colors.push(color.r,color.g,color.b);
      }
    });
    for(const [glow,{vertices,normals,colors}] of buckets){
      const meshGeometry=new T.BufferGeometry();
      meshGeometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      meshGeometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
      meshGeometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      const mat=glow
        ?new T.MeshBasicMaterial({vertexColors:true,color:new T.Color().setScalar(1+glow*.8),side:T.DoubleSide})
        :new T.MeshStandardMaterial({vertexColors:true,roughness:.78,side:T.DoubleSide});
      group.add(new T.Mesh(meshGeometry,mat));
    }
    return group;
  }
  function addFacadeSign(group,type){
    const signData={1:['街角商店',.375],7:['雨夜咖啡',.370],8:['松湾花店',.370],11:['消防站',.435],12:['松湾医院',.73]}[type];
    if(!signData)return;
    const canvas=document.createElement('canvas');canvas.width=256;canvas.height=64;
    const context=canvas.getContext('2d');
    context.fillStyle=type===11?'#63342f':'#26383d';context.fillRect(0,0,256,64);
    context.font='bold 42px "Microsoft YaHei", sans-serif';context.textAlign='center';context.textBaseline='middle';
    context.fillStyle=type===12?'#e4f4dd':'#ffe0a4';context.fillText(signData[0],128,33,235);
    const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
    const sign=new T.Mesh(new T.PlaneGeometry(.38,.093),new T.MeshBasicMaterial({map:texture,side:T.DoubleSide,toneMapped:false}));
    sign.position.set(0,signData[1],.306);group.add(sign);
  }
  function model(type){
    if(!models.has(type)){
      const source=architecture[type]?facesModel(type):facadeModel(type);
      const prototype=bakeModel(source);
      addFacadeSign(prototype,type);models.set(type,prototype);
      if(architecture[type])for(const mesh of source.children)mesh.geometry.dispose();
    }
    return models.get(type).clone(true);
  }
  function catalogModel(type){
    const group=new T.Group();
    box(group,'#717660',0,-.055,0,.98,.11,.98);
    if(isStructure(type)){
      group.add(model(type));
    }else if(type===3){
      box(group,'#849773',0,.006,0,.98,.012,.98);
      box(group,'#b2a68d',0,.018,0,.18,.012,.91);
      for(const [x,z] of [[-.29,-.18],[.25,-.23],[.25,.26]]){
        part(group,'pole','#685648',x,.13,z,.048,.26,.048);
        part(group,'tree','#4b745e',x,.30,z,.24,.35,.24);
        part(group,'tree','#63866c',x,.45,z,.19,.29,.19);
      }
    }else if(type===4){
      box(group,'#394751',0,.01,0,.98,.02,.98,0,.41);
      for(const x of [-.39,.39])box(group,'#8b9292',x,.027,0,.19,.02,.98);
      for(const z of [-.28,0,.28])box(group,'#c9b77f',0,.023,z,.022,.008,.21);
    }else if(type===5){
      const vehicle=vehicleModel('#e2a43e','construction');
      vehicle.scale.setScalar(2.1);
      group.add(vehicle);
      box(group,'#e8bb5f',0,.081,.44,.42,.15,.05);
    }
    const [width,depth]=largeFootprints[type]??[1,1];
    group.scale.set(width,1,depth);
    return group;
  }
  function renderCatalogPreviews(){
    if(street||$('dock').hidden||!$('categories').childElementCount)return;
    const pending=$('menu').querySelectorAll('button:not([hidden]) canvas:not([data-preview="3d"])');
    if(!pending.length)return;
    const drawBuffer=renderer.domElement;
    const box3=new T.Box3(),point=new T.Vector3(),center=new T.Vector3(),inverse=previewCamera.matrixWorldInverse;
    try{
      renderer.setScissorTest(true);
      renderer.setClearColor('#000000',0);
      for(const canvas of pending){
        const model=catalogModel(Number(canvas.parentElement.dataset.type));
        previewScene.add(model);
        box3.setFromObject(model);
        box3.getCenter(center);
        previewCamera.position.copy(center).add(new T.Vector3(3,2.9,4.1));
        previewCamera.lookAt(center);
        previewCamera.updateMatrixWorld();
        let spanX=0,spanY=0;
        for(const x of [box3.min.x,box3.max.x])
          for(const y of [box3.min.y,box3.max.y])
            for(const z of [box3.min.z,box3.max.z]){
              point.set(x,y,z).applyMatrix4(inverse);
              spanX=Math.max(spanX,Math.abs(point.x));spanY=Math.max(spanY,Math.abs(point.y));
            }
        const aspect=canvas.width/canvas.height,halfY=Math.max(spanY,spanX/aspect)*1.12;
        previewCamera.left=-halfY*aspect;previewCamera.right=halfY*aspect;
        previewCamera.top=halfY;previewCamera.bottom=-halfY;
        previewCamera.updateProjectionMatrix();
        const w=Math.min(canvas.width,width,height*aspect),h=w/aspect;
        renderer.setViewport(0,0,w,h);
        renderer.setScissor(0,0,w,h);
        renderer.render(previewScene,previewCamera);
        const iconWidth=canvas.width,iconHeight=canvas.height;
        canvas.width=iconWidth;
        const ctx=canvas.getContext('2d'),pixelWidth=Math.floor(w*dpr),pixelHeight=Math.floor(h*dpr);
        ctx.drawImage(drawBuffer,0,drawBuffer.height-pixelHeight,pixelWidth,pixelHeight,0,0,iconWidth,iconHeight);
        canvas.dataset.preview='3d';
        previewScene.remove(model);
      }
    }finally{
      renderer.setScissorTest(false);
      renderer.setViewport(0,0,width,height);
    }
  }
  function syncLots(){
    for(const [k,entry] of lots){
      const type=Object.hasOwn(ruins,k)?ruins[k]:cells[k],ruined=Object.hasOwn(ruins,k);
      if(entry.type!==type||entry.ruined!==ruined||entry.footprint!==facilityFootprints[k]){
        buildings.remove(entry.object);lots.delete(k);
      }
    }
    for(const {k} of orderedTiles){
      if(lots.has(k))continue;
      const ruined=Object.hasOwn(ruins,k),type=ruined?ruins[k]:cells[k];
      if(!ruined&&!isStructure(type))continue;
      const footprint=facilityFootprints[k],[width,depth]=footprint??[1,1],[x,z]=footprintCenter(k);
      const object=new T.Group();
      object.position.set(x,.014,z);object.scale.set(width,1,depth);object.userData.lot=k;
      if(footprint)box(object,'#828986',0,-.012,0,.985,.025,.985);
      const mesh=model(type);object.add(mesh);
      const rubble=new T.Group();
      if(ruined){
        object.add(rubble);
        for(let i=0;i<7;i++)part(rubble,'stone',i%2?'#a29a8a':'#6b706d',Math.sin(i*2)*.32,.065,Math.cos(i*3)*.31,.19,.16,.22).rotation.y=i*.73;
      }
      lots.set(k,{type,ruined,footprint,object,mesh,rubble});
      buildings.add(object);
    }
  }
  function updateCamera(){
    if(street){
      view=streetView;streetView.aspect=width/height;streetView.updateProjectionMatrix();
      view.position.set(camera.x,.34,camera.y);
      view.lookAt(camera.x+Math.cos(camera.heading),.28,camera.y+Math.sin(camera.heading));
      scene.fog=fog;renderer.setClearColor('#23364c');
    }else{
      view=overview;scene.fog=null;renderer.setClearColor(sky);
      const [a,b]=turn(1,1,(4-rotation)%4);
      view.position.set(6+a*23,23*Math.sqrt(2/3),6+b*23);view.lookAt(6,0,6);
      const worldPixels=Math.max(.1,scale*W*Math.SQRT2);
      const centerX=ox-width/2,centerY=oy+(12*H-4)*scale-height/2;
      view.left=(-width/2-centerX)/worldPixels;view.right=(width/2-centerX)/worldPixels;
      view.top=(height/2+centerY)/worldPixels;view.bottom=(-height/2+centerY)/worldPixels;
      view.near=.1;view.far=150;view.updateProjectionMatrix();
    }
    view.updateMatrixWorld();
  }
  function screenPoint(x,y,z){
    projected.set(x,y,z).project(view);
    return {x:(projected.x+1)*width/2,y:(1-projected.y)*height/2,visible:projected.z>=-1&&projected.z<=1&&Math.abs(projected.x)<=1.12&&Math.abs(projected.y)<=1.18};
  }
  function pick(e,objects=false){
    cursor.set(e.offsetX/width*2-1,1-e.offsetY/height*2);
    ray.setFromCamera(cursor,view);
    if(objects){
      for(const hit of ray.intersectObjects(buildings.children,true)){
        let object=hit.object;
        while(object&&object!==buildings){
          if(!object.visible)break;
          if(object.userData.lot)return object.userData.lot;
          object=object.parent;
        }
      }
      return null;
    }
    return ray.ray.intersectPlane(plane,origin)?[Math.round(origin.x),Math.round(origin.z)].join():'';
  }
  const overlayMeshes=new Map();
  function layer(id,color,opacity,entries){
    const limit=Math.max(8,2**Math.ceil(Math.log2(entries.length||1)));
    let mesh=overlayMeshes.get(id);
    if(!mesh||mesh.instanceMatrix.count<entries.length){
      if(mesh){overlays.remove(mesh);mesh.material.dispose();mesh.dispose()}
      mesh=new T.InstancedMesh(geometry.deck,new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false}),limit);
      mesh.frustumCulled=false;
      overlayMeshes.set(id,mesh);overlays.add(mesh);
    }
    mesh.count=entries.length;
    entries.forEach(([x,y,z,sx,sz],i)=>{
      dummy.position.set(x,y,z);dummy.rotation.set(0,0,0);dummy.scale.set(sx,1,sz);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate=true;
  }
  function gridEntries(keys,y,sx=.94,sz=sx){
    return [...keys].filter(k=>cells[k]!==undefined).map(k=>{
      const [x,z]=k.split(',').map(Number);return [x,y,z,sx,sz];
    });
  }
  function drawOverlays(){
    const visible=!street;
    const coverage=visible&&inspected!==null?currentCoverage:null;
    layer('coverage','#44dbca',.31,gridEntries(coverage?.tiles??[],.034));
    layer('covered roads','#ffd551',.47,gridEntries(coverage?.roads??[],.039));
    layer('utility coverage',utilityLayer==='power'?'#ffe37f':'#8de4ff',.22,gridEntries(visible&&utilityLayer?supplies[utilityLayer]:[],.042));
    overlayMeshes.get('utility coverage').material.color.set(utilityLayer==='power'?'#ffe37f':'#8de4ff');
    const utility=[];
    if(visible&&utilityLayer)for(const k of lines[utilityLayer]){
      const [x,z]=k.split(',').map(Number);
      utility.push([x,.049,z,.09,.09]);
      for(const [dx,dz] of [[1,0],[0,1]])if(lines[utilityLayer].has([x+dx,z+dz].join()))
        utility.push([x+dx*.5,.049,z+dz*.5,dx?1:.07,dz?1:.07]);
    }
    layer('utility lines','#f5cea0',.82,utility);
    const districtEdges=[];
    if(visible)for(const d of districts){
      const x=(d.x1+d.x2)/2,z=(d.y1+d.y2)/2;
      districtEdges.push([x,.045,d.y1-.48,d.x2-d.x1+1,.035],[x,.045,d.y2+.48,d.x2-d.x1+1,.035],
        [d.x1-.48,.045,z,.035,d.y2-d.y1+1],[d.x2+.48,.045,z,.035,d.y2-d.y1+1]);
    }
    layer('districts','#c3ead1',.6,districtEdges);
    const placement=visible?facilityPlacementPreview():null;
    layer('cursor','#fff1a3',.39,gridEntries(visible?[placement?null:hover,districtStart,located].filter(Boolean):[],.06,.96));
    layer('facility fit','#92f4a7',.46,gridEntries(placement?.valid?placement.keys:[],.061,.97));
    layer('facility blocked','#ff8d79',.53,gridEntries(placement&&!placement.valid?placement.keys:[],.061,.97));
    const present=new Set(districts);
    for(const [d,label] of districtLabels)if(!present.has(d)){label.remove();districtLabels.delete(d)}
    for(const d of districts){
      if(!districtLabels.has(d)){
        const label=document.createElement('span');label.textContent=d.name;
        labels.append(label);districtLabels.set(d,label);
      }
      const p=screenPoint((d.x1+d.x2)/2,.08,(d.y1+d.y2)/2),label=districtLabels.get(d);
      label.hidden=!visible||!p.visible;label.style.transform='translate('+Math.round(p.x)+'px,'+Math.round(p.y)+'px) translate(-50%,-50%)';
    }
  }
  function personModel(outfit,hardhat){
    const group=new T.Group();
    part(group,'ball','#d7ac91',0,.143,0,.066,.070,.066);
    box(group,outfit,0,.089,0,.065,.072,.040);
    if(hardhat)part(group,'ball',hardhat,0,.171,0,.082,.032,.080);
    else part(group,'ball','#53434a',0,.164,-.006,.073,.035,.068);
    for(const x of [-.016,.016])box(group,'#333d49',x,.026,0,.025,.054,.026);
    return group;
  }
  function vehicleModel(color,kind){
    const group=new T.Group(),service=Boolean(kind);
    box(group,color,0,.07,0,.20,.093,service?.38:.33,0,.44);
    box(group,'#506875',0,.125,-.015,.159,.070,.164,0,.29);
    box(group,color,0,.163,-.015,.17,.018,.176,0,.42);
    for(const x of [-.076,.076])for(const z of [-.107,.108]){
      const wheel=part(group,'pole','#222933',x*1.25,.035,z,.061,.033,.061);
      wheel.rotation.z=Math.PI/2;
    }
    for(const x of [-.052,.052]){
      box(group,'#ffe5a5',x,.078,.169,.037,.026,.012,.8);
      box(group,'#ff826a',x,.075,-.169,.039,.026,.012,.48);
    }
    if(service){
      box(group,kind==='police'?'#7ab7ff':'#ffab5b',0,.183,.003,.12,.024,.047,1.8);
      if(kind==='fire')box(group,'#e6daca',0,.125,-.136,.11,.022,.107);
    }
    return group;
  }
  function incidentModel(kind){
    const group=new T.Group();
    if(kind==='construction'){
      for(const x of [-.31,.31])for(const z of [-.28,.28]){
        box(group,'#dac17e',x,.24,z,.023,.48,.023);
        box(group,'#e9b964',x,.287,0,.026,.025,.58);
      }
      for(const z of [-.28,.28])box(group,'#c9b478',0,.29,z,.63,.021,.027);
      const crane=new T.Group();crane.position.set(.23,0,.2);group.add(crane);
      box(crane,'#e7ac46',0,.26,0,.041,.52,.041);
      const arm=new T.Group();arm.position.y=.50;crane.add(arm);
      box(arm,'#edbd65',-.10,0,0,.34,.035,.036);
      box(arm,'#5f5f55',-.255,-.105,0,.012,.21,.012);
      group.userData.arm=arm;
    }else if(kind==='police'){
      for(const x of [-.24,.24])box(group,'#a9c9e6',x,.081,.23,.019,.16,.025);
      box(group,'#88b8e3',0,.119,.23,.49,.03,.023,.5);
    }
    const particles=[];
    for(let i=0;i<(kind==='police'?0:9);i++){
      const color=kind==='fire'?'#87dfff':kind==='flame'?['#ff7331','#ffc459','#e75227'][i%3]:'#caaa73';
      particles.push(part(group,'ball',color,0,0,0,.09,.09,.09,kind==='flame'?1.25:.15));
    }
    group.userData.particles=particles;
    return group;
  }
  function pooled(id,index,make){
    if(!dynamicPools.has(id))dynamicPools.set(id,[]);
    const pool=dynamicPools.get(id);
    if(!pool[index]){
      pool[index]=make();actors.add(pool[index]);
    }
    const item=pool[index];item.visible=true;
    return item;
  }
  function drawActors(){
    for(const pool of dynamicPools.values())for(const object of pool)if(object)object.visible=false;
    people.forEach((p,i)=>{
      const model=pooled('resident-'+p.style,i,()=>personModel(['#658da7','#d49b62','#9a789f'][p.style],null));
      model.position.set(p.x,.013+Math.abs(Math.sin(effectTime*9+i))*.009,p.y);
      model.rotation.y=Math.atan2(p.toA-p.a,p.toB-p.b);
    });
    cars.forEach((c,i)=>{
      const model=pooled('civilian-'+c.color,i,()=>vehicleModel(c.color));
      model.position.set(c.x,.019,c.y);model.rotation.y=Math.atan2(c.toA-c.a,c.toB-c.b);
    });
    for(const [k,entry] of lots)if(entry.ruined){
      const pose=collapsePose(k);entry.mesh.visible=Boolean(pose&&pose.drop<1);
      entry.rubble.visible=!pose||pose.drop>.65;
      if(pose){
        entry.mesh.scale.y=Math.max(.01,1-pose.drop);
        entry.mesh.position.x=pose.shake;
        entry.mesh.rotation.z=pose.shake*2;
      }
    }
    let i=0;
    for(const a of responseActors){
      const kind=a.kind??'crowd',role=a.vehicle?'vehicle':a.worksite?'work':'person';
      const model=pooled(kind+'-'+role,i++,()=>{
        const style=responders[a.kind];
        if(a.vehicle)return vehicleModel(style.vehicle,a.kind);
        if(a.worksite)return incidentModel(a.kind);
        return personModel(style?.uniform??'#a97989',a.crowd?null:a.kind==='police'?'#385478':'#efc16f');
      });
      if(a.vehicle&&model.userData.oldX!==undefined){
        const dx=a.x-model.userData.oldX,dz=a.y-model.userData.oldZ;
        if(Math.abs(dx)+Math.abs(dz)>.005)model.rotation.y=Math.atan2(dx,dz);
      }
      const [x,z]=a.worksite?footprintCenter([Math.round(a.x),Math.round(a.y)].join()):[a.x,a.y];
      model.position.set(x,.016,z);model.userData.oldX=a.x;model.userData.oldZ=a.y;
      if(a.worksite){
        if(model.userData.arm)model.userData.arm.rotation.y=Math.sin(effectTime*1.5)*.65;
        model.userData.particles.forEach((particle,j)=>{
          const life=(effectTime*1.5+j*.17)%1;
          particle.position.set(Math.cos(j)*.17-life*.14,kind==='fire'?.12+Math.sin(life*2.8)*.33:life*.23,
            kind==='fire'?-.28+life*.48:Math.sin(j)*.22);
          particle.scale.setScalar((1-life)*(kind==='fire'?.035:.09));
        });
      }
    }
    if(fire&&cells[fire]!==undefined){
      const [x,z]=footprintCenter(fire),top=architecture[cells[fire]]?.[1]??.65;
      const model=pooled('flame',0,()=>incidentModel('flame'));
      model.position.set(x,top,z);
      model.userData.particles.forEach((particle,j)=>{
        const life=(effectTime*.92+j*.12)%1;
        particle.position.set(Math.cos(j*3)*.18,life*.6,Math.sin(j*5)*.16);
        particle.scale.setScalar(.09+(1-life)*(.19+.05*Math.sin(effectTime*12+j)));
      });
    }
  }
  function drawRain3D(){
    rain.visible=street;
    if(!street)return;
    for(let i=0;i<105;i++){
      const x=camera.x+(hash(i,54)-.5)*15,z=camera.y+(hash(i,78)-.5)*15;
      const y=(1-(effectTime*1.4+hash(i,44))%1)*3.1,j=i*6;
      rainPoints[j]=x;rainPoints[j+1]=y;rainPoints[j+2]=z;
      rainPoints[j+3]=x+.033;rainPoints[j+4]=y+.22;rainPoints[j+5]=z-.02;
    }
    rainGeometry.attributes.position.needsUpdate=true;
  }
  function render(){
    const w=map.clientWidth,h=map.clientHeight,r=Math.min(1.6,devicePixelRatio);
    if(!w||!h)return;
    if(w!==width||h!==height||dpr!==r){
      width=w;height=h;dpr=r;renderer.setPixelRatio(r);renderer.setSize(w,h,false);
    }
    if(layoutDirty){
      syncLots();buildTerrain();layoutDirty=false;
    }
    renderCatalogPreviews();
    updateCamera();drawActors();drawOverlays();drawRain3D();renderer.render(scene,view);
    positionInspector();
  }
  function inspectorPosition(k){
    const [x,z]=footprintCenter(k),entry=lots.get(k);
    const y=entry&&!entry.ruined?(architecture[entry.type]?.[1]??(entry.type===2?1.38:entry.type===12?.95:.71))+.08:.09;
    return screenPoint(x,y,z);
  }
  return {render,pick,inspectorPosition,invalidate(){layoutDirty=true}};
}
