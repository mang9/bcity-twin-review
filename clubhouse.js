// 클럽하우스에 덧붙이는 세부. 좌표는 건물 축 기준 미터, 앞면은 +z(코스 쪽). 배치는 추정.
import * as T from './vendor/three.module.min.js'
const cone=new T.CylinderGeometry(.03,.5,1,10)
// 골프 카트 차체의 옆모습(앞이 +x). 앞덮개, 낮은 발판, 좌석 받침, 가방 자리
const hull=(()=>{const s=new T.Shape();s.moveTo(-1.16,.30);s.lineTo(1.10,.30);s.quadraticCurveTo(1.24,.34,1.22,.52);s.quadraticCurveTo(1.16,.74,.90,.86);s.lineTo(.68,.95);s.quadraticCurveTo(.60,.94,.60,.84);s.lineTo(.50,.40);s.lineTo(.06,.38);s.lineTo(.02,.68);s.quadraticCurveTo(0,.74,-.08,.74);s.lineTo(-.62,.76);s.lineTo(-.72,.58);s.lineTo(-1.12,.56);s.quadraticCurveTo(-1.22,.50,-1.16,.30)
 return new T.ExtrudeGeometry(s,{depth:1.06,bevelEnabled:true,bevelSize:.035,bevelThickness:.045,bevelSegments:3,curveSegments:6}).translate(0,0,-.53).rotateY(-Math.PI/2)})()
