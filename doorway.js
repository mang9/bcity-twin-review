// 건물 출입구. 여닫이문과 손잡이, 문틀, 발판, 점자블록, 목재 살 천장과 매입등이 있는 차양, 화분과 안내 기기.
// 치수(m)와 구성은 추정. x,z 는 문 유리의 가운데, y 는 차양 높이, u 는 유리 폭, g 는 바닥 높이.
const INK=0x23292e,STEEL=0xb4babc,SOFT=0x8b979c,OAK=0xa07c55
// 재질과 모양의 종류가 늘면 그리는 횟수가 늘어 느려진다. 문 부품은 모두 금속 상자(trim) 한 묶음으로 만든다.
export function doorway(t,x,z,y,u,g,o={}){
 const {panel,trim,lamp,pot,number}=t,f=z+.215
 panel(x,y*.5+.1,z,u,y,.43)
 const leaf=u>6?.98:.86,sets=u>=8.6?[-1.32,1.32]:[0],head=Math.min(g+2.42,y-.2)
 // 문 옆 고정창의 세로 틀과 문 위 가로 틀
 const reach=sets[sets.length-1]+leaf+.12,side=u/2-reach,n=Math.max(1,Math.round(side/1.35))
 for(const s of [-1,1]){
  for(let i=1;i<=n;i++)trim(x+s*(reach+side*i/n-(i===n?.04:0)),y*.5,f+.05,.075,y,.15,INK)
  trim(x+s*(reach+side/2),g+.12,f+.05,side,.24,.12,INK)
 }
 trim(x,head+.13,f+.06,u,.12,.17,INK);trim(x,head+.195,f+.13,u,.016,.05,STEEL);trim(x,y-.12,f+.05,u,.24,.15,INK)
 for(const q of sets){
  const c=x+q
  for(const s of [-1,1]){
   trim(c+s*(leaf+.075),(head+g)/2,f+.07,.13,head-g,.2,INK)
   trim(c+s*(leaf+.075),y/2+head/2,f+.05,.075,y-head,.15,INK)
   // 문짝: 양옆 틀, 위아래 틀, 불투명 띠, 긴 손잡이
   for(const v of [.032,leaf-.03])trim(c+s*v,(head+g)/2,f+.075,.052,head-g-.05,.07,SOFT)
   trim(c+s*leaf/2,head-.02,f+.075,leaf-.03,.09,.07,SOFT);trim(c+s*leaf/2,g+.14,f+.075,leaf-.03,.2,.075,SOFT)
   trim(c+s*leaf/2,g+1.02,f+.03,leaf-.1,.055,.03,0xc9d3d4);trim(c+s*leaf/2,g+1.46,f+.03,leaf-.1,.03,.03,0xc9d3d4)
   trim(c+s*.125,g+1.16,f+.2,.034,1.18,.034,STEEL)
   for(const v of [.66,1.66])trim(c+s*.125,g+v,f+.145,.026,.026,.11,STEEL)
   trim(c+s*(leaf*.72),head-.10,f+.15,.34,.07,.07,STEEL)
  }
  trim(c,g+.012,f+.12,leaf*2,.022,.34,STEEL)
  // 골이 진 발판과 점자블록
  const w=leaf*2+.24
  trim(c,g+.012,f+1.2,w,.022,1.5,0x2a2e30);for(let i=0;i<9;i++)trim(c,g+.026,f+.56+i*.16,w-.1,.012,.035,0x565d60)
  for(const s of [-1,1])trim(c+s*w/2,g+.018,f+1.2,.035,.03,1.52,STEEL)
  trim(c,g+.014,f+2.3,w,.03,.6,0xc79a2a)
  if(o.rich)for(let i=0;i<Math.floor(w/.15);i++)for(let j=0;j<4;j++)trim(c+(i+.5)*.15-w/2+.05,g+.033,f+2.075+j*.15,.05,.014,.05,0xb98d22)
 }
 // 차양: 얇은 처마 선, 목재 살, 매입등, 가는 기둥
 const W=o.w??u+1.55,D=o.d??3.34,mid=o.z??z+1.47,low=o.low??y-.1
 if(!o.low){
  trim(x,y+.02,mid,W,.22,D,INK);trim(x,y+.145,mid,W+.1,.035,D+.1,STEEL)
  for(const s of [-1,1]){
   const px=x+s*u*.463,pz=z+2.71
   trim(px,(y+g)/2,pz,.15,y-g-.1,.15,INK);trim(px,g+.03,pz,.36,.045,.36,SOFT);trim(px,g+.075,pz,.2,.05,.2,STEEL);trim(px,y-.16,pz,.22,.08,.22,INK)
   for(const [a,b] of [[-.12,-.12],[.12,-.12],[-.12,.12],[.12,.12]])trim(px+a,g+.06,pz+b,.035,.03,.035,STEEL)
  }
 }
 const slats=Math.floor((D-.34)/.17)
 for(let i=0;i<=slats;i++)trim(x,low-.035,mid-D/2+.17+i*(D-.34)/slats,W-.3,.06,.075,OAK)
 const spots=Math.max(2,Math.round(W/1.7))
 for(let i=0;i<spots;i++)for(const v of D>3.8?[-.26,.26]:[.12])lamp(x+((i+.5)/spots-.5)*(W-.6),low-.072,mid+v*D,.16,.03,.16)
 lamp(x,low-.03,mid+D/2-.1,W*.9,.05,.05)
 // 문 양옆 화분, 안내 기기
 if(u>=5.6)for(const s of [-1,1])pot(x+s*(u/2-.42),g,f+.62)
 if(u>=6.5){const s=number%2?1:-1,px=x+s*(reach+.55),pz=f+1.75;trim(px,g+.6,pz,.16,1.2,.10,INK);trim(px,g+1.3,pz,.34,.46,.07,INK);lamp(px,g+1.31,pz+.038,.28,.36,.01);trim(px,g+.012,pz,.36,.024,.3,SOFT)}
}
