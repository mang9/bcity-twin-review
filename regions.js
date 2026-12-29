// 8대 권역의 영역을 색과 테두리로 보여 준다(3D 전체 보기, 조감도, 배치도 공통).
// 배치도는 색과 테두리, 3D와 조감도는 이름에 마우스를 올린 권역만 보인다(soft). 경계는 tools/plan/regions.py 가 만든다.
import {tint} from './labels.js?v=9'
const number={ai:1,bio:2,food:3,mice:4,home:5,edu:6,biz:7,golf:8}
export const regions=await fetch('assets/regions.json?v=1').then(r=>r.json())
// 이름표 자리를 손으로 정한 권역(나머지는 가장 넓은 구역의 가운데)
regions.golf[0].c=[428,-365];regions.bio[0].c=[-275,703];regions.home[0].c=[623,844]
export const heart=id=>regions[id][0].c   // 이름표를 다는 자리: 가장 넓은 구역의 가운데
// 화면에서만 쓴다. 기다리는 코드(await)가 있어 작업 스레드에서 부르면 시작 신호를 놓친다
let canvas,ctx
if(typeof document!=='undefined'){
 canvas=document.createElement('canvas');ctx=canvas.getContext('2d');canvas.id='regions';canvas.setAttribute('aria-hidden','true')
 document.getElementById('pins').before(canvas)
}
let hot='',last=''
export const point=id=>{hot=id}
// 이름에 마우스를 올리면 그 권역만 또렷하게 한다. order 는 휴대폰 이름표를 IM 순서로 늘어놓는 데 쓴다
export function watch(el,id){el.dataset.order=number[id];el.addEventListener('pointerenter',()=>point(id));el.addEventListener('pointerleave',()=>point(''));el.addEventListener('focus',()=>point(id));el.addEventListener('blur',()=>point(''))}
// project(x,z) -> [화면 x, y] 또는 null. strength 0 이면 지운다.
export function paint(project,strength,key,only='',soft=false){
 const token=strength<=0?'':[strength.toFixed(2),key,hot,only,soft,innerWidth,innerHeight].join()
 if(token===last)return
 last=token
 const D=Math.min(devicePixelRatio,2),w=Math.round(innerWidth*D),h=Math.round(innerHeight*D)
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 ctx.setTransform(D,0,0,D,0,0);ctx.clearRect(0,0,innerWidth,innerHeight)
 if(!token)return
 ctx.lineJoin='round'
 for(const id in regions){
  if(soft&&hot!==id&&only!==id)continue
  const path=new Path2D
  for(const q of regions[id]){
   const pts=q.p.map(([x,z])=>project(x,z));if(pts.some(p=>!p))continue
   pts.forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y));path.closePath()
  }
  const on=hot===id||only===id,dim=(hot||only)&&!on
  // 골프장은 넓고 이미 초록이라 옅게
  ctx.globalAlpha=strength*(on?soft?.34:.42:dim?.1:.25)*(id==='golf'?.45:1);ctx.fillStyle=tint[id];ctx.fill(path)
  ctx.globalAlpha=strength*(dim?.35:.55);ctx.strokeStyle='#0b2032';ctx.lineWidth=on?5:4;ctx.stroke(path)
  ctx.globalAlpha=strength*(dim?.45:1);ctx.strokeStyle=tint[id];ctx.lineWidth=on?3:2;ctx.stroke(path)
 }
}
