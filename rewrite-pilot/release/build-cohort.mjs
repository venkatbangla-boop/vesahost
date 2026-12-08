import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile,lstat} from 'node:fs/promises';
import {dirname,resolve,relative,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const base=fileURLToPath(new URL('../',import.meta.url));
const output=process.argv[2]?resolve(process.argv[2]):null;
if(!output||output===resolve(base)||relative(base,output).split(sep)[0]!=='..')throw Error('Choose a new output directory outside the source.');
try{await lstat(output);throw Error('Output path already exists. Choose a new directory.');}catch(error){if(error.code!=='ENOENT')throw error;}
const groups={
 order:['index.html','pilot.css','screen.mjs','order.mjs','snapshot.mjs','practice.mjs','factory-xlsx.mjs','read-xlsx.mjs','ratio.mjs','backup.mjs','manual.html','manual.css','manual.mjs','manual-screen.mjs','manual-handoff.mjs','acknowledgment.mjs'],
 tna:['index.html','progress.css','screen.mjs','plan.mjs','progress.mjs','copies.mjs','cutoffs.mjs','cutoff-panel.mjs','recovery-copies.mjs','freight-compare.mjs','capacity-context.mjs'],
 ppm:['index.html','print.css','screen.mjs','minutes.mjs','minutes-store.mjs','readiness.mjs','draft-copy.mjs','lots.mjs','lot-panel.mjs','lot-copies.mjs'],
 packing:['checked.html','checked-screen.mjs','checked-copies.mjs','checked.mjs','workbook.mjs','check.mjs','packing.css','shipment-transfer.mjs'],
 tech:['checked.html','checked.css','checked-screen.mjs','checked.mjs','checked-copies.mjs','spec-workbook.mjs','reference.mjs'],
 sampling:['checked.html','checked.css','checked-screen.mjs','checked.mjs','sample-ledger.mjs','to-workflow.mjs','workflow-context.mjs'],
 materials:['checked.html','checked.css','checked-screen.mjs','checked.mjs','checked-copies.mjs','to-workflow.mjs','workflow-context.mjs'],
 production:['checked.html','checked.css','checked-screen.mjs','checked.mjs','movement-journal.mjs','to-workflow.mjs','movement-context.mjs'],
 capacity:['checked.html','checked.css','checked-screen.mjs','checked.mjs','checked-copies.mjs','to-plan.mjs'],
 inspection:['checked.html','checked.css','checked-screen.mjs','checked.mjs','review.mjs','carton-journal.mjs'],
 shipment:['checked.html','checked-screen.mjs','checked.mjs','checked.css','draft-copies.mjs','evidence.mjs','inspection-context.mjs'],
 costing:['checked.html','checked.css','checked-screen.mjs','checked.mjs','calculate.mjs','factory-quote.mjs'],
 supplier:['checked.html','checked.css','checked.mjs','checked-screen.mjs','compare.mjs','summary-workbook.mjs'],
 development:['checked.html','checked.css','checked.mjs','checked-screen.mjs','board.mjs','concept-workbook.mjs'],
 artwork:['checked.html','checked.css','checked.mjs','checked-screen.mjs','review.mjs','checked-workbook.mjs'],
 vendor:['checked.html','checked.css','evidence.mjs','checked-screen.mjs','checked-workbook.mjs'],
 freight:['checked.html','checked.css','checked.mjs','checked-screen.mjs','quotes.mjs','checked-workbook.mjs'],
 payment:['checked.html','checked.css','checked.mjs','checked-screen.mjs','checked-workbook.mjs'],
 claims:['checked.html','checked.css','checked.mjs','checked-screen.mjs','checked-workbook.mjs'],
 crm:['checked.html','checked.css','checked.mjs','checked-screen.mjs','checked-workbook.mjs'],
 chess:['index.html','chess.css','game.mjs','screen.mjs','match-store.mjs'],
 launcher:['catalogue.css','catalogue.mjs'],
 workbook:['zip.mjs']
};
const files=Object.entries(groups).flatMap(([app,names])=>names.map(name=>[app+'/'+name,app+'/'+name]));
files.push(['release/group-launcher.html','launcher/index.html']);
const manifest={profile:'vesa-order-to-production-practice',files:{}};
for(const [input,to] of files){
 let bytes=await readFile(resolve(base,input));const dest=resolve(output,to);
 if(to.endsWith('.html')&&!to.startsWith('launcher/')){
  let html=bytes.toString('utf8');
  if(!html.includes('href="../launcher/"')){
   const link='<a class="return-app-centre" href="../launcher/">App Centre</a>';
   html=html.replace('</head>','<style>.return-app-centre{display:inline-flex;align-items:center;min-height:44px;margin:.15rem .65rem;font:700 .84rem system-ui;color:#173e54;text-underline-offset:.14em}@media print{.return-app-centre{display:none!important}}</style></head>');
   html=html.replace(/<main[^>]*>/,match=>match+'<p class="return-app-centre-wrap" style="grid-column:1/-1;margin:0">'+link+'</p>');
  }
  bytes=Buffer.from(html);
 }
 await mkdir(dirname(dest),{recursive:true});await writeFile(dest,bytes,{flag:'wx'});
 manifest.files[to]=createHash('sha256').update(bytes).digest('hex');
}
const landing=await readFile(resolve(base,'release/group-launcher.html'),'utf8');
const entry=landing.replaceAll('href="../','href="./').replaceAll('src="../','src="./');
await writeFile(resolve(output,'index.html'),entry,{flag:'wx'});
manifest.files['index.html']=createHash('sha256').update(entry).digest('hex');
await writeFile(resolve(output,'.nojekyll'),' ',{flag:'wx'});
manifest.files['.nojekyll']=createHash('sha256').update(' ').digest('hex');
await writeFile(resolve(output,'build-manifest.json'),JSON.stringify(manifest,null,2)+'\n',{flag:'wx'});
console.log(Object.keys(manifest.files).length+' isolated runtime files built for acceptance.');
