import * as T from './vendor/three.module.min.js'
import {HDRLoader} from './vendor/loaders/HDRLoader.js'

const read=name=>fetch('assets/'+name).then(r=>{if(!r.ok)throw Error(name);return r})
export {sceneData} from './scene-data.js?v=1'
export const dataFiles=Promise.all([
 read('districts/grades.bin?v=18').then(r=>r.arrayBuffer()),
 read('districts/city.json?v=34').then(r=>r.json()),
 read('districts/stands.bin?v=20').then(r=>r.arrayBuffer()),
 read('districts/crossings.json?v=18').then(r=>r.json()),
 read('districts/valley.json?v=22').then(r=>r.json()),
 read('districts/village.json?v=12').then(r=>r.json()),
 read('districts/plaza.json?v=21').then(r=>r.json())
])
// Fall back to runtime filtering on browsers without gzip streams.
export const prefiltered=(async()=>{
 if(!self.DecompressionStream)return null
 try{
  const raw=await read('districts/light.bin.gz')
  const buffer=await new Response(raw.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  if(buffer.byteLength!==768*1024*8)return null
  const env=new T.DataTexture(new Uint16Array(buffer),768,1024,T.RGBAFormat,T.HalfFloatType)
  env.mapping=T.CubeUVReflectionMapping;env.colorSpace=T.LinearSRGBColorSpace
  env.magFilter=env.minFilter=T.LinearFilter;env.needsUpdate=true
  return env
 }catch{return null}
})()
// The dome and reflections share a pre-decoded half-float panorama.
// The original HDR remains available for runtime PMREM generation.
export const hdri=(async()=>{
 if(self.DecompressionStream){
  try{
   const raw=await read('districts/sky14.gz')
   const buffer=await new Response(raw.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
   if(buffer.byteLength!==1024*512*8)throw Error('HDR size')
   const sky=new T.DataTexture(new Uint16Array(buffer),1024,512,T.RGBAFormat,T.HalfFloatType)
   sky.flipY=true;sky.colorSpace=T.LinearSRGBColorSpace
   sky.magFilter=sky.minFilter=T.LinearFilter;sky.needsUpdate=true
   if(await prefiltered)return sky
  }catch{}
 }
 return new HDRLoader().loadAsync('assets/sky.hdr')
})()
const cache=new Map(),images=[]
const texture=typeof document!=='undefined'?new T.TextureLoader():{load(path){
 const t=new T.Texture()
 // ImageBitmap orientation must be set at decode time for worker textures.
 const flip=!/(hills.webp|vale.webp|ambient.webp|course.png|streets.webp|paving.webp)(\?.*)?$/.test(path)
 images.push(fetch(path).then(r=>r.blob()).then(blob=>createImageBitmap(blob,{imageOrientation:flip?'flipY':'none',premultiplyAlpha:'none',colorSpaceConversion:'none'})).then(im=>{
  t.image=im;t.needsUpdate=true
 }))
 return t
}}
export const decoded=()=>Promise.all(images)
export function load(file,repeat=1){
 const entry=cache.get(file)
 const t=entry||texture.load('assets/'+file)
 cache.delete(file)
 t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.setScalar(repeat)
 t.anisotropy=self.innerWidth<730||navigator.hardwareConcurrency<=4?2:8
 return t
}
for(const file of ['districts/roadsides.webp?v=14','districts/hills.webp','districts/vale.webp?v=15','districts/ambient.webp?v=7','districts/rooms.webp?v=2','districts/canopy.webp','districts/streets.webp','districts/boughs14.webp','districts/course.png','noise.webp','paving.webp',
 ...Array.from({length:7},(_,i)=>'districts/tree14-'+i+'.webp'),
 ...['pavement_04','asphalt_floor','concrete_wall_005'].flatMap(id=>['diff','nor_gl','rough'].map(type=>'surfaces/'+id+'_'+type+'.jpg'))])
 cache.set(file,texture.load('assets/'+file))
