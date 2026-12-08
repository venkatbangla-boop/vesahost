const keys=['orderId','revision','site','sourceCheckId','quantity','practice'];
const decisions=['Not recorded','GO','HOLD','Conditional GO'];
const scopeMatches=(one,two)=>one?.practice===true&&two?.practice===true&&keys.every(key=>one[key]===two[key]);
export const maxDraftBytes=64*1024;
export function writeDraftCopy(minutes){
 if(!minutes?.scope?.practice||typeof minutes.lot!=='string'||!decisions.includes(minutes.recorded))throw Error('Review a practice meeting before downloading a draft.');
 return JSON.stringify({kind:'vesa-clean-ppm-draft',version:1,scope:Object.fromEntries(keys.map(k=>[k,minutes.scope[k]])),lot:minutes.lot,previousDecision:minutes.recorded});
}
export function readDraftCopy(text,current){
 let file;
 try{file=JSON.parse(text);}catch{throw Error('Choose a saved practice meeting draft.');}
 if(file?.kind!=='vesa-clean-ppm-draft'||file.version!==1||!scopeMatches(file.scope,current))throw Error('This draft is not for the current checked PO copy.');
 if(typeof file.lot!=='string'||!file.lot.trim()||file.lot.length>80||!decisions.includes(file.previousDecision))throw Error('The saved draft details could not be read.');
 return {lot:file.lot.trim(),previousDecision:file.previousDecision};
}
