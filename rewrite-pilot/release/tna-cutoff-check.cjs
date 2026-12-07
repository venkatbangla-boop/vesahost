const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const base=process.env.VESA_BASE_URL;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{for(const [width,height] of [[320,820],[390,870],[844,390],[1440,900]]){
  const p=await browser.newPage({viewport:{width,height}}), errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const button=(n)=>p.getByRole('button',{name:n,exact:true});
  const label=(n)=>p.getByLabel(n,{exact:true});
  const fill=async(o)=>{for(const [k,v] of Object.entries(o))await label(k).fill(v);};
  await p.goto(base+'/order/');
  await fill({'Factory quantity for size M':'30','Factory quantity for size L':'30'});
  for(const name of ['Check order','Save checked copy','Open T&A draft','Build draft plan'])await button(name).click();
  await button('Review shipment cutoffs').click();
  await p.getByText('Enter a practice booking reference.',{exact:true}).waitFor();
  await fill({'Practice booking':'Practice A','Review as of':'2026-12-07T19:00'});
  for(const [name,kind,due,actual] of [['Port gate-in','gateIn','18:00','15:00'],['VGM acceptance','vgm','12:00','14:00']]){
   await label('Cutoff to set').selectOption(kind);
   await fill({'Deadline':'2026-12-07T'+due});
   await button('Save practice cutoff').click();
   await label('Evidence for').selectOption(kind);
   await label('Evidence status').selectOption('Accepted');
   await fill({'Event time':'2026-12-07T'+actual,'Time recorded':'2026-12-07T'+actual,'Practice evidence reference':'Practice reference not exported'});
   await button('Add practice evidence').click();
   await p.locator('#cutoff-rows').getByText(new RegExp(name+': Accepted '+(kind==='vgm'?'late':'on time'))).waitFor();
  }
  await fill({'Review as of':'2026-12-07T13:00'});
  await button('Review shipment cutoffs').click();
  await p.locator('#cutoff-rows').getByText(/VGM acceptance: Cutoff passed · no evidence/).waitFor();
  await p.reload();
  await button('Build draft plan').click();
  await fill({'Practice booking':'Practice B','Review as of':'2026-12-07T19:00'});
  await button('Review shipment cutoffs').click();
  await p.locator('#cutoff-rows').getByText(/VGM acceptance: Cutoff unknown/).waitFor();
  await fill({'Practice booking':'Practice A'});
  await button('Review shipment cutoffs').click();
  await p.locator('#cutoff-rows').getByText(/VGM acceptance: Accepted late/).waitFor();
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
  await button('Preview plan report').click();
  await p.locator('#report-cutoffs').getByText(/VGM acceptance: Accepted late/).waitFor();
  const pdf=await p.pdf({format:'A4'});
  const txt=execFileSync('pdftotext',['-layout','-','-'],{input:pdf,encoding:'utf8'});
  assert.match(txt,/VGM acceptance: Accepted late/);assert.match(txt,/Port gate-in: Accepted on time/);
  assert.match(txt,/Departure not verified/);assert.doesNotMatch(txt,/Practice reference not exported/);
  if(process.env.VESA_CAPTURE_ROOT)await p.locator('#report-cutoffs').screenshot({path:process.env.VESA_CAPTURE_ROOT+'/cutoff-report-'+width+'.png'});
  assert.deepEqual(errors,[]);await p.close();
  console.log(width+'x'+height+': cutoffs kept separate, historical review, booking isolation, local reopen and PDF readback pass');
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
