const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const base=process.env.VESA_BASE_URL,btn=(p,n)=>p.getByRole('button',{name:n,exact:true});
const field=(p,n)=>p.getByLabel(n,{exact:true});
const fill=async(p,values)=>{for(const [name,value] of Object.entries(values))await field(p,name).fill(value);};
const d=n=>'2026-12-0'+n;
const pdf=p=>p.pdf({format:'A4'}).then(b=>execFileSync('pdftotext',['-layout','-','-'],{input:b,encoding:'utf8'}));
async function entry(p,id,type,values,known=1){
 await field(p,'Evidence type').selectOption(type);
 await fill(p,{'Private reference':'PRIVATE-'+id,'Effective date':d(1),'Known date':d(known),...values});
 if(type==='Capacity review')await field(p,'Declaration to review').selectOption('1');
 if(type==='Certificate review')await field(p,'Evidence outcome').selectOption('Issuer evidence recorded');
 await btn(p,'Save evidence').click();await p.getByText('Evidence '+id+' saved. No buyer acceptance or capacity booking.',{exact:true}).waitFor();
}
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});try{
 for(const [width,height] of [[320,820],[390,870],[844,390],[1440,900]]){
  const cx=await browser.newContext({viewport:{width,height},acceptDownloads:true});const p=await cx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base+'/');await p.getByRole('link',{name:'Open Factory & Vendor',exact:true}).click();
  await fill(p,{'Vendor name':'Practice Vendor','Physical factory site':'Factory North','Review through date':d(2)});
  await field(p,'Garment category').selectOption('Knit tops');await btn(p,'Review site').press('Enter');
  await p.getByText('No known declaration',{exact:true}).waitFor();
  await p.getByText('Add evidence for this site',{exact:true}).click();
  await entry(p,1,'Capacity declaration',{'Declared pieces per month':'80000'});
  await entry(p,2,'Capacity review',{'Effective date':d(2)},4);
  await entry(p,3,'Capacity declaration',{'Declared pieces per month':'100000'},5);
  await fill(p,{'Physical factory site':'Factory South'});
  await entry(p,4,'Certificate review',{'Certificate issuer':'Fixture Issuer','Certificate expiry':'2026-12-31'});
  await fill(p,{'Physical factory site':'Factory North'});await btn(p,'Review site').click();
  await p.getByText('Declared only',{exact:true}).waitFor();await p.getByText('No certificate for this site and category',{exact:true}).waitFor();
  await fill(p,{'Review through date':d(4)});await btn(p,'Review site').click();
  await p.getByText('Reviewed in practice',{exact:true}).waitFor();
  await fill(p,{'Review through date':d(6)});await btn(p,'Review site').click();await p.getByText('Conflicting declarations',{exact:true}).waitFor();
  await p.getByText('80,000 / 100,000',{exact:true}).waitFor();
  await btn(p,'Save review copy').click();await p.getByText('Saved historical review 1',{exact:true}).waitFor();
  await p.reload();await btn(p,'Open review').click();await p.getByText('80,000 / 100,000',{exact:true}).waitFor();
  await btn(p,'Preview shareable summary').click();await p.getByRole('heading',{name:'Site review summary',exact:true}).waitFor();
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
  if([390,1440].includes(width)&&process.env.VESA_SCREENSHOT_DIR)await p.screenshot({path:process.env.VESA_SCREENSHOT_DIR+'/vendor-linked-'+width+'.png',fullPage:true});
  const output=await pdf(p);assert.match(output,/Factory North/);assert.match(output,/Conflicting declarations/);
  assert.doesNotMatch(output,/80,000|100,000|Fixture Issuer|Factory South|PRIVATE-|Download Excel/);
  const [file]=await Promise.all([p.waitForEvent('download'),btn(p,'Download Excel').click()]);
  execFileSync('python',['-c',[
   'import sys,zipfile,openpyxl',
   'f=open(sys.argv[1],"rb"); z=zipfile.ZipFile(f); assert len(z.namelist())==5',
   'assert not any(any(s in z.read(n) for s in (b"PRIVATE-",b"80000",b"100000",b"Factory South",b"Fixture Issuer")) for n in z.namelist())',
   'f.seek(0); w=openpyxl.load_workbook(f); assert w.sheetnames==["Practice Vendor Summary"]',
   's=w.active; assert s["B5"].value=="Conflicting declarations" and s["B8"].value=="Not booked"',
   'assert all(c.data_type!="f" for row in s.iter_rows() for c in row)'
  ].join('\n'),await file.path()]);
  await fill(p,{'Physical factory site':'Factory South'});assert.equal(await btn(p,'Download Excel').count(),0);
  await btn(p,'Review site').click();await p.locator('#review').getByText('Issuer evidence recorded',{exact:true}).waitFor();
  await p.getByText('Not established',{exact:true}).waitFor();
  assert.deepEqual(errors,[]);await cx.close();console.log(width+'x'+height+': dated conflicts, site isolation, historical copies, redacted PDF/XLSX');
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
