import * as T from 'three'
import {GLTFLoader} from './vendor/jsm/loaders/GLTFLoader.js'
import {play} from './audio.js'
import {CONFIG as C} from './config.js'
import {city,camera,root,setRoot,box,orb,cyl,mesh,group,block,tag,lamp,sky,target,ticks,pi,paint,finish,bake,manager,warmCity} from './world.js'

const stone=finish('sandstone'),trim=finish('sandstone',0xac776c),gold=finish('gold')
const paving=finish('paving',0xbeb4bd),moss=finish('moss'),jade=finish('paving',0x438881)
const rand=T.MathUtils.seededRandom
export const gifts=new Set()
export let gate=false
let templeOpen=true
let dust,petals,sun,pondLight
export function cityQuality(level){
 dust.geometry.setDrawRange(0,level===2?145:65)
 petals.count=[0,26,52][level]
 pondLight.visible=level>0
 sun.shadow.needsUpdate=true
}

// Each slot starts with a local stand-in. Loading never owns a collider or a pivot.
const slots=new Map()
export function loadCityModels(){
 if(!slots.size)return
 warmCity()
 const loader=new GLTFLoader(manager),surfaces={sand:stone,shade:trim,brass:gold,jade}
 for(const [name,places] of slots){
 loader.loadAsync('./models/city/'+name+'.glb').then(({scene})=>{
 const lid=new T.Group()
 for(const part of [...scene.children]){
 part.userData.finish=surfaces[part.material.name]
 if(part.name.startsWith('lid'))lid.add(part)
 }
 bake(scene)
 if(name==='chest'){
 bake(lid);lid.position.set(0,-.37,.43)
 }
 for(const [base,hinge] of places){
 base.clear().add(scene.clone())
 if(hinge)hinge.clear().add(lid.clone())
 }
 sun.shadow.needsUpdate=true
 }).catch(error=>console.warn(name,error))
 }
 slots.clear()
}

