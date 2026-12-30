import {walks,parkWalks,grassSeeds,finishWalk} from './walkways.js?v=243'
import {tint} from './labels.js?v=9'
import {cuts as courseCuts,contours,fieldMaps} from './field.js?v=19'
import {channel} from './stream.js?v=252'
import {garden} from './garden.js?v=27'
import {sprig,leafy,hedge} from './foliage.js?v=4'
import {districts,fairways,inGolf} from './city.js?v=265'
import {loadProps} from './props.js?v=118'
import {traffic} from './traffic.js?v=202'
import {envelope,fittings} from './finishes.js?v=20261218-11'
import * as T from './vendor/three.module.min.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';
import {KTX2Loader} from './vendor/loaders/KTX2Loader.js';
import {decoded,load,sceneData,dataFiles,prefiltered,hdri} from './preflight.js?v=258'
import {groundLight,crowns,markings,streamLinks,within} from './flight.js?v=258'
import {neighbourhood} from './neighbourhood.js?v=234'
import {street,pave} from './street.js?v=189'
import {atmosphere} from './atmosphere.js?v=237'
import {MeshoptDecoder} from './vendor/libs/meshopt_decoder.module.js';
import {lettering} from './sign.js?v=20261218-11';
import {curtainWall} from './glazing.js?v=20261228-1'
import {surface,metricUV,plaza,beds} from './entrance.js?v=20261218-11'
import {prepareBeds} from './planting.js?v=27'

