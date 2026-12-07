const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  const context=await browser.newContext({viewport:{width:390,height:900}});
  const main=await context.newPage(), stale=await context.newPage(),origin='http://127.0.0.1:8778';
  await stale.addInitScript(()=>{window.BroadcastChannel=undefined;});
  await main.goto(origin+'/order/');
  for(const size of ['M','L'])await main.getByLabel('Factory quantity for size '+size).fill('30');
  await main.getByRole('button',{name:'Check order'}).click();
  await main.getByRole('button',{name:'Save checked copy'}).click();
  await main.getByRole('button',{name:'Open T&A draft'}).click();
  await main.getByRole('button',{name:'Build draft plan'}).click();
  await main.getByRole('button',{name:'Review PPM practice'}).click();
  await main.getByRole('button',{name:'Review readiness'}).click();
  await main.getByRole('button',{name:'Save minutes'}).click();
  await main.getByText('Saved version 1',{exact:true}).waitFor();
  const fixture=await main.evaluate(async()=>{
   const {minutesRepository}=await import('/ppm/minutes-store.mjs');
   const a=sessionStorage.getItem('vesa.rewrite.practice.tna-reference.v1'),b=sessionStorage.getItem('vesa.rewrite.practice.ppm-reference.v1');
   const store=minutesRepository(indexedDB), scope=JSON.parse(b), [original]=await store.list(scope);
   await store.put({...original,id:'control-b',at:'2026-10-01T01:00:00Z'});
   // Read-only legacy replay input for the already saved practice version.
   localStorage.setItem('vesa.rewrite.practice.ppm.minutes.v1.'+original.id,JSON.stringify(original));
   return {a,b,original};
  });
  await main.reload();
  await stale.goto(origin+'/ppm/');
  await stale.evaluate(f=>{
   sessionStorage.setItem('vesa.rewrite.practice.tna-reference.v1',f.a);
   sessionStorage.setItem('vesa.rewrite.practice.ppm-reference.v1',f.b);
  },fixture);
  await stale.reload();
  await stale.getByRole('button',{name:/Open minutes 1/}).click();
  await stale.getByRole('button',{name:'Start amendment'}).click();
  await stale.getByRole('button',{name:'Review readiness'}).click();
  await main.getByRole('button',{name:/Open minutes 1/}).click();
  await main.getByRole('button',{name:'Remove this practice version'}).click();
  await main.getByRole('button',{name:'Remove saved version'}).click();
  await main.getByText('This saved version was removed. Start a new draft to keep working.',{exact:true}).waitFor();
  await stale.getByRole('button',{name:'Save minutes'}).click();
  await stale.getByText('This saved version was removed. Start a new draft to keep working.',{exact:true}).waitFor();
  await main.reload();
  await main.getByRole('button',{name:/Open minutes 1/}).waitFor();
  assert.equal(await main.getByRole('button',{name:/Open minutes/}).count(),1);
  const before=await main.evaluate(async f=>{
   const {minutesRepository}=await import('/ppm/minutes-store.mjs');
   const store=minutesRepository(indexedDB);
   return {records:(await store.list(JSON.parse(f.b))).map(x=>x.id),originalStillInLegacy:!!localStorage.getItem('vesa.rewrite.practice.ppm.minutes.v1.'+f.original.id)};
  },fixture);
  assert.deepEqual(before,{records:['control-b'],originalStillInLegacy:true});
  await stale.getByRole('button',{name:'Start as new draft'}).click();
  assert.equal(await stale.getByLabel('Recorded meeting decision').inputValue(),'Not recorded');
  await stale.getByRole('button',{name:'Review readiness'}).click();
  await stale.getByRole('button',{name:'Save minutes'}).click();
  await stale.getByText('Saved version 1',{exact:true}).waitFor();
  const after=await stale.evaluate(async f=>{
   const {minutesRepository}=await import('/ppm/minutes-store.mjs');
   const store=minutesRepository(indexedDB);
   return (await store.list(JSON.parse(f.b))).map(x=>({id:x.id,parent:x.parentId,recorded:x.recorded}));
  },fixture);
  assert.equal(after.length,2);assert.ok(!after.some(x=>x.id===fixture.original.id));
  assert.ok(after.some(x=>x.id!=='control-b'&&x.parent===null&&x.recorded==='Not recorded'));
  console.log('390px: IndexedDB two tabs, stale save blocked without broadcast, replay cannot restore deletion, control remains, fresh draft works.');
  await context.close();
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
