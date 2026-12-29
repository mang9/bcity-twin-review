// 승용차 네 종. 매끈한 차체 하나에 창·이음선·등화·번호판 그림(assets/cars)을 입힌다.
// 실제 차종이 아니라 직접 만든 모양이다. +Z 가 앞, 단위는 미터. 그림은 tools/cars/paint.cjs 가 만든다.
import * as T from './vendor/three.module.min.js'
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js'

export const ATLAS={w:2048,h:1376,side:[0,0,340,2.65],front:[0,612,420,1],rear:[840,612,420,1],top:[1680,612,145,.965]}   // x, y, px/m, 원점까지 거리
export const specs=[
 {name:'sedan',tall:1.46,axles:[-1.42,1.42],r:.338,cowl:1.08,head:.30,tail:-1.05,deck:-1.72,
  yt:[[-2.44,.70],[-2.40,.90],[-2.30,1.045],[-1.95,1.085],[-1.72,1.115],[-1.05,1.395],[-.45,1.46],[0,1.455],[.30,1.405],[1.08,1],[1.25,.965],[1.9,.86],[2.22,.755],[2.36,.67],[2.41,.60]],
  yb:[[-2.44,.42],[-2.38,.30],[-2,.20],[-1.4,.17],[1.4,.16],[2.1,.17],[2.36,.22],[2.41,.32]],
  ys:[[-2.44,.62],[-2.40,.80],[-2.25,.94],[-1.6,.975],[-.5,.955],[.6,.925],[1.1,.895],[1.8,.79],[2.2,.69],[2.36,.61],[2.41,.52]],
  W:[[-2.44,.66],[-2.40,.76],[-2.25,.86],[-1.9,.91],[-1.2,.93],[1.3,.93],[1.85,.905],[2.15,.85],[2.32,.78],[2.41,.68]],
  rw:[[-2.44,.50],[-2.2,.70],[-1.72,.70],[-1.05,.575],[-.4,.595],[.3,.585],[1.08,.735],[1.4,.76],[2.1,.66],[2.41,.42]],
  bulge:[[-1.95,0],[-1.45,-.08],[-1,-.02],[.1,0],[.4,.09],[1.1,.13],[1.4,.02],[1.8,0]]},
 {name:'suv',tall:1.68,axles:[-1.37,1.37],r:.365,cowl:1.02,head:.36,tail:-1.86,deck:-2.20,
  yt:[[-2.34,.78],[-2.31,.98],[-2.20,1.17],[-1.86,1.565],[-1.5,1.635],[-.5,1.68],[.05,1.67],[.36,1.61],[1.02,1.16],[1.2,1.125],[1.85,1.045],[2.14,.96],[2.29,.84],[2.35,.72]],
  yb:[[-2.34,.50],[-2.28,.36],[-1.9,.25],[-1.3,.22],[1.35,.21],[2,.23],[2.29,.29],[2.35,.42]],
  ys:[[-2.34,.70],[-2.31,.88],[-2.18,1.04],[-1.6,1.09],[-.5,1.075],[.6,1.05],[1.05,1.03],[1.75,.95],[2.1,.86],[2.28,.75],[2.35,.62]],
  W:[[-2.34,.72],[-2.30,.82],[-2.15,.90],[-1.8,.94],[-1,.955],[1.2,.955],[1.75,.94],[2.05,.895],[2.25,.82],[2.35,.72]],
  rw:[[-2.34,.60],[-2.2,.72],[-1.86,.63],[-1.4,.65],[-.4,.665],[.36,.645],[1.02,.79],[1.4,.81],[2.05,.72],[2.35,.48]],
  bulge:[[-2.3,-.02],[-2,-.06],[-1.7,-.02],[.15,0],[.45,.08],[1.05,.12],[1.35,.02],[1.8,0]]},
 {name:'hatch',tall:1.56,axles:[-1.29,1.29],r:.332,cowl:1.12,head:.42,tail:-1.52,deck:-1.93,
  yt:[[-2.08,.76],[-2.05,.95],[-1.93,1.12],[-1.52,1.44],[-1.15,1.51],[-.35,1.56],[.1,1.55],[.42,1.49],[1.12,1.06],[1.3,1.02],[1.75,.93],[1.98,.84],[2.09,.72],[2.14,.62]],
  yb:[[-2.08,.46],[-2.03,.33],[-1.7,.21],[-1.2,.18],[1.3,.17],[1.8,.19],[2.08,.25],[2.14,.36]],
  ys:[[-2.08,.68],[-2.05,.85],[-1.92,1.0],[-1.4,1.03],[-.5,1.0],[.6,.965],[1.15,.93],[1.65,.85],[1.92,.76],[2.08,.65],[2.14,.55]],
  W:[[-2.08,.70],[-2.05,.79],[-1.9,.865],[-1.6,.90],[-1,.91],[1.2,.91],[1.65,.89],[1.9,.84],[2.05,.77],[2.14,.66]],
  rw:[[-2.08,.56],[-1.93,.69],[-1.52,.585],[-1.1,.60],[-.3,.615],[.42,.60],[1.12,.74],[1.4,.755],[1.85,.67],[2.14,.44]],
  bulge:[[-2,-.02],[-1.7,-.07],[-1.35,-.02],[.2,0],[.5,.09],[1.15,.13],[1.4,.02],[1.7,0]]},
 {name:'van',tall:1.78,axles:[-1.52,1.55],r:.355,cowl:1.36,head:.56,tail:-2.16,deck:-2.44,
  yt:[[-2.56,.84],[-2.53,1.05],[-2.44,1.24],[-2.16,1.655],[-1.8,1.735],[-.6,1.78],[.2,1.765],[.56,1.705],[1.36,1.15],[1.52,1.105],[2.05,1.0],[2.32,.90],[2.46,.77],[2.52,.66]],
  yb:[[-2.56,.48],[-2.5,.34],[-2.1,.22],[-1.5,.19],[1.5,.18],[2.15,.20],[2.46,.26],[2.52,.38]],
  ys:[[-2.56,.72],[-2.53,.92],[-2.42,1.07],[-1.8,1.09],[-.5,1.065],[.7,1.03],[1.38,1.0],[1.95,.91],[2.26,.81],[2.45,.70],[2.52,.58]],
  W:[[-2.56,.78],[-2.52,.88],[-2.38,.95],[-2,.985],[-1,.99],[1.3,.99],[1.9,.97],[2.2,.92],[2.42,.85],[2.52,.74]],
  rw:[[-2.56,.66],[-2.44,.80],[-2.16,.72],[-1.7,.735],[-.5,.745],[.56,.72],[1.36,.82],[1.7,.83],[2.2,.72],[2.52,.48]],
  bulge:[[-2.5,-.02],[-2.3,-.06],[-2,-.02],[.3,0],[.65,.10],[1.4,.14],[1.65,.02],[2,0]]},
 // 자율주행 셔틀. 그림판에 맞게 줄여 만들고 size 배로 키운다
 {name:'shuttle',size:1.36,tall:1.76,axles:[-1.20,1.20],r:.25,cowl:1.74,head:1.55,tail:-1.55,deck:-1.74,
  yt:[[-1.80,1.38],[-1.785,1.52],[-1.72,1.66],[-1.55,1.735],[-1.2,1.755],[0,1.76],[1.2,1.755],[1.55,1.735],[1.72,1.66],[1.785,1.52],[1.80,1.38]],
  yb:[[-1.80,.30],[-1.76,.23],[-1.5,.18],[0,.17],[1.5,.18],[1.76,.23],[1.80,.30]],
  ys:[[-1.80,.56],[-1.5,.60],[0,.60],[1.5,.60],[1.80,.56]],
  W:[[-1.80,.62],[-1.785,.69],[-1.70,.755],[-1.5,.782],[0,.785],[1.5,.782],[1.70,.755],[1.785,.69],[1.80,.62]],
  rw:[[-1.80,.56],[-1.785,.62],[-1.70,.685],[-1.5,.712],[0,.716],[1.5,.712],[1.70,.685],[1.785,.62],[1.80,.56]],
  bulge:[[-1.8,0],[0,0],[1.8,0]]}]
