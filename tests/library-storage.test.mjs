import test from 'node:test';
import assert from 'node:assert/strict';
import {createLibraryStorage} from '../src/adapters/library-storage.js';
function fixture(){
 const values=new Map(),entries=new Map();let offline=false;
 const storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
 const fs={createPersistentToken:async e=>{entries.set(e.nativePath,e);return e.nativePath;},getEntryForPersistentToken:async t=>{if(offline)throw Error('offline');return entries.get(t);}};
 return {library:createLibraryStorage(fs,storage),reload:()=>createLibraryStorage(fs,storage),offline:()=>offline=true,online:()=>offline=false};
}
const file={name:'A.cube',nativePath:'/LUTs/sub/A.cube'};
const sub={name:'sub',nativePath:'/LUTs/sub',isFolder:true,getEntries:async()=>[file]};
const root={name:'LUTs',nativePath:'/LUTs',isFolder:true,getEntries:async()=>[sub,{name:'readme.txt',nativePath:'/LUTs/readme.txt'}]};
test('persistent roots survive reload, recurse and deduplicate overlapping folders',async()=>{
 const f=fixture();await f.library.add([root,sub,file]);const restored=await f.reload().restore();assert.deepEqual(restored.entries,[file]);assert.deepEqual(restored.unavailable,[]);
});
test('missing access retains roots for recovery; forget removes only that root',async()=>{
 const f=fixture();await f.library.add([root,sub]);f.offline();assert.equal((await f.reload().restore()).unavailable.length,2);assert.equal(f.library.list().length,2);f.online();assert.deepEqual((await f.library.restore()).entries,[file]);f.library.forget(root.nativePath);assert.equal(f.library.list().length,1);
});
test('rescans see new files and report inaccessible subfolders without losing others',async()=>{
 const f=fixture();let contents=[file];const changing={...root,getEntries:async()=>contents};await f.library.add([changing]);contents=[file,{name:'B.CUBE',nativePath:'/LUTs/B.CUBE'},{...sub,getEntries:async()=>{throw Error('denied');}}];const result=await f.library.restore();assert.equal(result.entries.length,2);assert.deepEqual(result.unavailable,['/LUTs/sub']);
});
