// Adobe host access is isolated from UI and LUT math. Capture is read-only.
export function createPremiereHost(ppro,uxp,{sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))}={}){
 const fs=uxp.storage.localFileSystem;
 return {
  async context(){
   const project=await ppro.Project.getActiveProject();
   const sequence=project?await project.getActiveSequence():null;
   if(!sequence)return null;
   const time=await sequence.getPlayerPosition();
   return {sequence,time,key:`${String(sequence.guid)}:${time.ticks}`,name:sequence.name};
  },
  async capture(context){
   const folder=await fs.getTemporaryFolder();
   const name=`navigator-frame-${Date.now()}.png`;
   const frame=await context.sequence.getFrameSize();
   const scale=Math.min(1,960/frame.width,960/frame.height);
   const width=Math.max(1,Math.round(frame.width*scale)),height=Math.max(1,Math.round(frame.height*scale));
   if(!Number.isFinite(height)||height>1920)throw Error('Unsupported sequence frame size');
   const file=await folder.createFile(name,{overwrite:true});
   try{
    const ok=await ppro.Exporter.exportSequenceFrame(context.sequence,context.time,name,folder.nativePath,width,height);
    if(!ok)throw Error('Premiere did not export the reference frame');
    // Regular Premiere can resolve exportSequenceFrame before the PNG exists.
    // Wait for the complete PNG terminator instead of reading an empty/partial file.
    for(let attempt=0;attempt<50;attempt++){
     try{
      const exported=await folder.getEntry(name);
      const bytes=new Uint8Array(await exported.read({format:uxp.storage.formats.binary}));
      const end=[0,0,0,0,73,69,78,68,174,66,96,130];
      if(bytes.length>=20&&end.every((value,i)=>bytes[bytes.length-12+i]===value))return bytes;
     }catch{}
     await sleep(100);
    }
    throw Error('Timed out waiting for the exported reference frame');
   }finally{await file.delete().catch(()=>{});}
  },
  async chooseFiles(){const entries=await fs.getFileForOpening({types:['cube'],allowMultiple:true});return entries?(Array.isArray(entries)?entries:[entries]):[];},
  async chooseFolder(){const folder=await fs.getFolder();if(!folder)return [];const result=[];async function walk(dir){for(const entry of await dir.getEntries()){if(entry.isFolder)await walk(entry);else if(/\.cube$/i.test(entry.name))result.push(entry);}}await walk(folder);return result;}
 };
}
