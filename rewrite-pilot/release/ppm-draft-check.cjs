const assert=require('node:assert/strict');
const {readFile}=require('node:fs/promises');
const {chromium}=require('playwright');
const base=(process.env.VESA_BASE_URL||'http://127.0.0.1:8778').replace(/\/$/,'');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,820],[390,870],[844,390],[1440,900]]){
   const p=await browser.newPage({viewport:{width,height}});
   await p.goto(base+'/launcher/');
   await p.getByRole('link',{name:'Open Purchase Order'}).click();
   for(const size of ['M','L'])await p.getByLabel('Factory quantity for size '+size).fill('30');
   for(const name of ['Check order','Save checked copy','Open T&A draft','Build draft plan','Review PPM practice'])await p.getByRole('button',{name,exact:true}).click();
   await p.getByLabel('Lot under review').fill('Navy 08');
   await p.getByLabel('Meeting signer reference (optional)').fill('NO-CARRY-SIGNER');
   await p.getByRole('button',{name:'Review readiness'}).click();
   assert.equal(await p.locator('#readiness').textContent(),'HOLD');
   const [download]=await Promise.all([p.waitForEvent('download'),p.getByRole('button',{name:'Download practice draft'}).click()]);
   const bytes=await readFile(await download.path());
   assert.doesNotMatch(bytes.toString(),/NO-CARRY-SIGNER|Passed in practice|authorised/);
   await p.reload();
   await p.getByText('Open a saved practice draft',{exact:true}).click();
   await p.getByLabel('Lot under review').fill('White draft');
   const picker=p.getByLabel('Choose practice meeting draft');
   const load=buffer=>picker.setInputFiles({name:'practice-meeting.vesappm-draft',mimeType:'application/octet-stream',buffer});
   const bad=JSON.parse(bytes);bad.scope.revision='R1';
   await load(Buffer.from(JSON.stringify(bad)));
   await p.getByText('This draft is not for the current checked PO copy.',{exact:true}).waitFor();
   await load(bytes);await p.getByText(/Earlier recorded decision: GO. Nothing applied/).waitFor();
   assert.equal(await p.getByLabel('Lot under review').inputValue(),'White draft');
   await p.getByRole('button',{name:'Use draft fields'}).click();
   assert.equal(await p.getByLabel('Lot under review').inputValue(),'Navy 08');
   assert.equal(await p.getByLabel('Fabric and trims').inputValue(),'Pending');
   assert.equal(await p.getByLabel('Meeting signer reference (optional)').inputValue(),'');
   await p.getByRole('button',{name:'Undo imported fields'}).click();
   assert.equal(await p.getByLabel('Lot under review').inputValue(),'White draft');
   await load(bytes);await p.getByRole('button',{name:'Use draft fields'}).click();
   await p.getByRole('button',{name:'Review readiness'}).click();
   assert.equal(await p.locator('#decision').textContent(),'Not recorded');
   assert.equal(await p.locator('#readiness').textContent(),'HOLD');
   assert.equal(await p.locator('#release').textContent(),'Not authorised');
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
   await p.close();
   console.log(width+'x'+height+': clean PPM draft download/preview/apply/Undo, wrong scope refused, no signer or release carried');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
