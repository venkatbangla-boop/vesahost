const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.VESA_BASE_URL;
const btn=(p,n)=>p.getByRole('button',{name:n,exact:true});
const search=p=>p.getByLabel('Search apps',{exact:true});
async function find(p,text,app){
 await search(p).fill(text);await p.getByRole('status').getByText('1 app',{exact:true}).waitFor();
 assert.equal(await p.locator('#apps article').count(),1);
 assert.equal(await p.locator('#apps article').getAttribute('data-app'),app);
}
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});try{
 for(const [width,height] of [[320,820],[390,870],[844,390],[1440,900]]){
  const cx=await browser.newContext({viewport:{width,height}});const p=await cx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base+'/');await p.getByRole('heading',{name:'App Centre',exact:true}).waitFor();
  await p.getByRole('status').getByText('21 apps',{exact:true}).waitFor();
  assert.equal(await p.locator('#apps article').count(),21);
  assert.equal(await p.getByRole('link',{name:/login|admin|order and commission/i}).count(),0);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
  const links=await p.locator('#apps article a').evaluateAll(xs=>xs.map(el=>el.href));
  assert.equal(new Set(links).size,21);
  if([390,1440].includes(width)&&process.env.VESA_SCREENSHOT_DIR)await p.screenshot({path:process.env.VESA_SCREENSHOT_DIR+'/launcher-full-'+width+'.png',fullPage:true});
  for(const [text,id] of [['PO schedule','tna'],['order dates and plan an order','tna'],['ஆர்டர் தேதிகள்','tna'],['PO vs packing list','packing'],['பேக்கிங் லிஸ்ட் ஒப்பீடு','packing'],['packing list','shipment'],['verify cartons','inspection'],['print inspection report','inspection']])await find(p,text,id);
  await search(p).fill('nothing matches xyz');await p.getByRole('heading',{name:'No matching apps'}).waitFor();await btn(p,'Show all apps').click();
  assert.equal(await p.locator('#apps article').count(),21);
  await p.getByLabel('Category',{exact:true}).selectOption({label:'Games'});
  await p.getByRole('status').getByText('1 app',{exact:true}).waitFor();
  assert.equal(await p.locator('#apps article').getAttribute('data-app'),'chess');
  await btn(p,'Clear').click();await find(p,'PO vs packing list','packing');
  await search(p).press('Enter');assert.equal(await p.evaluate(()=>document.activeElement.textContent),'Open PO vs Packing List Check');
  await p.getByRole('link',{name:'Open PO vs Packing List Check',exact:true}).press('Enter');
  await p.waitForURL('**/packing/checked.html');
  await p.getByText(/Open a checked practice PO first/i).waitFor();
  await p.getByRole('link',{name:'App Centre',exact:true}).click();
  assert.equal(await search(p).inputValue(),'PO vs packing list');
  await p.getByRole('status').getByText('1 app',{exact:true}).waitFor();
  await find(p,'PO schedule','tna');await p.getByRole('link',{name:'Open Time & Action',exact:true}).click();
  await p.getByRole('heading',{name:'Plan an order',exact:true}).waitFor();await p.goBack();
  assert.equal(await search(p).inputValue(),'PO schedule');
  await btn(p,'Clear').click();assert.equal(await p.locator('#apps article').count(),21);
  for(const href of links){
   assert.equal((await p.goto(href)).status(),200);
   assert.equal(await p.locator('main a[href="../launcher/"]').count(),1,href);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width,href);
  }
  assert.deepEqual(errors,[]);await cx.close();console.log(width+'x'+height+': 21 entries, English/Tamil intent, keyboard, guard, browser Back and explicit return, no overflow');
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
