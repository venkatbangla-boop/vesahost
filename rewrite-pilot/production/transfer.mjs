const fields=['opening','received','sent','rejects','held'];
const whole=x=>Number.isSafeInteger(x)&&x>=0&&x<=1e8;
const same=(a,b)=>['orderId','revision','site','lot','transferId'].every(key=>typeof a?.[key]==='string'&&a[key]&&a[key]===b?.[key]);

export function compareTransfer({scope,sender,receiver}){
 if(scope?.practice!==true||!same(scope,sender)||!same(scope,receiver))return {state:'Needs matching reference',difference:null};
 if(sender.stage!=='Cutting'||receiver.stage!=='Sewing')throw new TypeError('Confirm the sending and receiving stages.');
 const check=stage=>{
  if(fields.some(key=>!whole(stage[key])))throw new TypeError('Enter whole, nonnegative production quantities.');
  const close=stage.opening+stage.received-stage.sent-stage.rejects-stage.held;
  if(close<0)throw new RangeError(stage.stage+' output exceeds pieces available.');
  return close;
 };
 const cuttingClosing=check(sender),sewingClosing=check(receiver),difference=receiver.received-sender.sent;
 return {state:difference?'Review transfer difference':'Reported counts match',difference,
  cuttingSent:sender.sent,sewingReceived:receiver.received,cuttingClosing,sewingClosing,
  receiverGood:receiver.sent,receiverRejects:receiver.rejects,receiverHeld:receiver.held,
  authority:'Practice totals only. No production or shipment release.'};
}

export function addTransferObservation({scope,previous,event}){
 if(!Array.isArray(previous)||!event?.id||typeof event?.source!=='string'||!event.source.trim())throw new TypeError('Enter a source for this practice observation.');
 const snap={id:event.id,source:event.source.trim(),sender:structuredClone(event.sender),receiver:structuredClone(event.receiver)};
 if(!same(scope,snap.sender)||!same(scope,snap.receiver))throw new TypeError('Correction must cover the same order, site, lot and transfer.');
 const found=previous.find(x=>x.id===snap.id);
 if(found){
  if(JSON.stringify(found)===JSON.stringify(snap))return previous;
  throw new TypeError('A different observation already uses that ID.');
 }
 compareTransfer({scope,sender:snap.sender,receiver:snap.receiver});
 return [...previous,snap];
}
