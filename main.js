import {gallery,chapters,density} from './chapters.js'
import {initAudio,ambient,play,toggle,setScene,setVolume} from './audio.js'
import {letter,clearLetter} from './letter.js'
import * as T from 'three'
import {EffectComposer} from './vendor/jsm/postprocessing/EffectComposer.js'
import {RenderPass} from './vendor/jsm/postprocessing/RenderPass.js'
import {GTAOPass} from './vendor/jsm/postprocessing/GTAOPass.js'
import {UnrealBloomPass} from './vendor/jsm/postprocessing/UnrealBloomPass.js'
import {OutputPass} from './vendor/jsm/postprocessing/OutputPass.js'
import {CONFIG as C} from './config.js'
import {scene,camera,home,city,root,setRoot,targets,walls,ticks,photos,paint,manager,skyDetail} from './world.js'
import {house,houseQuality,opened} from './house.js'
import {ruins,gifts,gate,cityQuality,loadCityModels} from './city.js'
const $=s=>document.querySelector(s),hint=$('#hint'),modal=$('dialog'),stick=$('#stick'),toast=$('#toast')

const settings=$('#settings'),quality=$('#quality'),sensitivity=$('#sensitivity'),volume=$('#volume'),cover=$('#cover')
const mobile=matchMedia('(pointer:coarse)').matches,motion=matchMedia('(prefers-reduced-motion:reduce)')
const storageKey='birthday.v2'
const saved=JSON.parse(localStorage.getItem(storageKey))??{memories:[],gifts:[],gate:false,visited:[],last:'home'}
const rooms={home,city,gallery}
let active=false,level=Number(localStorage.getItem('birthday.quality')??(mobile||innerWidth<=700?0:2))
const renderer=new T.WebGLRenderer({antialias:true}),canvas=renderer.domElement
renderer.outputColorSpace=T.SRGBColorSpace
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05
document.body.prepend(canvas);document.title=C.home
const pmrem=new T.PMREMGenerator(renderer)
function environment(night){
 const sky=paint(512,256,(a,w,h)=>{
 const g=a.createLinearGradient(0,0,0,h)
 const colors=night?['#101931','#385188','#72544c','#170f1c']:['#527593','#eda867','#b95934','#38202c']
 colors.forEach((c,i)=>g.addColorStop([0,.46,.55,1][i],c))
 a.fillStyle=g;a.fillRect(0,0,w,h)
 const lights=night?[[175,87,19,'#e5f4ff'],[62,114,29,'#ffbd72'],[358,95,35,'#ffd599'],[450,121,21,'#ffae54']]
 :[[205,85,48,'#fff6c2'],[403,116,36,'#ffda8d'],[64,125,28,'#ffae68']]
 for(const [x,y,r,c] of lights){
 const spot=a.createRadialGradient(x,y,r*.22,x,y,r)
 spot.addColorStop(0,c);spot.addColorStop(1,c+'00')
 a.fillStyle=spot;a.fillRect(x-r,y-r,2*r,2*r)
 }
 })
 sky.mapping=T.EquirectangularReflectionMapping
 const env=pmrem.fromEquirectangular(sky).texture
 sky.dispose()
 return env
}
let homeEnv=environment(true)
const cityEnv=environment(false)
scene.environment=homeEnv
scene.environmentIntensity=.34
const homeFog=new T.FogExp2(0x232c44,.011)
scene.fog=homeFog
import('./hdr.js').then(({loadHDR})=>loadHDR('./hdri/living_night.hdr')).then(texture=>{
 const env=pmrem.fromEquirectangular(texture).texture
 texture.dispose()
 pmrem.dispose()
 homeEnv=env
 if(root===home)scene.environment=env
}).catch(error=>console.warn('hdr',error))
// Keep transparent window panes, light sprites and painted contact shadows out of the depth pass.
class RoomAO extends GTAOPass{
 _overrideVisibility(){
 this.scene.traverseVisible(o=>{
 if(o.isPoints||o.isLine||o.isSprite||o.material?.transparent){
 this._visibilityCache.push(o);o.visible=false
 }
 })
 }
}
const composer=new EffectComposer(renderer,new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:2})),bloom=new UnrealBloomPass(undefined,.4,.34,.94)
const ao=new RoomAO(scene,camera)
ao.updateGtaoMaterial({radius:.42,thickness:.35,samples:16})
ao.updatePdMaterial({radius:5,samples:12})
ao.blendIntensity=.75
composer.addPass(new RenderPass(scene,camera))
composer.addPass(ao)
composer.addPass(bloom)
// Grade in the output pass, between ACES and sRGB conversion.
const output=new OutputPass()
output.material.fragmentShader=output.material.fragmentShader.replace('#ifdef SRGB_TRANSFER',`
 vec3 c=gl_FragColor.rgb;
 float y=dot(c,vec3(.2126,.7152,.0722));
 c=mix(vec3(y),c,1.09);
 c*=mix(vec3(.92,.98,1.1),vec3(1.0,1.,1.0),smoothstep(.035,.65,y));
 vec2 uv=vUv-.5;
 float vignette=1.-.29*smoothstep(.055,.51,dot(uv,uv));
 gl_FragColor.rgb=max(vec3(0.),c*vignette);
 #ifdef SRGB_TRANSFER`)
