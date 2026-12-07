const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {execFileSync}=require('node:child_process');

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
   await get(p,'Add size row').click();
   for(const [label,value] of [['Style','Polo'],['Colour','White'],['Size','M'],['Buyer PO pieces','10'],['Factory pieces','10']])await p.getByLabel(label,{exact:true}).nth(1).fill(value);
   await get(p,'Check quantities').click();await get(p,handoff).click();
   await p.getByText('TRY-PO-02 · R1 · Practice Site B · 110 pieces',{exact:true}).waitFor();
   await get(p,'Build draft plan').click();
   await get(p,'Review PPM practice').click();
   await p.locator('#basis').getByText('TRY-PO-02 · R1 · Practice Site B · 110 pieces',{exact:true}).waitFor();
   await p.getByLabel('Lot under review').fill('Practice Lot 01');
   await get(p,'Review readiness').click();
   await p.getByRole('heading',{name:'Practice meeting minutes'}).waitFor();
   assert.equal(await p.locator('#readiness').textContent(),'HOLD');
   await p.getByText('Review lots separately',{exact:true}).click();
   const panel=p.locator('#lot-panel');
   await panel.getByLabel('Lot reference').fill('WHITE-01');
   await panel.getByLabel('Pieces',{exact:true}).fill('80');
   await panel.getByLabel('Recorded decision').selectOption('GO');
   for(const name of ['Approved sample','Fabric and trims','Measurements','Safety checks'])await panel.getByLabel(name,{exact:true}).selectOption('Passed in practice');
   await get(p,'Add size to lot').click();
   const size2=panel.getByRole('group',{name:'Size row 2',exact:true});
   await size2.getByLabel('Pieces',{exact:true}).fill('10');
   await size2.getByLabel('Style / colour / size',{exact:true}).selectOption('0');
   await get(p,'Check lots').click();
   await panel.getByText(/Combine duplicate size rows/).waitFor();
   await size2.getByLabel('Style / colour / size',{exact:true}).selectOption('1');
   await size2.getByRole('button',{name:'Remove size'}).click();
   assert.equal(await panel.getByRole('group',{name:'Size row 2',exact:true}).count(),0);
   await get(p,'Add size to lot').click();
   await size2.getByLabel('Pieces',{exact:true}).fill('10');
   await get(p,'Add lot').click();
   const second=panel.getByRole('group',{name:'Lot 2',exact:true});
   await second.getByLabel('Lot reference').fill('WHITE-02');
   await second.getByLabel('Pieces',{exact:true}).fill('20');
   await get(p,'Check lots').click();
   await panel.getByText(/WHITE-01.*Ready in practice.*Not authorised/).waitFor();
   await panel.getByText(/WHITE-02.*HOLD.*Not authorised/).waitFor();
   await panel.getByText('Production authorised: 0 pieces.').waitFor();
   const result=panel.getByRole('heading',{name:'Lot results'}).locator('..');
   if(process.env.VESA_VISUAL_DIR)await result.screenshot({path:path.join(process.env.VESA_VISUAL_DIR,'ppm-lots-'+width+'.png')});
   await p.evaluate(()=>window.print=()=>window.__lotPrint=true);
   await get(p,'Print lot review').click();
   assert.equal(await p.evaluate(()=>window.__lotPrint),true);
   const dir=fs.mkdtempSync(path.join(os.tmpdir(),'vesa-lot-pdf-'));
   try{
    const file=path.join(dir,'lot-readiness.pdf');
    await p.pdf({path:file,format:'A4'});
    const report=execFileSync('pdftotext',['-layout',file,'-'],{encoding:'utf8'});
    assert.match(report,/Practice lot readiness report/);
    assert.match(report,/WHITE-01.*90.*Ready in practice.*Not authorised/);
    assert.match(report,/Polo \/ White \/ L: 80.*Polo \/ White \/ M: 10/);
    assert.match(report,/WHITE-02.*20.*HOLD.*Not authorised/);
    assert.match(report,/Production authorised: 0 pieces/);
    assert.doesNotMatch(report,/Meeting signer reference|Practice meeting minutes|Add lot/);
    await p.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
    assert.equal(await p.locator('#lot-print-report').textContent(),'');
   }finally{fs.rmSync(dir,{recursive:true,force:true});}
   await get(p,'Save lot review').click();
   await panel.getByText('New practice copy saved in this browser.').waitFor();
   await p.reload();
   await p.getByText('Review lots separately',{exact:true}).click();
   await get(p,'Open saved lot review').click();
   await panel.getByText('Saved copy opened. Readiness recalculated now.').waitFor();
   assert.equal(await size2.getByLabel('Pieces',{exact:true}).inputValue(),'10');
   await panel.getByText(/WHITE-01.*Ready in practice.*Not authorised/).waitFor();
   await panel.getByText(/WHITE-02.*HOLD.*Not authorised/).waitFor();
   await second.getByLabel('Pieces',{exact:true}).fill('21');
   await get(p,'Check lots').click();
   await panel.getByText(/exceed the checked PO/).waitFor();
   await second.getByRole('button',{name:'Remove lot'}).click();
   await get(p,'Check lots').click();
   await panel.getByText('Unallocated pieces: 20').waitFor();
   await enter(q,'Practice Site C','100');await get(q,handoff).click();
   await q.getByText('TRY-PO-02 · R1 · Practice Site C · 100 pieces',{exact:true}).waitFor();
   await p.getByText(/This meeting uses an earlier checked PO/).waitFor();
   assert.equal(await get(p,'Print minutes').count(),0);
   assert.equal(await get(p,'Check lots').count(),0);
   await p.getByRole('link',{name:'Back to T&A',exact:true}).click();
   await p.getByText(/Out of date. Return to the purchase order/).waitFor();
   assert.equal(await get(p,'Build draft plan').count(),0);
   assert.deepEqual(errors,[]);await cx.close();
   console.log(width+'x'+height+': mismatch blocked, checked PO → T&A → PPM, same-revision site replacement invalidates old tabs');
  }
 }finally{await br.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
