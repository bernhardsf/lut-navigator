import {initLanguage,message} from './i18n.js';
import {decorateControls,setControl} from './icons.js';
// Shared panel behavior. Explicit widths and margins work in docked UXP panels.
export function bindPanelControls({redraw=()=>{},onLayout=()=>{}}={}) {
 const $=id=>document.getElementById(id);
 decorateControls();
 initLanguage(()=>{layout();redraw();});
 let size=300, fit=false,cardWidth=300;
 function layout(){
  for(const button of document.querySelectorAll('[data-size]')){const active=fit?button.dataset.size==='fit':Number(button.dataset.size)===size;button.setAttribute('aria-pressed',String(active));button.classList.toggle('active',active);}
  const width=$('grid').clientWidth||document.body.clientWidth-32;
  const columns=fit?1:Math.max(1,Math.floor((width+8)/(size+8)));
  cardWidth=Math.max(100,Math.floor((width-8*columns)/columns));
  for(const card of document.querySelectorAll('.card')) card.style.width=`${cardWidth}px`;
  onLayout({width:cardWidth-2});
 }
 $('preview-size').oninput=()=>{size=Number($('preview-size').value);fit=false;$('size-value').textContent=`${size} px`;layout();};
 for(const button of document.querySelectorAll('[data-size]'))button.onclick=()=>{fit=button.dataset.size==='fit';if(!fit){size=Number(button.dataset.size);$('preview-size').value=String(size);}message($('size-value'),fit?'Fit':`${size} px`);layout();};
 $('labels').onclick=()=>{const hidden=$('grid').classList.toggle('hide-labels');setControl($('labels'),hidden?'Visibility':'VisibilityOff',hidden?'Show labels':'Hide labels');$('labels').setAttribute('aria-pressed',String(hidden));};
 $('dismiss-tips').onclick=()=>{$('tips').hidden=true;$('show-tips').hidden=false;};
 $('show-tips').onclick=()=>{$('tips').hidden=false;$('show-tips').hidden=true;};
 window.addEventListener('resize',layout);
 return {layout,get cardWidth(){return cardWidth-2;}};
}
