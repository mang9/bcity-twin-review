import * as T from './vendor/three.module.min.js'
import {facadeViews,facadeShader} from './reflections.js?v=12'
import {roomAtlas,roomShader,zoneMap,zoneRect} from './rooms.js?v=155'

// A small reflection probe is refreshed on arrival and when the sun changes.
// Only non-reflective silhouettes and landscape are visible to this camera.
export function cityMaterials({load,renderer,scene,sky,horizon,density,skydome,noise,night,low}){
 const rooms={value:roomAtlas(load)}
 const near=facadeViews({renderer,scene,skydome,night,low})
 const rt=new T.WebGLCubeRenderTarget(low?128:320,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 const cube=new T.CubeCamera(.7,10500,rt)
 cube.layers.set(3);cube.coordinateSystem=renderer.coordinateSystem;cube.updateCoordinateSystem()
 renderer.initRenderTarget(rt)
 const center={value:new T.Vector3()},valid={value:0}
 let prev='',side=6,level=-1,primed=false,lastSide=-1
 const stats={views:0,panorama:0,planes:0}
 function capture(view,time,id,point,travel){
  if(!primed){primed=true;return}
  if(prev!==id){
   stats.facades=[];stats.planes=0;valid.value=0;prev=id;side=6;level=-1
   for(const s of near.slots){s.face=null;s.alpha.value=0}
  }
  if(!point)return
  if(near.update(view,time,id,travel)){
   stats.views++;stats.planes=near.slots.filter(s=>s.alpha.value>.05).length
   stats.facades=near.slots.filter(s=>s.alpha.value>.05).map(s=>[s.face.b.kind,Math.round(s.face.w),Math.round(s.face.h)])
   return
  }
  if(travel)return
  if(side===6){
   if(Math.abs(level-night.value)<.065){valid.value=Math.min(1,valid.value+.11);return}
   if(Math.min(Math.abs(night.value-.46),night.value,1-night.value)>.027)return
   side=0;level=night.value
   cube.position.set(...point);cube.updateMatrixWorld(true);center.value.copy(cube.position)
  }
  // Keep spare frames between cube faces on lighter hardware, particularly
  // as the camera finishes a flight across the site.
  if(low&&time-lastSide<.045)return
  lastSide=time
  const needs=renderer.shadowMap.needsUpdate,old=renderer.getRenderTarget()
  renderer.shadowMap.needsUpdate=false;skydome.position.copy(cube.position)
  try{
   rt.texture.generateMipmaps=side===5
   renderer.setRenderTarget(rt,side);renderer.render(scene,cube.children[side]);side++
   if(side===6)stats.panorama++
  }finally{
   rt.texture.generateMipmaps=true
   renderer.setRenderTarget(old);renderer.shadowMap.needsUpdate=needs;skydome.position.copy(view.position)
  }
 }
 const mat=(rough,metal)=>new T.MeshStandardMaterial({color:0xffffff,roughness:rough,metalness:metal})
 const stone=mat(.86,.018),clad=mat(.52,.03),alloy=mat(.37,.54),floor=mat(.89,.025),lights=mat(.52,.06)
 // 실제 콘크리트 사진 재질을 벽과 지붕에 입힌다. 색에 따라 석재 패널, 벽돌, 노출 콘크리트, 자갈 지붕으로 나뉜다.
 const shot=load('surfaces/concrete_wall_005_diff.jpg'),bump=load('surfaces/concrete_wall_005_nor_gl.jpg')
 bump.colorSpace=T.NoColorSpace
 const pave=load('surfaces/pavement_04_diff.jpg')
 const grain=(mat,kind)=>{
  mat.customProgramCacheKey=()=>'masonry-'+kind
  mat.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,{evening:night,detailMap:{value:noise},shotMap:{value:shot},shotNormal:{value:bump},paveMap:{value:pave}})
  sh.vertexShader='varying vec3 at;varying vec3 dims;varying vec3 boxAt;varying vec3 boxN;varying float own;\n'+sh.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
at=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;boxAt=position;boxN=normal;own=fract(sin(dot(floor(instanceMatrix[3].xyz*4.+.5),vec3(12.98,4.71,78.23)))*4375.5);dims=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));`)
  sh.fragmentShader='uniform sampler2D detailMap,shotMap,shotNormal,paveMap; varying vec3 at;varying vec3 dims;varying vec3 boxAt;varying vec3 boxN;varying float own;uniform float evening;vec3 reliefN;vec3 roomGlow;\n'+sh.fragmentShader
  .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   vec3 faceN=normalize(cross(dFdx(at),dFdy(at)));
   if(dot(faceN,cameraPosition-at)<0.)faceN=-faceN;
   float topside=step(.68,abs(faceN.y));
   // 비스듬히 놓인 건물에서도 벽을 따라 재는 가로 좌표
   vec2 along=normalize(floor(vec2(-faceN.z,faceN.x)*160.+.5)+vec2(1e-3));
   // 곧은 벽은 건물 자신의 축으로 잰다. 멀리 떨어진 좌표에서도 이음선이 끊기지 않는다.
   float ownAxis=mix(boxAt.x*dims.x,boxAt.z*dims.z,step(.5,abs(boxN.x)));
   vec2 pair=topside>.5?at.xz:vec2(max(abs(boxN.x),abs(boxN.z))>.97?ownAxis+own*36.6:dot(at.xz,along),at.y);
   float pixel=max(length(dFdx(pair)),length(dFdy(pair)));
   float closeUp=1.-smoothstep(.02,.20,pixel);
   vec3 photo=texture2D(shotMap,pair*.27).rgb;
   float shotL=dot(photo,vec3(.33))/0.117;
   float broad=dot(texture2D(shotMap,pair*.031+.37).rgb,vec3(.33))/0.117;
   float worn=(broad-1.)*.45;
   float streak=texture2D(detailMap,vec2(pair.x*.21,pair.y*.013)).r-.64;
   vec3 base=diffuseColor.rgb;
   float lum=dot(base,vec3(.3,.6,.1));
   // 물감처럼 진한 색을 덜어 내고, 빛을 전혀 돌려주지 않는 검정은 없앤다
   base=mix(vec3(lum),base,mix(.74,.60,smoothstep(.04,.16,base.r-base.b)));base=max(base,vec3(.030))+vec3(.026,.027,.029)*(1.-smoothstep(.03,.16,lum));lum=dot(base,vec3(.3,.6,.1));
   reliefN=vec3(0.);roomGlow=vec3(0.);
   ${kind==='wall'?`
   base=mix(base,base*1.25+vec3(.016,.018,.021),1.-smoothstep(.03,.10,lum));
   float brick=(1.-topside)*smoothstep(.10,.16,base.r-base.b)*step(.03,base.r);
   vec2 g=pair/mix(vec2(2.62,1.31),vec2(1.31,.655),step(lum,.10));
   float sat=(max(base.r,max(base.g,base.b))-min(base.r,min(base.g,base.b)))/max(base.r,max(base.g,base.b)),longest=max(dims.x,dims.z);
   // 어두운 갈색 벽은 벽돌, 30m 넘는 밝은 벽은 도장한 아파트, 4m 안팎의 베이지 벽은 석재 타일
   brick=max(brick,(1.-topside)*step(3.,dims.y)*smoothstep(.26,.32,sat)*(1.-smoothstep(.20,.26,lum)));
   float paint=step(30.,dims.y)*smoothstep(.25,.4,lum),ashlar=(1.-topside)*step(2.9,dims.y)*step(dims.y,7.)*step(3.,longest)*smoothstep(.10,.16,sat)*smoothstep(.22,.3,lum)*(1.-brick);
   vec2 id=floor(g),cellP=fract(g),fw=max(fwidth(g),vec2(.0002));
   float part=fract(sin(dot(id,vec2(3.131,12.134)))*114.2);
   vec2 edge=min(cellP,1.-cellP);
   vec2 joint=(1.-smoothstep(vec2(.006),.009+fw,edge))*min(vec2(1.),.022/fw);
   float seam=max(joint.x,joint.y)*(1.-topside)*(1.-brick);
   // 벽돌 쌓기(230 x 65 mm, 한 줄마다 반 장 어긋남)
   vec2 bg=vec2(pair.x/.24,pair.y/.075);bg.x+=.5*mod(floor(bg.y),2.);
   vec2 bf=max(fwidth(bg),vec2(.001)),be=min(fract(bg),1.-fract(bg));
   vec2 bj=(1.-smoothstep(vec2(.03,.08),vec2(.05,.12)+bf,be))*min(vec2(1.),vec2(.05,.12)/bf);
   float one=fract(sin(dot(floor(bg),vec2(12.98,78.23)))*437.5);
   // 구운 벽돌은 장마다 갈색, 적갈색, 회갈색이 섞인다
   vec3 clay=mix(vec3(lum),base,.60)*mix(vec3(.94,.97,1.06),vec3(1.04,1.,.94),part);
   vec3 bricks=clay*(.74+.46*mix(.5,one,closeUp))*(.90+.22*(shotL-1.))*(1.+.30*(broad-1.));
   bricks=mix(bricks,vec3(.40,.37,.33),max(bj.x,bj.y)*.62*closeUp);
   vec3 panel=base*(.90+.20*part)*(1.+.62*(shotL-1.))*(1.+.34*(broad-1.));
   panel*=1.-.10*smoothstep(.02,.26,streak)*(1.-topside)-.16*max(0.,worn);
   panel*=1.-seam*.55*(1.-paint)*(1.-ashlar);
   {// 도장 외벽: 고운 면, 층마다 가는 줄눈
    float py=(boxAt.y+.5)*floor(dims.y/3.1+.5),pw=max(fwidth(py),.0002),pl=(1.-smoothstep(0.,.006+pw*1.3,min(fract(py),1.-fract(py))))*min(1.,.012/pw);
    vec3 coat=base*(1.+.09*(shotL-1.))*(1.+.13*(broad-1.))*(1.-.05*smoothstep(.02,.26,streak))*(1.-.26*pl);
    // 석재 타일: 90 x 45cm, 한 줄마다 반 장 어긋남
    vec2 tq=vec2(pair.x/.9,pair.y/.45);tq.x+=.5*mod(floor(tq.y),2.);vec2 tf=max(fwidth(tq),vec2(.0005)),te=min(fract(tq),1.-fract(tq)),tj=(1.-smoothstep(vec2(.005,.010),vec2(.009,.018)+tf,te))*min(vec2(1.),vec2(.011,.022)/tf);
    float tr=fract(sin(dot(floor(tq),vec2(12.98,78.23)))*437.5);
    vec3 tiles=base*(.86+.22*tr)*(1.+.42*(shotL-1.))*(1.+.18*(broad-1.));tiles*=1.-.45*max(tj.x,tj.y);
    panel=mix(mix(panel,coat,paint),tiles,ashlar);}
   // 처마와 층 띠 바로 아래에 맺히는 빗물 자국, 땅에서 튀는 흙먼지
   float splash=(1.-topside)*exp(-max(0.,at.y)*.9);
   panel=mix(panel,panel*vec3(.80,.74,.64),splash*.55);
   vec3 roofing=base*(.80+.42*(broad-.5))*(1.+.5*(shotL-1.));
   diffuseColor.rgb=mix(mix(panel,bricks,brick),roofing,topside);
   // 넓은 맨벽에는 층마다 좁고 긴 창을 낸다(상자 모양 벽만)
   float sideX=step(.5,abs(boxN.x)),wide=mix(dims.x,dims.z,sideX),lu=mix(boxAt.x*dims.x,boxAt.z*dims.z,sideX);
   if(topside<.5&&wide>5.2&&wide<48.&&dims.y>9.){
    float bays=max(1.,floor((wide-1.6)/3.7)),pitch=(wide-1.6)/bays;
    vec2 wq=vec2(lu/pitch+bays*.5,mix(at.y/3.9,(boxAt.y+.5)*floor(dims.y/3.1+.5),paint)),wid=floor(wq),wf=fract(wq)-.5,wa=max(fwidth(wq),vec2(.0004));
    float r1=fract(sin(dot(wid,vec2(41.7,17.3))+own*31.)*913.7),r2=fract(r1*17.31);
    vec2 span=mix(vec2(mix(.17,.28,step(.5,own)),.27),vec2(.20,.25),paint);
    vec2 hole=smoothstep(span+wa*.5,span-wa*.5,abs(wf-vec2(0.,.02)));
    float open=hole.x*hole.y*step(.05,r2)*step(1.4,at.y);
    open*=step(0.,wid.x+.5)*step(wid.x+.5,bays)*(1.-smoothstep(.5-1.6/dims.y,.5-1.5/dims.y,boxAt.y));
    float frame=smoothstep(.0,.03,span.y-abs(wf.y-.02))*smoothstep(.0,.035,span.x-abs(wf.x));
    float sash=1.-(1.-smoothstep(.008,.014+wa.x,abs(wf.x)))*step(.2,span.x);
    vec3 paneC=mix(vec3(.045,.066,.088),vec3(.24,.33,.42),smoothstep(-.3,.34,wf.y+.25*r2-.1));
    paneC=mix(paneC,vec3(.34,.33,.30),step(.7,r2)*smoothstep(.02+.2*r1,.04+.2*r1,wf.y));
    paneC*=1.-.62*smoothstep(span.y-.085,span.y-.01,wf.y-.02);
    vec3 trimC=mix(vec3(.085,.09,.095),vec3(.42,.43,.43),paint);
    if(paint>.5){
     // 아파트 창: 커튼, 창대석, 정면 쪽 창 아래의 실외기 루버
     float drawn=step(.45,r1)*smoothstep(-.02,.02,abs(wf.x)-mix(.13,.03,step(.8,r1)));
     paneC=mix(paneC,vec3(.38,.36,.32)*(.86+.14*sin(wf.x*150.)*(1.-smoothstep(.01,.05,wa.x))),drawn*.8);
     float sill=(1.-smoothstep(.235,.25,abs(wf.x)))*smoothstep(.022+wa.y,.012,abs(wf.y+.255))*step(0.,wid.x+.5)*step(wid.x+.5,bays)*step(.05,r2)*step(1.4,at.y);
     float gr=(1.-sideX)*(1.-smoothstep(.20,.21,abs(wf.x)))*(1.-smoothstep(.085,.09,abs(wf.y+.375)))*step(0.,wid.x+.5)*step(wid.x+.5,bays)*step(4.6,at.y);
     diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.20,.21,.22),vec3(.075,.08,.085),mix(.4,step(.5,fract(wf.y*42.)),1.-smoothstep(.004,.012,wa.y))),gr);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.56,.56,.54),sill);
    }
    diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.22*hole.x*smoothstep(-span.y-.10,-span.y,wf.y)*step(wf.y,-span.y+.02)),mix(trimC,paneC,min(frame,sash)),open);
    roughnessFactor=mix(roughnessFactor,.16,open*frame);
    roomGlow=vec3(1.,.66,.34)*open*frame*step(.62,r2)*evening*.75*mix(1.,(.45+.5*fract(r2*7.3))*(.62+.5*smoothstep(-.25,.2,wf.y)),paint);
   }
   roughnessFactor=clamp(roughnessFactor-.05+.22*(shotL-1.)+.06*part,.42,1.);
   // 노출 콘크리트의 거푸집 고정 구멍
   {vec2 hp=(abs(cellP-.5)-vec2(.26,.27))*vec2(2.62,1.31);float hole=(1.-smoothstep(.017,.026+pixel,length(hp)))*closeUp*(1.-topside)*(1.-brick)*smoothstep(.10,.16,lum)*step(3.,dims.y)*(1.-paint)*(1.-smoothstep(.10,.16,sat));
    diffuseColor.rgb*=1.-.62*hole;}
   // 땅과 만나는 화강석 받침돌
   if(at.y<.63&&topside<.5&&dims.y>3.&&max(dims.x,dims.z)>2.){float foot=(1.-topside)*step(3.,dims.y)*(1.-smoothstep(.55,.56+pixel,at.y)),fj=pair.x/1.2,fw2=max(pixel/1.2,.0002);
    float st=fract(sin(floor(fj)*37.7)*437.5);
    vec3 granite=vec3(.150,.147,.140)*(.84+.32*st)*(1.+.75*(shotL-1.));
    granite*=1.-.6*(1.-smoothstep(0.,.006+fw2*1.4,min(fract(fj),1.-fract(fj))))*min(1.,.014/fw2);
    granite*=1.+.35*smoothstep(.50,.545,at.y);
    diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.45*(1.-topside)*step(3.,dims.y)*step(.555,at.y)*(1.-smoothstep(.57,.62,at.y))*closeUp),granite,foot);
    roughnessFactor=mix(roughnessFactor,.62,foot);}

   reliefN.xy=(texture2D(shotNormal,pair*.27).xy*2.-1.)*(.55-.42*paint)*closeUp;
   reliefN.xy+=vec2(sign(cellP.x-.5)*joint.x,sign(cellP.y-.5)*joint.y)*-.45*closeUp*(1.-topside)*(1.-brick)*(1.-paint)*(1.-ashlar);
   reliefN.xy+=vec2(sign(fract(bg.x)-.5)*bj.x,sign(fract(bg.y)-.5)*bj.y)*-.5*closeUp*brick;`:kind==='clad'?`
   // 흰 금속 패널: 세로 이음, 판마다 아주 조금 다른 밝기, 이음 아래 빗물 자국
   float cj=pair.x/3.05,cw=max(fwidth(cj),.0002),cd=min(fract(cj),1.-fract(cj)),cp=fract(sin(floor(cj)*91.7+floor(at.y/4.1)*13.3)*437.5);
   float cl=(1.-smoothstep(0.,.006+cw*1.5,cd))*min(1.,.016/cw)*(1.-topside);
   float hj=at.y/4.1+.12,hw=max(fwidth(hj),.0002),hd=min(fract(hj),1.-fract(hj));
   float hl=(1.-smoothstep(0.,.005+hw*1.5,hd))*min(1.,.012/hw)*(1.-topside),vl=cl;cl=max(cl,hl);
   vec3 sheetC=base*(.945+.07*cp)*(1.+.20*(broad-1.))*(1.+.08*(shotL-1.));
   sheetC*=1.-.13*smoothstep(.03,.30,streak)*(1.-topside);
   sheetC*=mix(vec3(1.),vec3(.86,.85,.82),topside*.6);
   {float pf=(1.-smoothstep(.06,.12,lum))*(1.-topside)*step(8.,dims.y);
    if(pf>.01){vec2 hq=pair/.11;hq.y+=.5*mod(floor(hq.x),2.);vec2 hid=floor(hq);
     float rad=.13+.27*smoothstep(.35,.95,texture2D(detailMap,hid*vec2(.0021,.0034)).r),hp2=pixel/.11,holeP=1.-smoothstep(rad-hp2,rad+hp2,length(fract(hq)-.5));
     sheetC*=1.35*(1.-.72*pf*mix(3.1*rad*rad,holeP,1.-smoothstep(.22,.6,hp2)));}}
   diffuseColor.rgb=mix(sheetC,sheetC*.5,cl);
   roughnessFactor=clamp(roughnessFactor+.12*(cp-.5)+.1*(broad-1.),.3,.9);
   // 땅과 만나는 화강석 받침돌
   if(at.y<.63&&topside<.5&&dims.y>3.&&max(dims.x,dims.z)>2.){float foot=(1.-topside)*step(3.,dims.y)*(1.-smoothstep(.55,.56+pixel,at.y)),fj=pair.x/1.2,fw2=max(pixel/1.2,.0002);
    float st=fract(sin(floor(fj)*37.7)*437.5);
    vec3 granite=vec3(.150,.147,.140)*(.84+.32*st)*(1.+.75*(shotL-1.));
    granite*=1.-.6*(1.-smoothstep(0.,.006+fw2*1.4,min(fract(fj),1.-fract(fj))))*min(1.,.014/fw2);
    granite*=1.+.35*smoothstep(.50,.545,at.y);
    diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.45*(1.-topside)*step(3.,dims.y)*step(.555,at.y)*(1.-smoothstep(.57,.62,at.y))*closeUp),granite,foot);
    roughnessFactor=mix(roughnessFactor,.62,foot);}

   // 세로 이음은 가로로, 가로 이음은 세로로 꺾인다
   reliefN.xy=vec2(sign(fract(cj)-.5)*vl,sign(fract(hj)-.5)*hl)*-.4*closeUp*step(at.y<.56&&dims.y>3.?1.:0.,.5);`:kind==='floor'?`
   // 보도와 광장은 포장 사진, 옥상은 방수층과 자갈 얼룩
   vec3 paving=texture2D(paveMap,pair*.19).rgb;
   float pl=dot(paving,vec3(.33))/0.056;
   float roofTop=smoothstep(2.4,3.2,at.y);
   vec3 street=base*mix(1.,pl,.62)*(1.+.20*(broad-1.))*(1.-.16*max(0.,worn));
   vec3 deck=base*(.86+.30*(broad-.6))*(1.+.42*(shotL-1.));
   vec2 lay=pair/vec2(1.05,7.8);vec2 lf=max(fwidth(lay),vec2(.0002)),le=min(fract(lay),1.-fract(lay));
   vec2 lap=(1.-smoothstep(vec2(.012,.002),vec2(.016,.004)+lf,le))*min(vec2(1.),.03/lf);
   deck*=1.-.20*max(lap.x,lap.y);
   diffuseColor.rgb=mix(street,deck,roofTop);
   reliefN.xy=(texture2D(shotNormal,pair*.27).xy*2.-1.)*.3*closeUp;`:`
   // 도장 금속: 판마다 다른 미세한 색, 결 방향의 헤어라인
   vec2 sheet=floor(pair/vec2(1.2,3.9));
   float tone=fract(sin(dot(sheet,vec2(41.3,17.9)))*271.7);
   float hair=texture2D(detailMap,(dims.y>max(dims.x,dims.z)?pair.yx:pair)*vec2(.31,4.1)).r-.65;
   float deep=1.-smoothstep(.05,.16,lum);
   base=mix(base,base*1.35+vec3(.020,.022,.025),deep);
   // 넓은 짙은 판(차양, 간판)은 1.5m마다 이음이 있다
   float dj=pair.x/1.5,dw=max(fwidth(dj),.0002),dl=(1.-smoothstep(0.,.005+dw*1.4,min(fract(dj),1.-fract(dj))))*min(1.,.012/dw)*step(3.,max(dims.x,dims.z))*step(.45,dims.y)*deep*(1.-topside);
   base*=1.-.5*dl;reliefN.x=sign(fract(dj)-.5)*dl*-.5*closeUp;
   base*=1.+deep*.30*clamp((boxAt.y+.5)*1.2-.45,-.4,.6);
   // 물류동과 창고의 넓은 짙은 벽은 30cm 골판
   {float co=pair.x/.30,ca=fwidth(co),cr=deep*(1.-topside)*step(3.6,dims.y)*step(7.,max(dims.x,dims.z))*(1.-smoothstep(.12,.5,ca)),cs=sin(6.28318*co);
    base*=1.+.30*cr*smoothstep(-.4,.7,cs)-.10*cr;reliefN.x+=cos(6.28318*co)*-.75*cr;}
   diffuseColor.rgb=base*(.80+.40*own)*(1.+.22*texture2D(detailMap,vec2(pair.x*5.3,pair.y*.16)).r-.14)*(.93+.11*tone)*(1.+.30*hair*closeUp)*(1.-.16*max(0.,worn))*(1.+.12*(broad-1.));
   roughnessFactor=clamp(roughnessFactor+.10*(tone-.5)+.35*hair,.18,.8);`}`)
  .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=roomGlow;')
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   if(dot(reliefN,reliefN)>.00001){
    vec3 tx=topside>.5?vec3(1.,0.,0.):vec3(along.x,0.,along.y),ty=topside>.5?vec3(0.,0.,1.):vec3(0.,1.,0.);
    normal=normalize(normal+mat3(viewMatrix)*(tx*reliefN.x+ty*reliefN.y)*.55);
   }`)
 }}
 grain(stone,'wall');grain(clad,'clad');grain(floor,'floor');grain(alloy,'metal')
 lights.onBeforeCompile=sh=>{
  sh.uniforms.evening=night
  sh.fragmentShader='uniform float evening;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*evening*1.63;')
 }
 // 가져온 건물 모델에도 같은 얼룩과 판 차이를 입히고, 진한 갈색과 검정을 눌러 준다.
 function weather(m){
  const before=m.onBeforeCompile
  m.customProgramCacheKey=()=>'weathered-'+!!m.map
  m.onBeforeCompile=(sh,r)=>{
   before?.call(m,sh,r)
   Object.assign(sh.uniforms,{wornMap:{value:shot}})
   sh.vertexShader='varying vec3 wornAt;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nwornAt=(modelMatrix*vec4(transformed,1.)).xyz;')
   sh.fragmentShader='uniform sampler2D wornMap;varying vec3 wornAt;\n'+sh.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    {vec3 n=abs(normalize(cross(dFdx(wornAt),dFdy(wornAt))));
     vec2 q=n.y>.7?wornAt.xz:vec2(wornAt.x+wornAt.z,wornAt.y);
     float fine=dot(texture2D(wornMap,q*.29).rgb,vec3(.33))/.117,wide=dot(texture2D(wornMap,q*vec2(.043,.021)+.3).rgb,vec3(.33))/.117;
     float part=fract(sin(dot(floor(vec2(dot(wornAt.xz,vec2(.73,.68))/.62,wornAt.y/4.2)),vec2(12.98,78.2)))*437.5);
     vec3 c=diffuseColor.rgb;float l=dot(c,vec3(.3,.6,.1)),hot=smoothstep(.02,.10,c.r-c.b);
     c=mix(vec3(l),c,mix(1.,.46,hot))*mix(vec3(1.),vec3(1.62,1.50,1.34)*(.82+.34*part),hot*(1.-smoothstep(.16,.42,l)));
     c=max(c,vec3(.034))+vec3(.030,.031,.034)*(1.-smoothstep(.03,.16,l));
     diffuseColor.rgb=c*(1.+.42*(fine-1.))*(1.+.40*(wide-1.));
     roughnessFactor=clamp(roughnessFactor+.18*(fine-1.),.25,1.);}`)
  }
 }
 // Dimensions for real models are measured in world space. For new modules the
 // facade pitch is derived from the scaled mesh so frames meet at the corners.
 function glaze(mat,mode){
  mat.transparent=false;mat.opacity=1;mat.depthWrite=true;mat.color.set(0x253c46)
  mat.roughness=.22;mat.metalness=.26;mat.envMapIntensity=.21;mat.emissive.set(0)
  mat.customProgramCacheKey=()=> 'urban-glass-'+mode
  mat.onBeforeCompile=sh=>{
   Object.assign(sh.uniforms,near.uniforms,{localSky:{value:sky},atmos:horizon,sunEnergy:density,nightLevel:night,
    districtMap:{value:rt.texture},roomMap:rooms,zoneMap,zoneRect,probePos:center,readyProbe:valid})
   sh.vertexShader='varying vec3 cw;varying vec2 windowUV;varying float zoneKind;uniform sampler2D zoneMap;uniform vec4 zoneRect;\n'+sh.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    mat4 xf=modelMatrix;
    #ifdef USE_INSTANCING
    xf=xf*instanceMatrix;
    #endif
    cw=(xf*vec4(transformed,1.)).xyz;
    zoneKind=floor(texture2D(zoneMap,(cw.xz-zoneRect.xy)*zoneRect.zw).r*6.375+.5);
    ${mode===0?'windowUV=vec2(cw.x+cw.z,cw.y)/vec2(1.73,3.93);':mode===2?'windowUV=uv;':`
    vec2 sz=vec2(abs(normal.z)>.7?length(xf[0].xyz):length(xf[2].xyz),length(xf[1].xyz));
    windowUV=uv*max(vec2(1.),floor(sz/vec2(1.81,${mode===3?'3.12':'3.94'})+.5));`}
   `)
   sh.fragmentShader=facadeShader+roomShader+`
    varying float zoneKind;uniform samplerCube districtMap;
    uniform sampler2D localSky;
    uniform vec3 probePos,atmos;uniform float readyProbe,sunEnergy,nightLevel;
    varying vec3 cw;varying vec2 windowUV;
    float seed2(vec2 v){vec3 u=fract(v.xyx*vec3(.1031,.11369,.13787));u+=dot(u,u.yzx+19.19);return fract((u.x+u.y)*u.z);}
    float lineAA(float x,float w,float aa){return (1.-smoothstep(w-aa,w+aa,abs(x)))*min(1.,1.8*w/aa);}
    `+sh.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 N=normalize(normal*mat3(viewMatrix));
    vec3 ray=normalize(cw-cameraPosition);
    vec2 grid=windowUV,cell=fract(grid),id=floor(grid);
    vec2 aa=max(fwidth(grid)*.55,vec2(.001));
    float rnd=seed2(id+1.82);
    float front=clamp(-dot(ray,N),.04,1.);
    vec3 axis=normalize(vec3(N.z+.0002,0.,-N.x));
    vec2 ripple=sin(cell*6.28318)*(.003+.003*rnd);
    vec3 R=reflect(ray,normalize(N+ripple.x*axis+vec3(0.,ripple.y,0.)));
    vec2 skyUV=vec2(atan(R.z,R.x)*.159155+.5,asin(clamp(R.y,-1.,1.))*.31831+.5);
    vec3 rawSky=texture2D(localSky,skyUV).rgb;
    // 낮에는 화면의 하늘과 같은 파란 농담과 구름을 비춘다(scene.js addSky)
    float whiteSky=smoothstep(.52,.86,min(rawSky.r,rawSky.g)/max(rawSky.b,.001))*smoothstep(.02,.20,R.y);
    vec3 fairSky=mix(mix(vec3(.36,.60,.92),vec3(.070,.205,.56),pow(clamp(R.y,0.,1.),.55)),vec3(.70,.76,.84),whiteSky*.7);
    vec3 skyCol=mix(mix(atmos*.74,rawSky*sunEnergy,smoothstep(.035,.43,R.y)),mix(atmos*.8,fairSky,smoothstep(0.,.16,R.y)),1.-smoothstep(0.,.35,nightLevel));
    vec3 proxy=mix(atmos*vec3(.23,.28,.29),skyCol,smoothstep(-.21,.2,R.y));
    float local=readyProbe*(1.-smoothstep(180.,422.,distance(cw,probePos)));
    vec3 proj=normalize(R*clamp((cw.y+12.)/max(.06,-R.y),48.,220.)+cw-probePos);
    vec3 mirror=mix(proxy,textureCube(districtMap,proj,.12).rgb,local*(1.-smoothstep(.08,.41,R.y)));
    vec4 real0=faceSample(paneView0,panePlane0,paneRect0,paneMix0,N,cw,ripple);
    vec4 real1=faceSample(paneView1,panePlane1,paneRect1,paneMix1,N,cw,ripple);
    float direct=max(real0.a,real1.a);
    mirror=mix(mix(mirror,real1.rgb,real1.a),real0.rgb,real0.a);
    // 창 번호가 왼쪽에서 오른쪽으로 매겨졌는지. 거꾸로면 방과 창틀의 좌우를 뒤집는다
    float turn=${mode===1||mode===3?'1.':'dot(dFdx(cw),axis)*dFdx(grid.x)+dot(dFdy(cw),axis)*dFdy(grid.x)<0.?-1.:1.'};
    vec2 slope=vec2(dot(ray,axis)*turn,ray.y)/front;
    // 창 세 칸이 방 하나. 1층은 로비, 위층은 권역에 맞는 방이 들어간다.
    float FH=${mode===3?'3.12':mode===2?'clamp(floor(fwidth(cw.y)/max(fwidth(grid.y),1e-6)*10.+.5)*.1,2.4,4.4)':'3.94'},base=cw.y-cell.y*FH,range=distance(cw,cameraPosition);
    float plainPane=0.,guest=0.,crown=0.,stair=0.,cosy=0.,coated=${mode===2?'step(3.4,FH)*step(7.,cw.y)':'0.'};
    #ifdef USE_COLOR
    plainPane=step(2.6,vColor.r);
    ${mode===1?`coated=step(1.6,vColor.b)*(1.-plainPane)*step(7.,cw.y);   // 진한 푸른색을 준 유리는 고층 타워
    guest=step(2.4,vColor.g)*step(vColor.g,3.4)*coated;crown=step(3.4,vColor.g);   // 초록 값 2.4~3.4 는 호텔 객실, 그 위는 뒤가 트인 옥상 유리벽`:mode===3?`crown=step(3.4,vColor.g);stair=crown*step(1.5,vColor.b);cosy=step(1.4,vColor.r)*(1.-plainPane);   // 계단실: 집 안을 그리지 않는다`:''}
    #endif
    float bars=1.-plainPane;
    float ground=1.-step(zoneKind>3.5?6.2:2.2,base),lobby=${mode===3?'0.':'ground'};
    float wide=mix(3.,4.,lobby*step(3.3,FH)),pick=seed2(vec2(floor(grid.x/wide)+3.1,id.y+7.7${mode===2?'':'+11.*floor(dot(N.xz,cw.xz)*.25+.37)'})),office=seed2(vec2(floor(grid.x/wide),id.y+2.4));
    float kind=${mode===3?'pick<.42?9.:pick<.72?10.:pick<.87?12.:14.':`lobby>.5?(pick<.5?6.:7.):zoneKind<.5?floor(pick*3.99):zoneKind<1.5?(pick<.7?4.+step(.35,pick):floor(pick*9.)-6.):zoneKind<2.5?(pick<.6?8.:pick<.8?3.:1.):zoneKind<3.5?(pick<.5?3.:7.):(pick<.6?3.:1.)`};
    if(guest>.5)kind=12.+floor(pick*3.99);   // 침실 네 가지
    vec3 look=vec3(dot(ray,axis)*turn,ray.y,front);
    vec3 inside=roomView(vec2(fract(grid.x/wide),cell.y),look,vec3(1.81*wide,FH,mix(6.,8.,lobby)),kind,step(.5,fract(pick*7.3)),aa.x/.55/wide);
    float blind=(1.-lobby)*step(.76,rnd)*smoothstep(.39+.36*office,.43+.36*office,cell.y+.041*slope.y);
    float mesh=mix(.71,.42+.58*smoothstep(.2,.55,fract((cell.y+.041*slope.y)*27.)),1.-smoothstep(.01,.044,aa.y));
    float lit=max(lobby,step(${mode===3?'.45-.33*cosy':'.30'},office)*(.55+.45*rnd));
    lit=mix(lit,step(.44,office)*(.62+.38*office),guest);
    vec3 warmth=${mode===3?'vec3(1.,.72,.45)':'mix(vec3(1.,.80,.58),vec3(.95,.96,1.),office)'};
    // 객실 커튼: 방 양쪽에 걷혀 있거나 거의 닫혀 있다. 켜진 방의 커튼은 은은하게 비친다
    float side=abs(fract(grid.x/wide)*2.-1.),hang=${mode===3?'step(.38,fract(pick*5.7))':'guest'},shut=hang*smoothstep(-.012,.012,side-mix(.80,.16,step(${mode===3?'.74':'.66'},${mode===3?'fract(pick*9.1)':'pick'})*(.55+.45*rnd)));
    float fold=mix(.86,.72+.28*sin(grid.x*41.),1.-smoothstep(.01,.05,aa.x));
    warmth=mix(warmth,vec3(1.,.74,.47),guest);blind*=1.-hang;
    inside=mix(inside,vec3(.50,.51,.49)*mesh,blind*.92);
    inside=mix(inside,vec3(.62,.58,.51)*fold,shut*.94);
    inside*=mix(mix(vec3(1.),vec3(1.06,1.,.90),lit)*(.27+mix(.24,.38,lobby)*lit),warmth*(.012+.022*coated*(.5+office)+lit*mix(.62,.80,lobby)),nightLevel);
    inside=mix(inside,atmos*vec3(.50,.56,.60)*(.62+.3*rnd),crown);
    // 계단실: 짙은 유리 뒤로 비스듬한 계단참 그림자, 밤에는 층마다 다른 불빛
    if(stair>.5)inside=vec3(.050,.062,.072)*(1.-.7*nightLevel)*(.75+.5*step(.5,cell.y))+nightLevel*vec3(1.,.84,.60)*.11*(.45+.55*cell.y)*step(.42,seed2(vec2(id.y,4.2)));
    float close=(1.-smoothstep(30.,170.,range))*(1.-crown);
    float rim=mix(.36,.52,direct)+.43*pow(1.-front,3.);
    rim=mix(min(.94,rim+.17),rim,smoothstep(0.,.35,nightLevel));
    rim*=.93+.14*rnd;
    // 가까이서 똑바로 보면 하늘빛이 걷히고 안이 들여다보인다
    rim=mix(rim,min(rim,.10+.62*pow(1.-front,2.6)+.05*rnd),close*mix(mix(.80,.42,coated),.94,lobby));
    rim=mix(rim,min(.92,rim*(.86+.34*rnd)+.05),coated);   // 코팅 유리는 장마다 비치는 정도가 다르다
    rim*=1.-.62*stair;
    vec3 color=mirror*mix(vec3(.72,.81,.84),vec3(.86,.91,.92),rnd)*rim+inside*vec3(.90,.97,.98)*(1.-rim*.66);
    // 고층 타워: 바닥판과 천장 속을 가리는 불투명 띠, 군데군데 여닫는 환기창
    if(coated>.5){
     float upper=smoothstep(.835-aa.y,.835+aa.y,cell.y),lower=1.-smoothstep(.115-aa.y,.115+aa.y,cell.y),band=max(upper,lower);
     vec3 opaque=vec3(.040,.066,.098)*(.82+.36*rnd)*(1.-.88*nightLevel)+mirror*vec3(.80,.90,.98)*(.30+.45*pow(1.-front,3.));
     color=mix(color,opaque,band*.96);
     color+=.10*vec3(.8,.9,1.)*(lineAA(cell.y-.835,.005,aa.y)+lineAA(cell.y-.115,.005,aa.y))*(1.-nightLevel);
     vec2 vent=abs(cell-vec2(.5,.33))-vec2(.44,.185);float vl=lineAA(max(vent.x*1.81,vent.y*FH),.022,max(aa.x*1.81,aa.y*FH))*step(.84,seed2(id+9.3));
     color=mix(color,vec3(.030,.040,.050)*(1.-.8*nightLevel)+mirror*.06,vl*.9);
    }
    float relief=.09*(1.-smoothstep(.02,.09,aa.x));
    vec2 push=clamp(slope*relief/vec2(1.81,FH),-.16,.16);
    vec2 face=fract(grid-push+.5)-.5;               // 뚜껑이 보이는 자리
    vec2 lo=min(cell-push,cell),hi=max(cell-push,cell);
    float vCap=lineAA(face.x,.019,aa.x),hCap=lineAA(face.y,${mode===0?'.022':'.030'},aa.y);
    // 뚜껑과 유리 사이의 옆면
    float vSide=step(lo.x,0.)*step(0.,hi.x)+step(lo.x,1.)*step(1.,hi.x),hSide=step(lo.y,0.)*step(0.,hi.y)+step(lo.y,1.)*step(1.,hi.y);
    float slab=lineAA(min(cell.y,1.-cell.y),${mode===0?'.024':'.070'},aa.y),transom=lineAA(cell.y-.76,.010,aa.y);
    vec2 inset=min(cell,1.-cell)*vec2(1.81,FH);
    color*=1.-.38*close*(1.-smoothstep(0.,.20,min(inset.x,inset.y)))*(1.-plainPane);   // 틀이 유리에 드리우는 그늘
    vec3 frameC=mix(vec3(.050,.060,.070),vec3(.006,.008,.011),nightLevel);
    color=mix(color,frameC*.8+mirror*.05,max(slab,transom)*.92*bars);
    color=mix(color,frameC*.45,clamp(max(vSide,hSide),0.,1.)*step(.001,relief)*.94*bars);
    color=mix(color,frameC*(1.25+.5*max(0.,N.y+.6))+mirror*.10,max(vCap,hCap)*.96*bars);
    color+=lineAA(face.x-.015,.003,aa.x)*vec3(.12,.135,.145)*(1.-.92*nightLevel)*step(.001,relief)*bars;
    outgoingLight=mix(outgoingLight,color,.947);
    #include <opaque_fragment>`)
  }
  mat.userData.glass=true
  return mat
 }
 return {stone,clad,weather,alloy,floor,lights,glaze,near,stats,glass:glaze(mat(.2,.33),1),home:glaze(mat(.2,.33),3),tower:glaze(mat(.2,.33),2),capture}
}

