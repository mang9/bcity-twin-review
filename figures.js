import * as T from './vendor/three.module.min.js'

// 가까운 거리의 사람. 인물 모형과 걸음은 Microsoft Rocketbox(MIT)에서 구운 것이다: assets/figures/LICENSE.txt
// 뼈대의 움직임을 그림 한 장에 담아 두고, 자리와 자세는 모두 정점 셰이더가 계산한다.
export const PATH=`
 uniform float walkTime,swap;uniform vec3 eye;
 // 정해진 길을 오가는 사람의 자리와 바라보는 방향
 float route(vec4 lane,vec4 gait,out vec2 at){
  vec2 way=lane.zw-lane.xy;float L=max(length(way),.001),speed=gait.z;
  if(speed<.01){at=lane.xy;return gait.y;}
  float s=mod(gait.y*2.*L+speed*walkTime,2.*L),back=step(L,s),along=mix(s,2.*L-s,back);
  at=lane.xy+way*along/L;
  // 끝에서 반 바퀴 돌아선다
  float turn=smoothstep(L-.4,L+.4,s)+smoothstep(2.*L-.4,2.*L+.4,s)+smoothstep(-.4,.4,s)-1.;
  return atan(way.x,way.y)+turn*3.14159265;
 }`
const HEAD=PATH+`
 attribute vec4 bone,weight,lane,gait;uniform sampler2D poses;uniform vec2 sheet;uniform float base,stride;
 vec4 cellAt(float k,float row){return texture2D(poses,vec2((k+.5)/sheet.x,(base+row+.5)/sheet.y));}
 mat4 limb(float k,float row){vec4 a=cellAt(k*3.,row),b=cellAt(k*3.+1.,row),c=cellAt(k*3.+2.,row);return mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.);}
 float poseRow(){
  if(gait.z>.01)return fract(gait.y*37.+walkTime*gait.z/(stride*gait.w))*24.;
  float m=abs(mod(walkTime*5.+gait.y*41.,78.)-39.);
  return (fract(gait.y*7.13)<.55?65.:25.)+m;
 }
 mat4 posed(){float r=poseRow();return limb(bone.x,r)*weight.x+limb(bone.y,r)*weight.y+limb(bone.z,r)*weight.z+limb(bone.w,r)*weight.w;}
 vec3 facing(vec3 p,float h){float c=cos(h),q=sin(h);return vec3(p.x*c+p.z*q,p.y,-p.x*q+p.z*c);}
 vec3 stand(vec3 p,mat4 m,vec2 at,float h){
  float d=distance(eye,vec3(at.x,gait.x+1.2,at.y));
  if(d<1.1||d>=swap)return vec3(0.,-50.,0.);
  return facing((m*vec4(p*2.,1.)).xyz*gait.w,h)+vec3(at.x,gait.x,at.y);
 }`
const START='vec2 at;float h=route(lane,gait,at);mat4 pose=posed();'

// 검은 옷은 사람마다 남색·회색·갈색으로 조금씩 풀고, 붉은 기가 강한 살빛은 눌러 준다
const DYE=`#include <map_fragment>
 vec3 own=diffuseColor.rgb;float grey=dot(own,vec3(.3,.59,.11));own=mix(vec3(grey),own,.80)*1.34;
 float fabric=step(vMapUv.x,.625)*step(.375,vMapUv.y),dark=1.-smoothstep(.01,.10,grey);
 vec3 hue=dye.y<.4?vec3(.034,.050,.092):dye.y<.75?vec3(.072,.074,.078):vec3(.080,.066,.050);
 own+=fabric*dark*hue*(.22+.95*dye.z)*(.45+min(grey*28.,1.1));
 own*=mix(1.,.86+.22*dye.x,fabric);
 diffuseColor.rgb=own+.004;`
