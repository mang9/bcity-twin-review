// Community building coordinates in metres, u along the front, v outwards.
// The return arcs keep both companions on the central 5.6 m pavement.
const a=37*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
export const world=(u,y,v)=>[714.884+c*u-s*v,y,720.904+s*u+c*v]
export const communityAngle=a
export function outing(time,inside=0){
 const R=1.29,L=13.65,b=17.35,r=R-inside
 const bend=R*Math.PI,len=L+bend,total=2*len
 const metres=time*.81+1.05
 const d=(metres%total+total)%total
 const back=d>=len,f=back?d-len:d,theta=Math.max(0,(f-L)/R)
 const heading=theta+(back?Math.PI:0),turn=f>L
 const u=-r*Math.cos(heading)
 const v=b+(back?L-Math.min(L,f):Math.min(f,L))+r*Math.sin(heading)
 const angle=Math.floor(metres/total)*2*Math.PI+heading
 const gaze=.15+.5*Math.pow(.5+.5*Math.cos(time*.83+.25),2)
 return {u,v,angle,heading,turn,gaze,distance:metres-inside*angle,speed:.81*(turn?r/R:1)}
}
export function communityView(time,aspect){
 const {u,v}=outing(time)
 // Stay well inside the edge lights even at the apex of the return arc.
 // A mature tree stands at u=2.73, v=34.50. Ease away before the turn.
 const edge=Math.max(0,Math.min(1,(v-23)/6))
 const side=(aspect<.85?1.28:2.53-.43*(u+1.29))*(1-.65*edge*edge*(3-2*edge))
 const offset=aspect<.85?5.1:4.97
 return [world(.18*u+side,1.54,v+offset),world(u*.62,1.025,v+.04)]
}
