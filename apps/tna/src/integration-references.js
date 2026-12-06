(function(root){
  'use strict';

  const CONTRACT_VERSION='TNA360-INTEGRATION-REFERENCE-1';
  const MAX_REFERENCES=30;
  const SOURCE_POLICIES=Object.freeze({
    ppm:Object.freeze({schema:'VESA-PPM:2',route:'/apps/ppm/',statuses:['GO','CONDITIONAL GO','HOLD','UNSET']}),
    aql:Object.freeze({schema:'VESA360-PROJECT:1',route:'/apps/aql/',statuses:['CONFORMED','NOT CONFORMED','PENDING','UNRESOLVED']})
  });
  const copy=value=>JSON.parse(JSON.stringify(value));
  const clean=(value,max=200)=>{const text=String(value??'').trim();if(text.length>max)throw new Error('Integration reference text exceeds its safe length.');return text};
  const key=value=>{const text=clean(value);if(!/^[A-Za-z0-9._:-]{1,200}$/.test(text))throw new Error('Integration reference has a missing or invalid identifier.');return text};
  const dateTime=value=>{const text=clean(value,50);if(!text||!Number.isFinite(Date.parse(text)))throw new Error('Integration reference has an invalid verification time.');return new Date(text).toISOString()};
  const identityValue=value=>clean(value,300).toLocaleLowerCase('en-US');

  function orderIdentity(plan){
    return {
      buyer:clean(plan?.order?.buyerName,300),
      factory:clean(plan?.order?.factoryName,300),
      po:clean(plan?.order?.poNumbers?.[0],300),
      style:clean(plan?.order?.styles?.[0]?.styleNo,300)
    };
  }

  function normalizeReference(input){
    if(!input||typeof input!=='object'||Array.isArray(input))throw new Error('Integration reference must be a structured record.');
    const sourceApp=clean(input.sourceApp,20).toLowerCase();
    const policy=SOURCE_POLICIES[sourceApp];
    if(!policy)throw new Error('Integration reference source must be PPM or AQL.');
    const sourceSchema=clean(input.sourceSchema,100);
    const recordedStatus=clean(input.recordedStatus,50).toUpperCase()||policy.statuses.at(-1);
    if(!policy.statuses.includes(recordedStatus))throw new Error('Integration reference contains an unsupported source status.');
    const identity=input.orderIdentity;
    if(!identity||typeof identity!=='object'||Array.isArray(identity))throw new Error('Integration reference requires buyer, factory, PO and style identity.');
    const normalized={
      id:key(input.id),contractVersion:CONTRACT_VERSION,sourceApp,sourceRecordId:key(input.sourceRecordId),
      sourceSchema,sourceVersion:clean(input.sourceVersion,100),sourceUpdatedAt:input.sourceUpdatedAt?dateTime(input.sourceUpdatedAt):'',
      recordedStatus,verifiedBy:clean(input.verifiedBy,200),verifiedAt:input.verifiedAt?dateTime(input.verifiedAt):'',
      orderIdentity:{buyer:clean(identity.buyer,300),factory:clean(identity.factory,300),po:clean(identity.po,300),style:clean(identity.style,300)},
      route:policy.route
    };
    if(Boolean(normalized.verifiedBy)!==Boolean(normalized.verifiedAt))throw new Error('Integration reference must keep verifier and verification time together.');
    return normalized;
  }

  function assessReference(input,plan){
    if(!input)return {state:'unavailable',verified:false,message:'No PPM or AQL reference is linked.'};
    let reference;
    try{reference=normalizeReference(input)}catch(error){return {state:'invalid',verified:false,message:error.message};}
    const policy=SOURCE_POLICIES[reference.sourceApp];
    if(reference.sourceSchema!==policy.schema)return {state:'stale-schema',verified:false,reference,message:`${reference.sourceApp.toUpperCase()} reference schema is unsupported or stale.`};
    if(!reference.verifiedBy||!reference.verifiedAt)return {state:'unverified',verified:false,reference,message:'Reference exists but has no recorded verifier and verification time.'};
    const target=orderIdentity(plan),mismatches=Object.keys(target).filter(field=>!target[field]||!reference.orderIdentity[field]||identityValue(target[field])!==identityValue(reference.orderIdentity[field]));
    if(mismatches.length)return {state:'identity-conflict',verified:false,reference,mismatches,message:`Reference identity does not match TNA ${mismatches.join(', ')}.`};
    return {state:'verified-reference',verified:true,reference,message:'Reference identity, schema and verifier provenance match this TNA.'};
  }

  function displayStatus(reference){
    const value=normalizeReference(reference);
    if(value.sourceApp==='ppm')return value.recordedStatus==='GO'?'PPM recorded GO':value.recordedStatus==='CONDITIONAL GO'?'PPM recorded CONDITIONAL GO':value.recordedStatus==='HOLD'?'PPM recorded HOLD':'PPM decision not recorded';
    return value.recordedStatus==='CONFORMED'?'AQL recorded CONFORMED':value.recordedStatus==='NOT CONFORMED'?'AQL recorded NOT CONFORMED':value.recordedStatus==='PENDING'?'AQL decision pending':'AQL decision unresolved';
  }

  function attachReference(plan,input,context={}){
    if(!plan||typeof plan!=='object'||Array.isArray(plan))return {ok:false,error:'A valid TNA plan is required.'};
    const assessment=assessReference(input,plan);
    if(!assessment.verified)return {ok:false,error:assessment.message,state:assessment.state,mismatches:assessment.mismatches||[]};
    const current=Array.isArray(plan.integrationReferences)?plan.integrationReferences:[];
    if(current.length>=MAX_REFERENCES)return {ok:false,error:'This TNA already has the maximum 30 integration references.'};
    if(current.some(item=>item.id===assessment.reference.id||item.sourceApp===assessment.reference.sourceApp&&item.sourceRecordId===assessment.reference.sourceRecordId))return {ok:false,error:'This source record is already linked.'};
    const changedAt=context.changedAt?dateTime(context.changedAt):new Date().toISOString();
    const next=copy(plan);
    next.integrationReferences=[...current,assessment.reference];
    next.revision=Number.isInteger(next.revision)?next.revision+1:1;
    next.updatedAt=changedAt;
    next.auditEvents=Array.isArray(next.auditEvents)?next.auditEvents:[];
    next.auditEvents.push({eventId:key(context.eventId||`audit-link-${Date.now().toString(36)}`),eventType:'integration-reference-linked',actorId:clean(context.actorId||'local-browser-user',200),createdAt:changedAt,details:{referenceId:assessment.reference.id,sourceApp:assessment.reference.sourceApp,sourceRecordId:assessment.reference.sourceRecordId,recordedStatus:assessment.reference.recordedStatus}});
    return {ok:true,plan:next,reference:copy(assessment.reference),displayStatus:displayStatus(assessment.reference)};
  }

  function removeReference(plan,referenceId,context={}){
    if(!plan||typeof plan!=='object'||Array.isArray(plan))return {ok:false,error:'A valid TNA plan is required.'};
    let id;
    try{id=key(referenceId)}catch(error){return {ok:false,error:error.message};}
    const current=Array.isArray(plan.integrationReferences)?plan.integrationReferences:[];
    const removed=current.find(item=>item.id===id);
    if(!removed)return {ok:false,error:'Integration reference was not found.'};
    const changedAt=context.changedAt?dateTime(context.changedAt):new Date().toISOString();
    const next=copy(plan);
    next.integrationReferences=current.filter(item=>item.id!==id);
    next.revision=Number.isInteger(next.revision)?next.revision+1:1;
    next.updatedAt=changedAt;
    next.auditEvents=Array.isArray(next.auditEvents)?next.auditEvents:[];
    next.auditEvents.push({eventId:key(context.eventId||`audit-unlink-${Date.now().toString(36)}`),eventType:'integration-reference-removed',actorId:clean(context.actorId||'local-browser-user',200),createdAt:changedAt,details:{referenceId:id,sourceApp:removed.sourceApp,sourceRecordId:removed.sourceRecordId}});
    return {ok:true,plan:next,removed:copy(removed)};
  }

  // Commercial PO evidence is independent of the original PPM/AQL link contract.
  // The operator supplies each reviewed snapshot; this never reads another app's store.
  const PO_SNAPSHOT_FORMAT='TNA360-REVIEWED-PO-1';
  const PO_LIMIT=20;
  function poIdentity(plan){
    const pos=plan?.order?.poNumbers||[], styles=plan?.order?.styles||[];
    if(plan?.mode==='practice'||pos.length!==1||styles.length!==1||!String(pos[0]||'').trim()||!String(styles[0]?.styleNo||'').trim())
      throw new Error('Use a saved T&A with one PO number and one style.');
    return {po:clean(pos[0],130),style:clean(styles[0].styleNo,130)};
  }
  function poText(value,max,label){
    const s=clean(value,max);if(!s||/[\x00-\x1f\x7f]/.test(s))throw new Error(label+' is required; use one line.');
    return s.normalize('NFC');
  }
  function poRows(value){
    if(!Array.isArray(value)||value.length<1||value.length>60)throw new Error('Enter 1 to 60 colour and size rows.');
    const keys=new Set();
    return value.map(row=>{
      const color=poText(row?.color,55,'Colour'),size=poText(row?.size,25,'Size');
      const raw=String(row?.qty??'').trim(),qty=Number(raw);
      if(!/^\d{1,7}$/.test(raw)||!Number.isSafeInteger(qty)||qty<=0)throw new Error('Each quantity must be a positive whole number of pieces.');
      const id=JSON.stringify([color.toLowerCase(),size.toLowerCase()]);
      if(keys.has(id))throw new Error('The same colour and size appears more than once.');keys.add(id);
      return {color,size,qty};
    });
  }
  function poRevisionNumber(raw){
    const rev=String(raw??'').trim().match(/^R?([1-9]\d{0,5})$/i);
    if(!rev)throw new Error('Enter a numbered revision such as R1 or R2.');
    return Number(rev[1]);
  }
  function poStoredSnapshot(x){
    const number=poRevisionNumber(x?.number),rows=poRows(x?.rows);
    if(x.number!==number)throw new Error('Stored PO revision number is not valid.');
    const source=poText(x.source,180,'PO document reference');
    const reviewedBy=poText(x.reviewedBy,120,'Reviewer');
    const reviewedAt=dateTime(x.reviewedAt);
    return {number,source,reviewedBy,reviewedAt,rows,total:rows.reduce((acc,row)=>acc+row.qty,0)};
  }
  function poState(plan){
    const id=poIdentity(plan), saved=plan.poRevisionEvidence;
    if(saved==null)return {id,snapshots:[],active:null,latest:null,stale:false,mismatchedTotal:false};
    if(saved.format!==PO_SNAPSHOT_FORMAT||!saved.identity||saved.identity.po!==id.po||saved.identity.style!==id.style)
      throw new Error('Existing PO evidence does not match this T&A’s PO and style.');
    if(!Array.isArray(saved.snapshots)||saved.snapshots.length<1||saved.snapshots.length>PO_LIMIT)
      throw new Error('Saved PO evidence cannot be read.');
    const snapshots=saved.snapshots.map(poStoredSnapshot);
    if(snapshots.some((x,i)=>i>0&&snapshots[i-1].number>=x.number))throw new Error('Saved PO revisions are not in source order.');
    const active=snapshots.find(x=>x.number===saved.activeNumber),latest=snapshots.at(-1);
    if(!active)throw new Error('The selected revision is not in the reviewed history.');
    return {id,snapshots,active,latest,stale:active.number!==latest.number,
      mismatchedTotal:/^(pcs|pieces)$/i.test(plan.order.unit||'pcs')&&Number.isFinite(plan.order.totalQty)&&active.total!==plan.order.totalQty};
  }
  function poRecord(plan,input,when=new Date().toISOString()){
    const v=poState(plan);
    if(input?.confirmed!==true)throw new Error('Confirm that you checked the PO revision and quantities against the source.');
    if(identityValue(input.po)!==identityValue(v.id.po)||identityValue(input.style)!==identityValue(v.id.style))
      throw new Error('The supplied PO number or style does not match this T&A.');
    const number=poRevisionNumber(input.revision);
    if(v.latest&&number<=v.latest.number)throw new Error('Enter a revision newer than the latest one already reviewed.');
    if(v.snapshots.length>=PO_LIMIT)throw new Error('This T&A has reached its reviewed PO history limit.');
    const entry=poStoredSnapshot({number,source:input.source,reviewedBy:input.reviewedBy,reviewedAt:when,rows:input.rows});
    return {...plan,poRevisionEvidence:{format:PO_SNAPSHOT_FORMAT,identity:v.id,
      activeNumber:v.active?.number??number,snapshots:[...v.snapshots,entry]}};
  }
  function poSelect(plan,expectedRevision){
    const v=poState(plan);
    if(!v.stale||v.latest.number!==expectedRevision)throw new Error('Review the current latest revision before selecting it.');
    return {...plan,poRevisionEvidence:{...plan.poRevisionEvidence,activeNumber:expectedRevision}};
  }
  const poRevisions=Object.freeze({view:poState,record:poRecord,selectLatest:poSelect});

  const api={poRevisions,CONTRACT_VERSION,MAX_REFERENCES,SOURCE_POLICIES,orderIdentity,normalizeReference,assessReference,displayStatus,attachReference,removeReference};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  root.VesaTnaIntegrationReferences=api;
})(typeof globalThis!=='undefined'?globalThis:this);
