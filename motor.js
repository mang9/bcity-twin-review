// Local coordinates in metres. All vehicles face +Z. Build one set of
// meshes per silhouette. Bodywork and optics have independent materials.
import * as T from './vendor/three.module.min.js'
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js'

const black=0x13191e,rubber=0x16181a,glass=0x1c394e,alloy=0xa1a8aa,led=0xedfaff
function kit(){
 const paint=[],parts=[],m=new T.Object3D()
 function put(geom,c=null){
  const g=geom.index?geom.toNonIndexed():geom
  g.deleteAttribute('uv')
  if(c===null){paint.push(g);return}
  const rgb=new T.Color(c),colors=new Float32Array(g.attributes.position.count*3)
  for(let j=0;j<colors.length;j+=3)rgb.toArray(colors,j)
  g.setAttribute('color',new T.BufferAttribute(colors,3))
  parts.push(g)
 }
 function block(x,y,z,w,h,l,col,rx=0,ry=0,rz=0){
  m.position.set(x,y,z);m.rotation.set(rx,ry,rz,'YXZ');m.scale.set(w,h,l);m.updateMatrix()
  put(new T.BoxGeometry().applyMatrix4(m.matrix),col)
 }
 function rod(a,b,r,c,segments=6){
  const v=new T.Vector3(...a),d=new T.Vector3(...b).sub(v)
  const g=new T.CylinderGeometry(r,r,d.length(),segments,1,true)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize()))
  g.translate(...v.addScaledVector(d,.5).toArray());put(g,c)
 }
 function loft(rings,c){
  const n=rings[0].length,end=n*(rings.length-1),faces=[]
  for(let base=0;base<end;base+=n)for(let i=0;i<n;i++){
   const a=base+i,b=base+(i+1)%n
   faces.push(a,b,b+n,a,b+n,a+n)
  }
  for(let j=1;j<n-1;j++)faces.push(0,j+1,j,end,end+j,end+j+1)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(rings.flat(2),3))
  g.setIndex(faces);g.computeVertexNormals();put(g,c)
 }
 function bezel(x,y,z,w,h,d,col,angle=0,ratio=.15){
  const half=w*.5,t=h*.5,r=Math.min(t*.74,w*ratio)
  const cs=Math.cos(angle),sn=Math.sin(angle)
  loft([[-.5,.96],[.22,1],[.48,.965]].map(([depth,k])=>
   [[-half+r,-t],[half-r,-t],[half,-t+r],[half,t-r],[half-r,t],[-half+r,t],[-half,t-r],[-half,-t+r]]
    .map(([u,v])=>[x+k*u*cs+depth*d*sn,y+k*v,z+depth*d*cs-k*u*sn])),col)
 }
 function round(x,y,z,w,h,l,col){
  put(new T.SphereGeometry(1,12,8).scale(w/2,h/2,l/2).translate(x,y,z),col)
 }
 return {paint,parts,put,block,rod,loft,bezel,round,finish:()=>[mergeGeometries(paint),mergeGeometries(parts)]}
}

// A single shared wheel, +X facing outwards. Spin using the travelled distance.
export function rim(low,commercial=false){
 const {parts,put,block}=kit()
 const disc=(r,x,w,c)=>put(new T.CylinderGeometry(r,r,w,low?16:28).rotateZ(-Math.PI/2).translate(x,0,0),c)
 const ring=(r,t,x,c)=>put(new T.TorusGeometry(r,t,t>.03?6:3,low?16:28).rotateY(Math.PI/2).translate(x,0,0),c)
 disc(.329,-.012,.19,rubber)
 if(!low&&!commercial){
  for(const off of [-.078,-.036,.006,.048])disc(.333,off,.035,0x212325)
  ring(.276,.002,.118,0x38393a)
  ring(.305,.002,.116,0x333738)
 }
 ring(.292,.045,.073,0x1c1d1e)
 disc(.236,.099,.022,0x282d30)
 disc(.190,.113,.007,0x383b3c)
 if(!commercial&&!low){
  disc(.175,.117,.005,0x717575)
  for(let j=0;j<15;j++){
   const a=2*Math.PI*j/15
   block(.120,.153*Math.cos(a),.153*Math.sin(a),.005,.015,.008,black,a)
  }
 }
 ring(.219,.012,.111,0xc2c4c1)
 if(!low)ring(.251,.003,.113,0x404143)
 if(commercial)disc(.186,.117,.022,alloy)
 const n=commercial?8:5
 for(let j=0;j<n;j++){
  const a=2*Math.PI*j/n
  if(commercial){
   put(new T.CylinderGeometry(.032,.032,.018,8).rotateZ(Math.PI/2).translate(.13,Math.cos(a)*.144,Math.sin(a)*.144),black)
  }else{
   for(const side of [-1,1]){
    const b=a+side*.108
    block(.128,.131*Math.cos(b),.131*Math.sin(b),.021,.172,.029,side>0?0xd0d2cf:0x717779,b+side*.18)
    if(!low)block(.14,.134*Math.cos(b),.134*Math.sin(b),.005,.152,.012,0xc1c7c9,b+side*.18)
   }
  }
  if(!low)block(.143,.053*Math.cos(a),.053*Math.sin(a),.019,.015,.014,0x485052,a)
 }
 disc(.074,.127,.028,commercial?0x6f7780:alloy)
 disc(.034,.142,.01,black)
 return mergeGeometries(parts)
}

