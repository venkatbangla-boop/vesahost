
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
  /** Count positions using the same tested upright strip layout as the loader.
   * Caller supplies positive measured dimensions in the same unit. */
  static uprightLayer(L,W,l,w){return this.#best(L,W,l,w).count;}
  /** Size an upright trial carton from folded, polybagged samples. Allowance is total per axis. */
  static size(v){
    const target=this.#n(v.qty,'target pcs/carton',1,10000,true);
    const pack=this.#n(v.packPieces??1,'pieces in one folded pack',1,10000,true);
    if(target%pack)throw Error('Choose a count that uses whole packs.');
    const qty=this.#n(target/pack,'pack units/carton',1,250,true);
    const optional=(value,name,min,max)=>String(value??'').trim()===''?null:this.#n(value,name,min,max);
    const suppliedWall=optional(v.wall,'wall + handling allowance',0,20),outerKnown=suppliedWall!==null,wall=suppliedWall??0;
    const l=this.#n(v.l,'folded length',2,100),w=this.#n(v.w,'folded width',2,100),h=this.#n(v.h,'folded thickness',0.2,50);
    const maxL=optional(v.maxL,'maximum outside length',5,180)??Infinity;
    const maxW=optional(v.maxW,'maximum outside width',5,180)??Infinity;
    const maxH=optional(v.maxH,'maximum outside height',5,180)??Infinity;
    const unique=new Map();
    for(const rotated of [false,true]){
      for(let a=1;a<=qty;a++)for(let b=1;b<=Math.ceil(qty/a);b++){
        const c=Math.ceil(qty/(a*b));
        const L=Math.ceil((a*(rotated?w:l)+wall)*2)/2,W=Math.ceil((b*(rotated?l:w)+wall)*2)/2,H=Math.ceil((c*h+wall)*2)/2;
        if(L>maxL||W>maxW||H>maxH)continue;
        const key=[L,W,H].join('/');
        if(!unique.has(key))unique.set(key,{L,W,H,a,b,c,qty:target,packUnits:qty,outerKnown,rotated,volume:L*W*H/1e6,empty:a*b*c-qty});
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
/**
 * Estimates a trial pack from measured garment units. No buyer, carrier,
 * style or packaging defaults are inferred from the garment label.
 * Uses whole units (a polybag, blister or bundle) and gram-precise weights.
 */
class BuyerCartonMath {
  static #read(raw,label,lo,hi,whole=false){
    if(String(raw??'').trim()==='')return null;
    const n=Number(raw);
    if(!Number.isFinite(n)||n<lo||n>hi||(whole&&!Number.isInteger(n)))throw Error('Check '+label+' ('+lo+'–'+hi+(whole?', whole numbers':'')+').');
    return n;
  }
  static #fit(size,unit){return Math.floor(size/unit+Number.EPSILON*Math.max(1,size/unit)*4);}
  static #grams(kg){return kg===null?null:kg*1000;}
  /** Shared measured inputs; blank means missing, distinct from an explicit zero. */
  static read(v,individual=false){
    const dim=(key,lo=.1,hi=200)=>this.#read(v[key],key,lo,hi);
    const inner=['Inside L','Inside W','Inside H'].map((label,i)=>this.#read(v[['iL','iW','iH'][i]],label,.1,200));
    const outer=['Outside L','Outside W','Outside H'].map((label,i)=>this.#read(v[['oL','oW','oH'][i]],label,5,200));
    const sample=['uL','uW','uH'].map(key=>dim(key));
    const pieces=this.#read(v.unitPieces,'pieces in one pack unit',1,10000,true)??(individual?1:null);
    const net=this.#read(v.net,'garment grams per pack unit',1,100000,true);
    const wrap=this.#read(v.wrap,'packaging grams per unit',0,100000,true);
    const tare=this.#read(v.tare,'empty carton and liner grams',0,100000,true);
    const cap=this.#grams(this.#read(v.limit,'buyer gross kg limit',.001,100));
    const wall=dim('wall',0,25);
    if(inner.some((n,i)=>(i!==2||v.variant!=='compare')&&n!==null&&outer[i]!==null&&n>outer[i]))throw Error('Inside carton dimensions cannot exceed outside dimensions.');
    const known=a=>a.every(n=>n!==null);
    const perLayer=known([...inner.slice(0,2),...sample.slice(0,2)])?LoadMath.uprightLayer(inner[0],inner[1],sample[0],sample[1]):null;
    const unitGross=net===null||wrap===null?null:net+wrap;
    const weightUnits=unitGross===null||tare===null||cap===null?null:Math.max(0,this.#fit(cap-tare,unitGross));
    return {inner,outer,sample,pieces,net,unitGross,tare,cap,wall,perLayer,weightUnits,known};
  }
  /** Combine only known independent bounds; one missing bound never certifies a maximum. */
  static capacity(d){
    const [,,h]=d.inner,[,,unitH]=d.sample;
    const layers=h===null||unitH===null?null:this.#fit(h,unitH);
    const sizeUnits=d.perLayer===0||layers===0?0:d.perLayer===null||layers===null?null:d.perLayer*layers;
    const bounds=[sizeUnits,d.weightUnits].filter(n=>n!==null);
    const units=bounds.length?Math.min(...bounds):null;
    const pcs=units===0?0:units===null||d.pieces===null?null:units*d.pieces;
    const limitedBy=[sizeUnits!==null&&units===sizeUnits?'Carton space':'',d.weightUnits!==null&&units===d.weightUnits?'Buyer gross limit':''].filter(Boolean);
    return {sizeUnits,units,pcs,layers,limitedBy,partial:sizeUnits===null||d.weightUnits===null};
  }
  /** Compare the upright layer requirement against actual usable height, or
   * a derived interior after the entered allowance. An outer height alone
   * can disprove a fit, but cannot prove one. */
  static #space(d,units,h,fixed,projected){
    const [,,unitH]=d.sample;
    if(d.perLayer===0)return {status:'exceeds',maxUnits:0,requiredOuter:projected};
    if(units===null||d.perLayer===null||unitH===null)return {status:'unchecked',maxUnits:null,requiredOuter:projected};
    const inner=fixed&&d.inner[2]!==null?d.inner[2]:h!==null&&d.wall!==null?Math.max(0,h-d.wall):null;
    const required=projected??(fixed&&h!==null&&d.inner[2]!==null?Math.ceil(units/d.perLayer)*unitH+h-d.inner[2]:null);
    if(inner===null){
      const impossible=h!==null&&units>d.perLayer*this.#fit(h,unitH);
      return {status:impossible?'exceeds':'unchecked',maxUnits:null,requiredOuter:required};
    }
    const maxUnits=d.perLayer*this.#fit(inner,unitH);
    return {status:units>maxUnits?'exceeds':units<maxUnits?'spare':'fits',maxUnits,requiredOuter:required};
  }
  /** Compare one requested count using sealed measurements first. Do not
   * silently assume a partial blister or reuse a measured gross weight.
   * Projected height uses the entered inside footprint and height allowance.
   */
  static option(d,quantity,{height=null,grossKg=null,fixed=false}={}){
    const [l,w,sealedH]=d.outer;
    if(!Number.isSafeInteger(quantity)||quantity<1||quantity>10000)return {error:'Use 1–10,000 pieces for one trial carton.'};
    const unitKnown=d.pieces!==null,whole=unitKnown&&quantity%d.pieces===0;
    if(unitKnown&&!whole)return {quantity,error:'Not a whole pack-unit count.'};
    const units=whole?quantity/d.pieces:null;
    const [, ,unitH]=d.sample;
    const layers=units===null||!d.perLayer?null:Math.ceil(units/d.perLayer);
    const projected=layers===null||unitH===null||d.wall===null?null:Math.round((layers*unitH+d.wall)*1e9)/1e9;
    const h=fixed?sealedH:height??projected, heightEstimated=!fixed&&height===null&&projected!==null;
    const netKg=units===null||d.net===null?null:units*d.net/1000;
    const gross=this.#grams(grossKg)??(units===null||d.tare===null||d.unitGross===null?null:d.tare+units*d.unitGross);
    const grossSource=gross===null?'not checked':grossKg===null?'estimated':'measured';
    if(grossKg!==null&&netKg!==null&&grossKg+Number.EPSILON*Math.max(1,netKg)*4<netKg)
      return {quantity,error:'Sealed gross weight cannot be lower than garment net weight.'};
    const over=d.cap===null||gross===null?null:gross>d.cap+Number.EPSILON*Math.max(1,d.cap)*4;
    const noFootprint=d.perLayer===0,space=this.#space(d,units,h,fixed,projected);
    return {quantity,l,w,h,netKg,grossKg:gross===null?null:gross/1000,grossSource,over,heightEstimated,noFootprint,unitKnown,space,
      cbm:l===null||w===null||h===null?null:l*w*h/1e6};
  }
  /** Validate a proposed whole count against the fixed outside and inside carton. */
  static check(d,v){
    const q=this.#read(v.checkCount,'pieces to check',1,10000,true);
    const grossKg=this.#read(v.checkGross,'sealed gross kg/carton',.01,2000);
    return q===null?null:this.option(d,q,{fixed:true,grossKg});
  }

  /** Parse independent measured/count overrides and reuse the common calculator. */
  static comparison(d,v){
    return ['A','B'].map(k=>{
      const quantity=this.#read(v['count'+k],'pieces for option '+k,1,10000,true);
      const height=this.#read(v['height'+k],'sealed height for option '+k,5,200);
      const grossKg=this.#read(v['gross'+k],'sealed gross kg for option '+k,.01,2000);
      return quantity===null?null:this.option(d,quantity,{height,grossKg});
    });
  }
}

/** Transparent volume/geometry bounds for identical cartons. No packing,
 * payload, structural stack, door handling, or shipment approval is inferred. */
class CartonBudgetMath {
  static value(raw,name,min,max,whole=false){
    const value=Number(raw);
    if(String(raw??'').trim()==='')throw Error('Enter '+name+'.');
    if(!Number.isFinite(value)||value<min||value>max||whole&&!Number.isSafeInteger(value))throw Error('Check '+name+' ('+min+' to '+max+').');
    return value;
  }
  static downward(value){
    return Math.max(0,Math.floor(value*10)/10);
  }
  /** Each trial counts a partially filled last carton at its full outside volume. */
  static row(qty,cbm,l,w,count,eq){
    const cartons=Math.ceil(qty/count), exact=cbm*1e6/(l*w*cartons);
    let volumeHeight=this.downward(exact);
    if(volumeHeight*l*w*cartons/1e6>cbm)volumeHeight=Math.max(0,volumeHeight-.1);
    if(!eq)return {count,cartons,volumeHeight,layoutHeight:null,layers:null};
    const along=Number(eq.l)-Number(eq.cl),across=Number(eq.w)-Number(eq.cw),height=Number(eq.h)-Number(eq.ch);
    const doorWidth=Number(eq.dw),doorHeight=Number(eq.dh);
    if(![along,across,height,doorWidth,doorHeight].every(v=>Number.isFinite(v)&&v>0))throw Error('Check container and clearance measurements.');
    const perLayer=Math.min(l,w)>doorWidth?0:LoadMath.uprightLayer(along,across,l,w);
    const layers=perLayer?Math.ceil(cartons/perLayer):null;
    return {count,cartons,volumeHeight,layoutHeight:layers?Math.min(volumeHeight,this.downward(Math.min(height/layers,doorHeight))):0,layers};
  }
}

/**
 * Converts a volume budget to whole cartons, or an order to full-volume
 * cartons, using a declared single-pack profile. Pure arithmetic; no density
 * is assumed unless the operator chooses a clearly marked synthetic profile.
 * This does not model doors, loading, carton weight, or safe stacking.
 */
class PackCapacityMath {
  // Authored catalogue examples. Pack data apply only to the cited item/size.
  static #catalogue=Object.freeze([
    ['SOL’S Imperial tee · Zinc 3XL',57,38,35,100,'https://www.sologroup-paris.com/api/technical-sheet/get/en/sol-s-imperial-zinc-3xl#page=2'],
    ['Roly Austral piqué polo · M',54,38,28,50,'https://roly.eu/en/model_PO6632'],
    ['Roly Austral piqué polo · XL',61,40,28,50,'https://roly.eu/en/model_PO6632'],
    ['SOL’S Jules chino · length 33',60,41,20,20,'https://www.sologroup-paris.com/api/technical-sheet/get/en/jules-men-length-33'],
    ['SOL’S Collins hoodie',55,36,46,25,'https://www.sols-europe.com/gb_sols/pdfpublication/pdf/product/sku/03818/store/20/type/template_map/#page=2'],
    ['SOL’S Regent Kids tee',42,27,36,100,'https://www.sologroup-paris.com/api/technical-sheet/get/de/regent-kids#page=2'],
    ['SOL’S Stellar Kids hoodie',56,43,31,25,'https://www.sols-europe.com/gb_sols/pdfpublication/pdf/product/sku/03576/store/11/type/template_map/#page=2']
  ]);
  static #names=Object.freeze({tee:'T-shirt · folded',polo:'Polo · flat',jacket:'Jacket · folded',
    dress:'Dress · folded',kids:'Kids’ tees · folded',blister:'T-shirt · blister',set:'Kids’ outfit · set'});
  static #profiles=Object.freeze({
    tee:[[60,40,30,40],[60,40,30,50],[60,40,30,60]],
    polo:[[60,40,32,30],[60,40,32,40],[60,40,32,50]],
    jacket:[[64,44,36,6],[64,44,36,8],[64,44,36,10]],
    dress:[[64,44,36,16],[64,44,36,20],[64,44,36,24]],
    kids:[[56,38,32,32],[56,38,32,40],[56,38,32,48]],
    blister:[[60,40,32,24],[60,40,32,32],[60,40,32,40]],
    set:[[56,38,32,12],[56,38,32,16],[56,38,32,20]]
  });

  /** Return whole carton counts and full outside volume; include the last
   * carton at full volume even when the quantity does not fill it. */
  static rows(kind,source,v){
    const value=CartonBudgetMath.value.bind(CartonBudgetMath);
    const total=kind==='order'?value(v.capacityOrder,'order quantity',1,1e8,true):
      value(v.capacityCbm,'available volume (CBM)',0.001,8000);
    const trial=source==='demo';
    const reference=source==='reference';
    const packs = reference?this.#catalogue:!trial?[[
      'measured',value(v.capacityL,'carton outside length',1,2000),value(v.capacityW,'carton outside width',1,2000),
      value(v.capacityH,'carton outside height',1,2000),value(v.capacityCount,'pieces or sets per carton',1,10000,true)
    ]]:this.#profiles[v.capacityProduct]?.map(([l,w,h,count],i)=>{
      const override=v['capacityTrial'+(i+1)];
      return [v.capacityProduct,l,w,h,override?value(override,'trial '+(i+1)+' count',1,10000,true):count];
    });
    if(!packs)throw Error('Choose a product and pack example.');
    return packs.map(([id,length,width,height,count,sourceUrl])=>{
      const cartonCm3=length*width*height, budgetCm3=total*1e6;
      // Work in cm³ so common exact carton volumes do not lose a carton at a decimal boundary.
      let cartons=kind==='order'?Math.ceil(total/count):Math.floor(budgetCm3/cartonCm3);
      if(kind==='cbm'&&cartons*cartonCm3>budgetCm3)cartons--;
      return {profile:reference?id:this.#names[id],sourceUrl,unit:id==='set'?'sets':id==='measured'?'units':'pcs',
        length,width,height,count,cartons,volume:cartons*cartonCm3/1e6,units:kind==='order'?total:cartons*count};
    });
  }
}

