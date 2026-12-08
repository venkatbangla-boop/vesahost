const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const base=process.env.VESA_BASE_URL;
const btn=(p,n)=>p.getByRole('button',{name:n,exact:true});
const fill=async(p,values)=>{for(const [name,value] of Object.entries(values))await p.getByLabel(name,{exact:true}).fill(value);};
async function order(p,revision,go){
 await p.goto(base+'/order/manual.html');
 await fill(p,{'PO reference':'TRY-TECH-REF','Revision':revision,'Factory site':'North Practice',Style:'Polo',Colour:'Navy',Size:'M','Buyer PO pieces':'60','Factory pieces':'60'});
 await btn(p,'Check quantities').click();await btn(p,go).click();
}
async function freeze(p,spec){
 await fill(p,{'Specification revision':spec,'Revision date':'2026-12-08','Private review reference':'PRIVATE-TECH-HANDOFF'});
 await btn(p,'Review specification').click();await btn(p,'Freeze specification').click();
 await p.getByText('Frozen copy '+(spec==='TECH-V1'?1:2),{exact:true}).waitFor();
}
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});try{
 for(const [width,height] of [[320,820],[390,870],[844,390],[1440,900]]){
  const cx=await browser.newContext({viewport:{width,height}});const [tech,mat,sam,next]=await Promise.all(Array.from({length:4},()=>cx.newPage()));const errors=[];
  for(const page of [tech,mat,sam,next])page.on('pageerror',e=>errors.push(e.message));
  await order(tech,'R1','Open Tech Pack');await tech.getByLabel('Style, colour and size').selectOption('0');
  await tech.getByLabel('Specification state').selectOption('Reviewed in practice');
  await fill(tech,{'Measurement point':'Chest','Target':'51','Below target tolerance':'0.5','Above target tolerance':'0.5'});
  await btn(tech,'Add measurement').click();
  const session=await tech.evaluate(()=>Object.entries(sessionStorage));
  for(const [page,app] of [[mat,'materials'],[sam,'sampling']]){
   await page.addInitScript(data=>{for(const [k,v] of data)sessionStorage.setItem(k,v);},session);
   await page.goto(base+'/'+app+'/checked.html');
   assert.equal(await page.locator('#tech-context').isVisible(),false);
   await page.getByLabel('Style, colour and size').selectOption('0');
   await page.getByText('No frozen Tech Pack for this variant.',{exact:true}).waitFor();
  }
  await fill(mat,{'Current BOM revision':'BOM-DO-NOT-CHANGE','Required quantity':'300'});
  await fill(sam,{'Specification revision':'SPEC-DO-NOT-CHANGE'});
  for(const rev of ['TECH-V1','TECH-V2']){
   await freeze(tech,rev);
   for(const page of [mat,sam]){
    await page.getByText(new RegExp('Tech Pack reference: '+rev)).waitFor();
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
    const pdf=await page.pdf({format:'A4'});
    const pdfText=execFileSync('pdftotext',['-layout','-','-'],{input:pdf,encoding:'utf8'});
    assert.doesNotMatch(pdfText,/Tech Pack reference|PRIVATE-TECH-HANDOFF/);
   }
   assert.equal(await mat.locator('#bom').inputValue(),'BOM-DO-NOT-CHANGE');
   assert.equal(await mat.locator('#required').inputValue(),'300');
   assert.equal(await sam.locator('#spec').inputValue(),'SPEC-DO-NOT-CHANGE');
  }
  if(process.env.VESA_SCREENSHOT_DIR&&[390,1440].includes(width))for(const [n,p] of [['materials',mat],['sampling',sam]])await p.screenshot({path:process.env.VESA_SCREENSHOT_DIR+'/tech-reference-'+n+'-'+width+'.png'});
  await order(next,'R2','Open Tech Pack');
  for(const page of [mat,sam]){await page.getByText(/earlier (checked )?PO/).waitFor();assert.equal(await page.locator('#tech-context').isVisible(),false);}
  assert.deepEqual(errors,[]);await cx.close();
  console.log(width+'x'+height+': latest exact Tech Pack context, no copied fields or PDF leakage, retired on new PO');
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