composer.addPass(output)
function render(){
 if(level)composer.render()
 else renderer.render(scene,camera)
}
function resize(){
 camera.aspect=innerWidth/innerHeight
 camera.fov=camera.aspect<1?78:61;camera.updateProjectionMatrix()
 renderer.setPixelRatio(Math.min(devicePixelRatio,C.ratio[level],mobile?1.25:1.6));renderer.setSize(innerWidth,innerHeight)
 composer.setSize(canvas.width,canvas.height)
}
onresize=resize
const memories=new Set(saved.memories),keys=new Set(),joy=new T.Vector2(),p=camera.position
let current,toastTimer
const objective=$('#objective'),counter=$('#progress')
function showObjective(show){
 objective.hidden=!show
 counter.ariaExpanded=String(show)
 if(show)$('#guide').hidden=true
}
counter.onclick=()=>showObjective(objective.hidden)
objective.onclick=()=>showObjective(false)
function progress(){
 const inside=root===city
 $('#progress span').textContent=inside?C.city:root===gallery?C.gallery:C.home
 $('#progress b').textContent=inside?gifts.size+' / 4':memories.size+' / 5'
 counter.title=inside?C.lotus:C.memory
 counter.disabled=root===gallery
 const goals=C.objectives
 const goal=inside?(gifts.size===4?goals.temple:goals.gifts):(memories.size===5?goals.computer:goals.memories)
 $('#objective span').textContent=goal.replace('{x}',inside?gifts.size:memories.size)
}

