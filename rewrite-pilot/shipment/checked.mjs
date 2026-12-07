import {splitScope,describeEvidence} from './evidence.mjs';
const revisionPattern=/^[A-Za-z0-9][A-Za-z0-9._-]{0,39}$/;
const isoUtc=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}Z$/;
function instant(value){
 if(typeof value!=='string'||!isoUtc.test(value))throw Error('Enter each event and cutoff in UTC.');
 const date=new Date(value);
 if(!Number.isFinite(+date)||date.toISOString().slice(0,16)+'Z'!==value)throw Error('Enter a valid date and time.');
 return +date;
}
function checkCutoff(event,cutoff,accepted=true){
 const at=event?instant(event):null, by=cutoff?instant(cutoff):null;
 if(at===null)return 'Not recorded';
 if(by===null)return 'Cutoff not recorded';
 if(at>by)return 'Late';
 return accepted?'Recorded on time':'Acceptance not recorded';
}
export function reviewCheckedShipment(packing,input){
 if(!packing||!Number.isSafeInteger(packing.packedPieces)||packing.packedPieces<1||!packing.id)throw Error('Open Shipment from the current Packing check.');
 if(!revisionPattern.test(input.invoiceRevision??''))throw Error('Enter an invoice revision (letters, numbers, dots, dashes or underscores).');
 const qty=input.reportedDispatched;
 if(!Number.isSafeInteger(qty)||qty<0||qty>packing.packedPieces)throw Error('Reported dispatch must be between zero and the packed quantity.');
 const split=splitScope(packing,input.heldIds??[]);
 if(qty>split.availableForReportedDispatch)throw Error('Reported dispatch includes pieces in cartons marked on hold.');
 const ack=input.ack;
 const ackHold=Array.isArray(ack?.heldIds)?Array.from(new Set(ack.heldIds.map(x=>String(x).trim().toLowerCase()))).sort():[];
 const acknowledged=ack?.packingId===packing.id&&JSON.stringify(ackHold)===JSON.stringify(split.heldIds)&&ack.invoiceRevision===input.invoiceRevision&&typeof ack.reference==='string'&&ack.reference.trim().length>0&&ack.reference.length<=100;
 return {
  packed:packing.packedPieces,cartons:packing.physicalCartons,reportedDispatched:qty,heldPieces:split.heldPieces,availableForReportedDispatch:split.availableForReportedDispatch,
  documents:describeEvidence(packing,input.invoiceRevision,split.heldIds,input.evidence),
  notReportedDispatched:packing.packedPieces-qty,confirmedDeparted:null,remainingAgainstVerifiedDeparture:null,
  invoiceStatus:acknowledged?'Current acknowledgment recorded':'Current acknowledgment pending',
  gateIn:checkCutoff(input.gateIn,input.gateCutoff),
  vgm:checkCutoff(input.vgm,input.vgmCutoff,input.vgmAccepted===true),
  customs:'Customs clearance not verified',departure:'Departure not verified',release:'Not authorised'
 };
}
