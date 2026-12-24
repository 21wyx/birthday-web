import * as T from 'three'
import {GLTFLoader} from './vendor/jsm/loaders/GLTFLoader.js'
import {RoundedBoxGeometry} from './vendor/jsm/geometries/RoundedBoxGeometry.js'
import {CONFIG as C} from './config.js'
import {play} from './audio.js'
import {home,camera,box,orb,cyl,mesh,group,block,target,ticks,pi,paint,finish,applyPBR,bake,photos,manager,sky,pbrMaterial} from './world.js'

export let opened=false
const rand=T.MathUtils.seededRandom
const oak=finish('oak',0xb57045),walnut=finish('walnut',0x9a826c),trim=finish('oak',0x402732)
const pine=finish('oak',0x417774),ivory=finish('plaster',0xfff8ef),stone=finish('stone',0xa29a93)
const gold=finish('steel',0xf2b75c),iron=finish('steel',0x443645),steel=finish('steel',0xb9cdd6)
const paper=finish('paper',0xfff0ce),cloth=c=>finish('linen',c),lit=color=>({color,unlit:true})
const milk=cloth(0xffe2b2),honey=lit(0xffe8a1),ink={color:0x241f31}
const plane=new T.PlaneGeometry(),up=new T.Vector3(0,1,0)
const starLayers=[],extras=group(0,0,0),smoke=group(-3.42,5.95,-1.55)
let moonlight,readingLight
let treeQuality=0
const nightTrees=[]
function applyTreeQuality(){
 nightTrees.forEach((t,i)=>t.visible=treeQuality===2||(treeQuality===1?i<10:i<4))
}
export function houseQuality(level){
 treeQuality=level
 applyTreeQuality()
 moonlight.castShadow=level>0
 readingLight.visible=level===2
 readingLight.shadow.needsUpdate=true
 moonlight.shadow.needsUpdate=true
 extras.visible=level>0
 smoke.children.forEach((p,i)=>p.visible=i<[3,7,11][level])
 starLayers.forEach((p,i)=>p.visible=level>=i)
}

const models=new GLTFLoader(manager)
function furniture(file,x,z,setup,y=.33,ry=0,scale=1){
 models.loadAsync('./models/'+file+'.glb').then(({scene})=>{
 scene.position.set(x,y,z)
 scene.rotation.y=ry
 if(scale!==1)scene.scale.setScalar(scale)
 scene.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true})
 setup(scene)
 home.add(scene)
 if(moonlight)moonlight.shadow.needsUpdate=true
 if(readingLight)readingLight.shadow.needsUpdate=true
 }).catch(error=>console.warn(file,error))
}
function furnish(scene){
 const surfaces={oak,walnut,gold}
 scene.traverse(o=>{if(o.isMesh)o.userData.finish=surfaces[o.material.name]})
 bake(scene)
}
function upholstery(scene){
 scene.traverse(o=>{
 if(o.isMesh&&o.material.aoMap)applyPBR(o.material,'linen')
 })
}

function light(x,y,z,color,power,range){
 const l=new T.PointLight(color,power,range,2)
 l.position.set(x,y,z);home.add(l);return l
}
const soft=paint(128,128,a=>{
 const g=a.createRadialGradient(64,64,0,64,64,64)
 for(const [r,v] of [[0,1],[.2,.69],[.56,.2],[1,0]])g.addColorStop(r,'rgba(255,255,255,'+v+')')
 a.fillStyle=g;a.fillRect(0,0,128,128)
})
function glow(x,y,z,size,opacity=.55,color=0xffa13d,parent=home){
 const s=new T.Sprite(new T.SpriteMaterial({map:soft,color,opacity,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}))
 parent.add(s);s.position.set(x,y,z);s.scale.setScalar(size);return s
}
function pool(x,y,z,w,d,color=0x1e1123,opacity=.5){
 const patch=new T.Mesh(plane,new T.MeshBasicMaterial({map:soft,color,transparent:true,opacity,depthWrite:false,blending:color===0x1e1123?T.NormalBlending:T.AdditiveBlending,toneMapped:false}))
 home.add(patch);patch.position.set(x,y,z);patch.scale.set(w,d,1);patch.rotation.x=-pi/2
 return patch
}
function beam(a,b,r,c,parent=home,n=7){
 const v=new T.Vector3(...b).sub(new T.Vector3(...a))
 const m=cyl(...a,r,v.length(),c,n,1,parent)
 m.position.addScaledVector(v,.5);m.quaternion.setFromUnitVectors(up,v.normalize());return m
}
function hoop(x,y,z,r,t,c,parent=home){
 return mesh(new T.TorusGeometry(r,t,6,24),x,y,z,1,1,1,c,parent)
}
function cushion(x,y,z,w,h,d,r,c,parent=home){
 return mesh(new RoundedBoxGeometry(w,h,d,2,r),x,y,z,1,1,1,c,parent)
}
// Round the faces as well as the corners, then flatten to the pillow's proportions.
const puff=new RoundedBoxGeometry(1,1,1,5,.33)
function drape(x,y,z,w,d,c,fold){
 const g=new T.PlaneGeometry(w,d,w>1?72:32,Math.ceil(d*24)).rotateX(-pi/2)
 const {position}=g.attributes
 for(let i=0;i<position.count;i++){
 position.setXYZ(i,...fold(position.getX(i),position.getZ(i)))
 }
 g.computeVertexNormals()
 mesh(g,x,y,z,1,1,1,c)
}
function decal(map,x,y,z,w,h,u=0,v=0,b=1,d=1,parent=home,unlit=true){
 const g=plane.clone(),uv=g.attributes.uv
 for(let i=0;i<4;i++)uv.setXY(i,u+uv.getX(i)*b,1-v-d+uv.getY(i)*d)
 return mesh(g,x,y,z,w,h,1,{map,color:map===labels?0xdcdcdc:0xffffff,unlit},parent)
}
const labels=paint(1024,1024,()=>{}),labelsUsed=new Map()
labels.anisotropy=8
const LC={w:1024,h:1024,cw:512,ch:84,iw:508,ih:80}
function label(s,x,y,z,w,h,bg='#593038',fg='#ffeab2',parent=home){
 const key=s+bg+fg
 if(!labelsUsed.has(key)){
 const a=labels.image.getContext('2d'),i=labelsUsed.size,X=i%2*LC.cw,Y=Math.floor(i/2)*LC.ch
 a.fillStyle=bg;a.fillRect(X,Y,LC.cw,LC.ch);a.fillStyle=fg
 a.textAlign='center';a.textBaseline='middle'
 const base=60,sx=(LC.iw/LC.ih)/(w/h)
 a.font='bold '+base+'px "Microsoft YaHei", "Segoe UI Emoji", sans-serif'
 const tw=a.measureText(s).width
 const fs=Math.min(base,64,base*436/(tw*sx))
 a.font='bold '+fs+'px "Microsoft YaHei", "Segoe UI Emoji", sans-serif'
 a.save();a.translate(X+LC.cw/2,Y+LC.ch/2);a.scale(sx,1);a.fillText(s,0,0);a.restore()
 labelsUsed.set(key,[(X+2)/LC.w,(Y+2)/LC.h])
 }
 return decal(labels,x,y,z,w,h,...labelsUsed.get(key),LC.iw/LC.w,LC.ih/LC.h,parent)
}
// A sheet of five illustrated travel prints and one moonlit desktop wallpaper.
const prints=paint(512,512,a=>{
 for(let i=0;i<6;i++){
 a.save();a.translate(i%2*256,Math.floor(i/2)*170);a.beginPath();a.rect(0,0,256,170);a.clip()
 const sky=a.createLinearGradient(0,0,0,135)
 sky.addColorStop(0,['#cb7370','#56a4b1','#81568a','#547894','#638ed6','#101749'][i])
 sky.addColorStop(1,['#ffdc83','#ffedad','#ffad76','#f8c8a0','#f5bbac','#6cafe6'][i])
 a.fillStyle=sky;a.fillRect(0,0,256,170)
 a.fillStyle='#fff4bf';a.beginPath();a.arc(185-i%3*56,44,21,0,2*pi);a.fill()
 for(let j=0;j<3;j++){
 a.fillStyle=['#63578580','#485883','#203755'][j];a.beginPath();a.moveTo(-5,140)
 for(let x=0;x<270;x+=12)a.lineTo(x,80+j*15+14*Math.sin(x*.053+i+j)+rand()*8)
 a.lineTo(270,150);a.fill()
 }
 a.fillStyle='#204266';a.fillRect(0,119,256,51)
 for(let k=0;k<110;k++){
 a.fillStyle=k%4?'#88c3db69':'#ffe09c99';a.fillRect(rand()*256,120+rand()*50,rand()*18,1.4)
 }
 a.fillStyle='#192440'
 if(i===0){
 // Cable stays and two bridge pylons over the Xiang River.
 for(const x of [54,163]){
 a.fillRect(x-4,43,8,79)
 for(let j=-4;j<=4;j++){
 a.strokeStyle='#32263d';a.lineWidth=2
 a.beginPath();a.moveTo(x,45);a.lineTo(x+14*j,108);a.stroke()
 }
 }
 a.fillRect(0,106,256,7)
 }else if(i===1||i===2){
 const cx=i===1?63:158
 for(let j=0;j<(i===1?5:3);j++){
 const y=119-(i===1?15:23)*j,b=i===1?30-3*j:67-12*j
 a.fillStyle='#271f36';a.fillRect(cx-b*.62,y-19,b*1.24,21)
 a.beginPath();a.moveTo(cx-b,y-22);a.quadraticCurveTo(cx-b*.6,y-14,cx,y-37)
 a.quadraticCurveTo(cx+b*.6,y-14,cx+b,y-22);a.lineTo(cx+b*.72,y-12);a.lineTo(cx-b*.72,y-12);a.fill()
 a.fillStyle='#ffc06e'
 for(let x=-b*.5;x<b*.51;x+=9)a.fillRect(cx+x,y-10,4,6)
 }
 }else if(i===3){
 a.fillRect(0,91,256,30);a.fillRect(89,60,74,38)
 for(let x=0;x<256;x+=18)a.fillRect(x,81,11,14)
 a.beginPath();a.moveTo(71,62);a.lineTo(126,35);a.lineTo(181,62);a.fill()
 a.fillStyle='#fca974';a.beginPath();a.arc(126,115,13,pi,2*pi);a.fill();a.fillRect(113,114,26,7)
 }else if(i===4){
 a.beginPath();a.moveTo(103,123);a.lineTo(150,123);a.lineTo(139,132);a.lineTo(112,132);a.fill()
 a.fillStyle='#fff5ce';a.beginPath();a.moveTo(126,80);a.lineTo(126,119);a.lineTo(151,119);a.fill()
 }else{
 for(let k=0;k<25;k++){
 const x=k*11,y=88+rand()*28
 a.fillStyle='#1d2848';a.fillRect(x,y,12,120-y)
 a.fillStyle='#ffbd68';a.fillRect(x+3,y+4,3,4)
 }
 }
 if(i===5){
 a.fillStyle='#fff';for(let k=0;k<75;k++)a.fillRect(rand()*256,rand()*64,1,1)
 a.font='10px sans-serif';a.fillText('莲 华 古 城',101,155)
 }
 a.restore()
 }
})
function print(i,x,y,z,w,parent=home){
 if(i<5&&C.cities[i].photo)return decal(photos[i],x,y,z,w,w*.66,0,0,1,1,parent)
 return decal(prints,x,y,z,w,w*.65,(i%2*256+2)/512,(Math.floor(i/2)*170+2)/512,252/512,166/512,parent)
}

