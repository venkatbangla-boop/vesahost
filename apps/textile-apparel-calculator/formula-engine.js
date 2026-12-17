/**
 * Standalone formula execution boundary. The catalogue owns domain math and
 * assumptions; this module owns registration, decimal validation and normalized
 * result contracts. It never touches the DOM, network, account or saved data.
 * Browser access: new VesaFormulaEngine(definitions); Node: require this file.
 */
(function registerFormulaEngine(global) {
  'use strict';

  /**
   * Output dependencies for the 13 audited cards. Keeps preview-only rows
   * separate from the frozen full-input catalogue and its public evaluate API.
   * All supplied values have already passed the authored field validators.
   */
  class PartialFormulaRules {
    static #groups = Object.freeze({
      4:[['Add cotton count for twist multiplier',['ne']]],
      41:[['Add width measurements',['wb','wa']]],
      44:[['Add stretched length for recovery',['peak']]],
      52:[['Add price for cost savings',['price']]],
      57:[['Add measured factor or wastage',['factor','extra']]],
      60:[['Add attachment length for ratio',['attachment']]],
      63:[['Add stitch count and speed',['stitches','spm']],['Add handling time',['handling']]],
      65:[['Add allowance for standard time',['allow','basis']]],
      68:[['Add operation B',['bTime','bCount']],['Add operation C',['cTime','cCount']]],
      73:[['Add affected garment count',['defective']]],
      77:[['Add rib',['rib','priceRib']],['Add contrast',['contrast','priceContrast']],['Add lining',['lining','priceLining']]],
      79:[['Add reused water',['reused']]],
      80:[['Add non-overlapping thermal energy',['thermal']]]
    });

    /** Expose a fresh UI description without exposing mutable authored groups. */
    static groups(id){
      return (this.#groups[id]||[]).map(([label,keys])=>({label,keys:[...keys]}));
    }

    /** Emit only rows whose own prerequisites exist. Zero is a real input. */
    static rows(entry,v){
      const has=(...keys)=>keys.every(k=>Object.hasOwn(v,k));
      const rows=[];
      const add=(label,value,unit)=>rows.push({label,value,unit});
      switch(entry.id){
        case 4:
          if(has('twist','unit')){
            const tpi=v.unit==='TPM'?v.twist*.0254:v.twist;
            add('Turns per inch',tpi,'TPI');add('Turns per metre',tpi/.0254,'TPM');
          }
          break;
        case 41:
          if(has('lb','la'))add('Length change',100*(v.la-v.lb)/v.lb,'%');
          if(has('wb','wa'))add('Width change',100*(v.wa-v.wb)/v.wb,'%');
          break;
        case 44:
          if(has('base','relaxed'))add('Growth',100*(v.relaxed-v.base)/v.base,'%');
          break;
        case 52:
          if(has('aLen','aSets','bLen','bSets'))add('Fabric saved',v.aLen/v.aSets-v.bLen/v.bSets,'m/pc');
          break;
        case 57:
          if(has('stitch','length','factor')&&(v.stitch!=='other'||v.factor>0)){
            const reference=!v.factor;
            const {value,unit}=entry.calculate({...v,factor:v.factor,extra:0});
            add(reference?'Before wastage · Coats reference':'Before wastage · measured factor',value,unit);
            if(has('extra'))add(reference?'With wastage · Coats reference':'With wastage · measured factor',
              entry.calculate({...v,factor:v.factor}).value,unit);
          }
          break;
        case 60:
          if(has('relaxed','overlap'))add('Cut length',v.relaxed+v.overlap,'cm');
          if(has('relaxed','attachment'))add('Attachment ratio',v.attachment/v.relaxed,'×');
          break;
        case 63:
          if(has('pcs','heads')){
            const batches=Math.ceil(v.pcs/v.heads);add('Embroidery batches',batches,'batches');
            if(has('stitches','spm'))add('Stitching only · handling not included',batches*v.stitches/v.spm,'min');
          }
          break;
        case 65:
          if(has('observed','rating'))add('Basic time',v.observed*v.rating/100,'min');
          break;
        case 68: {
          const capacities=[];
          for(const k of ['a','b','c'])if(has(k+'Time',k+'Count')){
            if((v[k+'Time']===0)!==(v[k+'Count']===0))throw new RangeError('Enter both a positive cycle time and station count, or leave the operation blank.');
            if(v[k+'Time']>0)capacities.push([k.toUpperCase(),60*v[k+'Count']/v[k+'Time']]);
          }
          for(const [name,value] of capacities)add('Operation '+name,value,'pcs/h');
          if(capacities.length>1)add('Lowest capacity among entered operations',Math.min(...capacities.map(row=>row[1])),'pcs/h');
          break;
        }
        case 73:
          if(has('inspected','defects'))add('DHU',100*v.defects/v.inspected,'defects/100 pcs');
          if(has('inspected','defective')){
            if(v.defective>v.inspected)throw new RangeError('Affected garments cannot exceed inspected garments.');
            add('Defective rate',100*v.defective/v.inspected,'%');
          }
          break;
        case 77: {
          let subtotal=0,count=0;
          for(const [name,key,price] of [['Body','body','priceBody'],['Rib','rib','priceRib'],['Contrast','contrast','priceContrast'],['Lining','lining','priceLining']]){
            if(has(key,price)){const value=v[key]*v[price];subtotal+=value;count++;add(name,value,'currency/pc');}
          }
          if(count)add('Subtotal · completed components only',subtotal,'currency/pc');
          break;
        }
        case 79:
          if(has('output','fresh'))add('Freshwater',v.fresh/v.output,'L/kg');
          if(has('output','reused'))add('Reuse',v.reused/v.output,'L/kg');
          break;
        case 80:
          if(has('output','electric'))add('Electricity',v.electric/v.output,'kWh/kg');
          if(has('output','thermal'))add('Thermal',v.thermal/3.6/v.output,'kWh/kg');
          break;
      }
      return rows;
    }
  }

  /** Immutable catalogue registry; one instance may serve all UI calculations.
   * Calls are synchronous and retain no submitted input or computed output.
   */
  class VesaFormulaEngine {
    #definitions;
    #byId;
    static #key = /^[A-Za-z][A-Za-z0-9_-]{0,47}$/;
    static #decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;

    /** Validate trusted authored definitions once; reject duplicates or malformed entries. */
    constructor(definitions) {
      if (!Array.isArray(definitions) || !definitions.length || definitions.length > 250) {
        throw new TypeError('The formula catalogue is unavailable.');
      }
      this.#byId = new Map();
      for (const definition of definitions) {
        const entry = this.#register(definition);
        if (this.#byId.has(entry.id)) throw new TypeError('Duplicate formula ID: ' + entry.id);
        this.#byId.set(entry.id, entry);
      }
      this.#definitions = Object.freeze([...this.#byId.values()].sort((a, b) => a.id - b.id));
    }

    /** Return the shared read-only definitions in catalogue order; no state change. */
    list() { return this.#definitions; }

    /** Resolve an integer ID or decimal ID string; unknown IDs return undefined. */
    get(id) {
      return this.#byId.get(typeof id === 'string' && /^[1-9]\d{0,3}$/.test(id) ? Number(id) : id);
    }

    /** Validate submitted raw field values, calculate and return immutable finite rows.
     * Unknown, missing or invalid input throws an Error without generating a result.
     * Formula errors propagate as actionable messages; no values are retained.
     */
    evaluate(id, raw) {
      const entry = this.get(id);
      if (!entry) throw new RangeError('Choose a listed formula.');
      if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
        throw new TypeError('Enter the required values.');
      }
      const declared = new Set(entry.fields.map(field => field.key));
      if (Object.keys(raw).some(key => !declared.has(key))) throw new TypeError('An unexpected input was supplied.');
      const values = Object.create(null);
      for (const field of entry.fields) {
        // Selectors are unconditional and validated in the same call; an inactive
        // field must never influence the output even if a caller supplies it.
        const rule = field.visibleWhen;
        if (!rule || (Object.hasOwn(raw, rule.key) && raw[rule.key] === rule.value)) {
          values[field.key] = this.#input(field, raw);
        }
      }
      const output = entry.calculate(Object.freeze(values));
      return this.#normalize(output);
    }

    /** Optional input group descriptors for the user-facing form. */
    refinements(id){return this.get(id)?PartialFormulaRules.groups(Number(id)):[];}

    /**
     * Validate supplied inputs, then return either all strict outputs or only
     * available standalone rows. A blank field is omitted, never coerced to zero.
     */
    evaluateAvailable(id,raw){
      const entry=this.get(id);
      if(!entry)throw new RangeError('Choose a listed formula.');
      if(!this.refinements(id).length)return this.evaluate(id,raw);
      if(raw===null||typeof raw!=='object'||Array.isArray(raw))throw new TypeError('Enter the required values.');
      const declared=new Set(entry.fields.map(field=>field.key));
      if(Object.keys(raw).some(key=>!declared.has(key)))throw new TypeError('An unexpected input was supplied.');
      const values=Object.create(null);
      for(const field of entry.fields){
        if(field.visibleWhen&&raw[field.visibleWhen.key]!==field.visibleWhen.value)continue;
        if(!Object.hasOwn(raw,field.key)||(typeof raw[field.key]==='string'&&raw[field.key].trim()===''))continue;
        values[field.key]=this.#input(field,raw);
      }
      if(entry.fields.every(f=>Object.hasOwn(values,f.key)))return this.evaluate(id,raw);
      const rows=PartialFormulaRules.rows(entry,Object.freeze(values));
      return rows.length?this.#normalize(rows):Object.freeze([]);
    }

    /** Normalize finite, immutable rows from either execution path. */
    #normalize(output){
      const rows = Array.isArray(output) ? output : [output];
      if (!rows.length || rows.length > 30) throw new RangeError('No usable result was produced.');
      return Object.freeze(rows.map(row => {
        if (!row || !Number.isFinite(row.value) || typeof row.unit !== 'string') {
          throw new RangeError('No finite result. Check the inputs and the formula limits.');
        }
        return Object.freeze({
          label: typeof row.label === 'string' && row.label ? row.label : 'Result',
          value: Object.is(row.value, -0) ? 0 : row.value,
          unit: row.unit
        });
      }));
    }

    /** Copy and validate one authored definition and its sample; no caller mutation. */
    #register(entry) {
      const fields = entry?.fields;
      if (!entry || !Number.isInteger(entry.id) || entry.id < 1 || entry.id > 9999 ||
          !['quick', 'advanced'].includes(entry.mode) || typeof entry.calculate !== 'function' ||
          !['group', 'title', 'description', 'formula'].every(key => typeof entry[key] === 'string' && entry[key].trim()) ||
          !Array.isArray(fields) || !fields.length || fields.length > 40) {
        throw new TypeError('An authored formula definition is incomplete.');
      }
      if (entry.source !== undefined && (typeof entry.source !== 'string' || !/^https:\/\/[^\s]+$/i.test(entry.source))) {
        throw new TypeError('Invalid reference for formula ' + entry.id);
      }
      if (!entry.sample || !entry.sample.inputs || Array.isArray(entry.sample.inputs) ||
          typeof entry.sample.inputs !== 'object' ||
          !(Array.isArray(entry.sample.expected) ? entry.sample.expected.length &&
            entry.sample.expected.every(Number.isFinite) : Number.isFinite(entry.sample.expected))) {
        throw new TypeError('Missing numeric example for formula ' + entry.id);
      }

      const keys = new Set();
      const clean = fields.map(field => {
        if (!field || typeof field.key !== 'string' || !VesaFormulaEngine.#key.test(field.key) || keys.has(field.key) ||
            typeof field.label !== 'string' || !field.label.trim() ||
            (field.min !== undefined && !Number.isFinite(field.min)) ||
            (field.max !== undefined && !Number.isFinite(field.max)) ||
            (Number.isFinite(field.min) && Number.isFinite(field.max) && field.min > field.max)) {
          throw new TypeError('Invalid input definition for formula ' + entry.id);
        }
        keys.add(field.key);
        let options;
        if (field.options !== undefined) {
          if (!Array.isArray(field.options) || !field.options.length) throw new TypeError('No options for ' + field.label);
          const seen = new Set();
          options = Object.freeze(field.options.map(option => {
            if (!option || typeof option.value !== 'string' || !option.value ||
                typeof option.label !== 'string' || !option.label.trim() || seen.has(option.value)) {
              throw new TypeError('Invalid choice for ' + field.label);
            }
            seen.add(option.value);
            return Object.freeze({...option});
          }));
        }
        return Object.freeze({...field, ...(options ? {options} : {}),
          ...(field.visibleWhen ? {visibleWhen: Object.freeze({...field.visibleWhen})} : {})});
      });
      for (const field of clean) {
        if (field.visibleWhen === undefined) continue;
        const rule = field.visibleWhen;
        const driver = rule && clean.find(candidate => candidate.key === rule.key);
        if (!driver || driver.visibleWhen || !driver.options?.some(option => option.value === rule.value)) {
          throw new TypeError('Invalid conditional input for formula ' + entry.id);
        }
      }
      const sample = Object.freeze({
        inputs: Object.freeze({...entry.sample.inputs}),
        expected: Array.isArray(entry.sample.expected) ? Object.freeze([...entry.sample.expected]) : entry.sample.expected
      });
      return Object.freeze({...entry, fields: Object.freeze(clean), sample});
    }

    /** Apply one field's allowlist or numeric limits; reject coercive JS values.
     * The tight raw decimal check prevents blank strings/Boolean/hex from becoming valid numbers.
     */
    #input(field, raw) {
      if (!Object.hasOwn(raw, field.key)) throw new TypeError(field.label + ' is required.');
      const value = raw[field.key];
      if (field.options) {
        if (!field.options.some(option => option.value === value)) throw new RangeError('Choose a value for ' + field.label + '.');
        return value;
      }
      if (typeof value !== 'number' && (typeof value !== 'string' || value.length > 50 ||
          !VesaFormulaEngine.#decimal.test(value.trim()))) throw new TypeError('Enter a number for ' + field.label + '.');
      const numeric = Number(value);
      if (!Number.isFinite(numeric) || Math.abs(numeric) > Number.MAX_SAFE_INTEGER ||
          (field.integer && !Number.isSafeInteger(numeric))) {
        throw new RangeError('Enter a valid ' + (field.integer ? 'whole number' : 'number') + ' for ' + field.label + '.');
      }
      if (field.min !== undefined && numeric < field.min) throw new RangeError(field.label + ' must be at least ' + field.min + '.');
      if (field.max !== undefined && numeric > field.max) throw new RangeError(field.label + ' must be at most ' + field.max + '.');
      return numeric;
    }
  }

  if (typeof module === 'object' && module.exports) module.exports = VesaFormulaEngine;
  else global.VesaFormulaEngine = VesaFormulaEngine;
})(globalThis);