function registration(block,bezel,h,z,side,commercial){
 const tint=commercial?0xe2a438:0xe3e6e1,ink=0x25292b
 bezel(0,h,(z-.022)*side,.514,.13,.023,black)
 bezel(0,h,(z-.006)*side,.483,.107,.013,tint)
 const glyphs=['111101110101111','111100100100111','111010010010111','111010010010010','101101010010010']
 for(let i=0;i<5;i++){
  for(let j=0;j<15;j++)if(glyphs[i][j]==='1')
   block(((i-2)*.064+(j%3-1)*.013)*side,h+(2-Math.floor(j/3))*.013,(z+.002)*side,.0132,.0132,.004,ink)
 }
 block(-.223*side,h,(z+.002)*side,.033,.098,.004,commercial?0xc4842d:0x325382)
}
const axles=[-1.394,1.394]
export function saloon(high,low,far=false){
 const {block,rod,loft,bezel,round,finish}=kit()
 const y=high?.126:0,F=high?1.69:1.443,roofEnd=high?-1.545:-.87
 if(far){
  const panels=(rows,c)=>loft(rows.map(([z,b,t,w])=>[[-w,b,z],[w,b,z],[w*.99,t-.093,z],[w*.84,t,z],[-w*.84,t,z],[-w*.99,t-.093,z]]),c)
  panels([[-2.27,.251,.808+y,.784],[-1.91,.146,.962+y,.912],[.38,.142,.916+y,.934],[1.58,.155,.858+y,.92],[2.252,.239,.645+y,.734]],null)
  panels([[-2,.88+y,.959+y,.812],[roofEnd,.851+y,F-.035,.755],[.469,.838+y,F-.024,.743],[1.28,.793+y,.899+y,.781]],glass)
  block(0,F-.019,(roofEnd+.44)/2,1.369,.078,.44-roofEnd,null)
  for(const s of [-1,1]){
   block(.571*s,.59+y,2.249,.411,.075,.05,led)
   block(.576*s,.695+y,-2.274,.392,.082,.047,0xae2222)
   for(const z of axles)block(s*.873,.321,z,.141,.584,.655,rubber)
  }
  return finish()
 }
 const base=[[-2.298,.36,.768+y,.69],[-2.258,.26,.842+y,.796],[-2.074,.206,.915+y,.898],[-1.91,.184,.967+y,.927],[-1.46,.174,.972+y,.942],[-.32,.15,.923+y,.933],[.61,.156,.90+y,.936],[1.38,.163,.86+y,.95],[1.82,.189,.825+y,.915],[2.083,.211,.765+y,.849],[2.238,.237,.681+y,.714],[2.27,.30,.644+y,.622]]
 const section=z=>{
  const j=Math.max(1,base.findIndex(x=>x[0]>=z)),a=base[j-1],b=base[j]
  return a.map((q,k)=>q+(b[k]-q)*(z-a[0])/(b[0]-a[0]))
 }
 const marks=[...base.map(a=>a[0]),...axles.flatMap(a=>[a-.406,a+.406])]
 if(!far)for(const axle of axles)for(let j=0;j<=10;j++)marks.push(axle+.39*Math.cos(Math.PI*j/10))
 // True wheel openings, curved shoulder, rebated sill and hood crease.
 loft(marks.sort((a,b)=>a-b).map(z=>{
  const [,b,top,w]=section(z),v=Math.abs(Math.abs(z)-axles[1])
  const lift=!far&&v<.391?.337+Math.sqrt(Math.max(0,.39*.39-v*v)):b
  const room=top-lift
  const edge=Math.min(.157,room*.52)
  const half=[[0,b],[.68*w,b],[.75*w,lift],[.946*w,lift],[.983*w,lift+room*.037],
    [.990*w,lift+room*.13],[.986*w,lift+room*.29],[.999*w,lift+room*.45],[1.004*w,top-edge],
    [.995*w,top-edge*.82],[w,top-edge*.67],[.997*w,top-edge*.54],[w*.98,top-edge*.38],
    [w*.945,top-edge*.26],[w*.81,top-edge*.09],[w*.704,top-edge*.11],[w*.51,top-edge*.09],[0,top]]
  return [...half,...half.slice(1,-1).reverse().map(([x,h])=>[-x,h])].map(([x,h])=>[x,h,z])
 }),null)
 const tail=high?-2.054:-2.004
 const cab=[[tail,.901+y,.969+y,.822],[tail+.09,.886+y,1.049+y,.839],
  [roofEnd-.24,.884+y,F-.184,.862],[roofEnd-.111,.881+y,F-.103,.871],
  [roofEnd,.878+y,F-.047,.869],[(roofEnd-.35)*.5,.865+y,F-.008,.87],
  [-.35,.856+y,F,.87],[.075,.857+y,F-.017,.862],[.295,.854+y,F-.052,.855],
  [.466,.85+y,F-.101,.85],[.812,.837+y,(F+.94+y)*.5-.047,.849],
  [1.167,.803+y,.951+y,.854],[1.295,.789+y,.869+y,.83]]
 const line=[[-1,0],[1,0],[.998,.10],[.951,.46],[.857,.856],[.806,.93],[.71,.973],[.45,.993],[0,1],[-.45,.993],[-.71,.973],[-.806,.93],[-.857,.856],[-.951,.46],[-.998,.10]]
 loft(cab.map(([z,b,t,w])=>line.map(([u,v])=>[u*w,b+(t-b)*v,z+Math.max(0,Math.min(1,(z-.24)*2))*.076*(1-u*u)])),glass)
 const lid=[[roofEnd-.172,F-.12,.64],[roofEnd-.058,F-.053,.701],[roofEnd+.065,F+.003,.717],[(roofEnd-.35)*.5,F+.026,.731],[-.35,F+.041,.737],[.025,F+.03,.723],[.224,F-.008,.708],[.369,F-.065,.701],[.403,F-.09,.694]]
 loft(lid.map(([z,h,w])=>[[-w,h-.073],[w,h-.073],[.998*w,h-.056],[.945*w,h-.029],[.75*w,h-.014],[.42*w,h-.005],[0,h],[-.42*w,h-.005],[-.75*w,h-.014],[-.945*w,h-.029],[-.998*w,h-.056]].map(a=>[...a,z])),null)
 if(high&&!far)bezel(0,F-.084,-1.786,1.42,.063,.204,null)
 if(!far){
  // Shallow inset panoramic roof and windscreen seals.
  const top=high?-1.29:-.718
  loft([[top,F+.023],[-.37,F+.045],[.03,F+.034],[.186,F+.005]].map(([z,h])=>[[-.594,h-.029,z],[.594,h-.029,z],[.59,h-.014,z],[0,h+.001,z],[-.59,h-.014,z]]),glass)
  for(const s of [-1,1]){
   rod([s*.791,.898+y,1.237],[0,.886+y,1.328],.016,black)
   rod([s*.662,.915+y,1.241],[s*.065,.917+y,1.312],.008,black)
  }
  block(0,.30,0,1.426,.283,3.98,black)
 }
 for(const s of [-1,1]){
  const pin=(x,h,z,xx,hh,zz,r,c)=>rod([s*x,h,z],[s*xx,hh,zz],r,c)
  // Continuous roof rails, black glazing seals and swept pillars.
  const rail=[[.835,.946+y,tail],[.819,1.028+y,tail+.09],[.777,F-.166,roofEnd-.184],[.731,F-.078,roofEnd],
   [.723,F-.037,(roofEnd-.35)*.5],[.73,F-.017,-.35],[.73,F-.047,.103],
   [.711,F-.105,.39],[.776,(F+.984+y)*.5-.086,.808],[.854,.89+y,1.25]]
  for(let i=1;i<rail.length;i++){
   const r=i<=2?(high?.052:.057):i>=8?.036:i===3?.041:.019
   const a=rail[i-1],b=rail[i]
   pin(...a,...b,r+.009,black)
   pin(a[0]+.011,a[1]+.007,a[2],b[0]+.011,b[1]+.007,b[2],r,null)
  }
  // Close the C pillar with a solid swept sail panel below the weather strip.
  loft([[tail,.813,.951+y],[tail+.142,.837,1.062+y],[roofEnd-.193,.799,F-.157],[roofEnd-.051,.754,F-.071]].map(([z,x,h])=>
   [[s*.771,.91+y,z],[s*.871,.938+y,z],[s*x,h,z],[s*(x-.084),h-.004,z]]).map(r=>s===1?r:r.reverse()),null)
  pin(.877,.918+y,-.327,.731,F-.039,-.364,.048,0x141b20)
  if(high)pin(.863,.937+y,-1.209,.736,F-.084,-1.19,.031,black)
  if(!far){
   pin(.852,.945+y,tail,.884,.901+y,-.323,.011,alloy)
   pin(.884,.901+y,-.323,.854,.879+y,1.255,.011,alloy)
   pin(.852,.932+y,tail,.884,.889+y,-.323,.009,black)
   pin(.884,.889+y,-.323,.854,.867+y,1.255,.009,black)
   if(high){
    pin(.609,F+.022,roofEnd+.03,.609,F+.033,.24,.026,0x657178)
    for(const z of [roofEnd+.1,-.43,.165])block(s*.609,F+.012,z,.055,.07,.13,black)
   }
   for(const z of [-1.031,-.328,.964]){
    const [,b,t,w]=section(z)
    const a=z<-.5?-.039:z>0?.034:-.016
    pin(w*1.001,t-.101,z,w*1.004,t-.17,z+a*.37,.0042,0x424649)
    pin(w*1.004,t-.17,z+a*.37,w*.987,.356,z+a,.0042,0x55595b)
    pin(w*.987,.356,z+a,w*.99,.235,z+a*.5,.0042,0x545458)
    pin(w,t-.101,z,w*.936,t-.039,z,.0044,0x424649)
   }
   pin(.931,.267,-.999,.936,.267,1,.012,0x52575a)
   for(const z of [-.884,-.151]){
    round(.935*s,.797+y,z,.034,.059,.223,0x555c60)
    block(.95*s,.802+y,z,.028,.035,.194,alloy)
   }
   for(const z of axles){
    for(let j=0;j<10;j++){
     const a=j*Math.PI/10,b=(j+1)*Math.PI/10
     const lip=a=>{const v=z+.381*Math.cos(a);return [section(v)[3]*.981,.339+.38*Math.sin(a),v]}
     pin(...lip(a),...lip(b),high?.024:.014,high?0x22282d:0x4c5053)
    }
   }
   pin(.865,1.02+y,.793,.985,1.044+y,.751,.032,black)
   round(1.038*s,1.046+y,.741,.258,.13,.186,black)
   round(1.04*s,1.072+y,.759,.263,.106,.168,null)
   block(1.04*s,1.042+y,.653,.166,.064,.014,0x8e9da2,0,s*.25)
   pin(.64,.846+y,1.414,.59,.808+y,1.82,.005,0x777b80)
   pin(.59,.808+y,1.82,.511,.739+y,2.074,.005,0x777b80)
   bezel(.668*s,.333,2.206,.276,.149,.093,black,.528*s)
   bezel(.673*s,.315,2.252,.221,.019,.024,alloy,.528*s)
   bezel(.674*s,.358,2.246,.209,.015,.017,0x49525c,.528*s)
  }
  block(.911*s,.208,0,.037,.075,1.952,high?black:0x484f54)
  // Tapered projector housing and a continuous daytime running light.
  const lens=[[.347,.657,2.281,.11],[.475,.667,2.273,.133],[.606,.68,2.249,.121],[.747,.691,2.175,.083],[.818,.695,2.075,.026]]
  function strip(offset,depth,height,c){
   const rows=lens.map(([x,a,z,h])=>[[s*x,a+offset-h*height,z-.028+depth],[s*x,a+offset-h*height,z+depth],
    [s*x,a+offset+h*height,z+depth],[s*x,a+offset+h*height,z-.028+depth]].map(([u,b,v])=>[u,b+y,v]))
   loft(s===1?rows.reverse():rows,c)
  }
  strip(-.021,.0,.56,black)
  strip(-.024,.009,.39,0x455564)
  strip(.018,.018,.092,led)
  for(let j=0;j<3;j++){
   const x=.452+j*.086,z=2.295-j*.016
   bezel(x*s,.625+y+j*.008,z,.071,.051,.029,0xc4d4d9,s*.18)
   bezel(x*s,.625+y+j*.008,z+.017,.045,.031,.017,0x7a9baa,s*.18)
  }
  bezel(.611*s,.733+y,-2.235,.554,.128,.086,0x7c0f19,-s*.35)
  bezel(.612*s,.75+y,-2.278,.526,.033,.025,0xe22c23,-s*.35)
  if(!far)bezel(.612*s,.45,-2.253,.19,.036,.03,0x921e1a,-s*.32)
 }
 bezel(0,.451+y*.69,2.254,high?1.208:1.079,high?.441:.319,.087,0x171d21)
 for(let j=0;j<(high?8:6);j++)bezel(0,.329+j*.046+y*.30,2.301,1.044-j*.016+(high?.09:0),.012,.012,0x414a51)
 if(high)for(let j=-6;j<=6;j++)block(j*.081,.53,2.309,.014,.309,.011,0x414950)
 bezel(0,.642+y,2.275,.735,.077,.038,black)
 bezel(0,.657+y,2.297,.68,.015,.009,alloy)
 bezel(0,.651+y,2.31,.11,.053,.013,0xc4c9c6)
 bezel(0,.652+y,2.318,.086,.032,.01,black)
 bezel(0,.758+y,-2.301,.78,.041,.021,0x8b2425)
 for(const s of [-1,1])registration(block,bezel,.473+y*.3,2.331,s,false)
 bezel(0,.292,-2.241,1.489,.132,.074,black)
 return finish()
}

