import {validCheckDigit,reviewArtwork} from './review.mjs';
const variants=['style','colour','size'];
export const evidenceKinds=['Barcode assignment','Physical sample scan','Buyer artwork review'];
export const artworkKey=po=>'vesa.rewrite.artwork.v1:'+po.sourceCheckId;
const match=(a,b,keys)=>keys.every(k=>a?.[k]===b?.[k]);
function body(v,label,max=90){
 if(typeof v!=='string'||!v.trim()||v.trim().length>max||/[\x00-\x1f]/.test(v))throw Error('Enter '+label+'.');return v.trim();
}
function stamp(value){
 if(typeof value!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\dZ$/.test(value)||!Number.isFinite(Date.parse(value))||new Date(value).toISOString().slice(0,16)!==value.slice(0,16))throw Error('Enter a valid date and time in UTC.');
 return value;
}
function store(storage,po,data){storage.setItem(artworkKey(po),JSON.stringify(data));}
function journal(storage,po){
 if(po?.practice!==true||!po.sourceCheckId)throw Error('Open a current checked practice PO.');
 const data=JSON.parse(storage.getItem(artworkKey(po))??'{"boards":[],"reports":[]}');
 if(!Array.isArray(data.boards)||!Array.isArray(data.reports)||data.boards.length>40||data.reports.length>80||
   data.boards.some((b,i)=>b.version!==i+1||b.scope?.orderId!==po.orderId||b.scope?.poRevision!==po.revision||b.site!==po.site))throw Error('Cannot read artwork for this checked PO.');
 return data;
}
export function saveArtwork(storage,po,input){
 const data=journal(storage,po),row=po.rows.find(r=>match(r,input.variant,variants));
 if(!row)throw Error('Choose an exact checked variant.');
 if(data.boards.length>=40)throw Error('This checked PO already has 40 artwork revisions.');
 const scope={practice:true,orderId:po.orderId,poRevision:po.revision,buyer:body(input.buyer,'the practice buyer'),...Object.fromEntries(variants.map(k=>[k,row[k]])),
  artworkRevision:body(input.revision,'the artwork revision',40)};
 if(!/^[0-9]{8,14}$/.test(input.code))throw Error('Enter an 8, 12, 13 or 14 digit barcode.');
 if(![8,12,13,14].includes(input.code.length))throw Error('Enter an 8, 12, 13 or 14 digit barcode.');
 if(data.boards.some(b=>match(b.scope,scope,['buyer',...variants])&&b.scope.artworkRevision.toLowerCase()===scope.artworkRevision.toLowerCase()))throw Error('Save a new artwork revision instead of replacing the original.');
 const version=data.boards.length+1;
 data.boards.push({version,scope,site:po.site,code:input.code,events:[]});store(storage,po,data);return version;
}
function get(data,version){
 const b=data.boards.find(x=>x.version===version);if(!b)throw Error('Open a saved artwork revision.');return b;
}
export const openArtwork=(storage,po,version)=>get(journal(storage,po),version);
export const listArtwork=(storage,po)=>journal(storage,po).boards.map(({scope,version})=>({scope,version}));
export const listArtworkReports=(storage,po)=>journal(storage,po).reports.map(({report,number})=>({version:number,revision:report.scope.artworkRevision}));
export function addArtworkEvidence(storage,po,version,input,expected){
 const data=journal(storage,po),board=get(data,version),seen=board.events;
 if(seen.length!==expected)throw Error('Artwork evidence changed. Reopen the revision before adding an event.');
 if(!validCheckDigit(board.code))throw Error('Check the barcode first; use a new artwork revision to correct it.');
 if(seen.length>=100)throw Error('This revision already has 100 evidence events.');
 if(!evidenceKinds.includes(input.kind)||!['Recorded','Revoked'].includes(input.action))throw Error('Choose the type and action.');
 const at=stamp(input.at),known=stamp(input.known),source=body(input.source,'a private evidence reference',100);
 if(known<at)throw Error('Evidence cannot be known before it happened.');
 if(seen.length&&known<seen.at(-1).known)throw Error('Known time cannot go back in this journal.');
 const history=seen.filter(e=>e.kind===input.kind);
 if(history.some(e=>e.at===at&&e.action===input.action))throw Error('This evidence event was already recorded.');
 const revocations=history.filter(e=>e.action==='Revoked');
 if(input.action==='Revoked'&&!history.some(e=>e.action==='Recorded'&&e.at<=at))throw Error('Record the evidence before withdrawing it.');
 if(input.action==='Recorded'&&revocations.some(e=>e.at<at))throw Error('Use a new revision after revocation. This revision stays withdrawn.');
 seen.push({kind:input.kind,action:input.action,at,known,source});store(storage,po,data);return seen.length;
}
export function previewArtwork(storage,po,version,cutoff,limit=null){
 const board=openArtwork(storage,po,version),asOf=stamp(cutoff);
 if(limit!==null&&limit!==board.events.length)throw Error('Evidence changed. Review again before saving.');
 const scoped=kind=>board.events.filter(e=>e.kind===kind&&e.known<=asOf).map(e=>({...e,scope:board.scope,code:board.code}));
 const out=reviewArtwork({scope:board.scope,code:board.code,asOf,assigned:scoped(evidenceKinds[0]),scans:scoped(evidenceKinds[1]),decisions:scoped(evidenceKinds[2])});
 return {version,scope:board.scope,cutoff:asOf,code:board.code,...out,eventCount:board.events.length};
}
export function freezeArtworkReport(storage,po,version,asOf,eventCount){
 const report=previewArtwork(storage,po,version,asOf,eventCount),data=journal(storage,po);
 if(data.reports.length>=80)throw Error('This device already has 80 saved artwork reports for this PO.');
 const number=data.reports.length+1;data.reports.push({number,report});store(storage,po,data);return number;
}
export function openArtworkReport(storage,po,number){
 const item=journal(storage,po).reports.find(r=>r.number===number);
 if(!item)throw Error('Choose a saved artwork report.');return item;
}
export function artworkRows(r){
 return [['Buyer',r.scope.buyer],['Purchase Order',r.scope.orderId],['PO revision',r.scope.poRevision],['Artwork revision',r.scope.artworkRevision],
  ['Variant',[r.scope.style,r.scope.colour,r.scope.size].join(' / ')],['Reviewed through (UTC)',r.cutoff],['Barcode',r.code],['Check digit',r.checksum],
  ['Assignment evidence',r.assignment],['Physical scan evidence',r.sampleScan],['Artwork review evidence',r.artwork],['Print release','Not authorised']];
}
