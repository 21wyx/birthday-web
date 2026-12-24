import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {createRequire} from 'node:module'
import {setTimeout as delay} from 'node:timers/promises'

const require=createRequire(import.meta.url)
let playwright
try{
 playwright=require.resolve('playwright-core')
}catch(error){
 if(error.code!=='MODULE_NOT_FOUND')throw error
 playwright='D:/dsh1/artemis-christmas-spaceship/node_modules/playwright-core'
}
const {chromium}=require(playwright)
const executablePath=process.env.CHROME_PATH??'C:/Program Files/Google/Chrome/Application/chrome.exe'
const url='http://127.0.0.1:18763/'
const available=()=>fetch(url,{signal:AbortSignal.timeout(1000)}).then(r=>r.ok,()=>false)
let server,browser
try{
 if(!await available()){
 server=spawn('node',['server.cjs'],{cwd:new URL('../',import.meta.url),stdio:'inherit'})
 for(let i=0;!await available();i++){
 assert.ok(i<50&&server.exitCode===null,'server.cjs failed to start')
 await delay(100)
 }
 }
 browser=await chromium.launch({headless:true,executablePath,args:['--enable-unsafe-swiftshader']})
 const page=await browser.newPage({viewport:{width:560,height:380}})
 const errors=[],requests=[],finished=[]
 for(const [event,paths] of [['request',requests],['requestfinished',finished]]){
 page.on(event,r=>{
 const path=new URL(r.url()).pathname
 if(path.startsWith('/models/'))paths.push(path)
 })
 }
 const maps=folders=>folders.flatMap(folder=>['albedo_delit','normal','orm'].map(name=>'/models/hypbr/'+folder+'/'+name+'.webp'))
 const living=['sideboard','plant_small','mushroom_lamp','vase_ceramic','plant_tall','sofa_modern','blanket_modern','pillow_soft','pillows_ph','frame_art','pendant_globe','armchair','side_table','floor_lamp'].map(name=>'/models/living/'+name+'.glb')
 const houseAssets=['/models/nightstand-baked.glb','/models/fridge.glb','/models/desk.glb','/models/night/fir_sapling.glb',...living,...maps(['oak_wood_planks','oak_veneer_light','black_walnut_veneer_01','beige_wall_001','waffle_cotton_linen','brushed_anodized_plate','cotton_jersey','waffle_oat','waffle_rust','velour_velvet','poly_wool_herringbone'])]
 const cityMaps=maps(['red_sandstone_ashlar','sandstone_flagstone_patio','cushion_moss','brushed_satin_brass'])
 const cityAssets=paths=>paths.filter(p=>p.startsWith('/models/city/')||cityMaps.includes(p))
 const cityLoaded=()=>page.waitForEvent('requestfinished',()=>cityAssets(finished).length===10+cityMaps.length)
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 page.on('pageerror',e=>errors.push(e.message))
 page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
 await page.addInitScript(()=>{
 localStorage.setItem('birthday.quality','0')
 window.AudioContext=class extends AudioContext{
 constructor(){super();window.audioContext=this}
 }
 })
 const press=()=>page.keyboard.press('e')
 const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('birthday.v2')))
 const waitText=(selector,text)=>page.waitForFunction(([s,t])=>document.querySelector(s).textContent===t,[selector,text])
 const hint=label=>waitText('#hint',label?'按 E '+label:'')
 async function enter(){
 await page.click('#enter')
 await page.evaluate(async()=>{window.world=await import('/world.js')})
 await page.waitForSelector('body:not(.waiting)')
 }
 async function pose(x,y,z,tx=x,ty=y,tz=z-1){
 await page.evaluate(async([x,y,z,tx,ty,tz])=>{
 const {camera}=world
 camera.position.set(x,y,z)
 camera.lookAt(tx,ty,tz)
 await new Promise(requestAnimationFrame)
 await new Promise(requestAnimationFrame)
 },[x,y,z,tx,ty,tz])
 }
 async function floor(x,z,height){
 await pose(x,1.65,z)
 await page.waitForFunction(y=>Math.abs(world.camera.position.y-y)<.002,1.65+height)
 }
 async function collect(title){
 await press()
 await page.waitForSelector('#card[open]')
 assert.equal(await page.textContent('#title'),title)
 await press()
 await page.waitForSelector('#card:not([open])',{state:'attached'})
 }

 let held
 await page.route('**/oak_wood_planks/orm.webp',route=>{held=route},{times:1})
 await page.goto(url,{waitUntil:'domcontentloaded'})
 await page.waitForSelector('#cover #loadbar > i')
 const pct=await page.textContent('#loadpct')
 assert.ok(parseInt(pct)>0&&parseInt(pct)<100&&await page.isDisabled('#enter'))
 assert.match(await page.textContent('#enter'),/^正在点亮小屋… \d+%$/)
 await held.continue()
 await waitText('#enter','点击进入')
 assert.ok(await page.isEnabled('#enter'))
 assert.ok(await page.isHidden('#gateInput')&&await page.isHidden('#gateGo'))
 assert.equal(await page.getAttribute('#loadbar','aria-valuenow'),'100')
 assert.deepEqual(finished.slice().sort(),houseAssets.sort())
 assert.deepEqual(cityAssets(requests),[])
 console.log('PASS cover progress and eager house assets')
 assert.equal(await page.evaluate(()=>window.audioContext),undefined)
 const levels=await page.evaluate(async()=>{
 const {createMix}=await import('/audio.js')
 const results={}
 async function render(name,setup){
 const ctx=new OfflineAudioContext(1,48000*3,48000)
 setup(createMix(ctx))
 const data=(await ctx.startRendering()).getChannelData(0)
 let peak=0,sum=0
 for(const sample of data){
 peak=Math.max(peak,Math.abs(sample))
 sum+=sample*sample
 }
 results[name]={peak,rms:Math.sqrt(sum/data.length)}
 return data
 }
 const scenes=['home','city','gallery']
 const effects=['bell','step','stone','door','card','pickup','light','ui']
 await render('music',m=>m.schedule(0,0))
 for(const scene of scenes)await render(scene,m=>m.setScene(scene))
 for(const scene of scenes)if(results[scene].rms>=results.music.rms)throw Error(scene+' ambience too loud')
 const fade=await render('fade',m=>{
 m.setScene('home',1)
 m.setScene('city',1.4)
 })
 if(fade.subarray(0,48000).some(x=>x!==0))throw Error('Scene fade started early')
 for(const kind of effects)await render(kind,m=>m.play(kind))
 await render('openDoor',m=>m.play('door',true))
 await render('mix',m=>{
 m.schedule(0,0)
 scenes.forEach((scene,i)=>m.setScene(scene,i*.9))
 for(const kind of effects)m.play(kind)
 m.play('door',true)
 })
 await render('muted',m=>{m.setVolume(0);m.play('light')})
 return results
 })
 for(const [name,{peak,rms}] of Object.entries(levels)){
 assert.ok(peak<=.99,name+' peak='+peak)
 assert.ok(name==='muted'?rms<1e-7:rms>0,name+' RMS='+rms)
 }
 console.log('PASS offline audio',levels)
 await enter()
 async function sound(running){
 await page.waitForFunction(on=>audioContext.state===(on?'running':'suspended')&&
 document.querySelector('#sound').ariaPressed===String(on),running)
 }
 async function hidden(value){
 await page.evaluate(hidden=>{
 if(hidden)Object.defineProperty(document,'hidden',{value:true,configurable:true})
 else delete document.hidden
 document.dispatchEvent(new Event('visibilitychange'))
 },value)
 }
 await sound(true)
 await hidden(true);await sound(false)
 await hidden(false);await sound(true)
 await page.click('#sound');await sound(false)
 await hidden(true);await hidden(false);await sound(false)
 await page.click('#sound');await sound(true)
 await page.click('#help')
 await page.getByRole('slider',{name:'音量'}).press('Home')
 assert.equal(await page.evaluate(()=>localStorage.getItem('birthday.volume')),'0')
 await page.press('#volume','ArrowRight')
 assert.equal(await page.evaluate(()=>localStorage.getItem('birthday.volume')),'1')
 await page.click('#dismiss')
 console.log('PASS entry audio, visibility, manual mute and volume')
 assert.deepEqual(errors,[])
 console.log('PASS startup, Chrome '+browser.version())
 await page.keyboard.down('w')
 await hint('推开木门')
 await page.keyboard.up('w')
 await press();await hint('关上木门')
 await press();await hint('推开木门')
 await press();await hint('关上木门')
 await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
 await pose(0,1.981,.46,0,1.55,.2)
 await press();await waitText('#toast','门洞被挡住了')
 await page.keyboard.down('s')
 await page.waitForFunction(()=>world.camera.position.z>.8)
 await page.keyboard.up('s')
 await waitText('#toast','');await hint('关上木门')
 await floor(3,.6,0);await floor(0,1.07,.121);await floor(0,-.6,.33)
 await pose(-.3,1.98,-1.58,-3.441,1.621,-1.58)
 await hint('') // 打开的门板挡住电脑
 await pose(-1.6,1.98,-1.58,-3.441,1.621,-1.58)
 await hint('接入')
 console.log('PASS wooden door, blocked toast, porch and line of sight')

 await pose(3.5,1.65,9)
 await page.keyboard.down('w')
 await delay(2500)
 await page.waitForFunction(()=>world.camera.position.z<7.41)
 await page.keyboard.up('w')
 const z=await page.evaluate(()=>world.camera.position.z)
 assert.ok(z>=7.33&&z<7.41,'fence z='+z)
 await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
 console.log('PASS fence z='+z.toFixed(3))

 const {cities,food,gifts}=await page.evaluate(async()=>(await import('/config.js')).CONFIG)
 for(const [i,{name}] of cities.entries()){
 const x=(i-2)*.764
 await pose(x,1.98,-6,x,2.311+.082*x*x,-7.639)
 await hint('查看'+name);await collect(name)
 }
 await pose(-4.447,1.98,-6,-4.447,1.655,-7.39)
 await hint('查看'+cities[0].name);await collect(cities[0].ticket)
 await pose(2.126,1.98,-2,2.126,1.236,-3.295)
 await hint('查看'+food[0]);await collect(food[0])
 await pose(4.456,1.98,-2,4.456,1.579,-1.08)
 await hint('开关冰箱');await press()
 assert.deepEqual((await saved()).memories,[0,1,2,3,4])
 console.log('PASS five memories, ticket, food and fridge')

 // 临时切场景测试内殿，刷新后继续真实存档。
 await page.evaluate(async()=>{
 const {home,city,setRoot}=world
 const {gifts}=await import('/city.js')
 home.visible=false;city.visible=true;setRoot(city)
 for(let i=0;i<4;i++)gifts.add(i)
 })
 await pose(0,1.65,-4.6,0,1.8,-5.62)
 await hint('关上内殿门');await press();await hint('打开内殿门')
 await press();await hint('关上内殿门')
 await pose(0,1.65,-5.45,0,1.85,-5.62)
 await press();await waitText('#toast','门洞被挡住了');await hint('关上内殿门')
 console.log('PASS temple door and blocked toast')

 await page.reload();await waitText('#enter','继续探索');await enter()
 assert.equal(await page.inputValue('#volume'),'1')
 await sound(true)
 await waitText('#progress b','5 / 5')
 const night=await page.evaluate(()=>world.scene.environment.uuid)
 await pose(-3.441,1.98,-3,-3.441,1.621,-1.58)
 await hint('接入')
 assert.deepEqual(cityAssets(requests),[])
 await Promise.all([cityLoaded(),press()]);await waitText('#progress b','0 / 4')
 await page.waitForFunction(()=>{
 const maps=new Set()
 world.city.traverse(o=>{if(o.material?.normalMap&&o.material.aoMap)maps.add(o.material.map)})
 return maps.size===4&&world.city.children.find(o=>o.position.z===7&&o.isGroup).children[0].isGroup
 })
 const cityFiles=cityAssets(requests)
 assert.equal(cityFiles.length,10+cityMaps.length)
 assert.equal(new Set(cityFiles.filter(p=>p.endsWith('.glb'))).size,10)
 assert.deepEqual(cityFiles.filter(p=>p.endsWith('.webp')).sort(),cityMaps.sort())
 assert.deepEqual(cityAssets(finished).sort(),cityFiles.sort())
 console.log('PASS lazy Lotus models and textures')
 assert.equal((await saved()).last,'city')
 assert.notEqual(await page.evaluate(()=>world.scene.environment.uuid),night)
 await floor(-4.9,-2.5,0)
 for(let i=0;i<4;i++)await floor(-5.4-i*.94,-1.4,.2*(i+1))
 await floor(-9.286,-3.5,.8);await floor(-6.34,-.4,0)
 console.log('PASS resume, computer, city steps and platform')

 const chest=await page.evaluateHandle(()=>world.city.children.find(o=>o.position.x===-8&&o.position.z===-2.5))
 async function checkChest(open,visible){
 await hint(open?'合上补给箱':'打开补给箱')
 await page.waitForFunction(([g,angle])=>Math.abs(g.children.find(o=>o.position.y===1.43).rotation.x-angle)<.02,[chest,open?-1.65:0])
 assert.equal(await chest.evaluate(g=>g.children.find(o=>o.position.y===1.79).visible),visible)
 }
 await pose(-6.34,2.05,-2.5,-8,2.18,-2.5)
 await checkChest(false,false)
 await press();await checkChest(true,true)
 await press();await checkChest(false,false)
 await press();await checkChest(true,true)
 await pose(-6.34,2.05,-2.5,-8,2.24,-2.5)
 await hint('收下');await collect(gifts[0][0])
 await checkChest(true,false)
 await press();await checkChest(false,false)
 await press();await checkChest(true,false)
 console.log('PASS chest and headphones before and after pickup')

 await pose(4,1.65,0)
 assert.equal((await saved()).gate,true)
 for(const [i,x,z] of [[1,8,0],[2,-6,3.6],[3,7,-3.8]]){
 await pose(x,1.65,z+1.5,x,1.44,z)
 await hint('收下');await collect(gifts[i][0])
 }
 assert.deepEqual((await saved()).gifts,[0,1,2,3])
 await pose(0,1.65,-6.8,0,1.3,-8)
 await hint('最终空投')
 console.log('PASS pressure plate, remaining gifts and final drop')

 requests.length=finished.length=0
 await page.reload();await waitText('#enter','继续探索')
 assert.deepEqual(cityAssets(requests),[])
 await Promise.all([cityLoaded(),enter()]);await waitText('#progress b','4 / 4')
 assert.ok(Math.abs(await page.evaluate(()=>world.camera.position.z)+6.8)<.001)
 await page.evaluate(()=>document.querySelector('#returnCity').click())
 await page.waitForLoadState('networkidle')
 assert.deepEqual(cityAssets(requests).sort(),cityFiles)
 assert.deepEqual(cityAssets(finished).sort(),cityFiles)
 console.log('PASS city resume and repeat entry without duplicate requests')

 await page.click('#help')
 for(const index of [1,2,0]){
 await page.selectOption('#quality',{index})
 assert.equal(await page.evaluate(()=>localStorage.getItem('birthday.quality')),String(index))
 }
 await page.click('#reset')
 await Promise.all([page.waitForEvent('load'),page.click('#confirm')])
 await waitText('#enter','点击进入')
 assert.equal(await saved(),null)
 await page.evaluate(()=>{window.AudioContext=undefined})
 await enter()
 await page.click('#sound')
 assert.equal(await page.evaluate(()=>window.audioContext),undefined)
 assert.deepEqual(errors,[])
 console.log('PASS quality, reset, silent fallback, no console errors or HTTP errors')

 const position=()=>page.evaluate(()=>{
 const {position:{x,z},rotation:{y:yaw}}=world.camera
 return {x,z:+z.toFixed(3),yaw}
 })
 const homeEntry={x:0,z:10,yaw:0}
 await page.evaluate(()=>{
 world.camera.position.set(1.23456,1.65,9.12345)
 world.camera.rotation.y=.65432
 window.dispatchEvent(new Event('pagehide'))
 })
 const pos={x:1.235,z:9.123,yaw:.654}
 assert.deepEqual((await saved()).pos,pos)
 await page.evaluate(()=>{world.camera.rotation.y=-.7654})
 await page.reload();await waitText('#enter','继续探索')
 assert.equal((await saved()).pos.yaw,-.765)
 await page.reload();await enter()
 assert.deepEqual(await position(),{...pos,yaw:-.765})
 console.log('PASS position and yaw on exit, cover reload and resume')

 await page.click('#help')
 assert.ok(await page.isHidden('#saveBox'))
 await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{
 writeText:async text=>{window.copied=text}
 }}))
 await page.click('#exportSave');await waitText('#copyStatus','进度已复制')
 const exported=await saved()
 assert.deepEqual(await page.evaluate(()=>JSON.parse(window.copied)),exported)
 await page.evaluate(()=>{navigator.clipboard.writeText=async()=>{throw Error('denied')}})
 await page.click('#exportSave');await waitText('#copyStatus','请复制下面的进度码')
 assert.deepEqual(JSON.parse(await page.inputValue('#saveBox')),exported)
 assert.ok(await page.locator('#saveBox').evaluate(el=>el.selectionStart===0&&el.selectionEnd===el.value.length))
 await page.click('#share');await waitText('#copyStatus','请手动复制链接')
 assert.ok((await page.inputValue('#shareUrl')).startsWith(url+'?to='))
 await page.click('#importSave')
 for(const code of ['{','null','[]',...[
 {memories:[5]},{memories:[.5]},{gifts:[-1]},{gifts:[4]},{gate:1},{last:'unknown'},
 {visited:false},{pos:null},{pos:{...pos,yaw:'0'}}
 ].map(data=>JSON.stringify({...exported,...data}))]){
 await page.fill('#saveBox',code)
 await page.click('#importSave');await waitText('#copyStatus','进度码无效')
 assert.deepEqual(await saved(),exported)
 }
 async function importCode(data){
 await page.fill('#saveBox',JSON.stringify(data))
 await Promise.all([page.waitForEvent('load'),page.click('#importSave')])
 await waitText('#enter','继续探索')
 assert.deepEqual(await saved(),data)
 await enter()
 }
 const legacy={memories:[0,4],gifts:[3],gate:true,visited:['home','city'],last:'home'}
 await importCode({...legacy,pos})
 assert.deepEqual(await position(),pos)
 await waitText('#progress b','2 / 5')
 console.log('PASS clipboard, manual export, sharing, invalid and valid save imports')
 await page.click('#help');await page.click('#importSave')
 await importCode(legacy)
 assert.deepEqual(await position(),homeEntry)
 assert.deepEqual((await saved()).gifts,[3])
 console.log('PASS legacy save without position')

 for(const [last,x,z,entry] of [['home',3.5,7,homeEntry],['city',50,1,{x:0,z:8.7,yaw:0}]]){
 await page.click('#help');await page.click('#importSave')
 await importCode({...legacy,last,pos:{x,z,yaw:1}})
 assert.deepEqual(await position(),entry)
 }
 await page.evaluate(()=>document.querySelector('#visit').click())
 assert.equal((await saved()).pos,undefined)
 await page.click('#back')
 assert.deepEqual(await position(),homeEntry)
 console.log('PASS blocked and out-of-bounds positions, gallery return')

 await page.route('**/config.js',async route=>{
 const response=await route.fetch()
 await route.fulfill({response,body:(await response.text()).replace("gate:''","gate:'lotus'")})
 })
 await page.reload();await page.waitForSelector('#gateInput')
 assert.ok(await page.isDisabled('#enter'))
 await page.fill('#gateInput','lotus ');await page.click('#gateGo')
 await waitText('#gateStatus','暗号不对')
 assert.ok(await page.isVisible('body.waiting'))
 await page.fill('#gateInput','lotus');await page.press('#gateInput','Enter')
 await page.waitForSelector('body:not(.waiting)')
 assert.deepEqual(errors,[])
 console.log('PASS optional entry gate and exact matching')
}finally{
 await browser?.close()
 server?.kill()
}
