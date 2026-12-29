import * as T from './vendor/three.module.min.js'

// Two independent, wall-aligned views for nearby glazing. Nothing that
// samples these targets is on the reflected environment or actor layers.
export function facadeViews({scene,renderer,skydome,low,night}){
 const V=T.Vector3,cam=new T.PerspectiveCamera()
 cam.layers.set(3);cam.layers.enable(2)
 const faces=[],frustum=new T.Frustum(),pv=new T.Matrix4(),d=new V(),centre=new V()
 const uniforms={}
 const slots=[0,1].map(i=>{
  const w=low?(i?448:672):(i?672:1056),h=low?(i?256:384):(i?384:608)
  const rt=new T.WebGLRenderTarget(w,h,{
   type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,
   minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true
  })
  renderer.initRenderTarget(rt)
  const plane=new T.Vector4(),bounds=new T.Vector4(),alpha={value:0}
  uniforms['paneView'+i]={value:rt.texture}
  uniforms['panePlane'+i]={value:plane}
  uniforms['paneRect'+i]={value:bounds}
  uniforms['paneMix'+i]=alpha
  return {rt,plane,bounds,alpha,face:null,last:-20,eye:new V(1e6,0,0),light:-10}
 })
 function face(b,x,z,dir,lo,hi,width,weight=1){
  if(width<3||hi-lo<1.5||b.zone==='ai')return
  const a=b.a*Math.PI/180,r=a+dir,c=Math.cos(a),s=Math.sin(a)
  const normal=new V(-Math.sin(r),0,Math.cos(r)),axis=new V(normal.z,0,-normal.x)
  const mid=new V(b.x+x*c-z*s,(lo+hi)/2,b.z+x*s+z*c)
  const w=width+.38,h=hi-lo+.38
  const origin=mid.clone().addScaledVector(axis,-w/2);origin.y-=h/2
  const end=origin.clone().addScaledVector(axis,w);end.y+=h
  const box=new T.Box3().setFromPoints([origin,end]).expandByScalar(.2)
  faces.push({b,origin,mid,normal,axis,box,w,h,weight,score:0})
 }
 function box(b,x,y,z,w,h,l){
  const lo=y-h/2+(b.kind==='club'?4.1:0),hi=lo+h
  if(b.kind==='stadium')return
  // The two long courtyard walls overlap the frustum even when the
  // entrance fills the centre of the frame. Prefer the low entrance pane.
  const entrance=b.kind==='campus'&&h<6&&w>4&&l<1
  const priority=entrance?16:(b.name||b.kind==='spire'?1.62:1)
  face(b,x,z+l*.5,0,lo,hi,w,priority)
  if(l>1.5)face(b,x,z-l*.5,Math.PI,lo,hi,w)
  for(const s of [-1,1])face(b,x+s*w*.5,z,-s*Math.PI*.5,lo,hi,l)
 }
 // Read the actual glass vertices in the original GLB. Aggregate neighbouring
 // panes by plane, not by mesh name, including the recessed wings.
 function survey(group,b){
  group.updateMatrixWorld(true)
  const inv=new T.Matrix4().makeRotationY(b.a*Math.PI/180)
    .multiply(new T.Matrix4().makeTranslation(-b.x,0,-b.z))
  const planes=new Map(),v=[new V(),new V(),new V()],t=new T.Triangle(...v),n=new V()
  group.traverse(o=>{
   if(!o.isMesh||!/(MAT_GLASS|MICE_GLASS|MICE_PANE|glaz-occupancy)/i.test(o.material.name))return
   const xf=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld)
   const {index,attributes}=o.geometry
   for(let i=0;i<(index?.count??attributes.position.count);i+=3){
    for(let j=0;j<3;j++)v[j].fromBufferAttribute(attributes.position,index?index.getX(i+j):i+j).applyMatrix4(xf)
    t.getNormal(n)
    const k=Math.abs(n.z)>.985?'z':Math.abs(n.x)>.985?'x':null
    if(!k)continue
    const sign=Math.sign(n[k]),u=k==='z'?'x':'z',id=k+sign+':'+Math.round(v[0][k]*2)
    if(!planes.has(id))planes.set(id,{k,u,sign,bounds:new T.Box3(),area:0})
    const p=planes.get(id)
    for(const a of v)p.bounds.expandByPoint(a)
    p.area+=t.getArea()
   }
  })
  for(const {bounds:bb,area,k,u,sign} of planes.values()){
   if(area<9)continue
   const m=bb.getCenter(new V())
   const yaw=k==='z'?(sign>0?0:Math.PI):-sign*Math.PI/2
   face(b,m.x,m.z,yaw,bb.min.y,bb.max.y,bb.max[u]-bb.min[u],1.6)
  }
 }
 const eyePrev=new V();let timePrev=0,speed=0,drawnAt=-1
 function update(view,time,zone,hold){
  // 빠르게 확대하거나 날 때(초속 15 m 이상)는 반사를 초당 8번까지만 새로 그린다
  if(time>timePrev)speed=view.position.distanceTo(eyePrev)/(time-timePrev)
  eyePrev.copy(view.position);timePrev=time
  view.updateMatrixWorld()
  frustum.setFromProjectionMatrix(pv.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse))
  const range=low?131:222,eye=view.position
  let first,second
  for(const f of faces){
   f.score=0
   if(f.b.zone!==zone||hold)continue
   const dist=f.box.distanceToPoint(eye)
   if(dist>range||!frustum.intersectsBox(f.box))continue
   const near=d.subVectors(eye,f.origin).dot(f.normal)
   if(near<.55)continue
   centre.copy(f.mid).project(view)
   const weight=1/(1+.7*centre.x**2+.6*centre.y**2)
   const area=Math.min(f.w,dist*1.65+5)*Math.min(f.h,dist+6)
   f.score=f.weight*area*weight*Math.min(1,near/(dist+.1))/(dist*dist+18)
   f.dist=dist
   if(slots.some(s=>s.face===f))f.score*=1.15
   if(f.score>(first?.score||0)){second=first;first=f}
   else if(f.score>(second?.score||0))second=f
  }
  // On narrow screens a tower behind the entrance can outrank the door.
  // Pick the best eligible second face instead of dropping the slot.
  if(low&&second?.dist>48){
   second=null
   for(const f of faces)if(f!==first&&f.dist<=48&&f.score>(second?.score||0))second=f
  }
  let draw,rank=0
  for(let i=0;i<slots.length;i++){
   const s=slots[i],f=i===0?first:second
   s.alpha.value=0
   if(!f||f.score<.004){s.face=null;continue}
   const fresh=s.face!==f,age=time-s.last,drift=eye.distanceTo(s.eye)/Math.max(2,f.dist)
   if(!fresh)s.alpha.value=(1-T.MathUtils.smoothstep(f.dist,range*.61,range))*(1-T.MathUtils.smoothstep(drift,.026,.18))
   const moving=f.dist<86,diff=Math.abs(s.light-night.value)
   // 유리 반사는 장면을 한 번 더 그린다. 걸을 때 초당 20번, 서 있을 때는 지나는 사람과 차만 바뀌므로 초당 7번이면 충분하다.
   if(!fresh&&age<(low?.067:.049))continue
   if(!fresh&&drift<.0005&&diff<.009&&(!moving||age<(low?.2:.145)))continue
   const score=(fresh?9:Math.min(age,1)*3+Math.min(2,drift*7)+diff)*(i===0?1.35:1)
   if(score>rank){rank=score;draw={s,f}}
  }
  if(!draw||speed>15&&time-drawnAt<.125)return false
  drawnAt=time
  const {s,f}=draw,{origin,normal,axis,w,h}=f
  d.subVectors(eye,origin)
  const near=d.dot(normal),x=d.dot(axis),y=d.y
  cam.position.copy(eye).addScaledVector(normal,-2*near)
  cam.lookAt(centre.copy(cam.position).add(normal));cam.updateMatrixWorld()
  const scale=1+.18/near
  cam.near=near*scale;cam.far=11800
  cam.projectionMatrix.makePerspective((x-w)*scale,x*scale,(h-y)*scale,-y*scale,cam.near,cam.far)
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
  const prev=renderer.getRenderTarget(),dirty=renderer.shadowMap.needsUpdate
  skydome.position.copy(cam.position);renderer.shadowMap.needsUpdate=false
  try{
   renderer.setRenderTarget(s.rt);renderer.render(scene,cam)
   s.face=f;s.eye.copy(eye);s.last=time;s.light=night.value
   s.plane.set(normal.x,normal.z,origin.dot(normal),origin.dot(axis))
   s.bounds.set(1/w,1/h,origin.y,Math.min(.006,1.8/w))
   s.alpha.value=1-T.MathUtils.smoothstep(f.dist,range*.61,range)
  }finally{
   renderer.setRenderTarget(prev);renderer.shadowMap.needsUpdate=dirty;skydome.position.copy(eye)
  }
  return true
 }
 return {box,survey,uniforms,update,slots,faces}
}

export const facadeShader=`
uniform sampler2D paneView0,paneView1;
uniform vec4 panePlane0,panePlane1,paneRect0,paneRect1;
uniform float paneMix0,paneMix1;
vec4 faceSample(sampler2D target,vec4 plane,vec4 rect,float strength,vec3 N,vec3 wp,vec2 bow){
 vec2 tangent=vec2(plane.y,-plane.x);
 vec2 coord=vec2(1.-(dot(tangent,wp.xz)-plane.w)*rect.x,(wp.y-rect.z)*rect.y);
 float side=dot(N.xz,plane.xy);
 float wall=abs(dot(plane.xy,wp.xz)-plane.z);
 vec2 edge=min(coord,1.-coord);
 float a=strength*smoothstep(.974,.998,side)*(1.-smoothstep(.14,.48,wall))*smoothstep(0.,.008,min(edge.x,edge.y));
 vec2 st=clamp(coord+bow*vec2(.43,.93),.001,.999);
 return vec4(texture2D(target,st,-.22).rgb,a);
}
`

