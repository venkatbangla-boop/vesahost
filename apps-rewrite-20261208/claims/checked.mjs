export const claimKey=po=>'vesa.rewrite.claims.v1:'+po.sourceCheckId;
export const currencies=['USD','EUR','GBP','BDT','INR','MXN'];
export const eventKinds=['Response noted','Agreement recorded','Agreement withdrawn','Draft credit','Receipt on evidence','Appeal noted'];
function value(v,label,max=90){
 if(typeof v!=='string'||!v.trim()||v.trim().length>max||/[\x00-\x1f]/.test(v))throw Error('Enter '+label+'.');return v.trim();
}
function day(v){
 if(typeof v!=='string'||!/^\d{4}-\d\d-\d\d$/.test(v)||!Number.isFinite(Date.parse(v))||new Date(v).toISOString().slice(0,10)!==v)throw Error('Enter a valid date.');
 return v;
}
function money(v){
 if(typeof v!=='string'||!/^(0|[1-9]\d{0,7})(\.\d{1,2})?$/.test(v))throw Error('Enter an amount with up to two decimal places.');
 const [w,f='']=v.split('.');return Number(w)*100+Number(f.padEnd(2,'0'));
}
function journal(storage,po){
 if(po?.practice!==true||!po.sourceCheckId)throw Error('Open Claims from a current checked PO.');
 const a=JSON.parse(storage.getItem(claimKey(po))??'[]');
 if(!Array.isArray(a)||a.length>50||a.some((r,i)=>r.version!==i+1||r.sourceCheckId!==po.sourceCheckId))throw Error('Cannot read saved claim reviews for this PO.');
 return a;
}
export function claimReview(po,input){
 if(po?.practice!==true||!po.sourceCheckId)throw Error('Open Claims from a current checked PO.');
 const cutoff=day(input.cutoff),revision=value(input.revision,'a review revision'),claim=value(input.claim,'the claim reference',50),lot=value(input.lot,'the lot reference',50),
  inspection=value(input.inspection,'the inspection revision',50),issue=value(input.issue,'the allegation summary',150),advisedAt=day(input.reported),firstKnown=day(input.known);
 if(firstKnown<advisedAt)throw Error('The allegation cannot be known before its reported date.');
 if(!currencies.includes(input.currency))throw Error('Choose a claim currency.');
 const allegation=input.exposure===''?null:money(input.exposure);
 if(!Array.isArray(input.events)||input.events.length>30)throw Error('Use up to 30 evidence rows.');
 const active=advisedAt<=cutoff&&firstKnown<=cutoff,knownRows=[],seen=new Set();let unmatched=0;
 for(const raw of input.events){
  if(!eventKinds.includes(raw.kind)||!currencies.includes(raw.currency))throw Error('Choose an event type and currency.');
  const at=day(raw.at),known=day(raw.known),ref=value(raw.reference,'a private evidence reference',100);
  if(known<at)throw Error('An event cannot be known before it happened.');
  if(!active||at>cutoff||known>cutoff)continue;
  if(raw.lot!==lot||raw.inspection!==inspection||raw.currency!==input.currency||at<advisedAt){unmatched++;continue;}
  if(seen.has(ref.toLowerCase()))throw Error('A private evidence reference appears twice at this cutoff.');
  seen.add(ref.toLowerCase());
  const requiresRevision=raw.kind!=='Response noted'&&raw.kind!=='Appeal noted';
  const agreement=requiresRevision?value(raw.agreement,'the agreement revision',50):'';
  const requiresMoney=['Agreement recorded','Draft credit','Receipt on evidence'].includes(raw.kind);
  knownRows.push({kind:raw.kind,at,known,agreement,amount:requiresMoney?money(raw.amount):0});
 }
 const changes=knownRows.filter(e=>['Agreement recorded','Agreement withdrawn'].includes(e.kind));
 const recorded=changes.filter(e=>e.kind==='Agreement recorded'),latest=recorded.map(e=>e.at).sort().at(-1);
 const latestChanges=recorded.filter(e=>e.at===latest);
 const conflict=new Set(latestChanges.map(r=>[r.agreement,r.amount].join('|'))).size>1;
 const selected=conflict?null:latestChanges[0];
 const invalidWithdrawal=changes.some(e=>e.kind==='Agreement withdrawn'&&!recorded.some(r=>r.agreement===e.agreement&&r.at<=e.at));
 const withdrawals=selected?changes.filter(r=>r.kind==='Agreement withdrawn'&&r.agreement===selected.agreement):[];
 const alreadyWithdrawn=withdrawals.some(r=>r.at<selected.at);
 const withdrawn=withdrawals.some(r=>r.at>=selected.at);
 const agreement=!conflict&&!invalidWithdrawal&&selected&&!alreadyWithdrawn&&!withdrawn?selected:null;
 const amountFor=(kind,accepted)=>knownRows.filter(e=>e.kind===kind&&accepted(e)).reduce((sum,e)=>sum+e.amount,0);
 const received=amountFor('Receipt on evidence',()=>true),accepted=amountFor('Receipt on evidence',e=>agreement&&e.agreement===agreement.agreement&&e.at>=agreement.at),
  drafts=amountFor('Draft credit',()=>true),remaining=agreement&&accepted<=agreement.amount?agreement.amount-accepted:null;
 let state=!active?'Allegation not yet known':conflict||invalidWithdrawal||alreadyWithdrawn?'Review agreement evidence':
  withdrawn?'Agreement withdrawn':!agreement?'Agreement not established':accepted>agreement.amount?'Receipts exceed agreement':
  remaining===0?'Zero balance on practice evidence':'Open agreement balance in practice';
 if(knownRows.some(e=>e.kind==='Appeal noted'))state+=' · Appeal noted';
 return {po:po.orderId,poRevision:po.revision,claim,lot,inspection,issue,revision,cutoff,currency:input.currency,allegation:active?allegation:null,
  amountAgreed:agreement?.amount??null,received,accepted,drafts,remaining,unmatched,state,response:knownRows.some(e=>e.kind==='Response noted')?'Response recorded':'Response not recorded',
  action:'No admission, credit issued or funds transferred'};
}
export const listClaims=(storage,po)=>journal(storage,po).map(({version,input})=>({version,revision:input.revision}));
export function saveClaim(storage,po,input){
 const result=claimReview(po,input),rows=journal(storage,po);
 if(rows.length>=50)throw Error('This PO already has 50 reviews.');
 if(rows.some(x=>x.input.revision.trim().toLowerCase()===result.revision.toLowerCase()))throw Error('Use a new review revision. The saved copy stays unchanged.');
 const version=rows.length+1;storage.setItem(claimKey(po),JSON.stringify([...rows,{version,sourceCheckId:po.sourceCheckId,input}]));return version;
}
export function openClaim(storage,po,n){
 const x=journal(storage,po).find(r=>r.version===n);if(!x)throw Error('Open a saved claim review.');
 return {...x,result:claimReview(po,x.input)};
}
const moneyLabel=(n,c)=>n===null?'Not established':c+' '+(n/100).toFixed(2);
export function claimRows(r,privateView=false){
 const general=[['Purchase Order',r.po],['PO revision',r.poRevision],['Review revision',r.revision],['As of',r.cutoff],['Status',r.state],['Response',r.response],
 ['Mismatched evidence entries',r.unmatched],['Action',r.action]];
 return privateView?[['Claim reference',r.claim],['Private allegation summary',r.issue],['Lot',r.lot],['Inspection revision',r.inspection],...general,
 ['Alleged exposure',moneyLabel(r.allegation,r.currency)],['Documented agreement',moneyLabel(r.amountAgreed,r.currency)],['Draft credit (not applied)',moneyLabel(r.drafts,r.currency)],
 ['Total receipts on record',moneyLabel(r.received,r.currency)],['Receipts matching agreement',moneyLabel(r.accepted,r.currency)],['Outstanding',moneyLabel(r.remaining,r.currency)]]:general;
}
