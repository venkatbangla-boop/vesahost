const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');
const base=process.env.VESA_BASE_URL;
const excel='import sys,openpyxl,json,io; w=openpyxl.load_workbook(io.BytesIO(open(sys.argv[1],"rb").read()),read_only=True); print(json.dumps({"sheets":w.sheetnames,"rows":list(w.active.values)}))';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{for(const [width,height] of [[320,820],[390,870],[844,390],[1440,900]]){
  const p=await browser.newPage({viewport:{width,height}});
  const button=name=>p.getByRole('button',{name,exact:true});
  await p.goto(base+'/launcher/');
  await p.getByRole('link',{name:'Open Purchase Order',exact:true}).click();
  await button('Open saved draft').click();
  await p.getByText('No saved draft on this device.').waitFor();
  for(const [name,value] of [['PO reference','TRY-PO-02'],['Revision','R1'],['Factory site','Practice Site B']]) await p.getByLabel(name,{exact:true}).fill(value);
  const data=[['Polo','White','M','30','25'],['Polo','White','L','20','25'],['Polo','Navy','M','15','15'],['Tee','Navy','M','35','35']];
  for(let i=0;i<4;i++){
   if(i)await button('Add size row').click();
   const row=p.getByRole('group',{name:'Size row '+(i+1)});
   for(const [j,name] of ['Style','Colour','Size','Buyer PO pieces','Factory pieces'].entries())await row.getByLabel(name,{exact:true}).fill(data[i][j]);
  }
  await button('Add size row').click();await button('Remove size row 5').click();
  await button('Check quantities').focus();await p.keyboard.press('Enter');
  await p.getByText('Buyer PO: 100 pieces · Factory: 100 pieces').waitFor();
  await p.getByText(/Polo · White · M: -5 pieces/).waitFor();
  await p.getByText(/Polo · White · L: \+5 pieces/).waitFor();
  assert.equal(await button('Preview factory sheet').count(),0);
  await button('Save draft on this device').click();
  await p.getByText('Draft saved on this device.').waitFor();
  await p.reload();
  await button('Open saved draft').click();
  await p.getByText(/Polo · White · M: -5 pieces/).waitFor();
  await p.getByRole('group',{name:'Size row 1'}).getByLabel('Factory pieces').fill('30');
  await p.getByRole('group',{name:'Size row 2'}).getByLabel('Factory pieces').fill('20');
  await button('Check quantities').click();await p.getByText('Quantities match',{exact:true}).waitFor();
  await button('Preview factory sheet').click();
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
  await p.evaluate(()=>{window.print=()=>{document.body.dataset.printed='yes';};});
  await button('Print / Save as PDF').click();assert.equal(await p.locator('body').getAttribute('data-printed'),'yes');
  const pdf=await p.pdf({format:'A4'});
  const txt=execFileSync('pdftotext',['-layout','-','-'],{input:pdf,encoding:'utf8'});
  assert.match(txt,/TRY-PO-02 · R1/);
  for(const pattern of [/Polo\s+White\s+M\s+30\s+3/,/Polo\s+White\s+L\s+20\s+2/,/Polo\s+Navy\s+M\s+15\s+1/,/Tee\s+Navy\s+M\s+35\s+1/])assert.match(txt,pattern);
  assert.doesNotMatch(txt,/Practice Site B|commission|FOB|Remove row/);
  const [download]=await Promise.all([p.waitForEvent('download'),button('Download factory Excel').click()]);
  const actual=JSON.parse(execFileSync('python',['-c',excel,await download.path()],{encoding:'utf8'}));
  assert.deepEqual(actual.sheets,['Practice Qty and Ratio']);
  assert.deepEqual(actual.rows,[['PO','TRY-PO-02','Revision','R1','Practice only'],['Style','Colour','Size','Quantity','Ratio (from quantities)'],['Polo','White','M',30,3],['Polo','White','L',20,2],['Polo','Navy','M',15,1],['Tee','Navy','M',35,1]]);
  if(process.env.VESA_CAPTURE_ROOT){
   const root=process.env.VESA_CAPTURE_ROOT;
   await p.locator('#report').screenshot({path:path.join(root,'manual-report-'+width+'.png')});
   await p.locator('.input-card').screenshot({path:path.join(root,'manual-input-'+width+'.png')});
   await fs.writeFile(path.join(root,'manual-report-'+width+'.pdf'),pdf);
  }
  await p.getByLabel('Revision',{exact:true}).fill('R2');
  assert.equal(await button('Download factory Excel').count(),0);await p.close();
  console.log(width+'x'+height+': equal-total mismatch, save/reopen, four-variant PDF and Excel, edit invalidation');
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
