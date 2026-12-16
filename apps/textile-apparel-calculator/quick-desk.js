/**
 * Decision desk: six industry forms, mode selection, temporary row editing and
 * result presentation. The domain class owns the math. Nothing is saved or sent.
 */
(function (global) {
  'use strict';
  const F=(key,label,unit='',type='decimal',options=null)=>({key,label,unit,type,options});
  const O=(key,label,options)=>F(key,label,'','select',options);
  const units=[['cm','cm'],['mm','mm'],['in','in'],['m','m']];
  const dims=[F('length','Length',''),F('width','Width',''),F('height','Height',''),O('unit','Dimension unit',units)];
  const countUnits=[['tex','tex'],['ne','Ne']];
  const TOOLS=Object.freeze({
    fabric:{
      label:'Fabric booking',icon:'≋',tag:'MATERIALS',color:'#83dcc3',why:'Which fabric runs short first?',
      desc:'Book body, rib or collar separately. Enter stock for every material to see the maximum order you can cover.',
      note:'True loss divides by the remaining yield; extra allowance adds a buffer to net demand. Use the same fabric basis for stock and consumption.',
      fields:[F('quantity','Order quantity','pcs','whole'),O('lossBasis','Loss basis',[['loss','True loss'],['extra','Extra allowance']])],
      rowName:'Material',rows:[F('label','Material','','text'),O('basis','Consumption input',[['weight','Measured g/pc'],['area','Cut area + GSM']]),F('grams','Net grams / piece','g'),F('area','Total cut area / pc','cm²'),F('gsm','Fabric weight','GSM'),F('loss','Loss / extra','%'),F('stock','Usable stock (optional)','kg')],
      example:{quantity:10000,lossBasis:'loss'},samples:[{label:'Body',grams:144,loss:8,stock:1600},{label:'Rib',grams:20,loss:5,stock:200}],
      flow:['Net consumption','Loss-adjusted booking','Stock constraint']
    },
    sewing:{
      label:'Sewing capacity',icon:'⇄',tag:'SEWING',color:'#ffd38e',why:'How many operators or pieces per shift?',
      desc:'Combine shift time, breaks, garment SMV and achievable line efficiency. Solve either direction.',
      note:'Planning estimate for one style and equal net time per operator. It does not guarantee bottleneck feasibility.',
      modes:[['output','Pieces per shift'],['staff','Operators for target']],
      fields:[F('shift','Shift time','min','whole'),F('breaks','Breaks / unavailable','min','whole'),F('smv','Garment SMV','min/pc'),F('efficiency','Planned efficiency','%')],
      extra:{output:[F('operators','Operators','','whole')],staff:[F('target','Target output','pcs','whole')]},
      example:{shift:480,breaks:30,smv:12,efficiency:75,operators:20,target:600},
      flow:['Net shift minutes','Earned standard minutes','Pieces or staffing']
    },
    cartons:{
      label:'Carton CBM',icon:'▱',tag:'PACKING',color:'#a6c9ff',why:'What can ship in full assortment cartons?',
      desc:'Combine size quantities and per-carton ratio, isolate leftovers, then estimate volume from outer dimensions.',
      note:'Loose cartons are volume planning only. Mixing sizes, pack rules and physical loadability still need to be confirmed.',
      modes:[['volume','Total CBM'],['limit','Carton limit'],['assort','Size assortment']],
      fields:dims,extra:{limit:[F('budget','Available volume','m³')]},
      rowName:'Size',rows:[F('label','Size','','text'),F('pieces','Pieces available','pcs','whole'),F('ratio','Pieces / full carton','pcs','whole')],
      example:{length:60,width:40,height:30,unit:'cm',budget:8},samples:[{label:'S',pieces:105,ratio:6},{label:'M',pieces:180,ratio:12},{label:'L',pieces:95,ratio:6}],
      alternateRows:[...dims,F('qty','Cartons','ctns','whole')],alternateSamples:[{length:60,width:40,height:30,unit:'cm',qty:100}],
      flow:['Size ratio','Full cartons + leftovers','Shipment volume']
    },
    woven:{
      label:'Woven construction',icon:'▦',tag:'WEAVING',color:'#d9bffd',why:'Will this construction reach the GSM target?',
      desc:'Calculate separate warp and weft weights. Reverse from target GSM to a minimum whole PPI for the stated warp.',
      note:'Dry construction estimate, excluding size or finish. Use the same sizing/crimp basis; validate the selected construction on the loom.',
      modes:[['gsm','Calculate GSM'],['ppi','Find PPI from GSM']],
      fields:[F('epi','Warp density','EPI'),F('warp','Warp yarn count'),O('warpUnit','Warp count unit',countUnits),F('warpCrimp','Warp crimp','%'),F('weft','Weft yarn count'),O('weftUnit','Weft count unit',countUnits),F('weftCrimp','Weft crimp','%')],
      extra:{gsm:[F('ppi','Weft density','PPI')],ppi:[F('target','Target fabric weight','GSM')]},
      example:{epi:80,warp:30,warpUnit:'ne',warpCrimp:8,weft:24,weftUnit:'ne',weftCrimp:6,ppi:60,target:140},
      flow:['Normalize yarn counts','Warp + weft GSM','Target construction']
    },
    dye:{
      label:'Dye recipe',icon:'◈',tag:'WET PROCESS',color:'#f0b6c5',why:'How much stock and make-up liquor?',
      desc:'Combine a fabric weight and liquor ratio with additions dosed by fabric weight or bath volume.',
      note:'Additive liquid-volume estimate only. Use verified stock strengths and the approved process; check machine dead volume separately.',
      fields:[F('fabric','Dry fabric','kg'),F('liquor','Liquor ratio','L/kg')],
      rowName:'Addition',rows:[F('label','Addition','','text'),F('dose','Target dose'),O('basis','Dose basis',[['owf','% OWF'],['gl','g/L']]),F('stock','Stock strength','g/L')],
      example:{fabric:100,liquor:8},samples:[{label:'Colour stock',dose:1.2,basis:'owf',stock:60},{label:'Auxiliary stock',dose:2,basis:'gl',stock:200}],
      flow:['Working bath','Doses to grams','Stock + diluent']
    },
    thread:{
      label:'Thread & cones',icon:'∿',tag:'TRIMS',color:'#bddd97',why:'How many cones are needed for each colour?',
      desc:'Combine seam length, repeats and verified stitch factors. Round cones per colour after grouping seams.',
      note:'Use a measured or approved thread factor for each stitch and seam. Different colour/thread specs must be named separately.',
      fields:[F('pieces','Order quantity','pcs','whole'),F('waste','Extra thread allowance','%'),F('cone','Nominal cone length','m'),F('usable','Usable cone length','%')],
      rowName:'Seam',rows:[F('label','Colour / thread spec','','text'),F('seam','Length per seam','cm'),F('repeats','Repeats / garment','','whole'),F('multiplier','Thread factor','×')],
      example:{pieces:10000,waste:8,cone:5000,usable:95},samples:[{label:'Navy',seam:55,repeats:2,multiplier:5},{label:'Navy',seam:45,repeats:1,multiplier:7},{label:'White',seam:25,repeats:2,multiplier:5}],
      flow:['Seam consumption','Reserve by colour','Whole-cone order']
    }
  });
  const icons={fabric:'M5 9c5-4 9 4 14 0m-14 5c5-4 9 4 14 0m-14 5c5-4 9 4 14 0',sewing:'M4 8h15m-3-3 3 3-3 3M20 16H5m3-3-3 3 3 3',cartons:'m4 8 8-4 8 4v9l-8 4-8-4zm0 0 8 4 8-4m-8 4v9',woven:'M5 4v16m5-16v16m5-16v16m5-16v16M4 5h17M4 10h17M4 15h17M4 20h17',dye:'M12 3c2 5 6 8 6 12a6 6 0 0 1-12 0c0-4 4-7 6-12zM9 16a3 3 0 0 0 3 3',thread:'M4 14c2-9 5-9 8 0s6 9 8 0'};

  class DecisionDesk {
    #host;
    #key='cartons';
    #mode;
    #rows=0;
    #form;
    #schema=[];
    #engine;
    #dialog;
    constructor(host,engine){this.#host=host;this.#engine=engine;}

    /** Mount only after independently loaded math and build the static shell once. */
    mount(){
      const favourites=['cartons','fabric','sewing','woven','dye','thread'];
      this.#host.innerHTML=`<h2 class="decision-sr" id="quickDeskTitle">Calculator tools</h2>
        <nav class="decision-picks" aria-label="Choose a calculation">${favourites.map(key=>{
          const item=TOOLS[key];
          return `<button type="button" aria-haspopup="dialog" data-quick-tool="${key}" aria-pressed="false" style="--tool-ink:${item.color}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[key]}"/></svg><span>${item.label}</span></button>`;
        }).join('')}<button type="button" aria-haspopup="dialog" data-open-planner><svg viewBox="0 0 24 24" aria-hidden="true" style="--tool-ink:#c2dcff"><path d="M3 7h18v10H3zm4 0v10m5-10v10m5-10v10"/></svg><span>Container load</span></button></nav><dialog class="decision-dialog calc-dialog" aria-labelledby="quickDialogTitle"><div class="calc-dialog-toolbar"><strong id="quickDialogTitle">Calculator</strong><button type="button" data-decision="close">Close</button></div><div class="decision-room"></div></dialog>`;
      this.#dialog=this.#host.querySelector('.decision-dialog');
      this.#host.addEventListener('click', e=>this.#click(e));
      this.#host.addEventListener('input',()=>this.#clear());
      this.#host.addEventListener('change',event=>{
        if(event.target.name==='basis'&&this.#key==='fabric') this.#materialFields(event.target.closest('fieldset'));
        this.#clear();
      });
      this.#host.addEventListener('submit',e=>{e.preventDefault();this.#calculate();});
      this.#host.hidden=false;
      this.#render();
    }

    /** Only authored schema descriptors are used to render HTML; operator text is output via textContent. */
    #field(f){
      const {key,label,unit,type,options}=f;
      let control;
      if(type==='select') control=`<select name="${key}">${options.map(o=>`<option value="${o[0]}">${o[1]}</option>`).join('')}</select>`;
      else if(type==='text') control=`<input name="${key}" type="text" maxlength="55" spellcheck="false">`;
      else control=`<input name="${key}" type="number" min="0" step="${type==='whole'?'1':'any'}" inputmode="${type==='whole'?'numeric':'decimal'}" ${key==='stock'&&this.#key==='fabric'?'':'required'}>`;
      return `<label><span>${label}</span><span class="decision-field${unit?' has-unit':''}">${control}${unit?`<span aria-hidden="true">${unit}</span>`:''}</span></label>`;
    }

    #render(){
      const tool=TOOLS[this.#key];
      this.#mode=this.#mode||tool.modes?.[0]?.[0];
      const volume=this.#key==='cartons'&&this.#mode==='volume';
      this.#schema=this.#key==='cartons'&&this.#mode==='limit'?[]:volume?tool.alternateRows:(tool.rows||[]);
      for(const b of this.#host.querySelectorAll('[data-quick-tool]')) b.setAttribute('aria-pressed',String(b.dataset.quickTool===this.#key));
      this.#host.style.setProperty('--desk-color',tool.color);
      this.#dialog.querySelector('#quickDialogTitle').textContent=tool.label;
      const carton=this.#key==='cartons';
      const title=volume?'Carton CBM':carton&&this.#mode==='limit'?'Carton limit':carton?'Size assortment':tool.why;
      const description=volume?'Enter the outside dimensions and carton quantity.':carton&&this.#mode==='limit'?'Find how many cartons fit a volume allowance.':tool.desc;
      this.#host.querySelector('.decision-room').innerHTML=`<form class="decision-form" autocomplete="off" novalidate>
        <div class="decision-title${carton?' decision-title--carton':''}"><div><p>${tool.tag}</p><h3>${title}</h3><span>${description}</span></div>${carton?this.#cartonDiagram():''}</div>
        ${carton?'':`<ol class="decision-flow">${tool.flow.map((step,i)=>`<li><b>${i+1}</b> ${step}</li>`).join('')}</ol>`}
        ${tool.modes?`<div class="decision-modes" role="group" aria-label="Calculation direction">${tool.modes.map(([m,label])=>`<button type="button" data-decision-mode="${m}" aria-pressed="${m===this.#mode}">${label}</button>`).join('')}</div>`:''}
        <div class="decision-fields">${[...(volume?[]:tool.fields),...(tool.extra?.[this.#mode]||[])].map(f=>this.#field(f)).join('')}</div>
        ${this.#schema.length?`<div class="decision-rowset"></div><button type="button" class="decision-secondary" data-decision="add">+ Add ${volume?'carton size':tool.rowName.toLowerCase()}</button>`:''}
        <div class="decision-actions"><button type="submit">Calculate</button><button type="button" data-decision="example">Try example</button><button type="button" data-decision="clear">Clear</button></div>
        <p class="decision-error" role="alert" hidden></p><details class="decision-method"><summary>Calculation basis</summary><p>${tool.note}</p></details>
        </form><aside class="decision-result" role="status" aria-live="polite" aria-atomic="true"></aside>`;
      this.#form=this.#host.querySelector('form');
      this.#rows=0;
      if(this.#schema.length)this.#add();
      this.#clear();
    }

    /** Static diagram ties L/W/H to the outer faces without taking form space. */
    #cartonDiagram(){
      return `<svg class="decision-carton" viewBox="0 0 104 72" aria-hidden="true">
        <path d="M10 25 53 9l35 16-43 17z" fill="#b3dcca"/><path d="M10 25v28l35 13V42z" fill="#5aab98"/>
        <path d="m45 42 43-17v27L45 66z" fill="#2e7a70"/><path d="m31 17 35 16v13" fill="none" stroke="#ffcf7d" stroke-width="3"/>
        <g fill="currentColor" font-family="system-ui" font-size="9" font-weight="700"><text x="29" y="12">W</text><text x="93" y="43">H</text><text x="69" y="66">L</text></g>
      </svg>`;
    }

    /** Append a bounded, numbered input row without resetting existing entries. */
    #add(){
      const wrapper=this.#host.querySelector('.decision-rowset');
      if(!wrapper||wrapper.children.length>=16)return null;
      const index=++this.#rows;
      const group=document.createElement('fieldset');
      group.innerHTML=`<legend>${this.#mode==='volume'?'Carton size':TOOLS[this.#key].rowName} ${index}</legend><div class="decision-fields">${this.#schema.map(x=>this.#field(x)).join('')}</div>
        ${index===1?'':'<button type="button" class="decision-secondary" data-decision="remove">Remove row</button>'}`;
      wrapper.append(group);
      this.#materialFields(group);
      this.#syncRows();
      return group;
    }

    /** Only the chosen material-consumption basis participates in native validation. */
    #materialFields(group){
      if(!group||this.#key!=='fabric')return;
      const area=group.querySelector('[name="basis"]').value==='area';
      for(const key of ['grams','area','gsm']){
        const input=group.querySelector('[name="'+key+'"]');
        const active=key==='grams'?!area:area;
        input.disabled=!active;
        input.closest('label').hidden=!active;
      }
    }

    /** Same document only. Never send carton dimensions in a query string or persist them. */
    #openPlanner(detail){
      if(this.#dialog.open)this.#dialog.close();
      document.getElementById('containerPlanner')?.dispatchEvent(new CustomEvent('vesa-open-load-planner',{detail}));
    }

    #syncRows(){
      const add=this.#host.querySelector('[data-decision="add"]');
      if(add)add.disabled=this.#host.querySelector('.decision-rowset').children.length>=16;
    }

    #click(event){
      const ref=event.target.closest('[data-reference]');
      if(ref){
        const detail=document.getElementById('formulaReference');
        if(detail)detail.open=true;
        return;
      }
      const b=event.target.closest('button');
      if(!b||b.type==='submit')return;
      if(b.dataset.quickTool){
        if(b.dataset.quickTool!==this.#key){this.#key=b.dataset.quickTool;this.#mode=undefined;this.#render();}
        if(!this.#dialog.open)this.#dialog.showModal();
        this.#dialog.scrollTop=0;
        return;
      }
      if(b.hasAttribute('data-open-planner')){this.#openPlanner();return;}
      const mode=b.dataset.decisionMode;
      if(mode&&mode!==this.#mode){
        const stay=this.#values(this.#form,true);
        this.#mode=mode;this.#render();this.#fill(this.#form,stay,true);
        this.#form.querySelector('[data-decision-mode="'+mode+'"]')?.focus();
        return;
      }
      switch(b.dataset.decision){
        case 'close':this.#dialog.close();break;
        case 'add':this.#add()?.querySelector('input')?.focus();this.#clear();break;
        case 'remove':b.closest('fieldset').remove();this.#syncRows();this.#clear();this.#host.querySelector('[data-decision="add"]').focus();break;
        case 'example':this.#example();break;
        case 'clear':this.#render();this.#form.querySelector('input')?.focus();break;
      }
    }

    #values(container,top=false){
      return Object.fromEntries([...container.querySelectorAll('[name]')].filter(el=>!top||!el.closest('fieldset')).map(el=>[el.name,el.value]));
    }
    #fill(container,values,top=false){
      for(const el of container.querySelectorAll('[name]')) if((!top||!el.closest('fieldset'))&&Object.hasOwn(values,el.name)) el.value=values[el.name];
    }
    #example(){
      this.#render();
      const t=TOOLS[this.#key];
      const alt=this.#key==='cartons'&&this.#mode==='volume';
      if(!alt)this.#fill(this.#form,t.example,true);
      for(const [i,sample] of (this.#schema.length?(alt?t.alternateSamples:t.samples||[]):[]).entries()){
        const group=i===0?this.#form.querySelector('fieldset'):this.#add();
        this.#fill(group,sample);this.#materialFields(group);
      }
      this.#calculate();
      this.#form.querySelector('[data-decision="example"]')?.focus({preventScroll:true});
    }

    #el(tag,value,style){
      const el=document.createElement(tag);el.textContent=value;
      if(style)el.className=style;
      return el;
    }
    #clear(){
      const error=this.#host.querySelector('.decision-error');
      const result=this.#host.querySelector('.decision-result');
      if(!error||!result)return;
      error.hidden=true;error.textContent='';
      for(const el of this.#form.querySelectorAll('[aria-invalid]'))el.removeAttribute('aria-invalid');
      result.replaceChildren(this.#el('span','DECISION OUTPUT'),this.#el('p','Enter your job data or tap Try example.'));
    }
    #n(v,precision=2){return new Intl.NumberFormat('en',{maximumFractionDigits:precision}).format(v);}
    #kg(v){return this.#n(v)+' kg';}
    #cbm(v){return v>0&&v<.000001?v.toExponential(3)+' m³':this.#n(v,6)+' m³';}

    /** Transform validated model values into display units, decision metrics and drill-down rows. */
    #model(v,rows){
      const e=this.#engine,n=x=>this.#n(x),vol=x=>this.#cbm(x);
      if(this.#key==='fabric'){
        const r=e.fabric(v,rows);
        return {label:r.capacity===null?'Total gross booking':'Maximum order from stock',value:r.capacity===null?this.#kg(r.total):n(r.capacity)+' pcs',
          note:r.limit.length?`Limited by ${r.limit.join(', ')}. Total booking: ${this.#kg(r.total)}.`:'Enter stock for every material to calculate the limiting quantity.',
          headings:['Material / net use','Gross booking','Stock ceiling'],rows:r.parts.map(p=>[p.name+' · '+n(p.netGrams)+' g/pc',this.#kg(p.kg),p.ceiling===null?'Not entered':n(p.ceiling)+' pcs'])};
      }
      if(this.#key==='sewing'){
        const r=e.sewing(v);
        return {label:r.reverse?'Minimum staffing':'Output per shift',value:r.reverse?n(r.operators)+' operators':n(r.output)+' pcs',
          note:r.reverse?`Planned output at that staffing: ${n(r.output)} pcs.`:'Rounded down to whole garments.',
          headings:['Planning step','Result'],rows:[['Net shift',n(r.net)+' min'],['Effective standard minutes',n(r.earned)+' min'],['Operators',n(r.operators)]]};
      }
      if(this.#key==='cartons'&&this.#mode==='limit'){
        const r=e.cartonLimit(v);
        return {label:'Max cartons by volume',value:n(r.count)+' cartons',note:'Volume only. Does not check orientation, clearance, weight or physical fit.',
          headings:['Packing metric','Result'],rows:[['One carton',vol(r.each)],['Available volume',vol(r.budget)],['Planned volume',vol(r.count*r.each)]]};
      }
      if(this.#key==='cartons'&&this.#mode==='volume'){
        const r=e.volume(rows);
        return {label:'Shipment volume',value:vol(r.cbm),note:n(r.cartons)+' cartons. Volume only.',
          headings:['Carton type','Size CBM','Row total'],rows:r.parts.map(p=>[p.name,vol(p.each),vol(p.each*p.qty)])};
      }
      if(this.#key==='cartons'){
        const r=e.cartons(v,rows);
        return {label:'Estimated shipment volume',value:vol(r.cbm),note:`${r.full} full assortment cartons + ${r.partial} loose cartons for ${r.loose} residual pieces. Loose mixing requires approval.`,
          headings:['Size','Full-carton allocation','Loose pieces'],rows:r.leftovers.map(p=>[p.name,n(p.pieces-p.left),n(p.left)])};
      }
      if(this.#key==='woven'){
        const r=e.woven(v);
        return {label:r.reverse?'Minimum whole PPI':'Projected fabric weight',value:r.reverse?n(r.ppi)+' PPI':n(r.gsm)+' GSM',
          note:r.reverse?`Exact target: ${this.#n(r.exact,3)} PPI. Rounded construction: ${n(r.gsm)} GSM.`:`Warp share: ${n(100*r.warp/r.gsm)}%.`,
          split:r.warp/r.gsm,headings:['Contribution','GSM'],rows:[['Warp',n(r.warp)],['Weft',n(r.weft)]]};
      }
      if(this.#key==='dye'){
        const r=e.dye(v,rows);
        return {label:'Make-up liquid',value:n(r.diluent)+' L',note:`${n(r.bath)} L working bath minus ${n(r.stock)} L combined stock.`,
          split:r.stock/r.bath,headings:['Addition','Dose mass','Stock liquid'],rows:r.parts.map(p=>[p.name,n(p.grams)+' g',n(p.litres)+' L'])};
      }
      const r=e.thread(v,rows);
      return {label:'Whole cones to book',value:n(r.cones)+' cones',note:`${n(r.metres)} m total with allowance; ${n(r.cone)} usable metres per cone.`,
        headings:['Colour/spec','Thread length','Whole cones'],rows:r.parts.map(p=>[p.name,n(p.metres)+' m',n(p.cones)])};
    }

    /** Reject bad fields before computation; render only validated values via textContent. */
    #calculate(){
      this.#clear();
      const error=this.#host.querySelector('.decision-error');
      const invalid=[...this.#form.querySelectorAll('input:not(:disabled)')].find(el=>!el.validity.valid);
      if(invalid){invalid.setAttribute('aria-invalid','true');error.textContent='Check the highlighted entry.';error.hidden=false;invalid.focus();return;}
      try{
        const v=this.#values(this.#form,true);v.solve=this.#mode;
        const rows=[...this.#form.querySelectorAll('fieldset')].map(group=>this.#values(group));
        const result=this.#model(v,rows);
        const aside=this.#host.querySelector('.decision-result');
        aside.replaceChildren(this.#el('span',result.label),this.#el('strong',result.value),this.#el('p',result.note));
        if(Number.isFinite(result.split)){
          const meter=this.#el('progress','', 'decision-meter');
          meter.max=1;meter.value=result.split;
          meter.setAttribute('aria-label',this.#key==='woven'?'Warp share of GSM':'Stock share of bath');
          aside.append(meter);
        }
        const table=this.#el('table','');
        const tr=table.createTHead().insertRow();
        for(const heading of result.headings){const th=this.#el('th',heading);th.scope='col';tr.append(th);}
        const body=table.createTBody();
        for(const values of result.rows){const row=body.insertRow();for(const v of values)row.append(this.#el('td',v));}
        aside.append(table);
        if(this.#key==='cartons'&&(this.#mode==='assort'||(this.#mode==='volume'&&rows.length===1))){
          const input=this.#mode==='assort'?v:rows[0];
          const toCm=value=>100*global.VesaCartonMath.metres(Number(value),input.unit);
          const detail={l:toCm(input.length),w:toCm(input.width),h:toCm(input.height),
            pcs:this.#mode==='assort'?rows.reduce((sum,row)=>sum+Number(row.ratio),0):undefined};
          const use=this.#el('button','Use this carton in Container Load','decision-handoff');
          use.type='button';
          use.addEventListener('click',()=>this.#openPlanner(detail));
          aside.append(use);
        }
        if(global.navigator.clipboard?.writeText){
          const copy=this.#el('button','Copy calculation','decision-handoff');
          copy.type='button';
          copy.addEventListener('click',async()=>{
            const body=[result.label+': '+result.value,result.note,result.headings.join(' | '),
              ...result.rows.map(row=>row.join(' | '))].join('\n');
            try{await global.navigator.clipboard.writeText(body);copy.textContent='Copied';}
            catch{copy.textContent='Copy unavailable; select the result text';}
          });
          aside.append(copy);
        }
        // On a compact screen reveal completed output without transferring focus.
        if(global.matchMedia('(max-width: 680px)').matches&&aside.getBoundingClientRect().top>global.innerHeight*.78){
          aside.scrollIntoView({block:'nearest',behavior:global.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
        }
      }catch(e){error.textContent=e instanceof Error?e.message:'Check inputs and try again.';error.hidden=false;}
    }
  }

  const host=document.getElementById('quickDesk');
  if(host&&global.VesaDecisionEngines)new DecisionDesk(host,global.VesaDecisionEngines).mount();
})(globalThis);
