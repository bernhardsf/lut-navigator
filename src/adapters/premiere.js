// Adobe host access is isolated from UI and LUT math. Capture is read-only.
export function createPremiereHost(ppro,uxp){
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
   const width=480,height=Math.max(1,Math.round(width*frame.height/frame.width));
   if(!Number.isFinite(height)||height>1920)throw Error('Unsupported sequence frame size');
   const file=await folder.createFile(name,{overwrite:true});
   try{
    const ok=await ppro.Exporter.exportSequenceFrame(context.sequence,context.time,file.nativePath,folder.nativePath,width,height);
    if(!ok)throw Error('Premiere did not export the reference frame');
    return new Uint8Array(await file.read({format:uxp.storage.formats.binary}));
   }finally{await file.delete().catch(()=>{});}
  },
  async chooseFiles(){const entries=await fs.getFileForOpening({types:['cube'],allowMultiple:true});return entries?(Array.isArray(entries)?entries:[entries]):[];},
  async chooseFolder(){const folder=await fs.getFolder();if(!folder)return [];const result=[];async function walk(dir){for(const entry of await dir.getEntries()){if(entry.isFolder)await walk(entry);else if(/\.cube$/i.test(entry.name))result.push(entry);}}await walk(folder);return result;}
 };
}