function forest(){
 const hero=[[-9.4,-3.3,5.4,0],[-12.2,-7.4,6.8,1],[-8.9,-9.4,4.8,2],[-13.5,-1.2,6.0,1]]
 const spots=hero.map(([x,z,h,k])=>({x,z,h,k}))
 for(let i=0;spots.length<20&&i<300;i++){
  const a=i*2.4,x=Math.sin(a)*(11+rand()*12),z=Math.cos(a)*(13+rand()*10)-3,h=3.2+rand()*3.2
  if(z>0&&Math.abs(x)<8)continue
  // Leave a view past the trees from the bedroom sill.
  if(x>5&&Math.abs(z+6.17+.58*(x-5))<4)continue
  spots.push({x,z,h,k:i%3})
 }
 models.loadAsync('./models/night/fir_sapling.glb').then(({scene})=>{
  const variant={}
  scene.traverse(o=>{if(/^fir_[abc]$/.test(o.name))variant[o.name.slice(4)]=o})
  const keys=Object.keys(variant).sort()
  if(!keys.length)throw Error('fir_sapling meshes missing')
  const heights={},size=new T.Vector3()
  for(const key of keys)heights[key]=new T.Box3().setFromObject(variant[key]).getSize(size).y
  for(const [i,s] of spots.entries()){
   const key=keys[s.k%keys.length],tree=variant[key].clone(true)
   const sy=s.h/heights[key]
   tree.scale.set(sy*1.5,sy,sy*1.5)
   tree.position.set(s.x,0,s.z)
   tree.rotation.y=rand()*pi*2
   tree.traverse(o=>{if(o.isMesh){
    o.castShadow=true;o.receiveShadow=true
    o.material.color.setRGB(.66,.76,.9);o.material.envMapIntensity=.4
   }})
   home.add(tree);nightTrees.push(tree)
  }
  applyTreeQuality()
  if(moonlight)moonlight.shadow.needsUpdate=true
 }).catch(error=>console.warn('fir_sapling',error))
}

function night(){
 sky(home,true)
 home.add(new T.HemisphereLight(0xa8bef7,0x4e4c4a,.48))
 moonlight=new T.DirectionalLight(0x86b4ff,2.3)
 moonlight.position.set(-7,12,5);moonlight.castShadow=true
 const shadow=moonlight.shadow
 Object.assign(shadow.camera,{left:-11,right:11,top:11,bottom:-11,near:.1,far:36})
 shadow.camera.updateProjectionMatrix();shadow.mapSize.set(1536,1536)
 shadow.normalBias=.022;shadow.bias=-.00025;shadow.autoUpdate=false;shadow.needsUpdate=true
 home.add(moonlight)
 for(let i=0;i<3;i++){
 const pts=[]
 for(let j=0;j<[2000,650,1200][i];j++){
 const a=rand()*2*pi,b=rand()*1.4
 pts.push(71*Math.cos(a)*Math.cos(b),71*Math.sin(b),71*Math.sin(a)*Math.cos(b))
 }
 const stars=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pts,3)),
 new T.PointsMaterial({size:[.2,.54,.28][i],map:soft,transparent:true,depthWrite:false,blending:T.AdditiveBlending,color:[0x91abda,0xffedcc,0x84bbff][i]}))
 home.add(stars);starLayers.push(stars)
 if(i)ticks.push(t=>stars.material.opacity=.72+.27*Math.sin(t*(1+i*.28)+i*3))
 }
 for(let i=0;i<138;i++){
 const a=i*2.4,r=30+rand()*19,h=2+rand()*7
 const tower=group(Math.sin(a)*r,h/2,Math.cos(a)*r)
 tower.rotation.y=a+pi
 box(0,0,0,2.4,h,2,lit(r<38?0x1b2549:0x323760),tower)
 for(let j=0;j<12;j++)box((j%4-1.5)*.46,(Math.floor(rand()*10)-4.5)*h/11,1.01,.17,.12,.02,
 lit([0xffbf80,0x86aad7,0xffdc9c,0x455181][j%4]),tower)
 }
 for(let i=0;i<66;i++){
 const a=i*2.4,x=Math.sin(a)*25,z=Math.cos(a)*25
 orb(x,-.23,z,7+rand()*5,1+rand()*3,5,lit(i%2?0x102138:0x132640))
 }
 forest()
 for(let i=0;i<11;i++){
 const p=glow(0,0,0,.6,.15,0xbfccea,smoke)
 ticks.push(t=>{
 const f=(i*.618+t*.116)%1
 p.position.set(-f*f*1.8+.12*Math.sin(8*f+t),f*3,.24*Math.cos(i+f*4))
 p.scale.setScalar(.45+1.38*f);p.material.opacity=.14*(1-f)
 })
 }
}
function plant(x,y,z,size,bloom=false,parent=home){
 for(let i=0;i<9;i++){
 const a=i*2.4,r=size*(.18+rand()*.46)
 const leaf=orb(x+Math.sin(a)*r,y+size*(.3+rand()*.45),z+Math.cos(a)*r,size*.32,size*(.8+rand()*.5),size*.18,
 {color:[0x34715d,0x589556,0x86b363,0x25605a][i%4]},parent)
 leaf.rotation.order='YXZ';leaf.rotation.y=a;leaf.rotation.x=.35+rand()*.9
 }
 if(!bloom)return
 const p=group(x,y+size*1.12,z,parent);p.rotation.set(-.45,rand()-.5,rand())
 const color={color:[0xff675e,0xffb342,0xff9f96,0xffefc9][Math.floor(rand()*4)]}
 for(let j=0;j<5;j++){
 const a=j*2*pi/5
 orb(Math.sin(a)*size*.23,Math.cos(a)*size*.23,0,size*.36,size*.48,size*.22,color,p).rotation.z=-a
 }
 orb(0,0,size*.09,size*.27,size*.27,size*.2,honey,p)
}
function pot(x,y,z,r,parent=home){
 const clay=finish('stone',0xc65b41)
 cyl(x,y+r*.72,z,r*.76,r*1.44,clay,12,1.27,parent)
 cyl(x,y+r*1.34,z,r*1.05,r*.24,clay,12,1,parent)
 cyl(x,y+r*1.48,z,r*.92,.02,trim,12,1,parent)
 plant(x,y+r*1.44,z,r*1.5,true,parent)
}
function lantern(x,y,z,s){
 cyl(x,y,z,.108*s,.32*s,honey,8)
 for(const i of [-1,1]){
 cyl(x,y+i*.17*s,z,.157*s,.045*s,iron,8)
 for(const j of [-1,1])box(x+i*.085*s,y,z+j*.085*s,.016*s,.34*s,.016*s,iron)
 }
 cyl(x,y+.24*s,z,.19*s,.116*s,iron,8,.26)
 orb(x,y+.32*s,z,.07*s,.08*s,.07*s,gold)
 glow(x,y,z+.12*s,1.11*s,.48)
}
function garden(){
 box(0,-.12,0,96,.2,96,finish('grass',0x416455))
 for(let i=0;i<17;i++){
 const z=1.53+i*.66,cut=rand()*.84-.42
 for(const s of [-1,1]){
 const w=1.02-cut*s
 cushion(cut+s*w/2,.009,z,w-.025,.088,.63,.043,finish('stone',i%3?0xb0a8a6:0x948f95)).rotation.y=(rand()-.5)*.036
 }
 }
 for(const s of [-1,1]){
 for(let j=0;j<14;j++){
 const x=s*(1.18+j*.431)
 box(x,.39,7,.12,.82,.11,oak);cyl(x,.855,7,.096,.13,oak,4,0).rotation.y=pi/4
 box(s*6.75,.39,j*.65-.9,.115,.82,.12,oak)
 }
 for(const y of [.23,.61]){
 box(s*6.75,y,3.2,.1,.1,8.6,walnut);box(s*3.98,y,7,5.74,.1,.1,walnut)
 }
 block(s*3.98,7,5.74,.2);block(s*6.75,3.2,.2,8.6)
 for(const z of [2.4,6.95,9.6]){
 const x=s*1.32
 box(x,.27,z,.19,.57,.19,walnut);box(x,.55,z,.29,.07,.29,oak)
 lantern(x,.72,z,.83);pool(x,.058,z,3.5,3.24,0xff8725,.64)
 }
 for(let i=0;i<95;i++){
 const x=s*(1.32+rand()*5.1),z=.45+rand()*10
 const size=.13+rand()*.28
 plant(x,0,z,size,i%3===1)
 }
 for(let i=0;i<650;i++){
 const x=s*(1.07+rand()*5.6),z=.32+rand()*11
 cyl(x,.055,z,.031,.09+rand()*.18,{color:[0x508362,0x83a863,0x327566][i%3]},3,0).rotation.z=rand()-.5
 }
 for(let i=0;i<20;i++){
 const x=s*(1.12+rand()*5.4),z=rand()*9,y=.42+rand()*.7
 const p=glow(x,y,z,.075,.95,0xffec8b,extras)
 ticks.push(t=>p.position.y=y+.12*Math.sin(t*1.16+i))
 }
 }
 block(-2.7,5,.78,.53)
 box(-2.7,.59,5,.15,1.18,.15,oak)
 box(-2.7,1.09,5,.92,.08,.6,walnut)
 pool(-2.7,.003,5,1.419,.85)
 const red=finish('steel',0xe5433c)
 cushion(-2.7,1.39,5,.78,.55,.52,.115,red)
 box(-2.7,1.44,5.27,.56,.07,.04,ink)
 box(-2.7,1.55,5.3,.39,.213,.018,paper).rotation.z=.14
 for(const s of [-1,1])beam([-2.7,1.53,5.312],[-2.7+s*.185,1.64+s*.027,5.312],.007,oak)
 orb(-2.7,1.53,5.32,.055,.055,.022,red)
 box(-2.29,1.66,5,.035,.55,.04,gold);box(-2.17,1.87,5,.26,.15,.045,red)
 if(C.roads.length){
 box(3.97,1.12,2,.135,2.3,.14,oak)
 C.roads.forEach((s,i)=>{
 const board=group(3.97,2.18-i*.36,2.12);board.rotation.z=(i-1)*.08
 box(0,0,0,1.44,.33,.09,walnut,board)
 label(s,0,0,.047,1.37,.278,['#366764','#9a4435','#805330'][i],'#ffebbd',board)
 })
 }
 for(const x of [-6.2,-3.73])box(x,1.25,2.7,.075,2.5,.075,walnut)
 beam([-6.2,2.36,2.7],[-3.73,2.36,2.7],.012,trim)
 for(let i=0;i<3;i++){
 const x=-5.7+i*.73
 for(const dx of [-.19,.19])box(x+dx,2.35,2.74,.035,.13,.055,oak)
 for(let j=-3;j<=3;j++){
 const z=2.72+.035*Math.cos(j*1.5)
 box(x+j*.08,1.99,z,.093,.74,.045,cloth([0xe69383,0xf5dcaa,0x76baca][i])).rotation.x=.1
 box(x+j*.08,1.68,z-.039,.092,.035,.049,milk)
 }
 }
 const bag=group(1.29,.62,.69);bag.rotation.y=-.3
 cushion(0,0,0,.59,.77,.35,.085,pine,bag)
 for(const s of [-1,1]){
 box(s*.195,0,0,.05,.78,.357,walnut,bag)
 cyl(s*.18,-.41,0,.06,.055,iron,10,1,bag).rotation.x=pi/2
 box(s*.113,.455,0,.025,.155,.04,gold,bag)
 }
 box(0,.533,0,.274,.05,.068,walnut,bag)
 C.cities.slice(1,4).forEach(({name},i)=>label(name,.047*(i-1),.2-i*.2,.185,.29,.144,['#ac4239','#365790','#c88230'][i],'#fff6cf',bag).rotation.z=.23-i*.27)
}