/** Owns transient form and display state, not specifications or packing approval. */
class Planner {
  #mode='garment';
  #buyerVariant='fixed';
  #capacityKind='cbm';
  #capacitySource='reference';
  #capacityExample='';
  #liveTimer;
  #garment='jacket';
  #example=false;
  #handoffExample=false;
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
    this.#sampleInputs.clear();this.#example=false;this.#handoffExample=false;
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
    this.#restoreDraft();count.value=qty;this.#refreshLive();
    status.textContent=this.#n(qty)+' pieces per carton applied.';
  }
  /** Wire the separate buyer trial controls. These inputs never seed the
   * measured carton or Quick Desk drafts; blank measurements stay blank. */
  #mountBuyer(){
    const host=this.#host.querySelector('#buyerPanel');
    const fields=(id,items)=>host.querySelector('#'+id).innerHTML=items.map(([k,label])=>this.#field(k,label,true)).join('');
    fields('buyerOuter',[['oL','Outside L (cm)'],['oW','Outside W (cm)'],['oH','Outside H (cm)']]);
    fields('buyerInside',[['iL','Usable L (cm)'],['iW','Usable W (cm)'],['iH','Usable H (cm)']]);
    fields('buyerUnitSize',[['uL','Pack L (cm)'],['uW','Pack W (cm)'],['uH','Pack thickness (cm)']]);
    fields('buyerMass',[['unitPieces','Pieces in one pack unit'],['net','Garment net (g / pack unit)'],['wrap','Packing only (g / pack unit)'],['tare','Empty carton + liner (g)']]);
    fields('buyerLimits',[['limit','Buyer gross cap (kg)'],['stack','Safe stack layers (optional)']]);
    fields('buyerCheckFields',[['checkCount','Pieces to check'],['checkGross','Sealed gross (kg, optional)']]);
    fields('buyerCounts',[
      ['countA','A · Pieces / carton'],['heightA','A · Sealed height (cm)'],['grossA','A · Sealed gross (kg)'],
      ['countB','B · Pieces / carton'],['heightB','B · Sealed height (cm)'],['grossB','B · Sealed gross (kg)'],['wall','Top + bottom allowance (cm)']
    ]);
  }
  /** Current packing method supplies only the individual-pack count default.
   * Product dimensions, mass, buyer limits and carton tare are never inferred. */
  #buyerData(){
    const panel=this.#host.querySelector('#buyerPanel');
    const v={...this.#values(panel),variant:this.#buyerVariant};
    const individual=this.#host.querySelector('[data-pack="flat"][aria-pressed="true"]')!==null;
    return {d:BuyerCartonMath.read(v,individual),v};
  }
  /** Render one trial's carton totals; no claim of fit from a CBM-only estimate. */
  #buyerOption(eq,r,order,stack,title,packPieces){
    const card=this.#el('section','','buyer-result');
    if(!r)return card;
    card.append(this.#el('h4',title));
    if(r.error){card.append(this.#el('p',r.error));return card;}
    const kg=(n)=>n===null?'Not checked':this.#n(n,6)+' kg';
    const cbm=(n)=>this.#n(n,6)+' CBM';
    const verdict=r.over===true?'Over buyer gross cap':r.over===false?'Within entered buyer gross cap ('+r.grossSource+')':'Buyer cap not checked';
    const rows=[['Pieces / carton',this.#n(r.quantity)],['Outside height',r.h===null?'Not entered':this.#n(r.h,3)+' cm'+(r.heightEstimated?' (estimated)':'')],['Carton CBM',r.cbm===null?'Needs outside dimensions':cbm(r.cbm)],
      ['Garment net',kg(r.netKg)],['Carton gross',kg(r.grossKg)+(r.grossKg===null?'':' ('+r.grossSource+')')],['Buyer check',verdict]];
    if(!r.unitKnown)rows.push(['Pack-unit count','Not checked; enter pieces in one blister or bundle.']);
    const space=r.space;
    const state={exceeds:'Does not fit the carton',spare:'Fits by size, space left',fits:r.heightEstimated?'Fits the proposed dimensions only':'Fits by size',unchecked:'Not checked: measure one folded pack and the carton’s usable space.'};
    // Fit precedes buyer weight. A passing scale check never overrides shape.
    const max=space.maxUnits===null||packPieces===null?null:space.maxUnits*packPieces;
    const verdictHeading=space.status==='exceeds'
      ? this.#n(r.quantity)+' pieces don’t fit'+(max===null?'':'. Space for '+this.#n(max)+' by size')+'.'
      : r.over===true?'Over buyer gross cap':state[space.status];
    const headline=this.#el('p',verdictHeading,'carton-verdict');
    headline.dataset.state=space.status==='exceeds'||r.over===true?'blocked':space.status;
    card.append(headline);
    rows.unshift(['Carton fit',state[space.status]]);
    if(space.maxUnits!==null&&packPieces!==null)rows.push(['Space limit',this.#n(space.maxUnits*packPieces)+' pieces by size']);
    if(space.requiredOuter!==null&&space.status==='exceeds'&&!r.noFootprint)
      rows.push(['Estimated outside height needed',this.#n(space.requiredOuter,3)+' cm']);
    if(r.noFootprint)rows.push(['Sample fit','No upright pack unit fits the entered inside footprint.']);
    // Whole carton dimensions are needed for shipment estimates. A modeled
    // gross supplies an estimated payload check, never a scale reading.
    if(r.unitKnown&&r.cbm!==null&&r.h>=5&&r.h<=2000&&space.status!=='exceeds'&&r.over!==true){
      if(space.status==='unchecked')rows.push(['Planning basis','Uses the count you entered; physical fit has not been checked.']);
      if(space.status==='spare')rows.push(['Packing note','Uses the entered count and full outside CBM. Confirm the buyer allows the spare space.']);
      const badOrder=order!==null&&packPieces>1&&Number(order)%packPieces!==0;
      const fit=LoadMath.plan(eq,{l:r.l,w:r.w,h:r.h,pcs:r.quantity,gross:r.grossKg===null?'':Math.max(.01,r.grossKg),stack},badOrder?null:order,{allowUnknown:true});
      if(badOrder)rows.push(['Order check','Order is not a whole pack-unit count. No carton or container totals for this order.']);
      rows.push(['Estimated pieces / container',this.#n(fit.pieces)],['Estimated packed CBM / container',cbm(fit.packedCbm)]);
      if(fit.needed!==null){
        rows.push(['Cartons for order',this.#n(fit.needed)],['Order CBM',cbm(fit.orderCbm)],
          ['Estimated containers',fit.containers===null?'No fit':this.#n(fit.containers)]);
        if(r.netKg!==null)rows.push(['Order garment net',kg(Number(order)*r.netKg/r.quantity)]);
        if(r.grossKg!==null)rows.push(['Order gross (full cartons basis)',kg(fit.needed*r.grossKg)]);
        if(fit.lastCartonPieces!==r.quantity)rows.push(['Last carton',this.#n(fit.lastCartonPieces)+' pieces; full outside carton counted']);
      }
      if(fit.weightUnchecked||fit.stackUnchecked)rows.push(['Not checked',[fit.weightUnchecked?'container payload':'',fit.stackUnchecked?'safe stacking':''].filter(Boolean).join(' and ')]);
    }else if(space.status==='exceeds')rows.push(['Shipment estimate','Not planned: the requested count does not fit.']);
    else if(r.over===true)rows.push(['Shipment estimate','Not planned: exceeds the buyer carton limit.']);
    card.append(this.#table(['Check','Result'],rows));return card;
  }
  /** Give partial results as soon as one independent bound is known. */
  #buyerResult(eq,order){
    const {d,v}=this.#buyerData();
    const cap=d.cap===null?'No buyer gross cap entered.':'Buyer gross cap: '+this.#n(d.cap/1000,6)+' kg / carton.';
    this.#out.replaceChildren(this.#el('div','BUYER CARTON PLAN','eyebrow'),this.#el('p',cap));
    if(this.#buyerVariant==='check'){
      const trial=BuyerCartonMath.check(d,v);
      if(trial)this.#out.append(this.#buyerOption(eq,trial,order,v.stack,'Carton fit check',d.pieces));
      else this.#out.append(this.#el('p','Enter the count you want to verify. A weight check does not prove the pieces fit.'));
    }else if(this.#buyerVariant==='compare'){
      const choices=BuyerCartonMath.comparison(d,v);
      if(!choices.some(Boolean))this.#out.append(this.#el('p','Enter the count for either trial. Add each sealed height and gross weight if you have them.'));
      choices.forEach((r,i)=>{if(r)this.#out.append(this.#buyerOption(eq,r,order,v.stack,i?'Option B':'Option A',d.pieces));});
    }else{
      const r=BuyerCartonMath.capacity(d);
      const title=r.pcs===null?'Add a pack measurement or weight':!r.pcs?'No pack unit fits':this.#n(r.pcs)+' pieces / carton';
      const number=this.#el('strong',title,'hero-number');
      if(r.pcs===null)number.dataset.pending='true';
      this.#out.append(number);
      const issues=[r.sizeUnits===null?'carton space':'',d.weightUnits===null?'buyer weight limit':'',d.pieces===null?'pieces per pack unit':''].filter(Boolean);
      if(r.limitedBy.length)this.#out.append(this.#el('p',(r.partial?'Partial estimate · ':'Trial estimate · ')+r.limitedBy.join(' and ')+'.'));
      if(issues.length)this.#out.append(this.#el('p','Not checked: '+issues.join(', ')+'.'));
      if(r.pcs>0)this.#out.append(this.#buyerOption(eq,BuyerCartonMath.option(d,r.pcs,{fixed:true}),order,v.stack,'Estimated carton',d.pieces));
    }
    if(this.#example)this.#out.append(this.#el('p','Illustrative sample, not factory measurements.'));
    this.#out.append(this.#el('p','Trial-pack, seal and weigh before booking. A change in fold, thickness or pack count can change both height and gross weight.'));
  }
  /** Refresh in-place as fields change. Debounce geometry work and do not
   * steal focus, scroll or show red errors for unfinished input during typing. */
  #refreshLive(){
    clearTimeout(this.#liveTimer);
    this.#updatePreview('');
    this.#liveTimer=setTimeout(()=>{if(this.#host.open)this.#calc(false,true);},110);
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
    this.#mountBuyer();
    this.#selectGarment('jacket');
    this.#host.querySelector('#sizingFields').innerHTML='<h3>What should the carton hold?</h3><p class="muted">Measure one folded pack the way it will be shipped. This estimates a size for a trial, not an approved carton.</p><div class="fields space">'+
      [['qty','Target pcs/carton'],['l','Folded pack length (cm)'],['w','Folded pack width (cm)'],['h','Folded pack thickness (cm)'],['packPieces','Pieces per folded pack']].map(([k,l])=>this.#field(k,l,k==='packPieces')).join('')+
      '</div><details><summary>Add carton allowance or outside limits</summary><p>Leave allowance blank for the minimum inside size. Enter the total extra space on each axis to estimate outside dimensions.</p><div class="fields space">'+
      [['wall','Total allowance per axis (cm)'],['maxL','Max outside length (cm)'],['maxW','Max outside width (cm)'],['maxH','Max outside height (cm)']].map(([k,l])=>this.#field(k,l,true)).join('')+'</div></details>';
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
        this.#syncSizeUnit();
        if(this.#mode==='buyer')this.#restoreDraft();
        this.#syncBlister();this.#refreshLive();
      }
      if(button.dataset.capacityKind){this.#capacityKind=button.dataset.capacityKind;this.#syncCapacity();this.#refreshLive();}
      if(button.dataset.capacitySource){this.#capacitySource=button.dataset.capacitySource;this.#syncCapacity();this.#refreshLive();}
      if(button.dataset.capacityExample)this.#useCapacityExample(button.dataset.capacityExample);
      if(button.id==='applyBlisterCount')this.#applyBlisterCount();
      if(button.id==='buyer15'){
        this.#restoreDraft();
        this.#host.querySelector('#buyerPanel [name="limit"]').value='15';
        this.#refreshLive();
      }
      if(button.dataset.buyerVariant){
        this.#restoreDraft();
        this.#buyerVariant=button.dataset.buyerVariant;
        this.#render();
        this.#refreshLive();
      }
      if(button.dataset.planningCap){
        this.#planningCap=button.dataset.planningCap==='none'?null:Number(button.dataset.planningCap);
        for(const choice of this.#host.querySelectorAll('[data-planning-cap]'))choice.setAttribute('aria-pressed',String(choice===button));
        this.#refreshLive();
      }
      if(button.dataset.startCheck||(button.dataset.mode==='buyer'&&this.#buyerVariant==='check')){
        this.#restoreDraft();
        this.#buyerVariant=button.dataset.startCheck?'check':'fixed';
        if(this.#mode==='buyer'){this.#render();this.#refreshLive();return;}
      }
      if(button.dataset.mode&&button.dataset.mode!==this.#mode){
        this.#restoreDraft();
        const boxes=[...this.#host.querySelectorAll('.box')].map(el=>this.#values(el));
        this.#mode=button.dataset.mode;this.#render(boxes);this.#refreshLive();
      }
      if(button.dataset.eq&&this.#setEquipment(button.dataset.eq))this.#refreshLive();
      if(button.id==='sample')this.#sample();
      if(button.id==='plannerPreview'){this.#showResult(true);return;}
      if(button.id==='plannerBack'){
        this.#host.close();
      }
      const candidate=button.dataset.sizeResult;
      if(candidate!==undefined&&this.#sizing[candidate]?.outerKnown){
        const {L,W,H,qty}=this.#sizing[candidate];
        this.#restoreDraft();this.#mode='garment';this.#render([{l:L,w:W,h:H,pcs:qty}]);
        this.#out.replaceChildren(this.#el('div','TRIAL SIZE COPIED','eyebrow'),this.#el('p','Seal and measure the trial carton first. Weight and safe stacking can be added if known.'));
        this.#host.querySelector('.box [name="l"]')?.focus();
      }
    });
    this.#host.addEventListener('close',()=>{
      clearTimeout(this.#liveTimer);
      if(this.#handoffExample){this.#restoreDraft();this.#empty();}
      document.querySelector('[data-open-planner]')?.focus({preventScroll:true});
    });
    this.#host.addEventListener('vesa-open-load-planner',event=>{
      if(!this.#host.open)this.#host.showModal();
      const detail=event.detail;
      if(detail&&[detail.l,detail.w,detail.h].every(Number.isFinite)){
        this.#restoreDraft();
        const draft=this.#host.querySelector('.box');
        const real=this.#mode==='garment'||this.#mode==='buyer'?draft&&this.#values(draft):null;
        const values={l:detail.l,w:detail.w,h:detail.h,pcs:detail.pcs??''};
        this.#mode='garment';
        if(detail.illustrative){
          this.#render(real?[real]:[]);
          this.#example=true;this.#handoffExample=true;
          this.#seed(this.#host.querySelector('.box'),{...values,gross:'',stack:''});
          this.#seed(this.#host.querySelector('#orderField'),{order:''});
          this.#out.replaceChildren(this.#el('div','ILLUSTRATIVE CARTON EXAMPLE','eyebrow'),this.#el('p','This is a sample, not your measured carton. Your original entries return when you close or edit the sample carton.'));
        }else{
          this.#render([values]);
          this.#out.replaceChildren(this.#el('div','CARTON DIMENSIONS COPIED','eyebrow'),this.#el('p','Confirm the outside dimensions and pieces in one carton. Weight and safe stacking are optional for an estimate.'));
        }
      }
      this.#host.querySelector('#planner-title').focus({preventScroll:true});
      this.#host.scrollTop=0;
    });
    this.#form.addEventListener('input',event=>{
      const input=event.target;
      if(input.name==='capacityCbm'){this.#capacityExample='';this.#syncCapacity();}
      if(input.name==='capacityEquipment'){
        // A type switch drops an untouched HC example, never a manual budget.
        if(input.value!=='hc'&&this.#capacityExample){
          this.#form.elements.capacityCbm.value='';this.#capacityExample='';
        }
        this.#syncCapacity();
      }
      if(input.closest('#blisterCount'))this.#host.querySelector('#blisterStatus').textContent='';
      this.#sampleInputs.delete(input);
      if(this.#example&&(input.closest('#budgetPanel')||input.closest('#buyerPanel')||input.closest('.box')&&['l','w','h','pcs'].includes(input.name)))this.#restoreDraft();
      this.#refreshLive();
    });
    this.#form.addEventListener('submit',e=>{e.preventDefault();clearTimeout(this.#liveTimer);this.#calc();this.#showResult();});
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
    this.#host.querySelector('#sample').textContent=this.#mode==='buyer'?'Try buyer carton example':'Try '+label.toLowerCase()+' example';
    if(changed){
      if(this.#example)this.#restoreDraft();
      this.#refreshLive();
    }
  }
  /** Only single-carton planning can accept the explicit blister conversion. */
  #syncBlister(){
    this.#host.querySelector('#blisterCount').hidden=this.#mode!=='garment'||
      !this.#host.querySelector('[data-pack="blister"][aria-pressed="true"]');
    this.#host.querySelector('#blisterStatus').textContent='';
  }
  #syncSizeUnit(){
    const input=this.#host.querySelector('#sizingFields [name="packPieces"]');
    const flat=this.#host.querySelector('[data-pack="flat"][aria-pressed="true"]')!==null;
    input.closest('label').hidden=flat;
    if(flat)input.value='';
  }
  #render(boxes=[]){
    this.#syncBlister();this.#syncSizeUnit();
    // A nested carton check still belongs to the parent measured-carton path.
    for(const b of this.#host.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===this.#mode));
    const sizing=this.#mode==='size',buyer=this.#mode==='buyer',budget=this.#mode==='budget';
    const capacity=this.#mode==='capacity';
    this.#host.querySelector('#capacityPanel').hidden=!capacity;
    this.#syncCapacity();
    this.#host.querySelector('#budgetPanel').hidden=!budget;
    this.#host.querySelector('#packingProfile').hidden=capacity||budget;
    this.#host.querySelector('#buyerHeading').textContent=this.#buyerVariant==='compare'?'Compare two pack counts':this.#buyerVariant==='check'?'Check pieces against carton space':'Find pieces per carton';
    this.#host.querySelector('#planner-intent-note').textContent = capacity?'Start with one known value. Product packing determines the estimate.':budget?'Start with the order and the shipment volume. No pack measurements are needed for a CBM-only answer.':sizing?'Enter your target and measure one folded pack.':buyer
      ?'Use actual measurements, not the carton’s label size.'
      :'Already packed and counted? Estimate container space from your sealed carton.';
    this.#host.querySelector('#buyerPanel').hidden=!buyer;
    this.#host.querySelector('#buyerCompare').hidden=this.#buyerVariant!=='compare';
    this.#host.querySelector('#buyerCheck').hidden=this.#buyerVariant!=='check';
    this.#host.querySelector('#buyerPanel [name="oH"]').closest('label').hidden=this.#buyerVariant==='compare';
    this.#host.querySelector('#buyerPanel [name="iH"]').closest('label').hidden=this.#buyerVariant==='compare';
    for(const b of this.#host.querySelectorAll('[data-buyer-variant]'))b.setAttribute('aria-pressed',String(b.dataset.buyerVariant===this.#buyerVariant));
    this.#selectGarment(this.#garment);
    this.#host.querySelector('#sizingFields').hidden=!sizing;
    this.#host.querySelector('#equipmentPanel').hidden=capacity||sizing||budget&&!this.#host.querySelector('#budgetLayout').checked;
    this.#host.querySelector('#planningCapPanel').classList.toggle('budget-cap-suppressed',budget);
    this.#host.querySelector('#scenarios').hidden=capacity||sizing||buyer||budget;
    this.#host.querySelector('#orderField').hidden=!['order','garment','buyer'].includes(this.#mode);
    if(budget){this.#host.querySelector('#sample').textContent='Try 40,000 pcs at 64 CBM';}
    this.#host.querySelector('#sample').hidden=capacity;
    if(buyer||budget||capacity){this.#empty();return;}
    const count=this.#mode==='compare'?2:1;
    const basic=this.#mode==='garment';
    const checks='<div class="fields space">'+this.#field('gross',basic?'Packed carton weight (kg)':'Gross kg / carton',basic)+
      this.#field('stack',basic?'Max cartons stacked high':'Verified stack layers',basic)+'</div>';
    const packingChecks=basic?'<details><summary>Carton weight &amp; stacking (optional)</summary><p>Enter the weight of one packed carton and how many cartons can safely be stacked high. Leave either blank if unknown.</p>'+checks+'</details>':checks;
    this.#host.querySelector('#scenarios').innerHTML=Array.from({length:count},(_,i)=>`<fieldset class="box"><legend>${count===2?'Trial pack '+(i?'B':'A'):'Packed carton: outside measurements'}</legend>
      <div class="fields dimensions">${[['l','Length (cm)'],['w','Width (cm)'],['h','Height (cm)']].map(([k,l])=>this.#field(k,l)).join('')}</div>
      <div class="fields space">${this.#field('pcs','Pieces in one carton')}</div>${packingChecks}</fieldset>`).join('');
    [...this.#host.querySelectorAll('.box')].forEach((p,i)=>this.#fill(p,boxes[i]||{}));
    this.#empty();
  }
  /** Update the view without rebuilding controls, keeping entered values
   * separate for the CBM/order branches and measured/demo sources. */
  #syncCapacity(){
    const panel=this.#host.querySelector('#capacityPanel');
    const order=this.#capacityKind==='order';
    panel.querySelector('#capacityCbmField').hidden=order;
    panel.querySelector('#capacityEquipmentField').hidden=order;
    const options=panel.querySelector('#capacityExampleOptions');
    const hasBudget=this.#form.elements.capacityCbm.value!=='';
    options.hidden=order||this.#form.elements.capacityEquipment.value!=='hc';
    for(const button of options.querySelectorAll('[data-capacity-example]'))button.disabled=hasBudget;
    options.querySelector('#capacityExampleNote').textContent=hasBudget
      ? 'VESA planning examples only, not route or equipment allowances. Clear your CBM field to choose an example.'
      : 'VESA planning examples only, not confirmed allowances for your route or container.';
    panel.querySelector('#capacityContext').hidden=order;
    panel.querySelector('#capacityOrderField').hidden=!order;
    panel.querySelector('#capacityReference').hidden=this.#capacitySource!=='reference';
    panel.querySelector('#capacityDemo').hidden=this.#capacitySource!=='demo';
    panel.querySelector('#capacityMeasured').hidden=this.#capacitySource!=='measured';
    for(const choice of panel.querySelectorAll('[data-capacity-kind]'))choice.setAttribute('aria-pressed',String(choice.dataset.capacityKind===this.#capacityKind));
    for(const choice of panel.querySelectorAll('[data-capacity-source]'))choice.setAttribute('aria-pressed',String(choice.dataset.capacitySource===this.#capacitySource));
  }

  /** Apply the requested HC example only to a blank budget and track its
   * origin until the operator edits it or picks a different container. */
  #useCapacityExample(value){
    const {capacityCbm,capacityEquipment}=this.#form.elements;
    if(this.#mode!=='capacity'||this.#capacityKind!=='cbm'||capacityEquipment.value!=='hc'||
       capacityCbm.value!==''||!['63','64'].includes(value))return;
    this.#capacityExample=value;capacityCbm.value=value;
    this.#syncCapacity();this.#refreshLive();capacityCbm.focus();
  }

  /** Display the declared profiles so synthetic numbers are never mistaken
   * for measured or approved pack instructions. Only this mode reads them. */
  #capacityResult(){
    const panel=this.#host.querySelector('#capacityPanel');
    const order=this.#capacityKind==='order', demo=this.#capacitySource==='demo';
    const selected=panel.querySelector('[name="capacityProduct"]');
    const equipment=panel.querySelector('[name="capacityEquipment"]').value;
    const data={...this.#values(panel),capacityProduct:selected.value};
    const rows=PackCapacityMath.rows(this.#capacityKind,this.#capacitySource,data);
    const reference=this.#capacitySource==='reference', unit=rows[0].unit;
    const primary=(order?rows.map(r=>r.volume):rows.map(r=>r.units)).sort((a,b)=>a-b);
    const fmt=n=>this.#n(n,order?6:0);
    const range=fmt(primary[0])+(primary[0]===primary.at(-1)?'':'–'+fmt(primary.at(-1)));
    const heading=reference?'MANUFACTURER REFERENCE PACKS':demo?'HYPOTHETICAL PACK ESTIMATE':'MEASURED PACK · VOLUME ESTIMATE';
    const profile=demo?selected.selectedOptions[0].text+' · Three hypothetical trial counts, not typical or approved packs.':
      'Using your sealed-carton dimensions and count.';
    this.#out.replaceChildren(this.#el('div',heading,'eyebrow'),
      this.#el('strong',reference?rows.length+' published pack examples':range+(order?' CBM':(' '+unit)),'hero-number'),
      this.#el('p',reference?'Each row uses one manufacturer’s specified product pack. Carton size and count vary by product, size and packing method. These are not your shipment estimates.':profile));
    if(order&&reference)this.#out.append(this.#el('p','Catalogue packs count individual garments, not sets. For an order in sets, use your measured set pack.'));
    if(!order&&equipment)this.#out.append(this.#el('p',EQUIPMENT[equipment].name+' · '+(this.#capacityExample?'VESA planning example ':'entered planning budget ')+this.#n(Number(data.capacityCbm),6)+' CBM. Container capacity has not been verified.'));
    const table=this.#table([reference?'Product / outside carton':'Outside carton','Units/carton','Cartons',order?'Order CBM':'Units estimated'],
      rows.map(r=>[r.length+' × '+r.width+' × '+r.height+' cm',this.#n(r.count)+(reference?' '+r.unit:''),this.#n(r.cartons),
        this.#n(order?r.volume:r.units,order?6:0)+(reference&&!order?' '+r.unit:'')]));
    if(reference)rows.forEach((row,i)=>{
      const cell=table.tBodies[0].rows[i].cells[0];
      const link=this.#el('a',row.profile);
      link.href=row.sourceUrl;link.target='_blank';link.rel='noopener noreferrer';link.style.color='inherit';
      link.setAttribute('aria-label',row.profile+' · manufacturer pack specification (opens in new tab)');
      cell.prepend(link,document.createElement('br'));
    });
    this.#out.append(table,
      this.#el('p',order?'Even a partly filled final carton counts at full carton volume.':'Only whole cartons count against the entered volume budget.'),
      this.#el('p','Volume only. Does not check physical fit, weight, door clearance, safe stacking or shipment approval.'));
  }

  #sample(){
    this.#restoreDraft();
    clearTimeout(this.#liveTimer);
    this.#example=true;
    if(this.#mode==='budget'){
      this.#seed(this.#host.querySelector('#budgetPanel'),{budgetQty:40000,budgetCbm:64,budgetLength:60,budgetWidth:40,budgetPieces:''});
      this.#calc(true);return;
    }
    if(this.#mode==='buyer'){
      this.#seed(this.#host.querySelector('#buyerPanel'),{oL:60,oW:40,oH:32,iL:58,iW:38,iH:30,uL:28,uW:18,uH:2,
        unitPieces:1,net:240,wrap:10,tare:600,limit:15,checkCount:60,checkGross:'',countA:40,heightA:22,grossA:'',countB:60,heightB:32,grossB:'',wall:2,stack:''});
      this.#calc(true);this.#showResult();return;
    }
    const [,,l,w,h,pcs,gross,stack]=GARMENTS[this.#garment];
    if(this.#mode==='size'){
      const [l,w,h,qty]=this.#foldFixtures[this.#garment];
      this.#seed(this.#host.querySelector('#sizingFields'),{l,w,h,qty,packPieces:1,wall:2,maxL:80,maxW:70,maxH:55});
      this.#calc(true);
      return;
    }
    for(const [i,p] of [...this.#host.querySelectorAll('.box')].entries())this.#seed(p,i?(this.#garment==='jacket'?this.#jacketPackB:{l,w,h:h+4,pcs:pcs+4,gross:gross+2,stack}):{l,w,h,pcs,gross,stack});
    if(!this.#host.querySelector('[name="order"]').value)this.#seed(this.#host.querySelector('#orderField'),{order:10000});
    this.#calc(true);
    this.#showResult();
  }
  /** Scroll only for explicit requests, leaving input focus intact during live work. */
  #showResult(focus=false){
    if(focus||root.matchMedia('(max-width: 680px)').matches)this.#out.scrollIntoView({block:'start'});
    if(focus)this.#out.focus({preventScroll:true});
  }
  /** Mirror the current decision in the sticky header, without duplicating
   * inputs or recalculating. Null means find the first available digest. */
  #updatePreview(value=null){
    const button=this.#host.querySelector('#plannerPreview');
    const primary=this.#buyerVariant==='compare'&&this.#mode==='buyer'
      ? this.#out.querySelector('.carton-verdict[data-state="blocked"]')||this.#out.querySelector('.carton-verdict')
      : this.#out.querySelector('.hero-number:not([data-pending]),.carton-verdict');
    const text=value??primary?.textContent??'';
    button.disabled=!text;button.querySelector('strong').textContent=text;
    button.querySelector('span').textContent=text?'Result · see details':'Result updates as you type';
  }
  #el(tag,text,cls){const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e;}
  #empty(){this.#updatePreview('');this.#out.classList.remove('bad');this.#out.replaceChildren(this.#el('div','LOADING ESTIMATE','eyebrow'),this.#el('p',this.#mode==='capacity'?'Enter your known value to compare manufacturer pack references, or use a measured pack.':this.#mode==='buyer'?'Add a carton or pack measurement to see a live estimate.':'Enter the carton size and pieces in one carton to see the estimate as you type.'));}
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
    this.#out.append(this.#el('p','Carton count supplied by you. To verify that the garments fit, use Check my carton count.'));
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
  /** Give a density immediately and only then calculate trial bounds from a
   * visible reference base. Measured CBM is never presented as a budget. */
  #budgetResult(){
    const panel=this.#host.querySelector('#budgetPanel'),v=this.#values(panel),measured=this.#host.querySelector('#budgetMeasured').checked;
    const layout=!measured&&this.#host.querySelector('#budgetLayout').checked;
    this.#host.querySelector('#budgetLayoutLabel').hidden=measured;
    this.#host.querySelector('#budgetOptions').hidden=measured;
    this.#host.querySelector('#equipmentPanel').hidden=!layout;
    const read=CartonBudgetMath.value;
    const qty=read(v.budgetQty,'order quantity',1,1e8,true),cbm=read(v.budgetCbm,'total CBM',.001,8000);
    const density=qty/cbm,litres=1000*cbm/qty;
    this.#out.replaceChildren(this.#el('div',measured?'MEASURED SHIPMENT VOLUME':'VOLUME BUDGET ONLY','eyebrow'),
      this.#el('strong',this.#n(density,3)+' pcs per CBM','hero-number'),
      this.#el('p',this.#n(litres,6)+' L of shipment volume per ordered piece. This is not the size of one garment.'));
    if(measured){this.#out.append(this.#el('p','Measured total '+this.#n(cbm,6)+' CBM. Enter carton dimensions or a measured packed carton in the other modes to check fit.'));return;}
    let l,w,counts;
    try{
      l=read(v.budgetLength,'reference outside carton length',5,2000);
      w=read(v.budgetWidth,'reference outside carton width',5,2000);
      counts=v.budgetPieces?[read(v.budgetPieces,'trial pieces per carton',1,10000,true)]:[40,50,60];
    }catch(error){
      this.#out.append(this.#el('p',error.message+' Only the carton height estimate needs this.'));
      return;
    }
    let eq=layout?this.#values(this.#host.querySelector('#equipFields')):null;
    let rows;
    try{rows=counts.map(n=>CartonBudgetMath.row(qty,cbm,l,w,n,eq));}
    catch(error){
      eq=null;
      rows=counts.map(n=>CartonBudgetMath.row(qty,cbm,l,w,n,null));
      this.#out.append(this.#el('p',error.message+' CBM-only heights remain below.'));
    }
    // Put one explicit trial count beside its limit rather than suggesting that a
    // span of heights fits every count. The remaining alternatives stay in the table.
    if(eq)this.#out.querySelector('.eyebrow').textContent='CBM BUDGET + MODEL LAYOUT';
    const first=rows[0], limit=eq?first.layoutHeight:first.volumeHeight;
    this.#out.querySelector('.hero-number').textContent=this.#n(first.count)+' pcs/carton: '+
      (limit>0?'up to '+this.#n(limit,1)+' cm '+(eq?'in model':'by CBM'):(eq?'no modeled fit':'below 0.1 cm by CBM'));
    const show=n=>n>0?this.#n(n,1)+' cm':'No fit at 0.1 cm';
    this.#out.append(this.#el('h3','Trial outside base: '+this.#n(l,2)+' × '+this.#n(w,2)+' cm'),
      this.#table(['Pcs / carton','Cartons','CBM-only height',...(eq?['With model layout']:[])],
        rows.map(r=>[this.#n(r.count),this.#n(r.cartons),show(r.volumeHeight),
          ...(eq?[r.layers?show(r.layoutHeight)+' · '+r.layers+' layers':'No upright layer in model']:[])])),
      this.#el('p','Maximum outside heights are rounded down. Even a partial last carton uses a full box.'));
    if(eq)this.#out.append(this.#el('p','Illustrative geometry only: selected container preset, entered allowances, door and same carton base. Actual pack fit, safe stacking, payload and securing remain unchecked.'));
    else this.#out.append(this.#el('p','Choose the layout comparison to see a separate geometric bound. Check actual fold, weight and loading before quoting.'));
    if(this.#example)this.#out.append(this.#el('p','Illustrative order, not your packing measurements.'));
  }

  #calc(sample=false,live=false){
    this.#empty();
    try{
      if(this.#mode==='capacity'){this.#capacityResult();return;}
      if(this.#mode==='budget'){this.#budgetResult();return;}
      if(this.#mode==='size'){
        const sizing=this.#values(this.#host.querySelector('#sizingFields'));
        const flat=this.#host.querySelector('[data-pack="flat"][aria-pressed="true"]')!==null;
        if(flat)sizing.packPieces=1;
        const r=LoadMath.size(sizing);
        if(!r.length)throw Error('None of these upright layouts fit. Recheck carton limits or choose fewer pieces.');
        this.#sizing=r;
        this.#out.replaceChildren(this.#el('div','TRIAL CARTON OPTIONS','eyebrow'),
          this.#el('strong',r[0].L+' × '+r[0].W+' × '+r[0].H+' cm','hero-number'),
          this.#el('p',(r[0].outerKnown?'Draft outside size':'Minimum inside size · no outside allowance entered')+' for '+r[0].qty+' pcs. Use a physical trial; check rebound, bulges and carton strength.'));
        const list=this.#el('div','','sizing-options');
        r.forEach((o,i)=>{
          const label=`${o.L} × ${o.W} × ${o.H} cm · ${o.a} × ${o.b} × ${o.c} positions`;
          if(!o.outerKnown){list.append(this.#el('p',label+' (inside)'));return;}
          const b=this.#el('button','Use '+label);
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
      const order=this.#mode==='order'||(['garment','buyer'].includes(this.#mode)&&orderValue!=='')?orderValue:null;
      if(this.#mode==='buyer'){this.#buyerResult(eq,order);return;}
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
    }catch(error){if(live&&/^(Enter |Check .*\(.*\)\.$)/.test(error.message)){this.#out.append(this.#el('p',error.message));return;}this.#out.classList.add('bad');this.#out.replaceChildren(this.#el('div','CHECK INPUT','eyebrow'),this.#el('p',error.message));}finally{this.#updatePreview();}
  }
}
if(typeof module!=='undefined'&&module.exports)module.exports={LoadMath,BuyerCartonMath,CartonBudgetMath,PackCapacityMath,EQUIPMENT};
else {
  const host=document.getElementById('containerPlanner');
  if(host)new Planner(host).mount();
}
})(globalThis);
