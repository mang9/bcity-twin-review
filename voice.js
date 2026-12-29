// 녹음해 둔 안내 음성(assets/voice)을 재생한다. 녹음은 voice/record.py로 만든다.
import {takes} from './narration.js?v=5'
const base='assets/voice/',script=new Map(takes)
// 재생 장치 하나를 계속 쓴다. 휴대폰은 처음 누를 때 허락받은 장치에서만 소리가 난다.
const player=new Audio();player.preload='auto'
// 말 속도(1초에 읽는 글자 수). 더 빠르게 하려면 PACE를 올린다. 장면마다 다른 속도도 여기에 맞춰 고르게 한다.
const PACE=6,pace=k=>Math.min(1.18,Math.max(1,PACE/(list[k].text.replace(/\s/g,'').length/list[k].sec)))
const LEAD=450,TAIL=600 // 장면이 바뀐 뒤 말을 시작하기까지, 말이 끝난 뒤 넘어가기까지의 쉼(ms)
let list={},state='idle',key=null,timer=0,blocked=false,on=true,note=()=>{}
try{on=localStorage.getItem('guideVoice')!=='off'}catch{}
const ready=fetch(base+'manifest.json',{cache:'no-cache'}).then(r=>r.ok?r.json():{}).catch(()=>({})).then(m=>{
 // 대본만 고치고 다시 녹음하지 않은 장면은 틀린 내용을 말하지 않도록 건너뛴다.
 for(const [k,t] of script){if(m[k]?.text===t)list[k]=m[k];else console.warn('안내 음성을 다시 녹음해야 합니다: '+k)}
 note()
})
const url=k=>base+k+'.mp4?v='+list[k].v
// 빨라져도 목소리 높이는 그대로 둔다.
const load=k=>{player.preservesPitch=true;player.src=url(k);player.defaultPlaybackRate=player.playbackRate=pace(k)}
const after=(ms,f)=>{clearTimeout(timer);timer=setTimeout(f,ms)}
export const available=()=>Object.keys(list).length>0
export const enabled=()=>on&&!blocked&&available()
export const onchange=f=>{note=f}
export const talking=()=>state==='talking'
function start(){
 player.play().catch(e=>{
  if(e.name==='AbortError')return
  // 화면을 누르기 전에는 브라우저가 소리를 막는다. 소리 버튼을 누르면 이어서 켜진다.
  blocked=e.name==='NotAllowedError';state=blocked?'paused':'done';note()
 })
}
export async function say(k){
 hush();key=k;const mine=k;await ready
 if(key!==mine||state!=='idle')return
 if(!enabled()||!list[k]){state=list[k]?'paused':'done';if(list[k])load(k);return}
 load(k);state='talking';after(LEAD,start)
 // 다음 장면 음성을 미리 받아 둔다.
 const names=[...script.keys()],n=names[names.indexOf(k)+1];if(list[n])fetch(url(n)).catch(()=>{})
}
player.onended=()=>after(TAIL,()=>{state='done'})
player.onerror=()=>{if(player.getAttribute('src'))state='done'}
// 읽던 곳에서 멈추고, 그 자리에서 이어 간다.
export function pause(){clearTimeout(timer);if(state==='talking'){state=player.ended?'done':'paused';player.pause()}}
export function resume(){if(enabled()&&state==='paused'){state='talking';start()}}
export function hush(){clearTimeout(timer);player.pause();state='idle';key=null}
export function toggle(playing){
 if(enabled()){on=false;pause()}
 else{on=true;blocked=false;if(playing)resume()}
 try{localStorage.setItem('guideVoice',on?'on':'off')}catch{}
 note()
}
