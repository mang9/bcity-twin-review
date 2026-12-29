// 화물차. 운전석은 매끈한 껍데기 하나, 짐칸은 상자 하나에 그림(assets/cars/truck.webp)을 입힌다.
// 실제 차종이 아니라 직접 만든 모양이다. +Z 가 앞, 단위는 미터. 그림은 tools/cars/truck.js 가 그린다.
import * as T from './vendor/three.module.min.js'
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js'
// x, y, px/m, 가로 원점, 세로 꼭대기
export const TA={w:2048,h:2048,front:[0,0,380,1.32,3.36],side:[1012,0,340,-5.2,3.42],rear:[0,1186,215,1.32,4.0],panel:[584,1256,280,0,2.72],spots:[600,1190,40,48]}
export const AXLE={steer:6.57,r:.54}
const pick=(k,y)=>{if(y<=k[0][0])return k[0][1];for(let i=1;i<k.length;i++)if(y<=k[i][0]){const [a,p]=k[i-1],[b,q]=k[i],t=(y-a)/(b-a);return p+(q-p)*t}return k[k.length-1][1]}
export const nose=[[.36,7.99],[.44,8.07],[.62,8.135],[.98,8.15],[1.10,8.125],[1.90,8.075],[2.02,8.055],[2.98,7.865],[3.12,7.80],[3.24,7.68],[3.32,7.52],[3.46,7.18],[3.62,6.78],[3.76,6.32],[3.84,5.92],[3.875,5.60]]
export const half=[[.36,1.16],[.46,1.215],[.62,1.24],[1.2,1.247],[2.0,1.247],[2.98,1.205],[3.14,1.175],[3.26,1.13],[3.46,1.07],[3.76,.98],[3.875,.88]]
const round=[[.36,.26],[.62,.30],[1.1,.29],[2.0,.27],[2.98,.26],[3.3,.34],[3.875,.40]]
const spotUV=c=>{const [x,y,s]=TA.spots;return [(x+c*s+s/2)/TA.w,1-(y+24)/TA.h]}
export const uvOf=(kind,a,y)=>{const [ox,oy,k,c,top]=TA[kind];return [(ox+(a+c)*k)/TA.w,1-(oy+(top-y)*k)/TA.h]}
// 0 도장, 1 검정, 2 알루미늄, 3 짙은 회색, 4 주황 표시등, 5 도장 흰 플라스틱
function dress(g,c){g=g.index?g.toNonIndexed():g;const n=g.attributes.position.count,[u,w]=spotUV(c),a=new Float32Array(n*2);for(let i=0;i<n;i++){a[i*2]=u;a[i*2+1]=w}g.deleteAttribute('uv');g.setAttribute('uv0',new T.BufferAttribute(a,2));g.setAttribute('upper',new T.BufferAttribute(new Float32Array(n),1));return g}
const block=(x,y,z,w,h,l,rx=0,ry=0)=>new T.BoxGeometry(w,h,l).rotateX(rx).rotateY(ry).translate(x,y,z)
const pillow=(w,h,l,r)=>{const s=new T.Shape(),a=w/2,b=h/2;s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);const v=Math.min(.03,l*.3);return new T.ExtrudeGeometry(s,{depth:l-2*v,bevelEnabled:true,bevelSize:-v*.0,bevelThickness:v,bevelSegments:2,curveSegments:4}).translate(0,0,-l/2+v)}
const tube=(p,r,n=12)=>new T.TubeGeometry(new T.CatmullRomCurve3(p.map(q=>new T.Vector3(...q))),n,r,7)