function windowFrame(x,z,angle){
 const frame=group(x,1.99,z);frame.rotation.y=angle
 const glass=new T.Mesh(plane,new T.MeshBasicMaterial({color:angle?0x82bbff:0xffc66f,opacity:angle?.12:.25,transparent:true,side:T.DoubleSide,depthWrite:false}))
 glass.scale.set(2.24,1.68,1);frame.add(glass)
 for(const s of [-1,1]){
 box(s*1.13,0,0,.125,1.9,.34,walnut,frame)
 box(0,s*.86,0,2.38,.13,.34,walnut,frame)
 box(s*.44,0,0,.055,1.67,.14,oak,frame)
 box(0,s*.76,0,2.16,.048,.2,oak,frame)
 box(s*.88,.048,-.21,.47,1.84,.04,milk,frame)
 for(let j=0;j<7;j++){
 const c=j%2?0xde9671:0xffd2a3
 const fold=cyl(s*(.69+j*.079),.053,-.234+Math.cos(j)*.028,.082,1.866,cloth(c),8,.78,frame)
 fold.rotation.z=-s*.048
 }
 box(s*.926,-.29,-.257,.55,.085,.184,walnut,frame)
 }
 box(0,.33,0,2.14,.058,.145,oak,frame)
 box(0,-.93,0,2.58,.112,.65,oak,frame)
 if(angle)pot(-.36,-.874,-.185,.098,frame)
 beam([-1.32,1.03,-.22],[1.32,1.03,-.22],.027,gold,frame)
 if(!angle){
 const pane=new T.Mesh(plane,new T.MeshBasicMaterial({map:soft,color:0xff932d,transparent:true,opacity:.82,depthWrite:false,blending:T.AdditiveBlending}))
 pane.position.z=.025;pane.scale.set(2.24,1.68,1);frame.add(pane)
 pool(x,.019,1.09,3.9,3.2,0xff912f,.3)
 box(0,-.835,.299,2.07,.27,.32,pine,frame)
 box(0,-.71,.31,2.16,.045,.36,oak,frame)
 for(let j=0;j<12;j++)plant(j*.17-.94,-.7,.32,.16+rand()*.13,j%2===0,frame)
 }
}
function cottage(){
 block(0,-8,10,.16)
 box(0,.14,-4,10,.32,8,stone)
 box(0,.309,-4,10,.04,8,oak)
 mesh(plane,0,.33,-4,10,8,1,finish('floor')).rotation.x=-pi/2
 box(0,2,-8,10,3.4,.16,ivory)
 box(0,3.68,-4,10,.12,8,finish('ceiling',0xa97455))
 for(let i=0;i<5;i++)box(0,3.55,-.28-i*1.88,10,.17,.16,walnut)
 for(const s of [-1,1]){
 block(s*5,-4,.16,8);block(s*3,0,4,.2)
 if(s===-1){
 for(const [z,d] of [[-7.39,1.22],[-2.46,4.92]])box(-5,2,z,.16,3.4,d,ivory)
 box(-5,.70,-5.85,.16,.80,1.86,ivory)
 box(-5,3.22,-5.85,.16,.96,1.86,ivory)
 }else{
 for(const [z,d] of [[-2.525,5.05],[-7.645,.71]])box(5,2,z,.16,3.4,d,ivory)
 for(const y of [.72,3.26])box(5,y,-6.17,.16,.86,2.24,ivory)
 windowFrame(5,-6.17,pi/2)
 }
 for(const [x,w] of [[1.365,.77],[4.495,1.01]])box(x*s,2,0,w,3.4,.2,ivory)
 for(const y of [.72,3.26])box(s*2.87,y,0,2.24,.86,.2,ivory)
 windowFrame(s*2.87,0,0)
 for(const y of [.43,1.02,3.42])box(4.88*s,y,-4,.09,.126,8,walnut)
 for(let j=0;j<34;j++)box(s*4.908,.74,-.14-j*.234,.05,.56,.226,oak)
 for(const x of [1,4.91])box(s*x,1.93,.125,.19,3.5,.24,{...walnut,turn:true})
 for(let j=0;j<8;j++)box(s*(1.23+j*.51),.265,.13,.499,.5,.17,stone)
 box(3*s,.55,.17,4.16,.1,.23,walnut)
 for(const x of [1.73,4.04])box(x*s,2,.118,.103,3.3,.13,oak)
 for(let j=0;j<12;j++){
 const x=.238+j*.471
 box(s*x,5.87-x*.41,-4,.535,.145,9.62,finish('slate',0x52617d)).rotation.z=-s*.389
 }
 box(s*2.83,4.6,.77,6.22,.27,.26,walnut).rotation.z=-s*.389
 box(s*2.83,4.72,.92,6.22,.067,.068,oak).rotation.z=-s*.389
 for(let j=0;j<10;j++)box(s*5.12,3.46,.38-j*.98,.89,.144,.127,walnut)
 for(const x of [1.42,3.04,4.21]){
 box(x*s,4.635-x*.205,.127,.125,2.19-x*.41,.185,walnut)
 beam([x*s,3.61,.19],[(x+.977)*s,5.651-(x+.977)*.41,.19],.06,walnut)
 }
 for(let i=0;i<14;i++){
 const x=(i+.5)*.399,y=5.58-x*.41-.15*Math.abs(Math.sin(x*1.69))
 if(i)beam([s*(x-.399),5.58-(x-.399)*.41-.15*Math.abs(Math.sin((x-.399)*1.69)),.975],[s*x,y,.975],.012,iron)
 box(s*x,y-.04,.975,.033,.095,.035,iron)
 orb(s*x,y-.115,.975,.082,.118,.082,honey)
 glow(s*x,y-.115,1,.38,.57)
 }
 box(s*1.355,2.25,.16,.17,.56,.16,iron)
 beam([s*1.355,2.56,.16],[s*1.355,2.56,.441],.028,iron)
 lantern(s*1.355,2.27,.436,1.07)
 light(s*1.355,2.26,.68,0xffa04c,2.85,3.95)
 pot(s*1.79,.01,1.15,.305)
 block(s*1.79,1.15,.57,.57);block(s,0,.21,.42)
 for(let j=0;j<5;j++){
 const x=s*(4.87-j*.17)
 for(let i=0;i<7-j;i++)plant(x,3.27-i*.139,.285,.144,i===4)
 }
 }
 for(let j=0;j<25;j++)box(0,3.62+j*.09,0,10.45-j*.418,.092,.18,finish('oak',0xc38758))
 box(0,3.55,.18,10.51,.19,.26,trim)
 box(0,5.89,-4,.23,.16,9.56,walnut)
 cyl(0,4.46,.168,.663,.174,walnut,40).rotation.x=pi/2
 cyl(0,4.46,.265,.548,.047,lit(0xffce76),40).rotation.x=pi/2
 hoop(0,4.46,.299,.549,.035,gold)
 for(let j=0;j<4;j++)box(0,4.46,.302,.038,1.1,.057,walnut).rotation.z=j*pi/4
 glow(0,4.46,.39,2.66,.72)
 for(let j=0;j<10;j++)box(-3.42,4.08+j*.193,-1.55,.713,.185,.72,finish('stone',j%2?0xb15d48:0x964837))
 box(-3.42,5.94,-1.55,.88,.15,.87,trim)
 box(0,2.99,0,2,1.21,.22,ivory)
 box(0,2.465,-.145,2.143,.146,.152,walnut)
 for(const s of [-1,1])box(s*.996,1.393,-.143,.139,2.174,.159,walnut)
 box(0,2.987,.19,2.08,.586,.16,walnut)
 if(C.sign)label(C.sign,0,2.99,.28,1.969,.449)
 if(C.plates.length)for(const s of [-1,1]){
 box(s*1.396,3,.184,.624,.294,.07,paper)
 label(C.plates[s<0?0:1],s*1.396,3,.223,.581,.258,'#245389')
 }
 for(let i=0;i<3;i++){
 box(0,.05+i*.105,1.07-i*.408,2.96-i*.17,.114,.418,walnut)
 box(0,.106+i*.105,1.093-i*.408,3-i*.17,.03,.425,oak)
 }
 block(-.95,-.95,.18,1.95,()=>opened)
 const door=group(-.95,.33,.03)
 for(let i=0;i<10;i++)box(.095+i*.19,1.065,0,.188,2.13,.138,{...pine,turn:true},door)
 for(const s of [-1,1]){
 for(const y of [.15,1.08,1.99])box(.95,y,s*.082,1.9,.137,.063,walnut,door)
 for(const x of [.087,.947,1.81])box(x,1.065,s*.082,.123,2.13,.066,walnut,door)
 for(const x of [.51,1.38]){
 box(x,1.53,s*.086,.617,.631,.067,oak,door)
 box(x,1.53,s*.125,.53,.55,.025,lit(0xffc77a),door)
 for(const a of [0,pi/2])box(x,1.53,s*.15,.033,.567,.03,walnut,door).rotation.z=a
 }
 box(1.655,.922,s*.123,.105,.3,.057,iron,door)
 orb(1.655,.98,s*.19,.123,.122,.125,gold,door)
 }
 bake(door)
 block(0,0,2,.16,()=>door.rotation.y<1.35)
 target(0,1.55,.2,C.open,()=>{opened=true;play('door',opened)},()=>!opened)
 target(0,1.55,.2,C.closeDoor,()=>{
 if(Math.abs(camera.position.x)<=1.3&&Math.abs(camera.position.z)<=.5)return C.blocked
 opened=false;play('door',opened)
 },()=>opened)
 ticks.push((t,k)=>door.rotation.y+=(Number(opened)*1.57-door.rotation.y)*k)
}

