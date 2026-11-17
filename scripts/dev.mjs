import {syncVersion} from './version.mjs';
await syncVersion();
import http from 'node:http';
import {readFile, stat} from 'node:fs/promises';
import {watch} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(fileURLToPath(new URL('..',import.meta.url)));
const clients=new Set();
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const server=http.createServer(async(req,res)=>{
  if(req.url==='/events') {
    res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache'}); res.write(': connected\n\n'); clients.add(res); req.on('close',()=>clients.delete(res)); return;
  }
  try {
    const url=new URL(req.url,'http://localhost');
    const relative=decodeURIComponent(url.pathname)==='/'?'index.html':decodeURIComponent(url.pathname).slice(1);
    if (!(relative==='index.html'||relative==='style.css'||relative.startsWith('src/')||relative.startsWith('assets/'))) throw Error();
    const file=path.resolve(root,relative);
    if(!file.startsWith(root+path.sep)||(await stat(file)).isDirectory()) throw Error();
    let content=await readFile(file);
    if(file.endsWith('.html')) content=Buffer.from(content.toString()+`<script>new EventSource('/events').onmessage=()=>location.reload()</script>`);
    res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(content);
  } catch {res.writeHead(404);res.end('Not found');}
});
let timer;
  watch(root,{recursive:true},async(_,file)=>{file=file?.replaceAll('\\','/');if(file==='package.json')await syncVersion();if(file && (file.startsWith('src/')||file.startsWith('assets/')||['index.html','style.css'].includes(file))) {clearTimeout(timer);timer=setTimeout(()=>clients.forEach(c=>c.write('data: reload\n\n')),100);}});
server.listen(Number(process.env.PORT||4173),'127.0.0.1',()=>console.log('LUT Navigator: http://127.0.0.1:'+server.address().port));
