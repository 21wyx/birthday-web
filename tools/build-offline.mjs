import {cp,readdir,rm} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const out='dist/birthday-web'
await rm(out,{recursive:true,force:true})
const files=['index.html','style.css','server.cjs','start.bat','serve.ps1','README.md','vendor',
 ...(await readdir('.')).filter(name=>name.endsWith('.js')),
 'models/fridge.glb','models/nightstand-baked.glb','models/living','models/night','models/desk.glb','hdri']
for(const name of await readdir('models/city')){
 if(name.endsWith('.glb'))files.push('models/city/'+name)
}
for(const folder of ['oak_wood_planks','oak_veneer_light','black_walnut_veneer_01','beige_wall_001','waffle_cotton_linen',
 'cotton_jersey','waffle_oat','waffle_rust','velour_velvet','poly_wool_herringbone',
 'brushed_anodized_plate','red_sandstone_ashlar','sandstone_flagstone_patio','cushion_moss','brushed_satin_brass']){
 for(const map of ['albedo_delit','normal','orm'])files.push('models/hypbr/'+folder+'/'+map+'.webp')
}
for(const file of files)await cp(file,out+'/'+file,{recursive:true})

execFileSync('powershell.exe',['-NoProfile','-Command',
 "$ErrorActionPreference='Stop'; Compress-Archive -LiteralPath birthday-web -DestinationPath birthday-web-offline.zip -Force"
],{cwd:'dist',stdio:'inherit'})
console.log('Built dist/birthday-web-offline.zip')
