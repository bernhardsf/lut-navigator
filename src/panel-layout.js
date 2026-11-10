import {APP_VERSION} from './version.js';
import {message,attribute} from './i18n.js';
import {setControl} from './icons.js';
// Shared compact composition; native uses Spectrum controls and an explicit disclosure.
export function setupPanelLayout({native=false}={}){
 const $=id=>document.getElementById(id);
 $('app-version').textContent=`v${APP_VERSION}`;
 $('app-version').title=`LUT Navigator v${APP_VERSION}`;
 document.body.classList.add('compact-panel');
 const control=()=>document.createElement(native?'sp-action-button':'button');
 const header=document.querySelector('.panel-heading');
 const left=header.firstElementChild;left.classList.add('prototype-heading-left');
 left.appendChild(document.querySelector('.connection-actions'));
 document.querySelector('.connection-band').hidden=true;
 const links=document.querySelector('.header-links');links.insertBefore($('github-project'),$('language'));
 message($('github-project'),'Project on GitHub ↗');links.appendChild($('show-tips'));
 $('tips').hidden=true;$('show-tips').hidden=false;
 message($('tips').querySelector('p'),'Choose Technical or Creative, then click a LUT. Your selection previews that stage; apply it separately in Lumetri.');
 const all=document.querySelector('[data-filter=all]'),count=$('count');all.textContent='';
 const allLabel=document.createElement('span');message(allLabel,'All');all.appendChild(allLabel);all.appendChild(count);
 for(const [id,label] of Object.entries({folder:'Add folder',import:'Add LUTs',diagnostics:'Copy diagnostics','show-tips':'Show tips'})){
  attribute($(id),'aria-label',label);attribute($(id),'title',label);
 }
 const searchRow=document.querySelector('.panel-controls>.toolbar');searchRow.classList.add('prototype-search-row');
 searchRow.appendChild(document.querySelector('.filter-buttons'));
 const footer=document.querySelector('footer');
 {
  const policy=document.createElement(native?'div':'label');policy.className='render-policy';
  const checkbox=document.createElement(native?'sp-checkbox':'input');if(!native)checkbox.type='checkbox';checkbox.id='render-all';
  policy.appendChild(checkbox);message(native?checkbox:policy.appendChild(document.createElement('span')),'Render all previews');
  attribute(policy,'title','Checked: render visible previews first, then offscreen previews. Unchecked: render only previews in view.');
  document.querySelector('.preview-sizing').appendChild(policy);
 }
 document.querySelector('.preview-sizing').prepend(document.querySelector('.size-buttons'));
 const advanced=document.querySelector('.advanced');
 document.querySelector('.pipeline').hidden=true;
 const toggle=control();toggle.id='details-toggle';setControl(toggle,'Properties');
 attribute(toggle,'aria-label','Details');attribute(toggle,'title','Details');
 toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls','details-content');links.appendChild(toggle);
 advanced.querySelector('summary')?.remove();
 const content=document.createElement('div');content.id='details-content';
 while(advanced.firstChild)content.appendChild(advanced.firstChild);
 advanced.appendChild(content);advanced.hidden=true;if(!native)advanced.open=true;
 function showDetails(open){advanced.hidden=!open;toggle.setAttribute('aria-expanded',String(open));}
 toggle.addEventListener('click',()=>showDetails(advanced.hidden));
 const details=content;
 message($('prepare'),'Show Lumetri instructions');
 details.appendChild(document.querySelector('.library-heading'));
 const harness=document.querySelector('.harness-only');if(harness)details.appendChild(harness);
 details.appendChild($('lumetri-guide'));
 footer.appendChild(advanced);
 const row=document.querySelector('.toolbar.filters');row.classList.add('prototype-role-row');
 const group=document.createElement('div');group.className='role-toggle';group.setAttribute('role','group');attribute(group,'aria-label','LUT role');
 for(const [role,label] of [['technical','Technical'],['creative','Creative']]){
  const button=control();button.type='button';button.dataset.lutRole=role;
  attribute(button,'aria-label',label);
  const content=button.appendChild(document.createElement('span'));content.className='role-content';
  const title=content.appendChild(document.createElement('span'));title.className='role-label';message(title,label);
  const separator=content.appendChild(document.createElement('span'));separator.className='role-separator';separator.textContent='-';separator.setAttribute('aria-hidden','true');
  const name=content.appendChild(document.createElement('span'));name.id=`${role}-selection`;name.className='role-selection-name';message(name,'None');
  group.appendChild(button);
 }
 row.prepend(group);
 const clear=control();clear.id='clear-role';setControl(clear,'Close');attribute(clear,'aria-label','Clear');attribute(clear,'title','Clear');row.appendChild(clear);
 // Secondary text is in Details; the main panel starts directly with previews.
 return {openDetails(){showDetails(true);},render(role,itemForRole){
  for(const button of group.children){
   const active=button.dataset.lutRole===role;
   button.setAttribute('aria-pressed',String(active));button.classList.toggle('active',active);
   const item=itemForRole(button.dataset.lutRole),name=$(`${button.dataset.lutRole}-selection`);
   if(item){name.removeAttribute('data-localized');name.textContent=item.name;name.title=item.name;}else{message(name,'None');name.removeAttribute('title');}
  }
  clear.disabled=!itemForRole(role);
 }};
}
