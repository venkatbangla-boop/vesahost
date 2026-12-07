const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const br=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{for(const [width,height] of [[320,820],[390,870],[844,390],[1440,900]]){
  const p=await br.newPage({viewport:{width,height}}), errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const button=n=>p.getByRole('button',{name:n,exact:true});
  await p.goto(process.env.VESA_BASE_URL+'/order/');
  for(const size of ['M','L'])await p.getByLabel('Factory quantity for size '+size).fill('30');
  for(const name of ['Check order','Save checked copy','Open T&A draft','Build draft plan','Save plan copy'])await button(name).click();
  await p.getByText('Plan copy saved in this browser.',{exact:true}).waitFor();
  const before=await p.locator('#status').textContent();
  await p.getByLabel('Trial daily output (pieces)').fill('60');
  await button('Compare sewing capacity').click();
  await button('Save recovery proposal').click();
  await p.getByText('Recovery proposal saved on this device. Plan unchanged.',{exact:true}).waitFor();
  await p.locator('#saved-proposals').getByText(/Matches current forecast · Trial 60/).waitFor();
  assert.equal(await p.locator('#status').textContent(),before);
  await p.reload();
  await p.locator('#saved-proposals').getByText(/Earlier forecast.*Capacity not booked/).waitFor();
  await button('Open plan copy 1').click();
  await p.locator('#saved-proposals').getByText(/Matches current forecast/).waitFor();
  await p.getByLabel('Sewing output (pieces per workday)').fill('40');
  await p.locator('#saved-proposals').getByText(/Earlier forecast/).waitFor();
  await button('Build draft plan').click();
  await p.locator('#saved-proposals').getByText(/Earlier forecast/).waitFor();
  assert.equal(await button('Save recovery proposal').count(),0);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
  assert.deepEqual(errors,[]);await p.close();
  console.log(width+'x'+height+': recovery saved independently, reopened, stale basis labelled, plan unchanged');
 }}finally{await br.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
