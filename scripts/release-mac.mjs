import {execFileSync,spawnSync} from 'node:child_process';
import {readFile,writeFile,mkdir,mkdtemp,rm,realpath} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {resolve,join,basename} from 'node:path';
import {tmpdir} from 'node:os';
import {checkReleaseSource,checkReleaseAccount,checkUnusedRelease,RELEASE_REPO} from './lib/release-guards.mjs';
const args=process.argv.slice(2),publish=args.includes('--publish'),draftOnly=args.includes('--draft');
if(args.includes('--help')){console.log('npm run release:mac -- [--dry-run | --publish] [--draft] [--notes path.md]\nDefault: dry-run. SDK paths: .local/release-config.json {aeSdk,premiereSdk} or AE_SDK_PATH/PREMIERE_SDK_PATH.');process.exit(0);}
let notesPath;
for(let i=0;i<args.length;i++){if(args[i]==='--notes'){notesPath=args[++i];if(!notesPath)throw Error('--notes needs a file');}else if(!['--publish','--dry-run','--draft'].includes(args[i]))throw Error('Unknown argument: '+args[i]);}
if(draftOnly&&!publish)throw Error('--draft requires --publish.');
if(publish&&args.includes('--dry-run'))throw Error('Choose --dry-run or --publish.');
if(process.platform!=='darwin'||process.arch!=='arm64')throw Error('Release builds currently require Apple silicon macOS.');
process.chdir(fileURLToPath(new URL('..',import.meta.url)));
const root=await realpath('.'),capture=(file,a,options={})=>execFileSync(file,a,{encoding:'utf8',...options}).trim();
const git=(...a)=>capture('git',a),run=(file,a,options={})=>execFileSync(file,a,{stdio:'inherit',...options});
const {version}=JSON.parse(await readFile('package.json','utf8')),head=git('rev-parse','HEAD'),tag='v'+version;
async function sourceCheck(){checkReleaseSource({path:root,remote:git('remote','get-url','origin'),branch:git('branch','--show-current'),status:git('status','--porcelain'),author:git('var','GIT_AUTHOR_IDENT'),committer:git('var','GIT_COMMITTER_IDENT'),commitIdentities:git('show','-s','--format=%an <%ae>%n%cn <%ce>','HEAD').split('\n'),version,manifestVersion:JSON.parse(await readFile('manifest.json','utf8')).version,lockVersion:JSON.parse(await readFile('package-lock.json','utf8')).version});if(git('rev-parse','HEAD')!==head)throw Error('HEAD changed during release preparation.');}
await sourceCheck();
const token=capture('gh',['auth','token','--hostname','github.com','--user','bernhardsf']),env={...process.env,GH_TOKEN:token};
const gh=(...a)=>capture('gh',a,{env});
function api(endpoint){return JSON.parse(gh('api',endpoint));}
function optionalApi(endpoint){const r=spawnSync('gh',['api',endpoint],{env,encoding:'utf8'});if(r.status===0)return JSON.parse(r.stdout);if(/HTTP 404/.test(r.stderr))return null;throw Error('GitHub lookup failed: '+r.stderr);}
function accountCheck(){checkReleaseAccount(api('user'),api('repos/'+RELEASE_REPO));}
accountCheck();
const releases=api('repos/'+RELEASE_REPO+'/releases'),existing=releases.find(x=>x.tag_name===tag)||null;
const existingTag=optionalApi('repos/'+RELEASE_REPO+'/git/ref/tags/'+tag);
if(publish)checkUnusedRelease(existing,existingTag);
let config={};try{config=JSON.parse(await readFile('.local/release-config.json','utf8'));}catch(error){if(error.code!=='ENOENT')throw error;}
const ae=process.env.AE_SDK_PATH||config.aeSdk,pr=process.env.PREMIERE_SDK_PATH||config.premiereSdk;
if(!ae||!pr)throw Error('Set aeSdk and premiereSdk in .local/release-config.json (see docs/RELEASING.md). Native effect is rebuilt, never taken from a stale binary.');
await readFile(join(ae,'Examples/Headers/AE_Effect.h'));await readFile(join(pr,'Examples/Headers/PrSDKTypes.h'));
console.log(`${publish?'Preparing publication':'DRY RUN'}: ${RELEASE_REPO} ${tag} at ${head}`);
run('npm',['ci']);run('npm',['run','check']);run('npm',['test']);run('npm',['run','test:browser']);
run('node',['native/color/build.mjs',ae,pr]);run('npm',['run','test:color']);run('npm',['run','package']);
run('node',['scripts/package-test-mac.mjs','--release']);run('node',['scripts/package-installer-mac.mjs']);run('node',['scripts/test-installer-mac.mjs']);
const zip=resolve(`builds/LUT-Navigator-${version}-macOS-arm64.zip`),dmg=resolve(`builds/LUT-Navigator-${version}-macOS-arm64-installer.dmg`),checksums=resolve(`builds/SHA256SUMS-${version}.txt`);
const temp=await mkdtemp(join(tmpdir(),'lut-release-verify-'));
try{
 const unpack=join(temp,'zip');run('ditto',['-x','-k',zip,unpack]);
 const bundle=join(unpack,basename(zip,'.zip'));
 run('codesign',['--verify','--deep','--strict',join(bundle,'LUTNavigatorColor.plugin')]);
 if(!(await readFile(join(bundle,'BUILD.txt'),'utf8')).includes(head))throw Error('ZIP build identity mismatch');
 run('python3',['-c',`import zipfile,json,sys,pathlib\nwith zipfile.ZipFile(sys.argv[1]) as z:\n assert json.loads(z.read('manifest.json'))['version']==sys.argv[2]\n assert z.read('index.js')==pathlib.Path('dist/index.js').read_bytes()`,join(bundle,`LUT-Navigator-${version}-dev.ccx`),version]);
 const mount=join(temp,'dmg');await mkdir(mount);run('hdiutil',['attach',dmg,'-readonly','-nobrowse','-mountpoint',mount]);
 try{
  const app=join(mount,'Install LUT Navigator.app'),resources=join(app,'Contents/Resources');run('codesign',['--verify','--deep','--strict',app]);run('shasum',['-a','256','-c','payload.sha256'],{cwd:resources});
  if(!(await readFile(join(resources,'BUILD.txt'),'utf8')).includes(head))throw Error('Installer build identity mismatch');
  if(!(await readFile(join(resources,`LUT-Navigator-${version}-dev.ccx`))).equals(await readFile(`builds/LUT-Navigator-${version}-dev.ccx`)))throw Error('Installer panel mismatch');
 }finally{run('hdiutil',['detach',mount]);}
}finally{await rm(temp,{recursive:true,force:true});}
const hash=data=>createHash('sha256').update(data).digest('hex');
await writeFile(checksums,(await Promise.all([zip,dmg].map(async path=>hash(await readFile(path))+'  '+basename(path)))).join('\n')+'\n');
const prior=releases.find(x=>!x.draft&&!x.prerelease&&x.tag_name!==tag);
let changes=git('log','-8','--format=- %s');
if(prior){const ref=optionalApi('repos/'+RELEASE_REPO+'/git/ref/tags/'+prior.tag_name);if(ref?.object.type==='commit')changes=git('log',ref.object.sha+'..'+head,'--format=- %s');}
const notes=notesPath?await readFile(resolve(notesPath),'utf8'):`LUT Navigator ${tag} for Adobe Premiere Pro on Apple silicon macOS.\n\n### Changes\n${changes||'- Release packaging update.'}\n\n### Install\nDownload the installer DMG, quit Premiere, open Install LUT Navigator.app and click Install. The ZIP is available for manual installation. Creative Cloud and Premiere Pro 26+ are required.\n\n[Installation and project transfer](https://github.com/${RELEASE_REPO}/blob/${tag}/docs/SECOND_MAC.md)\n\n### Validation and limits\nCore/adapter, browser/simulated-host, native kernel/parity and installer fixture checks passed during release preparation. This does not run Premiere or add new live-host validation. The installer/native effect are ad-hoc signed and unnotarized. Windows/Intel, HDR/wide-gamut and broad production performance remain unverified. Copy the LUT asset library when moving graded projects.\n\nSource: ${head}. Repository remains private.\n`;
if(!notes.trim())throw Error('Release notes must not be empty.');
await mkdir('.local/releases',{recursive:true});const generatedNotes=resolve(`.local/releases/${tag}.md`);await writeFile(generatedNotes,notes);
await sourceCheck();
if(!publish){console.log(`Dry run passed. No push, tag, upload or release was created.\nArtifacts: ${zip}\n${dmg}\n${checksums}\nReview notes: ${generatedNotes}\n${existing||existingTag?'This version already exists: bump and commit a new version before publishing.':'To publish: npm run release:mac -- --publish'}`);process.exit(0);}
// Recheck immediately before any remote write; never switch global gh accounts.
accountCheck();checkUnusedRelease(api('repos/'+RELEASE_REPO+'/releases').find(x=>x.tag_name===tag)||null,optionalApi('repos/'+RELEASE_REPO+'/git/ref/tags/'+tag));
run('git',['-c','credential.helper=','-c','credential.helper=!gh auth git-credential','push','origin','main'],{env});
if(api('repos/'+RELEASE_REPO+'/commits/main').sha!==head)throw Error('Remote main differs from tested HEAD.');
run('gh',['release','create',tag,zip,dmg,checksums,'--repo',RELEASE_REPO,'--target',head,'--draft','--title',`LUT Navigator ${tag}`,'--notes-file',generatedNotes],{env});
const draft=api('repos/'+RELEASE_REPO+'/releases').find(x=>x.tag_name===tag);
if(!draft?.draft||draft.target_commitish!==head)throw Error('Unexpected draft release. Inspect GitHub before retrying.');
const expected=new Map([zip,dmg,checksums].map(p=>[basename(p),p]));if(draft.assets.length!==expected.size)throw Error('Draft assets differ; inspect the unpublished draft.');
for(const asset of draft.assets){const file=expected.get(asset.name);if(!file)throw Error('Unexpected uploaded asset');const data=execFileSync('gh',['api',`repos/${RELEASE_REPO}/releases/assets/${asset.id}`,'-H','Accept: application/octet-stream'],{env,maxBuffer:64*1024*1024});if(hash(data)!==hash(await readFile(file)))throw Error('Uploaded checksum mismatch; draft left unpublished.');}
accountCheck();await sourceCheck();
if(draftOnly){console.log('Verified macOS assets in unpublished draft: '+draft.html_url+'\nBuild/upload Windows from this same commit before publishing.');process.exit(0);}
execFileSync('gh',['api','--method','PATCH',`repos/${RELEASE_REPO}/releases/${draft.id}`,'--input','-'],{env,input:JSON.stringify({draft:false,prerelease:false,make_latest:'true'}),stdio:['pipe','ignore','inherit']});
const published=api('repos/'+RELEASE_REPO+'/releases/latest'),ref=api('repos/'+RELEASE_REPO+'/git/ref/tags/'+tag);
if(published.tag_name!==tag||published.draft||published.prerelease||ref.object.sha!==head)throw Error('Publication verification failed. Inspect the release before retrying.');
console.log('Published and verified: '+published.html_url);