const rugMap=paint(1024,768,a=>{
 const w=512,h=384
 a.scale(2,2)
 a.fillStyle='#974536';a.fillRect(0,0,w,h)
 for(const [inset,color,line] of [[5,'#dc8b53',6],[13,'#472c36',5],[36,'#ffe4a0',3],[41,'#412b38',5],[50,'#ecaa5e',2]]){
 a.strokeStyle=color;a.lineWidth=line;a.strokeRect(inset,inset,w-inset*2,h-inset*2)
 }
 function diamond(x,y,r,c){
 a.fillStyle=c;a.beginPath();a.moveTo(x-r,y);a.lineTo(x,y-r);a.lineTo(x+r,y);a.lineTo(x,y+r);a.fill()
 }
 for(let j=0;j<2;j++){
 for(let x=26;x<505;x+=20)diamond(x,j?358:26,7,x%40>20?'#ffca75':'#552f37')
 for(let y=46;y<354;y+=20)diamond(j?486:26,y,7,y%40>20?'#ffca75':'#552f37')
 }
 for(let i=-3;i<=3;i++)for(let j=-2;j<=2;j++){
 const x=256+i*54,y=192+j*54
 diamond(x,y,25,'#ca6949');diamond(x,y,17,(i+j)%2?'#e99d5c':'#68363a');diamond(x,y,9,'#913734')
 diamond(x,y,4,'#ffd78c')
 for(const s of [-1,1])for(const t of [-1,1])diamond(x+18*s,y+18*t,4,'#efb46b')
 }
 for(const [r,c] of [[125,'#552f39'],[117,'#f7c374'],[109,'#21565a'],[92,'#387674'],[77,'#efa75a'],[69,'#8b3d37'],[48,'#e19250'],[29,'#592739']])diamond(256,192,r,c)
 for(const s of [-1,1])for(const t of [-1,1])for(let i=1;i<8;i++)diamond(256+s*12*i,192+t*12*(8-i),5,'#f8c679')
 for(let i=0;i<8;i++)diamond(256+13*Math.cos(i*pi/4),192+13*Math.sin(i*pi/4),6,'#f8c679')
 a.setLineDash([3,2]);a.strokeStyle='#efb274';a.lineWidth=1
 a.strokeRect(9,9,w-18,h-18)
 for(let y=0;y<h;y+=2){a.fillStyle='#380e1a26';a.fillRect(0,y,w,.7)}
 for(let x=0;x<w;x+=2){a.fillStyle='#ffe6aa1c';a.fillRect(x,0,.65,h)}
})
function pendant(x,y,z,r,flared=false){
 cyl(x,3.57,z,.14,.1,iron)
 beam([x,3.59,z],[x,y+.25,z],.014,iron)
 cyl(x,y+.225,z,.094,.159,gold)
 if(flared){
 const profile=[[r,-.024],[r,.004],[.31,.033],[.217,.068],[.155,.135],[.125,.204],[.086,.225]]
 mesh(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),36),x,y,z,1,1,1,pine)
 for(const h of [.214,.279])cyl(x,y+h,z,.109,.014,gold,24)
 for(let i=0;i<7;i++)cyl(x,y+.312+i*.032,z,.017,.013,walnut,8)
 cyl(x,3.513,z,.103,.024,gold,24)
 }else cyl(x,y+.09,z,r,.23,pine,24,.34)
 cyl(x,y-.027,z,r+.006,.029,gold,24)
 cyl(x,y-.045,z,r*.93,.016,flared?lit(0xffbe68):honey,24)
 orb(x,y-.077,z,.164,.151,.164,honey);glow(x,y-.151,z,1.04,.4)
 light(x,y-.21,z,0xffbd78,flared?2.2:6.45,5.75)
}
const latte=paint(128,128,a=>{
 a.fillStyle='#924626';a.fillRect(0,0,128,128)
 a.strokeStyle='#ebac64';a.lineWidth=6;a.beginPath();a.arc(64,64,59,0,2*pi);a.stroke()
 a.fillStyle='#ffdfa7'
 for(let j=0;j<4;j++)for(const s of [-1,1]){
 a.beginPath();a.ellipse(64+s*(16-2*j),43+12*j,19-3*j,8,-s*.52,0,2*pi);a.fill()
 }
 a.fillRect(62,50,4,46)
})
function mug(x,y,z,c){
 const glaze={color:c.color,roughness:.22}
 const profile=[[.047,0],[.054,.003],[.054,.01],[.066,.018],[.072,.041],[.077,.15],[.079,.159],[.076,.164],[.07,.163],[.068,.154],[.066,.132]]
 mesh(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),24),x,y,z,1,1,1,glaze)
 hoop(x+.082,y+.088,z,.046,.012,glaze).scale.y=1.13
 hoop(x,y+.146,z,.077,.0025,gold).rotation.x=pi/2
 mesh(new T.CircleGeometry(.068,32),x,y+.145,z,1,1,1,{map:latte,color:0xffffff}).rotation.x=-pi/2
}
function book(x,y,z,w,c){
 box(x,y,z,w,.049,w*.71,paper)
 for(const s of [-1,1])box(x,y+s*.027,z,w+.013,.009,w*.75,c)
 box(x-w*.5,y,z,.012,.06,w*.75,c)
}
function album(x,y,z,w,c,angle){
 const g=group(x,y,z);g.rotation.y=angle
 for(const s of [-1,1])cushion(0,s*.027,0,w,.009,w*.75,.004,c,g)
 for(let i=-1;i<=1;i++)box(.006,i*.016,0,w-.028,.015,w*.71,paper,g)
 cyl(.015-w/2,0,0,.031,w*.75,c,12,1,g).rotation.x=pi/2
 for(const s of [-1,1])cyl(.015-w/2,0,s*w*.25,.032,.012,gold,12,1,g).rotation.x=pi/2
 for(const s of [-1,1]){
 box(0,.032,s*w*.298,w*.842,.002,.004,gold,g)
 box(s*w*.42,.032,0,.004,.002,w*.6,gold,g)
 }
 box(0,.033,0,.064,.003,.064,gold,g).rotation.y=pi/4
 box(0,.035,0,.043,.002,.043,c,g).rotation.y=pi/4
 box(.042,-.009,w*.387,.035,.004,.077,cloth(0xc74838),g)
}
function livingWindow(){
 const x=-4.885,wz=-5.85,wy0=1.10,wy1=2.74,half=.93,mid=(wy0+wy1)/2
 // Real opening in the left wall; the view outside is a real dusk city photo, slightly defocused.
 const view=new T.TextureLoader(manager).load('./hdri/window_view.webp')
 view.colorSpace=T.SRGBColorSpace;view.anisotropy=8
 const backdrop=new T.Mesh(plane,new T.MeshBasicMaterial({map:view,toneMapped:false}))
 backdrop.position.set(x-.07,mid,wz);backdrop.rotation.y=pi/2;backdrop.scale.set(half*2+.14,wy1-wy0+.14,1)
 home.add(backdrop)
 const glass=new T.Mesh(plane,new T.MeshStandardMaterial({color:0x0b1018,transparent:true,opacity:.12,roughness:.05,metalness:0,depthWrite:false,side:T.DoubleSide}))
 glass.position.set(x+.02,mid,wz);glass.rotation.y=pi/2;glass.scale.set(half*2,wy1-wy0,1)
 glass.renderOrder=2
 home.add(glass)
 const fm=finish('steel',0x24262b),fx=x+.02
 for(const s of [-1,1])box(fx,mid,wz+s*half,.10,wy1-wy0+.08,.075,fm)
 for(const yy of [wy0,wy1])box(fx,yy,wz,.10,.075,half*2+.075,fm)
 box(fx,mid,wz,.08,.03,half*2,fm)
 box(fx,mid+(wy1-wy0)*.18,wz,.08,wy1-wy0,.03,fm)
 box(fx,mid,wz-half,.09,wy1-wy0,.03,fm)
 box(fx,mid,wz+half,.09,wy1-wy0,.03,fm)
 box(x+.085,wy0-.03,wz,.24,.055,half*2+.2,walnut)
 const rod=cyl(-4.80,wy1+.16,wz,.014,2.62,gold,12,1);rod.rotation.x=pi/2
 for(const s of [-1,1])orb(-4.80,wy1+.16,wz+s*1.31,.032,.032,.032,gold)
 for(const s of [-1,1]){
  const w=.5,h=wy1+.18-.36
  const geo=new T.PlaneGeometry(w,h,32,4)
  const p=geo.attributes.position
  for(let i=0;i<p.count;i++){
   const u=p.getX(i)/w+.5,v=p.getY(i)/h+.5
   p.setZ(i,(.038+.022*(1-v))*Math.sin(u*pi*6.5+s*1.3)+.012*Math.sin(u*pi*14+s)*(1-v))
  }
  geo.computeVertexNormals()
  const uv=geo.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/.27,uv.getY(i)*h/.27)
  const curtain=new T.Mesh(geo,pbrMaterial('wool',{side:T.DoubleSide}))
  curtain.position.set(-4.79,.36+h/2,wz+s*(half+.2))
  curtain.rotation.y=pi/2
  curtain.castShadow=curtain.receiveShadow=true
  home.add(curtain)
 }
}
function sofaSetup(scene){
 scene.traverse(o=>{
  if(!o.isMesh)return
  const n=o.material?.name||''
  if(n==='sofa'){o.material.color.set(0xffffff);applyPBR(o.material,'sofaOat');o.material.normalScale.set(1.12,1.12);o.material.aoMapIntensity=.7}
  else if(n==='sofaWelt'){o.material.color.set(0xb6a48f);applyPBR(o.material,'sofaOat')}
  else if(n==='walnut'){applyPBR(o.material,'walnut')}
 })
}
function blanketSetup(scene){
 scene.traverse(o=>{
  if(!o.isMesh)return
  const n=o.material?.name||''
  if(n==='throw'){o.material.color.set(0xffffff);applyPBR(o.material,'waffleRust');o.material.aoMapIntensity=.5;if(o.material.normalScale)o.material.normalScale.set(.95,.95)}
  else if(n==='fringe'){o.material.color.set(0xe6d6bd);applyPBR(o.material,'cotton')}
 })
}
function mushroomSetup(scene){
 scene.traverse(o=>{
  if(!o.isMesh)return
  const n=o.material?.name||''
  if(n==='lampGlow'){
   o.material=o.material.clone()
   o.material.color.set(0xffc78a)
   Object.assign(o.material,{emissive:new T.Color(0xffb266),emissiveIntensity:.75,roughness:.5})
   o.castShadow=false
  }else if(n==='brass'){o.material.color.set(0xd6a45c);applyPBR(o.material,'steel')}
  else if(n==='walnut'){applyPBR(o.material,'walnut')}
 })
}
function rug(x,z,w,d){
 mesh(new RoundedBoxGeometry(w,.026,d,3,.012),x,.343,z,1,1,1,{...finish('wool',0xf3ecdf),tile:.42})
 const stripe=finish('velvet',0xffffff),band=finish('cotton',0xd8c9b4),inset=.14
 for(const s of [-1,1]){
  box(x+s*(w/2-inset),.3585,z,.035,.004,d-inset*2,stripe)
  box(x,.3585,z+s*(d/2-inset),w-inset*2,.004,.035,band)
  for(let j=0;j<60;j++)box(x+s*(w/2+.03),.342,z+d*((j+.5)/60-.5),.06,.012,.012,band)
 }
}
function roundTable(x,z){
 const wood=finish('oak',0xc29466),legs=finish('walnut',0x7a5c48)
 const profile=[[0,.042],[.455,.042],[.492,.036],[.512,.022],[.516,.012],[.505,.004],[.47,0],[0,0]]
  .map(([r,y])=>new T.Vector2(r,y))
 mesh(new T.LatheGeometry(profile,56),x,.79,z,1,1,1,wood)
 for(let i=0;i<3;i++){
  const a=i*2*pi/3+.5
  beam([x+Math.sin(a)*.24,.80,z+Math.cos(a)*.24],[x+Math.sin(a)*.36,.333,z+Math.cos(a)*.36],.023,legs)
 }
}

