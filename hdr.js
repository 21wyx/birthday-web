// Minimal Radiance .hdr (RGBE) loader -> half-float equirectangular DataTexture.
import * as T from 'three'
export async function loadHDR(url){
 const response=await fetch(url)
 if(!response.ok)throw new Error('HDR '+response.status+' '+url)
 const bytes=new Uint8Array(await response.arrayBuffer())
 let pos=0
 const readLine=()=>{
  let s=''
  while(pos<bytes.length&&bytes[pos]!==10)s+=String.fromCharCode(bytes[pos++])
  pos++
  return s
 }
 let line=readLine()
 while(!line.startsWith('-Y')&&pos<bytes.length)line=readLine()
 const m=/^-Y\s+(\d+)\s+\+X\s+(\d+)/.exec(line||'')
 if(!m)throw new Error('Unsupported HDR header: '+line)
 const height=Number(m[1]),width=Number(m[2])
 const data=new Uint16Array(width*height*4)
 const scan=new Uint8Array(width*4)
 for(let y=0;y<height;y++){
  if(pos+4>bytes.length)throw new Error('HDR truncated')
  if(bytes[pos]===2&&bytes[pos+1]===2&&((bytes[pos+2]<<8)|bytes[pos+3])===width){
   pos+=4
   for(let c=0;c<4;c++){
    let x=0
    while(x<width){
     let n=bytes[pos++]
     if(n>128){
      n-=128
      const v=bytes[pos++]
      for(let i=0;i<n;i++)scan[c*width+x++]=v
     }else{
      for(let i=0;i<n;i++)scan[c*width+x++]=bytes[pos++]
     }
    }
   }
  }else{
   for(let x=0;x<width;x++)for(let c=0;c<4;c++)scan[c*width+x]=bytes[pos++]
  }
  for(let x=0;x<width;x++){
   const e=scan[3*width+x]
   const o=(y*width+x)*4
   if(e===0){data[o+3]=0;continue}
   const f=Math.pow(2,e-136)
   data[o]=T.DataUtils.toHalfFloat(scan[x]*f)
   data[o+1]=T.DataUtils.toHalfFloat(scan[width+x]*f)
   data[o+2]=T.DataUtils.toHalfFloat(scan[2*width+x]*f)
   data[o+3]=T.DataUtils.toHalfFloat(1)
  }
 }
 const texture=new T.DataTexture(data,width,height,T.RGBAFormat,T.HalfFloatType)
 texture.mapping=T.EquirectangularReflectionMapping
 texture.minFilter=T.LinearFilter
 texture.magFilter=T.LinearFilter
 texture.needsUpdate=true
 return texture
}
