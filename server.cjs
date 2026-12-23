const fs=require('node:fs'), path=require('node:path')
require('node:http').createServer((req,res)=>{
 const file=path.resolve(__dirname,'.'+decodeURIComponent(req.url.split('?')[0]==='/'?'/index.html':req.url.split('?')[0]))
 if(!file.startsWith(__dirname+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile())return res.writeHead(404).end()
 res.setHeader('Content-Type',({'.html':'text/html;charset=utf-8','.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp'})[path.extname(file)] || 'application/octet-stream')
 fs.createReadStream(file).pipe(res)
}).listen(18763,()=>console.log('http://localhost:18763'))
