const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const base=process.env.VESA_BASE_URL,btn=(p,n)=>p.getByRole('button',{name:n,exact:true});
const field=(p,n)=>p.getByLabel(n,{exact:true});
const fill=async(p,values)=>{for(const [name,value] of Object.entries(values))await field(p,name).fill(value);};
const pdf=p=>p.pdf({format:'A4'}).then(b=>execFileSync('pdftotext',['-layout','-','-'],{input:b,encoding:'utf8'}));
async function evt(p,type,ref,at,known=at){
 await field(p,'Evidence type').selectOption(type);
 await fill(p,{'Private event reference':ref,'Effective date':at,'Known date':known});
 if(type!=='Stage update')await field(p,'Contact').selectOption('1');
 if(type==='Local follow-up')await field(p,'Local follow-up date').fill('2026-12-05');
 if(type==='Stage update')await field(p,'New stage').selectOption('Researching');
 await btn(p,'Save evidence').click();
}
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});try{
 for(const [width,height] of [[320,820],[390,870],[844,390],[1440,900]]){
  const cx=await browser.newContext({viewport:{width,height},acceptDownloads:true});const p=await cx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base+'/');await p.getByRole('link',{name:'Open Buyer CRM',exact:true}).click();
  await fill(p,{'Practice account name':'Practice Buyer Co','Market':'Mexico'});
  await btn(p,'Save account').press('Enter');await p.getByText('Practice account saved.',{exact:true}).waitFor();
  await p.getByText('Add a fictional contact',{exact:true}).click();
  await fill(p,{'Fictional name':'PRIVATE-PERSON','Role':'Procurement','Synthetic email ending in .invalid':'buyer@example.com',
   'Fictional phone (optional)':'+1 202 555 0101','Private source reference':'PRIVATE-SOURCE'});
  await btn(p,'Save contact').click();await p.getByText('Use a synthetic email ending in .invalid.',{exact:true}).waitFor();
  await fill(p,{'Synthetic email ending in .invalid':'buyer@example.invalid'});await btn(p,'Save contact').click();
  await p.getByText('Private practice contact saved. Nothing sent.',{exact:true}).waitFor();
  await p.getByText('Stage, local follow-up or suppression',{exact:true}).click();
  await evt(p,'Stage update','PRIVATE-STAGE','2026-12-01','2026-12-02');await p.getByText('Practice evidence saved. Nothing sent.',{exact:true}).waitFor();
  await evt(p,'Local follow-up','PRIVATE-FOLLOW','2026-12-02');await p.getByText('Practice evidence saved. Nothing sent.',{exact:true}).waitFor();
  await evt(p,'Suppress contact','PRIVATE-STOP','2026-12-03');await p.getByText('Practice evidence saved. Nothing sent.',{exact:true}).waitFor();
  await evt(p,'Local follow-up','PRIVATE-BLOCK','2026-12-04');await p.getByText(/Follow-up not saved/).waitFor();
  await fill(p,{'Review through date':'2026-12-01'});await btn(p,'Review account').click();
  await p.locator('#values').getByText('New',{exact:true}).waitFor();
  await fill(p,{'Review through date':'2026-12-04'});await btn(p,'Review account').click();await p.locator('#values').getByText('Researching',{exact:true}).waitFor();
  await p.locator('#contacts').getByText(/Suppressed/).waitFor();assert.doesNotMatch(await p.locator('#values').textContent(),/2026-12-05/);
  await btn(p,'Preview shareable summary').click();await p.getByRole('heading',{name:'Buyer account summary',exact:true}).waitFor();
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
  if([390,1440].includes(width)&&process.env.VESA_SCREENSHOT_DIR)await p.screenshot({path:process.env.VESA_SCREENSHOT_DIR+'/crm-linked-'+width+'.png',fullPage:true});
  const output=await pdf(p);assert.match(output,/Practice Buyer Co/);assert.match(output,/No messages sent/);
  assert.doesNotMatch(output,/PRIVATE-|555 0101|example.invalid|Download Excel/);
  const [file]=await Promise.all([p.waitForEvent('download'),btn(p,'Download Excel').click()]);
  execFileSync('python',['-c',[
   'import sys,zipfile,openpyxl',
   'f=open(sys.argv[1],"rb"); z=zipfile.ZipFile(f); assert len(z.namelist())==5',
   'assert not any(any(s in z.read(n) for s in (b"PRIVATE-",b"0101",b"example.invalid")) for n in z.namelist())',
   'f.seek(0); w=openpyxl.load_workbook(f); assert w.sheetnames==["Practice Buyer Summary"]',
   's=w.active; assert s["B4"].value=="Researching" and s["B5"].value=="No messages sent"',
   'assert all(c.data_type!="f" for row in s.iter_rows() for c in row)'
  ].join('\n'),await file.path()]);
  await p.getByText('Private backup and restore',{exact:true}).click();
  assert.equal(await btn(p,'Restore backup').isDisabled(),true);
  const [backup]=await Promise.all([p.waitForEvent('download'),btn(p,'Download private backup').click()]);
  const target=await browser.newContext({viewport:{width,height}}),q=await target.newPage();await q.goto(base+'/crm/checked.html');
  await q.getByText('Private backup and restore',{exact:true}).click();await field(q,'Practice backup file').setInputFiles(await backup.path());
  await btn(q,'Restore backup').click();await q.getByText('Restored 1 practice accounts.',{exact:true}).waitFor();
  await fill(q,{'Review through date':'2026-12-04'});await btn(q,'Review account').click();await q.locator('#contacts').getByText(/Suppressed/).waitFor();
  await target.close();assert.deepEqual(errors,[]);await cx.close();console.log(width+'x'+height+': late stage evidence, opt-out guard, private backup/restore, redacted PDF/XLSX');
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
