/** Authored single-answer modes for Quick Desk; existing workflow math stays frozen. */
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
      return this.answer('Required efficiency',this.n(100*earned/mins)+'%',
        'Use attended minutes summed across operators. The required rate is not a production commitment.',
        [['Earned minutes required',this.n(earned)+' min'],['Attended operator minutes',this.n(mins)+' min']]);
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
    /** Reverse dry woven construction on the same dry weight and crimp basis. */
    static woven(v) {
      const n=this.number,target=n(v.goalGsm,'target fabric GSM'),weft=n(v.goalWeft,'weft contribution',{zero:true});
      const tex=n(v.goalTex,'warp tex',{max:10000}),crimp=n(v.goalCrimp,'warp crimp',{zero:true,max:300});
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
  }
  const f=(key,label,unit,type='num')=>Object.freeze({key,label,unit,type});
  const mode=(label,fields,example,solve)=>Object.freeze({key:'goal',label,fields:Object.freeze(fields),example:Object.freeze(example),solve});
  const goals=Object.freeze({
    fabric:mode('Pieces from fabric stock',[f('goalStock','Usable stock','kg'),f('goalRate','Gross use per garment','g/pc')],{goalStock:750,goalRate:150},v=>WorkflowGoalMath.capacity(v,true)),
    sewing:mode('Efficiency needed',[f('goalQty','Target output','pcs','whole'),f('goalSmv','Garment SMV','min/pc'),f('goalMinutes','Total attended operator time','min')],{goalQty:300,goalSmv:12,goalMinutes:4800},v=>WorkflowGoalMath.sewing(v)),
    cartons:mode('Maximum height from CBM',[f('goalCbm','Total CBM limit','m³'),f('goalCartons','Number of identical cartons','ctns','whole'),f('goalLength','Outside carton length','cm'),f('goalWidth','Outside carton width','cm')],{goalCbm:64,goalCartons:1000,goalLength:60,goalWidth:40},v=>WorkflowGoalMath.cartons(v)),
    woven:mode('EPI from target GSM',[f('goalGsm','Target dry weight','GSM'),f('goalWeft','Known weft contribution','GSM'),f('goalTex','Warp yarn count','tex'),f('goalCrimp','Measured warp crimp','%')],{goalGsm:150,goalWeft:70,goalTex:25,goalCrimp:5},v=>WorkflowGoalMath.woven(v)),
    dye:mode('Dry fabric kg from bath',[f('goalBath','Known bath volume','L'),f('goalRatio','Approved liquor ratio','L/kg')],{goalBath:800,goalRatio:8},v=>WorkflowGoalMath.dye(v)),
    thread:mode('Pieces from thread stock',[f('goalStock','Usable stock in one colour/spec','m'),f('goalRate','Thread use per garment','m/pc')],{goalStock:3000,goalRate:3},v=>WorkflowGoalMath.capacity(v,false))
  });
  const api=Object.freeze({goals});
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.VesaWorkflowGoalModes=api;
})(globalThis);