function living(memory,bonus){
 // ---- left wall: dusk window, curtains, sideboard corner ----
 livingWindow()
 box(0,.385,-7.86,9.86,.11,.06,trim)
 box(-4.86,.385,-6.05,.05,.11,3.5,trim)
 furniture('living/sideboard',-4.45,-5.95,()=>{},.33,pi/2)
 block(-4.45,-5.95,.5,2.44)
 furniture('living/plant_small',-4.5,-6.6,()=>{},1.012,0,.86)
 furniture('living/mushroom_lamp',-4.47,-5.32,mushroomSetup,1.012,0,1)
 light(-4.42,1.28,-5.32,0xffe2c8,.42,2.2)
 glow(-4.47,1.3,-5.32,.26,.24,0xffb163)
 furniture('living/vase_ceramic',-4.46,-6.08,()=>{},1.012,0,1)
 furniture('living/frame_art',-4.66,-5.68,scene=>{
  scene.traverse(o=>{
   if(!o.isMesh)return
   if(/glass/i.test(o.material?.name||'')){o.material=o.material.clone();Object.assign(o.material,{transparent:true,opacity:.18,roughness:.05,depthWrite:false});o.castShadow=false}
  })
 },1.389,pi/2,.9)
 book(-4.36,1.034,-5.54,.30,cloth(0x55614f))
 book(-4.37,1.083,-5.57,.27,cloth(0xb27452))
 furniture('living/plant_tall',-4.25,-4.32,()=>{},.33,0,1)
 block(-4.25,-4.32,.5,.5)
 light(-4.2,2.05,-5.85,0x8aa6ff,5.2,5.8)
 // ---- rug + sofa ----
 rug(-.1,-5.42,3.55,2.6)
 pool(-.15,.358,-5.12,1.7,1.5,0x1b1412,.3)
 pool(-3.95,.336,-5.95,1.05,2.7,0x1b1412,.24)
 furniture('living/sofa_modern',-.08,-7.05,sofaSetup)
 block(-.08,-7.05,2.66,.94)
 pool(-.08,.3315,-6.72,3.3,1.5,0x1b1412,.42)
 furniture('living/blanket_modern',.22,-7.05,blanketSetup,.36)
 furniture('living/pillows_ph',-.56,-7.04,scene=>{
  scene.traverse(o=>{if(!o.isMesh)return;o.castShadow=o.receiveShadow=true;o.material.envMapIntensity=.3})
 },.80,0,.85)
 furniture('living/pillow_soft',0,0,scene=>{
  const source=scene.children[0]
  source.removeFromParent()
  for(const [x,y,z,ry,rx,tilt,kind,tint] of [[.44,1.01,-7.13,.36,-.2,.12,'velvet',0xc18a6c]]){
   const pillow=source.clone()
   pillow.position.set(x,y-.33,z);pillow.rotation.set(rx,ry,tilt)
   pillow.traverse(o=>{
    if(!o.isMesh||o.material?.name!=='pillow')return
    o.material=o.material.clone();o.material.color.set(tint);applyPBR(o.material,kind)
    if(o.material.normalScale)o.material.normalScale.set(1.15,1.15)
    o.material.aoMapIntensity=.5
   })
   scene.add(pillow)
  }
 })
 // ---- round oak coffee table (photos #03/#04) ----
 roundTable(-.15,-5.12)
 block(-.15,-5.12,1.08,1.08)
 furniture('living/vase_ceramic',-.36,-5.28,()=>{},.833,0,1)
 for(const [dx,dz,h,sx,sz] of [[0,0,.5,.05,.02],[.02,.02,.42,-.08,-.03],[-.01,.02,.46,.12,.05],[.03,-.02,.38,-.04,.1]]){
  beam([-.36+dx,1.17,-5.28+dz],[-.36+dx+sx,1.17+h,-5.28+dz+sz],.0035,walnut,home,5)
  orb(-.36+dx+sx,1.17+h,-5.28+dz+sz,.016,.024,.016,finish('cotton',0xb58a5c))
 }
 mug(-.13,.832,-4.94,ivory)
 mug(.06,.832,-5.37,pine)
 album(.13,.864,-5.03,.32,walnut,-.2)
 book(-.34,.857,-4.96,.28,cloth(0x39495a))
 // ---- pendant globe lamp ----
 const pX=-.15,pZ=-5.12
 furniture('living/pendant_globe',pX,pZ,scene=>{
  scene.traverse(o=>{
   if(!o.isMesh)return
   const n=o.material?.name||''
   if(n.includes('globe')){
    o.material=o.material.clone()
    o.material.color.set(0xffe0b4)
    o.material.emissive=new T.Color(0xffcb96);o.material.emissiveIntensity=.5
   }else if(n.includes('glass')){
    o.material=o.material.clone()
    Object.assign(o.material,{transparent:true,opacity:.22,emissive:new T.Color(0xffb469),emissiveIntensity:.35,depthWrite:false})
   }
  })
 },3.62-1.173*.86,0,.86)
 readingLight=new T.SpotLight(0xfffaf5,8.0,7.2,.95,.95,1.75)
 readingLight.position.set(pX,2.78,pZ);readingLight.target.position.set(pX,.4,pZ-.08)
 readingLight.castShadow=true;readingLight.shadow.mapSize.set(2048,2048)
 readingLight.shadow.normalBias=.02;readingLight.shadow.bias=-.0005;readingLight.shadow.autoUpdate=false
 home.add(readingLight,readingLight.target)
 light(pX,2.8,pZ,0xfff6ec,.5,5.2)
 // ---- armchair, side table, floor lamp ----
 furniture('living/armchair',1.72,-4.9,scene=>{
  scene.traverse(o=>{
   if(!o.isMesh)return
   o.material.envMapIntensity=.16
   o.material.metalness=0
   o.material.color.setRGB(.9,.82,.74)
   if(o.material.roughnessMap)o.material.roughness=1
  })
 },.33,-1.0,1)
 block(1.72,-4.9,1.0,1.05)
 pool(1.62,.3315,-5.05,1.4,1.35,0x1b1412,.4)
 furniture('living/side_table',-1.95,-6.65,()=>{},.33,0,1)
 block(-1.95,-6.65,.55,.45)
 book(-1.97,.903,-6.65,.26,cloth(0x54604b))
 const fx=1.86
 furniture('living/floor_lamp',fx,-6.92,scene=>{
  scene.traverse(o=>{
   if(!o.isMesh)return
   if(o.material.name==='linenShade'){
    o.material=o.material.clone()
    applyPBR(o.material,'linen')
    Object.assign(o.material,{transparent:false,opacity:1,emissive:new T.Color(0xffc797),emissiveIntensity:.28})
   }
  })
 })
 glow(fx,1.99,-6.76,.42,.17,0xffc797)
 light(fx,1.888,-6.8,0xfff2e6,.85,3.7)
 // ---- fairy-light catenary ----
 const sag=x=>2.939+.082*x*x
 for(let i=-12;i<=12;i++){
  const x=i*.166
  if(i>-12)beam([x-.166,sag(x-.166),-7.638],[x,sag(x),-7.638],.011,walnut)
  cyl(x,sag(x)-.05,-7.638,.015,.093,iron)
  orb(x,sag(x)-.119,-7.638,.058,.08,.058,honey)
  glow(x,sag(x)-.119,-7.612,.16,.5)
  if(i%2===0){
   if(i>-12)beam([x-.332,1.685+(x-.332)**2*.049,-7.644],[x,1.685+x*x*.049,-7.644],.007,walnut,bonus)
   cyl(x,1.66+x*x*.049,-7.644,.012,.074,iron,7,1,bonus)
   orb(x,1.61+x*x*.049,-7.633,.062,.062,.062,honey,bonus)
   glow(x,1.61+x*x*.049,-7.61,.24,.46,0xffae44,bonus)
  }
 }
 bake(bonus)
 const route=paint(1024,128,a=>{
  a.strokeStyle='#913f31';a.lineWidth=4;a.setLineDash([9,8]);a.beginPath()
  for(let x=42;x<=982;x+=4)a.lineTo(x,76-42*((x-512)/470)**2+7*Math.sin((x-42)*pi/117.5))
  a.stroke()
  for(let j=-2;j<=2;j++){
   const x=512+235*j,y=76-10.5*j*j
   a.fillStyle='#973d30';a.beginPath();a.arc(x,y,13,0,2*pi);a.fill()
   a.fillStyle='#ffdc88';a.beginPath();a.arc(x-2,y-2,7,0,2*pi);a.fill()
  }
 })
 const thread=new T.Mesh(plane,new T.MeshBasicMaterial({map:route,transparent:true,depthWrite:false}))
 thread.position.set(0,1.84,-7.909);thread.scale.set(3.33,.415,1);home.add(thread)
 light(-.25,2.56,-6.8,0xffeedd,.36,3.4)
 C.cities.forEach(({name,ticket},i)=>{
  const x=(i-2)*.764,y=sag(x)-.628
  const polaroid=group(x,y,-7.665);polaroid.rotation.z=[.118,-.083,.035,.093,-.106][i]
  box(0,0,0,.642,.711,.024,paper,polaroid)
  print(i,0,.061,.014,.567,polaroid)
  label(name,0,-.234,.017,.306,.123,'#ffeace','#603931',polaroid)
  beam([x,sag(x),-7.655],[x,y+.311,-7.655],.009,oak)
  box(0,.349,.04,.053,.178,.047,oak,polaroid).rotation.z=.07
  box(i%2?.242:-.242,.295,.02,.174,.057,.003,cloth([0xd77456,0x669b91,0xe9a94e][i%3]),polaroid).rotation.z=i%2?-.57:.57
  target(x,y,-7.639,C.view+name,()=>memory(i,name))
  const sx=-4.447+i*.487
  const card=group(sx,1.664,-7.417);card.rotation.x=-.166
  box(0,0,0,.45,.439,.02,paper,card)
  print(i,0,.088,.012,.322,card)
  label(ticket,0,-.128,.014,.421,.102,'#ffddae','#682d25',card)
  target(sx,1.655,-7.39,C.view+name,()=>memory(i,ticket))
 })
 // ---- bookshelf ----
 block(-3.464,-7.615,2.611,.541)
 for(const x of [-4.761,-2.178])box(x,1.376,-7.61,.088,2.085,.58,walnut)
 for(const y of [.418,.915,1.405,1.975,2.448])box(-3.47,y,-7.625,2.68,.066,.61,oak)
 const covers=[0x8b4a3a,0x2f4454,0x4d6458,0x7a3a37,0xb08445,0xd8c3a3,0x3d4c66]
 for(const y of [.451,.948,2.008]){
  let x=-4.69
  for(let j=0;j<22;j++){
   const h=.257+rand()*.151
   if(y>2&&j>12)continue
   const w=[.086,.117,.069,.092,.105][j%5],lean=j%7===5?-.223:0
   const volume=group(x+w/2,y-lean*w/2,-7.612+.024*Math.sin(j*5))
   volume.rotation.z=lean
   const cover=cloth(covers[Math.floor(rand()*7)])
   box(0,h/2,0,w,h,.352,cover,volume)
   cyl(0,h/2,.176,w/2,h,cover,12,1,volume).scale.z=.023
   for(const dy of [.043,h-.045,h-.065])box(0,dy,.198,w*.74,.009,.005,gold,volume)
   if(j%3!==1)box(0,h*.55,.199,.027,.027,.005,j%2?gold:paper,volume).rotation.z=.785
   x+=w+.007-lean*h
  }
 }
 const clock=group(-2.685,2.2,-7.53)
 cushion(0,-.166,0,.362,.052,.209,.023,walnut,clock)
 cyl(0,0,0,.17,.124,walnut,32,1,clock).rotation.x=pi/2
 cyl(0,0,.063,.147,.012,paper,32,1,clock).rotation.x=pi/2
 hoop(0,0,.069,.148,.011,gold,clock)
 for(let j=0;j<12;j++){
  const a=j*pi/6
  box(.121*Math.sin(a),.121*Math.cos(a),.072,.009,j%3?.014:.029,.005,trim,clock).rotation.z=-a
 }
 beam([0,0,.077],[-.058,.04,.077],.008,iron,clock)
 beam([0,0,.077],[.079,.057,.077],.006,iron,clock)
 orb(0,0,.084,.028,.028,.014,gold,clock)
 pot(-2.75,2.491,-7.61,.116)
 if(C.route)label(C.route,-3.491,3.114,-7.79,1.64,.248,'#7a3e30')
 pool(-3.47,.34,-7.376,3.4,.871)
}

