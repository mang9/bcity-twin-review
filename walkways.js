import * as T from './vendor/three.module.min.js'

// The existing site AO and dynamic directional shadows apply to every finish.
export function finishWalk(mat,field,kind){
 const previous=mat.onBeforeCompile
 const ribbon=kind==='trail'||kind==='bank'
 // Shared programs keep the number of cold shader compilations down.
 mat.map=null
 mat.customProgramCacheKey=()=> 'ground16-'+ribbon
 mat.onBeforeCompile=(sh,renderer)=>{
  previous.call(mat,sh,renderer)
  Object.assign(sh.uniforms,{blades:field.grass,dirt:field.earth,grains:field.grit,route:field.walks})
  sh.uniforms.walkKind={value:['lawn','margin','walk','bank','trail'].indexOf(kind)}
  if(ribbon)sh.vertexShader='attribute float run; varying float shoulder;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nshoulder=run;')
  sh.fragmentShader=(ribbon?'varying float shoulder;':'')+`
   uniform float walkKind;uniform sampler2D blades,dirt,grains,route;
   float fleck16(vec2 i){return fract(sin(dot(i,vec2(12.98,78.23)))*3745.79);}
   `+sh.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 p=siteP.xz;
    float dist16=length(vViewPosition);
    vec2 st=(p+vec2(560.,420.))/2048.;
    vec3 info=texture2D(route,vec2(st.x,1.-st.y)).rgb;
    float border=(info.r-.5)*8.5;
    float park=info.b;
    vec3 sod=texture2D(blades,p*.376).rgb-.5;
    vec3 earth=texture2D(dirt,mat2(.86,.51,-.51,.86)*p*.31).rgb-.5;
    vec3 fine=texture2D(grains,p*.69).rgb-.5;
    float broad=texture2D(dirt,p*.031).b-.5;
    float wear=texture2D(blades,p*.096).b-.5;
    float scatter=sod.b*.79+earth.b*.49;
    float chips=earth.b*.57+fine.b*1.18;
    vec3 leaf=mix(vec3(.036,.056,.018),vec3(.100,.122,.050),clamp(.46+broad*1.75+wear*1.15+earth.b*.44,0.,1.));
    leaf*=clamp(.96+scatter*1.08+wear*.27+broad*.22,.36,1.56);
    vec3 grit=mix(vec3(.166,.116,.073),vec3(.32,.254,.182),clamp(.57+wear*.63+broad*.55,0.,1.));
    grit*=clamp(.978+chips*1.13+wear*.36+broad*.23,.31,1.68);
    vec2 slope=sod.xy*.96+earth.xy*.61;
    if(walkKind<1.5){
    float seam=1.-smoothstep(-.07,1.86,abs(border)+.81*scatter+.64*wear);
    float edgeGrass=step(.5,walkKind)*smoothstep(.02,.53,(info.g-.5)*5.67+scatter*.33);
    leaf=mix(leaf,vec3(.05,.075,.017)*(.85+scatter+wear*.4),.52*edgeGrass);
    leaf=mix(leaf,grit*.39,seam*.28);
    diffuseColor.rgb=leaf*(1.-.19*seam);
    }else{
    float d=${ribbon?'shoulder':'max(.025,border+.38)'};
    float lip=d+.24*chips+.28*scatter+.34*wear+.21*broad;
    float compact=smoothstep(-.045,.93,lip);
    float footfall=1.-smoothstep(.08,1.34,abs(lip-1.03));
    vec3 wearing=grit*(.83+.098*footfall+.11*compact+.25*chips);
    float stone=walkKind>3.5?0.:1.-park;
    if(stone>.005){
     // Running bond with tiny recessed joints. Fade joints below pixel scale.
     vec2 tile=mat2(.985,.174,-.174,.985)*p/vec2(.83,.456);
     tile.x+=.5*mod(floor(tile.y),2.);
     vec2 inside=fract(tile)-.5;
     vec2 mm=(.5-abs(inside))*vec2(.83,.456);
     float line=min(mm.x,mm.y);
     float px=max(fwidth(line),.001);
     float groove=1.-smoothstep(.002,.007+px,line);
     float shade=1.-.49*groove*(1.-smoothstep(.008,.045,px));
     float tone=fleck16(floor(tile))-.5;
     vec3 rock=mix(vec3(.259,.235,.202),vec3(.334,.312,.283),tone+.49)*shade;
     rock*=clamp(.986+chips*.58+.17*wear+broad*.3,.56,1.41);
     wearing=mix(wearing,rock,stone);
    }
    vec3 soil=mix(grit*.55,leaf*.92,smoothstep(.01,.52,-lip));
    vec3 finish=mix(soil,wearing,smoothstep(-.10,.125,lip));
    finish*=1.-.18*exp(-abs(lip)*4.5);
    slope=mix(slope,fine.xy*1.14+earth.xy*.36,smoothstep(-.18,.23,lip));
    diffuseColor.rgb=finish;
    }
    `).replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    normal=normalize(normal+mat3(viewMatrix)*vec3(slope.x,0.,-slope.y)*(1.-smoothstep(26.,113.,dist16))); `)
 }
 return mat
}

