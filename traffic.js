import * as T from './vendor/three.module.min.js'
import {trimMaterial,carSkin} from './motor.js?v=134'
import {carShell,carWheel,specs} from './cars.js?v=120'

export function traffic({load,scene,low,rand,routePaths,night,roadside}){
 const details=trimMaterial(night,false,roadside)
 // 우리 도로에서 흔한 색: 은색, 흰색, 남색, 검정, 회색, 짙은 빨강, 진회색, 아이보리, 먹색
 const palette=[0xa9aeb2,0xeeeeea,0x1b2a42,0x0b0c0e,0x595e63,0x5e1517,0x74787b,0xe4e2da,0x24272b]
 const parked=[],moving=[]
 const contact=new T.PlaneGeometry(3.75,6.54).rotateX(-Math.PI/2)
 const lights=new T.PlaneGeometry(6.56,10.2).rotateX(-Math.PI/2)
 const pavement=new T.ShaderMaterial({transparent:true,depthWrite:false,
  vertexShader:'varying vec2 tc;void main(){tc=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 tc;void main(){vec2 p=abs(tc-.5);float core=1.-smoothstep(.07,.235,length(max(p-vec2(.149,.193),0.)));float tires=1.-smoothstep(.018,.086,length((p-vec2(.227,.213))*vec2(1.,1.32)));gl_FragColor=vec4(.009,.015,.02,max(.69*core,tires*.93));}'})
 const beam=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{dusk:night},
  vertexShader:pavement.vertexShader,
  fragmentShader:'varying vec2 tc; uniform float dusk; void main(){vec2 p=vec2(abs(tc.x-.5)-.11,tc.y);float f=exp(-p.x*p.x*52.)*smoothstep(.0,.19,p.y)*(1.-smoothstep(.45,.96,p.y));gl_FragColor=vec4(.61,.66,.74,f*.57*dusk*dusk);}'})
 const slots=[]
 function car(x,z,dynamic=false){
  const tone=Math.floor(rand()*palette.length),color=palette[tone]
  const type=(tone===1||tone===3||tone===6||tone===7)?1:0
  if(dynamic)return {type,color}
  if(z>0&&Math.abs(x+75)<5.28)return
  const yaw=Math.abs(x+z)%7<3?Math.PI:0
  slots.push({x,z,type,color,yaw})
  parked.push([x,z])
 }
 for(let z of [58,70,79,91,-70])for(let i=0;i<30;i++)if(rand()>.4)
  car((z<0?-63.6:-119.6)+i*2.8,z+rand()*.4-.2)
 for(let i=0;i<(low?6:12);i++)
  moving.push({obj:car(0,0,true),path:routePaths[[0,3,4][i%3]],u:i*.223%1,s:i%2?-1:1,speed:10,lane:3.3})
 // 강변도로와 외곽도로에 차를 더하고 셔틀을 섞는다(공용 난수 순서는 건드리지 않는다)
 for(let i=0;i<(low?9:33);i++)
  moving.push({obj:{seed:i,type:i%4===1?2:i%2,color:palette[(i*5+1)%palette.length]},path:routePaths[[0,3,4][i%3]],u:(i*.0917+.05)%1,s:i%2?-1:1,speed:10,lane:3.3})
 // Clockwise internal service loop on the plaza and the west/back drives.
 const route=new T.CurvePath(),V=T.Vector3
 const points=[[39,47],[-67,47],[-75,39],[-75,-75],[-67,-83],[39,-83],[47,-75],[47,39],[39,47]].map(([x,z])=>new V(x,0,z))
 for(let i=0;i<8;i+=2){
  const a=points[i],b=points[i+1],c=points[i+2]
  route.add(new T.LineCurve3(a,b))
  route.add(new T.QuadraticBezierCurve3(b,i%4===0?new V(c.x,0,b.z):new V(b.x,0,c.z),c))
 }
 for(let i=0;i<2;i++)moving.push({obj:car(0,0,'campus'),path:route,u:i?.28:.106,s:i?-1:1,speed:i?4.75:4.45,lane:1.88})
 // Low-poly traffic along the outer ring, waterfront and campus streets.
 // Drive from the sampled road points, keeping cars inside the painted lanes.
 const cars=[]
 for(let id=1;id<routePaths.length;id++){
  const path=routePaths[id],length=path.getLength()
  if(id===3||id===4||length<72||path.quiet)continue
  const count=Math.max(1,Math.floor(length/(low?149:60)))
  for(let i=0;i<count;i++){
   const lane=i%2?-1:1,phase=(i+.5+.34*Math.sin(1.5*i+id))/count+(lane<0?.5:0) // 돌아오는 차와 같은 차로에서 겹치지 않게 반 바퀴 어긋낸다
   cars.push({path,length,lane,phase,type:(id*3+i)%7===2?2:(id+i)%2,color:palette[(id+i*7)%palette.length],velocity:7.6+(id%5)*.73})
  }
 }
 const size=cars.length+moving.length+slots.length
 // One batch per material and silhouette. The same route, pose and colour
 // are used at every distance, including during ground-level exploration.
 const batches=[],atlases=[]
 function batch(g,m,capacity=size,reflect=true){
  const mesh=new T.InstancedMesh(g,m,capacity)
  mesh.userData.road=true;mesh.frustumCulled=false
  mesh.castShadow=mesh.receiveShadow=reflect
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  if(reflect)mesh.layers.enable(2)
  batches.push(mesh);scene.add(mesh)
  return mesh
 }
 // 차종마다 가까운 모양과 먼 모양. 바퀴 자리는 가까이에서만 뚫는다
 const profiles=[false,true,'mid'].map(far=>specs.map((s,id)=>{
  const art=far!==false?null:load(`cars/car${id}${low?'s':''}.webp?v=1`)
  if(art){art.anisotropy=low?2:8;atlases[id]=art}
  const g=carShell(id,far),lit=new T.InstancedBufferAttribute(new Float32Array(size),1);lit.setUsage(T.DynamicDrawUsage);g.setAttribute('lit',lit)
  const mesh=batch(g,carSkin(night,roadside,atlases[id],far===true?null:s.axles.map(v=>v*(s.size||1)),s.r*(s.size||1)));mesh.userData.lit=lit;return mesh
 }))
 const wheels=batch(carWheel(low),details,(low?20:40)*4),discs=batch(carWheel(true),details,(low?60:160)*4),shadow=batch(contact,pavement,size,false),cones=batch(lights,beam,size,false)
 const pose=new T.Object3D(),local=new T.Object3D(),xf=new T.Matrix4(),colour=new T.Color()
 const append=(mesh,m)=>mesh.setMatrixAt(mesh.count++,m)
 function offset(mesh,x,y,z,rx=0,ry=0,scale=1){
  local.position.set(x,y,z);local.rotation.set(rx,ry,0,'YXZ');local.scale.setScalar(scale);local.updateMatrix()
  append(mesh,xf.multiplyMatrices(pose.matrix,local.matrix))
 }
 const facing=new T.Vector3()
 let last=-1,lastAltitude=0
 function tick(t,camera){
  if(t-last<1/65&&t>last&&Math.abs(camera.position.y-lastAltitude)<.6)return
  last=t;lastAltitude=camera.position.y
  for(const m of batches)m.count=0
  const eye=camera.position;camera.getWorldDirection(facing)
  function emit(vehicle,x,y,z,yaw,pitch,metres=0,moving=true,steer=0){
   const distance=Math.hypot(eye.x-x,eye.y-y,eye.z-z)
   if(distance>3600)return
   // 화면 밖으로 한참 벗어난 차는 건너뛴다
   if(distance>90&&(x-eye.x)*facing.x+(y-eye.y)*facing.y+(z-eye.z)*facing.z<distance*.42)return
   const rims=distance<(low?9:16)?wheels:discs,near=distance<(low?30:60)&&rims.count<rims.instanceMatrix.count-4
   const id=vehicle.model??=vehicle.type===2?4:(vehicle.type?1:0)+(Math.abs(Math.round((vehicle.x||0)*1.7+(vehicle.z||0)*.6+(vehicle.phase||vehicle.seed||0)*37))%3===1?2:0),model=profiles[near?(rims===wheels?0:2):1][id]
   pose.position.set(x,y,z);pose.rotation.set(pitch,yaw,0,'YXZ');pose.updateMatrix()
   model.setColorAt(model.count,colour.set(id===4?0xeff0ee:vehicle.color));model.userData.lit.array[model.count]=moving?1:0;append(model,pose.matrix)
   offset(shadow,0,moving?.048:.015,0)
   if(moving&&night.value>.02&&distance<1150)offset(cones,0,.045,6.47)
   if(near){
    const {size=1}=specs[id],axles=specs[id].axles.map(v=>v*size),r=specs[id].r*size,wide=[.812,.838,.796,.872,.948][id]
    for(const side of [-1,1])for(const v of axles)
     offset(rims,wide*side,r,v,side*metres/r,(side===1?0:Math.PI)+(v>0?steer:0),r/.337)
   }
  }
  for(const v of slots)emit(v,v.x,-.048,v.z,v.yaw,0,0,false)
  function drive(vehicle,path,u,s,lane,metres){
   const p=path.getPointAt(u),d=path.getTangentAt(u).multiplyScalar(s)
   let steer=0
   if(camera.position.distanceToSquared(p)<2500){
    const turn=path.getTangentAt(T.MathUtils.clamp(u+2.788*s/path.getLength(),0,1)).multiplyScalar(s)
    steer=T.MathUtils.clamp(Math.atan2(turn.x*d.z-turn.z*d.x,turn.x*d.x+turn.z*d.z),-.51,.51)
   }
   if(path.slim){const at=u*path.getLength();lane*=path.slim(at);p.y+=path.lift(at)}
   emit(vehicle,p.x-d.z*lane,p.y+.102,p.z+d.x*lane,Math.atan2(d.x,d.z),-Math.asin(d.y),metres,true,steer)
  }
  for(const v of cars){
   const cycle=v.phase*2+v.velocity*t/(v.length*.94)
   const f=1-Math.abs(1-cycle%2),s=v.lane*(Math.floor(cycle)%2?-1:1)
   drive(v,v.path,.03+.94*(v.lane===1?f:1-f),s,2.28,t*v.velocity)
  }
  for(const {obj,path,u,s,speed,lane} of moving){
   drive(obj,path,(u+s*t*speed/path.getLength()+1000)%1,s,lane,t*speed)
  }
  for(const m of batches){
   m.visible=m.count>0
   if(!m.visible)continue
   m.instanceMatrix.needsUpdate=true
   if(m.instanceColor)m.instanceColor.needsUpdate=true
   if(m.userData.lit)m.userData.lit.needsUpdate=true
  }
 }
 return {parked,tick}
}
