// Execute the production shell flow in disposable homes, with only Adobe's
// installer replaced by a fixture. Never override the process HOME.
import {mkdtemp,readFile,writeFile,mkdir,cp,rm,access} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
if(process.platform!=='darwin')throw Error('macOS installer tests require macOS.');
const {version}=JSON.parse(await readFile('package.json','utf8'));
const source=await readFile('native/installer/install.sh','utf8');
const resources=resolve('.local/macos-installer/Install LUT Navigator.app/Contents/Resources');
const temporary=await mkdtemp(join(tmpdir(),'lut-installer-tests-'));
try{
 for(const scenario of ['fresh','adobe-failure','missing-registration','premiere-running','missing-adobe','corrupt-payload']){
  const dir=join(temporary,scenario),home=join(dir,'home'),registry=join(home,'Library/Application Support/Adobe/UXP/PluginsInfo/v1/premierepro.json'),native=join(home,'Library/Application Support/Adobe/Common/Plug-ins/7.0/MediaCore/LUTNavigatorColor.plugin');
  await mkdir(native,{recursive:true});await writeFile(join(native,'old-effect'),'keep-on-failure');
  await mkdir(join(home,'Library/Application Support/LUT Navigator/Color/assets'),{recursive:true});
  const asset=join(home,'Library/Application Support/LUT Navigator/Color/assets/keep.lnclut');await writeFile(asset,'project dependency');
  await mkdir(join(home,'Library/Application Support/Adobe/UXP/PluginsInfo/v1'),{recursive:true});
  await writeFile(registry,JSON.stringify({plugins:[{pluginId:'unrelated',versionString:'1.0.0',status:'enabled',path:'/unchanged'}]}));
  const fake=join(dir,'adobe'),script=join(dir,'install.sh');
  const installed=join(home,`Library/Application Support/Adobe/UXP/Plugins/External/com.bernhardsf.lutnavigator.dev_${version}`);
  await mkdir(installed,{recursive:true});await writeFile(join(installed,'manifest.json'),JSON.stringify({version}));await writeFile(join(installed,'index.js'),'fixture');
  await writeFile(fake,`#!/bin/bash\nprintf 'called\\n' >> '${dir}/calls'\n`+(scenario==='adobe-failure'?'exit 3\n':scenario==='missing-registration'?'exit 0\n':`cat > '${registry}' <<'JSON'\n${JSON.stringify({plugins:[{pluginId:'com.bernhardsf.lutnavigator.dev',versionString:version,status:'enabled',path:`$localPlugins/External/com.bernhardsf.lutnavigator.dev_${version}`}]})}\nJSON\n`),{mode:0o755});
  // Test-only text substitution: production has no environment override hooks.
  const fixture=source.replaceAll('$HOME','$fixture_home').replace(/^UPIA=.*$/m,`UPIA='${scenario==='missing-adobe'?fake+'-missing':fake}'\nfixture_home='${home}'`).replace("/usr/bin/pgrep -f '/Adobe Premiere Pro[^/]*/Contents/MacOS/'",scenario==='premiere-running'?'/usr/bin/true':'/usr/bin/false');
  await writeFile(script,fixture);
  let payload=resources;
  if(scenario==='corrupt-payload'){payload=join(dir,'payload');await cp(resources,payload,{recursive:true});await writeFile(join(payload,`LUT-Navigator-${version}-dev.ccx`),'damaged');}
  const result=spawnSync('/bin/bash',[script,payload],{encoding:'utf8'});
  if(scenario==='fresh'){
   assert.equal(result.status,0,result.stdout+result.stderr);const registered=JSON.parse(await readFile(registry,'utf8'));assert.equal(registered.plugins.length,2);assert.ok(registered.plugins.some(x=>x.pluginId==='unrelated'));
   await access(join(native,'Contents/MacOS/LUTNavigatorColor'));
   const again=spawnSync('/bin/bash',[script,payload],{encoding:'utf8'});assert.equal(again.status,0,again.stdout+again.stderr);assert.equal((await readFile(join(dir,'calls'),'utf8')).trim(),'called');
  }else{assert.notEqual(result.status,0,scenario);assert.equal(await readFile(join(native,'old-effect'),'utf8'),'keep-on-failure');}
  assert.equal(await readFile(asset,'utf8'),'project dependency');console.log('Passed:',scenario);
 }
}finally{await rm(temporary,{recursive:true,force:true});}