const quat=(a,i,s=1)=>new T.Quaternion(a[i]*s,a[i+1]*s,a[i+2]*s,a[i+3]*s).normalize()
async function read(){
 const raw=await fetch('assets/figures/figures.bin.gz?v=5');if(!raw.ok)throw Error('figures')
 const data=await new Response(raw.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 const n=new DataView(data).getUint32(0,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(data,4,n)))
 return {head,take:(Type,[at,size])=>new Type(data,4+n+at,size)}
}
// 성별 공용 동작에 각자의 뼈 길이를 입혀 [사람 × 105행] 그림을 만든다
function poseSheet(head,take){
 const nb=head.parent.length,rows=105,w=nb*3,out=new Uint16Array(w*rows*head.people.length*4),half=T.DataUtils.toHalfFloat
 const m=new T.Matrix4(),bind=new T.Matrix4(),one=new T.Vector3(1,1,1),q=new T.Quaternion(),v=new T.Vector3()
 head.people.forEach((p,a)=>{
  const clip=head.clips[p.g],pel=take(Float32Array,clip.pel),rot=take(Int16Array,clip.rot),B=take(Float32Array,p.bind),rest=take(Float32Array,p.rest)
  const inv=head.parent.map((_,k)=>bind.compose(v.fromArray(B,k*7),quat(B,k*7+3),one).clone().invert())
  for(let f=0;f<rows;f++){
   const at=[],turn=[]
   head.parent.forEach((up,k)=>{
    turn[k]=quat(rot,(f*nb+k)*4,1/32767)
    at[k]=up<0?new T.Vector3().fromArray(pel,f*3).setY(pel[f*3+1]+p.lift):v.fromArray(rest,k*3).applyQuaternion(turn[up]).add(at[up]).clone()
    m.compose(at[k],turn[k],one).multiply(inv[k])
    const o=((a*rows+f)*w+k*3)*4,e=m.elements
    for(let r=0;r<3;r++)for(let c=0;c<4;c++)out[o+r*4+c]=half(e[c*4+r])
   })
  }
 })
 const t=new T.DataTexture(out,w,rows*head.people.length,T.RGBAFormat,T.HalfFloatType)
 t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;return t
}
async function skin(name,low){
 const blob=await (await fetch(`assets/figures/${name.toLowerCase()}.webp?v=2`)).blob(),half=low?{resizeWidth:512,resizeHeight:512}:{}
 const t=new T.Texture(await createImageBitmap(blob,{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none',...half}))
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=low?2:4;t.needsUpdate=true;return t
}

// people: [x0,z0,x1,z1,y,위상,속도,크기,인물 번호]
export function figures({scene,renderer,people,shared,low}){
 const NEAR=low?28:62,FINE=low?0:20,stage=new T.Group(),tiers=[];let boot,live=false,wait=0
 const last=new T.Vector3(1e9,0,0)
 async function prepare(){
  if(!self.DecompressionStream)return
  const {head,take}=await read(),poses={value:poseSheet(head,take)},sheet={value:new T.Vector2(head.parent.length*3,105*head.people.length)}
  const maps=await Promise.all(head.people.map(p=>skin(p.name,low)))
  head.people.forEach((p,a)=>{
   const mine={...shared,poses,sheet,base:{value:a*105},stride:{value:Math.abs(head.clips[p.g].span[0][2])}},count=people.filter(q=>q[8]===a).length
   if(!count)return
   const cloth=new T.MeshStandardMaterial({map:maps[a],roughness:.84,alphaTest:.5,alphaToCoverage:!low}),depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
   cloth.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,mine)
    sh.vertexShader=HEAD+'\nvarying vec3 dye;\n'+sh.vertexShader.replace('#include <beginnormal_vertex>',START+'vec3 objectNormal=facing(mat3(pose)*normal,h);').replace('#include <begin_vertex>','vec3 transformed=stand(position,pose,at,h);dye=fract(vec3(3.71,9.13,5.37)*gait.y);')
    sh.fragmentShader='varying vec3 dye;\n'+sh.fragmentShader.replace('#include <map_fragment>',DYE)
   }
   depth.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,mine)
    sh.vertexShader=HEAD+'\n'+sh.vertexShader.replace('#include <begin_vertex>',START+'vec3 transformed=stand(position,pose,at,h);')
   }
   const pair=p.lod.map((l,tier)=>{
    if(low&&!tier)return null
    const g=new T.InstancedBufferGeometry(),put=(k,Type,r,n,norm)=>g.setAttribute(k,new T.BufferAttribute(take(Type,r),n,norm))
    put('position',Int16Array,l.p,4,true);put('normal',Int8Array,l.o,4,true);put('uv',Uint16Array,l.u,2,true);put('bone',Uint8Array,l.b,4,false);put('weight',Uint8Array,l.w,4,true)
    g.setIndex(new T.BufferAttribute(take(Uint16Array,l.i),1))
    for(const k of ['lane','gait'])g.setAttribute(k,new T.InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage))
    g.instanceCount=0;const m=new T.Mesh(g,cloth);m.customDepthMaterial=depth;m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.userData.road=true;stage.add(m);return m
   })
   tiers[a]=pair
  })
  // 그림을 한 장씩 나눠 올려 화면이 멈추지 않게 한다
  for(const t of [poses.value,...maps]){renderer.initTexture?.(t);await new Promise(f=>setTimeout(f,24))}
  try{await renderer.compileAsync(stage,new T.PerspectiveCamera(),scene)}catch(e){console.warn('Figure warmup',e)}
  scene.add(stage);live=true;last.x=1e9
 }
 function sort(t,eye){
  const reach=NEAR+5;for(const pair of tiers)if(pair)for(const m of pair)if(m)m.geometry.instanceCount=0
  for(const q of people){
   const [x,z,u,v,y,ph,sp,size,a]=q
   let px=x,pz=z
   if(sp>.01){const L=Math.max(Math.hypot(u-x,v-z),.001),s=(ph*2*L+sp*t)%(2*L),k=(s>L?2*L-s:s)/L;px=x+(u-x)*k;pz=z+(v-z)*k}
   const d=Math.hypot(eye.x-px,eye.y-y-1.2,eye.z-pz);if(d>reach||!tiers[a])continue
   const m=tiers[a][d<FINE?0:1],g=m.geometry,i=g.instanceCount++
   g.attributes.lane.setXYZW(i,x,z,u,v);g.attributes.gait.setXYZW(i,y,ph,sp,size)
  }
  for(const pair of tiers)if(pair)for(const m of pair)if(m){m.visible=m.geometry.instanceCount>0;if(m.visible)m.geometry.attributes.lane.needsUpdate=m.geometry.attributes.gait.needsUpdate=true}
 }
 const begin=()=>boot||=prepare().catch(e=>console.warn('Figures',e))
 return {begin,tick(t,eye){
  if(eye.y<150)begin()
  if(!live)return false
  shared.swap.value=NEAR
  if(wait--<=0||last.distanceToSquared(eye)>4){wait=9;last.copy(eye);sort(t,eye)}
  return tiers.some(pair=>pair?.some(m=>m?.visible))
 }}
}