let drag
const velocity=new T.Vector3(),desired=new T.Vector3()
function validPosition(pos){
 return pos&&[pos.x,pos.z,pos.yaw].every(Number.isFinite)
}
function save(){
 if(!active||root!==rooms[saved.last])return
 if(root===home||root===city)saved.pos={x:+p.x.toFixed(3),z:+p.z.toFixed(3),yaw:+camera.rotation.y.toFixed(3)}
 else delete saved.pos
 const code=JSON.stringify({...saved,memories:[...memories],gifts:[...gifts],gate})
 localStorage.setItem(storageKey,code)
 return code
}
addEventListener('pagehide',save)
addEventListener('beforeunload',save)
function pause(){
 keys.clear();joy.set(0,0);velocity.setScalar(0);drag=null
 if(document.pointerLockElement)document.exitPointerLock()
 $('#guide').hidden=true
}
function card(title,body,i){
 play('card')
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
 if(name==='city')loadCityModels()
 setRoot(rooms[name])
 setScene(name)
 scene.environment=root===city?cityEnv:homeEnv
 scene.fog=root===home?homeFog:null
 for(const room of Object.values(rooms))room.visible=room===root
 const {pos}=saved
 p.set(0,1.65,root===home?10:root===city?8.7:6.5)
 camera.rotation.set(root===home?.064:root===city?.14:-.09,0,0,'YXZ')
 if(name===saved.last&&root!==gallery&&validPosition(pos)&&!blocked(pos.x,pos.z)){
 p.x=pos.x;p.z=pos.z;camera.rotation.y=pos.yaw
 }
 saved.last=name
 if(!saved.visited.includes(name))saved.visited.push(name)
 $('nav').hidden=root!==gallery
 showObjective(root===city||root===home&&(opened||memories.size>0))
 progress();save()
}
const wallLights=house(memory,()=>travel('city'),memories)
ruins(card,saved,save,cityEnv);chapters(memory)
city.visible=gallery.visible=false
p.set(0,1.65,11);camera.rotation.set(.064,0,0,'YXZ')
function use(){
 if(!current||modal.open||!active||settings.open)return
 if(current.label===C.open)showObjective(true)
 if([C.link,C.fridge,C.chest,C.closeChest].includes(current.label))play('bell')
 const message=current.run()
 if(typeof message==='string'){
 toast.textContent=message
 clearTimeout(toastTimer)
 toastTimer=setTimeout(()=>toast.textContent='',1600)
 }
 current=null
}
function look(x,y){
 const speed=[.6,1,1.6][sensitivity.selectedIndex]
 camera.rotation.y-=x*speed;camera.rotation.x=T.MathUtils.clamp(camera.rotation.x-y*speed,-1.41,1.41)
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
const ring=paint(128,128,a=>{
 const g=a.createRadialGradient(64,64,0,64,64,64)
 for(const [r,c] of [[0,'#ffbc4300'],[.38,'#ffbc4322'],[.49,'#fff5ba'],[.53,'#ffca6599'],[1,'#ffac3300']])g.addColorStop(r,c)
 a.fillStyle=g;a.fillRect(0,0,128,128)
})
const focusRing=new T.Sprite(new T.SpriteMaterial({map:ring,opacity:.64,blending:T.AdditiveBlending,depthTest:false,depthWrite:false}))
focusRing.visible=false;focusRing.renderOrder=10;scene.add(focusRing)
function occluded(pos){
 const dx=pos.x-p.x,dz=pos.z-p.z,steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.15))
 for(const w of walls){
 if(w.root!==root||!w.enabled())continue
 const halfX=w.w/2,halfZ=w.d/2
 // 忽略承托目标的桌面、书柜和底座。
 if(Math.hypot(Math.max(0,Math.abs(pos.x-w.x)-halfX),Math.max(0,Math.abs(pos.z-w.z)-halfZ))<.9)continue
 for(let i=0;i<=steps;i++){
 if(Math.abs(p.x+dx*i/steps-w.x)<=halfX+.02&&Math.abs(p.z+dz*i/steps-w.z)<=halfZ+.02)return true
 }
 }
 return false
}
function aim(){
 camera.updateMatrixWorld();current=null
 let best=.29
 if(!modal.open&&!settings.open)for(const t of targets){
 if(t.root!==root||!t.enabled()||p.distanceTo(t.pos)>3.25)continue
 if(root===home&&p.z>0&&t.pos.z<0)continue
 if(root===city&&t.pos.x>6&&p.x<5.85)continue
 if(root===city&&t.label===C.final&&p.z>-6)continue
 projected.copy(t.pos).project(camera)
 const score=(t.label===C.open||t.label===C.closeDoor)&&Math.abs(p.x)<1.05&&p.z<3
 ? .01 : Math.hypot(projected.x*camera.aspect,projected.y)
 if(projected.z<1&&projected.z>0&&score<best&&!occluded(t.pos)){best=score;current=t}
 }
 focusRing.visible=!!current
 if(current){
 focusRing.position.copy(current.pos)
 focusRing.scale.setScalar(Math.min(.32,p.distanceTo(current.pos)*.14))
 }
 const msg=current?(mobile?C.tap:C.use)+current.label:root===home&&!opened?C.walk:''
 if(hint.textContent!==msg)hint.textContent=msg
 $('#dot').classList.toggle('active',!!current)
}
function blocked(x,z){
 if(root===city&&(Math.abs(x)>10||Math.abs(z)>10))return true
 if(root===gallery&&(Math.abs(x)>3.5||z>8||z< -13))return true
 if(root===home&&(Math.abs(x)>6.35||z>11.6||z< -7.6))return true
 return walls.some(w=>w.root===root&&Math.abs(x-w.x)<w.w/2+.23&&Math.abs(z-w.z)<w.d/2+.23&&w.enabled())
}