// 꺾이거나 넘치지 않는 부드러운 보간
function curve(k){
 const n=k.length,h=[],d=[],m=[]
 for(let i=0;i<n-1;i++){h.push(k[i+1][0]-k[i][0]);d.push((k[i+1][1]-k[i][1])/h[i])}
 for(let i=0;i<n;i++)m.push(i===0?d[0]:i===n-1?d[n-2]:d[i-1]*d[i]<=0?0:3*(h[i-1]+h[i])/((2*h[i]+h[i-1])/d[i-1]+(h[i]+2*h[i-1])/d[i]))
 return x=>{if(x<=k[0][0])return k[0][1];if(x>=k[n-1][0])return k[n-1][1];let i=0;while(x>k[i+1][0])i++
  const t=(x-k[i][0])/h[i],a=t*t,b=a*t;return (2*b-3*a+1)*k[i][1]+(b-2*a+t)*h[i]*m[i]+(3*a-2*b)*k[i+1][1]+(b-a)*h[i]*m[i+1]}
}
export function shape(s){
 const f={};for(const key of ['yt','yb','ys','W','rw','bulge'])f[key]=curve(s[key])
 const back=s.yt[0][0],nose=s.yt[s.yt.length-1][0]
 const rail=z=>f.yt(z)-Math.min(.065,(f.yt(z)-f.ys(z))*.32)
 // 반쪽 단면: 바닥 가운데 → 문턱 → 어깨선 → 지붕 옆선 → 지붕 가운데
 function ring(z){
  const b=f.yb(z),t=f.yt(z),h=f.ys(z),w=f.W(z),r=f.rw(z),y=rail(z),at=k=>b+(h-b)*k,g=y-h
  return [[0,b],[w*.80,b],[w*.935,b+.018],[w*.972,at(.14)],[w*.982,at(.34)],[w*.999,at(.60)],[w,at(.76)],[w*.988,at(.90)],[w*.952,h],
   [w*.952+(r-w*.952)*.28,h+g*.33],[w*.952+(r-w*.952)*.62,h+g*.70],[r*1.004,y-g*.03],[r*.955,y+(t-y)*.42],[r*.80,y+(t-y)*.74],[r*.45,y+(t-y)*.94],[0,t]]
 }
 const lift=(x,z)=>f.bulge(z)*(1-Math.min(1,(x/f.rw(z))**2))
 return {f,rail,ring,lift,back,nose}
}
// far: false 바로 앞, 'mid' 주차장 거리, true 먼 곳
export function carShell(id,far=false){
 const mid=far==='mid';if(mid)far=false
 const s=specs[id],{f,ring,lift,back,nose}=shape(s),zs=new Set()
 const n=far?10:mid?26:58;for(let i=0;i<=n;i++){const t=i/n;zs.add(+(back+(nose-back)*(.5-.5*Math.cos(Math.PI*(t*.62+.19))/Math.cos(Math.PI*.19))).toFixed(4))}
 for(const key of ['yt'])for(const [z] of s[key])zs.add(z)
 const Z=[...zs].sort((a,b)=>a-b).filter((z,i,a)=>!i||z-a[i-1]>.006),sub=far?1:mid?2:3,rows=[]
 for(const z of Z){
  const p=ring(z),row=[],q=i=>p[Math.max(0,Math.min(p.length-1,i))]
  for(let i=0;i<p.length-1;i++)for(let j=0;j<sub;j++){
   const t=j/sub,[a,b,c,d]=[q(i-1),q(i),q(i+1),q(i+2)],k=e=>i===0?b[e]+(c[e]-b[e])*t:.5*(2*b[e]+(c[e]-a[e])*t+(2*a[e]-5*b[e]+4*c[e]-d[e])*t*t+(3*b[e]-a[e]-3*c[e]+d[e])*t**3)
   row.push([Math.max(0,k(0)),k(1)])
  }
  row.push(p[p.length-1])
  rows.push([...row.map(([x,y])=>[x,y]),...row.slice(1,-1).reverse().map(([x,y])=>[-x,y])].map(([x,y],i,all)=>[x,y,z+(i>=8*sub&&i<=all.length-8*sub?lift(x,z):0)]))
 }
 const m=rows[0].length,pos=rows.flat(2),idx=[]
 for(let i=0;i<rows.length-1;i++)for(let j=0;j<m;j++){const a=i*m+j,b=i*m+(j+1)%m;idx.push(a,b,b+m,a,b+m,a+m)}
 const e=(rows.length-1)*m;for(let j=1;j<m-1;j++){idx.push(0,j+1,j);idx.push(e,e+j,e+j+1)}
 const g0=new T.BufferGeometry();g0.setAttribute('position',new T.Float32BufferAttribute(pos,3));g0.setIndex(idx);g0.computeVertexNormals()
 const N=g0.attributes.normal,P=[],Q=[],U=[],K=[],belt=8*sub,v=new T.Vector3()
 const uv=(kind,x,y,z)=>{const [ox,oy,k,c]=ATLAS[kind];const [px,py]=kind==='side'?[(z+c)*k,1.795*k-y*k]:kind==='top'?[(x+c)*k,(2.6-z)*k]:[(c+(kind==='front'?x:-x))*k,(1.795-y)*k];return [(ox+px)/ATLAS.w,1-(oy+py)/ATLAS.h]}
 const spot=c=>[(1968+c*16)/ATLAS.w,1-640/ATLAS.h]    // 그림 오른쪽 끝의 단색 칸: 0 도장, 1 검정, 2 은색
 for(let i=0;i<idx.length;i+=3){
  v.set(0,0,0);for(let k=0;k<3;k++)v.add(new T.Vector3(N.getX(idx[i+k]),N.getY(idx[i+k]),N.getZ(idx[i+k])));v.normalize()
  const zc=(pos[idx[i]*3+2]+pos[idx[i+1]*3+2]+pos[idx[i+2]*3+2])/3,yc=(pos[idx[i]*3+1]+pos[idx[i+1]*3+1]+pos[idx[i+2]*3+1])/3
  const end=zc>nose-.5||zc<back+.75,lane=Math.min(...[0,1,2].map(k=>{const j=idx[i+k]%m;return Math.min(j,m-j)}))/sub,cap=i>=(rows.length-1)*m*6
  // 단면의 자리로 그림을 고른다. 법선으로만 고르면 창 가장자리가 톱니가 된다
  const face=end&&(cap||Math.abs(v.z)>Math.abs(v.x)*(v.z>0?.62:.80)),kind=lane<1&&!cap&&v.y<-.3?null:lane>=8&&lane<11&&!(face&&v.z<0&&Math.abs(v.z)>.75)&&v.z<.72?'side':lane>=8&&v.y>.52&&v.y>Math.abs(v.z)*.9?'top':face?(v.z>0?'front':'rear'):lane>=11?'top':'side'
  for(let k=0;k<3;k++){const a=idx[i+k],x=pos[a*3],y=pos[a*3+1],z=pos[a*3+2];P.push(x,y,z);Q.push(N.getX(a),N.getY(a),N.getZ(a));const j=a%m;U.push(...(kind?uv(kind,x,y,z):spot(1)));K.push(j>=belt&&j<=m-belt?1:0)}
 }
 const shell=new T.BufferGeometry();shell.setAttribute('position',new T.Float32BufferAttribute(P,3));shell.setAttribute('normal',new T.Float32BufferAttribute(Q,3));shell.setAttribute('uv0',new T.Float32BufferAttribute(U,2));shell.setAttribute('upper',new T.Float32BufferAttribute(K,1))
 const parts=[shell],add=(g,c)=>{g=g.index?g.toNonIndexed():g;const a=g.attributes.uv,[u,w]=spot(c);for(let i=0;i<a.count;i++)a.setXY(i,u,w);g.setAttribute('uv0',a);g.deleteAttribute('uv');g.setAttribute('upper',new T.Float32BufferAttribute(new Float32Array(a.count).fill(c===2?1:0),1));parts.push(g)}
 if(!far&&id<4){
  const zm=s.cowl-.30,ym=f.ys(zm)+.115,xm=f.W(zm)*.95
  for(const d of [-1,1]){
   // 사이드미러: 도장 껍데기, 검은 받침, 뒤쪽 거울
   add(new T.SphereGeometry(.5,18,12).scale(.235,.155,.15).translate(d*(xm+.155),ym,zm),0)
   add(new T.BoxGeometry(.16,.035,.075).translate(d*(xm+.03),ym-.072,zm+.01),1)
   add(new T.BoxGeometry(.185,.112,.012).rotateY(d*-.12).translate(d*(xm+.155),ym,zm-.072),2)
  }
  if(id===1||id===3)for(const d of [-1,1]){const a=s.tail+.12,b=s.head-.16,x=f.rw((a+b)/2)*.93,y=z=>f.yt(z)-Math.min(.065,(f.yt(z)-f.ys(z))*.32)*.50+.004,pts=Array.from({length:9},(_,i)=>{const z=a+(b-a)*i/8;return new T.Vector3(d*x,y(z)+(i===0||i===8?-.02:.028),z)});add(new T.TubeGeometry(new T.CatmullRomCurve3(pts),16,.014,6),2)}
 }
 if(!far)add(new T.BoxGeometry(id===4?.98:1.16,id===4?.22:.34,(nose-back)*.86).translate(0,id===4?.36:.46,0),1)
 const out=mergeGeometries(parts);if(s.size)out.scale(s.size,s.size,s.size);out.computeBoundingSphere();return out
}
// 바퀴: +X 가 바깥. 정점색(trimMaterial)으로 칠한다
export function carWheel(low){
 const g=[],c=new T.Color(),put=(q,col)=>{q=q.index?q.toNonIndexed():q;q.deleteAttribute('uv');const n=q.attributes.position.count,a=new Float32Array(n*3);c.set(col);for(let i=0;i<n;i++)c.toArray(a,i*3);q.setAttribute('color',new T.BufferAttribute(a,3));g.push(q)}
 const seg=low?20:36,lathe=(p,col)=>put(new T.LatheGeometry(p.map(q=>new T.Vector2(...q)),seg).rotateZ(-Math.PI/2),col)
 lathe([[.232,-.11],[.30,-.112],[.328,-.092],[.337,-.05],[.337,.05],[.328,.088],[.30,.108],[.262,.112],[.238,.100],[.232,.088]],0x141516)
 lathe([[.236,.094],[.230,.104],[.221,.100],[.214,.060],[.208,-.09]],0x8f9396)
 lathe([[.0,-.02],[.208,-.02]],0x0d0e0f)
 if(!low){lathe([[.0,.012],[.150,.012],[.158,.004],[.158,-.018]],0x4b4f52);for(const r of [.279,.312])put(new T.TorusGeometry(r,.0022,3,seg).rotateY(Math.PI/2).translate(r>.3?.1025:.1112,0,0),0x222426)}
 // 갈래진 다섯 쌍의 살
 const spoke=new T.Shape([[-.011,.040],[.011,.040],[.0145,.222],[-.0145,.222]].map(p=>new T.Vector2(...p)))
 for(let i=0;i<5;i++)for(const d of [-1,1]){
  const q=new T.ExtrudeGeometry(spoke,{depth:.026,bevelEnabled:!low,bevelSize:.003,bevelThickness:.004,bevelSegments:1}).rotateZ(d*.17).translate(0,0,0).rotateY(Math.PI/2).translate(.062,0,0)
  put(q.rotateX(i*Math.PI*.4+d*.03),i%5===9?0:0x9a9ea1)
 }
 lathe([[0,.098],[.034,.098],[.044,.090],[.050,.060]],0x3a3d40)
 if(!low)for(let i=0;i<5;i++)put(new T.CylinderGeometry(.008,.008,.02,6).rotateZ(Math.PI/2).translate(.088,Math.cos(i*Math.PI*.4+.63)*.058,Math.sin(i*Math.PI*.4+.63)*.058),0x5d6164)
 return mergeGeometries(g)
}
