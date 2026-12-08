const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const base=process.env.VESA_BASE_URL;
const btn=(p,n)=>p.getByRole('button',{name:n,exact:true});
const field=(p,n)=>p.getByLabel(n,{exact:true});
const pdf=p=>p.pdf({format:'A4'}).then(b=>execFileSync('pdftotext',['-layout','-','-'],{input:b,encoding:'utf8'}));
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});try{
 for(const [width,height] of [[320,820],[390,870],[844,390],[1440,900]]){
  const cx=await browser.newContext({viewport:{width,height},acceptDownloads:true});const p=await cx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base+'/');await p.getByRole('link',{name:'Open Product Development',exact:true}).click();
  await field(p,'Buyer').selectOption('Practice Buyer A');
  await field(p,'Style reference').fill('OLD-A');await field(p,'Board revision').fill('V1');
  await btn(p,'Save concept').click();await p.getByText('Choose at least one technical detail.',{exact:true}).waitFor();
  await field(p,'Fabric').selectOption('Cotton jersey');await field(p,'Silhouette').selectOption('Classic crew tee');
  await p.getByText('Private working note',{exact:true}).click();await field(p,'Private note (not shared)').fill('PRIVATE-OLD-BRAND');
  await btn(p,'Save concept').press('Enter');await p.getByText('Concept saved on this device.',{exact:true}).waitFor();
  await p.getByText('Reuse details for another buyer',{exact:true}).click();
  assert.equal(await field(p,'New buyer').locator('option').filter({hasText:'Practice Buyer A'}).count(),0);
  await field(p,'New buyer').selectOption('Practice Buyer B');
  await field(p,'New style reference').fill('NEW-B');await field(p,'New board revision').fill('V1');
  await p.getByRole('checkbox',{name:'Copy fabric',exact:true}).check();
  await btn(p,'Save separate concept draft').click();await p.getByText(/Separate draft saved/).waitFor();
  await p.reload();await field(p,'Choose a board').selectOption('2');await btn(p,'Open board').click();
  await field(p,'Recipient buyer').selectOption('Practice Buyer A');await btn(p,'Preview buyer concept').click();
  await p.getByText('Choose the buyer on this saved board.',{exact:true}).waitFor();assert.equal(await btn(p,'Download Excel').count(),0);
  await field(p,'Recipient buyer').selectOption('Practice Buyer B');await btn(p,'Preview buyer concept').click();
  await p.getByRole('heading',{name:'Buyer concept draft',exact:true}).waitFor();
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
  if([390,1440].includes(width)&&process.env.VESA_SCREENSHOT_DIR)await p.screenshot({path:process.env.VESA_SCREENSHOT_DIR+'/development-linked-'+width+'.png',fullPage:true});
  const output=await pdf(p);assert.match(output,/Practice Buyer B/);assert.match(output,/Cotton jersey/);assert.match(output,/Pending new buyer review/);
  assert.doesNotMatch(output,/PRIVATE-OLD-BRAND|OLD-A|Buyer A|Classic crew tee|Download Excel/);
  const [file]=await Promise.all([p.waitForEvent('download'),btn(p,'Download Excel').click()]);
  execFileSync('python',['-c',[
   'import sys,zipfile,openpyxl',
   'f=open(sys.argv[1],"rb"); z=zipfile.ZipFile(f); assert len(z.namelist())==5',
   'assert not any(any(s in z.read(n) for s in (b"PRIVATE-OLD-BRAND",b"OLD-A",b"Buyer A",b"Classic crew tee")) for n in z.namelist())',
   'f.seek(0); w=openpyxl.load_workbook(f); assert w.sheetnames==["Practice Product Concept"]',
   's=w.active; assert s.sheet_state=="visible"; assert s["B1"].value=="Practice Buyer B" and s["B4"].value=="Cotton jersey"',
   'assert all(c.data_type!="f" for row in s.iter_rows() for c in row)'
  ].join('\n'),await file.path()]);
  await field(p,'Choose a board').selectOption('1');assert.equal(await btn(p,'Download Excel').count(),0);
  await btn(p,'Open board').click();await p.getByText('PRIVATE-OLD-BRAND',{exact:true}).waitFor();
  assert.deepEqual(errors,[]);await cx.close();console.log(width+'x'+height+': selected technical draft, frozen original, wrong recipient blocked, clean PDF/XLSX');
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
