const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const base=process.env.VESA_BASE_URL;
const btn=(p,n)=>p.getByRole('button',{name:n,exact:true});
const fill=async(p,values)=>{for(const [label,value] of Object.entries(values))await p.getByLabel(label,{exact:true}).fill(value);};
async function order(p,rev){
 await p.goto(base+'/order/manual.html');
 await fill(p,{'PO reference':'TRY-COST','Revision':rev,'Factory site':'Practice North',Style:'Polo',Colour:'Navy',Size:'M','Buyer PO pieces':'1000','Factory pieces':'999'});
 await btn(p,'Check quantities').click();assert.equal(await btn(p,'Open Costing practice').count(),0);
 await fill(p,{'Factory pieces':'1000'});await btn(p,'Check quantities').click();await btn(p,'Open Costing practice').click();
}
const pdf=p=>p.pdf({format:'A4'}).then(b=>execFileSync('pdftotext',['-layout','-','-'],{input:b,encoding:'utf8'}));
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});try{
 for(const [width,height] of [[320,820],[390,870],[844,390],[1440,900]]){
  const cx=await browser.newContext({viewport:{width,height},acceptDownloads:true}),p=await cx.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base+'/costing/checked.html');assert.equal(await btn(p,'Calculate costs').count(),0);
  await order(p,'R2');
  await p.getByLabel('Style, colour and size',{exact:true}).selectOption('0');
  await fill(p,{'Costing revision':'C1','Costing date':'2026-12-08','Total cost for this variant':'250','Saleable pieces (optional)':'950','Private saleable count reference':'PRIVATE-YIELD-REFERENCE'});
  await p.getByText('Private price calculation',{exact:true}).click();
  await fill(p,{'Base price per piece':'2.35','Commission (%)':'6'});
  await p.getByLabel('Percentage basis').selectOption('final');
  await p.getByText('Compare factory quotes',{exact:true}).click();
  for(const [label,rate] of [['A','1.20'],['B','14.40']]){
   await fill(p,{['Factory quote '+label+': Rate']:rate,['Factory quote '+label+': Quote date']:'2026-12-07',['Factory quote '+label+': Valid through']:'2026-12-09'});
   await p.getByLabel('Factory quote '+label+': Work included',{exact:true}).selectOption('Cut and sew');
   await p.getByLabel('Factory quote '+label+': Bill by',{exact:true}).selectOption('Saleable pieces');
  }
  await p.getByLabel('Factory quote B: Rate unit',{exact:true}).selectOption('Per dozen');
  await p.getByLabel('Factory quote B: Currency',{exact:true}).selectOption('EUR');
  await btn(p,'Calculate costs').click();
  await p.getByText(/different currencies. No exchange rate applied/).waitFor();
  await p.getByLabel('Factory quote B: Currency',{exact:true}).selectOption('USD');
  await btn(p,'Calculate costs').press('Enter');
  await p.getByText('USD 0.263158',{exact:true}).waitFor();
  await p.getByText('USD 0.250000',{exact:true}).waitFor();
  await p.getByText('USD 2.50',{exact:true}).waitFor();
  await p.getByText(/Same rate · A USD 14\.40 \/ dozen · B USD 14\.40/).waitFor();
  assert.equal(await btn(p,'Preview factory quote').count(),0);
  await btn(p,'Save costing copy').click();await p.getByText('Saved copy 1 · C1',{exact:true}).waitFor();
  await p.reload();await btn(p,'Open costing').click();await p.getByText('USD 0.263158',{exact:true}).waitFor();
  assert.doesNotMatch(await pdf(p),/0\.263158|Private costing|PRIVATE-YIELD/);
  await btn(p,'Preview factory quote').click();
  await p.getByRole('heading',{name:'Factory quote',exact:true}).waitFor();
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
  if([390,1440].includes(width)&&process.env.VESA_SCREENSHOT_DIR)await p.screenshot({path:process.env.VESA_SCREENSHOT_DIR+'/cost-checked-'+width+'.png',fullPage:true});
  await p.evaluate(()=>{window.print=()=>{document.body.dataset.printed='yes';};});
  await btn(p,'Print / Save PDF').click();assert.equal(await p.locator('body').getAttribute('data-printed'),'yes');
  const output=await pdf(p);
  assert.match(output,/Factory quote/);assert.match(output,/1\.20/);assert.match(output,/Cut and sew/);
  assert.doesNotMatch(output,/PRIVATE-YIELD|0\.263158|Commission|2\.35|2\.50|Saleable count|Saleable pieces not|Download Excel/);
  const [file]=await Promise.all([p.waitForEvent('download'),btn(p,'Download Excel').click()]);
  execFileSync('python',['-c',[
   'import sys,zipfile,openpyxl',
   'f=open(sys.argv[1],"rb"); z=zipfile.ZipFile(f); assert len(z.namelist())==5',
   'assert not any(any(s in z.read(n) for s in (b"PRIVATE-YIELD",b"Commission",b"0.263158",b"Saleable count")) for n in z.namelist())',
   'f.seek(0); w=openpyxl.load_workbook(f); assert w.sheetnames==["Practice Factory Quote"]',
   's=w.active; assert s.sheet_state=="visible"; assert s["B11"].value==1.2 and s["B8"].value==1000',
   'assert all(c.data_type!="f" for row in s.iter_rows() for c in row)'
  ].join('\n'),await file.path()]);
  const next=await cx.newPage();await order(next,'R3');
  await p.getByText(/costing belongs to an earlier checked PO/).waitFor();
  assert.equal(await btn(p,'Download Excel').count(),0);assert.deepEqual(errors,[]);await cx.close();
  console.log(width+'x'+height+': checked costing, normalized quotes, frozen save, recipient PDF/XLSX, stale scope');
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
