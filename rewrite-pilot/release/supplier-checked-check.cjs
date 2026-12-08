const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const base=process.env.VESA_BASE_URL;
const btn=(p,n)=>p.getByRole('button',{name:n,exact:true});
const pdf=p=>p.pdf({format:'A4'}).then(b=>execFileSync('pdftotext',['-layout','-','-'],{input:b,encoding:'utf8'}));
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});try{
 for(const [width,height] of [[320,820],[390,870],[844,390],[1440,900]]){
  const cx=await browser.newContext({viewport:{width,height},acceptDownloads:true});const p=await cx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  const field=(s,k)=>p.getByLabel('Quote '+s+': '+k,{exact:true});
  await p.goto(base+'/');await p.getByRole('link',{name:'Open Supplier Comparison',exact:true}).click();
  await p.getByLabel('Comparison revision').fill('R1');
  await p.getByLabel('Review date').fill('2026-12-08');
  await btn(p,'Compare quotes').click();await p.getByText('Choose a currency.',{exact:true}).waitFor();
  for(const side of ['A','B']){
   for(const [k,v] of Object.entries({'Specification revision':'JERSEY-R1','Named place':'Practice Port',
     'Quantity priced':'500','Minimum quantity':'300','Price per unit':side==='A'?'1.9000':'2.0000','Extra charges per unit':'0','Quote date':'2026-12-07',
     'Valid through':'2026-12-09','Private source reference':'PRIVATE-'+side+'-SOURCE'}))await field(side,k).fill(v);
   for(const [k,v] of Object.entries({Currency:side==='A'?'EUR':'USD',Unit:'yard','Charge scope':'FOB'}))await field(side,k).selectOption(v);
  }
  await btn(p,'Compare quotes').press('Enter');
  await p.getByText('Different quote basis: currency. No rate ranking.',{exact:true}).waitFor();assert.equal(await p.getByText('Difference from lowest',{exact:true}).count(),0);
  await field('B','Currency').selectOption('EUR');await field('B','Unit').selectOption('kg');
  await btn(p,'Compare quotes').click();await p.getByText('Different quote basis: unit. No rate ranking.',{exact:true}).waitFor();
  await field('B','Unit').selectOption('yard');await field('B','Extra charges per unit').fill('');
  await btn(p,'Compare quotes').click();await p.getByText('Charges unknown',{exact:true}).waitFor();
  await field('B','Extra charges per unit').fill('0');await btn(p,'Compare quotes').click();
  await p.getByText('EUR 0.1000 / yard',{exact:true}).waitFor();
  await btn(p,'Save comparison copy').click();await p.getByText('Saved copy 1 · R1',{exact:true}).waitFor();
  await p.reload();await btn(p,'Open comparison').click();await p.getByText('Saved copy 1 · R1',{exact:true}).waitFor();
  assert.doesNotMatch(await pdf(p),/PRIVATE-A|JERSEY-R1|1\.9000/);
  await btn(p,'Preview shareable summary').click();
  await p.getByRole('heading',{name:'Shareable comparison summary'}).waitFor();
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
  if([390,1440].includes(width)&&process.env.VESA_SCREENSHOT_DIR)await p.screenshot({path:process.env.VESA_SCREENSHOT_DIR+'/supplier-linked-'+width+'.png',fullPage:true});
  const output=await pdf(p);assert.match(output,/Shareable comparison summary/);assert.match(output,/nothing\s+purchased/);
  assert.doesNotMatch(output,/PRIVATE-A|JERSEY-R1|1\.9000|2\.0000|Practice Port|Download Excel/);
  const [file]=await Promise.all([p.waitForEvent('download'),btn(p,'Download Excel').click()]);
  execFileSync('python',['-c',[
   'import sys,zipfile,openpyxl',
   'f=open(sys.argv[1],"rb"); z=zipfile.ZipFile(f); assert len(z.namelist())==5',
   'assert not any(any(s in z.read(n) for s in (b"PRIVATE-A",b"JERSEY-R1",b"1.9000",b"Practice Port")) for n in z.namelist())',
   'f.seek(0); w=openpyxl.load_workbook(f); assert w.sheetnames==["Comparison Summary"]',
   's=w.active; assert s.sheet_state=="visible"; assert s["B3"].value=="Comparable on the stated basis"',
   'assert all(c.data_type!="f" for row in s.iter_rows() for c in row)'
  ].join('\n'),await file.path()]);
  await p.getByLabel('Comparison revision').fill('R2');assert.equal(await btn(p,'Download Excel').count(),0);
  p.once('dialog',d=>d.dismiss());await btn(p,'Open comparison').click();assert.equal(await p.getByLabel('Comparison revision').inputValue(),'R2');
  p.once('dialog',d=>d.accept());await btn(p,'Open comparison').click();assert.equal(await p.getByLabel('Comparison revision').inputValue(),'R1');
  assert.deepEqual(errors,[]);await cx.close();console.log(width+'x'+height+': mismatches withheld, known zero, frozen reopen and redacted PDF/XLSX');
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
