import * as T from './vendor/three.module.min.js'
import {sprig,leafy,PLAIN,DIAMOND} from './foliage.js?v=4'

// Tapered limbs, bent blades and double-sided leaflets. Coordinates for
// garden plants are metres. The street tree prototypes have unit height.
const V=T.Vector3, C=T.Color, tau=Math.PI*2
const radial=(a,r,y)=>new V(Math.cos(a)*r,y,Math.sin(a)*r)
function geometry(seed){
 const xyz=[],rgb=[],indices=[],uvs=[],round=[]
 const r=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 function vertex(p,c,s=1,at=PLAIN){
  xyz.push(p.x,p.y,p.z);uvs.push(...at)
  rgb.push(c.r*s,c.g*s,c.b*s)
 }
 function limb(a,b,s,t,color){
  const dir=b.clone().sub(a).normalize(),u=dir.clone().cross(new V(.54,.2,.83)).normalize()
  const v=dir.clone().cross(u),n=s>.007?8:4,k=xyz.length/3
  for(let j=0;j<n;j++){
   const f=j*tau/n,normal=u.clone().multiplyScalar(Math.cos(f)).addScaledVector(v,Math.sin(f))
   const light=.65+r()*.4
   vertex(a.clone().addScaledVector(normal,s),color,light*.82)
   vertex(b.clone().addScaledVector(normal,t),color,light)
   const i=k+2*j,m=k+2*((j+1)%n)
   indices.push(i,m,i+1,i+1,m,m+1)
  }
 }
 function leaf(p,a,len,w,slope,bend,c,base=.58,twig=false){
  const k=xyz.length/3,mid=p.clone().add(radial(a,len*.46,len*(slope*.46+bend)))
  const cross=radial(a+Math.PI/2,w,(r()-.5)*w*(twig?2.4:1))
  const at=i=>twig?DIAMOND[i]:PLAIN
  if(twig)round.push(k,k+1,k+2,k+3)
  vertex(p,c,twig?.82:base,at(0));vertex(mid.clone().sub(cross),c,.95,at(1))
  vertex(p.clone().add(radial(a,len,len*slope)),c,twig?1.08:1.18,at(2));vertex(mid.add(cross),c,twig?.95:.78,at(3))
  indices.push(k,k+1,k+2,k,k+2,k+3)
 }
 function finish(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere()
  // 잎마다 제각각인 면 방향 대신 나무 전체의 둥근 형태를 따라 빛을 받는다.
  const q=g.attributes.normal,face=new V(),out=new V()
  for(const i of round){
   face.fromBufferAttribute(q,i);out.set(xyz[i*3],(xyz[i*3+1]-.56)*.9,xyz[i*3+2]).normalize();out.y+=.35
   if(face.dot(out)<0)face.negate()
   out.normalize().multiplyScalar(.8).addScaledVector(face,.32).normalize();q.setXYZ(i,out.x,out.y,out.z)
  }
  return g
 }
 return {r,limb,leaf,finish}
}
function tree(type,low){
 const {r,leaf,limb,finish}=geometry(50492+type*591)
 const pine=type===2,slender=type===1,bark=new C(pine?0x695141:slender?0x9b8d74:0x66513c)
 const count=pine?21:15
 const palette=(pine?[0x4a6140,0x566d47,0x6b7f4c]:slender?[0x879f43,0x73953e,0x9da633]:[0x617f30,0x749242,0x547336]).map(x=>new C(x))
 let root=new V(),stem=.021
 for(let i=0;i<count;i++){
  const f=i/count,u=i*2.399+r()*.36
  const joint=radial(.62+i*.13,(slender?.008:.024)*f,.278+f*(pine?.69:.54))
  const thin=(1-f*.95)*.014
  limb(root,joint,stem,thin,bark);root=joint;stem=thin
  const reach=(slender?.164:pine?.244:.314)*(1-f*(pine?.91:.68))*(.79+.36*r())
  const mid=root.clone().add(radial(u,reach*.48,pine?.013:.063))
  const end=root.clone().add(radial(u,reach,pine?.064:.12+r()*.08))
  limb(root,mid,thin*.61,thin*.34,bark);limb(mid,end,thin*.36,.0016,bark)
  for(let j=0;j<(pine?5:7);j++){
   const a=u+(j%2?1:-1)*(.62+r()*.89)
   const base=mid.clone().lerp(end,j/(pine?5:7))
   const spread=(.052+r()*.053)*(slender?.63:pine?1-f*.64:1)
   const tip=base.clone().add(radial(a,spread,pine?.022:r()*.097))
   limb(base,tip,.0026,.00094,bark)
   for(let k=0;k<3;k++){
    const a1=a+2.09*k,bud=tip.clone().add(radial(a1,spread*.56,(r()-.45)*.081))
    if(!low)limb(tip,bud,.00124,.00055,bark)
    const tint=palette[Math.floor(r()*3)].clone().multiplyScalar(.44+.33*r()+.48*f)
    const n=low?5:pine?10:10
    for(let m=0;m<n;m++){
     const l=a1+m*2.4+r(),length=(.036+r()*.032)*(low?1.35:1)*(pine?.95:1)
     const start=bud.clone().add(radial(l,r()*.046,(r()-.5)*(pine?.045:.091)))
     const col=tint.clone().multiplyScalar(.64+r()*.68)
     leaf(start,l,length,length*(pine?.32:.47),r()*(pine?.97:1.62)-(pine?.24:.94),.19,col,.58,true)
    }
   }
  }
 }
 return finish()
}
// A patch covers about one square metre. Seed heads are concentrated at
// the outer edge, with darker undergrowth at the centre.
function groundcover(type,low){
 const {r,leaf,limb,finish}=geometry(493+type*1731)
 const bush=type===1,rush=type===2,heath=type===3
 const pal=(rush?[0x779344,0x909c4c,0x8c8844]:bush?[0x527132,0x678638,0x3b612f]:heath?[0x75945f,0x78905b,0x678246]:[0x728134,0x8c9f4d,0x657d37,0xadc068]).map(x=>new C(x))
 const n=low?9:17
 for(let j=0;j<n;j++){
  const a=j*2.399,root=radial(a,Math.sqrt((j+.4)/n)*.49,0)
  const h=(.36+r()*.34)*(rush?1.55:bush?1.09:heath?.57:.73)
  const green=pal[j%pal.length].clone().multiplyScalar(.65+.5*r())
  if(bush){
   const top=root.clone().add(radial(a,.085,h))
   limb(root,top,.012,.0028,new C(0x625035))
   for(let i=0;i<(low?13:30);i++){
    const s=i*2.4,v=root.clone().lerp(top,.34+r()*.67).add(radial(s,.134*r(),0))
    leaf(v,s,.085+r()*.09,.043,r()-.29,.29,green.clone().multiplyScalar(.44+v.y*1.12))
   }
  }else{
   for(let i=0;i<(low?6:13);i++){
    const s=i*2.4+a+r()*.3
    const w=h*(.27+r()*.48)
    leaf(root,s,w,(heath?.031:.012)+r()*.013,h*(.42+.66*r())/w,.42,green,.21)
   }
   if(j%3===0||heath){
    const end=root.clone().add(radial(a,.15,h*1.31))
    const c=new C(heath?(j%2?0xbaa2c8:0xeee6ce):0xd3be89)
    limb(root,end,.004,.002,green)
    for(let j=0;j<6;j++)leaf(end,j*1.05,heath?.039:.017,heath?.015:.008,heath?.47:3.69,.13,c)
   }
  }
 }
 return finish()
}

