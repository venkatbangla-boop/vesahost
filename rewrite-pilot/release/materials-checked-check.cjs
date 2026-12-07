const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const base=process.env.VESA_BASE_URL,btn=(p,n)=>p.getByRole('button',{name:n,exact:true});
const fill=async(p,values)=>{for(const [label,value] of Object.entries(values))await p.getByLabel(label,{exact:true}).fill(value);};
const metric=(p,name)=>p.locator('dt').getByText(name,{exact:true}).locator('xpath=following-sibling::dd[1]').textContent();
async function openPO(p,site,rev,order='TRY-MATERIAL'){
 await p.goto(base+'/order/manual.html');
 await fill(p,{'PO reference':order,'Revision':rev,'Factory site':site,Style:'Polo',Colour:'Navy',Size:'M','Buyer PO pieces':'1000','Factory pieces':'999'});
 await btn(p,'Check quantities').click();assert.equal(await btn(p,'Open Materials check').count(),0);
 await fill(p,{'Factory pieces':'1000'});await btn(p,'Check quantities').click();await btn(p,'Open Materials check').click();
 await p.getByRole('heading',{name:'Fabric & trims practice'}).waitFor();
}
const doc=p=>p.pdf({format:'A4'}).then(b=>execFileSync('pdftotext',['-layout','-','-'],{input:b,encoding:'utf8'}));
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});try{
 for(const [width,height] of [[320,820],[390,870],[844,390],[1440,900]]){
  const cx=await browser.newContext({viewport:{width,height}}),p=await cx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base+'/materials/checked.html');assert.equal(await btn(p,'Check materials').count(),0);
  await openPO(p,'Practice North','R2');
  await fill(p,{'Material name':'Polo fabric','Current BOM revision':'V2','Review date':'2026-12-08','Required quantity':'300','Usage reference':'PRIVATE-USAGE-2'});
  await p.getByLabel('Style, colour and size').selectOption('0');
  await p.getByLabel('Usage basis').selectOption('Usage conflict');
  const lots=p.getByRole('group',{name:'Material lot 1',exact:true});
  await fill(lots,{'Physical lot ID':'DYE-01','Lot BOM revision':'V1','Booked quantity':'300','Received quantity':'300','Allocated quantity':'300'});
  await lots.getByText('QA and issue evidence',{exact:true}).click();
  await lots.getByLabel('Lab / shade status').selectOption('Released in practice');
  await fill(lots,{'QA-released quantity':'300','Issued quantity':'150','QA reference':'PRIVATE-QA-2','QA expiry date':'2026-12-31'});
  await btn(p,'Check materials').click();await p.getByText('Review needed',{exact:true}).waitFor();
  assert.equal(await metric(p,'Allocated on record'),'300 kg');
  assert.equal(await metric(p,'Unallocated requirement'),'0 kg');
  assert.equal(await metric(p,'Current QA-backed allocation'),'0 kg');
  assert.match(await p.locator('#lot-results').textContent(),/Earlier BOM revision/);
  await btn(p,'Save material check').click();await p.getByText('Material check 1 saved. No material released.',{exact:true}).waitFor();
  await p.reload();await btn(p,'Open material check').click();await p.getByText('Saved material check 1',{exact:true}).waitFor();
  const preview=async (page,name)=>{
   const href=await page.getByRole('link',{name,exact:true}).evaluate(a=>a.href),event=page.waitForEvent('popup');
   await page.evaluate(url=>open(url,'_blank'),href);return event;
  };
  const tna=await preview(p,'View materials in T&A'),ppm=await preview(p,'View materials in PPM');
  for(const page of [tna,ppm]){
   await page.locator('#material-status').getByText('Review needed',{exact:true}).waitFor();
   assert.match(await page.locator('#material-summary').textContent(),/0 kg in QA-backed coverage/);
  }
  assert.equal(await btn(ppm,'Review readiness').count(),0);
  if(process.env.VESA_SCREENSHOT_DIR&&[390,1440].includes(width))await ppm.locator('#material-context').screenshot({path:process.env.VESA_SCREENSHOT_DIR+'/materials-context-'+width+'.png'});
  assert.equal(await tna.getByLabel('Sewing output (pieces per workday)').inputValue(),'30');
  const first=await doc(p);assert.match(first,/Earlier BOM revision/);assert.match(first,/Review needed/);assert.doesNotMatch(first,/PRIVATE-|Save material check|Back to Purchase Order/);
  await fill(lots,{'Lot BOM revision':'V2'});
  await p.getByLabel('Usage basis').selectOption('Reviewed consumption');
  await lots.getByText('QA and issue evidence',{exact:true}).click();
  await fill(lots,{'QA expiry date':'2026-12-07'});await btn(p,'Check materials').click();await p.getByText(/QA evidence expired/).waitFor();
  await fill(lots,{'QA expiry date':'2026-12-31'});
  await lots.getByLabel('Another PO claims this lot').check();
  await btn(p,'Check materials').click();await p.getByText(/Allocation claimed by another PO/).waitFor();
  await lots.getByLabel('Another PO claims this lot').uncheck();
  await lots.getByLabel('Lot unit').selectOption('m');await btn(p,'Check materials').click();await p.getByText(/uses a different unit/).waitFor();
  await lots.getByLabel('Lot unit').selectOption('kg');
  await btn(p,'Check materials').click();await p.getByText('Practice coverage recorded',{exact:true}).waitFor();
  assert.equal(await metric(p,'Current QA-backed allocation'),'300 kg');assert.equal(await metric(p,'Remaining to issue on record'),'150 kg');
  assert.equal(await metric(p,'Release'),'Not authorised');
  if(process.env.VESA_SCREENSHOT_DIR&&[390,1440].includes(width))await p.screenshot({path:process.env.VESA_SCREENSHOT_DIR+'/materials-linked-'+width+'.png',fullPage:true});
  await btn(p,'Save material check').click();await p.getByText('Material check 2 saved. No material released.',{exact:true}).waitFor();
  for(const page of [tna,ppm])await page.getByText(/material check was replaced/).waitFor();
  const second=await doc(p);assert.match(second,/Practice coverage recorded/);assert.match(second,/Not authorised/);assert.doesNotMatch(second,/PRIVATE-/);
  await p.getByLabel('Saved material checks').selectOption('1');await btn(p,'Open material check').click();await p.getByText('Review needed',{exact:true}).waitFor();
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
  const other=await cx.newPage();await openPO(other,'Practice North','R1','TRY-MATERIAL-OTHER');
  await p.getByText(/belongs to an earlier PO/).waitFor();assert.equal(await btn(p,'Print / Save as PDF').count(),0);
  await fill(other,{'Material name':'Polo fabric','Current BOM revision':'V2','Review date':'2026-12-08','Required quantity':'300','Usage reference':'PRIVATE-OTHER-USAGE'});
  await other.getByLabel('Style, colour and size').selectOption('0');
  await other.getByLabel('Usage basis').selectOption('Reviewed consumption');
  const stock=other.getByRole('group',{name:'Material lot 1',exact:true});
  await fill(stock,{'Physical lot ID':'dye-01','Lot BOM revision':'V2','Booked quantity':'300','Received quantity':'300','Allocated quantity':'300'});
  await stock.getByText('QA and issue evidence',{exact:true}).click();await stock.getByLabel('Lab / shade status').selectOption('Released in practice');
  await fill(stock,{'QA-released quantity':'300','QA reference':'PRIVATE-OTHER-QA','QA expiry date':'2026-12-31'});
  assert.equal(await stock.getByLabel('Another PO claims this lot').isChecked(),false);
  await btn(other,'Check materials').click();await other.getByText(/Same lot claimed in another saved practice check/).waitFor();
  await btn(other,'Save material check').click();await other.getByText('Material check 1 saved. No material released.',{exact:true}).waitFor();
  const shared=await preview(other,'View materials in PPM');
  await shared.getByText(/The same lot is claimed in another saved practice check/).waitFor();
  assert.equal(await btn(shared,'Review readiness').count(),0);
  const clashPdf=await doc(other);assert.match(clashPdf,/Same lot claimed/);assert.doesNotMatch(clashPdf,/TRY-MATERIAL ·|PRIVATE-OTHER/);
  assert.deepEqual(errors,[]);await cx.close();
  console.log(width+'x'+height+': shared lot detection and redacted T&A/PPM context, unchanged authority');
 }
}finally{await browser.close()}})().catch(error=>{console.error(error);process.exitCode=1;});
