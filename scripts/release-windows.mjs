// Build on the Windows SDK host; upload only to an existing matching draft.
import {execFileSync} from 'node:child_process';
import {readFile,writeFile,realpath} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,basename} from 'node:path';
import {createHash} from 'node:crypto';
import {checkReleaseSource,checkReleaseAccount,RELEASE_REPO} from './lib/release-guards.mjs';
const args=process.argv.slice(2),upload=args.includes('--upload-draft');
if(args.includes('--help')){console.log('npm run release:windows -- [--upload-draft]\nSet AE_SDK_PATH/PREMIERE_SDK_PATH or .local/release-config.json {aeSdk,premiereSdk}. Default builds locally. Upload never publishes.');process.exit(0);}
if(args.some(arg=>arg!=='--upload-draft'))throw Error('Unknown argument. Use --help.');
if(process.platform!=='win32'||process.arch!=='x64')throw Error('Build this package on Windows x64.');
if(!process.env.npm_execpath)throw Error('Run through npm run release:windows.');
process.chdir(fileURLToPath(new URL('..',import.meta.url)));
const capture=(file,a,options={})=>execFileSync(file,a,{encoding:'utf8',...options}).trim();
const git=(...args)=>capture('git',args),run=(file,args,options={})=>execFileSync(file,args,{stdio:'inherit',...options});
const npm=args=>run(process.execPath,[process.env.npm_execpath,...args]);
const {version}=JSON.parse(await readFile('package.json','utf8')),head=git('rev-parse','HEAD'),tag='v'+version;
async function sourceCheck(){
 checkReleaseSource({path:await realpath('.'),remote:git('remote','get-url','origin'),branch:git('branch','--show-current'),status:git('status','--porcelain'),author:git('var','GIT_AUTHOR_IDENT'),committer:git('var','GIT_COMMITTER_IDENT'),commitIdentities:git('show','-s','--format=%an <%ae>%n%cn <%ce>','HEAD').split(/\r?\n/),version,manifestVersion:JSON.parse(await readFile('manifest.json','utf8')).version,lockVersion:JSON.parse(await readFile('package-lock.json','utf8')).version});
 if(git('rev-parse','HEAD')!==head)throw Error('HEAD changed during build.');
}
await sourceCheck();
let config={};try{config=JSON.parse(await readFile('.local/release-config.json','utf8'));}catch(error){if(error.code!=='ENOENT')throw error;}
const ae=process.env.AE_SDK_PATH||config.aeSdk,pr=process.env.PREMIERE_SDK_PATH||config.premiereSdk;
if(!ae||!pr)throw Error('Configure both Adobe SDK paths before building.');
npm(['ci']);npm(['run','check']);npm(['test']);npm(['run','test:browser']);npm(['run','test:color']);
run(process.execPath,['native/color/build.mjs',ae,pr]);run(process.execPath,['scripts/native-plugin-test.mjs',ae]);
npm(['run','package']);run(process.execPath,['scripts/package-windows.mjs','--release']);
const {unzipSync,strFromU8}=await import('fflate');
const name=`LUT-Navigator-${version}-Windows-x64`,path=resolve('builds',name+'.zip'),bytes=await readFile(path),files=unzipSync(bytes);
const get=nameInZip=>{const data=files[name+'/'+nameInZip];if(!data)throw Error('Missing package entry: '+nameInZip);return data;};
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
for(const line of strFromU8(get('SHA256SUMS.txt')).trim().split('\n')){
 const [expected,file]=line.split('  ');if(hash(get(file))!==expected)throw Error('Package checksum mismatch: '+file);
}
const build=strFromU8(get('BUILD.txt'));
if(!build.includes('Source: '+head)||!build.includes('Working tree has local development changes: false'))throw Error('Build source mismatch.');
const ccx=unzipSync(get(`LUT-Navigator-${version}-dev.ccx`));
if(JSON.parse(strFromU8(ccx['manifest.json'])).version!==version||hash(ccx['index.js'])!==hash(await readFile('dist/index.js')))throw Error('Panel payload mismatch.');
if(hash(get('LUTNavigatorColor.aex'))!==hash(await readFile('.local/native-color/LUTNavigatorColor.aex')))throw Error('Native payload mismatch.');
const checksum=resolve(`builds/SHA256SUMS-${version}-Windows-x64.txt`);await writeFile(checksum,hash(bytes)+'  '+basename(path)+'\n');
await sourceCheck();
console.log('Windows package verified: '+path);
if(!upload)process.exit(0);
const env={...process.env,GH_TOKEN:capture('gh',['auth','token','--hostname','github.com','--user','bernhardsf'])};
const api=endpoint=>JSON.parse(capture('gh',['api',endpoint],{env}));
checkReleaseAccount(api('user'),api('repos/'+RELEASE_REPO));
const draft=api('repos/'+RELEASE_REPO+'/releases').find(release=>release.tag_name===tag);
if(!draft?.draft||draft.target_commitish!==head)throw Error('Expected an unpublished release draft targeting this exact commit.');
if(!draft.assets.some(asset=>asset.name===`LUT-Navigator-${version}-macOS-arm64-installer.dmg`))throw Error('macOS installer is missing from the combined draft.');
const expected=new Map([path,checksum].map(path=>[basename(path),path]));
if(draft.assets.some(asset=>expected.has(asset.name)))throw Error('Windows assets already exist; inspect them instead of overwriting.');
run('gh',['release','upload',tag,path,checksum,'--repo',RELEASE_REPO],{env});
const after=api(`repos/${RELEASE_REPO}/releases/${draft.id}`);
if(!after.draft||after.target_commitish!==head)throw Error('Draft changed during upload; inspect the release.');
for(const [name,path]of expected){
 const asset=after.assets.find(asset=>asset.name===name);if(!asset)throw Error('Uploaded asset missing.');
 const data=execFileSync('gh',['api',`repos/${RELEASE_REPO}/releases/assets/${asset.id}`,'-H','Accept: application/octet-stream'],{env,maxBuffer:64*1024*1024});
 if(hash(data)!==hash(await readFile(path)))throw Error('Uploaded asset checksum mismatch.');
}
console.log('Windows assets uploaded and downloaded/verified. Draft remains unpublished: '+after.html_url);
