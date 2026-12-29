import * as T from './vendor/three.module.min.js'

// 구역 소개 영상의 건물 어법. 흰 액자형 연구동, 검은 타공판 데이터센터, 골판 물류동,
// 꺾인 흰 주동, 2층 주택, 국제학교 동. 크기와 층수는 추정. 배치는 tools/hero-forms.mjs
const pi=Math.PI
const WHITE=0xe9e8e4,DECK=0xc9c9c4,BRONZE=0x4b4641,COAL=0x41464b,STONE=0xd3c8b6,OAK=0x9d8262
// 한쪽으로 기운 지붕을 가진 단위 덩어리(뒤쪽이 높다)
const wedge=(()=>{
 const s=new T.Shape([[-.5,-.5],[.5,-.5],[.5,.06],[-.5,.5]].map(p=>new T.Vector2(...p)))
 return new T.ExtrudeGeometry(s,{depth:1,bevelEnabled:false}).translate(0,0,-.5).rotateY(-pi/2)
})()
const shield=(()=>{
 const s=new T.Shape();s.moveTo(-.5,.5);s.lineTo(.5,.5);s.lineTo(.5,-.05);s.quadraticCurveTo(.44,-.38,0,-.6);s.quadraticCurveTo(-.44,-.38,-.5,-.05)
 return new T.ExtrudeGeometry(s,{depth:1,bevelEnabled:false}).translate(0,0,-.5)
})()
const round=new T.CylinderGeometry(.5,.5,1,14)
const globe=new T.TorusGeometry(.5,.045,5,28)