function floorHeight(){
 if(root===city&&Math.abs(p.z+2.5)<2){
 // 第一级前沿在 x=-4.93，第四级与平台等高。
 return .2*T.MathUtils.clamp(1+Math.floor((-p.x-4.93)/.94),0,4)
 }
 if(root===home){
 if(p.z<=0&&Math.abs(p.x)<4.95)return .33
 for(let i=2;i>=0;i--){
 if(p.z<=1.093-i*.408+.425/2)return Math.abs(p.x)<(3-i*.17)/2 ? .121+i*.105 : 0
 }
 }
 return 0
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
 const steps=Math.max(1,Math.ceil(velocity.length()*dt/.08))
 const dx=velocity.x*dt/steps,dz=velocity.z*dt/steps
 for(let i=0;i<steps;i++){
 if(!blocked(p.x+dx,p.z))p.x+=dx
 if(!blocked(p.x,p.z+dz))p.z+=dz
 }
 const distance=Math.hypot(x-p.x,z-p.z)
 stride+=distance
 if(stride>1.42){stride-=1.42;play('step')}
 const floor=floorHeight()
 const bob=reduced||distance<.001?0:.026*Math.sin(stride*4.425)
 p.y+=(1.65+floor+bob-p.y)*Math.min(1,dt*16)
 }
 for(const tick of ticks)tick(reduced?0:now*.001,reduced?1:Math.min(1,dt*9),p)
 aim()
 const offset=reduced?0:Math.max(0,1-(now-intro)/390)**2
 p.z+=offset;render();p.z-=offset
}
for(const id of ['portrait','reset','cancel','confirm','back','returnCity','visit','envelope','skip'])$('#'+id).textContent=C[id]
const guide=$('#guide')
$('#settings p').textContent=mobile?C.fingers:C.guide
guide.textContent=mobile?C.fingers:C.guide.replaceAll('\n','　·　')
guide.onclick=()=>guide.hidden=true
$('#settings p+p').textContent=C.instructions
$('#heading').textContent=$('#help').ariaLabel=C.help
$('#dismiss').ariaLabel=C.close;stick.ariaLabel=C.joystick
const shareUrl=$('#shareUrl'),copyStatus=$('#copyStatus'),saveBox=$('#saveBox')
$('#help').onclick=()=>{
 play('ui')
 pause();confirmReset(false);shareUrl.hidden=true;saveBox.hidden=true;copyStatus.textContent=''
 settings.showModal();settings.scrollTop=0
}
$('#share').textContent=C.share
shareUrl.ariaLabel=C.manualCopy
async function copy(text,box,success,manual){
 shareUrl.hidden=saveBox.hidden=true
 try{
 await navigator.clipboard.writeText(text)
 copyStatus.textContent=success
 }catch{
 copyStatus.textContent=manual;box.hidden=false
 box.value=text;box.focus();box.select()
 }
 copyStatus.scrollIntoView({block:'nearest'})
}
$('#share').onclick=()=>{
 const url=new URL(location.href)
 if(!url.search)url.search=new URLSearchParams({to:C.to,from:C.from})
 return copy(url.href,shareUrl,C.copied,C.manualCopy)
}
function validSave(value){
 if(!value||typeof value!=='object'||Array.isArray(value))return false
 if(!Array.isArray(value.memories)||value.memories.some(i=>!Number.isInteger(i)||i<0||i>4))return false
 if(!Array.isArray(value.gifts)||value.gifts.some(i=>!Number.isInteger(i)||i<0||i>3))return false
 if(typeof value.gate!=='boolean'||!['home','city','gallery'].includes(value.last))return false
 return Array.isArray(value.visited)&&(value.pos===undefined||validPosition(value.pos))
}
$('#exportSave').textContent=C.exportSave
$('#importSave').textContent=saveBox.ariaLabel=C.importSave
$('#exportSave').onclick=()=>copy(save(),saveBox,C.saveAfter,C.saveBefore)
$('#importSave').onclick=()=>{
 if(saveBox.hidden){
 shareUrl.hidden=true;saveBox.hidden=false;saveBox.value=''
 copyStatus.textContent=C.savePaste;saveBox.focus()
 return
 }
 let value
 try{value=JSON.parse(saveBox.value)}catch{copyStatus.textContent=C.saveBad;return}
 if(!validSave(value)){copyStatus.textContent=C.saveBad;return}
 localStorage.setItem(storageKey,JSON.stringify(value))
 reload()
}
function reload(){
 active=false // 跳过离页保存，保留刚导入或清空的进度
 location.reload()
}
$('#dismiss').onclick=()=>{play('ui');settings.close()}
function confirmReset(show){
 $('#confirmBox').hidden=!show;$('#reset').hidden=show
}
$('#reset').onclick=()=>confirmReset(true)
$('#cancel').onclick=()=>confirmReset(false)
$('#restart').textContent=C.reset
$('#restart').onclick=$('#confirm').onclick=()=>{localStorage.removeItem(storageKey);reload()}
for(const control of [quality,sensitivity,volume])control.labels[0].querySelector('span').textContent=C[control.id]
for(const select of [quality,sensitivity]){
 C.levels.forEach(name=>select.add(new Option(name)))
}
const savedVolume=localStorage.getItem('birthday.volume')
if(savedVolume!==null)volume.value=savedVolume
volume.oninput=()=>{
 setVolume(volume.valueAsNumber)
 localStorage.setItem('birthday.volume',volume.value)
}
sensitivity.selectedIndex=Number(localStorage.getItem('birthday.sensitivity')??1)
sensitivity.onchange=()=>localStorage.setItem('birthday.sensitivity',sensitivity.selectedIndex)
quality.selectedIndex=level
quality.onchange=()=>{
 level=quality.selectedIndex;localStorage.setItem('birthday.quality',level)
 applyQuality()
}
function applyQuality(){
 skyDetail.value=level>0
 ao.enabled=level>0
 bloom.strength=level===2?.14:.1
 renderer.shadowMap.enabled=level>0;houseQuality(level);cityQuality(level);density(level);resize()
}
applyQuality()
$('#visit').onclick=()=>{modal.close();travel('gallery')}
$('#back').onclick=()=>travel('home')
$('#returnCity').onclick=()=>travel('city')
const fresh=!saved.visited.length
$('#restart').hidden=fresh
render()
const enter=$('#enter'),bar=$('#loadbar'),pct=$('#loadpct'),gateInput=$('#gateInput'),gateGo=$('#gateGo'),gateStatus=$('#gateStatus')
const photoUrls=C.cities.map(c=>c.photo).filter(Boolean)
let photosDone=0
function showLoad(value){
 bar.ariaValueNow=String(value)
 bar.firstElementChild.style.transform='scaleX('+value/100+')'
 pct.textContent=value+'%'
}
function enableEntry(){
 clearTimeout(loadTimeout)
 manager.onProgress=manager.onLoad=undefined
 bar.ariaHidden='true'
 enter.textContent=fresh?C.enter:C.resume
 if(C.gate){
 gateInput.placeholder=gateInput.ariaLabel=C.gateHint;gateGo.textContent=enter.textContent
 $('#entryGate').hidden=false;enter.hidden=true
 }else enter.disabled=false
}
const loadTimeout=setTimeout(enableEntry,8000-performance.now())
manager.onLoad=()=>{showLoad(100);enableEntry()}
manager.onProgress=(url,loaded,total)=>{
 // Optional photos share the manager but never hold the door closed.
 if(photoUrls.includes(url))photosDone++
 const done=loaded-photosDone,count=total-photoUrls.length
 if(done<count)showLoad(Math.floor(100*done/count))
 else if(loaded<total)manager.onLoad()
}
enter.onclick=()=>{
 initAudio(volume.valueAsNumber);ambient();active=true
 travel(saved.last);intro=performance.now()
 cover.inert=true;document.body.classList.remove('waiting')
 if(fresh){
 guide.hidden=false
 setTimeout(()=>guide.hidden=true,C.guideMs)
 }
 renderer.setAnimationLoop(frame)
}
$('#entryGate').onsubmit=e=>{
 e.preventDefault()
 if(gateInput.value!==C.gate){gateStatus.textContent=C.gateWrong;return}
 gateStatus.textContent=''
 enter.disabled=false;enter.click()
}
