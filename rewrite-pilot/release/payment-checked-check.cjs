const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const base=process.env.VESA_BASE_URL,btn=(p,n)=>p.getByRole('button',{name:n,exact:true});
const field=(p,n)=>p.getByLabel(n,{exact:true});
const fill=async(p,values)=>{for(const [name,value] of Object.entries(values))await field(p,name).fill(value);};
async function order(p,rev){
 await p.goto(base+'/order/manual.html');
 await fill(p,{'PO reference':'TRY-PAYMENT','Revision':rev,'Factory site':'North Practice',Style:'Polo',Colour:'Navy',Size:'M','Buyer PO pieces':'60','Factory pieces':'59'});
 await btn(p,'Check quantities').click();assert.equal(await btn(p,'Open LC & Payment').count(),0);
 await fill(p,{'Factory pieces':'60'});await btn(p,'Check quantities').click();await btn(p,'Open LC & Payment').click();
}
const pdf=p=>p.pdf({format:'A4'}).then(b=>execFileSync('pdftotext',['-layout','-','-'],{input:b,encoding:'utf8'}));
const metric=(p,label)=>p.locator('#values').getByText(label,{exact:true}).locator('xpath=following-sibling::dd[1]').textContent();
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});try{
 for(const [width,height] of [[320,820],[390,870],[844,390],[1440,900]]){
  const cx=await browser.newContext({viewport:{width,height},acceptDownloads:true});const p=await cx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base+'/payment/checked.html');assert.equal(await btn(p,'Review balance').count(),0);
  await order(p,'R2');
  await fill(p,{'Review revision':'PAY1','As of':'2026-10-12','Private LC reference':'PRIVATE-LC-TEST','LC revision':'LC1','Invoice revision':'INV1',
   'Shipment revision':'SHIP1','Original face amount':'5000','LC effective date':'2026-10-01','LC known date':'2026-10-01'});
  await p.getByText('Due date evidence',{exact:true}).click();await fill(p,{'Bank-stated due date':'2026-10-10','Trigger date':'2026-10-01','Tenor in calendar days':'9'});
  await p.getByText('Amounts and evidence',{exact:true}).click();await btn(p,'Add evidence row').click();
  await field(p,'Evidence 1: Type').selectOption('Final credit on evidence');
  await fill(p,{'Evidence 1: Amount':'1200','Evidence 1: Effective date':'2026-10-15','Evidence 1: Known date':'2026-10-16','Evidence 1: Private evidence reference':'PRIVATE-RECEIPT'});
  await btn(p,'Review balance').press('Enter');assert.equal(await metric(p,'Open balance'),'USD 5000.00');
  await btn(p,'Save review copy').click();await p.getByText('Saved review 1',{exact:true}).waitFor();
  await fill(p,{'Review revision':'PAY2','As of':'2026-10-16'});
  await btn(p,'Review balance').click();assert.equal(await metric(p,'Open balance'),'USD 3800.00');
  await field(p,'Evidence 1: Currency').selectOption('EUR');await btn(p,'Review balance').click();assert.equal(await metric(p,'Open balance'),'USD 5000.00');
  await field(p,'Evidence 1: Currency').selectOption('USD');await fill(p,{'Bank-stated due date':'2026-10-11'});
  await btn(p,'Review balance').click();await p.getByText('Due dates disagree',{exact:true}).waitFor();
  await p.reload();await btn(p,'Open review').click();await p.getByText('Saved review 1',{exact:true}).waitFor();assert.equal(await metric(p,'Open balance'),'USD 5000.00');
  await btn(p,'Preview shareable summary').click();await p.getByRole('heading',{name:'Payment review summary',exact:true}).waitFor();
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
  if([390,1440].includes(width)&&process.env.VESA_SCREENSHOT_DIR)await p.screenshot({path:process.env.VESA_SCREENSHOT_DIR+'/payment-linked-'+width+'.png',fullPage:true});
  const output=await pdf(p);assert.match(output,/TRY-PAYMENT/);assert.match(output,/No payment or bank instruction issued/);
  assert.doesNotMatch(output,/PRIVATE-LC|PRIVATE-RECEIPT|5000\.00|1200\.00|INV1|SHIP1|Download Excel/);
  const [file]=await Promise.all([p.waitForEvent('download'),btn(p,'Download Excel').click()]);
  execFileSync('python',['-c',[
   'import sys,zipfile,openpyxl',
   'f=open(sys.argv[1],"rb"); z=zipfile.ZipFile(f); assert len(z.namelist())==5',
   'assert not any(any(s in z.read(n) for s in (b"PRIVATE-LC",b"PRIVATE-RECEIPT",b"5000",b"1200",b"INV1",b"SHIP1")) for n in z.namelist())',
   'f.seek(0); w=openpyxl.load_workbook(f); assert w.sheetnames==["Practice Payment Summary"]',
   's=w.active; assert s["B4"].value=="2026-10-12" and s["B8"].value=="No payment or bank instruction issued"',
   'assert all(c.data_type!="f" for row in s.iter_rows() for c in row)'
  ].join('\n'),await file.path()]);
  const next=await cx.newPage();await order(next,'R3');
  await p.getByText(/earlier checked PO/).waitFor();assert.equal(await btn(p,'Download Excel').count(),0);
  assert.deepEqual(errors,[]);await cx.close();console.log(width+'x'+height+': later credit withheld, due-date disagreement, frozen private PDF/XLSX, stale PO blocked');
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
