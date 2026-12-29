import {forum} from './forum.js?v=212'
import {heroForm} from './hero-forms.js?v=212'
import {clubhouse} from './clubhouse.js?v=117'
import {mainHall} from './datacenter.js?v=120'
import {finishWalk} from './walkways.js?v=238'
import {linksMaterial,linksSurface} from './field.js?v=19'
import {reedClump} from './stream.js?v=247'
import {servicePose,runs} from './freight.js?v=15'
import {trimMaterial,carSkin} from './motor.js?v=129'
import {lorryCab,lorryParts,cargoBox,lorryWheel,AXLE} from './truck.js?v=107'
import {acrossStream} from './flight.js?v=253'
import * as T from './vendor/three.module.min.js'
import {sapling} from './groves.js?v=256'
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js'
import {doorway} from './doorway.js?v=155'
import {surveyZones} from './rooms.js?v=155'
import {cityMaterials} from './city-materials.js?v=223'
import {lettering} from './sign.js?v=20261218-11'
import alphabet from './assets/districts/letters.js'

export function inGolf(x,z,outline){
 if(z>153||z< -783||x< -278||x>1309)return false
 let inside=false
 for(let i=0,j=outline.length-1;i<outline.length;j=i++){
  const a=outline[i],b=outline[j]
  if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside
 }
 return inside
}
export function fairways(terrain,load,hills,night,field){
 const mask=load('districts/course.png')
 mask.flipY=false;mask.colorSpace=T.NoColorSpace
 mask.wrapS=mask.wrapT=T.ClampToEdgeWrapping
 // 사업지 밖 골짜기의 풀밭 바닥(R), 하천 둔치(G), 물 밑(B). 밭과 집은 neighbourhood.js 가 입체로 올린다
 const valley=load('districts/vale.webp?v=15');valley.flipY=false;valley.wrapS=valley.wrapT=T.MirroredRepeatWrapping
 // 도시 안쪽 바탕 땅은 필지 잔디(walkways.js 의 lawn, flight.js 의 land)와 같은 식으로 칠해 경계가 보이지 않게 한다
 const shade=load('districts/streets.webp'),grain=load('noise.webp');for(const t of [shade,grain])t.colorSpace=T.NoColorSpace
 shade.flipY=false;shade.wrapS=shade.wrapT=T.ClampToEdgeWrapping
 terrain.onBeforeCompile=sh=>{
  sh.uniforms.valleyMap={value:valley};sh.uniforms.streetAO={value:shade};sh.uniforms.streetGrain={value:grain}
  sh.uniforms.terrainCover={value:mask}
  sh.uniforms.hillLight={value:hills};sh.uniforms.hillSky=night
  sh.vertexShader='varying float landY; varying vec2 terrainXZ;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nterrainXZ=position.xz;landY=position.y;')
  sh.fragmentShader='varying float landY; varying vec2 terrainXZ;uniform sampler2D terrainCover,hillLight,valleyMap,streetAO,streetGrain; uniform float hillSky;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   // Cool diffuse skylight in the gullies, warmer on the exposed shoulders.
   vec2 regionalUV=terrainXZ/6144.+.5;
   vec3 region=texture2D(hillLight,regionalUV).rgb;
   float edge=1.-smoothstep(.425,.50,max(abs(regionalUV.x-.5),abs(regionalUV.y-.5)));
   region=mix(vec3(.68,.44,.58),region,edge);
   float sun=mix(region.r,region.b,smoothstep(.0,.46,hillSky));
   // Correlate tree colour with the drainage region and vary the scale
   // and orientation of canopy texture between stands.
   vec2 drift=texture2D(hillLight,regionalUV,3.).gb-.5;
   vec2 st=vMapUv+.051*drift;
   vec3 canopy=texture2D(map,st,-.73).rgb;
   vec3 micro=texture2D(map,mat2(.76,.65,-.65,.76)*st*1.72,-.52).rgb;
   vec3 patchTone=texture2D(map,mat2(.45,.89,-.89,.45)*st*.234).rgb;
   float details=mix(canopy.g,micro.g,.21);
   float value=clamp(.82+(details-.047)*28.+(patchTone.g-.044)*6.,.28,1.72);
   float tone=clamp(region.g+(canopy.r-canopy.b)*4.2+drift.x*.27+(patchTone.r-.029)*4.,0.,1.);
   vec3 colour=mix(vec3(.0085,.0150,.0085),vec3(.027,.038,.0145),tone);
   vec3 ambient=vec3(.002,.005,.009)*(1.24-sun);
   diffuseColor.rgb=value*(ambient+colour*(.28+.91*sun*sun))*mix(vec3(1.22,1.17,1.08),vec3(1.),smoothstep(0.,.46,hillSky));
   ${linksSurface}
   vec3 land=texture2D(valleyMap,regionalUV).rgb;
   if(land.b>.6&&landY<9.&&terrainXZ.x>-790.&&terrainXZ.x<1345.&&terrainXZ.y>-520.&&terrainXZ.y<2000.)discard;   // 물길 안쪽의 땅은 그리지 않는다
   vec2 mxz=terrainXZ;
   float gA=texture2D(map,mxz*.0061).g,gB=texture2D(map,mxz*.047).g,gC=texture2D(map,mxz*.31).g;
   float tuft=clamp(.55+(gC-.047)*9.+(gB-.047)*7.,.2,1.5);
   vec3 pasture=mix(vec3(.030,.046,.018),vec3(.072,.080,.036),clamp(.5+(gA-.047)*11.+drift.x*.8,0.,1.))*tuft;
   vec3 shoal=mix(vec3(.17,.155,.125),vec3(.066,.086,.034),clamp(.35+(gB-.047)*16.+(gA-.047)*10.,0.,1.))*(.6+.5*tuft);
   // 가까이서 보이는 풀의 얼룩과 마른 자리
   diffuseColor.rgb*=clamp(1.+(gB-.047)*7.+(gC-.047)*6.+(gA-.047)*4.,.66,1.36);
   float town=meadow*(1.-golf);
   if(town>.003){
    vec3 sod=texture2D(turfDetail,mxz*.376).rgb-.5,loam=texture2D(earthDetail,mat2(.86,.51,-.51,.86)*mxz*.31).rgb-.5;
    float broad=texture2D(earthDetail,mxz*.031).b-.5,wear=texture2D(turfDetail,mxz*.096).b-.5,scatter=sod.b*.79+loam.b*.49;
    vec3 leaf=mix(vec3(.036,.056,.018),vec3(.100,.122,.050),clamp(.46+broad*1.75+wear*1.15+loam.b*.44,0.,1.));
    leaf*=clamp(.96+scatter*1.08+wear*.27+broad*.22,.36,1.56);
    vec3 layers=texture2D(streetAO,(mxz+vec2(672.,896.))/vec2(2048.,2560.)).rgb;
    float crown=mix(layers.g,layers.b,smoothstep(0.,.46,hillSky)),high=smoothstep(65.,360.,cameraPosition.y);
    leaf*=1.+.48*(texture2D(streetGrain,mxz/1320.).r-.65)+.31*(texture2D(streetGrain,mxz/240.).r-.65);
    leaf*=mix(vec3(1.),vec3(.19,.24,.32),(1.-smoothstep(.5,1.,hillSky))*(1.-smoothstep(.8,2.,landY))*(1.-crown));
    leaf*=mix(.99,max(.20,mix(1.,layers.r,(.47+high*.53)*(1.-smoothstep(.55,1.6,landY)))),.99);
    diffuseColor.rgb=mix(diffuseColor.rgb,leaf,town);
   }
   diffuseColor.rgb=mix(diffuseColor.rgb,pasture,smoothstep(.25,.75,land.r));
   diffuseColor.rgb=mix(diffuseColor.rgb,shoal,smoothstep(.3,.8,land.g));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.050,.036),smoothstep(.3,.8,land.b));`)
  linksMaterial(sh,field)
 }
}

export function districts(args){
 const {scene,city,assets,low,night,noise,horizontal,water,height,woods}=args
 const truckArt=args.load(`cars/truck${low?'s':''}.webp?v=1`);truckArt.anisotropy=low?2:8
 const cabShape=lorryCab(),rigParts=lorryParts(false),wheelF=lorryWheel(false),wheelR=lorryWheel(true),trailer=cargoBox(-5.17,5.17,1.15,3.80,false)
 const cabPaint=carSkin(night,args.roadside,truckArt,[AXLE.steer,AXLE.steer],.585),boxPaint=carSkin(night,args.roadside,truckArt),cabOptics=trimMaterial(night,false,args.roadside)
 surveyZones(city.buildings)
 const materials=cityMaterials(args),garden=args.gardenLOD
 let seedBed=153
 const vary=()=>((seedBed=(Math.imul(1664525,seedBed)+1013904223)>>>0)/4294967296)
 const {stone,alloy,glass,home,floor,lights,tower,clad}=materials
 const V=T.Vector3,C=T.Color,pi=Math.PI
 const concrete=0xdbd9d0,white=0xeeeae1,al=0xa5adae,dark=0x31404a,wood=0x957d63,brass=0xb28b5e
 const grass=new T.MeshStandardMaterial({color:0x788b50,roughness:1,map:noise})
 const green=new T.MeshStandardMaterial({color:0xffffff,roughness:.98})
 const ground=[],batch=new Map(),layers=[],picks=[],glyphs=new Map(),animated=[]
 const box=new T.BoxGeometry(),cyl=new T.CylinderGeometry(.5,.5,1,12),shrub=new T.IcosahedronGeometry(.62,1)
 const disk=new T.CylinderGeometry(.5,.5,1,36),axis=new T.Object3D()
 const ink=new T.MeshStandardMaterial({color:0xf7f7ed,metalness:.22,roughness:.36})
 const charcoal=new T.MeshStandardMaterial({color:0x374149,metalness:.53,roughness:.43})
 let seed=541
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const context=new T.Group()
 scene.add(context)
 // Consolidate polygon beds into one draw, preserving the exact plot outline.
 for(const paths of Object.values(city.plots))for(const pts of paths){
  const g=new T.ShapeGeometry(new T.Shape(pts.map(([x,z])=>new T.Vector2(x,-z))))
  g.rotateX(-pi/2);g.translate(0,-.014,0)
  const uv=g.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/22,uv.getY(i)/22)
  ground.push(g)
 }
 finishWalk(args.groundFinish(grass),args.field,'lawn')
 const lawn=new T.Mesh(mergeGeometries(ground),grass)
 lawn.receiveShadow=true;lawn.layers.enable(1);lawn.layers.enable(3);scene.add(lawn)
 for(const [y,pts] of city.water)horizontal(pts,y,water)
 function batchItem(key,mat,geom,x,y,z,w,h,l,col,rot=0,rz=0,rx=0){
  const id=key+':'+mat.uuid+geom.uuid
  let b=batch.get(id)
  if(!b)batch.set(id,b={key,mat,geom,list:[]})
  axis.position.set(x,y,z);axis.rotation.set(rx,rot,rz,'YXZ');axis.scale.set(w,h,l);axis.updateMatrix()
  b.list.push([axis.matrix.clone(),new C(col)])
 }
 function register(o,key,reflect=true){
  o.userData.district=key.split(':')[0]
  o.layers.enable(1)
  if(reflect)o.layers.enable(3)
  if(key.includes(':'))layers.push({o,key})
  scene.add(o)
 }
 const footprint=new T.PlaneGeometry(1,1).rotateX(-pi/2)
 const contact=new T.ShaderMaterial({transparent:true,depthWrite:false,
  vertexShader:'varying vec2 t; void main(){t=uv-.5;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 t;void main(){float r=max(abs(t.x),abs(t.y));gl_FragColor=vec4(.021,.023,.026,.30*(1.-smoothstep(.33,.5,r)));}'})
 const grove=sapling(low,night),canopy=sapling(low,night,true);canopy.mat=grove.mat
 const pool=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{level:night},vertexShader:contact.vertexShader,
  fragmentShader:'varying vec2 t;uniform float level;void main(){float f=1.-smoothstep(.035,.5,length(t));gl_FragColor=vec4(.91,.67,.375,f*f*.36*level);}'})
 const anchors={}
 function mark(o,key,hero=false){
  if(!hero)return
  if(!anchors[key])anchors[key]=[]
  anchors[key].push(o)
 }
 // Curved, tapering office envelope. The radius, twist and floor grid change
 // with height. Faces and edge fins are constructed from the same sections.
 // 곡면 타워의 한 높이(0~1) 둘레. out 만큼 바깥으로 내민다.
 function section(w,l,h,phase,f,out=0,n=44){
  const t=f*.16*phase,s=1-.195*f*f,ring=[]
  for(let i=0;i<n;i++){
   const a=2*pi*i/n,c=Math.cos(a),d=Math.sin(a),u=w*.464*Math.sign(c)*Math.pow(Math.abs(c),.64)*s,v=l*.46*Math.sign(d)*Math.pow(Math.abs(d),.64)*s
   const r=Math.hypot(u,v),k=(r+out)/r;ring.push([(u*Math.cos(t)-v*Math.sin(t))*k,(v*Math.cos(t)+u*Math.sin(t))*k])
  }
  return ring
 }
 // 둘레를 도는 띠(y0~y1)들을 한 덩어리로 만든다: [높이비율, y0, y1, 안쪽, 바깥쪽]
 function hoops(w,l,h,phase,list){
  const p=[],idx=[]
  for(const [f,y0,y1,a,b] of list){
   const inn=section(w,l,h,phase,f,a),out=section(w,l,h,phase,f,b),n=out.length
   const quad=(A,B,C,E)=>{const k=p.length/3;p.push(...A,...B,...C,...E);idx.push(k,k+1,k+2,k,k+2,k+3)}
   for(let i=0;i<n;i++){
    const j=(i+1)%n,[x,z]=out[i],[u,v]=out[j],[q,r]=inn[i],[m,o]=inn[j]
    quad([x,y0,z],[x,y1,z],[u,y1,v],[u,y0,v]);quad([x,y1,z],[q,y1,r],[m,y1,o],[u,y1,v]);quad([q,y0,r],[x,y0,z],[u,y0,v],[m,y0,o])
   }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();g.userData.thin=true;return g
 }
 const slim=new T.BoxGeometry();slim.userData.thin=true   // 그림자와 유리 반사에는 그리지 않는 얇은 부재
 // 얇은 부재는 화면에서 차지하는 자리가 작아 무거운 금속 재질이 필요 없다(저고도 한 장 5ms 차이, 2026-12-28)
 const slimMat=new T.MeshLambertMaterial({color:0xffffff})
 // 항공장애등과 외벽 청소 곤돌라
 const beacon=(solid,x,y,z)=>{solid(alloy,x,y+.5,z,.09,1,.09,0x6a7276);solid(lights,x,y+1.12,z,.34,.36,.34,0xff2a16)}
 function envelope(w,l,h,phase){
  const g=new T.BufferGeometry(),p=[],uv=[],idx=[],edges=[]
  const n=44,rows=14
  for(let j=0;j<=rows;j++){
   const f=j/rows,t=f*.16*phase,s=1-.195*f*f
   const row=[]
   for(let i=0;i<=n;i++){
    const a=2*pi*i/n,c=Math.cos(a),d=Math.sin(a),u=w*.464*Math.sign(c)*Math.pow(Math.abs(c),.64)*s,v=l*.46*Math.sign(d)*Math.pow(Math.abs(d),.64)*s
    const x=u*Math.cos(t)-v*Math.sin(t),z=v*Math.cos(t)+u*Math.sin(t)
    const y=f*h
    p.push(x,y,z);row.push([x,y,z]);uv.push(i*2,f*Math.round(h/3.93))
    if(i&&j){const b=j*(n+1)+i;idx.push(b-n-2,b-1,b,b-n-2,b,b-n-1)}
   }
   edges.push(row)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
  return {g,edges}
 }
 const mobileGroups=[]
 for(const [number,b] of city.buildings.entries()){
  const {kind:k,zone:zone,x:X,z:Z,w:W,l:L,h:H,name,plot}=b
  const rad=b.a*pi/180,c=Math.cos(rad),s=Math.sin(rad),Y=k==='club'?4.1:0
  const pt=(x,y,z)=>[X+c*x-s*z,y+Y,Z+s*x+c*z]
  const infill=['cluster','glass','slab','highrise','louver','cube','yard','warehouse','shed','timber','school'].includes(k),hero=!infill&&(!!name||[98,99,106,7,6,160,75,129].includes(plot))
  const key=zone+':'+plot
  const solid=(mat,x,y,z,w,h,l,col,extra=0,geo=box,detail=false,rz=0,rx=0)=>{
   if(mat===glass||mat===home)materials.near.box(b,x,y,z,w,h,l)
   batchItem(detail?key:zone,mat,geo,...pt(x,y,z),w,h,l,col,-rad+extra,rz,rx)
  }
  const slab=(...args)=>solid(stone,...args)
  const metal=(...args)=>solid(alloy,...args)
  const trim=(x,y,z,w,h,l,col,extra=0,geo=box)=>solid(alloy,x,y,z,w,h,l,col,extra,geo,true)
  const panel=(x,y,z,w,h,l)=>solid(glass,x,y,z,w,h,l,0xffffff)
  const lamp=(x,y,z,w,h,l,geo=box)=>solid(lights,x,y,z,w,h,l,0xffe4bc,0,geo,true)
  const bed=(x,z,w,l,extra=0)=>{
   const height=(k==='club'?.5:0)+extra
   solid(floor,x,height+.244,z,w,.33,l,0xb6ad9e,0,box,true)
   solid(green,x,height+.404,z,w-.26,.075,l-.26,0x48532e,0,box,true)
   for(const sign of [-1,1]){
    trim(x,height+.403,z+sign*(l/2-.065),w,.062,.13,0xbcb7a9)
    trim(x+sign*(w/2-.065),height+.403,z,.13,.062,l-.21,0xbcb7a9)
   }
   const nw=Math.ceil((w-.32)/.94),nl=Math.ceil((l-.32)/.93)
   for(let i=0;i<nw;i++)for(let j=0;j<nl;j++){
    const u=x+((i+.5)/nw-.5)*(w-.36),v=z+((j+.5)/nl-.5)*(l-.36)
    const kind=(j===0&&nl>1)?1:((i+number)%7<3&&zone!=='food'?3:0)
    const h=.79+.52*vary()
    garden.patch(kind,...pt(u,height+.44,v),.97,h,.98,vary()*6.28,new C(1,1,.93).multiplyScalar(.85+.31*vary()))
    solid(green,u,height+.454,v,.91,.14,.87,[0x54672e,0x3b532b,0x76864f,0x52643c][kind],vary()*.55,shrub,true)
   }
  }
  function label(str,x,y,z,cap,yaw=0,face=ink){
   if(!str)return
   if(!glyphs.has(str))glyphs.set(str,lettering(str,alphabet))
   if(k==='school'||k==='slab'||k==='apartment'){
    // 여러 동에 되풀이되는 글자는 한 번에 그린다
    const g=glyphs.get(str),a=Math.min(cap,W*.74/(g.boundingBox.max.x*2))
    batchItem(key+':sign',face,g,...pt(x,y,z),a,a,a,0xffffff,-rad+yaw);return
   }
   const o=new T.Mesh(glyphs.get(str),[face,charcoal])
   o.position.set(...pt(x,y,z));o.rotation.y=-rad+yaw
   const a=Math.min(cap,W*.74/(o.geometry.boundingBox.max.x*2))
   o.scale.setScalar(a);o.name=str;register(o,key)
  }
  function plant(x,y,z,w,l,count){
   for(let i=0;i<count;i++){
    const u=x+(i-(count-1)/2)*w
    metal(u,y+.24,z,w-.35,.48,l+.42,dark)
    metal(u,y+1.05,z,w-.68,1.52,l,al)
    for(let j=0;j<2;j++){
     const r=Math.min(w*.75,l*.41)
     metal(u,y+1.89,z+(j-.5)*l*.5,r,.16,r,0x334049,0,cyl)
     metal(u,y+2,z+(j-.5)*l*.5,r*.28,.12,r*.28,al,0,cyl)
    }
    for(let j=0;j<4;j++)trim(u,y+.66+j*.28,z+l/2,w-.72,.15,.14,dark)
   }
  }
  // Keep the silhouette of each air handler and PV string at aerial range.
  // Fasteners, grilles and the joints between modules stay on the near layer.
  function arrays(x,y,z,width,depth,rows){
   const n=Math.max(1,Math.floor(width/6.25)),pitch=width/n
   for(let r=0;r<rows;r++)for(let i=0;i<n;i++){
    const u=x+(i-(n-1)*.5)*pitch,v=z+(r-(rows-1)*.5)*depth/rows
    const span=depth/rows*.81,lift=span*.085
    metal(u,y+.12,v,pitch-.24,.135,span,0x444a4a)
    solid(alloy,u,y+.25+lift,v,pitch-.22,.18,span,(i+r+number)%3?0x314353:0x364b5d,0,box,false,0,.155)
    for(let j=-2;j<3;j++){
     solid(alloy,u+j*pitch/5,y+.348+lift,v,.042,.035,span,0x95a1ab,0,box,true,0,.155)
    }
    trim(u,y+.35+lift,v,pitch-.22,.042,.046,al)
   }
  }
  function roof(y,w=W,l=L){
   const deck=y+.42,industrial=k==='production'||k==='depot'||k==='research'
   slab(0,y+.17,0,w+.55,.34,l+.55,concrete)
   solid(floor,0,y+.36,0,w-1,.11,l-1,[0x929892,0x878f90,0x929493,0x858982][number%4])
   for(const dir of [-1,1]){
    metal(0,y+.74,dir*l/2,w+.43,.84,.37,concrete)
    metal(dir*w/2,y+.74,0,.37,.84,l,concrete)
    metal(0,deck+.02,dir*(l/2-1.12),w-2,.04,.41,0x59615d)
   }
   const core=k==='apartment',side=number%2?1:-1
   const coreX=core?0:-w*.194,coreZ=core?0:-l*.067
   const span=core?w*.31:Math.min(25,w*.288),depth=Math.min(15,l*.41)
   if(!core){
    metal(coreX,y+1.64,coreZ,span,2.49,depth,0x606d71)
    slab(coreX,y+2.92,coreZ,span+.46,.21,depth+.47,0xc5c5bf)
    for(let j=0;j<5;j++)trim(coreX,y+.67+j*.415,coreZ+depth/2,span-.48,.16,.19,0x3a454b)
    metal(coreX,y+3.08,coreZ,span*.68,.15,depth*.35,0x585e60)
    for(let j=0;j<3;j++)metal(coreX+span*(j-1)*.224,y+3.27,coreZ,span*.204,.31,depth*.315,0x8da0a4)
   }
   const count=Math.max(1,Math.min(8,Math.floor(w*(core?.057:.106))))
   const mechX=(core?.313*side:.215)*w
   const plantLength=Math.min(7.1,l*.36)
   metal(mechX,deck+.05,0,3.22*count+.73,.084,plantLength+1,0x484f50)
   plant(mechX,deck+.09,0,3.22,plantLength,count)
   // Two plinths, insulated supply and return pipes, access walk and vents.
   const line=core?.34*side*w:0,run=core?.234*w:.55*w
   for(let sign of [-1,1]){
    const v=plantLength*.5+1.22+sign*.34
    metal(line,deck+.47,v,run,.34,.36,sign===1?0xa5a7a3:0x686e6f)
    for(let u=0;u<run-1;u+=4.83)trim(line+u-run/2+.37,deck+.26,v,.34,.47,.61,dark)
   }
   metal(0,deck+.05,l*.42,w*.94,.083,.95,0xbebfb8)
   if(industrial){
    const strip=Math.min(l*.23,11.4)
    for(const s of [-1,1])arrays(0,deck,s*l*.311,w*.88,strip,strip>8?2:1)
    for(let side of [-1,1])for(let j=0;j<3;j++){
     const v=side*w*.419,u=(j-1)*Math.min(4,l*.137)
     slab(v,deck+.37,u,3.2,.72,2.55,0xc2c6c4)
     metal(v,deck+.81,u,2.76,.19,2.17,0x5c7177)
    }
   }else if(core)arrays(-w*.317*side,deck,0,w*.206,l*.62,3)
   else{
    arrays(0,deck,-l*.354,w*.77,Math.min(l*.169,6.1),1)
    const v=w*.426
    slab(v,deck+1.34,0,3.7,2.66,6.4,0x9c9c99)
    metal(v,deck+2.76,0,4,.19,6.78,al)
   }
  }
  function door(x,z,y=4.1,width=10,o={}){
   const u=Math.min(W*.62,width),g=k==='club'?.61:k==='campus'?.2:.15
   solid(pool,x,k==='club'?.624:k==='campus'?.224:.164,z+3,u*1.5,1,12,0xffffff,0,footprint,true)
   // 진한 색 값(3)은 유리 재질에게 '창살을 그리지 말라'는 표시다. 문틀은 실제 도형이 맡는다.
   doorway({panel:(...q)=>solid(glass,...q,new C(3,3,3)),trim,lamp,number,
    pot(px,py,pz){
     trim(px,py+.33,pz,.56,.66,.56,0x7d7f7c);trim(px,py+.655,pz,.62,.05,.62,0x9a9c98);trim(px,py+.685,pz,.5,.03,.5,0x3b3324)
     for(let i=0;i<3;i++)garden.patch(0,...pt(px+(i-1)*.1,py+.66,pz+(i%2)*.1),.62,.72+.14*vary(),.62,vary()*6.28,new C(.92,1,.86))
    }},x,z,y,u,g,{rich:!!name,...o})
  }
  if(k==='forum'){
   if(!b.origin)continue
   // 부지 중심을 기준으로 한 번에 짓는다
   // scale: 필지 폭에 맞춰 가로세로를 함께 줄인 비율(높이는 그대로)
   const [ox,oz]=b.origin,m=b.scale??1,q=(u,y,v)=>[ox+m*(c*u-s*v),y,oz+m*(s*u+c*v)]
   const du=c*(ox-X)+s*(oz-Z),dv=-s*(ox-X)+c*(oz-Z)
   forum({merge:mergeGeometries,rand:vary,mats:{clad,floor,glass,tower,green,alloy,stone,lawn:grass,slimMat,lights},slim,beacon:(u,y,v)=>beacon(solid,u*m+du,y,v*m+dv),
    arrays:(u,y,v,w,l,n)=>arrays(u*m+du,y,v*m+dv,w*m,l*m,n),
    bush:(u,y,v,w,h,kind=0)=>garden.patch(kind,...q(u,y,v),w,h,w,vary()*6.28,new C(1,1,.93).multiplyScalar(.85+.3*vary())),
    put:(mat,g,lift,col)=>{g.translate(0,lift,0);batchItem(zone,mat,g,...q(0,-lift,0),m,1,m,col,-rad)},
    mesh:(mat,g)=>{const o=new T.Mesh(g,mat);o.position.set(...q(0,0,0));o.scale.set(m,1,m);o.rotation.y=-rad;o.castShadow=mat!==grass;o.receiveShadow=true;register(o,zone,mat===grass)},
    solid:(mat,u,y,v,w,h,l,col,extra=0,geo=box,detail=false,rz=0)=>solid(mat,u*m+du,y,v*m+dv,w*m,h,l*m,col,extra,geo,detail,rz),
    tree:(u,y,v,h)=>batchItem(zone,grove.mat,canopy.geo,...q(u,y,v),h*.95,h,h*.95,new C(.78,.76,.72).multiplyScalar(.8+.3*vary()),vary()*6.28),
    plant:(u,y,v,w,l,n)=>plant(u*m+du,y,v*m+dv,w*m,l*m,n),lamp:(u,y,v,...r)=>lamp(u*m+du,y,v*m+dv,...r),
    label:(t,u,y,v,size,face=charcoal)=>label(t,u*m+du,y,v*m+dv,size,0,face)})
   // 하천 쪽 정면 두 곳의 출입구. 2층 띠 아래로 낮은 차양을 낸다
   for(const u of [-30,62])door(u*m+du,34.95*m+dv,2.56,9.4,{z:37.3*m+dv,d:3.6})
   continue
  }
  function surround(){
   const front=L/2
   solid(floor,0,.045,1,W+8,.156,L+11,0xbbb9af)
   solid(contact,0,.14,0,k==='convention'?62:W+15,1,k==='convention'?108:L+15,0xffffff,0,footprint)
   if(hero&&k!=='depot'&&k!=='convention'){
    for(const dir of [-1,1])bed(dir*W*.34,front+4.8,Math.min(W*.23,16),2.23)
    for(let j=-3;j<=3;j++)if(j!==0){
     trim(j*2.12,.58,front+5.94,.112,.96,.112,dark,0,cyl)
     lamp(j*2.12,.946,front+5.94,.113,.078,.113)
    }
   }
  }
  if(k!=='stadium')surround()
  if(heroForm(b,number,{solid,metal,trim,door,plant,arrays,lamp,bed,vary,
   mats:{clad,stone,glass,home,floor,green,alloy,slimMat,lights},slim,
   bush:(x,y,z,w,h,kind=0)=>garden.patch(kind,...pt(x,y,z),w,h,w,vary()*6.28,new C(1,1,.93).multiplyScalar(.85+.3*vary())),
   // 건물 축에서 비스듬히 놓인 면은 반사면 목록에 넣지 않는다
   bare:(mat,x,y,z,w,h,l,col,extra=0,geo=box,rx=0,detail=false)=>batchItem(detail?key:zone,mat,geo,...pt(x,y,z),w,h,l,col,-rad+extra,0,rx),
   tree:(x,y,z,h)=>batchItem(zone,grove.mat,canopy.geo,...pt(x,y,z),h*.95,h,h*.95,new C(.78,.76,.72).multiplyScalar(.8+.3*vary()),vary()*6.28),
   label:(t,x,y,z,size,yaw=0,ink0)=>label(t,x,y,z,size,yaw,ink0?.isMaterial?ink0:ink0?charcoal:ink)}))continue
  // Local source GLBs keep their packaged textures, with new view-dependent glass.
  if(['innovation','lab','convention'].includes(k)){
   const src=k==='innovation'?0:k==='lab'?1:2
   for(let index of k==='convention'?[2,3]:[src]){
    const model=assets[index].scene.clone(true)
    const r=new T.Box3().setFromObject(model),mid=r.getCenter(new V())
    const group=new T.Group()
    model.position.x-=mid.x;model.position.z-=mid.z
    model.position.y+=(index===3?.31:.172)
    group.add(model);group.position.set(...pt(0,0,0));group.rotation.y=-rad;group.name=k
    if(k==='convention')group.scale.setScalar(.967)
    model.traverse(o=>{
     if(!o.isMesh)return
     // Preserve the archived plaza. Its simplified trees are replaced below.
     if(index===3&&/^MICE_(BARK|FOLIAGE)/.test(o.material.name)){o.visible=false;return}
     const m=o.material=o.material.clone()
     const glazed=/glass|glaz|pane/i.test(m.name)
     if(glazed)materials.glaze(m,0)
     else{materials.weather(m);o.layers.enable(3)}
     o.layers.enable(1)
     o.receiveShadow=o.castShadow=true
     o.userData.district=zone
    })
    if(index!==3)materials.near.survey(group,b)
    scene.add(group)
    mobileGroups.push({group,b,r:low?329:520})
   }
   batchItem(key+':proxy',stone,box,...pt(0,H*.36,0),W*.77,H*.72,L*.82,0x9e9f9f,-rad)
   if(k==='convention'){
    batchItem(key+':proxy',glass,cyl,...pt(0,30,0),32,13,32,0xffffff,-rad)
    batchItem(key+':proxy',alloy,disk,...pt(0,37,0),32,1.6,32,0xb5b7b7,-rad)
   }else{
    for(let j of [-1,1])batchItem(key+':proxy',alloy,box,...pt(j*W*.22,H*.77,0),W*.26,2.4,L*.59,dark,-rad)
   }
   batchItem(key+':proxy',glass,box,...pt(0,H*.43,0),W*.79,H*.43,L*.844,0xffffff,-rad)
   if(k==='innovation'){
    for(let j=0;j<7;j++)slab(0,.197+j*.114,49.5-j*.54,15,.135+j*.227,.58,0xb6b1a9)
    solid(floor,0,.035,54,116,.137,18,0xb7b3a6)
    slab(0,.24,50.5,33,.25,10,concrete)
    for(let dir of [-1,1])bed(dir*22,53,13,2.65)
    for(let d of [-1,1])bed(13*d,49.5,7.4,1.94,.24)
    metal(-26,1.69,52,18,3.1,.68,0x36474d)
    label(name,-26,1.81,52.36,1.11)
   }
   if(k==='convention'){
    for(let d of [-1,1]){
     slab(d*26.1,1.2,-1,1.8,2.3,67,0xa69e90)
     for(let j=-32;j<=32;j+=6.4){
      trim(d*26.34,11,j,.53,19,.42,brass)
      trim(d*26.54,11,j+.26,.24,19,.13,al)
     }
     for(let j=-41;j<=41;j+=12)bed(d*34,j,4.8,6,.075)
    }
    slab(0,.21,42.7,38,.23,12.6,0xbdb8ae)
    for(let j=0;j<2;j++)slab(0,.15+j*.045,50-j*.65,31,.095+j*.09,.68,0xb4aea4)
    for(const d of [-1,1]){
     bed(d*21,51,4.6,7)
     bed(d*16.3,41,3.55,5.4)
     bed(d*11.25,46,4.3,1.71,.27)
     lamp(d*5,3.6,35.1,7,.13,.24)
    }
    solid(pool,0,.47,39,27,1,18,0xffffff,0,footprint,true)
    slab(-19,.225,64,20.68,.34,1.6,0xbcb7b2)
    metal(-19,1.61,64,20,2.65,.87,0x44413d)
    label(name,-19,1.71,64.46,1.25)
    bed(19,64,13,4)
   }
   continue
  }


  const front=L/2
  if(k==='spire'){
   // A tapered glazed crown, paired vertical ribs, and a recessed retail lobby.
   const phase=H>110?1:-1
   panel(0,4.1,0,W,8,L)
   slab(0,8.12,0,W+.41,.89,L+.4,white)
   metal(0,7.19,0,W+.62,1.53,L+.65,dark)
   label(name,0,7.17,front+.36,1.02)
   door(0,front,5.14,16)
   const {g,edges}=envelope(W,L,H-8.5,phase)
   const shell=new T.Mesh(g,tower)
   shell.position.set(...pt(0,8.5,0));shell.rotation.y=-rad
   shell.castShadow=shell.receiveShadow=true;register(shell,zone,false)
   for(let i=0;i<44;i++)for(let j=0;j<edges.length-1;j++){
    const [x,y,z]=edges[j][i],[a,b,d]=edges[j+1][i]
    const u=new V(a-x,b-y,d-z),len=u.length()
    const major=i%11===0||i%11===1||i%11===10
    if(!major&&j%2===1)continue
    const e=i%11===0?.76:major?.41:.138
    const j1=major?1:2
    const vec=new V().fromArray(edges[j+j1][i]).sub(new V(x,y,z))
    const rot=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),vec.clone().normalize()),'YXZ')
    solid(alloy,x+vec.x*.5,y+8.5+vec.y*.5,z+vec.z*.5,e,len*j1+.055,e,major?0xd3dde4:0x7d9cb4,rot.y,box,!major,rot.z,rot.x)
   }
   for(const j of [0,5,10,14])for(let i=0;i<44;i++){
    const [x,y,z]=edges[j][i],[a,b,d]=edges[j][i+1]
    const len=Math.hypot(x-a,z-d)
    metal((x+a)/2,y+8.5,(z+d)/2,len+.096,j===14?1.1:.45,.6,j===14?white:al,-Math.atan2(d-z,a-x))
   }
   const cap=new T.Shape(edges.at(-1).map(([x,y,z])=>new T.Vector2(x,-z)))
   batchItem(zone,floor,new T.ShapeGeometry(cap).rotateX(-pi/2),...pt(0,H,0),1,1,1,0x9a9e9b,-rad)
   {
    const h=H-8.5,n=Math.round(h/3.93),e=h/n,shades=[],louvers=[],dark=[],rise=H>110?6.4:4.8
    // 층마다 얇은 차양, 두 군데 설비층은 루버로 막는다
    const plantFloors=[Math.round(n*.36),Math.round(n*.72)]
    for(let j=1;j<n;j++)shades.push([j/n,j*e-.07,j*e+.07,-.1,.34])
    for(const j of plantFloors){dark.push([(j+.5)/n,j*e+.1,j*e+e-.1,-.2,.10]);for(let i=0;i<9;i++)louvers.push([(j+.5)/n,j*e+.3+i*.4,j*e+.36+i*.4,0,.26])}
    const at=(geo,col,key=zone)=>batchItem(key,slimMat,geo,...pt(0,8.5,0),1,1,1,col,-rad)
    at(hoops(W,L,h,phase,shades),0xaebfcb);at(hoops(W,L,h,phase,dark),0x5a6b78);at(hoops(W,L,h,phase,louvers),0x8b9daa,key)
    // 하늘로 열린 왕관: 유리 난간벽, 세로 핀, 위아래 테, 밤에 켜지는 띠 조명
    at(hoops(W,L,h,phase,[[1,h+rise-.5,h+rise,-.45,.42],[1,h+rise*.5,h+rise*.5+.16,-.05,.30],[1,h+.9,h+1.2,-.1,.36]]),0xdfe6ea)
    batchItem(zone,lights,hoops(W,L,h,phase,[[1,h+rise-.62,h+rise-.52,-.2,.2]]),...pt(0,8.5,0),1,1,1,0xffe9c8,-rad)
    const ring=section(W,L,h,phase,1,.08,88)
    ring.forEach(([x,z],i)=>{const [a,b]=ring[(i+1)%ring.length];solid(slimMat,x,H+rise/2+.3,z,.10,rise-.6,.52,i%11===0?0xdfe6ea:0x9fb3c1,-Math.atan2(b-z,a-x),slim)})
    for(let i=5;i<44;i+=11)beacon(solid,...[ring[i][0]*.99,H+rise,ring[i][1]*.99])
    // 곤돌라 받침과 팔
    const gx=W*.2,gz=-L*.24
    metal(gx,H+3.6,gz,2.2,1.4,2,0xd9dcdb);metal(gx,H+5,gz,.8,2.2,.8,0xb9c0c2);solid(alloy,gx+W*.09,H+6.2,gz-L*.04,W*.24,.34,.34,0xd9dcdb,.42)
    metal(gx,H+2.95,gz,5,.12,.5,0x5d666b)
   }
   metal(0,H+1.1,0,W*.52,2.1,L*.46,0x667277)
   plant(0,H+2.2,0,3.8,10,4)
   for(let side of [-1,1]){
    metal(0,H+2.64,side*L*.205,W*.51,1.05,.23,0xb1b9bb)
    metal(side*W*.257,H+2.64,0,.24,1.05,L*.41,0xb1b9bb)
    for(let j=-2;j<=2;j++)metal(j*W*.091,H+.41,side*L*.268,W*.086,.73,1.52,0x9a9b97)
   }
   for(const side of [-1,1]){
    slab(side*(W/2-.56),4.14,0,1.41,8.08,L,concrete)
    for(let i=0;i<(W>40?6:3);i++)metal(side*(W*.19+i*2.31),3.38,front,.26,6.7,.64,brass)
   }
  }else if(k==='depot'){
   // Insulated wall panels, dock shelters and service yard.
   solid(clad,0,H/2,0,W,H,L,0xdfe0dd)
   for(const d of [-1,1])for(const q of [-.47,0,.47])trim(d*(W/2+.16),H/2,q*L,.22,H,.22,0x7f888d)
   for(const d of [-1,1])for(let u=-W/2+.8;u<W/2;u+=1.6)trim(u,H*.6,d*(L/2+.1),.15,H*.7,.16,0xc2c6c6)
   metal(0,2.75,0,W+.28,5.5,L+.29,0x57636b)
   solid(clad,0,H-1.2,0,W+.53,2.4,L+.49,0xe6e6e2)
   metal(0,5.7,0,W+.5,.3,L+.5,0xb9bfc0)
   const x=-W*.373,w=W*.218
   panel(x,H*.52,front,w,H*.632,1)
   for(let i=-1;i<=1;i++)slab(x,H*.53+i*H*.203,front+.41,w+.5,.34,.8,concrete)
   metal(x,H-2.1,front+.32,w+1.1,3.39,.61,dark)
   label(name,x,H-2.1,front+.65,1.42)
   door(x,front+.99,3.68)
   for(const u of [-1,1]){
    bed(x+u*10,front+5.52,6.8,2.25)
    const h=5.41+.91*vary()
    solid(grove.mat,x+u*10,.44,front+5.52,h,h,h,0xffffff,vary()*6.28,grove.geo,true)
   }
   roof(H)
   for(const side of [-1,1]){
    for(let v=-L*.45;v<L*.48;v+=6.1){
     trim(side*(W/2+.15),H*.5,v,.31,H-.5,.17,0x949fa3)
    }
    for(let j=0;j<3;j++)trim(side*(W/2+.18),7.2+j*2.9,0,.12,.092,L-.13,0x929b9c)
    solid(glass,side*(W/2+.28),H-6.26,0,.12,2.25,L*.81,0xffffff)
   }
   for(let j=-W*.24;j<W*.47;j+=4.82)trim(j,H-8.95,front+.13,.11,6.55,.24,0x929fa6)
   if(plot===75)solid(floor,0,.02,front+12,132,.155,24,0x797e80);else solid(floor,0,.02,front+12,W+3,.155,24,0x797e80)
   const jobs=runs.filter(job=>job.plot===plot)
   const reserved=new Set(jobs.flatMap(job=>job.slots))
   if(jobs.length){
    const left=plot===75?-49:-43,right=plot===75?66:68
    // Keep the turning apron inside the parcel, clear of the tree line.
    solid(floor,(left+right)*.5,.02,front+27.9,right-left,.155,7.8,0x797e80)
    // 마당 둘레의 경계석과 화단. 차가 드나드는 곳은 비운다
    const turn=b.a*pi/180,spot=([x,z])=>[(x-b.x)*Math.cos(turn)+(z-b.z)*Math.sin(turn),(z-b.z)*Math.cos(turn)-(x-b.x)*Math.sin(turn)]
    const mouths=[...city.drives.map(q=>[...spot(q.p[0]),q.width/2+1.1]),...city.paths.filter(q=>q.gate).flatMap(q=>[q.p[0],q.p.at(-1)].map(p=>[...spot(p),q.width/2+1.6]))].filter(([u,v])=>u>left&&u<right&&Math.abs(v-front-31.8)<9).sort((a,c)=>a[0]-c[0])
    const lip=front+31.8,kerb=(u,v,w,l)=>trim(u,.08,v,w,.16,l,0xd0ccc1)
    let from=left
    for(const [at,,r] of [...mouths,[right,0,0]]){
     const to=at-r;if(to-from>1){kerb((from+to)/2,lip,to-from,.24);const n=Math.floor((to-from-2)/11);for(let i=0;i<n;i++)bed(from+(i+.5)*(to-from)/n,lip+1.75,6.8,1.9)}
     from=at+r
    }
    for(const [u,s] of [[left,-1],[right,1]]){if(plot===75&&s>0){kerb(u,front+16.4,.24,30.8);continue}kerb(u,front+27.9,.24,7.8);const wide=plot===75?66:W/2+1.5;kerb((u+s*wide)/2,front+24,Math.abs(s*wide-u),.24);kerb(s*wide,front+12.5,.24,23)}
    for(let u=left+1;u<right-2;u+=5.5)
     trim(u,.116,front+23.1,1.74,.017,.103,0xd2cebc)
   }
   for(let u=-W*.25,slot=0;u<W*.48;u+=7.25,slot++){
    metal(u,2.63,front+.37,5,5.2,.79,0x252e37)
    trim(u,2.7,front+.87,3.71,4.02,.36,0x888f92)
    for(let m=0;m<11;m++)trim(u,1.02+m*.32,front+1.063,3.69,.042,.058,dark)
    trim(u-3.62,1.17,front+1.7,.24,2,.24,0xf2b041,0,cyl)
    trim(u+2.6,.148,front+9,.126,.02,16,0xf4e2b0)
    lamp(u,5.52,front+.54,2,.16,.2)
    solid(pool,u,.16,front+2.76,10,1,13,0xffffff,0,footprint,true)
    for(let i=0;i<3;i++)trim(u-3.62,.48+i*.52,front+1.7,.246,.22,.246,0x2b3037,0,cyl)
    if(rand()<.48){
     const v=front+6.65
     const ivory=rand()>.31
     if(reserved.has(slot))continue
     solid(contact,u,.124,v+1.46,3.96,1,16.25,0xffffff,0,footprint,true)
     solid(contact,u,.132,v+1.46,2.94,1,14.57,0xffffff,0,footprint,true)
     solid(boxPaint,u,.104,v,1,1,1,ivory?0xeeeeea:0xc9d2d2,0,trailer)
     solid(cabPaint,u,.104,v,1,1,1,ivory?0xf0f0ec:0x496b70,0,cabShape)
     solid(boxPaint,u,.104,v,1,1,1,ivory?0xf0f0ec:0x496b70,0,rigParts,true)
     for(const d of [-1,1]){
      for(const j of [-3.64,-2.49,3.21,6.57]){
       solid(cabOptics,u+d*(j>5?1.07:1.09),.651,v+j,1,1,1,0xffffff,d>0?0:pi,j>5?wheelF:wheelR,true)
       solid(contact,u+d*1.092,.144,v+j,.778,1,1.34,0xffffff,0,footprint,true)
      }
     }
    }
   }
   metal(W*.112,6.04,front+1.29,W*.733,.28,3.54,al)
   for(let u=-W*.49;u<W*.5;u+=2.03)trim(u,H*.56,-front,.1,H*.75,.15,0x959faa)
   {
    const thin=(x,y,z,w,h,l,col,near=false,rz=0,rx=0)=>solid(slimMat,x,y,z,w,h,l,col,0,slim,near,rz,rx)
    const cool=plot===77,hue=cool?[0x4a6b80,0x7f98a5,0xa9b8be]:[0x5c6e57,0x8b9482,0xaeb3a4],line=0x4b5459
    const a0=-W*.25,a1=W*.485,mid=(a0+a1)/2,span=a1-a0,top=H-4.4
    // 앞면: 길게 이어진 고창과 창틀, 칸마다 색 패널, 처마 아래 색 띠
    solid(glass,mid,top,front+.2,span,1.7,.3,new C(1.15,1.28,1.36))
    for(const e of [-1,1]){thin(mid,top+e*.93,front+.34,span+.2,.16,.34,line);thin(mid+e*(span/2+.05),top,front+.34,.16,1.9,.34,line)}
    const bays=Math.round(span/2.42)
    for(let i=1;i<bays;i++)thin(a0+i/bays*span,top,front+.38,.08,1.7,.12,line,i%3!==0)
    thin(mid,top+1.12,front+.72,span+.4,.07,1.1,0xaeb5b7)
    for(let i=0,u=a0+3.6;u<a1-2;i++,u+=7.25){
     if(i%3===2)continue
     const h=top-1.05-6.3
     solid(clad,u,6.3+h/2,front+.17,3.1,h,.2,hue[i%3])
     for(const e of [-1,1])thin(u+e*1.58,6.3+h/2,front+.25,.07,h+.1,.12,0xd3d6d4,true)
    }
    for(const e of [-1,1]){thin(0,H-2.52,e*(L/2+.27),W+.6,.3,.14,hue[0]);thin(e*(W/2+.29),H-2.52,0,.14,.3,L+.5,hue[0])}
    // 상하차 지붕: 물받이, 당김대, 앞선 조명
    thin(W*.112,6.08,front+3.1,W*.733,.36,.16,line);thin(W*.112,5.86,front+2.9,W*.733,.05,.12,0xffffff)
    // 상하차 문: 완충 덮개, 높이 맞춤판, 고무 받침, 안내 선, 신호등, 번호, 문 창
    for(let u=-W*.25,slot=0;u<W*.48;u+=7.25,slot++){
     for(const e of [-1,1]){
      solid(alloy,u+e*2.12,2.75,front+1.02,.52,4.3,.6,0x191e23);thin(u+e*2.12,2.75,front+1.34,.1,4.2,.03,0xe0a92e)
      thin(u+e*1.25,.62,front+1.2,.34,.6,.3,0x15181b,true)
      thin(u+e*1.42,.16,front+3.9,.12,.16,5,0xc79a3e,true)
     }
     solid(alloy,u,4.98,front+1.02,4.76,.56,.6,0x191e23)
     thin(u,.98,front+1.18,3.5,.1,.34,0x8c9498)
     thin(u,3.05,front+1.09,1.1,.32,.03,0x9fb6c0,true);for(const e of [-1,1])thin(u+e*1.15,3.05,front+1.09,.7,.32,.03,0x9fb6c0,true)
     thin(u+3.62,2.5,front+.32,.3,.95,.3,0x15181b)
     const free=slot%3!==1
     solid(lights,u+3.62,2.72,front+.49,.18,.18,.05,free?0x0c8a3c:0x16211a,0,slim,true);solid(lights,u+3.62,2.36,front+.49,.18,.18,.05,free?0x2a1412:0xc01a0a,0,slim,true)
     const tag=String(slot+1).padStart(2,'0');thin(u+3.62,3.95,front+.24,1.5,1.12,.1,hue[0])
     for(let i=0;i<2;i++){if(!glyphs.has(tag[i]))glyphs.set(tag[i],lettering(tag[i],alphabet));batchItem(key+':sign',ink,glyphs.get(tag[i]),...pt(u+3.62+(i-.5)*.58,3.95,front+.3),.62,.62,.62,0xffffff,-rad)}
    }
    // 문 사이에 쌓아 둔 상자와 받침
    for(let u=-W*.25+3.62,i=0;u<W*.45;u+=7.25,i++){
     if(i%4!==1&&i%5!==3)continue
     const z=front+2.5+(i%2)*.4
     for(const y of [.18,.30])thin(u+.35,y,z,1.2,.06,1,0xa9824f,true)
     for(const v of [-.4,0,.4])thin(u+.35,.24,z+v,1.2,.09,.12,0x8f6c40,true)
     for(let j=0;j<2+i%2;j++)for(const p of [-.30,.30])for(const q of [-.25,.25])for(const {geo,mat} of args.props.box)solid(mat,u+.35+p+((i*7+j*3)%5-2)*.008,.335+j*.47,z+q,1.05,1.38,1.42,[0xffffff,0xeadfce,0xf6efe4][(i+j+(p>0?1:0))%3],pi/2*(p>0?1:-1)+((i+j)%3-1)*.05,geo,true)
    }
    // 뒷벽: 낮은 띠창, 환기구, 사람 문, 선홈통, 벽등, 화단
    for(let i=0,n=Math.floor(W/18);i<n;i++){
     const u=((i+.5)/n-.5)*W*.94,z=-front
     solid(glass,u,H-4.6,z-.12,9.6,1.6,.3,new C(1.15,1.28,1.36))
     for(const e of [-1,1]){thin(u,H-4.6+e*.86,z-.26,9.9,.14,.3,line);thin(u+e*4.88,H-4.6,z-.26,.14,1.85,.3,line)}
     for(let j=1;j<4;j++)thin(u+(j/4-.5)*9.6,H-4.6,z-.3,.07,1.6,.1,line,true)
     if(i%2)solid(clad,u,8.1,z-.1,9.6,2.5,.2,hue[i%3])
     else{thin(u,8.1,z-.14,4.2,2.2,.12,0x2c3338);for(let j=0;j<11;j++)thin(u,7.15+j*.19,z-.24,4.1,.06,.12,0x98a1a5,true)}
     thin(u+W*.47/n,H/2-1.3,z-.3,.17,H-2.6,.17,0x7d868a)
     if(i%3===1){
      thin(u-3,1.25,z-.24,1.3,2.5,.12,0xa7afb2);thin(u-3,1.25,z-.31,1.1,2.3,.04,hue[0]);thin(u-2.62,1.15,z-.36,.05,.28,.06,0xe3e6e6,true)
      thin(u-3,2.85,z-.75,2.1,.1,1.1,line);solid(lights,u-3,2.77,z-.6,.7,.04,.18,0xffe2b8,0,slim)
     }else{
      slab(u,.24,z-1.1,7.2,.48,1.2,0xc3beb2);solid(green,u,.49,z-1.1,7,.06,1,0x5f6d42)
      for(let j=0;j<6;j++)garden.patch(j%3?0:1,...pt(u+(j-2.5)*1.15,.48,z-1.1),1.05,.7+(j*7+i*3)%5*.1,1.05,j*2.1+i,new C(.95,.96,.88))
     }
     solid(lights,u+4.4,4.6,z-.32,.5,.16,.14,0xffe2b8,0,slim)
    }
    // 옆벽: 비상계단, 창틀, 선홈통, 색 패널
    for(const e of [-1,1]){
     const X=e*(W/2+.3)
     for(const q of [-1,1]){thin(X+e*.05,H-6.26+q*1.2,0,.16,.14,L*.81+.2,line);thin(X+e*.05,H-6.26,q*L*.405,.16,2.5,.14,line)}
     solid(clad,e*(W/2+.12),9.1,-L*.3,.2,3.4,6.6,hue[1]);solid(clad,e*(W/2+.12),9.1,-L*.12,.2,3.4,3.2,hue[0])
     for(const v of [-.46,.46])thin(X,H/2-.4,v*L,.17,H-1.4,.17,0x7d868a)
     const z0=L*.18,run=6,land=2.9,n=Math.floor((H-6.5)/land)
     for(let j=0;j<=n;j++){
      const y=(j+1)*land
      for(const q of [-1,1]){thin(X+e*.9,y,z0+q*(run/2+.7),1.7,.1,1.4,0x7d878c);for(const r of [.55,1.05])thin(X+e*1.72,y+r,z0+q*(run/2+.7),.05,.05,1.4,0xd6b34b,r<1)}
      if(j<=n){const d=j%2?1:-1,ang=Math.atan2(land,run),len=Math.hypot(land,run);for(const r of [.52,1.18])thin(X+e*r,y-land/2,z0,.06,.24,len,0x59636b,false,0,-d*ang);thin(X+e*1.72,y-land/2+1,z0,.05,.05,len,0xd6b34b,false,0,-d*ang);for(let m=1;m<14;m++)thin(X+e*.85,y-land+m/14*land,z0+d*(m/14-.5)*run,.66,.04,.26,0x98a1a5,true)}
     }
     for(const q of [-1,1])for(const r of [.12,1.72])thin(X+e*r,(n+1)*land/2+.5,z0+q*(run/2+1.38),.12,(n+1)*land+1,.12,0x59636b)
     thin(X,(n+1)*land+1.1,z0+(run/2+.7),.1,2.1,1,0xa7afb2)
    }
    // 사무동: 세로 핀, 처마 목재 천장과 매입등, 층 난간
    const x0=-W*.373,w0=W*.218,m=Math.round(w0/2.6)
    for(let i=0;i<=m;i++)thin(x0+(i/m-.5)*w0,H*.52,front+.72,i%4?.07:.16,H*.632,i%4?.12:.5,i%4?line:0x5f4c3e)
    thin(x0,H-3.86,front+.72,w0+.9,.07,1.2,0x94734f);for(let i=0;i<m;i++)solid(lights,x0+((i+.5)/m-.5)*w0,H-3.91,front+.98,.26,.05,.26,0xffe2b8,0,slim)
    for(let j=-1;j<=1;j++)for(const y of [.95,1.4])thin(x0,H*.53+j*H*.203+y,front+.56,w0,.04,.05,0x7d878c,true)
    solid(lights,x0,H-.62,front+.7,w0+.6,.07,.07,0xffe2b8,0,slim)
   }
  }else if(k==='apartment'){
   // Recessed winter gardens, concrete cores and stone-clad bases.
   const floors=Math.round(H/3.1),R=H/floors
   const accent=[0x9b836c,0x60757c,0xad987e,0x797978][number%4]
   slab(0,H*.5,0,W-1,H,L-1,0xe9e6de)
   for(const d of [-1,1]){
    solid(home,0,H*.5,d*(front-.27),W-2.7,H-.9,.98,0xffffff)
    slab(d*(W*.5-.79),H*.5,0,1.54,H,L,white)
    solid(home,d*(W*.5+.02),H*.48,.2,.23,H*.94,L*.36,0xffffff)
    for(const v of [-.41,-.17,.17,.41]){
     slab(W*v,H*.5,d*(front+.15),v===.17?2.12:1.06,H,.96,white)
    }
    metal(0,H*.48,d*front,3.52,H*.96,1.21,accent)
    for(let j=1;j<=floors;j++){
     trim(0,j*R-.01,d*(front+.23),W-.81,.37,.97,0xe1ded4)
     if(j<floors&&j>1)for(const u of [-.29,.29]){
      trim(u*W,j*R+.53,d*(front+.61),W*.207,.88,.149,0x657881)
      trim(u*W,j*R+1,d*(front+.66),W*.21,.07,.12,0xc9c9c2)
     }
    }
   }
   slab(0,1.98,0,W+.29,3.96,L+.53,accent)
   door(0,front+1,3.52,7.6)
   roof(H)
   slab(0,H+2,0,W*.31,3.97,L*.68,concrete)
   metal(0,H+4.09,0,W*.34,.29,L*.72,accent)
   if(hero)label(String(101+number-18),W*.5+.16,H-6,-L*.31,1.87,pi/2)
  }else if(k==='stadium'){
   const surf=(typeof document==='undefined'?new OffscreenCanvas(1,1):document.createElement('canvas'));surf.width=1536;surf.height=896
   const ctx=surf.getContext('2d')
   ctx.fillStyle='#587541';ctx.fillRect(0,0,1536,896)
   const track=(r,col)=>{
    ctx.fillStyle=col;ctx.beginPath();ctx.roundRect(435-r,448-r,666+2*r,2*r,r);ctx.fill()
   }
   track(418,'#aa5944')
   for(let j=0;j<7;j++){track(411-12*j,'#f1d9bf');track(409-12*j,'#b55842')}
   track(336,'#507b40')
   for(let i=0;i<16;i++){ctx.fillStyle=i%2?'#638e4b':'#69974f';ctx.fillRect(255+i*64,157,65,582)}
   ctx.strokeStyle='#eeeedd';ctx.lineWidth=3;ctx.strokeRect(255,157,1024,582)
   ctx.strokeRect(767,157,1,582)
   ctx.beginPath();ctx.arc(767,448,88,0,2*pi);ctx.stroke()
   for(let side of [-1,1]){ctx.strokeRect(767+side*512,267,-side*154,362);ctx.strokeRect(767+side*512,357,-side*56,182)}
   const map=new T.CanvasTexture(surf);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
   const field=new T.Mesh(new T.PlaneGeometry(W,L).rotateX(-pi/2),new T.MeshStandardMaterial({map,roughness:.95}))
   field.position.set(...pt(0,.17,0));field.rotation.y=-rad;field.receiveShadow=true;register(field,zone)
   for(let side of [-1,1]){
    for(let d of [-1,1]){
     trim(side*49.75,1.38,d*3.66,.115,2.49,.115,white)
     metal(side*62,8.65,d*32,.35,17,.35,al,0,cyl)
     lamp(side*62,17.32,d*32,3.1,1.29,.62)
    }
    trim(side*49.75,2.62,0,.126,.126,7.52,white)
   }
   for(let j=0;j<7;j++)slab(0,.37+j*.29,-42-j*.84,59,.65+j*.47,.89,0xb8b5ac)
   metal(0,6.15,-45,62,.34,8,white)
   for(let j=-3;j<=3;j++)metal(j*9,3,-47,.21,6,.23,dark)
   {
    const thin=(x,y,z,w,h,l,col,near=false,rx=0)=>solid(slimMat,x,y,z,w,h,l,col,0,slim,near,0,rx)
    const aisle=x=>Math.abs(((x+59/8)%(59/4)+59/4)%(59/4)-59/8)<.75   // 네 구역 가운데 통로
    // 좌석: 구역마다 색을 달리하고 통로는 비운다. 가까운 층에서만 그린다
    for(let j=0;j<7;j++){
     const y=.695+j*.525,z=-42-j*.84
     for(let i=0;i<104;i++){const x=(i-51.5)*.56;if(aisle(x))continue
      const col=j===2||j===3&&i%2?0x3b8f86:(i+j*3)%17===0?0xd8dad8:0x34508a
      thin(x,y+.40,z+.02,.46,.06,.40,col,true);thin(x,y+.62,z-.19,.46,.40,.06,col,true)}
     for(const q of [-1.5,-.5,.5,1.5])thin(q*59/4-59/8+59/8,y+.02,z+.40,1.4,.04,.08,0xd8b04a,true)
     thin(0,y+.01,z+.43,59,.03,.05,0xc9c6be)
    }
    for(const y of [1.02,1.42,1.82])thin(0,y,-41.45,59,y>1.8?.06:.03,.05,0x5b646a,y<1.8)
    for(let i=0;i<=20;i++)thin((i/20-.5)*59,1.25,-41.45,.05,1.2,.05,0x5b646a,true)
    // 지붕: 아래쪽 보와 앞 끝 띠, 조명, 위쪽 이음선
    for(let i=0;i<=14;i++){thin((i/14-.5)*61.4,5.83,-45,.14,.30,7.7,0x8d969a);thin((i/14-.5)*61.4,6.35,-45,.06,.06,8,0xc2c6c6)}
    thin(0,6.12,-40.95,62.2,.52,.12,0x31456e);thin(0,6.12,-49.05,62.2,.52,.12,0x31456e);thin(0,5.72,-43.2,61.4,.16,.16,0x8d969a)
    for(let i=0;i<14;i++)solid(lights,((i+.5)/14-.5)*61,5.80,-43.6,1.5,.05,.16,0xfff0d6,0,slim)
    for(let j=-3;j<=3;j++)thin(j*9,5.1,-46,.14,.14,2.6,0x4b545a,false,.62)
    // 뒷벽: 흰 판, 높은 창, 문, 목재 살
    solid(clad,0,2.05,-47.72,59.2,4.1,.3,0xe2e0da);thin(0,4.16,-47.72,59.5,.08,.5,0x8d969a)
    for(let i=0;i<8;i++){const x=(i-3.5)*7.3
     solid(glass,x,2.95,-47.90,3.6,.9,.12,0xffffff);for(const e of [-1,1]){thin(x,2.95+e*.49,-47.94,3.8,.08,.14,0x565e63);thin(x+e*1.85,2.95,-47.94,.08,.9,.14,0x565e63)}
     thin(x+2.75,1.12,-47.90,1.1,2.2,.1,0x31456e);thin(x+2.75,2.32,-48.2,1.5,.08,.7,0x565e63);solid(lights,x+2.75,2.26,-48.2,.5,.04,.12,0xffdfae,0,slim)
     for(let q=0;q<6;q++)thin(x-2.6-q*.2,2.05,-47.94,.08,3.7,.16,0x8f7050,true)
    }
    // 건너편의 전광판
    for(const d of [-1,1])metal(d*3.6,3.4,45.7,.32,6.8,.32,0x565e63)
    metal(0,6.9,45.7,10.4,4.4,.5,0x20262b);thin(0,9.16,45.7,10.8,.14,.8,0x8d969a);thin(0,6.9,45.42,9.8,3.9,.06,0x0d1418)
    label('HOME',2.9,7.75,45.36,.62,pi,lights);label('AWAY',-2.9,7.75,45.36,.62,pi,lights)
    for(const d of [-1,1])for(const [u,v,w,h] of [[0,.62,.62,.12],[0,-.62,.62,.12],[-.31,0,.12,1.3],[.31,0,.12,1.3]])solid(lights,d*2.9+u,6.0+v,45.36,w+.1,h,.05,0xffb347,0,slim)
    for(const v of [-.35,.35])solid(lights,0,6+v,45.36,.18,.18,.05,0xffb347,0,slim)
    // 골망
    for(const side of [-1,1]){const x=side*49.75
     for(let i=0;i<=12;i++){const z=(i/12-.5)*7.32;thin(x+side*1.5,1.0,z,.02,2.0,.02,0xe8e8e4,true);thin(x+side*.78,2.32,z,1.6,.02,.02,0xe8e8e4,true)}
     for(let i=0;i<=5;i++)thin(x+side*1.5,i*.42,0,.02,.02,7.32,0xe8e8e4,true)
     for(const d of [-1,1])for(let i=0;i<=4;i++)thin(x+side*.78,.1+i*.5,d*3.66,1.5,.02,.02,0xe8e8e4,true)}
   }
  }else if(k==='campus'||k==='library'||k==='club'||k==='community'){
   const club=k==='club',school=k==='campus',tint=school?0xb08d78:club?0x857361:0xb09a80
   const n=club?2:Math.round(H/4.5)
   const outlines=school?[[-W*.334,0,W*.332,L],[0,-L*.29,W*.342,L*.42],[W*.334,0,W*.332,L]]:[[0,0,W,L]]
   for(const [x,z,w,l] of outlines){
    const ht=school&&x===0?H*.66:H
    panel(x,ht/2,z,w-.64,ht,l-.67)
    for(let d of [-1,1]){
     slab(x+d*(w*.5-.76),ht/2,z,1.65,ht,l,tint)
     solid(glass,x+d*(w*.5+.078),ht*.51,z,.2,ht*.77,l*.57,0xffffff)
     for(let f=0;f<=n;f++)trim(x+d*(w*.5+.16),f*ht/n,z,.27,.43,l*.78,concrete)
     for(let v=-l*.26;v<l*.29;v+=2.6)trim(x+d*(w*.5+.26),ht*.51,z+v,.43,ht*.81,.18,brass)
     for(let a=0;a<=n;a++)slab(x,ht*a/n,z+d*(l*.5-.12),w,club?.52:1.15,1.22,a===n?concrete:tint)
     for(let j=-w*.47;j<w*.5;j+=club?4.45:3.63)
      trim(x+j,ht*.5,z+d*l*.5,club?.29:.36,ht,club?1.26:.73,club?wood:brass)
    }
    // 클럽하우스는 경사 지붕이라 처마 쪽에서 평지붕판이 뚫고 나오지 않게 안으로 물린다
    slab(x,ht+.3,z,w+(club?0:1),.61,l+(club?-7:1),concrete)
    solid(floor,x,ht+.66,z,w-.79,.1,l-(club?8:.85),0x818485)
    if(club){
     for(let i=-w/2;i<w/2;i+=2.1)for(let d of [-1,1])
      solid(alloy,i,ht+1.93,z+d*l*.274,.056,.084,l*.57,al,0,box,true,0,d*.191)
     for(let d of [-1,1])solid(alloy,x,ht+1.71,z+d*l*.274,w+5,.45,l*.57,dark,0,box,false,0,d*.191)
     metal(0,H*.52,0,W+4,.43,L+6,wood)
     slab(0,.35,front+3,W+5,.52,6.24,0xb59c7c)
    }else{
     plant(x,ht+.72,z,3.44,6,4)
     for(let j of [-1,1]){
      metal(x,ht+1.074,z+j*(l/2-.41),w,.81,.25,concrete)
      metal(x+j*(w/2-.39),ht+1.074,z,.25,.81,l,concrete)
      arrays(x,ht+.72,z+j*l*.32,w*.81,l*.20,l>36?2:1)
     }
    }
   }
   const z=school?-L*.08:front
   door(0,z+.31,4.5,15)
   metal(0,5.73,z+.22,Math.min(W*.56,20),1.5,1.23,dark)
   label(name,0,4.66+.5,z+3.12,.98)
   if(name)for(const d of [-.3,-.1,.1,.3])trim(d*W*.4,4.68,z+3.12,.05,.06,.3,0xb4babc)
   if(club)for(const d of [-1,1])bed(d*13.5,front+3.76,6.04,2.46)
   if(club)clubhouse(W,L,H,{props:args.props,solid,mats:{slimMat,lights,alloy,floor,green,stone,clad},slim,box,cyl,disk,vary,
    bush:(x,y,z,w,h,kind=0)=>garden.patch(kind,...pt(x,y,z),w,h,w,vary()*6.28,new C(1,1,.93).multiplyScalar(.85+.3*vary()))})
   if(k==='community'){
    const thin=(x,y,z,w,h,l,col,near=false)=>solid(slimMat,x,y,z,w,h,l,col,0,slim,near),shrub=(x,y,z,w,h,kind)=>garden.patch(kind,...pt(x,y,z),w,h,w,vary()*6.28,new C(1,1,.93).multiplyScalar(.85+.3*vary()))
    // 처마: 목재 천장과 조명, 위아래 금속선
    thin(0,H-.04,0,W+2.3,.12,L+2.3,0x8c6b4a);thin(0,H+.08,0,W+2.4,.13,L+2.4,0x4b5053);for(const d of [-1,1]){thin(0,H+1.5,d*(L/2-.41),W+.1,.06,.36,0x8d969a);thin(d*(W/2-.39),H+1.5,0,.36,.06,L,0x8d969a)}
    for(const d of [-1,1]){
     solid(lights,0,H-.12,d*(front+.86),W+1.6,.05,.1,0xffe2b8,0,slim)
     for(let i=0;i<Math.round(W/3.4);i++)solid(lights,((i+.5)/Math.round(W/3.4)-.5)*W,H-.12,d*(front+.42),.24,.05,.24,0xffdfae,0,slim)
     // 2층 창 위 가로 차양 세 줄과 난간, 층 사이 마감선
     for(let i=0;i<3;i++)thin(0,H-.92-i*.24,d*(front+.52-i*.03),W-1,.05,.34,0x6f5a45)
     for(const y of [H*.5+1.0,H*.5+1.32,H*.5+1.68])thin(0,y,d*(front+.42),W-1.4,y>H*.5+1.6?.06:.03,.05,0x565d60,y<H*.5+1.6)
     for(const y of [H*.5+.62,H*.5-.62])thin(0,y,d*(front+.52),W+.1,.07,.14,0x5a5048)
     // 기둥 벽등
     for(let i=0;i<Math.floor(W/7.26);i++){const x=-W*.47+3.63*(i*2+1);thin(x,2.75,d*(front+.42),.16,.34,.14,0x34393c,true);solid(lights,x,2.56,d*(front+.42),.12,.03,.1,0xffdfae,0,slim,true)}
     thin(d*(W/2+.12),H/2,front-.5,.1,H-.4,.1,0x6f6a62);thin(d*(W/2+.12),H/2,-front+.5,.1,H-.4,.1,0x6f6a62)
    }
    // 옥상 정원: 설비를 사이에 둔 양끝의 화단과 산책로, 그늘 시렁
    for(const d of [-1,1]){
     const x=d*W*.34,w=W*.18,y=H+.72
     solid(clad,x,y+.18,0,w,.42,L*.24,0xc3beb2);solid(green,x,y+.40,0,w-.24,.07,L*.24-.24,0x5f6d42)
     for(let i=0;i<w*1.5;i++)shrub(x+(vary()-.5)*(w-.8),y+.4,(vary()-.5)*L*.17,.95,.55+vary()*.5,i%2)
     for(const v of [-.3,.3])batchItem(zone,grove.mat,canopy.geo,...pt(x+v*w,y+.4,0),2.8,2.9,2.8,new C(.72,.70,.66),vary()*6.28)
    }
    // 정면 창 아래 화단: 출입문 양옆
    {const half=Math.min(W*.62,15)/2+1.2,bw=W/2-half-.4;for(const d of [-1,1])if(bw>1.6)bed(d*(half+bw/2),front+1.55,bw,1.3)}
    for(const d of [-1,1])for(const v of [12,21])bed(d*5.65,front+v,2.9,7.6)
    // Level link to the entrance apron, with no 42 mm step across the route.
    solid(floor,0,.051,front+17.2,5.6,.144,21.4,0xc3bbaa)
    for(const d of [-1,1])for(const v of [12,21])slab(d*5.65,.036,front+v,2.84,.105,7.55,0x837c70)
    for(const d of [-1,1]){
     trim(d*2.835,.072,front+17,.13,.1,21.8,0x95918b)
     for(let v=10;v<28;v+=7.4){
      trim(d*3.2,.41,front+v,.19,.86,.19,dark,0,cyl)
      lamp(d*3.2,.77,front+v,.195,.112,.195)
      solid(pool,d*3.2,.1,front+v,5,1,5,0xffffff,0,footprint,true)
     }
    }
   }
   if(school){
    solid(floor,0,.17,L*.31,W*.314,.075,L*.81,0xc2b9ad)
    for(let d of [-1,1]){bed(d*W*.126,L*.277,4,L*.43);bed(d*12.99,1,7.02,2.27,.105)}
   }
  }else if(infill){
   // 히어로 영상의 건물 어법: 낮은 백색·차콜 덩어리, 흰 격자 유리 타워, 흰 측벽의 판상형 주동
   const chalk=[0xcbc5b8,0xc6c3bc,0xd1ccc1,0xbfb7a9][number%4],coal=0x575c60,ash=0x9b9c98,side=number%2?1:-1
   const crown=(x,z,w,l,y,col)=>{
    solid(floor,x,y+.05,z,w-.3,.1,l-.3,number%3?0xb9bbb7:0x7d8385)
    for(const d of [-1,1]){
     metal(x,y+.4,z+d*(l/2-.16),w,.82,.32,col)
     metal(x+d*(w/2-.16),y+.4,z,.32,.82,l,col)
    }
   }
   const bulk=(x,z,w,l,h,col,top)=>{
    const n=Math.max(1,Math.round(h/3.9)),e=h/n
    panel(x,h/2,z,w-.7,h-.2,l-.7)
    slab(x,.3,z,w,.6,l,col)
    for(let j=1;j<=n;j++)slab(x,j*e-.55,z,w,1.1,l,col)
    for(const d of [-1,1])slab(x+d*(w/2-.62),h/2,z,1.24,h,l+.06,col)
    slab(x+side*w*.27,h/2,z,w*.26,h,l+.1,col)
    for(let u=-w/2+2.4;u<w/2-1;u+=2.7)for(const d of [-1,1])trim(x+u,h/2,z+d*(l/2-.2),.13,h-.4,.3,col===coal?0x33393e:0x8b9396)
    crown(x,z,w,l,h,col)
    if(top===0){
     for(let u=-w*.3;u<=w*.31;u+=Math.max(3.4,w*.2)){
      metal(x+u,h+.42,z,2.5,.66,l*.62,0x59636a)
      solid(alloy,x+u,h+.8,z,2.2,.1,l*.58,0x2b3b48)
     }
    }else if(top===1)solid(green,x,h+.16,z,w-1.6,.18,l-1.6,0x5b6440)
    else{
     plant(x-side*w*.12,h+.1,z,3,Math.min(5,l*.5),Math.max(1,Math.min(3,Math.floor(w/8))))
     metal(x+side*w*.3,h+1.1,z,w*.18,2,l*.34,chalk)
    }
   }
   const steel=0xc3cacd,lab=new C(1.25,1.4,1.5)
   // 스테인리스 저장조: 몸통, 둥근 띠, 뚜껑, 배관 머리
   const tank=(x,z,r,h,y=.2)=>{
    metal(x,y+h/2+.5,z,2*r,h,2*r,steel,0,disk);metal(x,y+.3,z,2*r+.5,.6,2*r+.5,0x7c8387,0,disk)
    for(const f of [.22,.5,.78])trim(x,y+.5+h*f,z,2*r+.12,.14,2*r+.12,0x8b9498,0,disk)
    metal(x,y+h+.72,z,2*r*.86,.45,2*r*.86,0xaeb7ba,0,disk);metal(x,y+h+1.2,z,.7,.8,.7,0x858e92,0,cyl)
    trim(x+r+.12,y+h/2+.5,z,.12,h,.5,0x6d767a)
   }
   const pipe=(x,y,z,len,dia,along,col=steel)=>solid(alloy,x,y,z,dia,len,dia,col,0,cyl,false,along?0:pi/2,along?pi/2:0)
   // 강재 틀과 투명한 층이 드러나는 실험동
   const frame=(x,z,w,l,h,pad)=>{
    const n=Math.max(2,Math.round(h/4.3)),e=h/n,nx=Math.max(2,Math.round(w/4.6)),nz=Math.max(2,Math.round(l/4.6)),post=number%2?0x7d878d:0x4a545b
    solid(glass,x,h/2,z,w-1.1,h-.2,l-1.1,lab)
    for(let j=0;j<=n;j++)slab(x,Math.max(.2,j*e-.1),z,w,j===n?.9:.42,l,j===n?0xd3d6d4:0xbfc5c6)
    for(const a of [-1,1]){
     for(let i=0;i<=nx;i++)metal(x+(i/nx-.5)*(w-.5),h/2,z+a*(l/2-.15),i%nx?.24:.6,h,.5,post)
     for(let i=0;i<=nz;i++)metal(x+a*(w/2-.15),h/2,z+(i/nz-.5)*(l-.5),.5,h,i%nz?.24:.6,post)
    }
    crown(x,z,w,l,h+.35,0xc9cdcb)
    if(pad&&Math.min(w,l)>12){
     const r=Math.min(w,l)*.66
     solid(floor,x,h+.52,z,r,.1,r,0x55776f,0,disk);solid(floor,x,h+.56,z,r*.74,.1,r*.74,0xc7d2cb,0,disk);solid(floor,x,h+.6,z,r*.64,.1,r*.64,0x55776f,0,disk)
    }else plant(x,h+.45,z,3,Math.min(5,l*.5),Math.max(1,Math.min(4,Math.floor(w/5))))
   }
   if(k==='louver'){
    // 세로 루버를 두른 중층 연구동과 설비가 붙은 저층동
    const tw=W*.54,tl=L*.94,tx=-side*W*.215,n=Math.round(H/4.3),e=H/n,skin=[0x5c6366,0x94826c,0x82756a][number%3]
    solid(glass,tx,H/2,0,tw-1.2,H-.2,tl-1.2,lab)
    for(let j=1;j<=n;j++)slab(tx,j*e-.25,0,tw-.5,.5,tl-.5,0xb9bebd)
    for(const a of [-1,1]){
     for(const q of [-1,1]){
      const u=tx+q*tw*.345
      metal(u,H-.9,a*(tl/2-.3),tw*.3,1.5,.5,0x9a9a94)
      for(let i=0;i<13;i++)metal(u+(i/12-.5)*tw*.3,H/2+2.4,a*tl/2,.3,H-3.6,1.05,skin)
     }
     metal(tx+a*(tw/2-.3),H-.9,0,.5,1.5,tl*.97,0x9a9a94)
     for(let i=0;i<=26;i++)metal(tx+a*tw/2,H/2+2.4,(i/26-.5)*tl*.96,1.05,H-3.6,.3,skin)
     for(let i=-2;i<=2;i++)trim(tx+i*tw*.075,H/2,a*(tl/2-.4),.16,H,.4,0xd5d9d8)
    }
    crown(tx,0,tw,tl,H+.1,0xc6c9c5)
    for(const a of [-1,1])plant(tx,H+.25,a*tl*.22,4.1,6.4,Math.floor(tw/5.2))
    metal(tx,H+1.7,0,tw*.8,2.6,1.6,0x9aa2a5)
    const wx=side*W*.285,ww=W*.41
    frame(wx,-L*.14,ww,L*.64,13,false)
    for(let i=0;i<4;i++)tank(wx+(i-1.5)*ww*.235,L*.35,2.5,8+(i+number)%3)
    pipe(wx-side*3,6.4,L*.27,ww+4,.6,false);pipe(wx-side*3,7.4,L*.25,ww+4,.42,false,0x9ea7ab)
    door(tx,tl/2+.6,4.3,10)
   }else if(k==='cube'){
    if(W>=30){
     frame(-W*.27,-L*.12,W*.42,L*.68,H,true);frame(W*.27,L*.14,W*.42,L*.66,H*.8,number%3===0)
     frame(0,-L*.3,W*.24,L*.3,8.6,false)
    }else frame(0,0,W,L,H,number%3===0)
   }else if(k==='yard'){
    // 공정 설비 마당: 저장조 두 줄, 가운데 배관 랙, 제어동
    solid(floor,0,.13,0,W,.2,L,0xb1b3ae)
    const cols=Math.max(3,Math.floor((W*.76)/8.6)),x0=-W*.12,span=W*.74
    for(const a of [-1,1])for(let i=0;i<cols;i++)tank(x0+((i+.5)/cols-.5)*span,a*L*.335,2.5+((i+number)%3)*.45,8.4+((i*2+number+(a>0?1:0))%4))
    for(let i=0;i<=cols;i++){
     const u=x0+(i/cols-.5)*span
     for(const a of [-1,1])metal(u,4.1,a*L*.1,.36,8.2,.36,0x626c71)
     for(const y of [5,8])metal(u,y,0,.32,.34,L*.22,0x626c71)
     if(i<cols)for(const a of [-1,1])pipe(u+span/cols/2,5.4,a*L*.19,L*.2,.55,true)
    }
    for(let i=0;i<5;i++){pipe(x0,5.45,(i-2)*L*.042,span,[.8,.5,.62,.5,.7][i],false,i%2?0x9aa4a8:steel);if(i%2===0)pipe(x0,8.5,(i-2)*L*.042,span,.62,false,0xb6bec1)}
    for(const a of [-1,1])trim(x0,8.95,a*L*.115,span,.08,.08,0xd6b34b)
    {
     const thin=(x,y,z,w,h,l,col,near=false)=>solid(slimMat,x,y,z,w,h,l,col,0,slim,near)
     for(const a of [-1,1])for(let i=0;i<cols;i++){
      const x=x0+((i+.5)/cols-.5)*span,z=a*L*.335,r=2.5+((i+number)%3)*.45,h=8.4+((i*2+number+(a>0?1:0))%4),top=h+.95
      // 색 띠, 윗면 난간, 사다리와 보호 고리, 바닥 밸브
      solid(slimMat,x,h*.70+.5,z,2*r+.08,.62,2*r+.08,[0x3b7f78,0x31456e,0x8a959a][(i+(a>0?1:0)+number)%3],0,disk)
      for(let k=0;k<14;k++){const t=k/14*2*pi,X=x+Math.cos(t)*r*.93,Z=z+Math.sin(t)*r*.93;thin(X,top+.42,Z,.05,.95,.05,0xd6b34b,true);for(const y of [.45,.88])solid(slimMat,x+Math.cos(t+pi/14)*r*.92,top+y,z+Math.sin(t+pi/14)*r*.92,.05,.05,2*r*.93*Math.sin(pi/14)+.04,0xd6b34b,-(t+pi/14),slim,y<.6)}
      const lz=z-a*(r+.42);for(const s of [-1,1])thin(x+s*.24,h/2+.8,lz,.05,h+1.2,.05,0xd6b34b);for(let k=1;k<h/.42;k++)thin(x,k*.42,lz,.48,.04,.04,0xd6b34b,true)
      for(let k=0;k<Math.floor((h-2.4)/1.3);k++){const y=2.8+k*1.3;thin(x,y,lz-a*.62,.7,.05,.05,0xd6b34b,true);for(const s of [-1,1])thin(x+s*.35,y,lz-a*.31,.05,.05,.62,0xd6b34b,true)}
      solid(alloy,x+r*.8,.75,z-a*(r*.75),.34,1.1,.34,0x31456e,0,cyl);thin(x+r*.8,1.4,z-a*(r*.75),.6,.07,.6,0xb5463c)
     }
     // 배관 랙 위 점검 통로, 방류벽, 경계등과 노란 보호대
     thin(x0,8.86,0,span,.08,1.1,0x7d878c);for(const s of [-1,1])for(const y of [9.35,9.85])thin(x0,y,s*.55,span,.05,.05,0xd6b34b,y<9.5)
     for(let i=0;i<=cols*2;i++)for(const s of [-1,1])thin(x0+(i/cols/2-.5)*span,9.38,s*.55,.05,1,.05,0xd6b34b,true)
     for(const a of [-1,1]){slab(x0-.5,.42,a*(L/2-.25),span+3,.5,.3,0xb7b8b2);thin(x0-.5,.70,a*(L/2-.25),span+3,.06,.36,0xd6b34b)}
     slab(x0-span/2-1.9,.42,0,.3,.5,L-.8,0xb7b8b2)
     for(let i=0;i<=cols;i++){solid(lights,x0+(i/cols-.5)*span,7.86,.62,.5,.1,.16,0xfff0d6,0,slim);trim(x0+(i/cols-.5)*span,.55,L*.1+.42,.2,1.1,.2,0xd6b34b,0,cyl)}
    }
    frame(W*.385,0,W*.2,L*.72,12,false)
   }else if(k==='highrise'){
    // 히어로 영상의 업무지구: 상업 기단 위에 높이와 외피가 다른 두 타워
    const base=9.5,w=W*.37,l=L*.74,blue=new C(1.3,2.1,3.1),pale=new C(1.05,1.25,1.45),dusk=new C(.62,.95,1.4)
    // 흰 격자와 짙은 유리가 번갈아 놓인 긴 저층부, 옥상 정원
    solid(glass,0,base/2,0,W-1.4,base-.2,L-1.4,pale)
    for(const y of [.35,3.9,6.6])for(const d of [-1,1]){solid(clad,0,y,d*(front-.35),W,.7,.7,white);solid(clad,d*(W/2-.35),y,0,.7,.7,L-1.4,white)}
    for(const d of [-1,1]){solid(clad,0,base-.1,d*(front-.4),W,1.7,.8,white);solid(clad,d*(W/2-.4),base-.1,0,.8,1.7,L-1.6,white)}
    const cells=Math.round(W/3.4),deep=Math.round(L/3.4)
    for(const d of [-1,1]){
     for(let i=0;i<=cells;i++){const f=i/cells;if(f>.4&&f<.66)trim((f-.5)*(W-.7),base/2,d*(front-.4),.14,base,.5,0x4b5f70);else solid(clad,(f-.5)*(W-.7),base/2,d*(front-.35),.7,base,.7,white)}
     for(let i=1;i<deep;i++)solid(clad,d*(W/2-.35),base/2,(i/deep-.5)*L,.7,base,.7,white)
    }
    solid(floor,0,base+.1,0,W-1.4,.1,L-1.4,0xcfcdc6)
    for(const d of [-1,1]){solid(green,0,base+.25,d*(front-2.3),W-4,.3,2.2,0x5f7040);solid(green,d*(W/2-1.7),base+.25,0,1.6,.3,L-6,0x5f7040)}
    b.towers.forEach((top,j)=>{
     const q=j?1:-1,x=q*W*.27,z=q*side*L*.075,rise=top-base,mid=base+rise/2,n=Math.round(rise/3.9),e=rise/n,style=number%4===2&&j?1:0
     if(style===0){
      // 하늘이 비치는 푸른 유리 타워: 층마다 가는 선, 면 가운데 두 줄 은빛 세로선, 안으로 물린 유리 왕관
      solid(glass,x,mid,z,w-.5,rise,l-.5,blue)
      for(let i=1;i<=n;i++)metal(x,base+i*e-.1,z,w-.2,i%12===0?.8:.2,l-.2,i%12===0?0xb9c6d0:0x6f8ea8)
      for(const a of [-1,1]){
       solid(glass,x+w*.02,mid-1,z+a*(l/2-.2),w*.13,rise-2,.5,dusk);solid(glass,x+a*(w/2-.2),mid-1,z,.5,rise-2,l*.13,dusk)
       for(const c of [-1,1]){
        metal(x+w*.02+c*w*.075,mid+.8,z+a*(l/2-.05),.42,rise+1.6,.75,0xdfe5e9);metal(x+a*(w/2-.05),mid+.8,z+c*l*.075,.75,rise+1.6,.42,0xdfe5e9)
        metal(x+a*(w/2-.25),mid,z+c*(l/2-.25),.5,rise,.5,0x9fb4c4)
       }
       for(let i=-5;i<=5;i++)if(Math.abs(i)>1){trim(x+i*w*.09,mid,z+a*(l/2-.15),.1,rise,.24,0x7fa0ba);trim(x+a*(w/2-.15),mid,z+i*l*.09,.24,rise,.1,0x7fa0ba)}
      }
      solid(floor,x,top+.05,z,w-.4,.12,l-.4,0xc9ccc9);solid(green,x,top+.2,z,w-1.6,.3,l-1.6,0x5f7040)
      for(const a of [-1,1]){metal(x,top+.7,z+a*(l/2-.2),w,1.2,.12,0x8fb0c6);metal(x+a*(w/2-.2),top+.7,z,.12,1.2,l,0x8fb0c6)}
      solid(glass,x,top+3.3,z,w*.66,6.4,l*.66,blue)
      for(const a of [-1,1])for(const c of [-1,1])metal(x+a*w*.33,top+3.3,z+c*l*.33,.35,6.4,.35,0xdfe5e9)
      solid(clad,x,top+6.8,z,w*.72,.7,l*.72,white)
      solid(lights,x,top+6.38,z,w*.70,.09,l*.70,0xffe9c8)
      metal(x,top+7.24,z,w*.74,.16,l*.74,0x9aa6ad)
      // 왕관 유리 바깥의 세로 핀, 옥상 설비와 항공장애등
      for(const a of [-1,1]){
       for(let i=0;i<=10;i++)solid(slimMat,x+(i/10-.5)*w*.70,top+3.3,z+a*(l*.33+.24),.09,6.1,.46,0xaab9c4,0,slim)
       for(let i=0;i<=8;i++)solid(slimMat,x+a*(w*.33+.24),top+3.3,z+(i/8-.5)*l*.70,.46,6.1,.09,0xaab9c4,0,slim)
       beacon(solid,x+a*w*.33,top+7.2,z+a*l*.33)
      }
      metal(x-w*.1,top+8,z,w*.26,1.3,l*.3,0x7d878c);for(let i=0;i<4;i++)metal(x-w*.1,top+7.6+i*.3,z,w*.27,.07,l*.31,0x4d565b)
      // 속이 빈 네모 테. 속을 채우면 보이지 않는 넓은 면까지 그려 느려진다
      const hollow=(y,h,out,col)=>{for(const a of [-1,1]){solid(slimMat,x,y,z+a*(l/2+out/2-.12),w+out*2,h,out+.24,col,0,slim);solid(slimMat,x+a*(w/2+out/2-.12),y,z,out+.24,h,l+out*2,col,0,slim)}}
      // 설비층 루버: 스물두 층보다 높으면 두 군데
      for(const j of n>19?[Math.round(n*.38),Math.round(n*.76)]:[Math.round(n*.55)]){
       metal(x,base+j*e+e/2-.1,z,w-.3,e-.35,l-.3,0x566775)
       for(let i=0;i<7;i++)hollow(base+j*e+.42+i*.45,.06,.02,0x8b9daa)
      }
      // 층마다 유리면 밖으로 나온 얇은 차양
      for(let i=1;i<n;i++)if(i%12)hollow(base+i*e-.02,.09,.17,0xa9bbc8)
     }else if(style===1){
      // 흰 격자 외피: 두 층마다 굵은 띠
      solid(glass,x,mid,z,w-1,rise,l-1,pale)
      for(let i=0;i<=n;i++)slab(x,base+i*e,z,w,i%2?.42:.95,l,chalk)
      for(const a of [-1,1]){
       for(let i=0;i<=6;i++){slab(x+(i/6-.5)*(w-.7),mid,z+a*(l/2-.3),i%6?.62:1.3,rise,.75,chalk);slab(x+a*(w/2-.3),mid,z+(i/6-.5)*(l-.7),.75,rise,i%6?.62:1.3,chalk)}
      }
      crown(x,z,w,l,top,chalk);plant(x,top+.1,z,3,6,3);slab(x-q*w*.27,top+1.9,z,w*.3,3.8,l*.5,chalk)
     }
    })
    door(0,front+.3,4.2,10)
   }else if(k==='cluster'){
    const tone=[chalk,coal,chalk,ash][number%4],other=tone===coal?chalk:number%3?chalk:coal,form=(number*7)%5%3
    if(Math.min(W,L)<13)bulk(0,0,W,L,H*.72,tone,number%3)
    else if(form===0){            // ㄱ자
     bulk(0,-L*.27,W,L*.46,H,tone,0)
     bulk(side*W*.29,L*.23,W*.42,L*.54,H*.66,other,1)
     bulk(-side*W*.3,L*.3,W*.36,L*.36,4.2,tone,0)
    }else if(form===1){           // ㄷ자 중정
     bulk(0,-L*.31,W,L*.38,H*.8,other,2)
     for(const d of [-1,1])bulk(d*W*.34,L*.18,W*.32,L*.62,d===side?H:H*.6,d===side?tone:other,d===side?0:1)
     solid(green,0,.26,L*.18,W*.27,.14,L*.42,0x566040)
    }else{                        // 엇갈린 두 동과 낮은 연결부
     bulk(-side*W*.21,-L*.2,W*.58,L*.58,H,tone,2)
     bulk(side*W*.25,L*.17,W*.5,L*.6,H*.62,other,0)
     bulk(-side*W*.25,L*.32,W*.46,L*.34,4,ash,1)
    }
   }else if(k==='glass'){
    const base=9,w=W*.76,l=L*.8,n=Math.round((H-base)/3.9),e=(H-base)/n,shift=side*W*.08
    bulk(0,0,W,L,base,coal,1)
    panel(shift,(H+base)/2,0,w-.6,H-base,l-.6)
    for(let j=0;j<=n;j++)slab(shift,base+j*e,0,w,j%4===0?.95:.3,l,j%4===0?chalk:ash)
    for(const d of [-1,1]){
     for(let i=0;i<=8;i++)metal(shift+(i/8-.5)*(w-.5),(H+base)/2,d*l/2,i%4===0?.95:.26,H-base,.62,i%4===0?chalk:0xc4cbcd)
     for(let i=0;i<=6;i++)metal(shift+d*w/2,(H+base)/2,(i/6-.5)*(l-.5),.62,H-base,i%3===0?.95:.26,i%3===0?chalk:0xc4cbcd)
    }
    crown(shift,0,w,l,H+.1,chalk);plant(shift,H+.2,0,3.4,8,3)
    metal(shift-side*w*.3,H+1.6,0,w*.2,3,l*.5,chalk)
    door(0,front+.2,4.2,9)
   }else{
    // 두 덩어리를 앞뒤로 어긋나게 붙이고, 짙은 세로 핀과 유리 난간을 흰 측벽이 감싼다.
    for(const d of [-1,1]){
     const x=d*W*.25,w=W*.5,z=d*side*.95,l=L-2,h=d===side?H:Math.round(H*.9/3.1)*3.1,n=Math.round(h/3.1),e=h/n
     solid(home,x,h/2,z,w-.8,h-.4,l-.9,0xffffff)
     slab(x+d*(w/2-.55),h/2+.6,z,1.1,h+1.2,l+.5,chalk)
     slab(x-d*(w/2-.4),h/2,z,.8,h,l+.2,coal)
     for(const q of [-1,1]){
      for(const u of [-.24,.04,.3])slab(x+u*w,h/2,z+q*(l/2-.05),u>.2?1.5:.62,h,.85,u>.2?chalk:coal)
      for(let j=1;j<n;j++){
       trim(x,j*e,z+q*(l/2+.2),w-.9,.26,1,chalk)
       if(j%2===number%2)trim(x-w*.1,j*e+.62,z+q*(l/2+.66),w*.26,.85,.1,0x7e99a4)
      }
     }
     crown(x,z,w,l,h,chalk)
     slab(x+d*w*.12,h+2,z,w*.46,3.8,l*.6,chalk)
     solid(green,x-d*w*.27,h+.3,z,w*.3,.42,l*.6,0x4f5b37)
    }
    slab(0,2.1,0,W+.3,4.2,L+.5,coal)
    door(0,front+.5,3.5,7)
   }
  }else{
   const hotel=k==='hotel',lab=k==='production'||k==='research'
   const accent=hotel?brass:lab?0x9a7f6c:0x849395
   panel(0,H*.5,0,W-.42,H,L-.45)
   const floors=Math.max(2,Math.round(H/(lab?4.3:3.9)))
   for(let d of [-1,1]){
    for(let i=-1;i<=1;i+=2)slab(i*(W*.5-.76),H*.5,d*(L*.5-1.18),1.79,H,2.88,concrete)
    for(let j=1;j<floors;j++){
     const y=j*H/floors
     trim(0,y,d*front,W,.52,.86,hotel?al:concrete)
     trim(d*W/2,y,0,.89,.52,L,al)
    }
    for(let j=-W*.46;j<W*.48;j+=hotel?2.61:3.68)
     trim(j,H/2,d*front,.245,H,.97,accent)
    if(lab)slab(d*(W*.5-.5),H*.5,0,1.38,H,L*.55,concrete)
   }
   if(k==='production'){
    slab(-W*.197,H*.52,0,W*.56,H*.94,L+.2,0xc3cacf)
    for(let i=0;i<W*.54;i+=1.4)trim(-W*.46+i,H*.52,front+.16,.065,H*.91,.18,al)
   }
   roof(H)
   metal(0,H-1.22,0,W+.6,2.25,L+.59,dark)
   label(name,0,H-1.21,front+.33,1.42)
   door(0,front+.44,3.9,11)
   if(hotel){
    slab(0,5.72,0,W+4,.62,L+6,concrete)
    for(let u=-W*.44;u<W*.47;u+=4)metal(u,2.82,front+2,.22,5.53,.27,brass)
   }
  }
 }


 {
  // 대표동은 따로 만든 모델이라 덧붙이는 세부를 여기서 같은 묶음에 넣는다
  const b=city.buildings.find(o=>o.zone==='ai'&&o.plot===12),at={...b,x:0,z:0,a:0,w:84,l:38,h:30,name:''}
  const solid=(mat,x,y,z,w,h,l,col,extra=0,geo=box,detail=false,rz=0,rx=0)=>{
   if(mat===glass)materials.near.box(at,x,y,z,w,h,l)
   batchItem(detail?'ai:12':'ai',mat,geo,x,y,z,w,h,l,col,extra,rz,rx)
  }
  mainHall({solid,mats:{glass,slimMat,lights,alloy,floor},slim,cyl})
 }
 // Course markers follow the local terrain heights. Two-part flag and tee.
 for(const [x,z] of city.courses){
  const y=args.floor(x,z)
  batchItem('golf',alloy,cyl,x,y+1.67,z,.065,3.56,.065,0xe8e7d9)
  batchItem('golf',alloy,box,x+.49,y+3.02,z,.98,.58,.044,0xbc392b,.07)
  batchItem('golf',alloy,cyl,x,y-.139,z,.25,.07,.25,0xe4e0ce)
 }
 const rush=reedClump()
 const cluster=(x,y,z,r,h,a)=>batchItem('rushes',rush.material,rush.geometry,x,y,z,r,h,r,a>0?0xd4cfac:0xbad289,a)
 for(const [y,poly] of city.water){
  for(const [i,[x,z]] of poly.entries()){
   if(!i)continue
   const [ax,az]=poly[i-1],length=Math.hypot(x-ax,z-az)
   for(let n=.2;n<length;n+=.41+.54*vary()){
    const u=ax+(x-ax)*n/length,v=az+(z-az)*n/length
    const coverage=Math.sin(u*.31+v*.184)+.55*Math.sin(v*.64)+.35*Math.cos(u*.58)
    if(coverage<-.39)continue
    const h=.68+.41*coverage+.44*vary()
    cluster(u+.47*vary(),y,v+.56*vary(),.71+.71*vary(),h,Math.cos(u+v)*3)
    if(coverage>.14&&vary()<.62)cluster(u-.54*vary(),y,v-.49*vary(),1.24,h*.66,-3*vary())
    if(vary()<.21)batchItem('golf:129',stone,shrub,u,y-.08,v,.93+vary(),.38+vary()*.29,.66+vary(),0x716d5f,vary()*3)
   }
  }
 }
 const roadsNear=(x,z,u,v)=>{const o=[],x0=Math.min(x,u)-20,x1=Math.max(x,u)+20,z0=Math.min(z,v)-20,z1=Math.max(z,v)+20;for(const r of city.paths)for(let i=1;i<r.p.length;i++){const [a,b]=r.p[i-1],[c,d]=r.p[i];if(Math.max(a,c)>x0&&Math.min(a,c)<x1&&Math.max(b,d)>z0&&Math.min(b,d)<z1)o.push([a,b,c,d,r.width/2+(r.style?.65:3)])}return o}
 // Water banks have a pale coping strip and a lower shaded edge.
 for(const i of [27,34,38,49,74]){
  const ring=args.d.parcels[i]
  for(let a=1;a<ring.length;a++){
   if(acrossStream(i,a))continue
   // 사업지 밖 물길로 이어지는 끝단에는 호안석을 놓지 않는다
   const mx=(ring[a-1][0]+ring[a][0])/2,mz=(ring[a-1][1]+ring[a][1])/2
   if(Object.values(args.valley).some(q=>q.some(([x,z,w])=>Math.hypot(x-mx,z-mz)<w*.46)))continue
   const [x,z]=ring[a-1],[u,v]=ring[a],length=Math.hypot(x-u,z-v)
   if(length<1)continue
   const rot=-Math.atan2(v-z,u-x)
   // 도로가 지나는 곳에서는 턱을 끊는다
   const near=roadsNear(x,z,u,v),wet=Object.values(args.valley).flatMap(q=>q.filter(([a,b,w])=>Math.hypot(a-mx,b-mz)<length/2+w)),n=near.length||wet.length?Math.ceil(length/.6):1
   for(let j=0,from=0;j<=n;j++){
    const t=(j+.5)/n,px=x+(u-x)*t,pz=z+(v-z)*t,shut=j===n||wet.some(([a,b,w])=>Math.hypot(a-px,b-pz)<w*.52)||near.some(([a,b,c,d,w])=>{const dx=c-a,dz=d-b,k=Math.max(0,Math.min(1,((px-a)*dx+(pz-b)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(a+dx*k-px,b+dz*k-pz)<w})
    if(!shut)continue
    if(j>from){const c=(from+j)/2/n,l=(j-from)/n*length;batchItem('river',stone,box,x+(u-x)*c,.19,z+(v-z)*c,l+.15,.41,1.05,0x96978d,rot);batchItem('river',alloy,box,x+(u-x)*c,.46,z+(v-z)*c,l+.15,.145,1.17,0xc1b8a7,rot)}
    from=j+1
   }
  }
 }
 // Paths, hedgerows and planting strips follow the cut-outs in the plots.
 function paving(paths,y,kind){
  const merged=[]
  for(const [outer,...holes] of paths){
   const vertices=points=>points.map(([x,z])=>new T.Vector2(x,-z))
   const outline=new T.Shape(vertices(outer))
   for(const hole of holes)outline.holes.push(new T.Path(vertices(hole)))
   const g=new T.ShapeGeometry(outline)
   g.rotateX(-pi/2);g.translate(0,y,0)
   const uv=g.attributes.uv
   for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/9.45,uv.getY(i)/9.45)
   merged.push(g)
  }
  const mesh=new T.Mesh(mergeGeometries(merged),finishWalk(args.groundFinish(new T.MeshStandardMaterial({roughness:.93})),args.field,kind))
  mesh.receiveShadow=true;mesh.layers.enable(3);mesh.layers.enable(1);scene.add(mesh)
 }
 paving(args.parkPaths.paths,.075,'walk');paving(city.edges,.052,'margin')
 for(const [index,[x,z,a,zone,plot]] of city.benches.entries()){
  if(plot===6&&x<352&&x>333&&z<622)continue
  const key=zone+':'+plot,rot=-a*pi/180
  if(index%2===0){
   batchItem(key,pool,footprint,x,.147,z,16,1,16,0xffffff)
   // 보행등: 받침과 점검구가 있는 원통 기둥, 얇은 등기구
   batchItem(key,alloy,cyl,x,.06,z,.34,.10,.34,0x3a4248);batchItem(key,alloy,cyl,x,.62,z,.17,1.1,.17,0x3f474d);batchItem(key,alloy,cyl,x,2.95,z,.105,4.5,.105,0x3f474d)
   batchItem(key,alloy,box,x+.080*Math.sin(rot),.66,z+.080*Math.cos(rot),.075,.34,.02,0x22282c,rot)
   const u=Math.sin(rot),v=Math.cos(rot);batchItem(key,alloy,box,x+u*.42,5.18,z+v*.42,.20,.055,1.02,0x31383d,rot);batchItem(key,alloy,box,x+u*.02,5.15,z+v*.02,.13,.13,.20,0x31383d,rot)
   batchItem(key,lights,box,x+u*.46,5.145,z+v*.46,.14,.018,.80,0xffe7ba,rot)
  }
 }
 // Blend the shadow of trees into paths and grass without a scene-wide SSAO pass.
 const shade=new T.ShaderMaterial({transparent:true,depthWrite:false,
  vertexShader:'varying vec2 t; void main(){t=uv-.5;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 t;void main(){float a=exp(-dot(t,t)*16.);gl_FragColor=vec4(.023,.042,.029,.62*a);}'})
 for(const [x,z,h] of city.trees)if(height(x,z)<.06)
  batchItem('understory',shade,footprint,x,.129,z,h*1.39,1,h*1.31,0xffffff)
 for(const b of city.buildings){
  if(![98,99,160,106,7,75,6,129].includes(b.plot)||['stadium','depot','cluster','glass','slab','highrise','louver','cube','yard','forum','warehouse','shed','timber','school'].includes(b.kind))continue
  const ang=b.a*pi/180,c=Math.cos(ang),s=Math.sin(ang),k=b.zone+':'+b.plot
  const forecourt=(u,v,h,y=.42)=>{
   const xx=b.x+c*u-s*v,zz=b.z+s*u+c*v
   batchItem(k,grove.mat,grove.geo,xx,y,zz,h*.91,h,h*.97,0xffffff,rand()*6.28)
   batchItem(k,shade,footprint,xx,y+.066,zz,h*.73,1,h*.73,0xffffff)
  }
  for(const d of [-1,1]){
   if(b.kind==='convention'){
    forecourt(d*21,51,7.4)
    forecourt(d*16.3,41,6.4)
    for(const j of [-29,-5,19,31])forecourt(d*34,j,6.8+rand())
   }else if(b.kind==='club')forecourt(d*28,22,6.6+rand(),4.94)
   else if(b.kind==='innovation')forecourt(d*24,53,6.4)
   else forecourt(d*b.w*.362,b.l*.5+4.8,5.25+rand()*1.7)
   if(b.kind==='community')forecourt(d*5.65,b.l/2+21,5.2+rand())
   if(b.kind==='campus')for(const j of [9,21])forecourt(d*b.w*.126,j,6.8+rand())
  }
 }
 // 물가 갈대는 강 전체에 걸쳐 있어 구역으로 쪼개고 가까운 구역만 그린다.
 // 다른 묶음은 쪼개지 않는다. 그리는 횟수가 늘어 오히려 느려진다(2026-12-24 측정).
 const pieces=[]
 for(const b of batch.values()){
  if(b.key!=='rushes'){pieces.push(b);continue}
  const cells=new Map()
  for(const item of b.list){
   const e=item[0].elements,k=Math.floor(e[12]/260)+':'+Math.floor(e[14]/260)
   if(!cells.has(k))cells.set(k,{...b,list:[]})
   cells.get(k).list.push(item)
  }
  pieces.push(...cells.values())
 }
 for(const {key,mat,geom,list} of pieces){
  const mesh=new T.InstancedMesh(geom,mat,list.length)
  list.forEach(([m,col],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,col)})
  if(key==='rushes')mesh.userData.reeds=true
  mesh.receiveShadow=mat!==contact
  mesh.castShadow=!geom.userData.thin&&key!=='rushes'&&mat!==pool&&mat!==contact&&mat!==shade&&mat!==lights&&(!key.includes(':')||list.length<350)
  mesh.computeBoundingSphere()
  register(mesh,key,!geom.userData.thin&&mat!==pool&&mat!==glass&&mat!==home&&mat!==lights&&mat!==contact)
 }
 const shorePlants=scene.children.filter(o=>o.userData.reeds)
 const byPlot=new Map()
 for(const b of city.buildings){
  const k=b.zone+':'+b.plot
  if(!byPlot.has(k))byPlot.set(k,[])
  byPlot.get(k).push(b)
 }
 // Build the additional two-axle trucks only on approach. The refrigerated
 // boxes, rolling wheels and contact shadows use shared instance buffers.
 const deliveries=runs.map(run=>({run,b:city.buildings.find(o=>o.plot===run.plot&&o.kind==='depot')})).filter(v=>v.b)
 let fleet
 function makeFleet(){
  const body=lorryCab(),detail=lorryParts(true),crate=cargoBox(-.06,5.14,1.16,3.74,true),optics=trimMaterial(night,true,args.roadside)
  const meshes=[]
  function group(geom,material,n=1,shadow=true){
   const m=new T.InstancedMesh(geom,material,n*deliveries.length)
   m.frustumCulled=false;m.userData.road=true;m.userData.district='food'
   m.castShadow=m.receiveShadow=shadow;m.layers.enable(1)
   if(shadow)m.layers.enable(3)
   m.instanceMatrix.setUsage(T.DynamicDrawUsage)
   m.count=0;m.visible=false;scene.add(m);meshes.push(m)
   return m
  }
  const cab=group(body,cabPaint),cargo=group(detail,boxPaint),hold=group(crate,boxPaint),wheels=[group(wheelF,cabOptics,2),group(wheelR,cabOptics,2)]
  const shade=group(footprint,contact,5,false),cone=group(footprint,pool,2,false)
  const reversing=group(box,optics,2,false)
  // Supply a white lens using vertex colour, independent of the static
  // district box geometry shared by the surrounding building.
  reversing.geometry=box.clone()
  const lens=reversing.geometry.attributes.position
  reversing.geometry.setAttribute('color',new T.BufferAttribute(new Float32Array(lens.count*3).fill(1),3))
  for(const g of [body,detail,crate])g.setAttribute('lit',new T.InstancedBufferAttribute(new Float32Array(deliveries.length).fill(1),1))
  const chassis=new T.Object3D(),part=new T.Object3D(),matrix=new T.Matrix4(),tint=new T.Color()
  const put=(m,xf)=>m.setMatrixAt(m.count++,xf)
  function at(m,x,y,z,w,h,l,yaw=0,roll=0){
   part.position.set(x,y,z);part.scale.set(w,h,l);part.rotation.set(roll,yaw,0,'YXZ');part.updateMatrix()
   put(m,matrix.multiplyMatrices(chassis.matrix,part.matrix))
  }
  return (cam,t)=>{
   for(const m of meshes)m.count=0
   for(const {b,run} of deliveries){
    if(cam.position.distanceToSquared(new V(b.x,3,b.z))>680*680)continue
    const p=servicePose(b,run,t)
    chassis.position.set(p.x,.104,p.z);chassis.rotation.y=p.yaw;chassis.updateMatrix()
    chassis.matrix.multiply(new T.Matrix4().makeTranslation(0,0,-1.68))
    cab.setColorAt(cab.count,tint.set(run.paint))
    cargo.setColorAt(cargo.count,tint);hold.setColorAt(hold.count,tint.set(0xf1f1ed))
    put(cab,chassis.matrix);put(cargo,chassis.matrix);put(hold,chassis.matrix)
    at(shade,0,.028,3.93,3.79,1,10.75)
    for(const side of [-1,1]){
     if(p.reverse)at(reversing,side*.52,1.22,-.07,.11,.09,.03)
     if(night.value>.02)at(cone,side*.993,.052,10.3,6.8,1,12.2)
     for(const axle of [1.68,6.57]){
      // Ackermann steering. Inner and outer wheels trace different radii.
      const steer=axle>2?Math.atan2(4.89*p.turn,9.2-side*1.068*p.turn):0
      at(wheels[axle>2?0:1],side*(axle>2?1.07:1.09),.539,axle,1,1,1,(side<0?pi:0)+steer,side*p.metres/.54)
      at(shade,side*1.06,.036,axle,.835,1,1.38)
     }
    }
   }
   for(const m of meshes){
    m.visible=m.count>0
    if(m.visible)m.instanceMatrix.needsUpdate=true
   }
   if(cab.count)for(const m of [cab,cargo,hold])m.instanceColor.needsUpdate=true
  }
 }
 function tick(cam,t,zone,look){
  // 0.7 m 남짓한 갈대는 300 m 밖에서 한두 화소라 그리지 않는다
  for(const o of shorePlants)o.visible=cam.position.y<148&&o.boundingSphere.center.distanceTo(cam.position)<(low?200:300)+o.boundingSphere.radius
  const distance=b=>Math.hypot(b.x-cam.position.x,b.z-cam.position.z,cam.position.y-b.h*.5)
  if(!fleet&&deliveries.some(({b})=>distance(b)<680))fleet=makeFleet()
  if(fleet)fleet(cam,t)
  const near=zone==="all"||cam.position.y>140?7200:low?329:520
  for(const {group,b} of mobileGroups)group.visible=distance(b)<near
  for(const {key,o} of layers){
   const [area,plot,proxy]=key.split(':'),blocks=byPlot.get(area+':'+plot)
   if(proxy==='sign'){o.visible=blocks.some(b=>distance(b)<300);continue}
   o.visible=proxy?!blocks.some(b=>['convention','lab','innovation'].includes(b.kind)&&distance(b)<near):
    blocks.some(b=>distance(b)<(low?322:468)||zone===area&&distance(b)<(low?710:1500)||zone==="all"&&cam.position.y>158&&o.geometry===box&&o.material===alloy)
  }
  ink.emissive.set(0xfff5ea).multiplyScalar(.06+.82*night.value)
 }
 function hit(x,z,extra=0){
  return city.buildings.find(({x:u,z:v,a,w,l,kind})=>{
   const f=a*pi/180
   const i=Math.abs((x-u)*Math.cos(f)+(z-v)*Math.sin(f)),j=-(x-u)*Math.sin(f)+(z-v)*Math.cos(f)
   if(kind==='campus'&&i<w*.156-extra&&j>-l*.08+extra)return false
   if(kind==='convention')return i<27+extra&&Math.abs(j)<35+extra
   return kind!=='stadium'&&i<=w/2+extra&&Math.abs(j)<=l/2+extra
  })
 }
 const clickables=new T.Group()
 for(const b of city.buildings){
  const proxy=new T.Mesh(box,charcoal)
  proxy.rotation.y=-b.a*pi/180;proxy.position.set(b.x,b.h/2+(b.kind==='club'?4.1:0),b.z)
  proxy.scale.set(b.w,b.h,b.l);proxy.userData.building=b
  clickables.add(proxy)
 }
 clickables.updateMatrixWorld(true)
 return {tick,hit,clickables,capture:materials.capture,stats:materials.stats,target:materials.near.slots[0].rt}
}

