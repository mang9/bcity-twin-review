import * as T from './vendor/three.module.min.js'
import {tint} from './labels.js?v=9'
import {sceneData} from './scene-data.js?v=1'

// High-altitude LOD: measured terrain grid + an exterior triangle stream
// from the same positioned buildings as the PBR scene. Both use metres.
export async function overview(low){
 const load=file=>fetch('assets/districts/'+file).then(r=>{if(!r.ok)throw Error(file);return r})
 const file=load('envelope.bin.gz?v=37').then(r=>new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
 const tex=new T.TextureLoader()
 const terrain=load('terrain14.gz?v=24').then(r=>new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
 const [d,pack,buffer,map,forest,valley]=await Promise.all([sceneData,terrain,file,tex.loadAsync('assets/districts/orthographic16.webp?v=42'),tex.loadAsync('assets/districts/canopy.webp'),tex.loadAsync('assets/districts/surround.webp?v=36')])
 valley.wrapS=valley.wrapT=T.MirroredRepeatWrapping;valley.anisotropy=low?1:4;valley.needsUpdate=true
 const count=new DataView(pack).getUint32(0,true)
 const city=JSON.parse(new TextDecoder().decode(new Uint8Array(pack,count+4)))
 const site={scene:new T.Scene(),d:{...d,blocks:[]},city}
 const a=d.axis,N=a.length,raw=new Float32Array(pack,4,count/4)
 const coord=x=>{let lo=0,hi=N-1;while(lo+1<hi){const k=(lo+hi)>>1;if(a[k]<=x)lo=k;else hi=k}return [lo,(x-a[lo])/(a[lo+1]-a[lo])]}
 site.height=(x,z)=>{
  const [i,u]=coord(x),[j,v]=coord(z),n=j*N+i
  return (raw[n]*(1-u)+raw[n+1]*u)*(1-v)+(raw[n+N]*(1-u)+raw[n+N+1]*u)*v
 }
 map.anisotropy=low?1:4
 forest.wrapS=forest.wrapT=T.RepeatWrapping
 const night={value:0}
 const material=new T.ShaderMaterial({uniforms:{top:{value:map},trees:{value:forest},land:{value:valley},night},toneMapped:false,
  vertexShader:`
   attribute vec2 kind;
   varying vec3 at;
   varying vec2 code;
   varying float depth;
   void main(){
    code=kind;
    at=(modelMatrix*vec4(position,1.)).xyz;
    vec4 mv=viewMatrix*vec4(at,1.);
    depth=-mv.z;
    gl_Position=projectionMatrix*mv;
   }`,
  fragmentShader:`
   uniform sampler2D top,trees,land;
   uniform float night;
   varying vec3 at;
   varying vec2 code;
   varying float depth;
   void main(){
    vec2 uv=(at.xz-vec2(300.,318.))/2688.;
    vec3 roof=texture2D(top,vec2(.5+uv.x,.5-uv.y)).rgb;
    vec3 n=normalize(cross(dFdx(at),dFdy(at)));
    float sun=clamp(dot(n,vec3(.84,.56,.36)),.0,1.);
    // 정밀 장면을 위에서 그대로 구운 그림. 숲에는 나무 결을 한 겹 더 얹는다.
    vec3 valley=texture2D(land,vec2(at.x/6144.+.5,.5-at.z/6144.)).rgb;
    vec2 leafUV=vec2(at.x,-at.z)/502.;
    float leaf=dot(texture2D(trees,leafUV).rgb,vec3(.33))/max(.04,dot(texture2D(trees,leafUV,9.).rgb,vec3(.33)));
    float wood=smoothstep(.0,.07,valley.g-max(valley.r,valley.b))*(1.-smoothstep(.36,.52,valley.g));
    valley*=mix(1.,clamp(leaf,.55,1.6),wood*.55);
    float distanceToEdge=max(abs(uv.x),abs(uv.y));
    vec3 col=mix(roof,valley,smoothstep(.438,.5,distanceToEdge));
    // 위에서 구운 물은 검게 나오므로 비스듬히 볼 때의 하늘빛으로 바꾼다
    float wet=(1.-smoothstep(.045,.085,distance(col,vec3(.145,.205,.265))))*step(code.x,.5)*(1.-smoothstep(2.,4.,at.y));
    col=mix(col,vec3(.335,.475,.590)*(.95+.05*sin(at.x*.05+at.z*.09)),wet);
    if(code.x>.5){
     vec2 panel=vec2((at.x+at.z)*.491,at.y*.286);
     vec2 line=abs(fract(panel+.5)-.5);
     vec2 size=max(vec2(.001),fwidth(panel));
     vec2 grid=1.-smoothstep(vec2(0.),.095+size,line);
     grid*=min(vec2(1.),.25/size);
     float glass=step(code.x,1.5);
     vec3 base=code.x>4.5?vec3(.50,.42,.35):code.x<1.5?vec3(.27,.355,.43):code.x<2.5?vec3(.86,.85,.81):code.x<3.5?vec3(.64,.65,.64):vec3(.40,.42,.43);
     col=base*(.64+code.y*.002)+vec3(.24,.22,.18)*glass*max(grid.x,grid.y);
     col+=glass*(.054+.069*sin(at.y*.055));
    }
    col=col*vec3(1.083,1.08,1.068)+.009;
    // 정밀 장면의 주간 색과 맞춘다.
    col*=mix(vec3(1.),code.x>.5?vec3(.96,.95,.94):vec3(.97),1.-night);
    // 자세한 화면(scene.js)과 같은 짙기로: 어두운 곳을 눌러 주고 안개는 아주 먼 곳에만 둔다
    vec3 ink=clamp(col,0.,1.);ink=mix(ink,ink*ink*(3.-2.*ink),.42)*(code.x>.5?.90:.93);
    ink=mix(vec3(dot(ink,vec3(.3,.59,.11))),ink,1.08);
    col=mix(ink,col,night);
    col=mix(col,vec3(.50,.61,.70),1.-exp(-pow(max(depth,0.)*.000055,2.)));
    col*=mix(vec3(1.),vec3(.17,.24,.4),night);
    gl_FragColor=vec4(col,1.);
   }`})
 const size=buffer.byteLength/8
 const skin=new T.BufferGeometry()
 // Keep the packed 5 cm coordinates on the GPU, including roof faces.
 skin.setAttribute('position',new T.BufferAttribute(new Int16Array(buffer,0,size*3),3))
 skin.setAttribute('kind',new T.BufferAttribute(new Uint8Array(buffer,size*6),2))
 const stride=Math.ceil(N/3)
 const idx=new Uint16Array((stride-1)*(stride-1)*6),positions=new Float32Array(stride*stride*3)
 let ip=0,iv=0
 let w=0
 for(let z=0;z<N;z+=3){
  for(let x=0;x<N;x+=3){
   const k=iv/3
   if(!z)w++
   if(z&&x){idx[ip++]=k-w-1;idx[ip++]=k-1;idx[ip++]=k;idx[ip++]=k-w-1;idx[ip++]=k;idx[ip++]=k-w}
   positions[iv++]=a[x];positions[iv++]=raw[z*N+x];positions[iv++]=a[z]
  }
 }
 const land=new T.BufferGeometry()
 land.setAttribute('position',new T.BufferAttribute(positions,3))
 land.setAttribute('kind',new T.BufferAttribute(new Uint8Array(positions.length/3*2),2));land.setIndex(new T.BufferAttribute(idx,1))
 const ground=new T.Mesh(land,material),building=new T.Mesh(skin,material)
 building.scale.setScalar(.05)
 // Both objects cover the site. Culling either would needlessly scan 228k vertices.
 building.frustumCulled=ground.frustumCulled=false
 skin.boundingSphere=new T.Sphere(new T.Vector3(),50000)
 site.scene.add(ground,building);site.scene.background=new T.Color(0xaec9e5)
 site.zones=new T.Group();site.scene.add(site.zones);site.zones.visible=false
 const paint=new T.MeshBasicMaterial({color:0x10b59d,transparent:true,depthWrite:false,depthTest:false})
 for(const [zone,ids] of Object.entries(d.zones))for(const id of ids){
  if(!d.parcels[id])continue
  const g=new T.ShapeGeometry(new T.Shape(d.parcels[id].map(([x,z])=>new T.Vector2(x,-z))))
  const m=new T.Mesh(g.rotateX(-Math.PI/2),Object.assign(paint.clone(),{color:new T.Color(tint[zone])}));m.userData.zone=zone;m.renderOrder=11;site.zones.add(m)
 }
 site.district={clickables:new T.Group(),stats:{},hit(x,z,margin=0){
  return city.buildings.find(b=>{
   const rad=b.a*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad)
   const u=Math.abs((x-b.x)*c+(z-b.z)*s),v=-(x-b.x)*s+(z-b.z)*c
   if(b.kind==='campus'&&u<b.w*.156-margin&&v>-b.l*.08+margin)return false
   if(b.kind==='convention')return u<27+margin&&Math.abs(v)<35+margin
   return b.kind!=='stadium'&&u<=b.w/2+margin&&Math.abs(v)<=b.l/2+margin
  })
 }}
 const box=new T.BoxGeometry()
 function proxy(x,z,h,w,l,angle=0,b){
  const o=new T.Mesh(box,paint);o.scale.set(w,h,l);o.position.set(x,h/2,z);o.rotation.y=-angle*Math.PI/180
  o.userData.building=b;o.updateMatrixWorld();return o
 }
 site.main=new T.Group();site.plant=new T.Group()
 for(const p of [[-12,0,32,98,71],[-105,-9,22,62,51],[0,81,13,51,24]])site.main.add(proxy(...p))
 for(const p of [[101,-18,28,88,110],[100,76,16,74,48]])site.plant.add(proxy(...p))
 for(const b of city.buildings)site.district.clickables.add(proxy(b.x,b.z,b.h,b.w,b.l,b.a,b))
 site.tick=(t,dt,lighting)=>{night.value+=(Math.min(lighting*.5,1)-night.value)*(1-Math.exp(-4*dt))}
 site.release=()=>{map.dispose();forest.dispose();material.dispose();land.dispose();skin.dispose();site.scene.remove(ground,building)}
 return site
}

export function addPlan(site,image){
 const tex=new T.CanvasTexture(image);
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 const mesh=new T.Mesh(new T.PlaneGeometry(760*2.96,1000*2.96),new T.MeshBasicMaterial({map:tex,transparent:true,opacity:.55,depthWrite:false,side:T.DoubleSide,fog:false,depthTest:false,toneMapped:false}))
 mesh.geometry.rotateX(-Math.PI/2);mesh.rotation.y=-.41;mesh.position.set((87*.91712-70*.39861)*2.96,.34,(87*.39861+70*.91712)*2.96)
 mesh.renderOrder=10;mesh.visible=false;site.scene.add(mesh);site.planMesh=mesh
}