export function garden(scene,low,night={value:0}){
 const clock={value:0},mat=new T.MeshLambertMaterial({color:0xc6c3b2,side:T.DoubleSide,vertexColors:true,map:sprig(),alphaTest:.42,alphaToCoverage:!low})
 mat.onBeforeCompile=sh=>{
  leafy(sh,night)
  sh.uniforms.leafTime=clock
  sh.vertexShader='uniform float leafTime;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   float freq=leafTime*1.55+dot(instanceMatrix[3].xz,vec2(.36,.15));
   transformed.xz+=vec2(.006,.004)*position.y*position.y*(sin(freq)+.49*sin(freq*1.73+position.y*9.));
  `)
 }
 const groups=[],orientation=new T.Object3D(),hidden=new T.Matrix4().makeTranslation(0,-13000,0)
 function batch(geo,cap,range,shadow){
  const m=new T.InstancedMesh(geo,mat,cap)
  m.userData.garden=true
  m.count=0;m.frustumCulled=false;m.castShadow=shadow;m.receiveShadow=true
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.setColorAt(0,new C(0xffffff))
  m.layers.enable(3);m.layers.enable(1);scene.add(m)
  const group={m,cap,range,items:[],last:[]}
  groups.push(group);return group
 }
 const trees=[0,1,2].map(i=>batch(tree(i,low),low?4:7,low?38:61,true))
 const shrubs=[0,1,2,3].map(i=>batch(groundcover(i,low),low?34:86,i===2?66:low?32:48,true))
 function item(group,x,y,z,w,h,l,yaw,color,cards){
  orientation.position.set(x,y,z);orientation.rotation.y=yaw;orientation.scale.set(w,h,l);orientation.updateMatrix()
  group.items.push({x,y,z,matrix:orientation.matrix.clone(),color,cards,dist:0,on:false})
 }
 function street(x,y,z,h,yaw,pine,color,cards){
  const type=pine?2:Math.sin(x*13+z*4.7)>.36?1:0
  const w=h*(.94+.22*Math.sin(x*1.5))
  item(trees[type],x,y,z,w,h,w,yaw,color,cards)
 }
 function patch(type,x,y,z,w,h,l,angle,tint){
  item(shrubs[type],x,y,z,w,h,l,angle,tint)
 }
 function cardsVisible(o,yes){
  if(!o.cards)return
  for(const {batch,i} of o.cards){
   const mesh=batch.mesh
   mesh.setMatrixAt(i,yes?batch.items[i][0]:hidden)
   mesh.instanceMatrix.addUpdateRange(i*16,16);mesh.instanceMatrix.needsUpdate=true
  }
 }
 const prev=new T.Vector3(1e5,0,0)
 function tick(position,t){
  clock.value=t
  if(prev.distanceToSquared(position)<.72)return
  prev.copy(position)
  for(const group of groups){
   const {m,cap,range,last,items}=group,list=[]
   if(position.y<34)for(const o of items){
    const dist=(o.x-position.x)**2+(o.z-position.z)**2+(o.y-position.y)**2
    if(dist<range*range*(o.on?1.16:1)){o.dist=dist*(o.on?.78:1);list.push(o)}
   }
   if(list.length>cap){list.sort((a,b)=>a.dist-b.dist);list.length=cap}
   if(list.length===last.length&&list.every(o=>o.on))continue
   for(const o of last)if(!list.includes(o)){o.on=false;cardsVisible(o,true)}
   for(const [i,o] of list.entries()){
    if(!o.on)cardsVisible(o,false)
    m.setMatrixAt(i,o.matrix);m.setColorAt(i,o.color);o.on=true
   }
   m.count=list.length;m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true
   group.last=list
  }
 }
 return {tick,patch,street}
}
