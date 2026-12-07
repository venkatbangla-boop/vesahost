const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const base=process.env.VESA_BASE_URL;
const btn=(p,name)=>p.getByRole('button',{name,exact:true});
const fill=async(p,items)=>{for(const [n,v] of Object.entries(items))await p.getByLabel(n,{exact:true}).fill(v);};
async function order(p,site){
 await p.goto(base+'/order/manual.html');
 await fill(p,{'PO reference':'TRY-PACK','Revision':'R1','Factory site':site,Style:'Polo',Colour:'Navy',Size:'M','Buyer PO pieces':'40','Factory pieces':'40'});
 await btn(p,'Add size row').click();
 for(const [n,v] of Object.entries({Style:'Polo',Colour:'Maroon',Size:'L','Buyer PO pieces':'20','Factory pieces':'20'}))await p.getByLabel(n,{exact:true}).nth(1).fill(v);
 await btn(p,'Check quantities').click();await btn(p,'Open Packing check').click();
}
(async()=>{
 const br=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{for(const [width,height] of [[320,820],[390,870],[844,390],[1440,900]]){
  const cx=await br.newContext({viewport:{width,height}}),p=await cx.newPage();p.setDefaultTimeout(8000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base+'/packing/checked.html');
  assert.equal(await btn(p,'Check packing and loading').count(),0);
  await order(p,'Practice A');
  const box1=p.getByRole('group',{name:'Carton 1',exact:true});
  await fill(box1,{'Physical carton ID':'Navy-07','Printed carton label':'07','Carton length (cm)':'60','Carton width (cm)':'40','Carton height (cm)':'30','Gross weight (kg)':'9','Packed pieces':'45'});
  await btn(box1,'Add mixed size or style').click();
  const mixed=box1.getByRole('group',{name:'Packed line 2',exact:true});
  await mixed.getByLabel('Checked order variant').selectOption('1');
  await fill(mixed,{'Packed pieces':'5'});
  await btn(p,'Add carton').click();
  const box2=p.getByRole('group',{name:'Carton 2',exact:true});
  await fill(box2,{'Physical carton ID':'Maroon-07','Printed carton label':'07','Carton width (cm)':'40','Carton height (cm)':'30','Packed pieces':'10'});
  await box2.getByLabel('Checked order variant').selectOption('1');
  await fill(p,{'Door width (cm)':'55','Door height (cm)':'40','Payload limit (kg)':'70','Volume limit (m³)':'1'});
  await btn(p,'Check packing and loading').click();
  await p.getByText('Polo / Navy / M: +5 pieces',{exact:true}).waitFor();
  await p.getByText('Polo / Maroon / L: -5 pieces',{exact:true}).waitFor();
  await p.getByText(/Total volume unknown/).waitFor();
  await p.getByText('Unknown · 9 kg known',{exact:true}).waitFor();
  assert.equal(await p.locator('#carton-count').textContent(),'2');
  await box1.getByLabel('Packed pieces').first().fill('40');
  await fill(mixed,{'Packed pieces':'10'});
  await fill(box2,{'Carton length (cm)':'60','Gross weight (kg)':'10'});
  await btn(p,'Check packing and loading').click();
  await p.getByText('Quantities match',{exact:true}).waitFor();
  await p.getByText('0.144 m³ · Within limit',{exact:true}).waitFor();
  const pdf=execFileSync('pdftotext',['-layout','-','-'],{input:await p.pdf({format:'A4'}),encoding:'utf8'});
  assert.match(pdf,/Navy-07.*label 07.*50 pieces/);assert.match(pdf,/Maroon-07.*label 07.*10 pieces/);
  assert.match(pdf,/shipment are not confirmed/);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
  const q=await cx.newPage();await order(q,'Practice B');
  await p.getByText(/belongs to an earlier checked PO/).waitFor();
  assert.equal(await btn(p,'Print / Save as PDF').count(),0);
  assert.deepEqual(errors,[]);await cx.close();
  console.log(width+'x'+height+': checked PO, two physical cartons, independent checks, PDF, stale scope');
 }}finally{await br.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