function study(enter){
 // Desk faces the path from the door. The screen looks into the room.
 block(-3.34,-1.70,2.558,.858)
 furniture('desk',-3.34,-1.7,furnish)
 book(-4.341,1.117,-1.936,.378,walnut)
 book(-4.308,1.18,-1.953,.315,pine)
 pool(-3.34,.339,-1.7,3.88,1.57)
 pool(-2.461,.341,-1.77,.788,1.135)
 pool(-3.43,.344,-2.073,1.97,1.43,0x3888ff,.14)
 const pc=group(-3.441,1.621,-1.531);pc.rotation.y=pi
 cushion(0,0,0,1.207,.727,.072,.033,iron,pc)
 print(5,0,.011,.04,1.122,pc).scale.y=.623
 box(0,-.429,0,.105,.197,.066,steel,pc);box(0,-.517,0,.434,.036,.251,iron,pc)
 box(.535,-.339,.042,.028,.008,.01,honey,pc)
 light(-3.45,1.586,-1.991,0x5aaaff,2.11,3.44)
 pool(-3.43,1.09,-1.778,1.81,.663,0x428dff,.26)
 box(-3.339,1.097,-1.912,1.201,.015,.376,cloth(0x27364d))
 box(-3.463,1.125,-1.931,.622,.039,.217,ink)
 for(let i=-6;i<=6;i++)for(let j=-1;j<=2;j++)box(-3.46+i*.045,1.153,-1.949+j*.049,.041,.029,.044,i===-6?pine:paper)
 cushion(-2.997,1.148,-1.942,.109,.097,.177,.047,ivory)
 box(-2.997,1.191,-1.907,.019,.022,.036,iron)
 const tx=-2.46
 cushion(tx,.674,-1.742,.365,.675,.639,.045,iron)
 for(const y of [.515,.813]){
 hoop(tx,y,-2.061,.119,.009,lit(0x6ee5fa))
 for(let i=0;i<6;i++)box(tx,y,-2.065,.192,.016,.012,steel).rotation.z=i*pi/6
 }
 cyl(-2.463,1.118,-1.569,.147,.047,iron)
 cyl(-2.463,1.375,-1.569,.016,.52,gold)
 hoop(-2.463,1.503,-1.57,.173,.023,iron)
 for(const s of [-1,1])cyl(-2.463+s*.149,1.415,-1.57,.097,.079,trim,16).rotation.z=pi/2
 cyl(-4.348,1.106,-1.541,.141,.041,pine)
 beam([-4.348,1.146,-1.541],[-4.498,1.659,-1.541],.019,gold)
 beam([-4.498,1.659,-1.541],[-4.148,1.927,-1.71],.022,gold)
 cyl(-4.148,1.854,-1.71,.149,.191,pine,16,.43).rotation.z=.39
 orb(-4.117,1.767,-1.71,.178,.12,.179,honey);glow(-4.107,1.704,-1.751,.566,.52)
 light(-4.146,1.61,-1.717,0xffc16e,.845,1.86)
 target(-3.441,1.621,-1.58,C.link,enter)
}
function entrance(){
 block(1.937,-.442,1.416,.536)
 for(const x of [1.265,2.584])box(x,.611,-.453,.066,.551,.505,walnut)
 for(const y of [.386,.655,.911])box(1.927,y,-.453,1.416,.058,.546,oak)
 for(const i of [-1,1])for(const s of [-1,1]){
 const x=1.92+i*.183+s*.105,c=i<0?pine:finish('linen',0xab473a)
 cushion(x,i<0?.731:.461,-.482,.169,.068,.359,.032,ivory)
 cushion(x,i<0?.799:.529,-.469,.16,.106,.333,.047,c)
 orb(x,i<0?.849:.579,-.412,.116,.022,.129,ink)
 for(let k=0;k<3;k++)box(x,i<0?.854:.584,-.532+.035*k,.11,.01,.017,paper)
 }
 cyl(1.869,.959,-.505,.19,.04,ivory,24)
 hoop(1.813,.991,-.545,.038,.009,gold).rotation.x=pi/2
 box(1.888,.995,-.535,.117,.018,.024,gold)
 box(1.393,1.975,-.149,.64,.969,.09,walnut)
 box(1.393,1.975,-.206,.591,.89,.034,finish('stone',0xc98e58))
 C.notes.forEach((s,i)=>{
 const g=group(1.394,1.778+i*.407,-.248);g.rotation.set(0,pi,i?.12:-.074)
 box(0,0,0,.488,.348,.015,finish('paper',i?0xffb29c:0xffe590),g)
 label(s,0,0,.01,.468,.121,i?'#ffb29c':'#ffe590','#643426',g)
 orb(0,.132,.028,.047,.047,.04,iron,g)
 })
 const u=group(1.166,.374,-.764);u.rotation.z=.124
 cyl(0,.475,0,.033,.772,cloth(0x385170),9,3.73,u)
 cyl(0,.933,0,.014,.212,walnut,10,1,u)
 hoop(0,1.062,0,.07,.016,walnut,u)
 pot(2.409,.94,-.439,.124)
}

