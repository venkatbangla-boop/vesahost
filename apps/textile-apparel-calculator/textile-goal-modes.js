/**
 * Alternate known-input setups for textile formulas #1–40. Additive to the
 * forward catalogue: no DOM, persistence, dependencies, or invented inputs.
 * Browser: VesaTextileGoalModes.goals; Node: require(...).goals. A mode accepts
 * validated measurements in its declared units and throws if the target is not
 * feasible within that model; measured properties are not treated as predictions.
 */
(function register(root) {
  'use strict';

  /**
   * Owns common quantities and guards for textile inverse modes. No instance
   * state: each calculation uses only its measurements and fixed SI factors.
   */
  class TextileGoalMath {
    static number(key, label, unit, min = 1e-10, max = 1e9, integer = false) {
      return Object.freeze({ key, label, unit, min, max, integer });
    }
    static percent(key, label, min = 0, max = 100) {
      return this.number(key, label, '%', min, max);
    }
    static choice(key, label, choices) {
      return Object.freeze({ key, label, unit: '', options: Object.freeze(choices.map(([value, text]) =>
        Object.freeze({ value, label: text }))) });
    }
    static result(label, value, unit) {
      if (!Number.isFinite(value)) throw new Error('The result is outside the numeric range.');
      return { label, value, unit };
    }
    static inRange(value, min, max, message) {
      if (!(value >= min && value <= max)) throw new Error(message);
      return value;
    }
    static positive(value, message) {
      if (!(value > 0)) throw new Error(message);
      return value;
    }
    static rate(needed, theoretical) {
      const fraction = needed / theoretical;
      // Accept the one-ULP result of products that are mathematically equal at 100%.
      return Math.min(100, this.inRange(fraction, 0, 1 + Number.EPSILON,
        'Target exceeds theoretical output at 100% running efficiency.') * 100);
    }
    static factor(percent) {
      return 1 + percent / 100;
    }
    static areaWidth(widthCm, basis) {
      if (basis === 'open') return widthCm / 100;
      if (basis === 'flat') return 2 * widthCm / 100;
      throw new Error('Select the fabric width basis.');
    }
    static tex(value, unit) {
      switch (unit) {
        case 'tex': return value;
        case 'dtex': return value / 10;
        case 'denier': return value / 9;
        case 'Nm': return 1000 / value;
        case 'Ne': return (453.59237 * 1000 / (840 * 0.9144)) / value;
        default: throw new Error('Choose a yarn count unit.');
      }
    }
    static loomMetres(v) {
      return v.speed * v.minutes / v.ppi * 0.0254;
    }
    static ringKg(v) {
      return v.rpm / v.tpm * v.spindles * v.minutes * v.tex / 1e6;
    }
    static knitKgPerRpm(v) {
      return v.needles * v.feeds * v.loop * 60 * v.tex / 1e9;
    }
  }

  /**
   * Publishes audited, named goals for each published card. All field keys are
   * local to a named mode. Notes specify either the applicability of a model
   * or why no alternate solve is offered. No universal one-unknown solver.
   */
  class TextileGoalCatalogue {
    static mode(key, label, fields, solve) {
      return Object.freeze({ key, label, fields: Object.freeze(fields), solve });
    }
    static entry(note, ...modes) {
      return Object.freeze({ note, modes: Object.freeze(modes) });
    }
    static build() {
      const M = TextileGoalMath;
      const N = (...x) => M.number(...x);
      const P = (...x) => M.percent(...x);
      const optional = field => Object.freeze({ ...field, optional:true });
      const W = (key, label, unit) => N(key, label, unit, 1, 1e9, true);
      const C = (...x) => M.choice(...x);
      const O = (label, value, unit) => [M.result(label, value, unit)];
      const G = (...x) => this.mode(...x);
      const E = (...x) => this.entry(...x);
      const tex = () => N('tex', 'Yarn count', 'tex', 1e-10, 1e6);
      const gsm = () => N('gsm', 'Target fabric GSM', 'g/m²');
      const kg = (key, label) => N(key, label, 'kg');
      const len = (key, label) => N(key, label, 'm');
      const countUnits = key => C(key, 'Count unit', ['Ne', 'Nm', 'tex', 'dtex', 'denier'].map(x => [x, x]));
      const twistUnit = () => C('unit', 'Known twist unit', [['TPI','Turns per inch'],['TPM','Turns per metre']]);
      const widthCm = () => N('width', 'Usable fabric width', 'cm');
      const widthBasis = () => C('widthBasis', 'Width basis', [['open','Open / single layer'],['flat','Tubular laid flat']]);
      const prep = () => P('prep', 'Preparation yield', 0.0001);
      const spin = () => P('spin', 'Spinning yield', 0.0001);
      const wind = () => P('wind', 'Winding yield', 0.0001);
      // Extract one yarn direction from a small measured swatch, not a whole square metre.
      const directionFields = direction => [N('area','Measured dry swatch area','cm²'),
        len('length','Total straightened '+direction+' yarn from swatch'),tex()];
      const ring = () => [N('rpm','Spindle speed','RPM'),N('tpm','Yarn twist','TPM'),
        W('spindles','Assigned spindles','spindles'),N('minutes','Planned shift time','min'),tex()];
      const knit = () => [N('needles','Average active needles per feed','needles'),W('feeds','Active feeds','feeds'),
        N('loop','Mean loop length','mm'),tex()];
      const woven = () => [N('epi','Warp density','ends/in'),N('warp','Warp yarn','tex',1e-10,1e6),
        P('warpCrimp','Warp crimp',0,300),N('weft','Weft yarn','tex',1e-10,1e6),P('weftCrimp','Weft crimp',0,300)];
      const loom = () => [N('speed','Picking rate','picks/min'),N('ppi','Picks per inch at loom','picks/in'),
        N('minutes','Planned shift time','min')];
      const change = (k,l) => P(k,l,-99.99,1000);
      return Object.freeze({
        1: E('The original conversion already accepts any of the five supported count units and returns all five.'),
        2: E('Model uses linear density before twist contraction. The target must exceed the contribution of the known yarn.',
          G('second-yarn-count','Yarn B count for a target ply count',
            [N('target','Target resultant count','tex'),N('known','Yarn A count',''),countUnits('unit'),
              W('pliesA','Yarn A plies','plies'),W('pliesB','Yarn B plies','plies')],
            v => O('Required Yarn B count',M.positive(v.target - M.tex(v.known,v.unit) * v.pliesA,
              'The known plies meet or exceed the target before yarn B is added.') / v.pliesB,'tex'))),
        3: E('Use net yarn mass, not cone and yarn combined.',
          G('yarn-weight','Yarn weight for a target length',[len('length','Required yarn length'),tex()],
            v => O('Required net yarn weight',v.length*v.tex/1e6,'kg'))),
        4: E('The multiplier uses cotton Ne and TPI. Twist direction remains a separate choice.',
          G('target-twist','Twist for a target English multiplier',
            [N('multiplier','Target English twist multiplier',''),N('ne','Cotton yarn count','Ne')],
            v => { const tpi=v.multiplier*Math.sqrt(v.ne); return [
              M.result('Required turns per inch',tpi,'TPI'),M.result('Required turns per metre',tpi/0.0254,'TPM')]; }),
          G('target-count','Cotton count implied by the twist and multiplier',
            [N('twist','Known twist',''),twistUnit(),N('multiplier','English twist multiplier','')],
            v => {
              if (v.unit !== 'TPI' && v.unit !== 'TPM') throw new Error('Select the twist unit.');
              return O('Implied cotton yarn count',((v.unit === 'TPM' ? v.twist*0.0254 : v.twist)/v.multiplier)**2,'Ne');
            })),
        5: E('The required force is a specification target, not a strength test result.',
          G('minimum-force','Breaking force required for target tenacity',
            [N('tenacity','Required tenacity','cN/tex'),tex()],
            v => O('Required breaking force',v.tenacity*v.tex,'cN'))),
        6: E('This translates an elongation requirement into a test distance; it does not predict when the specimen will break.',
          G('extension-target','Extension and clamp distance at target elongation',
            [N('gauge','Original gauge length','mm'),P('elongation','Target elongation',0,1e6)],
            v => [M.result('Extension target',v.gauge*v.elongation/100,'mm'),
              M.result('Final clamp distance at target',v.gauge*(1+v.elongation/100),'mm')])),
        7: E('CV does not uniquely recover readings; the original three-reading sample remains a calculation, not a machine CVm test.'),
        8: E('Use measured moisture regain and the agreed commercial regain, both expressed relative to dry mass.',
          G('measured-weight','Measured weight equivalent to a commercial target',
            [kg('target','Target commercial weight'),P('actual','Measured moisture regain',0,1000),P('agreed','Agreed commercial regain',0,1000)],
            v => O('Required measured weight',v.target*(100+v.actual)/(100+v.agreed),'kg'))),
        9: E('Use combined feed density and a common moisture basis.',
          G('delivery-count','Delivery count for a selected draft',
            [N('feed','Combined sliver feed','tex'),N('draft','Selected draft ratio','×')],
            v => O('Predicted delivery count',v.feed/v.draft,'tex')),
          G('feed-count','Combined feed for target delivery count',
            [N('delivery','Target delivery count','tex'),N('draft','Selected draft ratio','×')],
            v => O('Required combined feed',v.delivery*v.draft,'tex'))),
        10: E('Model ignores traveller lag. Theoretical capacity cannot be exceeded by running efficiency.',
          G('ring-efficiency','Efficiency required for target shift output',
            [kg('target','Target yarn per shift'),...ring()],
            v => O('Required running efficiency',M.rate(v.target,M.ringKg(v)),'%'))),
        11: E('Use the same yarn and comparable measuring tension. For a positive contraction, the finished yarn cannot be longer.',
          G('untwisted-length','Untwisted length for a finished length',
            [len('finish','Target twisted length'),P('contraction','Twist contraction',0,99.99)],
            v => O('Required untwisted length',v.finish/(1-v.contraction/100),'m'))),
        12: E('The computed speed must be checked against the winder’s speed limits.',
          G('winding-speed','Winding speed for target output',
            [N('output','Target winding output','kg/h'),W('heads','Assigned heads','heads'),
              P('efficiency','Running efficiency',0.0001),tex()],
            v => O('Required winding speed',v.output*1e6/(60*v.heads*v.efficiency/100*v.tex),'m/min'))),
        13: E('Start with raw fibre and preparation yield. Add spinning and then winding yield as known. Enter 100% only for a deliberate bypass.',
          G('stage-mass-balance','Stage outputs from available raw fibre',
            [kg('raw','Available raw fibre'),prep(),optional(spin()),optional(wind())],
            v => {
              const prepared=v.raw*v.prep/100;
              const rows=O('Prepared fibre',prepared,'kg');
              if (!Object.hasOwn(v,'spin')) {
                if (Object.hasOwn(v,'wind')) throw new Error('Enter spinning yield before winding yield, or clear winding yield for preparation only.');
                return rows;
              }
              const spun=prepared*v.spin/100;
              rows.push(M.result('Spun yarn',spun,'kg'));
              if (!Object.hasOwn(v,'wind')) return rows;
              const wound=spun*v.wind/100;
              return [...rows,M.result('Finished wound yarn',wound,'kg'),M.result('Total mass lost',v.raw-wound,'kg')];
            })),
        14: E('A total IPI rate does not reveal the thin, thick or nep count. Measure categories over the same specimen and thresholds.'),
        15: E('Uniformity index requires mean and upper-half mean from the same HVI specimen; it does not reconstruct the distribution.'),
        16: E('Both feeds use the same moisture basis. A two-feed blend can only land between their fibre percentages.',
          G('feed-weights','Feed weights for a target composition',
            [kg('total','Target blend weight'),P('target','Target fibre in blend'),P('shareA','Fibre in feed A'),P('shareB','Fibre in feed B')],
            v => {
              if (v.shareA === v.shareB) throw new Error(v.shareA === v.target ?
                'Both feeds have the target composition; many blend ratios work.' : 'Both feeds have the same composition and cannot reach the target.');
              const fraction=M.inRange((v.target-v.shareB)/(v.shareA-v.shareB),0,1,
                'Target fibre content must be between the two feed compositions.');
              return [M.result('Required feed A',v.total*fraction,'kg'),M.result('Required feed B',v.total*(1-fraction),'kg')];
            })),
        17: E('Use dry values on the same fabric-state basis. Extract all yarn in the selected direction and measure its straightened length at comparable tension. Each extraction route reports only one direction, not total GSM. Coating and finishing are not inferred.',
          G('required-ppi','Weft density for a target construction GSM',[gsm(),...woven()],
            v => {
              const slack=M.positive(v.gsm*25.4-v.epi*v.warp*M.factor(v.warpCrimp),
                'The warp alone meets or exceeds target GSM; positive weft density is not possible.');
              return O('Required weft density',slack/(v.weft*M.factor(v.weftCrimp)),'picks/in');
            }),
          G('warp-yarn-contribution','Warp contribution from extracted yarn',
            directionFields('warp'),
            v => O('Warp contribution only · dry yarn',10*v.length*v.tex/v.area,'g/m²')),
          G('weft-yarn-contribution','Weft contribution from extracted yarn',
            directionFields('weft'),
            v => O('Weft contribution only · dry yarn',10*v.length*v.tex/v.area,'g/m²'))),
        18: E('This translates a crimp specification into geometry, not a replacement for measuring yarn crimp.',
          G('straightened-length','Straightened length at specified crimp',
            [N('span','Measured fabric span','mm'),P('crimp','Specified crimp',0,1e6)],
            v => O('Implied straightened length',v.span*M.factor(v.crimp),'mm'))),
        19: E('Because the body ends round up, the exact width is not unique. The lower bound is exclusive and the upper bound inclusive.',
          G('warp-width-range','Width range for an exact number of ends',
            [W('ends','Total warp ends','ends'),N('epi','Ends per inch','ends/in'),
              N('selvedge','Extra selvedge ends, both sides','ends',0,1e9,true)],
            v => {
              const body=M.positive(v.ends-v.selvedge,'Total ends must exceed extra selvedge ends.');
              return [M.result('Width greater than', (body-1)/v.epi,'in'),M.result('Width at most',body/v.epi,'in')];
            })),
        20: E('Uniform denting only; use loom-state density and check commercially available reeds.',
          G('loom-epi','Loom density from an existing reed',
            [N('reed','Existing reed density','dents/in'),W('denting','Ends per dent','ends')],
            v => O('Warp density at reed',v.reed*v.denting,'ends/in'))),
        21: E('Uses net yarn available to the beam and does not assume a waste allowance.',
          G('maximum-beam-length','Beam length supported by available yarn',
            [kg('available','Net yarn available'),W('ends','Total warp ends','ends'),tex()],
            v => O('Available yarn length per end',v.available*1e6/(v.ends*v.tex),'m'))),
        22: E('This is a uniform-weft material check; enter actual insertion length and any known per-pick allowance together.',
          G('yarn-per-pick','Yarn length per pick under a mass budget',
            [kg('available','Net weft yarn budget'),W('picks','Total planned picks','picks'),tex()],
            v => O('Maximum yarn length per pick',v.available*1e6/(v.picks*v.tex),'m/pick'))),
        23: E('Use loom-state PPI and actual picking rate. The target may require more time rather than more than 100% efficiency.',
          G('loom-efficiency','Loom efficiency needed for a shift target',
            [len('target','Target loom-state length'),...loom()],
            v => O('Required running efficiency',M.rate(v.target,M.loomMetres(v)),'%'))),
        24: E('Base dry sizing estimates on matched oven-dry substrate mass, not wet pickup.',
          G('sized-yarn-mass','Sized yarn and dry size needed',
            [kg('before','Unsized dry yarn weight'),P('addon','Target dry size add-on',0,1e6)],
            v => [M.result('Dry size solids needed',v.before*v.addon/100,'kg'),
              M.result('Projected sized dry weight',v.before*M.factor(v.addon),'kg')])),
        25: E('Use one yarn count and one measured loop per counted stitch; mixed/tuck/float structures need independent construction evidence.',
          G('target-loop-length','Loop length for target knit construction GSM',
            [gsm(),tex(),N('density','Measured stitch density','stitches/cm²')],
            v => O('Required mean loop length',100*v.gsm/(v.tex*v.density),'mm')),
          G('target-knit-density','Stitch density for target knit construction GSM',
            [gsm(),tex(),N('length','Mean loop length','mm')],
            v => O('Required stitch density',100*v.gsm/(v.tex*v.length),'stitches/cm²'))),
        26: E('For a plain-knit grid only; measure both axes without stretching and at the same fabric state.',
          G('required-wales','Wale density for target stitch density',
            [N('density','Target stitch density','stitches/cm²'),N('courses','Course density','courses/cm')],
            v => O('Required wale density',v.density/v.courses,'wales/cm'))),
        27: E('Enter the target index using the centimetre convention; the reported loop length is in millimetres.',
          G('loop-from-tightness','Loop length for target tightness',
            [N('target','Target tightness index','√tex/cm'),tex()],
            v => O('Required loop length',10*Math.sqrt(v.tex)/v.target,'mm'))),
        28: E('Estimated for one loop per active needle, feed and revolution. Check required RPM with the machine limit.',
          G('cylinder-speed','Cylinder speed for target knitting output',
            [N('target','Target knitting output','kg/h'),...knit(),P('efficiency','Running efficiency',0.0001)],
            v => O('Required cylinder speed',v.target/(M.knitKgPerRpm(v)*v.efficiency/100),'RPM'))),
        29: E('Original requires actual stitch count and extracted length. The alternate translates a loop target into a comparison length.',
          G('sample-length-target','Expected yarn length for a sample',
            [W('stitches','Counted stitches','stitches'),N('loop','Target mean loop length','mm/stitch')],
            v => O('Comparison yarn length',v.stitches*v.loop,'mm'))),
        30: E('The original already converts known GSM and oz/yd². For a weighed swatch, this new mode sets a comparison weight, not a measurement.',
          G('swatch-weight','Target swatch weight for known area',
            [gsm(),N('area','Measured swatch area','cm²')],
            v => O('Target dry swatch weight',v.gsm*v.area/10000,'g'))),
        31: E('Use net fabric mass and select the same width basis used to measure the roll; tubular laid-flat width is doubled.',
          G('roll-gsm','GSM inferred from roll measurements',
            [kg('weight','Net roll weight'),len('length','Measured running length'),widthBasis(),widthCm()],
            v => O('Inferred roll-average GSM',v.weight*1000/(v.length*M.areaWidth(v.width,v.widthBasis)),'g/m²')),
          G('roll-linear-weight','Running weight from GSM and width',
            [N('gsm','Fabric weight','g/m²'),widthBasis(),widthCm(),
              optional(C('basis','Basis for optional roll quantity',[['kg','Net roll weight (kg)'],['m','Running length (m)']])),
              optional(N('amount','Roll quantity in selected unit',''))],
            v => {
              const perM=v.gsm*M.areaWidth(v.width,v.widthBasis)/1000;
              const rows=[M.result('Weight per running metre',perM,'kg/m'),
                M.result('Weight per running yard',perM*0.9144,'kg/yd')];
              if (!Object.hasOwn(v,'amount')) return rows;
              if (v.basis === 'kg') return [...rows,M.result('Implied running length',v.amount/perM,'m')];
              if (v.basis === 'm') return [...rows,M.result('Implied net roll weight',v.amount*perM,'kg')];
              throw new Error('Select the unit of the entered roll quantity.');
            })),
        32: E('The original converts all three quote bases with known GSM and width. Length-only conversion does not need fabric specifications.',
          G('length-price','Price per metre and yard without fabric specs',
            [C('basis','Quoted basis',[['m','Per running metre'],['yd','Per running yard']]),
              N('price','Quoted amount','currency',0)],
            v => {
              if (v.basis !== 'm' && v.basis !== 'yd') throw new Error('Select the quoted length basis.');
              const perM=v.basis==='m'?v.price:v.price/0.9144;
              return [M.result('Price per running metre',perM,'/m'),M.result('Price per running yard',perM*0.9144,'/yd')];
            })),
        33: E('Result is litres of bath per kg of dry fabric; it must be checked against the machine’s working range.',
          G('bath-ratio','Liquor ratio from bath volume and dry load',
            [N('bath','Bath volume','L'),kg('weight','Dry fabric weight')],
            v => O('Liquor per kg dry fabric',v.bath/v.weight,'L/kg'))),
        34: E('Choose exactly the recipe basis. OWF is a percentage of dry fabric; g/L uses bath litres. Concentrate strength is not inferred.',
          G('reverse-owf','% OWF from dye grams and dry fabric',
            [N('grams','Dye or chemical mass','g',0),kg('batch','Dry fabric weight')],
            v => O('Equivalent dose on dry fabric',v.grams/(10*v.batch),'% OWF')),
          G('reverse-gl','g/L from dye grams and bath volume',
            [N('grams','Dye or chemical mass','g',0),N('batch','Bath volume','L')],
            v => O('Equivalent dose per litre of bath',v.grams/v.batch,'g/L')),
          G('bath-and-dose','Bath volume and optional g/L dose from dry load',
            [kg('load','Dry fabric load'),N('ratio','Approved liquor ratio','L/kg'),
              optional(N('dose','Recipe dose','g/L',0))],
            v => {
              const bath=v.load*v.ratio;
              const rows=O('Planned bath volume',bath,'L');
              if (Object.hasOwn(v,'dose')) rows.push(M.result('Dye or chemical to weigh',bath*v.dose,'g'));
              return rows;
            })),
        35: E('Use concentration in g/L measured on the same chemical basis as the required mass. The stock-volume route does not infer diluent or a final volume.',
          G('mixed-strength','Final concentration from stock and diluent amounts',
            [N('stock','Stock concentration','g/L'),N('stockVolume','Stock solution used','L'),N('diluent','Diluent added','L',0)],
            v => [M.result('Projected final concentration',v.stock*(v.stockVolume/(v.stockVolume+v.diluent)),'g/L'),
              M.result('Combined volume',v.stockVolume+v.diluent,'L')]),
          G('stock-volume-from-mass','Stock liquid for a required chemical mass',
            [N('mass','Required active dye or chemical mass','g',0),
              N('strength','Known stock strength of same active substance','g/L')],
            v => O('Stock solution to measure',1000*(v.mass/v.strength),'mL'))),
        36: E('Target wet weight is only a control point. Measure actual wet mass immediately after padding.',
          G('pad-wet-target','Wet fabric weight at target pickup',
            [N('dry','Dry fabric weight','g'),P('pickup','Target wet pickup',0,1000)],
            v => [M.result('Retained bath liquid target',v.dry*v.pickup/100,'g'),
              M.result('Wet fabric weight target',v.dry*M.factor(v.pickup),'g')])),
        37: E('Bath solids are % by mass. Calculation assumes all picked-up solids remain after drying; does not infer cure, fixation or a working chemistry.',
          G('bath-solids-target','Bath solids for a theoretical dry add-on',
            [P('addon','Target theoretical dry add-on',0,1000),P('pickup','Measured wet pickup',0.0001,1000)],
            v => {
              const fraction=M.inRange(v.addon/v.pickup,0,1 + Number.EPSILON,
                'Target add-on cannot exceed pickup when bath solids cannot exceed 100% by mass.');
              return O('Theoretical bath solids by mass',Math.min(100,fraction*100),'%');
            })),
        38: E('This mass balance describes disappearance from the bath only. Fixation to fabric requires separate evidence.',
          G('bath-residual-target','Residual bath dye at a target exhaustion',
            [N('initial','Initial bath dye mass','g'),P('exhaustion','Target bath exhaustion')],
            v => O('Residual dye mass at target',v.initial*(1-v.exhaustion/100),'g'))),
        39: E('Loss-only dry-mass balance. Do not use across a stage that adds finish, size or moisture.',
          G('required-input','Dry input required for target output',
            [kg('target','Target dry output'),P('yield','Expected stage yield',0.0001)],
            v => [M.result('Required dry input',v.target/(v.yield/100),'kg'),
              M.result('Expected dry loss',v.target*(100-v.yield)/v.yield,'kg')]),
          G('expected-output','Expected dry output from available input',
            [kg('input','Available dry input'),P('yield','Expected stage yield')],
            v => [M.result('Expected dry output',v.input*v.yield/100,'kg'),
              M.result('Expected dry loss',v.input*(100-v.yield)/100,'kg')])),
        40: E('Mathematical projection only. Changes are signed relative to initial state. No change defaults are assumed.',
          G('initial-gsm-target','Initial GSM for target finished GSM',
            [N('target','Target finished GSM','g/m²'),change('length','Expected length change'),
              change('width','Expected width change'),change('mass','Expected dry mass change')],
            v => O('Required initial GSM',v.target*M.factor(v.length)*M.factor(v.width)/M.factor(v.mass),'g/m²')),
          G('implied-mass-change','Dry mass change implied by measured GSM and dimensions',
            [N('initial','Initial measured GSM','g/m²'),N('finish','Finished measured GSM','g/m²'),
              change('length','Measured length change'),change('width','Measured width change')],
            v => O('Implied dry mass change',100*(v.finish/v.initial*M.factor(v.length)*M.factor(v.width)-1),'%')))
      });
    }
  }

  const api = Object.freeze({ goals: TextileGoalCatalogue.build() });
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.VesaTextileGoalModes = api;
})(globalThis);
