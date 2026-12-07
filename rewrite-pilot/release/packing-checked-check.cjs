const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const base=process.env.VESA_BASE_URL;
const btn=(p,name)=>p.getByRole('button',{name,exact:true});
const fill=async(p,items)=>{for(const [n,v] of Object.entries(items))await p.getByLabel(n,{exact:true}).fill(v);};
async function order(p,site){
 await p.goto(base+'/order/manual.html');
 await fill(p,{'PO reference':'TRY-PACK','Revision':'R1','Factory site':site,Style:'Polo',Colour:'Navy',Size:'M','Buyer PO pieces':'40','Factory pieces':'40'});
 await btn(p,'Add size row').click();
 for(const [n,v] of Object.entries({Style:'Polo',Colour:'Maroon',Size:'L','Buyer PO pieces':'20','Factory pieces':'20'}))await p.getByLabel(n,{exact:true}).nth(1).fill(v);
 await btn(p,'Check quantities').click();await btn(p,'Open Packing check').click();
}
(async()=>{
 const br=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{for(const [width,height] of [[320,820],[390,870],[844,390],[1440,900]]){
  const cx=await br.newContext({viewport:{width,height}}),p=await cx.newPage();p.setDefaultTimeout(8000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base+'/packing/checked.html');
  assert.equal(await btn(p,'Check packing and loading').count(),0);
  await order(p,'Practice A');
  await p.getByText('Use an Excel packing list',{exact:true}).click();
  const [template]=await Promise.all([p.waitForEvent('download'),btn(p,'Download packing template').click()]);
  const downloaded=await template.path();
  const sheet=execFileSync('python',['-c',"import openpyxl,sys; w=openpyxl.load_workbook(open(sys.argv[1],'rb')); s=w.active; print(s['A1'].value,s['C1'].value,s['J2'].value)",downloaded],{encoding:'utf8'});
  assert.match(sheet,/Packing practice only TRY-PACK Gross kg/);
  const workbook=async mode=>Buffer.from(await p.evaluate(async mode=>{
   const {packingWorkbook}=await import('./workbook.mjs');
   const {manualHandoffKey}=await import('../order/manual-handoff.mjs');
   const {snapshot:b}=JSON.parse(localStorage.getItem(manualHandoffKey));
   const basis={...b,sourceCheckId:b.id,site:mode==='wrong'?'Another site':b.site};
   const rows=[['Navy-07','07','Polo','Navy','M',40,60,40,30,9],['Navy-07','','Polo','Maroon','L',10,mode==='conflict'?61:'','','',''],['Maroon-07','07','Polo','Maroon','L',10,60,40,30,10]];
   return Array.from(packingWorkbook(basis,rows));
  },mode));
  const upload=async mode=>p.getByLabel('Choose packing Excel file').setInputFiles({name:'packing-'+mode+'.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:await workbook(mode)});
  await upload('wrong');await p.getByText(/belongs to a different checked PO/).waitFor();
  await upload('conflict');await p.getByText(/Conflicting labels or measurements/).waitFor();
  for(const [mode,error] of [['formula',/Use values, not formulas/],['hidden',/Use one visible packing sheet/],['hidden-row',/Unhide packing rows/],['merged',/not merged cells/],['resaved',/2 physical cartons · 3 packing lines ready/]]){
   const buf=execFileSync('python',['-c',[
    'import openpyxl,sys,io',
    'w=openpyxl.load_workbook(io.BytesIO(sys.stdin.buffer.read())); s=w.active; kind=sys.argv[1]',
    "if kind=='formula': s['F3']='=20+20'",
    "if kind=='hidden': w.create_sheet('Hidden').sheet_state='hidden'",
    "if kind=='hidden-row': s.row_dimensions[4].hidden=True",
    "if kind=='merged': s.merge_cells('G4:I4')",
    'out=io.BytesIO(); w.save(out); sys.stdout.buffer.write(out.getvalue())'
   ].join('\n'),mode],{input:await workbook('correct')});
   await p.getByLabel('Choose packing Excel file').setInputFiles({name:mode+'.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:buf});
   await p.getByText(error).waitFor();
  }
  assert.equal(await p.getByLabel('Physical carton ID').count(),1);
  await btn(p,'Use previewed carton rows').click();
  assert.equal(await p.getByLabel('Physical carton ID').count(),2);
  assert.equal(await p.getByLabel('Packed pieces').count(),3);
  await p.reload();

  const box1=p.getByRole('group',{name:'Carton 1',exact:true});
  await fill(box1,{'Physical carton ID':'Navy-07','Printed carton label':'07','Carton length (cm)':'60','Carton width (cm)':'40','Carton height (cm)':'30','Gross weight (kg)':'9','Packed pieces':'45'});
  await btn(box1,'Add mixed size or style').click();
  const mixed=box1.getByRole('group',{name:'Packed line 2',exact:true});
  await mixed.getByLabel('Checked order variant').selectOption('1');
  await fill(mixed,{'Packed pieces':'5'});
  await btn(p,'Add carton').click();
  const box2=p.getByRole('group',{name:'Carton 2',exact:true});
  await fill(box2,{'Physical carton ID':'Maroon-07','Printed carton label':'07','Carton width (cm)':'40','Carton height (cm)':'30','Packed pieces':'10'});
  await box2.getByLabel('Checked order variant').selectOption('1');
  await fill(p,{'Door width (cm)':'55','Door height (cm)':'40','Payload limit (kg)':'70','Volume limit (m³)':'1'});
  await btn(p,'Check packing and loading').click();
  assert.equal(await btn(p,'Open Shipment draft').count(),0);
  assert.equal(await btn(p,'Open Inspection practice').count(),0);
  await p.getByText('Polo / Navy / M: +5 pieces',{exact:true}).waitFor();
  await p.getByText('Polo / Maroon / L: -5 pieces',{exact:true}).waitFor();
  await p.getByText(/Total volume unknown/).waitFor();
  await p.getByText('Unknown · 9 kg known',{exact:true}).waitFor();
  assert.equal(await p.locator('#carton-count').textContent(),'2');
  await box1.getByLabel('Packed pieces').first().fill('40');
  await fill(mixed,{'Packed pieces':'10'});
  await fill(box2,{'Carton length (cm)':'60','Gross weight (kg)':'10'});
  await btn(p,'Check packing and loading').click();
  await p.getByText('Quantities match',{exact:true}).waitFor();
  await p.getByText('0.144 m³ · Within limit',{exact:true}).waitFor();
  await btn(p,'Save packing copy').click();
  await p.getByText('New packing copy saved in this browser.',{exact:true}).waitFor();
  await p.reload();
  await btn(p,'Open packing copy').click();
  await p.getByText('Saved packing copy reopened and checked against this PO.',{exact:true}).waitFor();
  await p.getByText('Quantities match',{exact:true}).waitFor();
  assert.equal(await mixed.getByLabel('Packed pieces',{exact:true}).inputValue(),'10');
  const pdf=execFileSync('pdftotext',['-layout','-','-'],{input:await p.pdf({format:'A4'}),encoding:'utf8'});
  assert.match(pdf,/Navy-07.*label 07.*50 pieces/);assert.match(pdf,/Maroon-07.*label 07.*10 pieces/);
  assert.match(pdf,/shipment are not confirmed/);
  assert.doesNotMatch(pdf,/Save packing copy|Saved packing copies/);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
  await btn(p,'Open Inspection practice').click();
  await p.getByRole('heading',{name:'Carton inspection practice'}).waitFor();
  await p.locator('#work').filter({hasText:'Record one physical carton'}).waitFor();
  const aqlURL=new URL(p.url());
  await p.getByText('Sampling plan not verified. Manual practice only.',{exact:true}).waitFor();
  await p.getByLabel('Physical carton',{exact:true}).selectOption('Navy-07');
  await fill(p,{'Polo / Navy / M · pieces checked (packed 40)':'8','Polo / Maroon / L · pieces checked (packed 10)':'2','Pieces with one or more defects':'2'});
  await p.getByText('Defects, measurements and packing',{exact:true}).click();
  await fill(p,{'Major defects':'1','Minor defects':'0','Measurement points checked':'20','Points outside tolerance':'3'});
  await btn(p,'Review carton observation').click();
  await p.getByText('Check that defective pieces and defect counts agree.',{exact:true}).waitFor();
  await fill(p,{'Major defects':'3','Minor defects':'1'});
  await p.getByLabel('Packing observation',{exact:true}).selectOption('Difference recorded');
  await btn(p,'Review carton observation').click();
  await p.getByText('Outside practice limit · 3/20 points',{exact:true}).waitFor();
  assert.equal(await btn(p,'Print / Save as PDF').count(),0);
  await btn(p,'Save opened carton').click();
  await p.getByText('Saved observation 1',{exact:true}).waitFor();
  if(process.env.VESA_SCREENSHOT_DIR&&[390,1440].includes(width))await p.screenshot({path:process.env.VESA_SCREENSHOT_DIR+'/inspection-linked-'+width+'.png',fullPage:true});
  const aqlPdf=execFileSync('pdftotext',['-layout','-','-'],{input:await p.pdf({format:'A4'}),encoding:'utf8'});
  assert.match(aqlPdf,/Navy-07.*printed 07/);assert.match(aqlPdf,/Outside practice limit/);
  assert.match(aqlPdf,/Not authorised/);assert.doesNotMatch(aqlPdf,/Save opened carton|Back to Packing/);
  await p.reload();
  await btn(p,'Open saved observation').click();
  assert.equal(await p.locator('#carton option[value="Navy-07"]').isDisabled(),true);
  assert.equal(await p.locator('#carton option[value="Maroon-07"]').isDisabled(),false);
  await p.getByRole('link',{name:'Back to Packing'}).click();
  await btn(p,'Open packing copy').click();
  await btn(p,'Open Shipment draft').click();
  await p.getByRole('heading',{name:'Shipment draft'}).waitFor();
  assert.equal(new URL(p.url()).searchParams.get('packing'),aqlURL.searchParams.get('packing'));
  await fill(p,{'Current invoice revision':'R2','Pieces reported dispatched':'20'});
  await p.getByText('Record acknowledgment and cutoffs',{exact:true}).click();
  await fill(p,{'Acknowledged invoice revision':'R1','Acknowledgment reference':'PRIVATE-EVIDENCE-1','Gate-in (UTC)':'2027-01-03T09:00','Gate-in cutoff (UTC)':'2027-01-03T09:00','VGM submitted (UTC)':'2027-01-03T08:00','VGM cutoff (UTC)':'2027-01-03T07:00'});
  await p.getByLabel('VGM acceptance recorded').check();
  await btn(p,'Review shipment draft').click();
  const metric=async name=>p.locator('dt').getByText(name,{exact:true}).locator('xpath=following-sibling::dd[1]').textContent();
  assert.equal(await metric('Not reported dispatched'),'40');
  assert.equal(await metric('Confirmed departed pieces'),'Not verified');
  assert.equal(await metric('Invoice R2'),'Current acknowledgment pending');
  assert.equal(await metric('Gate-in'),'Recorded on time');
  assert.equal(await metric('VGM'),'Late');
  await p.getByLabel('Acknowledged invoice revision').fill('R2');
  assert.equal(await btn(p,'Print / Save as PDF').count(),0);
  await btn(p,'Review shipment draft').click();
  assert.equal(await metric('Invoice R2'),'Current acknowledgment recorded');
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
  assert.ok(await p.evaluate(()=>{
   const edge=document.querySelector('#entry').getBoundingClientRect();
   return [...document.querySelectorAll('#entry input')].filter(el=>el.offsetWidth).every(el=>{
    const rect=el.getBoundingClientRect();return rect.left>=edge.left+10&&rect.right<=edge.right-10;
   });
  }),'Shipment controls stay inside their card');
  const shipPDF=execFileSync('pdftotext',['-layout','-','-'],{input:await p.pdf({format:'A4'}),encoding:'utf8'});
  assert.match(shipPDF,/Departure not verified/);assert.match(shipPDF,/Not authorised/);
  assert.doesNotMatch(shipPDF,/PRIVATE-EVIDENCE-1|Report as recorded|Back to Packing|Save draft copy/);
  await p.getByText('Hold cartons from this draft',{exact:true}).click();
  await p.getByLabel(/Hold carton Navy-07/).check();
  await btn(p,'Review shipment draft').click();
  await p.getByText('Reported dispatch includes pieces in cartons marked on hold.',{exact:true}).waitFor();
  await p.getByLabel('Pieces reported dispatched',{exact:true}).fill('10');
  await btn(p,'Review shipment draft').click();
  assert.equal(await metric('Pieces in held cartons'),'50');
  assert.equal(await metric('Invoice R2'),'Current acknowledgment pending');
  await p.getByText('Record shipment documents',{exact:true}).click();
  await fill(p,{'Inspection report reference':'PRIVATE-INSPECTION','Seal record reference':'PRIVATE-SEAL','Customs document reference':'PRIVATE-CUSTOMS','Carrier notice reference':'PRIVATE-CARRIER'});
  await btn(p,'Review shipment draft').click();
  await p.getByText('Record the document reference changes before reviewing.',{exact:true}).waitFor();
  await btn(p,'Record document references').click();
  await p.getByText('References recorded for this draft. Shipment is not verified.',{exact:true}).waitFor();
  await p.getByLabel('Acknowledgment reference',{exact:true}).fill('PRIVATE-ACK-HELD');
  await btn(p,'Review shipment draft').click();
  assert.equal(await metric('Invoice R2'),'Current acknowledgment recorded');
  assert.equal(await metric('Customs document'),'Reference recorded · not verified');
  assert.equal(await metric('Confirmed departed pieces'),'Not verified');
  if(process.env.VESA_SCREENSHOT_DIR&&[390,1440].includes(width))await p.screenshot({path:process.env.VESA_SCREENSHOT_DIR+'/shipment-evidence-'+width+'.png',fullPage:true});
  const docsPDF=execFileSync('pdftotext',['-layout','-','-'],{input:await p.pdf({format:'A4'}),encoding:'utf8'});
  assert.doesNotMatch(docsPDF,/PRIVATE-(INSPECTION|SEAL|CUSTOMS|CARRIER|ACK)/);
  await btn(p,'Save draft copy').click();
  await p.getByText('Draft 1 saved in this browser.',{exact:true}).waitFor();
  await p.reload();
  await btn(p,'Open saved draft').click();
  await p.getByText(/Draft 1 reopened/).waitFor();
  assert.equal(await metric('Pieces in held cartons'),'50');
  assert.equal(await metric('Seal record'),'Reference recorded · not verified');
  assert.equal(await metric('Invoice R2'),'Current acknowledgment recorded');
  await p.getByLabel('Current invoice revision',{exact:true}).fill('R3');
  await btn(p,'Review shipment draft').click();
  assert.equal(await metric('Invoice R3'),'Current acknowledgment pending');
  assert.match(await metric('Carrier notice'),/Out of date/);
  await btn(p,'Save draft copy').click();
  await p.getByText('Draft 2 saved in this browser.',{exact:true}).waitFor();
  await p.locator('#draft-version').selectOption('1');
  await btn(p,'Open saved draft').click();
  assert.equal(await metric('Invoice R2'),'Current acknowledgment recorded');

  const opened=p.waitForEvent('popup');
  await p.evaluate(()=>open('../packing/checked.html','_blank'));
  const q=await opened;await btn(q,'Open packing copy').click();
  await q.getByLabel('Physical carton ID',{exact:true}).first().fill('Navy-replacement-07');
  await btn(q,'Check packing and loading').click();
  await btn(q,'Open Shipment draft').click();
  await q.locator('#scope').filter({hasText:/60 packed pieces · 2 cartons/}).waitFor();
  assert.equal(await btn(q,'Open saved draft').count(),0);
  await p.getByText(/packing list is no longer current/).waitFor();
  assert.equal(await btn(p,'Print / Save as PDF').count(),0);
  await p.goto(aqlURL.href);
  await p.getByText(/packing list is no longer current/).waitFor();
  assert.equal(await btn(p,'Open saved observation').count(),0);
  await order(p,'Practice B');
  await q.getByText(/packing list is no longer current/).waitFor();
  assert.deepEqual(errors,[]);await cx.close();
  console.log(width+'x'+height+': Packing Excel, Inspection and Shipment save/reopen/PDF, stale snapshot guards');
 }}finally{await br.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
