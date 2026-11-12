// Cooperative native rendering: prioritize the viewport and yield after every card.
// No browser Worker or IntersectionObserver dependency in the UXP runtime.
export function createPreviewQueue({jobs,isVisible,isNearby=()=>false,renderAll,onError}){
 let pending=[...jobs],timer=null,stopped=false,running=false;
 function schedule(delay=0){if(stopped||!pending.length||timer!==null||running)return;timer=setTimeout(run,delay);}
 async function run(){
  timer=null;if(stopped)return;
  let index=pending.findIndex(isVisible);
  if(index<0)index=pending.findIndex(isNearby);
  if(index<0&&renderAll())index=0;
  if(index<0){schedule(250);return;}
  const [job]=pending.splice(index,1);
  running=true;try{await job.render();}catch(error){if(!stopped)onError(error);}finally{running=false;}
  schedule();
 }
 function wake(){if(timer!==null)clearTimeout(timer);timer=null;schedule();}
 schedule();
 return {wake,stop(){stopped=true;pending=[];if(timer!==null)clearTimeout(timer);timer=null;}};
}
