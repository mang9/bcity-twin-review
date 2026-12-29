import * as T from './vendor/three.module.min.js'

export function surface(load,id,tile,color,bump,rough){
 const get=type=>load('surfaces/'+id+'_'+type+'.jpg',tile)
 const map=get('diff'),normalMap=get('nor_gl'),roughnessMap=get('rough')
 normalMap.colorSpace=roughnessMap.colorSpace=T.NoColorSpace
 return new T.MeshStandardMaterial({map,normalMap,roughnessMap,color:new T.Color(...color),
  roughness:rough,normalScale:new T.Vector2(bump,bump)})
}

// Project metre-based local coordinates onto the dominant axis of each precast face.
export function metricUV(geometry,scale){
 const {position:p,normal:n}=geometry.attributes
 const uv=new T.BufferAttribute(new Float32Array(p.count*2),2)
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i)
  const [u,v]=Math.abs(ny)>.7?[x,-z*Math.sign(ny)]:Math.abs(nz)>.7?[x*Math.sign(nz),y]:[-z*Math.sign(nx),y]
  uv.setXY(i,u/scale,v/scale)
 }
 geometry.setAttribute('uv',uv)
}

export const beds=[[-51,36,7.9],[-39,36,7.3],[-27,36,7.35],[-15,36,7.95],[-5.4,36,6.3],[35,36,8.4]]
export function plaza({inst,steel,white,lamp,stone,pavers,add,cylinder,low}){
 const dark=0x253139,bronze=0x766b58,chrome=0xa1a8a9
 const block=(x,y,z,w,h,d,col)=>inst(steel,x,y,z,w,h,d,col)
 // Glazing bars, spandrel covers and weather seals
 for(const [a,b,c,d,n] of [[-37.63,23.85,-14.5,28.235,11],[-14.5,28.235,13.64,28.235,14]]){
  const width=Math.hypot(c-a,d-b),yaw=-Math.atan2(d-b,c-a)
  const bar=(u,h,w,l,z,thick,col)=>inst(steel,a+(c-a)*u+Math.sin(yaw)*z,h,b+(d-b)*u+Math.cos(yaw)*z,w,l,thick,col,yaw)
  for(let i=0;i<=n;i++){
   bar(i/n,7.89,.102,13.05,.04,.123,dark)
   bar(i/n,7.89,.046,13.05,.108,.022,0x747d82)
  }
  for(const h of [6.21,11.01]){
   bar(.5,h,width,.65,.086,.12,0x42505b)
   for(const dir of [-1,1])bar(.5,h+dir*.295,width,.045,.15,.08,chrome)
   for(let i=1;i<n;i++)bar(i/n,h,.035,.63,.159,.015,dark)
  }
  for(const h of [1.51,4.49,9.21,13.33])bar(.5,h,width,.073,.088,.09,dark)
  bar(.5,1.29,width,.23,.035,.24,0x6e7880)
 }
 // Main doors, transom, safety markings, stainless pull handles
 for(let j=-4;j<=4;j++)
  block(j*1.32,2.93,28.47,.066,3.14,.12,0x5a6468)
 block(0,4.46,28.48,10.7,.23,.28,dark)
 block(0,4.35,28.61,10.7,.038,.04,chrome)
 for(const x of [-2.64,0,2.64]){
  for(const s of [-1,1]){
   block(x+s*.65,1.51,28.44,1.25,.19,.05,chrome)
   block(x+s*.65,2.58,28.41,1.23,.054,.025,0xa7b7ba)
   inst(steel,x+s*.134,2.6,28.61,.024,1.32,.024,chrome,0,cylinder)
   for(const y of [2.13,3.07])block(x+s*.134,y,28.515,.045,.045,.2,chrome)
  }
 }
 // A slim projecting lintel with a ribbed soffit and recessed downlights
 block(.2,4.73,29.34,11.85,.21,2.45,dark)
 block(.2,4.72,30.59,11.86,.066,.06,chrome)
 for(let k=0;k<19;k++)block(.2,4.61,28.5+.111*k,11.69,.052,.065,bronze)
 for(let x=-5;x<6;x+=2)inst(lamp,x,4.56,30.12,.087,.024,.087,0xfff3da,0,cylinder)
 // Entrance platform and seven nosed treads
 for(let j=0;j<7;j++){
  const y=1.28-j*.154,z=30.16+j*.348
  inst(stone,-.48,(y+.11)/2,z,10.24,y-.11,.355,0xe6e8e9)
  block(-.48,y+.006,z+.116,10.23,.018,.038,0x666b69)
 }
 for(let dir of [-1,1]){
  const x=-.48+dir*4.98
  for(const j of [0,3,6])inst(steel,x,1.77-j*.154,30.16+j*.348,.027,.99,.027,chrome,0,cylinder)
  const g=new T.CylinderGeometry(.037,.037,2.56,12).rotateX(Math.PI/2+.417)
  inst(steel,x,1.80,31.204,1,1,1,chrome,0,g)
 }
 // Pavers laid in the same orientation on both sides of the road
 function apron(x,z,w,d,y,mat){
  const geo=new T.PlaneGeometry(w,d).rotateX(-Math.PI/2)
  metricUV(geo,5.7)
  add(geo,mat).position.set(x,y,z)
 }
 apron(-12.5,32.48,109,20.82,.142,pavers)
 apron(-11,52.46,106,2.76,.142,pavers)
 for(const z of [42.87,51.13]){
  for(let i=-55;i<35;i++){
   const x=i*1.2+.6
   inst(stone,x,.096,z,1.192,.196,.25,i%3===0?0xeeeeee:0xd9dadd)
   if(i%10===0){
    const center=z<47?z+.37:z-.37
    block(x,.107,center,.78,.017,.31,0x1e2528)
    for(let a=-8;a<=8;a++)block(x+.044*a,.119,center,.019,.013,.3,0x616361)
   }
  }
 }
 for(let x of [-11,-8,-3,-1,1,3,5,7,10,13,16,19]){
  inst(steel,x,.56,41.88,.084,.85,.084,0x39434a,0,cylinder)
  inst(lamp,x,.91,41.88,.085,.05,.085,0xfff5d6,0,cylinder)
  inst(steel,x,.175,41.88,.134,.065,.134,0x5e6465,0,cylinder)
 }
 for(let [x,z] of beds){
  block(x,.245,z,5.08,.225,2.58,0x383e40)
  for(let i=-2;i<=2;i++)
   inst(stone,x+i*1.052,.584,z,1.046,.572,2.8,0xf5f4f3)
  inst(stone,x,.89,z,5.34,.092,2.88,0xffffff)
  inst(white,x,.959,z,4.94,.065,2.44,0x473525)
  for(const side of [-1,1]){
   block(x+side*2.2,.612,z+1.422,.36,.146,.066,dark)
   inst(lamp,x+side*2.2,.59,z+1.46,.29,.039,.02,0xffefd3)
  }
 }
}
