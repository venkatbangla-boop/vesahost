const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const base=process.env.VESA_BASE_URL,btn=(p,n)=>p.getByRole('button',{name:n,exact:true});
const fill=async(p,values)=>{for(const [label,value] of Object.entries(values))await p.getByLabel(label,{exact:true}).fill(value);};
async function order(p,site,rev){
 await p.goto(base+'/order/manual.html');
 await fill(p,{'PO reference':'TRY-TECH','Revision':rev,'Factory site':site,Style:'Polo',Colour:'Navy',Size:'M','Buyer PO pieces':'60','Factory pieces':'59'});
 await btn(p,'Check quantities').click();assert.equal(await btn(p,'Open Tech Pack').count(),0);
 await fill(p,{'Factory pieces':'60'});await btn(p,'Check quantities').click();await btn(p,'Open Tech Pack').click();
 await p.getByRole('heading',{name:'Tech Pack & Spec practice'}).waitFor();
}
const pdf=p=>p.pdf({format:'A4'}).then(bytes=>execFileSync('pdftotext',['-layout','-','-'],{input:bytes,encoding:'utf8'}));
const large=Array.from({length:1500},(_,i)=>['Point '+String(i+1).padStart(4,'0'),'mm','20','1','1'].join('\t')).join('\n');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});try{
 for(const [width,height] of [[320,820],[390,870],[844,390],[1440,900]]){
  const cx=await browser.newContext({viewport:{width,height},acceptDownloads:true}),p=await cx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base+'/tech/checked.html');assert.equal(await btn(p,'Review specification').count(),0);
  await order(p,'North Practice','R1');
  await p.getByLabel('Style, colour and size').selectOption('0');
  await fill(p,{'Specification revision':'TECH-V1','Revision date':'2026-12-07','Private review reference':'PRIVATE-REVIEW-TECH','Measurement point':'Chest','Target':'51.2','Above target tolerance':'0.5'});
  await p.getByLabel('Specification state').selectOption('Reviewed in practice');
  await btn(p,'Add measurement').click();await btn(p,'Review specification').click();
  await p.getByText('Incomplete draft · 1 measurement point',{exact:true}).waitFor();
  assert.equal(await btn(p,'Download Excel').count(),0);
  await btn(p,'Freeze specification').click();await p.getByText('Frozen copy 1',{exact:true}).waitFor();
  const original=await pdf(p);assert.match(original,/Not recorded/);assert.doesNotMatch(original,/PRIVATE-REVIEW-TECH/);
  await p.reload();await btn(p,'Open revision').click();await p.getByText('Frozen copy 1',{exact:true}).waitFor();
  await fill(p,{'Specification revision':'TECH-V2'});
  await p.getByText('Paste measurement rows from Excel',{exact:true}).click();
  await fill(p,{'Measurement rows':large+'\nOverflow\tmm\t20\t1\t1'});
  await btn(p,'Use pasted measurement rows').click();await p.getByText(/accepts up to 1,500 rows/).waitFor();
  assert.equal(await p.locator('#entered').textContent(),'1 measurement point entered');
  await fill(p,{'Measurement rows':large});
  p.once('dialog',dialog=>dialog.accept());await btn(p,'Use pasted measurement rows').click();
  await p.getByText('1500 measurement rows loaded.',{exact:true}).waitFor();
  await p.getByText('Add materials or workmanship',{exact:true}).click();
  await fill(p,{'Material rows':'Cotton pique\tkg\t30','Workmanship, one instruction per line':'Use a flat seam.'});
  await btn(p,'Review specification').click();
  await p.getByText('Reviewed in practice · 1500 measurement points',{exact:true}).waitFor();
  await btn(p,'Freeze specification').click();await p.getByText('Frozen copy 2',{exact:true}).waitFor();
  assert.equal(await p.locator('#measurement-rows tr').count(),1500);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
  if(process.env.VESA_SCREENSHOT_DIR&&[390,1440].includes(width))await p.screenshot({path:process.env.VESA_SCREENSHOT_DIR+'/tech-linked-'+width+'.png',fullPage:true});
  const text=await pdf(p);assert.match(text,/Point 1500/);assert.match(text,/Use a flat seam/);assert.match(text,/No external specification approval/);assert.doesNotMatch(text,/PRIVATE-REVIEW|Download Excel/);
  const [download]=await Promise.all([p.waitForEvent('download'),btn(p,'Download Excel').click()]);
  const downloaded=await download.path();
  const result=execFileSync('python',['-c',[
   'import openpyxl,sys,zipfile',
   'src=open(sys.argv[1],"rb"); z=zipfile.ZipFile(src); assert len(z.namelist())==7',
   'assert not any(b"PRIVATE-REVIEW-TECH" in z.read(n) for n in z.namelist())',
   'src.seek(0); w=openpyxl.load_workbook(src); assert w.sheetnames==["Measurements","Materials","Workmanship"]',
   's=w["Measurements"]; assert s.max_row==1506; assert s["A1506"].value=="Point 1500"; assert s["C1506"].value==20',
   'assert s["E1"].value=="Not authorised"; assert w["Materials"]["A7"].value=="Cotton pique"',
   'assert w["Workmanship"]["A7"].value=="Use a flat seam." and all(t.sheet_state=="visible" for t in w.worksheets)',
   'assert all(c.data_type!="f" for t in w.worksheets for row in t.iter_rows() for c in row)',
   'print("xlsx validated")'
  ].join('\n'),downloaded],{encoding:'utf8'});assert.match(result,/validated/);
  await p.getByLabel('Frozen spec revisions').selectOption('1');await btn(p,'Open revision').click();
  await p.getByText('Incomplete draft · 1 measurement point',{exact:true}).waitFor();
  assert.equal(await p.locator('#measurement-rows tr').count(),1);
  const q=await cx.newPage();await order(q,'South Practice','R2');
  await p.getByText(/spec belongs to an earlier checked PO/).waitFor();
  assert.equal(await btn(p,'Download Excel').count(),0);
  assert.deepEqual(errors,[]);await cx.close();console.log(width+'x'+height+': frozen Tech Pack, 1,500 rows PDF/XLSX readback and stale scope');
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
