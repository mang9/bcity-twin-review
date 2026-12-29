// 사업 정보 패널. 수치는 program.js, 권역 이름은 places.js가 갖는다.
import {program,notices,links,order} from './program.js?v=1'
import {places} from './places.js?v=238'
const $=id=>document.getElementById(id)
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n}
const wide=()=>innerWidth>=1160&&innerHeight>550
let current='all',auto=true,select=()=>{},notes=()=>{}

function link(cls,text,href){const a=el('a',cls,text);a.href=href;a.target='_blank';a.rel='noopener';a.append(el('span','sr',' (새 창)'));return a}

export function render(area){
 current=area
 const p=program[area],box=$('dossierBody'),all=area==='all'
 $('dossierOpen').textContent=all?'사업 개요':'사업 정보'
 const head=el('header')
 head.append(el('small',null,all?'PROJECT':places[area].en),el('h2',null,all?'B-CITY 사업 개요':p.no+' '+places[area].title+' '+p.kind),el('p','lead',p.lead))
 const size=el('div','size');size.append(el('span',null,all?p.sizeLabel:'부지 면적 (약)'))
 const n=el('strong',null,p.size);n.append(el('em',null,'만평'));size.append(n)
 if(p.exact)size.append(el('i',null,p.exact))
 const facts=el('dl','facts')
 for(const [k,v,s] of p.facts){const d=el('div');d.append(el('dt',null,k));const dd=el('dd',null,v);if(s)dd.append(el('i',null,s));d.append(dd);facts.append(d)}
 const parts=[head,size,facts]
 if(all){
  const list=el('div','districts'),max=Math.max(...order.map(k=>+program[k].size))
  list.append(el('h3',null,'권역별 부지 면적'))
  for(const k of order){
   const b=el('button');b.type='button';b.style.setProperty('--w',+program[k].size/max*100+'%')
   b.append(el('span',null,places[k].title),el('b',null,program[k].size+'만평'));b.onclick=()=>select(k);list.append(b)
  }
  parts.push(list)
 }
 if(p.values){
  const ul=el('ul','values');for(const [t,d] of p.values){const li=el('li');li.append(el('b',null,t),el('span',null,d));ul.append(li)}
  parts.push(el('h3',null,'핵심 가치'),ul)
 }
 if(p.zone){
  const z=el('section','support');z.append(el('h3',null,p.zone.title))
  const dl=el('dl');for(const [t,d] of p.zone.items){const r=el('div');r.append(el('dt',null,t),el('dd',null,d));dl.append(r)}
  z.append(dl,el('p','fine',notices.support),link('more','혜택 자세히 보기',links.invest));parts.push(z)
 }
 if(p.table){
  const d=el('details'),t=el('table'),[h,...rows]=p.table;d.append(el('summary',null,'구역별 면적'))
  const tr=el('tr');h.forEach(x=>{const c=el('th',null,x);c.scope='col';tr.append(c)});const th=el('thead');th.append(tr)
  const tb=el('tbody');for(const r of rows){const q=el('tr');r.forEach((x,i)=>{const c=el(i?'td':'th',null,x);if(!i)c.scope='row';q.append(c)});tb.append(q)}
  t.append(th,tb);d.append(t);parts.push(d)
 }
 if(p.extra)parts.push(el('p','fine','※ '+p.extra))
 parts.push(el('p','fine','※ '+notices.area),el('p','fine','※ '+notices.model))
 const more=el('div','sources');more.append(link('more','홈페이지 구역 소개 (승인용 계획 기준)',links.districts))
 const b=el('button','more','모델과 참고 자료');b.type='button';b.onclick=()=>{close(false);notes()};more.append(b);parts.push(more)
 box.replaceChildren(...parts);box.scrollTop=0
}
export function open(){auto=true;$('dossier').hidden=false;document.body.classList.add('dossier');$('dossierOpen').setAttribute('aria-expanded','true')}
// 직접 닫은 뒤에는 권역을 옮겨도 다시 튀어나오지 않는다.
export function close(byUser=false){if(byUser)auto=false;$('dossier').hidden=true;document.body.classList.remove('dossier');$('dossierOpen').setAttribute('aria-expanded','false')}
export function visit(area){render(area);if(area!=='all'&&auto&&wide())open()}
// 넓은 화면에서 패널이 차지하는 폭의 절반(px). app.js가 3D 화면 중심을 옮길 때 쓴다.
export const inset=()=>shown()&&wide()&&document.body.dataset.mode==='three'?$('dossier').offsetWidth/2:0
export const shown=()=>!$('dossier').hidden
// 보행 이동 버튼은 권역 제목 바로 위에 둔다. 제목 높이와 위치가 화면 폭, 패널에 따라 달라진다.
function padAbove(){
 const pad=$('walkpad'),h=$('heading').getBoundingClientRect()
 if(!pad.hidden)pad.style.bottom=h.height&&innerHeight>550?Math.round(innerHeight-h.top+14)+'px':''
}
export function setup(options){
 new MutationObserver(padAbove).observe($('walkpad'),{attributes:true,attributeFilter:['hidden']})
 new MutationObserver(padAbove).observe($('heading'),{attributes:true,attributeFilter:['hidden']})
 new MutationObserver(padAbove).observe(document.body,{attributes:true,attributeFilter:['class','data-mode']})
 addEventListener('resize',padAbove)
 select=options.select;notes=options.notes
 $('dossierContact').href=links.contact
 $('dossierOpen').onclick=()=>{if(shown())return close(true);options.opening();open();$('dossierClose').focus({preventScroll:true})}
 $('dossierClose').onclick=()=>{close(true);$('dossierOpen').focus({preventScroll:true})}
 render(current)
}
