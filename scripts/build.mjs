import {syncVersion} from './version.mjs';
import {locales} from '../src/locales.js';
import {build} from 'esbuild';
import {mkdir,readFile,writeFile,copyFile,cp} from 'node:fs/promises';
import {watch} from 'node:fs';
await mkdir('dist',{recursive:true});
async function compile(){
 await syncVersion();
 let html=await readFile('index.html','utf8');
 html=html.replace('<body class="compact-panel">','<body class="compact-panel host-uxp">');
 html=html.replace('<script type="module" src="/src/app.js"></script>','<script src="index.js"></script>');
 html=html.replace(/<select id="language"[\s\S]*?<\/select>/,`<sp-picker id="language" aria-label="Language"><sp-menu slot="options">${locales.map(locale=>`<sp-menu-item>${locale.label}</sp-menu-item>`).join('')}</sp-menu></sp-picker>`);
 // Keep the same panel layout, using UXP's native controls instead of browser controls.
 html=html.replace('type="search"','type="text"');
 html=html.replace(/<button\b/g,'<sp-action-button').replace(/<\/button>/g,'</sp-action-button>');
 html=html.replace(/<input id="preview-size"[^>]*>/,'<sp-slider id="preview-size" min="160" max="960" step="10" value="300"></sp-slider>');
 // Native roles are held in controller state; no hidden browser selects.
 html=html.replace(/<div class="pipeline">[\s\S]*?<\/div>/,'<div class="pipeline" hidden></div>');
 html=html.replace(/<div class="harness-only">[\s\S]*?<\/div>/,'').replace(/<canvas[\s\S]*?<\/canvas>/,'').replace(/<input[^>]*type="file"[^>]*>/g,'');
 html=html.replace(/<details class="advanced">/,'<div class="advanced">').replace(/<summary>[\s\S]*?<\/summary>/,'').replace('</details>','</div>');
 await build({entryPoints:['src/uxp/main.js'],bundle:true,platform:'browser',format:'cjs',target:'es2020',external:['uxp','premierepro','os'],outfile:'dist/index.js'});
 await cp('src/icons','dist/src/icons',{recursive:true});
 await cp('assets','dist/assets',{recursive:true});
 // Native builds always use the compact layout. Avoid body-class selector invalidation in UXP.
 await writeFile('dist/index.html',html);await writeFile('dist/style.css',(await readFile('style.css','utf8')).replace(/(?<![\w-])button(?=[\s.:#\[>,{])/g,'sp-action-button').replace(/\.preview-sizing input/g,'.preview-sizing sp-slider').replaceAll('.compact-panel ','').replaceAll('body.host-uxp','body').replaceAll('.host-uxp ','').replaceAll('.host-uxp{','body{'));await copyFile('manifest.json','dist/manifest.json');
 await copyFile('LICENSE','dist/LICENSE');
 const licenses=[];for(const name of ['@noble/hashes','fast-png','fflate','iobuffer','@adobe/spectrum-css-workflow-icons']){try{const license=await readFile(`node_modules/${name}/LICENSE`,'utf8');licenses.push(`${name}\n${license}`);}catch{const license=await readFile(`node_modules/${name}/LICENSE.txt`,'utf8');licenses.push(`${name}\n${license}`);}}
 licenses.push(await readFile('src/icons/COPYRIGHT','utf8'));
 licenses.push('text-encoding\n'+await readFile('node_modules/text-encoding/LICENSE.md','utf8'));
 await writeFile('dist/THIRD_PARTY_LICENSES.txt',licenses.join('\n\n'));
 console.log('UXP build ready: dist/manifest.json');
}
await compile();
if(process.argv.includes('--watch')){let timer;let running=false;async function rebuild(){if(running){timer=setTimeout(rebuild,100);return;}running=true;try{await compile();}catch(e){console.error(e);}finally{running=false;}}
 watch('.',{recursive:true},(_,file)=>{file=file?.replaceAll('\\','/');if(file&&(file.startsWith('src/')||file.startsWith('assets/')||['index.html','style.css','manifest.json','package.json'].includes(file))){clearTimeout(timer);timer=setTimeout(rebuild,150);}});}
