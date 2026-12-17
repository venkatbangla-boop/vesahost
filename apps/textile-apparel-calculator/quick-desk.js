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
      rowName:'Material',rows:[F('label','Material','','text'),O('basis','Consumption input',[['weight','Measured g/pc'],['area','Cut area + GSM']]),F('grams','Net grams / piece','g'),F('area','Total cut area / pc','cm²'),F('gsm','Fabric weight','GSM'),F('loss','Loss / extra','%'),F('stock','Usable stock','kg')],
      example:{quantity:10000,lossBasis:'loss'},samples:[{label:'Body',grams:144,loss:8,stock:1600},{label:'Rib',grams:20,loss:5,stock:200}],
      flow:['Net consumption','Loss-adjusted booking','Stock constraint']
    },
    sewing:{
      label:'Sewing capacity',icon:'⇄',tag:'SEWING',color:'#ffd38e',why:'How many operators or pieces per shift?',
      desc:'Combine shift time, breaks, garment SMV and achievable line efficiency. Solve either direction.',
      note:'Planning estimate for one style and equal net time per operator. It does not guarantee bottleneck feasibility.',
      modes:[['output','Pieces per shift'],['staff','Operators for target']],
      fields:[F('shift','Shift time','min','whole'),F('breaks','Break or downtime','min','whole'),F('smv','Garment SMV','min/pc'),F('efficiency','Line efficiency','%')],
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
      fields:[F('pieces','Order quantity','pcs','whole'),F('waste','Extra for waste','%'),F('cone','Nominal cone length','m'),F('usable','Usable share of cone','%')],
      rowName:'Seam',rows:[F('label','Colour / thread spec','','text'),F('seam','Length per seam','cm'),F('repeats','Repeats / garment','','whole'),F('multiplier','Thread factor','×')],
      example:{pieces:10000,waste:8,cone:5000,usable:95},samples:[{label:'Navy',seam:55,repeats:2,multiplier:5},{label:'Navy',seam:45,repeats:1,multiplier:7},{label:'White',seam:25,repeats:2,multiplier:5}],
      flow:['Seam consumption','Reserve by colour','Whole-cone order']
    }
  });
  const icons={fabric:'M5 9c5-4 9 4 14 0m-14 5c5-4 9 4 14 0m-14 5c5-4 9 4 14 0',sewing:'M4 8h15m-3-3 3 3-3 3M20 16H5m3-3-3 3 3 3',cartons:'m4 8 8-4 8 4v9l-8 4-8-4zm0 0 8 4 8-4m-8 4v9',woven:'M5 4v16m5-16v16m5-16v16m5-16v16M4 5h17M4 10h17M4 15h17M4 20h17',dye:'M12 3c2 5 6 8 6 12a6 6 0 0 1-12 0c0-4 4-7 6-12zM9 16a3 3 0 0 0 3 3',thread:'M4 14c2-9 5-9 8 0s6 9 8 0'};

  // These entries affect a later result only. Core numeric inputs stay required.
  const GOALS=global.VesaWorkflowGoalModes?.goals||{};
  const MORE_GOALS=global.VesaWorkflowGoalModes?.moreGoals||{};
  const PRIMARY=Object.freeze({fabric:'Book fabric from order',dye:'Dose and stock by recipe',thread:'Thread or cones from order'});
  const OPTIONAL=Object.freeze({
    fabric:['loss','stock'],sewing:['breaks','efficiency'],woven:['warpCrimp','weftCrimp'],
    dye:['liquor','stock'],thread:['waste','cone','usable']
  });

  // A disclosure only changes visibility: all names, defaults and model inputs stay intact.
  const NEXT_INPUTS=Object.freeze({
    fabric:{row:{label:'Add loss, allowance or stock',keys:['loss','stock']}},
    sewing:{top:{label:'Add breaks or line efficiency',keys:['breaks','efficiency']}},
    cartons:{top:{label:'Add outer dimensions for CBM',keys:['length','width','height','unit'],mode:'assort'}},
    woven:{top:{label:'Add warp and weft crimp',keys:['warpCrimp','weftCrimp']}},
    dye:{row:{label:'Add stock strength for stock volume',keys:['stock','goalStockStrength']}},
    thread:{top:{label:'Add waste or cone details',keys:['waste','cone','usable']}}
  });

  // These keys measure the same thing in both directions; mode-specific inputs never merge.
  const SHARED=Object.freeze({
    sewing:['shift','breaks','smv','efficiency'],
    woven:['epi','warp','warpUnit','warpCrimp','weft','weftUnit','weftCrimp']
  });
  const DECISIONS=Object.freeze({
    sewing:{output:'How many pieces can this line make per shift?',staff:'How many operators does the target need?'},
    woven:{gsm:'What GSM will this construction produce?',ppi:'What is the minimum PPI to reach the target GSM?'}
  });

  class DecisionDesk {
    #host;
    #key='cartons';
    #mode;
    #rows=0;
    #form;
    #schema=[];
    #engine;
    #dialog;
    #liveTimer;
    #drafts=new Map();
    #lastModes=new Map();
    #preview=false;
    constructor(host,engine){this.#host=host;this.#engine=engine;}

    /** Mount only after independently loaded math and build the static shell once. */
    mount(){
      this.#host.innerHTML=`<h2 class="decision-sr" id="quickDeskTitle">Workflow calculator windows</h2>
        <dialog id="quickWorkflowDialog" class="decision-dialog calc-dialog" aria-labelledby="quickDialogTitle">
          <div class="calc-dialog-toolbar decision-toolbar">
            <div class="decision-toolbar-row"><strong id="quickDialogTitle" tabindex="-1" autofocus>Calculator</strong><button type="button" data-decision="example">Try example</button><button type="button" data-decision="close">Close</button></div>
            <div class="decision-toolbar-output"><div class="decision-summary" role="status" aria-live="polite" aria-atomic="true"></div><button type="button" data-decision="result" disabled aria-controls="quickWorkflowResult">Result ↓</button></div>
          </div><div class="decision-room"></div>
        </dialog>`;
      this.#dialog=this.#host.querySelector('.decision-dialog');
      this.#host.addEventListener('vesa-open-workflow', event=>{
        const tool=event.detail;
        if(!Object.hasOwn(TOOLS,tool))return;
        if(tool!==this.#key){
          this.#remember();
          this.#key=tool;this.#mode=this.#lastModes.get(tool);this.#preview=false;
          this.#render();this.#restore(this.#drafts.get(this.#draftKey()));
        }
        if(!this.#dialog.open)this.#dialog.showModal();
        this.#queueCalculation();
        this.#dialog.scrollTop=0;
      });
      this.#host.addEventListener('click', e=>this.#click(e));
      this.#dialog.addEventListener('close',()=>{
        clearTimeout(this.#liveTimer);
        if(this.#preview){this.#endPreview();}
        else this.#remember();
      });
      this.#host.addEventListener('input',()=>this.#queueCalculation());
      this.#host.addEventListener('change',event=>{
        // Numeric input queues on input, not its blur-time change before a button click.
        if(!event.target.matches('select'))return;
        this.#wovenUnit(event.target);
        this.#cartonUnit(event.target);
        if(event.target.name==='basis'&&this.#key==='fabric') this.#materialFields(event.target.closest('fieldset'));
        this.#queueCalculation();
      });
      this.#host.addEventListener('submit',e=>{e.preventDefault();this.#calculate();});
      this.#host.hidden=false;
      this.#render();
    }

    /** Only authored schema descriptors are used to render HTML; operator text is output via textContent. */
    #field(f){
      const {key,label,unit,type,options}=f;
      const optional=f.optional||OPTIONAL[this.#key]?.includes(key)||(this.#key==='cartons'&&
        (this.#mode==='assort'&&['length','width','height'].includes(key)||key==='qty'||key==='budget'));
      let control;
      if(type==='select'){
        const explicit=f.explicit||this.#key==='woven'&&['warpUnit','weftUnit'].includes(key);
        control=`<select name="${key}"${explicit?' required data-count-basis':''}>${explicit?'<option value="" disabled selected>Choose tex or Ne</option>':''}${options.map(o=>`<option value="${o[0]}">${o[1]}</option>`).join('')}</select>`;
      }
      else if(type==='text') control=`<input name="${key}" type="text" maxlength="55" spellcheck="false">`;
      else control=`<input name="${key}" type="number" min="0" step="${type==='whole'?'1':'any'}" inputmode="${type==='whole'?'numeric':'decimal'}" ${optional?'':'required'}>`;
      return `<label><span>${label}${optional?' (optional)':''}</span><span class="decision-field${unit?' has-unit':''}">${control}${unit?`<span aria-hidden="true">${unit}</span>`:''}</span></label>`;
    }

    /** Resolve an authored alternate without changing the current mode or draft. */
    #goal(mode=this.#mode){return mode==='goal'?GOALS[this.#key]:MORE_GOALS[this.#key]?.find(entry=>entry.key===mode);}

    #render(){
      clearTimeout(this.#liveTimer);
      const tool=TOOLS[this.#key];
      this.#mode=this.#mode||tool.modes?.[0]?.[0]||'forward';
      const goal=this.#goal(), choices=[GOALS[this.#key],...(MORE_GOALS[this.#key]||[])].filter(Boolean);
      const targets=[...(tool.modes||[['forward',PRIMARY[this.#key]||tool.label]]),...choices.map(entry=>[entry.key,entry.label])];
      const volume=this.#key==='cartons'&&this.#mode==='volume';
      this.#schema=goal?(goal.rowFields||[]):this.#key==='cartons'&&this.#mode==='limit'?[]:volume?tool.alternateRows:(tool.rows||[]);
      this.#host.style.setProperty('--desk-color',tool.color);
      this.#dialog.querySelector('#quickDialogTitle').textContent=tool.label;
      const carton=this.#key==='cartons';
      const title=goal?(goal.hint?goal.label:'Enter what you know'):volume?'How much volume will the shipment use?':carton&&this.#mode==='limit'?'How many cartons fit by volume?':carton?'How many full assortment cartons can ship?':DECISIONS[this.#key]?.[this.#mode]||tool.why;
      const description=goal?'Only these inputs are used for this answer.':volume?'Use outside carton dimensions.':carton&&this.#mode==='limit'?'Volume only; physical fit is not checked.':tool.desc;
      this.#dialog.querySelector('[data-decision="example"]').textContent=this.#preview?'Back to my inputs':'Try example';
      const top=this.#fieldSections(goal?.fields||[...(volume?[]:tool.fields),...(tool.extra?.[this.#mode]||[])],'top');
      this.#host.querySelector('.decision-room').innerHTML=`<form class="decision-form" autocomplete="off" novalidate>
        ${this.#preview?'<p class="decision-preview">Example only. Your inputs have not changed.</p>':''}
        ${targets.length>1?`<p class="decision-goal-hint"><strong>What do you want to find?</strong></p><div class="decision-modes" role="group" aria-label="What do you want to find?">${targets.map(([m,label])=>`<button type="button" data-decision-mode="${m}" aria-pressed="${m===this.#mode}">${label}</button>`).join('')}</div>`:''}
        <div class="decision-title${volume?' decision-title--carton':''}"><div><h3>${title}</h3>${volume?`<span>${description}</span>`:''}</div>${volume?this.#cartonDiagram():''}</div>
        ${goal?.hint?`<p class="decision-goal-hint">${goal.hint}</p>`:''}
        ${top.core}
        ${this.#schema.length?`<div class="decision-rowset"></div><button type="button" class="decision-secondary" data-decision="add">+ Add ${volume?'carton size':(goal?.rowName||tool.rowName).toLowerCase()}</button>`:''}
        ${top.next}
        <div class="decision-actions"><button type="submit">Calculate</button><button type="button" data-decision="clear">Clear</button></div>
        <p class="decision-error" role="alert" hidden></p><details class="decision-method"><summary>Calculation basis</summary><p>${description}</p><p>${goal?'Output assumptions are shown with the answer.':tool.note}</p>${goal||carton?'':`<ol class="decision-flow">${tool.flow.map((step,i)=>`<li><b>${i+1}</b> ${step}</li>`).join('')}</ol>`}</details>
        </form><aside id="quickWorkflowResult" class="decision-result" aria-label="Calculation details" tabindex="-1"></aside>`;
      this.#form=this.#host.querySelector('form');
      this.#rows=0;
      if(this.#schema.length)this.#add();
      this.#primeUnits();
      this.#clear();
    }

    /** Place minimum controls first. Closed details remain in the form, so
     * validation, drafting and model collection see each field exactly once. */
    #fieldSections(fields,scope){
      const group=NEXT_INPUTS[this.#key]?.[scope];
      const disclosed=group&&(!group.mode||group.mode===this.#mode)?group:null;
      const core=fields.filter(f=>!disclosed?.keys.includes(f.key));
      const more=fields.filter(f=>disclosed?.keys.includes(f.key));
      return {
        core:core.length?`<div class="decision-fields">${core.map(f=>this.#field(f)).join('')}</div>`:'',
        next:more.length?`<details class="decision-method decision-optional"><summary>${disclosed.label}</summary><div class="decision-fields">${more.map(f=>this.#field(f)).join('')}</div></details>`:''
      };
    }

    /** Never interpret an existing yarn count using a different count system.
     * Loading an authored example/draft establishes the unit without clearing it. */
    #wovenUnit(select,restoring=false){
      if(!select.matches('[data-count-basis]'))return;
      const key={warpUnit:'warp',weftUnit:'weft',goalCountUnit:'goalTex'}[select.name];
      const input=this.#form.elements.namedItem(key);
      if(!input)return;
      if(!restoring&&select.dataset.priorUnit&&select.dataset.priorUnit!==select.value)input.value='';
      select.dataset.priorUnit=select.value;
      const label=input.labels[0]?.firstElementChild;
      if(!label)return;
      // Reuse the original label rather than appending the unit repeatedly.
      label.dataset.countLabel??=label.textContent;
      label.textContent=label.dataset.countLabel+(select.value?' ('+(select.value==='ne'?'Ne':'tex')+')':'');
    }

    /** A real unit switch invalidates dimensions only in the affected carton.
     * Quantity and other measured rows remain on their original basis. */
    #cartonUnit(select,restoring=false){
      if(this.#key!=='cartons'||!select?.matches('select[name="unit"]'))return;
      if(!restoring&&select.dataset.priorUnit&&select.dataset.priorUnit!==select.value){
        const scope=select.closest('fieldset')||this.#form;
        for(const key of ['length','width','height'])scope.querySelector('[name="'+key+'"]').value='';
      }
      select.dataset.priorUnit=select.value;
    }

    /** Record restored selectors' units without altering example or draft inputs. */
    #primeUnits(){
      for(const unit of this.#form.querySelectorAll('[data-count-basis]'))this.#wovenUnit(unit,true);
      if(this.#key==='cartons')for(const unit of this.#form.querySelectorAll('select[name="unit"]'))this.#cartonUnit(unit,true);
    }

    /** Open details containing actual numeric values on draft restore/example.
     * Default unit selectors alone are not evidence of an entered dimension. */
    #revealFilledOptions(){
      this.#primeUnits();
      for(const details of this.#form.querySelectorAll('.decision-optional')){
        if([...details.querySelectorAll('input')].some(input=>input.value!==''))details.open=true;
      }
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
      const fields=this.#fieldSections(this.#schema,'row');
      group.innerHTML=`<legend>${this.#mode==='volume'?'Carton size':this.#goal()?.rowName||TOOLS[this.#key].rowName} ${index}</legend>${fields.core}${fields.next}
        ${index===1?'':'<button type="button" class="decision-secondary" data-decision="remove">Remove row</button>'}`;
      wrapper.append(group);
      this.#cartonUnit(group.querySelector('select[name="unit"]'),true);
      this.#materialFields(group);
      this.#syncRows();
      return group;
    }

    /** Only the chosen material-consumption basis participates in native validation. */
    #materialFields(group){
      if(!group||this.#key!=='fabric')return;
      const basis=group.querySelector('[name="basis"]');
      if(!basis)return;
      const area=basis.value==='area';
      for(const key of ['grams','area','gsm']){
        const input=group.querySelector('[name="'+key+'"]');
        const active=key==='grams'?!area:area;
        input.disabled=!active;
        input.closest('label').hidden=!active;
      }
    }

    /** Same document only. Never send carton dimensions in a query string or persist them. */
    #openPlanner(detail){
      const carton={...detail,illustrative:this.#preview};
      if(this.#dialog.open)this.#dialog.close();
      document.getElementById('containerPlanner')?.dispatchEvent(new CustomEvent('vesa-open-load-planner',{detail:carton}));
    }

    #syncRows(){
      const add=this.#host.querySelector('[data-decision="add"]');
      if(add)add.disabled=this.#host.querySelector('.decision-rowset').children.length>=16;
    }

    #click(event){
      const b=event.target.closest('button');
      if(!b||b.type==='submit'||b.getAttribute('aria-disabled')==='true')return;
      const mode=b.dataset.decisionMode;
      if(mode&&mode!==this.#mode){
        this.#remember();
        const fromMode=this.#mode, from=this.#drafts.get(this.#draftKey());
        this.#mode=mode;this.#preview=false;
        const existing=this.#drafts.get(this.#draftKey());
        const transfer=this.#switchDraft(existing,fromMode,from);
        this.#lastModes.set(this.#key,mode);
        this.#render();this.#restore(transfer);
        this.#queueCalculation();
        this.#form.querySelector('[data-decision-mode="'+mode+'"]')?.focus();
        return;
      }
      switch(b.dataset.decision){
        case 'close':this.#dialog.close();break;
        case 'result':{
          const result=this.#host.querySelector('.decision-result');
          result.focus({preventScroll:true});
          result.scrollIntoView({block:'start',behavior:'instant'});
          break;
        }
        case 'add':this.#add()?.querySelector('input')?.focus();this.#queueCalculation();break;
        case 'remove':b.closest('fieldset').remove();this.#syncRows();this.#queueCalculation();this.#host.querySelector('[data-decision="add"]').focus();break;
        case 'example':
          if(this.#preview){this.#endPreview();b.focus({preventScroll:true});}
          else this.#example();
          break;
        case 'clear':
          if(this.#preview){this.#endPreview();}
          else {this.#render();this.#remember();}
          this.#form.querySelector('input,select')?.focus();break;
      }
    }

    #values(container,top=false){
      return Object.fromEntries([...container.querySelectorAll('[name]')].filter(el=>!top||!el.closest('fieldset')).map(el=>[el.name,el.value]));
    }
    #fill(container,values,top=false){
      for(const el of container.querySelectorAll('[name]')) if((!top||!el.closest('fieldset'))&&Object.hasOwn(values,el.name)) el.value=values[el.name];
    }
    #draftKey(){return this.#key+':'+(this.#mode||'');}

    /** Capture only real job data. Strings preserve zero, blanks and precision; rows retain their order. */
    #remember(){
      if(this.#preview)return;
      this.#lastModes.set(this.#key,this.#mode);
      this.#drafts.set(this.#draftKey(),{
        top:this.#values(this.#form,true),
        rows:[...this.#form.querySelectorAll('fieldset')].map(group=>this.#values(group))
      });
    }

    /** Restore a mode's own rows first. Hidden fabric alternatives stay available when reselected. */
    #restore(draft){
      if(!draft)return;
      this.#fill(this.#form,draft.top,true);
      for(const [i,values] of draft.rows.entries()){
        const group=i===0?this.#form.querySelector('fieldset'):this.#add();
        if(group){this.#fill(group,values);this.#materialFields(group);}
      }
      this.#revealFilledOptions();
    }

    /** Copy only physically interchangeable inputs. Never pick dimensions from multiple carton rows,
     * overwrite an established carton draft or treat carton count as CBM allowance. */
    #switchDraft(existing,fromMode,from){
      if(!from||this.#goal(fromMode)||this.#goal())return existing;
      if(this.#key!=='cartons'){
        const top={...existing?.top};
        for(const key of SHARED[this.#key]||[]) if(Object.hasOwn(from.top,key))top[key]=from.top[key];
        return {top,rows:existing?.rows||[]};
      }
      // A proposed or volume-limit carton is not a measured shipment row.
      if(existing||this.#mode==='volume'||fromMode==='volume'&&from.rows.length!==1)return existing;
      const source=fromMode==='volume'?from.rows[0]:from.top;
      const dimensions=Object.fromEntries(dims.filter(f=>Object.hasOwn(source,f.key)).map(f=>[f.key,source[f.key]]));
      return {top:dimensions,rows:[]};
    }

    /** Exit the fixture without letting it replace or leak into any real mode. */
    #endPreview(){
      this.#preview=false;
      this.#render();this.#restore(this.#drafts.get(this.#draftKey()));
      if(this.#dialog.open)this.#queueCalculation();
    }

    #example(){
      this.#remember();this.#preview=true;
      this.#render();
      const t=TOOLS[this.#key];
      const alt=this.#key==='cartons'&&this.#mode==='volume';
      const goal=this.#goal();
      if(!alt)this.#fill(this.#form,goal?.example||t.example,true);
      const samples=goal?(goal.rowSamples||[]):alt?t.alternateSamples:(t.samples||[]);
      for(const [i,sample] of (this.#schema.length?samples:[]).entries()){
        const group=i===0?this.#form.querySelector('fieldset'):this.#add();
        this.#fill(group,sample);this.#materialFields(group);
      }
      this.#revealFilledOptions();
      this.#calculate();
      this.#dialog.querySelector('[data-decision="example"]').focus({preventScroll:true});
    }

    #el(tag,value,style){
      const el=document.createElement(tag);el.textContent=value;
      if(style)el.className=style;
      return el;
    }
    /** Keep the sticky one-line decision and jump in sync with the full output.
     * Pending/invalid states must never retain a number from a previous input. */
    #showSummary(result){
      const summary=this.#dialog.querySelector('.decision-summary');
      const jump=this.#dialog.querySelector('[data-decision="result"]');
      const label=result?.shortLabel??result?.label??'Result';
      const value=result?.shortValue??result?.value??'Enter inputs';
      if(summary.dataset.label!==label||summary.dataset.value!==value){
        summary.replaceChildren(this.#el('span',label),this.#el('strong',value));
        summary.dataset.label=label;summary.dataset.value=value;
      }
      // aria-disabled keeps keyboard focus on the jump if an edit invalidates its target.
      jump.setAttribute('aria-disabled',String(!result));
      jump.disabled=false;
    }

    #clear(){
      const error=this.#host.querySelector('.decision-error');
      const result=this.#host.querySelector('.decision-result');
      if(!error||!result)return;
      error.hidden=true;error.textContent='';
      for(const el of this.#form.querySelectorAll('[aria-invalid]'))el.removeAttribute('aria-invalid');
      this.#showSummary(null);
      result.replaceChildren(this.#el('span','DECISION OUTPUT'),this.#el('p','Enter your job data or tap Try example.'));
    }
    #n(v,precision=2){return new Intl.NumberFormat('en',{maximumFractionDigits:precision}).format(v);}
    #kg(v){return this.#n(v)+' kg';}
    #cbm(v){return v>0&&v<.000001?v.toExponential(3)+' m³':this.#n(v,6)+' m³';}

    /** Transform validated model values into display units, decision metrics and drill-down rows. */
    #model(v,rows){
      const goal=this.#goal();
      if(goal)return goal.solve(v,rows);
      const e=this.#engine,n=x=>this.#n(x),vol=x=>this.#cbm(x);
      if(this.#key==='fabric'){
        const r=e.fabric(v,rows);
        return {label:r.total===null?'Net fabric before loss':r.capacity===null?'Total gross booking':'Maximum order from stock',
          value:r.total===null?this.#kg(r.netTotal):r.capacity===null?this.#kg(r.total):n(r.capacity)+' pcs',
          note:r.total===null?'Add loss or allowance for each material to get gross booking. Stock capacity also needs all stock values.':
            r.limit.length?'Limited by '+r.limit.join(', ')+'. Total booking: '+this.#kg(r.total)+'.':'Enter stock for every material to calculate the limiting quantity.',
          headings:['Material / net use','Gross booking','Stock ceiling'],rows:r.parts.map(p=>[p.name+' · '+n(p.netGrams)+' g/pc',p.kg===null?'Needs loss %':this.#kg(p.kg),p.ceiling===null?'Not calculated':n(p.ceiling)+' pcs'])};
      }
      if(this.#key==='sewing'){
        const r=e.sewing(v),reference=r.breaksUnknown||r.efficiencyUnknown;
        const assumptions=[r.breaksUnknown?'uses entered shift without deducting breaks':'',r.efficiencyUnknown?'assumes 100% efficiency':''].filter(Boolean).join('; ');
        return {label:reference?(r.reverse?'Reference staffing':'Reference output'):r.reverse?'Minimum staffing':'Output per shift',value:r.reverse?n(r.operators)+' operators':n(r.output)+' pcs',
          note:reference?'Reference only: '+assumptions+'. Not a line commitment.':r.reverse?'Planned output at that staffing: '+n(r.output)+' pcs.':'Rounded down to whole garments.',
          headings:['Planning step','Result'],rows:[['Minutes used',n(r.net)+' min'],['Effective standard minutes',n(r.earned)+' min'],['Operators',n(r.operators)]]};
      }
      if(this.#key==='cartons'&&this.#mode==='limit'){
        const r=e.cartonLimit(v);
        return {label:r.count===null?'CBM of one carton':'Max cartons by volume',value:r.count===null?vol(r.each):n(r.count)+' cartons',
          note:r.count===null?'Enter available CBM to calculate how many cartons fit by volume.':'Volume only. Does not check orientation, clearance, weight or physical fit.',
          headings:['Packing metric','Result'],rows:[['One carton',vol(r.each)],['Available volume',r.budget===null?'Not entered':vol(r.budget)],['Planned volume',r.count===null?'Not calculated':vol(r.count*r.each)]]};
      }
      if(this.#key==='cartons'&&this.#mode==='volume'){
        const r=e.volume(rows), knownSize=r.parts.find(p=>p.each!==null);
        if(!knownSize)throw new RangeError('Enter complete outside dimensions for at least one measured carton row.');
        const label=r.cbm!==null?'Shipment volume':r.subtotal!==null?'Measured CBM subtotal':r.parts.length===1?'CBM of one carton':'First measured carton size';
        const value=vol(r.cbm??r.subtotal??knownSize.each);
        const excluded=r.parts.length-r.completeRows;
        const note=r.cbm!==null?n(r.cartons)+' cartons. Volume only.':(r.subtotal===null?'Enter carton quantities for shipment volume.':
          n(r.counted)+(r.counted===1?' carton in ':' cartons in ')+n(r.completeRows)+' complete '+(r.completeRows===1?'row':'rows')+'; this is not the shipment total.')+
          (r.parts.length>1?' '+n(excluded)+' incomplete '+(excluded===1?'row is':'rows are')+' excluded.':'');
        return {label,value,note,
          headings:['Carton type','Size CBM','Row total'],rows:r.parts.map(p=>[p.name,p.each===null?'Needs outside dimensions':vol(p.each),
            p.each===null?'Not included':p.qty===null?'Needs carton quantity':vol(p.each*p.qty)])};
      }
      if(this.#key==='cartons'){
        const r=e.cartons(v,rows);
        return {label:r.fullCbm===null?'Full assortment cartons':'Full assortment cartons only',value:r.fullCbm===null?n(r.full)+' full cartons':vol(r.fullCbm),
          note:n(r.full)+' full assortment cartons. '+(r.loose>0?n(r.loose)+' unapproved residual pieces excluded from this CBM. Confirm their assortment and actual packing separately.':'No residual pieces.')+
          (r.fullCbm===null?' Enter carton dimensions to calculate CBM.':''),
          headings:['Size','Full-carton allocation','Residual pieces (excluded)'],rows:r.leftovers.map(p=>[p.name,n(p.pieces-p.left),n(p.left)])};
      }
      if(this.#key==='woven'){
        const r=e.woven(v);
        return {label:r.missingCrimp.length?(r.reverse?'Reference PPI':'Reference fabric weight'):r.reverse?'Minimum whole PPI':'Projected fabric weight',value:r.reverse?n(r.ppi)+' PPI':n(r.gsm)+' GSM',
          note:r.missingCrimp.length?'Reference only: '+r.missingCrimp.join(' and ')+' crimp omitted (0% used). Confirm actual crimp before booking.':
            r.reverse?'Exact target: '+this.#n(r.exact,3)+' PPI. Rounded construction: '+n(r.gsm)+' GSM.':'Warp share: '+n(100*r.warp/r.gsm)+'%.',
          split:r.warp/r.gsm,headings:['Contribution','GSM'],rows:[['Warp',n(r.warp)],['Weft',n(r.weft)]]};
      }
      if(this.#key==='dye'){
        const r=e.dye(v,rows);
        const firstDose=r.bath===null?r.parts.find(p=>p.grams!==null):null;
        return {shortLabel:firstDose?'First available dose':undefined,shortValue:firstDose?n(firstDose.grams)+' g':undefined,label:r.diluent===null?(r.bath===null?'Dye dose by addition':'Working bath volume'):'Make-up liquid',
          value:r.diluent===null?(r.bath===null?'See dose masses below':n(r.bath)+' L'):n(r.diluent)+' L',
          note:r.diluent===null?'Make-up liquid needs the bath volume and all stock strengths. Doses in g/L need the liquor ratio.':n(r.bath)+' L working bath minus '+n(r.stock)+' L combined stock.',
          split:r.diluent===null?null:r.stock/r.bath,headings:['Addition','Dose mass','Stock liquid'],rows:r.parts.map(p=>[p.name,p.grams===null?'Needs liquor ratio':n(p.grams)+' g',p.litres===null?'Not calculated':n(p.litres)+' L'])};
      }
      const r=e.thread(v,rows);
      return {label:r.cones===null?(r.wasteUnknown?'Thread before waste allowance':'Thread length with allowance'):'Whole cones to book',
        value:r.cones===null?n(r.metres)+' m':n(r.cones)+' cones',
        note:r.cones===null?'To count cones, enter cone length, usable share and waste allowance (0 if none).':
          n(r.metres)+' m total with allowance; '+n(r.cone)+' usable metres per cone.',
        headings:['Colour/spec','Thread length','Whole cones'],rows:r.parts.map(p=>[p.name,n(p.metres)+' m',p.cones===null?'Not calculated':n(p.cones)])};
    }

    /** Remove the stale result and its cartoning/copy actions immediately.
     * Run only against the active desk; render/close cancel queued work. */
    #queueCalculation(){
      clearTimeout(this.#liveTimer);
      if(this.#host.querySelector('.decision-result strong,.decision-error:not([hidden])'))this.#clear();
      this.#liveTimer=setTimeout(()=>{if(this.#dialog.open)this.#calculate({live:true});},120);
    }

    /** Recompute against the existing engines. Only an explicit jump moves to output;
     * automatic results and example previews must not displace a user editing a field. */
    #calculate({live=false}={}){
      clearTimeout(this.#liveTimer);
      this.#clear();
      const error=this.#host.querySelector('.decision-error');
      const volume=this.#key==='cartons'&&this.#mode==='volume';
      const invalid=[...this.#form.querySelectorAll('input:not(:disabled),select:not(:disabled)')].find(el=>
        !el.validity.valid&&!(volume&&el.validity.valueMissing&&!el.validity.badInput));
      if(live&&volume&&![...this.#form.querySelectorAll('fieldset')].some(group=>
        ['length','width','height'].every(key=>Number(group.querySelector('[name="'+key+'"]').value)>0)))return;
      if(invalid){if(live)return;const details=invalid.closest('details');if(details)details.open=true;invalid.setAttribute('aria-invalid','true');error.textContent='Check the highlighted entry.';error.hidden=false;invalid.focus();return;}
      try{
        const v=this.#values(this.#form,true);v.solve=this.#mode;
        const rows=[...this.#form.querySelectorAll('fieldset')].map(group=>this.#values(group));
        const result=this.#model(v,rows);
        const aside=this.#host.querySelector('.decision-result');
        this.#showSummary(result);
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
        if(volume&&rows.length===1){
          const input=rows[0], toCm=value=>100*global.VesaCartonMath.metres(Number(value),input.unit);
          // This is a reference for one dimensioned carton type, never a verified packing count.
          const detail={l:toCm(input.length),w:toCm(input.width),h:toCm(input.height),source:'carton-cbm-reference'};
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
      }catch(e){error.textContent=e instanceof Error?e.message:'Check inputs and try again.';error.hidden=false;}
    }
  }

  const host=document.getElementById('quickDesk');
  if(host&&global.VesaDecisionEngines)new DecisionDesk(host,global.VesaDecisionEngines).mount();
})(globalThis);
