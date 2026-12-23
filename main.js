import {gallery,chapters,density} from './chapters.js'
import {initAudio,ambient,play,toggle} from './audio.js'
import {letter,clearLetter} from './letter.js'
import * as T from 'three'
import {CONFIG as C} from './config.js'
import {scene,camera,home,city,root,setRoot,targets,walls,ticks,photos} from './world.js'
import {house,houseQuality,opened} from './house.js'
import {ruins,gifts,gate} from './city.js'
const $=s=>document.querySelector(s),hint=$('#hint'),modal=$('dialog'),stick=$('#stick')

const settings=$('#settings'),quality=$('select'),cover=$('#cover')
const storageKey='birthday.v2'
const saved=JSON.parse(localStorage.getItem(storageKey))??{memories:[],gifts:[],gate:false,visited:[],last:'home'}
const rooms={home,city,gallery}
let active=false,level=Number(localStorage.getItem('birthday.quality')??1)
const renderer=new T.WebGLRenderer({antialias:true}),canvas=renderer.domElement
renderer.outputColorSpace=T.SRGBColorSpace
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.24
document.body.prepend(canvas);document.title=C.home
const mobile=matchMedia('(pointer:coarse)').matches,motion=matchMedia('(prefers-reduced-motion:reduce)')
function resize(){
 camera.aspect=innerWidth/innerHeight
 camera.fov=camera.aspect<1?78:61;camera.updateProjectionMatrix()
 renderer.setPixelRatio(Math.min(devicePixelRatio,C.ratio[level],mobile?1.25:1.6));renderer.setSize(innerWidth,innerHeight)
}
onresize=resize;resize()
const memories=new Set(saved.memories),keys=new Set(),joy=new T.Vector2(),p=camera.position
let current
function progress(){
 const inside=root===city
 $('#progress span').textContent=inside?C.city:root===gallery?C.gallery:C.home
 $('#progress b').textContent=inside?gifts.size+' / 4':memories.size+' / 5'
 $('#progress').title=inside?C.lotus:C.memory
}

let drag
const velocity=new T.Vector3(),desired=new T.Vector3()
function save(){
 localStorage.setItem(storageKey,JSON.stringify({...saved,memories:[...memories],gifts:[...gifts],gate}))
}
function pause(){
 keys.clear();joy.set(0,0);velocity.setScalar(0);drag=null
 if(document.pointerLockElement)document.exitPointerLock()
 $('#guide').hidden=true
}
function card(title,body,i){
 pause();progress();save();clearLetter()
 $('#title').textContent=title;$('#card p').textContent=body
 $('img').hidden=i===undefined
 if(i!==undefined){
 $('img').alt=C.cities[i].name
 $('img').src=C.cities[i].photo||photos[i].image.toDataURL()
 }
 $('small').textContent=i!==undefined?C.cities[i].name:title===C.final?(C.letterSample?C.sample:''):C.lotus
 if(title===C.final)letter(motion)
 modal.showModal()
}
$('#close').ariaLabel=C.close
$('#close').onclick=()=>modal.close()
modal.onclick=e=>{if(e.target===modal&&!modal.classList.contains('paper'))modal.close()}
modal.onclose=clearLetter
function memory(i,title){
 memories.add(i)
 wallLights.visible=memories.size===5
 card(title,C.cities[i].line,i)
}
function travel(name){
 pause();current=null
 setRoot(rooms[name])
 for(const room of Object.values(rooms))room.visible=room===root
 saved.last=name
 if(!saved.visited.includes(name))saved.visited.push(name)
 $('nav').hidden=root!==gallery
 p.set(0,1.65,root===home?10:root===city?8.7:6.5)
 camera.rotation.set(root===home?.092:-.09,0,0,'YXZ')
 progress();save()
}
const wallLights=house(memory,()=>travel('city'),memories)
ruins(card,saved,save);chapters(memory)
city.visible=gallery.visible=false
p.set(0,1.65,11);camera.rotation.set(.092,0,0,'YXZ')
function use(){if(current&&!modal.open&&active&&!settings.open){play('bell');current.run();current=null}}
function look(x,y){
 camera.rotation.y-=x;camera.rotation.x=T.MathUtils.clamp(camera.rotation.x-y,-1.41,1.41)
}
function lock(){
 if(!mobile&&!document.pointerLockElement)canvas.requestPointerLock()?.catch(()=>{})
}
onkeydown=e=>{
 if(!active||settings.open)return
 if(modal.open){
 if(e.code==='KeyE'&&!e.repeat)modal.close()
 return
 }
 keys.add(e.code)
 if(e.code==='KeyE'&&!e.repeat)use()
}
onkeyup=e=>keys.delete(e.code)
onblur=()=>{keys.clear();joy.set(0,0);velocity.setScalar(0)}
document.onmousemove=e=>{if(document.pointerLockElement&&!modal.open)look(e.movementX*.0022,e.movementY*.0022)}
hint.onclick=()=>current?use():lock()

canvas.onpointerdown=e=>{
 if(!active||modal.open||settings.open)return
 if(document.pointerLockElement){use();return}
 canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,d:0}
}
canvas.onpointermove=e=>{
 if(drag?.id!==e.pointerId||document.pointerLockElement)return
 const x=e.clientX-drag.x,y=e.clientY-drag.y
 drag.d+=Math.hypot(x,y);drag.x=e.clientX;drag.y=e.clientY
 look(x*.005,y*.005)
}
canvas.onpointerup=e=>{
 if(drag?.id!==e.pointerId)return
 if(drag.d<8){if(current)use();else lock()}
 drag=null
}
canvas.onpointercancel=()=>drag=null
function moveStick(e){
 const r=stick.getBoundingClientRect()
 joy.set(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2).divideScalar(34).clampLength(0,1)
 $('#stick i').style.transform='translate('+joy.x*32+'px,'+joy.y*32+'px)'
}
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);moveStick(e)}
stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))moveStick(e)}
stick.onlostpointercapture=()=>{joy.set(0,0);$('#stick i').style.transform='none'}

