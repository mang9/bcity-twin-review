// 웹용 사본: 지도 조각을 묶음 파일에서 꺼낸다(tools/web-share.py)
const packs=new Map()
function tile(im,set,l,i,j){
 const k=set.endsWith('-now')?4:8,u=`assets/${set}/${l}-${Math.floor(i/k)}-${Math.floor(j/k)}.bin?v=8`
 if(!packs.has(u))packs.set(u,fetch(u).then(r=>{if(!r.ok)throw Error(u);return r.arrayBuffer()}))
 packs.get(u).then(b=>{
  const L=new Uint32Array(b,0,k*k),n=j%k*k+i%k;let at=k*k*4;for(let q=0;q<n;q++)at+=L[q]
  const url=URL.createObjectURL(new Blob([new Uint8Array(b,at,L[n])],{type:'image/webp'}));im.addEventListener('load',()=>URL.revokeObjectURL(url),{once:true});im.src=url
 }).catch(()=>packs.delete(u))
}
import {sceneData} from './scene-data.js?v=1'
import {places,sectors} from './places.js?v=20261218-15'
import {settle,tint} from './labels.js?v=9'
import {paint,watch,heart} from './regions.js?v=9'
export async function atlas(el,notify,select){
 const ctx=el.getContext('2d'),[reg,mapPlans]=await Promise.all([fetch('assets/register.json?v=3').then(r=>r.json()),sceneData])
 const titles={ai:'AI 데이터',bio:'첨단바이오',food:'푸드물류',mice:'바이오 MICE',golf:'골프레저',home:'하우징',edu:'에듀',biz:'비즈니스'}
 const selector=document.getElementById('district')
 for(let [k,v] of Object.entries(titles))selector.add(new Option(v,k))
 selector.onchange=()=>{if(selector.value)ids.get(selector.value)?.click();else{reset();select('', '')}}
 const anchors=Object.fromEntries(sectors.map(id=>{
  const [x,z]=heart(id),c=Math.cos(.41),s=Math.sin(.41)
  return [id,[293+(x*c+z*s)/2.96,430+(z*c-x*s)/2.96]]
 }))
 const positions={aerial:[[.315,.438],[.792,.643],[.697,.31],[.544,.407],[.33,.296],[.446,.353],[.457,.501],[.61,.493]],layout:[[.377,.433],[.617,.746],[.727,.41],[.544,.495],[.469,.249],[.498,.408],[.442,.535],[.546,.557]]}
 // 현재 3D 모델에서 찍은 그림(-now)이 기본, 원본 계획 그림은 버튼으로 본다
 let original=false
 const zoneOf=Object.fromEntries(Object.entries(mapPlans.zones).flatMap(([k,ids])=>ids.map(i=>[i,k])))
 const set=()=>original?mode:mode+'-now'
 let mode='aerial',zoom=1,dx=0,dy=0,alpha=.55,overlay=false,labels=true,redraw=true,last=0,tw=null,ids=new Map,base=1
 const cache=new Map(),down=new Map,drag={};let target=null
 function project(x,y){
  let [a,b,c]=reg[set()].H,k=reg[set()].width*(c[0]*x+c[1]*y+c[2])
  return [(a[0]*x+a[1]*y+a[2])/k,(b[0]*x+b[1]*y+b[2])/k]
 }
 function frame(){
  let w=innerWidth,h=innerHeight,ratio=mode==='aerial'?4591/6500:1
  base=Math.min(w,h/ratio);return [w,h,ratio,base*zoom]
 }
 function clamp(){
  let [w,h,r,s]=frame(),mx=Math.max(0,(s-w)/2),my=Math.max(0,(s*r-h)/2)
  dx=Math.min(mx,Math.max(-mx,dx));dy=Math.min(my,Math.max(-my,dy))
 }
 function scale(a,x=innerWidth/2,y=innerHeight/2){
  tw=null;let z=Math.min(24,Math.max(1,zoom*a))
  dx=(dx+innerWidth/2-x)*z/zoom+x-innerWidth/2;dy=(dy+innerHeight/2-y)*z/zoom+y-innerHeight/2;zoom=z;redraw=true;clamp()
 }
 function draw(now){
  if(tw){const p=Math.min(1,(now-tw.time)/1000),k=p*p*(3-2*p)
   ;[zoom,dx,dy]=tw.from.map((v,i)=>v+(tw.to[i]-v)*k);clamp();if(p>=1)tw=null;redraw=true}
  if(!redraw||el.hidden)return;redraw=false
  const [w,h,r,s]=frame(),D=Math.min(devicePixelRatio,2),x=(w-s)/2+dx,y=(h-s*r)/2+dy
  if(el.width!==Math.round(w*D)||el.height!==Math.round(h*D)){el.width=Math.round(w*D);el.height=Math.round(h*D)}
  ctx.setTransform(D,0,0,D,0,0);ctx.fillStyle='#112331';ctx.fillRect(0,0,w,h)
  el.dataset.zoom=zoom.toFixed(2)
  const levels=!original?[1024,2048,4096,8192]:mode==='aerial'?[1024,2048,4096,6500,8192]:[1000,2000,4000,8000]
  const max=levels.find(v=>v>=s*D*.97)||levels.at(-1);last=max;el.dataset.level=max
  for(let level of levels){
   if(level>max)break
   let ts=512*s/level
   for(let j=Math.max(0,Math.floor(-y/ts));j<Math.min(Math.ceil(level*r/512),(h-y)/ts);j++)for(let i=Math.max(0,Math.floor(-x/ts));i<Math.min(Math.ceil(level/512),(w-x)/ts);i++){
    let url='assets/'+set()+'/'+[level,i,j].join('-')+'.webp'+(original?'':'?v=8'),im=cache.get(url)
    if(!im){im=new Image();im.onload=()=>redraw=true;tile(im,set(),level,i,j);cache.set(url,im)}
    else{cache.delete(url);cache.set(url,im)}
    if(im.complete&&im.naturalWidth){
     let sx=Math.floor((x+i*ts)*D)/D,sy=Math.floor((y+j*ts)*D)/D
     ctx.drawImage(im,sx,sy,Math.ceil((x+(i+im.width/512)*ts)*D)/D-sx,Math.ceil((y+(j+im.height/512)*ts)*D)/D-sy)
    }
   }
  }
  while(cache.size>350)cache.delete(cache.keys().next().value)
  if(overlay){
   ctx.save();ctx.beginPath();ctx.rect(x,y,s,s*r);ctx.clip();ctx.globalAlpha=alpha;ctx.lineWidth=1.2;ctx.strokeStyle='white'
   for(let [id,polygon] of Object.entries(mapPlans.parcels)){
    ctx.beginPath()
    for(let [u,v] of polygon){
     let [xx,yy]=project(293+(.91712*u+.39861*v)/2.96,430+(-.39861*u+.91712*v)/2.96)
     ctx.lineTo(x+xx*s,y+yy*s)
    }
    ctx.closePath();ctx.fillStyle=mapPlans.water.includes(+id)?'#367db1':tint[zoneOf[id]]||'#8698be';ctx.fill();ctx.stroke()
   }
   ctx.restore()
  }
  let list=Object.keys(titles),spots=[]
  list.forEach((id,j)=>{
   let el=ids.get(id),[u,v]=overlay||!original?project(...anchors[id]):[positions[mode][j][0],positions[mode][j][1]*r]
   let left=x+u*s,top=y+v*s
   if(!el)return
   spots.push({el,x:left,y:top,show:labels})
   el.onclick=()=>{target=id;selector.value=id
    tw={time:performance.now(),from:[zoom,dx,dy],to:[3,(.5-u)*base*3,(r/2-v)*base*3]}
    select(id,titles[id]);el.classList.add('selected')
    for(let [key,b]of ids)if(key!==id)b.classList.remove('selected')
   }
  })
  // 권역의 영역. 원본 계획 그림은 배치가 달라 표시하지 않는다
  const at=(X,Z)=>{const [u,v]=project(293+(.91712*X+.39861*Z)/2.96,430+(-.39861*X+.91712*Z)/2.96);return [x+u*s,y+v*s]}
  const veil=labels&&!original&&zoom<9?Math.min(1,(9-zoom)/3):0
  paint(at,overlay?0:veil,[mode,x,y,s].join(),target||'',mode==='aerial')
  settle(spots)
 }
 const fingers=()=>{let [[x,y],[a,b]=[x,y]]=[...down.values()];return [(x+a)/2,(y+b)/2,Math.hypot(x-a,y-b)]}
 el.onwheel=e=>{e.preventDefault();scale(Math.exp(-e.deltaY*.002),e.clientX,e.clientY)}
 document.getElementById('pins').addEventListener('wheel',e=>{if(!el.hidden)el.onwheel(e)},{passive:false})
 el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);down.set(e.pointerId,[e.clientX,e.clientY]);tw=null}
 el.onpointermove=e=>{if(!down.has(e.pointerId))return;let [a,b,c]=fingers();down.set(e.pointerId,[e.clientX,e.clientY]);let [u,v,w]=fingers();if(c&&w)scale(w/c,u,v);dx+=u-a;dy+=v-b;clamp();redraw=true}
 el.onpointerup=el.onpointercancel=e=>down.delete(e.pointerId)
 function reset(){selector.value='';tw=null;dx=dy=0;zoom=1;target=null;redraw=true;for(let b of ids.values())b.classList.remove('selected')}
 return {original(on){original=on;redraw=true},reset,draw,scale,resize(){clamp();redraw=true},options(a,o,l){alpha=a;overlay=o;labels=l;redraw=true},show(m,pins){mode=m;ids.clear();reset();for(let [id,text] of Object.entries(titles)){let b=document.createElement('button');b.className='pin areaPin';b.style.setProperty('--tone',tint[id]);b.innerHTML='<i></i>'+text;watch(b,id);for(const e of ['pointerenter','pointerleave','focus','blur'])b.addEventListener(e,()=>redraw=true);pins.append(b);ids.set(id,b)}},level:()=>last}
}
