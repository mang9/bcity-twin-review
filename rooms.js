import * as T from './vendor/three.module.min.js'

// 창 너머 실내. tools/rooms/bake.py 가 구운 그림 16장(4x4)을 보는 각도에 맞춰 상자 모양 방으로 펼친다.
// 0~3 사무실 · 4,5 연구실 · 6,7 로비 · 8 교실 · 9,10 집 · 11 관제실 · 12~15 호텔 침실. 가구와 배치는 추정이다.
export const roomAtlas=load=>{const t=load('districts/rooms.webp?v=2');t.wrapS=t.wrapT=T.ClampToEdgeWrapping;return t}

// 어느 권역 건물인지 8m 격자로 적어 둔 표. 꼭짓점에서 읽어 방 종류를 고른다.
const kinds={ai:0,biz:0,mice:0,food:0,bio:1,edu:2,home:3,golf:4}
export const zoneMap={value:null},zoneRect={value:new T.Vector4()}
export function surveyZones(buildings){
 const n=256,xs=buildings.map(b=>b.x),zs=buildings.map(b=>b.z),x0=Math.min(...xs)-120,z0=Math.min(...zs)-120
 const size=Math.max(Math.max(...xs)-x0,Math.max(...zs)-z0)+120,data=new Uint8Array(n*n)
 // 옆 칸에서 가장 가까웠던 건물부터 재면 대부분은 거리의 제곱만 보고 넘어갈 수 있다(결과는 같다)
 const m=buildings.length,X=new Float64Array(xs),Z=new Float64Array(zs),R=new Float64Array(buildings.map(b=>Math.max(b.w,b.l)*.5));let near=0
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=x0+(i+.5)/n*size,z=z0+(j+.5)/n*size;let best=Math.hypot(X[near]-x,Z[near]-z)-R[near]
  for(let b=0;b<m;b++){const g=best+R[b],dx=X[b]-x,dz=Z[b]-z,q=dx*dx+dz*dz;if(g>0&&q<g*g){best=Math.sqrt(q)-R[b];near=b}}
  data[j*n+i]=(kinds[buildings[near].zone]??0)*40
 }
 const t=new T.DataTexture(data,n,n,T.RedFormat);t.needsUpdate=true
 zoneMap.value=t;zoneRect.value.set(x0,z0,1/size,1/size)
}

export const roomShader=`
uniform sampler2D roomMap;
// at: 창 안에서의 자리(0~1) · dir: 오른쪽, 위, 안쪽(m) · size: 방 크기(m) · px: 화면 한 점이 차지하는 방 폭
vec3 roomView(vec2 at,vec3 dir,vec3 size,float id,float flip,float px){
 vec3 d=dir/size*2.;d+=vec3(lessThan(abs(d),vec3(1e-4)))*1e-4;
 vec3 p=vec3(at*2.-1.,-1.),k=(sign(d)-p)/d;
 p+=d*min(k.x,min(k.y,k.z));
 vec2 im=p.xy/(1.5+.5*p.z)*.5+.5;
 if(flip>.5)im.x=1.-im.x;
 im=clamp(im,.012,.988);
 float g=min(px,.07);
 return textureGrad(roomMap,(vec2(mod(id,4.),3.-floor(id*.25+.01))+im)/vec2(4.),vec2(g*.25,0.),vec2(0.,g*.25)).rgb;
}`
