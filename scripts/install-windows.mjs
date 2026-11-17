// Windows UXP installation uses Adobe's UPIA. Never remove the plugin to reload:
// an uninstall also removes persistent folder permissions and preferences.
import {execFileSync} from 'node:child_process';
import {access,readFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';

export function assertPremiereClosed(){
 const processes=execFileSync('tasklist.exe',['/FI','IMAGENAME eq Adobe Premiere Pro.exe','/FO','CSV','/NH'],{encoding:'utf8'});
 if(/"Adobe Premiere Pro\.exe"/i.test(processes))throw Error('Save your work and quit Premiere before installing.');
}
export async function installWindowsPanel(){
 if(process.argv.includes('--reload'))throw Error('Windows reload requires a Premiere restart. Quit Premiere and run npm run install:local; uninstalling would erase preferences and folder permissions.');
 assertPremiereClosed();
 const manifest=JSON.parse(await readFile('dist/manifest.json','utf8'));
 const installer=join(process.env.CommonProgramFiles||'C:\\Program Files\\Common Files','Adobe/Adobe Desktop Common/RemoteComponents/UPI/UnifiedPluginInstallerAgent/UnifiedPluginInstallerAgent.exe');
 await access(installer);
 const ccx=resolve(`builds/LUT-Navigator-${manifest.version}-dev.ccx`);await access(ccx);
 execFileSync(installer,['/install',ccx],{stdio:'inherit'});
 console.log('Adobe installer completed. Start Premiere, open Window > UXP Plugins and confirm v'+manifest.version+'.');
}