// Keep the reflective window layer in the shared trim draw. MeshStandardMaterial
// uses the filtered site HDR for the specular lobe. Mask the tyres and glass
// independently, so that only lenses illuminate when the sky changes.
export function roadside(sh,map,night){
 sh.uniforms.neighbourhood={value:map}
 sh.uniforms.streetTime=night
 sh.vertexShader='varying vec3 localPoint;varying float streetRow;\n'+sh.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
  localPoint=position;streetRow=.0;
  #ifdef USE_INSTANCING
   streetRow=step(350.,instanceMatrix[3].x);
  #endif`)
 sh.fragmentShader=`
  uniform sampler2D neighbourhood;
  varying vec3 localPoint;varying float streetRow;
  uniform float streetTime;
  vec3 viewAround(vec3 r){
   vec3 a=abs(r);
   float face;
   vec2 uv;
   if(a.x>=a.z&&a.x>=a.y){
    face=r.x>0.?0.:1.;uv=vec2(sign(r.x)*r.z,r.y)/a.x;
   }else if(a.y>=a.z){
    face=r.y>0.?2.:3.;uv=vec2(-r.x,-sign(r.y)*r.z)/a.y;
   }else{
    face=r.z>0.?4.:5.;uv=vec2(-sign(r.z)*r.x,r.y)/a.z;
   }
   // Derivatives across cube-face boundaries are discontinuous. Limit
   // mip selection using the reflected direction before face projection.
   float lod=clamp(log2(max(.01,117.*max(length(dFdx(r)),length(dFdy(r))))),.18,2.1);
   vec3 light=textureLod(neighbourhood,(vec2(face,1.-streetRow)+.5+uv*.49)/vec2(6.,2.),lod).rgb;
   return light*mix(vec3(1.),vec3(.053,.081,.143),streetTime);
  }
 `+sh.fragmentShader
}
export function carPaint(night,map){
 const m=new T.MeshStandardMaterial({metalness:.52,roughness:.243})
 m.onBeforeCompile=sh=>{
  roadside(sh,map,night)
  sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
   float fresnel=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);
   float edgeHeight=smoothstep(.12,.85,localPoint.y);
   vec3 coat=viewAround(r);
   outgoingLight*=mix(.61,1.,edgeHeight);
   outgoingLight+=coat*(.105+.418*fresnel);
   outgoingLight+=vec3(.064,.071,.079)*smoothstep(.04,.22,r.y)*(1.-streetTime)*(.6+fresnel);
   #include <opaque_fragment>`)
 }
 return m
}
export function trimMaterial(night,moving,map){
 const m=new T.MeshStandardMaterial({vertexColors:true,metalness:.36,roughness:.335})
 m.customProgramCacheKey=()=>moving?'roadOptics':'parkedOptics'
 m.onBeforeCompile=sh=>{
  roadside(sh,map,night)
  sh.fragmentShader=sh.fragmentShader
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    float windowTint=1.-step(.004,distance(diffuseColor.rgb,vec3(.01161,.04092,.07619)));
    float tyre=1.-step(.017,max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b));
    roughnessFactor=mix(mix(roughnessFactor,.84,tyre),.129,windowTint);`)
   .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
    metalnessFactor=mix(mix(metalnessFactor,.014,tyre),.60,windowTint);`)
   .replace('#include <opaque_fragment>',`
    vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
    vec3 glassLight=viewAround(ray);
    vec3 surface=outgoingLight*.35+(.22+.43*rim)*glassLight;
    // Soft horizon, dashboard and a shaded upper edge behind the tinted windscreen.
    float skyFill=smoothstep(-.08,.63,ray.y);
    float cab=step(5.,localPoint.z);
    float belt=mix(.961,2.12,cab);
    float dash=smoothstep(belt-.064,belt+.175,localPoint.y);
    float tint=1.-.32*smoothstep(mix(1.268,2.65,cab),mix(1.512,3.01,cab),localPoint.y);
    surface+=vec3(.012,.023,.029)*(.44+.67*skyFill)*(1.-streetTime)*dash;
    surface*=tint;
    surface+=vec3(.009,.012,.014)*smoothstep(.46,.93,abs(ray.x))*(1.-streetTime);
    surface+=vec3(.007,.013,.019)*(.6+.4*ray.y)*(1.-streetTime);
    surface=mix(surface,vec3(dot(surface,vec3(.29,.57,.14))),.22);
    surface*=vec3(.83,.944,1.);
    outgoingLight=mix(outgoingLight,surface,windowTint);
    ${moving?`float lens=step(.83,diffuseColor.r)*step(.90,diffuseColor.b);
    float tail=step(.35,diffuseColor.r)*(1.-step(.06,diffuseColor.g));
    outgoingLight+=lens*vec3(2.8,3.,3.3)*(.18+streetTime)+tail*vec3(1.9,.032,.012)*(.06+streetTime);`:''}
    #include <opaque_fragment>`)
 }
 return m
}

