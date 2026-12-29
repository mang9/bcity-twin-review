import * as T from './vendor/three.module.min.js'

// 화면 전체의 사실감을 맡는다.
// 1) 건물 사이와 땅에 닿는 곳의 음영: tools/ambient.py 가 만든 높이별 하늘 비율(0, 7, 20, 48 m)
// 2) 필름에 가까운 색 보정: 어두운 곳은 차분히 눌러 주고 밝은 곳은 따뜻하게, 과한 채도는 덜어 낸다
// three.js 기본 재질의 공통 조각을 한 번만 고치므로 재질마다 따로 넣을 필요가 없다.
let ready=false
export function atmosphere(load){
 if(ready)return
 ready=true
 const map=load('districts/ambient.webp?v=7')
 map.flipY=false;map.colorSpace=T.NoColorSpace;map.wrapS=map.wrapT=T.ClampToEdgeWrapping
 map.premultiplyAlpha=false
 map.clone=()=>map       // 재질별 유니폼을 복제할 때 같은 텍스처를 나눠 쓴다
 for(const id of ['physical','standard','lambert','phong'])T.ShaderLib[id].uniforms.cityAmbient={value:map}
 const S=T.ShaderChunk
 S.common+='\nvarying vec3 vCityWorld;\n'
 S.project_vertex+=`
  vec4 cityLocal=vec4(transformed,1.);
  #ifdef USE_INSTANCING
   cityLocal=instanceMatrix*cityLocal;
  #endif
  vCityWorld=(modelMatrix*cityLocal).xyz;`
 S.aomap_pars_fragment+='\nuniform sampler2D cityAmbient;\n'
 // 빛을 받지 않는 재질(계획도, 권역 색)에는 음영 자료가 연결되지 않아 자기 그림을 음영으로 읽는다. 그래서 뺀다
 S.aomap_fragment+=`
  #if defined(STANDARD)||defined(LAMBERT)||defined(PHONG)
  {
   vec3 gn=normalize(cross(dFdx(vCityWorld),dFdy(vCityWorld)));
   if(dot(gn,cameraPosition-vCityWorld)<0.)gn=-gn;
   float wall=1.-smoothstep(.35,.8,abs(gn.y));
   vec2 at=(vCityWorld.xz+gn.xz*wall*2.6-vec2(-900.,-1100.))/vec2(2300.,2760.);
   vec4 sky4=texture2D(cityAmbient,at);
   float yy=max(0.,vCityWorld.y);
   float seen=mix(mix(mix(mix(sky4.r,sky4.g,smoothstep(0.,7.,yy)),sky4.b,smoothstep(7.,20.,yy)),sky4.a,smoothstep(20.,48.,yy)),1.,smoothstep(48.,95.,yy));
   seen=mix(seen,clamp(seen/.60,0.,1.),wall);
   vec2 inside=step(vec2(0.),at)*step(at,vec2(1.));
   seen=mix(1.,seen,inside.x*inside.y);
   float shade=mix(.46,1.,smoothstep(.12,1.,seen));
   shade*=1.-wall*.26*exp(-yy*.55);
   reflectedLight.indirectDiffuse*=shade;
   reflectedLight.indirectSpecular*=mix(.35,1.,shade);
   reflectedLight.directDiffuse*=mix(.80,1.,shade);
  }
  #endif`
 const name='vec3 ACESFilmicToneMapping( vec3 color ) {'
 if(!S.tonemapping_pars_fragment.includes(name))return console.warn('색 보정 자리를 찾지 못했습니다')
 // 같은 이름으로 감싸면 화면, 반사, 첫 화면 그림이 모두 같은 색을 쓴다.
 S.tonemapping_pars_fragment=S.tonemapping_pars_fragment.replace(name,'vec3 ACESBase( vec3 color ) {')
  .replace('vec3 NeutralToneMapping(',`vec3 ACESFilmicToneMapping( vec3 color ) {
   vec3 c=clamp(ACESBase(color),0.,1.);
   vec3 g=pow(c,vec3(1./2.2));
   g=mix(g,g*g*(3.-2.*g),.34);
   float l=dot(g,vec3(.2126,.7152,.0722));
   // 형광빛으로 뜨는 초록을 눌러 실제 여름 숲의 올리브색으로 돌린다
   float neon=clamp((g.g-max(g.r,g.b))*7.,0.,1.);
   // 기준 영상(4K 원본)의 나무와 풀: 중간 밝기 53~74, 붉은 기 .87, 푸른 기 .72
   g=mix(g,vec3(l)*vec3(.855,.945,.775),neon*.66);
   // 유리와 물의 파랑이 물감처럼 뜨지 않게 한다
   float vivid=clamp((g.b-max(g.r,g.g))*3.,0.,1.)*(1.-smoothstep(.45,.75,l));
   g=mix(g,vec3(l)*vec3(.93,1.,1.12),vivid*.42);
   g=mix(vec3(l),g,1.05);
   g*=mix(vec3(1.,.995,1.),vec3(1.022,1.004,.972),smoothstep(.12,.78,l));
   return pow(clamp(g,0.,1.),vec3(2.2));
  }
  vec3 NeutralToneMapping(`)
}
