import {message} from './i18n.js';
// Update selection without replacing preview nodes or restarting their render jobs.
export function markSelection(grid,id=''){
 for(const card of grid.children){
  const active=card.dataset.lutId===id,choose=card.querySelector('.choose');
  card.classList.toggle('selected',active);choose.setAttribute('aria-pressed',String(active));
  let badge=choose.querySelector('.selection-badge');
  if(active&&!badge){badge=document.createElement('span');badge.className='selection-badge';message(badge,'Selected');choose.appendChild(badge);}
  if(!active&&badge)badge.remove();
 }
}
