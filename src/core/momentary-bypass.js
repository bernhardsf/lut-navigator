// Serialize presses/releases so even a release during the host write restores it.
export function createMomentaryBypass({begin,end,onChange=()=>{},onError=()=>{}}){
 let desired=false,session=false,running=null,failed=false;
 async function pump(){
  failed=false;try{
   while(desired!==session){
    if(desired){session=true;await begin();onChange(true);}
    else{await end();session=false;onChange(false);}
   }
  }catch(error){
   failed=true;desired=false;
   if(session){try{await end();session=false;onChange(false);}catch(restoreError){error=restoreError;}}
   onError(error);
  }
 }
 function run(){running=Promise.resolve().then(pump).finally(()=>{running=null;if(!failed&&desired!==session)return run();});return running;}
 return {get busy(){return !!running||session;},set(value){desired=!!value;return running||run();}};
}
