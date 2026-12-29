// 권역 이름표를 겹치지 않게 놓는다. 숨기지 않고 옆이나 위아래로 비켜서 모두 보이게 한다.
// 지점(점)은 그대로 두고 이름표만 옮기며, 둘 사이는 가는 선으로 잇는다.
const STEM=31
// 권역마다 정한 색: 이름표의 점과 토지이용계획도 겹쳐보기에 함께 쓴다
export const tint={ai:'#6d83f2',bio:'#2fd0b8',food:'#f29a4a',mice:'#45b6f5',golf:'#7ed957',home:'#ffd166',edu:'#ff7f8a',biz:'#b98cf5'}
let rects=[],seen=0
// 이름표가 피해야 할 화면 단추와 제목
function furniture(){
 if(performance.now()-seen<350)return rects
 seen=performance.now()
 rects=[...document.querySelectorAll('#brand,.modes,#areas,#times,#full,#north,.rail,.zoom,#tools>*,#heading,.bottom,#views,#help,#imagery>*,#planbox,#dossier')].filter(e=>e.offsetParent!==null||getComputedStyle(e).position==='fixed').map(e=>e.getBoundingClientRect()).filter(r=>r.width>4&&r.height>4&&r.width<innerWidth*.97).map(r=>[r.left-5,r.top-5,r.right+5,r.bottom+5])
 return rects
}
export function settle(items){   // items: [{el,x,y,show}]
 const W=innerWidth,H=innerHeight,on=[]
 // 좁은 화면: 이름은 위쪽에 모으고 지도는 색으로만 구분한다(네 칸 두 줄)
 const slim=W<=760&&H>550
 for(const q of items)q.el.classList.toggle('listed',slim)
 if(slim){
  const w=(W-28)/4;[...items].sort((a,b)=>a.el.dataset.order-b.el.dataset.order).forEach((q,i)=>{q.el.hidden=!q.show;q.el.place=null;q.el.style.left=14+i%4*w+'px';q.el.style.top=172+(i>>2)*34+'px';q.el.style.width=w-4+'px'})
  return
 }
 for(const q of items)if(q.el.style.width)q.el.style.width=''
 for(const q of items){
  const show=q.show&&q.x>4&&q.x<W-4&&q.y>50&&q.y<H-30
  if(q.el.hidden===show)q.el.hidden=!show
  if(show){q.w=q.el.offsetWidth;q.h=q.el.offsetHeight;on.push(q)}else q.el.place=null
 }
 if(!on.length)return
 const ui=furniture(),box=(q,[a,b])=>[q.x-q.w/2+a,q.y-STEM-q.h+b,q.x+q.w/2+a,q.y-STEM+b]
 const over=(p,q,m=0)=>Math.max(0,Math.min(p[2],q[2])-Math.max(p[0],q[0])+m)*Math.max(0,Math.min(p[3],q[3])-Math.max(p[1],q[1])+m)
 // 이름표에서 지점까지 잇는 선이 다른 이름표를 지나는지
 const stem=(q,[a,b])=>{const x=q.x+Math.max(14-q.w/2+a,Math.min(q.w/2-14+a,0)),y=-STEM+b>q.h/2?q.y-STEM-q.h+b:q.y-STEM+b;return [x,y,q.x,q.y]}
 const crosses=([x,y,u,v],p)=>{for(let i=1;i<9;i++){const t=i/9,a=x+(u-x)*t,b=y+(v-y)*t;if(a>p[0]&&a<p[2]&&b>p[1]&&b<p[3])return true}return false}
 const side=(a,b,c,d,e,f)=>(c-a)*(f-b)-(d-b)*(e-a),tangled=(p,q)=>side(p[0],p[1],p[2],p[3],q[0],q[1])*side(p[0],p[1],p[2],p[3],q[2],q[3])<0&&side(q[0],q[1],q[2],q[3],p[0],p[1])*side(q[0],q[1],q[2],q[3],p[2],p[3])<0
 const cost=(q,c)=>{
  const b=box(q,c),line=stem(q,c);let s=Math.abs(c[0])*.55+Math.max(0,Math.abs(c[0])-q.w*.45)*1.6+Math.abs(c[1])*(c[1]>0?.62:.8)   // 옆으로 멀리 가기보다 지점 아래에 놓는다
   +(q.el.place&&(q.el.place[0]!==c[0]||q.el.place[1]!==c[1])?14:0)
  if(b[0]<6)s+=400+(6-b[0])*20;if(b[2]>W-6)s+=400+(b[2]-W+6)*20;if(b[1]<6)s+=400;if(b[3]>H-6)s+=400
  for(const r of ui)if(over(b,r))s+=600
  for(const o of on){
   if(o===q)continue
   if(over(b,box(o,o.at),6))s+=900
   if(over(b,[o.x-7,o.y-7,o.x+7,o.y+7]))s+=170
   if(over([q.x-7,q.y-7,q.x+7,q.y+7],box(o,o.at)))s+=60
   const other=stem(o,o.at)
   if(crosses(line,box(o,o.at)))s+=330
   if(crosses(other,b))s+=330
   if(tangled(line,other))s+=120
  }
  return s
 }
 for(const q of on)q.at=q.el.place||[0,0]
 on.sort((a,b)=>a.y-b.y)
 for(let turn=0;turn<5;turn++){
  let moved=false
  for(const q of on){
   let best=q.at,low=cost(q,q.at);if(low<1)continue
   for(const k of [0,.38,-.38,.62,-.62,.95,-.95,1.35,-1.35])for(const b of [0,-20,-38,-58,-78,-100,-126,-154,-186,22,88,108,132,160]){
    if(b===22&&Math.abs(k)<.6)continue   // 점 바로 위에 겹치는 자리
    const c=[Math.round(k*q.w),b],s=cost(q,c);if(s<low-.5){low=s;best=c}
   }
   if(best!==q.at){q.at=best;moved=true}
  }
  if(!moved)break
 }
 for(const q of on){
  const st=q.el.style,[a,b]=q.at,dot=[q.w/2-a,q.h+STEM-b],below=dot[1]<q.h/2,sx=Math.min(q.w-14,Math.max(14,dot[0])),sy=below?0:q.h,ex=dot[0]-sx,ey=dot[1]-sy
  q.el.place=q.at;st.left=q.x+'px';st.top=q.y+'px'
  st.setProperty('--dx',a+'px');st.setProperty('--dy',b+'px');st.setProperty('--sx',sx+'px');st.setProperty('--sy',sy+'px');st.setProperty('--sl',Math.max(0,Math.hypot(ex,ey)-3)+'px');st.setProperty('--sa',-Math.atan2(ex,ey)+'rad');st.setProperty('--px',dot[0]+'px');st.setProperty('--py',dot[1]+'px')
 }
}