// cars.js 의 승용차 표면. 그림의 투명도가 도장이 보일 자리이고, 허리선 위의 나머지는 유리로 다룬다
export function carSkin(night,map,atlas,axles=null,arch=0){
 const m=new T.MeshStandardMaterial({metalness:.4,roughness:.3,side:axles?T.DoubleSide:T.FrontSide,shadowSide:T.BackSide})
 m.customProgramCacheKey=()=>'carSkin'+!!axles
 m.onBeforeCompile=sh=>{
  roadside(sh,map,night)
  sh.uniforms.carAtlas={value:atlas};sh.uniforms.carArch={value:new T.Vector3(...(axles||[0,0]),arch)}
  sh.vertexShader='attribute vec2 uv0;attribute float upper;attribute float lit;varying vec2 vCar;varying float vUpper,vLit;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCar=uv0;vUpper=upper;vLit=lit;')
  sh.fragmentShader='uniform sampler2D carAtlas;uniform vec3 carArch;varying vec2 vCar;varying float vUpper,vLit;\n'+sh.fragmentShader
   .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
    ${axles?`if(abs(localPoint.x)>.56&&min(distance(localPoint.zy,vec2(carArch.x,carArch.z)),distance(localPoint.zy,vec2(carArch.y,carArch.z)))<carArch.z+.024)discard;`:''}`)
   .replace('#include <color_fragment>',`vec4 art=texture2D(carAtlas,vCar);
    float coat=art.a;
    // 도장과 부품의 경계에서 섞인 흰색을 덜어 테두리가 비치지 않게 한다
    vec3 partTone=max(art.rgb-coat,0.);if(coat<.97)art.rgb=mix(partTone/max(.03,1.-coat),vec3(1.),step(.97,coat));
    float pane=(1.-coat)*step(.5,vUpper),part=(1.-coat)*(1.-step(.5,vUpper));
    #if defined(USE_COLOR)||defined(USE_INSTANCING_COLOR)
     vec3 skin=diffuseColor.rgb*vColor.rgb;
    #else
     vec3 skin=diffuseColor.rgb;
    #endif
    float lens=part*step(coat,.05)*smoothstep(.10,.32,max(art.r,max(art.g,art.b)))*step(.32,abs(localPoint.x));
    diffuseColor.rgb=partTone+coat*skin*(coat<.97?vec3(1.):art.rgb);`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(mix(.62,.16,lens),.34,coat);roughnessFactor=mix(roughnessFactor,.08,pane);')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=.46*coat;')
   .replace('#include <opaque_fragment>',`
    ${axles?'if(!gl_FrontFacing){gl_FragColor=vec4(.004,.0045,.005,1.);return;}':''}
    vec3 eyeward=normalize(vViewPosition);float facing=clamp(dot(normal,eyeward),0.,1.),grazing=pow(1.-facing,5.);
    vec3 ray=inverseTransformDirection(reflect(-eyeward,normal),viewMatrix),around=viewAround(ray);
    // 투명 도막은 정면에서 약하게, 비스듬할수록 거울처럼
    float gloss=coat*(.055+.80*grazing)+pane*(.075+.86*grazing)+lens*(.08+.6*grazing)+part*(1.-lens)*(.012+.12*grazing);
    outgoingLight*=mix(1.,.80+.20*smoothstep(.18,.8,localPoint.y),coat);
    outgoingLight=mix(outgoingLight,outgoingLight*.55,pane);
    outgoingLight+=around*gloss*1.25;
    vec3 white=art.rgb*step(.45,min(art.r,min(art.g,art.b)))*lens,red=art.rgb*step(.18,art.r)*(1.-step(.12,art.g))*part*step(localPoint.z,0.);
    outgoingLight+=vLit*(white*step(0.,localPoint.z)*(.35+8.*streetTime)+red*step(coat,.05)*(.10+3.4*streetTime));
    #include <opaque_fragment>`)
 }
 return m
}

