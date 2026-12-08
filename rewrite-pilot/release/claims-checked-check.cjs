const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const base=process.env.VESA_BASE_URL,btn=(p,n)=>p.getByRole('button',{name:n,exact:true});
const field=(p,n)=>p.getByLabel(n,{exact:true});
const fill=async(p,values)=>{for(const [name,value] of Object.entries(values))await field(p,name).fill(value);};
async function order(p,rev){
 await p.goto(base+'/order/manual.html');
 await fill(p,{'PO reference':'TRY-CLAIM','Revision':rev,'Factory site':'North Practice',Style:'Polo',Colour:'Navy',Size:'M','Buyer PO pieces':'60','Factory pieces':'59'});
 await btn(p,'Check quantities').click();assert.equal(await btn(p,'Open Claims & Disputes').count(),0);
 await fill(p,{'Factory pieces':'60'});await btn(p,'Check quantities').click();await btn(p,'Open Claims & Disputes').click();
}
const pdf=p=>p.pdf({format:'A4'}).then(b=>execFileSync('pdftotext',['-layout','-','-'],{input:b,encoding:'utf8'}));
const metric=(p,label)=>p.locator('#values').getByText(label,{exact:true}).locator('xpath=following-sibling::dd[1]').textContent();
async function event(p,n,kind,day,amount){
 await btn(p,'Add evidence row').click();const k='Evidence '+n+': ';
 await field(p,k+'Type').selectOption(kind);await fill(p,{[k+'Agreement revision']:'A1',[k+'Amount']:amount,[k+'Effective date']:'2026-10-'+day,[k+'Known date']:'2026-10-'+day,[k+'Private evidence reference']:'PRIVATE-R'+n});
}
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});try{
 for(const [width,height] of [[320,820],[390,870],[844,390],[1440,900]]){
  const cx=await browser.newContext({viewport:{width,height},acceptDownloads:true});const p=await cx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base+'/claims/checked.html');assert.equal(await btn(p,'Review claim').count(),0);
  await order(p,'R2');
  await fill(p,{'Review revision':'CL1','As of':'2026-10-18','Claim reference':'PRIVATE-CLAIM','Lot reference':'L1','Inspection revision':'INS1',
   'Private allegation summary':'PRIVATE-ALLEGATION','Alleged exposure (optional)':'120','Allegation reported date':'2026-10-10','Allegation known date':'2026-10-10'});
  await p.getByText('Responses, agreements and receipts',{exact:true}).click();
  await event(p,1,'Agreement recorded',16,'80');await event(p,2,'Receipt on evidence',19,'30');
  await btn(p,'Review claim').press('Enter');assert.equal(await metric(p,'Outstanding'),'USD 80.00');
  await btn(p,'Save review copy').click();await p.getByText('Saved review 1',{exact:true}).waitFor();
  await fill(p,{'Review revision':'CL2','As of':'2026-10-19'});await btn(p,'Review claim').click();assert.equal(await metric(p,'Outstanding'),'USD 50.00');
  await event(p,3,'Agreement withdrawn',20,'');await fill(p,{'As of':'2026-10-20'});
  await btn(p,'Review claim').click();await p.locator('#values').getByText('Agreement withdrawn',{exact:true}).waitFor();
  assert.equal(await metric(p,'Outstanding'),'Not established');
  await p.reload();await btn(p,'Open review').click();await p.getByText('Saved review 1',{exact:true}).waitFor();
  assert.equal(await metric(p,'Outstanding'),'USD 80.00');
  await btn(p,'Preview shareable summary').click();await p.getByRole('heading',{name:'Claim review summary',exact:true}).waitFor();
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
  if([390,1440].includes(width)&&process.env.VESA_SCREENSHOT_DIR)await p.screenshot({path:process.env.VESA_SCREENSHOT_DIR+'/claims-linked-'+width+'.png',fullPage:true});
  const output=await pdf(p);assert.match(output,/TRY-CLAIM/);assert.match(output,/No admission, credit issued or funds transferred/);
  assert.doesNotMatch(output,/PRIVATE-|80\.00|120\.00|INS1|Download Excel/);
  const [file]=await Promise.all([p.waitForEvent('download'),btn(p,'Download Excel').click()]);
  execFileSync('python',['-c',[
   'import sys,zipfile,openpyxl',
   'f=open(sys.argv[1],"rb"); z=zipfile.ZipFile(f); assert len(z.namelist())==5',
   'assert not any(any(s in z.read(n) for s in (b"PRIVATE-",b"80.00",b"120.00",b"INS1")) for n in z.namelist())',
   'f.seek(0); w=openpyxl.load_workbook(f); assert w.sheetnames==["Practice Claims Summary"]',
   's=w.active; assert s["B4"].value=="2026-10-18" and s["B8"].value=="No admission, credit issued or funds transferred"',
   'assert all(c.data_type!="f" for row in s.iter_rows() for c in row)'
  ].join('\n'),await file.path()]);
  const next=await cx.newPage();await order(next,'R3');
  await p.getByText(/earlier checked PO/).waitFor();assert.equal(await btn(p,'Download Excel').count(),0);
  assert.deepEqual(errors,[]);await cx.close();console.log(width+'x'+height+': 80 to 50, withdrawal, historical reopen, safe PDF/XLSX, stale PO blocked');
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
