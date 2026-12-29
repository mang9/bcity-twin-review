// 실물을 본뜬 소품: 벤치, 접이식 의자와 탁자, 종이 상자. Poly Haven(CC0) 모델을 가볍게 줄였다(README 참고).
// 각 소품은 [{geo, mat}] 목록이다. 앞은 -z, 바닥은 y=0. 등받이는 +z 쪽에 온다.
import * as T from './vendor/three.module.min.js'
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js'
export async function loadProps(loader){
 const names=['bench','chair','table','box'],out={}
 const files=await Promise.all(names.map(n=>loader.loadAsync(`assets/props/${n}.glb?v=1`)))
 files.forEach((f,i)=>{
  const parts=new Map();f.scene.updateMatrixWorld(true)
  f.scene.traverse(o=>{if(!o.isMesh)return;const g=o.geometry.clone().applyMatrix4(o.matrixWorld);for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);if(!parts.has(o.material))parts.set(o.material,[]);parts.get(o.material).push(g)})
  const list=[...parts].map(([mat,g])=>({mat,geo:g.length>1?mergeGeometries(g):g[0]})),box=new T.Box3()
  for(const {geo} of list){geo.computeBoundingBox();box.union(geo.boundingBox)}
  // 등받이(높은 쪽)가 +z 로 오게 돌리고 가운데를 맞춘다
  let high=0,n=0;const c=box.getCenter(new T.Vector3());for(const {geo} of list){const p=geo.attributes.position;for(let j=0;j<p.count;j++)if(p.getY(j)>box.max.y*.8){high+=p.getZ(j)-c.z;n++}}
  const turn=(names[i]==='bench'||names[i]==='chair')&&high/n<0?Math.PI:0
  for(const {geo,mat} of list){geo.translate(-c.x,-box.min.y,-c.z).rotateY(turn);geo.computeBoundingBox();geo.computeBoundingSphere();mat.metalness=Math.min(mat.metalness,.9);if(mat.map)mat.map.anisotropy=4}
  out[names[i]]=list
 })
 // 탁자 하나에 의자 네 개를 둘러 놓은 묶음
 const around=(out.chair[0].geo),four=mergeGeometries([0,1,2,3].map(k=>around.clone().translate(0,0,.62).rotateY(k*Math.PI/2)))
 out.set=[out.table[0],{geo:four,mat:out.chair[0].mat}]
 return out
}
