/**
 * Stateless textile/apparel decision calculations, shared by browser preview and
 * Node tests. Accepts raw form values plus ordered input rows; returns estimates,
 * never writes a record, approves a job or assumes absent evidence.
 */
(function (root) {
  'use strict';
  const cartonMath = typeof module !== 'undefined' && module.exports
    ? require('../packing-container/carton-math.js') : root.VesaCartonMath;

  class DecisionEngines {
    /** Validate operator-supplied scalars before any division or discrete rounding. */
    static #n(value, name, min=0, max=1e9, whole=false) {
      if (!['string','number'].includes(typeof value) || String(value).trim()==='') throw Error(`Enter ${name}.`);
      const n=Number(value);
      if (!Number.isFinite(n)||n<min||n>max||(whole&&!Number.isSafeInteger(n))) {
        throw Error(`${name}: enter ${whole?'a whole number':'a number'} from ${min} to ${max}.`);
      }
      return n;
    }
    /** Treat only blank fields as unverified; explicit zero still validates. */
    static #missing(value) {return value==null||String(value).trim()==='';}
    static #positive(value,name,max=1e9) {return this.#n(value,name,0.000001,max);}
    static #integer(value,name,min=0,max=1e8) {return this.#n(value,name,min,max,true);}
    static #rows(rows) {
      if (!Array.isArray(rows)||!rows.length||rows.length>16) throw Error('Provide 1–16 rows.');
      return rows;
    }
    static #label(value, fallback) {return String(value??'').trim().slice(0,55)||fallback;}
    static #basis(value, choices) {
      if (!choices.includes(value)) throw Error('Choose the calculation basis.');
      return value;
    }
    static #whole(n,up=false) {
      if (!Number.isFinite(n)||n<0||n>Number.MAX_SAFE_INTEGER/32) throw Error('Result exceeds the supported range.');
      const integer=Math.round(n);
      if (Math.abs(n-integer)<=4*Number.EPSILON*Math.max(1,n)) return integer;
      return up?Math.ceil(n):Math.floor(n);
    }

    /** Each material is independent. A stock ceiling is known only if all required stocks are entered. */
    static fabric({quantity, lossBasis}, rows) {
      const pcs=this.#integer(quantity,'order quantity',1);
      const trueLoss=this.#basis(lossBasis,['loss','extra'])==='loss';
      const parts=this.#rows(rows).map((r,i)=>{
        const name=this.#label(r.label,`Material ${i+1}`);
        const fromArea=(r.basis==='area');
        const g=fromArea?this.#positive(r.area,`${name} total cut area cm²/pc`,1e7)/10000*
          this.#positive(r.gsm,`${name} fabric GSM`,10000):this.#positive(r.grams,`${name} grams per piece`,1e6);
        const factor=this.#missing(r.loss)?null:this.#n(r.loss,`${name} loss or buffer`,0,trueLoss?99.999:100)/100;
        const perPc=factor===null?null:g/1000*(trueLoss?1/(1-factor):1+factor);
        const stock=String(r.stock??'').trim()===''?null:this.#n(r.stock,`${name} stock kg`);
        return {name,kg:perPc===null?null:pcs*perPc,netKg:pcs*g/1000,perPc,netGrams:g,stock,ceiling:stock===null||perPc===null?null:this.#whole(stock/perPc)};
      });
      const capacity=parts.every(r=>r.ceiling!==null)?Math.min(...parts.map(r=>r.ceiling)):null;
      return {parts,netTotal:parts.reduce((s,r)=>s+r.netKg,0),total:parts.some(r=>r.kg===null)?null:parts.reduce((s,r)=>s+r.kg,0),capacity,limit:capacity===null?[]:parts.filter(r=>r.ceiling===capacity).map(r=>r.name)};
    }

    /** Shift planning only: equal effective time per operator, single style, no bottleneck guarantee. */
    static sewing(v) {
      const breaksUnknown=this.#missing(v.breaks),efficiencyUnknown=this.#missing(v.efficiency);
      const net=this.#integer(v.shift,'shift minutes',1,1440)-(breaksUnknown?0:this.#integer(v.breaks,'break minutes',0,1440));
      if (net<=0) throw Error('Break minutes must be less than shift minutes.');
      const smv=this.#positive(v.smv,'garment SMV',600);
      const efficiency=efficiencyUnknown?1:this.#positive(v.efficiency,'efficiency %',300)/100;
      const perOperator=net*efficiency/smv;
      const reverse=this.#basis(v.solve,['output','staff'])==='staff';
      const operators=reverse?this.#whole(this.#integer(v.target,'target pieces',1)/perOperator,true)
        :this.#integer(v.operators,'operators',1,100000);
      if (operators>100000) throw Error('Required staffing is outside the supported planning range.');
      return {net,breaksUnknown,efficiencyUnknown,operators,output:this.#whole(operators*perOperator),earned:operators*net*efficiency,reverse};
    }

    /** Preserve strict assortment in full cartons. Loose remainder cartons need buyer approval. */
    static cartons(v, rows) {
      const dims=['length','width','height'].map(key=>this.#missing(v[key])?null:this.#positive(v[key],'outer '+key,1e5));
      const volume=dims.includes(null)?null:cartonMath.volume(...dims,this.#basis(v.unit,['cm','mm','in','m']));
      const parts=this.#rows(rows).map((r,i)=>({name:this.#label(r.label,`Size ${i+1}`),
        pieces:this.#integer(r.pieces,`size ${i+1} pieces`),ratio:this.#integer(r.ratio,`size ${i+1} pack count`,1,100000)}));
      const full=Math.min(...parts.map(r=>this.#whole(r.pieces/r.ratio)));
      const capacity=parts.reduce((s,r)=>s+r.ratio,0);
      const leftovers=parts.map(r=>({...r,left:r.pieces-full*r.ratio}));
      const loose=leftovers.reduce((s,r)=>s+r.left,0);
      const partial=this.#whole(loose/capacity,true);
      return {full,partial,loose,capacity,total:full+partial,cbm:volume===null?null:(full+partial)*volume,
        fullCbm:volume===null?null:full*volume,each:volume,leftovers};
    }

    /** Calculate measured geometry; missing dimensions return no row CBM, not a zero. */
    static #cartonEach(v) {
      return cartonMath.volume(this.#positive(v.length,'outer length',1e5),this.#positive(v.width,'outer width',1e5),
        this.#positive(v.height,'outer height',1e5),this.#basis(v.unit,['cm','mm','in','m']));
    }

    /** Include only complete measured dimensions and quantities in the subtotal. */
    static volume(rows) {
      const parts=this.#rows(rows).map((r,i)=>{
        const each=['length','width','height','unit'].some(key=>this.#missing(r[key]))?null:this.#cartonEach(r);
        const qty=this.#missing(r.qty)?null:this.#integer(r.qty,'carton quantity',1);
        return {name:`Carton size ${i+1}`,each,qty};
      });
      const complete=parts.filter(p=>p.each!==null&&p.qty!==null);
      const done=complete.length===parts.length;
      const counted=complete.reduce((sum,r)=>sum+r.qty,0), subtotal=complete.reduce((sum,r)=>sum+r.qty*r.each,0);
      return {parts,cartons:done?counted:null,cbm:done?subtotal:null,
        subtotal:complete.length?subtotal:null,counted,completeRows:complete.length};
    }

    /** Reverse the shared volume calculation for one carton size, without assuming physical fit. */
    static cartonLimit(v) {
      const each=this.#cartonEach(v);
      const budget=this.#missing(v.budget)?null:this.#n(v.budget,'available volume in m³',0);
      return {each,budget,count:budget===null?null:this.#whole(budget/each)};
    }

    /** Geometric dry woven GSM projection, excluding size/finish add-on. PPI is a planning minimum, not loom feasibility. */
    static woven(v) {
      const tex = (count,unit) => this.#basis(unit,['tex','ne'])==='tex'
        ? this.#positive(count,'yarn tex',10000) : 590.541247/this.#positive(count,'English cotton count',2000);
      const missingCrimp=[];
      const crimp=(value,name)=>{
        if(this.#missing(value)){missingCrimp.push(name);return 0;}
        return this.#n(value,name+' crimp %',0,100)/100;
      };
      const epi=this.#positive(v.epi,'EPI',10000);
      const warp=epi*tex(v.warp,v.warpUnit)*(1+crimp(v.warpCrimp,'Warp'))/25.4;
      const perPick=tex(v.weft,v.weftUnit)*(1+crimp(v.weftCrimp,'Weft'))/25.4;
      const reverse=this.#basis(v.solve,['gsm','ppi'])==='ppi';
      const exact=reverse?(this.#positive(v.target,'target GSM',20000)-warp)/perPick:null;
      if (reverse&&exact<=0) throw Error('Warp alone meets or exceeds the target; no positive PPI solves it.');
      const ppi=reverse?this.#whole(exact,true):this.#positive(v.ppi,'PPI',10000);
      if (ppi>10000) throw Error('Required PPI is outside the supported range.');
      return {warp,weft:ppi*perPick,gsm:warp+ppi*perPick,ppi,exact,reverse,missingCrimp};
    }

    /** Convert each supplied dose to mass before sizing stock. Ideal additive volumes, no recipe approval. */
    static dye(v, rows) {
      const kg=this.#positive(v.fabric,'dry fabric kg',1000000);
      const bath=this.#missing(v.liquor)?null:kg*this.#positive(v.liquor,'liquor ratio L/kg',500);
      const parts=this.#rows(rows).map((r,i)=>{
        const name=this.#label(r.label,`Addition ${i+1}`);
        const dose=this.#n(r.dose,`${name} dose`,0,1000);
        const grams=this.#basis(r.basis,['owf','gl'])==='owf'?kg*10*dose:bath===null?null:bath*dose;
        const strength=this.#missing(r.stock)?null:this.#positive(r.stock,name+' stock g/L',10000);
        return {name,grams,litres:grams===null||strength===null?null:grams/strength};
      });
      const stock=parts.reduce((s,r)=>s+r.litres,0);
      if (bath!==null&&stock-bath>8*Number.EPSILON*bath) throw Error('Stock liquids exceed the available bath. Check stock strengths or the liquor ratio.');
      const allStock=parts.every(r=>r.litres!==null);
      return {bath,stock:allStock?stock:null,diluent:bath===null||!allStock?null:Math.max(0,bath-stock),parts};
    }

    /** Aggregate seam consumption by colour before rounding each distinct spool order up to a cone. */
    static thread(v, rows) {
      const pieces=this.#integer(v.pieces,'garment quantity',1);
      const nominal=this.#missing(v.cone)?null:this.#positive(v.cone,'labelled metres per cone',1e6);
      const usable=this.#missing(v.usable)?null:this.#positive(v.usable,'usable cone %',100)/100;
      const cone=nominal===null||usable===null?null:nominal*usable;
      const wasteUnknown=this.#missing(v.waste);
      const factor=wasteUnknown?1:1+this.#n(v.waste,'thread waste allowance %',0,100)/100;
      const grouped=new Map();
      for (const [i,r] of this.#rows(rows).entries()) {
        const name=this.#label(r.label,`Colour ${i+1}`);
        const key=name.toLowerCase();
        const consumed=this.#positive(r.seam,`seam ${i+1} length in cm`,1e6)/100*
          this.#integer(r.repeats,`seam ${i+1} repeats`,1,10000)*this.#positive(r.multiplier,`seam ${i+1} verified thread factor`,1000);
        const group=grouped.get(key)??{name,perPc:0};
        group.perPc+=consumed;
        grouped.set(key,group);
      }
      const parts=[...grouped.values()].map(r=>{
        const metres=r.perPc*factor*pieces;
        return {...r,metres,cones:cone===null||wasteUnknown?null:this.#whole(metres/cone,true)};
      });
      return {cone,parts,wasteUnknown,cones:cone===null||wasteUnknown?null:parts.reduce((s,r)=>s+r.cones,0),metres:parts.reduce((s,r)=>s+r.metres,0)};
    }
  }

  if (typeof module !== 'undefined' && module.exports) module.exports=DecisionEngines;
  else root.VesaDecisionEngines=DecisionEngines;
})(globalThis);