export function heroForm(b,number,t){
 const {kind:k,zone,w:W,l:L,h:H,name}=b,{solid,bare,mats,trim,metal,door,plant,arrays,label,lamp,tree,bed,vary}=t
 const {clad,stone,glass,home,floor,green,alloy,slimMat,lights}=mats,slim=t.slim
 const front=L/2,side=number%2?1:-1
 const skin=(x,y,z,w,h,l,col=WHITE)=>solid(clad,x,y,z,w,h,l,col)
 const lab=new T.Color(1.18,1.3,1.38)
 const parapet=(x,z,w,l,y,col=WHITE,deck=DECK)=>{
  solid(floor,x,y+.05,z,w-.4,.1,l-.4,deck)
  for(const d of [-1,1]){skin(x,y+.45,z+d*(l/2-.2),w,.9,.4,col);skin(x+d*(w/2-.2),y+.45,z,.4,.9,l-.8,col)}
  for(const d of [-1,1]){trim(x,y+.925,z+d*(l/2-.19),w+.07,.05,.5,0x9aa1a4);trim(x+d*(w/2-.19),y+.925,z,.5,.05,l-.86,0x9aa1a4)}
 }
 const slimAt=(x,y,z,w,h,l,c,near=false)=>solid(slimMat,x,y,z,w,h,l,c,0,slim,near)
 // 옥상 정원: 톤이 다른 녹지 칸, 산책로, 가장자리 관목, 나무, 긴 의자
 const lawn=(x,z,w,l,y)=>{
  solid(floor,x,y+.10,z,w,.1,l,0xb9b4a6)
  const path=x+w*.12,m=Math.max(1,Math.round(l/7.5)),small=Math.min(w,l)<6
  for(const [a,b] of [[x-w/2,path-.75],[path+.75,x+w/2]]){
   const span=b-a;if(span<1)continue
   const n=Math.max(1,Math.round(span/8))
   for(let i=0;i<n;i++)for(let j=0;j<m;j++)solid(green,a+(i+.5)/n*span,y+.18,z+((j+.5)/m-.5)*l,span/n-(n>1?.5:0),.18,l/m-(m>1?.5:0),[0x5f6c42,0x67744a,0x58643c,0x636c46][(i*3+j*2+number)%4])
  }
  if(small)return
  const count=Math.min(18,Math.round(w*l/22))
  for(let i=0;i<count;i++){const e=i%2?1:-1;t.bush(x+e*(w/2-.9),y+.24,z+((i+.5)/count-.5)*(l-1.6),1.05,.6+vary()*.6,i%3?0:1)}
  for(let i=0;i<Math.min(5,Math.round(w*l/130));i++)tree(x+(i%2?-.26:.34)*w,y+.2,z+((i+.5)/Math.max(1,Math.min(5,Math.round(w*l/130)))-.5)*l*.8,2.8+vary()*1.2)
  for(let i=0;i<Math.min(3,Math.round(l/9));i++)solid(floor,path-1.1,y+.5,z+(i-(Math.min(3,Math.round(l/9))-1)/2)*l*.3,.5,.1,2.1,0xa58f77)
 }
 const pv=(x,z,w,l,y)=>arrays(x,y+.08,z,w,l,Math.max(1,Math.round(l/5.4)))

 // 흰 측벽과 처마가 유리면을 액자처럼 감싸는 동. 유리면은 앞뒤(turn이면 좌우)
 function portal(x,z,w,l,h,o={}){
  const n=Math.max(1,Math.round(h/4.3)),e=h/n,turn=o.turn,A=turn?l:w,B=turn?w:l,rot=turn?pi/2:0
  const put=(fn,u,y,v,a,hh,d,...r)=>turn?fn(x+v,y,z+u,d,hh,a,...r):fn(x+u,y,z+v,a,hh,d,...r)
  const pane=(...q)=>solid(glass,...q,lab)
  put(pane,0,h/2,0,A-1.2,h-.3,B-1.9)
  for(const d of [-1,1])put(skin,d*(A/2-.45),h/2+.45,0,.9,h+.9,B)
  const pier=side*A*(o.pier??.27),pw=Math.min(3.4,A*.11)
  for(const d of [-1,1]){
   put(skin,0,h-.55,d*(B/2-.5),A-1.8,2,1)
   put(skin,0,.35,d*(B/2-.5),A-1.8,.7,1)
   put(skin,pier,h/2,d*(B/2-.62),pw,h-1,1.1)
   for(let j=1;j<n;j++)put(metal,0,j*e,d*(B/2-1),A-1.8,.62,.4,COAL)
   // 짙은 청동색 세로 핀은 몇 칸마다 촘촘히 모인다
   const pitch=1.3,m=Math.floor((A-3)/pitch)
   for(let i=0;i<=m;i++){
    const u=-m*pitch/2+i*pitch;if(Math.abs(u-pier)<pw*.55)continue
    const dense=(i+number)%9<3
    if(!dense&&i%2)continue
    put(dense?metal:trim,u,h/2,d*(B/2-(dense?.62:.86)),dense?.24:.11,h-1.6,dense?.8:.3,BRONZE)
   }
   // 막힌 흰 측벽에는 세로로 긴 창 두어 줄
   if(!o.blank&&B>11)for(const q of B>24?[-.3,.06,.24]:[-.18,.2]){
    const v=q*B
    if(turn)solid(glass,x+v,h/2+.2,z+d*(A/2-.02),1.5,h-3.4,.16,lab);else solid(glass,x+d*(A/2-.02),h/2+.2,z+v,.16,h-3.4,1.5,lab)
    for(let j=1;j<n;j++)if(turn)trim(x+v,j*e,z+d*(A/2+.03),1.5,.5,.12,COAL);else trim(x+d*(A/2+.03),j*e,z+v,.12,.5,1.5,COAL)
   }
  }
  if(!o.blank&&B>11)for(const d of [-1,1]){
   const at=(u,y,v,a,hh,b,c)=>turn?trim(x+v,y,z+u,b,hh,a,c):trim(x+u,y,z+v,a,hh,b,c),out=d*(A/2+.08),v0=-B/2+.7
   at(out,h/2,v0,.12,h-.5,.12,0x7d8589);at(out,h-.35,v0,.24,.42,.34,0x7d8589);at(out+d*.02,.22,v0,.2,.16,.16,0x5c6468)
   for(let j=1;j<n;j++)at(out,j*e+.5,v0,.17,.05,.2,0x565e62)
   at(d*(A/2+.02),1.55,B*.4,.08,1.06,1.3,0x3a4146);for(let j=0;j<8;j++)at(d*(A/2+.07),1.14+j*.12,B*.4,.05,.035,1.2,0x8a9296)
  }
  {
   const F=(mat,u,y,v,a,hh,d,c,near=false)=>{const g=mat===slimMat||mat===lights?slim:undefined;turn?solid(mat,x+v,y,z+u,d,hh,a,c,0,g,near):solid(mat,x+u,y,z+v,a,hh,d,c,0,g,near)}
   for(const d of [-1,1]){
    // 액자 안쪽의 목재 천장과 매입등, 층마다 내민 얇은 차양, 기둥 옆 세로 조명
    F(slimMat,0,h-1.585,d*(B/2-.52),A-1.86,.06,.98,0x94734f)
    const m=Math.max(2,Math.round(A/3.6));for(let i=0;i<m;i++)F(lights,((i+.5)/m-.5)*(A-2),h-1.63,d*(B/2-.34),.26,.05,.26,0xffe2b8)
    for(let j=1;j<n;j++){F(slimMat,0,j*e+.37,d*(B/2-.46),A-1.86,.06,.86,0x9aa2a6);F(slimMat,0,j*e-.34,d*(B/2-.76),A-1.86,.05,.1,0x9aa2a6,true)}
    F(lights,pier+(pw/2+.07)*-side,h/2-.4,d*(B/2-.10),.10,h-3.2,.10,0xffe2b8)
    F(slimMat,0,.74,d*(B/2-.46),A-1.86,.07,1.02,0xc3beb2)
    // 가까이서 보이는 창 아래 난간
    for(let j=1;j<n;j++)for(const y of [.86,1.28])F(slimMat,0,j*e+y,d*(B/2-1.02),A-2,y>1?.05:.03,.04,0x6b757a,true)
   }
   if(!o.blank&&B>11)for(const d of [-1,1]){
    // 옆벽 세로창의 틀과 사이를 잇는 짙은 판
    const rows=B>24?[-.3,.06,.24]:[-.18,.2],mid=h/2+.2,tall=h-3.4
    for(const q of rows)for(const s of [-1,1]){F(slimMat,d*(A/2+.05),mid,q*B+s*.80,.16,tall+.2,.1,0x4b5459);F(slimMat,d*(A/2+.05),mid+s*(tall/2+.05),q*B,.16,.1,1.7,0x4b5459)}
    if(B>24){const c=[0x5b4a3c,0x3d5560,0x6a6f66][number%3];for(let j=1;j<=n;j++){const y0=Math.max(mid-tall/2,(j-1)*e+.5),y1=Math.min(mid+tall/2,j*e-.3);if((j+number)%2&&y1-y0>1)F(clad,d*(A/2+.02),(y0+y1)/2,.15*B,.1,y1-y0,.18*B-1.9,c)}}
    // 건물 바깥쪽 옆벽 아래의 화단
    const edge=turn?Math.abs(z+d*A/2)>L/2-1.6:Math.abs(x+d*A/2)>W/2-1.6
    if(edge&&B>13){const len=B*.5,u=d*(A/2+.8);F(clad,u,.24,-B*.12,1.25,.48,len,0xc3beb2);F(green,u,.49,-B*.12,1.05,.06,len-.2,0x5f6d42)
     const k=Math.min(12,Math.round(len/1.2));for(let i=0;i<k;i++){const v=-B*.12+((i+.5)/k-.5)*(len-.6);t.bush(turn?x+v:x+u,.48,turn?z+u:z+v,1.05,.6+vary()*.5,i%3?0:1)}}
   }
   // 난간벽 위의 가는 손잡이
   if((o.top??(number%3))!==0&&!o.blank)for(const s of [-1,1]){slimAt(x,h+1.32,z+s*(l/2-.2),w-.2,.10,.09,0xa3abae);slimAt(x+s*(w/2-.2),h+1.32,z,.09,.10,l-.2,0xa3abae);const k=Math.round(w/3);for(let i=0;i<=k;i++)slimAt(x+(i/k-.5)*(w-.4),h+1.12,z+s*(l/2-.2),.05,.42,.05,0x7d878c,true)}
  }
  parapet(x,z,w,l,h)
  const top=o.top??(number%3)
  // 연구동 배기 굴뚝
  const stack=(a,b,k,along)=>{for(let i=0;i<k;i++){const X=a+(along?0:(i-(k-1)/2)*1.5),Z=b+(along?(i-(k-1)/2)*1.5:0);slimAt(X,h+.5,Z,1.05,.8,1.05,0x8d969a);solid(alloy,X,h+2.2,Z,.62,3.1,.62,0xc6cccd,0,round);slimAt(X,h+3.82,Z,.86,.12,.86,0x6b757a)}}
  if(!o.blank&&w>16&&l>12){if(top===0&&w>30)stack(x+side*w*.46,z,3,true);else if(top===2){stack(x-side*w*.16,z+l*.34,4,false);for(let i=0;i<6;i++)for(const s of [-1,1])slimAt(x+side*w*.3,h+.8+i*.32,z+s*(l*.18+.04),w*.2+.1,.06,.08,0x8b979d);for(const q of [-.5,.5])slimAt(x+side*w*.07,h+.42,z+q,w*.28,.26,.26,0xa9b0b2)}}
  if(top===0&&w>9)pv(x,z,w*.84,l*.72,h)
  else if(top===1)lawn(x,z,w-1.8,l-1.8,h)
  else{plant(x-side*w*.16,h+.1,z,3,Math.min(5.4,l*.45),Math.max(1,Math.min(4,Math.floor(w/8))));skin(x+side*w*.3,h+1.3,z,w*.2,2.4,l*.36);if(w>18)lawn(x+side*w*.08,z-l*.3,w*.6,l*.26,h)}
 }
 const canopy=(x,z,w)=>{metal(x,4.35,z+1.6,w,.7,4.2,COAL);for(const d of [-1,1])metal(x+d*(w/2-.5),2,z+3.1,.34,4,.34,COAL);door(x,z+.1,3.9,Math.min(9,w),{low:4,w,d:4.2,z:z+1.6})}

 if(k==='innovation'){
  // 첨단바이오 대표동: 긴 본동과 앞으로 뻗은 두 날개가 정원 마당을 감싼다
  const l=L*.3
  portal(0,-L/2+l/2,W,l,H,{top:0})
  for(const d of [-1,1])portal(d*(W/2-12.5),L*.13,25,L*.6,H*.78,{turn:true,top:d>0?1:2,pier:.3})
  solid(floor,0,.1,L*.13,W-50,.12,L*.72,0xc4bfb4)
  for(const d of [-1,1]){bed(d*14,L*.02,9,20);bed(d*14,L*.3,9,14);for(const v of [-4,8,24])tree(d*14,.4,v,7.5+vary()*2)}
  canopy(0,-L/2+l,20)
  return true
 }
 if(['louver','lab','cube','production'].includes(k)&&zone==='bio'){
  if(k==='lab'){
   portal(-W*.13,0,W*.74,L,H,{top:0});portal(W*.37,L*.05,W*.26,L*.9,H*.7,{top:1,turn:true});canopy(-W*.1,front,15)
  }else if(k==='louver'){
   // 높은 동과 낮은 동이 어긋나며 맞물린다
   const w=W*.58
   portal(-side*(W-w)/2,0,w,L,H,{top:number%2?0:1})
   portal(side*(W-W*.42)/2,-L*.1,W*.42,L*.8,H*.6,{top:number%2?1:2,turn:number%3===0})
   canopy(-side*(W-w)/2,front,11)
  }else if(k==='production'){
   portal(0,0,W,L,Math.min(H,18),{top:0,pier:.2});canopy(-side*W*.2,front,12)
  }else{
   if(W>=30){portal(-W*.24,-L*.08,W*.52,L*.84,H*.86,{top:number%3});portal(W*.27,L*.1,W*.46,L*.7,H*.58,{top:(number+1)%3,turn:true})}
   else portal(0,0,W,L,Math.min(H,18),{turn:number%2===0})
  }
  return true
 }
 if(k==='cluster'&&['ai','bio','edu'].includes(zone)){
  if(Math.min(W,L)<14)portal(0,0,W,L,Math.max(6,H*.8),{turn:L>W,blank:true})
  else{portal(-side*W*.2,-L*.06,W*.58,L*.86,H,{top:number%3});portal(side*W*.29,L*.12,W*.42,L*.7,Math.max(5,H*.58),{top:(number+1)%3,turn:number%2===0})}
  return true
 }
 if(k==='production'&&zone==='ai'){
  // 검은 타공판 데이터센터: 가운데 깊은 유리 홈, 위쪽 환기구, 은빛 모서리 선
  const slot=W*.24,block=(W-slot)/2,shade=0x3d4348
  solid(glass,0,H/2,0,slot+.6,H-1,L-3.4,lab)
  for(const d of [-1,1]){
   const x=d*(slot+block)/2
   skin(x,H/2+.6,0,block,H+1.2,L,shade)
   for(const q of [-1,1]){
    // 타공판의 가로세로 골
    for(let u=-block/2+2.1;u<block/2-1;u+=2.1)trim(x+u,H/2,q*(L/2+.04),.16,H-1.4,.16,0x565d63)
    for(let y=3.4;y<H-1;y+=3.4)trim(x,y,q*(L/2+.05),block-.6,.14,.16,0x535a60)
    metal(d*(slot/2+.12),H/2+.6,q*(L/2+.1),.34,H+1.2,.5,0xaab2b7)
    for(let i=0;i<4;i++)trim(d*(W/2+.03),H-3.2,(i-1.5)*L*.2,.16,1.9,2.2,0x15181b)
   }
   for(let v=-L/2+4.2;v<L/2-1;v+=4.2)trim(d*(W/2+.03),H/2,v,.14,H-1,.13,0x5d646a)
   for(let y=5.4;y<H-1;y+=5.4)trim(d*(W/2+.03),y,0,.14,.13,L-.6,0x5d646a)
  }
  for(const d of [-1,1])for(const q of [-1,1])metal(d*(W/2+.02),H/2+.6,q*(L/2+.02),.42,H+1.2,.42,0x596066)
  for(const q of [-1,1]){
   for(let j=1;j<H/5.2;j++)metal(0,j*5.2,q*(L/2-1.6),slot,.5,.5,j%2?0xb9c0c4:0x59636b)
   for(const u of [-.25,0,.25])metal(u*slot,H/2,q*(L/2-1.5),u?.2:.7,H-1.4,.6,u?0x59636b:0xbfc6ca)
  }
  solid(floor,0,H+.1,0,W-1,.14,L-1,0x8f9394)
  for(const d of [-1,1])for(const q of [-1,1])plant(d*(slot+block)/2,H+.2,q*L*.24,3.3,7.4,Math.floor(block/3.8))
  for(const d of [-1,1])metal(d*W*.4,H+4,0,.16,7,.16,0xb0b6ba)
  metal(0,4.6,front+1.4,slot+3,.6,4,0x2f353a);door(0,front-1,4.2,slot*.7)
  {
   const tones=[0x474e53,0x515a5f,0x5c656a],line=0x8d979c,tall=H-7
   const hash=(a,b)=>{const v=Math.sin(a*12.9+b*78.2+number)*43758.5;return v-Math.floor(v)}
   const grill=(x,y,z,w,h,along)=>{ // 환기구
    slimAt(x,y,z,along?w:.14,h,along?.14:w,0x15191c)
    const m=Math.floor(h/.62);for(let i=0;i<m;i++)slimAt(x,y-h/2+(i+.5)*h/m,z,along?w-.1:.42,.13,along?.42:w-.1,0x788288,i%2>0)
    for(const e of [-1,1])slimAt(x+(along?e*w/2:0),y,z+(along?0:e*w/2),along?.14:.46,h+.1,along?.46:.14,line)
   }
   for(const d of [-1,1]){
    const x=d*(slot+block)/2
    for(const q of [-1,1]){
     // 톤이 다른 타공판을 듬성듬성 섞는다
     const nu=Math.floor(block/4.2),ny=Math.floor((H-7)/3.4)
     for(let i=0;i<nu;i++)for(let j=0;j<ny;j++){const r=hash(i+d*9,j+q*5);if(r<.34&&4.2*i+6.3<block)skin(x-block/2+4.2+i*4.2,6.8+j*3.4+1.7,q*(L/2+.02),4.06,3.3,.1,tones[Math.floor(r/.34*3)])}
     // 밝은 저층부, 위쪽 처마와 가는 빛줄기
     skin(x,2.7,q*(L/2+.12),block,5.4,.3,0x8f9493);slimAt(x,5.5,q*(L/2+.3),block+.1,.22,.6,0x2a3035)
     slimAt(x,H+1.05,q*(L/2+.12),block+.2,.3,.5,line)
     for(const u of [-.5,.5])solid(lights,x+u*block*.985,tall/2+6,q*(L/2+.16),.09,tall,.09,0xcfe6ff,0,slim)
    }
    // 앞 저층부의 긴 창, 뒤쪽 하역문
    const w=block*.62,gx=x-d*block*.12,z=front+.28
    solid(glass,gx,2.75,z,w,3.3,.2,lab);for(const e of [-1,1]){slimAt(gx,2.75+e*1.7,z+.08,w+.3,.16,.32,0x2a3035);slimAt(gx+e*(w/2+.06),2.75,z+.08,.16,3.5,.32,0x2a3035)}
    for(let i=1;i<Math.round(w/2);i++)slimAt(gx+(i/Math.round(w/2)-.5)*w,2.75,z+.12,.08,3.3,.12,0x2a3035)
    for(const u of [-.22,.16]){const X=x+u*block;metal(X,2.3,-front-.34,4.6,4.4,.2,0x6b757a);for(let i=0;i<9;i++)slimAt(X,.5+i*.46,-front-.46,4.5,.05,.05,0x485157,true);for(const e of [-1,1])slimAt(X+e*2.5,2.3,-front-.42,.2,4.6,.3,0xd0a63c);solid(lights,X,4.95,-front-.6,1.8,.08,.18,0xffe2b8,0,slim)}
    // 옆벽: 층마다 이어지는 환기구 세 줄과 좁고 긴 창 두 줄
    const s=d*(W/2+.12)
    skin(s,2.7,0,.3,5.4,L+.3,0x8f9493);slimAt(d*(W/2+.3),5.5,0,.6,.22,L+.7,0x2a3035);slimAt(d*(W/2+.12),H+1.05,0,.5,.3,L+.4,line)
    for(const v of [-.27,0,.27])for(let y=9.4;y<H-8;y+=8.6)grill(s,y+3,v*L,5.4,6.6,false)
    for(const v of [-.42,.42]){solid(glass,d*(W/2+.05),H/2+1.5,v*L,.2,H-11,1.5,lab);for(const e of [-1,1])slimAt(d*(W/2+.12),H/2+1.5,v*L+e*.8,.3,H-10.8,.12,line);for(let y=9;y<H-4;y+=4.3)slimAt(d*(W/2+.14),y,v*L,.2,.3,1.5,0x2a3035)}
    for(const v of [-.3,.1]){slimAt(d*(W/2+.33),1.35,v*L,.1,2.7,1.5,0xa7afb2);solid(lights,d*(W/2+.42),3,v*L,.16,.1,.8,0xffe2b8,0,slim)}
    // 옥상: 냉각기를 두르는 가로살 가림벽
    const bw=block*.86,bl=L*.84
    for(let j=0;j<6;j++){const y=H+1.3+j*.42;for(const e of [-1,1]){slimAt(x,y,e*bl/2,bw,.2,.08,0x6b757a);slimAt(x+e*bw/2,y,0,.08,.2,bl,0x6b757a)}}
    for(const e of [-1,1])for(let i=0;i<=8;i++){slimAt(x+(i/8-.5)*bw,H+2.2,e*(bl/2-.1),.12,2.9,.12,0x41494e);slimAt(x+e*(bw/2-.1),H+2.2,(i/8-.5)*bl,.12,2.9,.12,0x41494e)}
   }
   // 가운데 유리 홈: 층마다 난간과 세로 빛줄기, 입구 처마 조명
   for(const q of [-1,1]){for(const e of [-1,1])solid(lights,e*(slot/2-.1),tall/2+6,q*(L/2-1.2),.12,tall,.12,0xcfe6ff,0,slim);for(let j=1;j<H/5.2;j++)slimAt(0,j*5.2+1.1,q*(L/2-1.35),slot-.4,.05,.05,0xa3abae,true)}
   for(let i=0;i<5;i++)solid(lights,((i+.5)/5-.5)*(slot+2),4.27,front+1.8,.3,.05,.3,0xffe2b8,0,slim)
  }
  for(const d of [-1,1])for(let i=0;i<3;i++){const x=d*(slot*.5+7+i*8);if(Math.abs(x)<W/2-2){bed(x,front+5,5.6,2.4);tree(x,.4,front+5,6.5+vary()*2)}}
  return true
 }
 if(k==='garage'){
  // 주차타워: 뚫린 층, 흰 세로 핀, 앞쪽 경사로, 옥상 태양광 그늘막
  const n=Math.round(H/3.4),e=H/n
  solid(floor,0,H/2,0,W-9,H-.6,L-11,0x3b4146)
  for(let j=0;j<=n;j++){
   solid(stone,0,j*e+.1,0,W,.34,L,0xcfccc4)
   for(const d of [-1,1]){skin(0,j*e+.75,d*(L/2-.12),W,.95,.24);skin(d*(W/2-.12),j*e+.75,0,.24,.95,L)
    if(j<n){slimAt(0,j*e+e-.22,d*(L/2-3.2),W*.86,.06,.22,0xffe9c8,true)}}
   if(j<n)for(const d of [-1,1])for(let i=0;i<Math.floor(W/8);i++){const u=((i+.5)/Math.floor(W/8)-.5)*(W-4);solid(stone,u,j*e+e/2,d*(L/2-1),.6,e,.6,0xbdbab2)}
  }
  for(const d of [-1,1])for(let i=0;i<Math.floor(W/1.9);i++){const u=(i+.5)*1.9-W/2;if((i*7+number)%11<8)slimAt(u,H*.55,d*(L/2+.14),.12,H*.86,.42,[0xe9e8e4,0x9db4c4,0x7f9fb8][(i*5+number)%3])}
  for(const d of [-1,1])for(let i=0;i<Math.floor(L/1.9);i++){const v=(i+.5)*1.9-L/2;if((i*5+number)%9<7)slimAt(d*(W/2+.14),H*.55,v,.42,H*.86,.12,[0xe9e8e4,0x9db4c4,0x7f9fb8][(i*3+number)%3])}
  // 모서리 계단탑
  solid(glass,W/2-3.4,H/2+1.6,front-3.2,6.4,H+3.2,6,lab);skin(W/2-3.4,H+3.5,front-3.2,7,.6,6.6);skin(W/2-6.9,H/2+1.4,front-3.2,.7,H+3,6.6)
  // 출입구
  for(const d of [-1,1]){metal(-W*.18+d*5.4,1.75,front+.3,8.6,3.5,.5,0x20262b);solid(lights,-W*.18+d*5.4,3.2,front+.62,7.6,.1,.1,0xffe2b8,0,slim)}
  metal(-W*.18,3.95,front+1,22,.7,2.2,0x2f5f9e);label('P',-W*.18,3.95,front+2.2,1.1)
  for(const d of [-1,1])pv(0,d*L*.24,W*.86,L*.36,H+2.6)
  for(const d of [-1,1])for(let i=0;i<=5;i++)slimAt((i/5-.5)*W*.84,H+1.4,d*L*.24,.24,2.7,.24,0xb9bfc0)
  return true
 }
 if(k==='outlet'){
  // 아울렛: 2~3층 상가. 유리 진열창, 매장마다 다른 색 차양, 목재 처마, 옥상 정원
  const n=Math.max(2,Math.round(H/4.4)),bays=Math.max(3,Math.round(W/9)),bw=W/bays,tones=[0xd9d3c6,0xb7a78e,0xe7e5df,0x8d9aa0,0xc3b39a]
  solid(glass,0,H*.5-.3,0,W-1,H-.8,L-1.2,new T.Color(1.35,1.3,1.2))
  for(let i=0;i<bays;i++){
   const u=-W/2+(i+.5)*bw,tone=tones[(i*2+number)%5],up=(i+number)%3?0:1.2
   for(const d of [-1,1]){
    skin(u,(H+4.6)/2+up/2,d*(L/2-.35),bw-.5,H-4.6+up,.9,tone)
    solid(glass,u,H*.66,d*(L/2+.12),bw*.56,H*.28,.16,lab)
    metal(u,4.35,d*(L/2+.9),bw-.9,.22,2.2,[0x4b6a5c,0x8a4b3c,0x37506b,0x6d6558,0xa9803f][(i*3+number)%5])
    solid(lights,u,4.18,d*(L/2+.9),bw-1.6,.06,.16,0xffe2b8,0,slim)
    for(const q of [-1,1])trim(u+q*(bw/2-.25),2.2,d*(L/2-.1),.5,4.4,.7,0xcfc8ba)
    trim(u,2.1,d*(L/2-.44),.12,4.2,.12,BRONZE)
    solid(clad,u,3.85,d*(L/2+.02),bw*.5,.5,.12,COAL)
   }
  }
  for(const d of [-1,1]){skin(d*(W/2-.4),H/2+.4,0,.8,H+.8,L-1,tones[number%5]);solid(glass,d*(W/2+.02),H*.45,0,.14,H*.6,L*.34,lab)}
  slimAt(0,H+.5,0,W+1.6,.24,L+1.6,0xa08059);parapet(0,0,W-1,L-1,H+.62)
  if(L>28){lawn(-W*.2,0,W*.5,L*.7,H+.66);pv(W*.28,0,W*.32,L*.7,H+.66)}else pv(0,0,W*.8,L*.7,H+.66)
  plant(W*.42,H+.7,0,3,5,2);if(L>28)label('OUTLET',0,H-1.1,front+.72,1.7)
  for(let i=0;i<bays;i+=2)tree(-W/2+(i+.5)*bw,.3,front+6,5.2+vary()*1.6)
  return true
 }
 if(k==='warehouse'){
  // 세로 골이 난 흰 금속 상자, 가늘고 작은 창, 아래쪽 짙은 셔터, 옥상 정원
  skin(0,H/2+.4,0,W,H+.8,L,0xe0e1de)
  for(const q of [-1,1]){
   for(let u=-W/2+1;u<W/2;u+=1.5)trim(u,H/2+.4,q*(L/2+.03),.14,H+.6,.14,0xc3c7c7)
   for(let v=-L/2+1;v<L/2;v+=1.5)trim(q*(W/2+.03),H/2+.4,v,.14,H+.6,.14,0xc3c7c7)
   for(const [u,y] of [[-.28,.74],[.24,.8],[.02,.52]])solid(glass,u*W,y*H,q*(L/2+.06),3.6,1.1,.2,lab)
   for(const [v,y] of [[-.2,.78],[.22,.6]])solid(glass,q*(W/2+.06),y*H,v*L,.2,1.1,3.4,lab)
  }
  const n=Math.max(2,Math.floor(W/8))
  metal(0,2.9,front+.12,W*.92,5.8,.3,0x4a5055)
  for(let i=0;i<n;i++){const u=((i+.5)/n-.5)*W*.86;metal(u,2.5,front+.32,5.2,4.8,.2,0x7d8589);for(let y=.6;y<4.8;y+=.5)trim(u,y,front+.45,5.1,.05,.06,0x545b60)}
  metal(0,6.2,front+1.6,W*.94,.3,3.2,0xd4d6d4)
  for(const d of [-1,1]){trim(0,H+.84,d*(L/2-.14),W+.3,.12,.4,0x7f888d);trim(d*(W/2-.14),H+.84,0,.4,.12,L+.3,0x7f888d);for(const q of [-1,1])trim(d*(W/2+.14),H/2,q*L*.44,.2,H,.2,0x7f888d)}
  for(let i=0;i<=n;i++)trim((i/n-.5)*W*.86,.55,front+1.1,.2,1.1,.2,0xe0a92e)
  solid(floor,0,H+.82,0,W-1,.1,L-1,DECK)
  if(number%2){lawn(-W*.12,0,W*.66,L*.8,H+.8);for(let i=0;i<4;i++)tree(-W*.32+i*W*.13,H+1,(i%2-.5)*L*.4,3.4)}else pv(0,0,W*.86,L*.8,H+.8)
  plant(W*.34,H+.87,0,3,5,1)
  {
   const line=0x4b5459,hue=number%2?0x5c6e57:0x4a6b80
   // 창틀, 큰 색 면, 선홈통, 처마 띠
   for(const q of [-1,1]){
    for(const [u,y] of [[-.28,.74],[.24,.8],[.02,.52]])for(const e of [-1,1]){slimAt(u*W,y*H+e*.62,q*(L/2+.12),3.9,.14,.3,line);slimAt(u*W+e*1.88,y*H,q*(L/2+.12),.14,1.3,.3,line)}
    for(const [v,y] of [[-.2,.78],[.22,.6]])for(const e of [-1,1]){slimAt(q*(W/2+.12),y*H+e*.62,v*L,.3,.14,3.7,line);slimAt(q*(W/2+.12),y*H,v*L+e*1.78,.3,1.3,.14,line)}
    skin(-W*.13,H*.6,q*(L/2+.06),W*.12,H*.52,.14,hue);skin(q*(W/2+.06),H*.42,L*.02,.14,H*.3,L*.16,hue)
    slimAt(0,H-.35,q*(L/2+.13),W+.3,.26,.12,hue);slimAt(q*(W/2+.13),H-.35,0,.12,.26,L+.3,hue)
    for(const e of [-1,1])slimAt(e*W*.485,H/2,q*(L/2+.16),.16,H-.6,.16,0x7d868a)
   }
   // 앞 차양의 물받이·조명·당김대, 문 옆 보호 틀과 표시등
   slimAt(0,6.18,front+3.22,W*.94,.34,.12,line);slimAt(0,6.02,front+1.6,W*.9,.05,2.6,0x94734f)
   for(let i=0;i<=4;i++){const u=(i/4-.5)*W*.88;solid(slimMat,u,7.35,front+1.6,.07,.07,3.7,line,0,slim,false,0,.62)}
   for(let i=0;i<n;i++){const u=((i+.5)/n-.5)*W*.86
    solid(lights,u,5.96,front+1.9,1.5,.05,.16,0xffe2b8,0,slim)
    for(const e of [-1,1]){slimAt(u+e*2.72,2.5,front+.46,.2,4.9,.24,0x191e23);slimAt(u+e*2.72,2.5,front+.59,.06,4.8,.03,0xe0a92e,true)}
    slimAt(u,3.1,front+.49,3.6,.34,.04,0x9fb6c0,true)
   }
   // 뒷벽 문과 환기구, 옥상 난간
   const z=-L/2
   slimAt(W*.3,1.25,z-.12,1.4,2.5,.16,0xa7afb2);slimAt(W*.3,1.25,z-.21,1.15,2.3,.04,hue);slimAt(W*.3,2.85,z-.6,2.2,.1,1.1,line);solid(lights,W*.3,2.77,z-.5,.7,.04,.18,0xffe2b8,0,slim)
   slimAt(-W*.3,3.2,z-.1,5,2,.14,0x2c3338);for(let j=0;j<10;j++)slimAt(-W*.3,2.35+j*.19,z-.2,4.9,.06,.12,0x98a1a5,true)
   for(const e of [-1,1]){slimAt(0,H+1.85,e*(L/2-.3),W-.4,.1,.09,0xa3abae);slimAt(e*(W/2-.3),H+1.85,0,.09,.1,L-.4,0xa3abae);for(let i=0;i<=12;i++)slimAt((i/12-.5)*(W-.6),H+1.35,e*(L/2-.3),.06,.95,.06,0xa3abae,true)}
  }
  return true
 }
 if(k==='shed'){
  // 짙은 골판 외벽과 한쪽으로 기운 태양광 지붕
  solid(alloy,0,H/2,0,W,H,L,0x4b5156,0,wedge)
  const slope=Math.atan2(H*.44,L),len=Math.hypot(H*.44,L)+.8
  bare(alloy,0,H*.78+.25,0,W+.8,.3,len,0xdcdddb,0,box0,slope)
  const cols=Math.max(2,Math.floor(W/4.6))
  for(let i=0;i<cols;i++)for(const q of [-.24,.24])bare(alloy,((i+.5)/cols-.5)*W*.94,H*.78+.52-q*Math.sin(slope)*len,q*len*Math.cos(slope),W*.94/cols-.22,.12,len*.44,0x31485e,0,box0,slope)
  for(const q of [-1,1])for(let v=-L/2+.9;v<L/2;v+=1.2)trim(q*(W/2+.03),H*.26,v,.12,H*.5,.13,0x676e73)
  for(let u=-W/2+.8;u<W/2;u+=1.2)trim(u,H*.27,front+.04,.13,H*.52,.12,0x676e73)
  solid(glass,0,H*.36,front+.08,W*.34,1.3,.2,lab);door(-W*.3,front+.2,3.2,4)
  {
   const line=0x2c3338,w=W*.34,y=H*.36
   for(const e of [-1,1]){slimAt(0,y+e*.74,front+.16,w+.3,.16,.36,0xd3d6d4);slimAt(e*(w/2+.07),y,front+.16,.16,1.6,.36,0xd3d6d4)}
   for(let i=1;i<5;i++)slimAt((i/5-.5)*w,y,front+.22,.07,1.3,.1,line)
   // 지게차 문과 목재 벽, 처마등, 물받이와 선홈통
   metal(W*.33,2.1,front+.12,4.6,4.2,.22,0xb8bfc1);for(let i=0;i<9;i++)slimAt(W*.33,.5+i*.44,front+.25,4.5,.05,.05,0x7d868a,true)
   for(const e of [-1,1])slimAt(W*.33+e*2.42,2.15,front+.24,.2,4.4,.3,0xe0a92e)
   solid(lights,W*.33,4.55,front+.4,2.4,.08,.2,0xffe2b8,0,slim)
   for(let u=-W*.18;u<W*.19;u+=.5)slimAt(u,1.25,front+.14,.34,2.3,.1,0x9d8262)
   slimAt(0,H*.56+.02,front+.62,W+.9,.2,.24,0xc9cdcc);for(const e of [-1,1])slimAt(e*W*.485,H*.28,front+.2,.15,H*.55,.15,0x8d969a)
   for(const q of [-1,1]){
    for(const v of [-.26,.04]){solid(glass,q*(W/2+.05),H*.42,v*L,.2,1.4,3.2,lab);for(const e of [-1,1]){slimAt(q*(W/2+.12),H*.42+e*.78,v*L,.3,.14,3.5,0xd3d6d4);slimAt(q*(W/2+.12),H*.42,v*L+e*1.68,.3,1.6,.14,0xd3d6d4)}}
    slimAt(q*(W/2+.1),1.2,L*.32,.14,2.4,1.2,0xa7afb2)
   }
   for(let i=0;i<4;i++)solid(alloy,W*.05+i*.9,.55,front+1.1,.62,1.1,.62,[0x4a6b80,0x4a6b80,0xb8bfc1,0x5c6e57][i],0,round,true)
  }
  return true
 }
 if(k==='timber'){
  // 목재 외장의 낮은 사무동과 흰 테
  solid(alloy,0,H/2,0,W-.7,H,L-.7,OAK)
  for(const q of [-1,1]){
   for(let u=-W/2+.6;u<W/2;u+=.95)trim(u,H/2,q*(L/2-.31),.1,H-.5,.12,0x79644c)
   for(let v=-L/2+.6;v<L/2;v+=.95)trim(q*(W/2-.31),H/2,v,.12,H-.5,.1,0x79644c)
   skin(0,H+.1,q*(L/2-.2),W,.9,.4);skin(q*(W/2-.2),H+.1,0,.4,.9,L)
   for(const u of [-.3,.06,.32])solid(glass,u*W,H*.52,q*(L/2-.24),2.8,1.7,.16,lab)
   for(const d of [-1,1])skin(d*(W/2-.25),H/2,q*(L/2-.25),.5,H,.5)
  }
  solid(floor,0,H+.1,0,W-.8,.12,L-.8,0xd6d5cf);pv(W*.14,0,W*.6,L*.76,H+.1);plant(-W*.34,H+.1,0,3,4,1)
  door(-W*.1,front+.1,3.2,5)
  {
   const line=0x2f353a
   for(const q of [-1,1]){
    // 창틀과 세로 살, 처마 밑 조명, 옆벽 창
    for(const u of [-.3,.06,.32])for(const e of [-1,1]){slimAt(u*W,H*.52+e*.92,q*(L/2-.16),3.1,.13,.3,line);slimAt(u*W+e*1.47,H*.52,q*(L/2-.16),.13,1.9,.3,line)}
    for(let i=0;i<7;i++)solid(lights,((i+.5)/7-.5)*W*.92,H-.42,q*(L/2-.14),.3,.05,.2,0xffe2b8,0,slim)
    solid(glass,q*(W/2-.24),H*.52,0,.16,1.9,L*.46,lab);for(const e of [-1,1]){slimAt(q*(W/2-.16),H*.52+e*1.02,0,.3,.13,L*.46+.3,line);slimAt(q*(W/2-.16),H*.52,e*L*.23,.3,2.1,.13,line)}
    for(let i=1;i<4;i++)slimAt(q*(W/2-.14),H*.52,(i/4-.5)*L*.46,.2,1.9,.07,line)
    slimAt(0,H+.6,q*(L/2-.2),W+.1,.07,.5,0x8d969a);slimAt(q*(W/2-.2),H+.6,0,.5,.07,L+.1,0x8d969a)
   }
   // 앞쪽 통유리와 나무 데크 쉼터: 살 지붕, 탁자와 의자, 화단
   const x=W*.24,w=W*.42,z=front+2.2
   solid(glass,x,1.75,front-.2,w,3,.2,lab);for(let i=0;i<=5;i++)slimAt(x+(i/5-.5)*w,1.75,front-.06,.1,3,.2,line);for(const y of [.2,3.3])slimAt(x,y,front-.06,w+.1,.14,.24,line)
   solid(floor,x,.16,z,w+.6,.2,4.4,0xa98a66);for(let i=1;i<11;i++)slimAt(x,.27,front+i*.4,w+.6,.012,.03,0x6e563d,true)
   for(const e of [-1,1])for(const q of [.5,4.1])slimAt(x+e*w*.47,1.75,front+q,.16,3.1,.16,line)
   for(const q of [.5,4.1])slimAt(x,3.3,front+q,w+.4,.2,.14,line)
   for(let i=0,c=Math.round(w/.55);i<=c;i++)slimAt(x+(i/c-.5)*(w+.3),3.46,z+.1,.09,.14,4.2,0xa98a66)
   for(let i=-1;i<=1;i++){const u=x+i*w*.3;solid(slimMat,u,.98,z+.3,1,.05,1,0xe3e1da,0,round);slimAt(u,.6,z+.3,.08,.75,.08,line);for(const e of [-1,1]){slimAt(u+e*.85,.7,z+.3,.44,.06,.44,0x3f6f5c,true);slimAt(u+e*1.05,.98,z+.3,.05,.5,.44,0x3f6f5c,true);slimAt(u+e*.85,.48,z+.3,.06,.44,.06,line,true)}}
   bed(-W*.36,front+1.8,W*.2,1.8)
   slimAt(-W*.3,1.25,-front+.12,1.2,2.5,.14,0xa7afb2)
  }
  return true
 }
 if(k==='apartment'||k==='slab'){
  // 가운데 짙은 코어를 두고 두 날개가 살짝 꺾인 흰 주동, 옥상에는 기울어진 강재 틀
  const bend=.21,ww=W*.47,wl=Math.min(L*.72,15.5),n=Math.round(H/3.1),e=H/n,grey=number%3===1?0x767c82:0x5b6269,body=[0xdfddd7,0xe4e2dd,0xd7d6d1][number%3],accent=[0x8a7461,0x5d6f78,0x9a8974][number%3]
  for(const d of [-1,1]){
   const a=d*bend,cx=d*W*.265,cz=-L*.03+Math.abs(Math.sin(bend))*ww*.12
   const p=(u,v)=>[cx+Math.cos(a)*u+Math.sin(a)*v,cz-Math.sin(a)*u+Math.cos(a)*v]
   const q=(mat,u,y,v,w,h,l,c,det,rx=0)=>{const [x,z]=p(u,v);bare(mat,x,y,z,w,h,l,c,a,mat===slimMat||mat===lights?slim:undefined,rx,det)}
   q(stone,0,H/2,0,ww,H,wl,body)
   // 날개 끝 위쪽을 감싸는 짙은 면
   const drop=H*(d===side?.4:.24)
   q(clad,d*(ww/2-ww*.11),H-drop/2+.2,0,ww*.23,drop,wl+.24,grey)
   for(const s of [-1,1]){
    // 거실 발코니 창 두 줄, 층마다 얇은 흰 슬래브
    for(const u of [-.23,.13]){
     q(home,u*ww,H/2+1.6,s*(wl/2+.02),ww*.24,H-4.6,.3,0xffffff)
     q(stone,(u-.135)*ww,H/2,s*(wl/2+.12),.36,H,.5,body)
     q(stone,(u+.135)*ww,H/2,s*(wl/2+.12),.36,H,.5,body)
    }
    q(clad,-.05*ww,H/2+1.6,s*(wl/2+.05),ww*.09-.34,H-4.6,.16,accent)   // 두 창 사이의 강조색 띠
    for(let j=1;j<=n;j++)q(slimMat,-.05*ww,j*e,s*(wl/2+.2),ww*.64,.26,.62,0xd6d4ce,j%2===1)
    for(let j=2;j<n;j++)if((j+number)%2)q(slimMat,-.23*ww,j*e+.75,s*(wl/2+.44),ww*.24,.8,.07,0x8fa2aa,true)
    // 층마다 두 창의 난간. 가까운 층에서만 그린다
    for(let j=2;j<n;j++)for(const u of [-.23,.13])for(const y of u<0&&(j+number)%2?[1.2]:[.62,1.16])q(slimMat,u*ww,j*e+y,s*(wl/2+.42),ww*.25,.05,.05,0xc4cacc,true)
   }
   for(const s of [-1,1]){
    for(const u of [-.41,.292])q(slimMat,u*ww,H/2+2,s*(wl/2+.09),.12,H-4,.12,0xc6c4be,true)
   }
   q(floor,0,H+.12,0,ww+.5,.24,wl+.5,0xb4afa3)
   for(const s of [-1,1]){
    q(stone,0,H+.6,s*(wl/2+.05),ww+.6,.9,.4,WHITE);q(slimMat,0,H+1.08,s*(wl/2+.05),ww+.8,.08,.56,0x8d969a)
    q(lights,0,H-.20,s*(wl/2+.52),ww+.5,.09,.1,0xffe2b8)
   }
   q(slimMat,0,H-.06,0,ww+1.4,.16,wl+1.4,0xc9cccb)   // 처마
   q(slimMat,0,4.5,0,ww+.75,.18,wl+.85,0x8d969a)     // 석재 기단 위 마감선
   q(stone,d*(ww/2+.05),H+.6,0,.4,.9,wl+.5,WHITE)
   // 옥상 태양광 두 줄과 환기구, 녹지 띠
   for(const r of [-1,1])for(let i=0;i<4;i++){q(alloy,(i-1.5)*ww*.19,H+.86,r*wl*.17,ww*.18,.08,wl*.27,i%2?0x2b3c4d:0x31455a,false,.2);q(slimMat,(i-1.5)*ww*.19,H+.5,r*wl*.17,ww*.12,.5,.1,0x7e878b,true)}
   q(green,0,H+.36,-wl*.40,ww*.8,.24,wl*.09,0x5f6d42)
   for(const u of [-.3,.05,.34])q(slimMat,u*ww,H+.75,wl*.40,.42,1.1,.42,0xa9afb0,true)
   q(stone,0,2.2,0,ww+.35,4.4,wl+.45,STONE)
  }
  skin(0,H/2+1.4,-L*.02,W*.17,H+2.8,wl*1.12,grey)
  for(const s of [-1,1]){
   solid(home,0,H/2,-L*.02+s*(wl*.56+.02),W*.09,H-3,.2,new T.Color(1.2,4,2))
   for(let j=1;j<=n;j++)solid(slimMat,0,j*e,-L*.02+s*(wl*.56+.1),W*.1,.34,.16,0x9ca3a6,0,slim,true)
  }
  // 기울어진 옥상 장식틀
  const cw=W*.3,cl=wl*1.04
  for(let i=0;i<4;i++){const x=(i/3-.5)*cw;metal(x,H+5.4,-L*.02,.42,.5,cl,0xeceae5);for(const s of [-1,1])solid(alloy,x,H+4,-L*.02+s*cl*.42,.42,3.2,.42,0xeceae5,0,undefined,false,0,s*.42)}
  for(const s of [-1,0,1])metal(0,H+5.4,-L*.02+s*cl*.47,cw+.4,.5,.42,0xeceae5)
  skin(0,H+2.9,-L*.02,W*.14,3,wl*.6,0x9a9fa3)
  if(H>=60)for(const s of [-1,1]){const x=s*cw*.5,z=-L*.02+s*cl*.47;solid(slimMat,x,H+6,z,.08,.8,.08,0x6a7276,0,slim);solid(lights,x,H+6.5,z,.34,.34,.34,0xff2a16,0,slim)}
  // 짙은 끝벽 위쪽의 동 번호
  {const d=side,a=d*bend,cx=d*W*.265,cz=-L*.03+Math.abs(Math.sin(bend))*ww*.12,r=d*(ww/2+.18)
   String(101+number%40).split('').forEach((t,i)=>{const v=(i-1)*-2.7*d;label(t,cx+Math.cos(a)*r+Math.sin(a)*v,H-6.2,cz-Math.sin(a)*r+Math.cos(a)*v,2.05,a+d*pi/2,clad)})}
  door(0,wl*.56-L*.02+.5,3.5,6)
  return true
 }
 if(k==='cluster'&&zone==='home'){
  // 2층 단독·연립주택: 어긋난 두 덩어리, 큰 모서리 창, 옥상 정원과 낮은 담
  const n=Math.max(1,Math.min(3,Math.round(Math.max(W,L)/11.5))),along=W>=L,span=(along?W:L)/n,deep=Math.min(along?L:W,12),warm=new T.Color(1.55,1.32,1)
  for(let i=0;i<n;i++){
   const o=((i+.5)/n-.5)*(along?W:L),m=(i+number)%2?1:-1,w=span*.8,box=(mat,u,y,v,a,h,d,c)=>along?solid(mat,o+u,y,v,a,h,d,c):solid(mat,v,y,o+u,d,h,a,c)
   const tone=[0xb5a68d,0xa89a83,0xbfb29c][(i+number)%3]
   box(stone,-m*w*.14,1.75,0,w*.72,3.5,deep*.9,tone);box(stone,m*w*.2,3.4,-deep*.07,w*.6,6.8,deep*.72,tone)
   box(stone,-m*w*.2,5.1,-deep*.16,w*.5,3.1,deep*.54,0xd9d4c9)
   for(const s of [-1,1]){
    box(home,m*w*.22,3.3,s*deep*.36-deep*.07,w*.34,5.2,.22,warm)
    for(const u of [-.17,0,.17])box(alloy,m*w*.22+u*w,3.3,s*(deep*.36+.06)-deep*.07,.12,5.3,.24,BRONZE)
    box(alloy,m*w*.22,3.5,s*(deep*.36+.06)-deep*.07,w*.35,.4,.26,BRONZE)
    box(home,-m*w*.24,1.9,s*(deep*.45),w*.3,2.2,.2,warm);box(home,-m*w*.22,5.2,s*deep*.27-deep*.16,w*.26,1.7,.2,warm)
   }
   {const u=m*w*.07,v=deep*.45,tb=(...a)=>along?trim(o+a[0],a[1],a[2],a[3],a[4],a[5],a[6]):trim(a[2],a[1],o+a[0],a[5],a[4],a[3],a[6])
    tb(u,1.2,v+.03,1.24,2.4,.12,0x2f3437);tb(u,1.17,v+.08,1.02,2.22,.1,0x8a6744);tb(u+.38,1.15,v+.16,.035,.62,.05,0xc2c6c7)
    tb(u,2.62,v+.5,1.7,.1,1.1,0x3a4043);tb(u,.14,v+.55,1.7,.16,1.1,0xb7b1a5);tb(u+.86,1.75,v+.06,.12,.32,.1,0x3a4043)
    if(along)lamp(o+u,2.55,v+.5,.5,.03,.12);else lamp(v+.5,2.55,o+u,.12,.03,.5)}
   box(stone,m*w*.2,6.95,-deep*.07,w*.64,.36,deep*.77,0xc2b9a8);box(stone,-m*w*.2,6.75,-deep*.16,w*.52,.3,deep*.58,0xc2b9a8)
   box(green,-m*w*.2,6.95,-deep*.16,w*.4,.16,deep*.44,0x64753f);box(floor,-m*w*.24,3.6,deep*.26,w*.46,.14,deep*.3,0xbdb4a2)
   const F=(mat,u,y,v,a,h,d,c,near=true)=>{const g=mat===slimMat||mat===lights?slim:undefined;along?solid(mat,o+u,y,v,a,h,d,c,0,g,near):solid(mat,v,y,o+u,d,h,a,c,0,g,near)}
   const at=(u,v)=>along?[o+u,v]:[v,o+u],shrub=(u,y,v,s,h,k)=>{const [x,z]=at(u,v);t.bush(x,y,z,s,h,k)}
   // 창틀, 창대석, 위층 목재 세로살
   const frame=(u,y,v,a,h,q)=>{for(const e of [-1,1]){F(slimMat,u,y+e*(h/2+.04),v+q*.14,a+.2,.1,.2,BRONZE);F(slimMat,u+e*(a/2+.05),y,v+q*.14,.1,h,.2,BRONZE)}F(slimMat,u,y-h/2-.14,v+q*.2,a+.36,.09,.3,0xc9c4b8)}
   for(const q of [-1,1]){
    frame(-m*w*.24,1.9,q*deep*.45,w*.3,2.2,q);frame(-m*w*.22,5.2,q*deep*.27-deep*.16,w*.26,1.7,q)
    for(let j=0;j<Math.floor(w*.09/.17);j++)F(slimMat,-m*w*.445+m*j*.17,5.15,q*(deep*.27+.05)-deep*.16,.09,2.75,.1,0x8a6b4b,false)
    F(slimMat,m*w*.22,.76,q*(deep*.36+.1)-deep*.07,w*.38,.12,.34,0xc9c4b8)
    F(slimMat,m*w*.22,6.02,q*(deep*.36+.34)-deep*.07,w*.40,.12,.8,0x54493f,false)   // 거실 창 위 차양
    F(lights,m*w*.22,5.93,q*(deep*.36+.5)-deep*.07,w*.34,.05,.08,0xffe2b8)
    F(slimMat,m*w*.485,3.4,q*(deep*.36+.06)-deep*.07,.09,6.6,.09,0x6b665e)
   }
   // 옆벽의 좁은 창
   for(const y of [1.95,5.1])for(const v of [-.2,.08]){F(home,m*w*.5,y,v*deep,.16,1.5,1.1,warm,false);for(const e of [-1,1]){F(slimMat,m*(w*.5+.07),y+e*.79,v*deep,.12,.08,1.26,BRONZE);F(slimMat,m*(w*.5+.07),y,v*deep+e*.59,.12,1.5,.08,BRONZE)}}
   F(home,-m*w*.45,5.2,-deep*.16,.16,1.4,2.2,warm,false)
   // 지붕: 금속 마감선, 태양광, 실외기
   F(slimMat,m*w*.2,7.17,-deep*.07,w*.66,.07,deep*.79,0x7d827f,false);F(floor,m*w*.2,7.22,-deep*.07,w*.60,.05,deep*.72,0xaaa598,false)
   for(let a=0;a<3;a++)for(const b of [-1,1])F(alloy,m*w*.2+(a-1)*w*.165,7.42,-deep*.07+b*deep*.155,w*.155,.07,deep*.26,(a+b)%2?0x2b3c4d:0x33485c,false)
   F(slimMat,-m*w*.2,6.93,-deep*.16,w*.54,.07,deep*.6,0x7d827f,false);F(alloy,-m*w*.38,7.3,-deep*.32,.95,.75,.42,0xb9bdbb);F(slimMat,-m*w*.38,7.3,-deep*.32+.22,.6,.6,.03,0x3e4548)
   for(let a=0;a<4;a++)shrub(-m*w*(.06+a*.07),6.98,-deep*(.05+.05*(a%2)),.95,.55+vary()*.4,a%2)
   // 테라스: 목재 바닥, 난간, 화분
   F(floor,-m*w*.24,3.70,deep*.27,w*.44,.05,deep*.29,0x9c8061,false)
   for(const y of [3.98,4.26,4.6])F(slimMat,-m*w*.24,y,deep*.43,w*.48,y>4.5?.06:.03,y>4.5?.07:.03,0x4f5558,y<4.5);for(let a=0;a<=5;a++)F(slimMat,-m*w*.24+(a/5-.5)*w*.47,4.13,deep*.43,.05,.94,.05,0x4f5558,false)
   for(const e of [-1,1]){F(clad,-m*w*.24+e*w*.17,3.98,deep*.385,w*.11,.5,.5,0x8f8a80,false);for(let a=0;a<2;a++)shrub(-m*w*.24+e*w*.17+(a-.5)*.5,4.18,deep*.385,.8,.6+vary()*.4,a)}
   // 앞마당: 창 아래 화단과 거실 앞 잔디, 작은 나무
   for(const q of [-1,1]){
    const v=q*(deep*.45+.8);F(stone,-m*w*.25,.2,v,w*.34,.4,1.25,0xb8b0a2,false);F(green,-m*w*.25,.42,v,w*.34-.2,.07,1.05,0x5f6d42,false)
    for(let a=0;a<6;a++)shrub(-m*w*.25+(a/5-.5)*(w*.34-.9),.42,v+(vary()-.5)*.3,.95,.6+vary()*.5,(a+q)%3?0:1)
    F(green,m*w*.36,.17,q*(deep*.45-.55)-deep*.03,w*.26,.12,deep*.16,0x66753f,false)
    {const [x,z]=at(m*w*.42,q*(deep*.45-.35)-deep*.03);t.tree(x,.2,z,2.5+vary()*.8)}
   }
  }
  return true
 }
 if(k==='school'){
  // 산책로를 낀 2층 흰 교사동: 긴 유리면, 목재 세로판, 끝벽의 교표
  const t1=1,lw=W*.66,sx=-side*(W-lw)/2,low=H*.56
  solid(glass,sx,H/2,-.2,lw-1.4,H-.6,L-2.4,lab)
  for(const d of [-1,1])skin(sx+d*(lw/2-t1/2),H/2+.3,0,t1,H+.6,L)
  skin(sx,H-.1,0,lw,1.2,L);skin(sx,H/2,-L/2+.5,lw,H,.8)
  // 뒷벽의 교실 창: 아래층은 넓게, 위층은 길고 낮게
  for(let i=0;i<4;i++){const u=sx+((i+.5)/4-.5)*(lw-4);solid(glass,u,H*.26,-L/2+.06,(lw-4)/4-1.5,1.9,.2,lab);solid(glass,u,H*.7,-L/2+.06,(lw-4)/4-.8,1.5,.2,lab);metal(u,H*.7-.86,-L/2+.02,(lw-4)/4-.7,.16,.3,0x6a7379)}
  for(let u=-lw/2+2;u<lw/2-1;u+=2.2)trim(sx+u,H/2,L/2-1.35,.13,H-1.2,.3,0x5b646a)
  metal(sx,H*.5,L/2-1.35,lw-2,.4,.4,0x6a7379)
  for(let i=0;i<6;i++)metal(sx-side*(lw/2-2-i*.62),H/2-.1,L/2-.45,.26,H-1,.7,OAK)
  solid(floor,sx,H+.56,0,lw-1,.1,L-1,0xbfb8aa);for(const d of [-1,1]){skin(sx,H+.75,d*(L/2-.2),lw,.6,.4);skin(sx+d*(lw/2-.2),H+.75,0,.4,.6,L-.8)}
  if(number%2)plant(sx,H+.6,0,2.8,3.6,2);else pv(sx,0,lw*.6,L*.6,H+.6)
  // 낮은 앞동과 계단
  const wx=side*(W/2-(W-lw)/2),wl=W-lw
  solid(glass,wx,low/2,1,wl-1,low-.5,L*.72,lab);skin(wx,low-.1,1,wl,.9,L*.8);skin(wx+side*(wl/2-.4),low/2,1,.8,low,L*.8)
  for(const d of [-1,1])skin(wx,low/2,1+d*(L*.4-.4),wl*.34,low,.8)
  solid(floor,wx,low+.4,1,wl-.8,.1,L*.72,0xc6bfb1)
  const cope=(x,z,w,l,y)=>{for(const d of [-1,1]){trim(x,y,z+d*(l/2-.19),w+.08,.06,.5,0x9aa1a4);trim(x+d*(w/2-.19),y,z,.5,.06,l-.86,0x9aa1a4)}}
  cope(sx,0,lw,L,H+1.07);cope(wx,1,wl,L*.8,low+.37)
  {const ox=wx+side*wl/2;for(const v of [-.2,.16]){solid(glass,ox,low*.52,1+v*L,.18,1.7,L*.24,lab);for(const d of [-1,1]){trim(ox+side*.06,low*.52+d*.88,1+v*L,.16,.08,L*.24+.12,0x5b646a);trim(ox+side*.06,low*.52,1+v*L+d*L*.12,.16,1.8,.08,0x5b646a)}}
   trim(ox+side*.08,low/2,1-L*.37,.11,low-.3,.11,0xaab0b2)
   for(const d of [-1,1])trim(sx+d*(lw/2+.08),H/2,-L/2+.6,.12,H-.2,.12,0xaab0b2)}
  for(let i=0;i<4;i++)solid(floor,sx+side*lw*.18,.12+i*.15,L/2+2.1-i*.5,8,.16,.55,0xd0cabf)
  solid(floor,0,.05,L/2+8,W+9,.156,17,0xcfc8ba)
  for(const d of [-1,1]){bed(d*W*.34,L/2+6.4,W*.2,2.6)}   // 가로수는 tools/hero-forms.mjs 가 심는다(거리에 따라 간단해지는 나무)
  // 교표와 이름은 정면 쪽 흰 벽
  const cx=sx+side*(lw/2-3.6),cz=L/2+.02
  skin(cx,H/2+.1,L/2-.35,5.8,H+.5,.7)
  solid(alloy,cx,H*.66,cz+.06,2.1,2.4,.14,0x2c3e64,0,shield)
  solid(alloy,cx,H*.68,cz+.16,1.25,1.25,.5,0xf0f0ec,0,globe);solid(alloy,cx,H*.68,cz+.16,.6,1.25,.5,0xf0f0ec,0,globe)
  metal(cx,H*.68,cz+.16,1.2,.07,.06,0xf0f0ec)
  label('INTERNATIONAL',cx,H*.33,cz+.04,.46,0,true);label('SCHOOL',cx,H*.22,cz+.04,.46,0,true)
  door(sx-side*lw*.05,L/2-.9,3.1,6)
  // 세부: 창틀, 옆벽 교실 창, 차양과 처마 조명, 낮은 동 옥상 마당
  const thin=(x,y,z,w,h,l,c,near=false)=>solid(slimMat,x,y,z,w,h,l,c,0,slim,near),glow=(x,y,z,w,h,l)=>solid(lights,x,y,z,w,h,l,0xffe2b8,0,slim)
  const hue=[0x3b7f78,0x31456e,0xb5823d],cool=0x565e63,tone=i=>hue[(i+number)%3]
  // 벽에 난 창의 틀과 창대석. axis 가 0이면 앞뒤 벽, 1이면 옆벽
  const frame=(x,y,z,w,h,axis,out)=>{const q=(u,v,a,b)=>axis?thin(x+out,y+v,z+u,.18,b,a,cool,true):thin(x+u,y+v,z+out,a,b,.18,cool,true)
   for(const e of [-1,1]){q(0,e*(h/2+.04),w+.2,.09);q(e*(w/2+.05),0,.09,h)}
   if(axis)thin(x+out*1.6,y-h/2-.13,z,.3,.08,w+.34,0xd2cec4);else thin(x,y-h/2-.13,z+out*1.6,w+.34,.08,.3,0xd2cec4)}
  {
   // 바깥 옆벽: 두 층 교실 창과 색 패널
   const ox=-side*W/2,out=-side*.1
   for(const [r,y] of [H*.27,H*.70].entries())for(let i=0;i<3;i++){
    const z=(i-1)*L*.29,w=L*.17;solid(glass,ox-side*.03,y,z,.18,1.7,w,lab);frame(ox-side*.03,y,z,w,1.7,1,out)
    if((i+r+number)%2)solid(clad,ox-side*.03,y,z+w/2+.55,.12,1.7,.8,tone(i))
   }
   // 낮은 동 위로 드러난 안쪽 벽의 높은 창
   const ix=sx+side*lw/2,y=(low+1+H)/2+.25;solid(glass,ix+side*.03,y,1,.16,1.15,L*.42,lab);frame(ix+side*.03,y,1,L*.42,1.15,1,side*.1)
   // 옆벽 아래 화단
   solid(clad,ox-side*.75,.22,0,1.2,.44,L*.66,0xc3beb2);solid(green,ox-side*.75,.45,0,1,.06,L*.66-.2,0x5f6d42)
   for(let i=0;i<9;i++)t.bush(ox-side*.75,.44,(i/8-.5)*(L*.66-1),1,.6+vary()*.5,i%3?0:1)
  }
  {
   // 뒷벽 창틀과 창 사이의 색 패널
   for(let i=0;i<4;i++){const u=sx+((i+.5)/4-.5)*(lw-4),w=(lw-4)/4;frame(u,H*.26,-L/2+.06,w-1.5,1.9,0,-.1);frame(u,H*.7,-L/2+.06,w-.8,1.5,0,-.1);if(i%2===number%2)solid(clad,u+w/2-.42,H*.26,-L/2-.02,.5,1.9,.1,tone(i))}
   thin(sx,H*.5,-L/2-.02,lw-1.2,.08,.12,0x9aa1a4)
  }
  {
   // 정면: 액자 안쪽 목재 천장과 조명, 위층 차양과 난간
   const gx=sx-side*2.75,gw=lw-7.6
   thin(gx,H-.74,L/2-.72,gw,.08,1.36,0x9a7a57);for(let i=0;i<Math.round(gw/2);i++)glow(gx+((i+.5)/Math.round(gw/2)-.5)*gw,H-.80,L/2-.6,.24,.05,.24)
   for(let i=0;i<4;i++)thin(gx,H*.88-i*.3,L/2-1.05,gw,.05,.3,0x7a6148)
   for(const y of [.5,.78,1.08])thin(gx,H*.5+y,L/2-1.1,gw,y>1?.06:.03,.05,cool,y<1)
   glow(cx,H-.72,L/2+.06,5.4,.05,.1);thin(cx,H-.66,L/2+.08,5.7,.07,.2,0x9aa1a4)   // 교표를 비추는 조명
   glow(cx,.5,L/2+.06,5.2,.04,.06)
  }
  {
   // 낮은 동: 차양, 창대, 목재 세로살
   const fz=1+L*.36
   for(const d of [-1,1]){
    const z=1+d*(L*.4+.12);thin(wx,low-.68,z+d*.2,wl-.5,.09,.8,0x7a6148);glow(wx,low-.75,z,wl-.9,.04,.08)
    thin(wx,.62,1+d*(L*.36+.12),wl-1.2,.1,.3,0xd2cec4)
    for(const e of [-1,1])for(let i=0;i<4;i++)thin(wx+e*(wl*.17+.25+i*.22),low/2-.2,1+d*(L*.4-.2),.08,low-1,.24,0x8f7050)
   }
   // 옥상 마당: 목재 바닥, 난간, 화단, 나무, 긴 의자
   const y=low+.46,hl=L*.8
   solid(floor,wx,y+.02,1,wl*.62,.06,hl*.62,0x9c8061)
   for(const h of [.42,.72,1.08]){for(const d of [-1,1])thin(wx,y+h,1+d*(hl/2-.22),wl-.3,h>1?.06:.03,.05,cool,h<1);thin(wx+side*(wl/2-.22),y+h,1,.05,h>1?.06:.03,hl-.4,cool,h<1)}
   for(let i=0;i<=6;i++)for(const d of [-1,1])thin(wx+(i/6-.5)*(wl-.4),y+.54,1+d*(hl/2-.22),.05,1.1,.05,cool,i>0&&i<6)
   for(let i=1;i<6;i++)thin(wx+side*(wl/2-.22),y+.54,1+(i/6-.5)*hl,.05,1.1,.05,cool,true)
   for(const [u,v,w,l] of [[0,hl*.37,wl*.74,1.15],[side*wl*.36,-hl*.06,1.15,hl*.52]]){
    solid(clad,wx+u,y+.22,1+v,w,.42,l,0xc3beb2);solid(green,wx+u,y+.44,1+v,w-.2,.06,l-.2,0x5f6d42)
    const m=Math.round(Math.max(w,l)/1.05);for(let i=0;i<m;i++){const q=((i+.5)/m-.5)*(Math.max(w,l)-.7);t.bush(wx+u+(w>l?q:0),y+.42,1+v+(w>l?0:q),.95,.5+vary()*.45,i%2)}
   }
   t.tree(wx-side*wl*.24,y+.42,1+hl*.37,2.7);t.tree(wx+side*wl*.36,y+.42,1-hl*.16,2.4)
   for(const u of [-.16,.10])solid(floor,wx+u*wl,y+.42,1-hl*.12,.5,.1,2.2,0xa58f77)
   // 본동 옥상의 녹지 띠와 천창
   solid(green,sx+side*lw*.40,H+.70,0,lw*.10,.2,L*.72,0x5f6d42)
   for(let i=0;i<3;i++){thin(sx-side*lw*.40,H+.82,(i-1)*L*.24,1.7,.36,1.7,0xd8d6cf);solid(glass,sx-side*lw*.40,H+1.02,(i-1)*L*.24,1.5,.06,1.5,new T.Color(1.2,4,1))}
  }
  return true
 }
 return false
}
const box0=new T.BoxGeometry()
