// AI 데이터 대표동(campus.glb)에 덧붙이는 세부. 좌표는 사업지 기준 미터.
// 본체 벽은 x -54~30, z -29~9, 옥상 29.4. 모델을 바꾸면 벽 위치를 다시 잰다. 배치는 추정.
export function mainHall({solid,mats,slim,cyl}){
 const {glass,slimMat,lights,alloy,floor}=mats,pi=Math.PI
 const thin=(x,y,z,w,h,l,c,near=false,rz=0,rx=0)=>solid(slimMat,x,y,z,w,h,l,c,0,slim,near,rz,rx)
 const glow=(x,y,z,w,h,l,c=0xffe2b8)=>solid(lights,x,y,z,w,h,l,c,0,slim)
 const FIN=0xaaa296,LINE=0x2c3338,back=-29,n=15,x0=-51.5,pitch=5.4
 // 뒷벽: 앞면과 같은 간격의 세로 날개, 사이마다 창과 환기구를 번갈아 놓는다
 for(let i=0;i<=n;i++){const x=x0+i*pitch-pitch/2;if(x<29.5)thin(x,20.8,back-.34,.38,17,.7,FIN)}
 for(let i=0;i<n;i++){
  const x=x0+i*pitch;if(x>28)continue
  // 위층 창
  solid(glass,x,25.4,back-.1,3.5,3.4,.24,0xffffff)
  for(const e of [-1,1]){thin(x,25.4+e*1.76,back-.2,3.8,.14,.34,LINE);thin(x+e*1.8,25.4,back-.2,.14,3.6,.34,LINE)}
  thin(x,25.4,back-.24,.08,3.4,.1,LINE,true)
  // 창마다 다르게 내린 블라인드. 같은 방이 줄지어 보이지 않게 한다
  const drop=[2.7,.9,3.4,0,1.7,3.4,1.2,2.2,0,3.4,1.5,2.9,.6,3.4,2][i]
  if(drop)thin(x,27.1-drop/2,back-.235,3.44,drop,.03,[0xb9b8b1,0xa7a9a6,0xc4c0b4][i%3])
  // 아래층 환기구와 창
  if(i%3===1){solid(glass,x,16.6,back-.1,3.5,5.6,.24,0xffffff);for(const e of [-1,1]){thin(x,16.6+e*2.86,back-.2,3.8,.14,.34,LINE);thin(x+e*1.8,16.6,back-.2,.14,5.8,.34,LINE)}thin(x,16.6,back-.24,3.5,.09,.1,LINE,true)}
  else{thin(x,16.6,back-.08,4,5.8,.16,0x23292d);for(let j=0;j<14;j++)thin(x,14.05+j*.39,back-.24,3.9,.09,.22,0x8b9498,j%2>0);for(const e of [-1,1])thin(x+e*2,16.6,back-.2,.1,5.9,.3,0x6d767a)}
 }
 thin(-12,29.1,back-.5,84.4,.2,1,FIN);thin(-7,12.5,back-.5,73,.16,1,0x6d767a)
 // 하역문 네 곳의 셔터와 노란 문틀
 for(const x of [-39.35,-23.4,-5.4,11.65]){
  thin(x,3.5,back-.16,5,4.6,.12,0x6f7a80);for(let j=0;j<10;j++)thin(x,1.5+j*.45,back-.24,4.9,.05,.05,0x4a545a,true)
  for(const e of [-1,1])thin(x+e*2.62,3.55,back-.2,.2,4.8,.24,0xc79a3e);glow(x,6.1,back-.4,2,.1,.2)
 }
 // 뒷마당: 벽을 따라가는 배관과 받침, 하역문 차양, 노란 보호대
 for(let k=0;k<3;k++)solid(alloy,-7,[6.9,7.6,8.15][k],back-.75-k*.12,[.42,.34,.26][k],72,[.42,.34,.26][k],[0xb4bcbf,0x8d989c,0xb4bcbf][k],0,cyl,false,pi/2)
 for(let x=-42;x<29;x+=4)thin(x,7.4,back-.7,.12,1.9,1,0x59636b,true)
 for(let x=-41;x<30;x+=3.6)solid(alloy,x,.85,-39.6,.18,1.1,.18,0xd6b34b,0,cyl,true)
 // 옆 부속동 옥상의 난간과 설비
 for(const [a,b,c,d] of [[-51,-36.2,15.6,.06],[-58.7,-32.8,.06,7],[-43.3,-32.8,.06,7]])for(const y of [17.1,17.6])thin(a,y,b,c,.06,d,0xa3abae)
 // 오른쪽 옆벽: 높은 띠창과 비상계단
 const side=30
 {const y=15.4;solid(glass,side+.1,y,-10,.24,3,24,0xffffff);for(const e of [-1,1]){thin(side+.2,y+e*1.56,-10,.34,.14,24.3,LINE);thin(side+.2,y,-10+e*12.05,.34,3.2,.14,LINE)}for(let i=1;i<10;i++)thin(side+.24,y,-22+i*2.4,.1,3,.08,LINE,i%2>0)}
 {
  const z0=-26,run=4.4,land=3.5
  for(let j=1;j<=8;j++){
   const y=1+j*land,d=j%2?1:-1,ang=Math.atan2(land,run),len=Math.hypot(land,run)
   thin(side+1,y,z0+d*(run/2+.5),1.7,.1,1.1,0x7d878c);thin(side+1.82,y+1.05,z0+d*(run/2+.5),.05,.05,1.1,0xa3abae)
   for(const r of [.35,1.7])thin(side+r,y-land/2,z0,.06,.22,len,0x59636b,false,0,-d*ang)
   thin(side+1.8,y-land/2+1,z0,.05,.05,len,0xa3abae,false,0,-d*ang)
   for(let m=1;m<12;m++)thin(side+1,y-land+m/12*land,z0+d*(m/12-.5)*run,1.3,.04,.26,0x98a1a5,true)
  }
  for(const q of [-1,1])thin(side+1.8,15,z0+q*(run/2+1),.12,28,.12,0x59636b)
 }
 // 옥상: 난간, 설비 가림벽 사이 배선 통로, 천창, 안테나
 for(const y of [30.55,31])for(const e of [-1,1]){thin(-12,y,-10+e*18.7,83.4,.07,.07,0xa3abae);thin(-12+e*41.7,y,-10,.07,.07,37.4,0xa3abae)}
 for(let i=0;i<=28;i++)for(const e of [-1,1])thin(-12+(i/28-.5)*83.4,30.4,-10+e*18.7,.06,1.2,.06,0xa3abae,true)
 for(let i=0;i<=12;i++)for(const e of [-1,1])thin(-12+e*41.7,30.4,-10+(i/12-.5)*37.4,.06,1.2,.06,0xa3abae,true)
 for(let i=0;i<7;i++){const x=-44+i*11;thin(x,29.75,5.6,3.4,.6,2.4,0xb9bdbb);solid(glass,x,30.08,5.6,3,.08,2,0xffffff)}
 thin(-9.6,29.75,-10,1,.3,30,0x8d989c);for(let k=-1;k<2;k++)thin(-9.6+k*.3,29.95,-10,.16,.12,30,LINE)
 for(const [x,h] of [[-9,7],[-7.6,5],[-10.6,4]]){solid(alloy,x,29.4+h/2,-26.5,.12,h,.12,0xb0b6ba,0,cyl);thin(x,29.4+h*.86,-26.5,.5,.9,.2,0xd3d6d4)}
 // 변전 마당: 울타리와 문, 방유턱, 전선과 표지
 const L=-23.5,R=21.5,F=66.6,B=98.4
 for(const [ax,az,bx,bz] of [[L,F,R,F],[L,B,R,B],[L,F,L,B],[R,F,R,B]]){
  const w=bx-ax,l=bz-az,len=Math.hypot(w,l),k=Math.round(len/2.6),along=l>0
  for(const y of [.35,1.3,2.3])thin((ax+bx)/2,y,(az+bz)/2,along?.05:len,.05,along?len:.05,0x7d878c)
  for(let i=0;i<=k;i++)thin(ax+w*i/k,1.25,az+l*i/k,.08,2.5,.08,0x59636b)
  for(let i=0;i<len/.26;i++)thin(ax+w*i*.26/len,1.3,az+l*i*.26/len,.02,2.05,.02,0x6b757a,true)
 }
 for(const [x,z] of [[-6,F-.06],[9,F-.06],[-6,B+.06]]){thin(x,1.5,z,.8,.55,.04,0xe0b83a);thin(x,1.5,z+(z<80?-.03:.03),.5,.1,.02,0x1c2023,true)}
 for(const x of [-16,-1,14]){
  for(const e of [-1,1]){solid(floor,x+e*5.9,.8,82,.3,.45,24,0xb7b8b2);solid(floor,x,.8,82+e*12,12,.45,.3,0xb7b8b2)}
  for(const z of [76,88]){
   const g=z===76?70:94,dz=g-z,len=Math.hypot(dz,2.3)
   for(const j of [-2.8,0,2.8])thin(x+j,7.75,(z+g)/2,.045,.045,len,0x1c2023,false,0,-Math.atan2(2.3,dz)+(dz>0?0:pi))
   solid(alloy,x+2.4,5.9,z-1.4,1.1,3.6,1.1,0x8a969c,0,cyl,false,pi/2);for(const e of [-1,1])thin(x+2.4+e,5.2,z-1.4,.12,.8,.5,0x59636b)
   thin(x-3.9,2.2,z+1.2,.3,1.5,1,0xb7bfc2);thin(x-4.07,2.5,z+1.2,.02,.4,.5,0xe0b83a,true)
  }
 }
}
