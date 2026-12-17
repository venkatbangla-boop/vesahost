
/**
 * Garment carton planning. LoadMath checks carton and container inputs;
 * Planner renders transient results. No storage or booking side effects.
 */
(function(root){
'use strict';
const EQUIPMENT=Object.freeze({
  '20':{name:'20′ Standard',l:590,w:235.2,h:239.5,dw:234,dh:229.2,p:28130},
  '40':{name:'40′ Standard',l:1203.2,w:235.2,h:239.5,dw:234,dh:229.2,p:28750},
  hc:{name:'40′ High Cube',l:1203.2,w:235,h:270,dw:234,dh:259.7,p:28600}
});
// Illustrative training inputs only, never assumed for a real order.
const GARMENTS={
  jacket:['Jacket','Trial-pack the bulkiest size. Padded and non-padded jackets need separate trials.',64,44,36,10,12,6],
  tee:['T-shirt','Measure the actual fold and polybag bundle. Keep single tees and multipacks separate.',60,40,32,60,15,7],
  polo:['Polo','Include collar supports and inserts in your trial pack; do not flatten collars to fit.',60,40,32,40,14,7],
  dress:['Dress','Measure the bulkiest approved fold with any tissue or pads. Not for hanging garments.',64,44,36,24,12,6],
  kids:['Kids','Use the actual size assortment. For sets, count a set as one unit in both carton and order.',56,38,32,48,13,7]
};
// Packing profiles are factory measurement prompts, not capacity assumptions.
const STYLES={
  "Men’s":[['Crew-neck tee','tee'],['Piqué polo','polo'],['Woven shirt','tee'],['Hoodie','jacket'],['Padded jacket','jacket'],['Jeans / chino','tee']],
  "Women’s":[['Basic tee','tee'],['Polo','polo'],['Woven blouse','tee'],['Knit dress','dress'],['Woven / occasion dress','dress'],['Cardigan / jacket','jacket'],['Leggings / jeans','tee']],
  "Kids’":[['Boys’ tee','kids'],['Girls’ tee','kids'],['School polo','kids'],['Dress / romper','kids'],['Hoodie / jacket','kids'],['Pyjama set','kids'],['Two-piece outfit','kids']]
};
const PACKS={
  flat:['Individual flat pack','Trial-pack the individually folded or bagged garment. Count all pieces in the sealed carton.'],
  blister:['Blister pack','Use the sealed carton, including rigid inserts and air gaps. Count garments, not blisters. Example: 40 blisters × 2 garments = 80 pieces per carton.'],
  stack:['Folded stack','Measure the actual fold and bundle thickness. Use the sealed height after the bundle has settled.'],
  assort:['Size assortment','Sum the pieces across sizes in one repeat carton. Run separate carton profiles if assortment sizes make cartons differ.'],
  set:['Retail set','If the order is in sets, enter sets per carton and order sets. Do not mix pieces and sets.'],
  bulk:['Bulk pack','Weigh and measure a sealed trial carton. Do not count a compression or stacking gain without a factory trial.']
};
/**
 * Single-carton-type, upright floor-loading scenarios. Geometry in cm; weights
 * in kg. Returns checked capacity and a realizable mixed strip layer, not an
 * optimal bin packing proof. State never leaves the preview.
 */
class LoadMath {
  static #n(raw,name,min,max,whole=false){
    if(String(raw??'').trim()==='') throw Error('Enter '+name+'.');
    const n=Number(raw);
    if(!Number.isFinite(n)||n<min||n>max||(whole&&!Number.isSafeInteger(n)))throw Error('Check '+name+'; use '+(whole?'a whole number':'a number')+' from '+min+' to '+max+'.');
    return n;
  }
  static #fit(a,b){return Math.floor((a+Number.EPSILON*Math.max(1,a)*4)/b);}
  /** Enumerate 0°/90° parallel strips along both directions, tracking exact placed rectangles. */
  static #best(L,W,l,w){
    let best={count:0,bands:[],axis:'width'};
    for(const axis of ['width','length']){
      const across=axis==='width'?W:L, run=axis==='width'?L:W;
      for(let a=0;a<=this.#fit(across,w);a++){
        const b=this.#fit(Math.max(0,across-a*w),l);
        const alongA=this.#fit(run,l),alongB=this.#fit(run,w);
        const count=a*alongA+b*alongB;
        if(count>best.count)best={count,axis,bands:[{strips:a,run:alongA,along:l,across:w},{strips:b,run:alongB,along:w,across:l}]};
      }
    }
    return best;
  }
  /** Size an upright trial carton from folded, polybagged samples. Allowance is total per axis. */
  static size(v){
    const qty=this.#n(v.qty,'target pcs/carton',1,250,true),wall=this.#n(v.wall,'wall + handling allowance',0,20);
    const l=this.#n(v.l,'folded length',2,100),w=this.#n(v.w,'folded width',2,100),h=this.#n(v.h,'folded thickness',0.2,50);
    const maxL=this.#n(v.maxL,'maximum carton length',5,180),maxW=this.#n(v.maxW,'maximum carton width',5,180),maxH=this.#n(v.maxH,'maximum carton height',5,180);
    const unique=new Map();
    for(const rotated of [false,true]){
      for(let a=1;a<=qty;a++)for(let b=1;b<=Math.ceil(qty/a);b++){
        const c=Math.ceil(qty/(a*b));
        const L=Math.ceil((a*(rotated?w:l)+wall)*2)/2,W=Math.ceil((b*(rotated?l:w)+wall)*2)/2,H=Math.ceil((c*h+wall)*2)/2;
        if(L>maxL||W>maxW||H>maxH)continue;
        const key=[L,W,H].join('/');
        if(!unique.has(key))unique.set(key,{L,W,H,a,b,c,qty,rotated,volume:L*W*H/1e6,empty:a*b*c-qty});
      }
    }
    return [...unique.values()].sort((x,y)=>x.volume-y.volume||x.empty-y.empty||Math.max(x.L,x.W,x.H)-Math.max(y.L,y.W,y.H)).slice(0,3);
  }
  /** Check upright fit, stack, payload and optional agreed CBM against a
   * measured carton. job is optional pieces/sets. Returns capacity and
   * carton-rounded order estimates without mutation; rejects invalid inputs.
   * allowUnknown lets the basic planner omit weight and tested stacking,
   * returning an estimate with unchecked limits marked explicitly. */
  static plan(eq,box,job,{allowUnknown=false}={}){
    const l=this.#n(box.l,'carton length (cm)',5,2000),w=this.#n(box.w,'carton width (cm)',5,2000),h=this.#n(box.h,'carton height (cm)',5,2000);
    const weightUnchecked=allowUnknown&&String(box.gross??'').trim()==='';
    const stackUnchecked=allowUnknown&&String(box.stack??'').trim()==='';
    const gross=weightUnchecked?null:this.#n(box.gross,'sealed gross kg/carton',.01,2000);
    const pcs=this.#n(box.pcs,'pieces per carton',1,10000,true),stack=stackUnchecked?null:this.#n(box.stack,'verified maximum stack layers',1,100,true);
    const estimate=weightUnchecked||stackUnchecked;
    const a={};
    for(const axis of ['l','w','h'])a[axis]=this.#n(eq[axis],'inside '+axis+' (cm)',5,2000)-this.#n(eq['c'+axis],'clearance '+axis+' (cm)',0,500);
    if(Object.values(a).some(v=>v<=0))throw Error('Clearance uses up available internal space.');
    const dw=this.#n(eq.dw,'door width (cm)',5,500),dh=this.#n(eq.dh,'door height (cm)',5,500);
    const rated=this.#n(eq.p,'equipment payload kg',1,60000),dunnage=this.#n(eq.extra,'dunnage kg',0,25000);
    const route=String(eq.road??'').trim()===''?rated:this.#n(eq.road,'route cargo limit kg',1,60000);
    const payload=Math.max(0,Math.min(rated,route)-dunnage);
    const cartonCbm=l*w*h/1e6;
    const insideCbm=Number(eq.l)*Number(eq.w)*Number(eq.h)/1e6;
    const clearCbm=a.l*a.w*a.h/1e6;
    const bookedCbm=String(eq.cbm??'').trim()===''?null:this.#n(eq.cbm,'agreed carton CBM limit',.001,8000);
    const byCbm=bookedCbm===null?Infinity:this.#fit(bookedCbm,cartonCbm);
    const p0=h<=dh && w<=dw, p90=h<=dh && l<=dw;
    let grid={count:0,bands:[],axis:'width'};
    if(p0&&p90)grid=this.#best(a.l,a.w,l,w);
    else if(p0||p90){
      const ox=p0?l:w,oy=p0?w:l,R=this.#fit(a.l,ox),S=this.#fit(a.w,oy);
      grid={count:R*S,axis:'width',bands:[{strips:S,run:R,along:ox,across:oy}]};
    }
    const heightLayers=this.#fit(a.h,h),layers=stackUnchecked?heightLayers:Math.min(stack,heightLayers);
    const geometric=grid.count*layers,byWeight=weightUnchecked?Infinity:this.#fit(payload,gross),cartons=Math.min(geometric,byWeight,byCbm);
    const constraints=[];
    if(!p0&&!p90)constraints.push('Door opening');
    else if(!geometric)constraints.push('Inside fit');
    else {
      if(byWeight===cartons)constraints.push('Payload');
      if(byCbm===cartons)constraints.push('Agreed CBM');
      if(geometric===cartons)constraints.push(stackUnchecked?'Carton fit by size':stack<heightLayers?'Stack limit':stack===heightLayers?'Height + stack':'Grid / internal height');
    }
    const order=job==null?null:this.#n(job,'order pieces',1,1e9,true);
    const needed=order===null?null:Math.ceil(order/pcs);
    const straight=p0?this.#fit(a.l,l)*this.#fit(a.w,w):0;
    const rotated=p90?this.#fit(a.l,w)*this.#fit(a.w,l):0;
    const finalCartons=needed===null||!cartons?null:((needed-1)%cartons)+1;
    return {estimate,weightUnchecked,stackUnchecked,insideCbm,clearCbm,bookedCbm,packedCbm:cartons*cartonCbm,
      orderCbm:needed===null?null:needed*cartonCbm,overflow:order===null?null:Math.max(0,order-cartons*pcs),
      finalPieces:finalCartons===null?null:order-(needed-finalCartons)*pcs,
      finalCbm:finalCartons===null?null:finalCartons*cartonCbm,
      a,l,w,h,grid,pcs,gross,stack,heightLayers,layers,geometric,byWeight,cartons,pieces:cartons*pcs,
      layouts:[['Straight rows',straight],['Rotated rows',rotated],['Best tested strip layout',grid.count]].map(([label,layer])=>({label,layer,pieces:Math.min(layer*layers,byWeight,byCbm)*pcs})),
      loadKg:weightUnchecked?null:cartons*gross+dunnage,cartonCbm,capacityKg:payload,constraints,needed,
      containers:needed===null||!cartons?null:Math.ceil(needed/cartons),
      finalCartons,
      lastCartonPieces:order===null?null:(order-1)%pcs+1};
  }
}
/** Owns transient form and display state, not specifications or packing approval. */
class Planner {
  #mode='garment';
  #garment='jacket';
  #example=false;
  #sampleInputs=new Map();
  #planningCap=null;
  #equipment=null;
  #unitOverrides=new Map();
  #host;
  #form;
  #out;
  #sizing=[];
  constructor(host){this.#host=host;this.#form=host.querySelector('#calc');this.#out=host.querySelector('#out');}
  #jacketPackB={l:60,w:40,h:39,gross:14,pcs:12,stack:6};
  #foldFixtures={jacket:[36,28,5,12],tee:[29,23,1.2,48],polo:[31,24,2,36],dress:[36,27,3.5,24],kids:[24,18,1.5,48]};
  #shipmentDefaults={cl:10,cw:5,ch:5,extra:100,road:'',cbm:''};
  #field(k,label,opt=false){return `<label>${label}<input name="${k}" type="number" min="0" step="any" inputmode="decimal" ${opt?'':'required'}></label>`;}
  #n(n,p=0){return new Intl.NumberFormat('en',{maximumFractionDigits:p}).format(n);}
  #values(panel){return Object.fromEntries([...panel.querySelectorAll('input')].map(e=>[e.name,e.value]));}
  #fill(panel,data){for(const input of panel.querySelectorAll('input'))if(Object.hasOwn(data,input.name))input.value=data[input.name];}
  /** Fill a demo without losing operator values. References stay valid until
   * the controller explicitly restores the draft before rebuilding rows. */
  #seed(panel,data){
    for(const input of panel.querySelectorAll('input'))if(Object.hasOwn(data,input.name)){
      if(!this.#sampleInputs.has(input))this.#sampleInputs.set(input,input.value);
      input.value=data[input.name];
    }
  }
  /** Exit demo when starting a real carton; explicitly edited values are
   * removed from the map before this runs, including a real 10,000 order. */
  #restoreDraft(){
    for(const [input,value] of this.#sampleInputs)input.value=value;
    this.#sampleInputs.clear();this.#example=false;
  }
  /** Mount descriptive selectors independently of the measured carton state. */
  #mountPacking(){
    const select=this.#host.querySelector('#packingStyle');
    for(const [label,styles] of Object.entries(STYLES)){
      const group=document.createElement('optgroup');group.label=label;
      for(const [name,key] of styles){
        const option=this.#el('option',name);option.value=label+' '+name;option.dataset.family=key;group.append(option);
      }
      select.append(group);
    }
    select.addEventListener('change',()=>{
      const key=select.selectedOptions[0]?.dataset.family;
      if(key)this.#selectGarment(key,true);
    });
    const pack=this.#host.querySelector('#packingMethod');
    for(const [key,[label]] of Object.entries(PACKS)){
      const button=this.#el('button',label);button.type='button';button.dataset.pack=key;
      button.setAttribute('aria-pressed',String(key==='flat'));pack.append(button);
    }
    this.#host.querySelector('#packNote').textContent=PACKS.flat[1];
  }
  /** Transfer a measured blister unit conversion into the single carton.
   * Invalid counts leave the existing carton draft and order untouched. */
  #applyBlisterCount(){
    const count=this.#host.querySelector('.box [name="pcs"]');
    const status=this.#host.querySelector('#blisterStatus');
    const units=Number(this.#host.querySelector('#pcsPerBlister').value);
    const packs=Number(this.#host.querySelector('#blistersPerCarton').value);
    const qty=units*packs;
    if(!count||![units,packs,qty].every(n=>Number.isSafeInteger(n)&&n>0&&n<=10000)){
      status.textContent='Enter whole counts; use up to 10,000 pieces per carton.';return;
    }
    this.#restoreDraft();count.value=qty;this.#empty();
    status.textContent=this.#n(qty)+' pieces per carton applied.';
  }
  mount(){
    this.#host.querySelector('#equipFields').innerHTML=[['l','Inside length (cm)'],['w','Inside width (cm)'],['h','Inside height (cm)'],
      ['dw','Door width (cm)'],['dh','Door height (cm)'],['p','Rated payload (kg)'],['cl','Length clearance (cm)'],['cw','Width clearance (cm)'],
      ['ch','Height clearance (cm)'],['extra','Dunnage (kg)'],['road','Lower route limit (kg, optional)'],['cbm','Agreed packed CBM cap (optional)']].map(([k,l])=>this.#field(k,l,['road','cbm'].includes(k))).join('');
    this.#host.querySelector('#orderField').innerHTML=this.#field('order','Order quantity (pcs or sets; optional)',true);
    const choices=this.#host.querySelector('#garmentChoices');
    for(const [key,[label]] of Object.entries(GARMENTS)){
      const button=this.#el('button',label);
      button.type='button';button.dataset.garment=key;choices.append(button);
    }
    this.#mountPacking();
    this.#selectGarment('jacket');
    this.#host.querySelector('#sizingFields').innerHTML='<h3>Folded and polybagged sample</h3><p class="muted">A geometry suggestion for trial packing, not a carton or compression approval.</p><div class="fields space">'+
      [['l','Folded length (cm)'],['w','Folded width (cm)'],['h','Thickness (cm)'],['qty','Target pcs/carton'],['wall','Total allowance/axis (cm)'],
      ['maxL','Max carton L (cm)'],['maxW','Max carton W (cm)'],['maxH','Max carton H (cm)']].map(([k,l])=>this.#field(k,l)).join('')+'</div>';
    this.#setEquipment('hc');
    this.#render();
    this.#host.addEventListener('click',ev=>{
      const button=ev.target.closest('button');if(!button)return;
      if(button.dataset.garment){
        this.#host.querySelector('#packingStyle').value='';
        if(button.dataset.garment!==this.#garment)this.#selectGarment(button.dataset.garment,true);
      }
      if(button.dataset.pack){
        for(const choice of this.#host.querySelectorAll('[data-pack]'))choice.setAttribute('aria-pressed',String(choice===button));
        this.#host.querySelector('#packNote').textContent=PACKS[button.dataset.pack][1];
        this.#syncBlister();this.#empty();
      }
      if(button.id==='applyBlisterCount')this.#applyBlisterCount();
      if(button.dataset.planningCap){
        this.#planningCap=button.dataset.planningCap==='none'?null:Number(button.dataset.planningCap);
        for(const choice of this.#host.querySelectorAll('[data-planning-cap]'))choice.setAttribute('aria-pressed',String(choice===button));
        this.#empty();
      }
      if(button.dataset.mode&&button.dataset.mode!==this.#mode){
        this.#restoreDraft();
        const boxes=[...this.#host.querySelectorAll('.box')].map(el=>this.#values(el));
        this.#mode=button.dataset.mode;this.#render(boxes);
      }
      if(button.dataset.eq&&this.#setEquipment(button.dataset.eq))this.#empty();
      if(button.id==='sample')this.#sample();
      if(button.id==='plannerBack'){
        this.#host.close();
      }
      const candidate=button.dataset.sizeResult;
      if(candidate!==undefined&&this.#sizing[candidate]){
        const {L,W,H,qty}=this.#sizing[candidate];
        this.#restoreDraft();this.#mode='garment';this.#render([{l:L,w:W,h:H,pcs:qty}]);
        this.#out.replaceChildren(this.#el('div','TRIAL SIZE COPIED','eyebrow'),this.#el('p','Seal and measure the trial carton first. Weight and safe stacking can be added if known.'));
        this.#host.querySelector('.box [name="l"]')?.focus();
      }
    });
    this.#host.addEventListener('close',()=>document.querySelector('[data-open-planner]')?.focus({preventScroll:true}));
    this.#host.addEventListener('vesa-open-load-planner',event=>{
      if(!this.#host.open)this.#host.showModal();
      const detail=event.detail;
      if(detail&&[detail.l,detail.w,detail.h].every(Number.isFinite)){
        this.#restoreDraft();this.#mode='garment';
        this.#render([{l:detail.l,w:detail.w,h:detail.h,pcs:detail.pcs??''}]);
        this.#out.replaceChildren(this.#el('div','CARTON DIMENSIONS COPIED','eyebrow'),this.#el('p','Confirm the outside dimensions and pieces in one carton. Weight and safe stacking are optional for an estimate.'));
      }
      this.#host.querySelector('#planner-title').focus({preventScroll:true});
      this.#host.scrollTop=0;
    });
    this.#form.addEventListener('input',event=>{
      const input=event.target;
      if(input.closest('#blisterCount'))this.#host.querySelector('#blisterStatus').textContent='';
      this.#sampleInputs.delete(input);
      if(this.#example&&input.closest('.box')&&['l','w','h','pcs'].includes(input.name))this.#restoreDraft();
      this.#empty();
    });
    this.#form.addEventListener('submit',e=>{e.preventDefault();this.#calc();this.#showResult();});
    if(root.location.hash==='#containerPlanner')this.#host.dispatchEvent(new CustomEvent('vesa-open-load-planner'));
  }
  /**
   * Switch the measured unit used by this dialog. Same-type taps are no-ops.
   * Keep shipment caps, clearances and dunnage; measured geometry and rated
   * payload belong to the chosen preset and stay in memory only for this page.
   * Returns whether the selection changed, so only stale results are cleared.
   */
  #setEquipment(k){
    if(!Object.hasOwn(EQUIPMENT,k)||this.#equipment===k)return false;
    const fields=this.#host.querySelector('#equipFields'),previous=this.#equipment;
    if(previous){
      const v=this.#values(fields);
      this.#unitOverrides.set(previous,Object.fromEntries(['l','w','h','dw','dh','p'].map(key=>[key,v[key]])));
    }
    const preset=EQUIPMENT[k],edited=this.#unitOverrides.get(k);
    this.#fill(fields,{...(!previous?this.#shipmentDefaults:{}),...preset,...edited});
    this.#equipment=k;
    this.#host.querySelector('#planningCapPanel').hidden=k!=='hc';
    for(const button of this.#host.querySelectorAll('[data-eq]'))button.setAttribute('aria-pressed',String(button.dataset.eq===k));
    const source=edited?'previous unit entries restored':this.#n(preset.l*preset.w*preset.h/1e6,1)+' CBM inside (carrier example, not loadable CBM)';
    this.#host.querySelector('#eq-note').textContent=preset.name+' · '+source+'.'+(previous?' Shipment limits kept; recheck actual unit and clearances.':'');
    return true;
  }
  /** Choose garment guidance. Clear loaded fixtures on category changes;
   * preserve factory measurements when no example is in use. */
  #selectGarment(key,changed=false){
    this.#garment=key;
    for(const button of this.#host.querySelectorAll('[data-garment]'))button.setAttribute('aria-pressed',String(button.dataset.garment===key));
    const [label,note]=GARMENTS[key];
    this.#host.querySelector('#garmentNote').textContent=note;
    this.#host.querySelector('#sample').textContent='Try '+label.toLowerCase()+' example';
    if(changed){
      if(this.#example){this.#restoreDraft();this.#empty();}
      else this.#empty();
    }
  }
  /** Only single-carton planning can accept the explicit blister conversion. */
  #syncBlister(){
    this.#host.querySelector('#blisterCount').hidden=this.#mode!=='garment'||
      !this.#host.querySelector('[data-pack="blister"][aria-pressed="true"]');
    this.#host.querySelector('#blisterStatus').textContent='';
  }
  #render(boxes=[]){
    this.#syncBlister();
    for(const b of this.#host.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===this.#mode));
    const sizing=this.#mode==='size';
    this.#host.querySelector('#sizingFields').hidden=!sizing;
    this.#host.querySelector('#equipmentPanel').hidden=sizing;
    this.#host.querySelector('#scenarios').hidden=sizing;
    const count=this.#mode==='compare'?2:1;
    const basic=this.#mode==='garment';
    const checks='<div class="fields space">'+this.#field('gross',basic?'Packed carton weight (kg)':'Gross kg / carton',basic)+
      this.#field('stack',basic?'Max cartons stacked high':'Verified stack layers',basic)+'</div>';
    const packingChecks=basic?'<details><summary>Carton weight &amp; stacking (optional)</summary><p>Enter the weight of one packed carton and how many cartons can safely be stacked high. Leave either blank if unknown.</p>'+checks+'</details>':checks;
    this.#host.querySelector('#scenarios').innerHTML=Array.from({length:count},(_,i)=>`<fieldset class="box"><legend>${count===2?'Trial pack '+(i?'B':'A'):'2. Packed carton • outside measurements'}</legend>
      <div class="fields dimensions">${[['l','Length (cm)'],['w','Width (cm)'],['h','Height (cm)']].map(([k,l])=>this.#field(k,l)).join('')}</div>
      <div class="fields space">${this.#field('pcs','Pieces in one carton')}</div>${packingChecks}</fieldset>`).join('');
    [...this.#host.querySelectorAll('.box')].forEach((p,i)=>this.#fill(p,boxes[i]||{}));
    this.#host.querySelector('#orderField').hidden=!['order','garment'].includes(this.#mode);
    this.#empty();
  }
  #sample(){
    this.#restoreDraft();
    this.#example=true;
    const [,,l,w,h,pcs,gross,stack]=GARMENTS[this.#garment];
    if(this.#mode==='size'){
      const [l,w,h,qty]=this.#foldFixtures[this.#garment];
      this.#seed(this.#host.querySelector('#sizingFields'),{l,w,h,qty,wall:2,maxL:80,maxW:70,maxH:55});
      this.#calc(true);
      return;
    }
    for(const [i,p] of [...this.#host.querySelectorAll('.box')].entries())this.#seed(p,i?(this.#garment==='jacket'?this.#jacketPackB:{l,w,h:h+4,pcs:pcs+4,gross:gross+2,stack}):{l,w,h,pcs,gross,stack});
    if(!this.#host.querySelector('[name="order"]').value)this.#seed(this.#host.querySelector('#orderField'),{order:10000});
    this.#calc(true);
    this.#showResult();
  }
  #showResult(){
    if(root.matchMedia('(max-width: 680px)').matches) this.#out.scrollIntoView({block:'start'});
  }
  #el(tag,text,cls){const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e;}
  #empty(){this.#out.classList.remove('bad');this.#out.replaceChildren(this.#el('div','LOADING ESTIMATE','eyebrow'),this.#el('p','Enter the carton size and pieces in one carton. You can calculate without carton weight or stacking details.'));}
  #table(head,rows){
    const t=document.createElement('table'),tr=t.createTHead().insertRow();
    for(const h of head){const el=this.#el('th',h);el.scope='col';tr.append(el);}
    const body=t.createTBody();
    for(const values of rows){const row=body.insertRow();for(const v of values)row.append(this.#el('td',v));}
    return t;
  }
  #map(r){
    const ns='http://www.w3.org/2000/svg',wrap=this.#el('div','','map'),svg=document.createElementNS(ns,'svg');
    const a=r.a; svg.setAttribute('viewBox',`0 0 ${a.l} ${a.w}`);
    svg.setAttribute('role','img');svg.setAttribute('aria-label','Top view of one calculated carton layer');
    let strips=0;
    for(const [z,b] of r.grid.bands.entries()){
      for(let i=0;i<b.strips;i++)for(let j=0;j<b.run;j++){
        const rect=document.createElementNS(ns,'rect');
        const x=r.grid.axis==='width'?j*b.along:strips+i*b.across;
        const y=r.grid.axis==='width'?strips+i*b.across:j*b.along;
        rect.setAttribute('x',x+.6);rect.setAttribute('y',y+.6);
        rect.setAttribute('width',(r.grid.axis==='width'?b.along:b.across)-1.2);
        rect.setAttribute('height',(r.grid.axis==='width'?b.across:b.along)-1.2);
        rect.setAttribute('fill',z?'#ffd889':'#79d9b5');svg.append(rect);
      }
      strips+=b.strips*b.across;
    }
    wrap.append(svg,this.#el('p','Top view · one geometric layer. Colour indicates carton direction, not garment size.'));
    return wrap;
  }
  /** Render the order decision and checked CBM before optional layout
   * detail. The example flag describes the origin of inputs, not a limit. */
  #garmentResult(r){
    const unit=this.#garment==='kids'?'units':'pcs';
    const cbm=n=>this.#n(n,3)+' CBM';
    const metrics=this.#el('div','','garment-metrics');
    const rows=[['Carton volume',this.#n(r.cartonCbm,6)+' CBM'],['Inside volume',cbm(r.insideCbm)],
      ['After clearances',cbm(r.clearCbm)],[r.estimate?'Estimated packed CBM / container':'Packed CBM / container',cbm(r.packedCbm)]];
    if(r.bookedCbm!==null)rows.unshift(['Effective carton CBM limit',cbm(r.bookedCbm)]);
    if(r.needed!==null)rows.push(['Cartons for order',this.#n(r.needed)],['Total order carton CBM',cbm(r.orderCbm)]);
    if(r.finalPieces!==null)rows.push([r.estimate?'Estimated last container':'Last container',this.#n(r.finalPieces)+' '+unit+' · '+cbm(r.finalCbm)]);
    for(const [label,value] of rows){
      const card=this.#el('div','','garment-metric');
      card.append(this.#el('span',label),this.#el('b',value));metrics.append(card);
    }
    const decision=r.needed===null?'':!r.containers?'No carton fits under these limits.':r.estimate
      ?'Estimate: '+this.#n(r.containers)+(r.containers===1?' container':' containers')+' · actual loading may need more'
      :r.containers===1
      ?'1 container is enough'
      :this.#n(r.containers)+' containers needed · '+this.#n(r.overflow)+' '+unit+' over the one-container limit';
    this.#out.replaceChildren(this.#el('div',GARMENTS[this.#garment][0].toUpperCase()+(r.estimate?' · ESTIMATED ':' · MAX ')+(unit==='units'?'UNITS':'PIECES')+' PER CONTAINER','eyebrow'),
      this.#el('strong',r.cartons?this.#n(r.pieces)+' '+unit:'No fit','hero-number'),
      this.#el('p',this.#n(r.cartons)+' cartons · '+r.constraints.join(' / ')+(r.bookedCbm===null?'':' · '+cbm(r.bookedCbm)+' applied cap')),
      ...(decision?[this.#el('p',decision,'garment-decision')]:[]),metrics);
    const style=this.#host.querySelector('#packingStyle').value;
    const pack=this.#host.querySelector('[data-pack][aria-pressed="true"]')?.dataset.pack;
    if(style||pack)this.#out.append(this.#el('p',[style,PACKS[pack]?.[0]].filter(Boolean).join(' · ')));
    if(r.estimate){
      const missing=[r.weightUnchecked?'carton weight':'',r.stackUnchecked?'safe stacking height':''].filter(Boolean).join(' and ');
      this.#out.append(this.#el('p','Not checked: '+missing+'. Confirm with your packer before booking.'));
    }
    if(this.#example)this.#out.append(this.#el('p','Illustrative packing inputs, not standard capacity for this garment. Use a measured trial carton for a real order.'));
    if(r.bookedCbm===null)this.#out.append(this.#el('p','No shipment CBM limit entered. Interior and clearance volumes are not booked capacity.'));
    const details=this.#el('details','');
    details.append(this.#el('summary','See carton counts and loading layout'));
    // Bound SVG work for unusually small cartons or edited equipment.
    if(r.grid.count&&r.grid.count<=3000&&r.cartons)details.append(this.#map(r));
    const checks=[['Cartons / full container',this.#n(r.cartons)],['Load including dunnage',r.loadKg===null?'Not checked':this.#n(r.loadKg,2)+' kg']];
    if(r.needed!==null)checks.push(['Cartons / order',this.#n(r.needed)],['Pieces / last carton',this.#n(r.lastCartonPieces)]);
    if(r.finalCartons!==null)checks.push(['Cartons / last container',this.#n(r.finalCartons)]);
    details.append(this.#table(['Check','Result'],checks));
    this.#out.append(details,this.#el('p','Same carton size throughout, including the partly filled final carton. Confirm the loading plan with your packer.'));
  }
  #calc(sample=false){
    this.#empty();
    try{
      if(this.#mode==='size'){
        const r=LoadMath.size(this.#values(this.#host.querySelector('#sizingFields')));
        if(!r.length)throw Error('None of these upright layouts fit. Recheck carton limits or choose fewer pieces.');
        this.#sizing=r;
        this.#out.replaceChildren(this.#el('div','TRIAL CARTON OPTIONS','eyebrow'),
          this.#el('strong',r[0].L+' × '+r[0].W+' × '+r[0].H+' cm','hero-number'),
          this.#el('p','Draft outer dimensions for '+r[0].qty+' pcs. Use a physical trial; check rebound, bulges and carton strength.'));
        const list=this.#el('div','','sizing-options');
        r.forEach((o,i)=>{
          const b=this.#el('button',`Use ${o.L} × ${o.W} × ${o.H} cm · ${o.a} × ${o.b} × ${o.c} positions`);
          b.type='button';b.dataset.sizeResult=i;list.append(b);
        });
        this.#out.append(list);
        return;
      }
      const eq=this.#values(this.#host.querySelector('#equipFields'));
      const routeCap=eq.cbm;
      // Keep the verified route input intact; the optional HC target can only
      // reduce it. Leave invalid route data for the engine to reject.
      if(this.#equipment==='hc'&&this.#planningCap!==null&&
         (routeCap===''||(Number.isFinite(Number(routeCap))&&Number(routeCap)>=.001&&Number(routeCap)<=8000)))
        eq.cbm=routeCap===''?this.#planningCap:Math.min(this.#planningCap,Number(routeCap));
      const orderValue=this.#host.querySelector('[name="order"]').value;
      const order=this.#mode==='order'||(this.#mode==='garment'&&orderValue!=='')?orderValue:null;
      const [a,b]=[...this.#host.querySelectorAll('.box')].map(p=>LoadMath.plan(eq,this.#values(p),order,{allowUnknown:this.#mode==='garment'}));
      if(this.#mode==='garment'){this.#garmentResult(a);return;}
      const r=b&&b.pieces>a.pieces?b:a;
      const sampleText=sample?' Sample inputs are illustrative, not a measured production pack.':'';
      if(this.#mode==='compare'){
        const verdict=b.pieces===a.pieces?'Both trial packs tie':(r===b?'Pack B':'Pack A')+' gives '+this.#n(Math.abs(b.pieces-a.pieces))+' more pcs';
        this.#out.replaceChildren(this.#el('div','PACK COMPARISON','eyebrow'),this.#el('strong',verdict,'hero-number'),this.#el('p','Same equipment and route limits.'+sampleText),
          this.#table(['Metric','Pack A','Pack B'],[['Pcs/container',this.#n(a.pieces),this.#n(b.pieces)],['Cartons/container',a.cartons,b.cartons],['Binding limit',a.constraints.join(' / '),b.constraints.join(' / ')],['Packed gross + dunnage',this.#n(a.loadKg,2)+' kg',this.#n(b.loadKg,2)+' kg']]));
      } else {
        let title='PIECES PER CONTAINER',primary=this.#n(a.pieces)+' pcs',note=this.#n(a.cartons)+' cartons planned. Limiting check: '+a.constraints.join(' / ')+'.'+sampleText;
        if(this.#mode==='order'){
          title='CONTAINERS FOR THIS ORDER';primary=a.containers===null?'No fit':this.#n(a.containers)+(a.containers===1?' container':' containers');
          note=a.containers===null?'No carton fits under these limits.':a.needed+' cartons total · last container '+a.finalCartons+' cartons · last carton '+a.lastCartonPieces+' pcs.'+sampleText;
        }
        this.#out.replaceChildren(this.#el('div',title,'eyebrow'),this.#el('strong',primary,'hero-number'),this.#el('p',note));
        if(a.grid.count&&a.cartons)this.#out.append(this.#map(a));
        this.#out.append(this.#table(['Orientation check','Cartons/layer','Pcs/container'],
          a.layouts.map(o=>[o.label,this.#n(o.layer),this.#n(o.pieces)])));
        this.#out.append(this.#table(['Loading check','Result'],[
          ['Cartons / geometric layer',this.#n(a.grid.count)],
          ['Height layers / verified max',a.heightLayers+' / '+a.stack],
          ['Cartons by grid + stack',this.#n(a.geometric)],
          ['Cartons by payload',this.#n(a.byWeight)],
          ['Seal carton volume',this.#n(a.cartonCbm,6)+' m³'],
          ['Load + dunnage',this.#n(a.loadKg,2)+' kg']
        ]));
      }
      this.#out.append(this.#el('p','Planning estimate only. Confirm the actual unit, load distribution and securing with the packer.'));
    }catch(error){this.#out.classList.add('bad');this.#out.replaceChildren(this.#el('div','CHECK INPUT','eyebrow'),this.#el('p',error.message));}
  }
}
if(typeof module!=='undefined'&&module.exports)module.exports={LoadMath,EQUIPMENT};
else {
  const host=document.getElementById('containerPlanner');
  if(host)new Planner(host).mount();
}
})(globalThis);
