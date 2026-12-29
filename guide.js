// 자동 안내 투어. 도시 소개 → 8개 권역 → 혜택과 문의 순서로 카메라와 설명을 함께 넘긴다.
// 문구와 수치는 program.js, 권역 이름은 places.js에서 가져온다. 여기에는 순서와 시간만 둔다.
import {program,notices,links,order} from './program.js?v=1'
import {places} from './places.js?v=238'
import {icon} from './icons.js?v=17'
import * as voice from './voice.js?v=7'
const $=id=>document.getElementById(id)
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n}
// view: 시점, light: 0 낮 · 1 석양, rate: 도는 속도(rad/초), sec: 도착한 뒤 머무는 시간
const all=program.all
const stops=[
 {title:'소개',shots:[{area:'all',view:'overview',rate:.022,sec:10,say:'intro',card:()=>({
  eyebrow:'춘천기업혁신파크',name:'B-CITY',lead:all.lead,
  stats:[[all.sizeLabel,all.size+'만평'],...all.facts.slice(1).map(([k,v])=>[k,v])],fine:notices.model})}]},
 ...order.map(id=>{const p=program[id];return {title:places[id].title,shots:[
  {area:id,view:'overview',rate:.045,sec:7.5,say:id+'-1',card:()=>({eyebrow:p.no+'  '+places[id].en,name:places[id].title+' '+p.kind,lead:p.lead,
   stats:[['부지 면적 (약)',p.size+'만평'],...p.facts.slice(0,2).map(([k,v])=>[k,v])]})},
  {area:id,view:'low',rate:-.03,sec:8,say:id+'-2',card:()=>({eyebrow:p.no+'  핵심 가치',name:places[id].title+' '+p.kind,points:p.values})}
 ]}}),
 {title:'혜택 · 문의',shots:[{area:'all',view:'overview',rate:.022,sec:12,light:1,say:'outro',card:()=>({
  eyebrow:'B-CITY',name:all.zone.title,stats:all.zone.items,fine:notices.support,end:true})}]}
]
let app,on=false,playing=false,arrived=false,index=0,shot=0,elapsed=0,looping=false,shown=[],before=0

