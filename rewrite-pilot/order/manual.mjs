import {freezeCheck,reopenCheck} from './snapshot.mjs';
const word=(input,field)=>{
 if(typeof input!=='string'||!input.trim()||input.trim().length>48||/[\u0000-\u001f]/.test(input))throw Error('Enter '+field+' (1–48 characters).');
 return input.trim();
};
const count=value=>{
 if(!Number.isSafeInteger(value)||value<0||value>999999)throw Error('Use whole piece quantities between 0 and 999,999.');
 return value;
};
export function checkManualOrder(input, lines, checkpoint){
 if(!Array.isArray(lines)||!lines.length||lines.length>60)throw Error('Enter 1–60 style, colour and size rows.');
 const orderId=word(input?.orderId,'a purchase order reference'),revision=word(input?.revision,'a revision'),site=word(input?.site,'a factory site');
 const reviewed=new Set();
 const pairs=lines.map(line=>{
  const variant={style:word(line.style,'a style'),colour:word(line.colour,'a colour'),size:word(line.size,'a size')};
  const key=JSON.stringify(Object.values(variant).map(v=>v.normalize('NFKC').toUpperCase()));
  if(reviewed.has(key))throw Error('Each style, colour and size must appear only once.');
  reviewed.add(key);
  return {variant,original:count(line.original),entered:count(line.entered)};
 });
 if(!pairs.some(row=>row.original>0))throw Error('The purchase order must contain pieces.');
 const source={orderId,revision,site,rows:pairs.map(row=>({...row.variant,quantity:row.original}))};
 const copy=freezeCheck(source,pairs.map(row=>({...row.variant,quantity:row.entered})),checkpoint);
 return {copy,review:reopenCheck(copy).check};
}