function bandGeometry(){
 const p=[],q=[],idx=[]
 function row(x,z,nx,nz,profile,connect){
  const base=q.length,n=profile.length
  for(const [s,h,r] of profile){
   p.push(x+nx*s,h,z+nz*s);q.push(r)
  }
  if(connect)for(let k=base;k<base+n-1;k++)idx.push(k-n,k,k+1,k-n,k+1,k-n+1)
 }
 function mesh(scene,material){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('run',new T.Float32BufferAttribute(q,1))
  g.setIndex(idx);g.computeVertexNormals()
  const o=new T.Mesh(g,material);o.receiveShadow=true;o.layers.enable(1);o.layers.enable(3);scene.add(o)
  return o
 }
 return {row,mesh}
}
function drapedTrail(points,width,floor,band,plant){
 const path=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)))
 const route=path.getSpacedPoints(Math.ceil(path.getLength()/1.45)),hw=width/2
 for(let i=0;i<route.length;i++){
  const {x,z}=route[i],fore=route[Math.min(i+1,route.length-1)],back=route[Math.max(0,i-1)]
  const {x:nx,z:nz}=new T.Vector3(back.z-fore.z,0,fore.x-back.x).normalize()
  const profile=[-hw-.92,-hw-.34,-hw-.09,-hw+.09,-hw+.47,0,hw-.47,hw-.09,hw+.09,hw+.34,hw+.92].map(s=>{
   const u=x+nx*s,v=z+nz*s,d=hw-Math.abs(s)
   const y=floor(u,v)
   const end=width>5?T.MathUtils.smoothstep(route.length-1-i,0,11):1
   if(d<-.8&&i%2)plant(u,y-.14,v,.18)
   return [s,y+T.MathUtils.lerp(-.13,(d<-.78?-.28:d<-.21?-.047:d<-.03?.02:d<.19?.072:.094+.02*d),end),Math.min(d,-.68+end*3.55)]
  })
  band.row(x,z,nx,nz,profile,i>0)
 }
}

// Orient the cross section outward from the walk on outer rings and holes.
function edgeSections(loop,hole,park,band,plant,random){
 const ring=loop.slice()
 if(ring[0][0]===ring.at(-1)[0]&&ring[0][1]===ring.at(-1)[1])ring.pop()
 const n=ring.length
 if(n<3)return
 const area=ring.reduce((sum,[x,z],i)=>sum+x*ring[(i+1)%n][1]-z*ring[(i+1)%n][0],0)
 if((area>0)===hole)ring.reverse()
 const edge=ring.map(([x,z],i)=>{
  const [a,b]=ring[(i+1)%n],len=Math.max(.001,Math.hypot(x-a,z-b))
  return [(b-z)/len,(x-a)/len,len]
 })
 const normals=edge.map(([x,z],i)=>{
  const [a,b]=edge[(i+n-1)%n],s=Math.max(.69,1+a*x+b*z)
  return [(x+a)/s,(z+b)/s]
 })
 let initial
 for(let i=0;i<n;i++){
  const [x,z]=ring[i],j=(i+1)%n,[a,b]=ring[j],[nx,nz,len]=edge[i]
  const steps=park?Math.ceil(len/1.26):1
  for(let k=0;k<steps;k++){
   const t=k/steps,u=x+(a-x)*t,v=z+(b-z)*t
   const scale=park?1.14+.23*Math.sin(v*.42+u*.19)+.18*random():.43
   const row=[u,v,k?nx:normals[i][0],k?nz:normals[i][1],
    [[-.029,.074,.046],[.026,.077,-.014],[.129,.048,-.13],[scale*.61,-.002,-.38],[scale,-.087,-.93]]]
   if(!i&&!k)initial=row
   band.row(...row,!!(i||k))
   if(park){
    if(k===0&&len<.63&&i%3)continue
    const mass=.55+.31*Math.sin(u*.33+v*.24)+.22*Math.sin(v*.58-u*.74)
    for(let l=0;l<6;l++){
     const d=.17+random()**1.75*1.36,f=(random()-.5)*1.28
     plant(u+nx*d+nz*f,-.077+Math.max(0,.62-d)*.22,v+nz*d-nx*f,.07+mass*.115+random()*.071)
    }
    if(mass>.72&&random()>.45){
     const length=1.26+random()*2.3
     for(let l=0;l<24;l++){
      const d=.72+random()*length,f=(random()-.5)*3.55
      plant(u+nx*d+nz*f,-.085,v+nz*d-nx*f,.12+.32*random()*Math.sin(.26+(d-.72)*2.68/length),l%7===0)
     }
    }
   }
  }
 }
 band.row(...initial,true)
}

