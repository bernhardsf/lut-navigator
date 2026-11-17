import {catalogs,locales} from './locales.js';
const supported=locales.map(locale=>locale.code);
const sourceKeys=new Set(Object.keys(catalogs.ja));
let language='en';try{const saved=localStorage.getItem('lut-navigator:language');if(supported.includes(saved))language=saved;}catch{}
const bindings=new WeakMap(),listeners=new Set();
export function t(source,params={}){return (catalogs[language]?.[source]||source).replace(/\{(\w+)\}/g,(match,key)=>String((typeof params[key]==='function'?params[key]():params[key])??match));}
// Error reasons are evaluated when displayed so changing language also updates an existing status.
export function translatedError(error){
 const source=String(error?.message??error);
 const prefix='LUT Navigator Color was added, but the LUT change was not confirmed: ';
 if(source.startsWith(prefix))return t(prefix+'{reason}',{reason:translatedError(source.slice(prefix.length))});
 return t(source); // Preserve unknown host errors verbatim for diagnosis.
}
export function message(element,source,params={}){if(!element)return;bindings.set(element,{source,params});element.setAttribute('data-localized','');element.textContent=t(source,params);}
export function attribute(element,name,source,params={}){
 const key=`data-l10n-${name}`;element.setAttribute(key,source);element.setAttribute(name,t(source,params));
 // Dynamic item accessibility labels are rebuilt by the language-change callback.
}
function scan(element){
 if(element.hasAttribute?.('data-localized')||['SCRIPT','STYLE','SVG','SP-ICON'].includes(element.tagName))return;
 for(const name of ['aria-label','title','placeholder']){const value=element.getAttribute?.(name);if(value&&sourceKeys.has(value))attribute(element,name,value);}
 for(const node of Array.from(element.childNodes||[])){
  if(node.nodeType===3&&sourceKeys.has(node.textContent.trim())){
   const source=node.textContent.trim();
   if(['OPTION','SP-MENU-ITEM'].includes(element.tagName)){message(element,source);break;}
   const span=document.createElement('span');message(span,source);element.replaceChild(span,node);
  }else if(node.nodeType===1)scan(node);
 }
}
function apply(){
 document.documentElement.setAttribute('lang',language);
 for(const element of document.querySelectorAll('[data-localized]')){const value=bindings.get(element);if(value)element.textContent=t(value.source,value.params);}
 for(const name of ['aria-label','title','placeholder'])for(const element of document.querySelectorAll(`[data-l10n-${name}]`))element.setAttribute(name,t(element.getAttribute(`data-l10n-${name}`)));
}
export function initLanguage(onChange=()=>{}){
 scan(document.body);apply();listeners.add(onChange);
 const picker=document.getElementById('language');
 if(picker.tagName==='SELECT')picker.value=language;else picker.selectedIndex=supported.indexOf(language);
 picker.addEventListener('change',()=>{
  const selected=picker.tagName==='SELECT'?picker.value:supported[picker.selectedIndex];
  language=supported.includes(selected)?selected:'en';
  try{localStorage.setItem('lut-navigator:language',language);}catch{}
  apply();for(const listener of listeners)listener();
 });
}
