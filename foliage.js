import * as T from './vendor/three.module.min.js'

// 잎이 여러 장 달린 잔가지 한 장. garden.js와 planting.js의 마름모 면에 입힌다.
// 오른쪽 아래 모서리는 가지·풀처럼 무늬가 필요 없는 면이 쓰는 불투명한 흰 점이다.
export const PLAIN=[.975,.025]
export const DIAMOND=[[.5,0],[0,.46],[.5,1],[1,.46]]
let shared
export function sprig(){
 if(shared)return shared
 const n=256,c=typeof document==='undefined'?new OffscreenCanvas(n,n):Object.assign(document.createElement('canvas'),{width:n,height:n})
 const g=c.getContext('2d',{willReadFrequently:true})
 let s=77;const r=()=>((s=(Math.imul(1664525,s)+1013904223)>>>0)/4294967296)
 g.lineCap='round'
 function blade(x,y,a,len,w,tone){
  g.save();g.translate(x,y);g.rotate(a)
  const f=g.createLinearGradient(0,-w,0,w),v=k=>{const q=Math.min(255,Math.round(k));return `rgb(${q},${q},${q})`}
  f.addColorStop(0,v(tone*1.12));f.addColorStop(.49,v(tone));f.addColorStop(.51,v(tone*.82));f.addColorStop(1,v(tone*.9))
  g.fillStyle=f;g.beginPath();g.moveTo(0,0);g.bezierCurveTo(len*.25,-w*1.25,len*.72,-w,len,0);g.bezierCurveTo(len*.72,w,len*.25,w*1.25,0,0);g.fill()
  g.strokeStyle=v(tone*1.16);g.lineWidth=1.3;g.beginPath();g.moveTo(0,0);g.lineTo(len*.9,0);g.stroke();g.restore()
 }
 g.strokeStyle='rgb(150,150,150)';g.lineWidth=4;g.beginPath();g.moveTo(n*.5,n);g.lineTo(n*.5,n*.2);g.stroke()
 // 캔버스는 위가 0이므로 v=0(가지 밑동)이 아래쪽이다.
 for(const [t,len] of [[.12,.17],[.24,.29],[.37,.38],[.50,.37],[.63,.29],[.75,.21]])for(const side of [-1,1]){
  const a=(side>0?-.52:Math.PI+.52)+(r()-.5)*.3
  blade(n*.5,n*(1-t-(side>0?.03:0)),a,n*len*(.92+r()*.14),n*(.052+len*.075),188+r()*50)
 }
 blade(n*.5,n*.2,-Math.PI/2,n*.19,n*.06,232)
 const im=g.getImageData(0,0,n,n),p=im.data,out=new Uint8Array(n*n*4)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=(y*n+x)*4,o=((n-1-y)*n+x)*4,plain=x>n*.94&&y>n*.94
  // 투명한 곳에도 잎과 같은 밝기를 넣어 축소했을 때 테두리가 검어지지 않게 한다.
  for(let k=0;k<3;k++)out[o+k]=plain?255:p[i+3]>24?p[i+k]:205
  out[o+3]=plain?255:p[i+3]
 }
 shared=new T.DataTexture(out,n,n,T.RGBAFormat);shared.colorSpace=T.SRGBColorSpace
 shared.generateMipmaps=true;shared.minFilter=T.LinearMipmapLinearFilter;shared.magFilter=T.LinearFilter;shared.anisotropy=4;shared.needsUpdate=true
 return shared
}
// 잎은 앞뒤가 같은 빛을 받고, 낮에는 햇빛이 잎을 통과한 만큼 밝아진다.
export function leafy(shader,night){
 shader.uniforms.leafNight=night
 shader.fragmentShader='uniform float leafNight;\n'+shader.fragmentShader
  .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
   bool blade=vMapUv.x<.94||vMapUv.y>.06;
   if(blade)normal*=faceDirection;`)
  .replace('#include <opaque_fragment>',`if(blade)outgoingLight+=diffuseColor.rgb*vec3(.42,.46,.30)*(1.-smoothstep(0.,.8,leafNight));
   #include <opaque_fragment>`)
}
// 화단 관목 한 무더기. 어두운 속을 잔가지로 덮어 멀리서도 비어 보이지 않는다.
export function hedge(low){
 let s=2207;const r=()=>((s=(Math.imul(1664525,s)+1013904223)>>>0)/4294967296)
 const V=T.Vector3,R=.72,p=[],q=[],c=[],uv=[],idx=[]
 const core=new T.IcosahedronGeometry(R*.84,1).toNonIndexed().attributes.position
 for(let i=0;i<core.count;i++){
  const v=new V().fromBufferAttribute(core,i),n=v.clone().normalize(),k=.34+.16*n.y
  p.push(v.x,v.y,v.z);q.push(n.x,n.y,n.z);c.push(k,k,k);uv.push(...PLAIN);idx.push(i)
 }
 const count=low?80:230
 for(let i=0;i<count;i++){
  // 땅에 묻히는 아래쪽은 건너뛰고 표면에 고르게 뿌린다.
  const y=1-(i+.5)/count*1.35,a=i*2.39996,w=Math.sqrt(Math.max(0,1-y*y)),n=new V(Math.cos(a)*w,y,Math.sin(a)*w)
  const side=new V(r()-.5,r()-.5,r()-.5).cross(n).normalize(),along=n.clone().multiplyScalar(.55+.5*r()).add(new V(r()-.5,r()*.9,r()-.5)).normalize()
  const cross=side.sub(along.clone().multiplyScalar(side.dot(along))).normalize()
  const o=n.clone().multiplyScalar(R*(.74+.13*r())),len=(low?.36:.235)*(.75+.55*r()),half=len*.43,k=p.length/3,t=(.72+.34*r())*(.80+.26*y)
  for(const [j,v] of [o,o.clone().addScaledVector(along,len*.46).addScaledVector(cross,-half),o.clone().addScaledVector(along,len),o.clone().addScaledVector(along,len*.46).addScaledVector(cross,half)].entries()){
   p.push(v.x,v.y,v.z);q.push(n.x,n.y+.25,n.z);const f=t*[.78,.96,1.12,.96][j];c.push(f,f,f);uv.push(...DIAMOND[j])
  }
  idx.push(k,k+1,k+2,k,k+2,k+3)
 }
 const g=new T.BufferGeometry()
 for(const [name,data,n] of [['position',p,3],['normal',q,3],['color',c,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(data,n))
 g.setIndex(idx);g.normalizeNormals();g.computeBoundingSphere();return g
}
