/**
 * Calculator quick desk. Owns transient selection, fields and results only.
 * Calls exported, stateless domain methods; never opens another app's workspace,
 * infers approval, saves entered values or sends them to a service.
 */
(function (global) {
  'use strict';
  const TOOLS = Object.freeze({
    carton: {name:'Carton CBM', glyph:'▱', blurb:'Use the outside dimensions, including the packaging.'},
    fabric: {name:'Fabric booking', glyph:'≋', blurb:'Estimate fabric to book with an allowance added to net usage.'},
    invoice: {name:'Invoice line', glyph:'▤', blurb:'Calculate one line in the currency used for the unit price.'},
    target: {name:'Production target', glyph:'◫', blurb:'See what is left against the target, or how far you are over.'}
  });
  const PRESETS = Object.freeze({
    carton: {length:60,width:40,height:30,count:100,budget:8},
    fabric: {quantity:10000,perPiece:'0.144',allowance:8},
    invoice: {quantity:1000,price:'3.7255'},
    target: {target:2400,good:1930}
  });
  const DIAGRAM = `<svg viewBox="0 0 180 104" class="quick-carton-diagram" aria-hidden="true">
    <path d="M31 37 98 14l50 24-66 24Z" fill="#8bd8be" stroke="#195b58" stroke-width="1.6"/>
    <path d="M31 37v38l51 18V62Z" fill="#42a995" stroke="#195b58" stroke-width="1.6"/>
    <path d="m82 62 66-24v37L82 93Z" fill="#247b75" stroke="#195b58" stroke-width="1.6"/>
    <path d="m60 27 52 23v12" fill="none" stroke="#ffdc8a" stroke-width="5"/>
    <g fill="currentColor" font-weight="700" font-size="13"><text x="56" y="20">W</text><text x="153" y="61">H</text><text x="117" y="98">L</text></g>
  </svg>`;

  class VesaQuickDesk {
    #root;
    #tool = 'carton';
    #reverse = false;
    #serial = 0;
    #form;
    #results;
    #errors;
    #rows;

    /** The controller mounts once on the optional container. Missing modules leave the old catalogue usable. */
    constructor(root) { this.#root = root; }

    mount() {
      this.#root.innerHTML = `<header class="quick-desk-head"><div><p>VESA · QUICK TOOLS</p>
        <h2 id="quickDeskTitle">Everyday calculations</h2></div><a href="#formulaCatalogueTitle">All 80 formulas ↓</a></header>
        <div class="quick-picks" role="group" aria-label="Choose a quick calculation">${Object.entries(TOOLS).map(([key, tool]) =>
          `<button type="button" data-quick-tool="${key}" aria-pressed="false"><span aria-hidden="true">${tool.glyph}</span>${tool.name}</button>`).join('')}</div>
        <div class="quick-work"></div>`;
      this.#root.addEventListener('click', event => this.#click(event));
      this.#root.addEventListener('input', () => this.#clearResult());
      this.#root.addEventListener('change', () => this.#clearResult());
      this.#root.addEventListener('submit', event => { event.preventDefault(); this.#calculate(); });
      this.#render();
      this.#root.hidden = false;
    }

    /** Dispatch supported controls only. Changing tools or solve direction deliberately clears old values. */
    #click(event) {
      const button = event.target.closest('button');
      if (!button || button.type === 'submit') return;
      if (button.dataset.quickTool && button.dataset.quickTool !== this.#tool) {
        this.#tool = button.dataset.quickTool;
        this.#reverse = false;
        this.#render();
        return;
      }
      const action = button.dataset.quickAction;
      if (action === 'example') this.#example();
      if (action === 'add' && this.#rows.children.length < 10) {
        this.#addRow().querySelector('input').focus();
        this.#syncAdd();
        this.#clearResult();
      }
      if (action === 'remove') {
        button.closest('fieldset').remove();
        this.#syncAdd();
        this.#clearResult();
        this.#root.querySelector('[data-quick-action="add"]').focus();
      }
      if (action === 'reverse') {
        this.#reverse = !this.#reverse;
        this.#render();
        this.#root.querySelector('[data-quick-action="reverse"]').focus();
      }
      if (action === 'reset') {
        this.#render();
        this.#form.querySelector('input').focus();
      }
    }

    #field(name, label, unit='', whole=false) {
      return `<label><span>${label}</span><span class="quick-field"><input name="${name}" type="number" min="0"
        step="${whole ? '1' : 'any'}" inputmode="${whole ? 'numeric' : 'decimal'}" required>
        ${unit ? `<span aria-hidden="true">${unit}</span>` : ''}</span></label>`;
    }

    #methods() {
      const {carton, fabric, invoice, target} = TOOLS;
      if (this.#tool === 'carton') return `
        <header class="quick-carton-head"><div><h3>${carton.name}</h3><p>${carton.blurb}</p>
          <button class="quick-minor" type="button" data-quick-action="reverse" aria-pressed="${this.#reverse}">${this.#reverse ? 'Use total CBM' : 'Use carton limit'}</button>
        </div>${DIAGRAM}</header>
        ${this.#reverse ? `<div class="quick-budget">${this.#field('budget','Available volume','m³')}</div>` : ''}
        <div class="quick-rows"></div>
        ${this.#reverse ? '' : '<button class="quick-minor" type="button" data-quick-action="add">+ Add carton size</button>'}`;
      if (this.#tool === 'fabric') return `<h3>${fabric.name}</h3><p>${fabric.blurb}</p><div class="quick-fields">
        ${this.#field('quantity','Order quantity','pcs',true)}${this.#field('perPiece','Net usage per piece','kg')}
        ${this.#field('allowance','Add-on allowance','%')}</div>`;
      if (this.#tool === 'invoice') return `<h3>${invoice.name}</h3><p>${invoice.blurb}</p><div class="quick-fields">
        ${this.#field('quantity','Quantity','pcs',true)}${this.#field('price','Unit price')}
        <label><span>Rounding</span><select name="rounding"><option value="line-half-up-2">Nearest 0.01</option><option value="line-down-2">Round down</option></select></label></div>`;
      return `<h3>${target.name}</h3><p>${target.blurb}</p><div class="quick-fields">
        ${this.#field('target','Target quantity','pcs',true)}${this.#field('good','Good pieces made','pcs',true)}</div>`;
    }

    #render() {
      for (const button of this.#root.querySelectorAll('[data-quick-tool]')) {
        button.setAttribute('aria-pressed', String(button.dataset.quickTool === this.#tool));
      }
      this.#root.querySelector('.quick-work').innerHTML = `
        <form class="quick-form" novalidate autocomplete="off">
          ${this.#methods()}
          <div class="quick-actions"><button class="quick-calc" type="submit">Calculate</button>
            <button class="quick-minor" type="button" data-quick-action="example">Try example</button>
            <button class="quick-minor" type="button" data-quick-action="reset">Clear</button></div>
          <p class="quick-error" role="alert" hidden></p>
        </form><div class="quick-result" role="status" aria-live="polite" aria-atomic="true"></div>`;
      this.#form = this.#root.querySelector('form');
      this.#rows = this.#root.querySelector('.quick-rows');
      this.#results = this.#root.querySelector('.quick-result');
      this.#errors = this.#root.querySelector('.quick-error');
      this.#serial = 0;
      if (this.#rows) this.#addRow();
      this.#clearResult();
    }

    #addRow() {
      const index = ++this.#serial;
      const row = document.createElement('fieldset');
      row.className = 'quick-row';
      row.innerHTML = `<legend>Carton size ${index}</legend><div class="quick-fields">
        ${this.#field('length','Length')}
        ${this.#field('width','Width')}
        ${this.#field('height','Height')}
        <label><span>Unit (L/W/H)</span><select name="unit"><option>cm</option><option>mm</option><option>in</option><option>m</option></select></label>
        ${this.#reverse ? '' : this.#field('count','Cartons','ctns',true)}
        </div>${index === 1 ? '' : '<button class="quick-minor" type="button" data-quick-action="remove">Remove size</button>'}`;
      this.#rows.append(row);
      return row;
    }

    #syncAdd() {
      const add = this.#root.querySelector('[data-quick-action="add"]');
      if (add) add.disabled = this.#rows.children.length >= 10;
    }

    #example() {
      this.#render();
      for (const [key, value] of Object.entries(PRESETS[this.#tool])) {
        const control = this.#form.elements.namedItem(key);
        if (control) control.value = String(value);
      }
      this.#calculate();
    }

    #clearResult() {
      for (const field of this.#form.querySelectorAll('[aria-invalid]')) field.removeAttribute('aria-invalid');
      this.#errors.hidden = true;
      this.#errors.textContent = '';
      this.#results.innerHTML = '<span>RESULT</span><p class="quick-empty">Enter values or try the example.</p>';
    }

    /** Volume-only calculation with explicit per-row units. No physical loadability or freight charge is inferred. */
    #cartonResult(data) {
      const volumes = [...this.#rows.children].map(row => {
        const value = key => row.querySelector(`[name="${key}"]`).value;
        return global.VesaCartonMath.volume(Number(value('length')),Number(value('width')),Number(value('height')),value('unit'));
      });
      if (volumes.some(value => !Number.isFinite(value) || value <= 0)) return null;
      if (this.#reverse) {
        const ratio = Number(data.get('budget')) / volumes[0];
        const count = Math.floor(ratio + Math.min(1e-12, Math.abs(ratio)*Number.EPSILON));
        if (!Number.isSafeInteger(count)) return null;
        return ['Max cartons by volume',String(count),'ctns','Volume only. Does not check fit, stacking or weight.'];
      }
      const total = volumes.reduce((sum,value,index) =>
        sum + value * Number(this.#rows.children[index].querySelector('[name="count"]').value),0);
      if (!Number.isFinite(total)) return null;
      const parts = volumes.map((value,i) => [`Size ${this.#rows.children[i].querySelector('legend').textContent.split(' ').at(-1)}`, `${this.#volumeText(value)} m³/carton`]);
      return ['Total volume',this.#volumeText(total),'m³','L × W × H × cartons, all lengths converted to metres.',parts];
    }

    #volumeText(value) {
      return value > 0 && (value < .000001 || value >= 1e12) ? value.toExponential(3)
        : new Intl.NumberFormat('en',{maximumFractionDigits:6}).format(value);
    }

    #domainResult(data) {
      const v = key => data.get(key);
      if (this.#tool === 'carton') return this.#cartonResult(data);
      if (this.#tool === 'fabric') {
        const amount = global.VesaFabricEngine.estimateDemand(+v('quantity'),v('perPiece'),v('allowance'),'half-up-4');
        return amount == null ? null : ['Estimated fabric to book',global.VesaFabricEngine.qty(amount),'kg','Pieces × kg/pc × (1 + allowance %). Does not use a true-loss yield basis.'];
      }
      if (this.#tool === 'invoice') {
        const amount = global.VesaShipmentEngine.lineAmount(+v('quantity'),v('price'),v('rounding'));
        return amount == null ? null : ['Line value',global.VesaShipmentEngine.display(amount,2),'','Quantity × unit price, before any taxes or additional charges.'];
      }
      const balance = global.VesaProductionWipBalance.targetBalance(+v('target'),+v('good'));
      const achieved = +v('target') > 0 ? (+v('good') / +v('target')) * 100 : null;
      return [balance < 0 ? 'Above target' : 'Still to make',String(Math.abs(balance)),'pcs',achieved === null
        ? 'No achievement percentage when target is zero.' : `${new Intl.NumberFormat('en',{maximumFractionDigits:1}).format(achieved)}% of target.`,null,achieved];
    }

    /** Validate every displayed field; on rejection remove stale outputs and focus the bad input. */
    #calculate() {
      this.#clearResult();
      const fields = [...this.#form.querySelectorAll('input')];
      const positive = new Set(['length','width','height','count','budget','quantity','perPiece','price']);
      const invalid = fields.find(field => {
        const n = field.valueAsNumber;
        return !field.validity.valid || !Number.isFinite(n) || n > 1e9 ||
          (field.step === '1' && !Number.isSafeInteger(n)) || (positive.has(field.name) && n <= 0);
      });
      if (invalid) {
        this.#errors.textContent = 'Check the highlighted field. Enter a valid number in the displayed unit.';
        this.#errors.hidden = false;
        invalid.setAttribute('aria-invalid','true');
        invalid.focus();
        return;
      }
      let result;
      try { result = this.#domainResult(new FormData(this.#form)); } catch { result = null; }
      if (!result) {
        this.#errors.textContent = 'These values are outside the supported range. Check quantity, allowance and decimal precision.';
        this.#errors.hidden = false;
        return;
      }
      const [label,value,unit,note,parts,achieved] = result;
      const make = (tag,text,cls) => {
        const element = document.createElement(tag);
        if (cls) element.className = cls;
        element.textContent = text;
        return element;
      };
      this.#results.replaceChildren(make('span',label),make('strong',`${value} ${unit}`.trim()),make('p',note));
      if (Number.isFinite(achieved)) {
        const meter = make('progress','','quick-progress');
        meter.max = 100;
        meter.value = Math.min(100,achieved);
        meter.setAttribute('aria-label','Progress toward target');
        this.#results.append(meter);
      }
      if (parts?.length) {
        const list = make('dl','','quick-parts');
        for (const [label,text] of parts) list.append(make('dt',label),make('dd',text));
        this.#results.append(list);
      }
    }
  }

  const root = document.getElementById('quickDesk');
  if (root && global.VesaCartonMath && global.VesaFabricEngine && global.VesaShipmentEngine &&
    global.VesaProductionStageFlow && global.VesaProductionWipBalance) new VesaQuickDesk(root).mount();
})(globalThis);
