const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs/promises');
const path=require('node:path');
const os=require('node:os');
const {chromium}=require('playwright');
const base=(process.env.VESA_BASE_URL||'http://127.0.0.1:8778').replace(/\/$/,'');
const excel='import sys,openpyxl,json; w=openpyxl.load_workbook(sys.argv[1],read_only=True); a=w.active; print(json.dumps({"sheets":w.sheetnames,"rows":list(a.values)}))';
(async()=>{
 const scratch=await fs.mkdtemp(path.join(os.tmpdir(),'vesa-po-output-'));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,820],[390,870],[844,390],[1440,900]]){
   const p=await browser.newPage({viewport:{width,height}});
   await p.goto(base+'/launcher/');
   await p.getByRole('link',{name:'Open Purchase Order'}).click();
   const check=p.getByRole('button',{name:'Check order',exact:true});
   const preview=p.getByRole('button',{name:'Preview factory print'});
   await check.and(p.locator(':enabled')).waitFor();await check.focus();await p.keyboard.press('Enter');
   await p.getByText(/M · \+5 pieces/).waitFor();
   assert.equal(await preview.count(),0);
   for(const size of ['M','L'])await p.getByLabel('Factory quantity for size '+size).fill('30');
   await check.click();await preview.click();
   const report=p.getByRole('heading',{name:'Factory quantity sheet'});
   await report.waitFor();
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
   await p.evaluate(()=>{window.print=()=>{document.body.dataset.calledPrint='yes';};});
   await p.getByRole('button',{name:'Print / Save as PDF'}).click();
   assert.equal(await p.locator('body').getAttribute('data-called-print'),'yes');
   const pdf=await p.pdf({format:'A4'});
   const text=execFileSync('pdftotext',['-layout','-','-'],{input:pdf,encoding:'utf8'});
   assert.match(text,/PRACTICE-01 · R2/);
   assert.match(text,/Practice tee\s+Navy\s+M\s+30/);
   assert.match(text,/Practice tee\s+Navy\s+L\s+30/);
   assert.doesNotMatch(text,/commission|FOB|Factory entry|review practice revision/i);
   const [download]=await Promise.all([p.waitForEvent('download'),p.getByRole('button',{name:'Download factory Excel'}).click()]);
   assert.equal(download.suggestedFilename(),'PRACTICE-01-R2-factory-quantities.xlsx');
   const file=path.join(scratch,width+'.xlsx');await download.saveAs(file);
   const actual=JSON.parse(execFileSync('python',['-c',excel,file],{encoding:'utf8'}));
   assert.deepEqual(actual.rows,[['PO','PRACTICE-01','Revision','R2','Practice only'],['Style','Colour','Size','Quantity','Ratio (from quantities)'],['Practice tee','Navy','M',30,1],['Practice tee','Navy','L',30,1]]);
   assert.equal(actual.sheets.length,1);
   if(process.env.VESA_CAPTURE_ROOT){
    await p.locator('#report').screenshot({path:path.join(process.env.VESA_CAPTURE_ROOT,'po-output-'+width+'.png')});
    await fs.writeFile(path.join(process.env.VESA_CAPTURE_ROOT,'po-output-'+width+'.pdf'),pdf);
   }
   await p.getByLabel('Factory quantity for size M').fill('31');
   assert.equal(await preview.count(),0);
   assert.equal(await p.getByRole('button',{name:'Download factory Excel'}).count(),0);
   await p.close();
   console.log(width+'x'+height+': keyboard activation, size mismatch gate, PDF text, reopened quantity workbook and stale output invalidation');
  }
 }finally{await browser.close();await fs.rm(scratch,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
