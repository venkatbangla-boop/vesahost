import {inspectionHistory} from '../inspection/carton-journal.mjs';
import {splitScope} from './evidence.mjs';
const cartonKey=id=>id.trim().toLowerCase();

export function inspectionContext(storage,pack,heldIds=[],throughSequence=null){
 const split=splitScope(pack,heldIds),holds=new Set(split.heldIds);
 const records=inspectionHistory(storage,pack);
 const latest=records.at(-1)?.sequence??0;
 const sequence=throughSequence??latest;
 if(!Number.isSafeInteger(sequence)||sequence<0||sequence>latest)throw Error('Saved inspection context is not available for this draft.');
 const considered=records.filter(r=>r.sequence<=sequence);
 const inScope=considered.filter(r=>!holds.has(cartonKey(r.observation.carton)));
 const observationsWithFindings=inScope.filter(({observation:r})=>
  r.defective>0||r.measurements==='Outside practice limit'||r.packing==='Difference recorded').length;
 const total=pack.physicalCartons-holds.size;
 return {
  sequence,cartonsOutsideHold:total,cartonsObserved:inScope.length,
  piecesObserved:inScope.reduce((sum,{observation:r})=>sum+r.units,0),
  observationsWithFindings,excludedHeldObservations:considered.length-inScope.length,
  buyerDisposition:'Not recorded',inspectionReleased:false
 };
}
