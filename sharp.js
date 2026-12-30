// 움직일 때와 멈췄을 때 선명도를 따로 쓴다. 화면(canvas) 크기는 모니터 선명도 그대로 두고,
// 장면은 크기가 다른 그림판에 그린 뒤 화면에 옮긴다(화면 크기를 바꾸면 그때마다 0.4초쯤 멈춘다).
// 멈춘 동안에는 점 하나보다 작게 조금씩 어긋나게 그린 여러 장을 합친다. 가는 창틀과 난간이 끊기지 않고,
// 계단 보정(메모리 300MB)을 따로 하지 않아도 된다. 차와 사람은 주변 색 범위로 눌러 잔상이 남지 않게 한다.
import * as T from './vendor/three.module.min.js'
const halton=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b)}return r}
const STEPS=Array.from({length:16},(_,i)=>[halton(i+1,2)-.5,halton(i+1,3)-.5])
export function scaler(renderer,samples=4){
 const camera=new T.OrthographicCamera(-1,1,1,-1,0,1),scene=new T.Scene(),size=new T.Vector2(),boards={}
 const vertexShader='varying vec2 at;void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}'
 const pass=(uniforms,fragmentShader)=>new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms,vertexShader,fragmentShader})
 const show=pass({map:{value:null},fine:{value:null},part:{value:0}},
  'varying vec2 at;uniform sampler2D map,fine;uniform float part;void main(){vec3 c=part<1.?texture2D(map,at).rgb:vec3(0.);if(part>0.)c=mix(c,texture2D(fine,at).rgb,part);gl_FragColor=vec4(c,1.);}')
 const blend=pass({now:{value:null},past:{value:null},share:{value:1}},`uniform sampler2D now,past;uniform float share;
  void main(){ivec2 p=ivec2(gl_FragCoord.xy),m=textureSize(now,0)-1;vec3 c=texelFetch(now,p,0).rgb,lo=c,hi=c;
   for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){vec3 q=texelFetch(now,clamp(p+ivec2(x,y),ivec2(0),m),0).rgb;lo=min(lo,q);hi=max(hi,q);}
   vec3 old=texelFetch(past,p,0).rgb;vec3 near=clamp(old,lo,hi);
   // 지난 그림이 주변 색과 크게 다르면 무언가 지나간 자리다. 지난 그림을 버리고 새 그림을 쓴다
   float gone=smoothstep(.05,.17,length(old-near));old=mix(old,near,mix(.34,1.,gone));
   gl_FragColor=vec4(share>.99?c:mix(old,c,max(share,gone*.6)),1.);}`)
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),show);quad.frustumCulled=false;scene.add(quad)
 function board(kind,w,h,make){
  const old=boards[kind]
  if(old?.width===w&&old.height===h)return old
  if(old){old.setSize(w,h);return old}
  return boards[kind]=make(w,h)
 }
 const world3d=n=>(w,h)=>{
  const b=new T.WebGLRenderTarget(w,h,{samples:n,colorSpace:T.SRGBColorSpace,minFilter:T.LinearFilter,magFilter:T.LinearFilter})
  // 화면에 바로 그릴 때와 똑같은 색 처리와 셰이더를 쓰게 한다(다르면 모든 재질을 새로 준비하느라 멈춘다)
  b.isXRRenderTarget=true;b.texture.internalFormat='RGBA8'
  return b
 }
 const past=(w,h)=>{const b=new T.WebGLRenderTarget(w,h,{type:'UNSIGNED_INT_2_10_10_10_REV',depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter});b.texture.internalFormat='RGB10_A2';return b}
 const run=(material,target)=>{quad.material=material;renderer.setRenderTarget(target);renderer.render(scene,camera)}
 let step=0,token='',swap=0
 // part: 화면 선명도에 대한 비율. key 가 그대로인 동안만 앞에 그린 그림과 합친다. 장면을 그린 양을 돌려준다
 function draw(world,cam,part,sharp,key){
  renderer.getDrawingBufferSize(size)
  const w=Math.round(size.x*part),h=Math.round(size.y*part),name=sharp?'sharp':'light'
  const b=board(name,w,h,world3d(sharp?0:samples))
  if(!sharp||token!==key||boards.a?.width!==w||boards.a?.height!==h){step=0;token=sharp?key:''}
  const m=cam.projectionMatrix.elements,m8=m[8],m9=m[9]
  if(sharp){const [x,y]=STEPS[step%16];m[8]+=2*x/w;m[9]+=2*y/h;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()}
  renderer.setRenderTarget(b);renderer.render(world,cam)
  const drawn={...renderer.info.render}
  if(sharp){
   m[8]=m8;m[9]=m9;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
   const to=board(swap?'a':'b',w,h,past),from=board(swap?'b':'a',w,h,past);swap^=1
   blend.uniforms.now.value=b.texture;blend.uniforms.past.value=from.texture;blend.uniforms.share.value=Math.max(1/(step+1),1/14)
   run(blend,to);step++
   show.uniforms.fine.value=to.texture
   // 처음 몇 장은 움직일 때의 그림 위에 서서히 겹쳐 바뀌는 순간이 눈에 띄지 않게 한다
   show.uniforms.part.value=boards.light?Math.min(1,Math.max(0,(step-2)/5)):1
  }else show.uniforms.part.value=0
  show.uniforms.map.value=boards.light?.texture||null
  run(show,null)
  return drawn
 }
 // 작은 그림판에 그려 보며 재질과 형태를 미리 준비한다
 const tiny=[]
 draw.rehearse=(world,cam)=>{
  for(const i of [0,1]){const b=tiny[i]??=world3d(i?0:samples)(64,36);renderer.setRenderTarget(b);renderer.render(world,cam)}
  renderer.setRenderTarget(null)
 }
 draw.done=()=>{for(const b of tiny)b?.dispose();tiny.length=0}
 return draw
}
// 멀리서도 질감이 뭉개지지 않게, 그림을 반 단계 더 또렷한 크기에서 고르게 한다(모든 재질 공통)
export function crispTextures(canvas,bias){
 const gl=canvas.getContext('webgl2',{alpha:true,depth:true,stencil:false,antialias:false,premultipliedAlpha:true,preserveDrawingBuffer:false,powerPreference:'high-performance',failIfMajorPerformanceCaveat:false})
 if(!gl)return
 const source=gl.shaderSource.bind(gl),after='precision highp int;'
 const extra=`\n#undef texture2D\nvec4 crisp2D(sampler2D s,vec2 p){return texture(s,p,${bias.toFixed(2)});}\nvec4 crisp2D(sampler2D s,vec2 p,float b){return texture(s,p,b+(${bias.toFixed(2)}));}\n#define texture2D crisp2D\n`
 // 종류를 만들 때 적어 둔다. 그래픽 장치에 되물으면 셰이더마다 멈춰 기다려 여는 데 0.8초가 더 든다
 const create=gl.createShader.bind(gl),pixel=new WeakSet()
 gl.createShader=type=>{const s=create(type);if(s&&type===gl.FRAGMENT_SHADER)pixel.add(s);return s}
 gl.shaderSource=(shader,text)=>{
  const at=pixel.has(shader)?text.indexOf(after):-1
  source(shader,at<0?text:text.slice(0,at+after.length)+extra+text.slice(at+after.length))
 }
 return gl
}
