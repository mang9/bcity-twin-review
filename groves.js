import * as T from './vendor/three.module.min.js'
import {sprig,leafy,PLAIN,DIAMOND} from './foliage.js?v=4'

// One reusable deciduous tree in local metres. Branch forks carry short
// sprays of leaves so the sky is visible between the leaflets at eye level.
// lite: 옥상처럼 가까이 가지 않는 곳의 나무. 잔가지를 빼고 잎 다발을 크게 묶어 삼각형을 3분의 1로 줄인다.
export function sapling(low,night={value:0},lite=false){
 let seed=351918
 const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 const V=T.Vector3,p=[],rgb=[],idx=[],uvs=[],round=[],up=new V(0,1,0),tau=2*Math.PI
 function point(v,color,at=PLAIN){
  if(at!==PLAIN)round.push(p.length/3)
  p.push(v.x,v.y,v.z);uvs.push(...at);rgb.push(color.r,color.g,color.b)
 }
 const bark=new T.Color(0x625342)
 function branch(a,b,r,s){
  const dir=b.clone().sub(a).normalize()
  const right=dir.clone().cross(Math.abs(dir.y)>.95?new V(0,0,1):up).normalize()
  const across=dir.clone().cross(right),m=r>.007?7:4,base=p.length/3
  for(let i=0;i<m;i++){
   const n=right.clone().multiplyScalar(Math.cos(i*tau/m)).addScaledVector(across,Math.sin(i*tau/m))
   const col=bark.clone().multiplyScalar(.7+random()*.42)
   point(a.clone().addScaledVector(n,r),col)
   point(b.clone().addScaledVector(n,s),col)
   const x=base+i*2,y=base+(i+1)%m*2
   idx.push(x,y,x+1,x+1,y,y+1)
  }
 }
 const polar=(r,a,y)=>new V(Math.cos(a)*r,y,Math.sin(a)*r)
 function spray(v){
  const palette=[0x5d7638,0x5a7338,0x6c874c,0x788b45,0x496a38]
  const tint=new T.Color(palette[Math.floor(random()*palette.length)])
  for(let j=0;j<(lite?6:low?11:17);j++){
   const q=random()*tau,h=random()-.45
   const start=v.clone().add(polar(random()*.087,q,h*.165))
   const col=tint.clone().multiplyScalar(Math.max(.42,.62+h*.4+random()*.34+(v.y-.5)*.76))
   const width=(.0185+random()*.013)*(lite?1.75:low?1.25:1),dir=q+random()*1.3
   const leaf=polar(width,dir+Math.PI/2,(random()-.5)*.052)
   const mid=start.clone().add(polar(width*1.07,dir,width*.47))
   const end=start.clone().add(polar(width*2.31,dir,width*(random()*2.7-1.5)))
   const n=p.length/3
   point(start,col,DIAMOND[0]);point(mid.clone().add(leaf),col,DIAMOND[1]);point(end,col,DIAMOND[2]);point(mid.clone().sub(leaf),col,DIAMOND[3])
   idx.push(n,n+1,n+2,n,n+2,n+3)
  }
 }
 let prev=new V()
 for(let i=0;i<13;i++){
  const base=polar(i*.00145,i*.42,.265+i*.049)
  branch(prev,base,(i===0?.022:.016)-i*.001,.015-i*.001)
  prev=base
  const a=2.4*i,f=1-Math.pow(i/13,3)*.81
  const fork=base.clone().add(polar(.105*f,a,.135))
  branch(base,fork,.0072*f,.0038*f)
  for(let j=-1;j<=1;j++){
   const t=a+j*.85,end=fork.clone().add(polar(.105*f,t,.068+random()*.073))
   branch(fork,end,.0037*f,.0013*f)
   for(let k=-1;k<=1;k++){
    const finish=end.clone().add(polar(.064*f,t+k*1.27,random()*.095-.025))
    if(!lite)branch(end,finish,.0013,.0004)
    spray(finish)
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
 geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingSphere()
 const q=geo.attributes.normal,face=new V(),out=new V()
 for(const i of round){
  face.fromBufferAttribute(q,i);out.set(p[i*3],(p[i*3+1]-.62)*.9,p[i*3+2]).normalize();out.y+=.35
  if(face.dot(out)<0)face.negate()
  out.normalize().multiplyScalar(.8).addScaledVector(face,.32).normalize();q.setXYZ(i,out.x,out.y,out.z)
 }
 const mat=new T.MeshLambertMaterial({color:0xc6c3b2,vertexColors:true,side:T.DoubleSide,map:sprig(),alphaTest:.42,alphaToCoverage:!low})
 mat.onBeforeCompile=sh=>leafy(sh,night)
 return {geo,mat}
}
