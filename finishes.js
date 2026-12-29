// Additional finish on the GLB surfaces. These are local shading estimates,
// independent of the orientation of the environment light.
export function envelope(material,night,noise){
 const original=material.onBeforeCompile
 const sheet=/Alloy|Silver|Rail|Seam|METAL|ACCENT|SCREEN/.test(material.name)
 const masonry=/Limestone|Pad|ROOF/.test(material.name)
 const key=material.customProgramCacheKey()
 material.customProgramCacheKey=()=>key+'-envelope-'+sheet+'-'+masonry
 material.onBeforeCompile=function(sh,renderer){
  original.call(this,sh,renderer)
  sh.uniforms.dark=night;sh.uniforms.grit={value:noise}
  sh.vertexShader='varying vec3 finishPoint;\n'+sh.vertexShader.replace('#include <project_vertex>',
   '#include <project_vertex>\n vec4 fpLocal=vec4(transformed,1.);\n #ifdef USE_INSTANCING\n fpLocal=instanceMatrix*fpLocal;\n #endif\n finishPoint=(modelMatrix*fpLocal).xyz;')
  sh.fragmentShader='varying vec3 finishPoint; uniform sampler2D grit; uniform float dark;\n'+sh.fragmentShader
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    vec3 fp=finishPoint;
    vec2 faceUV=vec2(fp.x+fp.z,fp.y);
    vec2 coarse=faceUV*vec2(.107,.041);
    float weather=texture2D(grit,coarse).r-.64;
    float hairline=texture2D(grit,faceUV*vec2(.24,3.6)).r-.66;
    ${sheet?`
    // Rolled metal with fine horizontal brushing and small panel differences.
    float panel=floor(fp.y/3.);
    float coat=fract(sin(panel*31.4+2.65)*123.56);
    roughnessFactor=clamp(roughnessFactor+.30*weather+.53*hairline+.08*(coat-.5),.16,.78);
    diffuseColor.rgb*=.97+.06*coat+.26*weather+.36*hairline;
    `:''}
    ${masonry?`
    vec3 surfN=abs(normalize(cross(dFdx(fp),dFdy(fp))));
    vec2 masonryUV=surfN.y>.7?fp.xz:faceUV;
    vec2 mGrid=masonryUV/vec2(2.4,1.96);
    vec2 mDist=abs(fract(mGrid+.5)-.5);
    vec2 mFade=max(fwidth(mGrid),vec2(.001));
    vec2 mJoint=(1.-smoothstep(vec2(.0014),.002+mFade,mDist))*min(vec2(1.),.008/mFade);
    float patina=texture2D(grit,masonryUV*.36).r-.67;
    float batch=fract(sin(dot(floor(mGrid),vec2(42.23,71.62)))*571.);
    diffuseColor.rgb*=(.96+.075*batch+.19*patina)*(1.-.56*max(mJoint.x,mJoint.y));
    `:''}`)
   .replace('#include <opaque_fragment>',`
    // Contact falloff along the plinth, inside corners, behind the lobby
    // roof, beneath the hall louvers and around roof service skids.
    vec3 Nw=normalize(normal*mat3(viewMatrix));
    float wallSide=1.-abs(Nw.y);
    float ao=1.-wallSide*(.31*exp(-max(0.,fp.y-.6)*.54)+.11*exp(-fp.y*.1));
    float corner=max(0.,min(abs(fp.x-15.1),abs(fp.x+39.1)));
    float lobby=step(-40.,fp.x)*step(fp.x,16.);
    float flank=smoothstep(7.9,10.,fp.z)*(1.-smoothstep(24.,29.,fp.z));
    ao*=1.-flank*.36*exp(-.5*corner)*exp(-.22*max(0.,fp.z-10.))*(1.-smoothstep(15.6,17.,fp.y));
    ao*=1.-.51*lobby*exp(-.64*abs(fp.y-16.15)-.45*abs(fp.z-9.6));
    if(fp.x>58.&&fp.x<144.&&fp.z<37.&&fp.z>-73.){
     float edge=abs(abs(fp.z+18.)-52.8);
     float opening=abs(mod(fp.x-59.,14.)-7.);
     float reveal=1.-smoothstep(.015,.94,abs(opening-5.9));
     float eave=exp(-max(0.,3.76-mod(fp.y,4.))*2.6)*step(mod(fp.y,4.),3.76);
     ao*=1.-(.38*reveal+.21*eave)*exp(-edge*1.13)*wallSide;
     if(fp.y>35.3){
      vec2 rack=abs(mod(fp.xz-vec2(66.,-37.),vec2(14.,16.))-vec2(7.,8.));
      float skirt=length(max(vec2(0.),rack-vec2(4.88,4.46)));
      ao*=1.-.58*exp(-skirt*.96-abs(fp.y-35.42)*1.36)*smoothstep(-44.,-35.,fp.z);
     }
    }
    // Approximate light returned by the paving and by the facing facade.
    float facing=smoothstep(22.,31.,fp.x)*(1.-smoothstep(59.,66.,fp.x))*(1.-smoothstep(34.,43.,fp.z));
    float court=wallSide*exp(-abs(fp.y)*.096);
    vec3 spill=(vec3(.13,.107,.075)*court+vec3(.057,.070,.074)*abs(Nw.x)*facing)*(1.-dark);
    float glow=exp(-abs(fp.z-34.89)*.91)*step(62.,fp.x)*step(fp.x,140.)*(1.-smoothstep(33.,36.,fp.y));
    spill+=vec3(.052,.049,.042)*glow*dark*dark;
    outgoingLight=(outgoingLight+diffuseColor.rgb*spill)*max(.26,ao);
    #include <opaque_fragment>`)
 }
}

