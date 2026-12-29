import * as T from './vendor/three.module.min.js'
import {beds} from './entrance.js'
import {sprig,leafy,DIAMOND} from './foliage.js?v=4'

// Branches and blades are baked into three batches at start-up.
// Shoot position, leaf tilt and colour share a seed so the grove is stable on reload.
export function prepareBeds(scene,low,night){
 let s=3133
 const rand=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
 const V=T.Vector3,C=T.Color,tau=Math.PI*2,up=new V(0,1,0)
 function batch(){
  const coords=[],colors=[],indices=[],uvs=[]
  return {
   point(v,c,f=1,at){coords.push(v.x,v.y,v.z);if(at)uvs.push(...at);colors.push(c.r*f,c.g*f,c.b*f);return coords.length/3-1},
   tri(a,b,c){indices.push(a,b,c)},
   draw(material,shadow){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(coords,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    if(uvs.length)g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
    g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere()
    const obj=new T.Mesh(g,material);obj.receiveShadow=true;obj.castShadow=shadow;scene.add(obj)
    return obj
   }
  }
 }
 const twigs=batch(),leaves=batch(),grass=batch(),bark=new C(0x655346)
 function limb(a,b,r,t){
  const axis=b.clone().sub(a).normalize(),u=axis.clone().cross(new V(.52,.04,.68)).normalize(),v=axis.clone().cross(u)
  const n=r>.073?10:r>.024?6:4
  let start
  for(let i=0;i<n;i++){
   const angle=tau*i/n,dir=u.clone().multiplyScalar(Math.cos(angle)).addScaledVector(v,Math.sin(angle))
   const value=.45+rand()*.63
   const k=twigs.point(a.clone().addScaledVector(dir,r),bark,value)
   twigs.point(b.clone().addScaledVector(dir,t),bark,value*.85)
   if(!i)start=k
   const j=i===n-1?start:k+2
   twigs.tri(k,j,k+1);twigs.tri(k+1,j,j+1)
  }
 }
 function leaf(o,length,width,azimuth,elevation,c){
  const sin=Math.sin(azimuth),cos=Math.cos(azimuth)
  const dir=new V(cos*Math.cos(elevation),Math.sin(elevation),sin*Math.cos(elevation))
  const u=new V(-sin,(rand()-.5)*1.5,cos).multiplyScalar(width)
  const mid=o.clone().addScaledVector(dir,length*.44)
  const k=leaves.point(o,c,.8,DIAMOND[0])
  leaves.point(mid.clone().add(u),c,.92,DIAMOND[1])
  leaves.point(o.clone().addScaledVector(dir,length),c,1.12,DIAMOND[2])
  leaves.point(mid.sub(u),c,1,DIAMOND[3])
  leaves.tri(k,k+1,k+2);leaves.tri(k,k+2,k+3)
 }
 const palette=[0x638734,0x78943d,0x6b892d,0x698642,0x839c3d,0x587b3d]
 function crown(from,at,size,base){
  const count=low?5:6,k=low?1.38:1.2
  const m=base.clone().multiplyScalar(.63+rand()*.64)
  for(let j=0;j<count;j++){
   const angle=j*2.4+rand()*.44,len=(.24+rand()*.43)*size
   const to=at.clone().add(new V(Math.cos(angle)*len,(rand()-.47)*size*.81,Math.sin(angle)*len))
   if(!low&&j%3===0)limb(from,to,.013,.002)
   for(let l=0;l<(low?5:7);l++){
    const a=angle+1.33*(l%2===0?1:-1)*(rand()*.8+.42)
    const p=from.clone().lerp(to,.48+.6*rand())
    const c=m.clone().multiplyScalar((.5+rand()*.8)*(.77+.5*(p.y-at.y)))
    leaf(p,(.19+.15*rand())*size*k,.088*size*k*(1+rand()*.4),a,rand()*1.73-.95,c)
   }
  }
 }
 for(const [index,[x,z,h]] of beds.entries()){
  const root=new V(x,.98,z),size=h/7.6,col=new C(palette[index])
  const trunk=[root]
  for(let j=1;j<=6;j++){
   const end=new V(x+(rand()-.5)*j*.11,root.y+j*.63*size,z+(rand()-.5)*j*.075)
   limb(trunk[j-1],end,(.172-j*.019)*size,(.153-j*.019)*size)
   trunk.push(end)
  }
  for(let i=0;i<14;i++){
   const f=i/14,theta=i*2.4+rand()*.65
   const p=trunk[3+Math.floor(3.75*f)]
   const radius=(1-f*.76)*size*(1.82+rand()*.75)
   const end=new V(x+radius*Math.cos(theta),.98+size*(3.21+3.51*f+rand()*.7),z+radius*Math.sin(theta))
   const joint=p.clone().lerp(end,.51)
   joint.y-=.18; joint.z+=(rand()-.5)*.36
   limb(p,joint,size*.081*(1-.34*f),size*.042)
   limb(joint,end,size*.046,size*.018)
   for(let j=0;j<5;j++){
    const b=joint.clone().lerp(end,.12+.205*j)
    const a=theta+.95*(j%2?1:-1)+rand()*.97
    const mid=b.clone().add(new V(Math.cos(a)*.59,rand()*.85,Math.sin(a)*.59).multiplyScalar(size))
    limb(b,mid,.031,.013)
    for(let k=0;k<3;k++){
     const t=a+2*k,r=(.27+.33*rand())*size
     const tip=mid.clone().add(new V(Math.cos(t)*r,(.57-rand()*.73)*size,Math.sin(t)*r))
     limb(mid,tip,.014,.004)
     const sun=Math.max(.25,.26+.68*(tip.y-1)/h+Math.hypot(tip.x-x,tip.z-z)*.11)
     crown(mid,tip,size*.91,col.clone().multiplyScalar(sun))
    }
   }
  }
  // Ornamental grasses, varied in both height and habit.
  for(let j=0;j<105;j++){
   const p=root.clone().add(new V((rand()-.5)*4.72,0,(rand()-.5)*2.22))
   const tint=new C([0x6f8537,0x617738,0x99a94c,0xb0ac5a,0x839445][j%5])
   const h=.18+.29*rand()
   for(let k=0;k<(low?8:21);k++){
    const a=k*2.4+rand(),dir=new V(Math.sin(a),0,Math.cos(a)),side=new V(-dir.z,0,dir.x)
    const base=p.clone().addScaledVector(dir,rand()*.097)
    const bend=(.065+rand()*.23)
    const mid=base.clone().addScaledVector(up,h*.7).addScaledVector(dir,bend*.38)
    const tip=base.clone().addScaledVector(up,h*(.48+rand()*.72)).addScaledVector(dir,bend)
    const i=grass.point(base,tint,.19)
    grass.point(mid.clone().addScaledVector(side,.019),tint,.65)
    grass.point(mid.clone().addScaledVector(side,-.019),tint,.73)
    grass.point(tip,tint,1.2);grass.tri(i,i+1,i+2);grass.tri(i+2,i+1,i+3)
   }
  }
 }
 const barkMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 mat.onBeforeCompile=shader=>{
  shader.uniforms.dark=night
  shader.fragmentShader='uniform float dark;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   outgoingLight+=diffuseColor.rgb*vec3(.21,.25,.085)*(1.-dark);
   #include <opaque_fragment>`)
 }
 const leafMat=new T.MeshLambertMaterial({color:0xc6c3b2,vertexColors:true,side:T.DoubleSide,map:sprig(),alphaTest:.42,alphaToCoverage:!low})
 leafMat.onBeforeCompile=shader=>leafy(shader,night)
 const crownMesh=leaves.draw(leafMat,true),q=crownMesh.geometry.attributes,face=new V(),out=new V()
 for(let i=0;i<q.position.count;i++){
  let best=1e9,bed=beds[0];const x=q.position.getX(i),y=q.position.getY(i),z=q.position.getZ(i)
  for(const b of beds){const d=(b[0]-x)**2+(b[1]-z)**2;if(d<best){best=d;bed=b}}
  face.fromBufferAttribute(q.normal,i);out.set(x-bed[0],(y-1-bed[2]*.55)*.9,z-bed[1]).normalize();out.y+=.35
  if(face.dot(out)<0)face.negate()
  out.normalize().multiplyScalar(.8).addScaledVector(face,.32).normalize();q.normal.setXYZ(i,out.x,out.y,out.z)
 }
 const objects=[twigs.draw(barkMat,true),crownMesh,grass.draw(mat,false)]
 for(const obj of objects)obj.layers.enable(1)
 return function attach(woods){
   const distant=new T.Group()
   const card=new T.PlaneGeometry(1,1).translate(0,.5,0)
   for(const [i,[x,z,h]] of beds.entries()){
    for(let j=0;j<2;j++){
     const m=woods[i%3].clone()
     m.onBeforeCompile=woods[i%3].onBeforeCompile
     m.color.setRGB(.32,.33,.3)
     const tree=new T.Mesh(card,m)
     tree.layers.enable(1)
     tree.position.set(x,.97,z)
     tree.rotation.y=j*Math.PI*.5+i
     tree.scale.set(h*1.1,h,1)
     tree.castShadow=true
     distant.add(tree)
    }
   }
   scene.add(distant)
   const centre=new V(-8,3,36)
   return position=>{
    const far=position.distanceTo(centre)>(low?68:119)
    for(const m of objects)m.visible=!far
    distant.visible=far
   }
 }
}
