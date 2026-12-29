import * as T from './vendor/three.module.min.js'

// 바이오 MICE: 원형 광장을 감싸는 흰 띠 저층부와 세 동. 히어로 영상의 형태를 따른 추정 모델.
// 좌표는 부지 중심 기준 미터(u 긴 쪽, v 하천 쪽). 배치 자료는 tools/mice.mjs
const P=[12,2],R=30,pi=Math.PI
const at=(a,r=R)=>[P[0]+Math.cos(a)*r,P[1]+Math.sin(a)*r]
function fillet(pts){
 const out=[]
 pts.forEach(([x,y,r=0],i)=>{
  if(!r)return out.push([x,y])
  const n=pts.length,[a,b]=pts[(i+n-1)%n],[c,d]=pts[(i+1)%n],u=Math.hypot(a-x,b-y),v=Math.hypot(c-x,d-y)
  const p=[(a-x)/u,(b-y)/u],q=[(c-x)/v,(d-y)/v],half=Math.acos(Math.max(-1,Math.min(1,p[0]*q[0]+p[1]*q[1])))/2
  const cut=Math.min(r/Math.tan(half),u*.49,v*.49),k=Math.max(3,Math.round(r*.9))
  const s=[x+p[0]*cut,y+p[1]*cut],e=[x+q[0]*cut,y+q[1]*cut]
  for(let j=0;j<=k;j++){const t=j/k,w=1-t;out.push([s[0]*w*w+2*x*w*t+e[0]*t*t,s[1]*w*w+2*y*w*t+e[1]*t*t])}
 })
 // 바깥쪽 법선이 늘 같은 방향이 되도록 도는 방향을 맞춘다
 const area=out.reduce((s,[x,y],i)=>{const [a,b]=out[(i+1)%out.length];return s+x*b-a*y},0)
 return area<0?out.reverse():out
}
function normals(p){
 return p.map(([x,y],i)=>{
  const n=p.length,[a,b]=p[(i+n-1)%n],[c,d]=p[(i+1)%n],u=Math.hypot(x-a,y-b)||1,v=Math.hypot(c-x,d-y)||1
  const e=[(y-b)/u,-(x-a)/u],f=[(d-y)/v,-(c-x)/v],m=[e[0]+f[0],e[1]+f[1]],l=Math.hypot(...m)||1
  return {e,f,m:[m[0]/l,m[1]/l],k:1/Math.max(.45,(m[0]*e[0]+m[1]*e[1])/l),sharp:e[0]*f[0]+e[1]*f[1]<.86}
 })
}
const offset=(p,d)=>{const n=normals(p);return p.map(([x,y],i)=>[x+n[i].m[0]*d*n[i].k,y+n[i].m[1]*d*n[i].k])}
// 둘레를 따라 세운 벽. cell을 주면 유리 칸 좌표를, 아니면 미터 좌표를 만든다.
// cell 셋째 값은 층 번호. 빼면 층마다 같은 방이 줄지어 보인다.
function wall(p,y0,y1,cell){
 const n=normals(p),pos=[],nor=[],uv=[],idx=[];let run=0
 const top=typeof y1==='function'?y1:()=>y1
 p.forEach(([x,y],i)=>{
  const j=(i+1)%p.length,[a,b]=p[j],len=Math.hypot(a-x,b-y);if(len<.001)return
  const f=n[i].f,s=n[i].sharp?f:n[i].m,e=n[j].sharp?f:n[j].m,k=pos.length/3
  for(const [X,Z,N,r] of [[x,y,s,run],[a,b,e,run+len]])for(const h of [y0,top(X,Z)]){
   pos.push(X,h,Z);nor.push(N[0],0,N[1]);uv.push(cell?r/cell[0]:r,cell?(h-y0)/cell[1]+(cell[2]||0):h)}
  idx.push(k,k+1,k+2,k+2,k+1,k+3);run+=len
 })
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);return g
}
function cap(p,y,down=false,holes=[]){
 const v=q=>q.map(([x,z])=>new T.Vector2(x,-z)),s=new T.Shape(v(p));for(const h of holes)s.holes.push(new T.Path(v(h)))
 const g=new T.ShapeGeometry(s);g.rotateX(-pi/2);g.translate(0,y,0)
 if(down){const i=g.index.array;for(let k=0;k<i.length;k+=3){const t=i[k];i[k]=i[k+1];i[k+1]=t}const n=g.attributes.normal;for(let k=0;k<n.count;k++)n.setY(k,-1)}
 return g
}
const ring=(r,n=72)=>Array.from({length:n},(_,i)=>at(i/n*2*pi,r))
const arc=(from,to,r=R,n=30)=>Array.from({length:n+1},(_,i)=>at(from+(to-from)*i/n,r))
const box=(u,v,w,l,r)=>fillet([[u-w/2,v-l/2,r],[u+w/2,v-l/2,r],[u+w/2,v+l/2,r],[u-w/2,v+l/2,r]])

