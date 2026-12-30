import * as T from './vendor/three.module.min.js'

// Build only the camera's visible materials and one matching window pass.
// The latter populates reflected geometry before the first drag.
export async function warmScene(renderer,site,camera,area='all',target,draw=true){
 const {scene}=site
 site.tick(0,.01,0,camera,area,target)
 camera.updateMatrixWorld();scene.updateMatrixWorld()
 const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
 const visible=new T.Group()
 scene.traverseVisible(o=>{
  if(o.isMesh&&o.layers.test(camera.layers)&&(!o.frustumCulled||frustum.intersectsObject(o)))visible.children.push(o)
 })
 const direct=area!=='all'
 const mirror=camera.clone()
 mirror.layers.set(area==='ai'?1:3);mirror.layers.enable(2)
 const tiny=direct?new T.WebGLRenderTarget(4,4,{type:site.district.target.texture.type}):null
 const prev=renderer.getRenderTarget()
 try{
  renderer.compile(visible,camera,scene)
  if(tiny){
   renderer.setRenderTarget(tiny)
   renderer.compile(scene,mirror)
   renderer.setRenderTarget(prev)
  }
  performance.mark('warm:compile')
  // 셰이더가 뒤에서 준비되는 동안 그림을 먼저 올린다. 첫 장면에서 차례로 하면 그만큼 더 기다린다
  if(!draw){
   const sent=new Set(),send=t=>{if(t?.isTexture&&t.version>0&&!t.isRenderTargetTexture&&!sent.has(t)){sent.add(t);renderer.initTexture(t)}}
   for(const o of visible.children)for(const m of [o.material].flat())for(const k in m)send(m[k])
   performance.mark('warm:textures')
  }
  // 워커에서는 곧바로 이어지는 첫 장면이 같은 일을 하므로 여기서 한 번 더 그리지 않는다
  if(!draw)return
  renderer.shadowMap.needsUpdate=true
  renderer.setScissor(0,0,1,1);renderer.setScissorTest(true)
  renderer.render(scene,camera);performance.mark('warm:main')
  if(tiny){
   renderer.setRenderTarget(tiny);renderer.render(scene,mirror)
   performance.mark('warm:mirror')
  }
 }finally{
  renderer.setScissorTest(false)
  renderer.setRenderTarget(prev);tiny?.dispose()
  renderer.shadowMap.needsUpdate=true
 }
}

// 첫 화면에 없던 재질을 화면이 뜬 뒤 한 장에 하나씩 미리 준비한다.
// 그러지 않으면 확대해서 처음 보이는 순간 0.3초쯤 멈춘다.
export function warmRest(renderer,site){
 const queue=[],seen=new Set(),one=new T.Group()
 site.scene.traverse(o=>{
  if(!o.isMesh||!o.material)return
  const key=[o.material].flat().map(m=>m.uuid).join()+(o.isInstancedMesh?'i':'')+(o.instanceColor?'c':'')+(o.receiveShadow?'r':'')
  if(!seen.has(key)){seen.add(key);queue.push(o)}
 })
 const tiny=new T.WebGLRenderTarget(4,4,{type:site.district.target.texture.type}),cam=new T.PerspectiveCamera()
 let done=false
 return ()=>{
  if(done)return false
  const o=queue.shift()
  if(!o){done=true;tiny.dispose();return false}
  one.children=[o]
  const prev=renderer.getRenderTarget()
  try{
   renderer.compile(one,cam,site.scene)
   renderer.setRenderTarget(tiny);renderer.compile(one,cam,site.scene)
  }finally{renderer.setRenderTarget(prev);one.children=[]}
  return true
 }
}