// Tufts are only drawn in a moving neighbourhood. Two small instanced
// meshes cover all the verges, including scattered pale seed heads.
function groundCover(scene,low){
 const bins=new Map(),cell=20
 let state=72139
 const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 function plant(x,y,z,size,bloom=false){
  const key=Math.floor(x/cell)*10000+Math.floor(z/cell)
  if(!bins.has(key))bins.set(key,[])
  bins.get(key).push([x,y,z,size,bloom,random(),random()])
 }
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 mat.onBeforeCompile=sh=>{
  sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>',`
   #include <normal_fragment_begin>
   normal*=faceDirection;`)
 }
 const sets=[0,1].map(bloom=>{
  const pts=[],col=[]
  for(let i=0;i<(low?12:21);i++){
   const a=random()*6.283,d=.62*Math.sqrt(random()),x=d*Math.sin(a),z=d*Math.cos(a),r=.012+.042*random()
   const h=(.73+random()*.64)*(1.-d*.6),f=random()*.46+.08
   const dx=r*Math.cos(a),dz=-r*Math.sin(a),tx=x+f*Math.sin(a),tz=z+f*Math.cos(a)
   const grey=.68+random()*.49
   const mx=x+(tx-x)*.32,mz=z+(tz-z)*.32
   pts.push(x-dx,0,z-dz,x+dx,0,z+dz,mx-dx*.74,h*.71,mz-dz*.74,
    mx-dx*.74,h*.71,mz-dz*.74,x+dx,0,z+dz,mx+dx*.74,h*.71,mz+dz*.74,
    mx-dx*.74,h*.71,mz-dz*.74,mx+dx*.74,h*.71,mz+dz*.74,tx,h,tz)
   const root=[.41,.46,.36],mid=[grey*.84,grey*.89,grey*.74]
   col.push(...root,...root,...mid,...mid,...root,...mid,...mid,...mid,grey*1.39,grey*1.22,grey*1.03)
   if(bloom&&i%3===1){
    pts.push(tx-.093,h-.018,tz+.041,tx+.097,h-.006,tz-.073,tx,h+.139,tz)
    col.push(3.5,2.32,3,4.4,3.9,4.8,5.5,4.3,5.6)
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals()
  const normal=g.getAttribute('normal')
  for(let i=0;i<normal.count;i++){
   const v=new T.Vector3().fromBufferAttribute(normal,i)
   v.y+=1.86;v.normalize();normal.setXYZ(i,v.x,v.y,v.z)
  }
  const obj=new T.InstancedMesh(g,mat,bloom?700:low?3800:9000)
  obj.count=0;obj.frustumCulled=false;obj.receiveShadow=true;obj.visible=false;scene.add(obj)
  return obj
 })
 let lastX=Infinity,lastZ=Infinity
 const dummy=new T.Object3D(),tint=new T.Color()
 const shades=[0x829043,0x728439,0x9ba849,0x8f9b50,0x68793b,0x978d51]
 function tick(p){
  if(p.y>85){for(const o of sets)o.visible=false;lastX=Infinity;return}
  if(Math.hypot(p.x-lastX,p.z-lastZ)<5.8)return
  lastX=p.x;lastZ=p.z
  const radius=low?38:71,tiles=[]
  for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){
   const list=bins.get((Math.floor(p.x/cell)+a)*10000+Math.floor(p.z/cell)+b)
   if(list)tiles.push([list,a*a+b*b])
  }
  for(const o of sets)o.count=0
  for(const [list] of tiles.sort((a,b)=>a[1]-b[1]))for(const [x,y,z,h,bloom,a,b] of list){
   const obj=sets[bloom?1:0]
   if(obj.count===obj.instanceMatrix.count)continue
   const d=Math.hypot(p.x-x,p.z-z,p.y-y)
   if(d>radius)continue
   dummy.position.set(x,y,z);dummy.rotation.y=a*6.283
   dummy.scale.set(h*1.64,h*Math.min(1,(radius-d)/18),h*1.51);dummy.updateMatrix()
   obj.setMatrixAt(obj.count,dummy.matrix)
   obj.setColorAt(obj.count++,tint.set(shades[Math.floor(b*shades.length)]).multiplyScalar(.58+a*.46))
  }
  for(const o of sets){
   o.visible=!!o.count
   if(o.visible){o.instanceMatrix.needsUpdate=true;o.instanceColor.needsUpdate=true}
  }
 }
 return {plant,tick,random}
}

export async function grassSeeds(){
 const r=await fetch('assets/field/tufts.bin?v=2')
 if(!r.ok)throw Error('Missing grass positions')
 return new Uint16Array(await r.arrayBuffer())
}
export function walks({scene,field,city,groundFinish,low,floor,seeds,trails,parkPaths}){
 const {plant,tick,random}=groundCover(scene,low)
 const ribbon=bandGeometry(),edge=bandGeometry()
 const material=kind=>finishWalk(groundFinish(new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.96})),field,kind)
 drapedTrail(city.golfPath,5.7,floor,ribbon,plant)
 for(const line of trails)drapedTrail(line,4.8,floor,ribbon,plant)
 ribbon.mesh(scene,material('trail'))
 for(const [outer,...holes] of parkPaths.paths){
  const park=parkPaths.green.has(outer)
  edgeSections(outer,false,park,edge,plant,random)
  for(const ring of holes)edgeSections(ring,true,park,edge,plant,random)
 }
 edge.mesh(scene,material('bank'))
 for(let i=0;i<seeds.length;i+=2){
  const x=seeds[i]*.5-280,z=seeds[i+1]*.5-790
  for(let j=0;j<3;j++){
   const u=x+random()*.55-.275,v=z+random()*.55-.275
   plant(u,floor(u,v)-.146,v,.055+.119*random())
  }
 }
 return tick
}

// Round the inside corners of the park junctions, retaining both endpoints
// and every path centreline. Use the identical outline for the bank mesh.
export function parkWalks(city,parcel){
 const inside=([x,z])=>{
  let hit=false
  for(let i=0,j=parcel.length-1;i<parcel.length;j=i++){
   const [a,b]=parcel[i],[c,d]=parcel[j]
   if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit
  }
  return hit
 }
 function radius(ring){
  const r=ring.slice()
  if(r[0][0]===r.at(-1)[0]&&r[0][1]===r.at(-1)[1])r.pop()
  const out=[]
  for(let i=0;i<r.length;i++){
   const a=r[(i+r.length-1)%r.length],p=r[i],b=r[(i+1)%r.length]
   const u=Math.hypot(a[0]-p[0],a[1]-p[1]),v=Math.hypot(b[0]-p[0],b[1]-p[1])
   const len=Math.min(u*.28,v*.28,2.63)
   if(len<.29){out.push(p);continue}
   for(let j=0;j<=8;j++){
    const t=j/8
    out.push([0,1].map(k=>p[k]+len*((a[k]-p[k])*(1-t)*(1-t)/u+(b[k]-p[k])*t*t/v)))
   }
  }
  return out
 }
 const green=new Set()
 const paths=city.walks.map(([outer,...holes])=>{
  if(!holes.length||!inside(outer[0]))return [outer,...holes]
  green.add(outer)
  return [outer,...holes.map(radius)]
 })
 return {paths,green}
}
