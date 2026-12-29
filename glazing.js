import * as T from './vendor/three.module.min.js'
import {roomAtlas,roomShader} from './rooms.js?v=144'

// Each coplanar set of windows shares a camera. Its frustum is bounded by
// the four corners of the wall, independent of the browser's aspect ratio.
export function curtainWall({scene,renderer,sky,density,night,low,horizon,skydome,inst,steel,paving,load}){
 const rooms={value:roomAtlas(load)}
 const surfaces=[],V=T.Vector3
 const frustum=new T.Frustum(),pv=new T.Matrix4(),eye=new V(),offset=new V()
 const hdr=renderer.extensions.has('EXT_color_buffer_float')
 const reflectCamera=new T.PerspectiveCamera()
 reflectCamera.layers.set(1)
 function wall(name,x,z,endX,endZ,base,top,bays,gap,divisions,type){
  const axis=new V(endX-x,0,endZ-z),width=axis.length(),height=top-base
  axis.normalize()
  const normal=new V(-axis.z,0,axis.x),origin=new V(x,base,z)
  const yaw=Math.atan2(normal.x,normal.z)
  const pitch=(width+gap)/bays,opening=pitch-gap
  const densityPx=low?12:type<2?36:26
  const W=Math.ceil(T.MathUtils.clamp(width*densityPx,128,low?480:1152)/16)*16
  const H=Math.ceil(T.MathUtils.clamp(height*densityPx,96,low?256:640)/16)*16
  const target=new T.WebGLRenderTarget(W,H,{type:hdr?T.HalfFloatType:T.UnsignedByteType,
   minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true,depthBuffer:true})
  renderer.initRenderTarget(target)
  const live={value:0}
  const mat=new T.ShaderMaterial({
   uniforms:{reflected:{value:target.texture},live,n:{value:normal},span:{value:width},
    pitch:{value:pitch},aperture:{value:opening},modules:{value:divisions},kind:{value:type},
    dark:night,dome:{value:sky},paving:{value:paving},roomMap:rooms,intensity:density,horizon},
   vertexShader:`
    varying vec3 wp; varying vec2 tc;
    void main(){
     wp=(modelMatrix*vec4(position,1.)).xyz;
     tc=uv;
     gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`,
   fragmentShader:glass
  })
  const geometry=new T.PlaneGeometry(opening,height)
  const bounds=new T.Box3()
  function trim(u,h,d,w,l,t,col){
   inst(steel,x+axis.x*u+normal.x*d,h,z+axis.z*u+normal.z*d,w,l,t,col,yaw,undefined,false)
  }
  for(let j=0;j<bays;j++){
   const start=pitch*j
   const g=geometry.clone(),uv=g.attributes.uv
   for(let i=0;i<uv.count;i++)uv.setX(i,(start+uv.getX(i)*opening)/width)
   const mesh=new T.Mesh(g,mat)
   mesh.position.copy(origin).addScaledVector(axis,start+opening/2)
   mesh.position.y+=height/2
   mesh.rotation.y=yaw;mesh.name=name+' '+(j+1)
   scene.add(mesh);mesh.updateMatrixWorld()
   bounds.expandByObject(mesh)
   if(type===0||type===3)continue
   const middle=start+opening/2
   for(let k=0;k<=divisions;k++){
    const u=start+k*opening/divisions
    trim(u,(base+top)/2,.024,.083,height,.12,0x273841)
    trim(u,(base+top)/2,.09,.048,height,.028,0x889495)
   }
   const floors=type===1?[6.21,11.01]:[]
   for(const h of floors){
    trim(middle,h,.08,opening,.59,.13,0x43535b)
    for(const d of [-1,1])trim(middle,h+d*.27,.145,opening,.052,.055,0x96a0a1)
   }
   for(const h of type===1?[4.49,9.21,13.33]:[22.86]){
    trim(middle,h,.052,opening,.062,.077,0x48575c)
   }
   for(const h of [base,top]){
    trim(middle,h,.058,opening+.1,.105,.22,0x6f7b81)
   }
  }
  geometry.dispose()
  surfaces.push({type,width,height,bounds,normal,axis,origin,target,live,last:-100,previous:new V(1e5,0,0),light:-1})
 }
 // Apertures measured on the transformed G53A and utility meshes. All
 // dimensions are metres. Only the framing and interiors are interpretations.
 wall('Lobby central',-14.5,28.235,13.64,28.235,1.38,14.41,1,0,14,0)
 wall('Lobby return',-37.63,23.85,-14.5,28.235,1.38,14.41,1,0,11,0)
 wall('Lobby west',-39.099,11,-39.099,23.25,2.2,14.2,1,0,6,1)
 wall('Lobby east',15.099,26.5,15.099,11,2.2,14.2,1,0,8,1)
 wall('Upper south',-46.25,9.108,22.25,9.108,18.2,24,14,.5,3,2)
 wall('Upper west',-54.108,-25.6,-54.108,3.6,20.4,24,6,.8,3,2)
 wall('Upper east',30.108,3.6,30.108,-25.6,20.4,24,6,.8,3,2)
 wall('East hall south',59.55,34.766,142.45,34.766,1.4,33.4,6,1.1,7,3)
 wall('East hall north',142.45,-70.766,59.55,-70.766,1.4,33.4,6,1.1,7,3)
 // Update at most one reflection per frame, reusing previous results when
 // the eye and lighting are stationary. Avoid rendering into a sampled map.
 let primed=false
 return function update(view,time,changing){
  // PCF requires a valid comparison sampler from the first scene pass.
  if(!primed){primed=true;return}
  view.updateMatrixWorld()
  pv.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse)
  frustum.setFromProjectionMatrix(pv)
  let best=null,priority=-1
  for(const s of surfaces){
   const distance=s.bounds.distanceToPoint(view.position)
   const range=low?345:535
   const facing=offset.subVectors(view.position,s.origin).dot(s.normal)
   if(distance>range||facing<.16||!frustum.intersectsBox(s.bounds)){s.live.value=0;continue}
   const moved=s.previous.distanceTo(view.position),age=time-s.last
   const fade=1-T.MathUtils.smoothstep(distance,range*.74,range)
   const drift=moved/Math.max(5,distance)
   s.live.value=fade*(1-T.MathUtils.smoothstep(drift,.15,.56))
   if(age<(low?.065:.024))continue
   const lit=Math.abs(s.light-night.value)
   // Layer 2 is reserved for nearby pedestrians and plaza traffic.
   s.moving=s.type===0&&distance<(low?41:74)
   if(!changing&&lit<.001&&moved<.002&&(!s.moving||age<(low?.137:.077)))continue
   const score=Math.min(age,2)*(.8+Math.min(2,s.width*s.height/Math.max(1,distance*distance)*2))+Math.min(2,drift*3)+Math.min(lit,.5)
   if(score>priority){best=s;priority=score}
  }
  if(!best)return
  const {normal,origin,axis,width,height,target}=best
  offset.subVectors(view.position,origin)
  const near=offset.dot(normal),u=offset.dot(axis),v=offset.y
  eye.copy(view.position).addScaledVector(normal,-2*near)
  const camera=reflectCamera
  if(best.moving)camera.layers.enable(2);else camera.layers.disable(2)
  camera.position.copy(eye);camera.lookAt(offset.copy(eye).add(normal));camera.updateMatrixWorld()
  const f=1+Math.min(.31/near,.12)
  camera.near=near*f;camera.far=12000
  camera.projectionMatrix.makePerspective((u-width)*f,u*f,(height-v)*f,-v*f,camera.near,camera.far)
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  const oldTarget=renderer.getRenderTarget(),needs=renderer.shadowMap.needsUpdate
  renderer.shadowMap.needsUpdate=false
  skydome.position.copy(eye)
  try{
   renderer.setRenderTarget(target)
   renderer.render(scene,camera)
   best.previous.copy(view.position);best.last=time;best.light=night.value
   best.live.value=1-T.MathUtils.smoothstep(best.bounds.distanceToPoint(view.position),low?255:396,low?345:535)
  }finally{
   renderer.setRenderTarget(oldTarget)
   renderer.shadowMap.needsUpdate=needs
   skydome.position.copy(view.position)
  }
 }
}

