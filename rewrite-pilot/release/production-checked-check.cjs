const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const base=process.env.VESA_BASE_URL,btn=(p,name)=>p.getByRole('button',{name,exact:true});
const fill=async(p,values)=>{for(const [label,value] of Object.entries(values))await p.getByLabel(label,{exact:true}).fill(value);};
const metric=(p,name)=>p.locator('dt').getByText(name,{exact:true}).locator('xpath=following-sibling::dd[1]').textContent();
async function makePO(p,site,rev='R1'){
 await p.goto(base+'/order/manual.html');
 await fill(p,{'PO reference':'TRY-PRODUCTION','Revision':rev,'Factory site':site,Style:'Polo',Colour:'Navy',Size:'M','Buyer PO pieces':'60','Factory pieces':'59'});
 await btn(p,'Check quantities').click();assert.equal(await btn(p,'Open Production Tracker').count(),0);
 await fill(p,{'Factory pieces':'60'});await btn(p,'Check quantities').click();await btn(p,'Open Production Tracker').click();
 await p.getByRole('heading',{name:'Production movement practice'}).waitFor();
}
function pdf(p){return p.pdf({format:'A4'}).then(b=>execFileSync('pdftotext',['-layout','-','-'],{input:b,encoding:'utf8'}));}
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});try{
 for(const [width,height] of [[320,820],[390,870],[844,390],[1440,900]]){
  const cx=await browser.newContext({viewport:{width,height}}),p=await cx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base+'/production/checked.html');
  assert.equal(await btn(p,'Review movement').count(),0);
  await makePO(p,'Practice North');
  await fill(p,{'Lot':'LOT-A','Production line':'Line 1','Transfer reference':'T-1','Planned pieces':'15','Source reference':'PRIVATE-TICKET-R1','Sending date and time':'2026-12-06T23:50','Receiving date and time':'2026-12-07T08:00','Pieces available at cutting':'15','Pieces reported sent':'15','Pieces reported received':'20','Good pieces reported':'19','Rejected pieces':'1'});
  await p.getByLabel('Style, colour and size',{exact:true}).selectOption('0');
  await p.getByLabel('Sending shift',{exact:true}).selectOption('Night');
  await p.getByLabel('Sending time zone',{exact:true}).selectOption('+06:00');
  await p.getByLabel('Receiving time zone',{exact:true}).selectOption('+06:00');
  await btn(p,'Review movement').click();
  await p.getByText('Review: 5 pieces not matched',{exact:true}).waitFor();
  assert.equal(await metric(p,'Cutting balance'),'0');assert.equal(await metric(p,'Sewing balance'),'0');
  assert.equal(await btn(p,'Print / Save as PDF').count(),0);
  await btn(p,'Save observation').click();await p.getByText('Observation saved.',{exact:true}).waitFor();
  const first=await p.getByLabel('Saved movements').inputValue();
  const preview=async name=>{
   const href=await p.getByRole('link',{name,exact:true}).evaluate(a=>a.href),event=p.waitForEvent('popup');
   await p.evaluate(url=>open(url,'_blank'),href);return event;
  };
  const tna=await preview('View movement in T&A');
  await tna.getByText('Review: 5 pieces not matched',{exact:true}).waitFor();
  await tna.getByLabel('Sewing output (pieces per workday)').fill('30');
  await btn(tna,'Build draft plan').click();const milestones=await tna.locator('#milestones').textContent();
  const packing=await preview('View movement in Packing');
  await packing.getByText('Review: 5 pieces not matched',{exact:true}).waitFor();
  await fill(packing,{'Physical carton ID':'CARTON-A','Packed pieces':'60','Door width (cm)':'80','Door height (cm)':'70','Payload limit (kg)':'60','Volume limit (m³)':'1'});
  await btn(packing,'Check packing and loading').click();
  await packing.getByText('Quantities match',{exact:true}).waitFor();
  const companionPdf=await pdf(packing);assert.doesNotMatch(companionPdf,/Production movement|5 pieces not matched|PRIVATE-TICKET/);
  if(process.env.VESA_SCREENSHOT_DIR&&[390,1440].includes(width))await tna.locator('#movement-context').screenshot({path:process.env.VESA_SCREENSHOT_DIR+'/production-context-'+width+'.png'});
  const earlier=await pdf(p);assert.match(earlier,/5 pieces not matched/);assert.doesNotMatch(earlier,/PRIVATE-TICKET-R1|Correct current observation/);
  if(process.env.VESA_SCREENSHOT_DIR&&[390,1440].includes(width))await p.screenshot({path:process.env.VESA_SCREENSHOT_DIR+'/production-linked-'+width+'.png',fullPage:true});
  await p.reload();await btn(p,'Open movement').click();await p.getByText('Current saved observation',{exact:true}).waitFor();
  await btn(p,'Correct current observation').click();
  assert.equal(await p.getByLabel('Transfer reference',{exact:true}).isDisabled(),true);
  await fill(p,{'Pieces reported received':'15','Good pieces reported':'14','Source reference':'PRIVATE-TICKET-R2','Receiving date and time':'2026-12-06T23:40'});
  await btn(p,'Review movement').click();await p.getByText('Receipt cannot precede the sending event.',{exact:true}).waitFor();
  await fill(p,{'Receiving date and time':'2026-12-07T08:00'});
  await btn(p,'Review movement').click();await p.getByText('Reported quantities match',{exact:true}).waitFor();
  assert.equal(await metric(p,'Release'),'Not authorised');
  await btn(p,'Save observation').click();await p.getByText(/Correction saved/).waitFor();
  const current=await pdf(p);assert.match(current,/Reported quantities match/);assert.match(current,/Not authorised/);assert.doesNotMatch(current,/PRIVATE-TICKET/);
  for(const page of [tna,packing]){
   await page.getByText(/A newer observation replaces this one/).waitFor();
   assert.equal(await page.locator('#movement-summary').textContent(),'');
  }
  assert.equal(await tna.locator('#milestones').textContent(),milestones);
  await packing.getByText('Quantities match',{exact:true}).waitFor();
  const corrected=await preview('View movement in Packing');
  await corrected.getByText('Reported quantities match',{exact:true}).waitFor();
  assert.match(await corrected.locator('#movement-summary').textContent(),/15 sent, 15 received.*transfer not verified/);
  await p.getByLabel('Saved movements').selectOption(first);await btn(p,'Open movement').click();
  await p.getByText('Earlier saved observation · history only',{exact:true}).waitFor();
  await p.getByText('Review: 5 pieces not matched',{exact:true}).waitFor();assert.equal(await btn(p,'Correct current observation').count(),0);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
  const q=await cx.newPage();await makePO(q,'Practice South','R2');
  await corrected.getByText('Open Production Tracker for the current checked PO.',{exact:true}).waitFor();
  await p.getByText(/belongs to an earlier checked PO/).waitFor();assert.equal(await btn(p,'Print / Save as PDF').count(),0);
  assert.deepEqual(errors,[]);await cx.close();console.log(width+'x'+height+': Production → T&A / Packing, read-only correction context and redacted PDF');
 }
}finally{await browser.close()}})().catch(error=>{console.error(error);process.exitCode=1;});
