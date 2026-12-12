/* APP-14 one global VESA shell; app-owned browser-local claims and explicit evidence.
 * The controller never fetches AQL, Shipment, PO, bank, email, SMS or external FX.
 */
(function(root){
'use strict';
class VesaClaimsWorkspace{
 static steps=Object.freeze([['summary','hintSummary'],['findings','hintFindings'],['evidence','hintEvidence'],['responses','hintResponses'],['agreements','hintAgreements'],['settlements','hintSettlements'],['decisions','hintDecisions'],['references','hintReferences'],['reports','hintReports'],['history','hintHistory']]);
 constructor(){
  this.main=document.getElementById('clmMain');this.dialog=document.getElementById('clmDialog');
  this.body=document.getElementById('clmDialogBody');this.file=document.getElementById('clmCopyFile');
  this.refFile=document.getElementById('clmReferenceFile');this.Ref=root.VesaClaimReviewedReference;
  this.R=root.VesaClaimsReportModel;this.refKind='aql';this.pendingRef=null;
  this.asOf=new Date().toISOString().slice(0,10);
  this.E=root.VesaClaimRegister;this.M=root.VesaClaimExposure;this.S=root.VesaClaimSettlementHistory;
  this.C=root.VesaClaimsCopyCodec;this.T=root.VesaClaimsCopy;
  const u=root.VesaAuth?.session?.()||{};
  this.store=new root.VesaClaimsLocalStore(u.email||'local-browser-user');
  this.current=null;this.section='summary';this.shell=null;this.previousFocus=null;
 }
 t(k){return this.T.t(k);}
 e(x){return String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
 btn(action,key,primary=false,id='',disabled=false){
  if(this.isReferenceTransfer(action))return '';
  return'<button type="button" class="clm-btn'+(primary?' primary':'')+
  '" data-action="'+this.e(action)+'"'+(id?' data-id="'+this.e(id)+'"':'')+(disabled?' disabled':'')+'>'+
  this.e(this.t(key))+'</button>';}
 field(k,required=false,type='text',wide=false,value=''){return'<label class="'+(wide?'wide':'')+'"><span>'+
  this.e(this.t(k))+'</span><input type="'+this.e(type)+'" name="'+this.e(k)+'" value="'+this.e(value)+
  '"'+(required?' required':'')+' maxlength="700"></label>';}
 select(k,values,wide=false){return'<label class="'+(wide?'wide':'')+'"><span>'+this.e(this.t(k))+
  '</span><select name="'+this.e(k)+'">'+values.map(([v,label])=>'<option value="'+this.e(v)+'">'+this.e(label)+'</option>').join('')+'</select></label>';}
 modal(title,html){
  this.previousFocus=document.activeElement;
  document.getElementById('clmDialogTitle').textContent=title;
  this.body.innerHTML=html;if(!this.dialog.open)this.dialog.showModal();
  this.dialog.addEventListener('close',()=>this.previousFocus?.focus?.(),{once:true});
  this.body.querySelector('input:not([type=hidden]),select,textarea,button')?.focus?.();
 }
 error(message){this.modal(this.t('invalid'),'<p class="clm-warning" role="alert">'+this.e(message)+'</p>');}
 download(content,name){const u=URL.createObjectURL(new Blob([content],{type:'application/json'}));
  const a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(u),1500);
 }
 start(){
  const Shell=root.VesaWorkspaceShell?.VesaWorkspaceShell;
  if(!Shell)throw Error('Shared VESA navigation unavailable');
  const u=root.VesaAuth?.session?.()||{};
  this.shell=new Shell({root:document.body,descriptor:{id:'claims-disputes',
   name:'VESA Claims & Disputes 360',route:'/apps/claims-disputes/',contentTarget:'#clmMain',
   userLabel:u.name||u.email||'',userRole:u.role||'',savedState:'Browser-local'},
   callbacks:{menu:n=>this.menu(n)}});this.shell.mount();
  document.getElementById('clmDialogClose').onclick=()=>this.dialog.close();
  this.main.addEventListener('click',event=>{
   const btn=event.target.closest('[data-action]');if(!btn)return;
   event.preventDefault();this.action(btn.dataset.action,btn.dataset.id||'');
   // Rendering replaces the activated shortcut; move focus into its destination.
   if(btn.closest('[data-case-handoff]')){
    const heading=this.main.querySelector(':scope > section:last-child h2');
    if(heading){heading.tabIndex=-1;heading.focus();}
   }
  });
  this.dialog.addEventListener('submit',event=>{
   const f=event.target.closest('form[data-form]');if(!f)return;event.preventDefault();this.submit(f);
  });
  this.file.addEventListener('change',async()=>{
   const file=this.file.files?.[0];this.file.value='';if(!file)return;
   try{if(file.size>this.C.maxLength)throw Error('Saved case file exceeds 2 MB safety limit');
    const record=this.C.decode(await file.text());
    if(this.store.load(record.id)){
     record.id=this.E.id('CASE-COPY');record.revision++;record.updatedAt=new Date().toISOString();
     record.audit.push({revision:record.revision,at:record.updatedAt,
      action:'Opened separate locally reviewed source copy; original preserved',recordId:record.id});
    }
    record.mode='local';this.store.save(record);this.current=record;this.resetReportDate();this.section='summary';this.render();
    this.modal(this.t('upload'),'<p class="clm-muted">Source copy opened separately. Other cases remain on this device.</p>');
   }catch(err){this.error(err.message);}
  });
  this.refFile.disabled=true;
  root.addEventListener('vesa-preferences-change',()=>this.render());
  root.VesaClaims360=this;this.render();
 }
 menu(name){
  const menu={Home:[['home','back'],['new','new'],['continue','continue'],['practice','practice']],
   File:[['save','save'],['download','download'],['upload','upload']],
   Edit:[['add-finding','addFinding'],['add-evidence','addEvidence'],['add-response','addResponse'],
    ['add-agreement','addAgreement'],['add-settlement','addSettlement'],['add-decision','addDecision']],
   View:[['summary','summary'],['findings','findings'],['evidence','evidence'],['responses','responses'],
    ['agreements','agreements'],['settlements','settlements'],['decisions','decisions'],['references','references'],['history','history'],['reports','reports']],
   Tools:[['summary','summary'],['asof','selectAsOf'],['report','report'],['excel','excel'],['print','print']],Help:[['help','help']]};
  this.modal(name,'<div class="clm-actions">'+(menu[name]||[]).map(([a,k])=>'<button type="button" class="clm-btn" data-menu-action="'+this.e(a)+'">'+this.e(this.t(k))+'</button>').join('')+'</div>');
  this.body.querySelectorAll('[data-menu-action]').forEach(x=>x.onclick=()=>{this.dialog.close();this.action(x.dataset.menuAction);});
 }
 // Keep history readable while preventing new inter-app transfers.
 isReferenceTransfer(action){return ['reference-select','source-confirm'].includes(action);}
 action(name,id=''){
  if(this.isReferenceTransfer(name))return;
  try{
  if(name==='home'){this.current=null;this.section='summary';this.render();return;}
  if(name==='new'){this.form('new');return;}
  if(name==='practice'||name==='preview'){
   if(name==='preview'&&(this.current||!VesaClaimsWorkspace.steps.some(([step])=>step===id)))
    throw Error('Return to All Cases for a valid practice section');
   this.current=this.practiceExample();this.resetReportDate();this.section=name==='practice'?'summary':id;
   this.render();return;
  }
  if(name==='continue'){const list=this.store.list();if(!list.length)throw Error(this.t('none'));this.action('load',list[0].id);return;}
  if(name==='load'){const p=this.store.load(id);if(!p)throw Error('Saved claim not found on this device');
   this.current=p;this.resetReportDate();this.section='summary';this.render();return;}
  if(name==='save'){if(!this.current||this.current.mode==='practice')throw Error(this.t('practiceOnly'));
   this.store.save(this.current);this.render();return;}
  if(name==='download'){if(!this.current||this.current.mode==='practice')throw Error(this.t('practiceOnly'));
   this.download(this.C.encode(this.current),'VESA-CLAIM-'+this.current.id+'.vesaclaim');return;}
  if(name==='upload'){this.file.click();return;}
  if(['summary','findings','evidence','responses','agreements','settlements','decisions','references','reports','history'].includes(name)){
   if(!this.current)throw Error('Open a claim case first');this.section=name;this.render();return;}
  if(name==='asof'){if(!this.current)throw Error('Open case first');this.form('asof');return;}
  if(name==='reference-select'){if(!this.current||this.current.mode==='practice')throw Error('Open editable claim first');this.form('reference-select');return;}
  if(name==='report'){if(!this.current)throw Error('Open case first');this.section='reports';this.render();return;}
  if(name==='excel'){this.excel();return;}
  if(name==='print'){if(!this.current)throw Error('Open case before Print');this.section='reports';this.render();root.print();return;}
  if(name==='help'){this.modal(this.t('help'),'<p class="clm-warning">'+this.e(this.t('warning'))+'</p>'+
   '<p>'+this.e(this.t('noApproval'))+'</p><p>'+this.e(this.t('noEmail'))+'</p>');return;}
  if(['add-finding','add-evidence','add-response','add-agreement','add-settlement','add-decision'].includes(name)){
   if(!this.current||this.current.mode==='practice')throw Error(this.t('practiceOnly'));
   this.form(name);return;}
 }catch(err){this.error(err.message);}}
 /** Produce a fictional claim lifecycle through original pure validators; never persist. */
 resetReportDate(){
  const today=new Date().toISOString().slice(0,10);
  const {openedDate,reviewDate}=this.current.header;
  this.asOf=[today,openedDate,reviewDate].sort().at(-1);
 }
 practiceExample(){
  let p=this.E.create({caseNumber:'SYN-CLAIM-001',buyer:'SYN BUYER',supplier:'SYN SUPPLIER',
   poNo:'SYN-PO-10',shipmentRef:'SYN SHIPMENT-2',
   claimCategory:'SYN ALLEGED SHORT SHIPMENT',openedDate:'2026-10-17',
   sourceRef:'SYN CASE REGISTER',allegationSummary:'SYN quantity discrepancy for review',
   reviewedBy:'SYN MERCHANDISER',reviewDate:'2026-10-17'});
  p=this.E.append(p,'finding',{id:'SYN-F1',category:'SHORT SHIPMENT',
   description:'SYN CARTON COUNT VARIANCE',affectedQty:20,quantityUnit:'pieces',
   sourceRef:'SYN PACKING NOTE',sourceDate:'2026-10-17',reviewedBy:'SYN QA',
   reviewDate:'2026-10-17',valueReviewState:'locally-reviewed-claim-value',
   allegedAmount:'125.50',currency:'USD',amountSourceRef:'SYN CLAIM VALUE SOURCE',
   amountReviewedBy:'SYN FINANCE',amountReviewDate:'2026-10-17'});
  p=this.E.append(p,'finding',{id:'SYN-F2',category:'SHADE REVIEW',
   description:'SYN UNVALUED ALLEGATION',affectedQty:5,quantityUnit:'pieces',
   sourceRef:'SYN SHADE NOTE',sourceDate:'2026-10-17',reviewedBy:'SYN QA',
   reviewDate:'2026-10-17',valueReviewState:'needs-information',allegedAmount:null});
  p=this.E.append(p,'evidence',{id:'SYN-AQL-EVIDENCE',sourceApp:'AQL',
   recordType:'InspectionRef',recordId:'SYN-AQL-1',revisionId:'R2',
   sourceRef:'SYN AQL EXCERPT',summary:'SYN read-only finding; liability not admitted',
   sourceDate:'2026-10-17',reviewedBy:'SYN INSPECTOR',reviewDate:'2026-10-17'});
  p=this.E.append(p,'response',{id:'SYN-RESPONSE-1',party:'SYN SUPPLIER',
   summary:'SYN supplier disputes quantity discrepancy',receivedDate:'2026-10-17',
   sourceRef:'SYN DOCUMENTED REPLY',reviewedBy:'SYN MERCHANDISER',
   reviewDate:'2026-10-17',stance:'disputed'});
  p=this.E.append(p,'agreement',{id:'SYN-AGREEMENT-1',
   agreedAmount:'80.00',currency:'USD',agreementDate:'2026-10-17',
   sourceRef:'SYN AGREEMENT EXAMPLE',externalAuthorityRef:'SYN FICTIONAL SIGNED REFERENCE',
   externallyNamedParty:'SYN BUYER AND SUPPLIER',reviewedBy:'SYN CLAIM REVIEWER',
   reviewDate:'2026-10-17',authorityState:'outside-party-evidence-entered-locally'});
  p=this.E.append(p,'settlement',{id:'SYN-CREDIT-DRAFT',agreementId:'SYN-AGREEMENT-1',
   kind:'draft-credit',amount:'20.00',currency:'USD',recordedDate:'2026-10-18',
   sourceRef:'SYN CREDIT DRAFT',reviewedBy:'SYN FINANCE',reviewDate:'2026-10-18'});
  p=this.E.append(p,'settlement',{id:'SYN-RECEIPT-1',agreementId:'SYN-AGREEMENT-1',
   kind:'documented-receipt',amount:'30.00',currency:'USD',recordedDate:'2026-10-19',
   sourceRef:'SYN DOCUMENTED RECEIPT',reviewedBy:'SYN FINANCE',
   reviewDate:'2026-10-19',actualReceiptRef:'SYN-RECEIPT-DOC-1',
   receiptReviewedBy:'SYN REVIEWER',receiptReviewDate:'2026-10-19'});
  p=this.E.append(p,'decision',{id:'SYN-CASE-REVIEW',
   newState:'in-review',decisionDate:'2026-10-17',decisionSourceRef:'SYN CASE REVIEW NOTE',
   reviewedBy:'SYN CLAIM OWNER',reviewDate:'2026-10-17'});
  p.mode='practice';
  const valid=this.E.validate(p);if(!valid.ok)throw Error('Fictional claim invalid: '+valid.errors.join('; '));
  return p;
 }
 /** Reveal all ten original case panels without localStorage writes or external approval. */
 journey(){
  const t=k=>this.e(this.t(k));
  const cards=VesaClaimsWorkspace.steps.map(([step,hint],i)=>
   '<button type="button" class="clm-btn clm-journey-card" data-action="preview" data-id="'+this.e(step)+
   '" aria-label="'+t('journeyOpen')+' · '+t(step)+'" aria-describedby="clmPracticeHint'+i+'">'+
   '<span class="clm-journey-step" aria-hidden="true">'+String(i+1).padStart(2,'0')+'</span>'+
   '<span class="clm-journey-label"><strong>'+t(step)+'</strong><small id="clmPracticeHint'+i+'">'+t(hint)+'</small></span>'+
   '<span class="clm-journey-arrow" aria-hidden="true">→</span></button>');
  return '<section class="clm-card" aria-labelledby="clmJourneyTitle"><h2 id="clmJourneyTitle">'+
   t('journeyTitle')+'</h2><p class="clm-muted">'+t('journeyLead')+'</p>'+
   '<div class="clm-journey">'+cards.join('')+'</div></section>';
 }
 excel(){
  if(!this.current)throw Error('Open a source claim case first');
  if(!root.XLSX)throw Error('Bundled Excel library unavailable');
  const valid=this.E.validate(this.current);if(!valid.ok)throw Error(valid.errors.join('; '));
  const book=root.XLSX.utils.book_new();
  for(const [name,rows]of Object.entries(this.R.rows(this.current,this.asOf))){
   root.XLSX.utils.book_append_sheet(book,root.XLSX.utils.aoa_to_sheet(this.R.excelRows(name,rows)),name.slice(0,31));
  }
  root.XLSX.writeFile(book,'VESA-CLAIMS-'+this.current.id+'.xlsx');
 }
 table(head,rows){return'<div class="clm-scroll"><table class="clm-table"><thead><tr>'+
  head.map(x=>'<th>'+this.e(x)+'</th>').join('')+'</tr></thead><tbody>'+
  rows.map(row=>'<tr>'+row.map(v=>'<td>'+this.e(v===undefined||v===null||v===''?this.t('needs'):v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';}
 render(){
  const e=v=>this.e(v??this.t('needs')),t=k=>e(this.t(k));
  const banner='<section class="clm-card"><h1>'+t('title')+'</h1><p class="clm-muted">'+t('lead')+'</p>'+
   '<p class="clm-warning">'+t('notice')+'</p></section>';
  if(!this.current){
   let entries=[];try{entries=this.store.list();}catch(err){this.main.innerHTML=banner+
    '<section role="alert" class="clm-card clm-warning">'+e(err.message)+'</section>'+this.btn('upload','upload');return;}
   this.main.innerHTML=banner+'<section class="clm-card"><div class="clm-actions">'+
    this.btn('new','new',true)+this.btn('continue','continue')+this.btn('upload','upload')+
    this.btn('practice','practice')+'</div><h2>'+t('openRecords')+'</h2>'+
    (entries.length?entries.map(x=>'<div class="clm-record"><span><b>'+e(x.caseNumber)+
     '</b><small>'+e(x.buyer)+' / Rev '+e(x.revision)+'</small></span>'+this.btn('load','open',false,x.id)+
     '</div>').join(''):'<p class="clm-muted">'+t('none')+'</p>')+'</section>'+this.journey();
   this.shell?.setSavedState('unsaved');return;
  }
  const p=this.current,practice=p.mode==='practice',checked=this.E.validate(p),
   status=checked.ok?this.E.localStatus(p):{state:'Needs Information'};
  const tabs=VesaClaimsWorkspace.steps.map(([step])=>step);
  this.main.innerHTML=banner+'<section class="clm-card"><h2>'+e(p.header.caseNumber)+
   ' — '+e(p.header.claimCategory)+'</h2><p class="clm-muted">'+e(p.header.buyer)+' / '+
   e(p.header.supplier)+' / '+t('state')+': '+e(status.state)+'</p>'+
   '<p class="clm-warning">'+t('status')+' / '+(practice?t('practiceOnly'):t('localOnly'))+'</p>'+
   '<div class="clm-actions">'+this.btn('home','back')+this.btn('save','save',true,'',practice)+
   this.btn('download','download',false,'',practice)+'</div></section>'+
   '<nav class="clm-tabs" aria-label="Claims sections">'+tabs.map(k=>'<button type="button" class="clm-btn" data-action="'+k+
    '" aria-current="'+(this.section===k)+'">'+t(k)+'</button>').join('')+'</nav>'+
   (!checked.ok?'<section class="clm-card clm-warning" role="alert">'+e(checked.errors.join('; '))+'</section>':'')+
   this.panel(p,practice);
  this.shell?.setSavedState('saved');
 }
 /**
  * Render cross-links between existing evidence, response, decision, and
  * payment panels. These links do not advance case state or verify a receipt.
  */
 caseHandoff(destination,includeNote=false){
  return '<div data-case-handoff>'+
   (includeNote?'<p class="clm-muted">'+this.e(this.t('caseHandoff'))+'</p>':'')+
   '<div class="clm-actions">'+this.btn(destination,destination)+'</div></div>';
 }
 panel(p,practice){
  const t=k=>this.t(k),e=v=>this.e(v??this.t('needs'));
  const head=(key,action,label)=>'<div class="clm-actions"><h2>'+e(t(key))+'</h2>'+
   (action?this.btn(action,label,true,'',practice):'')+'</div>';
  if(this.section==='summary'){
   const view=this.S.atDate(p,this.asOf),a=this.M.summarize(view),s=this.S.reconcile(p,this.asOf),status=this.E.localStatus(view);
   return'<section class="clm-card">'+head('summary','add-finding','addFinding')+
    this.btn('asof','selectAsOf')+' · '+e(this.asOf)+
    '<div class="clm-grid">'+[['findings',view.findings.length],['evidence',view.evidence.length],
      ['responses',view.responses.length],['state',status.state]].map(([k,v])=>
     '<div class="clm-stat"><strong>'+e(v)+'</strong><small>'+e(t(k))+'</small></div>').join('')+'</div>'+
    '<h2>'+e(t('claimedExposure'))+'</h2>'+this.table([t('currency'),t('claimedExposure'),t('notLiability')],
      a.byCurrency.map(x=>[x.currency,x.sourceReviewedAllegedExposure,'YES']))+
    '<p class="clm-muted">'+e(t('unknown'))+': '+e(a.unknownFindings.length)+'</p>'+
    '<h2>'+e(t('balance'))+'</h2>'+this.table([t('currency'),t('agreedTotal'),t('localActual'),t('balance')],
      s.byAgreement.map(x=>[x.currency,x.agreedSourceAmount,x.sourceReviewedActualReceipts,
       x.outstandingAgainstDocumentedAgreement]))+
    '<p class="clm-warning">'+e(t('warning'))+'</p></section>';
  }
  if(this.section==='findings')return'<section class="clm-card">'+head('findings','add-finding','addFinding')+
   this.table([t('category'),t('description'),t('affectedQty'),t('allegedAmount'),t('currency'),
    t('valueReviewState'),t('sourceRef')],p.findings.map(f=>[
    f.category,f.description,f.affectedQty,f.allegedAmount||null,f.currency||null,f.valueReviewState,f.sourceRef]))+'</section>';
  if(this.section==='evidence')return'<section class="clm-card">'+head('evidence','add-evidence','addEvidence')+
   this.caseHandoff('responses')+
   this.table([t('sourceApp'),t('recordType'),t('recordId'),t('revisionId'),t('evidenceSummary'),t('sourceRef')],
    p.evidence.map(x=>[x.sourceApp,x.recordType,x.recordId,x.revisionId,x.summary,x.sourceRef]))+'</section>';
  if(this.section==='responses')return'<section class="clm-card">'+head('responses','add-response','addResponse')+
   this.caseHandoff('decisions',true)+
   this.table([t('party'),t('receivedDate'),t('stance'),t('responseSummary'),t('sourceRef')],
    p.responses.map(x=>[x.party,x.receivedDate,x.stance,x.summary,x.sourceRef]))+'</section>';
  if(this.section==='agreements')return'<section class="clm-card">'+head('agreements','add-agreement','addAgreement')+
   this.caseHandoff('settlements')+
   this.table(['ID',t('agreedAmount'),t('currency'),t('agreementDate'),t('externalAuthorityRef'),t('sourceRef')],
    p.agreements.map(x=>[x.id,x.agreedAmount,x.currency,x.agreementDate,x.externalAuthorityRef,x.sourceRef]))+'</section>';
  if(this.section==='settlements')return'<section class="clm-card">'+head('settlements','add-settlement','addSettlement')+
   this.table([t('agreementId'),t('kind'),t('amount'),t('currency'),t('actualReceiptRef'),t('sourceRef')],
    p.settlements.map(x=>[x.agreementId,x.kind,x.amount,x.currency,x.actualReceiptRef||null,x.sourceRef]))+
   '<p class="clm-warning">'+e(t('noApproval'))+'</p></section>';
  if(this.section==='decisions')return'<section class="clm-card">'+head('decisions','add-decision','addDecision')+
   this.caseHandoff('agreements')+
   this.table([t('newState'),t('decisionDate'),t('decisionSourceRef'),t('externalAuthorityRef')],
    p.decisions.map(x=>[x.newState,x.decisionDate,x.decisionSourceRef,x.externalAuthorityRef||null]))+'</section>';
  if(this.section==='references')return'<section class="clm-card">'+head('references','reference-select','referenceSelect')+
   '<p class="clm-warning">'+e(t('sourceNotice'))+'</p>'+
   this.table([t('refKind'),t('sourceApp'),t('sourceRecord'),t('localReviewer'),t('localReviewDate')],
    (p.manualReferences||[]).map(x=>[x.kind,x.source.sourceApp,x.source.recordId,x.localReviewer,x.localReviewDate]))+
   '</section>';
  if(this.section==='reports')return'<section class="clm-card clm-print-card"><div class="clm-actions">'+
   this.btn('asof','selectAsOf')+this.btn('excel','excel',true)+this.btn('print','print')+'</div>'+this.R.html(p,this.asOf)+'</section>';
  return'<section class="clm-card">'+head('history')+
   this.table(['Rev','Timestamp','Action','Source ID'],p.audit.map(x=>[x.revision,x.at,x.action,x.recordId||null]))+'</section>';
 }
 form(kind){
  const e=v=>this.e(v),t=k=>this.t(k);
  let body='';
  if(kind==='new')body=['caseNumber','buyer','supplier','poNo','shipmentRef','claimCategory'].map(k=>this.field(k,true)).join('')+
   this.field('openedDate',true,'date')+this.field('sourceRef',true,'text',true)+
   this.field('allegationSummary',true,'text',true)+this.field('reviewedBy',true)+this.field('reviewDate',true,'date');
  if(kind==='add-finding')body=this.field('category',true)+this.field('description',true,'text',true)+
   this.field('affectedQty',true,'number')+this.field('quantityUnit',true)+
   this.field('sourceRef',true,'text',true)+this.field('sourceDate',true,'date')+
   this.field('reviewedBy',true)+this.field('reviewDate',true,'date')+
   this.select('valueReviewState',[['needs-information',t('needs')],
    ['locally-reviewed-claim-value','Locally entered with separate amount evidence']],true)+
   this.field('allegedAmount')+this.field('currency')+this.field('amountSourceRef')+
   this.field('amountReviewedBy')+this.field('amountReviewDate',false,'date');
  if(kind==='add-evidence')body=this.field('sourceApp',true)+this.field('recordType',true)+
   this.field('recordId',true)+this.field('revisionId',true)+
   this.field('sourceRef',true,'text',true)+this.field('evidenceSummary',true,'text',true)+
   this.field('sourceDate',true,'date')+this.field('reviewedBy',true)+this.field('reviewDate',true,'date');
  if(kind==='add-response')body=this.field('party',true)+this.field('responseSummary',true,'text',true)+
   this.field('receivedDate',true,'date')+this.field('sourceRef',true,'text',true)+
   this.field('reviewedBy',true)+this.field('reviewDate',true,'date')+
   this.select('stance',[['pending','Pending'],['disputed',t('disputed')],
    ['proposed','Proposed'],['acknowledged-receipt-only','Acknowledged receipt only']]);
  if(kind==='add-agreement')body=this.field('agreedAmount',true)+this.field('currency',true)+
   this.field('agreementDate',true,'date')+this.field('sourceRef',true,'text',true)+
   this.field('externalAuthorityRef',true)+this.field('externallyNamedParty',true)+
   this.field('reviewedBy',true)+this.field('reviewDate',true,'date');
  if(kind==='add-settlement'){
   if(!this.current?.agreements.length)throw Error('Record an independently evidenced agreement first');
   body=this.select('agreementId',this.current.agreements.map(x=>[x.id,x.id+' / '+x.currency]),true)+
    this.select('kind',[['draft-credit',t('draft')],['documented-receipt',t('actual')]],true)+
    this.field('amount',true)+this.field('currency',true)+this.field('recordedDate',true,'date')+
    this.field('sourceRef',true,'text',true)+this.field('reviewedBy',true)+this.field('reviewDate',true,'date')+
    this.field('actualReceiptRef')+this.field('receiptReviewedBy')+this.field('receiptReviewDate',false,'date');
  }
  if(kind==='add-decision')body=this.select('newState',[['open','Open'],['in-review','In review'],
   ['agreed','Agreed (documentary)'],['rejected','Rejected (documentary)'],['closed','Closed (documentary)']],true)+
   this.field('decisionDate',true,'date')+this.field('decisionSourceRef',true,'text',true)+
   this.field('reviewedBy',true)+this.field('reviewDate',true,'date')+
   this.field('externalAuthorityRef')+this.field('externallyNamedParty')+
   this.select('closureBasis',[['','Not closing'],['documented-settlement','Documented settlement'],
    ['documented-rejection','Documented rejection'],['documented-withdrawal','Documented withdrawal']],true);
  if(kind==='asof')body=this.field('asOf',true,'date',true,this.asOf);
  if(kind==='reference-select')body='<p class="wide clm-warning">'+e(t('sourceNotice'))+'</p>'+
   this.select('refKind',[['aql','Manually enveloped AQL InspectionRef (source only)'],
    ['shipment','VESA Shipment & Documentation — ShipmentFile'],
    ['po','VESA Purchase Order — PurchaseOrder']],true);
  if(kind==='source-confirm'){
   if(!this.pendingRef)throw Error('Choose an AQL/Shipment/PO source first');
   body='<p class="wide clm-warning">'+e(t('sourceNotice'))+'</p>'+
    '<p class="wide">'+e(this.pendingRef.sourceApp)+' / '+e(this.pendingRef.recordId)+' / '+
    e(this.pendingRef.revisionId)+'</p>'+this.field('localReviewer',true)+
    this.field('localReviewDate',true,'date')+
    '<label class="wide clm-confirm"><input type="checkbox" name="identityConfirmed" value="yes" required>'+
    '<span>'+e(t('identityConfirmed'))+'</span></label>';
  }
  if(!body)throw Error('Unsupported source-entry form');
  const name={new:'new','add-finding':'addFinding','add-evidence':'addEvidence',
   'add-response':'addResponse','add-agreement':'addAgreement','add-settlement':'addSettlement',
   'add-decision':'addDecision',asof:'selectAsOf','reference-select':'referenceSelect','source-confirm':'referenceSelect'}[kind];
  this.modal(this.t(name),'<form class="clm-form" data-form="'+e(kind)+'">'+body+
   '<div class="wide clm-actions"><button class="clm-btn primary" type="submit">'+e(t('submit'))+'</button></div></form>');
 }
 submit(form){
  const data=new FormData(form),get=k=>String(data.get(k)??'').trim(),kind=form.dataset.form;
  try{
   if(kind==='asof'){if(!this.E.date(get('asOf')))throw Error('Choose exact valid report as-of date');this.S.atDate(this.current,get('asOf'));this.asOf=get('asOf');this.section='reports';}
   else if(kind==='reference-select'){
    if(!this.current||this.current.mode==='practice')throw Error('Open editable case first');
    this.refKind=get('refKind');this.dialog.close();this.refFile.click();return;
   }else if(kind==='source-confirm'){
    if(!this.current||!this.pendingRef||this.current.mode==='practice')throw Error('Select reviewed local original case evidence');
    const proposed=this.Ref.append(this.current,this.refKind,this.pendingRef,{
     localReviewer:get('localReviewer'),localReviewDate:get('localReviewDate'),
     identityConfirmed:get('identityConfirmed')==='yes'});
    this.store.save(proposed);this.current=proposed;this.pendingRef=null;this.section='references';
   }else if(kind==='new'){
    const h={};for(const k of ['caseNumber','buyer','supplier','poNo','shipmentRef','claimCategory',
     'openedDate','sourceRef','allegationSummary','reviewedBy','reviewDate'])h[k]=get(k);
    const p=this.E.create(h);
    if(this.store.read().some(x=>x.header?.caseNumber.toUpperCase()===h.caseNumber.toUpperCase()&&
     x.header?.buyer.toUpperCase()===h.buyer.toUpperCase()))
     throw Error('Possible duplicate case for this buyer; please open saved case first');
    this.store.save(p);this.current=p;this.resetReportDate();this.section='summary';
   }else{
    if(!this.current||this.current.mode==='practice')throw Error(this.t('practiceOnly'));
    const entry={id:this.E.id('CLM-SOURCE')},maps={
     'add-finding':['category','description','quantityUnit','sourceRef','sourceDate','reviewedBy','reviewDate',
      'valueReviewState','allegedAmount','currency','amountSourceRef','amountReviewedBy','amountReviewDate'],
     'add-evidence':['sourceApp','recordType','recordId','revisionId','sourceRef','sourceDate','reviewedBy','reviewDate'],
     'add-response':['party','receivedDate','sourceRef','reviewedBy','reviewDate','stance'],
     'add-agreement':['currency','agreedAmount','agreementDate','sourceRef','externalAuthorityRef',
      'externallyNamedParty','reviewedBy','reviewDate'],
     'add-settlement':['agreementId','kind','amount','currency','recordedDate','sourceRef','reviewedBy','reviewDate',
      'actualReceiptRef','receiptReviewedBy','receiptReviewDate'],
     'add-decision':['newState','decisionDate','decisionSourceRef','reviewedBy','reviewDate',
      'externalAuthorityRef','externallyNamedParty','closureBasis']
    };
    if(!maps[kind])throw Error('Unknown claim event type');
    for(const k of maps[kind])entry[k]=get(k);
    if(kind==='add-finding')entry.affectedQty=Number(get('affectedQty'));
    if(kind==='add-evidence')entry.summary=get('evidenceSummary');
    if(kind==='add-response')entry.summary=get('responseSummary');
    if(kind==='add-agreement')entry.authorityState='outside-party-evidence-entered-locally';
    if(kind==='add-finding'&&entry.valueReviewState==='needs-information')entry.allegedAmount=null;
    const type=kind.slice(4);
    const proposed=this.E.append(this.current,type,entry);
    this.store.save(proposed);this.current=proposed;
    this.section={finding:'findings',evidence:'evidence',response:'responses',agreement:'agreements',
     settlement:'settlements',decision:'decisions'}[type]||'summary';
   }
   this.dialog.close();this.render();
  }catch(err){
   let n=form.querySelector('[role=alert]');
   if(!n){n=document.createElement('p');n.className='wide clm-warning';n.setAttribute('role','alert');form.prepend(n);}
   n.textContent=err.message;
  }
 }
}
root.VesaClaimsWorkspace=VesaClaimsWorkspace;
})(typeof globalThis!=='undefined'?globalThis:this);
