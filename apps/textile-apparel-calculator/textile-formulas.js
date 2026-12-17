/**
 * Textile formula catalogue. Owns the measurement/unit conventions and
 * all 40 approved textile methods; it never reads storage, the DOM or network.
 * Browser: VesaTextileFormulas; Node: require('./textile-formulas.js').
 * Use the central FormulaEngine for input validation; internal method-specific
 * guards reject inconsistent measurements instead of producing plausible zeros.
 */
(function (root) {
  'use strict';

  const refs = Object.freeze({
    count: 'https://store.astm.org/d2260-24.html',
    yarn: 'https://cottonworks.com/learning-hub/yarn-manufacturing/yarn-ply-counts-and-treatments/',
    strength: 'https://store.astm.org/standards/d2256',
    regain: 'https://store.astm.org/standards/d1909',
    spin: 'https://bharatskills.gov.in/pdf/E_Books/CTS/126/English/TT/Textile%20Mechatronics%20-%201st%20Year%20-%20TT%20%28NSQF%202022%29.pdf#page=373',
    cotton: 'https://www.cotton.org/journal/2020-24/4/upload/JCS24-189.pdf#page=3',
    uster: 'https://www.uster.com/products/staple-yarn-testing/uster-tester/',
    weave: 'https://www.sbs.ac.in/resources/bsc-textile/fabric-quality-analysis/unit-1-yarn-count-and-fabric-weight',
    crimp: 'https://store.astm.org/d3883-04r20.html',
    knit: 'https://www.cottontech.co.uk/index_htm_files/RR110.pdf#page=4',
    course: 'https://cottonworks.com/encyclopedia-item/course-length/',
    tight: 'https://backoffice.biblio.ugent.be/download/467969/1878712#page=42',
    gsm: 'https://store.astm.org/standards/d3776/d3776m.htm',
    si: 'https://www.nist.gov/pml/owm/si-units-length',
    wet: 'https://bureau-industrial-transformation.jrc.ec.europa.eu/reference/textiles-industry'
  });
  const groups = Object.freeze(['Fibre & yarn', 'Spinning & winding', 'Weaving & warping', 'Knitting & fabric conversion', 'Dyeing & finishing']);
  const units = Object.freeze({ yardM: 0.9144, inchM: 0.0254, ounceG: 28.349523125, neMPerLb: 840 * 0.9144, lbG: 453.59237 });
  const neToTexNumerator = units.lbG * 1000 / units.neMPerLb;
  const gsmPerOuncePerSqYard = units.ounceG / (units.yardM ** 2);
  const countOptions = ['Ne', 'Nm', 'tex', 'dtex', 'denier'];
  const field = (key, label, unit, min = 0, max = 1e9, integer = false) => ({ key, label, unit, min, max, integer });
  const positive = (key, label, unit, max = 1e9) => field(key, label, unit, 1e-10, max);
  const whole = (key, label, unit, min = 1) => field(key, label, unit, min, 1e9, true);
  const percent = (key, label, min = 0, max = 100) => field(key, label, '%', min, max);
  const choose = (key, label, values) => ({ key, label, options: values.map(v => typeof v === 'string' ? { value: v, label: v } : { value: v[0], label: v[1] }) });
  const result = (value, unit, label) => label ? { label, value, unit } : { value, unit };

  /**
   * Unit and invariant owner shared by the textile definitions below.
   * Static, deterministic and unit-explicit; no persistence or environment.
   * Unsupported choices are rejected so changes to selectors cannot silently
   * take a default unit or turn invalid observations into accepted readings.
   */
  class TextileMath {
    /** Convert one positive, validated yarn count to mass in g/km. */
    static toTex(value, unit) {
      switch (unit) {
        case 'tex': return value;
        case 'dtex': return value / 10;
        case 'denier': return value / 9;
        case 'Nm': return 1000 / value;
        case 'Ne': return neToTexNumerator / value;
        default: throw new Error('Select a supported yarn count unit.');
      }
    }

    /** Return the same positive linear density in the five supported systems. */
    static countResults(tex) {
      return [
        result(neToTexNumerator / tex, 'Ne', 'Cotton count'),
        result(1000 / tex, 'Nm', 'Metric count'),
        result(tex, 'tex', 'Tex'),
        result(tex * 10, 'dtex', 'Decitex'),
        result(tex * 9, 'denier', 'Denier')
      ];
    }

    /** Convert a measured usable open or tubular laid-flat width to kg/m. */
    static kgPerMeter(gsm, widthCm, basis) {
      if (basis !== 'flat' && basis !== 'open') throw new Error('Select open or tubular width.');
      return gsm * (widthCm / 100) * (basis === 'flat' ? 2 : 1) / 1000;
    }

    /** Require an observed part to fit its physical total; no rounding of measurements. */
    static within(part, total, message) {
      if (part > total) throw new Error(message);
    }

    /**
     * Represent a validated positive input as exact decimal digits × 10^exponent.
     * Use the number's shortest decimal representation, not its binary expansion.
     */
    static decimalParts(value) {
      const [coefficient, exponent] = value.toExponential().split('e');
      const [integer, fraction = ''] = coefficient.split('.');
      return { digits: BigInt(integer + fraction), exponent: Number(exponent) - fraction.length };
    }

    /**
     * Ceiling of the exact decimal width × EPI, plus whole selvedge ends.
     * Rounding with a tolerance would incorrectly erase real small fractions.
     * Reject totals the public numeric result cannot represent as safe integers.
     */
    static warpEnds(width, epi, selvedge) {
      const w = this.decimalParts(width);
      const density = this.decimalParts(epi);
      const digits = w.digits * density.digits;
      const exponent = w.exponent + density.exponent;
      let body;
      if (exponent >= 0) {
        body = digits * (10n ** BigInt(exponent));
      } else {
        const divisor = 10n ** BigInt(-exponent);
        body = (digits + divisor - 1n) / divisor;
      }
      const total = body + BigInt(selvedge);
      if (total > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error('Warp ends exceed the supported exact whole-number range.');
      return Number(total);
    }

    /** Linear mass of yarn (kg) given length m and count tex (g per 1,000 m). */
    static yarnKg(lengthM, tex) {
      return lengthM * tex / 1e6;
    }
  }

  /**
   * Publishes immutable, sorted definitions; three readings are intentional for
   * the quick CV card, and all material/machine estimates describe scope limits.
   * The renderer may list the source, formula and example without running work.
   */
  class TextileCatalogue {
    /** Build one normalized, self-describing calculator definition with fixture. */
    static card(id, title, mode, description, formula, source, fields, calculate, inputs, expected) {
      for (const f of fields) {
        if (f.visibleWhen) Object.freeze(f.visibleWhen);
        if (f.options) {
          f.options.forEach(Object.freeze);
          Object.freeze(f.options);
        }
        Object.freeze(f);
      }
      if (Array.isArray(expected)) Object.freeze(expected);
      return Object.freeze({
        id, title, group: groups[Math.floor((id - 1) / 8)], mode, description, formula, source,
        fields: Object.freeze(fields), calculate, sample: Object.freeze({ inputs: Object.freeze(inputs), expected })
      });
    }

    /** Create all 40 locally evaluated textile formulas; does not attach a UI. */
    static build() {
      const C = (...args) => this.card(...args);
      const tex = (key = 'tex', label = 'Yarn count') => positive(key, label, 'tex', 1e6);
      const cm = (key, label) => positive(key, label, 'cm');
      const metres = (key, label) => positive(key, label, 'm');
      const kg = (key, label) => positive(key, label, 'kg');
      const gsm = () => positive('gsm', 'Fabric weight', 'g/m²');
      const use = () => percent('efficiency', 'Running efficiency');
      const widthBasis = () => choose('widthBasis', 'Width type', [['open', 'Open / single layer'], ['flat', 'Tubular laid flat']]);
      return Object.freeze([
        C(1, 'Yarn count conversion', 'quick', 'Convert cotton Ne, metric Nm and direct yarn counts without mixing count systems.',
          'Tex = 590.541247 ÷ Ne = 1000 ÷ Nm = dtex ÷ 10 = denier ÷ 9.', refs.count,
          [positive('count', 'Yarn count', ''), choose('unit', 'Input unit', countOptions)],
          v => TextileMath.countResults(TextileMath.toTex(v.count, v.unit)),
          {count:50, unit:'Nm'}, [29.52706237241178, 50, 20, 200, 180]),
        C(2, 'Resultant ply count', 'advanced', 'Enter the count, unit and ply count for yarn A. Open Add a second yarn type only when the construction uses a different count. Twist contraction is excluded.',
          'Resultant tex = (tex A × A plies) + (tex B × B plies).', refs.yarn,
          [positive('countA','Yarn A count',''), choose('unitA','Yarn A unit',countOptions), whole('pliesA','Number of plies of yarn A',''),
           positive('countB','Yarn B count',''), choose('unitB','Yarn B unit',countOptions), whole('pliesB','Number of plies of yarn B','',0)],
          v => {
            const total = TextileMath.toTex(v.countA,v.unitA)*v.pliesA + TextileMath.toTex(v.countB,v.unitB)*v.pliesB;
            return [result(total,'tex','Resultant count'),result(neToTexNumerator/total,'Ne','Equivalent cotton count')];
          }, {countA:30,unitA:'Ne',pliesA:2,countB:30,unitB:'Ne',pliesB:0}, [39.36941649654904,15]),
        C(3, 'Yarn length from cone', 'quick', 'Use net yarn mass after subtracting the cone or package tare.',
          'Length (m) = yarn kg × 1,000,000 ÷ tex.', refs.count,
          [kg('weight','Net yarn weight'),tex()],
          v => result(v.weight*1e6/v.tex,'m'), {weight:2,tex:25}, 80000),
        C(4, 'Twist conversion and multiplier', 'quick', 'Returns both twist units and the English cotton twist multiplier; S/Z is a separate direction, not a negative value.',
          'TPI = TPM × 0.0254; English twist multiplier = TPI ÷ √Ne.', refs.spin,
          [positive('twist','Turns per length',''),choose('unit','Twist unit',['TPI','TPM']),positive('ne','Cotton yarn count','Ne')],
          v => {
            const tpi = v.unit === 'TPM' ? v.twist*units.inchM : v.twist;
            return [result(tpi,'TPI','Turns per inch'),result(tpi/units.inchM,'TPM','Turns per metre'),result(tpi/Math.sqrt(v.ne),'','English twist multiplier')];
          }, {twist:1000,unit:'TPM',ne:25}, [25.4,1000,5.08]),
        C(5, 'Yarn tenacity', 'quick', 'Enter single-yarn breaking force as cN and the count of that same yarn.',
          'Tenacity (cN/tex) = breaking force (cN) ÷ tex.', refs.strength,
          [positive('force','Breaking force','cN'),tex()],
          v => result(v.force/v.tex,'cN/tex'), {force:400,tex:25}, 16),
        C(6, 'Breaking elongation', 'quick', 'Use extension at break, not the final clamp distance.',
          'Breaking elongation (%) = extension at break ÷ original gauge length × 100.', refs.strength,
          [positive('extension','Extension at break','mm'),positive('gauge','Original gauge length','mm')],
          v => result(100*v.extension/v.gauge,'%'), {extension:25,gauge:250}, 10),
        C(7, 'Sample coefficient of variation', 'quick', 'Compare three positive readings in the same unit. Uses sample SD (n−1); this does not replace a machine CVm test.',
          'CV (%) = sample standard deviation ÷ mean × 100.', refs.uster,
          [positive('first','Reading 1',''),positive('second','Reading 2',''),positive('third','Reading 3','')],
          v => {
            const readings = [v.first,v.second,v.third];
            const mean = (v.first+v.second+v.third)/3;
            const sd = Math.sqrt(readings.reduce((sum,n) => sum+(n-mean)**2,0)/2);
            return result(100*sd/mean,'%');
          }, {first:90,second:100,third:110}, 10),
        C(8, 'Commercial yarn weight correction', 'quick', 'Use regain as a percentage of dry mass. Enter the agreed commercial regain; no universal fibre default is assumed.',
          'Corrected kg = measured kg × (100 + agreed regain %) ÷ (100 + measured regain %).', refs.regain,
          [kg('weight','Measured weight'),percent('actual','Measured moisture regain',0,1000),percent('agreed','Agreed commercial regain',0,1000)],
          v => result(v.weight*(100+v.agreed)/(100+v.actual),'kg'), {weight:108,actual:8,agreed:10}, 110),
        C(9, 'Spinning draft', 'quick', 'Use total combined feed density for all slivers together; output and feed must be on the same moisture basis.',
          'Draft = combined feed tex ÷ delivery tex.', refs.spin,
          [tex('feed','Combined feed count'),tex('delivery','Delivery count')],
          v => result(v.feed/v.delivery,'×'), {feed:6000,delivery:1000}, 6),
        C(10, 'Ring-frame production', 'advanced', 'Planning estimate using spindle speed as theoretical twist rate, ignoring traveller lag. Efficiency excludes all losses you already remove from planned minutes.',
          'kg = (RPM ÷ TPM) × spindles × shift minutes × (efficiency ÷ 100) × tex ÷ 1,000,000.', refs.spin,
          [positive('rpm','Spindle speed','RPM'),positive('tpm','Yarn twist','TPM'),whole('spindles','Assigned spindles',''),positive('minutes','Planned time','min'),use(),tex()],
          v => result(TextileMath.yarnKg(v.rpm/v.tpm*v.spindles*v.minutes*v.efficiency/100,v.tex),'kg/shift'),
          {rpm:12000,tpm:600,spindles:100,minutes:480,efficiency:80,tex:25}, 19.2),
        C(11, 'Yarn twist contraction', 'quick', 'Compare the same yarn length before and after twisting at comparable measuring tension.',
          'Contraction (%) = (untwisted length − twisted length) ÷ untwisted length × 100.', refs.yarn,
          [metres('before','Untwisted length'),metres('after','Twisted length')],
          v => { TextileMath.within(v.after,v.before,'Twisted length cannot exceed untwisted length for contraction.'); return result(100*(v.before-v.after)/v.before,'%'); },
          {before:100,after:97}, 3),
        C(12, 'Winding production', 'advanced', 'Output per clock hour. Apply one running-efficiency factor to the theoretical speed.',
          'kg/h = speed (m/min) × 60 × heads × (efficiency ÷ 100) × tex ÷ 1,000,000.', refs.spin,
          [positive('speed','Winding speed','m/min'),whole('heads','Assigned heads',''),use(),tex()],
          v => result(TextileMath.yarnKg(v.speed*60*v.heads*v.efficiency/100,v.tex),'kg/h'),
          {speed:1000,heads:20,efficiency:80,tex:30}, 28.8),
        C(13, 'Raw fibre requirement', 'advanced', 'Enter the final yarn weight and the yield after each stage. Enter 100% for a stage you skip, not 0%. Consecutive yields multiply.',
          'Input kg = target yarn kg ÷ product of stage yields as fractions.', refs.spin,
          [kg('target','Target finished yarn weight'),percent('prep','Preparation yield',0.0001),percent('spin','Spinning yield',0.0001),percent('wind','Winding yield',0.0001)],
          v => result(v.target/(v.prep*v.spin*v.wind/1e6),'kg fibre'), {target:720,prep:90,spin:80,wind:100}, 1000),
        C(14, 'Yarn imperfection index', 'advanced', 'Use thin, thick and nep counts measured over the same specimen and the same selected thresholds.',
          'IPI per km = (thin + thick + neps) ÷ tested kilometres.', refs.uster,
          [whole('thin','Thin places','count',0),whole('thick','Thick places','count',0),whole('neps','Neps','count',0),metres('length','Tested length')],
          v => result(1000*(v.thin+v.thick+v.neps)/v.length,'imperfections/km'),
          {thin:4,thick:6,neps:10,length:500}, 40),
        C(15, 'Cotton fibre length uniformity', 'quick', 'Use mean and upper-half mean lengths from the same HVI sample, in the same units.',
          'Uniformity index (%) = mean length ÷ upper-half mean length × 100.', refs.cotton,
          [positive('mean','Mean length','same units'),positive('upper','Upper-half mean length','same units')],
          v => { TextileMath.within(v.mean,v.upper,'Mean length cannot exceed upper-half mean length.'); return result(100*v.mean/v.upper,'%'); },
          {mean:25,upper:30}, 83.33333333333333),
        C(16, 'Two-input blend composition', 'advanced', 'Calculate the final percentage of one selected fibre across two feeds. Use a common moisture basis.',
          'Blend fibre % = (A kg × A % + B kg × B %) ÷ total kg.', refs.yarn,
          [kg('massA','Feed A weight'),percent('shareA','Fibre in feed A'),kg('massB','Feed B weight'),percent('shareB','Fibre in feed B')],
          v => result((v.massA*v.shareA+v.massB*v.shareB)/(v.massA+v.massB),'%'), {massA:40,shareA:100,massB:60,shareB:50}, 70),
        C(17, 'Woven construction GSM', 'advanced', 'Estimates fabric from warp/weft density and measured crimp. No sizing, coating, moisture or finishing effect is inferred.',
          'GSM = [EPI × warp tex × (1 + warp crimp/100) + PPI × weft tex × (1 + weft crimp/100)] ÷ 25.4.', refs.weave,
          [positive('epi','Warp density','ends/in'),tex('warp','Warp yarn'),percent('warpCrimp','Warp crimp',0,300),positive('ppi','Weft density','picks/in'),tex('weft','Weft yarn'),percent('weftCrimp','Weft crimp',0,300)],
          v => result((v.epi*v.warp*(1+v.warpCrimp/100)+v.ppi*v.weft*(1+v.weftCrimp/100))/25.4,'g/m²'),
          {epi:50.8,warp:20,warpCrimp:10,ppi:50.8,weft:30,weftCrimp:0}, 104),
        C(18, 'Yarn crimp (warp or weft)', 'quick', 'For one direction. Compare the same span before extraction and after straightening at the specified test tension.',
          'Crimp (%) = (straightened yarn − fabric span) ÷ fabric span × 100.', refs.crimp,
          [positive('span','Fabric span','mm'),positive('straight','Straightened yarn','mm')],
          v => { TextileMath.within(v.span,v.straight,'Straightened yarn must be at least the fabric span.'); return result(100*(v.straight-v.span)/v.span,'%'); },
          {span:100,straight:108}, 8),
        C(19, 'Warp ends required', 'quick', 'Use loom-state body width excluding selvedges. Add total extra selvedge ends for both sides once.',
          'Ends = round up(body width in inches × EPI) + extra selvedge ends.', refs.weave,
          [positive('width','Body width at loom','in'),positive('epi','Ends per inch','ends/in'),whole('selvedge','Extra selvedge ends, both sides','ends',0)],
          v => result(TextileMath.warpEnds(v.width,v.epi,v.selvedge),'ends'), {width:60,epi:80,selvedge:32}, 4832),
        C(20, 'Reed count at loom', 'quick', 'Estimate dents per inch from uniform denting. Match to an available reed and verify stretch and shrinkage separately.',
          'Dents/in = required ends/in at reed ÷ ends/dent.', refs.weave,
          [positive('epi','Target density at reed','ends/in'),whole('denting','Ends per dent','ends')],
          v => result(v.epi/v.denting,'dents/in'), {epi:90,denting:3}, 30),
        C(21, 'Warp beam yarn weight', 'quick', 'Enter actual yarn length per end on the beam, including preparation allowances if already planned.',
          'Beam yarn kg = ends × yarn metres per end × tex ÷ 1,000,000.', refs.weave,
          [whole('ends','Total warp ends','ends'),metres('length','Yarn length per end'),tex()],
          v => result(TextileMath.yarnKg(v.ends*v.length,v.tex),'kg'), {ends:4000,length:1000,tex:25}, 100),
        C(22, 'Weft yarn weight', 'quick', 'Use the effective yarn length inserted per pick, including selvedge and insertion waste if planned. This assumes one uniform weft count.',
          'Weft kg = total picks × effective yarn m/pick × tex ÷ 1,000,000.', refs.weave,
          [whole('picks','Total picks','picks'),positive('length','Yarn per pick','m/pick'),tex()],
          v => result(TextileMath.yarnKg(v.picks*v.length,v.tex),'kg'), {picks:100000,length:1.6,tex:25}, 4),
        C(23, 'Loom output', 'advanced', 'Use actual picking rate rather than motor RPM. Estimate at loom-state PPI; do not substitute finished PPI.',
          'Metres = picks/min × planned min × efficiency/100 ÷ PPI × 0.0254.', refs.weave,
          [positive('speed','Picking rate','picks/min'),positive('ppi','Picks per inch at loom','picks/in'),positive('minutes','Shift minutes','min'),use()],
          v => result(v.speed*v.minutes*v.efficiency/100/v.ppi*units.inchM,'m/shift'),
          {speed:500,ppi:50,minutes:480,efficiency:75}, 91.44),
        C(24, 'Warp size add-on', 'quick', 'Use matched substrate weights before and after sizing, both oven-dry; do not substitute liquor pickup.',
          'Add-on (%) = (sized dry mass − unsized dry mass) ÷ unsized dry mass × 100.', refs.wet,
          [kg('before','Unsized dry weight'),kg('after','Sized dry weight')],
          v => { TextileMath.within(v.before,v.after,'Sized dry weight cannot be lower for a positive sizing add-on.'); return result(100*(v.after-v.before)/v.before,'%'); },
          {before:100,after:108}, 8),
        C(25, 'Knit construction GSM', 'quick', 'Estimate for one measured loop per counted stitch and one yarn count. Mixed yarn, tuck/float structures and finishing can change actual GSM.',
          'GSM = tex × stitch length (mm) × stitches/cm² ÷ 100.', refs.knit,
          [tex(),positive('length','Mean loop length','mm'),positive('density','Stitch density','stitches/cm²')],
          v => result(v.tex*v.length*v.density/100,'g/m²'), {tex:20,length:3,density:300}, 180),
        C(26, 'Course × wale stitch density', 'quick', 'Measure both axes on the same fabric state, without stretching. Counts are per centimetre.',
          'Stitches/cm² = courses/cm × wales/cm for plain knit grid counting.', refs.knit,
          [positive('courses','Course density','courses/cm'),positive('wales','Wale density','wales/cm')],
          v => result(v.courses*v.wales,'stitches/cm²'), {courses:18,wales:15}, 270),
        C(27, 'Knit tightness factor', 'quick', 'Uses the centimetre loop-length convention. Do not compare directly against published figures based on millimetres.',
          'Tightness index = √tex ÷ loop length (cm).', refs.tight,
          [tex(),positive('loop','Loop length','mm')],
          v => result(Math.sqrt(v.tex)/(v.loop/10),'√tex/cm'), {tex:25,loop:4}, 12.5),
        C(28, 'Circular knitting output', 'advanced', 'Estimate for one loop per active needle/feed/revolution. Active needles per feed are an average; use separate runs for different yarns.',
          'kg/h = RPM × needles × feeds × loop mm × 60 × (efficiency ÷ 100) × tex ÷ 1,000,000,000.', refs.course,
          [positive('rpm','Cylinder speed','RPM'),positive('needles','Average active needles per feed','needles'),whole('feeds','Active feeds','feeds'),positive('loop','Mean loop length','mm'),use(),tex()],
          v => result(TextileMath.yarnKg(v.rpm*v.needles*v.feeds*v.loop/1000*60*v.efficiency/100,v.tex),'kg/h'),
          {rpm:30,needles:2000,feeds:60,loop:3,efficiency:80,tex:25}, 12.96),
        C(29, 'Loop length from unravelled yarn', 'quick', 'Count the actual stitches in the unravelled length. Use comparable measuring tension.',
          'Mean loop length (mm) = measured yarn mm ÷ stitch count.', refs.course,
          [positive('length','Unravelled yarn length','mm'),whole('stitches','Counted stitches','stitches')],
          v => result(v.length/v.stitches,'mm/stitch'), {length:300,stitches:100}, 3),
        C(30, 'Measured GSM and oz/yd²', 'quick', 'Choose the unit of the number you have first. For a swatch, enter its dry weight in grams and its measured area in cm². For multiple swatches weighed together, enter their total weight and area.',
          'GSM = grams × 10,000 ÷ area cm²; oz/yd² = GSM ÷ 33.90574747… using exact ounce and yard definitions.', refs.gsm,
          [choose('basis','Input type and unit',[['swatch','Dry swatch weight (g)'],['gsm','Known fabric weight (g/m²)'],['oz','Known fabric weight (oz/yd²)']]),
           positive('mass','Weight in the selected unit',''),{...positive('area','Measured swatch area','cm²'),visibleWhen:{key:'basis',value:'swatch'}}],
          v => {
            let value;
            switch (v.basis) {
              case 'swatch': value = v.mass*10000/v.area; break;
              case 'gsm': value = v.mass; break;
              case 'oz': value = v.mass*gsmPerOuncePerSqYard; break;
              default: throw new Error('Select a fabric-weight measurement type.');
            }
            return [result(value,'g/m²','Fabric GSM'),result(value/gsmPerOuncePerSqYard,'oz/yd²','Fabric weight in ounces')];
          }, {basis:'swatch',mass:1.8,area:100}, [180,5.308834442695762]),
        C(31, 'Fabric roll kg ↔ running metres', 'advanced', 'Use net fabric weight without the core. The calculator doubles only a tubular laid-flat width to obtain the total fabric surface.',
          'kg/m = GSM × effective width (m) ÷ 1,000; divide kg by kg/m or multiply m by kg/m.', refs.gsm,
          [choose('from','What do you know?',[['kg','Net fabric weight (kg)'],['m','Running length (m)']]),positive('amount','Roll quantity',''),gsm(),cm('width','Usable fabric width'),widthBasis()],
          v => {
            const perMeter = TextileMath.kgPerMeter(v.gsm,v.width,v.widthBasis);
            return v.from === 'kg' ? result(v.amount/perMeter,'m') : result(v.amount*perMeter,'kg');
          }, {amount:20,from:'kg',gsm:180,width:160,widthBasis:'open'}, 69.44444444444444),
        C(32, 'Fabric price by kg, metre or yard', 'advanced', 'Select the basis printed on your quote, then enter its price. Add GSM and usable width to convert between weight and length. The currency is unchanged.',
          'Price/m = price/kg × kg/m; price/yd = price/m × 0.9144.', refs.si,
          [choose('from','Quoted price basis',[['kg','Price per kilogram'],['m','Price per running metre'],['yd','Price per running yard']]),field('price','Quoted price on that basis','currency'),gsm(),widthBasis(),cm('width','Usable fabric width')],
          v => {
            const perMeter = TextileMath.kgPerMeter(v.gsm,v.width,v.widthBasis);
            const perM = v.from === 'kg' ? v.price*perMeter : v.from === 'yd' ? v.price/units.yardM : v.price;
            return [result(perM/perMeter,'/kg','Price per kg'),result(perM,'/m','Price per metre'),result(perM*units.yardM,'/yd','Price per yard')];
          }, {price:10,from:'kg',gsm:200,width:150,widthBasis:'open'}, [10,3,2.7432]),
        C(33, 'Dye bath liquor ratio', 'quick', 'Ratio means litres per kg of dry fabric, e.g. 1:8 means enter 8 L/kg. Choose the known quantity.',
          'Bath L = fabric kg × L/kg; fabric kg = bath L ÷ L/kg.', refs.wet,
          [choose('from','What do you know?',[['kg','Dry fabric (kg)'],['L','Bath volume (L)']]),positive('amount','Known quantity',''),positive('ratio','Liquor per kg of dry fabric','L/kg')],
          v => v.from === 'kg' ? result(v.amount*v.ratio,'L bath') : result(v.amount/v.ratio,'kg fabric'),
          {amount:40,from:'kg',ratio:8}, 320),
        C(34, 'Dye or chemical dose', 'quick', 'Select the dosing basis first. For % OWF, enter dry fabric weight in kg and the recipe percentage (e.g. 2.5 for 2.5%). For g/L, enter bath volume in litres and the grams per litre.',
          'OWF: grams = fabric kg × 10 × percentage; g/L: grams = bath litres × dosage.', refs.wet,
          [choose('basis','Dosing basis',[['owf','% of dry fabric weight (OWF)'],['gL','Grams per litre of bath (g/L)']]),positive('batch','Dry fabric weight (kg) or bath volume (L)',''),field('dose','Recipe dose in the selected unit','')],
          v => result(v.basis === 'owf' ? 10*v.batch*v.dose : v.batch*v.dose,'g'),
          {basis:'owf',batch:40,dose:2.5}, 1000),
        C(35, 'Stock solution dilution', 'quick', 'Use identical concentration units such as g/L, and an additive liquid-volume basis. A stronger solution needs concentrate, not dilution.',
          'Stock L = target strength ÷ stock strength × final L; diluent L = final L − stock L.', refs.wet,
          [positive('stock','Stock concentration','g/L'),field('target','Target concentration','g/L'),positive('volume','Final volume','L')],
          v => {
            TextileMath.within(v.target,v.stock,'Target cannot exceed stock concentration for a dilution.');
            const stock = v.target/v.stock*v.volume;
            return [result(stock,'L','Stock solution'),result(v.volume-stock,'L','Diluent')];
          }, {stock:100,target:20,volume:10}, [2,8]),
        C(36, 'Pad wet pickup', 'quick', 'Weigh the same fabric sample dry and immediately after the pad. Use the same mass unit.',
          'Wet pickup (%) = (wet weight − dry weight) ÷ dry weight × 100.', refs.wet,
          [positive('dry','Dry fabric weight','g'),positive('wet','Wet fabric weight','g')],
          v => { TextileMath.within(v.dry,v.wet,'Wet fabric weight cannot be below dry fabric weight.'); return result(100*(v.wet-v.dry)/v.dry,'%'); },
          {dry:100,wet:170}, 70),
        C(37, 'Finish solids add-on estimate', 'quick', 'Use bath solids as mass percentage, not g/L. Reports theoretical dry applied solids assuming all retained solids remain; cure/fixation losses are not measured.',
          'Dry solids add-on (%) = wet pickup % × bath solids % ÷ 100.', refs.wet,
          [percent('pickup','Wet pickup',0,1000),percent('solids','Bath solids by mass')],
          v => result(v.pickup*v.solids/100,'%'), {pickup:70,solids:5}, 3.5),
        C(38, 'Dye bath exhaustion', 'quick', 'Measures dye no longer present in the bath, not dye fixed to the fabric. Enter total dye mass at the beginning and end; if bath volume changes, concentration alone is insufficient.',
          'Exhaustion (%) = (initial bath dye mass − residual bath dye mass) ÷ initial bath dye mass × 100.', refs.wet,
          [positive('initial','Dye mass in bath at start','g'),field('residual','Dye mass remaining in bath','g')],
          v => {
            TextileMath.within(v.residual,v.initial,'Residual dye exceeds the initial mass; check units, additions or measurement.');
            return result(100*(v.initial-v.residual)/v.initial,'%');
          }, {initial:100,residual:12}, 88),
        C(39, 'Process yield and loss', 'quick', 'Compare dry input and output at one loss-only stage. Assess finish add-on separately if output mass increases.',
          'Yield (%) = dry output ÷ dry input × 100; loss (%) = 100 − yield.', refs.wet,
          [kg('input','Dry input'),field('output','Dry output','kg')],
          v => {
            TextileMath.within(v.output,v.input,'Output exceeds input. Use a mass-change check for stages that add material.');
            const fraction = v.output/v.input;
            return [result(100*fraction,'%','Yield'),result(100*(1-fraction),'%','Loss')];
          }, {input:100,output:90}, [90,10]),
        C(40, 'Finished GSM projection', 'advanced', 'Enter signed changes from the initial to finished state: negative for shrink/loss, positive for growth/addition. Estimated, not a lab measurement.',
          'Finished GSM = initial GSM × mass ratio ÷ (length ratio × width ratio); ratio = 1 + signed change/100.', refs.knit,
          [gsm(),percent('length','Length change',-99.99,1000),percent('width','Width change',-99.99,1000),percent('mass','Dry mass change',-99.99,1000)],
          v => result(v.gsm*(1+v.mass/100)/((1+v.length/100)*(1+v.width/100)),'g/m²'),
          {gsm:180,length:-10,width:-5,mass:0}, 210.5263157894737)
      ]);
    }
  }

  const definitions = TextileCatalogue.build();
  if (typeof module === 'object' && module.exports) module.exports = definitions;
  else root.VesaTextileFormulas = definitions;
})(globalThis);
