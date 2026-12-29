import * as T from './vendor/three.module.min.js'

// 전동 휠체어와 발밑 그늘. 원본 작업의 도형을 그대로 옮겼다.
const tau=2*Math.PI,V=T.Vector3,C=T.Color,outfits=[],black=0x242527
const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.81,side:T.DoubleSide})
const frame=new T.MeshStandardMaterial({vertexColors:true,metalness:.32,roughness:.4,side:T.DoubleSide})
const fabric=new Map()
export function pivot(parent,x=0,y=0,z=0){
 const o=new T.Group()
 o.position.set(x,y,z);parent.add(o);return o
}
// Join indexed, shaded rings within a moving joint. Axes are +Z forward and
// +Y up. A cross-section is [height, half width, half depth, centre Z, X].
function tailor(node,key,make,material=cloth){
 if(!fabric.has(key)){
  const positions=[],colors=[],indices=[],types=[],samples=[],bands=[]
  let kind=material===cloth?0:3
  const who=Number(key.slice(-1))
  function weave(c){
   if(kind!==0||!outfits[who])return 0
   if(c===0xceb699||c===0xd2b696)return 4
   if(c===outfits[who][4])return 3
   if(c===outfits[who][1])return 5
   return who===1?2:1
  }
  const surface=k=>{kind=k}
  function point(x,y,z,c,f=1,atlas=[.25,.75,0]){
   samples.push(...atlas)
   types.push(kind);positions.push(x,y,z);colors.push(c.r*f,c.g*f,c.b*f)
  }
  function stitch(base,n,open=false,stride=n){
   for(let k=0;k<(open?n-1:n);k++){
    const i=base+k,j=base+(k+1)%n
    indices.push(i,j,i+stride,j,j+stride,i+stride)
   }
  }
  function form(hex,rings,n=16,pleat=0){
   const c=new C(hex)
   const clothId=weave(hex)
   // Unroll the fabric around each limb in metres. Put the seam behind
   // the joint and add enough rings at the bend to carry compression folds.
   const roll=clothId>0
   const width=roll?Math.max(...rings.map(r=>r[1]+r[2]))*.48:0
   if(pleat&&kind===0){
    n=Math.max(n,38)
    const folds=[]
    for(let i=1;i<rings.length;i++){
     const a=rings[i-1],b=rings[i],steps=Math.max(1,Math.ceil((b[0]-a[0])/.009))
     for(let j=0;j<steps;j++)folds.push(Array.from({length:6},(_,k)=>T.MathUtils.lerp(a[k]??(k===5?1:0),b[k]??(k===5?1:0),j/steps)))
    }
    rings=[...folds,rings.at(-1)]
   }
   for(const [i,[y,w,l,z=0,x=0,light=1]] of rings.entries()){
    const first=positions.length/3
    for(let j=0;j<n+Number(roll);j++){
     const a=tau*j/n-(roll?Math.PI:0),f=1+pleat*(.69*Math.sin(5*a+y*21)+.33*Math.sin(7*a-y*16))
     const joint=kind===0&&pleat?Math.exp(-(((y+(key.startsWith('arm')?.24:key.startsWith('forearm')?.072:key.startsWith('shin')?.284:key.startsWith('thigh')?.38:-.146))/.112)**2)):0
     const wrinkle=joint*(.81*Math.sin(y*119+5.32*Math.sin(a+1.2)+1.34*Math.cos(4*a+y*12))+.37*Math.cos(y*192-4*a)+.27*Math.cos(y*77+4*a))
     const r=f+pleat*wrinkle*(key.startsWith("coat")?.5:.87)
     const crease=roll?Math.cos(y*22+2.5*a)*.0037:0
     const localUV=roll?[a*width+crease,y+crease*.69,clothId]:undefined
     const shade=roll?1.-.32*Math.exp(-(((y-rings[0][0])/.008)**2)):1.
     point(x+w*Math.sin(a)*r,y,z+l*Math.cos(a)*r,c,light*shade*(1+pleat*(Math.sin(6*a-y*8)+1.4*wrinkle)),localUV)
    }
    if(i)stitch(first-n-Number(roll),n+Number(roll),roll)
   }
  }
  function oval(hex,x,y,z,w,h,l,n=10){
   const rings=[]
   for(let i=0;i<=6;i++){
    const a=(i/6-.5)*Math.PI
    rings.push([y+h*Math.sin(a),w*Math.cos(a),l*Math.cos(a),z,x,.94+.06*Math.sin(a)])
   }
   form(hex,rings,n)
  }
  function tube(hex,a,b,r,top=r,n=7){
   const A=new V(...a),B=new V(...b),axis=B.clone().sub(A).normalize()
   const u=new V(0,0,1)
   if(Math.abs(axis.z)>.96)u.set(1,0,0)
   const v=new V().crossVectors(axis,u).normalize()
   u.crossVectors(v,axis).normalize()
   const c=new C(hex),start=positions.length/3
   for(const [p,w] of [[A,r],[B,top]])for(let i=0;i<n;i++){
    const q=p.clone().addScaledVector(u,w*Math.cos(tau*i/n)).addScaledVector(v,w*Math.sin(tau*i/n))
    point(q.x,q.y,q.z,c)
   }
   stitch(start,n)
   for(let i=1;i<n-1;i++)indices.push(start,start+i+1,start+i,start+n,start+n+i,start+n+i+1)
  }
  function cord(hex,points,r,n=6){
   for(let i=1;i<points.length;i++)tube(hex,points[i-1],points[i],r,r,n)
  }
  function slab(hex,x,y,z,w,h,l,r=.018){
   const c=new C(hex),first=positions.length/3
   for(const [yy,rr] of [[-h/2,r*.42],[-h/2+Math.min(r,h*.4),0],[h/2-Math.min(r,h*.4),0],[h/2,r*.42]]){
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
     const a=(i+j/3)*Math.PI/2,dx=i<2?1:-1,dz=i===0||i===3?1:-1
     point(x+dx*(w*.5-r)+(r-rr)*Math.sin(a),y+yy,z+dz*(l*.5-r)+(r-rr)*Math.cos(a),c,yy<0?.81:1)
    }
   }
   for(let j=0;j<3;j++)stitch(first+j*16,16)
   for(let j=1;j<15;j++)indices.push(first,first+j+1,first+j,first+48,first+48+j,first+49+j)
  }
  make({bands,triangle:(i,j,k)=>indices.push(i,j,k),surface,form,oval,tube,cord,slab,point,stitch,count:()=>positions.length/3})
  const mesh=new T.BufferGeometry()
  mesh.setAttribute('sampling',new T.Float32BufferAttribute(samples,3))
  mesh.setAttribute('surfaceType',new T.Float32BufferAttribute(types,1))
  mesh.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  mesh.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  mesh.setIndex(indices);mesh.computeVertexNormals()
  // The closed lip strip has no area until the vertex shader opens it.
  if(key==='face0'||key==='face1'){
   const normals=mesh.attributes.normal
   for(let i=0;i<types.length;i++)if(types[i]===4)normals.setXYZ(i,0,0,-1)
  }
  if(bands.length)mesh.userData.bands=bands
  fabric.set(key,mesh)
 }
 const part=new T.Mesh(fabric.get(key),material)
 part.layers.enable(2);part.castShadow=part.receiveShadow=true;node.add(part)
 return part
}
const metal=0xb7c2c8,rubber=0x222427,shell=0xd8dfe0
export function powerChair(parent){
 const wheels=[]
 tailor(parent,'chair',({slab,cord,tube,oval})=>{
  slab(0x33383e,0,.178,.129,.441,.106,.68,.042)
  slab(0x535d65,0,.238,.057,.401,.096,.415,.038)
  slab(0x3f464b,0,.126,.532,.384,.051,.228,.018)
  slab(black,0,.153,.53,.367,.011,.214,.004)
  slab(0x34383d,0,.51,.044,.467,.085,.425,.034)
  slab(0x29282a,0,.571,.057,.454,.08,.412,.037)
  slab(shell,0,.768,-.193,.443,.393,.101,.046)
  slab(rubber,0,.788,-.135,.448,.414,.078,.033)
  slab(0x777e80,0,.791,-.244,.329,.072,.012,.006)
  for(const s of [-1,1]){
   tube(0x737e89,[.144*s,.19,-.074],[.144*s,.53,.115],.046,.042)
   tube(0x454c51,[.145*s,.184,.312],[.145*s,.137,.5],.022)
   slab(0x9faab0,s*.233,.522,.03,.058,.068,.373,.023)
   cord(shell,[[s*.246,.493,-.083],[s*.246,.788,.078],[s*.246,.82,.109],[s*.246,.82,.42]],.022,12)
   slab(0x353a3c,.244*s,.847,.207,.082,.041,.308,.02)
   tube(metal,[s*.268,.53,-.095],[s*.213,.53,-.095],.088,.088,28)
   tube(0x515d6b,[s*.273,.53,-.095],[s*.269,.53,-.095],.068,.068,24)
   slab(0xc06349,.159*s,.812,-.245,.076,.018,.009,.004)
   tube(0x262b32,[.191*s,.135,-.09],[.191*s,.062,-.299],.02)
   tube(rubber,[.178*s,.058,-.296],[.203*s,.058,-.296],.047,.047,15)
  }
  slab(black,-.235,.866,.372,.077,.065,.119,.026)
  tube(0x3c454e,[-.236,.884,.357],[-.236,.942,.365],.014)
  oval(black,-.236,.94,.365,.023,.024,.024)
  oval(0x7eb2af,-.23,.9,.409,.01,.004,.01)
 },frame)
 for(const side of [-1,1])for(const front of [false,true]){
  const radius=front?.124:.149
  const axle=pivot(parent,side*.236,radius,front?.442:-.118)
  const spin=pivot(axle)
  tailor(spin,'wheel'+front,({tube,oval})=>{
   const r=radius
   tube(rubber,[-.044,0,0],[.044,0,0],r,r,32)
   tube(0x43474a,[-.046,0,0],[.046,0,0],r*.792,r*.792,32)
   tube(shell,[-.05,0,0],[.05,0,0],r*.68,r*.68,32)
   tube(0x7d878d,[-.052,0,0],[.052,0,0],r*.3,r*.3,20)
   tube(0xd7d9d6,[-.054,0,0],[.054,0,0],r*.18,r*.18,16)
   for(let i=0;i<6;i++){
    const a=i*tau/6,y=r*.487*Math.sin(a),z=r*.487*Math.cos(a)
    for(const j of [-1,1])oval(0x8a9397,j*.05,y,z,.003,.008,.008,6)
   }
  },frame)
  wheels.push({axle,spin,side,front,radius})
 }
 return wheels
}
const shadowG=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
const shadowM=new T.ShaderMaterial({transparent:true,depthWrite:false,
 vertexShader:'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(.035,.04,.042,.65*exp(-dot(v,v)*17.));}'})
export function shade(root,x,z,w,l){
 const mark=new T.Mesh(shadowG,shadowM);root.add(mark)
 mark.position.set(x,.014,z);mark.scale.set(w,1,l);mark.renderOrder=2
 return mark
}