// Cab-over rigid refrigerated lorry. Body and trim are reused at each bay.
export function tractor(delivery=false){
 const {loft,block,bezel,rod,round,finish}=kit()
 const silver=0x9ca7aa
 // Wrapped nose and cab corners. The lower edge clears the steer axle.
 const rings=[ [5.29,1.159,3.205],[5.38,1.221,3.31],[5.55,1.239,3.34],
  [7.58,1.24,3.31],[7.84,1.19,3.22],[8.011,1.103,3.13],[8.06,.918,3.02]]
 loft(rings.map(([z,w,h])=>[[-w+.074,1.02],[w-.074,1.02],[w,1.143],[w,1.89],[w*.995,2.91],
   [w*.975,h-.08],[w*.905,h],[0,h+.029],[-w*.905,h],[-w*.975,h-.08],[-w*.995,2.91],[-w,1.89],[-w,1.143]].map(([x,y])=>[x,y,z])),null)
 // Air dam and streamlined fairing over the driver.
 loft([[5.342,1.11,3.823],[5.689,1.09,3.811],[6.81,1.033,3.593],[7.61,1.001,3.34]].map(([z,w,h])=>
  [[-w,3.241],[w,3.241],[.95*w,h-.07],[.91*w,h],[0,h+.044],[-.91*w,h],[-.95*w,h-.07]].map(([x,y])=>[x,y,z])),null)
 block(0,.777,6.72,1.72,.47,2.38,0x232c2d)
 bezel(0,.735,7.994,2.43,.684,.329,null)
 bezel(0,.451,8.06,2.327,.148,.227,0x25343c)
 bezel(0,1.408,8.08,1.701,.988,.154,black)
 for(let j=0;j<6;j++){
  bezel(0,1.025+j*.149,8.165,1.52+j*.015,.073,.08,j===5?silver:0x445159)
  if(!j)for(let s of [-1,1])block(s*.414,1.42,8.16,.039,.954,.021,black)
 }
 bezel(0,1.421,8.205,.327,.18,.099,silver)
 bezel(0,1.421,8.251,.229,.105,.03,0x243640)
 bezel(0,.75,8.175,1.406,.251,.036,0x28353a)
 registration(block,bezel,.761,8.224,1,true)
 block(0,2.533,8.09,2.206,1.096,.112,black,-.138)
 block(0,2.544,8.145,2.112,.973,.094,glass,-.166)
 bezel(0,3.102,8.022,2.375,.121,.389,0x27353c)
 for(let j=-2;j<=2;j++)bezel(j*.49,3.15,8.112,.125,.039,.12,0xd99a55)
 for(let j=-7;j<=7;j++)block(.098*j,1.42,8.161,.018,.842,.038,0x20282e)
 for(let j=-3;j<=3;j++)block(.11*j,3.426,7.16,.046,.036,.39,0x697379,-.289)
 bezel(0,1.993,8.207,2.034,.042,.041,0x282e31)
 for(const s of [-1,1]){
  const pin=(a,b,r,c)=>rod([a[0]*s,a[1],a[2]],[b[0]*s,b[1],b[2]],r,c)
  block(1.24*s,2.43,7.126,.049,1.061,1.423,black)
  block(1.271*s,2.45,7.125,.024,.967,1.306,glass)
  block(1.289*s,2.462,7.523,.028,.971,.038,black)
  pin([1.254,1.184,6.294],[1.254,3.096,6.294],.014,0x53626c)
  for(let j=0;j<7;j++)block(1.236*s,1.93+.149*j,5.82,.026,.055,.44,0x4e5a63)
  block(s*1.25,1.716,6.555,.042,.081,.235,black)
  for(const z of [5.721,7.462])block(1.04*s,.815,z,.39,.454,.584,0x202831)
  for(let j=0;j<3;j++)block(1.12*s,.476+j*.198,7.47,.244,.062,.581,silver)
  pin([1.17,3.054,7.806],[1.544,3.021,7.971],.043,black)
  pin([1.544,3.021,7.971],[1.571,2.017,7.984],.031,black)
  pin([1.571,2.017,7.984],[1.184,1.87,7.851],.036,black)
  for(const [h,l] of [[2.684,.48],[2.246,.279]]){
   bezel(1.542*s,h,7.995,.252,l,.175,0x222b31,-s*.27)
   bezel(1.542*s,h,7.906,.224,l-.051,.031,alloy,-s*.27)
  }
  pin([.94,2.05,8.265],[.066,2.09,8.26],.022,black)
  pin([.78,2.012,8.2],[.46,2.072,8.264],.018,black)
  bezel(1.005*s,.838,8.16,.392,.341,.092,0x233344,.13*s)
  bezel(1.005*s,.871,8.211,.337,.161,.042,0x92a5b4,.13*s)
  for(let j of [-1,1])round(s*(1.007+j*.076),.873,8.231,.118,.112,.05,led)
  bezel(1.003*s,.723,8.228,.316,.037,.034,0xe79036,.13*s)
  bezel(.992*s,.538,8.171,.215,.063,.066,0xc5d4df)
  pin([1.197,1.166,5.36],[1.197,1.166,7.732],.051,0x343d44)
  for(let j=0;j<3;j++)block(1.115*s,.639+j*.164,1.259,.082,.082,2.245,silver)
  // Front fender, anti-slip cab footboards and wraparound side repeater.
  for(let j=0;j<12;j++){
   const a=j*Math.PI/12,b=(j+1)*Math.PI/12
   const arc=t=>[1.232,.548+.594*Math.sin(t),6.57+.594*Math.cos(t)]
   pin(arc(a),arc(b),.047,0x2b3033)
  }
  block(1.228*s,1.31,7.588,.04,.078,.18,0xd58336)
  for(let j=0;j<3;j++){
   block(1.253*s,.502+j*.197,7.48,.018,.023,.551,0x3a434b)
   block(1.24*s,1.196+j*.021,6.97,.018,.012,1.32,0x889699)
  }
  block(s*1.252,1.895,7.116,.055,.026,1.385,0x485057)
  block(s*1.263,1.535,7.264,.042,.072,.94,0x536265)
  if(delivery)continue
  block(.894*s,.834,-.925,.529,.567,1.863,0x858f90)
  for(const z of [-1.636,-.371])block(.93*s,.839,z,.55,.582,.086,0x34414a)
 }
 if(delivery){
  // Evaporator grille and inspection cover on the refrigerated box.
  block(0,3.792,4.226,1.97,.167,1.438,0xc2c8c9)
  block(0,3.867,4.226,1.83,.036,1.245,0x4c5659)
  for(let j=-8;j<=8;j++)block(j*.105,3.893,4.226,.056,.023,1.217,0x89989b)
  // A shorter insulated body with twin lockers, door hinges and marker lamps.
  block(0,2.451,2.53,2.492,2.62,5.176,0xcdd2d0)
  block(0,.862,3.51,2.06,.45,7.15,0x292e33)
  block(0,.614,-.102,2.385,.244,.128,0x40484b)
  block(0,.852,-.162,.53,.154,.026,0xd5aa42)
  block(0,2.449,-.086,.041,2.565,.046,0x323e43)
  for(const s of [-1,1]){
   for(const z of [-.028,5.092])block(s*1.239,2.459,z,.078,2.666,.081,silver)
   for(const y of [1.206,3.746])block(0,y,2.519,2.562,.085,5.272,0x889497)
   for(let m=0;m<12;m++){
    block(s*1.248,2.48,.23+m*.418,.013,2.43,.014,0xabb5b8)
    if(m%2)block(s*1.257,1.347,.09+m*.417,.015,.058,.37,m%4===1?0xcf8332:0xf3e9c0)
   }
   block(s*1.249,1.561,2.53,.018,.193,5.1,0x336963)
   block(s*.476,2.471,-.118,.053,2.495,.046,0x657078)
   for(const y of [1.45,2.34,3.53]){
    block(s*1.075,y,-.113,.33,.072,.083,0x737d83)
    block(s*.476,y,-.136,.156,.072,.069,silver)
   }
   block(s*.986,.856,-.128,.414,.19,.067,black)
   block(s*1.029,.864,-.176,.221,.126,.045,0xb62019)
   block(s*.854,.864,-.176,.099,.126,.045,0xd99938)
   block(s*1.06,.583,1.092,.39,.821,.06,0x23272b)
   block(s*.943,.773,3.539,.524,.58,1.85,0x687277)
  }
 }
 return finish()
}

