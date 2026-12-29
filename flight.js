import * as T from './vendor/three.module.min.js'

// Terrain and parcels use identical world-space coordinates, independent of
// the camera. The contact map includes only fixed edges and tree locations.
export function groundLight(load,night){
 const shade=load('districts/streets.webp'),grain=load('noise.webp')
 for(const t of [shade,grain])t.colorSpace=T.NoColorSpace
 shade.flipY=false;shade.wrapS=shade.wrapT=T.ClampToEdgeWrapping
 return (material,kind='land')=>{
  const prev=material.onBeforeCompile
  material.customProgramCacheKey=()=>kind+prev.toString()
  material.onBeforeCompile=(sh,renderer)=>{
   prev.call(material,sh,renderer)
   sh.uniforms.siteSky=night;sh.uniforms.siteAO={value:shade};sh.uniforms.siteGrain={value:grain}
   sh.vertexShader='varying vec3 siteP;\n'+sh.vertexShader.replace('#include <project_vertex>',`
    vec4 localPos=vec4(transformed,1.);
    #ifdef USE_INSTANCING
     localPos=instanceMatrix*localPos;
    #endif
    siteP=(modelMatrix*localPos).xyz;
    #include <project_vertex>`)
   sh.fragmentShader='varying vec3 siteP;uniform float siteSky;uniform sampler2D siteAO,siteGrain;\n'+sh.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 groundUV=(siteP.xz+vec2(672.,896.))/vec2(2048.,2560.);
    vec3 layers=texture2D(siteAO,groundUV).rgb;
    float siteShadow=layers.r;
    float canopyShadow=mix(layers.g,layers.b,smoothstep(0.,.46,siteSky));
    float visibility=(1.-smoothstep(.5,1.,siteSky))*(1.-smoothstep(.8,2.,siteP.y));

    float grassGrain=texture2D(siteGrain,siteP.xz/240.).r-.65;
    float cloud=texture2D(siteGrain,siteP.xz/1320.).r-.65;
    float high=smoothstep(65.,360.,cameraPosition.y);
    float aoL=mix(1.,siteShadow,(.47+high*.53)*(1.-smoothstep(.55,1.6,siteP.y)));
    ${kind==='water'?`
     float shallow=1.-smoothstep(.58,.98,siteShadow);
     diffuseColor.rgb=mix(vec3(.018,.062,.068),vec3(.041,.121,.108),.5+grassGrain+.55*shallow);
     diffuseColor.rgb*=.92+cloud*.38+grassGrain*.19;
    `:kind==='lawn'?`
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.078,.100,.044),.57);
     diffuseColor.rgb*=clamp(1.+vec3(.84,.52,.35)*grassGrain+cloud*.73,.45,1.48);
    `:kind==='road'?`
     float tracks=cos(vMapUv.x*40.2)*.045+cos(vMapUv.x*20.1)*.041;
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.56,.14)))*vec3(.90,1.,1.11),.72+high*.2)*(.97+tracks+.19*grassGrain);
    `:`
     diffuseColor.rgb*=1.+.48*cloud+.31*grassGrain;
    `}
    diffuseColor.rgb*=mix(vec3(1.),vec3(.19,.24,.32),visibility*(1.-canopyShadow));
    diffuseColor.rgb*=mix(.99,max(.20,aoL),${kind==='road'?'.36':'.99'});
    `)
  }
  return material
 }
}

// One instanced draw for forest stands and tree crowns in streets and gardens.
// Each crown has a fixed 3D position. The canopy pitches towards the camera,
// with the original side branches remaining visible in low-altitude views.
export function crowns(scene,load,raw,trees,height,night,low,hills){
 const data=new Int16Array(raw),a=[],b=[]
 for(let i=0;i<data.length;i+=low?14:7){
  const x=data[i]*.1,z=data[i+1]*.1,y=data[i+2]*.1,h=data[i+3]*.01,r=data[i+4]*.0061
  const c=data[i+5]*.001,k=data[i+6]*.001
  a.push(x,y+h*.527,z,r*1.135)
  b.push(c,k,h,Math.floor(i/7)%12)
 }
 for(let i=0;i<trees.length;i++){
  const [x,z,h]=trees[i],y=height(x,z)
  if(y>1.7&&h>15||h>22)continue
  const f=.76+.24*Math.sin(i*148.4)
  a.push(x,y+h*.69,z,-h*(.419+.077*Math.cos(27.1*i)))
  b.push(f,0,h,i%12)
 }
 const mesh=new T.InstancedBufferGeometry()
 mesh.copy(new T.PlaneGeometry(2,2))
 mesh.instanceCount=a.length/4
 mesh.setAttribute('centreRad',new T.InstancedBufferAttribute(new Float32Array(a),4))
 mesh.setAttribute('hue',new T.InstancedBufferAttribute(new Float32Array(b),4))
 const tops=load('districts/boughs14.webp')
 tops.colorSpace=T.NoColorSpace;tops.anisotropy=1
 const mat=new T.ShaderMaterial({
  uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),tops:{value:tops},hillLight:{value:hills},night},fog:true,
  vertexShader:`
   #include <fog_pars_vertex>
   attribute vec4 centreRad,hue;
   uniform sampler2D hillLight;
   uniform float night;
   varying vec4 q;
   varying vec3 colour;
   varying vec2 axis;
   varying vec3 response;
   void main(){
    vec3 delta=cameraPosition-centreRad.xyz;
    float dist=max(.001,length(delta));
    float wild=step(0.,centreRad.w);
    float radius=abs(centreRad.w)*mix(max(smoothstep(42.,176.,cameraPosition.y),smoothstep(.50,.80,delta.y/dist)*smoothstep(22.,46.,dist)),smoothstep(65.,198.,dist),wild);
    vec3 dir=delta/dist;
    vec3 across=normalize(vec3(dir.z+.00001,0.,-dir.x)),up=cross(dir,across);
    vec3 field=texture2D(hillLight,centreRad.xz/6144.+.5).rgb;
    float phase=fract(dot(centreRad.xz,vec2(.3171,.54487)));
    float conifer=1.-step(1.,mod(hue.w,4.));
    float topView=smoothstep(.29,.85,dir.y);
    float h=mix(min(.548*hue.z,1.75*abs(centreRad.w)),abs(centreRad.w)*.99,topView);
    h*=radius/max(.001,abs(centreRad.w));
    // Retain the crown diameter at the skyline. A narrower, detached
    // sprite would read as a black speck against the distant terrain.
    vec3 point=centreRad.xyz+radius*across*position.x*(.86+.37*phase)+h*up*position.y;
    vec4 mvPosition=viewMatrix*vec4(point,1.);
    gl_Position=projectionMatrix*mvPosition;
    vec2 texUV=vec2(mix(uv.x,1.-uv.x,step(.51,phase)),uv.y);
    q=vec4((vec2(mod(hue.w,4.),5.-floor(hue.w/4.))+.017+.966*texUV)/vec2(4.,6.),position.xy);
    float sunset=smoothstep(.03,.46,night);
    vec3 sun=normalize(mix(vec3(1.2,1.,.505),vec3(-3.75,1.,1.33),sunset));
    axis=vec2(dot(across,sun),dot(up,sun));
    float exposed=mix(field.r,field.b,sunset);
    float warmth=clamp(field.g+.063*hue.y-.21*conifer+phase*.33-.10,0.,1.);
    vec3 woods=mix(vec3(.012,.033,.022),vec3(.061,.099,.026),warmth);
    vec3 garden=mix(vec3(.019,.043,.022),vec3(.073,.115,.022),phase);
    colour=mix(garden,woods,wild)*(.60+.42*hue.r)*mix(.94,.44+1.06*exposed*exposed,wild);
    colour+=vec3(.002,.004,.008)*(1.-exposed);
    colour=mix(colour,vec3(.014,.038,.025)+exposed*exposed*vec3(.021,.028,.002),smoothstep(1740.,3450.,dist)*wild*.55);
    colour*=mix(vec3(1.26,1.21,1.08),vec3(1.),smoothstep(0.,.46,night));
    response=vec3(topView,dot(dir,sun),smoothstep(1440.,3300.,dist)*wild);
    #include <fog_vertex>
   }`,
  fragmentShader:`
   #include <fog_pars_fragment>
   varying vec4 q;
   varying vec3 colour;
   varying vec2 axis;
   varying vec3 response;
   uniform sampler2D tops;
   uniform float night;
   void main(){
    // Bound the final mip so neighbouring atlas cells never leak into
    // branch gaps. Relight the projected depth against the actual sun.
    vec2 dx=dFdx(q.xy)*vec2(768.,1152.),dy=dFdy(q.xy)*vec2(768.,1152.);
    float lod=clamp(.5*log2(max(.01,max(dot(dx,dx),dot(dy,dy))))-.60,0.,4.9);
    vec4 side=textureLod(tops,q.xy,lod);
    vec4 top=textureLod(tops,q.xy-vec2(0.,.5),lod);
    vec4 tex=mix(side,top,response.x);
    if(tex.a<.39)discard;
    float sunset=smoothstep(.03,.46,night);
    vec2 normalXY=q.zw*.88;
    float sunlit=clamp(.50+dot(normalXY,axis)*.82+.39*response.y,0.,1.);
    float relief=.21+.76*tex.g+.76*tex.r;
    float leaf=relief*(.39+(.38+.71*tex.b)*sunlit)+.13*tex.b;
    leaf=mix(leaf,.96+.15*tex.r,response.z*.86);
    vec3 light=mix(vec3(1.,1.,1.03),vec3(1.13,.59,.33),sunset);
    light=mix(light,vec3(.105,.15,.28),smoothstep(.46,1.,night));
    gl_FragColor=vec4(colour*leaf*light,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
   }`
 })
 const o=new T.Mesh(mesh,mat);o.frustumCulled=false;scene.add(o)
 o.layers.enable(1);o.layers.enable(3)
 return o
}

// Chainages are measured on the same polylines as the street surfaces.
// Leave the junction box free of longitudinal paint.
export function markings(segments,cuts,w,inst,white,height){
 if(!cuts.length)return
 let length=0
 const lines=[]
 for(let i=1;i<segments.length;i++){
  const [x,z]=segments[i-1],dx=segments[i][0]-x,dz=segments[i][1]-z
  const len=Math.hypot(dx,dz)
  if(len<.02)continue
  lines.push({x,z,len,c:dx/len,s:dz/len,at:length});length+=len
 }
 const ink=0xf1eee0
 function stamp(at,offset,u,v,col){
  const run=lines.find(j=>at>=j.at&&at<j.at+j.len)
  if(!run)return
  const {x,z,c,s}=run,px=x+(at-run.at)*c-offset*s,pz=z+(at-run.at)*s+offset*c
  inst(white,px,height(px,pz)+.153,pz,u,.02,v,col,-Math.atan2(s,c),undefined,false)
 }
 for(const [at,edge] of cuts)for(const sign of [-1,1]){
  const start=at+sign*(edge+2.3)
  if(start<6||start>length-6||cuts.some(([p,q])=>p!==at&&Math.abs(start-p)<q+3))continue
  for(let a=-w/2+1.07;a<w/2-.7;a+=1.13)stamp(start,a,3.64,.55,ink)
  stamp(start+sign*2.86,-sign*w*.25,.39,w*.44,ink)
 }
}

// The plan splits the stream at deck rights of way. Stitch the paired bank
// vertices below road level in 3D only. Retain all original parcel rings.
const passages=[
 [30,22,26,34,0,4], [34,30,33,27,8,11], [38,0,1,34,20,21],
 [27,4,5,49,31,32], [49,47,48,74,13,14]
]
export function streamLinks(data){
 return passages.map(([a,i,j,b,k,l])=>[
  ...data.parcels[a].slice(i,j+1),...data.parcels[b].slice(k,l+1)
 ])
}
export function acrossStream(parcel,end){
 return passages.some(([a,i,j,b,k,l])=>
  (parcel===a&&i<end&&end<=j)||(parcel===b&&k<end&&end<=l))
}

export function within(x,z,pts){
 let inside=false
 for(let i=0,j=pts.length-1;i<pts.length;j=i++){
  const [u,v]=pts[i],[a,b]=pts[j]
  if((v>z)!==(b>z)&&x<(a-u)*(z-v)/(b-v)+u)inside=!inside
 }
 return inside
}
