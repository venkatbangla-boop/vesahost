/** Owns Quick Desk's additive input schemas and pure goal calculations. The
 * presentation layer owns drafts and input collection; existing engine contracts
 * are unchanged. Missing evidence never becomes a production commitment. */
(function registerWorkflowGoals(root) {
  'use strict';
  class WorkflowGoalMath {
    /** Read explicit inputs only; missing evidence cannot become zero. */
    static number(value,label,{whole=false,zero=false,max=1e8}={}) {
      const n=Number(value);
      if(String(value??'').trim()===''||!Number.isFinite(n)||(zero?n<0:n<=0)||n>max||(whole&&!Number.isSafeInteger(n)))
        throw new RangeError('Enter '+(whole?'a whole number for ':'a valid ')+label+'.');
      return n;
    }
    static n(value,fraction=6) {return new Intl.NumberFormat('en',{maximumFractionDigits:fraction}).format(value);}
    /** Remove only machine-rounding noise before an integral result boundary. */
    static nearInteger(value) {
      const nearest=Math.round(value);
      return Math.abs(value-nearest)<=4*Number.EPSILON*Math.max(1,value)?nearest:value;
    }
    static answer(label,value,note,rows) {return {label,value,note,headings:['Basis','Value'],rows};}
    /** Fabric or thread capacity for a single material with a measured usage rate. */
    static capacity(v,fabric) {
      const n=this.number,stock=n(v.goalStock,'usable stock',{zero:true}),rate=n(v.goalRate,'gross use per garment');
      const count=Math.floor(this.nearInteger(stock*(fabric?1000:1)/rate));
      return this.answer('Whole garments covered',this.n(count)+' pcs',
        fabric?'One material only. Gross use must include cutting loss.':'One thread colour/spec only. Include reserve in the entered rate.',
        [['Usable stock',this.n(stock)+(fabric?' kg':' m')],['Gross use',this.n(rate)+(fabric?' g/pc':' m/pc')]]);
    }
    /** Required achieved line efficiency; not a commitment of attainable output. */
    static sewing(v) {
      const n=this.number,qty=n(v.goalQty,'target pieces',{whole:true}),smv=n(v.goalSmv,'garment SMV',{max:600}),mins=n(v.goalMinutes,'attended operator minutes');
      const earned=qty*smv;
      const required=100*earned/mins;
      return this.answer('Required efficiency',this.n(required)+'%',
        'Use attended minutes summed across operators. This is a target, not achieved output.'+
          (required>100+1e-9?' Above 100%; review the SMV, staff time and target.':''),
        [['Earned minutes required',this.n(earned)+' min'],['Attended operator minutes',this.n(mins)+' min']]);
    }
    /** Observed accepted output and attendance must refer to the same period and style. */
    static observedEfficiency(v) {
      const count=this.number(v.goalActual,'accepted pieces for this style',{whole:true,zero:true});
      const smv=this.number(v.goalSmv,'garment SMV',{max:600}), mins=this.number(v.goalMinutes,'attended operator minutes');
      const earned=count*smv;
      return this.answer('Observed line efficiency',this.n(100*earned/mins)+'%',
        'Observed for the entered period and one style only. This is not the efficiency required for a target.',
        [['Earned standard minutes',this.n(earned)+' min'],['Actual operator attendance',this.n(mins)+' min']]);
    }
    /** Scale known consumption without deriving seam, reserve or cone assumptions. */
    static threadFromRate(v) {
      const qty=this.number(v.goalQty,'order quantity',{whole:true}),rate=this.number(v.goalRate,'measured thread metres per garment');
      const total=qty*rate;
      return this.answer('Thread for the order',this.n(total)+' m',
        'One colour / thread specification. The total uses the entered rate only; no extra waste or cone reserve is added.',
        [['Measured thread per garment',this.n(rate)+' m/pc'],['Order quantity',this.n(qty)+' pcs']]);
    }
    /** Conservative decimal bound on outside height; never certifies pack fit. */
    static cartons(v) {
      const n=this.number,cbm=n(v.goalCbm,'total CBM limit'),count=n(v.goalCartons,'carton count',{whole:true});
      const base=n(v.goalLength,'outside length',{max:2000})*n(v.goalWidth,'outside width',{max:2000});
      let h=Math.floor(cbm*1e7/(base*count))/10;
      if(h*base*count/1e6>cbm)h=Math.max(0,h-.1);
      return this.answer('Maximum outside height',h>0?this.n(h,1)+' cm':'Below 0.1 cm',
        'CBM budget only, for identical cartons. This does not show pieces fit inside or validate container loading.',
        [['Maximum CBM per carton',this.n(cbm/count)+' m³'],['Total CBM at shown height',this.n(h*base*count/1e6)+' m³']]);
    }
    /** Explicitly convert the selected yarn count before dry construction math. */
    static yarnTex(count,unit,side) {
      if(unit!=='tex'&&unit!=='ne')throw new RangeError('Choose tex or Ne for the '+side+' yarn count.');
      const n=this.number(count,side+' yarn count',{max:unit==='tex'?10000:2000});
      return unit==='tex'?n:590.541247/n;
    }
    /** Reverse dry woven construction on the same dry weight and crimp basis. */
    static woven(v) {
      const n=this.number,target=n(v.goalGsm,'target fabric GSM'),weft=n(v.goalWeft,'weft contribution',{zero:true});
      const tex=this.yarnTex(v.goalTex,v.goalCountUnit,'warp'),crimp=n(v.goalCrimp,'warp crimp',{zero:true,max:300});
      if(weft>=target)throw new RangeError('Weft alone meets or exceeds the target; no positive warp density solves it.');
      const exact=(target-weft)*25.4/(tex*(1+crimp/100)),whole=Math.ceil(this.nearInteger(exact));
      return this.answer('Minimum whole warp density',this.n(whole)+' EPI',
        'Dry construction estimate. Verify reed, yarn and loom feasibility.',
        [['Algebraic EPI',this.n(exact)],['Projected GSM at whole EPI',this.n(weft+whole*tex*(1+crimp/100)/25.4)]]);
    }
    /** Reverse a known working bath using an explicit approved liquor ratio. */
    static dye(v) {
      const bath=this.number(v.goalBath,'bath volume'),ratio=this.number(v.goalRatio,'liquor ratio');
      return this.answer('Dry fabric at this ratio',this.n(bath/ratio)+' kg',
        'This ratio does not verify machine loading limits or approve a recipe.',
        [['Working bath',this.n(bath)+' L'],['Liquor ratio',this.n(ratio)+' L/kg']]);
    }
    /** Dose each addition on the measured working bath without inferring recipe inputs. */
    static dyeFromBath(v,entries){
      const bath=this.number(v.goalBath,'working bath volume');
      const rows=this.entries(entries).map((r,i)=>{
        const dose=this.number(r.goalDose,'dose for addition '+(i+1),{zero:true,max:10000});
        const mass=bath*dose;
        const strength=String(r.goalStockStrength??'').trim()===''?null:
          this.number(r.goalStockStrength,'verified stock strength for addition '+(i+1),{max:10000});
        return {name:this.name(r.goalName,'Addition '+(i+1)),dose,mass,liquid:mass===0?0:strength===null?null:mass/strength};
      });
      const knownStock=rows.reduce((sum,r)=>sum+(r.liquid??0),0), missing=rows.some(r=>r.liquid===null);
      const limit=knownStock-bath>8*Number.EPSILON*bath;
      const note=this.n(bath)+' L measured working bath. '+(limit?'Known stock liquid already exceeds the bath; check measurements and do not use this as a mix plan.':
        missing?'Enter verified stock strength for each non-zero dose to estimate all stock liquid. No make-up volume is inferred.':
        'Total measured-strength stock: '+this.n(knownStock)+' L. No make-up volume is inferred.');
      return {...this.answer(rows.length===1?'Weigh this dose':'Dose weights',rows.length===1?this.n(rows[0].mass)+' g':this.n(rows.length)+' additions',
        note,rows.map(r=>[r.name,this.n(r.dose)+' g/L',this.n(r.mass)+' g',r.liquid===null?'Needs stock strength':this.n(r.liquid)+' L'])),
        headings:['Addition','Recipe dose','Mass to weigh','Stock liquid']};
    }
    /** Calculate seam usage before scaling up; merge only a matching entered thread spec. */
    static threadPerGarment(entries){
      const groups=new Map();
      this.entries(entries).forEach((r,i)=>{
        const alias=this.name(r.goalName,'');const key=alias?'named:'+alias.toLowerCase():'row:'+i;
        const length=this.number(r.goalSeam,'length of seam '+(i+1),{max:1e6})/100;
        const repeats=this.number(r.goalRepeats,'repeats for seam '+(i+1),{whole:true,max:10000});
        const factor=this.number(r.goalFactor,'measured or approved thread factor for seam '+(i+1),{max:1000});
        const row=groups.get(key)??{name:alias||'Seam '+(i+1),metres:0};row.metres+=length*repeats*factor;groups.set(key,row);
      });
      const rows=[...groups.values()];
      return {...this.answer('Thread per garment',this.n(rows.reduce((sum,row)=>sum+row.metres,0))+' m/pc',
        'Before waste allowance. Enter the same colour and thread spec to group seams; no order quantity is needed.',rows.map(r=>[r.name,this.n(r.metres)+' m/pc'])),headings:['Thread spec','Per garment']};
    }
    /** A complete garment uses every listed material; the scarcest usable stock sets capacity. */
    static fabricFromStock(entries){
      const names=new Set();const rows=this.entries(entries).map((r,i)=>{
        const name=this.name(r.goalName,'');if(!name)throw new RangeError('Name material '+(i+1)+' so the stock can be identified.');
        if(names.has(name.toLowerCase()))throw new RangeError('Combine stock lots of the same material in one row.');names.add(name.toLowerCase());
        const stock=this.number(r.goalStock,name+' usable stock',{zero:true});const use=this.number(r.goalRate,name+' gross use per garment');
        const pieces=Math.floor(this.nearInteger(stock*1000/use));
        if(!Number.isSafeInteger(pieces))throw new RangeError('Stock coverage exceeds the supported range.');
        return {name,stock,use,pieces};
      });
      const ceiling=Math.min(...rows.map(r=>r.pieces));const limiting=rows.filter(r=>r.pieces===ceiling).map(r=>r.name).join(', ');
      return {...this.answer('Whole garments covered',this.n(ceiling)+' pcs',
        'Limited by '+limiting+'. Use stock after reservations and a gross use rate that already includes cutting loss.',rows.map(r=>[r.name,this.n(r.stock)+' kg',this.n(r.use)+' g/pc',this.n(r.pieces)+' pcs'])),headings:['Material','Usable stock','Gross use','Stock ceiling']};
    }
    /** Bound row processing and refuse missing or structurally invalid inputs. */
    static entries(rows){
      if(!Array.isArray(rows)||!rows.length||rows.length>16||rows.some(r=>r===null||typeof r!=='object'))
        throw new RangeError('Enter between one and 16 measurement rows.');
      return rows;
    }
    /** Clean names for text-only display. This model never creates HTML. */
    static name(raw,fallback){return String(raw??'').trim().slice(0,55).replace(/\s+/g,' ')||fallback;}
    /** Derive density from one measured shipment, not a theoretical container or garment size. */
    static measuredShipment(v){
      const pcs=this.number(v.goalQty,'shipment pieces',{whole:true}),cbm=this.number(v.goalCbm,'measured shipment CBM');
      const density=pcs/cbm,litres=1000*cbm/pcs;
      if(!Number.isFinite(density))throw new RangeError('Enter a usable measured shipment volume.');
      const show=n=>n>0&&n<.000001?n.toExponential(3):this.n(n);
      return this.answer('Pieces per measured cubic metre',show(density)+' pcs/m³',
        'Shipment density only. This is not individual garment size or a check of carton fit, stacking or payload.',
        [['Measured shipment volume',show(cbm)+' m³'],['Shipment pieces',this.n(pcs)+' pcs'],['Measured shipment volume per piece',show(litres)+' L/pc']]);
    }
    /** Time summed across operators at supplied efficiency; elapsed shift is not inferred. */
    static attendedTime(v){
      const pieces=this.number(v.goalQty,'target pieces',{whole:true}),smv=this.number(v.goalSmv,'garment SMV',{max:600});
      const eff=this.number(v.goalEfficiency,'expected line efficiency',{max:300});
      const earned=pieces*smv,required=earned/(eff/100);
      if(!Number.isFinite(required)||required>Number.MAX_SAFE_INTEGER)throw new RangeError('Attended time is outside the supported range.');
      return this.answer('Required attended operator time',this.n(required)+' min',
        'Time summed across operators. It is not elapsed shift length or a production guarantee.',
        [['Attended operator hours',this.n(required/60)+' h'],['Earned standard minutes',this.n(earned)+' min'],['Entered efficiency',this.n(eff)+'%']]);
    }
    /** Determine required PPI using the already known dry warp contribution. */
    static ppiFromWarp(v){
      const target=this.number(v.goalGsm,'target dry fabric GSM'),warp=this.number(v.goalWarp,'known warp contribution',{zero:true});
      const tex=this.yarnTex(v.goalTex,v.goalCountUnit,'weft'),crimp=this.number(v.goalCrimp,'measured weft crimp',{zero:true,max:300});
      if(warp>=target)throw new RangeError('Warp alone meets or exceeds the target; no positive weft density solves it.');
      const rate=tex*(1+crimp/100)/25.4,exact=(target-warp)/rate,whole=Math.max(1,Math.ceil(this.nearInteger(exact)));
      if(!Number.isFinite(exact)||whole<1||whole>10000)throw new RangeError('Required weft density is outside the supported range.');
      return this.answer('Minimum whole weft density',this.n(whole)+' PPI',
        'Dry estimate for meeting or exceeding the target. Verify this construction on the loom.',
        [['Algebraic PPI',this.n(exact)],['Projected GSM at whole PPI',this.n(warp+whole*rate)+' GSM']]);
    }
  }
  const f=(key,label,unit,type='num',optional=false)=>Object.freeze({key,label,unit,type,optional});
  const yarnUnit=Object.freeze({key:'goalCountUnit',label:'Yarn count unit',type:'select',explicit:true,
    options:Object.freeze([Object.freeze(['tex','tex']),Object.freeze(['ne','Ne'])])});
  const mode=(label,fields,example,solve)=>Object.freeze({key:'goal',label,fields:Object.freeze(fields),example:Object.freeze(example),solve});
  const goals=Object.freeze({
    fabric:mode('Pieces from fabric stock',[f('goalStock','Usable stock','kg'),f('goalRate','Gross use per garment','g/pc')],{goalStock:750,goalRate:150},v=>WorkflowGoalMath.capacity(v,true)),
    sewing:mode('Efficiency needed',[f('goalQty','Target output','pcs','whole'),f('goalSmv','Garment SMV','min/pc'),f('goalMinutes','Total attended operator time','min')],{goalQty:300,goalSmv:12,goalMinutes:4800},v=>WorkflowGoalMath.sewing(v)),
    cartons:mode('Maximum height from CBM',[f('goalCbm','Total CBM limit','m³'),f('goalCartons','Number of identical cartons','ctns','whole'),f('goalLength','Outside carton length','cm'),f('goalWidth','Outside carton width','cm')],{goalCbm:64,goalCartons:1000,goalLength:60,goalWidth:40},v=>WorkflowGoalMath.cartons(v)),
    woven:mode('EPI from target GSM',[f('goalGsm','Target dry weight','GSM'),f('goalWeft','Known weft contribution','GSM'),f('goalTex','Warp yarn count',''),yarnUnit,f('goalCrimp','Measured warp crimp','%')],{goalGsm:150,goalWeft:70,goalTex:25,goalCountUnit:'tex',goalCrimp:5},v=>WorkflowGoalMath.woven(v)),
    dye:mode('Dry fabric kg from bath',[f('goalBath','Known bath volume','L'),f('goalRatio','Approved liquor ratio','L/kg')],{goalBath:800,goalRatio:8},v=>WorkflowGoalMath.dye(v)),
    thread:mode('Pieces from thread stock',[f('goalStock','Usable stock in one colour/spec','m'),f('goalRate','Thread use per garment','m/pc')],{goalStock:3000,goalRate:3},v=>WorkflowGoalMath.capacity(v,false))
  });
  const rowMode=(key,label,hint,rowName,fields,example,rowFields,rowSamples,solve)=>Object.freeze({key,label,hint,rowName,fields:Object.freeze(fields),example:Object.freeze(example),rowFields:Object.freeze(rowFields),rowSamples:Object.freeze(rowSamples.map(Object.freeze)),solve});
  const moreGoals=Object.freeze({
    cartons:Object.freeze([rowMode('shipment-density','Pieces per measured CBM','Use one shipment’s measured CBM and actual piece count.','Shipment',[f('goalQty','Shipment pieces','pcs','whole'),f('goalCbm','Measured shipment volume','m³')],{goalQty:40000,goalCbm:64},[],[],v=>WorkflowGoalMath.measuredShipment(v))]),
    sewing:Object.freeze([rowMode('attended-time','Operator time for output target','Use the line efficiency you can plan for. No roster or shift length is required.','Shift',[f('goalQty','Target output','pcs','whole'),f('goalSmv','Garment SMV','min/pc'),f('goalEfficiency','Expected line efficiency','%')],{goalQty:300,goalSmv:12,goalEfficiency:75},[],[],v=>WorkflowGoalMath.attendedTime(v)),
      rowMode('observed-efficiency','Observed line efficiency','Use actual accepted pieces and total attended operator time for a single style in the same period.','Shift',
        [f('goalActual','Accepted pieces','pcs','whole'),f('goalSmv','Garment SMV','min/pc'),f('goalMinutes','Actual attended operator time','operator-min')],
        {goalActual:280,goalSmv:12,goalMinutes:4800},[],[],v=>WorkflowGoalMath.observedEfficiency(v))]),
    woven:Object.freeze([rowMode('ppi-from-warp','PPI from known warp GSM','Enter the already known warp weight and the weft yarn details.','Construction',[f('goalGsm','Target dry fabric weight','GSM'),f('goalWarp','Known warp contribution','GSM'),f('goalTex','Weft yarn count',''),yarnUnit,f('goalCrimp','Measured weft crimp','%')],{goalGsm:150,goalWarp:70,goalTex:25,goalCountUnit:'tex',goalCrimp:5},[],[],v=>WorkflowGoalMath.ppiFromWarp(v))]),
    fabric:Object.freeze([rowMode('stock-materials','Pieces from multiple fabrics','Add every fabric the garment needs. Use stock after reservations and gross use after cutting loss.','Material',[],{},[f('goalName','Material name','','text'),f('goalStock','Usable stock','kg'),f('goalRate','Gross use per garment','g/pc')],[{goalName:'Body',goalStock:1600,goalRate:160},{goalName:'Rib',goalStock:190,goalRate:20}],(_v,rows)=>WorkflowGoalMath.fabricFromStock(rows))]),
    dye:Object.freeze([rowMode('dose-bath','Grams from known bath litres','Use measured working bath volume and the recipe dose in g/L. Add verified stock strength only if you need liquid volume.','Addition',[f('goalBath','Working bath volume','L')],{goalBath:800},[f('goalName','Addition name','','text'),f('goalDose','Recipe dose','g/L'),f('goalStockStrength','Verified stock strength','g/L','num',true)],[{goalName:'Auxiliary',goalDose:2}],(v,rows)=>WorkflowGoalMath.dyeFromBath(v,rows))]),
    thread:Object.freeze([rowMode('length-per-garment','Thread metres per garment','Measure each seam, count repeats and enter the measured or approved thread factor.','Seam',[],{},[f('goalName','Colour / thread spec','','text'),f('goalSeam','Length per seam','cm'),f('goalRepeats','Repeats per garment','','whole'),f('goalFactor','Thread factor','×')],[{goalName:'Navy · Tex 27',goalSeam:55,goalRepeats:2,goalFactor:5},{goalName:'Navy · Tex 27',goalSeam:45,goalRepeats:1,goalFactor:7}],(_v,rows)=>WorkflowGoalMath.threadPerGarment(rows)),
      rowMode('order-from-measured-thread','Order metres from measured thread','Use measured metres per garment for one colour / thread specification. No seam or cone details are required.','Thread',
        [f('goalRate','Measured thread per garment','m/pc'),f('goalQty','Order quantity','pcs','whole')],
        {goalRate:3.2,goalQty:5000},[],[],v=>WorkflowGoalMath.threadFromRate(v))])
  });
  const api=Object.freeze({goals,moreGoals});
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.VesaWorkflowGoalModes=api;
})(globalThis);
