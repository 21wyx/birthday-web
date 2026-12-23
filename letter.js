import {CONFIG as C} from './config.js'
const $=s=>document.querySelector(s),card=$('#card'),paper=$('#card p'),fx=$('#fx')
let timer,frame
export function clearLetter(){
 clearInterval(timer);cancelAnimationFrame(frame)
 card.className='';paper.onclick=null
 $('#visit').hidden=$('#skip').hidden=$('#envelope').hidden=fx.hidden=true
 $('strong').textContent=''
}
export function letter(motion){
 const params=new URLSearchParams(location.search)
 paper.textContent=''
 $('#envelope').hidden=false
 $('#envelope').onclick=()=>{
 $('#envelope').hidden=true;card.className='paper'
 $('#title').textContent=params.get('to')??C.to
 const chars=Array.from(C.letter)
 function finish(){
 clearInterval(timer);paper.onclick=null
 paper.textContent=C.letter;$('strong').textContent=params.get('from')??C.from
 $('#skip').hidden=true;$('#visit').hidden=false
 if(!motion.matches)celebrate(motion)
 }
 if(motion.matches)return finish()
 $('#skip').hidden=false
 paper.onclick=$('#skip').onclick=finish
 let i=0
 timer=setInterval(()=>{
 paper.textContent+=chars[i++]
 if(i===chars.length||motion.matches)finish()
 },C.typeMs)
 }
}
function celebrate(motion){
 fx.hidden=false
 const a=fx.getContext('2d'),w=fx.width=innerWidth,h=fx.height=innerHeight
 const start=performance.now(),random=Math.random
 const particles=Array.from({length:420},(_,i)=>{
 const group=i%6,angle=random()*Math.PI*2,v=45+random()*145
 return {ribbon:i<100,x:i<100?random()*w:w*[.15,.8,.24,.91,.1,.68][group],
 y:i<100?-20:h*(.12+group*.1),vx:v*Math.cos(angle),vy:v*Math.sin(angle),
 delay:i<100?random()*1.6:group*.42,color:['#ffdb83','#ff8f89','#86dfff','#fffbe3'][i%4]}
 })
 function draw(now){
 const elapsed=(now-start)/1000
 a.clearRect(0,0,w,h)
 if(elapsed>6||motion.matches)return
 for(const {ribbon,x,y,vx,vy,delay,color} of particles){
 const t=elapsed-delay
 if(t<0||(!ribbon&&t>1.6))continue
 a.save();a.fillStyle=color
 if(ribbon){
 a.translate(x+Math.sin(t*3)*32,y+t*h*.35);a.rotate(t*vx*.04);a.fillRect(-2,-6,4,12)
 }else{
 a.globalAlpha=1-t/1.6;a.translate(x+vx*t,y+vy*t+60*t*t)
 a.rotate(Math.atan2(vy+120*t,vx));a.fillRect(0,0,8,2.5)
 }
 a.restore()
 }
 frame=requestAnimationFrame(draw)
 }
 draw(start)
}
