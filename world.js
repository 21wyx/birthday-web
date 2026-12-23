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
 if(!mats.has(c))mats.set(c,c.isTexture?new T.MeshBasicMaterial({map:c,side:T.DoubleSide}):typeof c==='string'?new T.MeshBasicMaterial({color:c}):new T.MeshLambertMaterial({color:c,flatShading:true}))
 const m=new T.Mesh(g,mats.get(c))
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
export function sky(night){
 const t=paint(4,512,(a,w,h)=>{
 const g=a.createLinearGradient(0,0,0,h)
 ;(night?['#070e34','#153777','#79669b']:['#6298ae','#ffc486','#ffdfad']).forEach((c,i)=>g.addColorStop([0,.66,1][i],c))
 a.fillStyle=g;a.fillRect(0,0,w,h)
 })
 const dome=new T.Mesh(new T.SphereGeometry(90,40,32),new T.ShaderMaterial({
 side:T.BackSide,uniforms:{tex:{value:t}},vertexShader:'varying float v;void main(){v=position.y/90.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform sampler2D tex;varying float v;void main(){gl_FragColor=texture2D(tex,vec2(.5,clamp(v*1.4+.11,0.,1.)));\n#include <colorspace_fragment>\n}'}))
 root.add(dome)
 root.add(new T.HemisphereLight(night?0xbad2ff:0xfff1d7,night?0xb17e91:0xd7a586,night?1.15:1.7))
 const sun=new T.DirectionalLight(night?0x99baff:0xffd28d,night?1.45:2.3);sun.position.set(night?-9:11,8,night?4:-8);root.add(sun)
 orb(night?13:30,night?20:22,night?-36:-22,night?3.5:8,night?3.5:8,night?3.5:8,'#fff5d5')
 if(!night){
 sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:.1,far:40})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.025
 sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true
 }
 if(night){
 const pts=[]
 for(let i=0;i<1700;i++)pts.push(Math.random()*100-50,Math.random()*36,Math.random()*100-50)
 root.add(new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pts,3)),new T.PointsMaterial({size:.075,color:0xfff8de})))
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
export const photos=C.cities.map(({photo},i)=>{
 if(photo){const t=new T.TextureLoader().load(photo);t.colorSpace=T.SRGBColorSpace;return t}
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
