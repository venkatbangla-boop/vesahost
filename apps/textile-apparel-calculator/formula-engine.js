/**
 * Standalone formula execution boundary. The catalogue owns domain math and
 * assumptions; this module owns registration, decimal validation and normalized
 * result contracts. It never touches the DOM, network, account or saved data.
 * Browser access: new VesaFormulaEngine(definitions); Node: require this file.
 */
(function registerFormulaEngine(global) {
  'use strict';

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
