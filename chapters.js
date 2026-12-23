import * as T from 'three'
import {CONFIG as C} from './config.js'
import {scene,home,city,setRoot,picture,tag,target,block,ticks,paint,mesh,lamp,pi} from './world.js'

export const gallery=new T.Group()
scene.add(gallery)
const clouds=[]
function points(parent,count,size,color,position){
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:count},position).flat(),3))
 const cloud=new T.Points(geometry,new T.PointsMaterial({size,color,transparent:true,opacity:.8}))
 parent.add(cloud);clouds.push(cloud)
 return cloud
}
export function density(level){
 for(const cloud of clouds)cloud.geometry.setDrawRange(0,Math.floor(cloud.geometry.attributes.position.count*[.2,.55,1][level]))
}
export function chapters(memory){
 clouds.push(home.children.find(o=>o.isPoints))
 const random=Math.random
 scene.background=new T.Color(0x060c24)
 setRoot(gallery)
 points(gallery,1800,.065,0xffe8ce,()=>[random()*46-23,random()*30-14,random()*48-32])
 C.cities.forEach(({name},i)=>{
 const x=i%2?1.8:-1.8,z=4-i*3.8
 const photo=picture(i,x,1.85,z,2.35)
 tag(name,x,.87,z,1,.35,'#172442')
 lamp(x,.52,z,.85)
 block(x,z,2.36,.1)
 target(x,1.8,z,C.view+name,()=>memory(i,name))
 ticks.push(t=>photo.position.y=1.85+.055*Math.sin(t+i))
 })
 const glow=paint(128,128,a=>{
 const g=a.createRadialGradient(64,64,0,64,64,64)
 g.addColorStop(0,'#ffb34599');g.addColorStop(1,'#ffae3000')
 a.fillStyle=g;a.fillRect(0,0,128,128)
 })
 for(const [x,y,z,w,h] of [[0,.34,-3,5,3],[3,.34,-4,3,2],[-3,2,-7.9,4,3],[2.6,1.5,-7.9,3,3]]){
 const patch=mesh(new T.PlaneGeometry(),x,y,z,w,h,1,glow,home)
 patch.material.transparent=true;patch.material.depthWrite=false;patch.material.blending=T.AdditiveBlending
 if(y<1)patch.rotation.x=-pi/2
 }
 const dust=points(city,310,.035,0xffedac,()=>[random()*17-8.5,random()*5,random()*16-8])
 ticks.push(t=>{dust.position.y=.34*Math.sin(t*.5);dust.position.x=.55*Math.sin(t*.35)})
 setRoot(home)
}