function bedroom(){
 const blue=cloth(0x587fa0),denim=cloth(0x274769)
 block(3.774,-6.578,1.786,2.348)
 cushion(3.599,.346,-5.352,2.262,.032,1.256,.015,cloth(0x447074))
 for(const s of [-1,1]){
 for(const dx of [.887,.965])box(3.599+s*dx,.364,-5.352,.034,.006,1.251,milk)
 for(let j=0;j<34;j++)box(3.599+s*1.17,.345,-5.964+j*.037,.102,.016,.022,milk)
 }
 pool(3.74,.369,-6.59,2.775,3.662)
 pool(2.501,.342,-7.254,1.257,1.077)
 for(const s of [-1,1])for(const t of [-1,1])box(3.772+s*.78,.471,-6.586+t*1.009,.113,.284,.119,walnut)
 cushion(3.772,.583,-6.586,1.812,.21,2.363,.067,oak)
 cushion(3.772,1.044,-7.717,1.85,1.017,.166,.072,walnut)
 for(let i=-2;i<=2;i++)cushion(3.772+i*.333,1.136,-7.595,.337,.661,.179,.072,denim)
 cushion(3.772,.763,-6.555,1.748,.278,2.205,.124,milk)
 for(const s of [-1,1]){
 const pillow=mesh(puff,3.772+s*.411,1.024,-7.245,.754,.259,.531,milk)
 pillow.rotation.set(.22,.084*s,.038*s)
 }
 const quilt=(u,v)=>{
 const side=Math.max(0,Math.abs(u)-.78),foot=Math.max(0,v-.64)
 const wave=.014*Math.cos(25*u+Math.sin(5*v))+.007*Math.sin(16*v+9*u)
 return [u+Math.sign(u)*(.151*Math.tanh(8*side)-side),
 wave-Math.hypot(side,foot)**1.35,v+.167*Math.tanh(8*foot)-foot]
 }
 drape(3.772,1.053,-6.17,2.48,1.82,blue,(u,v)=>quilt(u,v+.14))
 drape(3.772,1.085,-6.17,2.52,.32,milk,(u,v)=>quilt(u,v-.68))
 const runner=(u,v)=>{
 const [x,y,z]=quilt(u,v+.408)
 return [x*1.024,y+.008*Math.cos(u*43+v*6),z]
 }
 drape(3.772,1.091,-6.17,2.796,.5,cloth(0xd48154),runner)
 for(const s of [-1,1]){
 drape(3.772,1.097,-6.17,2.796,.028,milk,(u,v)=>{
 const [x,y,z]=runner(u,v+s*.19)
 return [x*1.005,y,z]
 })
 for(let j=0;j<11;j++){
 const [x,y,z]=runner(s*1.398,(j-5)*.046)
 cyl(3.772+x,1.056+y,-6.17+z,.009,.077,milk,6)
 }
 }
 block(2.478,-7.313,.642,.619)
 furniture('nightstand-baked',2.476,-7.333,stand=>{
 const shade=stand.getObjectByName('lamp_shade')
 shade.material=shade.material.clone()
 shade.material.emissive.set(0xffb95c)
 shade.material.emissiveIntensity=1.35
 glow(2.316,1.19,-7.265,.68,.46)
 light(2.316,1.14,-7.24,0xffae60,.8,3.1)
 })
 const wall=group(3.598,2.387,-7.761)
 box(0,0,0,1.268,.899,.067,walnut,wall)
 box(0,0,.041,1.158,.796,.021,paper,wall)
 print(4,0,0,.061,1.036,wall)
 light(4.511,2.215,-6.208,0x629fff,4.15,5.3)
 // Feather the light from the side window across the foot of the bed.
 const shafts=paint(256,128,a=>{
 const fade=a.createLinearGradient(0,0,256,0)
 fade.addColorStop(0,'#ffffff00');fade.addColorStop(.84,'#ffffffcc');fade.addColorStop(1,'#ffffff00')
 a.fillStyle=fade;a.fillRect(0,0,256,128)
 const bars=a.createLinearGradient(0,0,0,128)
 for(const [v,alpha] of [[0,0],[.23,.6],[.3,.1],[.39,.85],[.59,.46],[.65,.1],[.73,.72],[1,0]])
 bars.addColorStop(v,'rgba(255,255,255,'+alpha+')')
 a.globalCompositeOperation='destination-in';a.fillStyle=bars;a.fillRect(0,0,256,128)
 })
 const ray=new T.Mesh(plane,new T.MeshBasicMaterial({map:shafts,color:0x699eff,opacity:.26,
 blending:T.AdditiveBlending,depthWrite:false,transparent:true,side:T.DoubleSide}))
 ray.position.set(3.14,1.7,-6.14);ray.scale.set(3.85,1.31,1);ray.rotation.z=.39;extras.add(ray)
 const motes=[]
 for(let i=0;i<96;i++){
 const x=1.1+3.68*Math.random()
 motes.push(x,.12+x*.44+Math.random()*.62,-6.6+Math.random()*1.45)
 }
 const dust=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(motes,3)),
 new T.PointsMaterial({map:soft,color:0xb7ddff,size:.024,opacity:.65,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 extras.add(dust)
 ticks.push(t=>{
 dust.visible=t>0
 if(home.visible&&extras.visible)dust.position.set(.084*Math.sin(.47*t),.076*Math.sin(.68*t),0)
 })
 const frame=group(4.774,1.266,-6.21);frame.rotation.y=-pi/2
 box(0,0,0,.419,.329,.049,walnut,frame);print(1,0,0,.029,.354,frame)
 const coat=group(4.721,2.27,-4.532);coat.rotation.y=-pi/2
 box(0,.157,0,.882,.119,.092,oak,coat)
 for(const s of [-1,1]){
 orb(s*.316,.164,.075,.068,.069,.091,gold,coat)
 beam([0,.083,.085],[s*.312,-.148,.085],.026,walnut,coat)
 cushion(s*.309,-.465,.096,.177,.774,.212,.085,cloth(0xb55b42),coat).rotation.z=s*.266
 cushion(s*.126,-.559,.122,.256,.967,.266,.068,cloth(0xc56a45),coat)
 box(s*.079,-.224,.261,.122,.379,.042,milk,coat).rotation.z=-s*.36
 }
 hoop(0,.123,.084,.061,.013,gold,coat)
 for(let i=0;i<4;i++)orb(.026,-.456-i*.148,.262,.046,.046,.031,walnut,coat)
}
function food(memory){
 const spots=[[2.126,-3.295],[2.576,-3.022],[3.021,-3.366],[3.517,-3.061],[3.987,-3.321]]
 const chili={color:0xf03319},scallion={color:0x72a638},pastry=finish('stone',0xe99945)
 C.food.forEach((s,i)=>{
 const [x,z]=spots[i],p=group(x,1.093,z)
 pool(x,1.094,z,.622,.486)
 if(i!==1){
 cyl(0,.026,0,.165,.052,ivory,24,1.301,p)
 hoop(0,.052,0,.208,.009,pine,p).rotation.x=pi/2
 }
 if(i===0){
 for(const u of [-1,1])for(const v of [-1,1]){
 cushion(.066*u,.113,.066*v,.124,.11,.126,.02,finish('stone',0x352832),p)
 for(let k=0;k<6;k++)box(.066*u+rand()*.078-.039,.175,.066*v+rand()*.077-.038,.022,.022,.014,k%2?chili:scallion,p).rotation.y=k
 }
 }else if(i===1){
 cyl(0,.151,0,.079,.302,paper,18,1.29,p)
 cyl(0,.16,0,.095,.134,{color:0xab342c},18,1.06,p)
 cyl(0,.312,0,.112,.037,ivory,18,1,p)
 cyl(0,.42,0,.012,.213,pine,8,1,p).rotation.z=.115
 label('茶颜',0,.168,-.104,.149,.074,'#9a342b','#fff3d7',p).rotation.y=pi
 }else if(i===2){
 cyl(0,.106,0,.113,.137,pine,24,1.58,p)
 cyl(0,.177,0,.167,.011,pastry,24,1,p)
 for(let j=0;j<15;j++){
 const a=j*2.41
 hoop(.058*Math.sin(a),.188+j*.002,.064*Math.cos(a),.074+rand()*.028,.009,milk,p).rotation.x=pi/2+Math.sin(j)*.172
 box(.109*Math.sin(a),.231,.103*Math.cos(a),.032,.018,.021,j%2?chili:scallion,p)
 }
 for(const s of [-1,1])beam([-.201,.211,s*.019],[.203,.244,s*.019+.123],.008,oak,p)
 }else if(i===3){
 const duck=finish('stone',0xb64422)
 orb(.049,.139,0,.247,.205,.224,duck,p)
 cushion(-.097,.103,0,.213,.067,.112,.032,finish('stone',0xe47a24),p)
 for(const q of [-1,1])orb(.009,.177,.089*q,.032,.032,.033,ink,p)
 for(let j=0;j<9;j++)box(rand()*.264-.132,.076,.124+.035*Math.sin(j),.043,.029,.021,chili,p).rotation.y=j
 }else{
 for(let j=0;j<3;j++)cyl(j*.009,.078+j*.036,0,.159,.042,pastry,20,1,p)
 for(let j=0;j<28;j++)orb(rand()*.196-.088,.172,rand()*.192-.091,.012,.005,.021,j%3?milk:walnut,p).rotation.y=j
 }
 target(x,1.236,z,C.view+s,()=>memory([0,0,2,3,4][i],s))
 })
}
function fridgeInterior(fridge){
 // Recess the solid GLB body behind the shelves. The original doors close at z=.327.
 const body=fridge.getObjectByName('body')
 body.scale.z=.5;body.position.z=-.165
 const liner=group(0,0,0,fridge),shell={color:0xc0cdca},rim={color:0xfaf3dd},glass={color:0x91c8cc}
 for(const s of [-1,1])box(s*.28,.87,.156,.04,1.7,.34,shell,liner)
 for(const [y,h] of [[.065,.09],[1.235,.04],[1.69,.06]])box(0,y,.156,.52,h,.34,shell,liner)
 const stock=group(0,0,0,liner)
 box(0,.885,.006,.52,1.55,.012,glass,stock)
 for(const y of [.39,.665,.946]){
 box(0,y,.158,.52,.015,.29,glass,stock)
 box(0,y,.306,.52,.023,.014,rim,stock)
 }
 for(const y of [1.193,1.637])box(0,y,.274,.445,.018,.035,lit(new T.Color(3,2.4,1.6)),stock)
 for(const [i,color] of [0x358989,0xdf7542,0xbc4539,0x539460].entries()){
 const x=(i-1.5)*.119,c={color}
 cyl(x,1.032,.221,.046,.156,c,16,1,stock)
 cyl(x,1.126,.221,.046,.032,c,16,.48,stock)
 cyl(x,1.154,.221,.024,.024,rim,16,1,stock)
 cyl(x,1.034,.221,.047,.064,rim,16,1,stock)
 cyl(x,1.035,.221,.048,.018,c,16,1,stock)
 }
 for(const [i,color] of [0xe6aa48,0x5697ad,0xd76557].entries()){
 const x=(i-1)*.16,c={color}
 cushion(x,1.335,.182,.145,.16,.202,.016,c,stock)
 box(x,1.416,.182,.15,.018,.21,rim,stock)
 cyl(x,.746,.217,.062,.146,rim,16,1,stock)
 cyl(x,.743,.217,.063,.071,c,16,1,stock)
 cyl(x,.827,.217,.067,.02,c,16,1,stock)
 for(const z of [.125,.238])orb(x,.459,z,.13,.125,.13,c,stock)
 }
 cushion(0,.215,.164,.491,.207,.278,.019,glass,stock)
 box(0,.279,.309,.207,.021,.022,rim,stock)
 bake(stock)
 bake(liner)
 return stock
}
function kitchen(memory){
 block(3.044,-3.172,2.461,1.049)
 pendant(3.061,2.714,-3.148,.314)
 pool(3.06,.342,-3.172,3.467,1.92)
 cushion(3.061,1.044,-3.172,2.475,.098,1.082,.046,oak)
 for(const s of [-1,1])for(const q of [-1,1]){
 box(3.06+s*1.054,.682,-3.172+q*.401,.105,.69,.111,walnut)
 }
 for(const [x,z,s] of [[2.49,-3.923,-1],[3.656,-2.444,1]]){
 block(x,z,.519,.501)
 for(const q of [-1,1]){
 for(const t of [-1,1])beam([x+q*.229,.341,z+t*.209],[x+q*.181,.757,z+t*.176],.032,walnut)
 beam([x+q*.201,.731,z+s*.216],[x+q*.201,1.348,z+s*.296],.029,oak)
 }
 cushion(x,.761,z,.522,.122,.506,.058,cloth(0x41857d))
 for(const y of [1.145,1.286])box(x,y,z+s*(.263+(y-1.145)*.147),.462,.099,.042,oak)
 pool(x,.342,z,.945,.884)
 }
 food(memory)
 block(3.34,-.623,1.34,.782)
 box(3.34,.746,-.616,1.353,.813,.761,pine)
 for(let i=0;i<3;i++){
 const x=2.901+i*.444
 box(x,.776,-1.009,.411,.706,.04,oak)
 box(x,.776,-1.036,.351,.63,.026,pine)
 box(x,1.007,-1.067,.181,.024,.049,gold)
 }
 box(3.34,1.19,-.621,1.4,.094,.854,stone)
 box(3.033,1.241,-.663,.569,.019,.469,steel)
 box(3.033,1.253,-.663,.491,.014,.393,iron)
 cyl(3.033,1.263,-.663,.049,.008,steel,16)
 pool(3.46,1.275,-.661,1.43,.817,0xffb76f,.18)
 mesh(new T.TorusGeometry(.129,.017,7,16,pi),3.032,1.467,-.443,1,1,1,steel).rotation.y=pi/2
 cyl(3.032,1.427,-.572,.019,.087,steel)
 cyl(3.032,1.36,-.314,.018,.25,steel)
 cyl(3.032,1.257,-.314,.048,.034,steel)
 box(3.694,1.252,-.649,.53,.031,.551,iron)
 cyl(3.694,1.293,-.649,.209,.058,ink,20)
 cyl(3.694,1.401,-.649,.169,.181,finish('steel',0xd55032),20,1.075)
 cyl(3.694,1.508,-.649,.192,.048,steel,20,.64)
 orb(3.694,1.558,-.649,.077,.069,.077,iron)
 for(const s of [-1,1])box(3.694+s*.204,1.431,-.649,.091,.044,.064,ink)
 let cold=false,ready=false
 block(4.456,-.647,.7,.83,()=>ready)
 target(4.456,1.579,-1.08,C.fridge,()=>cold=!cold,()=>ready)
 furniture('fridge',4.456,-.647,fridge=>{
 fridge.rotation.y=pi
 fridge.scale.setScalar(1.16)
 const interior=fridgeInterior(fridge)
 const bulb=new T.PointLight(0xffebcb,.13,1.12)
 bulb.position.set(0,.88,.52);interior.add(bulb)
 interior.visible=false
 // The +Z panels share one material and lack UVs. The plate's riveted seams cross at (.5,.5).
 for(const name of ['door','freezer']){
 const g=fridge.getObjectByName(name).geometry
 const {position}=g.attributes,uv=[]
 for(let i=0;i<position.count;i++)uv.push(position.getX(i)/2,(position.getY(i)-.88)/2)
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 }
 applyPBR(fridge.getObjectByName('door').material,'steel')
 const note=fridge.getObjectByName('note')
 label(C.notes[0],-.1,1.057,.365,.148,.048,'#ffe590','#643426',note)
 bake(note)
 function hinge(names){
 const pivot=group(-.2875,0,.343,fridge)
 for(const name of names){
 const part=fridge.getObjectByName(name)
 part.castShadow=false // The house caches static shadow maps.
 pivot.attach(part)
 }
 return pivot
 }
 const lower=hinge(['door','handle_bottom','mag_a','mag_b','mag_c','note','gap'])
 const upper=hinge(['freezer','handle_top'])
 for(const [pivot,y,h] of [[lower,.672,1.07],[upper,1.454,.36]]){
 const panel=group(.2875,y,-.024,pivot)
 cushion(0,0,0,.492,h,.018,.008,{color:0xd8e1da},panel)
 for(const dy of (pivot===lower?[-.42,-.065,.29]:[-.105])){
 box(0,dy,-.021,.453,.014,.03,{color:0xe8eee5},panel)
 box(0,dy+.035,-.035,.453,.077,.012,{color:0x98bdc0},panel)
 }
 bake(panel)
 }
 ready=true
 ticks.push((t,k)=>{
 const angle=cold?-1.66:0
 lower.rotation.y+=(angle-lower.rotation.y)*Math.min(1,k*1.4)
 if(Math.abs(angle-lower.rotation.y)<.01)lower.rotation.y=angle
 upper.rotation.y=lower.rotation.y
 interior.visible=lower.rotation.y!==0
 })
 })
}

function kitchenShelf(){
 const shelf=group(4.825,2.083,-3.108);shelf.rotation.y=-pi/2
 box(0,0,.098,2.17,.071,.354,oak,shelf)
 for(const s of [-1,1]){
 box(.896*s,-.176,0,.063,.347,.065,walnut,shelf)
 beam([.896*s,-.333,0],[.896*s,-.033,.238],.023,walnut,shelf)
 }
 for(let j=0;j<3;j++){
 const x=-.768+j*.307,h=[.315,.411,.263][j]
 cyl(x,.04+h/2,.09,.117,h,cloth([0xf5d5a1,0xc4603c,0x47857d][j]),16,1,shelf)
 cyl(x,.05+h,.09,.126,.043,walnut,16,1,shelf)
 box(x,.071+h*.41,.203,.117,.089,.009,paper,shelf)
 }
 for(let j=0;j<4;j++)cyl(.272,.116+.054*j,.122,.091,.129,ivory,20,1.656,shelf)
 pot(.774,.04,.087,.134,shelf)
 beam([-.707,-.169,.066],[.704,-.169,.066],.021,gold,shelf)
 for(let i=-2;i<=2;i++){
 const x=i*.302
 hoop(x,-.228,.066,.055,.011,gold,shelf)
 if(i%2){
 beam([x,-.281,.067],[x,-.545,.067],.021,walnut,shelf)
 orb(x,-.591,.067,.139,.181,.056,oak,shelf)
 }else{
 cyl(x,-.39,.067,.087,.214,i?ivory:pine,16,1,shelf)
 hoop(x+.086,-.373,.067,.053,.015,i?ivory:pine,shelf)
 }
 }
}
function mural(){
 const map=paint(512,320,(a,w,h)=>{
 a.fillStyle='#f6d8a2';a.fillRect(0,0,w,h)
 a.fillStyle='#e18a58';a.beginPath();a.arc(405,67,39,0,2*pi);a.fill()
 for(let i=0;i<4;i++){
 a.fillStyle=['#dfa672','#ba7157','#4e8482','#244f5b'][i]
 a.beginPath();a.moveTo(0,h)
 for(let x=0;x<=528;x+=16)a.lineTo(x,153+i*38+Math.sin(x*.021+i)*19+rand()*15)
 a.lineTo(w,h);a.fill()
 }
 a.fillStyle='#553e39';a.font='bold 23px serif';a.fillText('五 城 回 忆',30,43)
 const route=[[56,208],[147,121],[277,161],[351,226],[461,149]]
 a.setLineDash([7,5]);a.strokeStyle='#fff0c8';a.lineWidth=3
 a.beginPath();route.forEach(([x,y])=>a.lineTo(x,y));a.stroke()
 a.font='bold 17px sans-serif';a.textAlign='center'
 route.forEach(([x,y],i)=>{
 a.fillStyle='#ffecbf';a.beginPath();a.arc(x,y,9,0,2*pi);a.fill()
 a.fillStyle='#a33929';a.beginPath();a.arc(x,y,5,0,2*pi);a.fill()
 a.fillStyle=i===0||i===3?'#fff2cc':'#5c3334';a.fillText(C.cities[i].name,x,y-16)
 })
 })
 const wall=group(-4.86,2.275,-3.585);wall.rotation.y=pi/2
 box(0,0,0,1.93,1.293,.065,walnut,wall)
 box(0,0,.039,1.828,1.185,.023,paper,wall)
 decal(map,0,0,.054,1.73,1.08,0,0,1,1,wall,false)
 pot(-4.436,.334,-3.585,.351)
 block(-4.436,-3.585,.58,.58)
 pool(-4.436,.343,-3.585,1.416,1.143)
}

export function house(memory,enter,memories){
 night();garden();cottage()
 const bonus=group(0,0,0)
 living(memory,bonus);study(enter);entrance();bedroom();kitchen(memory);kitchenShelf();mural()
 bonus.visible=memories.size===5
 bake(home)
 return bonus
}
