import {inspectionContext} from './inspection-context.mjs';
import {reviewCheckedShipment} from './checked.mjs';

const key=packingId=>'vesa.rewrite.shipment.draft-copies.v1:'+packingId;
const scopeKeys=['orderId','revision','site','sourceCheckId'];
const bound=(record,packing)=>record?.packingId===packing.id&&scopeKeys.every(k=>record.scope?.[k]===packing.scope?.[k]&&typeof packing.scope?.[k]==='string');
function dataOnly({invoiceRevision,reportedDispatched,ack,gateIn,gateCutoff,vgm,vgmCutoff,vgmAccepted,heldIds=[],evidence=null,inspectionSequence=0}){
 const documents=evidence?.scope&&evidence?.records?{scope:{packingId:evidence.scope.packingId,invoiceRevision:evidence.scope.invoiceRevision,heldIds:[...(evidence.scope.heldIds??[])],po:Object.fromEntries(scopeKeys.map(k=>[k,evidence.scope.po?.[k]]))},records:Object.fromEntries(['inspection','seal','customs','carrier'].map(k=>[k,evidence.records[k]]))}:null;
 return {invoiceRevision,reportedDispatched,
  ack:{packingId:ack?.packingId??'',invoiceRevision:ack?.invoiceRevision??'',reference:ack?.reference??'',heldIds:Array.isArray(ack?.heldIds)?[...ack.heldIds]:[]},
  gateIn,gateCutoff,vgm,vgmCutoff,vgmAccepted:vgmAccepted===true,heldIds:[...heldIds],evidence:documents,inspectionSequence};
}
function read(storage,packing){
 const records=JSON.parse(storage.getItem(key(packing.id))??'[]');
 if(!Array.isArray(records)||records.length>50||records.some((r,i)=>!bound(r,packing)||r.version!==i+1||!Number.isFinite(Date.parse(r.at))))throw Error('Saved drafts do not match this packing reference.');
 return records;
}
export function shipmentDraftVersions(storage,packing){
 return read(storage,packing).map(({version,at})=>({version,at}));
}
export function saveShipmentDraft(storage,packing,input,at){
 const records=read(storage,packing);
 if(records.length>=50)throw Error('This packing reference has reached 50 saved draft versions.');
 if(!Number.isFinite(Date.parse(at)))throw Error('A valid draft save time is required.');
 const data=dataOnly(input);
 reviewCheckedShipment(packing,data);
 if(data.inspectionSequence!==0||packing.cartons)inspectionContext(storage,packing,data.heldIds,data.inspectionSequence);
 const record={packingId:packing.id,scope:Object.fromEntries(scopeKeys.map(k=>[k,packing.scope[k]])),at,version:records.length+1,data};
 if(!bound(record,packing))throw Error('Open Shipment from the current Packing check.');
 storage.setItem(key(packing.id),JSON.stringify([...records,record]));
 return record.version;
}
export function openShipmentDraft(storage,packing,version){
 const selected=read(storage,packing).find(r=>r.version===version);
 if(!selected)throw Error('Select a saved draft for this packing reference.');
 const data=dataOnly(selected.data);
 reviewCheckedShipment(packing,data);
 if(data.inspectionSequence!==0||packing.cartons)inspectionContext(storage,packing,data.heldIds,data.inspectionSequence);
 return data;
}
