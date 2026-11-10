// Store only Adobe access tokens, never LUT contents, in preferences.
// A failed token is retained so reconnecting a drive can recover the collection.
export function createLibraryStorage(fs, storage){
 const key='lut-navigator:library-roots:v1';
 function records(){try{const value=JSON.parse(storage.getItem(key)||'[]');return Array.isArray(value)?value.filter(x=>typeof x.token==='string'&&typeof x.path==='string'):[];}catch{return [];}}
 function save(value){storage.setItem(key,JSON.stringify(value));}
 async function collect(roots){
  const files=new Map(),visited=new Set(),unavailable=[];
  async function walk(entry){
   const path=entry.nativePath;if(visited.has(path))return;visited.add(path);
   if(entry.isFolder){try{for(const child of await entry.getEntries())await walk(child);}catch{unavailable.push(path);}}
   else if(/\.cube$/i.test(entry.name))files.set(path,entry);
  }
  for(const root of roots)await walk(root);
  return {entries:[...files.values()],unavailable};
 }
 return {
  list:records,
  async add(entries){
   const saved=records(),failed=[];
   for(const entry of entries){try{
    const token=await fs.createPersistentToken(entry),record={token,path:entry.nativePath,name:entry.name};
    const index=saved.findIndex(x=>x.path===entry.nativePath);if(index<0)saved.push(record);else saved[index]=record;
   }catch{failed.push(entry.nativePath);}}
   save(saved);return {...await collect(entries),notRemembered:failed};
  },
  async restore(){
   const roots=[],unavailable=[];
   for(const record of records()){try{const entry=await fs.getEntryForPersistentToken(record.token);if(!entry)throw Error('Missing entry');roots.push(entry);}catch{unavailable.push(record.path);}}
   const result=await collect(roots);return {...result,unavailable:[...unavailable,...result.unavailable]};
  },
  forget(path){save(records().filter(x=>x.path!==path));}
 };
}
