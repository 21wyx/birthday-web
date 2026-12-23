let ctx,mix,enabled=true
const beat=60/64,bar=4*beat

export function initAudio(volume=100){
 if(!window.AudioContext||ctx)return
 try{ctx=new AudioContext()}catch{return}
 mix=createMix(ctx,volume)
 ctx.onstatechange=update
 document.addEventListener('visibilitychange',sync)
 sync();update()
}
function sync(){
 if(enabled&&!document.hidden)ctx.resume()
 else ctx.suspend()
}
function update(){
 const on=ctx.state==='running'
 document.querySelector('#sound').setAttribute('aria-pressed',on)
 document.querySelector('#waves').setAttribute('d',on?'M16 8q4 4 0 8M19 5q7 7 0 14':'M16 9l6 6m0-6-6 6')
}
export function toggle(){
 if(!ctx)return
 enabled=!enabled;sync()
}
export function setVolume(value){mix?.setVolume(value)}
export function setScene(name){mix?.setScene(name)}
export function play(kind,opening){
 if(enabled&&ctx?.state==='running')mix.play(kind,opening)
}
export function ambient(){
 if(!ctx)return
 // 提前排好下一小节。暂停时音频时钟也会暂停。
 let index=0,next=ctx.currentTime
 function schedule(){
 const now=ctx.currentTime
 while(next<now+bar){
 mix.schedule(index++,next)
 next+=bar
 }
 }
 schedule()
 setInterval(schedule,500)
}

// 实时播放和离线渲染共用同一条总线和同一套合成器。
export function createMix(ctx,volume=100){
 function gain(out,level){
 const node=ctx.createGain()
 node.gain.value=level;node.connect(out)
 return node
 }
 const compressor=ctx.createDynamicsCompressor()
 compressor.threshold.value=-12
 compressor.knee.value=8
 compressor.connect(ctx.destination)
 const master=gain(compressor,volume/100)
 const noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
 const data=noise.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1

 function tone(out,hz,t,type='sine',detune=0){
 const osc=ctx.createOscillator()
 osc.type=type;osc.frequency.value=hz;osc.detune.value=detune
 osc.connect(out);osc.start(t)
 return osc
 }
 function filter(out,hz,rate,depth){
 const node=ctx.createBiquadFilter()
 node.frequency.value=hz;node.connect(out)
 if(rate)tone(gain(node.frequency,depth),rate,0)
 return node
 }
 function rustle(out,hz,t,rate,depth){
 const source=ctx.createBufferSource()
 source.buffer=noise;source.loop=true
 source.connect(filter(out,hz,rate,depth));source.start(t,Math.random()*noise.duration)
 return source
 }
 function strike(out,hz,t,level,duration,type='sine',attack=.018){
 const env=gain(out,0)
 env.gain.setValueAtTime(0,t)
 env.gain.linearRampToValueAtTime(level,t+attack)
 env.gain.exponentialRampToValueAtTime(.00001,t+duration)
 const source=type==='noise'?rustle(env,hz,t):tone(env,hz,t,type)
 source.stop(t+duration)
 }

 const home=gain(master,0),city=gain(master,0),gallery=gain(master,0)
 rustle(gain(home,.014),210,0)
 rustle(gain(home,.003),3200,0)
 rustle(gain(city,.012),390,0,.11,190)
 rustle(gain(city,.004),1650,0,.37,680)
 rustle(gain(gallery,.006),750,0,.07,380)
 tone(gain(gallery,.0015),196,0)
 tone(gain(gallery,.001),392.5,0)
 let scene,fadeEnd=0
 function setScene(name,t=ctx.currentTime){
 for(const [key,node] of Object.entries({home,city,gallery})){
 // 正在淡化时保留当前增益，否则从本次切换时刻开始斜坡。
 if(t<fadeEnd)node.gain.cancelAndHoldAtTime(t)
 else node.gain.setValueAtTime(Number(key===scene),t)
 node.gain.linearRampToValueAtTime(Number(key===name),t+.8)
 }
 scene=name;fadeEnd=t+.8
 }

 // C 大调，和弦交叠一秒，旋律保留一声轻回响。
 const chords=[[48,52,55],[45,48,52],[41,48,52],[43,50,55]]
 const melody=[[64,67,72],[69,72,76],[72,67,64],[62,67,69]]
 const hz=midi=>440*2**((midi-69)/12)
 const pad=filter(master,620,.055,220),keys=gain(master,1)
 const delay=ctx.createDelay()
 delay.delayTime.value=.32
 keys.connect(delay).connect(gain(master,.17))
 function schedule(index,t){
 const i=index%chords.length,env=gain(pad,0)
 env.gain.setValueAtTime(0,t)
 env.gain.linearRampToValueAtTime(.0035,t+1)
 env.gain.setValueAtTime(.0035,t+bar)
 env.gain.linearRampToValueAtTime(0,t+bar+1)
 for(const note of chords[i])for(const cents of [-4,4]){
 tone(env,hz(note),t,'triangle',cents).stop(t+bar+1)
 }
 melody[i].forEach((note,j)=>strike(keys,hz(note),t+[.5,1.5,3][j]*beat,.018,2.3,'triangle'))
 if(i===1)for(const dt of [.3,.48,.77])strike(home,1250,t+dt,.022,.07,'noise',.004)
 if(i===3)strike(city,1318.5,t+1,.004,2.6)
 }
 function play(kind,opening){
 const t=ctx.currentTime
 switch(kind){
 case 'bell':strike(master,880,t,.035,.45);break
 case 'step':strike(master,150,t,.18,.13,'noise');break
 case 'stone':strike(master,310,t,.32,.85,'noise');break
 case 'door':
 strike(master,opening?185:110,t,.048,opening?.32:.18,'triangle',.006)
 strike(master,840,t,.12,.09,'noise',.004)
 break
 case 'card':strike(master,2650,t,.042,.28,'noise',.04);break
 case 'pickup':
 for(const [j,note] of [72,76,79].entries())strike(master,hz(note),t+j*.12,.032,.85)
 break
 case 'light':
 for(const n of [1,2,3])strike(master,392*n,t+.32,.016/n,1.8,'sine',.14)
 break
 case 'ui':strike(master,740,t,.009,.065,'sine',.004);break
 }
 }
 function setVolume(value){
 master.gain.setTargetAtTime(value/100,ctx.currentTime,.01)
 }
 return {schedule,setScene,play,setVolume}
}