export async function createSite(renderer,low,entry="all",portrait=false){
 const V=T.Vector3, C=T.Color,scene=new T.Scene(), clock={value:0},night={value:0};
 let seed=712;const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
 const surfaceReady=courseCuts(),seeds=grassSeeds(),field=fieldMaps(load)
 // Do not fetch the residents, clothing atlas, or capture on a city
 // overview. A direct visit starts this alongside the building decoders.
 let crowd,boot
 const stage=new T.Group()
 function prepareCrowd(){
  if(boot)return boot
   return boot=import('./pair.js?v=4').then(async({pair})=>{
    const cast=await pair(stage,low)
    if(portrait)cast(0,{position:{x:701,y:1.54,z:740}},'home',0)
    await decoded()
    // 다 준비된 뒤에 내보내야 가까이 갈 때 멈추지 않는다
    try{await renderer.compileAsync(stage,new T.PerspectiveCamera(),scene)}catch(e){console.warn('Resident warmup',e)}
    scene.add(stage)
    crowd=cast
   })
 }
 const early=entry==='home'||portrait?prepareCrowd():null
 const groundFinish=groundLight(load,night)
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 const basis=new KTX2Loader().setTranscoderPath('./vendor/libs/basis/').setWorkerLimit(2).detectSupport(renderer);
 loader.setKTX2Loader(basis);
 const resources=Promise.all([sceneData,dataFiles,loader.loadAsync('assets/campus.glb'),loader.loadAsync(low?'assets/utility-lite.glb':'assets/utility.glb'),hdri,prefiltered,
  ])
 const propSet=loadProps(loader)
 // Start the nursery while models and textures decode. Attach it at the
 // original insertion point to preserve all render layers and planting seeds.
 const nursery=new T.Group()
 const plantBeds=prepareBeds(nursery,low,night),gardenLOD=garden(nursery,low,night)
 const [layout,[hbuf,city,stands,cuts,valley,village,plazas],main,plant,sky,env,...assets]=await resources,props=await propSet
 performance.mark('city:files')
 const d={...layout,paths:city.paths,blocks:[]}
 d.trees=city.retain.map(j=>d.trees[j]).concat(city.trees)
 const aiNear=[]
 basis.dispose()
 sky.mapping=T.EquirectangularReflectionMapping;scene.environment=env||sky;scene.background=null;
 const horizon={value:new T.Color()},density={value:1};
 const skydome=addSky();
 function addSky(){
  const mat=new T.ShaderMaterial({side:T.BackSide,fog:false,depthWrite:false,uniforms:{sky:{value:sky},horizon,density,dusk:night},
   vertexShader:'varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`uniform sampler2D sky;uniform vec3 horizon;uniform float density,dusk;varying vec3 ray;
   void main(){vec3 d=normalize(ray);vec2 uv=vec2(atan(d.z,d.x)*0.159154943+.5,asin(clamp(d.y,-1.,1.))*.318309886+.5);
   vec3 raw=texture2D(sky,uv).rgb,cloud=raw*density;
   // 낮 하늘: 구름만 남기고 바탕은 맑은 날의 파란 농담으로 바꾼다
   float white=smoothstep(.52,.86,min(raw.r,raw.g)/max(raw.b,.001));
   vec3 clear=mix(vec3(.36,.60,.92),vec3(.070,.205,.56),pow(clamp(d.y,0.,1.),.55));
   vec3 fair=mix(clear,vec3(1.,.985,.96)*clamp(.62+.36*dot(raw,vec3(.33)),.6,1.25),white*.92*smoothstep(.02,.20,d.y));
   float day=1.-smoothstep(0.,.35,dusk);
   vec3 night3=mix(horizon,cloud,smoothstep(.012,.245,d.y));
   // 석양: 지평선은 금빛, 위로 갈수록 푸른 보라. 구름 아래쪽이 물든다
   vec3 glow=mix(vec3(.90,.56,.30),vec3(.20,.26,.46),pow(clamp(d.y*1.25,0.,1.),.42));
   glow=mix(glow,mix(vec3(1.,.66,.40),vec3(.62,.46,.50),smoothstep(.05,.45,d.y)),white*.75*smoothstep(.02,.2,d.y));
   night3=mix(night3,mix(horizon,glow,smoothstep(-.01,.10,d.y)),smoothstep(.12,.40,dusk)*(1.-smoothstep(.55,.95,dusk)));
   gl_FragColor=vec4(mix(night3,mix(horizon,fair,smoothstep(-.01,.13,d.y)),day),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   }`})
  let obj=new T.Mesh(new T.SphereGeometry(9000,40,16),mat);obj.renderOrder=-10;obj.frustumCulled=false;scene.add(obj);return obj
 }
 scene.fog=new T.FogExp2(0xc7d6e4,.00069)
 atmosphere(load)
 const sun=new T.DirectionalLight(0xfff1dc,2.6),fill=new T.HemisphereLight(0xe6ecf6,0xccbda4,.84)
 sun.castShadow=true;sun.shadow.mapSize.setScalar(low?1536:3072);
 Object.assign(sun.shadow.camera,{near:4,far:980,left:-246,right:246,top:246,bottom:-246});sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.bias=-.00008;sun.shadow.normalBias=.048;sun.shadow.radius=1.45
 scene.add(sun,sun.target,fill);
 const geomBox=new T.BoxGeometry(), cylinder=new T.CylinderGeometry(1,1,1,10), matrix=new T.Matrix4(), dummy=new T.Object3D()
 const pbr=(color,roughness=.77,metalness=.03,opts={})=>new T.MeshStandardMaterial({color,roughness,metalness,...opts});
 const add=(g,m,cast=false,receive=true)=>{let o=new T.Mesh(g,m);o.castShadow=cast;o.receiveShadow=receive;scene.add(o);return o}
 const bush=hedge(low),hedgeMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:sprig(),alphaTest:.42,alphaToCoverage:!low}),groups=new Map(),white=pbr(0xffffff),steel=pbr(0xffffff,.39,.55),lamp=pbr(0xffffff,.53);
 function inst(mat,x,y,z,w,h,l,color,yaw=0,geo=geomBox,shadow=true){
  const key=mat.uuid+geo.uuid+shadow;if(!groups.has(key))groups.set(key,{mat,geo,items:[],shadow});
  dummy.position.set(x,y,z);dummy.rotation.set(0,yaw,0);dummy.scale.set(w,h,l);dummy.updateMatrix()
  const batch=groups.get(key),i=batch.items.length
  batch.items.push([dummy.matrix.clone(),new C(color)])
  return {batch,i}
 }
 function flush(){
  for(const b of groups.values()){
   const {mat,geo,items,shadow}=b
   const o=new T.InstancedMesh(geo,mat,items.length)
   items.forEach(([m,c],i)=>{o.setMatrixAt(i,m);o.setColorAt(i,c)})
   b.mesh=o;o.castShadow=shadow;o.receiveShadow=true;scene.add(o)
  } groups.clear()
 }
 function horizontal(points,y,material,uvScale=10){
  const pts=points.map(([x,z])=>new T.Vector2(x,-z)),g=new T.ShapeGeometry(new T.Shape(pts));g.rotateX(-Math.PI/2)
  let pos=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<pos.count;i++)uv.setXY(i,pos.getX(i)/uvScale,pos.getZ(i)/uvScale);
  const obj=add(g,material);obj.position.y=y;return obj
 }
 const indices=d.axis.map((x,i)=>i).filter(i=>i%(low?3:2)===0||i===d.axis.length-1),axis=indices.map(i=>d.axis[i]),n=axis.length,rawHeights=new Float32Array(hbuf),heights=indices.flatMap(i=>indices.map(j=>rawHeights[i*d.axis.length+j])),pts=[],idx=[],uv=[]
 const relief=contours(await surfaceReady,axis,heights,low)
 const coord=x=>{let i=0,j=n-1;while(i+1<j){const m=(i+j)>>1;if(axis[m]>x)j=m;else i=m}return [i,(x-axis[i])/(axis[i+1]-axis[i])]}
 function height(x,z){let [a,u]=coord(x),[b,v]=coord(z),i=b*n+a;return (heights[i]*(1-u)+heights[i+1]*u)*(1-v)+(heights[i+n]*(1-u)+heights[i+n+1]*u)*v+relief.delta(x,z)}
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  let ix=j*n+i,x=axis[i],z=axis[j],h=heights[ix]
  pts.push(x,h-.12,z);uv.push(x/502,-z/502)
  rand() // preserve the seeded planting and street furniture
 }
 relief.refine(pts,idx,uv)
 let ground=new T.BufferGeometry()
 for(let [name,arr,k] of [['position',pts,3],['uv',uv,2]])ground.setAttribute(name,new T.Float32BufferAttribute(arr,k))
 ground.setIndex(idx);ground.computeVertexNormals()
 const forest=load('districts/canopy.webp'),noise=load('noise.webp');noise.colorSpace=T.NoColorSpace
 const hills=load('districts/hills.webp')
 hills.flipY=false;hills.colorSpace=T.NoColorSpace;hills.wrapS=hills.wrapT=T.MirroredRepeatWrapping
 const terrain=pbr(0xffffff,.98,0,{map:forest});fairways(terrain,load,hills,night,field);add(ground,terrain)
 const grass=pbr(0x71825b,.96,0,{map:noise}),sidewalk=pave(pbr(0xffffff,.86,0),noise);
 finishWalk(groundFinish(grass),field,'lawn')
 const {water,mirror}=channel({d,city,load,renderer,scene,skydome,clock,night,low})
 const links=streamLinks(d)
 for(const ring of links)horizontal(ring,.016,water)
 // 사업지 밖으로 이어지는 물길. 고도 자료의 가장 낮은 골짜기를 따라 흐른다(valley.json: x, z, 폭, 수위)
 for(const course of Object.values(valley)){
  const p=[],f=[]
  course.forEach(([x,z,w,y],i)=>{
   const [a,b]=course[Math.max(0,i-1)],[u,v]=course[Math.min(course.length-1,i+1)],l=Math.hypot(u-a,v-b)||1
   for(const s of [-.5,.5])p.push(x-(v-b)/l*w*s,y,z+(u-a)/l*w*s)
   if(i){const k=2*i;f.push(k-2,k-1,k,k,k-1,k+1)}
  })
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(p.map((_,i)=>i%3===1?1:0),3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(p.length/3*2),2));g.setIndex(f)
  g.setAttribute('stream',new T.Float32BufferAttribute(new Float32Array(p.length/3).fill(1),1))   // 높은 곳을 흘러도 연못 색으로 바뀌지 않게
  add(g,water)
 }
 // 땅을 그리지 않는 물길 가장자리(city.js 의 fairways)를 흙 벽으로 막아 낮은 곳에서 틈이 보이지 않게 한다
 {const v=[];for(const course of Object.values(valley)){let last=null;course.forEach(([x,z,w,y],i)=>{
   const [a,b]=course[Math.max(0,i-1)],[u,t]=course[Math.min(course.length-1,i+1)],l=Math.hypot(u-a,t-b)||1,now=[-1,1].map(s=>{const X=x-(t-b)/l*(w/2-.3)*s,Z=z+(u-a)/l*(w/2-.3)*s;return [X,y-.6,Z,Math.max(y-.5,height(X,Z)-.1)]})
   if(last&&x>-800&&x<1365&&z>-540&&z<1985)for(const s of [0,1]){const p=last[s],q=now[s];if(p[3]>y||q[3]>y)v.push(p[0],p[1],p[2],q[0],q[1],q[2],q[0],q[3],q[2],p[0],p[1],p[2],q[0],q[3],q[2],p[0],p[3],p[2])}
   last=now})}
  if(v.length){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals();add(g,new T.MeshStandardMaterial({color:0x5b563f,roughness:1,side:T.DoubleSide}))}}
 // 지형 그물이 물과 톱니처럼 만나는 강가를 완만한 풀 둑으로 덮는다. 둑의 두 끝은 물가 선으로 모인다
 for(const [line,x0,z0] of [
  [valley.eastTown.filter((q,i)=>i%3===0&&Math.hypot(q[0]-850,q[1]-185)>120),1000,-250],                 // 골프장 쪽
  [valley.south.filter(q=>q[1]>1500&&q[1]<2050&&q[0]>-900),-520,1500]]){                                  // 마을로 가는 길 쪽
  const p=[],f=[],uv=[],out=[-8,-3,2,8,14,21],n=out.length,mid=line[line.length>>1],nb=line[(line.length>>1)+1],l0=Math.hypot(nb[0]-mid[0],nb[1]-mid[1])
  const side=((nb[1]-mid[1])*(x0-mid[0])-(nb[0]-mid[0])*(z0-mid[1]))/l0>0?1:-1
  line.forEach(([x,z,w],i)=>{const [a,b]=line[Math.max(0,i-1)],[u,v]=line[Math.min(line.length-1,i+1)],l=Math.hypot(u-a,v-b)||1,nx=(v-b)/l,nz=-(u-a)/l,ease=Math.min(1,i/6,(line.length-1-i)/6)
   out.forEach((o,k)=>{const r=w/2+(o<0?o*ease:o),X=x+nx*r*side,Z=z+nz*r*side,y=k===0?-.35:k===1?.1:Math.max(height(X,Z)-(k===5?.4:.04),.1+k*.3*ease-(k===5?2.4:0));p.push(X,y,Z);uv.push(X/502,-Z/502)
    if(i&&k){const q=i*n+k;side>0?f.push(q-n-1,q-1,q-n,q-n,q-1,q):f.push(q-n-1,q-n,q-1,q-n,q,q-1)}})})
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(f);g.computeVertexNormals();add(g,terrain)}
 const zones=new T.Group(),shades={};scene.add(zones)
 const active=new T.MeshBasicMaterial({color:0x10b59d,transparent:true,opacity:.65,depthWrite:false,depthTest:false,fog:false})
 const paving=load('paving.webp');paving.flipY=false
 const base=pbr(0xffffff,.9,0,{map:paving})
 // Align the parking surface grain to metres, retaining existing stall paint.
 base.onBeforeCompile=sh=>{
  sh.uniforms.aggregate={value:noise}
  sh.fragmentShader='uniform sampler2D aggregate;\n'+sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   float grain=texture2D(aggregate,vMapUv*46.).r-.65;
   float fleck=texture2D(aggregate,vMapUv*211.).r-.65;
   vec3 asphalt=mix(vec3(.069,.076,.082),diffuseColor.rgb,.63);
   diffuseColor.rgb=mix(asphalt,diffuseColor.rgb,smoothstep(.52,.76,diffuseColor.g))*(.94+.55*grain+.6*fleck);`)
 }
 for(let [id,points] of Object.entries(d.parcels)){
  let i=+id
  if(d.water.includes(i))horizontal(points,.016,water)
  else if(![129,8,14,65,16,63,67,75,58].includes(i)){
   const a=horizontal(points,-.052,grass,47)
   if(i===22||i===12){
    const g=a.geometry,attr=g.attributes.position
    for(let j=0;j<attr.count;j++)g.attributes.uv.setXY(j,(attr.getX(j)+256)/512,(attr.getZ(j)+256)/512)
    a.material=base
   }
  }
  const district=Object.keys(d.zones).find(id=>d.zones[id].includes(i))
  if(district){
   let patch=horizontal(points,.42,district?(shades[district]??=Object.assign(active.clone(),{color:new T.Color(tint[district])})):active);patch.renderOrder=11;patch.userData.zone=district;zones.add(patch)
   const border=new T.LineLoop(new T.BufferGeometry().setFromPoints(points.map(([x,z])=>new V(x,.54,z))),new T.LineBasicMaterial({color:0x49ffde}));border.userData.zone=district;border.renderOrder=12;border.material.depthTest=false;border.material.fog=false;zones.add(border)
  }
 }
 zones.visible=false;
 // physical campus
 main.scene.position.x=-12;scene.add(main.scene,plant.scene)
 const concrete=surface(load,'concrete_wall_005',1,[2.53,2.92,3.55],.29,.97)
 const stone=concrete.clone()
 stone.color.setRGB(2.03,2.45,3.01)
 concrete.onBeforeCompile=sh=>{
  sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    vec2 grid=vMapUv*vec2(1.25,.95);
    vec2 tile=abs(fract(grid+.5)-.5);
    vec2 aa=max(fwidth(grid),vec2(.00002));
    vec2 joint=1.-smoothstep(vec2(.0015),.002+aa,tile);
    float occlusion=max(joint.x*min(1.,.008/aa.x),joint.y*min(1.,.008/aa.y));
    float shade=fract(sin(dot(floor(grid),vec2(94.63,61.83)))*43781.);
    diffuseColor.rgb=mix(vec3(.34,.356,.36),diffuseColor.rgb,.44)*(.94+shade*.11)*(1.-.51*occlusion);`)
 }
 const pavers=surface(load,'pavement_04',1,[4.62,5.67,7.94],.43,.94)
 // Warm spill on the entrance pavers, kept separate from the daylight material.
 pavers.onBeforeCompile=sh=>{
  sh.uniforms.dark=night
  sh.vertexShader='varying vec3 pavingPos;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\npavingPos=(modelMatrix*vec4(position,1.)).xyz;')
  sh.fragmentShader='varying vec3 pavingPos;uniform float dark;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   vec2 feet=pavingPos.xz;
   vec2 entry=(feet-vec2(0.,31.5))/vec2(8.,5.);
   float door=exp(-dot(entry,entry));
   float spill=exp(-abs(feet.y-28.)*.38)*smoothstep(-39.,-32.,feet.x)*(1.-smoothstep(10.,17.,feet.x));
   float pools=0.;
   ${beds.map(([x])=>`{vec2 q=vec2(abs(abs(feet.x-(${x.toFixed(2)}))-2.2),feet.y-37.78)/vec2(.97,.72);pools+=exp(-dot(q,q));}`).join('\n')}
   totalEmissiveRadiance+=vec3(1.,.63,.32)*diffuseColor.rgb*(1.04*door+.49*spill+.58*pools)*dark*dark;`)
 }
 const reflect=curtainWall({scene,renderer,sky,density,night,low,skydome,horizon,inst,steel,paving,load})
 for(let model of [main,plant])model.scene.traverse(o=>{
  if(!o.isMesh)return
  o.castShadow=o.receiveShadow=true
  let m=o.material
  if(m.name==='AIF_PRECAST'||m.name==='AIF_PLINTH'){
   metricUV(o.geometry,3.8)
   o.material=m.name==='AIF_PRECAST'?concrete:stone
  }
  if(m.name==='AIF_ACCENT'){m.color.set(0x344451);m.roughness=.38;m.metalness=.55}
  if(/glass|lens|glaz|pane/i.test(m.name)){
   // Keep original glazing geometry as dark reveals and as hit targets.
   m.color.set(0x30444b);m.roughness=.31;m.metalness=.4
  }else o.layers.enable(1)
 })
 const cladMaterials=new Set()
 for(const model of [main,plant])model.scene.traverse(o=>{
  if(!o.isMesh||!o.layers.isEnabled(1)||cladMaterials.has(o.material))return
  cladMaterials.add(o.material)
  envelope(o.material,night,noise)
 })
 fittings({inst,steel,low,cylinder})
 // Transformer bays in screened courtyard
 for(let x of [-16,-1,14]){
  inst(white,x,.33,82,11,.72,23,0x939a9d)
  for(let z of [76,88]){
   inst(steel,x,2.55,z,7.6,4.4,6,0x72818a)
   for(let t=-3.65;t<3.8;t+=.39){
    for(let side of [-1,1])inst(steel,x+t,2.75,z+side*3.2,.12,3.87,.94,0x525f62)
   }
   for(let j of [-2.8,0,2.8]){
    inst(steel,x+j,5.6,z,.21,2,.21,0x31373a,0,cylinder)
    for(let i=0;i<5;i++)inst(steel,x+j,5+i*.3,z,.42,.11,.42,0x3b3a34,0,cylinder)
   }
  }
  for(let z of [70,94]){
   for(let j of [-5,5])inst(steel,x+j,4.6,z,.21,9,.21,0x80888c)
   inst(steel,x,9,z,10,.19,.22,0xb2b9bd)
  }
 }
 const asphalt=surface(load,'asphalt_floor',3.4,[.30,.395,.525],.38,.89),stripe=pbr(0xe9e8dc),line=pbr(0xf0bb53)
 groundFinish(asphalt,'road')
 let narrow=null   // 사업지 밖 마을길과 이어지는 끝에서 폭을 줄이는 비율
 function strip(points,width,y,material,offset=0,breaks=null){
  let p=[],u=[],f=[],dist=0
  for(let i=0;i<points.length;i++){
   let [x,z]=points[i],[a,b]=points[Math.max(0,i-1)],[v,w]=points[Math.min(i+1,points.length-1)],ang=Math.atan2(w-b,v-a)
   if(i)dist+=Math.hypot(x-a,z-b)
   for(let t of [offset-width/2,offset+width/2]){
    if(narrow)t*=narrow(dist)
    const xx=x-Math.sin(ang)*t,zz=z+Math.cos(ang)*t
    p.push(xx,height(xx,zz)+(y.call?y(dist):y),zz);u.push(t/12,dist/12)
   }
   let k=2*i;if(i&&(!breaks||!breaks.some(([m,r])=>Math.abs(dist-Math.hypot(x-a,z-b)*.5-m)<r+2.4)))f.push(k-2,k-1,k,k,k-1,k+1)
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(f);g.computeVertexNormals()
  if(!bands.has(material))bands.set(material,[])
  bands.get(material).push(g)
 }
 const bands=new Map()
 const routePaths=[],lightSpots=[]
 const raised=[],raisedAt=(x,z)=>{let best=81,lift=0;for(const [a,b,h] of raised){const u=a-x;if(u>9||u<-9)continue;const v=b-z,g=u*u+v*v;if(g<best){best=g;lift=h}}return lift}
 for(let [index,{p,width:w,style,taper}] of d.paths.entries()){
  const gaps=cuts[index]
  if(gaps.length){
   markings(p,gaps,w,inst,white,height)
  }
  {// 굽은 길이 각져 보이지 않게 점 사이를 곡선으로 채운다
   const dense=[p[0]]
   for(let i=1;i<p.length;i++){
    const b=p[i-1],c=p[i],a=p[i-2]||[2*b[0]-c[0],2*b[1]-c[1]],e=p[i+1]||[2*c[0]-b[0],2*c[1]-b[1]],n=Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/2.5)
    for(let j=1;j<=n;j++){const t=j/n;dense.push(j===n?c:[0,1].map(k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-e[k])*t*t+(3*b[k]-a[k]-3*c[k]+e[k])*t**3)))}
   }
   p=dense
  }
  const small=!!style
  const total=p.reduce((s,[x,z],i)=>i?s+Math.hypot(x-p[i-1][0],z-p[i-1][1]):0,0),least=Math.min(1,8/w),run=w>12?260:90   // 시골 2차로(8 m)까지 천천히 좁아진다
  // 마당으로 들어가는 끝에서는 차선을 지운다
  const open=d.paths[index].gate?[...gaps,[4,16]]:gaps
  narrow=taper?at=>{const k=Math.min(taper[0]?at/run:1,taper[1]?(total-at)/run:1);return least+(1-least)*T.MathUtils.smoothstep(k,0,1)}:null
  const slim=d.paths[index].slim
  if(slim)narrow=at=>slim[1]+(1-slim[1])*T.MathUtils.smoothstep(at,slim[0],slim[0]+45)
  // 연구동 앞마당과 겹치는 좁은 구간은 조금 높여 포장이 앞마당에 덮이지 않게 한다
  const lift=slim?at=>.085*T.MathUtils.smoothstep(at,14,26)*(1-T.MathUtils.smoothstep(at,slim[0]+10,slim[0]+30)):null,up=y=>lift?at=>y+lift(at):y
  // 출입로 어귀에서는 길가 선을 끊는다
  const mouths=[[],[]]
  for(const q of city.drives||[]){const [ex,ez]=q.p[1];let s=0,best=[1e9]
   for(let i=1;i<p.length;i++){const l=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);s+=l;const g=Math.hypot(p[i][0]-ex,p[i][1]-ez);if(g<best[0])best=[g,s,(p[i][0]-p[i-1][0])*(ez-p[i][1])-(p[i][1]-p[i-1][1])*(ex-p[i][0])]}
   if(best[0]<w/2+1)mouths[best[2]>0?1:0].push([best[1],q.width/2+(q.width>6?1.2:0)])}
  if(lift){let s=0;p.forEach((q,i)=>{if(i)s+=Math.hypot(q[0]-p[i-1][0],q[1]-p[i-1][1]);raised.push([...q,lift(s)])})}
  if(taper&&narrow){   // 마을 길로 이어지는 끝에서는 보도가 차도 쪽으로 서서히 좁아지며 사라진다
   const road=narrow,side=small?1.3:6,fade=small?45:130
   narrow=at=>{const k=Math.min(taper[0]?at/fade:1,taper[1]?(total-at)/fade:1);return (w*road(at)+side*(.05+.95*T.MathUtils.smoothstep(k,.06,1))*road(at)**.4)/(w+side)}
   strip(p,w+side,up(.051),sidewalk);narrow=road
  }else strip(p,w+(small?1.3:6),up(.051),sidewalk);strip(p,w,up(.093),asphalt)
  // 트럭이 드나드는 길가의 보행자 난간. 교차로와 출입로 어귀는 비운다
  if(d.paths[index].gate){let s=0;const all=p.slice(1).reduce((t,q,i)=>t+Math.hypot(q[0]-p[i][0],q[1]-p[i][1]),0)
   for(let i=1;i<p.length;i++){const [a,b]=p[i-1],[c,e]=p[i],l=Math.hypot(c-a,e-b),m=s+l/2;s+=l;if(l<.3||m<3||m>all-20)continue
    for(const side of [-1,1]){if(mouths[side>0?1:0].some(([at,r])=>Math.abs(at-m)<r+3))continue
     const nx=-(e-b)/l*side*(w/2+.55),nz=(c-a)/l*side*(w/2+.55),x=(a+c)/2+nx,z=(b+e)/2+nz,y=height(x,z)+.06,yaw=-Math.atan2(e-b,c-a)
     for(const h of [.98,.55])inst(steel,x,y+h,z,l*1.04,.05,.05,0x8b949a,yaw);inst(steel,a+nx,y+.5,b+nz,.07,1,.07,0x7b858b,yaw)}}
  }
  if(!small||w>7)strip(p,.235,up(.126),line,0,[...open,...mouths.flat().filter(m=>m[1]>4)])
  for(let side of [-1,1]){
   strip(p,.19,up(.123),stripe,side*(w/2-.45),[...open,...mouths[side>0?1:0]])
   let path=new T.CatmullRomCurve3(p.map(([x,z])=>new V(x,height(x,z),z)))
   path.arcLengthDivisions=600
   let L=path.getLength()
   // 막다른 길과 마당으로 들어가는 길에는 오가는 차를 두지 않는다
   if(!small&&side==1){path.quiet=!!d.paths[index].gate||(city.turns||[]).some(t=>Math.hypot(p[0][0]-t[0],p[0][1]-t[1])<3||Math.hypot(p.at(-1)[0]-t[0],p.at(-1)[1]-t[1])<3);if(narrow){path.slim=narrow;path.lift=lift||(()=>0)}routePaths.push(path)}
   if(!small)for(let a=4;a<L-6;a+=10){
    let u=a/L,b=path.getPointAt(u),dir=path.getTangentAt(u),lat=new V(-dir.z,0,dir.x),yaw=-Math.atan2(dir.z,dir.x)
    if(narrow&&narrow(a)<.98)continue
    if(w>12&&!gaps.some(([m,r])=>Math.abs(a-m)<r+6))inst(white,b.x+lat.x*side*w*.24,b.y+.123,b.z+lat.z*side*w*.24,4.35,.025,.19,0xe5e4d8,yaw,geomBox,false)
    if(a%40===4&&!gaps.some(([m,r])=>Math.abs(a-m)<r+5)&&!(d.paths[index].gate&&a<30)&&!(city.turns||[]).some(t=>Math.hypot(b.x-t[0],b.z-t[1])<t[2]+4)&&!(city.drives||[]).some(q=>{const [u,v]=q.p[1];return Math.hypot(b.x+lat.x*side*w/2-u,b.z+lat.z*side*w/2-v)<q.width/2+2})){
     let x=b.x+lat.x*side*(w/2+.7),z=b.z+lat.z*side*(w/2+.7),y=height(x,z)
     lightSpots.push([x-lat.x*side*1.9,y,z-lat.z*side*1.9,yaw])
     inst(steel,x,y+4.6,z,.105,9.2,.105,0x607078,0,cylinder)
     inst(steel,x-lat.x*side,y+9.1,z-lat.z*side,.23,.18,2.4,0x687479,yaw)
     inst(lamp,x-lat.x*side*1.7,y+8.97,z-lat.z*side*1.7,.27,.12,.94,0xffdfb3,yaw)
    }
   }
  }
 }
 narrow=null
 // 물류 마당과 연구동으로 들어가는 출입로. 보도 위로 낮은 턱처럼 지나간다
 for(const {p:[[x,z],[u,v]],width:w} of city.drives||[]){
  const L=Math.hypot(u-x,v-z),n=Math.max(2,Math.ceil(L/1.5)),p=Array.from({length:n+1},(_,i)=>[x+(u-x)*i/n,z+(v-z)*i/n])
  const high=raisedAt(u,v),rise=y=>at=>y+Math.max(L>10?.072*T.MathUtils.smoothstep(L-at,3.5,6.5):0,high*(1-T.MathUtils.smoothstep(L-at,7,11)))
  strip(p,w+.9,rise(.086),sidewalk);strip([...p,[u+(u-x)/L*1.8,v+(v-z)/L*1.8]],w,rise(.0965),asphalt)
 }
 // 길이 만나는 모서리
 for(const f of city.fillets||[])for(const [ring,y,m] of [[f.s,.0535,sidewalk],[f.a,.0945,asphalt]]){
  if(!ring)continue
  const g=new T.ShapeGeometry(new T.Shape(ring.map(([x,z])=>new T.Vector2(x,-z)))).rotateX(-Math.PI/2),q=g.attributes.position,uv=g.attributes.uv
  for(let i=0;i<q.count;i++){q.setY(i,height(q.getX(i),q.getZ(i))+y+raisedAt(...ring[0]));uv.setXY(i,q.getX(i)/12,q.getZ(i)/12)}
  if(!bands.has(m))bands.set(m,[]);bands.get(m).push(g)
 }
 // 막다른 끝의 회차로
 for(const [x,z,radius] of city.turns||[])for(const [r,y,m] of [[radius+3,.051,sidewalk],[radius,.093,asphalt]]){
  const g=new T.CircleGeometry(r,40).rotateX(-Math.PI/2),q=g.attributes.position,uv=g.attributes.uv
  for(let i=0;i<q.count;i++){q.setXYZ(i,x+q.getX(i),height(x,z)+y,z+q.getZ(i));uv.setXY(i,q.getX(i)/12,q.getZ(i)/12)}
  if(!bands.has(m))bands.set(m,[]);bands.get(m).push(g)
 }
 // 회차로 가운데 화단
 const drum=new T.CylinderGeometry(.5,.5,1,44)
 for(const [x,z,radius] of city.turns||[]){const y=height(x,z),r=radius*.40;inst(white,x,y+.15,z,r*2,.30,r*2,0xb9b4a8,0,drum);inst(white,x,y+.27,z,r*2-.5,.10,r*2-.5,0x4b5a32,0,drum);for(let i=0;i<9;i++){const a=i*2.4,q=r*.72*Math.sqrt((i+.5)/9);inst(hedgeMat,x+Math.cos(a)*q,y+.55,z+Math.sin(a)*q,1.3,.75+.25*(i%3),1.3,[0x475c2c,0x647735,0x39512a][i%3],i,bush)}}
 for(let [material,geoms] of bands){let g=mergeGeometries(geoms);add(g,material);for(let geo of geoms)geo.dispose()}
 // 다리 난간: 물 위를 지나는 구간만(tools/roads3.py)
 for(const [x,z,w,l,yaw,sides] of city.bridges||[])for(const s of sides){
  const dx=Math.sin(yaw)*l/2*s,dz=Math.cos(yaw)*l/2*s,y=height(x,z)
  inst(white,x+dx,y+.12,z+dz,w,.62,.46,0xbab7ad,yaw)
  inst(steel,x+dx,y+1.08,z+dz,w,.1,.12,0x859096,yaw);inst(steel,x+dx,y+.76,z+dz,w,.05,.06,0x859096,yaw)
  for(const i of [-w/4,w/4])inst(steel,x+dx+i*Math.cos(yaw),y+.72,z+dz-i*Math.sin(yaw),.08,.72,.08,0x798487)
 }
 hedgeMat.onBeforeCompile=sh=>leafy(sh,night)
 // entrance terraces, curbs and gardens
 for(let [x,z,w,l] of [[-33,81,8,56],[22,81,8,56],[55,55,5,111],[147,66,14,80],[-76,104,95,5],[-16,137,202,25],[-69,0,4,70]]){
  inst(white,x,.09,z,w+.34,.28,l+.34,0xaca899)
  inst(grass,x,.23,z,w,.18,l,0xffffff)
  for(let i=0;i<Math.max(w,l)/2.8;i++){
   const t=(rand()-.5)*.81
   inst(hedgeMat,x+t*w,.54,z+t*l,1.8+rand(),.5+rand()*.83,1.8+rand(),[0x475c2c,0x647735,0x39512a][i%3],rand(),bush)
  }
 }
 // Riverside trail, street lighting, planted entrance court
 const trails=city.trails
 // Match the diagonal used by the indexed surface even on steep grades.
 function floor(x,z){
  const [a,u]=coord(x),[b,v]=coord(z),k=b*n+a
  return heights[k]*(1-Math.max(u,v))+heights[k+1]*Math.max(0,u-v)+heights[k+n]*Math.max(0,v-u)+heights[k+n+1]*Math.min(u,v)+relief.delta(x,z)
 }
 for(const points of trails){
  const path=new T.CatmullRomCurve3(points.map(([x,z])=>new V(x,0,z)))
  for(let i=1;i<path.getLength();i+=7){
   let v=path.getPointAt(i/path.getLength());d.trees.push([v.x+4,v.z,5+rand()*6])
  }
 }
 plaza({inst,steel,white,lamp,stone,pavers,add,cylinder,low})
 for(let [x,z] of [[-118,29],[-95,29],[-80,29],[68,40],[81,40],[95,40],[109,40],[123,40],[138,40]]){
  inst(white,x,.45,z,5.3,.92,2.8,0xbcb5a7);inst(white,x,1,z,5,.24,2.5,0x506039)
  d.trees.push([x,z,6.6+rand()*3])
  for(let i=0;i<7;i++)inst(hedgeMat,x+rand()*4-2,1.1,z+rand()-.5,1,.6+rand()*.4,1,0x394f23,rand(),bush)
 }
 // G53A entrance axis x=0. Continue the metal cladding around the bend in
 // the curtain wall. The top edge sits just below the existing coping.
 const fascia=pbr(0x233343,.49,.42)
 function clad(x1,z1,x2,z2,panels){
  const span=Math.hypot(x2-x1,z2-z1),yaw=-Math.atan2(z2-z1,x2-x1)
  const c=Math.cos(yaw),s=Math.sin(yaw)
  function band(mat,u,y,d,w,h,b,color){
   inst(mat,x1+c*u+s*d,y,z1-s*u+c*d,w,h,b,color,yaw)
  }
  band(fascia,span/2,15.31,0,span+.05,1.92,.43,0xffffff)
  band(steel,span/2,16.245,.045,span+.065,.095,.43,0x53606b)
  band(steel,span/2,14.36,.045,span+.065,.065,.41,0x131d28)
  for(let i=1;i<panels;i++)band(fascia,i*span/panels,15.3,.217,.024,1.8,.012,0x49555e)
 }
 clad(-39,23.475,-14.5,28.175,8)
 clad(-14.5,28.175,15.24,28.175,9)
 const glyphs=lettering(),edge=pbr(0x424d59,.47,.43)
 const entrance=pbr(0xf5f6f2,.42,.14),west=pbr(0x172b42,.53,.2)
 function mount(face,trim,x,y,z,cap,yaw){
  const sign=add(glyphs,[face,trim],true,false)
  sign.name='AI DATA CENTER'
  sign.position.set(x,y,z)
  sign.rotation.y=yaw
  sign.scale.set(cap,cap,cap)
 }
 mount(entrance,edge,0,15.3,28.38,1.29,0)
 // Solid precast spandrel above the west glazing, between y=24 and 29.2.
 mount(west,pbr(0x101b28,.66,.13),-53.99,26.58,-10,2.1,-Math.PI/2)
 for(let z=-26.1;z<8;z+=5)inst(steel,-54.115,14,z,.27,20.4,.16,0x819198)
 performance.mark("city:streets")
 const roadside=load('districts/roadsides.webp?v=14')
 roadside.anisotropy=1
 const vehicles=traffic({load,scene,low,rand,routePaths,night,roadside})
 let plane=new T.PlaneGeometry(1,1);plane.translate(0,.5,0)
 const woods=Array.from({length:7},(_,i)=>
  new T.MeshLambertMaterial({map:load('districts/tree14-'+i+'.webp'),alphaTest:.34,side:T.DoubleSide}))
 for(const mat of woods){
  mat.map.anisotropy=1
  if(low)mat.map.wrapS=mat.map.wrapT=T.ClampToEdgeWrapping
 }
 for(const mat of woods)mat.onBeforeCompile=sh=>{
  sh.uniforms.hillLight={value:hills};sh.uniforms.hillSky=night
  sh.vertexShader='varying float cardFace;varying vec3 standColour;uniform sampler2D hillLight;uniform float hillSky;\n'+sh.vertexShader
   // 위에서 내려다볼 때 십자로 세운 판이 둥근 수관 밖으로 삐져나오지 않게 좁힌다.
   .replace('#include <begin_vertex>',`#include <begin_vertex>
     #ifdef USE_INSTANCING
      vec3 cardEye=cameraPosition-(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz;
      transformed.x*=mix(1.,.56,smoothstep(.50,.84,normalize(cardEye).y));
      vec2 cardSide=normalize(instanceMatrix[0].xz);
      cardFace=abs(dot(normalize(cardEye.xz+vec2(1.e-4)),vec2(-cardSide.y,cardSide.x)));
     #endif`)
   .replace('#include <defaultnormal_vertex>',`#include <defaultnormal_vertex>
     transformedNormal=normalMatrix*vec3(0.,1.,0.);
     standColour=vec3(.029,.046,.018);cardFace=1.;
     #ifdef USE_INSTANCING
      vec3 root=instanceMatrix[3].xyz;
      vec3 m=texture2D(hillLight,root.xz/6144.+.5).rgb;
      float e=mix(m.r,m.b,smoothstep(.0,.46,hillSky));
      float seed=fract(dot(root.xz,vec2(.789,.343)));
      vec3 woodland=mix(vec3(.010,.027,.022),vec3(.058,.084,.019),clamp(m.g+seed*.28-.1,0.,1.));
      standColour=mix(standColour,woodland*(.39+1.18*e*e)+vec3(.002,.004,.006),smoothstep(0.,4.,root.y));
     #endif`)
  sh.fragmentShader='varying float cardFace;varying vec3 standColour;\n'+sh.fragmentShader
   .replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
    float remote=smoothstep(85.,460.,gl_FragCoord.w>0.?1./gl_FragCoord.w:0.);
    float variation=clamp(.31+.28*vMapUv.y+10.7*diffuseColor.g,.34,1.84);
    diffuseColor.rgb=mix(diffuseColor.rgb,standColour*variation,.68*remote);`)
   .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal *= faceDirection;')
  // At grazing angles the last mip levels average the entire tree into
  // one opaque texel. Bound the footprint and taper the cutout at its tip.
  sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`
   vec2 dxLeaf=dFdx(vMapUv), dyLeaf=dFdy(vMapUv);
   float widthLeaf=max(dot(dxLeaf,dxLeaf),dot(dyLeaf,dyLeaf));
   float leafLevel=clamp(.5*log2(max(widthLeaf,1.e-8))+8.38,0.,5.1);
   vec4 foliage=textureLod(map,vMapUv,leafLevel);
   vec2 tip=vec2((vMapUv.x-.5)*1.82,max(0.,vMapUv.y-.58)*2.04);
   float edge=1.-smoothstep(.74,1.08,dot(tip,tip)+.10*(1.-foliage.a));
   // 옆면이 보이는 판은 잎이 세로로 늘어나므로 지운다. 십자의 다른 판이 항상 정면을 맡는다.
   foliage.a*=edge*smoothstep(.34,.58,cardFace);
   diffuseColor*=foliage;`)
 }
 const treesLOD=plantBeds(woods)
 scene.add(...nursery.children.slice())
 // Trees in the former deck gaps must be removed from all LODs, including
 // the planar contact shadows. Keep the seed sequence for unaffected trees.
 const ponds=[...d.water.map(i=>d.parcels[i]),...city.water.map(r=>r[1]),...links].map(r=>[r,...[0,1].flatMap(k=>[Math.min(...r.map(q=>q[k])),Math.max(...r.map(q=>q[k]))])]),brooks=Object.values(valley).flat().filter(q=>Math.abs(q[0])<1700&&Math.abs(q[1])<1900)
 // 나무 수천 그루를 물길·찻길 수천 곳과 하나씩 견주지 않도록 64m 칸에 나눠 담는다
 const none=[],cell=(x,z)=>Math.floor(x/64)*4096+Math.floor(z/64),sort=(items,box)=>{
  const m=new Map()
  for(const q of items){const [a,b,c,e]=box(q);for(let i=Math.floor(a/64);i<=Math.floor(b/64);i++)for(let j=Math.floor(c/64);j<=Math.floor(e/64);j++){const k=i*4096+j;m.has(k)?m.get(k).push(q):m.set(k,[q])}}
  return m
 },brookAt=sort(brooks,([x,z,w])=>[x-w/2-1,x+w/2+1,z-w/2-1,z+w/2+1])
 const wet=([x,z])=>ponds.some(([r,a,b,c,e])=>x>a&&x<b&&z>c&&z<e&&within(x,z,r))||(brookAt.get(cell(x,z))||none).some(q=>Math.abs(x-q[0])<q[2]/2+1&&Math.hypot(x-q[0],z-q[1])<q[2]/2+1)
 const lanes=village.roads.flatMap(r=>r.slice(1).map((q,i)=>[r[i],q])).filter(([a])=>Math.abs(a[0])<1900&&Math.abs(a[1])<1900)
 const laneAt=sort(lanes,([a,b])=>[Math.min(a[0],b[0])-8,Math.max(a[0],b[0])+8,Math.min(a[1],b[1])-8,Math.max(a[1],b[1])+8])
 const inundated=new Set([...d.trees,...city.trees].filter(t=>wet(t)||(laneAt.get(cell(t[0],t[1]))||none).some(([a,b])=>{const dx=b[0]-a[0],dz=b[1]-a[1],k=Math.max(0,Math.min(1,((t[0]-a[0])*dx+(t[1]-a[1])*dz)/(dx*dx+dz*dz)));return Math.hypot(a[0]+dx*k-t[0],a[1]+dz*k-t[1])<8})))
 // 화물차가 서고 도는 포장 마당 위의 나무도 뺀다
 for(const b of city.buildings)if(b.kind==='depot'){
  const a=b.a*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
  for(const t of d.trees){const x=t[0]-b.x,z=t[1]-b.z,u=x*c+z*s,v=z*c-x*s-b.l/2;if(Math.abs(u)<b.w/2+2.5&&v>0&&v<(u>-52&&u<71?33.5:25.5))inundated.add(t)}
 }
 const dry=t=>!inundated.has(t)
 city.trees=city.trees.filter(dry)
 neighbourhood({scene,data:village,valley,height,noise,load,night,low})
 crowns(scene,load,stands,d.trees.filter(dry),height,night,low,hills)
 performance.mark('city:canopy')
 // Vary height and species over a whole stand as well as individual trees.
 for(const tree of d.trees){
  const [x,z,h]=tree
  const dist=x*x+z*z,near=dist<235000
  if(low&&!near&&rand()<.38)continue
  const y=height(x,z)-.14,angle=rand()*Math.PI
  const stand=.48+.23*Math.sin(x*.043+z*.027)+.25*Math.sin(x*.022-z*.051)
  const wild=y>1.4||dist>310000
  const pine=wild&&rand()<.08+.54*stand
  const i=pine?3+Math.floor(rand()*2):rand()<(wild?.7:.44)?5+Math.floor(rand()*2):Math.floor(rand()*3)
  const b=(.29+rand()*.167)*(i===2?.69:1)*(.81+.31*stand)*(pine?1.42:1)
  const co=y>1.6?new C(b*.57,b*.69,b*.74):new C(b*.70,b*.76,b*.83),count=dist<68000&&!low?3:2
  const w=h*(.99+rand()*.33)*(y>1.6?.76:.92)
  if(inundated.has(tree))continue
  const cards=[]
  for(let q=0;q<count;q++)cards.push(inst(woods[i],x,y,z,w,h,1,co,angle+q*Math.PI/count,plane,near))
  if(dist<75000)cards.push(inst(white,x,y+h*.19,z,.148,h*.4,.148,0x463a2d,0,cylinder,false))
  if(h<24){
   gardenLOD.street(x,y,z,h,angle,pine,new C(.72,.76,.70).multiplyScalar(.62+b),cards)
   if(h>4.3&&y<1.2&&i%3===1&&dist>180**2)
    gardenLOD.patch(0,x,y+.145,z,1.22,.69,1.28,angle,new C(.74,.78,.72))
  }
  if(!low&&wild&&dist<960000&&y>3&&rand()>.51){
   const offset=rand()*h*.67+.4*h,xx=x+Math.sin(angle)*offset,zz=z+Math.cos(angle)*offset
   const yy=height(xx,zz)-.27
   if(yy>2&&!inGolf(xx,zz,city.golfBoundary)){
    const H=h*(.39+rand()*.38),j=rand()>.5?6:5
    for(let a of [0,1.57])inst(woods[j],xx,yy,zz,H*1.35,H,1,co,angle+.3+a,plane,false)
   }
  }
 }
 d.trees=d.trees.filter(dry)
 flush()
 // contact shading at foundations, planting beds and machine feet
 const oc=(typeof document==='undefined'?new OffscreenCanvas(1,1):document.createElement('canvas'));oc.width=oc.height=1536
 const ctx=oc.getContext('2d');ctx.scale(3,3);ctx.translate(256,256)
 function contact(x,z,w,l,amount){
  ctx.save();ctx.translate(x,z);ctx.scale(w,l)
  let grad=ctx.createRadialGradient(0,0,0,0,0,1);grad.addColorStop(0,'rgba(7,13,22,'+amount+')');grad.addColorStop(1,'rgba(7,13,22,0)');ctx.fillStyle=grad;ctx.fillRect(-1,-1,2,2);ctx.restore()
 }
 for(const [x,z] of vehicles.parked){
  contact(x,z,1.88,3.44,.89)
  for(const k of [-1.4,0,1.4])contact(x,z+k,1.57,1.42,.8)
 }
 for(let [x,z,h] of d.trees)if(Math.abs(x)<250&&Math.abs(z)<250)contact(x,z,h*.77,h*.68,.67)
 for(let [x,z] of beds){
  contact(x,z,6.4,3.7,.46)
  for(let j=-2;j<=2;j++)contact(x+j,z,1.77,2.45,.72)
 }
 for(let i=0;i<9;i++){
  const x=i<4?-124.5+i*13:74+(i-4)*13,z=i<4?-9:76
  for(let dz of [-15,-3,14])contact(x,z+dz,10,10,.72)
 }
 for(let [x,z,w,l] of [[101,-18,86,106],[-13,-2,90,62],[-42,204,78,46],[109,203,86,56]]){
  for(let a=-w/2;a<w/2;a+=3)for(let sign of [-1,1])contact(x+a,z+sign*l/2,7,7,.31)
  for(let a=-l/2;a<l/2;a+=3)for(let sign of [-1,1])contact(x+sign*w/2,z+a,7,7,.31)
 }
 for(let i=-2;i<=2;i++)contact(i*9,82,12,21,.69)
 const ao=new T.CanvasTexture(oc)
 const mAO=new T.MeshBasicMaterial({map:ao,transparent:true,depthWrite:false,toneMapped:false})
 const planeAO=add(new T.PlaneGeometry(512,512).rotateX(-Math.PI/2),mAO,false,false);planeAO.position.y=-.035
 const lit=new T.MeshBasicMaterial({color:0xffb65c,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
 const glowCanvas=(typeof document==='undefined'?new OffscreenCanvas(1,1):document.createElement('canvas'));glowCanvas.width=glowCanvas.height=128
 let lightCtx=glowCanvas.getContext('2d'),grad=lightCtx.createRadialGradient(64,64,0,64,64,64)
 grad.addColorStop(0,'#ffffff');grad.addColorStop(.35,'#a9a9a9');grad.addColorStop(1,'#000000')
 lightCtx.fillStyle=grad;lightCtx.fillRect(0,0,128,128)
 lit.map=new T.CanvasTexture(glowCanvas)
 // Warm downward-cutoff illumination. No screen-space bloom or lens flare.
 const spill=new T.MeshBasicMaterial({map:lit.map,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false})
 const lamps=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),spill,lightSpots.length)
 lamps.userData.road=true
 lightSpots.forEach(([x,y,z,angle],i)=>{
  dummy.position.set(x,y+.177,z);dummy.rotation.set(0,angle,0);dummy.scale.set(29,1,14)
  dummy.updateMatrix();lamps.setMatrixAt(i,dummy.matrix)
  lamps.setColorAt(i,new C(i%5===0?0xffb868:0xff9c48))
 })
 scene.add(lamps)
 const pools=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
 for(let x=-127;x<=164;x+=31){
  for(let z of [42,120]){
   if((x>-8&&x<23)||Math.abs(x-47)<5)continue
   inst(steel,x,3.9,z,.098,7.8,.098,0x45515a,0,cylinder)
   inst(lamp,x,7.8,z,.39,.15,1.6,0xe6e8dd)
   inst(lit,x,.21,z,23,1,26,0xffcb94,0,pools,false)
  }
 }
 flush()
 // Keep distant AI details out of the other districts' draw lists.
 for(const o of scene.children){
  if(o.isInstancedMesh&&!o.userData.village&&!o.userData.garden&&!o.userData.road&&o.material!==lit&&!woods.includes(o.material)&&!o.isLight&&o.material!==white&&o.material!==hedgeMat&&o.material!==grass&&o.material!==steel&&o.material!==lamp)aiNear.push(o)
 }
 // Only the static surroundings are needed for the glazing. In particular,
 // never sample the same render target while drawing into it.
 for(const o of scene.children){
  if(o===skydome||o.isLight||o.isInstancedMesh||o.geometry===ground||o.material===base||o.material===asphalt||o.material===pavers)o.layers.enable(1)
 }
 for(const o of scene.children){
  if(o===skydome||o.isLight||o.geometry===ground||o.material===base||o.material===asphalt||o.material===grass||o.material===water||woods.includes(o.material))o.layers.enable(3)
 }
 performance.mark("city:trees")
 const parkPaths=parkWalks(city,d.parcels[90])
 const updateGrass=walks({parkPaths,scene,field,city,groundFinish,low,floor,seeds:await seeds,trails})
 const district=districts({props,load,valley,parkPaths,field,floor,roadside,groundFinish,renderer,scene,city,d,assets,low,night,noise,horizontal,water,height,woods,sky,horizon,density,skydome,gardenLOD})
 const streets=street({props,scene,renderer,data:{...plazas,bench:plazas.bench.concat(plazas.seats||[])},noise,groundFinish,low,shrub:hedge(true),shrubMat:hedgeMat})
 const settings=[
  [0xffedd6,5.6,.66,.40,.60,0x9dbbdc,.00023,0,.85],
  [0xffb070,4.2,.62,.30,.26,0xdcb490,.00034,.46,1.16],
  [0xa5bcea,.70,.62,.18,.048,0x25344f,.00048,1,1.16]]
 const dirs=[new V(347,289,146),new V(-424,113,150),new V(184,326,300)]
 let value=0,shadowFrame=0
 // [centre X, centre Z, path angle, paving level, half-length, pedestrian count]
 function tick(t,dt,target,cam,sector='ai',look=new V(),outingStart=0){
  updateGrass(cam.position)
  district.tick(cam,t,sector,look);const walkers=streets.tick(t,cam.position)
  const closeAI=cam.position.length()<(low?520:720)
  for(const obj of aiNear)obj.visible=closeAI
  treesLOD(cam.position);gardenLOD.tick(cam.position,t)
  clock.value=t;value+=(target-value)*(1-Math.exp(-dt*4))
  const a=Math.floor(value),b=Math.min(a+1,2),f=value-a,r=i=>T.MathUtils.lerp(settings[a][i],settings[b][i],f),color=i=>new C(settings[a][i]).lerp(new C(settings[b][i]),f)
  const close=cam.position.distanceTo(new V(0,5,34))<84
  const local=sector!=='ai'&&sector!=='all'
  const airborne=T.MathUtils.smoothstep(cam.position.y,130,520)
  const onFoot=cam.position.y<10&&Math.hypot(cam.position.x-701,cam.position.z-740)<60
  const extent=onFoot?41:close?74:sector==='all'?cam.position.y>600?1280:cam.position.y>240?845:385:local?(cam.position.y>138?382:211):246
  if(sun.shadow.camera.right!==extent){
   Object.assign(sun.shadow.camera,{far:extent>620?4900:1120,left:-extent,right:extent,top:extent,bottom:-extent})
   sun.shadow.camera.updateProjectionMatrix()
   renderer.shadowMap.needsUpdate=true
  }
  const far=cam.position.y>215
  const step=far?80:22
  const tx=local||sector==='all'?Math.round(look.x/step)*step:0,tz=local||sector==='all'?Math.round(look.z/step)*step:close?30:0
  // Hold the light and its map together over long flights. Apply the final
  // target on the next scheduled shadow pass even when the flight has ended.
  if(tx!==sun.target.position.x||tz!==sun.target.position.z){
   if(!far||shadowFrame++%(low?6:3)===0)renderer.shadowMap.needsUpdate=true
   if(renderer.shadowMap.needsUpdate)sun.target.position.set(tx,0,tz)
  }
  sun.position.copy(dirs[a]).lerp(dirs[b],f).multiplyScalar(extent>620?4.6:1).add(sun.target.position);sun.color.copy(color(0));sun.intensity=r(1);fill.intensity=r(2);scene.environmentIntensity=r(3);scene.backgroundIntensity=r(4);scene.fog.color.copy(color(5));scene.fog.density=r(6)*T.MathUtils.lerp(1,.242-.046*T.MathUtils.smoothstep(cam.position.y,480,1080),T.MathUtils.smoothstep(cam.position.y,82,348))
  scene.fog.color.lerp(new C(0x93b0ca),airborne*.92*(1-r(7)))
  night.value=r(7);renderer.toneMappingExposure=r(8)*(1+.028*airborne)
  scene.environmentIntensity*=1-(.38-.44*(1-r(7)))*airborne
  fill.intensity*=1-(.37-.55*(1-r(7)))*airborne;sun.intensity*=1+.08*airborne
  spill.opacity=.51*night.value**1.56;lamps.visible=night.value>.01
  lit.opacity=night.value*.38;lamp.emissive.set(0xffbc6e).multiplyScalar(night.value*3)
  entrance.emissive.set(0xfff3dd).multiplyScalar(.12+night.value*.93)
  west.emissive.set(0xf4efe2).multiplyScalar(night.value**2*.61)
  horizon.value.copy(scene.fog.color);density.value=r(4)*1.5
  vehicles.tick(t,cam)
  if(!boot&&cam.position.y<150&&Math.hypot(cam.position.x-701,cam.position.z-740)<230){
   prepareCrowd().catch(e=>{console.error('Resident assets',e);boot=null})
  }
  const nearWalk=crowd?.(t,cam,sector,outingStart)||walkers
  if(nearWalk&&cam.position.y<8&&Math.floor(t*10)!==Math.floor((t-dt)*10))renderer.shadowMap.needsUpdate=true
 }
 await Promise.all([decoded(),early,entry==='all'?null:streets.begin()])
 return {scene,skydome,tick,figures:streets.begin,waterView:(camera,t,travel)=>mirror(camera,t,sun,travel),reflect,height,zones,d,city,district,main:main.scene,plant:plant.scene}
}
