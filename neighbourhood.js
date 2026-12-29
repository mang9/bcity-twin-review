import * as T from './vendor/three.module.min.js'
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js'

// 사업지 밖 들판과 마을. 드론 영상에서 읽은 밭, 농가, 비닐하우스, 창고, 농로를 지형 위에 입체로 올린다.
// 자료: assets/districts/village.json (tools/terrain/village.py)
export function neighbourhood({scene,data,valley,height,noise,load,night,low}){
 const C=T.Color,all=[]
 // 700 m 칸으로 나눠 화면에 들어오는 칸만 그린다
 const cells=(list,at)=>{const m=new Map();for(const q of list){const [x,z]=at(q),k=Math.floor(x/700)+','+Math.floor(z/700);m.has(k)?m.get(k).push(q):m.set(k,[q])}return [...m.values()]}
 const add=(g,m,cast=true)=>{const o=new T.Mesh(g,m);o.castShadow=cast;o.receiveShadow=true;o.layers.enable(3);scene.add(o);all.push(o);return o}
 const shot=load('surfaces/concrete_wall_005_diff.jpg')

 // 1. 밭과 길: 지형을 따라 휘는 한 장의 면. 이랑, 모, 흙 질감은 셰이더가 미터 단위로 그린다.
 const p=[],uv=[],kind=[],size=[],idx=[]
 const patch=(at,w,l,k,tone,step)=>{
  const nx=Math.max(1,Math.ceil(w/step)),nl=Math.max(1,Math.ceil(l/step)),base=p.length/3
  for(let j=0;j<=nl;j++)for(let i=0;i<=nx;i++){
   const u=(i/nx-.5)*w,v=(j/nl-.5)*l,[x,z]=at(u,v)
   p.push(x,height(x,z)+(k===5?.30:.16),z);uv.push(u,v);kind.push(k,tone);size.push(w,l)
   if(i&&j){const q=base+j*(nx+1)+i;idx.push(q-nx-2,q-1,q,q-nx-2,q,q-nx-1)}
  }
 }
 for(const [x,z,a,w,l,k,tone] of data.fields){
  const c=Math.cos(a),s=Math.sin(a);patch((u,v)=>[x+u*c-v*s,z+u*s+v*c],w,l,k,tone,9)
 }
 // 물을 건너는 곳은 다리로 올린다. 다리 앞뒤는 완만한 비탈로 이어진다
 const brooks=Object.values(valley).flat(),sides=[],tops=[],starts=data.roads.map(r=>r[0])
 for(const [k,nodes] of data.roads.entries()){
  const thin=(data.narrow||[]).includes(k)?.55:1,road=[nodes[0]]
  for(let i=1;i<nodes.length;i++){const b=nodes[i-1],c=nodes[i],a=nodes[i-2]||[2*b[0]-c[0],2*b[1]-c[1]],e=nodes[i+1]||[2*c[0]-b[0],2*c[1]-b[1]]
   for(let j=1;j<=4;j++){const t=j/4;road.push([0,1].map(q=>.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-e[q])*t*t+(3*b[q]-a[q]-3*c[q]+e[q])*t**3)))}}
  const at=[0];for(let i=1;i<road.length;i++)at.push(at[i-1]+Math.hypot(road[i][0]-road[i-1][0],road[i][1]-road[i-1][1]))
  const over=road.map(([x,z])=>{let y=-1e9;for(const q of brooks)if(Math.abs(q[0]-x)<90&&Math.hypot(q[0]-x,q[1]-z)<q[2]/2+5)y=Math.max(y,q[3]+1.5);return y})
  // 앞서 놓은 길에서 갈라지면 그 길의 높이에서 시작한다
  for(const [x,y,z] of tops)if(Math.hypot(x-road[0][0],z-road[0][1])<6)over[0]=Math.max(over[0],y-.03)
  const deck=road.map((_,i)=>{let y=-1e9;for(let j=Math.max(0,i-45);j<Math.min(road.length,i+46);j++)if(over[j]>-1e8)y=Math.max(y,over[j]-.055*Math.abs(at[i]-at[j]));return y})
  const base=p.length/3;let last=null
  road.forEach(([x,z],i)=>{
   const [a,b]=road[Math.max(0,i-1)],[e,f]=road[Math.min(road.length-1,i+1)],n=Math.hypot(e-a,f-b)||1,run=at[i],now=[]
   for(const q of [-1,1]){const r=4.5*(thin+(1-thin)*T.MathUtils.smoothstep(run,0,160)),X=x-(f-b)/n*q*r,Z=z+(e-a)/n*q*r,g=height(X,Z),y=Math.max(g+.14+.2*Math.min(1,run/40),deck[i]);p.push(X,y,Z);uv.push(q*4.5,run);kind.push(5,.5);size.push(9,9999);now.push([X,y,Z,g,y-g>.7])}
   if(i){const m=base+2*i;idx.push(m-2,m-1,m,m,m-1,m+1)}
   tops.push([x,(now[0][1]+now[1][1])/2,z])
   if(last&&!starts.some((s,o)=>o!==k&&Math.hypot(s[0]-x,s[1]-z)<11))for(const q of [0,1])if(now[q][4]||last[q][4])sides.push([last[q],now[q],q?1:-1])
   last=now
  })
 }
 if(sides.length){
  const v=[],box=(A,B,y0,y1,t,s)=>{const l=Math.hypot(B[0]-A[0],B[2]-A[2])||1,nx=-(B[2]-A[2])/l*t*s,nz=(B[0]-A[0])/l*t*s,c=(P,y,o)=>[P[0]+(o?nx:0),y,P[2]+(o?nz:0)],quad=(a,b,e,f)=>v.push(...a,...b,...e,...a,...e,...f)
   for(const o of [0,1])quad(c(A,A[1]+y0(A),o),c(B,B[1]+y0(B),o),c(B,B[1]+y1,o),c(A,A[1]+y1,o));quad(c(A,A[1]+y1,0),c(B,B[1]+y1,0),c(B,B[1]+y1,1),c(A,A[1]+y1,1))}
  for(const [A,B,s] of sides){box(A,B,P=>Math.max(-1.3,Math.min(-.2,P[3]-P[1]-.3)),.28,.4,s);box(A,B,()=>.92,1.02,.12,s);box(A,{0:A[0]+(B[0]-A[0])*.03,1:A[1],2:A[2]+(B[2]-A[2])*.03},()=>.2,1,.12,s)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals();add(g,new T.MeshStandardMaterial({color:0xaaa79c,roughness:.9,side:T.DoubleSide}))
 }
 const land=new T.BufferGeometry()
 for(const [name,arr,n] of [['position',p,3],['uv',uv,2],['kind',kind,2],['plot',size,2]])land.setAttribute(name,new T.Float32BufferAttribute(arr,n))
 land.setIndex(new T.Uint32BufferAttribute(idx,1));land.computeVertexNormals()
 {const n=land.attributes.normal;let down=0;for(let i=0;i<n.count;i+=97)down+=n.getY(i)<0?1:-1
  if(down>0){const q=land.index.array;for(let i=0;i<q.length;i+=3){const t=q[i];q[i]=q[i+1];q[i+1]=t}land.computeVertexNormals()}}
 const soil=new T.MeshStandardMaterial({roughness:.97,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
 soil.onBeforeCompile=sh=>{
  sh.uniforms.grit={value:noise};sh.uniforms.shot={value:shot}
  sh.vertexShader='attribute vec2 kind,plot;varying vec2 vKind,vPlot,vM;varying vec3 vP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvKind=kind;vPlot=plot;vM=uv;vP=position;')
  sh.fragmentShader='uniform sampler2D grit,shot;varying vec2 vKind,vPlot,vM;varying vec3 vP;\n'+sh.fragmentShader.replace('#include <map_fragment>',`
   float K=floor(vKind.x+.5),R=vKind.y;
   float px=max(length(dFdx(vM)),length(dFdy(vM)));
   float n1=texture2D(grit,vP.xz*.021).r-.64,n2=texture2D(grit,vP.xz*.17).r-.64,n3=texture2D(grit,vP.xz*.9).r-.64;
   vec2 rim=vPlot*.5-abs(vM);
   float border=min(rim.x,rim.y)+n2*2.6+n1*1.5;
   vec3 c=vec3(.2);
   // 논: 촘촘한 모 줄과 물 고인 자리
   if(K<.5){
    float row=.5+.5*cos(vM.x*6.28318/.62);row=mix(row,.5,smoothstep(.10,.32,px));
    c=mix(vec3(.046,.078,.022),vec3(.082,.106,.034),R)*(.80+.34*row+1.1*n2+.8*n1);
    c=mix(c,vec3(.045,.070,.052),smoothstep(.05,.22,-n1-.05*R)*.55);
   }else if(K<1.5){
    // 두둑과 고랑, 막 자란 작물
    float t=vM.x/1.25,row=.5+.5*cos(t*6.28318);row=mix(row,.5,smoothstep(.22,.62,px));
    vec3 earth=mix(vec3(.092,.067,.044),vec3(.138,.106,.074),R)*(.92+1.0*n2+.9*n1+.7*n3);
    c=earth*(.62+.62*row);
    float plant=smoothstep(.62,.9,row)*smoothstep(-.10,.16,n3+.06+.25*(R-.5));
    c=mix(c,vec3(.050,.082,.026)*(1.+n3*2.),plant*mix(.75,.35,smoothstep(.2,.6,px))*step(.28,R));
    c=mix(c,vec3(.20,.205,.20)*(.9+n3),step(.80,R)*smoothstep(.55,.8,row)*.55);
   }else if(K<2.5){
    float t=vM.x/1.9,row=.5+.5*cos(t*6.28318+n2*2.);row=mix(row,.5,smoothstep(.3,.9,px));
    c=mix(vec3(.030,.060,.021),vec3(.058,.084,.027),R)*(.55+.85*row)*(1.+1.5*n3+.9*n1);
    c=mix(c,vec3(.088,.066,.045),smoothstep(.30,.05,row)*.7);
   }else if(K<3.5){
    // 인삼밭 차광막
    float t=vM.x/1.8,f=fract(t),ridge=smoothstep(0.,.16,f)*(1.-smoothstep(.80,.96,f));ridge=mix(ridge,.75,smoothstep(.3,.9,px));
    c=mix(vec3(.050,.040,.030),vec3(.016,.020,.026)*(1.+.7*f+n2),ridge);
   }else if(K<4.5){
    // 마당과 하우스 사이 다진 흙, 콘크리트
    vec3 yard=mix(vec3(.135,.116,.090),vec3(.185,.178,.163),step(.45,R));
    c=yard*(.88+1.1*n2+.7*n1+.5*n3);
    c=mix(c,vec3(.046,.066,.026)*(1.+2.*n3),smoothstep(.0,.22,n1+n2*.5+n3*.3+.05));
   }else if(K<5.5){
    vec3 tar=texture2D(shot,vP.xz*.11).rgb;
    c=vec3(.088,.090,.094)*(.72+.75*dot(tar,vec3(.33)))*(1.+.5*n1);
    c=mix(vec3(.076,.080,.087)*(1.+.5*n3),c,smoothstep(0.,90.,vM.y));   // 시내 아스팔트 색에서 천천히 바뀐다
    float side=abs(vM.x);
    c=mix(c,vec3(.44,.43,.40),(1.-smoothstep(.06,.10+px,abs(side-3.55)))*min(1.,.16/max(px,.02)));
    c=mix(c,vec3(.40,.28,.06),(1.-smoothstep(.06,.09+px,side))*step(.45,fract(vM.y/9.))*min(1.,.16/max(px,.02)));
    border=4.35-side+n2*.8;
   }else c=vec3(.072,.108,.034)*(1.+1.3*n2+1.2*n3+n1);
   // 논두렁과 밭 가장자리의 풀
   vec3 weeds=mix(vec3(.036,.056,.020),vec3(.078,.088,.036),clamp(.5+n2*2.4,0.,1.))*(1.+1.4*n3);
   c=mix(weeds,c,smoothstep(K>4.5&&K<5.5?-.1:.35,K>4.5&&K<5.5?.35:1.5,border));
   diffuseColor.rgb=c*1.12;`)
 }
 {
  const tri=[];for(let i=0;i<idx.length;i+=3)tri.push(i)
  const order=land.index.array
  for(const part of cells(tri,i=>[p[order[i]*3],p[order[i]*3+2]])){
   const g=new T.BufferGeometry();for(const k in land.attributes)g.setAttribute(k,land.attributes[k])
   const q=new Uint32Array(part.length*3),box=new T.Box3(),v=new T.Vector3()
   part.forEach((i,j)=>{for(let e=0;e<3;e++){const n=order[i+e];q[j*3+e]=n;box.expandByPoint(v.set(p[n*3],p[n*3+1],p[n*3+2]))}})
   g.setIndex(new T.BufferAttribute(q,1));g.boundingBox=box;g.boundingSphere=box.getBoundingSphere(new T.Sphere());add(g,soil,false)
  }
 }

 // 2. 농가: 벽, 지붕, 창, 처마. 여러 형태를 돌려 쓴다.
 const paint=(g,hex,tint=0)=>{
  if(g.index)g=g.toNonIndexed();g.deleteAttribute('uv')
  const c=new C(hex),n=g.attributes.position.count,a=new Float32Array(n*3),t=new Float32Array(n).fill(tint)
  for(let i=0;i<n;i++)c.toArray(a,i*3)
  g.setAttribute('color',new T.BufferAttribute(a,3));g.setAttribute('tint',new T.BufferAttribute(t,1));return g
 }
 const box=(x,y,z,w,h,l,hex,tint)=>paint(new T.BoxGeometry(w,h,l).translate(x,y,z),hex,tint)
 // 단위 집(가로 1, 세로 1, 벽 높이 1) 위에 맞배지붕. tint 1=벽색, 2=지붕색으로 칠한다.
 function roofShape(over,rise,thick){
  const w=.5+over,q=new T.Shape([[-w,1.-.04],[0,1.+rise],[w,1.-.04],[w,1.-.04+thick],[0,1.+rise+thick],[-w,1.-.04+thick]].map(v=>new T.Vector2(...v)))
  return new T.ExtrudeGeometry(q,{depth:1+over*1.6,bevelEnabled:false}).translate(0,0,-.5-over*.8).rotateY(Math.PI/2)
 }
 function gable(){const s=new T.Shape([[-.49,1.],[.49,1.],[0,1.44]].map(v=>new T.Vector2(...v)));return new T.ExtrudeGeometry(s,{depth:.98,bevelEnabled:false}).translate(0,0,-.49).rotateY(Math.PI/2)}
 function home(rows){
  const g=[box(0,.5,0,1,1,1,0xffffff,1),paint(gable(),0xffffff,1),paint(roofShape(.09,.46,.055),0xffffff,2),box(0,.04,0,1.03,.08,1.03,0x77736b,0)]
  for(let r=0;r<rows;r++){
   const y=(r+.52)/rows,h=.40/rows
   for(const s of [-1,1])for(const u of rows>1?[-.33,-.02,.3]:[-.31,.28]){g.push(box(u,y,s*.502,.17,h,.02,0x1f2a33,0));g.push(box(u,y-h*.56,s*.508,.2,.03,.03,0xb8b5ab,0));g.push(box(u,y,s*.507,.012,h,.02,0xcac7bd,0))}
   for(const s of [-1,1])g.push(box(s*.502,y,.12,.02,h,.2,0x1f2a33,0))
  }
  g.push(box(.05,.33/rows,.505,.11,.66/rows,.02,0x5b4634,0),box(.05,.74/rows,.56,.22,.03,.15,0x8d8a82,0),box(-.3,1.33,.1,.07,.3,.08,0x8f7a69,0))
  return mergeGeometries(g)
 }
 const shell=new T.MeshStandardMaterial({vertexColors:true,roughness:.82,side:T.DoubleSide})
 shell.onBeforeCompile=sh=>{
  sh.uniforms.grit={value:noise};sh.uniforms.shot={value:shot};sh.uniforms.evening=night
  sh.vertexShader='attribute float tint;attribute vec3 wallTone,roofTone;varying vec3 hp,hn;varying float vt;\n'+sh.vertexShader
   .replace('#include <color_vertex>','#include <color_vertex>\nvt=tint;if(tint>1.5)vColor.xyz*=roofTone;else if(tint>.5)vColor.xyz*=wallTone;')
   .replace('#include <project_vertex>','#include <project_vertex>\nhp=(instanceMatrix*vec4(transformed,1.)).xyz;hn=vec3(position.x*length(instanceMatrix[0].xyz),0.,0.);')
  sh.fragmentShader='uniform sampler2D grit,shot;uniform float evening;varying vec3 hp,hn;varying float vt;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   {
    vec2 w=vec2(hp.x+hp.z,hp.y);float g=texture2D(grit,w*vec2(.19,.11)).r-.64;
    float s=dot(texture2D(shot,w*.31).rgb,vec3(.33))/.36;
    diffuseColor.rgb*=(.90+.30*(s-1.)+.7*g);
    if(vt>1.5){
     // 기와와 골함석의 세로 골
     float along=hn.x;float f=max(fwidth(along*3.2),.001);
     float rib=.5+.5*cos(along*3.2*6.28318);rib=mix(rib,.6,smoothstep(.25,.8,f));
     diffuseColor.rgb*=.70+.38*rib+1.1*g;
     // 햇볕과 비에 바랜 색
     float gl=dot(diffuseColor.rgb,vec3(.3,.6,.1));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(gl*1.05,gl,gl*.92),.42);
    }
   }`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    if(vt<.5&&dot(vColor.rgb,vec3(1.))<.09)totalEmissiveRadiance+=vec3(1.,.62,.28)*evening*.9*step(.45,fract(sin(dot(floor(hp.xz*.12),vec2(12.9,78.2)))*437.5));`)
 }
 const walls=[0xd9d2c3,0xcfc9bd,0xc9b9a0,0xa9785c,0xbfc0ba,0xd6d3cb,0x9b8f80,0xcac2b2]
 const roofs=[0x3f5c86,0x8d4a35,0x4b5157,0x3c6a58,0x9c5a3a,0x5d6469,0x71737a,0x476487]
 const dummy=new T.Object3D()
 function houses(list,geo){
  for(const part of cells(list,q=>q))block(part,geo.clone())
 }
 function block(list,geo){
  const m=new T.InstancedMesh(geo,shell,list.length),wt=new Float32Array(list.length*3),rt=new Float32Array(list.length*3)
  list.forEach(([x,z,a,w,l,h,k,r],i)=>{
   dummy.position.set(x,Math.min(height(x,z),height(x+4,z),height(x,z+4),height(x-4,z),height(x,z-4))+.12,z);dummy.rotation.set(0,-a,0);dummy.scale.set(w,h,l);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)
   new C(walls[Math.floor(r*7.99)]).multiplyScalar(.82+.2*((r*13)%1)).toArray(wt,i*3);new C(roofs[k]).multiplyScalar(.75+.5*((r*29)%1)).toArray(rt,i*3)
  })
  m.geometry.setAttribute('wallTone',new T.InstancedBufferAttribute(wt,3));m.geometry.setAttribute('roofTone',new T.InstancedBufferAttribute(rt,3))
  m.userData.village=true;m.castShadow=m.receiveShadow=true;m.computeBoundingSphere();scene.add(m);all.push(m)
 }
 houses(data.houses.filter(h=>h[5]<5),home(1));houses(data.houses.filter(h=>h[5]>=5),home(2))
 // 공장과 창고: 낮은 경사 지붕, 큰 문, 채광 띠
 const depot=mergeGeometries([box(0,.5,0,1,1,1,0xffffff,1),paint(roofShape(.012,.14,.03),0xffffff,2),box(0,.86,0,1.004,.1,1.004,0x5b6a72,0),box(0,.02,0,1.02,.06,1.04,0x8b8880,0),
  ...[-.34,0,.34].flatMap(u=>[box(u,.34,.503,.16,.62,.01,0x6f7a80,0),box(u,.70,.505,.18,.03,.04,0x4b565d,0)]),...[-.3,-.1,.1,.3].map(u=>box(u,1.13,0,.05,.05,.7,0xb9c4c6,0))])
 houses(data.sheds.map(([x,z,a,w,l,h,k])=>[x,z,a,w,l,h,[0,2,5,6][k],(k*.23+.1)%1]),depot)

 // 3. 비닐하우스: 반투명 비닐과 골조
 if(data.tunnels.length){
  const n=low?7:11,g=[],r=3.6
  const arc=new T.CylinderGeometry(1,1,1,n,1,true,0,Math.PI).rotateZ(Math.PI/2)
  g.push(paint(arc,0xffffff,0))
  for(const e of [-.5,.5]){const cap=new T.CircleGeometry(1,n,0,Math.PI).rotateY(Math.PI/2).translate(e,0,0);g.push(paint(cap,0xe8ece8,0));g.push(box(e*1.001,.34,0,.004,.68,.5,0x8b9290,0))}
  const film=new T.MeshStandardMaterial({vertexColors:true,color:0xb9c1bd,roughness:.34,metalness:0,side:T.DoubleSide})
  film.onBeforeCompile=sh=>{
   sh.uniforms.grit={value:noise}
   sh.vertexShader='varying vec3 lp,wp;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nlp=vec3(position.x*length(instanceMatrix[0].xyz),position.yz);wp=(instanceMatrix*vec4(position,1.)).xyz;')
   sh.fragmentShader='uniform sampler2D grit;varying vec3 lp,wp;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    {float q=lp.x/1.6,f=max(fwidth(q),.001),d=min(fract(q),1.-fract(q));
     float rib=(1.-smoothstep(.03,.05+f,d))*min(1.,.07/f);
     float dirt=texture2D(grit,wp.xz*.09).r-.64,own=fract(sin(floor(wp.x*.02)*13.7+floor(wp.z*.02)*7.9)*91.7);
     // 비닐 너머로 비치는 작물
     vec3 inside=mix(vec3(.16,.22,.10),vec3(.30,.31,.27),smoothstep(.15,.75,lp.y));
     diffuseColor.rgb=mix(diffuseColor.rgb,inside,.40+.25*own)*(1.-.35*rib)*(1.+dirt*.9);}`)
  }
  const vinyl=mergeGeometries(g)
  for(const part of cells(data.tunnels,q=>q)){
  const m=new T.InstancedMesh(vinyl,film,part.length)
  part.forEach(([x,z,a,len],i)=>{dummy.position.set(x,height(x,z)+.1,z);dummy.rotation.set(0,-a,0);dummy.scale.set(len,2.9,r);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)})
  m.userData.village=true;m.castShadow=m.receiveShadow=true;m.computeBoundingSphere();scene.add(m);all.push(m)
  }
 }
 return all
}
