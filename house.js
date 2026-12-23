import {CONFIG as C} from './config.js'
import {home,box,orb,cyl,group,solid,block,tag,lamp,sky,target,ticks,pi,picture,batch} from './world.js'
const oak=0x9d5531,dark=0x502e30,cream=0xffda99,leaf=0x418660
export let opened=false
export function house(memory,enter,memories){
 sky(true)
 box(0,-.2,0,90,.36,90,0x244452)
 for(let i=0;i<85;i++){
 const a=i*2.4,x=Math.sin(a)*32,z=Math.cos(a)*32,h=1+Math.random()*5
 box(x,h/2,z,2,h,2,0x273563)
 for(let j=0;j<6;j++)box(x*.966,h*Math.random(),z*.966,.16,.12,.16,j%2?'#ffa964':'#fff0ad')
 }
 for(let i=0;i<44;i++){
 const a=i*2.4,x=Math.sin(a)*(9+i%7),z=Math.cos(a)*(12+i%5)-3,h=3+i%6
 if(z>1&&Math.abs(x)<6)continue
 cyl(x,h*.25,z,.17,h*.5,dark)
 for(let j=0;j<3;j++)cyl(x,h*(.45+j*.18),z,h*(.27-j*.05),h*.57,[0x113740,0x185153,0x24605d][j],7,0)
 }
 for(const s of [-1,1]){
 for(let j=0;j<12;j++){
 box(s*6.7,.45,j-1,.15,1,.16,oak)
 if(j>1)box(s*(j*.45+.6),.4,7,.14,.9,.14,oak)
 }
 for(const y of [.25,.67]){
 box(s*6.7,y,4.5,.11,.12,11,oak);box(s*3.9,y,7,5.6,.12,.1,oak)
 }
 for(let i=0;i<150;i++){
 const x=s*(1.18+Math.random()*5.3),z=.4+Math.random()*10
 orb(x,.09,z,.38,.2+Math.random()*.45,.43,[leaf,0x235951,0x548561][i%3])
 if(i%3===0)orb(x,.32,z,.105,.13,.105,['#ffbf74','#ff9b95','#ded6ff'][i%7%3])
 }
 }
 for(let i=0;i<14;i++)box(0,.015,1.45+i*.79,1.85,.07,.72,i%2?0x90919b:0x797f91).rotation.y=Math.sin(i)*.06
 for(let i=0;i<3;i++)box(0,.05+i*.1,1-i*.39,2.8-i*.18,.12,.41,oak)
 box(0,.14,-4,10,.32,8,dark)
 for(let i=0;i<24;i++)box(0,.31,-.17-i/3,10,.04,.325,i%2?0xcb8752:0xd89661)
 solid(0,2,-8,10,3.4,.16,cream)
 for(const s of [-1,1]){
 solid(5*s,2,-4,.16,3.4,8,cream)
 block(3*s,0,4,.2)
 for(const [x,w] of [[1.38,.76],[4.48,1.04]])box(x*s,1.9,0,w,3.3,.2,cream)
 for(const y of [.67,3.14])box(s*2.86,y,0,2.2,.84,.2,cream)
 for(const x of [1,4.91])box(s*x,1.91,.11,.17,3.35,.2,dark)
 const win=box(s*2.86,1.9,0,2.25,1.65,.04,'#ffbd56')
 win.material=win.material.clone()
 win.material.transparent=true;win.material.opacity=s<0?.28:.52
 if(s<0)win.material.color.set('#79caff')
 for(const x of [1.75,2.47,3.23,3.97])box(s*x,1.9,.08,.085,1.77,.12,oak)
 for(const y of [1.06,2.1,2.74])box(s*2.86,y,.1,2.37,.095,.18,oak)
 box(s*2.86,1,.2,2.55,.13,.48,dark)
 for(let j=0;j<11;j++)orb(s*2.86+j*.19-.95,1.17,.29,.32,.32,.3,leaf)
 for(let j=0;j<7;j++)orb(s*2.86+j*.29-.86,1.34,.3,.14,.16,.13,j%2?0xff6172:0xffb135)
 for(let j=0;j<14;j++){
 const x=.2+j*.4
 box(s*x,5.54-x*.39,-4,.46,.19,9.45,j%2?0x334567:0x394d70).rotation.z=-s*.372
 }
 box(s*2.75,4.4,.77,6,.21,.22,dark).rotation.z=-s*.372
 for(let i=0;i<13;i++)lamp(s*(i+.5)*.42,5.32-(i+.5)*.164,.91,.56)
 for(let i=0;i<9;i++)box(s*5.08,3.37,-i,.55,.18,.16,oak)
 lamp(s*1.34,2.4,.52,1.65,3)
 box(s*1.34,2.4,.32,.24,.41,.22,'#ffda79')
 for(const y of [2.16,2.64])box(s*1.34,y,.32,.33,.08,.31,dark)
 cyl(s*1.68,.31,1.16,.28,.61,0xd5643b,9,1.25)
 for(let i=0;i<9;i++)orb(s*1.68+Math.sin(i)*.24,.8,1.16+Math.cos(i)*.2,.22,.78,.27,leaf).rotation.z=-Math.sin(i)
 }
 for(let i=0;i<20;i++)box(0,3.55+i*.095,0,10-i*.5,.094,.16,i%2?0xd98849:0xe29b54)
 box(0,3.47,.16,10.4,.19,.24,dark)
 box(0,3.54,-4,10,.1,8,cream)
 box(-3.4,4.68,-2,.73,2,.72,0x994e40);box(-3.4,5.7,-2,.88,.19,.87,dark)
 const smoke=group(-3.4,5.83,-2)
 for(let i=0;i<5;i++){const p=orb(0,0,0,.4,.4,.4,'#c3d1e9',smoke);p.material.transparent=true;p.material.opacity=.19
 ticks.push(t=>{const u=(i+t*.56)%5;p.position.set(-u*.17,u*.32,0);p.scale.setScalar(.28+u*.13)})}
 box(0,3.05,0,2,.93,.22,cream)
 tag(C.sign,0,3.01,.24,1.87,.5)
 C.plates.forEach((s,i)=>tag(s,i?1.36:-1.36,3,.2,.55,.26,'#274771'))
 block(-.95,-.95,.18,1.95,()=>opened)
 block(2.59,-7.32,.65,.61)
 block(-2.7,5,.78,.53)
 for(const s of [-1,1]){block(s,0,.21,.42);block(s*1.68,1.16,.56,.56)}
 const door=group(-.95,.3,.03)
 for(let i=0;i<10;i++)box(.095+i*.19,1.16,0,.187,2.32,.15,i%2?oak:0xb46838,door)
 for(const y of [.22,2.1])box(.95,y,.1,1.88,.14,.09,dark,door)
 orb(1.69,1,.17,.15,.15,.15,'#ffd074',door)
 block(0,0,2,.16,()=>door.rotation.y<1.35)
 target(0,1.55,.2,C.open,()=>opened=true,()=>!opened)
 ticks.push((t,k)=>door.rotation.y+=(Number(opened)*1.57-door.rotation.y)*k)
 // Yard
 box(-2.7,.68,5,.16,1.36,.15,oak);box(-2.7,1.38,5,.78,.56,.53,0xd34534)
 box(-2.26,1.72,5,.06,.55,.06,cream);box(-2.13,1.93,5,.29,.16,.06,0xdf4434)
 for(let i=0;i<3;i++)for(const dx of [-.17,.17])box(-5.6+i*.64+dx,2.35,2.74,.05,.14,.06,oak)
 box(-2.7,1.48,5.27,.56,.08,.03,dark);box(-2.7,1.58,5.3,.39,.21,.02,cream).rotation.z=.15
 box(3.94,1.15,2,.12,2.3,.12,oak)
 C.roads.forEach((s,i)=>tag(s,3.94,2.17-i*.38,2.1,1.35,.32).rotation.z=(i-1)*.07)
 for(const x of [-6,-3.9])box(x,1.24,2.7,.065,2.48,.065,oak)
 box(-4.95,2.35,2.7,2.15,.025,.025,dark)
 for(let i=0;i<3;i++)box(-5.6+i*.64,1.99,2.7,.5,.73,.04,[0xe2a995,cream,0x8dbcdc][i])
 box(1.23,.58,.54,.54,.79,.34,0x40878a);box(1.23,1,.54,.25,.13,.08,dark)
 C.cities.slice(1,4).forEach(({name},i)=>tag(name,1.23,.78-i*.2,.72,.34,.15,['#923b38','#38598f','#c88028'][i]).rotation.z=.2-i*.2)
 // Inside
 lamp(0,2.85,-4,1.2,10);lamp(-3,2.9,-5,1,7);lamp(3,2.9,-3,1,8)
 cyl(0,3.28,-4,.025,.5,dark);cyl(0,3.04,-4,.39,.26,oak,12,.45)
 solid(2,.71,-.54,1.45,.12,.65,oak)
 for(let i=0;i<4;i++)orb(1.52+i*.29,.44,-.57,.24,.2,.45,i<2?dark:0xb74633)
 cyl(2,.81,-.54,.2,.05,cream);box(2,.86,-.54,.21,.04,.05,0xffca32)
 cyl(1.2,.98,-.84,.13,1.3,0x325276,8,.13)
 C.notes.forEach((s,i)=>tag(s,1.46,1.57+i*.34,-.19,.7,.29,'#ffe882','#634021').rotation.y=pi)
 solid(0,.66,-6.81,3.7,.66,1.18,0x558882)
 box(0,1.2,-7.24,3.7,.79,.33,0x326769)
 for(const s of [-1,1]){box(1.71*s,1,-6.8,.31,.55,1.19,0x326769);orb(s*1.16,1.23,-6.85,.65,.68,.32,0xffad5b)}
 box(-.76,1,-6.67,.78,.08,1.1,0xda6252);box(-.76,.77,-6.12,.78,.52,.06,0xda6252)
 box(0,.35,-5.1,4.1,.025,2.5,0xa94a3c)
 solid(0,.72,-5,1.85,.15,.83,oak)
 for(const s of [-1,1]){box(.7*s,.51,-5,.12,.42,.63,dark);cyl(.45*s,.91,-5,.105,.23,cream)}
 box(0,2.91,-7.84,4.2,.02,.02,dark)
 const bonus=group(0,3.13,-7.48);lamp(0,0,0,1.5,5,bonus);bonus.visible=memories.size===5
 for(let i=-5;i<=5;i++)lamp(i*.39,-.19+.008*i*i,-.2,.38,0,bonus)
 C.cities.forEach(({name,ticket},i)=>{
 const x=(i-2)*.8
 box(x,2.46,-7.78,.69,.74,.04,0xfff4dd);picture(i,x,2.54,-7.75,.62)
 tag(name,x,2.2,-7.74,.48,.15,'#fff4dd','#422c26');box(x,2.87,-7.73,.07,.2,.05,oak)
 target(x,2.48,-7.7,C.view+name,()=>memory(i,name))
 const sx=-4.34+i*.575
 box(sx,1.58,-7.45,.56,.56,.07,cream)
 tag(name,sx,1.72,-7.4,.55,.22)
 tag(ticket,sx,1.48,-7.4,.55,.17,'#ffe8bb','#703527')
 target(sx,1.5,-7.34,C.view+name,()=>memory(i,ticket))
 })
 solid(-3,1.21,-7.58,3.2,.12,.58,oak)
 for(const x of [-4.54,-1.46])box(x,.77,-7.58,.12,.9,.56,dark)
 tag(C.route,-3.35,2.34,-7.86,2.73,.72,'#f8d89b','#723c29')
 solid(-3.35,.99,-2,2.65,.14,1,oak)
 for(const x of [-4.48,-2.22])box(x,.65,-2,.11,.68,.86,dark)
 const pc=group(-3.36,1.82,-2.2);pc.rotation.y=pi
 box(0,0,0,1.54,.93,.09,dark,pc)
 for(const s of [-1,1]){
 box(0,0,s*.055,1.44,.82,.01,'#174996',pc)
 box(.18*s,0,s*.069,.23,.65,.01,s===1?'#ff5764':'#75efff',pc).rotation.z=-s*.62
 }
 box(0,-.59,0,.14,.36,.08,dark,pc);lamp(0,0,.2,1,1.3,pc)
 for(let i=0;i<10;i++)for(let j=0;j<3;j++)box(-3.72+i*.071,1.114,-1.8+j*.075,.06,.02,.058,cream)
 box(-3.4,1.08,-1.71,.79,.053,.29,dark);box(-3.97,1.08,-1.73,.32,.03,.36,0x234371)
 orb(-3.97,1.13,-1.74,.13,.1,.2,cream)
 box(-2.34,1.37,-2,.06,.62,.08,dark);box(-2.34,1.68,-2,.35,.05,.08,dark)
 target(-3.35,1.57,-2,C.link,enter)
 solid(3.88,.67,-6.53,1.64,.69,2.58,oak)
 box(3.88,1,-6.53,1.67,.23,2.58,0x689db4);orb(3.88,1.17,-7.38,1.25,.32,.52,cream)
 box(2.59,.7,-7.32,.65,.76,.61,oak);cyl(2.59,1.39,-7.32,.23,.39,'#ffcb77',10,.62);lamp(2.59,1.36,-7.04,1,2)
 picture(4,3.05,1.58,-.21,.52).rotation.y=pi
 box(4.7,1.93,-5,.19,1.18,.61,0x98452f)
 solid(3.14,.98,-3.17,2.56,.15,1.16,oak)
 for(const x of [2.08,4.16])box(x,.65,-3.17,.15,.64,.9,dark)
 C.food.forEach((s,i)=>{
 const x=2.14+i*.5
 cyl(x,1.1,-3.17,.21,.06,cream)
 if(i===1)cyl(x,1.32,-3.17,.12,.39,0xce5a45)
 else for(let j=0;j<4;j++)orb(x+Math.cos(j*1.57)*.08,1.2,-3.17+Math.sin(j*1.57)*.08,.21,i===4?.08:.19,.21,[dark,cream,0xfaca67,0xbf4925,0xde973a][i])
 target(x,1.24,-3.17,C.view+s,()=>memory([0,0,2,3,4][i],s))
 })
 solid(3.53,.77,-.56,1.26,.86,.71,oak);cyl(3.53,1.35,-.56,.26,.3,dark)
 solid(4.46,1.39,-.61,.86,2.12,.76,0xf9e4bd)
 const fridge=group(4.89,.35,-1.01);let cold=false
 box(-.43,1,0,.87,2.07,.08,0x97c5ba,fridge)
 for(let i=0;i<9;i++)box(-.72+i%3*.26,1.82-Math.floor(i/3)*.23,-.06,.14,.14,.04,[0xff734d,cream,leaf][i%3],fridge).rotation.z=i
 for(let i=0;i<3;i++)cyl(4.18+i*.26,1.27,-1.07,.088,.41,0xe37c36)
 tag(C.notes[0],4.46,1.86,-1.04,.68,.3).rotation.y=pi
 fridge.position.z=-1.23
 target(4.46,1.58,-1.32,C.fridge,()=>cold=!cold)
 ticks.push((t,k)=>fridge.rotation.y+=(-Number(cold)*1.5-fridge.rotation.y)*k)
 batch(home)
 return bonus
}