$('#sound').ariaLabel=C.sound;$('#sound').onclick=toggle
const projected=new T.Vector3()
function aim(){
 camera.updateMatrixWorld();current=null
 let best=.29
 for(const t of targets){
 if(t.root!==root||!t.enabled()||p.distanceTo(t.pos)>3.25)continue
 if(root===home&&p.z>0&&t.pos.z<0)continue
 if(root===city&&t.pos.x>6&&p.x<5.85)continue
 if(root===city&&t.label===C.final&&p.z>-6)continue
 projected.copy(t.pos).project(camera)
 const score=t.label===C.open&&Math.abs(p.x)<1.05&&p.z<3
 ? .01 : Math.hypot(projected.x*camera.aspect,projected.y)
 if(projected.z<1&&projected.z>0&&score<best){best=score;current=t}
 }
 const msg=current?(mobile?C.tap:C.use)+current.label:root===home&&!opened?C.walk:''
 if(hint.textContent!==msg)hint.textContent=msg
 $('#dot').classList.toggle('active',!!current)
}
function blocked(x,z){
 if(root===gallery&&(Math.abs(x)>3.5||z>8||z< -13))return true
 if(root===home&&(Math.abs(x)>6.35||z>11.6||z< -7.6))return true
 return walls.some(w=>w.root===root&&Math.abs(x-w.x)<w.w/2+.23&&Math.abs(z-w.z)<w.d/2+.23&&w.enabled())
}

let last=performance.now(),stride=0,intro=0
function frame(now){
 const dt=Math.min(.05,(now-last)/1000);last=now
 const reduced=motion.matches
 if(!modal.open&&!settings.open){
 desired.set(joy.x+keys.has('KeyD')-keys.has('KeyA'),0,joy.y+keys.has('KeyS')-keys.has('KeyW')).clampLength(0,1)
 desired.applyAxisAngle(camera.up,camera.rotation.y).multiplyScalar(3.35)
 velocity.lerp(desired,1-Math.exp(-dt*12))
 const x=p.x,z=p.z
 if(!blocked(x+velocity.x*dt,z))p.x+=velocity.x*dt
 if(!blocked(p.x,z+velocity.z*dt))p.z+=velocity.z*dt
 const distance=Math.hypot(x-p.x,z-p.z)
 stride+=distance
 if(stride>1.42){stride-=1.42;play('step')}
 const floor=root===home?(Math.abs(p.x)<4.95?T.MathUtils.clamp((1.3-p.z)*.33,0,.33):0):
 root===city&&Math.abs(p.z+2.5)<2?T.MathUtils.clamp((-p.x-4.7)*.25,0,.8):0
 const bob=reduced||distance<.001?0:.026*Math.sin(stride*4.425)
 p.y+=(1.65+floor+bob-p.y)*Math.min(1,dt*16)
 }
 for(const tick of ticks)tick(reduced?0:now*.001,reduced?1:Math.min(1,dt*9),p)
 aim()
 const offset=reduced?0:Math.max(0,1-(now-intro)/390)**2
 p.z+=offset;renderer.render(scene,camera);p.z-=offset
}
for(const id of ['portrait','reset','cancel','confirm','back','returnCity','visit','envelope','skip'])$('#'+id).textContent=C[id]
const guide=$('#guide')
guide.textContent=$('#settings p').textContent=mobile?C.fingers:C.guide
guide.onclick=()=>guide.hidden=true
$('#settings p+p').textContent=C.instructions
$('#heading').textContent=$('#help').ariaLabel=C.help
$('#dismiss').ariaLabel=C.close;stick.ariaLabel=C.joystick
$('#help').onclick=()=>{pause();confirmReset(false);settings.showModal()}
$('#dismiss').onclick=()=>settings.close()
function confirmReset(show){
 $('#confirmBox').hidden=!show;$('#reset').hidden=show
}
$('#reset').onclick=()=>confirmReset(true)
$('#cancel').onclick=()=>confirmReset(false)
$('#restart').textContent=C.reset
$('#restart').onclick=$('#confirm').onclick=()=>{localStorage.removeItem(storageKey);location.reload()}
$('label span').textContent=C.quality
C.levels.forEach(name=>quality.add(new Option(name)))
quality.selectedIndex=level
quality.onchange=()=>{
 level=quality.selectedIndex;localStorage.setItem('birthday.quality',level)
 renderer.shadowMap.enabled=level>0;houseQuality(level);density(level);resize()
}
quality.onchange()
$('#visit').onclick=()=>{modal.close();travel('gallery')}
$('#back').onclick=()=>travel('home')
$('#returnCity').onclick=()=>travel('city')
const fresh=!saved.visited.length
$('#restart').hidden=fresh
renderer.render(scene,camera)
$('#enter').textContent=fresh?C.enter:C.resume
$('#enter').disabled=false
$('#enter').onclick=()=>{
 initAudio();ambient();active=true
 travel(saved.last);intro=performance.now()
 cover.inert=true;document.body.classList.remove('waiting')
 if(fresh){
 guide.hidden=false
 setTimeout(()=>guide.hidden=true,C.guideMs)
 }
 renderer.setAnimationLoop(frame)
}
