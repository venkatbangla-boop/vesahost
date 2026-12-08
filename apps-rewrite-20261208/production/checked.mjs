const rowKeys=['style','colour','size'];
const idFields=['lot','line','transferId'];
const matchRow=(a,b)=>rowKeys.every(k=>typeof a?.[k]==='string'&&a[k]===b?.[k]);
const id=value=>typeof value==='string'&&value.trim().length>0&&value.trim().length<=80;
const whole=(value,max)=>Number.isSafeInteger(value)&&value>=0&&value<=max;
function instant(value){
 const m=typeof value==='string'&&value.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})(Z|[+-]\d{2}:\d{2})$/);
 if(!m||+m[2]>23||+m[3]>59)throw Error('Record event time with the factory time-zone offset.');
 const d=new Date(m[1]+'T00:00Z'),parsed=Date.parse(value);
 if(!Number.isFinite(parsed)||!Number.isFinite(+d)||d.toISOString().slice(0,10)!==m[1])throw Error('Record a valid event date and time.');
 return parsed;
}
export function sameMovement(a,b){
 return !!a&&!!b&&matchRow(a.variant,b.variant)&&idFields.every(k=>a[k]===b[k]);
}
export function reviewProductionMovement(po,input){
 if(po?.practice!==true||!po.sourceCheckId||!Array.isArray(po.rows))throw Error('Open the current checked PO from Purchase Order.');
 if(!idFields.every(k=>id(input[k])))throw Error('Enter a lot, line and transfer reference.');
 const spec=po.rows.find(r=>matchRow(r,input.variant));
 if(!spec)throw Error('Select an exact style, colour and size from this PO.');
 const max=spec.quantity;
 if(!['planned','cutAvailable','cutSent','sewOpening','sewReceived','sewGood','sewRejected','sewHeld'].every(k=>whole(input[k],max)))throw Error('Use whole piece counts within this PO variant quantity.');
 if(input.cutSent>input.cutAvailable)throw Error('Cutting cannot send more pieces than are available.');
 if(input.sewOpening+input.sewReceived>max)throw Error('Sewing availability exceeds this checked variant quantity.');
 const closed=input.sewOpening+input.sewReceived-input.sewGood-input.sewRejected-input.sewHeld;
 if(closed<0)throw Error('Good, rejected and held pieces exceed sewing availability.');
 if(!['Day','Night'].includes(input.cutShift)||!['Day','Night'].includes(input.sewShift))throw Error('Select the sending and receiving shifts.');
 if(instant(input.receivedAt)<instant(input.sentAt))throw Error('Receipt cannot precede the sending event.');
 const difference=input.sewReceived-input.cutSent;
 return {orderId:po.orderId,revision:po.revision,site:po.site,lot:input.lot,line:input.line,transferId:input.transferId,
  planned:input.planned,reportedSent:input.cutSent,reportedReceived:input.sewReceived,good:input.sewGood,rejected:input.sewRejected,held:input.sewHeld,
  cuttingClosing:input.cutAvailable-input.cutSent,sewingClosing:closed,difference,
  state:difference===0?'Reported quantities match':'Review: '+Math.abs(difference)+' pieces not matched',
  next:difference===0?'Keep the source record. No verified transfer.':'Cutting and Sewing leads: reconcile this transfer.',
  transferVerified:false,productionReleased:false,packingReleased:false};
}
