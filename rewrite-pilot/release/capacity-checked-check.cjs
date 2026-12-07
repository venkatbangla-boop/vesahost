const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const base=process.env.VESA_BASE_URL;
const btn=(p,name)=>p.getByRole('button',{name,exact:true});
const fill=async(p,values)=>{for(const [label,value] of Object.entries(values))await p.getByLabel(label,{exact:true}).fill(value);};
const measure=(p,name)=>p.locator('dt').getByText(name,{exact:true}).locator('xpath=following-sibling::dd[1]').textContent();
async function plan(p,site){
 await p.goto(base+'/order/manual.html');
 await fill(p,{'PO reference':'TRY-CAPACITY','Revision':'R1','Factory site':site,Style:'Polo',Colour:'Navy',Size:'M','Buyer PO pieces':'30000','Factory pieces':'29999'});
 await btn(p,'Check quantities').click();assert.equal(await btn(p,'Open Capacity check').count(),0);
 await fill(p,{'Factory pieces':'30000'});
 await btn(p,'Check quantities').click();await btn(p,'Open Capacity check').click();
 await p.getByRole('heading',{name:'Factory capacity practice'}).waitFor();
}
async function enter(p,rate){
 await fill(p,{'Production line':'Line 2','Window start date':'2026-12-07','Pieces per 480 working minutes':String(rate),'Rate reference':'PRIVATE-RATE-SOURCE-1'});
 await p.getByLabel('Rate basis',{exact:true}).selectOption('Reviewed in practice');
 await btn(p,'Set Mon–Fri to 480 min').click();
}
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});try{
 for(const [width,height] of [[320,820],[390,870],[844,390],[1440,900]]){
  const cx=await browser.newContext({viewport:{width,height}}),p=await cx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base+'/capacity/checked.html');assert.equal(await btn(p,'Check capacity').count(),0);
  await plan(p,'Demo North');
  await enter(p,10000);await btn(p,'Check capacity').click();
  assert.equal(await measure(p,'Capacity (pieces)'),'50,000');assert.equal(await measure(p,'Remaining (pieces)'),'Unknown');
  assert.equal(await btn(p,'Save proposal').count(),0);
  await p.getByLabel('Existing commitments reviewed for this practice window').check();
  await btn(p,'Check capacity').click();assert.equal(await measure(p,'Remaining (pieces)'),'50,000');
  await btn(p,'Save proposal').click();await p.getByText('Proposal 1 saved. No capacity booked.',{exact:true}).waitFor();
  await p.reload();await btn(p,'Open proposal').click();
  assert.equal(await measure(p,'Remaining (pieces)'),'50,000');assert.equal(await measure(p,'Booking'),'Not booked');
  await btn(p,'Check capacity').click();await btn(p,'Save proposal').click();
  await p.getByText('Proposal 2 saved. No capacity booked.',{exact:true}).waitFor();
  assert.equal(await measure(p,'Remaining (pieces)'),'50,000');
  await p.getByText('Edit daily entries · 5 working days',{exact:true}).click();
  for(let i=7;i<=9;i++)await p.getByRole('group',{name:'2026-12-0'+i,exact:true}).getByLabel('Listed pieces',{exact:true}).fill('10000');
  await btn(p,'Check capacity').click();assert.equal(await measure(p,'Remaining (pieces)'),'20,000');
  assert.equal(await measure(p,'Shortfall (pieces)'),'10,000');assert.equal(await measure(p,'Requested pieces'),'30,000');
  assert.equal(await btn(p,'Save proposal').count(),0);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
  if(process.env.VESA_SCREENSHOT_DIR&&[390,1440].includes(width))await p.screenshot({path:process.env.VESA_SCREENSHOT_DIR+'/capacity-linked-'+width+'.png',fullPage:true});
  const pdf=execFileSync('pdftotext',['-layout','-','-'],{input:await p.pdf({format:'A4'}),encoding:'utf8'});
  assert.match(pdf,/Short by 10,000 pieces/);assert.match(pdf,/Not booked/);
  assert.doesNotMatch(pdf,/PRIVATE-RATE-SOURCE-1|Save proposal|Back to Purchase Order/);
  await p.getByRole('group',{name:'2026-12-10',exact:true}).getByLabel('Downtime min',{exact:true}).fill('120');
  await btn(p,'Check capacity').click();assert.equal(await measure(p,'Capacity (pieces)'),'47,500');
  assert.equal(await measure(p,'Remaining (pieces)'),'17,500');
  const q=await cx.newPage();await plan(q,'Demo South');
  await p.getByText(/proposal belongs to an earlier checked PO/).waitFor();
  assert.equal(await btn(p,'Print / Save as PDF').count(),0);
  assert.deepEqual(errors,[]);await cx.close();
  console.log(width+'x'+height+': checked PO, 50k/20k/10k, downtime, immutable proposals, redacted PDF and stale site');
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
