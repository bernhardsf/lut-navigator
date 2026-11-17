import {encodeColorAsset} from '../core/color-asset.js';

// Resolve saved native IDs rather than trusting a previous filename or clip's
// panel preferences. Reading a selection never applies an effect to the host.
export async function resolveNativeSelection(state,{assets,items,loadLut,metadata={}}){
 const slots={technical:null,creative:null};
 for(const stage of ['technical','creative']){
  const saved=state[stage];if(!saved)continue;
  const asset=await assets.get(saved.words);
  const candidates=items.filter(item=>metadata[item.path]?.assetId===saved.id||item.name===asset.name);
  let source;
  for(const item of candidates){try{if(encodeColorAsset(await loadLut(item)).id===saved.id){source=item;break;}}catch{}}
  slots[stage]=source?{...source,assetId:saved.id}:{name:asset.name,path:'native-asset:'+saved.id,assetId:saved.id,nativeLut:asset.lut,favorite:false,tags:[],usedAt:0};
  if(stage==='creative')slots[stage].strength=state.intensity/100;
 }
 return slots;
}
