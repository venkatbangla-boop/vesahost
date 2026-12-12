/* APP-08 local Factory Vendor workspace; all global header/menu/account owned by VESA shared shell.
 * All documents and capacities are unverified source declarations, not compliance statements.
 */
(function(root){
'use strict';
class FactoryVendorWorkspace{
 // The controller owns only task navigation, not external compliance verification.
 static steps=Object.freeze([["summary","hintSummary"],["sites","hintSites"],["capabilities","hintCapabilities"],["documents","hintDocuments"],["onboarding","hintOnboarding"],["performance","hintPerformance"],["references","hintReferences"],["reports","hintReports"],["history","hintHistory"]]);
 constructor(){
  this.main=document.getElementById('fvMain');this.dialog=document.getElementById('fvDialog');
  this.body=document.getElementById('fvDialogBody');this.file=document.getElementById('fvCopyFile');
  this.refFile=document.getElementById('fvReferenceFile');this.pendingRef=null;this.refKind='po';
  this.Ref=root.VesaFactoryVendorReviewedReference;this.R=root.VesaFactoryVendorReportModel;
  this.E=root.VesaFactoryVendorProfile;this.C=root.VesaFactoryCertificationEvidence;
  this.Match=root.VesaFactoryCapabilityMatcher;this.Codec=root.VesaFactoryVendorCopyCodec;this.T=root.VesaFactoryVendorCopy;
  const user=root.VesaAuth?.session?.()||{};
  this.store=new root.VesaFactoryVendorLocalStore(user.email||'local-browser-user');
  this.current=null;this.section='summary';this.shell=null;this.focusBefore=null;
  this.asOf=new Date().toISOString().slice(0,10);
 }
 t(key){return this.T.t(key);}
 e(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
 btn(action,label,primary=false,id='',disabled=false){
  if(this.isReferenceTransfer(action))return '';
  return '<button class="fv-btn'+(primary?' primary':'')+'" type="button" data-action="'+this.e(action)+'"'+(id?' data-id="'+this.e(id)+'"':'')+(disabled?' disabled':'')+'>'+this.e(this.t(label))+'</button>';}
 field(key,value='',type='text',attrs='',wide=false){return '<label class="'+(wide?'wide':'')+'"><span>'+this.e(this.t(key))+'</span><input type="'+this.e(type)+'" name="'+this.e(key)+'" value="'+this.e(value)+'" '+attrs+'></label>';}
 choose(key,values,selected='',wide=false){return '<label class="'+(wide?'wide':'')+'"><span>'+this.e(this.t(key))+'</span><select name="'+this.e(key)+'">'+values.map(([value,label])=>'<option value="'+this.e(value)+'"'+(String(value)===String(selected)?' selected':'')+'>'+this.e(label)+'</option>').join('')+'</select></label>';}
 number(key,value='',required=false){return this.field(key,value,'number','min="0" max="100000000" step="1"'+(required?' required':''));}
 modal(title,content){this.focusBefore=document.activeElement;document.getElementById('fvDialogTitle').textContent=title;this.body.innerHTML=content;
  if(!this.dialog.open)this.dialog.showModal();this.dialog.addEventListener('close',()=>this.focusBefore?.focus?.(),{once:true});
  this.body.querySelector('input:not([type=hidden]),select,button')?.focus?.();}
 error(message){this.modal(this.t('errors'),'<p class="fv-warning" role="alert">'+this.e(message)+'</p>');}
 start(){const Shell=root.VesaWorkspaceShell?.VesaWorkspaceShell;if(!Shell){this.main.textContent='Shared VESA workspace unavailable';return;}
  const user=root.VesaAuth?.session?.()||{};
  this.shell=new Shell({root:document.body,descriptor:{id:'factory-vendor',name:'VESA Factory & Vendor 360',
   route:'/apps/factory-vendor/',contentTarget:'#fvMain',userLabel:user.name||user.email||'',
   userRole:user.role||'',savedState:'Browser-local'},callbacks:{menu:name=>this.menu(name)}});this.shell.mount();
  document.getElementById('fvDialogClose').onclick=()=>this.dialog.close();
  this.main.addEventListener('click',event=>{const b=event.target.closest('[data-action]');if(!b)return;event.preventDefault();this.action(b.dataset.action,b.dataset.id||'');});
  this.dialog.addEventListener('submit',event=>{const form=event.target.closest('form[data-form]');if(!form)return;event.preventDefault();this.submit(form);});
  this.file.addEventListener('change',async()=>{const file=this.file.files?.[0];this.file.value='';if(!file)return;
   try{if(file.size>this.Codec.maxLength)throw Error('Saved vendor file is too large');
    const p=this.Codec.decode(await file.text());if(this.store.load(p.id)){
     p.id=this.E.id('FVD-COPY');p.audit.push({revision:p.revision,at:new Date().toISOString(),action:'Separate saved vendor copy recovered'});
    }p.mode='local';this.store.save(p);this.current=p;this.section='summary';this.render();
    this.modal(this.t('upload'),'<p class="fv-note">Saved vendor copy opened separately; your earlier reviews remain unchanged.</p>');
   }catch(error){this.error(error.message);}
  });
  this.refFile.disabled=true;
  root.addEventListener('vesa-preferences-change',()=>this.render());root.VesaFactoryVendor360=this;this.render();
 }
 menu(name){const menu={Home:[['home','back'],['new','new'],['continue','continue'],['practice','practice']],
  File:[['save','save'],['download','download'],['upload','upload']],
  Edit:[['add-site','addSite'],['add-capability','addCapability'],['add-certificate','addCertificate'],['add-review','addReview'],['add-performance','addPerformance']],
  View:[['summary','summary'],['sites','sites'],['capabilities','capabilities'],['documents','documents'],['onboarding','onboarding'],['performance','performance'],['references','references'],['reports','reports'],['history','history']],
  Tools:[['report','report'],['excel','excel'],['print','print']],Help:[['help','help']]};
  this.modal(name,'<div class="fv-actions">'+(menu[name]||[]).map(([action,label])=>'<button type="button" class="fv-btn" data-dialog-action="'+this.e(action)+'">'+this.e(this.t(label))+'</button>').join('')+'</div>');
  this.body.querySelectorAll('[data-dialog-action]').forEach(x=>x.onclick=()=>{this.dialog.close();this.action(x.dataset.dialogAction);});
 }
 excel(){if(!this.current)throw Error('Open a saved vendor record first');
  if(!root.XLSX)throw Error('Local Excel workbook library unavailable');
  const check=this.E.validate(this.current);if(!check.ok)throw Error(check.errors.join('; '));
  const book=root.XLSX.utils.book_new();
  for(const [name,rows] of Object.entries(this.R.rows(this.current,this.asOf))){
   root.XLSX.utils.book_append_sheet(book,root.XLSX.utils.aoa_to_sheet(this.R.excelRows(name,rows)),name.slice(0,31));
  }
  root.XLSX.writeFile(book,'VESA-FACTORY-'+this.current.id+'.xlsx');
 }
 download(text,name,type){const a=document.createElement('a'),url=URL.createObjectURL(new Blob([text],{type}));a.href=url;a.download=name;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1300);}
 // Keep history readable while preventing new inter-app transfers.
 isReferenceTransfer(action){return ['reference-select','source-confirm'].includes(action);}
 action(name,id=''){
  if(this.isReferenceTransfer(name))return;
  try{
  if(name==='home'){this.current=null;this.section='summary';this.render();return;}
  if(name==='new'){this.form('new');return;}
  if(name==='practice'||name==='preview'){
   if(name==='preview'&&(this.current||!FactoryVendorWorkspace.steps.some(([s])=>s===id)))
    throw Error('Return to All Vendors for a valid practice step');
   this.current=this.practiceExample();
   this.section=name==='practice'?'summary':id;this.render();return;
  }
  if(name==='continue'){const list=this.store.list();if(!list.length)throw Error(this.t('none'));this.action('load',list[0].id);return;}
  if(name==='load'){const p=this.store.load(id);if(!p)throw Error('Saved vendor record not found');this.current=p;this.section='summary';this.render();return;}
  if(name==='save'){if(!this.current||this.current.mode==='practice')throw Error('Open a local vendor record first');this.store.save(this.current);this.render();return;}
  if(name==='download'){if(!this.current||this.current.mode==='practice')throw Error('Open a saved local vendor record first');
   this.download(this.Codec.encode(this.current),'VESA-FACTORY-'+this.current.id+'.vesavendor','application/json');return;}
  if(name==='upload'){this.file.click();return;}
  if(['summary','sites','capabilities','documents','onboarding','performance','references','reports','history'].includes(name)){
   if(!this.current)throw Error('Open a vendor record first');this.section=name;this.render();return;}
  if(name==='report'){if(!this.current)throw Error('Open a vendor record first');this.section='reports';this.render();return;}
  if(name==='excel'){this.excel();return;}
  if(name==='print'){if(!this.current)throw Error('Open a vendor record before printing');
   this.section='reports';this.render();root.print();return;}
  if(name==='reference-select'){if(!this.current||this.current.mode==='practice')throw Error('Open a saved vendor record first');
   this.form('reference-select');return;}
  if(name==='help'){this.modal(this.t('help'),'<p class="fv-warning">'+this.e(this.t('warning'))+'</p><p>'+this.e(this.t('noApproval'))+'</p>');return;}
  if(['add-site','add-capability','add-certificate','add-review','add-performance'].includes(name)){
   if(!this.current||this.current.mode==='practice')throw Error('Open a saved vendor record for editing');this.form(name);return;}
 }catch(error){this.error(error.message);}}
 table(headers,rows){return '<div class="fv-scroll"><table class="fv-table"><thead><tr>'+headers.map(h=>'<th>'+this.e(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+this.e(v??this.t('needs'))+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';}

 /**
  * Build source-valid but wholly fictional vendor evidence by using the
  * existing append-only domain. Never treat a received document as verified
  * certification, or declared capacity as guaranteed availability.
  */
 practiceExample(){
  let p=this.E.create({vendorName:'SYNTHETIC TRAINING VENDOR',country:'BD',
   sourceRef:'SYNTHETIC VENDOR DECLARATION — UNVERIFIED'});
  const siteId='DEMO-SITE-1';
  p=this.E.append(p,'site',{id:siteId,siteName:'SYNTHETIC KNIT SITE',country:'BD',
   process:'DEMO KNIT GARMENTS',sourceRef:'SYNTHETIC FACTORY SITE DECLARATION'});
  p=this.E.append(p,'capability',{id:'DEMO-CAP-1',siteId,category:'Knit Polo',
   unit:'pieces',declaredMonthlyCapacity:100000,sourceRef:'SYNTHETIC CAPABILITY CATEGORY',
   capacitySourceRef:'SYNTHETIC UNVERIFIED MONTHLY CAPACITY DOCUMENT',
   asOfDate:'2026-10-16',reviewedBy:'SYNTHETIC LOCAL REVIEWER',
   reviewDate:'2026-10-17',moq:5000,leadDays:60,
   leadDaysSource:'SYNTHETIC DECLARED LEAD TIME LETTER'});
  p=this.E.append(p,'certificate',{id:'DEMO-DOC-1',siteId,
   scheme:'FICTIONAL TRAINING DOCUMENT',issuer:'SYNTHETIC UNVERIFIED ISSUER',
   documentRef:'DEMO-DOCUMENT-2026',sourceRef:'SYNTHETIC DOCUMENT PHOTO',
   issueDate:'2026-01-01',expiryDate:'2026-09-30',
   reviewedBy:'SYNTHETIC LOCAL REVIEWER',reviewDate:'2026-10-17',
   documentStatus:'source-unconfirmed'});
  p=this.E.append(p,'review',{id:'DEMO-REVIEW-1',siteId,
   reviewer:'SYNTHETIC INTERNAL CHECKER',reviewDate:'2026-10-17',
   checklistRef:'SYNTHETIC UNFINISHED ONBOARDING CHECKLIST',
   sourceRef:'SYNTHETIC INTERNAL REVIEW NOTES',internalOutcome:'needs-information'});
  p=this.E.append(p,'performance',{id:'DEMO-PERF-1',siteId,
   metric:'SYNTHETIC ON-TIME COUNT',unit:'orders',numerator:8,denominator:10,
   periodFrom:'2026-09-01',periodTo:'2026-09-30',
   sourceRef:'SYNTHETIC PERIOD LOG',
   reviewer:'SYNTHETIC LOCAL REVIEWER',reviewDate:'2026-10-17'});
  const result=this.E.validate(p);
  if(!result.ok)throw Error('Fictional vendor example invalid: '+result.errors.join('; '));
  p.mode='practice';
  return p;
 }
 /**
  * Discover each original vendor section from Home. These links create no
  * saved profiles, contacts, buyer permissions or compliance approvals.
  */
 journey(t){
  const cards=FactoryVendorWorkspace.steps.map(([step,hint],index)=>
   '<button type="button" class="fv-btn fv-journey-card" data-action="preview" data-id="'+this.e(step)+
   '" aria-label="'+t('journeyOpen')+' · '+t(step)+'" aria-describedby="fvPracticeHint'+index+'">'+
   '<span class="fv-journey-step" aria-hidden="true">'+String(index+1).padStart(2,'0')+'</span>'+
   '<span class="fv-journey-label"><strong>'+t(step)+'</strong><small id="fvPracticeHint'+index+'">'+t(hint)+'</small></span>'+
   '<span class="fv-journey-arrow" aria-hidden="true">→</span></button>');
  return '<section class="fv-card" aria-labelledby="fvJourneyTitle"><h2 id="fvJourneyTitle">'+t('journeyTitle')+
   '</h2><p class="fv-note">'+t('journeyLead')+'</p><div class="fv-journey">'+cards.join('')+'</div></section>';
 }
 render(){const e=v=>this.e(v??this.t('needs')),t=k=>this.e(this.t(k));
  const banner='<section class="fv-card"><h1'+(!this.current?' data-vesa-entry-title':'')+'>'+t('title')+'</h1>'+(!this.current?'<p class="fv-note">'+t('lead')+'</p>':'')+'<p class="fv-warning">'+t('notice')+'</p></section>';
  if(!this.current){let saved=[];try{saved=this.store.list();}catch(error){this.main.innerHTML=banner+'<p class="fv-warning" role="alert">'+e(error.message)+'</p>'+this.btn('upload','upload');return;}
   this.main.innerHTML=banner+'<section class="fv-card"><div class="fv-actions">'+this.btn('new','new',true)+this.btn('continue','continue')+this.btn('upload','upload')+this.btn('practice','practice')+'</div><h2>'+t('openRecords')+'</h2>'+
    (saved.length?saved.map(x=>'<div class="fv-record"><span><b>'+e(x.vendorName)+'</b> · '+e(x.country)+'<small>Revision '+e(x.revision)+'</small></span>'+this.btn('load','open',false,x.id)+'</div>').join(''):'<p class="fv-note">'+t('none')+'</p>')+'</section>'+this.journey(t);this.shell?.setSavedState('unsaved');return;}
  const p=this.current,practice=p.mode==='practice',review=this.E.validate(p);
  const tabs=FactoryVendorWorkspace.steps.map(([s])=>s);
  this.main.innerHTML=banner+'<section class="fv-card"><h2>'+e(p.header.vendorName)+' · '+e(p.header.country)+'</h2><p class="fv-note">'+(practice?'SYNTHETIC PRACTICE':t('localOnly'))+' · '+t('status')+'</p>'+
   '<div class="fv-actions">'+this.btn('home','back')+this.btn('save','save',true,'',practice)+this.btn('download','download',false,'',practice)+this.btn('report','report')+'</div></section>'+
   '<nav class="fv-tabs" aria-label="Factory & Vendor sections">'+tabs.map(tab=>'<button type="button" class="fv-btn" data-action="'+tab+'" aria-current="'+(this.section===tab)+'">'+t(tab)+'</button>').join('')+'</nav>'+
   (!review.ok?'<section class="fv-card" role="alert"><p class="fv-warning">'+e(review.errors.join('; '))+'</p></section>':'')+this.panel(p,practice);
  this.shell?.setSavedState('saved');
 }
 capacityConflicts(p){
  const groups=new Map();
  for(const row of p.capabilities){
   const key=JSON.stringify([row.siteId,row.category,row.unit,row.asOfDate]);
   if(!groups.has(key))groups.set(key,{row,values:new Set()});
   if(row.declaredMonthlyCapacity!=null)groups.get(key).values.add(String(row.declaredMonthlyCapacity));
  }
  return [...groups.values()].filter(g=>g.values.size>1).map(({row,values})=>{
   const site=p.sites.find(s=>s.id===row.siteId);
   return '<p class="fv-warning" role="status">HOLD · '+this.e([site?.siteName,row.category,row.asOfDate,
    [...values].join(' / '),row.unit].join(' · '))+'</p>';
  }).join('');
 }
 panel(p,practice){const t=k=>this.t(k),e=v=>this.e(v??this.t('needs')),can=!practice;
  const head=(section,action,label)=>'<div class="fv-actions"><h2>'+e(t(section))+'</h2>'+(action?this.btn(action,label,true,'',!can):'')+'</div>';
  if(this.section==='summary')return '<section class="fv-card">'+this.capacityConflicts(p)+'<div class="fv-actions">'+this.btn('add-site','addSite',true,'',!can)+this.btn('add-capability','addCapability',false,'',!can)+this.btn('add-certificate','addCertificate',false,'',!can)+'</div><div class="fv-grid">'+
   [['sites',p.sites.length],['capabilities',p.capabilities.length],['documents',p.certificates.length],['onboarding',p.reviews.length],['performance',p.performance.length]].map(([k,v])=>'<div class="fv-stat"><strong>'+e(v)+'</strong><small>'+e(t(k))+'</small></div>').join('')+'</div><p class="fv-warning">'+e(t('warning'))+'</p></section>';
  if(this.section==='sites')return '<section class="fv-card">'+head('sites','add-site','addSite')+this.table([t('siteName'),t('country'),t('process'),t('sourceRef')],p.sites.map(x=>[x.siteName,x.country,x.process,x.sourceRef]))+'</section>';
  if(this.section==='capabilities')return '<section class="fv-card">'+head('capabilities','add-capability','addCapability')+this.table([t('siteId'),t('category'),t('declaredMonthlyCapacity'),t('unit'),t('asOfDate'),t('capacitySourceRef')],p.capabilities.map(x=>[p.sites.find(s=>s.id===x.siteId)?.siteName,x.category,x.declaredMonthlyCapacity,x.unit,x.asOfDate,x.capacitySourceRef]))+'<p class="fv-warning">'+e(t('notCert'))+'</p></section>';
  if(this.section==='documents'){
   // Offer the prerequisite in context rather than opening a form that cannot proceed.
   const firstSite=!p.sites.length&&!practice;
   return '<section class="fv-card">'+
    (firstSite?head('documents','add-site','addSite')+'<p class="fv-note">'+e(t('certStartSite'))+'</p>':
     head('documents','add-certificate','addCertificate'))+
    this.certificatePanel(p)+'</section>';
  }
  if(this.section==='onboarding')return '<section class="fv-card">'+head('onboarding','add-review','addReview')+this.table([t('siteId'),t('reviewer'),t('reviewDate'),t('checklistRef'),t('internalOutcome')],p.reviews.map(x=>[p.sites.find(s=>s.id===x.siteId)?.siteName,x.reviewer,x.reviewDate,x.checklistRef,x.internalOutcome]))+'</section>';
  if(this.section==='performance')return '<section class="fv-card">'+head('performance','add-performance','addPerformance')+this.table([t('siteId'),t('metric'),t('periodFrom'),t('periodTo'),t('numerator'),t('denominator'),t('sourceRef')],p.performance.map(x=>[p.sites.find(s=>s.id===x.siteId)?.siteName,x.metric,x.periodFrom,x.periodTo,x.numerator,x.denominator,x.sourceRef]))+'</section>';
  if(this.section==='references')return '<section class="fv-card">'+head('references','reference-select','referenceSelect')+
   '<p class="fv-warning">'+e(t('sourceNotice'))+'</p>'+
   this.table([t('siteId'),t('sourceType'),t('sourceApp'),t('sourceRecord'),t('localReviewer'),t('localReviewDate')],
    (p.manualReferences||[]).map(r=>[p.sites.find(s=>s.id===r.siteId)?.siteName,r.kind,r.source.sourceApp,
     r.source.recordId,r.localReviewer,r.localReviewDate]))+'</section>';
  if(this.section==='reports')return '<section class="fv-card fv-print-card"><div class="fv-actions">'+
   this.btn('excel','excel',true)+this.btn('print','print')+'</div>'+this.R.html(p,this.asOf)+'</section>';
  return '<section class="fv-card">'+head('history')+this.table(['Revision','Action','Date/Time','Evidence ID'],p.audit.map(x=>[x.revision,x.action,x.at,x.recordId]))+'<p class="fv-note">'+e(t('noApproval'))+'</p></section>';
 }
 /**
  * Render certificate evidence for the Documents panel from the current record.
  * Use the existing date-only evaluator and distinguish it from the received
  * document state. Empty sites mean no record on file, not a failed requirement.
  * This view exposes provenance without changing, verifying, or transmitting it.
  */
 certificatePanel(record){
  const t=key=>this.e(this.t(key)),field=v=>this.e(v||this.t('needs'));
  const dateLabels={'needs-information':'certMissing','not-effective-by-dates':'certFuture',
   'expired-by-dates':'certExpired','inside-documented-date-range-only':'certInside'};
  const documents={'document-supplied':'certSupplied','source-unconfirmed':'certUnconfirmed',
   'document-rejected':'certRejected'};
  const bySite=new Map(record.sites.map(site=>[site.id,{site,items:[]}]));
  for(const document of record.certificates)bySite.get(document.siteId)?.items.push(document);
  const data=[...bySite.values()].map(({site,items})=>'<section class="fv-certificate-site">'+
   '<h3>'+field(site.siteName)+'</h3>'+
   (items.length?items.map(doc=>{
    const dateState=this.C.dateState(doc,this.asOf).dateState;
    const details=[['issuer',doc.issuer],['documentRef',doc.documentRef],['sourceRef',doc.sourceRef],
     ['issueDate',doc.issueDate],['expiryDate',doc.expiryDate],['reviewedBy',doc.reviewedBy],['reviewDate',doc.reviewDate]];
    return '<article class="fv-certificate" data-certificate-date-state="'+this.e(dateState)+'">'+
     '<h4>'+field(doc.scheme)+'</h4><p class="fv-note"><strong>'+t('certDateState')+':</strong> '+
     t(dateLabels[dateState]||'certMissing')+'</p><p class="fv-note"><strong>'+t('documentStatus')+':</strong> '+
     t(documents[doc.documentStatus]||'needs')+'</p><dl>'+
     details.map(([key,value])=>'<div><dt>'+t(key)+'</dt><dd>'+field(value)+'</dd></div>').join('')+
     '</dl></article>';
   }).join(''):'<p class="fv-note" data-certificate-empty>'+t('certNone')+'</p>')+'</section>').join('');
  return '<p class="fv-note">'+t('certAsOf')+': <time datetime="'+this.e(this.asOf)+'">'+this.e(this.asOf)+'</time></p>'+
   '<p class="fv-note">'+t('certCheckIssuer')+'</p>'+
   (data||'<p class="fv-note" data-certificate-empty>'+t('certNone')+'</p>')+
   '<p class="fv-warning">'+t('warning')+'</p>';
 }
 form(kind){const h=this.current?.header||{},e=x=>this.e(x),f=(key,required=true,type='text',wide=false)=>this.field(key,'',type,(required?'required ':'')+'maxlength="250"',wide);
  const begin='<form class="fv-form" data-form="'+e(kind)+'">',end='<div class="wide fv-actions"><button type="submit" class="fv-btn primary">'+e(this.t('submit'))+'</button></div></form>';
  const sites=this.current?.sites||[],options=sites.map(x=>[x.id,x.siteName+' / '+x.country]);let body='';
  if(kind==='new')for(const key of ['vendorName','country','sourceRef'])body+=f(key,true,'text',key==='sourceRef');
  else if(kind==='reference-select'){
   body='<p class="wide fv-warning">'+e(this.t('sourceNotice'))+'</p>'+
    this.choose('refKind',[['po','VESA Purchase Order 360'],['production','VESA Production Tracker 360']],'po',true);
  }else if(kind==='source-confirm'){
   if(!this.pendingRef)throw Error('Select a reviewed source document first');
   if(!sites.length)throw Error('Record a factory site before linking evidence');
   body='<p class="wide fv-warning">'+e(this.t('sourceNotice'))+'</p>'+
    '<p class="wide">'+e(this.pendingRef.sourceApp)+' / '+e(this.pendingRef.recordId)+' / '+e(this.pendingRef.revisionId)+'</p>'+
    this.choose('siteId',options,options[0][0])+
    f('localReviewer',true)+f('localReviewDate',true,'date')+
    '<label class="wide fv-confirm"><input type="checkbox" name="identityConfirmed" value="yes" required><span>'+e(this.t('identityConfirmed'))+'</span></label>';
  }else{
   if(kind!=='add-site'){
    if(!options.length)throw Error('Record factory site first');body+=this.choose('siteId',options,options[0][0]);
   }
   if(kind==='add-site')for(const key of ['siteName','country','process','sourceRef'])body+=f(key,true,'text',key==='sourceRef');
   if(kind==='add-capability'){
    for(const key of ['category','unit'])body+=f(key);body+=this.number('declaredMonthlyCapacity');
    body+=f('asOfDate',true,'date')+f('sourceRef',true,'text',true)+f('capacitySourceRef',false,'text',true)+f('reviewedBy')+f('reviewDate',true,'date');
    body+=this.number('moq')+this.number('leadDays')+f('leadDaysSource',false);
   }
   if(kind==='add-certificate'){
    for(const key of ['scheme','issuer','documentRef','sourceRef'])body+=f(key,true,'text',key==='sourceRef');
    body+=f('issueDate',true,'date')+f('expiryDate',true,'date')+f('reviewedBy')+f('reviewDate',true,'date');
    body+=this.choose('documentStatus',[['document-supplied','Document supplied (NOT VERIFIED)'],['source-unconfirmed','Source not confirmed'],['document-rejected','Document rejected']]);
   }
   if(kind==='add-review'){
    for(const key of ['reviewer','checklistRef','sourceRef'])body+=f(key,true,'text',key==='sourceRef');
    body+=f('reviewDate',true,'date')+this.choose('internalOutcome',[['needs-information','Needs information'],['internal-reviewed','Reviewed internally (NOT BUYER APPROVAL)'],['hold','Internal HOLD']]);
   }
   if(kind==='add-performance'){
    for(const key of ['metric','unit','sourceRef','reviewer'])body+=f(key,true,'text',key==='sourceRef');
    body+=f('periodFrom',true,'date')+f('periodTo',true,'date')+f('reviewDate',true,'date')+
     this.number('numerator','',true)+this.number('denominator','',true);
   }
  }
  const headings={'new':'new','add-site':'addSite','add-capability':'addCapability','add-certificate':'addCertificate','add-review':'addReview','add-performance':'addPerformance','reference-select':'referenceSelect','source-confirm':'referenceSelect'};
  this.modal(this.t(headings[kind]||'new'),begin+body+end);
 }
 submit(form){const get=k=>String(new FormData(form).get(k)??'').trim(),kind=form.dataset.form;
  const opt=k=>get(k)===''?null:Number(get(k));const required=k=>Number(get(k));
  try{
   if(kind==='new'){const next=this.E.create({vendorName:get('vendorName'),country:get('country'),sourceRef:get('sourceRef')});next.mode='local';
    const check=this.E.validate(next);if(!check.ok)throw Error(check.errors.join('; '));this.store.save(next);this.current=next;this.section='summary';
   }else if(kind==='reference-select'){
    if(!this.current||this.current.mode==='practice')throw Error('Open a local vendor record first');
    this.refKind=get('refKind');this.dialog.close();this.refFile.click();return;
   }else if(kind==='source-confirm'){
    if(!this.current||this.current.mode==='practice'||!this.pendingRef)throw Error('Choose reviewed evidence first');
    const next=this.Ref.append(this.current,this.refKind,this.pendingRef,{
     siteId:get('siteId'),localReviewer:get('localReviewer'),localReviewDate:get('localReviewDate'),
     identityConfirmed:get('identityConfirmed')==='yes'
    });
    this.store.save(next);this.current=next;this.pendingRef=null;this.section='references';
   }else{
    if(!this.current||this.current.mode==='practice')throw Error('Practice is read only');
    const id=this.E.id('FVD-'+kind.replace('add-','').toUpperCase()),siteId=get('siteId');let entry;
    if(kind==='add-site')entry={id,siteName:get('siteName'),country:get('country'),process:get('process'),sourceRef:get('sourceRef')};
    else if(kind==='add-capability')entry={id,siteId,category:get('category'),unit:get('unit'),declaredMonthlyCapacity:opt('declaredMonthlyCapacity'),
     asOfDate:get('asOfDate'),sourceRef:get('sourceRef'),capacitySourceRef:get('capacitySourceRef'),reviewedBy:get('reviewedBy'),reviewDate:get('reviewDate'),
     moq:opt('moq'),leadDays:opt('leadDays'),leadDaysSource:get('leadDaysSource')};
    else if(kind==='add-certificate')entry={id,siteId,scheme:get('scheme'),issuer:get('issuer'),documentRef:get('documentRef'),sourceRef:get('sourceRef'),
     issueDate:get('issueDate'),expiryDate:get('expiryDate'),reviewedBy:get('reviewedBy'),reviewDate:get('reviewDate'),documentStatus:get('documentStatus')};
    else if(kind==='add-review')entry={id,siteId,reviewer:get('reviewer'),checklistRef:get('checklistRef'),sourceRef:get('sourceRef'),
     reviewDate:get('reviewDate'),internalOutcome:get('internalOutcome')};
    else if(kind==='add-performance')entry={id,siteId,metric:get('metric'),unit:get('unit'),sourceRef:get('sourceRef'),reviewer:get('reviewer'),
     periodFrom:get('periodFrom'),periodTo:get('periodTo'),reviewDate:get('reviewDate'),numerator:required('numerator'),denominator:required('denominator')};
    else throw Error('Unsupported vendor form');
    const mapped={'add-site':'site','add-capability':'capability','add-certificate':'certificate','add-review':'review','add-performance':'performance'};
    const proposed=this.E.append(this.current,mapped[kind],entry);this.store.save(proposed);this.current=proposed;
   }
   this.dialog.close();this.render();
  }catch(error){let alert=form.querySelector('[role=alert]');if(!alert){alert=document.createElement('p');alert.className='wide fv-warning';alert.setAttribute('role','alert');form.prepend(alert);}alert.textContent=error.message;}
 }
}
root.VesaFactoryVendorWorkspace=FactoryVendorWorkspace;
})(typeof globalThis!=='undefined'?globalThis:this);
