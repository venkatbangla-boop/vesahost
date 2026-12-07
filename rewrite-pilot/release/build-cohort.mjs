import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile,lstat} from 'node:fs/promises';
import {dirname,resolve,relative,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const base=fileURLToPath(new URL('../',import.meta.url));
const output=process.argv[2]?resolve(process.argv[2]):null;
if(!output||output===resolve(base)||relative(base,output).split(sep)[0]!=='..')throw Error('Choose a new output directory outside the source.');
try{await lstat(output);throw Error('Output path already exists. Choose a new directory.');}catch(error){if(error.code!=='ENOENT')throw error;}
const groups={
 order:['index.html','pilot.css','screen.mjs','order.mjs','snapshot.mjs','practice.mjs','factory-xlsx.mjs','read-xlsx.mjs','ratio.mjs','backup.mjs'],
 tna:['index.html','progress.css','screen.mjs','plan.mjs','progress.mjs','copies.mjs'],
 ppm:['index.html','print.css','screen.mjs','minutes.mjs','minutes-store.mjs','readiness.mjs','draft-copy.mjs'],
 workbook:['zip.mjs']
};
const files=Object.entries(groups).flatMap(([app,names])=>names.map(name=>[app+'/'+name,app+'/'+name]));
files.push(['release/group-launcher.html','launcher/index.html']);
const manifest={profile:'vesa-order-to-production-practice',files:{}};
for(const [input,to] of files){
 const bytes=await readFile(resolve(base,input)),dest=resolve(output,to);
 await mkdir(dirname(dest),{recursive:true});await writeFile(dest,bytes,{flag:'wx'});
 manifest.files[to]=createHash('sha256').update(bytes).digest('hex');
}
await writeFile(resolve(output,'build-manifest.json'),JSON.stringify(manifest,null,2)+'\n',{flag:'wx'});
console.log(Object.keys(manifest.files).length+' isolated runtime files built for acceptance.');