export function forum({merge,put,mesh,solid,slim,beacon,arrays,bush,mats,tree,label,plant,rand,lamp}){
 const {clad,floor,glass,tower,green,alloy,stone,lawn,slimMat,lights}=mats
 const white=[],pave=[],panes=[],grass=[],steel=[]
 // 얇은 부재는 한 덩어리로 묶고 그림자를 뺀다
 const thin=(list,col,mat=slimMat)=>{const g=merge(list);g.userData.thin=true;put(mat,g,lift,col)}
 const band=(p,y,h,d,t=.5)=>{const a=offset(p,d),i=offset(p,d-t);return [wall(a,y,y+h),cap(a,y+h,false,[i]),cap(a,y,true,[i])]}
 const lift=-5   // 첫 화면을 굽는 도구가 바닥판으로 여기지 않도록 원점을 5 m 위에 둔다
 const F=4.1,TOP=16.4
 const u1=-2,u2=26,front=Math.sqrt(R*R-14*14),back=Math.sqrt(R*R-8*8)
 const west=fillet([[u1,36,5],[-108,36,15],[-108,-36,15],[4,-36,3],[4,P[1]-back],...arc(Math.atan2(-back,-8),Math.atan2(front,-14)-2*pi).slice(1,-1),[u1,P[1]+front]])
 const east=fillet([[u2,36,5],[104,36,15],[104,-36,15],[20,-36,3],[20,P[1]-back],...arc(Math.atan2(-back,8),Math.atan2(front,14)).slice(1,-1),[u2,P[1]+front]])
 for(const body of [west,east]){
  for(let j=0;j<4;j++){
   const y=j*F,o=offset(body,j*.28),s=offset(o,-1.25)
   panes.push(wall(s,y+.05,y+2.75,[1.81,2.7,j]))
   const a=y+2.55,b=j===3?TOP+1.15:y+F+.12
   steel.push(wall(offset(o,.05),a-.02,a+.10),cap(offset(o,.05),a-.02,true),wall(offset(o,.05),b-.10,b+.02))   // 흰 띠의 위아래 금속 마감선
   white.push(wall(o,a,b),cap(o,a,true));if(j<3)white.push(cap(o,b,false,[offset(o,-1.6)]))
  }
  const rim=offset(body,.84),inner=offset(body,.2)
  white.push(cap(rim,TOP+1.15,false,[inner]),wall([...inner].reverse(),TOP,TOP+1.15))
  pave.push(cap(inner,TOP+.12))
  grass.push(cap(offset(body,-3.4),TOP+.3))
  white.push(wall(offset(body,-3.2),TOP,TOP+.34))
 }
 // 광장: 동심원 포장, 둘레의 계단석, 가운데 선큰 정원
 pave.push(cap(box(-2,0,226,86,16),.13,false,[ring(R+.1)]))
 pave.push(cap(ring(R+.1),.13,false,[ring(10.5)]))
 for(const r of [14.2,18.6,23])solidRing(r,.55,.23,.03,stone,0x9a9b98)
 solidRing(11,1.1,.2,.95,clad,0xf0efeb);solidRing(11,.5,1.15,.12,floor,0xa58f77)
 grass.push(cap(ring(10),.34))
 function solidRing(r,t,y,h,mat,col){const o=ring(r),i=ring(r-t);put(mat,merge([wall(o,y,y+h),cap(o,y+h,false,[i]),wall([...i].reverse(),y,y+h)]),lift,col)}
 for(let k=0;k<5;k++)for(const [a,b] of [[Math.atan2(-back,-8)-.06,Math.atan2(front,-14)-2*pi+.22],[Math.atan2(-back,8)+.06,Math.atan2(front,14)-.22]]){
  const out=arc(a,b,R-.2,26),inn=arc(b,a,R-1.1-k*1.05,26),p=fillet([...out,...inn]),y=.2+(4-k)*.44
  put(k%2?floor:stone,merge([wall(p,.2,y+.44),cap(p,y+.44)]),lift,k%2?0xcfccc4:0xc4c2bb)
 }
 // 층마다 광장을 한 바퀴 도는 흰 회랑
 for(const [y,r,t] of [[F+3.35,R-.4,4.6],[2*F+3.35,R+.5,3.6]]){
  const o=ring(r+t-1.4,84),i=ring(r-1.4,84)
  white.push(wall(o,y,y+.95),wall([...i].reverse(),y,y+.95),cap(o,y+.95,false,[i]),cap(o,y,true,[i]))
  for(let k=0;k<42;k++){const [u,v]=at(k/42*2*pi,r-1.25);solid(alloy,u,y+1.5,v,.06,1.1,.06,0xaab3b6)}
  steel.push(wall(ring(r-1.2,84),y+1.95,y+2.02),wall([...ring(r-1.3,84)].reverse(),y+1.95,y+2.02))
 }
 // 업무동: 가로 띠 유리와 한쪽을 감싸는 흰 벽
 {
  const u=-58,v=22,w=54,l=20,y0=TOP,h=40,n=10,e=h/n,blue=new T.Color(1.15,1.65,2.1)
  solid(glass,u,y0+h/2,v,w-1.4,h,l-1.4,blue)
  const o=box(u,v,w,l,1.6)
  for(let j=1;j<=n;j++){const y=y0+j*e;white.push(wall(o,y-.55,y+.35),cap(o,y+.35),cap(o,y-.55,true))}
  for(const q of [-1,1])for(let i=0;i<=26;i++)solid(slimMat,u+(i/26-.5)*(w-3),y0+h/2,v+q*(l/2-(i%4?.42:.4)),i%4?.08:.16,h,i%4?.36:.6,i%4?0xb4c0c6:0x6f5c4c,0,slim)
  // 창 위로 내민 차양과 흰 띠의 금속 마감선. 양쪽 흰 벽 사이에만 둔다
  for(const q of [-1,1]){
   for(let j=1;j<=n;j++){
    solid(slimMat,u-4.3,y0+j*e-.63,v+q*(l/2+.22),40.4,.09,.98,0x6f7a80,0,slim)
    solid(slimMat,u-4.3,y0+j*e+.38,v+q*(l/2+.02),40.4,.07,.18,0x6f7a80,0,slim)
   }
   for(const j of [3,6,10])solid(lights,u-4.3,y0+j*e-.72,v+q*(l/2+.60),40.2,.09,.12,0xffe2b8,0,slim)
   solid(lights,u+15.95,y0+h/2,v+.2+q*10.76,.2,h,.2,0xffe2b8,0,slim)   // 흰 벽 모서리를 따라 선 세로 조명
  }
  const wall1=box(u+w/2-5.2,v+.2,11.6,l+1.4,.6);white.push(wall(wall1,y0,y0+h+4.6),cap(wall1,y0+h+4.6))
  const slot=box(u+w/2-7.4,v+.2,2.4,l+1.7,.1);panes.push(wall(slot,y0+3,y0+h+1,[1.2,3.9]))
  // 흰 측벽 가운데의 세로 유리 띠와 층마다 난 가로 홈
  const flank=box(u+w/2+.5,v+.2,.5,3.4,.05);panes.push(wall(flank,y0+2,y0+h+2,[1.7,4]))
  for(let j=1;j<=n;j++)for(const q of [-1,1])solid(alloy,u+w/2+.62,y0+j*e-.1,v+.2+q*6.2,.12,.16,8.6,0x9c9d9a)
  const wall2=box(u-w/2+1.2,v,2.6,l+.8,.4);white.push(wall(wall2,y0,y0+h+1.4),cap(wall2,y0+h+1.4))
  const pent=box(u-6,v-1,30,12,.6);white.push(wall(pent,y0+h,y0+h+3.6),cap(pent,y0+h+3.6))
  plant(u-6,y0+h+3.7,v-1,4,6,5)
  // 옥상: 난간벽, 포장, 정원 띠, 설비동 루버, 흰 벽 위 태양광
  const top=y0+h+.35,deck=box(u-4.5,v,39.5,l-.7,.3),grill=[]
  white.push(wall(deck,top,top+.95),wall([...offset(deck,-.35)].reverse(),top,top+.95),cap(deck,top+.95,false,[offset(deck,-.35)]))
  pave.push(cap(offset(deck,-.35),top+.03))
  thin(band(deck,top+1.35,.06,-.12,.08),0xb8c1c5);for(let i=0;i<=18;i++)for(const q of [-1,1])solid(slimMat,u-4.5+(i/18-.5)*39,top+1.15,v+q*(l/2-.5),.05,.42,.05,0xb8c1c5,0,slim)
  for(const [z,d] of [[v+7.3,2.6],[v-8.2,1.5]]){
   const bed=box(u-4.5,z,33,d,.2);white.push(wall(bed,top,top+.42));grass.push(cap(bed,top+.4))
   for(let i=0;i<30;i++)bush(u-20+i*1.07,top+.38,z+(rand()-.5)*(d-.9),1,.6+rand()*.5,i%3?0:1)
  }
  for(let i=0;i<5;i++)tree(u-18+i*6.6,top+.4,v+7.3,3.1+rand()*.9)
  for(let i=0;i<6;i++)grill.push(...band(pent,y0+h+1+i*.4,.07,.07));thin(grill,0x8b979d)
  const cope=y0+h+4.6;white.push(wall(wall1,cope,cope+.5),wall([...offset(wall1,-.35)].reverse(),cope,cope+.5),cap(wall1,cope+.5,false,[offset(wall1,-.35)]))
  thin(band(wall1,cope+.44,.08,.05,.45),0x9aa5aa);arrays(u+w/2-5.2,cope,v+.2,10,18,5)
 }
 // 테라스동: 층마다 물결처럼 나온 흰 발코니와 화분
 {
  const u=-56,v=-18,w=52,l=17,n=8,e=3.9,y0=TOP
  const sway=(j,d)=>box(u,v,w,l,6).map(([x,z])=>{const t=(x-u)/w,s=1.5+1.25*Math.sin(t*5.2+j*.42),k=Math.sign(z-v);return [x+Math.sign(x-u)*d*(.7+.5*Math.sin(j)),z+k*d*s]})
  const wood=[],edge=[],rails=[],leaves=[0x5d6c3c,0x4c5f34]
  // 물결 모양 발코니의 바깥 끝(v 방향 거리). 화분과 나무는 늘 이 안쪽에 놓는다
  const lip=(j,x)=>l/2+1.25*(1.5+1.25*Math.sin((x-u)/w*5.2+j*.42))
  for(let j=0;j<=n;j++){
   const y=y0+j*e,o=fillet(dense(sway(j,1.25)))
   if(j){white.push(wall(o,y-.42,y+.16),cap(o,y+.16));wood.push(cap(o,y-.42,true));edge.push(...band(o,y-.44,.05,.05,.3))}
   if(j<n){
    panes.push(wall(box(u,v,w-1,l-1,5),y,y+e,[1.81,e,j]))
    if(j){
     const rail=offset(o,-.25);rails.push(...band(rail,y+1.2,.07,.03,.08),...band(rail,y+.72,.04,.02,.05),...band(rail,y+.42,.04,.02,.05))
     rail.forEach(([x,z],i)=>{if(i%2===0)solid(slimMat,x,y+.68,z,.05,1.08,.05,0xc4cccf,0,slim)})
     pave.push(cap(offset(o,-.32),y+.175))
     for(const q of [-1,1])for(let i=0;i<9;i++){
      const x=u+(i/8-.5)*w*.80+(rand()-.5)*2,room=lip(j,x)-l/2
      if(room>1.0&&rand()<.82){
       // 난간 안쪽에 바닥까지 닿는 긴 화분
       const z=v+q*(lip(j,x)-.78),k=2.2+rand()*1.4;solid(clad,x,y+.40,z,k,.46,.6,0xc9c6be);solid(green,x,y+.63,z,k-.12,.05,.48,leaves[i%2])
       for(let m=0;m<4;m++)bush(x+(m/3-.5)*(k-.7),y+.6,z,.85,.55+rand()*.5,m%2)
       if(room>2.6&&i%3===1)tree(x,y+.6,z-q*.1,2.3+rand()*.5)
      }
     }
     // 발코니 천장의 매입등
     for(const q of [-1,1])for(let i=0;i<10;i++){const x=u+(i/9-.5)*w*.84;solid(lights,x,y+e-.44,v+q*(l/2+.35),.3,.05,.3,0xffdfae,0,slim)}
    }
   }
  }
  put(floor,merge(wood),lift,0xa98c6c);thin(edge,0x9aa5aa);thin(rails,0xc4cccf)
  // 옥상 정원: 난간벽, 포장길, 잔디, 나무, 그늘 시렁
  {
   const y=y0+n*e+.16,o=offset(box(u,v,w,l,6),.5)
   white.push(wall(o,y,y+.8),wall([...offset(o,-.35)].reverse(),y,y+.8),cap(o,y+.8,false,[offset(o,-.35)]))
   thin(band(o,y+1.2,.06,-.12,.08),0xb8c1c5);o.forEach(([x,z],i)=>{if(i%2===0)solid(slimMat,x,y+1,z,.05,.42,.05,0xb8c1c5,0,slim)})
   pave.push(cap(offset(o,-.35),y+.02))
   for(const [a,z,g,d] of [[u+5,v+6.4,30,2.6],[u+5,v-6.4,30,2.6],[u-18.5,v+4.4,9,5.6]]){const bed=box(a,z,g,d,1);white.push(wall(bed,y,y+.4));grass.push(cap(bed,y+.38));for(let i=0;i<g*.8;i++)bush(a+(rand()-.5)*(g-1.4),y+.36,z+(rand()-.5)*(d-1.2),1,.6+rand()*.6,i%2);for(let i=0;i<g/6;i++)tree(a+(i+.5)/Math.ceil(g/6)*(g-3)-(g-3)/2,y+.38,z,3+rand())}
   for(let i=0;i<9;i++)solid(slimMat,u-18.5+(i/8-.5)*8,y+2.75,v-3.6,.14,.2,6.2,0xa98c6c,0,slim)
   for(const a of [-1,1])for(const b of [-1,1])solid(clad,u-18.5+a*3.6,y+1.35,v-3.6+b*2.6,.2,2.7,.2,0xe4e2db)
   for(const b of [-1,1])solid(clad,u-18.5,y+2.6,v-3.6+b*2.6,8.6,.24,.18,0xe4e2db)
   for(const a of [-1,1])solid(floor,u-18.5+a*1.8,y+.42,v-3.6,.5,.1,3.4,0xa58f77)
  }
  const pent=box(u+5,v,26,9,2);white.push(wall(pent,y0+n*e,y0+n*e+3.4),cap(pent,y0+n*e+3.4))
  {const g=[];for(let i=0;i<6;i++)g.push(...band(pent,y0+n*e+.95+i*.36,.07,.07));thin(g,0x8b979d)}
  plant(u+5,y0+n*e+3.5,v,3.6,5,4)
 }
 // 유리 타워: 두 층 높이 기단, 층마다 얇은 흰 띠, 비스듬히 잘린 유리 관
 {
  const u=72,v=8,w=29,y0=TOP,b=8.4,n=19,e=4,base=box(u,v,w+8,w+6,2),o=box(u,v,w,w,1.2),yb=y0+b,yt=yb+n*e
  panes.push(wall(offset(base,-1.4),y0,yb,[1.81,4.2]))
  for(const y of [y0+4.2,yb])white.push(wall(base,y-.75,y+.25),cap(base,y+.25),cap(base,y-.75,true))
  base.forEach(([x,z],i)=>{const [c,d]=base[(i+1)%base.length],len=Math.hypot(c-x,d-z),k=Math.floor(len/4.2);for(let j=0;j<=k&&len>4;j++)solid(clad,x+(c-x)*j/k,y0+b/2,z+(d-z)*j/k,.62,b,.62,0xeceae4)})
  solid(glass,u,(yb+yt)/2,v,w-1,yt-yb,w-1,new T.Color(1.2,2.8,2.25))
  for(let j=1;j<=n;j++){const y=yb+j*e;white.push(wall(o,y-.3,y+.12),cap(o,y+.12,false,[offset(o,-.9)]),cap(o,y-.3,true,[offset(o,-.9)]))}
  // 층마다 내민 차양, 설비층, 기단 옥상 난간
  const hoop=(y,h,d,p=o)=>band(p,y,h,d)
  const shade=[],dark=[],louver=[],plantFloors=[6,13]
  for(let j=1;j<n;j++)shade.push(...hoop(yb+j*e+.02,.08,.42))
  for(const j of plantFloors){
   dark.push(wall(offset(o,-.12),yb+j*e+.12,yb+j*e+e-.3))
   for(let i=0;i<8;i++)louver.push(...hoop(yb+j*e+.4+i*.42,.06,.1))
  }
  thin(shade,0xc9ced0);thin(dark,0x4b5760);thin(louver,0x929ea6)
  // 기단 옥상 정원과 난간
  grass.push(cap(offset(base,-1.3),yb+.34))
  thin([...hoop(yb+1.3,.07,-.3,base),...hoop(yb+.78,.04,-.3,base)],0xb8c1c5)
  // 최상층 라운지를 감싸는 밝은 띠
  thin([wall(offset(o,.45),yt-e-.12,yt-e+.02)],0xffdfae,lights)
  for(const q of [-1,1])for(let i=0;i<=18;i++){
   const s=(i/18-.5)*(w-.5),major=i%6===0
   major?solid(alloy,u+s,(yb+yt)/2,v+q*(w/2-.1),.42,yt-yb,.7,0xe4e6e4):solid(slimMat,u+s,(yb+yt)/2,v+q*(w/2-.1),.12,yt-yb,.42,0xb9c5ca,0,slim)
   major?solid(alloy,u+q*(w/2-.1),(yb+yt)/2,v+s,.7,yt-yb,.42,0xe4e6e4):solid(slimMat,u+q*(w/2-.1),(yb+yt)/2,v+s,.42,yt-yb,.12,0xb9c5ca,0,slim)
  }
  const crest=x=>yt+2.6+6.4*((x-u)/w+.5),k=dense(o)
  put(glass,merge([wall(k,yt,crest,[1.81,4]),wall([...offset(k,-.5)].reverse(),yt,crest,[1.81,4])]),lift,new T.Color(1.2,4,1))
  // 옥상 바닥과 난간벽, 비스듬한 테를 따라 켜지는 조명, 유리벽을 받치는 세로 핀
  pave.push(cap(offset(o,-.55),yt+.1));white.push(wall([...offset(o,-.9)].reverse(),yt+.1,yt+1.1),cap(offset(o,-.55),yt+1.1,false,[offset(o,-.9)]))
  k.forEach(([x,z],i)=>{const m=normals(k)[i].m,h=crest(x)-yt;solid(slimMat,x+m[0]*.3,yt+h/2,z+m[1]*.3,.1,h,.5,0xc3cbce,Math.atan2(m[0],m[1]),slim)})
  {
   // 설비동과 외벽 청소 곤돌라
   const p=box(u-1,v,15,11,.5);white.push(wall(p,yt+.1,yt+3.5),cap(p,yt+3.5))
   thin([0,1,2,3,4].flatMap(i=>hoop(yt+.9+i*.45,.07,.06,p)),0x8b979d)
   solid(alloy,u+9.6,yt+1.1,v+8.6,2.2,2,2.2,0xd9dcdb);solid(alloy,u+9.6,yt+4.4,v+8.6,.7,5.6,.7,0xb9c0c2);solid(alloy,u+11,yt+7.2,v+11.6,.36,.36,9.6,0xd9dcdb,.42)
   for(const q of [-1,1]){beacon(u+w/2-.6,yt+9.1,v+q*(w/2-.6));beacon(u-w/2+.6,yt+2.8,v+q*(w/2-.6))}
  }
  white.push(wall(offset(k,.15),yt-.3,yt+.4));
  // 비스듬한 꼭대기를 따라 끊김 없이 이어지는 테. 평평하게 만든 뒤 높이만 옮긴다
  const slope=(list,mat,col,thin)=>{const g=merge(list),q=g.attributes.position;for(let i=0;i<q.count;i++)q.setY(i,q.getY(i)+crest(q.getX(i)));g.computeVertexNormals();g.userData.thin=thin;put(mat,g,lift,col)}
  {const a=offset(k,.62),i=offset(k,-.62);slope([wall(a,-.1,.26),wall([...i].reverse(),-.1,.26),cap(a,.26,false,[i]),cap(a,-.1,true,[i])],alloy,0xeceeec,false)
   slope([wall(offset(k,.64),-.24,-.1)],lights,0xffdfae,true)}
  plant(u-1,yt+3.5,v,3.4,7,4)
  label('HOTEL',u+3,yt+2.5,v+w/2+.8,1.5,lights)
 }
 function dense(p){const out=[];p.forEach(([x,y],i)=>{const [a,b]=p[(i+1)%p.length],n=Math.max(1,Math.round(Math.hypot(a-x,b-y)/2.4));for(let j=0;j<n;j++)out.push([x+(a-x)*j/n,y+(b-y)*j/n])});return out}
 // 옥상 정원과 거리의 나무
 const clear=(u,v)=>![[-58,22,57,22.5],[-56,-18,58,24],[72,8,39,37]].some(([a,b,w,l])=>Math.abs(u-a)<w/2&&Math.abs(v-b)<l/2)&&Math.hypot(u-P[0],v-P[1])>R+5.5
 for(let u=-101;u<=98;u+=5.6)for(let v=-29;v<=30;v+=5.6){
  const a=u+(rand()-.5)*4.4,b=v+(rand()-.5)*4.4
  if(!clear(a,b)||a>u1-6&&a<u2+6||Math.abs(b)>31||rand()<.16)continue
  tree(a,TOP+.25,b,5.4+rand()*3.8)
 }
 for(const [a,r,h] of [[.4,4,8.6],[2.4,4.6,7.4],[4.5,4.2,8],[0,0,9.4],[3.4,6.8,5.6]])tree(...[at(a,r)[0],.3,at(a,r)[1]],h)
 for(let u=-104;u<=100;u+=10.2)if(Math.abs(u-P[0])>16)tree(u,.15,40.4,6.4+rand()*1.6)
 for(let u=-104;u<=100;u+=10.2)if(Math.abs(u-P[0])>12)tree(u,.15,-40.4,6+rand()*2)
 for(const q of [-1,1])for(let i=0;i<3;i++){solid(alloy,P[0]+q*12.6,1.7,37-i*4,.13,3.4,.13,0x565f63);lamp(P[0]+q*12.6,3.45,37-i*4,.3,.14,.3)}
 put(clad,merge(white),lift,0xe2e0da);put(floor,merge(pave),lift,0x8f8c85);put(alloy,merge(steel),lift,0x8f9a9e)
 mesh(tower,merge(panes));mesh(lawn,merge(grass))
 label('BIO MICE',-26,TOP-.1,36.98,1.15);label('CONVENTION',58,TOP-.1,36.98,1.15)
}
