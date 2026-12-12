/* One report projection feeds browser/print and Excel with real typed numeric
 * cells. Spreadsheet formulas cannot be authored through user-entered text. */
(function(root){
'use strict';
class FreightReport{
 constructor(book,copy){this.book=book;this.copy=copy;}
 text(k){return this.copy.get(k);}
 static escape(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
 static sheetSafe(value){return typeof value==='number'?value:/^[=+\-@\t\r]/.test(String(value??''))?"'"+String(value):String(value??'');}
 project(record,at,offset){
  const t=k=>this.text(k), E=this.book, groups=E.compare(record,at,offset),widths=['provider','origin','destination','mode','equipment','rateUnit','scope','currency'];
  const qFields=[...widths,...E.moneyFields,'total','chargeNotes','allCharges','quotedOn','validUntil','validityOffset','transitDays','cutoffLocal','cutoffOffset','source','bookStatus'];
  const quoteRows=groups.flatMap(g=>g.rows.map(({quote:q,total,state})=>[
   ...widths.map(k=>k==='mode'?t(q[k]):q[k]),...E.moneyFields.map(k=>Number(q.charges[k])),
   Number(E.decimal(total,q.currency)),q.chargeNotes,t(q.allCharges?'yes':'no'),q.quotedOn,q.validUntil,q.validityOffset||t('zoneMissing'),
   Number(q.transitDays),q.cutoffLocal,q.cutoffOffset,q.source,t(state)+(g.lowest.includes(q.id)?' | '+t('lowest'):'')
  ]));
  const bookingRows=record.bookings.map(b=>{
   const q=record.quotes.find(v=>v.id===b.quoteId);
   return [q.provider,q.origin+' → '+q.destination,q.source,t(b.state),b.date,b.reference,b.evidence];
  });
  return {groups,quoteRows,bookingRows,quoteColumns:qFields.map(t),
   quoteCurrencies:groups.flatMap(g=>g.rows.map(item=>item.quote.currency)),amountStart:widths.length,
   bookingColumns:['provider','lane','source','bookStatus','bookingDate','reference','evidence'].map(t),
   summary:[[t('recordTitle'),record.title],[t('shipmentRef'),record.shipmentRef],[t('revision'),record.revision],
    [t('asOf'),at+' '+offset],[t('local'),''],[t('scopeGuide'),''],[t('timeGuide'),''],[t('demo'),'']]};
 }
 /** Render the same quote totals from the pure book; untrusted data is escaped.
  * Wide historical booking evidence stays tabular and repeats its print header. */
 html(record,at,offset){
  const e=FreightReport.escape,t=k=>e(this.text(k)),E=this.book,m=this.project(record,at,offset);
  const fields=q=>[
   [t('lane'),e(q.origin)+' → '+e(q.destination)],[t('mode'),t(q.mode)],[t('equipment'),e(q.equipment)],
   [t('rateUnit'),e(q.rateUnit)],[t('scope'),e(q.scope)],[t('currency'),e(q.currency)],
   ...E.moneyFields.map(k=>[t(k),e(q.charges[k])]),
   [t('chargeNotes'),e(q.chargeNotes)],[t('allCharges'),t(q.allCharges?'yes':'no')],
   [t('quotedOn'),e(q.quotedOn)],[t('validUntil'),e(q.validUntil)],[t('validityOffset'),e(q.validityOffset||t('zoneMissing'))],[t('transitDays'),e(q.transitDays)],
   [t('cutoffLocal'),e(q.cutoffLocal+' '+q.cutoffOffset)],[t('source'),e(q.source)]
  ];
  const book=m.bookingRows.length?'<div class="fb-scroll" tabindex="0"><table class="fb-log"><thead><tr>'+
   m.bookingColumns.map(x=>'<th scope="col">'+e(x)+'</th>').join('')+'</tr></thead><tbody>'+
   m.bookingRows.map(r=>'<tr>'+r.map(x=>'<td>'+e(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':'<p>'+t('noBookings')+'</p>';
  return '<article class="fb-report fb-card"><h1>'+t('reportTitle')+'</h1><p>'+t('local')+'</p><p>'+t('demo')+'</p>'+
   '<h2>'+e(record.title)+'</h2><p>'+t('revision')+': '+e(record.revision)+' · '+t('asOf')+': '+e(at+' '+offset)+'</p>'+
   (record.shipmentRef?'<p>'+t('shipmentRef')+': '+e(record.shipmentRef)+'</p>':'')+
   '<p>'+t('scopeGuide')+'</p><p>'+t('timeGuide')+'</p><h2>'+t('quoteLog')+'</h2>'+
   (m.groups.length?m.groups.flatMap(g=>g.rows.map(({quote:q,total,state})=>'<section><h3>'+e(q.provider)+'</h3>'+
    '<p><strong>'+t('total')+': '+e(E.decimal(total,q.currency))+' '+e(q.currency)+'</strong> · '+t(state)+
    (g.lowest.includes(q.id)?' · '+t('lowest'):'')+'</p><dl>'+
    fields(q).map(([k,v])=>'<dt>'+k+'</dt><dd>'+v+'</dd>').join('')+'</dl></section>')).join(''):'<p>'+t('noQuotes')+'</p>')+
   '<h2>'+t('bookingLog')+'</h2>'+book+'</article>';
 }
 workbook(record,at,offset){
  if(!root.XLSX)throw Error('exportError');
  const x=root.XLSX,m=this.project(record,at,offset),wb=x.utils.book_new(), safe=FreightReport.sheetSafe;
  const add=(rows,label)=>x.utils.book_append_sheet(wb,x.utils.aoa_to_sheet(rows.map(row=>row.map(safe))),label);
  add(m.summary,'Freight Summary');add([m.quoteColumns,...m.quoteRows],'Freight Quotes');add([m.bookingColumns,...m.bookingRows],'Booking Evidence');
  const quoteSheet=wb.Sheets['Freight Quotes'];
  m.quoteCurrencies.forEach((currency,r)=>{
   const scale=this.book.scale(currency),numberFormat=scale?'0.'+'0'.repeat(scale):'0';
   for(let c=m.amountStart;c<=m.amountStart+this.book.moneyFields.length;c++)quoteSheet[x.utils.encode_cell({r:r+1,c})].z=numberFormat;
  });
  return wb;
 }
}
root.VesaFreightReport=FreightReport;
})(window);
