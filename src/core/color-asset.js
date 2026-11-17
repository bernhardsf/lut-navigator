import {sha256} from '@noble/hashes/sha256';
// Versioned, little-endian representation. Hash the pixels/domain, not the file name.
export function encodeColorAsset(lut){
 if(!Number.isInteger(lut.size)||lut.size<2||lut.size>65||lut.values.length!==lut.size**3*3)throw Error('Unsupported native LUT size.');
 if(lut.domainMin.some((n,i)=>!Number.isFinite(n)||!Number.isFinite(lut.domainMax[i])||Math.fround(n)>=Math.fround(lut.domainMax[i])))throw Error('The LUT domain cannot be represented by the native renderer.');
 const bytes=new Uint8Array(36+lut.values.length*4),v=new DataView(bytes.buffer);
 bytes.set([76,78,67,76,85,84,48,49]);v.setUint32(8,lut.size,true);
 [...lut.domainMin,...lut.domainMax,...lut.values].forEach((n,i)=>v.setFloat32(12+i*4,n,true));
 const id=Array.from(sha256(bytes).slice(0,16),n=>n.toString(16).padStart(2,'0')).join('');
 return {id,bytes,words:id.match(/.{4}/g).map(s=>parseInt(s,16))};
}
export function colorAssetId(words){
 if(!Array.isArray(words)||words.length!==8||words.some(n=>!Number.isInteger(n)||n<0||n>65535))throw Error('Invalid native LUT asset identifier.');
 return words.every(n=>n===0)?null:words.map(n=>n.toString(16).padStart(4,'0')).join('');
}
export function decodeColorAsset(bytes,id){
 if(bytes.length<36||bytes.length>36+65**3*12||!bytes.subarray(0,8).every((n,i)=>n===[76,78,67,76,85,84,48,49][i]))throw Error('Invalid native LUT asset.');
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),size=view.getUint32(8,true);
 if(size<2||size>65||bytes.length!==36+size**3*12)throw Error('Invalid native LUT asset size.');
 const actual=Array.from(sha256(bytes).slice(0,16),n=>n.toString(16).padStart(2,'0')).join('');
 if(actual!==id)throw Error('Native LUT asset checksum mismatch.');
 const numbers=Array.from({length:(bytes.length-12)/4},(_,i)=>view.getFloat32(12+i*4,true));
 if(numbers.some(n=>!Number.isFinite(n)||Math.abs(n)>1e37))throw Error('Invalid native LUT asset values.');
 const domainMin=numbers.slice(0,3),domainMax=numbers.slice(3,6);
 if(domainMin.some((n,i)=>n>=domainMax[i]))throw Error('Invalid native LUT asset domain.');
 return {size,domainMin,domainMax,values:new Float32Array(numbers.slice(6))};
}
export function colorAssetBaseUrl(home){
 const path=home.replace(/\\/g,'/').replace(/\/$/,'');
 // UXP uses file:/C:/... on Windows. Infer the host from homedir(), which
 // also keeps this module independent of Node/UXP-specific globals.
 if(/^[a-z]:\//i.test(path))return 'file:/'+path+'/AppData/Local';
 if(path.startsWith('//'))return 'file:'+path+'/AppData/Local';
 if(path.startsWith('/'))return 'file:'+path+'/Library/Application Support';
 throw Error('Cannot locate the native LUT asset library: invalid home directory.');
}
export function createColorAssetStore(uxp,home){
 let root;
 async function folder(){
  if(root)return root;
  let p=await uxp.storage.localFileSystem.getEntryWithUrl(colorAssetBaseUrl(home));
  for(const name of ['LUT Navigator','Color','assets']){try{p=await p.getEntry(name);}catch{p=await p.createFolder(name);}}
  return root=p;
 }
 return {async get(words){
  const id=colorAssetId(words);if(!id)return null;
  const p=await folder();let file;
  try{file=await p.getEntry(id+'.lnclut');}catch{throw Error('Missing LUT asset. Restore the LUT Navigator Color asset library on this computer.');}
  const bytes=new Uint8Array(await file.read({format:uxp.storage.formats.binary})),lut=decodeColorAsset(bytes,id);
  let name='Imported LUT ('+id.slice(0,8)+')';try{name=String(await(await p.getEntry(id+'.name')).read()).replace(/[\x00-\x1f|]/g,' ').slice(0,200)||name;}catch{}
  return {id,name,lut};
 },async put(lut,name=lut.title||'Imported LUT'){
  const asset=encodeColorAsset(lut),p=await folder(),filename=asset.id+'.lnclut';let file;
  try{file=await p.getEntry(filename);}catch{}
  if(file){const existing=new Uint8Array(await file.read({format:uxp.storage.formats.binary}));if(existing.length!==asset.bytes.length||existing.some((v,i)=>v!==asset.bytes[i]))throw Error('Native LUT asset is damaged or conflicts with its identifier.');}
  else{file=await p.createFile(filename,{overwrite:false});await file.write(asset.bytes.buffer,{format:uxp.storage.formats.binary});const check=new Uint8Array(await file.read({format:uxp.storage.formats.binary}));if(check.length!==asset.bytes.length||check.some((v,i)=>v!==asset.bytes[i]))throw Error('Native LUT asset write could not be verified.');}
  const label=String(name).replace(/[\x00-\x1f|]/g,' ').slice(0,200);
  const nameFile=await p.createFile(asset.id+'.name',{overwrite:true});await nameFile.write(label);
  return asset.words;
 }};
}
