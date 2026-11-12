import {sha256} from '@noble/hashes/sha256';
const MAX_BYTES=4*1024*1024;
const hex=bytes=>Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('');
// Disposable cache only: preserves double-precision domains and float32 table
// values exactly. It is separate from the assets required by saved projects.
export function encodeParsedLut(lut){
 const header=new TextEncoder().encode(JSON.stringify({version:1,size:lut.size,title:lut.title,domainMin:lut.domainMin,domainMax:lut.domainMax}));
 if(header.length>8192)throw Error('Cache header too large');
 const bytes=new Uint8Array(4+header.length+lut.values.length*4+32),view=new DataView(bytes.buffer);
 view.setUint32(0,header.length,true);bytes.set(header,4);
 for(let i=0;i<lut.values.length;i++)view.setFloat32(4+header.length+i*4,lut.values[i],true);
 bytes.set(sha256(bytes.subarray(0,-32)),bytes.length-32);return bytes;
}
export function decodeParsedLut(input){
 const bytes=new Uint8Array(input);if(bytes.length<40||bytes.length>MAX_BYTES)throw Error('Invalid cache size');
 const view=new DataView(bytes.buffer),length=view.getUint32(0,true);
 if(length>8192||4+length>bytes.length-32)throw Error('Invalid cache header');
 const hash=sha256(bytes.subarray(0,-32));if(hash.some((n,i)=>n!==bytes[bytes.length-32+i]))throw Error('Cache checksum mismatch');
 const header=JSON.parse(new TextDecoder().decode(bytes.subarray(4,4+length))),{version,size,title,domainMin,domainMax}=header;
 if(version!==1||!Number.isInteger(size)||size<2||size>65||typeof title!=='string'||bytes.length!==4+length+size**3*12+32)throw Error('Invalid cache layout');
 if(!Array.isArray(domainMin)||!Array.isArray(domainMax)||domainMin.length!==3||domainMax.length!==3||domainMin.some((n,i)=>!Number.isFinite(n)||!Number.isFinite(domainMax[i])||n>=domainMax[i]))throw Error('Invalid cache domain');
 const values=new Float32Array(size**3*3);
 for(let i=0;i<values.length;i++){values[i]=view.getFloat32(4+length+i*4,true);if(!Number.isFinite(values[i]))throw Error('Invalid cached value');}
 return {size,title,domainMin,domainMax,values};
}
export async function lutFileStamp(item){
 try{const m=await item.file.getMetadata(),time=Number(m.dateModified);if(Number.isFinite(time)&&time>0&&Number.isFinite(m.size)&&m.size>0)return JSON.stringify([item.path,m.size,time]);}catch{}
 return null; // Unknown metadata must never select a persistent cache entry.
}
export function createParsedLutCache(uxp,limit=256*1024*1024){
 let ready,bytes=0;const entries=new Map();let writes=Promise.resolve();
 const nameFor=stamp=>hex(sha256(new TextEncoder().encode(stamp)))+'.lutcache';
 async function folder(){
  if(!ready)ready=(async()=>{
   const data=await uxp.storage.localFileSystem.getDataFolder();let root;
   try{root=await data.getEntry('parsed-luts-v1');}catch{root=await data.createFolder('parsed-luts-v1');}
   for(const file of await root.getEntries()){
    if(!file.isFile||!/^\w{64}\.lutcache$/.test(file.name))continue;
    const m=await file.getMetadata();entries.set(file.name,{file,size:m.size,time:Number(m.dateModified)||0});bytes+=m.size;
   }
   await prune();return root;
  })();
  return ready;
 }
 async function prune(required=0){
  for(const [name,entry] of [...entries].sort((a,b)=>a[1].time-b[1].time)){
   if(bytes+required<=limit)break;
   await entry.file.delete();entries.delete(name);bytes-=entry.size;
  }
 }
 return {
  get bytes(){return bytes;},
  async get(stamp){
   if(!stamp)return null;
   await folder();const entry=entries.get(nameFor(stamp));if(!entry)return null;
   if(entry.size>MAX_BYTES)return null;
   const lut=decodeParsedLut(await entry.file.read({format:uxp.storage.formats.binary}));entry.time=Date.now();return lut;
  },
  put(stamp,lut){
   if(!stamp)return Promise.resolve();
   const task=writes.catch(()=>{}).then(async()=>{
    const root=await folder(),data=encodeParsedLut(lut);if(data.length>limit)return;
    const name=nameFor(stamp),old=entries.get(name);
    if(old){await old.file.delete();entries.delete(name);bytes-=old.size;}
    await prune(data.length);
    const file=await root.createFile(name,{overwrite:true});await file.write(data.buffer,{format:uxp.storage.formats.binary});
    entries.set(name,{file,size:data.length,time:Date.now()});bytes+=data.length;
   });writes=task;return task;
  }
 };
}