export function fittings({inst,steel,low,cylinder}){
 // Recessed metal grille on the solid side of the gateway pier
 for(let k=0;k<20;k++)
  inst(steel,28.57+k*.15,14.75,29.484,.073,5.42,.15,0x596874,.24)
 for(const h of [12.01,14.75,17.49])
  inst(steel,30,h,29.54,3.08,.065,.125,0x819097)
 // Connect the risers, provide a guard rail and joints at top of each tank.
 for(const [cx,cz,count] of [[-105,-9,4],[100,76,5]]){
  for(let k=0;k<count;k++){
   const x=cx+(k-(count-1)*.5)*13,z=cz+14
   for(let i=0;i<16;i++){
    const a=i*Math.PI/8,c=Math.cos(a),s=Math.sin(a)
    const rail=(h,w,l)=>inst(steel,x+c*3.68,h,z+s*3.68,w,l,.065,0xadb3b3,-a-Math.PI/2,undefined,false)
    rail(14.87,.06,1.22);rail(15.45,1.47,.071);rail(14.97,1.47,.054)
    if(!low&&i%2===0)inst(steel,x+c*3.723,7.68,z+s*3.723,.04,12.28,.036,0x81888a,-a)
   }
   for(const j of [-1,1]){
    const a=x+2.18*j
    inst(steel,a,12.1,z-3.74,.35,3.94,.35,0x939ea2,0,cylinder)
    inst(steel,a,13.93,z-2.96,.37,.37,1.8,0xb3b9b8)
   }
   for(const zz of [cz-15,cz-3]){
    const r=3.13
    for(let i=0;i<(low?8:20);i++){
     const a=i*Math.PI/(low?8:20)
     inst(steel,x,14.58,zz,r*2,.04,.042,0x798186,a,undefined,false)
    }
    for(let i=0;i<12;i++){
     const a=i*Math.PI/6
     inst(steel,x+Math.cos(a)*1.69,14.49,zz+Math.sin(a)*1.69,2.41,.055,.54,0x414a52,-a-.19,undefined,false)
    }
   }
  }
 }
 for(let k=0;k<5;k++){
  const x=73+k*14
  for(const z of [-29,-13,3,19]){
   for(const s of [-1,1]){
    inst(steel,x+s*4.79,36.3,z,.29,.26,8.55,0x9fa5a5)
    for(const d of [-3,0,3])inst(steel,x+s*4.65,36.05,z+d,.31,1.19,.34,0x727a80)
   }
   for(const t of [-3.2,-1.6,0,1.6,3.2])for(const side of [-1,1])
    inst(steel,x+t,37.26,z+4.5*side,.056,2.01,.08,0x94a1aa,0,undefined,false)
  }
 }
}
