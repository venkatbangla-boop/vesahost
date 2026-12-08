const dbName='vesa-rewrite-practice-ppm';
const storeName='versions';
const scopeKeys=['orderId','revision','site','sourceCheckId','quantity','practice'];
const sameScope=(one,two)=>one?.practice===true&&scopeKeys.every(k=>one[k]===two?.[k]);
const validId=id=>typeof id==='string'&&/^[a-zA-Z0-9-]{1,80}$/.test(id);
const removedMessage='This saved version was removed. Start a new draft to keep working.';
export function minutesRepository(indexedDB){
 let opening;
 function database(){
  if(!opening)opening=new Promise((resolve,reject)=>{
   const request=indexedDB.open(dbName,1);
   request.onupgradeneeded=()=>request.result.createObjectStore(storeName,{keyPath:'id'});
   request.onsuccess=()=>resolve(request.result);
   request.onerror=()=>reject(request.error);
   request.onblocked=()=>reject(new Error('Close other practice windows to open saved minutes.'));
  });
  return opening;
 }
 async function transaction(mode,work){
  const db=await database();
  return new Promise((resolve,reject)=>{
   const tx=db.transaction(storeName,mode),store=tx.objectStore(storeName);
   let result,reason;
   tx.oncomplete=()=>resolve(result);
   tx.onabort=()=>reject(reason??tx.error??new Error('Saved minutes transaction stopped.'));
   const fail=message=>{reason=new Error(message);tx.abort();};
   work(store,value=>{result=value;},fail);
  });
 }
 return {
  put(record,{replay=false}={}){
   if(!validId(record?.id)||!sameScope(record.scope,record.scope)||record.format!==1)throw new TypeError('Use a valid practice meeting version.');
   if(record.parentId!==null&&!validId(record.parentId))throw new TypeError('Check the parent minutes.');
   return transaction('readwrite',(store,result,fail)=>{
    const query=store.get(record.id);
    query.onsuccess=()=>{
     const existing=query.result;
     if(existing?.removed){
      if(replay){result('Removed version skipped');return;}
      fail(removedMessage);return;
     }
     if(existing){
      if(replay&&JSON.stringify(existing.record)===JSON.stringify(record)){result('Already saved');return;}
      fail('This saved version already exists.');return;
     }
     const write=()=>{store.add({id:record.id,scope:record.scope,record});result('Stored');};
     if(!record.parentId){write();return;}
     const parent=store.get(record.parentId);
     parent.onsuccess=()=>{
      if(!parent.result||parent.result.removed||!sameScope(parent.result.scope,record.scope)){
       if(replay){result('Unusable parent skipped');return;}
       fail(removedMessage);return;
      }
      if(record.revision!==parent.result.record.revision+1){fail('The next version does not match its parent.');return;}
      write();
     };
    };
   });
  },
  remove(id,scope){
   if(!validId(id))throw new TypeError('Select a saved practice version.');
   return transaction('readwrite',(store,result,fail)=>{
    const query=store.get(id);
    query.onsuccess=()=>{
     if(!query.result||!sameScope(query.result.scope,scope)){fail('That version is not available in this PO scope.');return;}
     if(!query.result.removed)store.put({id,scope:query.result.scope,removed:true});
     result('Removed');
    };
   });
  },
  list(scope){
   return transaction('readonly',(store,result)=>{
    const query=store.getAll();
    query.onsuccess=()=>result(query.result.filter(row=>!row.removed&&sameScope(row.scope,scope)).map(row=>row.record)
     .sort((a,b)=>b.at.localeCompare(a.at)||b.revision-a.revision));
   });
  },
  exists(id,scope){
   return transaction('readonly',(store,result)=>{
    const query=store.get(id);
    query.onsuccess=()=>result(Boolean(query.result&&!query.result.removed&&sameScope(query.result.scope,scope)));
   });
  }
 };
}
