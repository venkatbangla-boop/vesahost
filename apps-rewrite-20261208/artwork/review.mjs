const keys=['buyer','orderId','poRevision','style','colour','size','artworkRevision'];
const matches=(one,two)=>keys.every(key=>typeof one?.[key]==='string'&&one[key]&&one[key]===two?.[key]);
export function validCheckDigit(code){
 if(typeof code!=='string'||!/^\d+$/.test(code)||![8,12,13,14].includes(code.length)||/^0+$/.test(code))return false;
 const sum=Array.from(code.slice(0,-1)).reverse().reduce((n,d,i)=>n+Number(d)*(i%2?1:3),0);
 return (10-sum%10)%10===Number(code.at(-1));
}
function status(sources,scope,code,at){
 const matching=sources.filter(record=>matches(scope,record.scope)&&record.code===code&&Number.isFinite(Date.parse(record.at))&&Date.parse(record.at)<=at);
 matching.sort((a,b)=>Date.parse(b.at)-Date.parse(a.at));
 const current=matching[0];
 if(!current||!current.source?.trim())return 'Not recorded for this revision';
 if(matching[1]&&Date.parse(current.at)===Date.parse(matching[1].at)&&current.action!==matching[1].action)return 'Conflicting evidence';
 return current.action==='Revoked'?'Revoked':current.action==='Recorded'?'Recorded in practice':'Not recorded for this revision';
}
export function reviewArtwork({scope,code,assigned,scans,decisions,asOf}){
 if(scope?.practice!==true||!matches(scope,scope)||!Number.isFinite(Date.parse(asOf))||
    ![assigned,scans,decisions].every(Array.isArray))throw new TypeError('Open the current practice artwork.');
 const valid=validCheckDigit(code);
 const at=Date.parse(asOf);
 const check=records=>valid?status(records,scope,code,at):'Check the barcode first';
 return {checksum:valid?'Check digit valid':'Check digit invalid',assignment:check(assigned),sampleScan:check(scans),artwork:check(decisions),
  printRelease:'Not authorised',message:'A check digit does not verify barcode ownership, a physical print scan, or permission to print.'};
}
