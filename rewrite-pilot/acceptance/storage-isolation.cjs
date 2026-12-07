const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const origin='http://127.0.0.1:8778';
const names={ppm:'vesa-ppm360-synthetic-owner',tna:'vesa.tna360.records.synthetic-owner',emergency:'vesa.tna360.autosave.synthetic-owner',active:'vesa.ppm.synthetic-owner.active'};
const marker='LEGACY-OWNER-ONLY-SYNTHETIC';
const backup={storageVersion:'TNA360-STORAGE-0.5.0',records:[{id:'OLD-TNA-001',notes:marker}]};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const width of [390,1440]){
   const context=await browser.newContext({viewport:{width,height:900}});
   const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(origin+'/launcher/');
   await page.evaluate(async ({names,marker,backup})=>{
    localStorage.setItem(names.tna,JSON.stringify(backup));
    localStorage.setItem(names.emergency,JSON.stringify({plan:{id:'OLD-DRAFT',notes:marker}}));
    localStorage.setItem(names.active,'PPM-OLD-001');
    await new Promise((resolve,reject)=>{
     const q=indexedDB.open(names.ppm,1);
     q.onupgradeneeded=()=>q.result.createObjectStore('records',{keyPath:'id'});
     q.onerror=()=>reject(q.error);
     q.onsuccess=()=>{
      const db=q.result,tx=db.transaction('records','readwrite');
      tx.objectStore('records').put({id:'PPM-OLD-001',notes:marker,release:{decision:'GO'}});
      tx.oncomplete=()=>{db.close();resolve();};
      tx.onerror=()=>reject(tx.error);
     };
    });
   },{names,marker,backup});
   const legacy=[];
   await page.exposeBinding('noteOwnerStorageAccess',(_,operation,key)=>{legacy.push([operation,key]);});
   await page.addInitScript(names=>{
    const watch=new Set(Object.values(names));
    for(const op of ['getItem','setItem','removeItem','clear']){
     const original=Storage.prototype[op];
     Storage.prototype[op]=function(key,...args){
      if(op==='clear'||watch.has(key))window.noteOwnerStorageAccess(op,key??null);
      return original.apply(this,arguments);
     };
    }
    for(const op of ['open','deleteDatabase']){
     const original=IDBFactory.prototype[op];
     IDBFactory.prototype[op]=function(key,...args){
      if(watch.has(key))window.noteOwnerStorageAccess(op,key);
      return original.apply(this,arguments);
     };
    }
   },names);
   await page.reload();
   await page.getByRole('link',{name:/Purchase Order/}).click();
   for(const size of ['M','L'])await page.getByLabel('Factory quantity for size '+size).fill('30');
   for(const action of ['Check order','Save checked copy','Open T&A draft','Build draft plan','Save plan copy','Review PPM practice','Review readiness','Save minutes'])await page.getByRole('button',{name:action,exact:true}).click();
   await page.getByText('Saved version 1',{exact:true}).waitFor();
   await page.getByRole('button',{name:'Remove this practice version'}).click();
   await page.getByRole('button',{name:'Remove saved version'}).click();
   await page.getByText(/This saved version was removed/).waitFor();
   assert.doesNotMatch(await page.locator('body').innerText(),new RegExp(marker));
   assert.deepEqual(legacy,[]);
   assert.deepEqual(errors,[]);
   // A separately created tab without probes reads only the synthetic legacy seed back.
   const probe=await context.newPage();await probe.goto(origin+'/launcher/');
   const surviving=await probe.evaluate(async names=>{
    const row=await new Promise((resolve,reject)=>{
     const open=indexedDB.open(names.ppm,1);
     open.onerror=()=>reject(open.error);
     open.onsuccess=()=>{
      const db=open.result;const get=db.transaction('records').objectStore('records').get('PPM-OLD-001');
      get.onsuccess=()=>{db.close();resolve(get.result);};
      get.onerror=()=>reject(get.error);
     };
    });
    return {row,tna:localStorage.getItem(names.tna),autosave:localStorage.getItem(names.emergency),active:localStorage.getItem(names.active)};
   },names);
   assert.deepEqual(surviving,{row:{id:'PPM-OLD-001',notes:marker,release:{decision:'GO'}},tna:JSON.stringify(backup),autosave:JSON.stringify({plan:{id:'OLD-DRAFT',notes:marker}}),active:'PPM-OLD-001'});
   console.log(width+'px: practice save, handoff and remove did not access or alter synthetic owner storage');
   await context.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
