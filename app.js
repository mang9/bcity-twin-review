import * as dossier from './dossier.js?v=6'
import * as guide from './guide.js?v=13'
import {exterior} from './exterior.js?v=233'
import {communityView,outing,world} from './promenade.js?v=15'
import {followFreight} from './freight.js?v=15'
import {warmScene,warmRest} from './warm.js?v=17'
import {places,sectors} from './places.js?v=254'
import * as T from 'three'
import {OrbitControls} from './vendor/controls/OrbitControls.js'
import {streamLinks,within} from './flight.js?v=258'
import {overview,addPlan} from './overview.js?v=260'
import {atlas} from './atlas.js?v=20261218-21'
import {icon} from './icons.js?v=17'
import {settle,tint} from './labels.js?v=9'
import {paint,watch,heart} from './regions.js?v=9'
const $=id=>document.getElementById(id),click=(id,fn)=>$(id).onclick=fn,V=T.Vector3
const active=(list,id)=>list.forEach(k=>{$(k).classList.toggle('on',id===k);$(k).setAttribute('aria-pressed',String(id===k))})
let hintTime
function notify(msg,ms=2800){clearTimeout(hintTime);$('hint').hidden=false;$('hint').textContent=msg;hintTime=setTimeout(()=>$('hint').hidden=true,ms)}
let mode='three',lighting=0,labels=true,plan=false,alpha=.55,site,controls,renderer,cam,transition,walk=false,tour=false,tourStart=0,orbit=null,walkFov=65,angle=0,pitch=.1,drag=null,zoomGoal=0
let walls,lastEye=null
let following=false,outingStart=0,portraitLens=0,lensMix=0,focusWalker=false
let latest=0,virtual=0,level=0,statT=0,count=0,avg=0,key=new Set,mark=[],quality=1,baseDpr=1,fullDpr=1,restShare=1,sharp=false
const modes=['three','aerial','layout'],cams=['overview','low','facade','walk','community','water','freight','tour'],sky=['day','dusk','night']
const isMobile=()=>innerWidth<730,light=isMobile()||navigator.hardwareConcurrency<=4
const models=[
 ['데이터센터 본동',[-16,34,3],[-94,47,108],[-15,15,3]],
 ['냉각 설비',[-105,16,-5],[-149,28,62],[-105,8,0]],
 ['동측 데이터홀',[104,39,-9],[182,65,95],[98,19,-7]],
 ['전력 설비',[0,10,81],[45,20,112],[0,5,81]]
]
const facadeViews={
 main:isMobile()?[[52,14,78],[5,13,19]]:[[48,17,71],[-7,13,16]],
 hall:isMobile()?[[60,17,106],[96,17,35]]:[[61,14,81],[97,15,35]],
 corner:[[-57,7,40],[-33,10,19]]
}
const query=new URLSearchParams(location.search)
let area=Object.hasOwn(places,query.get('area'))?query.get('area'):query.has('view')?'ai':'all'
// 주소에 권역만 있으면(새로고침) 전체에서 시작해 그 권역으로 다가간다. 그래야 선명하게 그리는 방식이 그대로 쓰인다
let want=null
if(area!=='all'&&!query.has('view')&&!query.has('light')&&window.Worker&&window.OffscreenCanvas&&window.DecompressionStream&&HTMLCanvasElement.prototype.transferControlToOffscreen){want=area;area='all'}
const direct=area!=='all'
const fullScene=direct?import('./scene.js?v=266'):null
const canStream=!direct&&!!window.Worker&&!!window.OffscreenCanvas&&!!window.DecompressionStream&&!!HTMLCanvasElement.prototype.transferControlToOffscreen
// Overlap the terrain fetch and decoding with atlas & WebGL initialization.
let earlyWorker=null
const bootstrap=canStream?overview(light).catch(e=>{console.warn(e);return null}):null
// 첫 화면 그림: 3D 가 준비되기 전까지 보이고, 사용자가 화면을 움직이면 바로 간단한 3D 로 넘긴다
let previewed=false,picture=null,pictureEye=null
if(window.firstView){
 const im=picture=new Image();im.id='firstView';im.alt='';im.src=firstView;$('view').after(im)
 im.decode().then(()=>document.body.classList.add('pictured')).catch(dropPicture)
}
function dropPicture(){const im=picture;if(!im)return;picture=null;im.classList.add('gone');setTimeout(()=>im.remove(),300)}
function watchPicture(){
 if(!picture)return
 pictureEye??=cam.position.clone()
 const r=innerWidth/innerHeight
 if(transition||lighting||plan||sideShift||area!=='all'||r<=1.39||r>2.2||cam.position.distanceTo(pictureEye)>3)dropPicture()
}
const list=$('area')
for(const [id,p] of Object.entries(places))list.add(new Option(p.title,id))
list.value=area
list.onchange=()=>moveTo(list.value)
click('cityBack',()=>moveTo('all'))
const pos=id=>{
 if(id==='facade'&&area==='ai')return facadeViews.main
 if(area!=='ai'&&id!=='plan'){
  const [p,q]=places[area][id]
  if(area==='all'&&id==='overview'){
   if(new URLSearchParams(location.search).get('view')==='original')return [[693,1840,2525],[249,0,369]]
   const ratio=innerWidth/innerHeight
   if(ratio<1.39){
    const wide=isMobile()?1.046:1.51
    const r=Math.max(1.03,Math.min(1.8,wide/(ratio+.105)))
    const centre=[249,0,377]
    return [[693,1840,2525].map((n,i)=>centre[i]+r*(n-centre[i])),centre]
   }
   // 패널이 열려 있으면 8개 권역이 남은 폭에 모두 들어오도록 물러난다.
   if(dossier.inset())return [p.map((n,i)=>q[i]+(n-q[i])*1.28),q]
   return [p,q]
  }
  if(isMobile()&&(id==='overview'||id==='facade')){
   const r=id==='facade'?1.29:area==='all'?1.42:1.48
   return [p.map((n,i)=>q[i]+(n-q[i])*r),q]
  }
  return [p,q]
 }
 return ({
 overview:isMobile()?[[145,99,241],[2,13,5]]:[[104,57,170],[42,12,-10]],
 low:[[-102,29,126],[-6,14,0]],
 walk:[[-23,1.68,52.45],[isMobile()?6.3:3,6.9,21]],
 plan:[[270,2900,588],[270,0,580]]
})[id]}
let original=false
const titles={three:['AI DATA CLUSTER','AI 데이터 클러스터','춘천기업혁신파크  ·  계획안 기반 추정 모델'],aerial:['AERIAL VIEW','전체 조감도','2025.11  ·  원본 6,500px / 보간 8,192px'],layout:['MASTER PLAN','전체 배치도','2025.11  ·  원본 8,000 × 8,000px']}
const fresh={aerial:'현재 3D 모델 촬영  ·  건물과 길은 추정',layout:'현재 3D 모델 촬영  ·  건물과 길은 추정'}
function heading(arr=mode==='three'&&area!=='ai'?[places[area].en,places[area].title,places[area].sub+'  ·  추정 모델']:mode==='three'||original?titles[mode]:[...titles[mode].slice(0,2),fresh[mode]]){['caption','headline','subtitle'].forEach((id,i)=>$(id).textContent=arr[i])}
const map=await atlas($('tiles'),notify,(id,name)=>{
 $('jump').textContent=(id?name+' ':'')+'3D로 이동'
 if(!id)return heading()
 heading(['DISTRICT VIEW',name,original?'2025년 이미지 기준  ·  3D 모델은 변경안 기준':fresh[mode]])
})
// 멀리서 다가가거나 물러날 때: 남은 거리를 매 순간 같은 비율로 줄인다. 같은 속도로 가면 끝에서 갑자기 커진다
function glide(p,q,next,aim){
 const a=p.clone().sub(q),b=next.clone().sub(aim),d0=a.length(),d1=b.length()
 if(Math.max(d0/d1,d1/d0)<2)return null
 a.normalize();b.normalize();if(a.dot(b)<-.3)return null
 const path=(v,eye,at)=>{
  const d=d0*Math.pow(d1/d0,v),f=(d0-d)/(d0-d1)
  at.lerpVectors(q,aim,f);eye.lerpVectors(a,b,v).normalize().multiplyScalar(d).add(at)
 }
 const eye=new V(),at=new V()
 for(let i=1;i<48;i++){path(i/48,eye,at);if(walls.contains(eye)||eye.y<site.height(eye.x,eye.z)+2)return null}
 return {path,secs:T.MathUtils.clamp(1+.62*Math.abs(Math.log(d1/d0)),1.4,2.9)}
}
function go(p,q,secs=1.32,finish){
 const next=walls.outside(new V(...p)),aim=new V(...q)
 walls.outside(cam.position)
 const smooth=following||walk?null:glide(cam.position.clone(),controls.target.clone(),next,aim)
 if(smooth)secs=smooth.secs
 transition={path:smooth?.path,held:0,route:walls.route(cam.position,next),p:cam.position.clone(),q:controls.target.clone(),next,aim,start:performance.now(),ms:secs*1000,finish}
 controls.enabled=false
}
function trackingView(){
 if(following==='community'){
  const [eye,aim]=communityView(virtual-outingStart,innerWidth/innerHeight)
  const pair=Math.min(1,lensMix)
  eye[1]=T.MathUtils.lerp(eye[1],1.52,pair)
  aim[1]=T.MathUtils.lerp(aim[1],isMobile()?1.34:1.471,pair)
  if(lensMix>1){
   const pose=outing(virtual-outingStart,focusWalker?.97:0)
   const head=world(pose.u,focusWalker?1.595:1.463,pose.v+(focusWalker?.065:0))
   for(let i=0;i<3;i++)aim[i]=T.MathUtils.lerp(aim[i],head[i],lensMix-1)
  }
  return [eye,aim]
 }
 return followFreight(site.city.buildings.find(b=>b.plot===75&&b.kind==='depot'),virtual,innerWidth/innerHeight)
}
function stop(){
 following=false;portraitLens=lensMix=0;focusWalker=false
 pending=null;tour=false;orbit=null;transition=null;zoomGoal=0;walk=false;key.clear();$('walkpad').hidden=true;$('tour').innerHTML=icon('play')+'드론 투어';if(controls)controls.enabled=true;active(cams,null)
}
function beginWalk(p,q){
 walkFov=65;walk=true;controls.enabled=false
 angle=Math.atan2(q[0]-p[0],p[2]-q[2])
 pitch=area==='ai'?.18:Math.atan2(q[1]-p[1],Math.hypot(q[0]-p[0],q[2]-p[2]))
 $('walkpad').hidden=false
 notify('드래그로 둘러보기  ·  방향키로 이동')
}
function camera(id){
 if(!site)return
 if(startup&&!complete&&area!=='all'&&id!=='overview'){
  pending=()=>camera(id);return
 }
 const playing=tour,tracked=following;stop()
 if(plan)overlay(false,false)
 if(id==='community'){
  if(tracked||area!=='home')return camera('overview')
  following='community';outingStart=virtual;active(cams,id)
  go(...trackingView(),1.54,()=>{controls.enabled=false})
  return
 }
 if(id==='freight'){
  if(tracked||area!=='food')return camera('overview')
  following=true;active(cams,id)
  go(...trackingView(),1.44,()=>{controls.enabled=false})
  return
 }
 if(id==='tour'&&playing)return
 active(cams,id)
 if(id==='tour'){
  tour=true;$('tour').innerHTML=icon('pause')+'투어 중지'
  go(...pos('overview'),1.05,()=>{tourStart=virtual;controls.enabled=false});return
 }
 const [p,q]=pos(id)
 go(p,q,T.MathUtils.clamp(cam.position.distanceTo(new V(...p))*.0015,1.32,2.15),id==='walk'?()=>beginWalk(p,q):null)
}
function overlay(on,fly=true){
 plan=on;$('planbox').hidden=!plan;$('plan').classList.toggle('marked',on);$('plan').setAttribute('aria-pressed',on)
 if(on&&mode==='three')requestPlan()
 if(site){site.zones.visible=on&&mode==='three'
   if(site.planMesh){site.planMesh.visible=site.zones.visible;site.planMesh.material.opacity=alpha}
   site.zones.children.forEach(o=>{o.visible=area==='all'||o.userData.zone===area;if(o.isMesh)o.material.opacity=alpha*.84})
   if(mode==='three'&&fly){
    stop()
    if(on){
     const alt=isMobile()?Math.min(4240,2400/cam.aspect):3970
     go([148,alt,304],[154,0,290],1.45)
    }else camera('overview')
   }
 }
 $('note').textContent=mode==='three'?(area==='all'?'점과 같은 색이 그 권역입니다. (추정)':'색칠한 곳은 '+places[area].title+'의 추정 범위입니다.'):original?'도로와 필지 차이가 있는 근사 정합입니다.':'점과 같은 색이 그 권역입니다. (추정)'
 map.options(alpha,on,labels)
}
const V3=new V()
function pins(){
 $('pins').replaceChildren();mark=[]
 if(mode!=='three'){map.show(mode,$('pins'));return}
 const data=area==='all'?sectors.map(id=>[places[id].title,[heart(id)[0],site?.height(...heart(id))||0,heart(id)[1]]]):area==='ai'?models:places[area].stops
 data.forEach(([label,at,p,q],i)=>{
  let b=document.createElement('button');b.className='pin';b.innerHTML='<i></i>'+label;b.hidden=true
  if(area==='all'){b.classList.add('areaPin');b.style.setProperty('--tone',tint[sectors[i]]);watch(b,sectors[i])}
  b.onclick=()=>focus(i);$('pins').append(b);mark.push([b,new V(...at)])
 })
}
function note(){
 const place=places[area]
 $('facade').hidden=area==='all'
 $('freight').hidden=area!=='food'
 $('community').hidden=area!=='home'
 $('water').hidden=!place.water
 $('aiNote').hidden=area!=='ai';$('placeNote').hidden=area==='ai'
 if(area==='ai')return
 $('placeNote').innerHTML='<small>'+place.en+'</small><h2>'+place.title+'</h2><p>'+place.note+'</p><div class="list"></div>'
 const list=$('placeNote').querySelector('.list')
 const items=area==='all'?sectors.map(id=>places[id].title):place.stops.map(s=>s[0])
 for(const [i,title] of items.entries()){
  const button=document.createElement('button');button.textContent=title
  button.onclick=()=>{$('detail').hidden=true;focus(i)}
  list.append(button)
 }
 $('detail').scrollTop=0
}
function changeArea(id,quiet){
 area=id;list.value=id;note();heading()
 $('detail').hidden=$('helpbox').hidden=true
 if(quiet)return
 const url=new URL(location.href)
 url.searchParams.delete('view');url.searchParams.delete('labels');url.searchParams.delete('light');url.searchParams.set('area',id)
 try{history.replaceState(null,'',url)}catch{}   // 웹 공유 창 안에서는 막힐 수 있다
 dossier.visit(id)
}
function moveTo(id){
 if(!site){want=id;return}
 pending=null
 stop();overlay(false,false);changeArea(id);pins();camera('overview')
}
function focus(i){
 if(area==='all')return moveTo(sectors[i])
 if(area!=='ai'){
  stop();overlay(false,false)
  const [name,,p,q]=places[area].stops[i]
  if(area==='home'&&i===1)return camera('community')
  const [u,v]=p?[p,q]:pos('low')
  const existing=area==='bio'&&(i===0||i===2)
  go(u,v);notify(name+(existing?'  ·  기존 모델 기반 재배치':'  ·  추정 모델'))
  return
 }
 stop();overlay(false,false)
 const [label,at,p,q]=models[i]
 go(p,q);notify(label+(i===0?'  ·  기존 G53A 모델':'  ·  영상 기반 추정 모델'))
}
function switchMode(id){
 if(id==='three'&&site&&mode!=='three'&&$('district').value)changeArea($('district').value)
 if(id!=='three')$('jump').textContent='3D로 이동'
 if(id==='three'&&!site)return notify('3D 모델을 준비하고 있습니다.')
 stop();mode=id;document.body.dataset.mode=id;active(modes,id);$('view').hidden=mode!=='three';$('tiles').hidden=!$('view').hidden;$('imagery').hidden=mode==='three';$('detail').hidden=$('helpbox').hidden=true;heading();pins();overlay(false,false)
 if(id==='three')camera('overview')
}
modes.forEach(k=>click(k,()=>switchMode(k)));cams.forEach(k=>click(k,()=>camera(k)))
sky.forEach((k,i)=>click(k,()=>{active(sky,k);lighting=i;latest=virtual+2.6}))
click('brand',()=>{lighting=0;active(sky,'day');if(!labels)$('labels').click();$('district').value='';changeArea('all');switchMode('three')})
click('jump',()=>{if(!$('district').value)changeArea('all');switchMode('three')})
click('origin',()=>{original=!original;$('origin').classList.toggle('marked',original);$('origin').setAttribute('aria-pressed',original);map.original(original);map.reset();$('jump').textContent='3D로 이동';heading();overlay(plan,false)})
click('home',()=>{if(mode==='three')camera('overview');else{map.reset();heading();overlay(false,false)}})
// 휴대폰에서는 나침반을 위로 올려 권역 지점을 가리지 않게 한다
const slim=matchMedia('(max-width:760px) and (min-height:551px)'),dock=()=>slim.matches?document.body.append($('north')):$('tools').prepend($('north'))
slim.addEventListener('change',dock);dock()
click('north',()=>{let q=controls.target.clone(),len=cam.position.distanceTo(q);stop();go(q.clone().add(new V(-.316*len,.60*len,.734*len)).toArray(),q.toArray())})
click('info',()=>{$('detail').hidden=!$('detail').hidden;$('helpbox').hidden=true;dossier.close()})
dossier.setup({select:moveTo,notes:()=>{$('detail').hidden=false;$('helpbox').hidden=true},opening:()=>{
 $('detail').hidden=$('helpbox').hidden=true
 // 처음 구도 그대로일 때만 다시 잡는다. 직접 돌려 본 시점은 건드리지 않는다.
 if(site&&!transition&&!tour&&area==='all'&&cam.position.distanceTo(new V(...pos('overview')[0]))<5)queueMicrotask(()=>camera('overview'))
}})
// 안내 투어가 카메라와 권역을 움직일 때 쓰는 연결부
guide.setup({
 lighting:()=>lighting,
 light:i=>{if(lighting===i)return;lighting=i;active(sky,sky[i]);latest=virtual+2.6},
 enter(){dossier.close();$('detail').hidden=$('helpbox').hidden=true;if(mode!=='three')switchMode('three');overlay(false,false)},
 fly({area:id,view,rate},done){
  stop();if(area!==id){changeArea(id,true);pins()}
  const [p,q]=pos(view),still=matchMedia('(prefers-reduced-motion:reduce)').matches
  go(p,q,still?.01:T.MathUtils.clamp(cam.position.distanceTo(new V(...p))*.0021,2.1,3.8),()=>{
   orbit={p:new V(...p),q:new V(...q),rate:still?0:rate,start:virtual};done()
  })
 },
 moved:()=>!orbit,
 leave(id){stop();changeArea(id);pins();camera('overview')}
})
for(const k of Object.keys(facadeViews)){
 click('view'+k[0].toUpperCase()+k.slice(1),()=>{
  $('detail').hidden=true
  stop();overlay(false,false)
  go(...facadeViews[k])
 })
}
click('close',()=>$('detail').hidden=true)
click('compare',()=>{$('detail').hidden=true;overlay(true)})
for(let [i,name,t]of [[1,'appearance','hero.mp4 · 00:07.23'],[2,'reference','bcity-reference-video2.mp4 · 02:00.22'],[3,'details','bcity-reference-video.mp4 · 00:12.25']]){
 click('ref'+i,()=>{$('reference').src='assets/'+name+'.jpg';$('source').textContent=t;active(['ref1','ref2','ref3'],'ref'+i)})
}
click('help',()=>{$('helpbox').hidden=!$('helpbox').hidden;$('detail').hidden=true})
click('plan',()=>overlay(!plan));$('opacity').oninput=e=>{alpha=e.target.value/100;overlay(plan,false)}
click('labels',()=>{labels=!labels;$('labels').classList.toggle('marked',labels);$('labels').setAttribute('aria-pressed',labels);map.options(alpha,plan,labels);$('heading').hidden=!labels;if(!labels){$('detail').hidden=true;dossier.close()}})
click('full',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{notify('브라우저 전체 화면 기능을 이용해 주세요.')}})
// Keep the entrance and the glazing in frame while approaching the large
// signs. A pan away from the preset focus releases this framing smoothly.
const entranceRadii={edu:13,home:11.5,golf:13,biz:10.5}
function orbitMinimum(){
 const radius=entranceRadii[area]
 if(!radius)return 4
 const [x,y,z]=places[area].facade[1],q=controls.target
 return T.MathUtils.lerp(radius,4,T.MathUtils.smootherstep(Math.hypot(x-q.x,y-q.y,z-q.z),.5,5.5))
}
function zoom(f){
 if(mode!=='three')return map.scale(f)
 if(walk){walkFov=T.MathUtils.clamp(walkFov/f,33,82);cam.updateProjectionMatrix();return}
 if(following==='community'){
  portraitLens=T.MathUtils.clamp(portraitLens+(f>1?1:-1),0,2)
  return
 }
 if(following||tour||transition)stop()
 zoomGoal=T.MathUtils.clamp((zoomGoal||cam.position.distanceTo(controls.target))/f,Math.max(5,orbitMinimum()),4100)
}
click('plus',()=>zoom(1.35));click('minus',()=>zoom(1/1.35))
window.addEventListener('keydown',e=>{if(guide.active())return;key.add(e.code);if(e.key==='Escape'){$('detail').hidden=$('helpbox').hidden=true;if(dossier.shown())return dossier.close(true);if(following||tour||walk)camera('overview');else if(plan)overlay(false)}})
window.addEventListener('keyup',e=>key.delete(e.code))
window.addEventListener('blur',()=>key.clear())
for(let b of document.querySelectorAll('#walkpad button')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);key.add(b.dataset.key)}
 b.onlostpointercapture=()=>key.delete(b.dataset.key)
}
const canvas=$('view')
let thread=null,detailCanvas=null,waiting=false,online=false,complete=false,shown=false,releaseAt=Infinity
let sideShift=0,rest=null
let pending=null,startup=false,requestedMap=false,lastPose='',lastLight=0,relightUntil=0
// When the user has not moved, keep the composited frame. Leave GPU time
// for compilation and buffer uploads in the new WebGL context.
function drawPreview(dt){
 const pose=[...cam.matrixWorld.elements.map(x=>x.toFixed(6)),cam.fov.toFixed(5),sideShift.toFixed(1),canvas.width,canvas.height,area,plan,alpha].join()
 if(lastLight!==lighting){lastLight=lighting;relightUntil=virtual+1.8}
 if(pose===lastPose&&virtual>relightUntil)return
 lastPose=pose
 site.tick(virtual,dt,lighting)
 renderer.render(site.scene,cam)
}
function sendPlan(worker){
 requestedMap=true
 createImageBitmap(drawing,{imageOrientation:'flipY'}).then(image=>{
  if(worker===thread)worker.postMessage({type:'map',image},[image])
  else image.close()
 }).catch(e=>recover(worker,e.message))
}
function viewState(){
 // 권역을 오가는 2~3초 동안은 조금 작게 그려 움직임을 고르게 하고, 도착하면 바로 되돌린다
 return {width:innerWidth,height:innerHeight,dpr:sharp?restDpr():baseDpr*quality*(transition&&!light?.78:1),full:fullDpr,sharp,position:cam.position.toArray(),rotation:cam.quaternion.toArray(),target:controls.target.toArray(),
  fov:cam.fov,near:cam.near,shift:sideShift,area,time:virtual,outingStart,light:lighting,plan,alpha,live:virtual<latest,moving:!!transition}
}
function beginDetail(){
 const worker=thread=earlyWorker||new Worker('./detail-thread.js?v=268',{type:'module'})
 earlyWorker=null
 const c=detailCanvas=document.createElement('canvas')
 c.id='detailView';c.setAttribute('aria-hidden','true');(picture||canvas).after(c)
 const surface=c.transferControlToOffscreen()
 worker.onerror=e=>{e.preventDefault();recover(worker,e.message)}
 worker.onmessage=({data})=>{
  if(worker!==thread)return
  if(data.type==='failure')return recover(worker,data.reason)
  if(data.type==='built'){
   online=true;window.buildStages=data.stages;performance.mark('city:built')
  }else if(data.type==='draw'){
   waiting=false
   window.stats=data.stats;window.reflectionStats=data.reflections
   if(!complete){
    complete=true;performance.mark('city:detail')
    document.body.classList.add('detailed')
    c.classList.add('visible')
    releaseAt=performance.now()+530
    if(pending){const f=pending;pending=null;f()}
   }
  }
 }
 worker.postMessage({type:'start',canvas:surface,small:light,debug:query.has('debug'),initial:viewState()},[surface])
}
async function recover(worker,reason){
 if(worker!==thread)return
 console.warn('Using main thread renderer',reason)
 thread?.terminate();thread=null;detailCanvas?.remove()
 online=false;waiting=false;complete=false;shown=false;releaseAt=Infinity;resize()
 try{await mainRenderer()}catch(err){failed(err)}
}
function failed(error){
 console.error(error);site=null;switchMode('aerial');document.body.classList.add('ready');notify('3D 로드 실패  ·  조감도 모드로 전환했습니다.',7000)
}
let drawing,planJob,streams=[]
// Rasterize the plan only on first use. Attach it to whichever scene is
// active when decoding finishes, even if the user switched views meanwhile.
function requestPlan(){
 if(drawing||planJob)return
 const img=new Image();img.src='assets/plan.svg?v=2'
 planJob=img.decode().then(()=>{
  const sheet=document.createElement('canvas');sheet.width=2280;sheet.height=3000
  sheet.getContext('2d').drawImage(img,0,0,2280,3000)
  drawing=sheet
  if(site){addPlan(site,drawing);overlay(plan,false);lastPose=''}
 }).catch(()=>{planJob=null;overlay(false,false);notify('계획도를 다시 열어 주세요.')})
}
async function mainRenderer(){
 const {createSite}=await (fullScene||import('./scene.js?v=266'))
 const built=await createSite(renderer,light,area,area==='home'&&['community','walker','portrait','rider'].includes(query.get('view')))
 performance.mark('city:built')
 if(drawing)addPlan(built,drawing)
 await warmScene(renderer,built,cam,area,controls.target)
 performance.mark('city:warm')
 rest=warmRest(renderer,built)
 site=built;walls=exterior(site.city);streams=streamLinks(site.d);window.reflectionStats=built.district.stats;pins()
 if(!startup&&area==='food'&&query.get('view')==='freight'){
  following=true;active(cams,'freight');controls.enabled=false
  const [eye,target]=trackingView()
  cam.position.fromArray(eye);controls.target.fromArray(target);cam.lookAt(controls.target)
 }
 startup=false;complete=true;document.body.classList.add('detailed')
 if(plan)overlay(true,false)
 if(pending){const f=pending;pending=null;f()}
}

