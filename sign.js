import * as T from './vendor/three.module.min.js'
import outlines from './assets/lettering.js'

// Unit cap height. Reuse the same bevelled channel letters on both elevations.
export function lettering(title='AI DATA CENTER',alphabet=outlines){
 const letters=[],caps=[],returns=[]
 let pen=0,prev=''
 for(const char of title){
  if(char===' '){pen+=.45;prev=char;continue}
  const path=new T.ShapePath()
  for(const [op,...args] of alphabet[char]){
   if(op===4)path.currentPath.closePath()
   else path[['moveTo','lineTo','quadraticCurveTo','bezierCurveTo'][op]](...args)
  }
  const g=new T.ExtrudeGeometry(path.toShapes(),{curveSegments:5,steps:1,depth:70,bevelSize:4,bevelThickness:4,bevelSegments:1})
  g.computeBoundingBox()
  // Tighten the two sloping pairs while keeping window-to-window spacing even.
  if(prev+char==='AT'||prev+char==='TA')pen-=.12
  const bounds=g.boundingBox
  const scale=1/(bounds.max.y-bounds.min.y)
  g.translate(-bounds.min.x,-bounds.min.y,-bounds.min.z)
  g.scale(scale,scale,scale)
  g.translate(pen,0,0)
  pen=g.boundingBox.max.x+.155
  letters.push(g)
  prev=char
 }
 const xyz=[],normals=[]
 for(const letter of letters){
  const base=xyz.length/3
  xyz.push(...letter.attributes.position.array)
  normals.push(...letter.attributes.normal.array)
  for(const {start,count,materialIndex} of letter.groups){
   const part=materialIndex===0?caps:returns
   for(let i=start;i<start+count;i++)part.push(base+i)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 g.setIndex(caps.concat(returns))
 g.addGroup(0,caps.length,0)
 g.addGroup(caps.length,returns.length,1)
 g.center()
 g.translate(0,0,-g.boundingBox.min.z)
 return g
}
