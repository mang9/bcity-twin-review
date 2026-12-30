import * as T from './vendor/three.module.min.js'
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js'
import {figures,PATH} from './figures.js?v=177'
import {TONES} from './figure-tones.js?v=177'

// 건물 앞 포장 광장과 거리의 사람, 벤치, 화분, 파라솔, 배달 로봇, 셔틀.
// 배치는 tools/plazas.py 가 만든 plaza.json 을 그대로 쓴다. 사람의 이동과 걸음은 모두 정점 셰이더가 계산한다.
const CROWD=150
const ROLE={skin:0,hair:1,top:2,bottom:3,shoe:4,bag:5,skirt:6}
function part(g,role,limb=0,side=0,pivot=0){
 g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv')
 const n=g.attributes.position.count,a=new Float32Array(n*4)
 for(let i=0;i<n;i++)a.set([role,limb,side,pivot],i*4)
 g.setAttribute('body',new T.BufferAttribute(a,4));return g
}
// 회전체 단면: [높이, 가로, 앞뒤, 앞쪽 치우침]
function loft(rows,seg=10,x=0){
 const p=[],f=[]
 rows.forEach(([y,w,d,o=0],j)=>{for(let i=0;i<=seg;i++){const a=i/seg*Math.PI*2;p.push(x+Math.cos(a)*w,y,Math.sin(a)*d+o);if(j&&i){const k=j*(seg+1)+i;f.push(k-1,k,k-seg-2,k,k-seg-1,k-seg-2)}}})
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(f);g.computeVertexNormals();return g
}
function person(low){
 const s=low?6:10,g=[]
 g.push(part(loft([[1.50,.02,.02,.01],[1.515,.05,.055,.018],[1.56,.066,.078,.018],[1.62,.075,.09,.012],[1.68,.072,.088,.004],[1.725,.045,.055,0],[1.74,.004,.004,0]],s),ROLE.skin))
 g.push(part(loft([[1.575,.075,.055,-.036],[1.62,.086,.082,-.022],[1.68,.086,.094,-.008],[1.73,.062,.072,-.002],[1.757,.006,.006,0]],s),ROLE.hair))
 g.push(part(loft([[1.40,.052,.052],[1.52,.047,.05,.01]],s),ROLE.skin))
 g.push(part(loft([[.86,.158,.105],[.93,.163,.112],[1.08,.150,.103],[1.24,.176,.116],[1.35,.192,.108],[1.405,.172,.092],[1.435,.105,.070],[1.462,.052,.052]],s),ROLE.top))
 g.push(part(loft([[.80,.150,.108],[.90,.158,.108],[.965,.152,.104]],s),ROLE.bottom))
 g.push(part(loft([[.52,.21,.19],[.70,.185,.155],[.93,.158,.112]],s),ROLE.skirt))
 g.push(part(new T.BoxGeometry(.27,.38,.14).translate(0,1.21,-.17),ROLE.bag))
 if(!low)for(const [w,h,x,y,z] of [[.030,.011,-.031,1.642,.0985],[.030,.011,.031,1.642,.0985],[.040,.007,-.032,1.668,.094],[.040,.007,.032,1.668,.094],[.044,.007,0,1.572,.092]])g.push(part(new T.BoxGeometry(w,h,.008).translate(x,y,z),ROLE.hair))
 if(!low)g.push(part(loft([[1.592,.003,.003,.108],[1.600,.014,.014,.098],[1.632,.008,.010,.096]],6),ROLE.skin))
 for(const d of [-1,1]){
  g.push(part(loft([[.07,.043,.048],[.28,.055,.062],[.47,.060,.064],[.66,.074,.082],[.86,.086,.098]],s-2,.088*d),ROLE.bottom,1,d,.88))
  g.push(part(new T.BoxGeometry(.088,.075,.25).translate(.088*d,.038,.045),ROLE.shoe,1,d,.88))
  g.push(part(loft([[1.10,.036,.040],[1.25,.043,.047],[1.36,.050,.054],[1.405,.036,.044],[1.42,.006,.008]],s-2,.196*d),ROLE.top,2,d,1.39))
  g.push(part(loft([[.755,.010,.014,.036],[.78,.024,.034,.036],[.84,.026,.040,.030],[.875,.021,.025,.022],[1.0,.029,.032,.01],[1.115,.033,.037]],s-2,.200*d),ROLE.skin,2,d,1.39))
 }
 return mergeGeometries(g)
}
function courier(){
 const g=[part(new T.BoxGeometry(.52,.44,.70).translate(0,.52,0),ROLE.top),part(new T.BoxGeometry(.54,.10,.72).translate(0,.72,0),ROLE.shoe),part(new T.BoxGeometry(.44,.14,.02).translate(0,.55,.36),ROLE.shoe),part(new T.CylinderGeometry(.008,.008,.42,5).translate(-.2,.95,-.3),ROLE.shoe),part(new T.BoxGeometry(.07,.05,.02).translate(-.2,1.15,-.3),ROLE.bag)]
 for(const x of [-.27,.27])for(const z of [-.25,0,.25])g.push(part(new T.CylinderGeometry(.115,.115,.07,12).rotateZ(Math.PI/2).translate(x,.115,z),ROLE.shoe))
 return mergeGeometries(g)
}
const MOTION=PATH+`
 attribute vec4 body,lane,gait,topColour,lowColour,hairTone;varying vec3 cloth;
 vec3 moveFigure(vec3 p,bool dir){
  vec2 at;float h=route(lane,gait,at),speed=gait.z;
  float w=(gait.y*37.+walkTime*speed*4.35)*step(.01,speed),k=min(1.,speed/1.2);
  float idle=(1.-step(.01,speed))*sin(walkTime*.9+gait.y*9.);
  if(body.y>.5){
   float phase=w+(body.z>0.?3.14159265:0.),a;
   if(body.y<1.5){
    a=-.37*k*sin(phase);
    float bend=.70*k*max(0.,cos(phase))*smoothstep(.56,.40,position.y);
    if(!dir){p.y-=.47;float c=cos(bend),q=sin(bend);if(bend>0.)p.yz=vec2(p.y*c+p.z*q,-p.y*q+p.z*c);p.y+=.47;}
   }else a=.32*k*sin(phase)-.05+.10*idle;
   float c=cos(a),q=sin(a);if(!dir)p.y-=body.w;p.yz=vec2(p.y*c-p.z*q,p.y*q+p.z*c);if(!dir)p.y+=body.w;
  }
  if(!dir){
   if(abs(body.x-6.)<.5&&topColour.w<.5)p=vec3(0.,.9,0.);
   if(abs(body.x-5.)<.5&&lowColour.w<.5)p=vec3(0.,1.2,0.);
   p.y+=.022*k*abs(cos(w))-.02*k;p*=gait.w;
  }
  float c=cos(h),q=sin(h);p=vec3(p.x*c+p.z*q,p.y,-p.x*q+p.z*c);
  // 가까운 사람은 figures.js 의 정밀한 인물이 대신한다
  if(!dir&&topColour.w>-.5&&distance(eye,vec3(at.x,gait.x+1.2,at.y))<swap)p=vec3(0.,-50.,0.);
  else if(!dir)p+=vec3(at.x,gait.x,at.y);
  return p;
 }`

