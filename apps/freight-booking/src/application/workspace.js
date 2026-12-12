/* Freight workspace controller. Owns draft UI state and routes explicit user
 * commands to the pure quote book, local adapter and report adapter. */
(function(root){
'use strict';
class FreightWorkspace{
 constructor(owner,book,port,copy,report){
  this.owner=owner;this.book=book;this.port=port;this.copy=copy;this.report=report;
  this.main=document.querySelector('#freightMain');this.dialog=document.querySelector('#freightDialog');
  this.body=document.querySelector('#freightDialogBody');this.dialogTitle=document.querySelector('#freightDialogTitle');
  this.file=document.querySelector('#freightCopyInput');this.record=null;this.dirty=false;this.view='home';
  const now=new Date();this.at=book.timeNow(now);this.offset=book.offsetNow(now);this.flash='';this.error='';
 }
 t(k){return this.copy.get(k);}
 e(v){return root.VesaFreightReport.escape(v);}
 text(k){return this.e(this.t(k));}
 button(action,key,primary=false,disabled=false,id=''){
  return '<button type="button" class="fb-btn'+(primary?' fb-primary':'')+'" data-act="'+this.e(action)+'"'+
   (id?' data-id="'+this.e(id)+'"':'')+(disabled?' disabled':'')+'>'+this.text(key)+'</button>';
 }
 start(){
  const Shell=root.VesaWorkspaceShell?.VesaWorkspaceShell;if(!Shell)return;
  this.shell=new Shell({root:document.body,descriptor:{id:'freight-booking',name:'VESA Freight Quote & Booking 360',
   route:'/apps/freight-booking/',contentTarget:'#freightMain',
   userLabel:this.owner.name||this.owner.email||'',userRole:this.owner.role||''},callbacks:{menu:k=>this.menu(k)}});
  this.shell.mount();
  this.main.addEventListener('click',ev=>{const b=ev.target.closest('button[data-act]');if(b)this.run(b.dataset.act,b.dataset.id);});
  this.main.addEventListener('submit',ev=>{if(ev.target.dataset.form==='compare'){ev.preventDefault();this.compareForm(ev.target);}});
  this.dialog.addEventListener('click',ev=>{const b=ev.target.closest('button[data-act]');if(b){this.dialog.close();this.run(b.dataset.act,b.dataset.id);}});
  this.dialog.addEventListener('submit',ev=>this.submit(ev));
  this.dialog.addEventListener('close',()=>this.opener?.focus?.());
  document.getElementById('freightClose').addEventListener('click',()=>this.dialog.close());
  this.file.addEventListener('change',()=>this.recover());
  root.addEventListener('vesa-preferences-change',()=>this.renderSafely());
  root.addEventListener('beforeunload',ev=>{if(this.dirty){ev.preventDefault();ev.returnValue='';}});
  this.renderSafely();
 }
 menu(name){
  if(name==='Home'){this.run('home');return;}
  const groups={File:[['create','create'],['home','open'],['save','save'],['copy','copy'],['recover','recover']],
   Edit:[['addQuote','addQuote'],['addBooking','addBooking']],View:[['compare','compare'],['report','report']],
   Tools:[['excel','excel'],['print','print']],Help:[]};
  const actions=groups[name].map(([a,k])=>this.button(a,k,false,!this.record&&!['create','home','recover'].includes(a))).join('');
  this.modal(name,actions?'<div class="fb-actions">'+actions+'</div>':'<p>'+this.text('headerHelp')+'</p><p>'+this.text('demo')+'</p>');
 }
 message(error,fallback='invalidCopy'){
  return typeof error?.message==='string'&&this.copy.keys.includes(error.message)?error.message:fallback;
 }
 renderSafely(){
  try{this.render();}catch(error){
   this.main.innerHTML='<section class="fb-card"><h1>'+this.text('title')+'</h1><p role="alert">'+this.text(this.message(error))+'</p></section>';
  }
 }
 render(){
  const t=k=>this.text(k),e=v=>this.e(v),b=(...x)=>this.button(...x),r=this.record;
  document.getElementById('freightClose').setAttribute('aria-label',this.t('close'));
  const notice=(this.error?'<p class="fb-warning" role="alert">'+t(this.error)+'</p>':'')+
    (this.flash?'<p role="status">'+t(this.flash)+'</p>':'');
  let content='<section class="fb-card"><h1>'+t('title')+'</h1><p>'+t('lead')+'</p><p class="fb-warning">'+t('demo')+'</p>'+notice;
  if(!r){
   const records=this.port.read().records;
   content+='<div class="fb-actions">'+b('create','create',true)+b('recover','recover')+'</div><h2>'+t('open')+'</h2>'+
    (records.length?'<div class="fb-grid">'+records.map(item=>'<article class="fb-quote"><h3>'+e(item.title)+'</h3><p>'+
     t('revision')+': '+e(item.revision)+'</p>'+b('open','open',false,false,item.id)+'</article>').join('')+'</div>':'<p>'+t('noRecords')+'</p>')+'</section>';
  }else{
   content+='<p><b>'+e(r.title)+'</b> · '+t('revision')+': '+e(r.revision)+'</p><div class="fb-actions">'+
    b('home','home')+b('addQuote','addQuote',!r.quotes.length)+b('compare','compare',!!r.quotes.length,false)+
    b('addBooking','addBooking',false,!r.quotes.length)+b('save','save')+b('copy','copy')+b('report','report')+
    '</div></section>';
   if(this.view==='report'){
    content+='<div class="fb-actions">'+b('print','print',true)+b('excel','excel')+'</div>'+this.report.html(r,this.at,this.offset);
   }else{
    content+=this.compareView(r);
    if(r.bookings.length){
     content+='<section class="fb-card"><h2>'+t('bookingLog')+'</h2><div class="fb-grid">'+r.bookings.map(x=>{
      const q=r.quotes.find(v=>v.id===x.quoteId);
      return '<article class="fb-quote"><h3>'+e(x.reference)+'</h3><p>'+t(x.state)+' · '+e(x.date)+'</p><p>'+
       e(q.provider)+' · '+e(q.source)+'</p><p>'+e(x.evidence)+'</p></article>';
     }).join('')+'</div></section>';
    }
   }
  }
  this.main.innerHTML=content;
  this.shell?.setSavedState(this.dirty?'unsaved':'saved');
 }
 compareView(record){
  const t=k=>this.text(k),e=v=>this.e(v),groups=this.book.compare(record,this.at,this.offset);
  return '<section class="fb-card"><h2>'+t('compare')+'</h2><p>'+t('scopeGuide')+'</p><p>'+t('timeGuide')+'</p>'+
   '<form class="fb-grid" data-form="compare">'+this.field('asOf','datetime-local',30,'asOf',this.at)+
   this.field('compareOffset','text',6,'offset',this.offset)+'<div class="fb-actions"><button class="fb-btn" type="submit">'+t('compare')+
   '</button></div></form>'+
   (!groups.length?'<p>'+t('noQuotes')+'</p>':groups.map(g=>{
    const base=g.rows[0].quote;
    return '<section class="fb-compare-group"><h3>'+e(base.origin)+' → '+e(base.destination)+' · '+t(base.mode)+' · '+
     e(base.equipment)+' · '+e(base.rateUnit)+' · '+e(base.scope)+' · '+e(base.currency)+'</h3>'+
     (g.eligibleCount<2?'<p>'+t('notComparable')+'</p>':'')+'<div class="fb-grid">'+g.rows.map(({quote:q,total,state})=>
      '<article class="fb-quote" data-quote-id="'+e(q.id)+'" data-compare-state="'+e(state)+'"><h3>'+e(q.provider)+'</h3>'+
      '<p><strong>'+e(this.book.decimal(total,q.currency))+' '+e(q.currency)+'</strong> · '+t(state)+'</p>'+
      (g.lowest.includes(q.id)?'<p data-lowest="true">'+t('lowest')+'</p>':'')+
      '<p>'+t('transitDays')+': '+e(q.transitDays)+' · '+t('validUntil')+': '+e(q.validUntil+' '+(q.validityOffset||t('zoneMissing')))+'</p>'+
      '<p>'+t('cutoffLocal')+': '+e(q.cutoffLocal+' '+q.cutoffOffset)+'</p><p>'+t('chargeNotes')+': '+e(q.chargeNotes)+'</p>'+
      '<p>'+t('source')+': '+e(q.source)+'</p></article>').join('')+'</div></section>';
   }).join(''))+'</section>';
 }
 modal(label,html){
  this.opener=document.activeElement;
  this.dialogTitle.textContent=this.copy.keys.includes(label)?this.t(label):root.VesaPrefs?.ui?.(label)||label;
  this.body.innerHTML=html;
  if(!this.dialog.open)this.dialog.showModal();
  this.body.querySelector('input,select,textarea,button')?.focus();
 }
 field(label,type='text',max=180,name=label,value='',required=true,extra=''){
  const e=v=>this.e(v);
  return '<label><span>'+this.text(label)+'</span><input type="'+e(type)+'" name="'+e(name)+'" maxlength="'+max+'" value="'+e(value)+
   '"'+(required?' required':'')+' '+extra+'></label>';
 }
 select(label,name,values){
  return '<label><span>'+this.text(label)+'</span><select name="'+this.e(name)+'" required><option value="">'+this.text('choose')+'</option>'+
   values.map(([k,text])=>'<option value="'+this.e(k)+'">'+this.e(text)+'</option>').join('')+'</select></label>';
 }
 form(action){
  let f='',b=this.book;
  if(action==='create')f=this.field('recordTitle','text',120,'title')+this.field('shipmentRef','text',120,'shipmentRef','',false);
  if(action==='addQuote'){
   f=['provider','origin','destination'].map(k=>this.field(k)).join('')+
    this.select('mode','mode',b.modes.map(v=>[v,this.t(v)]))+this.field('equipment')+this.field('rateUnit')+this.field('scope')+
    this.select('currency','currency',b.currencies.map(v=>[v,v]))+this.field('source')+
    this.field('quotedOn','date')+this.field('validUntil','date')+this.field('validityOffset','text',6,'validityOffset','',true,'placeholder="+06:00"')+
    this.field('transitDays','number',3,'transitDays','',true,'min="0" max="999" step="1"')+
    this.field('cutoffLocal','datetime-local')+this.field('cutoffOffset','text',6,'cutoffOffset')+
    '<fieldset class="wide"><legend>'+this.text('rates')+'</legend><p>'+this.text('amountsGuide')+'</p><div class="fb-grid">'+
    b.moneyFields.map(k=>this.field(k,'text',13,k,'',true,'inputmode="decimal"')).join('')+
    '</div></fieldset>'+this.field('chargeNotes','text',240)+
    '<label class="fb-check"><input name="allCharges" type="checkbox"><span>'+this.text('allCharges')+'</span></label>';
  }
  if(action==='addBooking'){
   f=this.select('quoteSelect','quoteId',this.record.quotes.map(q=>[q.id,q.provider+' — '+q.origin+' → '+q.destination+' — '+q.source]))+
    this.select('bookStatus','state',b.bookingStates.map(k=>[k,this.t(k)]))+
    this.field('bookingDate','date',12,'date')+this.field('reference','text',140)+this.field('evidence','text',180)+
    '<p class="wide">'+this.text('local')+'</p>';
  }
  this.modal(action,'<form class="fb-grid" data-form="'+this.e(action)+'">'+f+
   '<p class="wide" data-error role="alert"></p><div class="fb-actions wide"><button class="fb-btn fb-primary" type="submit">'+
   this.text(action)+'</button></div></form>');
 }
 /** On invalid input retain the dialog, focused field and unsaved data. */
 submit(ev){
  ev.preventDefault();const form=ev.target,action=form.dataset.form,data=Object.fromEntries(new FormData(form)),E=this.book;
  try{
   if(action==='create')this.record=E.newRecord(data.title,data.shipmentRef);
   else{
    const current=this.record,next={...current,quotes:current.quotes.slice(),bookings:current.bookings.slice()};
    if(action==='addQuote')next.quotes.push(E.quote({...data,allCharges:data.allCharges==='on'}));
    if(action==='addBooking')next.bookings.push(E.booking(data,next));
    this.record=E.validate(next);
   }
   this.dirty=true;this.error='';this.flash='';this.view='compare';
   this.dialog.close();this.renderSafely();
  }catch(error){form.querySelector('[data-error]').textContent=this.t(this.message(error));}
 }
 compareForm(form){
  const data=new FormData(form);
  try{
   const at=data.get('asOf'),offset=data.get('offset');
   this.book.compare(this.record,at,offset);
   this.at=at;this.offset=offset;this.error='';this.flash='';
  }catch(error){this.error=this.message(error);}
  this.renderSafely();
 }
 leave(){return !this.dirty||root.confirm(this.t('unsaved'));}
 /** Browser-only command dispatcher. No command has a remote effect. */
 run(action,id){
  this.error='';this.flash='';
  try{
   if(action==='home'){if(!this.leave())return;this.record=null;this.dirty=false;this.view='home';}
   if(action==='create'){if(this.leave())this.form(action);return;}
   if(action==='open'){
    if(!this.leave())return;const next=this.port.read().records.find(r=>r.id===id);if(!next)throw Error('invalidCopy');
    this.record=next;this.dirty=false;this.view='compare';
   }
   if(action==='recover'){if(this.leave())this.file.click();return;}
   if(action==='addQuote'||action==='addBooking'){if(this.record&&(action==='addQuote'||this.record.quotes.length))this.form(action);return;}
   if(action==='compare')this.view='compare';
   if(action==='report'||action==='print')this.view='report';
   if(action==='save'&&this.record){this.record=this.port.save(this.record);this.dirty=false;this.flash='saved';}
   if(action==='copy'&&this.record)this.download(this.port.encode(this.record),'Freight-'+this.record.id+'.vesafreight');
   if(action==='excel'&&this.record)root.XLSX.writeFile(this.report.workbook(this.record,this.at,this.offset),'VESA-Freight-'+this.record.id+'.xlsx');
   this.render();
   if(action==='print'&&this.record)root.print();
  }catch(error){this.error=this.message(error,action==='save'?'storageLimit':action==='excel'?'exportError':'invalidCopy');this.renderSafely();}
 }
 download(text,name){
  const url=URL.createObjectURL(new Blob([text],{type:'application/json'})),a=document.createElement('a');
  a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
 }
 async recover(){
  const file=this.file.files?.[0];this.file.value='';
  if(!file)return;
  try{
   if(file.size>this.port.constructor.limit)throw Error('invalidCopy');
   this.record=this.port.recover(await file.text());this.dirty=false;this.view='compare';this.error='';this.flash='recovered';
  }catch(error){this.error=this.message(error);}
  this.renderSafely();
 }
}
root.VesaFreightWorkspace=FreightWorkspace;
})(window);
