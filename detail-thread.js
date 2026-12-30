// Render PBR on a second canvas without blocking orbit or the area selector.
// The UI sends the latest camera pose only, never a queue of stale frames.
import * as T from './vendor/three.module.min.js'
import {warmScene,warmRest} from './warm.js?v=17'
import {createSite} from './scene.js?v=266'
import {addPlan} from './overview.js?v=260'
import {scaler,crispTextures} from './sharp.js?v=7'
import {places} from './places.js?v=254'
const cam=new T.PerspectiveCamera(),look=new T.Vector3()
// 아직 가 보지 않은 권역을 화면이 멈춘 틈에 미리 작게 그려 본다. 처음 고를 때 도착 직전에 0.5초씩 멈추던 일을 없앤다
// 전체 화면에서 그 권역으로 다가가는 길을 따라 네 곳을 그려 본다(app.js 의 glide 와 같은 길)
const goals=Object.entries({...Object.fromEntries(Object.entries(places).map(([k,p])=>[k,p.overview])),ai:[[104,57,170],[42,12,-10]]}).filter(([k,v])=>v&&k!=='all')
const ahead=[1,.86,.72,.55].flatMap(v=>goals.map(([k,view])=>[k,view,v]))
const there=new T.PerspectiveCamera(41,16/9,1,12000),aim=new T.Vector3();let tight=false
function rehearse(s,[area,[p,q],far]){
 const goal=new T.Vector3(...q),end=new T.Vector3(...p).sub(goal),from=cam.position.clone().sub(look),d0=from.length(),d1=end.length()
 const d=d0*Math.pow(d1/d0,far);aim.lerpVectors(look,goal,(d0-d)/(d0-d1||1))
 there.position.lerpVectors(from.normalize(),end.normalize(),far).normalize().multiplyScalar(d).add(aim)
 there.aspect=cam.aspect;there.fov=cam.fov;there.updateProjectionMatrix();there.lookAt(aim);there.updateMatrixWorld()
 site.tick(s.time,.001,s.light,there,area,aim);site.skydome.position.copy(there.position)
 site.waterView(there,s.time+9);paint.rehearse(site.scene,there)
 site.skydome.position.copy(cam.position)
 if(!ahead.length)paint.done()
}
let renderer,site,rest,paint,wasSharp=false,frame=0,previous=-1,stamp=0,frames=0,fps=0,dims='',overlay='',lastLight=0
function pose(s){
 const size=[s.width,s.height,s.full].join()
 if(dims!==size){
  renderer.setDrawingBufferSize(s.width,s.height,s.full)
  dims=size
 }
 cam.position.fromArray(s.position);cam.quaternion.fromArray(s.rotation)
 cam.aspect=s.width/s.height;cam.fov=s.fov;cam.near=s.near;cam.far=12000
 if(s.shift)cam.setViewOffset(s.width,s.height,s.shift,0,s.width,s.height)
 else if(cam.view)cam.clearViewOffset()
 cam.updateProjectionMatrix();cam.updateMatrixWorld();look.fromArray(s.target)
}
async function start({canvas,small,initial,debug}){
 self.innerWidth=initial.width;tight=small
 const gl=small?undefined:crispTextures(canvas,-.5)
 renderer=new T.WebGLRenderer({canvas,context:gl,antialias:false,powerPreference:'high-performance'})
 // 셰이더 오류 검사는 하나마다 멈춰 기다린다. 개발할 때(이 컴퓨터에서 ?debug)만 켠다
 renderer.debug.checkShaderErrors=!!debug;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false
 pose(initial);paint=scaler(renderer,small?0:4)
 site=await createSite(renderer,small)
 await warmScene(renderer,site,cam,initial.area,look,false)
 rest=warmRest(renderer,site)
 postMessage({type:'built',stages:Object.fromEntries(performance.getEntriesByType('mark').map(m=>[m.name,Math.round(m.startTime)]))})
}
function draw(s){
 pose(s)
 const token=[s.area,s.plan,s.alpha].join()
 if(site.planMesh&&overlay!==token){
  overlay=token;site.zones.visible=site.planMesh.visible=s.plan;site.planMesh.material.opacity=s.alpha
  for(const o of site.zones.children){
   o.visible=s.area==='all'||o.userData.zone===s.area
   if(o.isMesh)o.material.opacity=s.alpha*.84
  }
 }
 const dt=previous<0?(s.light?1.6:.016):Math.min(.14,s.time-previous)
 previous=s.time
 renderer.shadowMap.needsUpdate=frame<3||s.live||frame%(s.moving?16:s.area==='food'?3:12)===0||s.light!==lastLight
 lastLight=s.light
 site.tick(s.time,dt,s.light,cam,s.area,look,s.outingStart)
 site.skydome.position.copy(cam.position)
 if(!s.plan)site.district.capture(cam,s.time,s.area,places[s.area].probe,s.moving)
 if(!s.plan&&!s.moving&&cam.position.length()<(s.area==='ai'?624:160))site.reflect(cam,s.time,s.live||frame<60)
 if(s.plan)site.scene.fog.density=.000096
 // 물에 비친 모습은 화면이 나온 바로 뒤에 켠다. 첫 장면에서 하면 재질을 한 벌 더 기다려야 한다
 if(!s.plan&&frame>3)site.waterView(cam,s.time,s.moving)
 const {calls,triangles}=paint(site.scene,cam,s.dpr/s.full,s.sharp,s.sharp?[...s.position,...s.rotation,s.fov,s.shift,s.width,s.height,s.light,s.plan,s.alpha,s.area].join():'')
 // 준비 작업은 화면이 멈춘 동안에만 한다. 움직이는 중에 하면 그 장면만 0.1~0.3초 늦어져 끊겨 보인다
 if(frame>20&&!s.plan&&(s.sharp||tight&&!s.moving)){
  const until=performance.now()+(tight?1:40);let busy=true
  while(busy&&performance.now()<until)busy=rest()
  if(!busy&&!tight&&s.area==='all'&&ahead.length)rehearse(s,ahead.shift())
 }
 frame++;frames++
 const now=performance.now()
 // 선명하게 멈춘 동안과 움직이는 동안의 속도를 섞지 않는다
 if(s.sharp!==wasSharp){wasSharp=s.sharp;frames=fps=0;stamp=now}
 if(!stamp)stamp=now
 if(now-stamp>(s.sharp?1500:500)){fps=+(frames*1000/(now-stamp)).toFixed(1);frames=0;stamp=now}
 postMessage({type:'draw',frame,stats:{fps,triangles,draws:calls,ratio:s.dpr,sharp:s.sharp},reflections:site.district.stats})
}
self.onmessage=async({data})=>{
 try{
  if(data.type==='start')await start(data)
  else if(data.type==='map')addPlan(site,data.image)
  else if(data.type==='frame')draw(data.state)
 }catch(e){postMessage({type:'failure',reason:e.stack||e.message})}
}
