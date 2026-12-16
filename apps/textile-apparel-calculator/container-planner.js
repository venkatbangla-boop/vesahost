
(function(root){
'use strict';
const EQUIPMENT=Object.freeze({
  '20':{name:'20′ Standard',l:590,w:235.2,h:239.5,dw:234,dh:229.2,p:28130},
  '40':{name:'40′ Standard',l:1203.2,w:235.2,h:239.5,dw:234,dh:229.2,p:28750},
  hc:{name:'40′ High Cube',l:1203.2,w:235,h:270,dw:234,dh:259.7,p:28600}
});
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
  static plan(eq,box,job){
    const l=this.#n(box.l,'carton length (cm)',5,2000),w=this.#n(box.w,'carton width (cm)',5,2000),h=this.#n(box.h,'carton height (cm)',5,2000);
    const gross=this.#n(box.gross,'sealed gross kg/carton',.01,2000);
    const pcs=this.#n(box.pcs,'pieces per carton',1,10000,true),stack=this.#n(box.stack,'verified maximum stack layers',1,100,true);
    const a={};
    for(const axis of ['l','w','h'])a[axis]=this.#n(eq[axis],'inside '+axis+' (cm)',5,2000)-this.#n(eq['c'+axis],'clearance '+axis+' (cm)',0,500);
    if(Object.values(a).some(v=>v<=0))throw Error('Clearance uses up available internal space.');
    const dw=this.#n(eq.dw,'door width (cm)',5,500),dh=this.#n(eq.dh,'door height (cm)',5,500);
    const rated=this.#n(eq.p,'equipment payload kg',1,60000),dunnage=this.#n(eq.extra,'dunnage kg',0,25000);
    const route=String(eq.road??'').trim()===''?rated:this.#n(eq.road,'route cargo limit kg',1,60000);
    const payload=Math.max(0,Math.min(rated,route)-dunnage);
    const p0=h<=dh && w<=dw, p90=h<=dh && l<=dw;
    let grid={count:0,bands:[],axis:'width'};
    if(p0&&p90)grid=this.#best(a.l,a.w,l,w);
    else if(p0||p90){
      const ox=p0?l:w,oy=p0?w:l,R=this.#fit(a.l,ox),S=this.#fit(a.w,oy);
      grid={count:R*S,axis:'width',bands:[{strips:S,run:R,along:ox,across:oy}]};
    }
    const heightLayers=this.#fit(a.h,h),layers=Math.min(stack,heightLayers);
    const geometric=grid.count*layers,byWeight=this.#fit(payload,gross),cartons=Math.min(geometric,byWeight);
    const constraints=[];
    if(!p0&&!p90)constraints.push('Door opening');
    else if(!geometric)constraints.push('Inside fit');
    else {
      if(byWeight<=geometric)constraints.push('Payload');
      if(geometric<=byWeight)constraints.push(stack<heightLayers?'Stack limit':stack===heightLayers?'Height + stack':'Grid / internal height');
    }
    const order=job==null?null:this.#n(job,'order pieces',1,1e9,true);
    const needed=order===null?null:Math.ceil(order/pcs);
    const straight=p0?this.#fit(a.l,l)*this.#fit(a.w,w):0;
    const rotated=p90?this.#fit(a.l,w)*this.#fit(a.w,l):0;
    return {a,l,w,h,grid,pcs,gross,stack,heightLayers,layers,geometric,byWeight,cartons,pieces:cartons*pcs,
      layouts:[['Straight rows',straight],['Rotated rows',rotated],['Best tested strip layout',grid.count]].map(([label,layer])=>({label,layer,pieces:Math.min(layer*layers,byWeight)*pcs})),
      loadKg:cartons*gross+dunnage,cartonCbm:l*w*h/1e6,capacityKg:payload,constraints,needed,
      containers:needed===null||!cartons?null:Math.ceil(needed/cartons),
      finalCartons:needed===null||!cartons?null:((needed-1)%cartons)+1,
      lastCartonPieces:order===null?null:(order-1)%pcs+1};
  }
}
/** Owns transient form and display state, not specifications or packing approval. */
class Planner {
  #mode='fit';
  #equipment='hc';
  #host;
  #form;
  #out;
  #sizing=[];
  constructor(host){this.#host=host;this.#form=host.querySelector('#calc');this.#out=host.querySelector('#out');}
  #samples=[{l:64,w:44,h:36,gross:12,pcs:10,stack:6},{l:60,w:40,h:39,gross:14,pcs:12,stack:6}];
  #default={...EQUIPMENT.hc,cl:10,cw:5,ch:5,extra:100,road:''};
  #field(k,label,opt=false){return `<label>${label}<input name="${k}" type="number" min="0" step="any" inputmode="decimal" ${opt?'':'required'}></label>`;}
  #n(n,p=0){return new Intl.NumberFormat('en',{maximumFractionDigits:p}).format(n);}
  #values(panel){return Object.fromEntries([...panel.querySelectorAll('input')].map(e=>[e.name,e.value]));}
  #fill(panel,data){for(const input of panel.querySelectorAll('input'))if(Object.hasOwn(data,input.name))input.value=data[input.name];}
  mount(){
    this.#host.querySelector('#equipFields').innerHTML=[['l','Inside length (cm)'],['w','Inside width (cm)'],['h','Inside height (cm)'],
      ['dw','Door width (cm)'],['dh','Door height (cm)'],['p','Rated payload (kg)'],['cl','Length clearance (cm)'],['cw','Width clearance (cm)'],
      ['ch','Height clearance (cm)'],['extra','Dunnage (kg)'],['road','Lower route limit (kg, optional)']].map(([k,l])=>this.#field(k,l,k==='road')).join('');
    this.#host.querySelector('#orderField').innerHTML=this.#field('order','Required order quantity (pcs)');
    this.#host.querySelector('#sizingFields').innerHTML='<h3>Folded and polybagged sample</h3><p class="muted">A geometry suggestion for trial packing, not a carton or compression approval.</p><div class="fields space">'+
      [['l','Folded length (cm)'],['w','Folded width (cm)'],['h','Thickness (cm)'],['qty','Target pcs/carton'],['wall','Total allowance/axis (cm)'],
      ['maxL','Max carton L (cm)'],['maxW','Max carton W (cm)'],['maxH','Max carton H (cm)']].map(([k,l])=>this.#field(k,l)).join('')+'</div>';
    this.#setEquipment('hc');
    this.#render();
    this.#host.addEventListener('click',ev=>{
      const button=ev.target.closest('button');if(!button)return;
      if(button.dataset.mode&&button.dataset.mode!==this.#mode){
        const boxes=[...this.#host.querySelectorAll('.box')].map(el=>this.#values(el));
        this.#mode=button.dataset.mode;this.#render(boxes);
      }
      if(button.dataset.eq){this.#setEquipment(button.dataset.eq);this.#empty();}
      if(button.id==='sample')this.#sample();
      if(button.id==='plannerBack'){
        this.#host.hidden=true;
        const open=document.querySelector('[data-open-planner]');
        open?.focus({preventScroll:true});
        open?.scrollIntoView({block:'nearest'});
      }
      const candidate=button.dataset.sizeResult;
      if(candidate!==undefined&&this.#sizing[candidate]){
        const {L,W,H,qty}=this.#sizing[candidate];
        this.#mode='fit';this.#render([{l:L,w:W,h:H,pcs:qty}]);
        this.#out.replaceChildren(this.#el('div','TRIAL SIZE COPIED','eyebrow'),this.#el('p','Seal and measure the trial carton, then enter its measured gross kg and approved stack layers.'));
        this.#host.querySelector('.box [name="gross"]')?.focus();
      }
    });
    this.#host.addEventListener('vesa-open-load-planner',event=>{
      this.#host.hidden=false;
      const detail=event.detail;
      if(detail&&[detail.l,detail.w,detail.h].every(Number.isFinite)){
        this.#mode='fit';
        this.#render([{l:detail.l,w:detail.w,h:detail.h,pcs:detail.pcs??''}]);
        this.#out.replaceChildren(this.#el('div','CARTON DIMENSIONS COPIED','eyebrow'),this.#el('p','Confirm these outer dimensions and enter measured gross, pieces per carton and verified stack layers.'));
      }
      this.#host.querySelector('#planner-title').focus({preventScroll:true});
      this.#host.scrollIntoView({block:'start'});
    });
    this.#form.addEventListener('input',()=>this.#empty());
    this.#form.addEventListener('submit',e=>{e.preventDefault();this.#calc();this.#showResult();});
    if(root.location.hash==='#containerPlanner')this.#host.dispatchEvent(new CustomEvent('vesa-open-load-planner'));
  }
  #setEquipment(k){
    this.#equipment=k;
    this.#fill(this.#host.querySelector('#equipFields'),{...this.#default,...EQUIPMENT[k]});
    for(const b of this.#host.querySelectorAll('[data-eq]'))b.setAttribute('aria-pressed',String(b.dataset.eq===k));
    this.#host.querySelector('#eq-note').textContent=EQUIPMENT[k].name+' · carrier example, editable under actual limits.';
  }
  #render(boxes=[]){
    for(const b of this.#host.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===this.#mode));
    const sizing=this.#mode==='size';
    this.#host.querySelector('#sizingFields').hidden=!sizing;
    this.#host.querySelector('#equipmentPanel').hidden=sizing;
    this.#host.querySelector('#scenarios').hidden=sizing;
    const count=this.#mode==='compare'?2:1;
    this.#host.querySelector('#scenarios').innerHTML=Array.from({length:count},(_,i)=>`<fieldset class="box"><legend>${count===2?'Trial pack '+(i?'B':'A'):'Sealed carton • measured outside'}</legend>
      <div class="fields dimensions">${[['l','Length (cm)'],['w','Width (cm)'],['h','Height (cm)']].map(([k,l])=>this.#field(k,l)).join('')}</div>
      <div class="fields space">${[['pcs','Pieces / carton'],['gross','Gross kg / carton'],['stack','Verified stack layers']].map(([k,l])=>this.#field(k,l)).join('')}</div></fieldset>`).join('');
    [...this.#host.querySelectorAll('.box')].forEach((p,i)=>this.#fill(p,boxes[i]||{}));
    this.#host.querySelector('#orderField').hidden=this.#mode!=='order';
    this.#empty();
  }
  #sample(){
    if(this.#mode==='size'){
      this.#fill(this.#host.querySelector('#sizingFields'),{l:36,w:28,h:5,qty:12,wall:2,maxL:80,maxW:70,maxH:55});
      this.#calc(true);
      return;
    }
    for(const [i,p] of [...this.#host.querySelectorAll('.box')].entries())this.#fill(p,this.#samples[i]);
    this.#fill(this.#host.querySelector('#orderField'),{order:10000});
    this.#calc(true);
    this.#showResult();
  }
  #showResult(){
    if(root.matchMedia('(max-width: 680px)').matches) this.#out.scrollIntoView({block:'start'});
  }
  #el(tag,text,cls){const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e;}
  #empty(){this.#out.classList.remove('bad');this.#out.replaceChildren(this.#el('div','LOADING ESTIMATE','eyebrow'),this.#el('p','Enter a sealed trial carton or tap Try jacket example. No data is saved.'));}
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
      const order=this.#mode==='order'?this.#host.querySelector('[name="order"]').value:null;
      const [a,b]=[...this.#host.querySelectorAll('.box')].map(p=>LoadMath.plan(eq,this.#values(p),order));
      const r=b&&b.pieces>a.pieces?b:a;
      const sampleText=sample?' Sample inputs are illustrative, not measured jackets.':'';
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
