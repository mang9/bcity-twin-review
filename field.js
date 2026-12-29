import * as T from './vendor/three.module.min.js'

export async function cuts(){
 if(!globalThis.DecompressionStream)return null
 const f=await fetch('assets/field/relief16.gz')
 if(!f.ok)throw new Error('Golf terrain')
 const data=new Int8Array(await new Response(f.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
 if(data.length!==3200*1920)throw new Error('Incomplete golf terrain')
 return data
}
// The base heights remain unchanged. Subdivide cells at the bunkers
// and cart tracks, sharing edge vertices to carry the lip over grid seams.
export function contours(data,axis,heights,low){
 const n=axis.length
 function delta(x,z){
  if(!data||x< -280||x>=1319.5||z< -790||z>=169.5)return 0
  const a=(x+280)*2,b=(z+790)*2,i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j,k=j*3200+i
  return .01*((1-v)*(data[k]*(1-u)+data[k+1]*u)+v*(data[k+3200]*(1-u)+data[k+3201]*u))
 }
 const levels=new Uint8Array(n*n)
 if(data)for(let j=1;j<n;j++)for(let i=1;i<n;i++){
  const x=axis[i-1],z=axis[j-1]
  if(axis[i]<-280||x>1320||axis[j]<-790||z>170)continue
  let high=0
  for(let a=x;a<=axis[i];a+=2)for(let b=z;b<=axis[j];b+=2)high=Math.max(high,Math.abs(delta(a,b)))
  levels[j*n+i]=high>.089?2:high>.008?1:0
 }
 function refine(pts,idx,uv){
  const edges=new Map()
  let base=pts.length/3
  for(let j=1;j<n;j++)for(let i=1;i<n;i++){
   const k=j*n+i,mode=levels[k]
   if(!mode){idx.push(k-n-1,k-1,k,k-n-1,k,k-n);continue}
   const x0=axis[i-1],z0=axis[j-1],W=axis[i]-x0,H=axis[j]-z0
   const step=mode===2?(low?2:1):4,nx=Math.ceil(W/step),nz=Math.ceil(H/step)
   const h0=heights[k-n-1],hu=heights[k-n],hv=heights[k-1],h1=heights[k]
   // The original diagonal fixes the height along all four sides.
   const point=(a,b)=>{
    const u=a/nx,v=b/nz,x=x0+W*u,z=z0+H*v
    const outer=!a||a===nx||!b||b===nz,tag=(x+5000)*40000+z*2
    if(outer&&edges.has(tag))return edges.get(tag)
    let lift=delta(x,z)
    if(outer){
     const vertical=!a||a===nx,adjacent=vertical?levels[k+(a===0?-1:1)]:levels[k+(b===0?-n:n)]
     if(!adjacent)lift=0
     else if(adjacent<mode){
      const scale=4,s=vertical?z:x,start=vertical?z0:x0,lo=start+scale*Math.floor((s-start)/scale),f=(s-lo)/scale
      lift=vertical?T.MathUtils.lerp(delta(x,lo),delta(x,lo+scale),f):T.MathUtils.lerp(delta(lo,z),delta(lo+scale,z),f)
     }
    }
    const height=h0*(1-Math.max(u,v))+hu*Math.max(0,u-v)+hv*Math.max(0,v-u)+h1*Math.min(u,v)
    const id=base++
    pts.push(x,height+lift-.12,z);uv.push(x/502,-z/502)
    if(outer)edges.set(tag,id)
    return id
   }
   const row=new Int32Array(nx+1)
   for(let b=0;b<=nz;b++){
    let prev=0
    for(let a=0;a<=nx;a++){
     const cur=point(a,b)
     if(a&&b)idx.push(prev,row[a-1],cur,prev,cur,row[a])
     prev=row[a];row[a]=cur
    }
   }
  }
 }
 return {refine,delta}
}

export function fieldMaps(load){
 const field={}
 for(const key of ['grass','earth','grit','meadow','lips','walks','linen']){
  const local=['meadow','lips','walks'].includes(key)
  const map=load('field/'+key+(local?(key==='lips'||key==='walks'?'.png?v=7':'.png'):'.webp'))
  map.colorSpace=T.NoColorSpace;map.anisotropy=local?2:4
  if(local)map.wrapS=map.wrapT=T.ClampToEdgeWrapping
  field[key]={value:map}
 }
 return field
}
const terrainHeader=`
uniform sampler2D turfDetail,earthDetail,sandDetail,meadowMap,lipsMap;
`
export function linksMaterial(sh,field){
 Object.assign(sh.uniforms,{turfDetail:field.grass,earthDetail:field.earth,sandDetail:field.grit,
  meadowMap:field.meadow,lipsMap:field.lips})
 sh.fragmentShader=terrainHeader+sh.fragmentShader.replace('#include <normal_fragment_maps>',`
 #include <normal_fragment_maps>
 normal=normalize(normal+mat3(viewMatrix)*vec3(microN.x,0.,-microN.y));`)
}
export const linksSurface=`
   vec2 p=(terrainXZ+vec2(280.,790.))/vec2(1600.,960.);
   vec2 microN=vec2(0.);
   float noise=texture2D(map,terrainXZ/34.).g;
   float meadow=(1.-smoothstep(.05,4.,landY))*(1.-smoothstep(.88,1.09,length((terrainXZ-vec2(292.,535.))/vec2(962.,1330.))));
   meadow=max(meadow,(1.-smoothstep(.05,4.,landY))*(1.-smoothstep(150.,290.,length(terrainXZ-vec2(-510.,-235.)))));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.048,.070,.032)*(.86+.99*noise),meadow*.84);
   float golf=0.;
   if(all(greaterThan(p,vec2(0.)))&&all(lessThan(p,vec2(1.)))){
    vec3 field=texture2D(meadowMap,vec2(p.x,1.-p.y)).rgb;
    vec3 lip=texture2D(lipsMap,vec2(p.x,1.-p.y),-.23).rgb;
    vec4 c=texture2D(terrainCover,p);
    float cover=field.r;golf=cover;
    float far=smoothstep(55.,360.,length(vViewPosition));
    // Three frequencies of variation, locally stretched down the fall line.
    mat2 spin=mat2(.798,.603,-.603,.798);
    vec3 tufts=texture2D(turfDetail,terrainXZ/2.7).rgb-.5;
    vec3 grit=texture2D(sandDetail,terrainXZ/2.24).rgb-.5;
    vec3 turfB=texture2D(earthDetail,spin*terrainXZ/3.78).rgb-.5;
    vec3 stains=texture2D(earthDetail,terrainXZ/54.).rgb-.5;
    float swale=(texture2D(turfDetail,spin*terrainXZ/236.).b-.5);
    float grain=tufts.b*.94+turfB.b*.41;
    float flow=clamp(swale*.8+stains.b*.61+noise*.36,-.37,.46);
    float fine=grain*.8+grit.b*.53;
    float sd=(lip.r-.5)*8.+fine*.205+stains.b*.27;
    float rd=(lip.g-.5)*8.+fine*.45+stains.b*.57;
    float fringe=.87*field.g+.13*c.r;
    float shortGrass=smoothstep(.24,.76,c.r+flow*.27+grain*.22);
    float green=smoothstep(.19,.86,c.g+flow*.18+fine*.095);
    float soil=smoothstep(-1.07,.53,rd);
    float road=smoothstep(-.14,.43,rd);
    float sand=smoothstep(-.065-.3*far,.1+.26*far,sd);
    // The rough, first cut and green share a grain and an irregular boundary.
    float row=sin(dot(terrainXZ,vec2(.455,.263))+.37*flow);
    float mowing=1.+.031*tanh(2.7*row)*shortGrass;
    vec3 rough=mix(vec3(.034,.056,.020),vec3(.080,.100,.040),clamp(.39+flow*1.38+grain*.53,.0,1.));
    vec3 turf=mix(rough,vec3(.062,.096,.032),.76*fringe);
    turf=mix(turf,vec3(.074,.116,.038)*mowing,shortGrass*.86);
    turf=mix(turf,vec3(.104,.152,.054),green*.91);
    turf*=clamp(.953+.6*flow+grain*mix(1.06,.37,max(green,shortGrass))+.17*stains.b,.38,1.41);
    vec3 baseGrass=mix(diffuseColor.rgb,turf,cover);
    float contact=1.-.62*field.b;
    // A raked sand bed, damp inner toe and a dark cut turf edge.
    float rake=sin(terrainXZ.x*63.+terrainXZ.y*17.+2.4*stains.b);
    vec3 bed=mix(vec3(.225,.153,.084),vec3(.438,.364,.233),smoothstep(.0,1.24,sd));
    bed*=clamp(1.+1.36*grit.b+.26*stains.b+flow*.19+.023*rake*(1.-smoothstep(7.,22.,length(vViewPosition))),.43,1.47);
    float cut=1.-.42*exp(-8.*sd*sd);
    // A cart track has two worn runs and a cooler, mossy shoulder.
    float rut=1.-smoothstep(.05,.49,abs(rd-.89));
    float median=smoothstep(1.05,1.76,rd+flow*.47);
    vec3 dust=mix(vec3(.099,.091,.048),vec3(.226,.178,.116),.52*road+.38*rut);
    dust=mix(dust,turf,.17*median);
    dust*=clamp(1.+grit.b*1.46+turfB.b*.51+.41*stains.b+flow*.27,.4,1.49);
    baseGrass=mix(baseGrass,dust,soil*clamp(.79+.36*flow,.53,.94)*lip.b);
    baseGrass=mix(baseGrass,bed,sand*lip.b);
    baseGrass*=mix(1.,cut,lip.b)*contact;
    microN=mix((tufts.rg*.95+turfB.rg*.63)*cover*(1.-.52*green),grit.rg*1.33,max(soil,sand)*lip.b)*(1.-far);
    diffuseColor.rgb=baseGrass;
   }
   diffuseColor.rgb*=.937+.68*noise;
`
