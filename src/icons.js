import {message} from './i18n.js';
// Spectrum V1: native UXP UI icons where available, official workflow SVGs elsewhere.
const nativeNames={Search:'Magnifier',Star:'Star',StarOutline:'StarOutline',Close:'CrossSmall',InfoOutline:'InfoSmall'};
export function createIcon(name) {
 const native=document.body.classList.contains('host-uxp') && nativeNames[name];
 const element=document.createElement(native?'sp-icon':'img');
 element.className='spectrum-icon';
 element.setAttribute('aria-hidden','true');
 element.setAttribute('slot','icon');
 element.setAttribute('data-icon',name);
 if(native){element.setAttribute('name',`ui:${native}`);element.setAttribute('size','s');}
 else {element.src=`src/icons/${name}.svg`;element.alt='';element.width=18;element.height=18;}
 return element;
}
export function setControl(element,name,label='') {
 element.textContent='';
 element.appendChild(createIcon(name));
 if(label){const text=document.createElement('span');text.className='control-label';message(text,label);element.appendChild(text);}
 element.classList.add('has-icon');
 element.classList.toggle('icon-only',!label);
}
export function decorateControls(){
 const map={folder:'FolderAdd','empty-folder':'FolderAdd',import:'Add',lock:'LockClosed','show-tips':'InfoOutline','copy-path':'Copy',labels:'VisibilityOff',original:'Visibility',diagnostics:'InfoOutline','load-image':'Image',prepare:'Import','clear-conversion':'Close'};
 for(const [id,icon] of Object.entries(map)){const element=document.getElementById(id);if(element)setControl(element,icon,element.textContent);}
 const close=document.getElementById('dismiss-tips');setControl(close,'Close');close.title='Dismiss tips';
 const icons={'180':'ViewGrid','300':'ClassicGridView','460':'ViewSingle',fit:'FullScreen'};
 for(const button of document.querySelectorAll('[data-size]')){setControl(button,icons[button.dataset.size]);button.title=button.getAttribute('aria-label');}
 for(const [filter,icon] of Object.entries({all:'ViewGrid',recent:'History',favorites:'StarOutline'})){
  const button=document.querySelector(`[data-filter="${filter}"]`);
  // Keep the live count node intact.
  button.insertBefore(createIcon(icon),button.firstChild);button.classList.add('has-icon');
 }
 const search=document.getElementById('search');
 const wrapper=document.createElement('div');wrapper.className='search-box';
 search.parentNode.insertBefore(wrapper,search);wrapper.appendChild(createIcon('Search'));wrapper.appendChild(search);
}