// A cupped blade with a pointed tip, shared by all three whorls.
function lotusGeometry(){
 const g=new T.BufferGeometry(),v=[],colors=[],index=[]
 for(let i=0;i<=24;i++)for(let j=0;j<=16;j++){
 const t=i/24,u=j/8-1,w=Math.sin(pi*t)**.72
 v.push(.29*u*w,.17*t+.45*t**3+.07*u*u*w+.012*Math.cos(u*9)*w,t)
 const c=new T.Color(0xa7084a).lerp(new T.Color(0xff5687),t).lerp(new T.Color(0xffdfb4),t**4)
 c.multiplyScalar((.61+.39*Math.cos(2.2*u))*(1+.09*Math.cos(u*22)))
 const rim=t**7+.46*Math.abs(u)**12*t
 c.r+=rim*1.6;c.g+=rim*.72;c.b+=rim*.25
 colors.push(c.r,c.g,c.b)
 const a=i*17+j
 if(i&&j)index.push(a-18,a-1,a,a-18,a,a-17)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(v,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(index);g.computeVertexNormals()
 return g
}
function pond(cityEnv){
 const water=new T.ShaderMaterial({
 uniforms:{time:{value:0},skyMap:{value:cityEnv}},
 vertexShader:`varying vec3 p;
 void main(){vec4 world=modelMatrix*vec4(position,1.);p=world.xyz;gl_Position=projectionMatrix*viewMatrix*world;}`,
 fragmentShader:`varying vec3 p;
 uniform float time;
 uniform sampler2D skyMap;
 #include <cube_uv_reflection_fragment>
 void main(){
 vec2 q=p.xz;
 float r=length(q),t=time*.85;
 float swell=sin(q.x*8.+sin(q.y*7.+t)+t)+cos(q.y*13.-t+q.x*5.);
 float ring=sin(28.*r-t*2.8+.74*swell);
 float wave=sin(54.*q.y+2.7*swell+ring+t);
 vec3 view=normalize(p-cameraPosition);
 float fresnel=pow(1.+view.y,3.);
 vec3 color=mix(vec3(.002,.029,.057),vec3(.006,.215,.19),.48+.13*swell+.09*ring);
 vec3 n=normalize(vec3(.038*swell,1.,.042*wave));
 vec3 reflected=reflect(view,n);
 color+=textureCubeUV(skyMap,reflected,.28).rgb*(.023+.09*fresnel)*vec3(.34,.76,.96);
 // Intersect the reflected ray with the underside of the flower.
 float d=length(q+reflected.xz*.52/max(.09,reflected.y)+.12*swell);
 color=mix(color,vec3(.29,.016,.068),.68*(1.-smoothstep(.48,1.44,d)));
 float glint=smoothstep(.65,1.,wave)*smoothstep(.1,.86,ring);
 color+=vec3(1.,.48,.14)*glint*exp(-2.5*d);
 color+=vec3(.24,.75,.67)*smoothstep(.86,1.,ring)*smoothstep(-.7,1.4,swell)*.17;
 color+=vec3(.16,.36,.37)*smoothstep(.94,1.,wave)*smoothstep(.55,1.4,swell);
 color*=1.-.65*smoothstep(1.91,2.18,r);
 gl_FragColor=vec4(color,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`
 })
 water.envMap=cityEnv
 const surface=new T.Mesh(new T.CircleGeometry(2.21,64),water)
 surface.rotation.x=-pi/2;surface.position.y=.298;city.add(surface)
 ticks.push(t=>water.uniforms.time.value=t)
 const pad=new T.CircleGeometry(1,20,.18,2*pi-.36)
 const veins=paint(128,128,a=>{
 const g=a.createRadialGradient(64,64,0,64,64,64)
 g.addColorStop(0,'#d6dc7c');g.addColorStop(.23,'#559c64')
 g.addColorStop(.92,'#236753');g.addColorStop(1,'#95b55e')
 a.fillStyle=g;a.fillRect(0,0,128,128)
 a.strokeStyle='#e4ed8566'
 for(let i=0;i<19;i++){
 a.translate(64,64);a.rotate(2*pi/19);a.translate(-64,-64)
 a.beginPath();a.moveTo(64,64);a.quadraticCurveTo(60,40,64,5);a.stroke()
 }
 })
 for(let i=0;i<19;i++){
 const a=i*2.4,r=1.31+.58*rand(),s=.13+.19*rand()
 const leaf=mesh(pad,Math.cos(a)*r,.307+i*.001,Math.sin(a)*r,s,s*.85,1,
 {map:veins,color:i%2?0xafffd6:0xffeb9b})
 leaf.rotation.set(-pi/2,0,a)
 }
}

export function ruins(card,saved,save,cityEnv){
 gate=saved.gate
 for(const id of saved.gifts)gifts.add(id)
 setRoot(city);sky(city,false)
 city.add(new T.HemisphereLight(0xb8bffc,0xd78987,1.04))
 sun=new T.DirectionalLight(0xffbc75,3.9)
 sun.position.set(-4,7,-11);city.add(sun)
 sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:.1,far:40})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.025
 sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true
 function model(name,x,y,z,parent=city,hinge){
 const g=group(x,y,z,parent)
 if(!slots.has(name))slots.set(name,[])
 slots.get(name).push([g,hinge])
 return g
 }
 const shadow=paint(128,128,a=>{
 const g=a.createRadialGradient(64,64,0,64,64,64)
 g.addColorStop(0,'#ffffffe0');g.addColorStop(.54,'#ffffff80');g.addColorStop(1,'#ffffff00')
 a.fillStyle=g;a.fillRect(0,0,128,128)
 })
 const shade=new T.MeshBasicMaterial({map:shadow,color:0x24151a,transparent:true,depthWrite:false})
 const plane=new T.PlaneGeometry()
 function contact(x,y,z,w,d){
 const m=new T.Mesh(plane,shade);city.add(m);m.rotation.x=-pi/2
 m.position.set(x,y+.009,z);m.scale.set(w,d,1)
 }
 box(0,-.15,0,60,.3,60,paving)

 function ivy(x,y,z,side=0){
 for(let j=-1;j<=1;j++){
 const n=3+Math.floor(rand()*8)
 for(let i=0;i<n;i++){
 const a=i%2?1:-1
 const u=.15*j+.065*a+.046*Math.sin(i),v=.042*j
 const leaf=orb(x+(side?v:u),y-i*.119,z+(side?u:v),.176,.245,.072,moss)
 leaf.rotation.y=side*pi/2
 leaf.rotation.z=a*.62
 }
 }
 }
 function wall(x,z,w,h,d){
 block(x,z,w,d)
 const along=w>d,len=along?w:d
 function course(y,height,extra,material){
 box(x,y,z,w+extra,height,d+extra,material)
 }
 course(h/2,h,0,stone);course(.18,.36,.11,trim)
 course(.39,.065,.065,paving);course(h-.21,.15,.076,trim)
 course(h+.005,.2,.17,paving)
 for(let i=0;i<len;i+=1.37){
 const q=i-len/2+.63
 if(rand()<.55){
 orb(x+(along?q:0),h+.095,z+(along?0:q),along?1.61:.72,.24,along?.72:1.61,moss)
 if(along)ivy(x+q,h+.11,z+d/2+.11)
 else ivy(x-Math.sign(x)*(w/2+.11),h+.11,z+q,1)
 }
 if(rand()<.62)for(let j=-1;j<=1;j++){
 const u=q+j*.36,s=.5+rand()*.58
 orb(x+(along?u:0),.06,z+(along?0:u),s,.13+rand()*.35,s,moss).rotation.y=u
 }
 }
 }
 function pillar(x,z){
 block(x,z,.76,.76)
 const g=model('pillar',x,0,z)
 box(0,2,0,.76,4,.76,0xd59b70,g)
 for(const y of [.2,3.8])box(0,y,0,1.02,.32,1.02,0x934f42,g)
 contact(x,0,z,2.06,2.06)
 }
 for(const s of [-1,1]){
 wall(s*10,0,.44,4,20);wall(0,s*10,20,4,.44)
 wall(5.8*s,-6,8.55,4,.45)
 for(const z of [-5,-2,2,5])pillar(9.35*s,z)
 for(const z of [-5,5])pillar(5*s,z)
 box(7.2*s,4.35,0,5.6,.43,11,trim)
 box(7.2*s,4.6,0,5.83,.16,11.23,paving)
 for(let i=0;i<9;i++){
 const z=-5+i*1.25
 box(7.2*s,4.07,z,5.77,.18,.31,trim)
 orb(4.55*s,4.66,z,.83,.4,1.48,moss)
 }
 for(let i=0;i<13;i++){
 const x=s*(2.58+rand()*6.7),z=-5.59+rand()*.3
 for(let j=-2;j<=2;j++)orb(x,.19,z,.061,.27+rand()*.49,.088,moss).rotation.z=j*.41
 }
 }
 for(const z of [7,-6]){
 const g=model('arch_gate',0,0,z)
 if(z<0)g.scale.x=.95
 box(0,4.23,0,5.4,.46,1.19,0x934f42,g)
 for(const s of [-1,1]){
 const x=(z===7?2:1.9)*s
 block(x,z,.76,.76);box(2*s,2,0,.76,4,.76,0xd59b70,g)
 contact(x,0,z,2.4,2.4)
 ivy(x,4.77,z+.671)
 orb(x,5,z+.3,1.19,.29,.77,moss)
 }
 }
 tag(C.temple,0,4.24,-5.426,1.85,.405)
 for(let i=0;i<3;i++)box(0,.014+i*.019,7.84-i*.55,3.09,.034+i*.038,.542,paving)
 const rim=model('pond_rim',0,0,0)
 cyl(0,.1,0,2.45,.25,0x934f42,32,1,rim)
 contact(0,0,0,6.27,6.27)
 block(0,0,4.35,4.35)
 pond(cityEnv)
 const petal=lotusGeometry(),bloom=new T.MeshStandardMaterial({
 vertexColors:true,side:T.DoubleSide,emissive:0xff1154,roughness:.39
 })
 ticks.push(t=>bloom.emissiveIntensity=.11+.035*Math.sin(t*2))
 function flower(x,y,z,r,parent){
 const g=group(x,y,z,parent);g.scale.setScalar(r)
 for(const [n,angle,size] of [[10,-.045,1],[8,.28,.91],[6,.6,.78]]){
 for(let i=0;i<n;i++){
 const blade=new T.Mesh(petal,bloom)
 blade.rotation.set(-angle,i*2*pi/n+angle,.075,'YXZ');blade.scale.setScalar(size)
 g.add(blade)
 }
 }
 cyl(0,.245,0,.19,.28,'#fff4a0',14,1.32,g)
 lamp(0,.77,0,1.74,0,g)
 }
 flower(0,.345,0,1.51,city)
 pondLight=new T.PointLight(0xffbb93,2.1,4);pondLight.position.set(0,1.89,0);city.add(pondLight)
 const lights=[],glass=new T.MeshStandardMaterial({color:0xffbf54,emissive:0xff971d,emissiveIntensity:.87})
 for(const x of [-2,2])for(const z of [-2,2]){
 const base=model('lantern',x,0,z)
 cyl(0,.45,0,.29,.9,0x934f42,8,1,base)
 contact(x,0,z,1.39,1.39)
 const g=group(x,1.13,z),halo=lamp(0,0,0,1.6,0,g)
 const globe=orb(0,0,0,.385,.455,.385,0xffbf54,g)
 globe.material=glass
 g.visible=gifts.has(lights.length)
 ticks.push(t=>halo.scale.setScalar(1.15+.1*Math.sin(t*2+x+z)))
 lights.push(g)
 }
 const coords=[]
 for(let i=0;i<145;i++)coords.push(rand()*12-6,rand()*4.7,rand()*14-7)
 dust=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(coords,3)),
 new T.PointsMaterial({map:shadow,size:.05,color:0xffe49a,transparent:true,opacity:.69,depthWrite:false,blending:T.AdditiveBlending}))
 city.add(dust)
 petals=new T.InstancedMesh(petal,bloom,52)
 petals.frustumCulled=false
 city.add(petals)
 const blade=new T.Object3D()
 ticks.push(t=>{
 // The frame loop supplies zero time while reduced motion is active.
 dust.visible=petals.visible=petals.count>0&&t>0
 if(!city.visible||!petals.visible)return
 dust.position.set(.22*Math.sin(t*.33),.28*Math.sin(t*.5),0)
 for(let i=0;i<petals.count;i++){
 const phase=i*2.4+t*.82,fall=(i*.618+t*(.052+.008*(i%4)))%1
 blade.position.set(4.1*Math.sin(i*13)+.58*Math.cos(phase),5.8*(1-fall),5.3*Math.cos(i*7)+.4*Math.sin(phase))
 blade.rotation.set(phase,.7*phase,.45*Math.sin(phase))
 blade.scale.setScalar((.067+.012*(i%5))*Math.min(1,fall*12,(1-fall)*12))
 blade.updateMatrix();petals.setMatrixAt(i,blade.matrix)
 }
 petals.instanceMatrix.needsUpdate=true
 })
 const door=group(-1.5,0,-6)
 const panel=model('inner_door',1.5,1.8,0,door)
 box(0,0,0,3,3.6,.35,0x934f42,panel)
 if(gifts.size===4)door.rotation.y=pi/2
 block(0,-6,3,.4,()=>door.rotation.y<1.42)
 block(-1.5,-7.5,.35,3,()=>door.rotation.y>1.42)
 target(0,1.85,-5.62,C.closeTemple,()=>{
 const q=camera.position
 if(Math.abs(q.x)<1.75&&Math.abs(q.z+6)<.65)return C.blocked
 templeOpen=false;play('door',templeOpen)
 },()=>gifts.size===4&&templeOpen)
 target(0,1.85,-5.62,C.openTemple,()=>{templeOpen=true;play('door',templeOpen)},()=>gifts.size===4&&!templeOpen)
 block(0,-8.6,1.5,1)
 const drop=group(0,0,-8.6)
 const shrine=model('shrine',0,0,0,drop)
 box(0,.65,0,1.5,1.3,1,0x934f42,shrine)
 flower(0,1.32,0,.69,drop);drop.visible=gifts.size===4
 target(0,1.3,-8,C.final,()=>card(C.final,C.letter),()=>gifts.size===4)
 // B corridor
 for(const z of [-3.62,3.62])wall(5.6,z,.5,3.6,4.84)
 wall(7.9,6,4.72,3.6,.5)
 const spin=group(5.6,1.75,0),gateLeaf=model('spin_gate',0,0,0,spin)
 gateLeaf.rotation.y=-pi/2
 box(0,0,0,2.45,3.5,.48,0x934f42,gateLeaf)
 block(5.6,0,.48,2.45,()=>spin.rotation.y<1.42)
 block(5.6,1.39,2.45,.48,()=>spin.rotation.y>1.42)
 cyl(4,.04,0,.87,.08,gold,8)
 const plate=group(4,.12,0)
 cyl(0,0,0,.72,.06,jade,8,1,plate)
 for(let i=0;i<8;i++){
 const a=i*pi/4
 orb(.34*Math.sin(a),.031,.34*Math.cos(a),.15,.025,.46,gold,plate).rotation.y=a
 }
 bake(plate)
 const lit=group(4,.18,0);lamp(0,0,0,2,0,lit)
 if(gate){spin.rotation.y=pi/2;spin.position.z=1.39}
 box(5.6,3.79,0,.77,.38,3.17,trim)
 tag(C.plate,-.36,1.27,0,1.72,.35,'#56362b','#ffda88',spin).rotation.y=-pi/2
 ticks.push((t,k,p)=>{
 if(root!==city)return
 if(!gate&&Math.hypot(p.x-4,p.z)<.94){gate=true;save();play('stone')}
 lit.visible=gate
 plate.position.y+=((gate?.062:.12)-plate.position.y)*k
 if(gate)for(const part of plate.children)part.material.emissive.set(0xffa524)
 const targetDoor=Number(gifts.size===4&&templeOpen)*pi/2
 const moving=(gate&&spin.rotation.y<1.55)||Math.abs(door.rotation.y-targetDoor)>.01
 spin.rotation.y+=(Number(gate)*pi/2-spin.rotation.y)*k
 spin.position.z+=(Number(gate)*1.39-spin.position.z)*k
 door.rotation.y+=(targetDoor-door.rotation.y)*k
 if(moving)sun.shadow.needsUpdate=true
 })
 for(let j=0;j<4;j++){
 const x=-5.4-j*.94
 box(x,.1+j*.1,-2.5,.94,.2+j*.2,4,trim)
 box(x,.18+j*.2,-2.5,.968,.067,4.03,paving)
 }
 box(-9.286,.4,-2.5,1.18,.8,4,paving)
 const spots=[[-8,-2.5,.8],[8,0,0],[-6,3.6,0],[7,-3.8,0]]
 let opened=gifts.has(0)
 spots.forEach(([x,z,y],i)=>{
 const g=group(x,y,z)
 if(i<3)tag(C.zones[i],x,i===0?3.46:3,z-.6,.68,.68,'#884432','#ffda78')
 block(x,z,1.53,.92)
 const pedestal=model('pedestal',0,0,0,g)
 box(0,.53,0,1.53,1.06,.92,0xd59b70,pedestal)
 contact(x,y,z,2.93,2.02)
 const item=group(0,1.36,0,g)
 if(i===0){
 const lid=group(0,1.43,-.43,g)
 const chest=model('chest',0,1.06,0,g,lid)
 box(0,.185,0,1.35,.37,.84,0x5a3635,chest)
 box(0,.08,.43,1.39,.16,.91,0xffbc4f,lid)
 item.visible=false;item.position.y=1.79
 mesh(new T.TorusGeometry(.34,.045,6,24,pi),0,0,0,1,1,1,0x252543,item)
 for(const s of [-1,1])orb(s*.34,0,0,.19,.39,.26,0x334164,item)
 function toggleChest(){
 opened=!opened
 item.visible=opened&&!gifts.has(i)
 }
 target(x,2.18,z,C.chest,toggleChest,()=>!opened)
 target(x,2.18,z,C.closeChest,toggleChest,()=>opened)
 ticks.push((t,k)=>{
 const delta=-Number(opened)*1.65-lid.rotation.x
 if(Math.abs(delta)>.01)sun.shadow.needsUpdate=true
 lid.rotation.x+=delta*k
 })
 }else if(i===1){
 cyl(0,0,0,.19,1.14,0x323657,16,1,item).rotation.z=pi/2
 cyl(0,0,0,.1,1.16,0xffbc4f,16,1,item).rotation.z=pi/2
 }else if(i===2){
 const tray=model('stone_box',0,1.06,0,g)
 box(0,.115,0,.75,.23,.56,0x934f42,tray)
 for(const s of [-1,1])cyl(s*.15,.01,0,.08,.24,0xff9664,10,.62,item)
 tag(C.quiet,x,2.19,z,1.89,.44)
 }else{
 for(let j=-1;j<=1;j++)cyl(j*.26,.12,0,.11,.82,0xab3326,9,1,item).rotation.z=.12
 }
 if(gifts.has(i))item.visible=false
 lamp(0,.32,0,1,0,item)
 target(x,y+1.44,z,C.take,()=>{
 gifts.add(i);play('pickup')
 lights[i].visible=true;play('light');item.visible=false
 if(gifts.size===4)play('stone')
 drop.visible=gifts.size===4;card(...C.gifts[i])
 },()=>!gifts.has(i)&&(i!==0||opened)&&((i!==1&&i!==3)||gate))
 })
 bake(city)
}
