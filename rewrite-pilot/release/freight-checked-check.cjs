const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const base=process.env.VESA_BASE_URL,btn=(p,n)=>p.getByRole('button',{name:n,exact:true});
const field=(p,n)=>p.getByLabel(n,{exact:true});
const fill=async(p,values)=>{for(const [name,value] of Object.entries(values))await field(p,name).fill(value);};
async function order(p,rev){
 await p.goto(base+'/order/manual.html');
 await fill(p,{'PO reference':'TRY-FREIGHT','Revision':rev,'Factory site':'North Practice',Style:'Polo',Colour:'Navy',Size:'M','Buyer PO pieces':'60','Factory pieces':'59'});
 await btn(p,'Check quantities').click();assert.equal(await btn(p,'Open Freight review').count(),0);
 await fill(p,{'Factory pieces':'60'});await btn(p,'Check quantities').click();await btn(p,'Open Freight review').click();
}
const pdf=p=>p.pdf({format:'A4'}).then(b=>execFileSync('pdftotext',['-layout','-','-'],{input:b,encoding:'utf8'}));
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});try{
 for(const [width,height] of [[320,820],[390,870],[844,390],[1440,900]]){
  const cx=await browser.newContext({viewport:{width,height},acceptDownloads:true});const p=await cx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base+'/freight/checked.html');assert.equal(await btn(p,'Review freight').count(),0);
  await order(p,'R2');
  await fill(p,{'Review revision':'F1','Shipment reference':'S1','Packing revision (as declared)':'PACK-V2','Route':'Practice Port A to B','Equipment':'40 ft',
   'Review time with offset':'2026-12-02T18:30Z','Quote A: Revision':'Q1','Quote B: Revision':'Q1','Quote A: Total amount':'1000','Quote B: Total amount':'1100',
   'Quote A: Valid through time with offset':'2026-12-02T18:30Z','Quote B: Valid through time with offset':'2026-12-03T00:30+06:00'});
  await p.getByText('Documents, cargo and VGM cutoffs',{exact:true}).click();
  await fill(p,{'VGM: Cutoff time with offset':'2026-12-02T17:00Z','VGM: Actual accepted time with offset':'2026-12-02T18:00Z'});
  await p.getByText('Written carrier evidence (optional)',{exact:true}).click();
  await fill(p,{'Evidence: PO revision':'R2','Evidence: Quote revision':'Q1','Evidence: Shipment reference':'S1','Evidence: Packing revision':'PACK-V1',
   'Evidence: Recorded time with offset':'2026-12-02T18:15Z','Evidence: Private carrier reference':'PRIVATE-FREIGHT'});
  await btn(p,'Review freight').press('Enter');
  await p.getByText(/different PO, shipment, packing or quote revision/).waitFor();
  await p.getByText('Comparable on listed basis',{exact:true}).waitFor();
  await fill(p,{'Review time with offset':'2026-12-03T00:30+06:00','Evidence: Packing revision':'PACK-V2'});
  await btn(p,'Review freight').click();
  await p.getByText('Comparable on listed basis',{exact:true}).waitFor();
  await p.getByText(/evidence on file; not a carrier booking/).waitFor();await p.getByText('Late',{exact:true}).waitFor();
  await fill(p,{'Review time with offset':'2026-12-03T00:31+06:00'});
  await btn(p,'Review freight').click();assert.equal(await p.getByText('Expired · No current rate',{exact:true}).count(),2);
  await btn(p,'Save review copy').click();await p.getByText('Saved review 1',{exact:true}).waitFor();
  await p.reload();await btn(p,'Open review').click();await p.getByText('Saved review 1',{exact:true}).waitFor();
  await btn(p,'Preview shareable summary').click();await p.getByRole('heading',{name:'Freight review summary',exact:true}).waitFor();
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
  if([390,1440].includes(width)&&process.env.VESA_SCREENSHOT_DIR)await p.screenshot({path:process.env.VESA_SCREENSHOT_DIR+'/freight-linked-'+width+'.png',fullPage:true});
  const output=await pdf(p);assert.match(output,/PACK-V2/);assert.match(output,/No carrier booking submitted/);assert.match(output,/Late/);
  assert.doesNotMatch(output,/PRIVATE-FREIGHT|1000\.00|1100\.00|Download Excel/);
  const [file]=await Promise.all([p.waitForEvent('download'),btn(p,'Download Excel').click()]);
  execFileSync('python',['-c',[
   'import sys,zipfile,openpyxl',
   'f=open(sys.argv[1],"rb"); z=zipfile.ZipFile(f); assert len(z.namelist())==5',
   'assert not any(any(s in z.read(n) for s in (b"PRIVATE-FREIGHT",b"1000.00",b"1100.00")) for n in z.namelist())',
   'f.seek(0); w=openpyxl.load_workbook(f); assert w.sheetnames==["Practice Freight Summary"]',
   's=w.active; assert s["B4"].value=="PACK-V2" and s["B10"].value=="Late" and s["B12"].value=="No carrier booking submitted"',
   'assert all(c.data_type!="f" for row in s.iter_rows() for c in row)'
  ].join('\n'),await file.path()]);
  const next=await cx.newPage();await order(next,'R3');
  await p.getByText(/earlier checked PO/).waitFor();assert.equal(await btn(p,'Download Excel').count(),0);
  assert.deepEqual(errors,[]);await cx.close();console.log(width+'x'+height+': offset parity, late VGM, historical carrier evidence, safe PDF/XLSX, stale PO blocked');
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
