import * as T from './vendor/three.module.min.js'
import {pivot,powerChair,shade} from './wheelchair.js?v=1'
import {outing,world,communityAngle} from './promenade.js?v=15'

// 커뮤니티 앞 휠체어 이용자와 동행인. 인물은 Microsoft Rocketbox(MIT): assets/figures/LICENSE.txt
// 확대해 보는 시점이 있어 거리의 보행자(figures.js)보다 정밀한 모형을 쓰고 뼈대를 직접 움직인다.
const V=T.Vector3,Q=T.Quaternion,X=new V(1,0,0),Y=new V(0,1,0),Z=new V(0,0,1),clamp=T.MathUtils.clamp
async function read(){
 const raw=await fetch('assets/figures/pair.bin.gz?v=5');if(!raw.ok)throw Error('pair')
 const data=await new Response(raw.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 const n=new DataView(data).getUint32(0,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(data,4,n)))
 return {head,take:(Type,[at,size])=>new Type(data,4+n+at,size)}
}
async function picture(name,color,low){
 const blob=await (await fetch(`assets/figures/pair_${name}.webp?v=7`)).blob()
 const t=new T.Texture(await createImageBitmap(blob,{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none',...(low?{resizeWidth:512,resizeHeight:name.includes('opacity')?undefined:512}:{})}))
 if(color)t.colorSpace=T.SRGBColorSpace;t.anisotropy=low?2:8;t.needsUpdate=true;return t
}
async function person(p,head,take,low){
 const names=['body_color','body_normal','head_color','head_normal','opacity_color']
 const [body,bodyN,skin,skinN,hair]=await Promise.all(names.map(k=>picture(p.name+'_'+k,k.endsWith('color'),low)))
 const make=(o,sat,gain)=>{
  const m=new T.MeshStandardMaterial(o)
  m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>\n float grey=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(vec3(grey),diffuseColor.rgb,${sat})*${gain}+.004;`)}
  m.customProgramCacheKey=()=>'pair'+sat+gain;return m
 }
 const mats=[make({map:body,normalMap:bodyN,roughness:.86},'.86','1.30'),make({map:skin,normalMap:skinN,roughness:.60},'.80','1.30'),make({map:hair,roughness:.7,transparent:true,depthWrite:false,alphaTest:.03},'.8','1.25')]
 const g=new T.BufferGeometry(),put=(k,Type,r,n,norm)=>g.setAttribute(k,new T.BufferAttribute(take(Type,r),n,norm))
 put('position',Float32Array,p.p,3);put('uv',Uint16Array,p.u,2,true);put('skinIndex',Uint8Array,p.b,4);put('skinWeight',Uint8Array,p.w,4,true)
 const packed=take(Int8Array,p.o),normals=new Float32Array(p.n*3);for(let i=0;i<p.n;i++)for(let k=0;k<3;k++)normals[i*3+k]=packed[i*4+k]/127
 g.setAttribute('normal',new T.BufferAttribute(normals,3));g.setIndex(new T.BufferAttribute(take(Uint16Array,p.i),1))
 let at=0;p.groups.forEach((n,i)=>{g.addGroup(at,n,i);at+=n})
 // 뼈는 모두 같은 층에 두고 방향과 자리를 직접 계산한다
 const bones=head.bones.map(()=>new T.Bone()),bindAt=p.bind.map(b=>new V(...b.slice(0,3))),bindTurn=p.bind.map(b=>new Q(...b.slice(3)))
 const inverse=p.bind.map((_,k)=>new T.Matrix4().compose(bindAt[k],bindTurn[k],new V(1,1,1)).invert())
 const mesh=new T.SkinnedMesh(g,mats);mesh.add(...bones);mesh.bind(new T.Skeleton(bones,inverse),new T.Matrix4())
 mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;mesh.layers.enable(2)
 const id=Object.fromEntries(head.bones.map((n,k)=>[n,k]))
 const rest=p.parent.map((up,k)=>up<0?null:bindAt[k].clone().sub(bindAt[up]).applyQuaternion(bindTurn[up].clone().invert()))
 // 얼굴 마디는 동작 자료와 상관없이 머리에 붙은 처음 모양에서 시작한다
 const local=p.parent.map((up,k)=>up<0?null:bindTurn[up].clone().invert().multiply(bindTurn[k])),FACE=22
 const turn=bones.map(()=>new Q()),pos=bones.map(()=>new V()),hip=new V()
 const relax=head.idle[p.g].rot.map(q=>new Q(...q)),stride=head.walk.map(f=>({pel:new V(...f.pel),rot:f.rot.map(q=>new Q(...q))}))
 const place=(from=0)=>{for(let k=from;k<bones.length;k++){const up=p.parent[k];if(up<0)pos[k].copy(hip);else pos[k].copy(rest[k]).applyQuaternion(turn[up]).add(pos[up])}}
 const face=(look,nod,t,seed,talk)=>{
  // 몸통 → 목 → 머리 순으로 나눠 돌아본다
  const spin=(n,y,x)=>turn[id[n]].premultiply(new Q().setFromAxisAngle(X,x)).premultiply(new Q().setFromAxisAngle(Y,y))
  spin('Neck',look*.38,nod*.4);spin('Head',look*.80,nod)
  for(let k=FACE;k<bones.length;k++)turn[k].copy(turn[p.parent[k]]).multiply(local[k])
  const side=new V(1,0,0).applyQuaternion(turn[id.Head].clone().multiply(bindTurn[id.Head].clone().invert())),up=new V(0,1,0).applyQuaternion(turn[id.Head].clone().multiply(bindTurn[id.Head].clone().invert()))
  const jaw=talk*(.055*Math.max(0,Math.sin(t*9.1+seed))*Math.max(0,Math.sin(t*3.7+seed*2)+.4))
  turn[id.MJaw].premultiply(new Q().setFromAxisAngle(side,jaw))
  const dart=clamp(look*.22,-.16,.16)+.05*Math.sin(Math.floor(t*.7+seed)*12.9)
  for(const n of ['LEye','REye'])turn[id[n]].premultiply(new Q().setFromAxisAngle(up,dart))
 }
 const blink=(t,seed)=>{
  const beat=(t+seed*1.7)%(3.4+.9*Math.sin(seed)),shut=Math.max(0,1-Math.abs(beat-.09)/.09)
  const up=new V(0,1,0).applyQuaternion(turn[id.Head].clone().multiply(bindTurn[id.Head].clone().invert()))
  for(const n of ['LEyeBlinkTop','REyeBlinkTop'])pos[id[n]].addScaledVector(up,-.0095*shut)
 }
 const commit=()=>bones.forEach((b,k)=>{b.position.copy(pos[k]);b.quaternion.copy(turn[k])})
 return {mesh,p,id,turn,pos,hip,relax,stride,rest,place,face,blink,commit}
}
// 두 마디 팔을 목표 지점까지 뻗는다
function reach(o,s,target,pole){
 const {id,turn,pos,rest}=o,a=id[s+'UpperArm'],b=id[s+'Forearm'],c=id[s+'Hand'],A=pos[a],l1=rest[b].length(),l2=rest[c].length()
 const line=target.clone().sub(A),d=clamp(line.length(),.05,l1+l2-.002);line.normalize()
 const cos=(l1*l1+d*d-l2*l2)/(2*l1*d),out=pole.clone().addScaledVector(line,-pole.dot(line)).normalize()
 const elbow=A.clone().addScaledVector(line,l1*cos).addScaledVector(out,l1*Math.sqrt(Math.max(0,1-cos*cos)))
 const aim=(k,child,to,from)=>{const now=rest[child].clone().applyQuaternion(turn[k]).normalize();turn[k].premultiply(new Q().setFromUnitVectors(now,to.clone().sub(from).normalize()))}
 aim(a,b,elbow,A);aim(b,c,A.clone().addScaledVector(line,d),elbow)
}
function rider(o){
 const {turn,relax,id,hip,place}=o,spin=(n,q)=>turn[id[n]].premultiply(q),rx=a=>new Q().setFromAxisAngle(X,a),ry=a=>new Q().setFromAxisAngle(Y,a),rz=a=>new Q().setFromAxisAngle(Z,a)
 return (t,look)=>{
  relax.forEach((q,k)=>turn[k].copy(q));const breath=Math.sin(t*1.7)
  hip.set(0,.715,-.015)
  for(const n of ['Pelvis'])spin(n,rx(-.10))
  for(const [n,a] of [['Spine',-.07],['Spine1',-.035],['Spine2',.0+.008*breath],['Neck',.03]])spin(n,rx(a))
  for(const [s,d] of [['L ',1],['R ',-1]]){
   spin(s+'Thigh',ry(d*.07).multiply(rx(-1.50)));spin(s+'Calf',rx(.03))
  }
  for(const s of ['L ','R '])turn[id[s+'Clavicle']].copy(relax[id[s+'Clavicle']]).premultiply(rx(-.05))
  place()
  const steer=.006*Math.sin(t*1.3)
  reach(o,'L ',new V(.250,.905,.235),new V(.55,-.6,-.45));place()
  reach(o,'R ',new V(-.250+steer,.965,.270),new V(-.55,-.6,-.45))
  // 손은 아래팔 방향을 따라 앞을 향하고 손바닥이 아래로 간다
  for(const [s,d,dip] of [['L ',1,.16],['R ',-1,.10]]){turn[id[s+'Hand']].copy(relax[id[s+'Hand']]).premultiply(rx(-Math.PI/2+dip)).premultiply(rz(d*1.32))}
  place();o.face(look,.05+.03*Math.sin(t*1.1),t,0,Math.max(0,Math.sin(t*.31)));place();o.blink(t,0);o.commit()
 }
}
function walker(o){
 const {turn,relax,stride,id,hip,place,pos}=o,K=.74,legs=['L ','R ']
 const pose=f=>{
  const at=((f%1)+1)%1*24,i=Math.min(23,Math.floor(at)),k=at-i,a=stride[i],b=stride[i+1]
  relax.forEach((q,n)=>turn[n].copy(q).slerp(a.rot[n].clone().slerp(b.rot[n],k),K));hip.set(0,T.MathUtils.lerp(a.pel.y,b.pel.y,k),0);place()
 }
 // 디딘 발이 뒤로 밀리는 거리를 재서 걸음과 이동 속도를 맞춘다
 let length=0,sole=0;const foot=()=>legs.map(s=>pos[id[s+'Foot']].clone())
 pose(0);let before=foot()
 for(let i=1;i<=48;i++){pose(i/48);const now=foot(),s=now[0].y<now[1].y?0:1;length+=before[s].z-now[s].z;sole+=now[s].y;before=now}
 const lift=(o.p.bind[id['L Foot']][1]-sole/48)
 return (t,look,metres,size)=>{
  pose(metres/(length*size));hip.y+=lift;o.face(look,.03+.03*Math.sin(t*1.3),t,2.4,Math.max(0,-Math.sin(t*.31)));place();o.blink(t,2.4);o.commit()
 }
}

export async function pair(stage,low){
 const {head,take}=await read(),[he,she]=await Promise.all(head.people.map(p=>person(p,head,take,low)))
 const chair=pivot(stage),beside=pivot(stage),wheels=powerChair(chair),sit=rider(he),stroll=walker(she),SHE=.97
 chair.name='Community · powered wheelchair';beside.name='Community · resident'
 chair.add(he.mesh);he.mesh.scale.setScalar(.97);beside.add(she.mesh);beside.scale.setScalar(SHE)
 shade(chair,0,.136,1.35,1.75);for(const s of [-1,1]){shade(chair,s*.236,.442,.35,.4);shade(chair,s*.236,-.118,.35,.45)}
 shade(beside,0,0,1.09,1.25)
 return function tick(t,camera,sector,start){
  const p=camera.position,close=p.y<=118&&Math.hypot(p.x-701,p.z-740)<122
  chair.visible=beside.visible=close
  if(!close)return false
  const time=t-start,a=outing(time,0),b=outing(time,.97)
  chair.position.fromArray(world(a.u,.125,a.v));chair.rotation.y=a.heading-communityAngle
  beside.position.fromArray(world(b.u,.125,b.v+.065));beside.rotation.y=b.heading-communityAngle
  sit(time,a.gaze);stroll(time,-b.gaze,b.distance,SHE)
  for(const {axle,spin,radius,side,front} of wheels){
   const corner=1.29-side*.236
   axle.rotation.y=front&&a.turn?Math.atan(.56/corner):0
   spin.rotation.x=(a.distance-side*.236*a.angle+(front?a.angle*(Math.hypot(.56,corner)-corner):0))/radius
  }
  return true
 }
}
