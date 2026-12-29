// Render PBR on a second canvas without blocking orbit or the area selector.
// The UI sends the latest camera pose only, never a queue of stale frames.
import * as T from './vendor/three.module.min.js'
import {warmScene,warmRest} from './warm.js?v=15'
import {createSite} from './scene.js?v=250'
import {addPlan} from './overview.js?v=244'
import {scaler} from './sharp.js?v=3'
import {places} from './places.js?v=238'
const cam=new T.PerspectiveCamera(),look=new T.Vector3()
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
async function start({canvas,small,initial}){
 self.innerWidth=initial.width
 renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false
 pose(initial);paint=scaler(renderer,small?0:4)
 site=await createSite(renderer,small)
 await warmScene(renderer,site,cam,initial.area,look)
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
 renderer.shadowMap.needsUpdate=frame<3||s.live||frame%(s.area==='food'?3:12)===0||s.light!==lastLight
 lastLight=s.light
 site.tick(s.time,dt,s.light,cam,s.area,look,s.outingStart)
 site.skydome.position.copy(cam.position)
 if(!s.plan)site.district.capture(cam,s.time,s.area,places[s.area].probe,s.moving)
 if(!s.plan&&!s.moving&&cam.position.length()<(s.area==='ai'?624:160))site.reflect(cam,s.time,s.live||frame<60)
 if(s.plan)site.scene.fog.density=.000096
 if(!s.plan)site.waterView(cam,s.time)
 const {calls,triangles}=paint(site.scene,cam,s.dpr/s.full,s.sharp)
 if(frame>20)rest()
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
