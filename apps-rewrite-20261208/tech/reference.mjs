import {openTechPack,techPackVersions,techPackKey} from './checked-copies.mjs';
export {techPackKey};

export function currentTechReference(storage,po,variant){
 if(!po?.sourceCheckId||!variant)return null;
 const fields=['style','colour','size'];
 const current=techPackVersions(storage,po).findLast(x=>fields.every(k=>x.variant?.[k]===variant[k]));
 if(!current)return null;
 const {result}=openTechPack(storage,po,current.version);
 // Deliberately omit measurements, material amounts, attachments and private review evidence.
 return {spec:result.spec,date:result.date,state:result.state};
}

export function showTechReference(storage,po,select,output){
 const variant=po&&select.value!==''?po.rows[Number(select.value)]:null;
 output.hidden=!variant;
 output.textContent='';
 if(!variant)return;
 try{
  const r=currentTechReference(storage,po,variant);
  output.textContent=r
   ?'Tech Pack reference: '+r.spec+' · '+r.date+' · '+r.state+'. Reference only; nothing copied or approved.'
   :'No frozen Tech Pack for this variant.';
 }catch{output.textContent='Tech Pack reference unavailable. Nothing copied or approved.';}
}
