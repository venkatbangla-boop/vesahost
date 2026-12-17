/**
 * Apparel calculator domain catalogue (IDs 41–80). Used read-only by the
 * calculator engine in browsers and Node. This module owns numerical models,
 * units, assumptions, validation beyond scalar ranges, and reference cases;
 * it never owns DOM state, persistence, test certification, or acceptance limits.
 */
(function (root) {
  'use strict';

  const SOURCES = Object.freeze({
    aatcc: 'https://www.aatcc.org/testing/standards',
    skew: 'https://members.aatcc.org/store/tm179/577/',
    colour: 'https://hajim.rochester.edu/ece/sites/gsharma/ciede2000/',
    cmc: 'https://www.iso.org/standard/51385.html',
    air: 'https://store.astm.org/d0737-18.html',
    burst: 'https://store.astm.org/standards/d3786',
    seam: 'https://store.astm.org/standards/d1683',
    marker: 'https://cbseacademic.nic.in/web_material/Curriculum19/SQP_BP_XII/776-GARMENT_CONSTRUCTION/776-Garment%20Construction.pdf#page=12',
    thread: 'https://www.coats.com/en/info-hub/thread-consumption-guide/',
    time: 'https://www.ilo.org/media/420056/download',
    points: 'https://store.astm.org/standards/d5430',
    capability: 'https://www.itl.nist.gov/div898/handbook/pmc/section1/pmc16.htm',
    mill: 'https://bureau-industrial-transformation.jrc.ec.europa.eu/reference/textiles-industry'
  });
  // Coats reference factors at 7 stitches/cm, not general sewing standards.
  // Unsupported constructions require a measured factor, so no nearest-stitch substitution occurs.
  const THREAD_PRESETS = Object.freeze({ '301': 2.5, '401': 5.5, '504': 14, '512': 18, '406': 18, '602': 25 });
  const GROUPS = Object.freeze({
    lab: 'Testing & lab',
    cutting: 'Pattern, marker & cutting',
    sewing: 'Sewing, trims & embellishment',
    IE: 'Industrial engineering & production',
    quality: 'Factory quality, costing & mill performance'
  });

  /**
   * Implements colour difference from CIELAB pairs. Stateless and asymmetric
   * for CMC, which always uses the reference for perceptual scale weights.
   * CIEDE2000 is computed with unit factors (1:1:1) and returns a finite scalar.
   * The caller validates CIELAB input ranges; this model assigns no pass/fail.
   */
  class ColourDifference {
    /** Convert polar hue into the standard [0, 360) degree interval. */
    static hue(a, b) { return (Math.atan2(b, a) * 180 / Math.PI + 360) % 360; }

    /** Convert degrees for JS trig, whose inputs are consistently radians. */
    static radians(degrees) { return degrees * Math.PI / 180; }

    /**
     * Calculate CMC(l:c) under ISO 105-J03 family convention. Magnitudes
     * and weights are dimensionless; floating cancellation at zero hue difference
     * is clamped without changing genuine non-zero differences.
     */
    static cmc(v, lightness) {
      const c1 = Math.hypot(v.a1, v.b1);
      const c2 = Math.hypot(v.a2, v.b2);
      const h1 = this.hue(v.a1, v.b1);
      const dC = c2 - c1;
      const dH2 = Math.max(0, (v.a2 - v.a1) ** 2 + (v.b2 - v.b1) ** 2 - dC ** 2);
      const SL = v.L1 < 16 ? 0.511 : (0.040975 * v.L1) / (1 + 0.01765 * v.L1);
      const SC = (0.0638 * c1) / (1 + 0.0131 * c1) + 0.638;
      const f = Math.sqrt(c1 ** 4 / (c1 ** 4 + 1900));
      const t = h1 >= 164 && h1 <= 345
        ? 0.56 + Math.abs(0.2 * Math.cos(this.radians(h1 + 168)))
        : 0.36 + Math.abs(0.4 * Math.cos(this.radians(h1 + 35)));
      const SH = SC * (f * t + 1 - f);
      return Math.hypot((v.L2 - v.L1) / (lightness * SL), dC / SC, Math.sqrt(dH2) / SH);
    }

    /**
     * Calculate CIEDE2000 with explicit zero-chroma and wrap-around branches.
     * Uses Sharma, Wu & Dalal supplemental test pairs for verification.
     */
    static ciede2000(v) {
      const rad = ColourDifference.radians;
      const meanC = (Math.hypot(v.a1, v.b1) + Math.hypot(v.a2, v.b2)) / 2;
      const t25 = 25 ** 7;
      const g = (1 - Math.sqrt((meanC ** 7) / (meanC ** 7 + t25))) / 2;
      const a1 = (1 + g) * v.a1;
      const a2 = (1 + g) * v.a2;
      const c1 = Math.hypot(a1, v.b1);
      const c2 = Math.hypot(a2, v.b2);
      const h1 = c1 === 0 ? 0 : this.hue(a1, v.b1);
      const h2 = c2 === 0 ? 0 : this.hue(a2, v.b2);
      const noChroma = c1 * c2 === 0;
      const rawH = h2 - h1;
      const halfTurn = Math.abs(Math.abs(rawH) - 180) < 1e-12;
      const deltaHue = noChroma ? 0 : Math.abs(rawH) <= 180 || halfTurn
        ? rawH : rawH > 180 ? rawH - 360 : rawH + 360;
      const dH = 2 * Math.sqrt(c1 * c2) * Math.sin(rad(deltaHue / 2));
      const sumHue = h1 + h2;
      const hue = noChroma ? sumHue : Math.abs(rawH) <= 180 || halfTurn
        ? sumHue / 2 : (sumHue < 360 ? sumHue + 360 : sumHue - 360) / 2;
      const L = (v.L1 + v.L2) / 2;
      const C = (c1 + c2) / 2;
      const T = 1 - 0.17 * Math.cos(rad(hue - 30)) + 0.24 * Math.cos(rad(2 * hue))
        + 0.32 * Math.cos(rad(3 * hue + 6)) - 0.20 * Math.cos(rad(4 * hue - 63));
      const SL = 1 + (0.015 * (L - 50) ** 2) / Math.sqrt(20 + (L - 50) ** 2);
      const SC = 1 + 0.045 * C;
      const SH = 1 + 0.015 * C * T;
      const RT = -2 * Math.sqrt(C ** 7 / (C ** 7 + t25))
        * Math.sin(rad(60 * Math.exp(-(((hue - 275) / 25) ** 2))));
      const light = (v.L2 - v.L1) / SL;
      const chroma = (c2 - c1) / SC;
      const huePart = dH / SH;
      return Math.sqrt(Math.max(0, light ** 2 + chroma ** 2 + huePart ** 2 + RT * chroma * huePart));
    }
  }

  /**
   * Registry and business-rule owner for apparel and factory models.
   * Construction builds immutable public descriptors; operation closures
   * reference class-owned numerical helpers, with no writable shared state.
   */
  class ApparelModels {
    /** Numeric field with a bounded display domain; signs are opt-in via min. */
    static field(key, label, unit = '', min = 0, max = 1e9) {
      return Object.freeze({ key, label, ...(unit ? { unit } : {}), min, max });
    }

    /** Strictly positive field; avoids meaningless zero denominator inputs. */
    static positive(key, label, unit = '', max = 1e9) {
      return this.field(key, label, unit, 0.000001, max);
    }

    /** Count field with integer constraint and an optional zero lower bound. */
    static count(key, label, min = 1) {
      return Object.freeze({ key, label, min, max: 1e9, integer: true });
    }

    /** Closed enum; callers must use the exact string option values. */
    static choice(key, label, values) {
      return Object.freeze({ key, label, options: Object.freeze(values.map(([value, label]) => Object.freeze({ value, label }))) });
    }

    /** Build one immutable public descriptor from explicit UI and test metadata. */
    static record(id, title, group, mode, description, formula, fields, calculate, inputs, expected, source) {
      return Object.freeze({
        id, title, group, mode, description, formula, source, fields: Object.freeze(fields), calculate,
        sample: Object.freeze({ inputs: Object.freeze(inputs), expected: Array.isArray(expected) ? Object.freeze(expected) : expected })
      });
    }

    /** Reject incoherent relationships that a scalar field validator cannot detect. */
    static require(condition, message) { if (!condition) throw new RangeError(message); }

    /** Record a typed result; presentation formatting is kept outside the domain. */
    static out(value, unit, label) { return label ? { value, unit, label } : { value, unit }; }

    /**
     * Compile the five independent process sections into the contiguous public
     * ID range. Domain formulas keep unit conversions visible to the caller.
     */
    static describe() {
      return Object.freeze([
        ...this.lab(), ...this.cutting(), ...this.sewing(), ...this.industrial(), ...this.quality()
      ]);
    }

    /** Return test-reading models 41–48 with explicit comparable method bases. */
    static lab() {
      const P = this.positive.bind(this), F = this.field.bind(this), Q = this.choice.bind(this);
      const R = this.record.bind(this), O = this.out.bind(this), B = this.require.bind(this), G = GROUPS.lab;

      return [
        R(41, 'Wash dimensional change', G, 'quick', 'Use the same laid-flat measurement points before and after the wash. Negative is shrinkage; positive is growth.', '100 × (after − before) ÷ before, each direction',
          [P('lb','Length before','cm'), P('la','Length after','cm'), P('wb','Width before','cm'), P('wa','Width after','cm')],
          v => [O(100*(v.la-v.lb)/v.lb,'%','Length change'), O(100*(v.wa-v.wb)/v.wb,'%','Width change')], {lb:50,la:48,wb:40,wa:39},[-4,-2.5],SOURCES.aatcc),
        R(42, 'Skew / spirality', G, 'advanced', 'Choose geometry before entering measurements. In offset mode, enter a signed sideways displacement and a positive reference span. In diagonal mode, measure AC and BD using the points prescribed by the selected test method. Acceptance limits come from the buyer.', 'Offset: 100 × signed offset ÷ span; diagonal: 200 × (AC − BD) ÷ (AC + BD)',
          [Q('method','Measurement geometry',[['offset','Signed sideways offset ÷ reference span'],['diagonal','Paired diagonals AC and BD']]),F('a','A: signed offset or diagonal AC','cm',-1e5,1e5),P('b','B: reference span or diagonal BD','cm',1e5)],
          v => {B(v.method!=='diagonal'||v.a>0,'Diagonal AC must be positive.'); return O(v.method==='offset'?100*v.a/v.b:200*(v.a-v.b)/(v.a+v.b),'%');}, {method:'diagonal',a:10.5,b:9.5},10,SOURCES.skew),
        R(43, 'Stretch at stated load', G, 'quick', 'Report the applied load and method with the result. Repeat separately for each fabric direction.', '100 × (loaded length − original length) ÷ original length',
          [P('base','Original gauge length','cm'),P('loaded','Loaded length','cm'),P('load','Applied load','N')],
          v => {B(v.loaded>=v.base,'Loaded length must be at least the original length.');return O(100*(v.loaded-v.base)/v.base,'%');}, {base:10,loaded:13,load:10},30,SOURCES.aatcc),
        R(44, 'Stretch recovery and growth', G, 'quick', 'Compare lengths after the same recovery interval and at equivalent measurement points. Negative growth means the relaxed sample became shorter.', 'Recovery % = 100 × (loaded − relaxed) ÷ (loaded − original); growth % = 100 × (relaxed − original) ÷ original',
          [P('base','Original length','cm'),P('peak','Stretched length','cm'),P('relaxed','Relaxed length','cm')],
          v => {B(v.peak>v.base&&v.relaxed<=v.peak,'Stretched length must exceed the original and be at least the relaxed length.');return [O(100*(v.peak-v.relaxed)/(v.peak-v.base),'%','Recovery'),O(100*(v.relaxed-v.base)/v.base,'%','Growth')];}, {base:10,peak:15,relaxed:11},[80,10],SOURCES.aatcc),
        R(45, 'Shade difference ΔE', G, 'advanced', 'Use matching illuminant and observer settings. CMC uses the reference colour first; CIEDE2000 uses unit factors. Apply the buyer’s own tolerance, never a built-in pass limit.', 'Select CIEDE2000 (1:1:1) or CMC (2:1 / 1:1) with the two CIELAB triples',
          [Q('method','Colour-difference method',[['de2000','CIEDE2000 (1:1:1)'],['cmc21','CMC (2:1)'],['cmc11','CMC (1:1)']]),F('L1','Reference L*','',0,100),F('a1','Reference a*','',-500,500),F('b1','Reference b*','',-500,500),F('L2','Sample L*','',0,100),F('a2','Sample a*','',-500,500),F('b2','Sample b*','',-500,500)],
          v => O(v.method==='de2000'?ColourDifference.ciede2000(v):ColourDifference.cmc(v,v.method==='cmc21'?2:1),'ΔE'), {method:'de2000',L1:50,a1:2.6772,b1:-79.7751,L2:50,a2:0,b2:-82.7485},2.0424596801565738,SOURCES.colour),
        R(46, 'Air permeability', G, 'quick', 'Normalize a measured volumetric airflow at the applicable test pressure. A flow result from a different pressure setting is not directly comparable.', 'Airflow (L/min) ÷ 60 ÷ [area in cm² ÷ 10,000]',
          [F('flow','Measured airflow','L/min'),P('area','Test area','cm²'),P('pressure','Test pressure difference','Pa')],
          v => O(v.flow*1e4/(60*v.area),'L/(s·m²)'), {flow:12,area:20,pressure:125},100,SOURCES.air),
        R(47, 'Bursting strength correction', G, 'quick', 'Only use where the selected method requires diaphragm pressure correction and the instrument has not already applied it.', 'Raw burst pressure − diaphragm pressure at the relevant distension',
          [P('raw','Uncorrected burst pressure','kPa'),F('correction','Diaphragm pressure','kPa')],
          v => {B(v.raw>=v.correction,'Diaphragm pressure cannot exceed the uncorrected pressure.');return O(v.raw-v.correction,'kPa');}, {raw:340,correction:35},305,SOURCES.burst),
        R(48, 'Seam efficiency', G, 'quick', 'Compare the same fabric direction and compatible test conditions. This calculation does not classify the failure mode.', '100 × sewn-seam breaking force ÷ unseamed fabric breaking force',
          [F('seam','Sewn-seam breaking force','N'),P('fabric','Unseamed fabric breaking force','N')],
          v => O(100*v.seam/v.fabric,'%'), {seam:280,fabric:400},70,SOURCES.seam)
      ];
    }

    /** Return apparel pattern and cutting estimators, IDs 49–56. */
    static cutting() {
      const P = this.positive.bind(this), F = this.field.bind(this), N = this.count.bind(this), Q = this.choice.bind(this);
      const R = this.record.bind(this), O = this.out.bind(this), B = this.require.bind(this), G = GROUPS.cutting;
      return [
        R(49, 'Reverse shrinkage / cut size', G, 'quick', 'Positive shrinkage means the material gets smaller; a negative value models growth. Result excludes seam allowances.', 'Required finished measurement ÷ (1 − shrinkage % ÷ 100)',
          [P('target','Required finished measurement','cm'),F('shrink','Tested shrinkage','%',-99,99)],
          v => O(v.target/(1-v.shrink/100),'cm'), {target:50,shrink:5},52.631578947368425,SOURCES.aatcc),
        R(50, 'Pattern grading step', G, 'quick', 'Enter the signed change for one step to the next larger size from the approved grade rule. Use positive steps for larger sizes and negative steps for smaller sizes. If the increment changes between sizes, calculate those intervals separately.', 'Base POM + grade increment × signed steps',
          [P('base','Base point of measure','cm'),F('inc','Change for one step up','cm',-1000,1000),Object.freeze({key:'steps',label:'Size steps (+ larger, − smaller)',min:-50,max:50,integer:true})],
          v => {const y=v.base+v.inc*v.steps;B(y>0,'That grade rule produces a non-positive physical measurement.');return O(y,'cm');}, {base:50,inc:2,steps:2},54,SOURCES.marker),
        R(51, 'Marker efficiency', G, 'quick', 'Use actual total placed pattern area including all garments in the marker. Marker width must be the width used by that marker.', '100 × total placed pattern area ÷ (marker length × marker width)',
          [P('area','Placed pattern area','m²'),P('length','Marker length','m'),P('width','Marker width','m')],
          v => {B(v.area<=v.length*v.width,'Placed area cannot exceed marker area.');return O(100*v.area/(v.length*v.width),'%');}, {area:6,length:5,width:1.5},80,SOURCES.marker),
        R(52, 'Marker comparison', G, 'advanced', 'Compare the same usable width, lay constraints and size mix. A positive value means proposed marker B uses less fabric than A.', '(A marker length ÷ A sets) − (B marker length ÷ B sets), then × cost per metre',
          [P('aLen','Current marker A length','m'),N('aSets','Garment sets in A'),P('bLen','Proposed marker B length','m'),N('bSets','Garment sets in B'),F('price','Fabric price per metre','currency/m')],
          v => {const d=v.aLen/v.aSets-v.bLen/v.bSets;return [O(d,'m/pc','Fabric saved'),O(d*v.price,'currency/pc','Cost saved')];}, {aLen:9,aSets:6,bLen:8.4,bSets:6,price:4},[0.1,0.4],SOURCES.marker),
        R(53, 'Woven marker consumption', G, 'quick', 'Full sets only. The planned width and size mix are upstream marker inputs and must match the order you apply the result to.', 'Marker length ÷ complete garment sets; metres ÷ 0.9144 gives yards',
          [P('length','Usable marker length','m'),N('sets','Whole garment sets')],
          v => [O(v.length/v.sets,'m/pc','Metres per garment'),O(v.length/v.sets/0.9144,'yd/pc','Yards per garment')], {length:9.144,sets:10},[0.9144,1],SOURCES.marker),
        R(54, 'Knit cut-area consumption', G, 'quick', 'Calculate one fabric component at a time: body, rib, contrast or lining. Add the approved cut areas of all pieces for that fabric in one garment, then enter the GSM for that same fabric.', 'Cut area in m² × GSM = grams per garment',
          [P('area','Total cut area for this fabric per garment','m²'),P('gsm','Measured GSM of this fabric','g/m²')],
          v => O(v.area*v.gsm,'g/pc'), {area:0.8,gsm:180},144,'https://store.astm.org/standards/d3776d3776m'),
        R(55, 'Lay-length requirement', G, 'advanced', 'Enter the combined end allowance across both ends and expected splice allowance per ply. Same marker and allowances apply to every ply.', '(Marker + combined end allowance + splice allowance) × valid plies',
          [P('length','Marker length','m'),F('ends','Combined end allowance per ply','m'),F('splice','Splice allowance per ply','m'),N('plies','Valid plies')],
          v => O((v.length+v.ends+v.splice)*v.plies,'m'), {length:5,ends:0.08,splice:0.02,plies:20},102,SOURCES.marker),
        R(56, 'Net-to-gross fabric', G, 'quick', 'Material loss is a fraction of gross input. Booking buffer is extra calculated on net demand. Select one; they give different answers.', 'True loss: net ÷ (1 − % ÷ 100); extra booking buffer: net × (1 + % ÷ 100)',
          [Q('basis','Allowance basis',[['loss','Material loss (% of gross input)'],['buffer','Booking buffer (% of net need)']]),P('net','Net fabric need before allowance','kg'),F('rate','Rate for the selected allowance','%',0,999)],
          v => {B(v.basis!=='loss'||v.rate<100,'A material loss percentage must be below 100.');return O(v.basis==='loss'?v.net/(1-v.rate/100):v.net*(1+v.rate/100),'kg');}, {net:95,rate:5,basis:'loss'},100,SOURCES.marker)
      ];
    }

    /** Return stitch, trim and embellishment material models, IDs 57–64. */
    static sewing() {
      const P = this.positive.bind(this), F = this.field.bind(this), N = this.count.bind(this), Q = this.choice.bind(this);
      const R = this.record.bind(this), O = this.out.bind(this), B = this.require.bind(this), G = GROUPS.sewing;
      return [
        R(57, 'Sewing thread per garment', G, 'quick', 'Enter a measured factor, or enter 0 for the Coats reference at 7 stitches/cm (about 18 SPI). Reference ratios are indicative minimums. Thickness and setup change thread use; calculate each construction/colour separately.', 'Seam length × selected or verified thread factor × (1 + extra % ÷ 100)',
          [Q('stitch','Stitch construction',[['301','301 lockstitch'],['401','401 chainstitch'],['504','504 three-thread overlock'],['512','512 four-thread mock safety stitch'],['406','406 three-thread coverstitch'],['602','602 four-thread coverstitch'],['other','Other stitch (measured factor required)']]),P('length','Total seam length','m'),F('factor','Measured factor (0 uses reference)','m/m',0,1000),F('extra','Wastage allowance','%',0,999)],
          v => {const f=v.factor||THREAD_PRESETS[v.stitch]; B(f>0,'Enter a measured factor for this construction.');return O(v.length*f*(1+v.extra/100),'m/pc',v.factor?'Thread per garment · measured factor':'Thread per garment · Coats reference');}, {stitch:'301',length:4,factor:0,extra:10},11,SOURCES.thread),
        R(58, 'Thread cone requirement', G, 'quick', 'Calculate separately for each thread type, shade and needle/looper allocation if different. Enter usable metres after any known cone residual.', 'Round up (total required thread length ÷ usable length per cone)',
          [F('length','Required thread length','m'),P('cone','Usable length per cone','m')],
          v => O(Math.ceil(v.length/v.cone),'cones'), {length:10500,cone:5000},3,SOURCES.thread),
        R(59, 'Stitch density conversion', G, 'quick', 'Stitches per inch and per centimetre express the same density. For a fractional result, machine adjustment remains a separate operation.', 'SPI ÷ 2.54 = stitches/cm; stitches/cm × 2.54 = SPI',
          [P('count','Stitch density','',1000),Q('direction','Convert from',[['spi','Stitches per inch'],['cm','Stitches per centimetre']])],
          v => v.direction==='spi'?O(v.count/2.54,'stitches/cm'):O(v.count*2.54,'stitches/in'), {count:12.7,direction:'spi'},5,SOURCES.thread),
        R(60, 'Continuous elastic cut length', G, 'quick', 'The relaxed closed loop length excludes hidden overlap. If attached while stretched, enter the stretched seam length measured along the stitch line.', 'Cut length = relaxed loop + join overlap; attachment ratio = seam length ÷ relaxed loop',
          [P('relaxed','Required relaxed loop','cm'),F('overlap','Join overlap','cm'),P('attachment','Attachment seam length','cm')],
          v => [O(v.relaxed+v.overlap,'cm','Cut length'),O(v.attachment/v.relaxed,'×','Attachment ratio')], {relaxed:60,overlap:2,attachment:75},[62,1.25],SOURCES.thread),
        R(61, 'Bias binding yield', G, 'quick', 'Use usable cuttable area and the actual cut-strip width, before folding. Yield percentage accounts for diagonal edge trimming and joins. Does not generate a cutting layout.', 'Usable area ÷ strip width in metres × layout/join yield',
          [P('area','Usable fabric area','m²'),P('strip','Unfolded cut-strip width','cm'),P('yield','Estimated usable yield','%',100)],
          v => O((v.area/(v.strip/100))*(v.yield/100),'m'), {area:2,strip:4,yield:85},42.5,SOURCES.marker),
        R(62, 'Fusible interlining consumption', G, 'quick', 'Total pattern area includes all fusible pieces per garment. Use actual usable width and expected interlining lay efficiency, not the shell marker’s efficiency automatically.', 'Fusible area per garment ÷ (usable width × lay efficiency fraction)',
          [P('area','Fusible pattern area per garment','m²'),P('width','Usable interlining width','m'),P('eff','Fusible lay efficiency','%',100)],
          v => O(v.area/(v.width*v.eff/100),'m/pc'), {area:0.6,width:1,eff:75},0.8,SOURCES.marker),
        R(63, 'Embroidery run time', G, 'advanced', 'Enter pieces and active heads to get the number of batches first. Add stitches per design and effective stitch speed for the runtime estimate. Add handling minutes per batch if known; count trim or colour-change downtime in speed or handling, not both.', 'Round up(pieces ÷ active heads) × (design stitches ÷ effective stitches/min + handling min/batch)',
          [N('pcs','Pieces to embroider'),N('heads','Active heads running the same design'),N('stitches','Stitches per design'),P('spm','Effective stitch speed','stitches/min'),F('handling','Handling per batch','min')],
          v => O(Math.ceil(v.pcs/v.heads)*(v.stitches/v.spm+v.handling),'min'), {pcs:21,heads:10,stitches:6000,spm:600,handling:2},36,SOURCES.time),
        R(64, 'Print paste requirement', G, 'quick', 'Use actual ink-covered area and measured wet deposit. For different inks or deposit weights calculate each layer separately and sum the results.', 'Printed area per repeat × measured wet paste deposit × repeats ÷ 1000',
          [P('area','Ink-covered area per repeat','m²'),P('deposit','Measured wet deposit','g/m²'),N('repeats','Print repeats')],
          v => O(v.area*v.deposit*v.repeats/1000,'kg'), {area:0.12,deposit:70,repeats:1000},8.4,SOURCES.mill)
      ];
    }

    /** Return work measurement and production estimates, IDs 65–72. */
    static industrial() {
      const P = this.positive.bind(this), F = this.field.bind(this), N = this.count.bind(this), Q = this.choice.bind(this);
      const R = this.record.bind(this), O = this.out.bind(this), B = this.require.bind(this), G = GROUPS.IE;
      return [
        R(65, 'Time-study standard minutes', G, 'advanced', 'Observed time is already averaged over valid cycles. Allowances may be expressed as a share of basic time or standard time. Choose the study’s convention.', 'Basic minutes = observed × rating fraction; standard = basic × (1 + add-on) or basic ÷ (1 − standard-time share)',
          [P('observed','Average observed time','min'),P('rating','Performance rating','%',300),F('allow','Allowance','%',0,999),Q('basis','Allowance convention',[['basic','Percent of basic time'],['standard','Percent of standard time']])],
          v => {B(v.basis!=='standard'||v.allow<100,'A standard-time allowance must be below 100%.'); const basic=v.observed*v.rating/100;return [O(basic,'min','Basic time'),O(v.basis==='basic'?basic*(1+v.allow/100):basic/(1-v.allow/100),'min','Standard time')];}, {observed:10,rating:90,allow:10,basis:'standard'},[9,10],SOURCES.time),
        R(66, 'Sewing line efficiency', G, 'quick', 'Use total earned standard minutes across styles; for each style use accepted pieces × its own SMV. Attended operator minutes must cover the same period and staffing scope.', '100 × total earned standard minutes ÷ attended operator minutes',
          [F('earned','Total earned standard minutes','min'),P('attended','Attended operator minutes','min')],
          v => O(100*v.earned/v.attended,'%'), {earned:3600,attended:4800},75,SOURCES.time),
        R(67, 'Shift output target', G, 'quick', 'Available operator minutes already sum each available operator’s time. Output rounds down to whole garments under the stated efficiency and SMV.', 'Round down (available operator minutes × planned efficiency fraction ÷ garment SMV)',
          [P('minutes','Available operator minutes','min'),P('eff','Planned efficiency','%',300),P('smv','Garment SMV','min/pc')],
          v => O(Math.floor(v.minutes*v.eff/100/v.smv),'pcs'), {minutes:4800,eff:75,smv:12},300,SOURCES.time),
        R(68, 'Bottleneck capacity', G, 'advanced', 'Compare up to three required operations. Stations are identical within each operation. Omit optional operation B or C by setting both its cycle and stations to zero. No downtime included.', 'Capacity for each operation = 60 × parallel stations ÷ cycle minutes; bottleneck = minimum capacity',
          [P('aTime','A cycle time','min/pc'),N('aCount','A parallel stations'),F('bTime','B cycle time (0 to omit)','min/pc'),N('bCount','B parallel stations (0 to omit)',0),F('cTime','C cycle time (0 to omit)','min/pc'),N('cCount','C parallel stations (0 to omit)',0)],
          v => {
            B((v.bTime===0)===(v.bCount===0)&&(v.cTime===0)===(v.cCount===0),'For an optional operation enter both a positive time and station count, or zero for both.');
            const capacities=[['A',60*v.aCount/v.aTime]];
            if(v.bTime>0) capacities.push(['B',60*v.bCount/v.bTime]);
            if(v.cTime>0) capacities.push(['C',60*v.cCount/v.cTime]);
            const min=Math.min(...capacities.map(row=>row[1]));
            return [O(min,'pcs/h','Bottleneck: '+capacities.filter(row=>row[1]===min).map(row=>row[0]).join(', ')),...capacities.map(row=>O(row[1],'pcs/h','Operation '+row[0]))];
          }, {aTime:2,aCount:2,bTime:3,bCount:1,cTime:1,cCount:1},[20,60,20,60],SOURCES.time),
        R(69, 'Line balance efficiency', G, 'quick', 'Use total work content per garment and the effective cycle of the limiting station. This is balance, not earned-minute line efficiency.', '100 × total work content ÷ (stations × bottleneck station cycle time)',
          [P('work','Total operation work content','min/pc'),N('stations','Active stations'),P('cycle','Bottleneck station cycle','min/pc')],
          v => {B(v.work<=v.stations*v.cycle+1e-9,'Work content exceeds the total station time implied by these inputs; check the station and cycle basis.');return O(100*v.work/(v.stations*v.cycle),'%');}, {work:14,stations:4,cycle:4},87.5,SOURCES.time),
        R(70, 'Takt time', G, 'quick', 'Use line or process available time after excluded breaks/downtime, not operator-minutes. Demand must correspond to the same period.', 'Net line time ÷ required units',
          [P('time','Net available line time','min'),N('demand','Required units')],
          v => O(v.time/v.demand,'min/pc'), {time:450,demand:300},1.5,SOURCES.time),
        R(71, 'WIP flow time', G, 'quick', 'Uses the observed average inventory and throughput of a stable process boundary. Not a shipment promise or a projection for a changing queue.', 'Average work in process ÷ throughput',
          [F('wip','Average WIP','pcs'),P('throughput','Average throughput','pcs/h')],
          v => O(v.wip/v.throughput,'h'), {wip:300,throughput:60},5,SOURCES.time),
        R(72, 'Direct labour cost per piece', G, 'quick', 'Minute rate and SMV must cover the same labour pool. Enter paid-minute labour cost; the efficiency factor converts standard to paid minutes.', 'Garment SMV × cost per paid minute ÷ efficiency fraction',
          [P('smv','Garment SMV','min/pc'),F('minute','Cost per paid minute','currency/min'),P('eff','Efficiency','%',300)],
          v => O(v.smv*v.minute/(v.eff/100),'currency/pc'), {smv:12,minute:.15,eff:75},2.4,SOURCES.time)
      ];
    }

    /** Return quality normalization, economics and resource metrics, IDs 73–80. */
    static quality() {
      const P = this.positive.bind(this), F = this.field.bind(this), N = this.count.bind(this), Q = this.choice.bind(this);
      const R = this.record.bind(this), O = this.out.bind(this), B = this.require.bind(this), G = GROUPS.quality;
      return [
        R(73, 'DHU vs defective rate', G, 'quick', 'Defects count each finding. Defective garments count each affected garment once, so DHU can exceed 100 while defective rate cannot.', '100 × defects ÷ inspected units; 100 × defective garments ÷ inspected units',
          [N('inspected','Inspected garments'),N('defects','Total defects',0),N('defective','Defective garments',0)],
          v => {
            B(v.defective<=v.inspected,'Affected garments cannot exceed inspected garments.');
            B(v.defective<=v.defects,'Affected garments cannot exceed total defect findings.');
            B((v.defects>0)===(v.defective>0),'If defects were found, at least one garment must be affected.');
            return [O(100*v.defects/v.inspected,'defects/100 pcs','DHU'),O(100*v.defective/v.inspected,'%','Defective rate')];
          }, {inspected:100,defects:11,defective:7},[11,7],SOURCES.points),
        R(74, 'Right-first-time rate', G, 'quick', 'Use one consistent inspected or processed denominator. Count only first-pass good units, before rework.', '100 × first-pass good units ÷ processed units',
          [N('processed','Units processed'),N('first','Passed without rework',0)],
          v => {B(v.first<=v.processed,'First-pass good units cannot exceed processed units.');return O(100*v.first/v.processed,'%');}, {processed:200,first:186},93,SOURCES.time),
        R(75, 'Four-point fabric score', G, 'quick', 'Enter the defect points already assigned during inspection. Measure both length and usable width in metres. Choose the reporting basis used by the buyer: points per 100 m² or per 100 yd². This calculator does not assign points or a pass/fail result.', 'Points × 100 ÷ inspected area; for yd² first convert m² by dividing by 0.9144²',
          [N('points','Assigned points',0),P('length','Inspected length','m'),P('width','Inspected usable width','m'),Q('basis','Output score basis',[['m','Points per 100 square metres (100 m²)'],['yd','Points per 100 square yards (100 yd²)']])],
          v => O(100*v.points/(v.length*v.width)*(v.basis==='yd'?0.9144**2:1),v.basis==='yd'?'points/100 yd²':'points/100 m²'), {points:30,length:100,width:1.5,basis:'m'},20,SOURCES.points),
        R(76, 'Measurement capability Cp/Cpk', G, 'advanced', 'Use a stable process and an appropriate within-process sigma. Validate the distribution and sample plan independently. A negative Cpk can be valid if the mean is outside spec.', 'Cp = (USL − LSL) ÷ (6σ); Cpk = min(USL − mean, mean − LSL) ÷ (3σ)',
          [F('low','Lower spec limit','',-1e7,1e7),F('high','Upper spec limit','',-1e7,1e7),F('mean','Process mean','',-1e7,1e7),P('sigma','Within-process sigma')],
          v => {B(v.high>v.low,'Upper specification limit must exceed the lower limit.');return [O((v.high-v.low)/(6*v.sigma),'index','Cp'),O(Math.min(v.high-v.mean,v.mean-v.low)/(3*v.sigma),'index','Cpk')];}, {low:48,high:52,mean:50.5,sigma:.5},[4/3,1],SOURCES.capability),
        R(77, 'Weighted fabric cost per piece', G, 'advanced', 'Enter body fabric first. Open Rib, Contrast or Lining only for components you want to include; each needs both usage and price. Use kg per garment and the same currency per kg for every fabric. Convert any metre-based quote before entering it.', 'Sum each component’s kg/garment × its matching price/kg',
          [F('body','Body fabric usage','kg/pc'),F('priceBody','Body fabric price','currency/kg'),F('rib','Rib usage','kg/pc'),F('priceRib','Rib price','currency/kg'),F('contrast','Contrast usage','kg/pc'),F('priceContrast','Contrast price','currency/kg'),F('lining','Lining usage','kg/pc'),F('priceLining','Lining price','currency/kg')],
          v => O(v.body*v.priceBody+v.rib*v.priceRib+v.contrast*v.priceContrast+v.lining*v.priceLining,'currency/pc'), {body:.2,priceBody:5,rib:.02,priceRib:7,contrast:.04,priceContrast:6,lining:.03,priceLining:4},1.5,SOURCES.marker),
        R(78, 'Fabric usage variance', G, 'quick', 'Enter the approved usage rate and accepted pieces to see allowed fabric usage. Add actual usage for the same fabric and weight basis to see the variance. Positive means fabric used exceeded the allowance; no price variance is included.', 'Allowed = standard kg/pc × accepted output; usage variance = actual − allowed; relative variance = 100 × variance ÷ allowed',
          [P('standard','Approved usage per accepted garment','kg/pc'),N('output','Accepted garments'),F('actual','Actual weight of the same fabric used','kg')],
          v => {const allowed=v.standard*v.output;const diff=v.actual-allowed;return [O(allowed,'kg','Allowed usage'),O(diff,'kg','Usage variance'),O(100*diff/allowed,'%','Relative variance')];}, {standard:.2,output:1000,actual:220},[200,20,10],SOURCES.marker),
        R(79, 'Process water intensity', G, 'quick', 'Use metered freshwater input and separately measured reused process water for one consistent process boundary. Reused water is not external withdrawal.', 'Freshwater intensity = fresh litres ÷ finished dry kg; reuse intensity = reused litres ÷ finished dry kg',
          [F('fresh','Freshwater used','L'),F('reused','Reused process water','L'),P('output','Finished dry output','kg')],
          v => [O(v.fresh/v.output,'L/kg','Freshwater'),O(v.reused/v.output,'L/kg','Reuse')], {fresh:20000,reused:5000,output:1000},[20,5],SOURCES.mill),
        R(80, 'Process energy intensity', G, 'quick', 'Use non-overlapping electricity and thermal inputs measured on a consistent boundary. Do not count electricity used to generate heat a second time. Does not report emissions.', 'Convert thermal MJ to kWh using ÷ 3.6. Add non-overlapping energy inputs, then divide by dry output.',
          [F('electric','Metered electricity','kWh'),F('thermal','Non-overlapping thermal energy','MJ'),P('output','Finished dry output','kg')],
          v => [O(v.electric/v.output,'kWh/kg','Electricity'),O(v.thermal/3.6/v.output,'kWh/kg','Thermal'),O((v.electric+v.thermal/3.6)/v.output,'kWh/kg','Total')], {electric:600,thermal:3600,output:400},[1.5,2.5,4],SOURCES.mill)
      ];
    }
  }

  const definitions = ApparelModels.describe();
  if (typeof module === 'object' && module.exports) module.exports = definitions;
  else root.VesaApparelFormulas = definitions;
}(globalThis));
