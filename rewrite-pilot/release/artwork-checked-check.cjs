const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const base=process.env.VESA_BASE_URL,btn=(p,n)=>p.getByRole('button',{name:n,exact:true});
const fill=async(p,values)=>{for(const [name,value] of Object.entries(values))await p.getByLabel(name,{exact:true}).fill(value);};
const t=time=>'2026-12-08T'+time;
async function start(p,revision){
 await p.goto(base+'/order/manual.html');
 await fill(p,{'PO reference':'TRY-ART','Revision':revision,'Factory site':'North Practice',Style:'Polo',Colour:'Navy',Size:'M','Buyer PO pieces':'60','Factory pieces':'59'});
 await btn(p,'Check quantities').click();assert.equal(await btn(p,'Open Label & Artwork').count(),0);
 await fill(p,{'Factory pieces':'60'});await btn(p,'Check quantities').click();await btn(p,'Open Label & Artwork').click();
}
async function artwork(p,rev){
 await p.getByLabel('Style, colour and size').selectOption('0');
 await fill(p,{'Practice buyer':'Practice Buyer','Artwork revision':rev,'Barcode':'0200000000011'});
 await btn(p,'Save artwork revision').click();await p.getByText('Artwork revision saved; no print approval.',{exact:true}).waitFor();
}
async function evidence(p,kind,action,at,known=at){
 await p.getByLabel('Evidence type').selectOption(kind);await p.getByLabel('Action').selectOption(action);
 await fill(p,{'Happened at (UTC)':t(at),'Known at (UTC)':t(known),'Private evidence reference':'PRIVATE-ART-'+action});
 await btn(p,'Save practice evidence').click();
}
const pdf=p=>p.pdf({format:'A4'}).then(b=>execFileSync('pdftotext',['-layout','-','-'],{input:b,encoding:'utf8'}));
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});try{
 for(const [width,height] of [[320,820],[390,870],[844,390],[1440,900]]){
  const cx=await browser.newContext({viewport:{width,height},acceptDownloads:true});const p=await cx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base+'/artwork/checked.html');assert.equal(await btn(p,'Save artwork revision').count(),0);
  await start(p,'R2');await artwork(p,'ART-V1');
  await fill(p,{'Review through (UTC)':t('09:20')});await btn(p,'Review evidence').press('Enter');
  await p.getByText('Check digit valid',{exact:true}).waitFor();assert.equal(await p.getByText('Not recorded for this revision',{exact:true}).count(),3);
  await p.getByText('Record practice evidence',{exact:true}).click();
  await evidence(p,'Buyer artwork review','Recorded','09:00','09:30');await p.getByText('Practice evidence saved; no print approval.',{exact:true}).waitFor();
  await btn(p,'Review evidence').click();assert.equal(await p.getByText('Not recorded for this revision',{exact:true}).count(),3);
  await fill(p,{'Review through (UTC)':t('09:40')});await btn(p,'Review evidence').click();await p.getByText('Recorded in practice',{exact:true}).waitFor();
  await btn(p,'Save review copy').click();await p.getByText('Saved historical review 1',{exact:true}).waitFor();
  await evidence(p,'Buyer artwork review','Revoked','10:00');await p.getByText('Practice evidence saved; no print approval.',{exact:true}).waitFor();
  await evidence(p,'Buyer artwork review','Recorded','10:05');await p.getByText(/new revision after revocation/).waitFor();
  await fill(p,{'Review through (UTC)':t('10:10')});await btn(p,'Review evidence').click();
  assert.equal(await p.locator('#summary').getByText('Revoked',{exact:true}).count(),1);
  await p.getByText('New artwork revision',{exact:true}).click();await artwork(p,'ART-V2');
  await btn(p,'Review evidence').click();assert.equal(await p.getByText('Not recorded for this revision',{exact:true}).count(),3);
  await p.reload();await btn(p,'Open report').click();await p.getByText('Saved historical review 1',{exact:true}).waitFor();
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
  if([390,1440].includes(width)&&process.env.VESA_SCREENSHOT_DIR)await p.screenshot({path:process.env.VESA_SCREENSHOT_DIR+'/artwork-linked-'+width+'.png',fullPage:true});
  const output=await pdf(p);
  assert.match(output,/ART-V1/);assert.match(output,/Not authorised/);assert.match(output,/Recorded in practice/);
  assert.doesNotMatch(output,/PRIVATE-ART|ART-V2|Download Excel/);
  const [file]=await Promise.all([p.waitForEvent('download'),btn(p,'Download Excel').click()]);
  execFileSync('python',['-c',[
   'import sys,zipfile,openpyxl',
   'f=open(sys.argv[1],"rb"); z=zipfile.ZipFile(f); assert len(z.namelist())==5',
   'assert not any(any(s in z.read(n) for s in (b"PRIVATE-ART",b"ART-V2")) for n in z.namelist())',
   'f.seek(0); w=openpyxl.load_workbook(f); assert w.sheetnames==["Practice Artwork Review"]',
   's=w.active; assert s["B4"].value=="ART-V1" and s["B7"].value=="0200000000011" and s["B12"].value=="Not authorised"',
   'assert all(c.data_type!="f" for row in s.iter_rows() for c in row)'
  ].join('\n'),await file.path()]);
  const next=await cx.newPage();await start(next,'R3');
  await p.getByText(/earlier checked PO/).waitFor();assert.equal(await btn(p,'Download Excel').count(),0);
  assert.deepEqual(errors,[]);await cx.close();console.log(width+'x'+height+': revocation survives replay, V2 starts empty, frozen safe output, stale PO blocked');
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
