const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const base=process.env.VESA_BASE_URL,btn=(p,n)=>p.getByRole('button',{name:n,exact:true});
const fill=async(p,values)=>{for(const [label,value] of Object.entries(values))await p.getByLabel(label,{exact:true}).fill(value);};
const date=(d)=>'2026-10-'+d+'T12:00';
async function order(p,site,rev){
 await p.goto(base+'/order/manual.html');
 await fill(p,{'PO reference':'TRY-SAMPLE','Revision':rev,'Factory site':site,Style:'Polo',Colour:'Navy',Size:'M','Buyer PO pieces':'1000','Factory pieces':'999'});
 await btn(p,'Check quantities').click();assert.equal(await btn(p,'Open Sampling practice').count(),0);
 await fill(p,{'Factory pieces':'1000'});await btn(p,'Check quantities').click();await btn(p,'Open Sampling practice').click();
 await p.getByRole('heading',{name:'Sampling & approval practice'}).waitFor();
}
async function event(p,kind,happened,known=happened){
 await p.getByLabel('Sample event',{exact:true}).selectOption(kind);
 await fill(p,{'Happened at (UTC)':date(happened),'Evidence known at (UTC)':date(known),'Event reference':'PRIVATE-'+kind});
 await btn(p,'Save sample event').click();
}
async function review(p,effective,known){
 await fill(p,{'Events through (UTC)':date(effective),'Known through (UTC)':date(known)});
 await btn(p,'Review sample').click();
}
async function request(p,sample,spec){
 await fill(p,{'Physical sample ID':sample,'Specification revision':spec,'Requested at (UTC)':date(10),'Known at (UTC)':date(10),'Request reference':'PRIVATE-REQUEST'});
 await p.getByLabel('Style, colour and size').selectOption('0');
 await p.getByLabel('Sample type').selectOption('Pre-production');
 await btn(p,'Save sample request').click();
 await p.getByText(/Sample request saved on this device/).waitFor();
}
const doc=p=>p.pdf({format:'A4'}).then(b=>execFileSync('pdftotext',['-layout','-','-'],{input:b,encoding:'utf8'}));
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});try{
 for(const [width,height] of [[320,820],[390,870],[844,390],[1440,900]]){
  const cx=await browser.newContext({viewport:{width,height}}),p=await cx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base+'/sampling/checked.html');assert.equal(await btn(p,'Review sample').count(),0);
  await order(p,'North Practice','R1');
  await request(p,'PPS-1','V1');
  await event(p,'Dispatched',11);await p.getByText(/Sample event saved/).waitFor();
  await event(p,'Received',13);await p.getByText(/Sample event saved/).waitFor();
  await event(p,'Sample approved in practice',12,13);
  await p.getByText('This event must be after the earlier event in UTC.',{exact:true}).waitFor();
  await event(p,'Sample approved in practice',15,16);await p.getByText(/Sample event saved/).waitFor();
  await review(p,14,20);
  await p.locator('#status').filter({hasText:/^Received$/}).waitFor();
  assert.equal(await p.locator('#events li').count(),3);
  assert.equal(await btn(p,'Print / Save as PDF').count(),0);
  await btn(p,'Freeze this report').click();await p.getByText('Frozen report 1',{exact:true}).waitFor();
  const before=await doc(p);assert.match(before,/Events through 2026-10-14/);assert.doesNotMatch(before,/Sample approved in practice|PRIVATE-/);
  await review(p,16,15);await p.locator('#status').filter({hasText:/^Received$/}).waitFor();
  await review(p,20,20);await p.locator('#status').filter({hasText:/^Sample approved in practice$/}).waitFor();
  await btn(p,'Freeze this report').click();await p.getByText('Frozen report 2',{exact:true}).waitFor();
  if(process.env.VESA_SCREENSHOT_DIR&&[390,1440].includes(width))await p.screenshot({path:process.env.VESA_SCREENSHOT_DIR+'/sampling-linked-'+width+'.png',fullPage:true});
  assert.equal(await p.getByLabel('Events through (UTC)',{exact:true}).inputValue(),date(20));
  const accepted=await doc(p);assert.match(accepted,/Sample approved in practice/);assert.match(accepted,/No authenticated buyer approval or production release/);assert.doesNotMatch(accepted,/PRIVATE-|Freeze this report/);
  const preview=async name=>{
   const href=await p.getByRole('link',{name,exact:true}).evaluate(a=>a.href),event=p.waitForEvent('popup');
   await p.evaluate(url=>open(url,'_blank'),href);return event;
  };
  const tna=await preview('View current sample in T&A'),ppm=await preview('View current sample in PPM');
  for(const page of [tna,ppm]){
   await page.locator('#sample-status').filter({hasText:/^Sample approved in practice$/}).waitFor();
   assert.match(await page.locator('#sample-context-summary').textContent(),/PPS-1.*Spec V1/);
   assert.doesNotMatch(await page.locator('#sample-context-summary').textContent(),/PRIVATE-/);
  }
  assert.equal(await btn(ppm,'Review readiness').count(),0);
  await btn(tna,'Build draft plan').click();const milestones=await tna.locator('#milestones').textContent();
  if(process.env.VESA_SCREENSHOT_DIR&&[390,1440].includes(width))await ppm.locator('#sample-context').screenshot({path:process.env.VESA_SCREENSHOT_DIR+'/sample-context-'+width+'.png'});
  await event(p,'Approval withdrawn',17);await p.getByText(/Sample event saved/).waitFor();
  for(const page of [tna,ppm]){
   await page.locator('#sample-status').filter({hasText:/^Approval withdrawn$/}).waitFor();
   assert.match(await page.locator('#sample-context-summary').textContent(),/Newer evidence/);
  }
  assert.equal(await tna.locator('#milestones').textContent(),milestones);
  await review(p,20,20);await p.locator('#status').filter({hasText:/^Approval withdrawn$/}).waitFor();
  await p.reload();await p.getByLabel('Frozen sample reports').selectOption('2');await btn(p,'Open frozen report').click();
  await p.locator('#status').filter({hasText:/^Sample approved in practice$/}).waitFor();
  assert.doesNotMatch(await doc(p),/Approval withdrawn|PRIVATE-/);
  await p.getByText('New sample request',{exact:true}).click();await request(p,'PPS-2','V2');
  for(const page of [tna,ppm]){
   await page.getByText(/newer physical sample replaces this reference/).waitFor();
   assert.equal(await page.locator('#sample-context-summary').textContent(),'');
  }
  const pending=await preview('View current sample in PPM');
  await pending.locator('#sample-status').filter({hasText:/^Request recorded$/}).waitFor();
  assert.match(await pending.locator('#sample-context-summary').textContent(),/Spec V2/);
  assert.equal(await btn(pending,'Review readiness').count(),0);
  await review(p,20,20);await p.locator('#status').filter({hasText:/^Request recorded$/}).waitFor();
  assert.equal(await p.locator('#events li').count(),1);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
  const q=await cx.newPage();await order(q,'South Practice','R2');
  await pending.getByText('Open Sampling for the current checked PO.',{exact:true}).waitFor();
  await p.getByText(/samples belong to an earlier checked PO/).waitFor();assert.equal(await btn(p,'Open frozen report').count(),0);
  assert.deepEqual(errors,[]);await cx.close();
  console.log(width+'x'+height+': current T&A/PPM sample context, withdrawal, stale V1, frozen PDF');
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
