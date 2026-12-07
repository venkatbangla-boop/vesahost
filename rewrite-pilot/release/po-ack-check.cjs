const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{const br=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
try{for(const [width,height] of [[320,820],[390,870],[844,390],[1440,900]]){
 const p=await br.newPage({viewport:{width,height}}), errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 const b=n=>p.getByRole('button',{name:n,exact:true});
 const l=n=>p.getByLabel(n,{exact:true});
 await p.goto(process.env.VESA_BASE_URL+'/order/manual.html');
 for(const [n,v] of [['PO reference','TRY-PO-02'],['Revision','R2'],['Factory site','Practice Site B']])await l(n).fill(v);
 for(const [i,size,qty] of [[1,'M','800'],[2,'L','200']]){
  if(i===2)await b('Add size row').click();
  const g=p.getByRole('group',{name:'Size row '+i});
  for(const [n,v] of [['Style','Polo'],['Colour','Navy'],['Size',size],['Buyer PO pieces',qty],['Factory pieces',qty]])await g.getByLabel(n,{exact:true}).fill(v);
 }
 await b('Check quantities').click();
 for(const [n,v] of [['Recorded by','Practice named factory'],['Evidence reference','Private practice reference'],['Evidence time','2026-12-06T10:00'],['Time entered','2026-12-06T11:00'],['Polo · Navy · M acknowledged pieces','801']])await l(n).fill(v);
 await b('Save practice acknowledgment').click();
 assert.equal(await l('Polo · Navy · M acknowledged pieces').evaluate(el=>el.validity.rangeOverflow),true);
 await p.getByText('Not recorded',{exact:true}).waitFor();
 await l('Polo · Navy · M acknowledged pieces').fill('800');
 await b('Save practice acknowledgment').click();
 await p.getByText('Partial scope recorded · practice only',{exact:true}).waitFor();
 await p.getByText(/800 of 800 pieces recorded/).waitFor();
 await p.getByText(/0 of 200 pieces recorded/).waitFor();
 await b('Save practice acknowledgment').click();
 await p.getByText(/Acknowledgment already saved for this check/).waitFor();
 await p.reload();
 await b('Open saved draft').click();
 await p.getByText('Partial scope recorded · practice only',{exact:true}).waitFor();
 await b('Preview factory sheet').click();
 assert.doesNotMatch(await p.locator('#report').textContent(),/Private practice reference|Practice named factory/);
 await l('Revision').fill('R3');await b('Check quantities').click();
 await p.getByText('Not recorded',{exact:true}).waitFor();
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
 assert.deepEqual(errors,[]);await p.close();
 console.log(width+'x'+height+': 801 refused, 800 partial, reopen, new revision blocked, factory preview omits evidence');
}}finally{await br.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
