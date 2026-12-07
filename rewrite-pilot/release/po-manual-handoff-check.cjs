const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.VESA_BASE_URL;
const handoff='Open T&A draft';
const get=(p,name)=>p.getByRole('button',{name,exact:true});
async function enter(p,site,entered){
 await p.goto(base+'/order/manual.html');
 for(const [name,value] of [['PO reference','TRY-PO-02'],['Revision','R1'],['Factory site',site],['Style','Polo'],['Colour','White'],['Size','L'],['Buyer PO pieces','100'],['Factory pieces',entered]])await p.getByLabel(name,{exact:true}).fill(value);
 await get(p,'Check quantities').click();
}
(async()=>{
 const br=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,820],[390,870],[844,390],[1440,900]]){
   const cx=await br.newContext({viewport:{width,height}}), p=await cx.newPage(), q=await cx.newPage(), errors=[];
   p.on('pageerror',e=>errors.push(e.message));q.on('pageerror',e=>errors.push(e.message));
   await enter(p,'Practice Site B','99');await p.getByText('Review differences',{exact:true}).waitFor();
   assert.equal(await get(p,handoff).count(),0);
   await p.getByLabel('Factory pieces',{exact:true}).fill('100');
   await get(p,'Check quantities').click();await get(p,handoff).click();
   await p.getByText('TRY-PO-02 · R1 · Practice Site B · 100 pieces',{exact:true}).waitFor();
   await get(p,'Build draft plan').click();
   await get(p,'Review PPM practice').click();
   await p.locator('#basis').getByText('TRY-PO-02 · R1 · Practice Site B · 100 pieces',{exact:true}).waitFor();
   await p.getByLabel('Lot under review').fill('Practice Lot 01');
   await get(p,'Review readiness').click();
   await p.getByRole('heading',{name:'Practice meeting minutes'}).waitFor();
   assert.equal(await p.locator('#readiness').textContent(),'HOLD');
   await enter(q,'Practice Site C','100');await get(q,handoff).click();
   await q.getByText('TRY-PO-02 · R1 · Practice Site C · 100 pieces',{exact:true}).waitFor();
   await p.getByText(/This meeting uses an earlier checked PO/).waitFor();
   assert.equal(await get(p,'Print minutes').count(),0);
   await p.getByRole('link',{name:'Back to T&A',exact:true}).click();
   await p.getByText(/Out of date. Return to the purchase order/).waitFor();
   assert.equal(await get(p,'Build draft plan').count(),0);
   assert.deepEqual(errors,[]);await cx.close();
   console.log(width+'x'+height+': mismatch blocked, checked PO → T&A → PPM, same-revision site replacement invalidates old tabs');
  }
 }finally{await br.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
