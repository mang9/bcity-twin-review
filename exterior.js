// Camera clearances are in the site's metre coordinate system. Each occupied
// volume has local axes aligned with the building, plus room for the near plane.
import {Vector3 as V,MathUtils as M} from './vendor/three.module.min.js'
const clearance=1.32,eps=.001
export function exterior(city){
 const boxes=[]
 function volume(b,u,v,w,l,h,base=-25){
  const a=b.a*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
  const x=b.x+c*u-s*v,z=b.z+s*u+c*v
  boxes.push({x,z,c,s,w:w*.5+clearance,l:l*.5+clearance,top:h+clearance,base:base-clearance,id:b.kind,
   dx:Math.abs(c)*(w*.5+clearance)+Math.abs(s)*(l*.5+clearance),
   dz:Math.abs(s)*(w*.5+clearance)+Math.abs(c)*(l*.5+clearance)})
 }
 for(const b of city.buildings){
  const {w,l,h,kind}=b
  if(kind==='stadium')continue
  // Only extend the lower floors at projecting entrance canopies, door
  // frames and signs. Keep the upper windows and the open courtyard usable.
  const front=l/2
  if(kind==='campus'||['club','library','community'].includes(kind)){
   const z=kind==='campus'?-l*.08:front
   volume(b,0,z+1.75,17.6,3.6,6.85+(kind==='club'?4.1:0),kind==='campus'?3.4:-25)
  }else if(kind==='depot'){
   volume(b,-w*.373,front+2.15,11.8,4.1,4.35)
   volume(b,w*.11,front+1.55,w*.76,3.2,6.6,4.5)
  }else if(kind==='apartment')volume(b,0,front+2.14,9.3,4.12,4.45)
  else if(kind==='spire')volume(b,0,front+1.56,17.8,3.3,7.9)
  else if(['hotel','production','research','office'].includes(kind)){
   volume(b,0,front+1.8,12.9,3.7,4.55)
   if(kind==='hotel')volume(b,0,0,w+4,l+6,6.1,5.2)
  }
  if(kind==='campus'){
   for(const sign of [-1,1])volume(b,sign*w*.334,0,w*.332+1,l+1,h+1.6)
   volume(b,0,-l*.29,w*.342+1,l*.42+1,h*.66+1.6)
   continue
  }
  if(kind==='forum'){
   if(b.part==='west'){volume(b,-8,0,90,72,h+.2);volume(b,45,-28,16,16,h+.2)}
   else if(b.part==='east'){volume(b,8,0,62,72,h+.2);volume(b,-31,-28,16,16,h+.2)}
   else volume(b,0,0,w+(b.part==='terrace'?6:2),l+(b.part==='terrace'?6:2),h+4)
   continue
  }
  if(kind==='convention'){
   // The civic model is set back from the edges of its entrance plaza.
   volume(b,0,-.5,54,73,23.5)
   volume(b,0,1.6,33,33,38.4)
   volume(b,0,40,54,12,24,17)
   continue
  }
  if(kind==='lab'){volume(b,0,3.6,94,18,h+.5);continue}
  if(kind==='club'){volume(b,0,0,w+2,l+2,h+8);continue}
  if(kind==='spire'){
   volume(b,0,0,w+1,l+1,9)
   volume(b,0,0,w*1.13,l*1.13,h+3.3,8)
   continue
  }
  const apartment=kind==='apartment',depot=kind==='depot'
  volume(b,0,depot?.44:0,w+1.2,l+(apartment?2.1:depot?2.38:1.32),h+(kind==='innovation'?.6:apartment?4.34:2.96))
 }
 // Measured AI building and ancillary equipment bounds. The lower
 // entrance volume lets the camera fly above the lobby and below the tower.
 const ai={x:0,z:0,a:0,kind:'ai'}
 for(const dims of [[-11.8,-13.3,96,48.1,33.9],[-11.8,19.4,95,22,16.8],[-5,31,53,8,12.6],
  [101,-18,86.5,109.5,38.8],[-105,-9,60,52,12.5],[101,76,73,52,12.5],[0,82,44,26,13]])volume(ai,...dims)
 const ceiling=Math.max(...boxes.map(o=>o.top))
 function contains(p){
  if(p.y>ceiling)return
  for(const o of boxes){
   const x=p.x-o.x,z=p.z-o.z
   if(p.y<o.top&&p.y>o.base&&Math.abs(x)<o.dx&&Math.abs(z)<o.dz&&
      Math.abs(o.c*x+o.s*z)<o.w&&Math.abs(o.c*z-o.s*x)<o.l)return o
  }
 }
 function outside(p){
  if(!contains(p))return p
  // If multiple volumes overlap, choose the nearest exit that clears all
  // of them. This handles preset views and the first frame after a reload.
  let best=null,cost=Infinity
  for(const o of boxes){
   const x=p.x-o.x,z=p.z-o.z,u=x*o.c+z*o.s,v=z*o.c-x*o.s
   if(Math.abs(u)>=o.w||Math.abs(v)>=o.l||p.y>=o.top||p.y<=o.base)continue
   function consider(du,dv,dy){
    const d=du*du+dv*dv+dy*dy
    if(d>=cost)return
    const q=new V(p.x+du*o.c-dv*o.s,p.y+dy,p.z+du*o.s+dv*o.c)
    if(!contains(q)){best=q;cost=d}
   }
   for(const sign of [-1,1]){
    consider(sign*(o.w+eps)-u,0,0)
    consider(0,sign*(o.l+eps)-v,0)
   }
   consider(0,0,o.top+eps-p.y)
  }
  if(best)return p.copy(best)
  p.y=ceiling+eps;return p
 }
 // Swept segment, not a point test: a fast wheel, pinch or pan must not
 // cross a thin building even if both endpoints are in open space.
 function intersect(o,p,q,flat=false){
  const x=p.x-o.x,z=p.z-o.z,dx=q.x-p.x,dz=q.z-p.z
  if(Math.abs(x)>o.dx+Math.abs(dx)||Math.abs(z)>o.dz+Math.abs(dz)||
   (!flat&&(Math.min(p.y,q.y)>o.top||Math.max(p.y,q.y)<o.base)))return
  let entry=0,exit=1,axis=-1,dir=0
  function span(pos,d,min,max,i){
   if(Math.abs(d)<1e-9)return pos>=min&&pos<=max
   const a=(min-pos)/d,b=(max-pos)/d
   if(Math.min(a,b)>=entry){entry=Math.min(a,b);axis=i;dir=d>0?-1:1}
   exit=Math.min(exit,Math.max(a,b))
   return entry<=exit
  }
  if(span(x*o.c+z*o.s,dx*o.c+dz*o.s,-o.w,o.w,0)&&
     span(z*o.c-x*o.s,dz*o.c-dx*o.s,-o.l,o.l,1)&&
     (flat||span(p.y,q.y-p.y,o.base,o.top,2)))return {entry,exit,axis,dir}
 }
 function slide(start,desired,allowSlide=true){
  if(!start||contains(start))return outside(desired)
  if(Math.min(start.y,desired.y)>ceiling)return desired
  const p=start.clone()
  for(let step=0;step<4;step++){
   let hit,object
   for(const o of boxes){
    const t=intersect(o,p,desired)
    if(t&&t.axis>=0&&(!hit||t.entry<hit.entry)){hit=t;object=o}
   }
   if(!hit)return outside(desired)
   const {c,s}=object
   const face=hit.axis===0?new V(c,0,s):hit.axis===1?new V(-s,0,c):new V(0,1,0)
   face.multiplyScalar(hit.dir)
   p.lerp(desired,hit.entry).addScaledVector(face,eps)
   if(!allowSlide)return desired.copy(p)
   const d=desired.clone().sub(p)
   desired.addScaledVector(face,-Math.min(0,d.dot(face)))
   if(p.distanceToSquared(desired)<1e-11)break
  }
  return desired.copy(p)
 }
 // Plan an elevated crossing before a camera flight. If the normal arc
 // clips a facade, lift above the roof before traversing its footprint.
 function route(p,q){
  const arc=Math.min(325,p.distanceTo(q)*.27)
  let roof=0,highest=0
  for(const o of boxes){
   if(Math.min(p.y,q.y)>o.top+1)continue
   const t=intersect(o,p,q,true)
   if(!t)continue
   highest=Math.max(highest,o.top+2.8)
   const y=u=>M.lerp(p.y,q.y,u)+arc*Math.sin(Math.PI*u)
   if(Math.min(y(t.entry),y(t.exit))<=o.top+.5)roof=Math.max(roof,o.top+2.8)
  }
  return {arc,roof:roof?highest:0}
 }
 function fly(dest,p,q,t,path){
  const {arc,roof}=path
  if(!roof){dest.lerpVectors(p,q,t);dest.y+=arc*Math.sin(Math.PI*t);return}
  const f=M.smootherstep(t,.19,.81)
  dest.lerpVectors(p,q,f)
  dest.y+=Math.max(0,roof-dest.y)*M.smootherstep(t,0,.19)*(1-M.smootherstep(t,.81,1))+Math.min(arc,27)*Math.sin(Math.PI*t)
 }
 function orbit(p){
  if(p.y>=ceiling+10)return
  const y=p.y
  for(const o of boxes){
   const x=p.x-o.x,z=p.z-o.z
   if(y>o.top+6||Math.abs(x)>o.dx+44||Math.abs(z)>o.dz+44)continue
   const d=Math.max(0,Math.abs(x*o.c+z*o.s)-o.w,Math.abs(z*o.c-x*o.s)-o.l)
   if(d<44)p.y=Math.max(p.y,M.lerp(o.top+6,y,M.smootherstep(d,0,44)))
  }
 }
 function near(p,aspect,fov,distance){
  let r=M.clamp(distance*.072,.35,128)
  // Bound the entire near-plane rectangle, including ultrawide viewports.
  const spread=Math.sqrt(1+(1+aspect*aspect)*Math.tan(fov*Math.PI/360)**2)
  for(const o of boxes){
   const x=p.x-o.x,z=p.z-o.z
   if(p.y-o.top>r*spread||Math.abs(x)>o.dx+r*spread||Math.abs(z)>o.dz+r*spread)continue
   const d=Math.max(0,Math.abs(x*o.c+z*o.s)-o.w,Math.abs(z*o.c-x*o.s)-o.l,p.y-o.top,o.base-p.y)
   r=Math.min(r,(d+.79)/spread)
  }
  return Math.max(.06,r)
 }
 return {boxes,contains,outside,slide,route,fly,orbit,near}
}