const puff=(()=>{const s=new T.Shape(),a=.5,r=.16;s.moveTo(-a+r,-a);s.lineTo(a-r,-a);s.quadraticCurveTo(a,-a,a,-a+r);s.lineTo(a,a-r);s.quadraticCurveTo(a,a,a-r,a);s.lineTo(-a+r,a);s.quadraticCurveTo(-a,a,-a,a-r);s.lineTo(-a,-a+r);s.quadraticCurveTo(-a,-a,-a+r,-a);return new T.ExtrudeGeometry(s,{depth:.9,bevelEnabled:true,bevelSize:.0,bevelThickness:.05,bevelSegments:2,curveSegments:4}).translate(0,0,-.45).rotateY(Math.PI/2)})()
export function clubhouse(W,L,H,t){
 const {solid,mats,slim,box,cyl,disk,bush,vary}=t,{slimMat,lights,alloy,floor,green,stone,clad}=mats,pi=Math.PI
 const thin=(x,y,z,w,h,l,c,near=false,rx=0,extra=0)=>solid(slimMat,x,y,z,w,h,l,c,extra,slim,near,0,rx)
 const glow=(x,y,z,w,h,l,near=false)=>solid(lights,x,y,z,w,h,l,0xffe2b8,0,slim,near)
 const OAK=0x86705a,DARK=0x33393d,RAIL=0x4d5458,tilt=.191,k=Math.tan(tilt)
 const roof=z=>H+1.71-(Math.abs(z)-L*.274)*k      // 지붕면 가운데 높이
 for(const d of [-1,1]){
  // 처마: 목재 천장, 매입등, 물받이와 선홈통
  thin(0,H+1.46,d*L*.274,W+4.7,.05,L*.57-.2,OAK,false,d*tilt)
  for(let i=0;i<19;i++)glow(((i+.5)/19-.5)*W,roof(18.8)-.29,d*18.8,.26,.05,.26)
  thin(0,roof(19.5)-.02,d*19.55,W+5.1,.24,.2,DARK)
  for(const e of [-1,1])thin(e*(W/2+.12),H/2-.2,d*(L/2-.5),.13,H-.6,.13,0x6b6258)
  // 지붕: 천창과 틀, 눈막이
  for(let i=-3;i<=3;i++){if(d<0&&!i)continue;const x=i*11,z=d*7.4;thin(x,roof(z)+.29,z,3.3,.16,2.5,DARK,false,d*tilt);solid(alloy,x,roof(z)+.36,z,2.95,.08,2.15,0x7f97a4,0,box,false,0,d*tilt);thin(x,roof(z)+.42,z,.07,.04,2.2,DARK,true,d*tilt)}
  for(const z of [15.4,16.6])thin(0,roof(z)+.4,d*z,W+3,.06,.06,0x8d969a)
  // 박공벽의 목재 살
  for(let j=0;j<12;j++){const y=H+.16+j*.27,half=Math.min(L/2+.4,L*.274+(H+1.46-y)/k);if(half>.3)thin(d*(W/2+.36),y,0,.16,.19,half*2,j%2?0x786450:OAK)}
  thin(d*(W/2+.24),H+1.2,0,.06,2.2,14,0x2a2f32)
 }
 thin(0,roof(0)+.05,0,W+5,.26,.7,DARK)
 // 돌 굴뚝 둘
 for(const x of [-27,16]){solid(stone,x,H+3.7,-3.4,2.6,5,1.7,0xb3a48f);solid(stone,x,H+6.25,-3.4,2.9,.2,2,0xd8d2c5);for(const e of [-.6,.6])solid(alloy,x+e,H+6.7,-3.4,.55,.8,.55,0x59636b,0,cyl)}
 // 2층 발코니: 난간, 아래 조명, 긴 의자와 탁자
 const by=H*.52+.215,bx=W/2+1.85,bz=L/2+2.85
 for(const d of [-1,1]){
  thin(0,by+1.12,d*bz,bx*2,.07,.12,OAK);thin(d*bx,by+1.12,0,.12,.07,bz*2,OAK)
  for(const y of [.2,.43,.66,.89]){thin(0,by+y,d*bz,bx*2,.025,.025,RAIL,true);thin(d*bx,by+y,0,.025,.025,bz*2,RAIL,true)}
  for(let i=0;i<=40;i++)thin((i/40-.5)*bx*2,by+.55,d*bz,.05,1.1,.05,RAIL,i%2>0)
  for(let i=1;i<18;i++)thin(d*bx,by+.55,(i/18-.5)*bz*2,.05,1.1,.05,RAIL,i%2>0)
  for(let i=0;i<19;i++)glow(((i+.5)/19-.5)*W,by-.46,d*(L/2+1.6),.24,.05,.24)
  thin(0,by-.24,d*(bz+.18),W+4.1,.46,.05,0x5a4636)
  for(let i=0;i<9;i++){
   const x=(i-4)*9.2+1.4,z=d*(L/2+1.75)
   if(i%3===2){thin(x,by+.72,z,.9,.05,.9,0xddd8cc,true);thin(x,by+.36,z,.08,.7,.08,DARK,true)
    for(const e of [-1,1]){thin(x+e*.85,by+.44,z,.5,.08,.5,0x4d6a5a,true);thin(x+e*1.07,by+.72,z,.06,.5,.5,0x4d6a5a,true);thin(x+e*.85,by+.2,z,.4,.4,.05,DARK,true)}}
   else{thin(x,by+.32,z,1.7,.1,.66,0xcfc6b4,true);thin(x-.98,by+.52,z,.1,.6,.66,0xcfc6b4,true);thin(x,by+.14,z,1.5,.26,.05,DARK,true)}
  }
 }
 // 기둥의 벽등과 금속 받침
 for(const d of [-1,1])for(let i=0,x=-W*.47;x<W*.5;x+=4.45,i++){
  thin(x,.42,d*(L/2),.42,.5,1.4,0x3d3a36,true)
  if(i%2){thin(x,3.1,d*(L/2+.72),.18,.5,.16,DARK);glow(x,3.1,d*(L/2+.82),.1,.34,.06)}
 }
 // 뒤쪽 식당 테라스: 나무 데크, 드나드는 문, 파라솔 탁자, 화단과 줄조명
 const z0=-L/2-1,z1=-L/2-10,zc=(z0+z1)/2,dw=70
 solid(floor,0,.19,zc,dw,.18,z0-z1,0xa78a68);for(let i=1;i<18;i++)thin(0,.285,z0-i*.5,dw,.012,.03,0x6e563d,true)
 for(const x of [-22.25,-4.45,13.35,26.7]){
  const u=x-.2;thin(u,2.7,-L/2-.36,3.6,.16,.3,DARK);for(const e of [-1,0,1])thin(u+e*1.72,1.45,-L/2-.36,e?.16:.1,2.5,.3,DARK)
  for(const e of [-1,1])thin(u+e*.24,1.3,-L/2-.56,.05,.7,.05,0xc9ced0,true)
 }
 for(let i=0;i<14;i++){
  const x=((i>>1)-3)*9.6+(i%2?4.4:0),z=i%2?z1+2.4:z0-2.6;if(Math.abs(x)>dw/2-2)continue
  for(const {geo,mat} of t.props.set)solid(mat,x,.29,z,1.08,1,1.08,0xffffff,pi/4+((i*5)%7-3)*.05,geo,true)
  if(i%4<2||i%2){solid(slimMat,x,1.7,z,.07,2.9,.07,0xb79a74,0,cyl);solid(slimMat,x,3.02,z,3.3,.62,3.3,[0xd9d0bd,0x5d6f62,0xd9d0bd][i%3],0,cone)}
 }
 for(let i=0;i<8;i++){
  const x=(i-3.5)*8.6,w=6.4;solid(clad,x,.44,z1-.4,w,.7,1,0xbdb3a2);solid(green,x,.8,z1-.4,w-.2,.06,.8,0x5f6d42)
  for(let j=0;j<6;j++)bush(x+(j-2.5)*1.03,.8,z1-.4,.95,.55+vary()*.45,j%3?0:1)
 }
 for(let i=0;i<=7;i++){const x=(i/7-.5)*(dw-1);thin(x,2.1,z1+.35,.1,3.7,.1,DARK);if(i<7)for(let j=1;j<8;j++){const f=j/8,y=3.85-Math.sin(f*pi)*.5;glow(x+f*(dw-1)/7,y,z1+.35,.09,.12,.09,true);thin(x+f*(dw-1)/7,y+.1,z1+.35,(dw-1)/56,.015,.015,DARK,true)}}
 // 퍼팅 연습장
 solid(green,-6,.02,-39,21,.07,17,0x52643a,0,disk);solid(green,-6,.045,-39,18.4,.07,14.4,0x637a42,0,disk)
 for(const [x,z] of [[-11,-41],[-4,-36.5],[1,-41.5]]){solid(slimMat,x,.085,z,.26,.02,.26,0x1c2023,0,disk,true);solid(slimMat,x,.8,z,.03,1.5,.03,0xe8e7d9,0,cyl);thin(x+.24,1.42,z,.46,.28,.02,0xb5463c)}
 // 카트: 앞이 +z
 const cart=(x,y,z,yaw,c)=>{
  const q=Math.cos(yaw),s=Math.sin(yaw),p=(u,h,v,w,hh,l,col,rx=0)=>thin(x+u*q+v*s,y+h,z-u*s+v*q,w,hh,l,col,true,rx,yaw)
  solid(slimMat,x,y,z,1,1,1,c,yaw,hull,true);const pad=(h,v,w,hh,l,rx=0)=>solid(slimMat,x+v*s,y+h,z+v*q,w,hh,l,0xcfc3ab,yaw,puff,true,0,rx)
  pad(.82,-.28,1.06,.13,.54);pad(1.12,-.60,1.06,.50,.11,-.14);solid(slimMat,x-.12*s,y+1.95,z-.12*q,1.24,.075,1.86,0xf0ede5,yaw,puff,true)
  p(0,.42,.33,1.0,.02,.42,0x26292b);p(0,.36,1.22,1.06,.10,.08,0x24282a);p(.26,1.02,.50,.03,.03,.34,DARK,-.7);solid(slimMat,x+.26*q+.38*s,y+1.10,z-.26*s+.38*q,.36,.03,.36,0x1c1f21,yaw,cyl,true,0,.75);p(0,1.40,.70,1.06,.02,.02,DARK)
  for(const e of [-1,1]){p(e*.56,1.35,.72,.05,1.15,.05,DARK);p(e*.56,1.35,-.92,.05,1.15,.05,DARK);p(e*.40,.60,1.225,.17,.075,.04,0xf4efdc);p(e*.60,1.02,-.28,.03,.03,.46,DARK)
   solid(slimMat,x+e*.26*q-1.02*s,y+.98,z-e*.26*s-1.02*q,.28,.95,.28,[0x31456e,0x7a3d34][e>0?1:0],0,cyl,true)
   for(const v of [-.78,.82]){solid(slimMat,x+e*.56*q+v*s,y+.25,z-e*.56*s+v*q,.5,.2,.5,0x1c2023,yaw,disk,true,pi/2);solid(slimMat,x+e*.60*q+v*s,y+.25,z-e*.60*s+v*q,.27,.14,.27,0xc3c7c8,yaw,disk,true,pi/2);solid(slimMat,x+e*.605*q+v*s,y+.25,z-e*.605*s+v*q,.10,.15,.10,0x4a5054,yaw,cyl,true,pi/2)}}
 }
 // 서쪽 카트 정류장: 포장, 목재 지붕, 카트 여덟 대
 const cx=-52.2
 solid(floor,cx,.05,0,10.6,.15,30,0xb3ad9f);thin(cx,3.55,0,6.4,.2,28,0x5a4636);thin(cx,3.43,0,6.2,.05,27.8,OAK);thin(cx,3.68,0,6.6,.07,28.2,DARK)
 for(let i=0;i<=4;i++)for(const e of [-1,1])thin(cx+e*2.7,1.8,(i-2)*6.6,.2,3.4,.2,0x5a4636)
 for(let i=0;i<8;i++){const z=(i-3.5)*3.3;cart(cx,.12,z,-pi/2,[0xe9e6dc,0x3f5f4c][i%3===1?1:0]);thin(cx,.13,z+1.65,4.6,.012,.1,0xe8e4d6,true);glow(cx,3.38,z,1.2,.05,.12)}
 cart(39.5,.61,21.2,pi/2,0xe9e6dc);cart(35.9,.61,21.2,pi/2,0x3f5f4c)
}
