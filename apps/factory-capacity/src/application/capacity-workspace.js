/**
 * Factory Capacity Booking presentation. Owns the active factory/week, local
 * forms, report, and save status. Writes flow through CapacityStore transactions
 * and CapacityLedger; shared shell remains the sole navigation/account owner.
 */
(function expose(global) {
  'use strict';
  class CapacityWorkspace {
    constructor({root, user, ledger, store, copy}) {
      this.root = root;
      this.doc = root.document;
      this.user = user;
      this.ledger = ledger;
      this.store = store;
      this.copy = copy;
      this.main = this.doc.getElementById('capacityMain');
      this.dialog = this.doc.getElementById('capacityDialog');
      this.dialogTitle = this.doc.getElementById('capacityDialogTitle');
      this.dialogBody = this.doc.getElementById('capacityDialogBody');
      this.close = this.doc.getElementById('capacityDialogClose');
      this.fileInput = this.doc.getElementById('capacityCopyFile');
      this.state = ledger.blank();
      this.active = null;
      this.ready = false;
      this.busy = false;
      this.preview = false;
      this.notice = '';
      this.returnFocus = null;
    }
    t(key, amount) { return this.copy.t(key, amount); }
    escape(text) { return String(text ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
    number(value) { return new Intl.NumberFormat(this.copy.current()).format(value); }
    week() { return this.active ? this.ledger.find(this.state, this.active.factory, this.active.start) : null; }
    /** Mount once after authentication; all account controls stay in the shell. */
    start() {
      const shell = this.root.VesaWorkspaceShell.VesaWorkspaceShell;
      this.shell = new shell({root:this.doc.body, descriptor:{
        id:'factory-capacity', name:'Factory Capacity Booking 360', route:'/apps/factory-capacity/',
        contentTarget:'#capacityMain', userLabel:this.user.name||this.user.email, userRole:this.user.role||'',
        savedState:'Loading workspace…'
      }, callbacks:{menu:name => this.menu(name)}});
      this.shell.mount();
      this.main.addEventListener('click', event => this.click(event));
      this.main.addEventListener('change', event => {
        if (event.target.id !== 'capWeekSelect') return;
        const week = this.state.weeks[Number(event.target.value)];
        if (week) { this.active = week; this.preview = false; this.notice = ''; this.render(); this.doc.getElementById('capWeekSelect')?.focus(); }
      });
      this.dialog.addEventListener('click', event => this.click(event));
      this.dialog.addEventListener('submit', event => this.submit(event));
      this.close.addEventListener('click', () => { if (!this.busy) this.dialog.close(); });
      this.dialog.addEventListener('cancel', event => { if (this.busy) event.preventDefault(); });
      this.dialog.addEventListener('close', () => {
        if (!this.dialog.open) this.returnFocus?.focus?.();
      });
      this.fileInput.addEventListener('change', () => this.openCopy());
      this.root.addEventListener('vesa-preferences-change', () => this.render());
      this.reload();
    }
    /** Switch only committed snapshots; failed reads never simulate an empty ledger. */
    async reload() {
      if (this.busy) return;
      this.busy = true;
      try {
        this.shell.setSavedState('saving');
        this.accept(await this.store.run());
        this.shell.setSavedState('saved');
        this.notice = '';
      } catch {
        this.notice = 'saveError';
        this.shell.setSavedState('failed');
      } finally {
        this.busy = false;
        this.render();
      }
    }
    accept(state, active = this.active) {
      this.state = state;
      this.active = active && this.ledger.find(state,active.factory,active.start)
        ? active : [...state.weeks].sort((a,b) => b.start.localeCompare(a.start) || a.factory.localeCompare(b.factory))[0] || null;
      this.ready = true;
    }
    actionButton(action, key, {primary=false, index, disabled=false}={}) {
      return '<button type="button" class="cap-btn'+(primary?' cap-primary':'')+'" data-action="'+action+'"'+
        (index === undefined?'':' data-index="'+index+'"')+(disabled?' disabled':'')+'>'+this.escape(this.t(key))+'</button>';
    }
    menu(name) {
      if (this.busy) return;
      const week = this.week();
      const actions = {
        Home:[['home','home']],
        File:[['reload','reload'],['download','download'],['upload','upload']],
        Edit:[['add-week','addWeek'],['edit-week','editWeek',!week],['add-booking','addBooking',!week]],
        View:[['report','report',!week]],
        Tools:[['print','print',!week],['export','export',!week]],
        Help:[['help','help']]
      };
      const title = this.root.VesaPrefs?.ui?.(name) || name;
      this.open(title,'<div class="cap-actions">'+actions[name].map(([a,label,disabled])=>this.actionButton(a,label,{disabled})).join('')+'</div>');
    }
    /**
     * Delegate button actions from the main and modal. Forms stay open after a
     * rejected transaction so the operator can correct inputs and submit once.
     */
    click(event) {
      const button = event.target.closest('[data-action]');
      if (!button || this.busy) return;
      const action = button.dataset.action;
      const week = this.week();
      const row = button.hasAttribute('data-index') ? week?.bookings[Number(button.dataset.index)] : null;
      if (this.dialog.open) this.dialog.close();
      if (action==='reload') { this.reload(); return; }
      if (action==='home') { this.preview=false; this.render(); this.main.focus(); return; }
      if (action==='help') { this.open(this.t('help'),'<p>'+this.escape(this.t('noWeeks'))+'</p><p>'+this.escape(this.t('guidance'))+'</p><p>'+this.escape(this.t('local'))+'</p>');return; }
      if (action==='upload') { this.fileInput.click(); return; }
      if (action==='download' && this.ready) { this.saveFile(JSON.stringify(this.state),'VESA-capacity.vesacapacity','application/json'); return; }
      if (action==='add-week' && this.ready) { this.evidenceForm(); return; }
      if (!week) return;
      if (action==='edit-week') this.evidenceForm(week);
      if (action==='add-booking' || (action==='edit-booking' && row)) this.bookingForm(row);
      if (action==='cancel-booking' && row) this.cancelForm(row);
      if (action==='report') { this.preview=!this.preview; this.render(); if (this.preview) this.doc.getElementById('capacityReport').focus(); else this.main.querySelector('[data-action=report]')?.focus(); }
      if (action==='print') this.root.print();
      if (action==='export') this.exportWorkbook(week);
    }
    open(title, content) {
      if (!this.dialog.open) this.returnFocus = this.doc.activeElement;
      this.dialogTitle.textContent = title;
      this.dialogBody.innerHTML = content;
      if (!this.dialog.open) this.dialog.showModal();
      this.dialogBody.querySelector('[autofocus], button')?.focus();
    }
    input(label, name, value, type, attributes='') {
      return '<label><span>'+this.escape(this.t(label))+'</span><input name="'+name+'" type="'+type+'" value="'+this.escape(value)+'" '+attributes+'></label>';
    }
    form(content, submit, kind) {
      return '<form class="cap-fields" data-kind="'+kind+'">'+content+
        '<p class="cap-form-error" role="alert" tabindex="-1" hidden></p><p class="cap-actions"><button type="submit" class="cap-btn cap-primary">'+this.escape(this.t(submit))+'</button></p></form>';
    }
    evidenceForm(week) {
      this.open(this.t(week ? 'editWeek':'addWeek'),this.form(
        this.input('factory','factory',week?.factory,'text','required maxlength="100" '+(week?'readonly':'autofocus'))+
        this.input('week','start',week?.start||this.ledger.weekStart(),'date','required min="2000-01-01" max="2099-12-31" '+(week?'readonly':''))+
        this.input('capacity','capacity',week?.capacity,'number','step="1" min="0" max="'+this.ledger.limit+'" '+(week?'autofocus':''))+
        this.input('evidenceDate','evidenceDate',week?.evidenceDate,'date','min="2000-01-01" max="'+this.ledger.localDate()+'"')+
        this.input('source','source',week?.source,'text','maxlength="180"')+
        '<label class="cap-check"><input type="checkbox" name="confirmed"'+(week?.confirmed?' checked':'')+'>'+this.escape(this.t('reviewed'))+'</label>',
        'saveWeek',week?'editWeek':'newWeek'));
    }
    bookingForm(row) {
      this.open(this.t(row?'editBooking':'addBooking'),this.form(
        this.input('po','po',row?.po,'text','required maxlength="100" '+(row?'readonly':'autofocus'))+
        this.input('quantity','quantity',row?.quantity,'number','required step="1" min="1" max="'+this.ledger.limit+'" '+(row?'autofocus':''))+
        '<label><span>'+this.escape(this.t('status'))+'</span><select name="status"><option value="held">'+this.escape(this.t('holdChoice'))+
        '</option><option value="booked"'+(row?.status==='booked'?' selected':'')+'>'+this.escape(this.t('bookChoice'))+'</option></select></label>',
        'saveBooking',row?'editBooking':'newBooking'));
    }
    cancelForm(row) {
      this.open(this.t('cancelBooking'),this.form('<p><strong>'+this.escape(row.po)+'</strong></p><p>'+this.escape(this.t('confirmCancel'))+
        '</p><input type="hidden" name="po" value="'+this.escape(row.po)+'">','cancelBooking','cancelBooking'));
    }
    /** Validate against the latest stored value, never the possibly stale view. */
    async submit(event) {
      event.preventDefault();
      if (this.busy) return;
      const form=event.target;
      const kind=form.dataset.kind;
      const data=new FormData(form);
      const fields=Object.fromEntries(data);
      const active=this.active;
      const submit=form.querySelector('button[type=submit]');
      const error=form.querySelector('[role=alert]');
      if (!error || !submit) return;
      error.hidden=true;
      this.busy=true; submit.disabled=true; this.close.disabled=true;
      this.shell.setSavedState('saving');
      try {
        let select=active;
        let update;
        if (kind==='newWeek' || kind==='editWeek') {
          const capacity = fields.capacity === '' ? null : Number(fields.capacity);
          select = {factory:fields.factory,start:fields.start};
          update = state => {
            if (kind==='newWeek' && this.ledger.find(state,fields.factory,fields.start)) this.ledger.fail('weekExists');
            return this.ledger.setEvidence(state,{...fields,capacity,confirmed:data.has('confirmed')});
          };
        } else {
          if (!active) this.ledger.fail('missingWeek');
          const status = kind==='cancelBooking' ? 'cancelled' : fields.status;
          update = state => {
            const week = this.ledger.find(state,active.factory,active.start);
            const existing = week?.bookings.find(row=>this.ledger.key(row.po)===this.ledger.key(fields.po));
            if (kind==='newBooking' && existing) this.ledger.fail('poExists');
            if (kind==='editBooking' && (!existing || existing.status==='cancelled')) this.ledger.fail('bookingError');
            return this.ledger.setBooking(state,{factory:active.factory,start:active.start,po:fields.po,quantity:Number(fields.quantity),status});
          };
        }
        this.accept(await this.store.run(update),select);
        this.notice=''; this.shell.setSavedState('saved');
        if (this.dialog.open) this.dialog.close();
        this.render();
        this.doc.getElementById('capWeekHeading')?.focus();
      } catch (issue) {
        const key = this.copy.strings[issue.message] ? issue.message : 'saveError';
        this.shell.setSavedState(key==='saveError' ? 'failed' : 'saved');
        error.textContent=this.t(key,issue.amount);
        error.hidden=false;
        error.focus();
      } finally { this.busy=false; submit.disabled=false; this.close.disabled=false; }
    }
    async openCopy() {
      const [file]=this.fileInput.files || [];
      this.fileInput.value='';
      if (!file || this.busy) return;
      this.busy=true; this.shell.setSavedState('saving');
      try { this.accept(await this.store.import(file)); this.notice='imported'; this.shell.setSavedState('saved'); }
      catch (error) {
        this.notice=this.copy.strings[error.message]?error.message:'saveError';
        this.shell.setSavedState(this.notice==='saveError'?'failed':'saved');
      } finally { this.busy=false; this.render(); this.doc.getElementById('capNotice')?.focus(); }
    }
    /** Export data as an XLSX workbook; only native string cells hold user text. */
    exportWorkbook(week) {
      const xlsx=this.root.XLSX;
      if (!xlsx) { this.open(this.t('export'),'<p>'+this.escape(this.t('saveError'))+'</p>');return; }
      const totals=this.ledger.summarize(week);
      const book=xlsx.utils.book_new();
      const overview=[
        [this.t('report')],[this.t('reportNote')],[this.t('factory'),week.factory],[this.t('week'),week.start],
        [this.t('capacity'),this.ledger.evidenceKnown(week)?week.capacity:this.t('unknown')],
        [this.t('evidenceDate'),week.evidenceDate],[this.t('source'),week.source],
        [this.t('booked'),totals.booked],[this.t('held'),totals.held],
        [this.t('available'),totals.remaining===null?this.t('unknown'):Math.max(0,totals.remaining)],
        [this.t('shortage'),totals.shortage??this.t('unknown')]
      ];
      xlsx.utils.book_append_sheet(book,xlsx.utils.aoa_to_sheet(overview),'Capacity');
      xlsx.utils.book_append_sheet(book,xlsx.utils.aoa_to_sheet([
        ['po','quantity','status','updated'].map(key=>this.t(key)),
        ...week.bookings.map(row=>[row.po,row.quantity,this.t(row.status),row.updated])
      ]),'Bookings');
      xlsx.writeFile(book,'VESA-factory-capacity-'+week.start+'.xlsx');
    }
    saveFile(content, name, type) {
      const url=URL.createObjectURL(new Blob([content],{type}));
      const link=this.doc.createElement('a'); link.href=url; link.download=name;
      this.doc.body.append(link); link.click(); link.remove();
      this.root.setTimeout(()=>URL.revokeObjectURL(url),3000);
    }
    /** Shared by preview and PDF; numbers and PO state use the same projection. */
    report(week) {
      const h = key=>this.escape(this.t(key));
      const e = value=>this.escape(value);
      const totals=this.ledger.summarize(week);
      const known=this.ledger.evidenceKnown(week);
      const lines=week.bookings.map(r=>'<tr><th scope="row">'+e(r.po)+'</th><td>'+e(this.number(r.quantity))+'</td><td>'+h(r.status)+'</td><td>'+e(r.updated)+'</td></tr>').join('');
      return '<section id="capacityReport" tabindex="-1" class="cap-card cap-report'+(this.preview?' cap-preview':'')+'">'+
        '<p class="cap-eyebrow">VESA 360</p><h2>'+h('report')+'</h2><p>'+h('reportNote')+'</p><dl class="cap-report-detail">'+
        [[h('factory'),e(week.factory)],[h('week'),e(week.start)],[h('capacity'),known?e(this.number(week.capacity)):h('unknown')],
         [h('evidenceDate'),e(week.evidenceDate||'—')],[h('source'),e(week.source||'—')],
         [h('booked'),e(this.number(totals.booked))],[h('held'),e(this.number(totals.held))],
         [h('available'),known?e(this.number(Math.max(0,totals.remaining))):h('unknown')],[h('shortage'),known?e(this.number(totals.shortage)):h('unknown')]]
          .map(([key,value])=>'<div><dt>'+key+'</dt><dd>'+value+'</dd></div>').join('')+'</dl>'+
        (lines?'<div class="cap-table-scroll"><table><thead><tr>'+['po','quantity','status','updated'].map(k=>'<th scope="col">'+h(k)+'</th>').join('')+'</tr></thead><tbody>'+lines+'</tbody></table></div>':'<p>'+h('noBookings')+'</p>')+'</section>';
    }
    /** Render task content from committed state; no on-render storage mutation. */
    render() {
      const h = key=>this.escape(this.t(key));
      const e = value=>this.escape(value);
      const week=this.week();
      this.doc.title=this.t('title')+' | VESA';
      this.close.textContent=this.t('close');
      const intro='<header class="cap-card cap-intro"><div><p class="cap-eyebrow">VESA 360</p><h1>'+h('title')+'</h1><p>'+h('lead')+'</p></div>'+
        this.actionButton(this.ready?'add-week':'reload',this.ready?'addWeek':'reload',{primary:true})+'</header>';
      const notice=this.notice?'<p id="capNotice" class="cap-notice'+(['saveError','badCopy','copyConflict'].includes(this.notice)?' cap-warning':'')+'" role="status" tabindex="-1">'+h(this.notice)+'</p>':'';
      const local='<p class="cap-local">'+h('local')+'</p>';
      if (!this.ready || !week) { this.main.innerHTML=intro+notice+local+(this.ready?'<section class="cap-card"><h2>'+h('weeks')+'</h2><p>'+h('noWeeks')+'</p></section>':'');return; }
      const options=[...this.state.weeks].sort((a,b)=>b.start.localeCompare(a.start)||a.factory.localeCompare(b.factory))
        .map(w=>'<option value="'+this.state.weeks.indexOf(w)+'"'+(w===week?' selected':'')+'>'+e(w.factory)+' · '+e(w.start)+'</option>').join('');
      const totals=this.ledger.summarize(week);
      const known=this.ledger.evidenceKnown(week);
      const metrics=[
        ['capacity',known?this.number(week.capacity):this.t('unknown')],
        ['booked',this.number(totals.booked)],['held',this.number(totals.held)],
        ['available',known?this.number(Math.max(0,totals.remaining)):this.t('unknown')],
        ['shortage',known?this.number(totals.shortage):this.t('unknown')]
      ].map(([key,val])=>'<div><dt>'+h(key)+'</dt><dd data-metric="'+key+'">'+e(val)+'</dd></div>').join('');
      const summary='<section class="cap-card cap-week"><label for="capWeekSelect">'+h('weeks')+'</label><select id="capWeekSelect">'+options+'</select>'+
        '<div class="cap-section-head"><h2 id="capWeekHeading" tabindex="-1">'+e(week.factory)+' <small>'+e(week.start)+'</small></h2>'+this.actionButton('add-booking','addBooking',{primary:true})+'</div>'+
        '<p class="cap-source"><strong>'+h(known?'known':'unknown')+'</strong>'+((week.evidenceDate||week.source)?' · '+e([week.evidenceDate,week.source].filter(Boolean).join(' · ')):'')+'</p>'+
        ((!known||totals.shortage)?'<p class="cap-notice cap-warning">'+(!known?h('noEvidence'):e(this.t('above',totals.shortage)))+'</p>':'')+
        '<dl class="cap-metrics">'+metrics+'</dl>'+
        ((known&&!totals.shortage)?'<p class="cap-source">'+h('confirmedNote')+'</p>':'')+
        '<div class="cap-actions cap-week-actions">'+this.actionButton('edit-week','editWeek')+
        this.actionButton('report','report')+this.actionButton('print','print')+this.actionButton('export','export')+'</div></section>';
      const bookings='<section class="cap-card cap-bookings"><h2>'+h('bookings')+'</h2>'+
        '<p class="cap-local">'+h('guidance')+'</p>'+
        (week.bookings.length?'<ul class="cap-list">'+week.bookings.map((row,index)=>'<li><div><strong>'+e(row.po)+'</strong><p>'+h('quantity')+': '+e(this.number(row.quantity))+' · <strong data-booking-status="'+row.status+'">'+h(row.status)+'</strong></p></div>'+
          (row.status!=='cancelled'?'<div class="cap-actions">'+this.actionButton('edit-booking','editBooking',{index})+this.actionButton('cancel-booking','cancelBooking',{index})+'</div>':'')+'</li>').join('')+'</ul>':'<p>'+h('noBookings')+'</p>')+'</section>';
      this.main.innerHTML=intro+notice+local+summary+bookings+this.report(week);
    }
  }
  global.VesaCapacityWorkspace=CapacityWorkspace;
})(globalThis);
