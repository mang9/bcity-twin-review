import * as T from './vendor/three.module.min.js'
import {within,streamLinks} from './flight.js?v=252'

// Water uses the same horizontal rings as navigation, at their surveyed/model
// levels. The reflected camera is shared by all polygons at the selected level.
export function channel({d,city,load,renderer,scene,skydome,clock,night,low}){
 const V=T.Vector3,water=new T.MeshStandardMaterial({color:0xffffff,roughness:.23,side:T.DoubleSide})
 const wind=load('districts/wind15.webp'),banks=load('districts/banks15.png?v=13')
 for(const t of [wind,banks]){t.colorSpace=T.NoColorSpace;t.anisotropy=2}
 banks.wrapS=banks.wrapT=T.ClampToEdgeWrapping
 const view=new T.PerspectiveCamera(),transform=new T.Matrix4(),level={value:-80}
 const map={value:null},visibility={value:0},sun={value:new V()}
 water.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,{waveClock:clock,slopes:{value:wind},shore:{value:banks},sunDir:sun,
   waterMirror:map,waterView:{value:transform},surfaceY:level,mirrorWeight:visibility,evening:night})
  sh.vertexShader='attribute float stream;varying float vStream;varying vec3 waterPt;\n'+sh.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\nwaterPt=(modelMatrix*vec4(position,1.)).xyz;vStream=stream;')
  sh.fragmentShader=`
   varying vec3 waterPt;varying float vStream;
   uniform sampler2D slopes,shore,waterMirror;
   uniform mat4 waterView;
   uniform vec3 sunDir;
   uniform float surfaceY,mirrorWeight,waveClock,evening;
  `+sh.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 p=waterPt.xz;
   vec2 bankUV=(p+vec2(544.,1056.))/vec2(2048.,2688.);
   float bank=texture2D(shore,vec2(bankUV.x,1.-bankUV.y),-.4).r;
   float metres=24.*bank*bank;
   float pond=step(2.,waterPt.y)*(1.-vStream);
   float shoal=1.-smoothstep(.6,mix(8.,5.,pond),metres);
   float occlusion=mix(.46,1.,smoothstep(.15,3.8,metres));
   float t=waveClock;
   vec2 flow=vec2(.27,-.18)*t*(1.-pond);
   vec2 broad=texture2D(slopes,(p+flow)/392.+.2).rg-.5;
   mat2 windDir=mat2(.84,.542,-.542,.84);
   mat2 chopDir=mat2(.68,-.733,.733,.68);
   vec2 uv=windDir*(p+flow);
   vec2 x1=texture2D(slopes,(uv+vec2(-.11,.54)*t)/13.+broad*.042).rg-.5;
   vec2 x2=texture2D(slopes,(chopDir*uv-vec2(.08,.29)*t)/6.1).rg-.5;
   vec2 x3=texture2D(slopes,(uv+vec2(.07,.118)*t)/1.91).rg-.5;
   vec2 swell=texture2D(slopes,(uv+vec2(.16,.61)*t)/51.).gr-.5;
   vec2 slope=transpose(windDir)*(.21*x1+.143*transpose(chopDir)*x2+.078*x3+.081*swell);
   slope*=mix(1.,.69,pond)*(.73+.27*occlusion)*clamp(1.+broad.y,.65,1.45);
   vec3 eye=normalize(cameraPosition-waterPt);
   vec3 waveNormal=normalize(vec3(slope.x,1.,slope.y));
   float depthFade=smoothstep(24.,510.,length(vViewPosition));
   vec3 body=mix(vec3(.018,.057,.065),vec3(.027,.068,.052),pond);
   body=mix(body,vec3(.076,.112,.076),.66*shoal);
   diffuseColor.rgb=body*occlusion*(.87+.46*broad.y+.22*broad.x+.09*swell.y);
  `).replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   normal=normalize(mat3(viewMatrix)*waveNormal);
  `).replace('#include <opaque_fragment>',`
   vec4 st=waterView*vec4(waterPt,1.);
   vec2 m=st.xy/max(.01,st.w)*.5+.5;
   float good=mirrorWeight*(1.-step(.055,abs(surfaceY-waterPt.y)))*step(.1,st.w);
   good*=smoothstep(.0,.036,min(min(m.x,1.-m.x),min(m.y,1.-m.y)));
   vec3 reflected=reflect(-eye,waveNormal);
   vec3 dev=reflected-vec3(-eye.x,eye.y,-eye.z);
   vec2 offset=(waterView*vec4(dev,0.)).xy*mix(.123,.027,depthFade);
   vec2 mirrorUV=clamp(m+offset*mix(.32,1.,smoothstep(.0,4.,metres)),.002,.998);
   vec3 cityLight=texture2D(waterMirror,mirrorUV,-.95).rgb;
   float sunset=1.-abs(smoothstep(.0,.92,evening)*2.-1.);
   vec3 sky=mix(vec3(.37,.55,.73),vec3(.27,.31,.43),sunset);
   cityLight*=mix(vec3(1.),vec3(.34,.47,.80),sunset);
   // 석양에 높은 곳에서 물이 흙탕물처럼 보이지 않게 노을빛을 식힌다.
   sky=mix(sky,vec3(.36,.37,.45),.85*sunset*smoothstep(90.,330.,cameraPosition.y));
   sky=mix(sky,vec3(.031,.057,.116),smoothstep(.46,1.,evening));
   // 높은 곳에서는 건물 반사가 얼룩이나 회색 띠로 보여 물길이 끊긴 듯하므로 하늘빛으로 맞춘다.
   vec3 environment=mix(sky,cityLight,good*(1.-.9*smoothstep(90.,330.,cameraPosition.y)));
   float facing=clamp(dot(eye,waveNormal),.0,1.);
   float fresnel=.031+.89*pow(1.-facing,4.4);
   float aerial=smoothstep(140.,830.,cameraPosition.y);
   fresnel=mix(fresnel,.112+.12*pow(1.-facing,2.)+.079*broad.x,aerial);
   float glitter=pow(max(.0,dot(reflected,sunDir)),620.);
   vec3 sunFlash=vec3(1.,.861,.674)*(1.-smoothstep(.44,.86,evening))*glitter;
   vec3 scatter=(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse);
   scatter*=1.+aerial*(.45*broad.y+.37*swell.y);
   outgoingLight=scatter*(1.-fresnel)+environment*(fresnel+.038)*occlusion
                +.32*reflectedLight.directSpecular+sunFlash*.77;
   #include <opaque_fragment>
  `)
 }
 const regions=[...city.water,...[...d.water.map(i=>d.parcels[i]),...streamLinks(d)].map(r=>[.016,r])]
  .map(([y,ring])=>({y,ring,box:new T.Box2().setFromPoints(ring.map(a=>new T.Vector2(...a)))}))
 const ray=new V(),p=new T.Vector2(),at=new V(),position=new V(),up=new V(0,1,0)
 const cameraPlane=new T.Plane(),clip=new T.Vector4(),q=new T.Vector4(),previous=new T.Quaternion()
 let rt,last=-100,light=-1
 function mirror(cam,time,source,travel=false){
  const eye=cam.position
  sun.value.subVectors(source.position,source.target.position).normalize()
  visibility.value=0
  const far=eye.y>380
  if(eye.y>3650||eye.y<.15)return
  cam.updateMatrixWorld()
  // Prefer water near the centre and foreground. Reuse one offscreen pass
  // and fall back to the sky for minor ponds at a different elevation.
  let best=0,y=-1
  for(const cy of [-.32,-.7,0,.36,-.91])for(const cx of [0,-.42,.42,-.8,.8]){
   ray.set(cx,cy,.5).unproject(cam).sub(eye).normalize()
   if(ray.y>=-.008)continue
   for(const lake of regions){
    const dist=(lake.y-eye.y)/ray.y
    if(dist<0||dist>(far?6000:1320))continue
    p.set(eye.x+ray.x*dist,eye.z+ray.z*dist)
    if(!lake.box.containsPoint(p)||!within(p.x,p.y,lake.ring))continue
    const score=1/(1+dist*.003+cx*cx+cy*cy*.37)
    if(score>best){best=score;y=lake.y}
    break
   }
  }
  if(far&&y<0){
   for(const [x,z] of [[590,592],[60,975],[-160,749],[800,352],[-293,1448]]){
    at.set(x,.016,z).project(cam)
    if(Math.abs(at.x)<1&&Math.abs(at.y)<1&&at.z<1){y=.016;break}
   }
  }
  if(y<0)return
  visibility.value=1-T.MathUtils.smoothstep(eye.y,2820,3650)
  const drift=position.distanceTo(eye)
  const moved=drift>.038||previous.angleTo(cam.quaternion)>.004
  const interval=moved||Math.abs(light-night.value)>.014?(low?.11:.055):(low?1.6:.85)
  if(rt&&level.value===y){
   if(far&&time-last<.23&&drift<170)return
   if(far&&!moved&&Math.abs(light-night.value)<.009)return
   // 권역을 오가는 동안에는 물에 비친 모습을 가끔만 새로 그린다. 매번 그리면 장면마다 걸리는 시간이 들쭉날쭉해 끊겨 보인다
   if(travel&&time-last<.4&&drift<600)return
   if(time-last<interval&&drift<4)return
  }
  if(!rt){
   rt=new T.WebGLRenderTarget(low?512:960,low?396:630,{
    type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,
    minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true})
   map.value=rt.texture
  }
  position.copy(eye);previous.copy(cam.quaternion)
  level.value=y;light=night.value;last=time
  view.position.copy(eye);view.position.y=2*y-eye.y
  view.up.copy(up).applyQuaternion(cam.quaternion);view.up.y*=-1
  cam.getWorldDirection(at);at.y*=-1;view.lookAt(at.add(view.position))
  view.updateMatrixWorld();view.projectionMatrix.copy(cam.projectionMatrix)
  transform.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse)
  // Oblique near plane keeps terrain beneath the river out of the reflection.
  cameraPlane.set(up,-y-.024).applyMatrix4(view.matrixWorldInverse)
  clip.set(...cameraPlane.normal,cameraPlane.constant)
  const m=view.projectionMatrix.elements
  q.set((Math.sign(clip.x)+m[8])/m[0],(Math.sign(clip.y)+m[9])/m[5],-1,(1+m[10])/m[14])
  clip.multiplyScalar(2/clip.dot(q))
  m[2]=clip.x;m[6]=clip.y;m[10]=clip.z+1;m[14]=clip.w
  view.projectionMatrixInverse.copy(view.projectionMatrix).invert()
  const prev=renderer.getRenderTarget(),dirty=renderer.shadowMap.needsUpdate
  const old=skydome.position.clone()
  try{
   water.visible=false;renderer.shadowMap.needsUpdate=false;skydome.position.copy(view.position)
   renderer.setRenderTarget(rt);renderer.render(scene,view)
  }finally{
   water.visible=true;renderer.setRenderTarget(prev)
   renderer.shadowMap.needsUpdate=dirty;skydome.position.copy(old)
  }
 }
 return {water,mirror}
}

