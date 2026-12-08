const max=1e10;
function integer(value,label,{nonzero=false}={}){
 if(!Number.isSafeInteger(value)||value<0||value>max||(nonzero&&value===0))throw new TypeError('Enter valid '+label+'.');
 return value;
}
function roundDivision(n,d){return (n+d/2n)/d;}
export function costing({practice,orderCents,ordered,saleable,baseCents,feeBasisPoints,feeBasis}){
 if(practice!==true)throw new TypeError('Use practice cost inputs.');
 integer(orderCents,'order costs');integer(ordered,'order quantity',{nonzero:true});integer(baseCents,'base price');integer(feeBasisPoints,'fee rate');
 if(feeBasisPoints>=10000||!['base','final'].includes(feeBasis))throw new TypeError('Select a fee basis and a rate below 100%.');
 if(saleable!==null){integer(saleable,'saleable quantity',{nonzero:true});if(saleable>ordered)throw new RangeError('Saleable pieces exceed this practice order.');}
 const fee=BigInt(feeBasisPoints),denominator=10000n,base=BigInt(baseCents);
 const final=feeBasis==='base'?base+roundDivision(base*fee,denominator):roundDivision(base*denominator,denominator-fee);
 return {practice:true,currency:'USD',ordered,saleable,perOrdered:orderCents/100/ordered,perSaleable:saleable===null?null:orderCents/100/saleable,
  privateBaseCents:baseCents,privateFeeCents:Number(final-base),privateTotalCents:Number(final),feeBasis};
}
export function factoryDraft({sku,orderRevision,quoteCents,practice}){
 if(practice!==true||typeof sku!=='string'||!sku.trim()||typeof orderRevision!=='string'||!orderRevision.trim())throw new TypeError('Select a practice style and revision.');
 integer(quoteCents,'the factory quote amount',{nonzero:true});
 return {sku,orderRevision,quoteCents,currency:'USD',basis:'Per piece',status:'Practice draft quote'};
}