function paint(c){
 const parts=[el('small',null,c.eyebrow),el('h2',null,c.name)]
 if(c.lead)parts.push(el('p','lead',c.lead))
 if(c.stats){const dl=el('dl');for(const [k,v] of c.stats){const d=el('div');d.append(el('dt',null,k),el('dd',null,v));dl.append(d)}parts.push(dl)}
 if(c.points){const ul=el('ul');for(const [t,d] of c.points){const li=el('li');li.append(el('b',null,t),el('span',null,d));ul.append(li)}parts.push(ul)}
 if(c.fine)parts.push(el('p','fine','※ '+c.fine))
 if(c.end){
  const box=el('div','acts'),a=el('a',null,'입주 · 투자 문의하기'),b=el('button',null,'자유롭게 둘러보기')
  a.href=links.contact;a.target='_blank';a.rel='noopener';a.append(el('span','sr',' (새 창)'))
  b.type='button';b.onclick=()=>close();box.append(a,b);parts.push(box)
 }
 const card=$('guideCard');card.replaceChildren(...parts)
 // 새 설명이 뜰 때마다 등장 효과를 처음부터 다시 한다.
 card.classList.remove('in');void card.offsetWidth;card.classList.add('in')
}
function controls(){
 const last=ended()
 $('guidePlay').innerHTML=icon(playing?'pause':'play')
 $('guidePlay').setAttribute('aria-label',playing?'일시 정지':last?'처음부터 다시 보기':'이어 보기')
 $('guidePrev').disabled=index===0
 $('guideNext').disabled=index===stops.length-1
 $('guideNow').textContent=(index+1)+' / '+stops.length
 shown.forEach((b,i)=>{if(i===index)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')})
}
function sound(){
 const b=$('guideSound'),yes=voice.enabled(),label=!voice.available()?'안내 음성을 불러오지 못했습니다':yes?'음성 끄기':'음성 켜기'
 b.innerHTML=icon(yes?'sound':'mute');b.title=label;b.setAttribute('aria-label',label);b.disabled=!voice.available()
}
const ended=()=>index===stops.length-1&&arrived&&elapsed>=stops[index].shots[0].sec&&!voice.talking()
function show(i,j=0){
 index=i;shot=j;elapsed=0;arrived=false
 const s=stops[i].shots[j]
 paint(s.card());controls();bars()
 app.light(s.light??before)
 if(playing)voice.say(s.say)
 app.fly(s,()=>{arrived=true})
}
function bars(){
 shown.forEach((b,i)=>{
  let f=i<index?1:0
  if(i===index){const list=stops[i].shots,sum=list.reduce((a,s)=>a+s.sec,0);f=(list.slice(0,shot).reduce((a,s)=>a+s.sec,0)+Math.min(elapsed,list[shot].sec))/sum}
  b.style.setProperty('--f',f)
 })
}
function jump(i){if(i<0||i>=stops.length)return;playing=true;show(i)}
function toggle(){
 if(playing)return pause()
 if(ended())return jump(0)
 playing=true;controls();voice.resume()
 // 멈춘 동안 시점을 돌렸으면 원래 구도로 돌아간 뒤 이어 간다.
 if(app.moved()){arrived=false;app.fly(stops[index].shots[shot],()=>{arrived=true})}
}
export function pause(){if(on&&playing){playing=false;voice.pause();controls()}}
export const active=()=>on
// 설명 글이 왼쪽에 있으므로 넓은 화면에서는 3D 중심을 오른쪽으로 옮긴다(px).
export const inset=()=>on&&innerWidth>=1000&&innerHeight>550?-innerWidth*.1:0
export const running=()=>on&&playing
export function open(loop=false){
 if(on)return
 on=true;playing=true;looping=loop;before=app.lighting()
 $('guide').hidden=false;document.body.classList.add('guide');app.enter()
 show(0);sound();$('guidePlay').focus({preventScroll:true})
}
export function close(){
 if(!on)return
 on=playing=false;voice.hush();$('guide').hidden=true;document.body.classList.remove('guide')
 app.light(before);app.leave(stops[index].shots[shot].area)
 $('guideOpen').focus({preventScroll:true})
}
// app.js의 화면 반복에서 부른다. 탭이 가려지면 반복이 멈추므로 투어도 함께 멈춘다.
export function tick(dt){
 if(!on||!playing||!arrived)return
 elapsed+=dt;bars()
 // 음성이 더 길면 다 읽을 때까지 기다린 뒤 넘어간다.
 if(elapsed<stops[index].shots[shot].sec||voice.talking())return
 if(shot+1<stops[index].shots.length)return show(index,shot+1)
 if(index+1<stops.length)return show(index+1)
 if(looping)return show(0)
 playing=false;controls()
}
export function setup(options){
 app=options
 shown=stops.map((s,i)=>{const b=el('button');b.type='button';b.title=s.title;b.setAttribute('aria-label',(i+1)+'. '+s.title);b.append(el('i'));b.onclick=()=>jump(i);return b})
 $('guideSteps').replaceChildren(...shown)
 $('guidePrev').onclick=()=>jump(index-1);$('guideNext').onclick=()=>jump(index+1)
 $('guideSound').onclick=()=>voice.toggle(playing);voice.onchange(sound)
 // 화면을 보지 않을 때는 음성도 함께 멈춘다.
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
 $('guidePlay').onclick=toggle;$('guideClose').onclick=close;$('guideOpen').onclick=()=>open()
 addEventListener('keydown',e=>{
  if(!on)return
  if(e.key==='Escape')close()
  else if(e.key==='ArrowRight')jump(index+1)
  else if(e.key==='ArrowLeft')jump(index-1)
  else if(e.key===' '&&!e.target.closest('button,a')){e.preventDefault();toggle()}
 })
}
