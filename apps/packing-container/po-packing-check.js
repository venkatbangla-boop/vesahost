/** Local Excel-to-Excel quantity review. Does not read or write Packing plans,
 * assessment records, or other apps. Entry point: Packing workspace launcher. */
(function(root){
'use strict';
const HEADERS={
 style:['style','style no','style number','style code','estilo','স্টাইল','स्टाइल'],
 colour:['colour','color','colourway','colorway','রং','रंग','நிறம்'],
 size:['size','talla','সাইজ','साइज़'],
 po:['po qty','po quantity','order qty','ordered qty','order quantity','quantity','qty','pieces','pcs'],
 packed:['packed qty','packed quantity','pack qty','total packed','quantity','qty','pieces','pcs'],
 carton:['carton id','carton no','carton number','carton','box id']
};
const LIMIT=Object.freeze({bytes:2*1024*1024,expanded:20*1024*1024,entries:100,rows:5000,cols:100,sheets:30,header:30,text:96,qty:1000000000,preview:5,visible:80});
const cellText=value=>String(value??'').trim().replace(/\s+/g,' ');
const norm=value=>cellText(value).normalize('NFC').toLowerCase();
const html=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
class ReviewIssue extends Error{
 constructor(code,line=0,prior=0){super(code);this.code=code;this.line=line;this.prior=prior;}
}
/** Workbook adapter. Accepts bounded .xlsx sources, exact mapped columns and
 * literal values only. Errors carry Excel coordinates for correction; there is
 * no partial import. ArrayBuffers are owned by the tab and are never uploaded. */
class PackingWorkbook{
 constructor(xlsx){this.xlsx=xlsx;}
 /** Bound archive metadata before passing a user-selected file to the existing
  * XLSX reader. Reject ZIP64, split/encrypted ZIPs and macro projects. */
 verifyArchive(buffer){
   if(buffer.byteLength<22||buffer.byteLength>LIMIT.bytes)throw new ReviewIssue('badFile');
   const v=new DataView(buffer),u=(i)=>v.getUint16(i,true),d=(i)=>v.getUint32(i,true);
   let end=v.byteLength-22;
   while(end>=0&&(d(end)!==0x06054b50||end+22+u(end+20)!==v.byteLength))end--;
   if(end<0||d(0)!==0x04034b50||u(end+4)||u(end+6)||u(end+8)!==u(end+10))throw new ReviewIssue('badFile');
   const count=u(end+10),start=d(end+16);
   if(!count||count>LIMIT.entries)throw new ReviewIssue('oversized');
   if(start+d(end+12)!==end)throw new ReviewIssue('badFile');
   let pos=start,total=0,content=false,book=false;
   const seen=new Set();
   for(let i=0;i<count;i++){
     if(pos+46>end||d(pos)!==0x02014b50)throw new ReviewIssue('badFile');
     const flags=u(pos+8),method=u(pos+10),len=u(pos+28),next=pos+46+len+u(pos+30)+u(pos+32),bytes=d(pos+20),raw=d(pos+24),local=d(pos+42);
     if(next>end||local+30>start||d(local)!==0x04034b50||u(pos+34)||u(local+6)!==flags||u(local+8)!==method||
        flags&1||![0,8].includes(method)||local+30+u(local+26)+u(local+28)+bytes>start||
        (!(flags&8)&&(d(local+18)!==bytes||d(local+22)!==raw)))throw new ReviewIssue('badFile');
     const part=new TextDecoder().decode(new Uint8Array(buffer,pos+46,len)).toLowerCase();
     const localPart=new TextDecoder().decode(new Uint8Array(buffer,local+30,u(local+26))).toLowerCase();
     if(!part||part!==localPart||seen.has(part)||/vbaproject|macrosheet|\.\.\/|\\/.test(part))throw new ReviewIssue('badFile');
     seen.add(part);content ||= part==='[content_types].xml';book ||= part==='xl/workbook.xml';total+=raw;
     if(total>LIMIT.expanded)throw new ReviewIssue('oversized');
     pos=next;
   }
   if(pos!==end||!content||!book)throw new ReviewIssue('badFile');
 }
 /** Discover names without importing every sheet's data. A later explicit sheet
  * selection names the only sheet to parse and preview. */
 describe(data,name){
   if(!/\.xlsx$/i.test(name)||!this.xlsx)throw new ReviewIssue('badFile');
   this.verifyArchive(data);
   let workbook;
   try{workbook=this.xlsx.read(data,{type:'array',bookSheets:true,bookProps:true});}catch{throw new ReviewIssue('badFile');}
   if(!workbook?.SheetNames?.length)throw new ReviewIssue('badFile');
   if(workbook.SheetNames.length>LIMIT.sheets)throw new ReviewIssue('oversized');
   return workbook.SheetNames;
 }
 /** Parse the selected header and all mapped source rows, or throw a
  * source-coordinate issue before any result is calculated. */
 collect(data,name,header,kind){
   if(!['po','packed'].includes(kind)||!Number.isInteger(header)||header<1||header>LIMIT.header)throw new ReviewIssue('badHeader');
   const x=this.xlsx;
   let sheet,area;
   try{
     sheet=x.read(data,{type:'array',sheets:[name],sheetRows:LIMIT.rows+LIMIT.header+1,cellDates:true,cellFormula:true,cellHTML:false}).Sheets[name];
     if(!sheet?.['!ref'])throw Error();
     area=x.utils.decode_range(sheet['!fullref']||sheet['!ref']);
   }catch{throw new ReviewIssue('badFile');}
   if(area.e.c>=LIMIT.cols||area.e.r-header>=LIMIT.rows)throw new ReviewIssue('oversized');
   const columns={};
   for(const key of ['style','colour','size',kind,...(kind==='packed'?['carton']:[])]){
     const hits=[];
     for(let c=area.s.c;c<=area.e.c;c++){
       const head=this.cell(sheet,header-1,c);
       const label=norm(head?.v).replace(/[._#()]+/g,' ').replace(/\s+/g,' ').trim();
       if(!head?.f&&HEADERS[key].includes(label))hits.push(c);
     }
     if(hits.length>1||(!hits.length&&key!=='carton'))throw new ReviewIssue('badHeader',header);
     if(hits.length)columns[key]=hits[0];
   }
   const rows=[],seen=new Map(),layouts=new Map();
   for(let r=header;r<=area.e.r;r++){
     const cells=Object.fromEntries(Object.entries(columns).map(([key,c])=>[key,this.cell(sheet,r,c)]));
     if(Object.values(cells).some(c=>c?.f||c?.F||c?.D||c?.t==='e'))throw new ReviewIssue('formula',r+1);
     if(Object.values(cells).every(c=>cellText(c?.v)===''))continue;
     const style=this.identifier(cells.style),colour=this.identifier(cells.colour),size=this.identifier(cells.size),carton=this.identifier(cells.carton);
     const value=cells[kind]?.v, text=cellText(value);
     const qty=typeof value==='number'?value:/^[0-9]+$/.test(text)?Number(text):NaN;
     if(!style||!colour||!size||carton===null||(carton&&/^\d+\s*[-–—~]\s*\d+$/.test(carton))||
        !Number.isSafeInteger(qty)||qty<0||qty>LIMIT.qty)throw new ReviewIssue('badRow',r+1);
     const key=JSON.stringify([norm(style),norm(colour),norm(size)]);
     const fingerprint=JSON.stringify([key,carton?norm(carton):qty,Boolean(carton)]);
     if(seen.has(fingerprint))throw new ReviewIssue('duplicate',r+1,seen.get(fingerprint));
     if(layouts.has(key)&&layouts.get(key)!==Boolean(carton))throw new ReviewIssue('mixedCartons',r+1);
     seen.set(fingerprint,r+1);layouts.set(key,Boolean(carton));
     rows.push({style,colour,size,carton,qty,key,row:r+1});
   }
   if(!rows.length)throw new ReviewIssue('empty');
   return rows;
 }
 cell(sheet,r,c){return sheet[this.xlsx.utils.encode_cell({r,c})];}
 /** Preserve displayed leading zeroes for numeric identifiers, not dates,
  * booleans or Excel errors. Missing optional carton cells become blank. */
 identifier(cell){
   if(!cell||cell.v===undefined||cell.v===null)return '';
   if(!['s','str','n'].includes(cell.t)||(cell.t==='n'&&!Number.isSafeInteger(cell.v)))return null;
   const text=cellText(cell.t==='n'?(cell.w??cell.v):cell.v);
   return text.length<=LIMIT.text?text:null;
 }
 /** Build digital copies with literal text cells and typed numeric values. A
  * source string that starts like a formula is never converted to a formula. */
 bytes(sheets){
   const x=this.xlsx,workbook=x.utils.book_new();
   for(const [name,rows,widths] of sheets){
     const ws=x.utils.aoa_to_sheet(rows);
     if(widths)ws['!cols']=widths.map(wch=>({wch}));
     x.utils.book_append_sheet(workbook,ws,name);
   }
   return x.write(workbook,{bookType:'xlsx',type:'array',compression:true});
 }
}
/** Pure comparison owner; uses the full union of normalized keys and never
 * treats a grand-total match or a within-tolerance cell as approval. */
class PackingComparison{
 /** A tolerance requires both directions and a written, order-specific source.
  * Integer basis points avoid rounding near the approval boundary. */
 static tolerance(short,excess,source){
   const values=[cellText(short).replace(',', '.'),cellText(excess).replace(',', '.'),cellText(source)];
   if(values.every(v=>!v))return null;
   if(values[2].length>160||!values[2]||!values.slice(0,2).every(v=>/^\d{1,3}(?:\.\d{1,2})?$/.test(v)&&Number(v)<=100))throw new ReviewIssue('badTol');
   return {short:Math.round(Number(values[0])*100),excess:Math.round(Number(values[1])*100),source:values[2]};
 }
 /** Aggregate approved flat source rows by tuple, retaining source coordinates
  * and representative spelling. Accepts only validated, bounded inputs. */
 static sum(rows){
   const map=new Map();
   for(const {key,style,colour,size,qty,row} of rows){
     if(!map.has(key))map.set(key,{style,colour,size,qty:0,lines:[]});
     const value=map.get(key);value.qty+=qty;value.lines.push(row);
   }
   return map;
 }
 static compare(po,packed,tolerance){
   const expected=this.sum(po),actual=this.sum(packed),rows=[];
   const totals={po:0,packed:0,shortage:0,excess:0,attention:0};
   for(const key of new Set([...expected.keys(),...actual.keys()])){
     const a=expected.get(key),b=actual.get(key),p=a?.qty??0,q=b?.qty??0,diff=q-p,pct=p>0?100*diff/p:null;
     let status='exact';
     if(!a||(p===0&&q>0))status='unexpected';
     else if(!b&&p>0)status='missing';
     else if(diff&&!tolerance)status='review';
     else if(diff){
       const cap=diff<0?tolerance.short:tolerance.excess;
       status=BigInt(Math.abs(diff))*10000n<=BigInt(p)*BigInt(cap)?'within':'outside';
     }
     totals.po+=p;totals.packed+=q;totals.shortage+=Math.max(0,-diff);totals.excess+=Math.max(0,diff);
     totals.attention+=Number(!['exact','within'].includes(status));
     const {style,colour,size}=a||b;
     rows.push({style,colour,size,po:p,packed:q,diff,pct,status,poLines:a?.lines||[],packedLines:b?.lines||[]});
   }
   const priority={exact:2,within:1}; // Show all non-exact outcomes before exact matches.
   rows.sort((a,b)=>(priority[a.status]??0)-(priority[b.status]??0)||
      a.style.localeCompare(b.style)||a.colour.localeCompare(b.colour)||a.size.localeCompare(b.size,undefined,{numeric:true}));
   return {rows,totals,tolerance};
 }
}
/** Browser presentation owner. Injects two local workbook parsers through one
 * adapter; owns pending read tickets, validated drafts and a derived report
 * only. Replacing either input or editing the rule invalidates old output. */
class PackingCheckWorkspace{
 constructor({element,base,xlsx,download}){
   this.element=element;this.base=base;this.book=new PackingWorkbook(xlsx);this.download=download;
   this.source={po:{},packed:{}};this.rule={short:'',excess:'',source:''};this.result=null;this.error=null;
   this.showAll=false;
   element.addEventListener('change',event=>this.change(event.target));
   element.addEventListener('input',event=>{
     const key=event.target.dataset.rule;if(!key)return;
     this.rule[key]=event.target.value;this.invalidate();this.renderResult();
   });
   element.addEventListener('click',event=>this.click(event.target.closest('[data-check]')?.dataset.check));
   root.addEventListener('vesa-preferences-change',()=>{if(!element.hidden)this.render();});
   root.addEventListener('beforeprint',()=>{if(!element.hidden&&this.result)this.renderResult(true);});
   root.addEventListener('afterprint',()=>{if(!element.hidden&&this.result){this.renderResult();element.querySelector('[data-check=pdf]')?.focus({preventScroll:true});}});
 }
 tr(key,prior){return root.VesaPackingCheckLocale.get(key,root.VesaPrefs?.read?.()?.language||'en').replace('{row}',String(prior??''));}
 /** Open as inline content below the existing shell. Back restores the
  * original Packing screen and any unsaved work, not a second route or login. */
 open(setHash=true){
   if(setHash&&root.location.hash!=='#po-packing-check')root.history.replaceState(root.history.state,'','#po-packing-check');
   this.base.hidden=true;this.element.hidden=false;this.render();this.element.querySelector('#ppc-title').focus();
 }
 close(){
   if(this.element.hidden)return;
   this.element.hidden=true;this.base.hidden=false;
   if(root.location.hash==='#po-packing-check')root.history.replaceState(root.history.state,'',root.location.pathname+root.location.search);
   (this.base.querySelector('[data-action=po-packing-check]')||this.base).focus();
 }
 invalidate(){this.result=null;this.error=null;this.showAll=false;}
 /** Reload source gates before parsing. Discard stale completions if the user
  * changes a file while its ArrayBuffer is being read. */
 async change(target){
   const kind=target.dataset.source,field=target.dataset.field;if(!kind||!field)return;
   let s=this.source[kind];
   if(field==='file'){
     const file=target.files[0];if(!file)return;
     s={file:file.name,header:1,loading:true};this.source[kind]=s;this.invalidate();this.render();
     try{
       if(file.size>LIMIT.bytes)throw new ReviewIssue('badFile');
       const data=await file.arrayBuffer();
       if(this.source[kind]!==s)return;
       s.sheets=this.book.describe(data,file.name);s.data=data;s.sheet=s.sheets[0];this.collect(kind);
     }catch(issue){s.error=issue;}
     finally{if(this.source[kind]===s){s.loading=false;this.render(field,kind);}}
     return;
   }
   if(field==='sheet'){s.sheet=target.value;s.header=1;}
   if(field==='header'){s.header=target.value;}
   this.invalidate();this.collect(kind);this.render(field,kind);
 }
 collect(kind){
   const s=this.source[kind];s.rows=null;s.error=null;
   try{s.rows=this.book.collect(s.data,s.sheet,Number(s.header),kind);}catch(issue){s.error=issue;}
 }
 errorText(issue){
   return (issue.line?this.tr('row')+' '+issue.line+': ':'')+this.tr(issue.code||'badFile',issue.prior);
 }
 mark(key,value){return '<span class="ppc-stat"><small>'+html(this.tr(key))+'</small><b>'+html(value)+'</b></span>';}
 btn(key,action=key,disabled=false){return '<button type="button" class="pack-btn'+(key==='compare'?' primary':'')+'" data-check="'+action+'"'+(disabled?' disabled':'')+'>'+html(this.tr(key))+'</button>';}
 sourceView(kind){
   const s=this.source[kind], label=this.tr(kind), select=(field,val,attrs)=>'<label><span>'+html(this.tr(field==='sheet'?'choose':'header'))+'</span>'+val.replace('@@','id="ppc-'+kind+'-'+field+'" data-source="'+kind+'" data-field="'+field+'" '+attrs)+'</label>';
   const preview=s.rows?.slice(0,LIMIT.preview).map(row=>'<li><span>'+html([row.style,row.colour,row.size,row.carton].filter(Boolean).join(' · '))+'</span><b>'+html(row.qty)+'</b></li>').join('');
   return '<section class="pack-card ppc-source" aria-label="'+html(label)+'"><h2>'+html(label)+'</h2>'+
      '<label class="ppc-file-label" for="ppc-'+kind+'-file">'+html(label+' (.xlsx)')+'</label><input type="file" id="ppc-'+kind+'-file" data-source="'+kind+'" data-field="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet">'+
      '<p class="ppc-filename" role="status">'+html(s.file||this.tr('noSource'))+'</p>'+
      (s.loading?'<p role="status">'+html(this.tr('reading'))+'</p>':'')+
      (s.sheets?'<div class="ppc-grid">'+select('sheet','<select @@>'+s.sheets.map(name=>'<option'+(name===s.sheet?' selected':'')+'>'+html(name)+'</option>').join('')+'</select>','')+
      select('header','<input @@>','type="number" min="1" max="'+LIMIT.header+'" step="1" value="'+html(s.header)+'"')+'</div>':'')+
      (s.error?'<p class="pack-alert" role="alert">'+html(this.errorText(s.error))+'<br>'+html(this.tr('replace'))+'</p>':'')+
      (preview?'<div class="ppc-preview"><b>'+html(this.tr('preview'))+'</b> · '+s.rows.length+' '+html(this.tr('rows'))+'<ul>'+preview+'</ul></div>':'')+
      this.btn('template','template-'+kind)+'</section>';
 }
 render(field,kind){
   const t=(key)=>html(this.tr(key));
   this.element.innerHTML='<div class="ppc-flow">'+this.btn('back')+'<h1 id="ppc-title" tabindex="-1">'+t('title')+'</h1>'+
     '<p class="ppc-lead">'+t('intro')+'</p><p class="pack-note">'+t('privacy')+'</p>'+
     '<details class="ppc-guide"><summary>'+t('comparisonGuide')+'</summary><p>'+t('format')+'</p><p>'+t('cartonPolicy')+'</p><p>'+t('policy')+'</p><p>'+t('keyPolicy')+'</p></details>'+
     '<div class="ppc-grid ppc-sources">'+this.sourceView('po')+this.sourceView('packed')+'</div>'+
     '<section class="pack-card"><h2>'+t('tolerance')+'</h2><p class="pack-note">'+t('noTol')+'</p>'+
       '<div class="ppc-rule">'+['short','excess','source'].map(key=>'<label for="ppc-rule-'+key+'"><span>'+t(key==='source'?'tolSource':key)+'</span>'+
        '<input id="ppc-rule-'+key+'" data-rule="'+key+'" type="text" '+(key==='source'?'maxlength="160"':'inputmode="decimal" maxlength="6"')+' value="'+html(this.rule[key])+'"></label>').join('')+'</div></section>'+
     '<div class="ppc-actions">'+this.btn('compare','compare',!this.source.po.rows||!this.source.packed.rows)+
      ((!this.source.po.rows||!this.source.packed.rows)?'<p class="pack-note">'+t('wait')+'</p>':'')+'</div>'+
     '</div><div id="ppc-output" aria-live="polite"></div>';
   this.renderResult();
   if(field)this.element.querySelector('#ppc-'+kind+'-'+field)?.focus({preventScroll:true});
 }
 /** Render an exception-first preview. Print expands the full union, then
  * resets the screen preview when the native print surface closes. */
 renderResult(all=this.showAll){
   const target=this.element.querySelector('#ppc-output');if(!target)return;
   if(!this.result){target.innerHTML=this.error?'<p class="pack-alert" role="alert">'+html(this.errorText(this.error))+'</p>':'';return;}
   const {rows,totals,tolerance,at}=this.result,t=key=>html(this.tr(key));
   const headers=['style','colour','size','ordered','actual','diff','percent','status'];
   const tbody=(all?rows:rows.slice(0,LIMIT.visible)).map(row=>{
     const values=[row.style,row.colour,row.size,row.po,row.packed,this.signed(row.diff),row.pct===null?'—':this.signed(row.pct,2)+'%',this.tr(row.status)];
     return '<tr role="row" data-result-status="'+row.status+'">'+values.map((value,i)=>'<td role="cell" class="'+(i>=3&&i<=6?'numeric':'')+'"><span aria-hidden="true" class="ppc-row-label">'+t(headers[i])+'</span>'+html(value)+'</td>').join('')+'</tr>';
   }).join('');
   const priority=rows.filter(row=>!['exact','within'].includes(row.status)).slice(0,2);
   const priorityList=priority.length?'<ul class="ppc-priority" aria-label="'+t('attention')+'">'+priority.map(row=>
     '<li><span>'+html([row.style,row.colour,row.size].join(' / '))+'</span><strong>'+html(this.signed(row.diff))+'</strong></li>').join('')+'</ul>':'';
   target.innerHTML='<section class="pack-card ppc-report" aria-labelledby="ppc-results"><h2 id="ppc-results" tabindex="-1">'+t('result')+'</h2>'+
    '<p class="ppc-draft">'+t('draft')+'</p>'+
    '<div class="ppc-metrics" aria-label="'+t('totals')+'">'+this.mark('ordered',totals.po)+this.mark('actual',totals.packed)+this.mark('shortageTotal',totals.shortage)+this.mark('excessTotal',totals.excess)+this.mark('attention',totals.attention)+'</div>'+priorityList+
    '<dl class="ppc-sources-report">'+['po','packed'].map(kind=>'<dt>'+t(kind)+'</dt><dd>'+html(this.source[kind].file)+' / '+html(this.source[kind].sheet)+' · '+t('header')+' '+this.source[kind].header+'</dd>').join('')+
      '<dt>'+t('reportDate')+'</dt><dd>'+html(at)+'</dd><dt>'+t('tolerance')+'</dt><dd>'+html(tolerance?this.tr('short')+': '+tolerance.short/100+'% · '+this.tr('excess')+': '+tolerance.excess/100+'% · '+tolerance.source:this.tr('noTol'))+'</dd></dl>'+
    '<p class="pack-note">'+t('policy')+'</p>'+
    '<div class="ppc-table-wrap" tabindex="0" role="region" aria-label="'+t('result')+'"><table class="pack-table" role="table"><thead role="rowgroup"><tr role="row">'+headers.map(key=>'<th scope="col" role="columnheader">'+t(key)+'</th>').join('')+'</tr></thead><tbody role="rowgroup">'+tbody+'</tbody></table></div>'+
    '<div class="ppc-actions ppc-output-actions">'+(rows.length>LIMIT.visible&&!all?'<p class="pack-note">'+html(this.tr('reportPreview',LIMIT.visible))+'</p>'+this.btn('showAll'):'')+
    this.btn('pdf')+this.btn('excel')+'</div></section>';
 }
 signed(value,decimals=null){
   const n=decimals===null?String(value):Math.abs(value).toFixed(decimals);
   return decimals===null?(value>0?'+':'')+n:(value>0?'+':value<0?'−':'')+n;
 }
 /** User click dispatch. Source data stays in memory; files are created only
  * through the existing local Blob download adapter or native print. */
 click(action){
   if(!action)return;
   try{
     if(action==='back')return this.close();
     if(action.startsWith('template-'))return this.template(action.slice(9));
     if(action==='compare'){
       this.invalidate();
       if(!this.source.po.rows||!this.source.packed.rows)throw new ReviewIssue('wait');
       const {short,excess,source}=this.rule;
       const tolerance=PackingComparison.tolerance(short,excess,source);
       this.result={...PackingComparison.compare(this.source.po.rows,this.source.packed.rows,tolerance),at:new Date().toISOString()};
       this.renderResult();
       const heading=this.element.querySelector('#ppc-results');
       heading?.focus({preventScroll:true});
       heading?.scrollIntoView({block:'start',behavior:'instant'});return;
     }
     if(!this.result)return;
     if(action==='showAll'){this.showAll=true;this.renderResult();this.element.querySelector('#ppc-results').focus();return;}
     if(action==='pdf'){
       this.renderResult(true);
       root.print();
       return;
     }
     if(action==='excel')this.excel();
   }catch(issue){this.invalidate();this.error=issue;this.renderResult();}
 }
 template(kind){
   const isPo=kind==='po';
   const rows=isPo?[['Style','Colour','Size','PO Qty'],['DEMO-TEE','Navy','M',40],['DEMO-TEE','Navy','L',20]]:
      [['Style','Colour','Size','Packed Qty','Carton ID'],['DEMO-TEE','Navy','M',20,'0001'],['DEMO-TEE','Navy','M',20,'0002'],['DEMO-TEE','Navy','L',20,'0002']];
   this.download(this.book.bytes([['Template',rows,[25,25,14,18,18]]]),'VESA-'+(isPo?'PO':'PACKING-LIST')+'-TEMPLATE.xlsx',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
 }
 excel(){
   const {rows,totals,tolerance,at}=this.result,t=key=>this.tr(key);
   const summary=[['VESA',t('title')],[t('status'),t('draft')],[t('reportDate'),at],
      ...['po','packed'].map(key=>[t(key),this.source[key].file,this.source[key].sheet,Number(this.source[key].header)]),
      [t('ordered'),totals.po],[t('actual'),totals.packed],[t('shortageTotal'),totals.shortage],[t('excessTotal'),totals.excess],[t('attention'),totals.attention],
      ...(tolerance?[[t('short'),tolerance.short/100],[t('excess'),tolerance.excess/100],[t('tolSource'),tolerance.source]]:[[t('tolerance'),t('noTol')]]),
      [t('policy')]];
   const details=[['style','colour','size','ordered','actual','diff','percent','status'].map(t).concat([t('po')+' '+t('provenance'),t('packed')+' '+t('provenance')]),
      ...rows.map(row=>[row.style,row.colour,row.size,row.po,row.packed,row.diff,row.pct,t(row.status),row.poLines.join(', '),row.packedLines.join(', ')])];
   this.download(this.book.bytes([['Summary',summary,[55,56,34,12]],['Comparison',details,[22,25,15,16,16,16,20,32,30,30]]]),
      'VESA-PO-PACKING-CHECK.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
 }
}
const exported={PackingWorkbook,PackingComparison,PackingCheckWorkspace,ReviewIssue,LIMIT};
root.VesaPackingCheck=Object.freeze(exported);
if(typeof module!=='undefined'&&module.exports)module.exports=exported;
})(globalThis);