export function lorryCab(){
 const ys=[.36,.40,.46,.54,.62,.80,.977,.98,1.10,1.4,1.7,1.9,2.02,2.2,2.5,2.8,2.98,3.06,3.12,3.18,3.24,3.28,3.32,3.38,3.46,3.54,3.62,3.70,3.76,3.80,3.84,3.875]
 const rows=ys.map(y=>{
  const f=pick(nose,y),w=pick(half,y),r=pick(round,y),b=y<.979?7.12:5.32,p=[],crown=x=>f-.055*(x/w)**2
  for(let i=0;i<5;i++)p.push([(w-r)*i/5,crown((w-r)*i/5),0])
  for(let i=0;i<=8;i++){const a=i/8*Math.PI/2;p.push([w-r+r*Math.sin(a),crown(w-r)-r+r*Math.cos(a),i<4?0:i===4?.5:1])}
  const z0=p[p.length-1][1];for(let i=1;i<=6;i++)p.push([w,z0+(b+.05-z0)*i/6,1])
  p.push([w-.05,b,2],[0,b,2])
  const m=[...p,...p.slice(1,-1).reverse().map(([x,z,k])=>[-x,z,k])];return m.map(([x,z,k])=>[x,y,z,k])
 })
 const m=rows[0].length,h=(m+2)/2,pos=[],idx=[];for(const r of rows)for(const [x,y,z] of r)pos.push(x,y,z)
 for(let i=0;i<rows.length-1;i++)for(let j=0;j<m;j++){const a=i*m+j,b=i*m+(j+1)%m;idx.push(a,b,b+m,a,b+m,a+m)}
 const e=(rows.length-1)*m;for(let j=1;j<m-1;j++)idx.push(e,e+j,e+j+1)
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals()
 const N=g.attributes.normal,P=[],Q=[],U=[],K=[]
 for(let i=0;i<idx.length;i+=3){
  const t=[0,1,2].map(k=>idx[i+k]),kinds=t.map(a=>rows[Math.floor(a/m)][a%m][3]),y=Math.min(...t.map(a=>pos[a*3+1])),col=Math.max(...kinds),low=Math.min(...kinds)
  const kind=y>=3.32||col===2?null:low<.5?'front':'side'
  for(const a of t){const x=pos[a*3],v=pos[a*3+1],z=pos[a*3+2];P.push(x,v,z);Q.push(N.getX(a),N.getY(a),N.getZ(a));U.push(...(kind==='front'?uvOf('front',x,v):kind?uvOf('side',z,v):spotUV(0)));K.push(y>1.95&&kind?1:0)}
 }
 const s=new T.BufferGeometry();s.setAttribute('position',new T.Float32BufferAttribute(P,3));s.setAttribute('normal',new T.Float32BufferAttribute(Q,3));s.setAttribute('uv0',new T.Float32BufferAttribute(U,2));s.setAttribute('upper',new T.Float32BufferAttribute(K,1));s.computeBoundingSphere();return s
}
// 운전석에 붙는 것과 차대. delivery 는 축 두 개짜리 배송차
export function lorryParts(delivery){
 const g=[],add=(q,c)=>g.push(dress(q,c)),R=AXLE.r
 // 햇빛 가리개: 앞유리 위를 따라 휜 얇은 판
 {const n=14,p=[],id=[];for(let i=0;i<=n;i++){const x=(i/n*2-1)*1.10,z=7.93-.055*(x/1.2)**2-(Math.abs(x)>.93?(Math.abs(x)-.93)**2*3.2:0);p.push(x,3.10,z,x,3.115,z,x,2.935,z+.145,x,2.955,z+.155)}
  for(let i=0;i<n;i++){const a=i*4,b=a+4;id.push(a+1,a+3,b+1,b+1,a+3,b+3, a,b,a+2,b,b+2,a+2, a+2,b+2,a+3,b+2,b+3,a+3)}
  const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(p,3));q.setIndex(id);q.computeVertexNormals();add(q,1)}
 // 그릴 살
 for(let i=0;i<5;i++){const y=1.20+i*.122,w=.87-(y-1.125)*.10;for(const e of [-1,1])add(block(e*w/2,y,pick(nose,y)-.004,w+.01,.050,.045,.18,e*.055),3)}
 add(block(0,1.795,pick(nose,1.795)-.012,1.70,.022,.04),2)
 for(const x of [-.8,-.4,0,.4,.8])add(new T.SphereGeometry(.5,10,6).scale(.13,.045,.07).translate(x,3.335,7.47),4)
 for(const s of [-1,1]){
  // 거울: 굽은 팔 하나에 큰 거울과 넓은 각도 거울
  add(tube([[s*1.17,2.99,7.62],[s*1.36,3.02,7.80],[s*1.47,2.94,7.86]],.026),1);add(tube([[s*1.21,1.98,7.70],[s*1.38,1.98,7.84],[s*1.47,2.05,7.86]],.026),1)
  for(const [y,h] of [[2.64,.52],[2.22,.26]]){add(pillow(.25,h,.13,.06).rotateY(s*-.14).translate(s*1.49,y,7.87),1);add(new T.PlaneGeometry(.20,h-.06).rotateY(Math.PI-s*.14).translate(s*1.495,y,7.802),2)}
  add(tube([[s*1.255,1.45,6.03],[s*1.285,1.6,6.03],[s*1.285,2.5,6.03],[s*1.25,2.66,6.03]],.014),2)
  // 앞바퀴 흙받이와 발판의 디딤쇠
  add(new T.CylinderGeometry(R+.075,R+.075,.30,20,1,true,-Math.PI*.44,Math.PI*.88).rotateZ(Math.PI/2).rotateX(-Math.PI/2).translate(s*1.09,.55,AXLE.steer),1)
  for(const y of [.47,.80])add(block(s*1.235,y,7.40,.05,.022,.44),2)
 }
 const tail=delivery?-.05:1.0,rear=delivery?[1.68]:[3.21]
 for(const s of [-1,1])add(block(s*.42,.90,(tail+7.1)/2,.09,.26,7.1-tail),3)
 for(let z=tail+.3;z<5.2;z+=1.05)add(block(0,.90,z,.80,.16,.08),3)
 for(const z of [...rear,AXLE.steer])add(new T.CylinderGeometry(.075,.075,1.9,10).rotateZ(Math.PI/2).translate(0,.547,z),3)
 for(const z of rear)add(new T.SphereGeometry(.5,12,9).scale(.40,.40,.40).translate(0,.547,z),3)
 // 연료통(왼쪽), 전지와 공기통(오른쪽)
 const z0=delivery?3.25:4.42,L=delivery?1.35:.95
 add(pillow(.56,.60,L,.16).translate(.93,.76,z0),2);for(const e of [-.3,.3])add(block(.93,.76,z0+e*L,.585,.63,.045),3);add(new T.CylinderGeometry(.06,.06,.05,14).translate(.98,1.07,z0+L*.36),1)
 add(pillow(.46,.40,L*.52,.03).translate(-.97,.84,z0+L*.2),3);for(const y of [.68,.94])add(new T.CapsuleGeometry(.105,L*.34,4,12).rotateX(Math.PI/2).translate(-1.02,y,z0-L*.36),2)
 for(const s of [-1,1])for(const z of rear){
  add(new T.CylinderGeometry(R+.10,R+.10,.60,20,1,true,-Math.PI*.42,Math.PI*.84).rotateZ(Math.PI/2).rotateX(-Math.PI/2).translate(s*.93,.57,z),1)
  add(block(s*.93,.52,z-R-.13,.56,.60,.018),1)
 }
 if(delivery){
  // 옆 보호대와 뒤 추돌 막이
  for(const s of [-1,1])for(const y of [.62,.88])add(block(s*1.18,y,4.55,.035,.10,1.0),2)
  add(block(0,.60,.05,2.30,.13,.09),3);for(const s of [-1,1])add(block(s*.62,.82,.09,.07,.40,.10),3)
 }else{
  // 연결 장치와 공기 호스
  add(new T.CylinderGeometry(.46,.50,.10,22).translate(0,1.13,3.21),1)
  for(const x of [-.28,-.14,.14])add(tube([[x,1.9,5.30],[x*1.2,1.45,5.26],[x*.9,1.55,5.20],[x,2.0,5.18]],.016),x<0?4:1)
 }
 const out=mergeGeometries(g);out.computeBoundingSphere();return out
}
// 짐칸. z0~z1, 바닥 y0, 천장 y1. 옆면 그림은 앞쪽 5.2m 를 한 번, 나머지는 무늬만 이어 붙인다
export function cargoBox(z0,z1,y0,y1,delivery){
 const P=[],Q=[],U=[],W=1.248,face=(a,b,c,d,n,ua,ub,uc,ud)=>{for(const [p,u] of [[a,ua],[b,ub],[c,uc],[a,ua],[c,uc],[d,ud]]){P.push(...p);Q.push(...n);U.push(...u)}},w=spotUV(0)
 const span=y1-y0,segs=[],PW=.4715,full=PW*11,cut=(z,l,plain)=>{if(z-l<z0)l=z-z0;if(l>.001)segs.push([z-l,z,plain?0:full-l,plain?l:full])}
 // 표기가 있는 판 한 벌을 가운데 두고 앞뒤는 무늬만 두 칸씩 잇는다
 let z=z1;if(z1-z0>full+1)for(let k=0;k<3;k++){cut(z,PW*2,true);z-=PW*2}cut(z,full);z-=full;while(z>z0+.001){cut(z,PW*2,true);z-=PW*2}
 for(const s of [-1,1])for(const [a,b,ta,tb] of segs){
  // 글자가 양쪽에서 바로 읽히게 한쪽은 그림의 앞뒤를 바꾼다
  const uv=(t,y)=>uvOf('panel',s<0?t:full-t,y)
  const p=[[s*W,y0,b],[s*W,y0,a],[s*W,y1,a],[s*W,y1,b]],u=[uv(tb,0),uv(ta,0),uv(ta,2.68),uv(tb,2.68)]
  s>0?face(...p,[1,0,0],...u):face(p[1],p[0],p[3],p[2],[-1,0,0],u[1],u[0],u[3],u[2])
 }
 const r=(x,y)=>uvOf('rear',x,1.16+(y-y0)/span*2.62)
 face([W,y0,z0],[-W,y0,z0],[-W,y1,z0],[W,y1,z0],[0,0,-1],r(-W,y0),r(W,y0),r(W,y1),r(-W,y1))
 face([-W,y0,z1],[W,y0,z1],[W,y1,z1],[-W,y1,z1],[0,0,1],w,w,w,w);face([-W,y1,z1],[W,y1,z1],[W,y1,z0],[-W,y1,z0],[0,1,0],w,w,w,w);face([-W,y0,z0],[W,y0,z0],[W,y0,z1],[-W,y0,z1],[0,-1,0],...Array(4).fill(spotUV(3)))
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(Q,3));g.setAttribute('uv0',new T.Float32BufferAttribute(U,2));g.setAttribute('upper',new T.Float32BufferAttribute(new Float32Array(P.length/3),1))
 const parts=[g],add=(q,c)=>parts.push(dress(q,c)),c=(z0+z1)/2,l=z1-z0
 // 모서리 알루미늄 틀
 for(const s of [-1,1]){
  add(block(s*(W+.006),y0+.045,c,.034,.12,l+.02),2);add(block(s*(W-.004),y1-.028,c,.05,.085,l+.02),2)
  for(const z of [z0+.01,z1-.01])add(new T.CylinderGeometry(.045,.045,span,10).translate(s*(W-.028),(y0+y1)/2,z),2)
 }
 for(const z of [z0,z1])add(block(0,y1-.028,z,W*2,.085,.05),2)
 add(block(0,y0-.06,c,1.0,.12,l-.3),3)
 if(delivery){
  // 냉동기: 짐칸 지붕 앞쪽의 납작한 상자
  add(pillow(1.55,1.05,.17,.12).rotateX(-Math.PI/2).translate(0,y1+.09,z1-.72),5);for(const x of [-.38,.38]){add(new T.CylinderGeometry(.27,.27,.02,24).translate(x,y1+.18,z1-.72),1);add(new T.TorusGeometry(.27,.012,5,26).rotateX(Math.PI/2).translate(x,y1+.19,z1-.72),3);for(let k=0;k<3;k++)add(block(x,y1+.195,z1-.72,.53,.006,.010,0,k*Math.PI/3),3)}
 }else{
  // 트레일러: 옆 보호대, 접이식 받침다리, 뒷바퀴 흙받이, 공구함
  for(const s of [-1,1]){for(const y of [.62,.88,1.10])add(block(s*1.18,y,-.35,.035,.085,2.9),2);for(const z of [-1.6,-.35,.9])add(block(s*1.165,.88,z,.03,.56,.06),3)
   add(block(s*.92,.72,1.75,.14,.95,.14),3);add(block(s*.92,.23,1.75,.30,.04,.30),3);add(block(s*.93,.52,-4.30,.56,.60,.018),1)}
  for(const z of [-3.64,-2.49])add(new T.CylinderGeometry(.07,.07,1.9,10).rotateZ(Math.PI/2).translate(0,.547,z),3)
 }
 const out=mergeGeometries(parts);out.computeBoundingSphere();return out
}
// 바퀴: +X 가 바깥. 정점색(trimMaterial)으로 칠한다. 앞바퀴는 볼록, 뒷바퀴는 겹바퀴라 안으로 들어간다
export function lorryWheel(rear){
 const g=[],c=new T.Color(),put=(q,col)=>{q=q.index?q.toNonIndexed():q;q.deleteAttribute('uv');const n=q.attributes.position.count,a=new Float32Array(n*3);c.set(col);for(let i=0;i<n;i++)c.toArray(a,i*3);q.setAttribute('color',new T.BufferAttribute(a,3));g.push(q)}
 const S=28,lathe=(p,col)=>put(new T.LatheGeometry(p.map(q=>new T.Vector2(...q)),S).rotateZ(-Math.PI/2),col),R=AXLE.r,o=.15
 const tyre=x=>[[.305,x-o],[.42,x-o-.008],[R-.03,x-o+.006],[R,x-o+.035],[R,x-.055],[R-.014,x-.050],[R-.014,x-.038],[R,x-.033],[R,x+.033],[R-.014,x+.038],[R-.014,x+.050],[R,x+.055],[R,x+o-.035],[R-.03,x+o-.006],[.42,x+o+.008],[.33,x+o],[.305,x+o-.015]]
 lathe(tyre(0),0x151617);if(rear)lathe([[.305,-.33-o],[R-.02,-.33-o],[R,-.33-o+.035],[R,-.33+o-.035],[R-.02,-.33+o],[.305,-.33+o]],0x151617)
 for(const r of [.375,.455])put(new T.TorusGeometry(r,.0035,4,S).rotateY(Math.PI/2).translate(o+.0065,0,0),0x232527)
 const f=rear?.005:.125
 lathe([[.318,o-.004],[.300,o-.002],[.288,o-.03],[.280,rear?-.02:.09],[.262,rear?-.03:.085]],0x9da2a5)
 lathe([[.264,rear?-.032:.083],[.215,f-.012],[.165,f],[.125,f],[.118,f]],0x90969a)
 lathe([[.120,f],[.112,f+(rear?.10:.035)],[.085,f+(rear?.13:.055)],[0,f+(rear?.135:.06)]],0x5d6367)
 for(let i=0;i<10;i++){const a=i*Math.PI/5;put(new T.CylinderGeometry(.013,.015,.034,6).rotateZ(-Math.PI/2).translate(f+.014,Math.sin(a)*.143,Math.cos(a)*.143),0x6d7377);const b=a+Math.PI/10;put(new T.CylinderGeometry(.021,.021,.006,12).rotateZ(-Math.PI/2).translate((f+(rear?-.032:.083))/2-.004+(rear?.006:0),Math.sin(b)*.226,Math.cos(b)*.226),0x0c0d0e)}
 lathe([[0,rear?-.05:-.02],[.29,rear?-.05:-.02]],0x0d0e0f)
 const out=mergeGeometries(g);out.computeBoundingSphere();return out
}
