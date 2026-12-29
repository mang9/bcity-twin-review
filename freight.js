// Metres in the yard frame. U follows the facade and V points out of the
// building. All dimensions use the rear axle, not the centre of the box.
export const runs=[
 {plot:75,slots:[8,10],offset:2.1,paint:0x3b5153},
 {plot:75,round:true,slots:[8,10],offset:2.1,paint:0xf3efe6},
 {plot:77,slots:[7,13],offset:8,paint:0x536a86}
]
const radius=9.2,arc=radius*Math.PI*.5,lead=1.6
const ramp=2.35,drive=3.52,back=1.94
const straight=27.15-radius-3.22
const reverseLength=straight+arc+lead
// Symmetric acceleration and braking, with zero speed at each gear change.
function motion(t,length,speed){
 const end=length/speed+ramp
 if(t<ramp)return [speed*t*t/(2*ramp),speed*t/ramp]
 if(t>end-ramp)return [length-speed*(end-t)**2/(2*ramp),speed*(end-t)/ramp]
 return [speed*(t-ramp*.5),speed]
}
// 도로에서 정문으로 들어와 마당을 지나 서쪽 문으로 나가는 배송차. 뒷바퀴 축이 지나는 자리(u, v)
const gates=[[-20,53],[-20,64],[-19,74],[-13.5,81],[-4,81.3],[8,78.4],[22,75.4],[36,72.7],[46,69.5],[53,64.5],[55.8,58.2],[52,52.8],[43,51.6],[34,51.6],[24,51.6],[12,50],[0,45.5],[-11,43.4],[-18.2,46]]
const lap=[]
{const P=k=>gates[(k+gates.length)%gates.length];let s=0,last
 for(let i=0;i<gates.length;i++)for(let j=0;j<24;j++){const t=j/24,[a,b,c,d]=[P(i-1),P(i),P(i+1),P(i+2)],q=[0,1].map(k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t**3));if(last)s+=Math.hypot(q[0]-last[0],q[1]-last[1]);lap.push([s,...q]);last=q}
 lap.push([s+Math.hypot(lap[0][1]-last[0],lap[0][2]-last[1]),lap[0][1],lap[0][2]])}
const around=lap.at(-1)[0],mid=lap.reduce((a,q)=>Math.abs(q[1]-30)+Math.abs(q[2]-51.6)<Math.abs(a[1]-30)+Math.abs(a[2]-51.6)?q:a)[0]
function onLap(s){s=((s%around)+around)%around;let a=0,b=lap.length-1;while(b-a>1){const m=a+b>>1;lap[m][0]<=s?a=m:b=m}const t=(s-lap[a][0])/Math.max(1e-6,lap[b][0]-lap[a][0]);return [lap[a][1]+(lap[b][1]-lap[a][1])*t,lap[a][2]+(lap[b][2]-lap[a][2])*t]}
function roundPose(b,run,time){
 const leg=(reverseLength+7.25*(run.slots[1]-run.slots[0]))/drive+ramp+1.38+reverseLength/back+ramp+4.6,T=2*leg,speed=4.6
 // 첫 화물차가 문에 붙어 있는 동안 그 앞을 지나간다. 나머지 시간은 마당 서쪽에서 기다린다
 const wait=lap.reduce((a,q)=>Math.abs(q[1]-0)+Math.abs(q[2]-45.5)<Math.abs(a[1]-0)+Math.abs(a[2]-45.5)?q:a)[0],travel=around/speed+ramp
 const start=(wait-mid)/speed+ramp*.5,from=leg-4+start-travel   // 이 순간 기다리던 자리에서 떠난다
 const u=(((time+run.offset-from)%T)+T)%T,[d]=u<travel?motion(u,around,speed):[around],s=wait+d
 const [x,y]=onLap(s),[p,q]=onLap(s+.6),[m,n]=onLap(s-.6),yaw=Math.atan2(p-m,q-n),k=(e=>{const [a,c]=onLap(e+1.6),[f,g]=onLap(e+.4),[h,i]=onLap(e-.4),[j,l]=onLap(e-1.6);let r=Math.atan2(a-f,c-g)-Math.atan2(h-j,i-l);return Math.atan2(Math.sin(r),Math.cos(r))/2})(s)
 const rad=b.a*Math.PI/180,c=Math.cos(rad),S=Math.sin(rad)
 return {x:b.x+c*x-S*y,z:b.z+S*x+c*y,yaw:yaw-rad,u:x,v:y,turn:Math.max(-1,Math.min(1,k*9.2)),metres:Math.floor((time+run.offset-from)/T)*around+d,speed:u<travel?speed:0,reverse:false,period:T}
}
export function servicePose(b,run,time){
 if(run.round)return roundPose(b,run,time)
 const span=7.25*(run.slots[1]-run.slots[0])
 const ahead=reverseLength+span,a=ahead/drive+ramp,r=reverseLength/back+ramp
 const shift=1.38,wait=4.6,leg=a+shift+r+wait
 const t=(time+run.offset)%(leg*2),dir=t>=leg?-1:1
 const phase=t%leg,reverse=phase>=a+shift
 let q=0,speed=0
 if(phase<a)[q,speed]=motion(phase,ahead,drive)
 else if(!reverse)q=ahead
 else if(phase<a+shift+r){
  const [d,v]=motion(phase-a-shift,reverseLength,back)
  q=reverseLength-d;speed=-v
 }
 const slot=run.slots[Number(reverse)^(dir<0?1:0)]
 const u0=-b.w*.25+slot*7.25
 const bend=Math.max(0,Math.min(Math.PI/2,(q-straight)/radius))
 const yaw=dir*bend
 const u=u0+dir*(radius*(1-Math.cos(bend))+Math.max(0,q-straight-arc))
 const v=b.l*.5+3.22+Math.min(q,straight)+radius*Math.sin(bend)
 const turn=dir*Math.max(0,Math.min(1,(q-straight+.75)/1.5,(straight+arc-q+.75)/1.5))
 const metres=Math.floor((time+run.offset)/(leg*2))*2*span+(dir<0?span:0)+q+(reverse?span:0)
 const rad=b.a*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad)
 return {x:b.x+c*u-s*v,z:b.z+s*u+c*v,yaw:yaw-rad,u,v,turn,metres,speed,reverse:reverse&&phase<a+shift+r,period:2*leg}
}

export function followFreight(b,time,aspect){
 const pose=servicePose(b,runs[0],time)
 const x=pose.x+2.46*Math.sin(pose.yaw),z=pose.z+2.46*Math.cos(pose.yaw)
 const a=b.a*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
 const scale=Math.max(1,Math.min(1.68,.68/aspect))
 // Stop at the edge of the apron. At the cross lane climb above the
 // foreground trees rather than looking through their crowns.
 const k=Math.max(0,Math.min(1,(pose.v-33)/18.5)),rise=k*k*(3-2*k)
 const side=(-10.5+3.75*rise)*scale
 const reach=11.9*scale,limit=56.2-(pose.v+2.46*Math.cos(pose.yaw+a))
 const depth=.5*(limit+reach-Math.hypot(limit-reach,2.6))
 const y=(6.4+8.6*rise)*scale
 return [[x+c*side-s*depth,y,z+s*side+c*depth],[x,1.94,z]]
}