// A tapered clump of sedges. The same small indexed mesh is instanced on
// the pond margins and in pockets below the river wall.
export function reedClump(){
 const p=[],ids=[],rgb=[]
 for(let j=0;j<64;j++){
  const a=j*2.399963,s=Math.sin(a),c=Math.cos(a),f=Math.sqrt(j/64)
  const x=s*f*.37,z=c*f*.37
  const h=(.88-f*.38)*(.84+.27*Math.cos(j*21))
  const seed=j%8===1,w=seed?.006:.013+.005*Math.sin(j*18)
  const k=p.length/3,col=new T.Color(seed?0xc8b371:j%3===0?0x9caa62:0x7c923e)
  for(let i=0;i<=3;i++){
   const t=i/3,l=f*(seed?.12:.255)*t*t
   const r=w*(1-t*.95+(seed&&i===2?.86:0))
   for(const sign of [-1,1]){
    p.push(x+s*l+sign*c*r,h*t-.09,z+c*l-sign*s*r)
    const g=.35+.68*t
    rgb.push(g*col.r,g*col.g,g*col.b)
   }
   if(i){const m=k+i*2;ids.push(m-2,m-1,m,m,m-1,m+1)}
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(p,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 geometry.setIndex(ids);geometry.computeVertexNormals()
 return {geometry,material:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})}
}
