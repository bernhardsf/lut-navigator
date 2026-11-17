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
 return {async put(lut,name=lut.title||'Imported LUT'){
  const asset=encodeColorAsset(lut),p=await folder(),filename=asset.id+'.lnclut';let file;
  try{file=await p.getEntry(filename);}catch{}
  if(file){const existing=new Uint8Array(await file.read({format:uxp.storage.formats.binary}));if(existing.length!==asset.bytes.length||existing.some((v,i)=>v!==asset.bytes[i]))throw Error('Native LUT asset is damaged or conflicts with its identifier.');}
  else{file=await p.createFile(filename,{overwrite:false});await file.write(asset.bytes.buffer,{format:uxp.storage.formats.binary});const check=new Uint8Array(await file.read({format:uxp.storage.formats.binary}));if(check.length!==asset.bytes.length||check.some((v,i)=>v!==asset.bytes[i]))throw Error('Native LUT asset write could not be verified.');}
  const label=String(name).replace(/[\x00-\x1f|]/g,' ').slice(0,200);
  const nameFile=await p.createFile(asset.id+'.name',{overwrite:true});await nameFile.write(label);
  return asset.words;
 }};
}
