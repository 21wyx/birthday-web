let ctx,noise
export function initAudio(){
 if(!window.AudioContext)return
 ctx=new AudioContext()
 noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
 const data=noise.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 ctx.onstatechange=update
 update()
}
function update(){
 const on=ctx.state==='running'
 document.querySelector('#sound').setAttribute('aria-pressed',on)
 document.querySelector('#waves').setAttribute('d',on?'M16 8q4 4 0 8M19 5q7 7 0 14':'M16 9l6 6m0-6-6 6')
}
export function toggle(){if(ctx)ctx.state==='running'?ctx.suspend():ctx.resume()}
function rustle(frequency){
 const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
 source.buffer=noise;source.loop=true;filter.frequency.value=frequency
 source.connect(filter)
 return [source,filter]
}
export function ambient(){
 if(!ctx)return
 const [source,filter]=rustle(520),gain=ctx.createGain()
 gain.gain.value=.021
 filter.connect(gain).connect(ctx.destination);source.start()
}
export function play(kind){
 if(ctx?.state!=='running')return
 const bell=kind==='bell',stone=kind==='stone'
 const duration=stone?.85:bell?.45:.13
 const osc=bell?ctx.createOscillator():null
 const [source,node]=bell?[osc,osc]:rustle(stone?310:150)
 if(bell)osc.frequency.value=880
 const gain=ctx.createGain(),t=ctx.currentTime
 gain.gain.setValueAtTime(0,t)
 gain.gain.linearRampToValueAtTime(bell?.035:stone?.32:.18,t+.018)
 gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
 node.connect(gain).connect(ctx.destination);source.start();source.stop(t+duration)
}
