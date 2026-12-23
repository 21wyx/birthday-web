import * as T from 'three'
import {play} from './audio.js'
import {CONFIG as C} from './config.js'
import {city,root,setRoot,box,orb,cyl,group,solid,block,tag,lamp,sky,target,ticks,pi,batch,paint} from './world.js'
const stone=0xd59b70,trim=0x934f42,gold=0xffbc4f,moss=0x488565
export const gifts=new Set()
export let gate=false
export function ruins(card,saved,save){
 gate=saved.gate
 for(const id of saved.gifts)gifts.add(id)
 setRoot(city);sky(false)
 box(0,-.16,0,60,.3,60,stone)
 for(let i=-10;i<=10;i++){
 box(i,0,0,.018,.01,20,trim);box(0,0,i,20,.01,.018,trim)
 for(const s of [-1,1])cyl(i*2,2,s*17,3,5+Math.sin(i*7)*4,moss,6,.35)
 }
 function pillar(x,z,h=4){
 solid(x,h/2,z,.76,h,.76,stone)
 for(const y of [.24,h-.35,h])box(x,y,z,1.02,.25,1.02,trim)
 box(x,h-.16,z,.92,.1,.92,gold)
 for(let i=0;i<8;i++)orb(x+Math.sin(i*.65)*.4,h-i*.21,z+.45,.36,.52,.35,moss)
 }
 for(const s of [-1,1]){
 solid(s*10,2,0,.44,4,20,stone);solid(0,2,s*10,20,4,.44,stone)
 pillar(2*s,7);pillar(1.9*s,-6)
 solid(5.8*s,2,-6,8.55,4,.45,stone)
 for(const z of [-5,-2,2,5])pillar(9.35*s,z)
 for(const z of [-5,5])pillar(5*s,z)
 box(7.2*s,4.35,0,5.6,.43,11,trim)
 for(let i=0;i<8;i++)orb(s*(2.65+i*.92),4,-5.85,1.12,.63,.8,moss)
 }
 for(const z of [7,-6]){
 box(0,4.19,z,5.4,.42,1.19,trim);box(0,4.5,z,4.8,.24,1,gold)
 }
 tag(C.temple,0,3.76,-5.66,2.6,.66)
 cyl(0,.1,0,2.45,.25,trim,32);
 const water=paint(256,256,a=>{
 a.fillStyle='#268e98';a.fillRect(0,0,256,256);a.strokeStyle='#80e3cb'
 for(let i=0;i<80;i++){a.beginPath();a.ellipse(Math.random()*256,Math.random()*256,16,3,0,0,pi);a.stroke()}
 })
 water.wrapS=water.wrapT=T.RepeatWrapping
 cyl(0,.24,0,2.28,.05,water,32)
 ticks.push(t=>water.offset.set(t*.035,t*.018))
 block(0,0,4.35,4.35)
 const petals=[]
 ticks.push(t=>{for(const mat of petals)mat.emissiveIntensity=.48+.25*Math.sin(t*2)})
 function flower(x,y,z,r,parent){
 for(let i=0;i<8;i++){
 const a=i*pi/4,p=orb(x+Math.sin(a)*r*.45,y,z+Math.cos(a)*r*.45,r*.43,r*.48,r,gold,parent)
 p.material=p.material.clone();p.material.emissive.set(0xeb7514)
 petals.push(p.material)
 p.rotation.order='YXZ';p.rotation.y=a;p.rotation.x=-.48
 }
 return lamp(x,y+.21,z,r*2,0,parent)
 }
 flower(0,.7,0,1.43,city)
 const lights=[]
 for(const x of [-2,2])for(const z of [-2,2]){
 cyl(x,.46,z,.31,.92,trim,8)
 const g=group(x,1,z),halo=flower(0,0,0,.53,g);g.visible=gifts.has(lights.length);ticks.push(t=>halo.scale.setScalar(1.2+.35*Math.sin(t*2)));lights.push(g)
 }
 const door=group(-1.5,0,-6)
 box(1.5,1.8,0,3,3.6,.35,trim,door)
 for(const x of [.4,1.5,2.6])box(x,1.8,.2,.08,3.6,.06,gold,door)
 if(gifts.size===4)door.rotation.y=pi/2
 block(0,-6,3,.4,()=>door.rotation.y<1.42)
 block(-1.5,-7.5,.35,3,()=>gifts.size===4)
 block(0,-8.6,1.5,1)
 const drop=group(0,0,-8.6)
 box(0,.65,0,1.5,1.3,1,trim,drop);box(0,.65,0,.23,1.32,1.04,gold,drop)
 flower(0,1.48,0,.69,drop);drop.visible=gifts.size===4
 target(0,1.3,-8,C.final,()=>card(C.final,C.letter),()=>gifts.size===4)
 // B corridor
 for(const z of [-3.62,3.62])solid(5.6,1.8,z,.5,3.6,4.84,stone)
 solid(7.9,1.8,6,4.72,3.6,.5,stone)
 const spin=group(5.6,1.75,0)
 box(0,0,0,.48,3.5,2.45,trim,spin);box(-.26,0,0,.05,1.28,1.28,gold,spin).rotation.x=pi/4
 block(5.6,0,.48,2.45,()=>spin.rotation.y<1.42)
 block(5.6,1.39,2.45,.48,()=>spin.rotation.y>1.42)
 cyl(4,.05,0,.87,.1,gold,8);const plate=cyl(4,.12,0,.66,.06,trim,8)
 plate.material=plate.material.clone()
 const lit=group(4,.18,0);lamp(0,0,0,2,0,lit)
 if(gate){spin.rotation.y=pi/2;spin.position.z=1.39}
 tag(C.plate,5.25,2.87,0,2,.45).rotation.y=-pi/2
 ticks.push((t,k,p)=>{
 if(root!==city)return
 if(!gate&&Math.hypot(p.x-4,p.z)<.94){gate=true;save();play('stone')}
 lit.visible=gate
 plate.position.y+=((gate?.035:.12)-plate.position.y)*k
 if(gate)plate.material.emissive.set(0xffa524)
 spin.rotation.y+=(Number(gate)*pi/2-spin.rotation.y)*k
 spin.position.z+=(Number(gate)*1.39-spin.position.z)*k
 door.rotation.y+=(Number(gifts.size===4)*pi/2-door.rotation.y)*k
 })
 for(let j=0;j<4;j++)box(-5.4-j*.94,.1+j*.1,-2.5,.95,.2+j*.2,4,trim)
 const spots=[[-8,-2.5,.8],[8,0,0],[-6,3.6,0],[7,-3.8,0]]
 let opened=gifts.has(0)
 spots.forEach(([x,z,y],i)=>{
 const g=group(x,y,z)
 if(i<3)tag(C.zones[i],x,3,z-.6,1,1,'#884432','#ffda78')
 solid(x,y+.49,z,1.53,.98,.92,stone)
 box(0,1,0,1.72,.12,1.1,trim,g)
 const item=group(0,1.36,0,g)
 if(i===0){
 box(0,1.22,0,1.35,.38,.84,0x5a3635,g)
 const lid=group(0,1.43,-.43,g);box(0,0,.43,1.39,.16,.91,gold,lid)
 item.visible=false;item.position.y=1.79
 for(let j=0;j<13;j++)orb(.34*Math.cos(j*pi/12),.34*Math.sin(j*pi/12),0,.12,.12,.12,0x252543,item)
 for(const s of [-1,1])orb(s*.34,0,0,.19,.39,.26,0x334164,item)
 target(x,2.18,z,C.chest,()=>{opened=true;item.visible=true},()=>!opened)
 ticks.push((t,k)=>lid.rotation.x+=(-Number(opened)*1.65-lid.rotation.x)*k)
 }else if(i===1){
 cyl(0,0,0,.19,1.14,0x323657,16,1,item).rotation.z=pi/2
 cyl(0,0,0,.1,1.16,gold,16,1,item).rotation.z=pi/2
 }else if(i===2){
 box(0,1.16,0,.75,.23,.56,trim,g)
 for(const s of [-1,1])cyl(s*.15,.01,0,.08,.24,0xff9664,10,.62,item)
 tag(C.quiet,x,2.19,z,1.89,.44)
 }else{
 for(let j=-1;j<=1;j++)cyl(j*.26,.12,0,.11,.82,0xab3326,9,1,item).rotation.z=.12
 }
 if(gifts.has(i))item.visible=false
 lamp(0,.32,0,1,0,item)
 target(x,y+1.44,z,C.take,()=>{
 gifts.add(i);lights[i].visible=true;item.visible=false
 if(gifts.size===4)play('stone')
 drop.visible=gifts.size===4;card(...C.gifts[i])
 },()=>!gifts.has(i)&&(i!==0||opened)&&((i!==1&&i!==3)||gate))
 })
 batch(city)
 for(const m of city.children)if(m.isMesh&&m.material.isMeshLambertMaterial){
 m.castShadow=true;m.receiveShadow=true
 }
}