canvas.addEventListener('pointerdown',e=>{
 guide.pause()
 if(orbit||following||tour||transition)stop();pending=null;if(!walk)active(cams,null);zoomGoal=0
 drag=[e.clientX,e.clientY,angle,pitch,e.pointerId]
 if(walk)canvas.setPointerCapture(e.pointerId)
},true)
canvas.onpointermove=e=>{if(walk&&drag&&drag[4]===e.pointerId){angle=drag[2]-(e.clientX-drag[0])*.005;pitch=T.MathUtils.clamp(drag[3]+(e.clientY-drag[1])*.005,-1.14,1.27)}}
canvas.onpointerup=e=>{
 if(!guide.active()&&!walk&&drag&&e.button===0&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<4){
  const ray=new T.Raycaster();ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam)
  const hit=ray.intersectObjects([site.main,site.plant,site.planMesh,site.district.clickables].filter(Boolean),true).find(o=>o.object!==site.planMesh||plan)
  if(hit){let {x,z}=hit.point
   if(plan){
    const found=site.zones.children.find(m=>m.isMesh&&ray.intersectObject(m,false).length)
    if(found)moveTo(found.userData.zone)
    else notify('권역 안쪽을 누르거나 왼쪽 위에서 선택해 주세요.')
   }else if(hit.object.userData.building){
    const b=hit.object.userData.building
    if(b.kind==='community'&&b.plot===99&&area==='home')return camera('community')
    if(area!==b.zone)return moveTo(b.zone)
    const t=b.a*Math.PI/180,dist=Math.max(b.w*.68,b.h*.96,35)+b.l*.5,y=b.kind==='club'?4:0
    stop();go([b.x-Math.sin(t+.27)*dist,y+b.h*.57+9,b.z+Math.cos(t+.27)*dist],[b.x,y+b.h*.4,b.z])
   }else if(area!=='ai')moveTo('ai')
   else if(x>55&&z>45){stop();go([155,38,144],[103,9,77]);notify('남측 냉각 설비  ·  추정 모델')}
   else focus(x<-66?1:x<55?0:2)}
 }drag=null
}
canvas.addEventListener('wheel',e=>{guide.pause();if(orbit||following||tour||transition)stop();pending=null;if(!walk)active(cams,null);zoomGoal=0;if(walk)zoom(Math.exp(-e.deltaY*.001))},{capture:true})
function resize(){
 map.resize()
 if(!renderer)return
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();baseDpr=Math.min(devicePixelRatio,light?1.22:1.75,Math.sqrt(3500000/(innerWidth*innerHeight)))
 // 멈춰 있을 때의 선명도: 모니터가 낼 수 있는 만큼(두 배까지, 1,200만 점까지)
 fullDpr=light?baseDpr:Math.max(baseDpr,Math.min(devicePixelRatio,2,Math.sqrt(12000000/(innerWidth*innerHeight))))
 // 정밀 화면은 별도 작업 공간이 그린다. 가려진 첫 화면까지 다시 만들면 그때마다 0.1~0.2초 멈춘다.
 if(!shown)renderer.setDrawingBufferSize(innerWidth,innerHeight,baseDpr*quality)
}
addEventListener('resize',resize)
function walkFrame(dt){
 let forward=Number(key.has('ArrowUp')||key.has('KeyW'))-Number(key.has('ArrowDown')||key.has('KeyS')),side=Number(key.has('ArrowRight')||key.has('KeyD'))-Number(key.has('ArrowLeft')||key.has('KeyA'))
 let x=cam.position.x+dt*5*(Math.sin(angle)*forward+Math.cos(angle)*side),z=cam.position.z+dt*5*(-Math.cos(angle)*forward+Math.sin(angle)*side)
 const step=new V(x,cam.position.y,z)
 walls.slide(cam.position,step)
 x=step.x;z=step.z
 if(x>-695&&x<1330&&z>-824&&z<1510&&!site.city.water.some(([y,pts])=>within(x,z,pts))&&!streams.some(pts=>within(x,z,pts))&&!site.d.water.some(i=>site.d.parcels[i]&&within(x,z,site.d.parcels[i])))cam.position.set(x,1.72+site.height(x,z),z)
 controls.target.copy(cam.position).add(new V(Math.sin(angle),Math.tan(pitch),-Math.cos(angle)).multiplyScalar(20))
 cam.lookAt(controls.target)
}
function update(t,dt){
 const manual=!(transition||walk||tour||orbit||following)
 if(following==='community')lensMix=T.MathUtils.lerp(lensMix,portraitLens,1-Math.exp(-dt*8))
 if(transition){
  const {p,q,next,aim,ms,finish}=transition
  if(following){
   const [eye,target]=trackingView()
   next.fromArray(eye);aim.fromArray(target)
  }
  // 그림이 늦어지는 동안에는 카메라도 기다린다. 그러지 않으면 멈췄다가 훌쩍 건너뛴 것처럼 보인다
  if(startup&&complete&&waiting&&t-sentAt>90&&transition.held<1500){transition.start+=dt*1000;transition.held+=dt*1000}
  let u=T.MathUtils.clamp((t-transition.start)/ms,0,1)
  if(startup&&!complete&&next.y<500&&u>.24){
   transition.coarse=true
   const slow=.24+.36*(1-Math.exp(-2.78*((t-transition.start)/ms-.24)))
   u=slow
  }else if(transition.coarse&&u-transition.last>.024){
   u=transition.last+Math.min(.024,dt*1000/ms)
   transition.start=t-ms*u
   transition.coarse=false
  }
  transition.last=u
  const v=u*u*u*(10-15*u+6*u*u)
  if(transition.path)transition.path(v,cam.position,controls.target)
  else{walls.fly(cam.position,p,next,v,transition.route);controls.target.lerpVectors(q,aim,v)}
  cam.lookAt(controls.target)
  if(u>=1){transition=null;controls.enabled=true;finish?.()}
 }else if(following){
  const [eye,target]=trackingView()
  cam.position.fromArray(eye);controls.target.fromArray(target);cam.lookAt(controls.target)
 }else if(walk)walkFrame(dt)
 else if(orbit){
  // 일시 정지하면 그 자리에 멈춘다. 처음 1초는 천천히 움직이기 시작한다.
  if(!guide.running())orbit.start+=dt
  const t=virtual-orbit.start,a=orbit.rate*(t-1+Math.exp(-t)),d=orbit.p.clone().sub(orbit.q)
  cam.position.copy(orbit.q).add(d.applyAxisAngle(new V(0,1,0),a));controls.target.copy(orbit.q);cam.lookAt(controls.target)
 }
 else if(tour){
  if(area!=='ai'){
   const [p,q]=pos('overview'),a0=Math.atan2(p[0]-q[0],p[2]-q[2]),u=(virtual-tourStart)*(area==='all'?.023:.081)
   const r=Math.hypot(p[0]-q[0],p[2]-q[2])*(1+.077*Math.sin(2*u))
   const alt=area==='all'?p[1]:Math.max(p[1],area==='golf'?116:120)
   cam.position.set(q[0]+r*Math.sin(a0+u),p[1]+(alt-p[1])*T.MathUtils.smoothstep(u,0,.61)+12*Math.sin(2*u),q[2]+r*Math.cos(a0+u))
   controls.target.set(...q);cam.lookAt(controls.target)
  }else{
  const a=(virtual-tourStart)*.083+.599,dist=263+26*Math.sin((a-.599)*2)
  cam.position.set(24+dist*Math.sin(a),91+33*Math.sin(a*2-1.198),dist*Math.cos(a));controls.target.set(24,10,0);cam.lookAt(controls.target)}
 }else{
  if(zoomGoal){let diff=cam.position.clone().sub(controls.target),l=T.MathUtils.lerp(diff.length(),zoomGoal,1-Math.exp(-dt*13));cam.position.copy(controls.target).add(diff.setLength(l));if(Math.abs(l-zoomGoal)<.05)zoomGoal=0}
  controls.minDistance=orbitMinimum()
  controls.maxPolarAngle=cam.position.y<28?Math.PI*.73:Math.PI*.493
  controls.update(dt);cam.position.y=Math.max(site.height(cam.position.x,cam.position.z)+2,cam.position.y,2)
  controls.target.x=T.MathUtils.clamp(controls.target.x,-1320,1700);controls.target.z=T.MathUtils.clamp(controls.target.z,-1500,2000)
 }
 const fov=walk?walkFov:portraitLens===2?(isMobile()?13.5:6.4):portraitLens?(isMobile()?43:16):isMobile()?57:41
 // OrbitControls also applies wheel and pinch motion between animation frames.
 // Always sweep from the last rendered position, including those input events.
 if(manual&&lastEye){
  const intended=cam.position.clone()
  walls.slide(lastEye,cam.position,!zoomGoal)
  if(cam.position.distanceToSquared(intended)>1e-9)zoomGoal=0
 }else if((tour||orbit)&&!transition)walls.orbit(cam.position)
 walls.outside(cam.position)
 cam.lookAt(controls.target)
 if(!lastEye)lastEye=new V()
 lastEye.copy(cam.position)
 cam.near=walls.near(cam.position,cam.aspect,Math.max(fov,cam.fov),cam.position.y-site.height(cam.position.x,cam.position.z))
 // 사업 정보 패널이 열리면 화면 중심을 패널 왼쪽의 빈 자리로 옮긴다.
 const room=guide.active()?guide.inset():dossier.inset();sideShift=Math.abs(room-sideShift)<.4?room:T.MathUtils.lerp(sideShift,room,1-Math.exp(-dt*7))
 cam.fov=T.MathUtils.lerp(cam.fov,fov,1-Math.exp(-dt*6))
 if(sideShift)cam.setViewOffset(innerWidth,innerHeight,sideShift,0,innerWidth,innerHeight)
 else if(cam.view){cam.clearViewOffset()}
 cam.updateProjectionMatrix()
 $('north').style.transform='rotate('+((.41+controls.getAzimuthalAngle())*180/Math.PI)+'deg)'
}
// 선명도를 바꾸면 그림판을 새로 만드느라 0.1~0.2초 멈춘다. 그래서 화면이 멈춘 뒤에 한 번에 바꾼다.
// 투어나 보행처럼 오래 움직이는데 많이 느릴 때만 움직이는 중에도 한 번 낮춘다.
const posePrev=new V(),turnPrev=new T.Quaternion();let fovPrev=0,stillAt=0,moveAt=0,raiseAt=0
function trackMotion(t){
 if(cam.position.distanceTo(posePrev)>.01+Math.abs(cam.position.y)*1e-4||Math.abs(cam.quaternion.dot(turnPrev))<1-1e-7||Math.abs(cam.fov-fovPrev)>.01){if(t-stillAt>500)moveAt=t;stillAt=t}
 posePrev.copy(cam.position);turnPrev.copy(cam.quaternion);fovPrev=cam.fov
}
const restDpr=()=>Math.max(baseDpr*quality,fullDpr*restShare)
// 0.6초 넘게 멈춰 있으면 선명하게 그리고, 움직이면 바로 가볍게 돌아온다. 크기를 바꾸지 않으므로 멈칫하지 않는다.
let tuneAt=0,sentAt=0
function tuneStream(t){
 sharp=virtual>3&&t-stillAt>450&&!light
 const s=window.stats
 if(virtual<=3.5||!s?.fps||s.sharp!==sharp||t<tuneAt)return
 if(sharp){
  // 멈춘 화면은 느려도 선명한 쪽이 낫다. 1초에 3장도 어려울 때만 조금 낮추고, 여유가 생기면 되돌린다
  if(s.fps<3&&restShare>.75){restShare=Math.max(.75,restShare-.13);tuneAt=t+5000}
  else if(s.fps>8&&restShare<1){restShare=Math.min(1,restShare+.13);tuneAt=t+5000}
 }
 else if(s.fps<25&&quality>.74){quality=Math.max(.74,Math.min(quality-.09,quality*Math.sqrt(s.fps/30)));raiseAt=t+20000;tuneAt=t+1500}
 else if(s.fps>48&&quality<1&&t>raiseAt){quality=Math.min(1,quality+.13);tuneAt=t+1500}
}
function tuneQuality(t){
 if(virtual<=3.5)return
 const rest=t-stillAt>450
 if(avg<25&&quality>.74&&(rest||avg<19&&t-moveAt>6000)){
  quality=Math.max(.74,Math.min(quality-.09,quality*Math.sqrt(avg/30)));raiseAt=t+20000;resize();count=0;statT=performance.now()
 }else if(avg>48&&quality<1&&rest&&t>raiseAt){quality=Math.min(1,quality+.13);resize();count=0;statT=performance.now()}
}
function loop(t){
 requestAnimationFrame(loop)
 if(document.hidden){level=t;return}
 let dt=Math.min((t-level)/1000,.14);level=t
 if(mode!=='three'){map.draw(t);count=0;statT=t;return}
 if(!site)return
 virtual+=dt;update(t,dt);guide.tick(dt)
 cam.updateMatrixWorld();trackMotion(t);watchPicture()
 if(startup&&complete)tuneStream(t)
 if(startup){
  if(online&&!waiting){
   if(plan&&drawing&&!requestedMap)sendPlan(thread)
   waiting=true;sentAt=t;thread.postMessage({type:'frame',state:viewState()})
  }
  if(!shown){
   if(t>=releaseAt){shown=true;dropPicture();site.release();renderer.renderLists.dispose()}
   // 완성된 첫 그림에 가려 있는 동안은 간단한 3D 를 그리지 않는다. 자세한 3D 를 준비하는 데 그래픽 장치를 모두 쓴다
   else if(!picture||!previewed||!picture.complete){previewed=true;drawPreview(dt)}
  }
 }else{
 renderer.shadowMap.needsUpdate=virtual<1.5||virtual<latest||count%(area==='food'?3:12)===0
 site.tick(virtual,dt,lighting,cam,area,controls.target,outingStart)
 site.skydome.position.copy(cam.position)
 if(!plan)site.district.capture(cam,virtual,area,places[area].probe,!!transition)
 if(!plan&&!transition&&cam.position.length()<(area==="ai"?624:160))site.reflect(cam,virtual,virtual<latest||virtual<2.5)
 if(plan)site.scene.fog.density=.000096
 else site.waterView(cam,virtual)
 renderer.render(site.scene,cam)
 if(virtual>2)rest?.()
 }
 let taken=[]
 // 전체 보기에서는 8대 권역 이름표를 비켜 놓아 모두 보여 준다
 const wide=area==='all'&&mode==='three',spots=[]
 mark.forEach(([b,v],i)=>{
  if(wide){const p=v.clone().project(cam);spots.push({el:b,x:(1+p.x)*innerWidth/2,y:(1-p.y)*innerHeight/2,show:!(!labels||tour||guide.active()||following||walk||innerWidth>760&&(p.z>1||p.z<0))});return}
  const p=v.clone().project(cam),x=(1+p.x)*innerWidth/2,y=(1-p.y)*innerHeight/2
  b.hidden=(!labels||tour||guide.active()||following||walk||p.z>1||p.z<0||x<58||x>innerWidth-69||y<(isMobile()?165:122)||y>innerHeight-(isMobile()?155:100)||taken.some(([a,c])=>Math.abs(x-a)<(area==='all'?114:141)&&Math.abs(y-c)<(area==='all'?55:73))||area==='ai'&&i===3&&cam.position.y>55||plan&&area!=='all'&&i>0)
  if(!b.hidden){taken.push([x,y]);b.style.left=x+'px';b.style.top=y+'px'}
 })
 // 전체 보기에서 높이 있을 때 권역의 영역을 색으로 보여 주고, 내려가면 서서히 지운다
 const calm=labels&&wide&&!tour&&!walk&&!following&&!guide.active(),veil=calm?T.MathUtils.smoothstep(cam.position.y,260,620):0
 const onScreen=(x,z)=>{V3.set(x,site.height(x,z)+.5,z).project(cam);return V3.z>1||V3.z<-1?null:[(1+V3.x)*innerWidth/2,(1-V3.y)*innerHeight/2]}
 paint(onScreen,plan?0:veil,cam.matrixWorld.elements.map(v=>v.toFixed(2)).join()+cam.fov.toFixed(2)+sideShift.toFixed(1),'',true)
 if(wide)settle(spots)
 if(!document.body.classList.contains('ready')){
  document.body.classList.add('ready');statT=t
  if(want){const id=want;want=null;moveTo(id)}
  // ?guide=1 은 바로 시작, ?guide=loop 는 전시용 반복 재생
  if(query.has('guide'))guide.open(query.get('guide')==='loop')
 }
 count++
 if(t-statT>1600){
  avg=count*1000/(t-statT);count=0;statT=t;if(startup&&complete)avg=window.stats?.fps||avg;else window.stats={fps:+avg.toFixed(1),draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,ratio:renderer.getPixelRatio()}
  if(!(startup&&complete))tuneQuality(t)
 }
}
requestAnimationFrame(loop)
try{
 renderer=new T.WebGLRenderer({canvas,antialias:!light,powerPreference:'high-performance'})
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false
 cam=new T.PerspectiveCamera(isMobile()?57:41,1,.35,12000)
 controls=new OrbitControls(cam,canvas);controls.enableDamping=true;controls.dampingFactor=.095;controls.minDistance=4;controls.maxDistance=4300;controls.maxPolarAngle=Math.PI*.493;controls.screenSpacePanning=false;controls.zoomSpeed=.82;controls.rotateSpeed=.58
 const entry=new URLSearchParams(location.search).get('view')
 if(Object.hasOwn(facadeViews,entry))active(cams,null)
 heading();note()
 dossier.render(area)
 if(!entry&&query.get('labels')!=='off')dossier.visit(area)
 const inspection={
  bunker:{zone:'golf',view:[[321,13.4,-364],[327,9.2,-346]]},
  park:{zone:'bio',view:[[334,2.19,410.4],[352,1,422]]},
  grove:{zone:'bio',view:[[313,36,465],[346,1,399]]},
  forest:{zone:'all',view:[[1128,438,1200],[406,58,-295]]},
  parking:{zone:'ai',view:[[-95,2.12,64],[-102,.95,58]]},
  dock:{zone:'food',view:[[1106,2.46,383],[1115,1.85,375]]}
 }
 if(area==='home'&&['community','portrait','rider','walker'].includes(entry)){
  focusWalker=entry==='walker'
  portraitLens=lensMix=entry==='community'?0:entry==='portrait'?1:2
  following='community';controls.enabled=false
  inspection[entry]={zone:'home',view:trackingView()}
 }
 if(entry==='water'&&places[area].water)inspection.water={zone:area,view:places[area].water}
 const closeEntry=entry==='facade'&&area!=='all'
 if(closeEntry){active(cams,'facade');controls.maxPolarAngle=Math.PI*.73}
 const closeFlight=entry==='low'
 const streetEntry=area!=='all'&&entry==='walk'
 if(closeFlight)active(cams,'low')
 if(sky.includes(query.get('light'))){
  lighting=sky.indexOf(query.get('light'));latest=4;active(sky,sky[lighting])
 }
 if(query.get('labels')==='off')$('labels').click()
 const special=Object.hasOwn(inspection,entry)&&inspection[entry].zone===area
 if(special&&isMobile()&&['parking','dock'].includes(entry)){
  const [eye,aim]=inspection[entry].view
  inspection[entry].view[0]=eye.map((n,i)=>aim[i]+(n-aim[i])*(entry==='parking'?1.21:1.48))
 }
 if(special)active(cams,portraitLens?'community':['community','water'].includes(entry)?entry:null)
 const [p,q]=special?inspection[entry].view:streetEntry?pos('walk'):closeFlight?pos('low'):closeEntry?pos('facade'):Object.hasOwn(facadeViews,entry)?facadeViews[entry]:pos('overview')
 cam.position.set(...p);controls.target.set(...q)
 if(following==='community'){cam.lookAt(controls.target)}else if(streetEntry){
  active(cams,'walk');beginWalk(p,q)
  cam.fov=walkFov;cam.lookAt(controls.target)
 }else controls.update()
 resize()
 performance.mark('city:start')

 startup=canStream
 let begun=false
 if(canStream){
  // Fetch the worker modules while the first frame buffers are assembled.
  try{
   earlyWorker=window.detailWorker||new Worker('./detail-thread.js?v=268',{type:'module'})
   earlyWorker.onerror=()=>{earlyWorker?.terminate();earlyWorker=null}
  }catch{}
  // 완성된 첫 그림이 화면을 채우고 있으면 간단한 3D 를 기다리지 않고 자세한 3D 를 바로 준비한다
  if(picture)try{beginDetail();begun=true}catch(e){console.warn(e);thread?.terminate();thread=null;detailCanvas?.remove()}
 }
 const lite=await bootstrap
 if(begun&&!thread){}   // 그사이 문제가 생겨 이미 다른 방식으로 넘어갔다
 else if(lite){
  site=lite;walls=exterior(site.city);streams=streamLinks(site.d);if(drawing)addPlan(site,drawing);pins();window.reflectionStats=site.district.stats
  // Submit the first frame before requesting the second WebGL context.
  if(!begun)requestAnimationFrame(async()=>{try{beginDetail()}catch(e){await recover(thread,e.message)}})
 }else{
  const spare=thread||earlyWorker;thread=earlyWorker=null;spare?.terminate();detailCanvas?.remove()
  await mainRenderer()
 }
}catch(error){failed(error)}
