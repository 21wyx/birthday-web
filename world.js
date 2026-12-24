import * as T from 'three'
import {CONFIG as C} from './config.js'
export const scene=new T.Scene(), camera=new T.PerspectiveCamera(62,1,.035,130)
export const home=new T.Group(),city=new T.Group(),targets=[],walls=[],ticks=[]
scene.add(home,city)
export let root=home
export const setRoot=r=>root=r
export const pi=Math.PI
const cube=new T.BoxGeometry(),ball=new T.DodecahedronGeometry(.5),flat=new T.PlaneGeometry()
const mats=new Map()
export function mesh(g,x,y,z,w,h,d,c,parent=root){
 const surface=typeof c==='object'&&'color' in c
 const key=surface?0xffffff:c
 if(!mats.has(key))mats.set(key,key.isTexture?new T.MeshBasicMaterial({map:key,side:T.DoubleSide}):typeof key==='string'?new T.MeshBasicMaterial({color:key}):new T.MeshLambertMaterial({color:key,flatShading:true}))
 const m=new T.Mesh(g,mats.get(key))
 if(surface)m.userData.finish=c
 m.scale.set(w,h,d);m.position.set(x,y,z);parent.add(m);return m
}
export const box=(...a)=>mesh(cube,...a), orb=(...a)=>mesh(ball,...a)
export function cyl(x,y,z,r,h,c,n=12,top=1,parent=root){
 return mesh(new T.CylinderGeometry(top,1,1,n),x,y,z,r,h,r,c,parent)
}
export function group(x,y,z,parent=root){
 const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g
}
export function block(x,z,w,d,enabled=()=>true){walls.push({root,x,z,w,d,enabled})}
export function solid(x,y,z,w,h,d,c){block(x,z,w,d);return box(x,y,z,w,h,d,c)}
export function target(x,y,z,label,run,enabled=()=>true){targets.push({root,pos:new T.Vector3(x,y,z),label,run,enabled})}
export function paint(w,h,draw){
 const a=document.createElement('canvas');a.width=w;a.height=h;draw(a.getContext('2d'),w,h)
 const t=new T.CanvasTexture(a);t.colorSpace=T.SRGBColorSpace;return t
}
export function tag(s,x,y,z,w,h,bg='#533431',ink='#ffedc0',parent=root){
 const t=paint(512,Math.round(512*h/w),(a,W,H)=>{
 a.fillStyle=bg;a.fillRect(0,0,W,H);a.fillStyle=ink;a.font='bold '+Math.min(H*.72,450/s.length)+'px sans-serif';a.textAlign='center';a.textBaseline='middle';a.fillText(s,W/2,H/2)
 })
 return mesh(flat,x,y,z,w,h,1,t,parent)
}
const glow=paint(128,128,a=>{
 const g=a.createRadialGradient(64,64,0,64,64,64)
 ;['#ffffffff','#ffbf6560','#ff9a3000'].forEach((c,i)=>g.addColorStop([0,.22,1][i],c))
 a.fillStyle=g;a.fillRect(0,0,128,128)
})
const halo=new T.SpriteMaterial({map:glow,blending:T.AdditiveBlending,depthWrite:false,transparent:true})
export function lamp(x,y,z,size=1,power=0,parent=root){
 const s=new T.Sprite(halo);parent.add(s);s.position.set(x,y,z);s.scale.setScalar(size)
 orb(x,y,z,.095,.12,.095,'#fff6bc',parent)
 if(power){const l=new T.PointLight(0xffaa51,power,6);parent.add(l);l.position.copy(s.position)}
 return s
}
// Tiled noise keeps the cloud banks continuous across the back of the dome.
const pixels=new Uint8Array(256*256)
for(let i=0;i<pixels.length;i++)pixels[i]=Math.random()*256
const noise=new T.DataTexture(pixels,256,256,T.RedFormat)
noise.minFilter=noise.magFilter=T.LinearFilter
noise.wrapS=noise.wrapT=T.RepeatWrapping
noise.needsUpdate=true
export const skyDetail={value:true}
export function sky(parent,night){
 const dome=new T.Mesh(new T.SphereGeometry(97,48,32),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{noiseMap:{value:noise},night:{value:night},detail:skyDetail},
 vertexShader:`varying vec3 dir;
 void main(){
 dir=position-cameraPosition;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
 fragmentShader:`varying vec3 dir;
 uniform sampler2D noiseMap;
 uniform bool night,detail;
 float cloud(vec2 p){
 return dot(vec4(texture2D(noiseMap,p).r,texture2D(noiseMap,2.1*p).r,
 texture2D(noiseMap,4.3*p).r,texture2D(noiseMap,9.1*p).r),vec4(.47,.29,.16,.08));
 }
 void main(){
 vec3 v=normalize(dir);
 vec3 source=normalize(night?vec3(.54,.48,-1.):vec3(-.29,.466,-1.));
 float r=length(v-source);
 float h=smoothstep(.13,night?.56:.78,v.y);
 vec3 c=night?mix(vec3(.124,.064,.24),vec3(.002,.006,.041),pow(h,.55))
 :mix(vec3(1.3,.36,.112),vec3(.059,.071,.239),h);
 c+=night?vec3(.0,.045,.166)*exp(-abs(v.y-.35)*9.):vec3(.38,.057,.09)*exp(-abs(v.y-.43)*9.);
 vec3 tint=night?vec3(.32,.64,1.):vec3(1.,.49,.129);
 c+=tint*((night?.26:1.45)*exp(-r*6.)+1.5*exp(-r*28.));
 vec2 uv=v.xz/(max(.06,v.y)+.09)*vec2(.023,.055);
 float n=detail?cloud(uv):0.;
 float bank=smoothstep(.52,.76,n)*smoothstep(.08,.29,v.y)*(1.-smoothstep(.52,.92,v.y));
 vec3 clouds=night?vec3(.062,.11,.24):vec3(.32,.108,.184);
 clouds+=tint*exp(-r*3.)*(.35+2.*(1.-smoothstep(.53,.69,n)));
 // Keep the disk circular near the edge of a wide field of view.
 vec3 eye=mat3(viewMatrix)*v,body=mat3(viewMatrix)*source;
 float d=length(eye.xy/eye.z-body.xy/min(body.z,-.01));
 float disc=night?.051:.071;
 vec3 light=night?vec3(1.,1.09,1.15)*(detail?.49+cloud(v.xy*.71):1.):vec3(6.,3.7,1.6);
 if(body.z<0.)c=mix(c,light,1.-smoothstep(disc-.001,disc+.001,d));
 c=mix(c,clouds,bank*(night?.36:.78));
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`
 }))
 parent.add(dome)
 for(let layer=0;layer<3;layer++){
 const radius=64-layer*10
 const ridge=new T.CylinderGeometry(radius,radius,1,320,1,true)
 const {position}=ridge.attributes,colors=[]
 const peak=new T.Color((night?[0x4f5287,0x343970,0x192955]:[0xda787f,0x925675,0x493663])[layer])
 const haze=new T.Color(night?0x545f98:0xffad74)
 for(let i=0;i<position.count;i++){
 const a=Math.atan2(position.getX(i),position.getZ(i))+layer*1.3
 const h=(night?.33:.39)-.077*layer+.061*Math.sin(5*a)+.035*Math.sin(13*a)+.019*Math.cos(37*a)+.009*Math.sin(81*a)
 const top=position.getY(i)>0
 position.setY(i,top?radius*h:-2)
 colors.push(...(top?peak:haze).toArray())
 }
 ridge.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 parent.add(new T.Mesh(ridge,new T.MeshBasicMaterial({side:T.BackSide,vertexColors:true})))
 }
}
// Batch repeated static geometry by material.
export function batch(r){
 const sets=new Map()
 for(const o of r.children)if(o.isMesh&&(o.geometry===cube||o.geometry===ball)){
 if(!sets.has(o.material))sets.set(o.material,[])
 sets.get(o.material).push(o)
 }
 for(const [mat,items] of sets)for(const g of [cube,ball]){
 const list=items.filter(o=>o.geometry===g)
 if(list.length<4)continue
 const m=new T.InstancedMesh(g,mat,list.length)
 list.forEach((o,i)=>{o.updateMatrix();m.setMatrixAt(i,o.matrix);r.remove(o)})
 r.add(m)
 }
}
export const manager=new T.LoadingManager()
const textures=new T.TextureLoader(manager)
export const photos=C.cities.map(({photo},i)=>{
 if(photo){const t=textures.load(photo);t.colorSpace=T.SRGBColorSpace;return t}
 return paint(480,320,(a,w,h)=>{
 a.fillStyle=['#efad83','#80c9ca','#faa888','#afb0d3','#75b8da'][i];a.fillRect(0,0,w,h)
 a.fillStyle='#fff2b1';a.beginPath();a.arc(330,92,44,0,2*pi);a.fill()
 for(let j=0;j<3;j++){a.fillStyle=['#79929f','#466879','#264459'][j];a.beginPath();a.moveTo(0,h)
 for(let x=0;x<=480;x+=40)a.lineTo(x,145+j*46+Math.sin(x*.022+i+j)*33)
 a.lineTo(w,h);a.fill()}
 for(const x of [210,266]){a.fillStyle='#182b42';a.beginPath();a.arc(x,204,22,0,7);a.fill();a.fillRect(x-24,224,48,80)}
 a.fillStyle='white';a.font='18px sans-serif';a.fillText(C.sample,16,298)
 })
})
export const picture=(i,x,y,z,w)=>mesh(flat,x,y,z,w,w*.667,1,photos[i])

// Finishes use one repeat per physical tile, independent of mesh size.
const finishes=new Map()
const hypbr={
 floor:{folder:'oak_wood_planks',tile:1.2},
 oak:{folder:'oak_veneer_light',tile:1.2},
 plaster:{folder:'beige_wall_001',tile:3},
 linen:{folder:'waffle_cotton_linen',tile:.42},
 cotton:{folder:'cotton_jersey',tile:.2636},
 sofaOat:{folder:'waffle_oat',tile:.28},
 boucle:{folder:'wool_boucle',tile:.315},
 velvet:{folder:'velour_velvet',tile:.284},
 waffle:{folder:'waffle_pique_cotton',tile:.28},
 waffleRust:{folder:'waffle_rust',tile:.28},
 wool:{folder:'poly_wool_herringbone',tile:.27},
 walnut:{folder:'black_walnut_veneer_01',tile:1},
 steel:{folder:'brushed_anodized_plate',tile:.6,roughness:.4,metalness:.48},
 sandstone:{folder:'red_sandstone_ashlar',tile:1.6,standIn:0xc58562},
 paving:{folder:'sandstone_flagstone_patio',tile:1.6,standIn:0xd5ad83},
 moss:{folder:'cushion_moss',tile:1.2,standIn:0x66813e},
 gold:{folder:'brushed_satin_brass',tile:.8,roughness:.36,metalness:.55,standIn:0xffbc4f}
}
let pendingCity=[]
export function warmCity(){
 if(!pendingCity)return
 const pending=pendingCity
 pendingCity=null
 for(const [material,kind] of pending)applyPBR(material,kind)
}
export function applyPBR(material,kind){
 const surface=hypbr[kind]
 if(surface.standIn){
 material.color.set(surface.standIn)
 if(pendingCity){pendingCity.push([material,kind]);return}
 }
 if(!surface.maps){
 surface.maps=Promise.all(['albedo_delit','normal','orm'].map(async name=>{
 const map=await textures.loadAsync('./models/hypbr/'+surface.folder+'/'+name+'.webp')
 if(name==='albedo_delit')map.colorSpace=T.SRGBColorSpace
 map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8
 return map
 }))
 }
 surface.maps.then(([map,normalMap,orm])=>{
 Object.assign(material,{map,normalMap,aoMap:material.aoMap??orm,roughnessMap:orm,metalnessMap:orm,
 roughness:kind==='steel'?1.6:1,metalness:surface.metalness??1})
 if(surface.standIn)material.color.set(0xffffff)
 if(kind==='linen')material.color.multiplyScalar(1.85)
 material.needsUpdate=true
 }).catch(error=>console.warn(surface.folder,error))
}
export function pbrMaterial(kind,opts={}){
 const material=new T.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:0,...opts})
 applyPBR(material,kind)
 return material
}
export function finish(kind,color=0xffffff){
 if(hypbr[kind])return {kind,color,tile:hypbr[kind].tile,roughness:hypbr[kind].roughness,metalness:hypbr[kind].metalness}
 if(!finishes.has(kind)){
 const tile={oak:1.18,ceiling:2.5,plaster:1.6,slate:1.7,paper:.32,stone:1.2,grass:2.4}
 const map=paint(512,512,(a,w,h)=>{
 const rand=T.MathUtils.seededRandom
 const fill=(c,x=0,y=0,b=w,d=h)=>{a.fillStyle=c;a.fillRect(x,y,b,d)}
 fill('#f1efeb')
 if(kind==='oak'||kind==='ceiling'){
 const rows=kind==='oak'?1:10
 for(let j=0;j<rows;j++){
 const y=j*h/rows,H=h/rows,cut=rand()*w
 fill('rgba(83,44,29,'+rand()*.12+')',0,y,w,H)
 if(rows>1){
 fill('#6e5445',0,y,w,2);fill('#ffffff',0,y+2,w,1)
 fill('#866453',cut,y,2,H);fill('#5a352612',cut,y,w-cut,H)
 }
 for(let i=0;i<1050/rows;i++){
 const x=rand()*w,v=y+rand()*H
 a.strokeStyle=rand()<.5?'#723b222c':'#ffffff70';a.lineWidth=.4+rand()*1.35
 a.beginPath();a.moveTo(x,v);a.bezierCurveTo(x+25,v-2,x+58,v+3,x+105,v);a.stroke()
 }
 }
 }else if(kind==='slate'){
 fill('#685966')
 for(let j=0;j<8;j++)for(let i=-1;i<9;i++){
 const x=(i+j%2*.5)*64,y=j*64
 const g=a.createLinearGradient(0,y,0,y+62)
 g.addColorStop(0,'#a59a9a');g.addColorStop(1,'#fef6ea')
 fill(g,x+1,y,61,60);fill('#ffffff88',x+1,y,3,60)
 fill('rgba(20,12,23,'+rand()*.16+')',x+1,y,61,60)
 }
 }else if(kind==='grass'){
 fill('#a8adb4')
 for(let i=0;i<23000;i++){
 const x=rand()*w,y=rand()*h
 a.strokeStyle=['#41544488','#fff9cdaa','#899967aa'][i%3]
 a.lineWidth=1+rand()*2;a.beginPath();a.moveTo(x,y);a.lineTo(x+rand()*8-4,y-rand()*10);a.stroke()
 }
 }else if(kind==='stone'||kind==='plaster'){
 for(let i=0;i<3000;i++){
 const r=rand()*22
 fill(i%2?'#806c5a09':'#ffffff28',rand()*w,rand()*h,r,r*.6)
 }
 }
 const data=a.getImageData(0,0,w,h),p=data.data
 const strength=kind==='stone'?42:24
 for(let i=0;i<p.length;i+=4){
 const n=(rand()-.5)*strength
 p[i]+=n;p[i+1]+=n;p[i+2]+=n
 }
 a.putImageData(data,0,0)
 })
 map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4
 const relief={oak:.017,stone:.036,plaster:.014,slate:.044}[kind]
 finishes.set(kind,{map,tile:tile[kind],roughness:kind==='oak'?.5:.9,relief})
 }
 return {...finishes.get(kind),color}
}

// Bake static pieces by finish. Hinges have their own local batches.
export function bake(parent){
 parent.updateWorldMatrix(true,true)
 const inverse=parent.matrixWorld.clone().invert(),buckets=new Map(),pieces=[]
 const point=new T.Vector3(),normal=new T.Vector3(),tint=new T.Color()
 parent.traverse(o=>{
 if(!o.isMesh||!o.userData.finish)return
 const f=o.userData.finish,key=f.kind??f.map??f.roughness??(f.unlit?'light':'plain')
 if(!buckets.has(key))buckets.set(key,{f,position:[],normal:[],color:[],uv:[],index:[]})
 const b=buckets.get(key),offset=b.position.length/3
 const matrix=new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld)
 const normals=new T.Matrix3().getNormalMatrix(matrix)
 const {position,normal:n,uv}=o.geometry.attributes
 tint.set(f.color)
 for(let i=0;i<position.count;i++){
 point.fromBufferAttribute(position,i);normal.fromBufferAttribute(n,i)
 if(f.kind==='linen'&&o.geometry.type==='PlaneGeometry'){
 // Follow the fabric across a fold instead of switching projection axes at its lip.
 const {width,height}=o.geometry.parameters
 b.uv.push(uv.getX(i)*width/f.tile,uv.getY(i)*height/f.tile)
 }else if(f.tile&&o.geometry.type==='CylinderGeometry'&&Math.abs(normal.y)<.99){
 b.uv.push(uv.getX(i)*2*pi*o.scale.x/f.tile,uv.getY(i)*o.scale.y/f.tile)
 }else if(f.tile){
 const x=Math.abs(normal.x),y=Math.abs(normal.y),z=Math.abs(normal.z)
 const u=x>y&&x>z?point.z*o.scale.z:point.x*o.scale.x
 const v=y>x&&y>z?point.z*o.scale.z:point.y*o.scale.y
 if(f.turn)b.uv.push(v/f.tile,u/f.tile)
 else b.uv.push(u/f.tile,v/f.tile)
 }else if(f.map)b.uv.push(uv.getX(i),uv.getY(i))
 point.applyMatrix4(matrix);normal.applyNormalMatrix(normals)
 b.position.push(point.x,point.y,point.z);b.normal.push(normal.x,normal.y,normal.z)
 b.color.push(tint.r,tint.g,tint.b)
 }
 const index=o.geometry.index
 for(let i=0;i<(index?index.count:position.count);i++)b.index.push(offset+(index?index.getX(i):i))
 pieces.push(o)
 })
 for(const o of pieces)o.removeFromParent()
 for(const {f,position,normal,color,uv,index} of buckets.values()){
 const geometry=new T.BufferGeometry()
 geometry.setIndex(index)
 for(const [name,values] of Object.entries({position,normal,color,uv}))
 if(values.length)geometry.setAttribute(name,new T.Float32BufferAttribute(values,name==='uv'?2:3))
 const options={vertexColors:true}
 if(f.map)options.map=f.map
 if(f.relief)Object.assign(options,{bumpMap:f.map,bumpScale:f.relief,roughnessMap:f.map})
 const material=f.unlit?new T.MeshBasicMaterial({...options,toneMapped:false}):
 new T.MeshStandardMaterial({...options,roughness:f.roughness??.78,metalness:f.metalness??0})
 if(f.kind)applyPBR(material,f.kind)
 const m=new T.Mesh(geometry,material)
 m.castShadow=m.receiveShadow=!f.unlit
 parent.add(m)
 }
}
