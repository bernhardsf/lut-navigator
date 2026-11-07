// Curate Spectrum V1 artwork from Adobe's last first-generation package.
import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises';
const root='node_modules/@adobe/spectrum-css-workflow-icons';
const names=['Search','FolderAdd','Add','LockClosed','LockOpen','ViewGrid','ClassicGridView','ViewSingle','FullScreen','Star','StarOutline','History','Visibility','VisibilityOff','Close','Copy','InfoOutline','Image','Import','Text','Properties','Switch'];
await mkdir('src/icons',{recursive:true});
for(const name of names){
 const source=await readFile(`${root}/dist/18/${name}.svg`,'utf8');
 // Geometry unchanged; fixed foreground is intentional for UXP's SVG image decoder.
 const colored=source.replace(/<(path|rect|circle|polygon)\b/g,`<$1 fill="${name==='Star'?'#f3d398':'#d2d2d2'}"`);
 await writeFile(`src/icons/${name}.svg`,colored+'\n');
}
await copyFile(`${root}/LICENSE`,'src/icons/LICENSE');
await copyFile(`${root}/COPYRIGHT`,'src/icons/COPYRIGHT');