const glass=roomShader+`
 varying vec3 wp;varying vec2 tc;
 uniform vec3 n,horizon;
 uniform sampler2D reflected,dome,paving;
 uniform float live,dark,span,pitch,aperture,modules,intensity,kind;
 float hash(vec2 p){
  vec3 a=fract(p.xyx*vec3(.1031,.11369,.13787));
  a+=dot(a,a.yzx+19.19);
  return fract((a.x+a.y)*a.z);
 }
 float stripe(float p,float h){
  float aa=max(.002,fwidth(p)*.56);
  return (1.-smoothstep(h-aa,h+aa,abs(p)))*min(1.,1.85*h/aa);
 }
 void main(){
  vec3 ray=normalize(wp-cameraPosition),axis=vec3(n.z,0.,-n.x);
  float front=clamp(-dot(n,ray),.036,1.);
  float u=tc.x*span;
  float bay=floor((u+.002)/pitch);
  float x=(u-bay*pitch)*modules/aperture;
  bool hall=kind>2.5,upper=kind>1.5&&!hall;
  float storey=step(6.15,wp.y)+step(10.97,wp.y);
  float y=wp.y-1.38-storey*4.75,ceilY=storey>1.5?3.25:4.14;
  if(hall){
   storey=floor((wp.y-3.68)/4.);
   y=wp.y-3.68-storey*4.;ceilY=2.69;
   x=(u-bay*pitch+.55)/2.;
  }
  if(upper){
   storey=4.;
   y=wp.y-(n.z>.9?18.2:20.4);
   ceilY=n.z>.9?5.8:3.6;
  }
  float windowID=floor(x)+bay*modules;
  float rnd=hash(vec2(windowID,storey+7.92));
  float room=hash(vec2(floor(windowID/3.)+1.,storey+2.4));
  vec2 pane=vec2(fract(x),clamp(y/ceilY,0.,1.));
  vec2 bow=sin(6.28318*pane)*(.0019+.0041*rnd)+.0045*(rnd-.5);
  vec3 R=reflect(ray,normalize(n+axis*bow.x+vec3(0.,bow.y,0.)));
  vec2 uv=vec2(atan(R.z,R.x)*.15915494+.5,asin(clamp(R.y,-1.,1.))*.31830989+.5);
  vec2 ground=wp.xz+R.xz*min(210.,wp.y/max(.001,-R.y));
  vec3 road=texture2D(paving,ground/512.+.5).rgb*mix(vec3(.88,.92,.99),vec3(.08,.10,.14),dark);
  vec3 sky=mix(horizon*.29,texture2D(dome,uv).rgb*intensity,smoothstep(-.04,.23,R.y));
  vec3 farView=mix(road,sky,smoothstep(-.28,-.04,R.y));
  vec2 st=vec2(1.-tc.x,tc.y)+bow*(hall?vec2(.54,1.1):vec2(.95,1.38));
  vec3 outside=mix(farView,texture2D(reflected,clamp(st,.002,.998),-.21).rgb,live);
  // View-dependent room intersections in wall-local metres. There are no
  // surveyed floor plans, so the rear screen, blinds and lights are illustrative.
  vec2 slope=vec2(dot(ray,axis),ray.y)/front;
  float maxDepth=hall?4.7:7.2;
  float depth=clamp((slope.y>0.?ceilY-y:-y)/(abs(slope.y)<.001?.001:slope.y),0.,maxDepth);
  vec2 inside=vec2(u,y)+slope*depth;
  float daylight=1.-dark*.92,bays3=(x+bay*modules)/3.;
  bool lobby=kind<1.5&&storey<.5;
  float openLights=lobby?1.:step(hall?.3:.40,room);
  vec3 warm=mix(vec3(1.,.80,.58),vec3(.90,.95,1.),hall?.8:room*.7);
  vec3 bounce=mix(vec3(.67,.84,.934),vec3(.91,.91,.84),rnd);
  float pick=hash(vec2(floor(bays3)+4.3,storey+1.7));
  float roomKind=lobby?(pick<.5?6.:7.):hall?(pick<.62?11.:2.):upper?(pick<.5?11.:floor(pick*3.99)):floor(pick*3.99);
  vec3 interior=roomView(vec2(fract(bays3),clamp(y/ceilY,0.,1.)),vec3(dot(ray,axis),ray.y,front),vec3(6.,ceilY,maxDepth),roomKind,step(.5,fract(pick*7.3)),fwidth(u)/6.);
  interior*=mix(vec3(1.05,1.,.91)*(lobby?.62:.28+.22*openLights),warm*(.012+(lobby?.80:.62)*openLights),dark);
  float shadeDepth=step(.1,depth)*smoothstep(-.032,.032,y+slope.y*.13-ceilY*(.11+.74*rnd));
  float blind=lobby?0.:step(.80,room*.43+rnd*.57)*shadeDepth;
  float lines=mix(.79,.51+.49*smoothstep(.14,.49,fract((y+slope.y*.13)*8.)),1.-smoothstep(.21,.8,fwidth(y)*8.));
  interior=mix(interior,(bounce*.16*daylight+warm*openLights*.26*dark)*lines,.85*blind);
  float near=1.-smoothstep(30.,170.,length(wp-cameraPosition));
  float fresnel=mix(.295,.09,near)+.53*pow(1.-front,3.);
  vec3 tint=mix(vec3(.56,.79,.87),vec3(.82,.91,.94),rnd);
  float perimeter=min(min(pane.x,1.-pane.x)*1.8,min(y,ceilY-y));
  float ao=.59+.41*smoothstep(.0,.16,perimeter);
  float reveal=min(u-bay*pitch,aperture-(u-bay*pitch));
  ao*=.77+.23*smoothstep(.0,.55,reveal);
  float haze=1.-exp(-pow(length(wp-cameraPosition)*.00086,2.));
  vec3 color=outside*tint*(fresnel+.135*rnd)+interior*(.86-.35*fresnel);
  color+=vec3(.006,.014,.019)*daylight;
  gl_FragColor=vec4(mix(color*ao,horizon,haze),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`
