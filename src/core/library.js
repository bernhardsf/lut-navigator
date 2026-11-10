import {APP_VERSION} from '../version.js';
export function filterLibrary(items, {query='', filter='all'}={}) {
  const words=query.toLowerCase().split(/\s+/).filter(Boolean);
  const filtered=items.filter(item => (filter!=='favorites'||item.favorite) && (filter!=='recent'||item.usedAt) && words.every(word => `${item.name} ${item.tags.join(' ')}`.toLowerCase().includes(word)));
  return filter==='recent' ? filtered.sort((a,b)=>b.usedAt-a.usedAt) : filtered;
}
export function diagnosticReport({count, errors}) {
  // Whitelisted fields only: never source names, paths, LUT titles, or raw errors.
  return {app:'LUT Navigator',version:APP_VERSION,mode:'browser prototype',lutCount:count,failedImports:errors,capabilities:{premiereConnected:false,projectLutDiscovery:false}};
}