// 밝은 화강석 판 무늬. 광장과 보도가 함께 쓴다
export function pave(mat,noise){
 const before=mat.onBeforeCompile
 mat.onBeforeCompile=(sh,renderer)=>{
  before.call(mat,sh,renderer)
  sh.uniforms.speck={value:noise}
  sh.vertexShader='varying vec2 slabXZ;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nslabXZ=position.xz;')
  sh.fragmentShader='varying vec2 slabXZ;uniform sampler2D speck;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 q=mat2(.985,.174,-.174,.985)*slabXZ;
   float band=step(.80,fract(q.y/9.6));
   vec2 size=mix(vec2(1.2,.6),vec2(.6,.3),band),t=q/size;t.x+=.5*mod(floor(t.y),2.);
   vec2 id=floor(t),e=(.5-abs(fract(t)-.5))*size;
   float px=max(fwidth(q.x),fwidth(q.y)),joint=(1.-smoothstep(.004,.010+px,min(e.x,e.y)))*(1.-smoothstep(.04,.16,px));
   float tone=fract(sin(dot(id,vec2(12.98,78.23)))*4375.5)*(1.-smoothstep(.10,.55,px));
   float grit=texture2D(speck,slabXZ*.41).r-.65,stain=texture2D(speck,slabXZ*.021).r-.65;
   vec3 c=mix(vec3(.405,.390,.362),vec3(.255,.250,.242),band);
   diffuseColor.rgb=c*(.90+.17*tone+.30*grit+.34*stain)*(1.-.46*joint);`)
 }
 return mat
}

export function street({props,scene,renderer,data,noise,groundFinish,low,shrub,shrubMat}){
 const shared={walkTime:{value:0},eye:{value:new T.Vector3()},swap:{value:7}},chunks=[],people=[]
 // ── 포장 광장: 두 가지 크기의 화강석 판. 같은 높이의 판이 겹쳐도 무늬가 세계 좌표라 이어진다
 const stone=new T.MeshStandardMaterial({color:0xffffff,roughness:.86}),shapes=[]
 for(const ring of data.rings){const g=new T.ShapeGeometry(new T.Shape(ring.map(([x,z])=>new T.Vector2(x,-z))));g.rotateX(-Math.PI/2);g.translate(0,.030,0);shapes.push(g)}
 pave(stone,noise)

 if(shapes.length){const m=new T.Mesh(mergeGeometries(shapes),stone);m.receiveShadow=true;m.layers.enable(1);m.layers.enable(3);m.userData.road=true;scene.add(m)}

 // ── 사람과 로봇
 const cloth=new T.MeshLambertMaterial({color:0xffffff}),depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
 cloth.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,shared)
  sh.vertexShader=MOTION+"\n"+sh.vertexShader.replace('#include <beginnormal_vertex>','vec3 objectNormal=moveFigure(normal,true);')
   .replace('#include <begin_vertex>',`vec3 transformed=moveFigure(position,false);
   float r=body.x;cloth=r<.5?vec3(.62,.42,.31):r<1.5?hairTone.rgb:r<2.5?topColour.rgb:r<3.5?lowColour.rgb:r<4.5?vec3(.05):r<5.5?vec3(.07,.08,.10):topColour.rgb*.7;
   if(r<3.5&&r>2.5&&topColour.w>.5)cloth=vec3(.55,.38,.29);`)
  sh.fragmentShader='varying vec3 cloth;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=cloth;')
 }
 depth.onBeforeCompile=sh=>{Object.assign(sh.uniforms,shared);sh.vertexShader=MOTION+"\n"+sh.vertexShader.replace('#include <begin_vertex>','vec3 transformed=moveFigure(position,false);')}
 let seed=99,turn=0;const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296),col=new T.Color()
 const cells=new Map(),cellOf=(kind,x,z)=>{const k=kind+Math.floor(x/CROWD)+':'+Math.floor(z/CROWD);if(!cells.has(k))cells.set(k,{kind,list:[]});return cells.get(k).list}
 const crowd=low?data.lanes.filter((_,i)=>i%2):data.lanes
 for(const [x,z,u,v,y,ph,sp] of crowd)cellOf('p',(x+u)/2,(z+v)/2).push([x,z,u,v,y,ph,sp])
 for(const [x,z,h,y=.03] of data.stand)cellOf('p',x,z).push([x,z,x+.01,z,y,h,0])
 for(const [x,z,u,v,y,ph,sp] of data.robot)cellOf('r',(x+u)/2,(z+v)/2).push([x,z,u,v,y,ph,sp])
 const simple=person(true),bot=courier()
 const add=(m,x,z,r,range,from=-1e9)=>{m.frustumCulled=true;chunks.push({m,x,z,r,range,from});scene.add(m)}
 for(const {kind,list} of cells.values()){
  const n=list.length
  const A=[4,4,4,4,4].map(()=>new Float32Array(n*4));let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9
  list.forEach(([x,z,u,v,y,ph,sp],i)=>{
   // 나란히 걷는 사람끼리 같은 인물이 되지 않게 차례로 나눈다
   let who=(turn=(turn+5+Math.floor(rnd()*2))%TONES.length)
   // 10·11번 인물은 커뮤니티 앞 동행인과 같은 얼굴이라 그 둘레에는 내보내지 않는다
   if(who>9&&Math.hypot(x-701,z-740)<110)who-=2
   const [skirt,woman,top,below,hair]=TONES[who],robot=kind==='r',size=robot?1:.95+.09*rnd()
   A[0].set([x,z,u,v],i*4);A[1].set([y,ph,sp,robot?1:size*(woman?.99:1.035)],i*4)
   if(robot){col.set(0xeceeee).toArray(A[2],i*4);A[2][i*4+3]=-1;col.set(0x24282f).toArray(A[3],i*4);A[3][i*4+3]=1}
   else{A[2].set([...top,skirt],i*4);A[3].set([...below,0],i*4);A[4].set(hair,i*4);people.push([x,z,u,v,y,ph,sp,size,who])}
   x0=Math.min(x0,x,u);x1=Math.max(x1,x,u);z0=Math.min(z0,z,v);z1=Math.max(z1,z,v)
  });
  const parts=['lane','gait','topColour','lowColour','hairTone'].map((k,i)=>[k,new T.InstancedBufferAttribute(A[i],4)])
  const c=new T.Vector3((x0+x1)/2,1,(z0+z1)/2),r=Math.hypot(x1-x0,z1-z0)/2+2
  // 먼 사람은 같은 옷 색의 간단한 모형으로 그린다
  for(const [src,from,range,detail] of kind==='p'?[[simple,-1e9,low?150:270,false]]:[[bot,-1e9,low?90:170,true]]){
   const g=new T.InstancedBufferGeometry();for(const k of ['position','normal','body'])g.setAttribute(k,src.attributes[k])
   for(const [k,v] of parts)g.setAttribute(k,v);g.instanceCount=n;g.boundingSphere=new T.Sphere(c,r)
   const m=new T.Mesh(g,cloth);m.customDepthMaterial=depth;m.castShadow=detail;m.receiveShadow=true;m.userData.road=true
   add(m,c.x,c.z,r,range,from)
  }
 }
 // ── 벤치, 화분, 파라솔
 const tint=(g,c)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const n=g.attributes.position.count,a=new Float32Array(n*3);col.set(c);for(let i=0;i<n;i++)col.toArray(a,i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g}
 const box=(w,h,l,x,y,z,c)=>tint(new T.BoxGeometry(w,h,l).translate(x,y,z),c),wood=0x8d6b4b,steel=0x3b4349
 const plain=mergeGeometries([...[-.17,0,.17].map(z=>box(1.9,.05,.14,0,.46,z,wood)),...[.62,.78].map(y=>box(1.9,.12,.035,0,y,.27,wood)),...[-.75,.75].flatMap(x=>[box(.06,.44,.44,x,.22,0,steel),box(.05,.46,.05,x,.66,.30,steel)])])
 const trough=mergeGeometries([box(.96,.07,.97,0,.035,0,0x4a4742),box(1,.40,1.05,0,.27,0,0xb1ab9f),box(1.012,.075,.115,0,.505,-.485,0xc4beb2),box(1.012,.075,.115,0,.505,.485,0xc4beb2),box(.030,.075,.86,-.491,.505,0,0xc4beb2),box(.030,.075,.86,.491,.505,0,0xc4beb2),box(.95,.03,.88,0,.500,0,0x33291f),box(1.004,.010,1.056,0,.455,0,0x7d776c)])
 const cafe=[tint(new T.CylinderGeometry(.42,.42,.035,18).translate(0,.74,0),0xe9e5dc),tint(new T.CylinderGeometry(.03,.03,2.6,8).translate(0,1.3,0),0xd9dcdc),tint(new T.CylinderGeometry(.30,.30,.05,14).translate(0,.025,0),steel),tint(new T.ConeGeometry(1.55,.48,8,1,false).translate(0,2.62,0),0xefebe0)]
 const shades=cafe.slice(1).map(g=>g.clone())
 for(let i=0;i<4;i++){const a=i*Math.PI/2+.6,x=Math.cos(a)*.86,z=Math.sin(a)*.86;cafe.push(box(.42,.04,.42,x,.45,z,wood),box(.36,.44,.36,x*1.0,.22,z,steel),box(.42,.36,.04,x*1.22,.70,z*1.22,wood))}
 const furniture=new T.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:.04}),dummy=new T.Object3D()
 function scatter(geo,mat,list,pose,range,shadow=true,from=-1e9,CELL=300){
  const by=new Map();for(const q of list){const k=Math.floor(q[0]/CELL)+':'+Math.floor(q[1]/CELL);if(!by.has(k))by.set(k,[]);by.get(k).push(q)}
  for(const l of by.values()){
   const m=new T.InstancedMesh(geo,mat,l.length);l.forEach((q,i)=>{pose(q,i);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);if(mat===shrubMat)m.setColorAt(i,col.set([0x4a5a34,0x586840,0x3f4f30][i%3]))})
   m.castShadow=shadow;m.receiveShadow=true;m.userData.road=true;m.userData.prop=true;m.computeBoundingSphere();const {center:c,radius:r}=m.boundingSphere;add(m,c.x,c.z,r,range,from)
  }
 }
 const put=(x,y,z,a,w=1,h=1,l=1)=>{dummy.position.set(x,y,z);dummy.rotation.set(0,a,0);dummy.scale.set(w,h,l)}
 // 가까운 벤치와 탁자는 실물을 본뜬 모델, 먼 것은 간단한 모형
 const NEAR=low?18:32,FINE=36
 scatter(plain,furniture,data.bench,([x,z,a,y=.03])=>put(x,y,z,-a*Math.PI/180),low?150:300,true,NEAR,FINE)
 for(const {geo,mat} of props.bench)scatter(geo,mat,data.bench,([x,z,a,y=.03])=>put(x,y,z,-a*Math.PI/180,.84),NEAR,true,-1e9,FINE)
 scatter(trough,furniture,data.planter,([x,z,a,w,y=.03])=>put(x,y,z,-a*Math.PI/180,w,1,1),low?220:480)
 const bushes=data.planter.flatMap(([x,z,a,w,y=.03])=>{const t=a*Math.PI/180;return Array.from({length:Math.round(w/.62)},(_,i,o)=>{const u=(i+.5)*.62-w/2+.02;return [x+u*Math.cos(t),z+u*Math.sin(t),i*1.7,y]})})
 scatter(shrub,shrubMat,bushes,([x,z,a,y],i)=>put(x,.69+y,z,a,.62+.14*Math.sin(i*2.3),.50+.16*Math.sin(i*1.7),.66),low?110:190,false)
 scatter(mergeGeometries(cafe),furniture,data.table,([x,z,a,y=.03])=>put(x,y,z,a),low?200:420,true,NEAR,FINE)
 scatter(mergeGeometries(shades),furniture,data.table,([x,z,a,y=.03])=>put(x,y,z,a),NEAR,true,-1e9,FINE)
 for(const {geo,mat} of props.set)scatter(geo,mat,data.table,([x,z,a,y=.03])=>put(x,y,z,a+.6),NEAR,true,-1e9,FINE)
 const avatars=figures({scene,renderer,people,shared,low})
 return {begin:avatars.begin,tick(t,eye){
  shared.walkTime.value=t;shared.eye.value.copy(eye);const near=avatars.tick(t,eye)
  for(const {m,x,z,r,range,from} of chunks){const d=Math.hypot(eye.x-x,eye.z-z,eye.y)-r;m.visible=d<range&&d>=from}
  return near
 }}
}