// Prebuilt shared meshes avoid rebuilding every fastener in the browser.
// Use the procedural version on browsers without native decompression.
export async function vehicleLibrary(low){
 try{
  if(self.DecompressionStream){
   const file=await fetch('assets/districts/motors14.gz')
   if(!file.ok)throw Error('vehicle buffers')
   const bytes=await new Response(file.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
   const end=new DataView(bytes).getUint32(0,true)+4
   const data=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,end-4)))
   function model(name){
    const attr=(Type,[start,n],size,normalized=false)=>new T.BufferAttribute(new Type(bytes,start+end,n),size,normalized)
    return data[name].map(([p,n,c,i])=>{
     const g=new T.BufferGeometry()
     g.setAttribute('position',attr(Float32Array,p,3))
     g.setAttribute('normal',attr(Int16Array,n,3,true))
     if(c[1])g.setAttribute('color',attr(Uint16Array,c,3,true))
     g.setIndex(attr(Uint16Array,i,1));return g
    })
   }
   return {near:[model('sedan'),model('utility')],far:[model('farSedan'),model('farUtility')],
    wheel:model(low?'smallAlloy':'alloy')[0],tyre:model(low?'smallSteel':'steel')[0],cab:model('cab'),reefer:model('reefer')}
  }
 }catch(e){console.warn('Rebuilding vehicle meshes',e)}
 return {near:[saloon(false,low),saloon(true,low)],far:[saloon(false,low,true),saloon(true,low,true)],
  wheel:rim(low),tyre:rim(low,true),cab:tractor(),reefer:tractor(true)}
}
