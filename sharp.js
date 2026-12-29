// 움직일 때와 멈췄을 때 선명도를 따로 쓴다. 화면(canvas) 크기는 모니터 선명도 그대로 두고,
// 장면은 크기가 다른 그림판 둘(가벼운 것, 선명한 것)에 그린 뒤 화면에 옮긴다.
// 화면 크기를 바꾸면 그때마다 0.4초쯤 멈추고, 큰 화면에 바로 작게 그리면 움직일 때 속도가 절반이 된다(둘 다 재 보았다).
import * as T from './vendor/three.module.min.js'
export function scaler(renderer,samples=4){
 const camera=new T.OrthographicCamera(-1,1,1,-1,0,1),scene=new T.Scene(),size=new T.Vector2(),boards={}
 const material=new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:{map:{value:null}},
  vertexShader:'varying vec2 at;void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:'varying vec2 at;uniform sampler2D map;void main(){gl_FragColor=vec4(texture2D(map,at).rgb,1.);}'})
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),material);quad.frustumCulled=false;scene.add(quad)
 // 모니터 점 하나하나에 그릴 때(레티나)는 계단 보정을 뺀다. 보정까지 하면 메모리를 300MB 넘게 더 써서 그 뒤로도 느려진다
 function board(kind,w,h){
  const old=boards[kind]
  if(old?.width===w&&old.height===h)return old
  if(old){old.setSize(w,h);return old}
  const b=boards[kind]=new T.WebGLRenderTarget(w,h,{samples:kind==='sharp'&&renderer.getPixelRatio()>1.4?0:samples,colorSpace:T.SRGBColorSpace,minFilter:T.LinearFilter,magFilter:T.LinearFilter})
  // 화면에 바로 그릴 때와 똑같은 색 처리와 셰이더를 쓰게 한다(다르면 모든 재질을 새로 준비하느라 멈춘다)
  b.isXRRenderTarget=true;b.texture.internalFormat='RGBA8'
  return b
 }
 // part: 화면 선명도에 대한 비율. 장면을 그린 양을 돌려준다
 return function draw(world,cam,part,sharp){
  renderer.getDrawingBufferSize(size)
  const b=board(sharp?'sharp':'light',Math.round(size.x*part),Math.round(size.y*part))
  renderer.setRenderTarget(b);renderer.render(world,cam)
  const drawn={...renderer.info.render}
  renderer.setRenderTarget(null);material.uniforms.map.value=b.texture;renderer.render(scene,camera)
  return drawn
 }
}
