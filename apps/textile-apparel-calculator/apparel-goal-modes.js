/**
 * Goal-specific inverses and engineering targets for apparel catalogue IDs 41–80.
 * Exposes {goals} to the calculator presenter in browsers and Node. The original
 * measured/forward models, methods and certification decisions are not owned here.
 */
(function (root) {
  'use strict';

  /**
   * Stateless planner. Every mode states the minimum known inputs for that
   * decision and returns labelled numeric results. The host handles field
   * validation; mode solvers additionally check physical cross-field domains.
   */
  class ApparelGoalModes {
    static field(key,label,unit='',min=0,max=1e9,integer=false) {
      return Object.freeze({key,label,unit,min,max,integer});
    }
    static positive(key,label,unit='',max=1e9) { return this.field(key,label,unit,0.000001,max); }
    static count(key,label,min=1) { return this.field(key,label,'',min,1e9,true); }
    static choice(key,label,values) {
      return Object.freeze({key,label,options:Object.freeze(values.map(([value,label])=>Object.freeze({value,label})))});
    }
    static output(label,value,unit='') {
      this.require(Number.isFinite(value),'The result is outside the supported numeric range.');
      return {label,value:Object.is(value,-0)?0:value,unit};
    }
    static require(condition,message) { if(!condition) throw new RangeError(message); }

    /**
     * Plan with whole count boundaries, treating only floating-point noise at
     * an integer as exact. Refuse impractically large counts instead of emitting
     * integers a JS number cannot reliably distinguish.
     */
    static whole(value,round) {
      this.require(Number.isFinite(value)&&value>=0&&value<=1e9,'The whole count must be between 0 and 1 billion.');
      const closest=Math.round(value);
      const exact=Math.abs(value-closest)<=4*Number.EPSILON*Math.max(1,value)?closest:value;
      return Math[round](exact);
    }

    /**
     * Keep the requested output and per-mode inputs immutable. The note
     * explains measurement-only, infeasible, non-unique or model boundaries.
     */
    static entry(note,...modes) { return Object.freeze({note,modes:Object.freeze(modes)}); }
    static mode(key,label,fields,solve) {
      return Object.freeze({key,label,fields:Object.freeze(fields),solve});
    }
    static common() {
      return {
        F:this.field.bind(this), P:this.positive.bind(this), N:this.count.bind(this), Q:this.choice.bind(this),
        O:this.output.bind(this), R:this.entry.bind(this), M:this.mode.bind(this), B:this.require.bind(this),
        W:this.whole.bind(this)
      };
    }

    /** Lab targets are projections or translations, never substitute readings. */
    static testing() {
      const {F,P,O,R,M,B}=this.common();
      return {
        41:R('Use a signed dimensional change from matching wash conditions and one direction at a time. A projected reading is not a wash-test result.',
          M('after-wash','Project a measurement after washing',[
            P('before','Dimension before wash','cm'),F('change','Tested change (negative = shrinkage)','%',-99.999,1000)
          ],v=>[O('Projected dimension after wash',v.before*(1+v.change/100),'cm')])),
        42:R('The offset and paired-diagonal methods cannot be substituted for each other. Only an absolute offset limit supplied for this same geometry can be used.',
          M('offset-limit','Find the largest allowed sideways offset',[
            P('span','Reference span in the selected offset method','cm'),F('limit','Specified absolute skew limit','%',0,100)
          ],v=>[O('Largest absolute sideways offset',v.span*v.limit/100,'cm')])),
        43:R('This predicts a length at the same stated load and direction as the tested stretch. It cannot predict a load, stretch curve or another fabric’s response.',
          M('loaded-length','Project loaded length from tested stretch',[
            P('base','Original gauge length','cm'),F('stretch','Tested stretch at the stated load','%',0,10000)
          ],v=>[O('Projected loaded length',v.base*(1+v.stretch/100),'cm')])),
        44:R('Use the same recovery interval and gauge points. Recovery alone cannot determine dimensions without an original and stretched length.',
          M('relaxed-length','Find relaxed length from recovery',[
            P('base','Original gauge length','cm'),P('peak','Stretched gauge length','cm'),F('recovery','Tested recovery','%',0,10000)
          ],v=>{
            B(v.peak>v.base,'Stretched length must exceed original length.');
            const relaxed=v.peak-(v.peak-v.base)*v.recovery/100;
            B(relaxed>0,'That recovery implies a non-positive relaxed length.');
            return [O('Relaxed length implied by recovery',relaxed,'cm'),O('Implied growth',100*(relaxed-v.base)/v.base,'%')];
          })),
        45:R('ΔE does not identify a unique colour or correction recipe. Measure both CIELAB triples under matching conditions and keep the buyer’s stated method and tolerance.'),
        46:R('A normalized reading cannot determine the airflow–pressure curve or predict another test pressure. Retain the measurement-based calculator and a comparable test setup.'),
        47:R('Both pressures come from the test method. A corrected result alone cannot separate burst and diaphragm pressures; never correct a value already corrected by the instrument.'),
        48:R('Use a specified target and a comparable unseamed fabric result. The force threshold is not measured seam strength or a failure classification.',
          M('required-seam-force','Find seam force required by a target',[
            P('fabric','Unseamed breaking force','N'),F('target','Required seam efficiency','%',0,1000)
          ],v=>[O('Seam breaking force at target',v.fabric*v.target/100,'N')]))
      };
    }

    /** Pattern and marker tools retain size mix, width, loss basis and no seams default. */
    static cutting() {
      const {F,P,N,Q,O,R,M,B,W}=this.common();
      const basis=Q('basis','Allowance basis',[['loss','True loss (% of gross)'],['buffer','Booking buffer (% of net)']]);
      return {
        49:R('The original equation already finds cut size. This direction uses positive shrinkage for reduction, excludes seam allowances and needs matching tested fabric shrinkage.',
          M('finished-size','Project finished size from a cut size',[
            P('cut','Cut measurement before shrinkage (no seam allowance)','cm'),F('shrink','Tested shrinkage (negative = growth)','%',-99,99)
          ],v=>[O('Projected finished measurement',v.cut*(1-v.shrink/100),'cm')])),
        50:R('Only use for a consistent grade interval between the two sizes; do not infer a brand or approved grade table.',
          M('grade-increment','Find the observed increment per size step',[
            P('base','Base point of measure','cm'),P('next','Other size’s point of measure','cm'),F('steps','Signed steps (+ larger, − smaller)','',-50,50,true)
          ],v=>{
            B(v.steps!==0,'Zero size steps cannot determine a unique increment.');
            return [O('Implied change for one size step up',(v.next-v.base)/v.steps,'cm')];
          })),
        51:R('This is a length budget at the stated usable marker width and placed area, not proof the patterns nest.',
          M('marker-length-limit','Find the longest marker at target efficiency',[
            P('area','Total placed pattern area','m²'),P('width','Usable marker width','m'),P('target','Minimum marker efficiency','%',100)
          ],v=>[O('Maximum marker length at target',100*v.area/(v.width*v.target),'m')])),
        52:R('Compare the same width and size mix. The target is metres per garment, not the total difference between markers.',
          M('proposed-marker-limit','Find how long the proposed marker may be',[
            P('aLen','Current marker length','m'),N('aSets','Garment sets in current marker'),N('bSets','Garment sets in proposed marker'),F('save','Desired fabric saving per garment','m/pc')
          ],v=>{
            const allowance=v.aLen/v.aSets-v.save;
            B(allowance>0,'That saving leaves no positive fabric consumption per garment.');
            return [O('Maximum proposed marker length',allowance*v.bSets,'m'),O('Maximum proposed consumption',allowance,'m/pc')];
          })),
        53:R('An existing marker’s consumption is valid only at its original usable width and size mix. Fabric budgets do not guarantee complete lays, marker nesting or matching lots.',
          M('stock-piece-budget','Estimate whole garment sets from usable fabric',[
            F('stock','Fabric available for these marker runs','m'),P('length','Existing usable marker length','m'),N('sets','Whole garment sets in this marker')
          ],v=>{
            const runs=W(v.stock/v.length,'floor');
            return [O('Whole sets in complete marker runs',W(runs*v.sets,'floor'),'pcs'),O('Complete marker runs',runs),O('Unallocated fabric',Math.max(0,v.stock-runs*v.length),'m')];
          })),
        54:R('These are net cut-area results for one material only. Put body, rib, contrast and lining on their own basis; allow separately for loss.',
          M('stock-from-area','Find net fabric weight for this order',[
            P('area','Total approved cut area for this fabric','m²/pc'),P('gsm','Measured GSM of this fabric','g/m²'),N('quantity','Garments')
          ],v=>[O('Net fabric for the order',v.area*v.gsm*v.quantity/1000,'kg'),O('Net mass for this fabric per garment',v.area*v.gsm,'g/pc')]),
          M('quantity-from-fabric','Find net whole garments from available fabric',[
            P('area','Total approved cut area for this fabric','m²/pc'),P('gsm','Measured GSM of this fabric','g/m²'),F('stock','Net fabric available after loss','kg')
          ],v=>[O('Whole garment equivalents',W(1000*v.stock/(v.area*v.gsm),'floor'),'pcs')])),
        55:R('Use one identical marker and one known combined end/splice allowance for every ply. Different rolls, layouts and defects need separate planning.',
          M('plies-from-roll','Find complete plies from available fabric',[
            P('length','Marker length','m'),F('allow','Total end plus splice allowance per ply','m'),F('stock','Usable fabric available','m')
          ],v=>{
            const per=v.length+v.allow, count=W(v.stock/per,'floor');
            return [O('Maximum complete plies',count),O('Unallocated fabric',Math.max(0,v.stock-count*per),'m')];
          }),
          M('marker-length-from-stock','Find maximum marker length for a required lay',[
            P('stock','Usable fabric available','m'),N('plies','Required complete plies'),F('allow','Total end plus splice allowance per ply','m')
          ],v=>{
            const reserved=v.plies*v.allow, marker=(v.stock-reserved)/v.plies;
            B(marker>0,'The known allowances leave no positive marker length for this lay.');
            return [O('Maximum marker length per ply',marker,'m'),O('Fabric reserved for allowances',reserved,'m')];
          })),
        56:R('Choose the same true-loss or net-buffer basis used for the booking. A budget lower than net need does not imply negative loss.',
          M('net-from-gross','Find net fabric covered by a gross booking',[
            basis,P('gross','Gross fabric booked','kg'),F('rate','Loss or buffer rate','%',0,999)
          ],v=>{
            B(v.basis!=='loss'||v.rate<100,'True loss must be below 100%.');
            return [O('Net fabric covered',v.basis==='loss'?v.gross*(1-v.rate/100):v.gross/(1+v.rate/100),'kg')];
          }),
          M('rate-from-budget','Find the maximum rate this booking can cover',[
            basis,P('net','Net fabric needed','kg'),P('gross','Gross booking budget','kg')
          ],v=>{
            B(v.gross>=v.net,'The gross budget is below the net requirement.');
            return [O(v.basis==='loss'?'Maximum true loss':'Maximum extra booking buffer',
              100*(v.gross-v.net)/(v.basis==='loss'?v.gross:v.net),'%')];
          }))
      };
    }

    /** Sewing and trim inverses do not guess stitch construction or stock quality. */
    static sewing() {
      const {F,P,N,O,R,M,B,W}=this.common();
      return {
        57:R('Use the same stitch construction, density, fabric and machine settings. To calibrate one thread spec, measure thread used in the sewn stitches only; do not include tails, rejects or extra booking waste.',
          M('seam-from-thread','Find allowable seam length from thread budget',[
            F('budget','Thread available per garment','m/pc'),P('factor','Verified thread factor','m/m',1000),F('extra','Thread wastage allowance','%',0,999)
          ],v=>[O('Maximum sewn seam length',v.budget/(v.factor*(1+v.extra/100)),'m/pc')]),
          M('factor-from-sample','Find a thread factor from a sewn sample',[
            P('seam','Total sewn sample seam length','m'),P('thread','Thread used from the selected thread spec','m')
          ],v=>[O('Measured thread factor for this setup',v.thread/v.seam,'m/m')])),
        58:R('A whole cone count corresponds to a range, not one original thread requirement. Treat each colour, thread and machine allocation separately.',
          M('length-from-cones','Find usable thread or the cone count range',[
            N('count','Whole cones on the same basis',0),P('usable','Usable thread per cone','m')
          ],v=>v.count===0?[O('Usable thread on hand',0,'m')]:[
            O('Usable thread on hand / inclusive upper bound',v.count*v.usable,'m'),
            O('Exclusive lower bound for this required cone count',(v.count-1)*v.usable,'m')
          ])),
        59:R('The current conversion already handles both directions. Fractional densities convert mathematically; machine setting is separate.'),
        60:R('Attachment ratio here is seam length divided by relaxed loop length. It is not an elastic recovery or wash-test claim.',
          M('cut-from-attachment','Find cut length from seam and attachment ratio',[
            P('seam','Attachment seam at stitch line','cm'),P('ratio','Approved seam-to-relaxed-loop ratio','×'),F('overlap','Known join overlap','cm')
          ],v=>{
            const loop=v.seam/v.ratio;
            return [O('Relaxed loop length',loop,'cm'),O('Cut length including join overlap',loop+v.overlap,'cm')];
          })),
        61:R('Area is cuttable fabric before folding; use a measured or approved yield. It cannot infer strip fit or joins from fabric area alone.',
          M('fabric-for-binding','Find fabric area for a usable binding length',[
            P('binding','Usable finished length of binding strips','m'),P('strip','Unfolded cut-strip width','cm'),P('yield','Verified yield including trim and joins','%',100)
          ],v=>[O('Required usable fabric area',v.binding*(v.strip/100)/(v.yield/100),'m²')])),
        62:R('The usable width and efficiency must describe this fusible layout; the amount is an estimate and not a nesting result.',
          M('fusible-piece-budget','Find garment equivalents from interlining stock',[
            F('available','Usable interlining on hand','m'),P('area','Fusible pattern area per garment','m²/pc'),P('width','Usable interlining width','m'),P('eff','Verified fusible lay efficiency','%',100)
          ],v=>[O('Net whole garment equivalents',W(v.available*v.width*v.eff/100/v.area,'floor'),'pcs')])),
        63:R('Only synchronized heads doing the same design are counted. Use effective stitch speed and known handling; do not count the same downtime twice.',
          M('pieces-in-time','Find pieces that fit into an embroidery time slot',[
            F('available','Available run time','min'),N('heads','Active synchronized heads'),N('stitches','Stitches per design'),P('spm','Effective stitch speed','stitches/min'),F('handling','Known handling per batch','min')
          ],v=>{
            const per=v.stitches/v.spm+v.handling, count=W(v.available/per,'floor');
            return [O('Maximum pieces in whole batches',W(count*v.heads,'floor'),'pcs'),O('Whole batches',count),O('Minutes per batch',per,'min')];
          }),
          M('heads-for-time','Find active heads needed for a time slot',[
            N('pieces','Pieces to embroider'),F('available','Available run time','min'),N('stitches','Stitches per design'),P('spm','Effective stitch speed','stitches/min'),F('handling','Known handling per batch','min')
          ],v=>{
            const per=v.stitches/v.spm+v.handling, batches=W(v.available/per,'floor');
            B(batches>0,'Not enough time for one complete batch, regardless of the number of heads.');
            const heads=W(v.pieces/batches,'ceil');
            return [O('Minimum synchronized heads',heads,'heads'),O('Whole batches required',W(v.pieces/heads,'ceil')),O('Minutes per batch',per,'min')];
          }),
          M('speed-for-deadline','Find the stitch speed needed to meet a deadline',[
            N('pieces','Pieces to embroider'),N('heads','Active synchronized heads'),N('stitches','Stitches per design'),
            P('available','Available run time','min'),F('handling','Known handling per batch','min')
          ],v=>{
            const batches=W(v.pieces/v.heads,'ceil'), stitching=v.available-batches*v.handling;
            B(stitching>0,'The available time does not cover all handling and leave time for stitching.');
            const speed=batches*v.stitches/stitching;
            return [O('Minimum effective speed at a whole stitches/min setting',W(speed,'ceil'),'stitches/min'),
              O('Batches required',batches),O('Time left for stitching',stitching,'min')];
          })),
        64:R('Enter measured wet deposit and actual covered area for one ink/layer. The result excludes process reserves unless already left out of available paste.',
          M('repeats-from-paste','Find whole print repeats from usable wet paste',[
            F('paste','Usable wet paste for this ink/layer','kg'),P('area','Actual covered area per repeat','m²'),P('deposit','Measured wet deposit','g/m²')
          ],v=>{
            const each=v.area*v.deposit;
            return [O('Maximum whole repeats',W(1000*v.paste/each,'floor')),O('Wet paste per repeat',each,'g')];
          }))
      };
    }

    /** IE modes preserve line time vs operator time and the original cost scope. */
    static industrial() {
      const {F,P,N,Q,O,R,M,B,W}=this.common();
      const allowanceBasis=Q('basis','Allowance convention',[['basic','Percent of basic time'],['standard','Percent of standard time']]);
      return {
        65:R('Use the recorded time-study convention. Back-calculation does not set a fair rating, allowance policy or operation standard.',
          M('observed-time-target','Find observed time consistent with a standard-minute target',[
            P('standard','Target standard minutes','min'),P('rating','Verified performance rating','%',300),allowanceBasis,F('allow','Allowance under the selected convention','%',0,999)
          ],v=>{
            B(v.basis!=='standard'||v.allow<100,'A standard-time allowance must be below 100%.');
            const basic=v.basis==='basic'?v.standard/(1+v.allow/100):v.standard*(1-v.allow/100);
            return [O('Basic time implied by target',basic,'min'),O('Observed time implied by target',100*basic/v.rating,'min')];
          }),
          M('allowance-from-study','Find the allowance implied by a standard time',[
            P('observed','Average observed operation time','min'),P('rating','Verified performance rating','%',300),
            P('standard','Stated standard time','min'),allowanceBasis
          ],v=>{
            const basic=v.observed*(v.rating/100), extra=v.standard-basic;
            B(extra>=-4*Number.EPSILON*Math.max(basic,v.standard),'The standard time is below basic time; no non-negative allowance fits.');
            const basis=v.basis==='basic'?basic:v.standard;
            return [O(v.basis==='basic'?'Implied allowance on basic time':'Implied allowance on standard time',100*Math.max(0,extra)/basis,'%'),
              O('Basic time',basic,'min')];
          })),
        66:R('Accepted pieces and SMV can calculate earned minutes only for one style here. A mixed-style line requires the sum of accepted pieces × SMV for each style.',
          M('efficiency-from-pieces','Find line efficiency from accepted pieces and SMV',[
            N('pieces','Accepted pieces for this one style',0),P('smv','Standard minutes per garment','min/pc'),P('attended','Total attended operator minutes','min')
          ],v=>[O('Line efficiency',100*v.pieces*v.smv/v.attended,'%'),O('Earned standard minutes',v.pieces*v.smv,'min')])),
        67:R('Use the sum of available operator minutes, not shift clock time. Assumed efficiency gives a planning result, not a commitment.',
          M('minutes-for-target','Find operator minutes needed for a target',[
            N('pieces','Target acceptable garments'),P('smv','Garment SMV','min/pc'),P('eff','Planned line efficiency','%',300)
          ],v=>[O('Required operator time',100*v.pieces*v.smv/v.eff,'operator-min')]),
          M('smv-ceiling','Find the largest SMV compatible with your target',[
            N('pieces','Target acceptable garments'),P('minutes','Available operator minutes','operator-min'),P('eff','Planned line efficiency','%',300)
          ],v=>[O('Maximum garment SMV at target',v.minutes*v.eff/(100*v.pieces),'min/pc')]),
          M('efficiency-for-target','Find the line efficiency needed for a shift target',[
            N('pieces','Target acceptable garments'),P('smv','Garment SMV','min/pc'),P('minutes','Available minutes summed across operators','operator-min')
          ],v=>{
            const earned=v.pieces*v.smv, efficiency=100*(earned/v.minutes);
            return [O(efficiency>100+1e-9?'Required efficiency (above 100%; review inputs)':'Required line efficiency',efficiency,'%'),
              O('Earned standard minutes required',earned,'min')];
          })),
        68:R('Minimum station count is for one operation, within identical parallel stations and excluding downtime. Passing one operation cannot clear the entire line.',
          M('stations-for-rate','Find parallel stations needed at one operation',[
            P('cycle','Observed cycle per station','min/pc'),P('rate','Required steady output','pcs/h')
          ],v=>{
            const stations=W(v.rate*v.cycle/60,'ceil');
            return [O('Minimum whole parallel stations',stations),O('Theoretical capacity at that count',60*stations/v.cycle,'pcs/h')];
          })),
        69:R('Balance and takt are different. Work content and workstation count set a theoretical ideal, not a feasible assignment of indivisible tasks.',
          M('cycle-for-balance','Find the cycle ceiling for a balance target',[
            P('work','Total operation work content','min/pc'),N('stations','Active stations'),P('eff','Target balance efficiency','%',100)
          ],v=>[O('Longest limiting cycle at target',100*v.work/(v.stations*v.eff),'min/pc'),
            O('Theoretical minimum cycle with perfect balance',v.work/v.stations,'min/pc')])),
        70:R('Here net time is line clock time. Demand from pace is an upper bound and does not guarantee a balance or yield.',
          M('demand-at-takt','Find whole units covered by a planned line pace',[
            F('time','Net available line time','min'),P('takt','Planned minutes per completed unit','min/pc')
          ],v=>[O('Whole units at that pace',W(v.time/v.takt,'floor'),'pcs')])),
        71:R('Use the same stable process boundary and consistent averages. This is not a WIP cap guaranteed to meet an individual shipment date.',
          M('wip-for-flow','Find the average WIP corresponding to a flow-time target',[
            P('rate','Average throughput','pcs/h'),F('target','Target average flow time','h')
          ],v=>[O('Average WIP implied at the target',v.rate*v.target,'pcs')])),
        72:R('SMV and minute rate must refer to the same labour pool. A cost ceiling excludes materials, overhead and other labour not in the entered rate.',
          M('paid-minute-ceiling','Find the largest paid-minute rate at a cost target',[
            F('budget','Direct labour cost ceiling','currency/pc'),P('smv','Garment SMV','min/pc'),P('eff','Planned efficiency','%',300)
          ],v=>[O('Maximum cost per paid minute',v.budget*v.eff/(100*v.smv),'currency/min')]))
      };
    }

    /** Explicitly user-supplied targets: no sampling, certification or buyer release. */
    static quality() {
      const {F,P,N,Q,O,R,M,B,W}=this.common();
      const pointBasis=Q('basis','Buyer’s score basis',[['m','Points per 100 m²'],['yd','Points per 100 yd²']]);
      const limitFields=[F('low','Lower specification limit','',-1e7,1e7),F('high','Upper specification limit','',-1e7,1e7)];
      return {
        73:R('DHU counts all defects; defective rate counts affected garments. Either metric needs its own buyer-specified target; neither is AQL or lot acceptance.',
          M('max-defect-count','Find a defect-count budget from a DHU target',[
            N('inspected','Units inspected'),F('limit','Specified DHU limit','defects/100 pcs')
          ],v=>[O('Maximum whole defect findings at target',W(v.inspected*v.limit/100,'floor'))]),
          M('max-affected-pieces','Find the maximum affected garments at a rate target',[
            N('inspected','Units inspected'),F('limit','Specified defective-rate limit','%',0,100)
          ],v=>[O('Maximum whole affected garments',W(v.inspected*v.limit/100,'floor'),'pcs')]),
          M('rate-from-affected','Find defective rate without a total defect count',[
            N('inspected','Garments inspected'),N('affected','Affected garments counted once each',0)
          ],v=>{
            B(v.affected<=v.inspected,'Affected garments cannot exceed inspected garments.');
            return [O('Defective garment rate',100*v.affected/v.inspected,'%')];
          })),
        74:R('Use one processed/inspected denominator and count only first-pass passes before rework. A rate alone cannot recover original counts.',
          M('first-pass-target','Find the minimum first-pass pieces for a target',[
            N('processed','Units processed'),F('target','Minimum first-pass rate','%',0,100)
          ],v=>{
            const good=W(v.processed*v.target/100,'ceil');
            return [O('Minimum first-pass good units',good,'pcs'),O('Maximum units not passing first time',v.processed-good,'pcs')];
          })),
        75:R('Enter a buyer-specified score limit and already-defined score basis. This is only an area-based points budget, not scoring, inspection or acceptance.',
          M('point-budget','Find a points budget at the buyer’s score limit',[
            pointBasis,P('length','Inspected length','m'),P('width','Inspected usable width','m'),F('limit','Specified maximum score (on selected basis)')
          ],v=>[O('Maximum whole assigned points at the limit',
            W(v.limit*v.length*v.width/(100*(v.basis==='yd'?0.9144**2:1)),'floor'),'points')])),
        76:R('Use stable process data and an appropriate within-process sigma. These are planning ranges or limits, not proof of capability or inspection acceptance.',
          M('sigma-for-cp','Find maximum sigma for a Cp target',[
            ...limitFields,P('target','Required Cp','index')
          ],v=>{
            B(v.high>v.low,'Upper specification must exceed lower specification.');
            return [O('Maximum within-process sigma for target Cp',(v.high-v.low)/(6*v.target),'')];
          }),
          M('mean-window-cpk','Find the feasible mean window for a Cpk target',[
            ...limitFields,P('sigma','Measured within-process sigma'),P('target','Required Cpk','index')
          ],v=>{
            B(v.high>v.low,'Upper specification must exceed lower specification.');
            const margin=3*v.sigma*v.target;
            const low=v.low+margin, high=v.high-margin;
            B(low<=high,'This Cpk target is impossible at the stated sigma, even with perfect centering.');
            return [O('Lowest process mean meeting target',low),O('Highest process mean meeting target',high),O('Best Cpk possible at this sigma',(v.high-v.low)/(6*v.sigma),'index')];
          }),
          M('sigma-for-cpk','Find maximum sigma at a known mean and Cpk target',[
            ...limitFields,F('mean','Measured stable process mean','',-1e7,1e7),P('target','Required positive Cpk','index')
          ],v=>{
            B(v.high>v.low,'Upper specification must exceed lower specification.');
            const margin=Math.min(v.high-v.mean,v.mean-v.low);
            B(margin>0,'A positive Cpk is impossible while the process mean is at or outside specification.');
            return [O('Maximum within-process sigma for target Cpk',margin/(3*v.target)),
              O('Distance to nearer specification limit',margin)];
          })),
        77:R('A total fabric cost does not identify several component prices. Hold other components’ total cost fixed to solve one fabric’s price ceiling; keep currency and weight basis consistent.',
          M('component-price-ceiling','Find one fabric’s maximum price within a garment budget',[
            F('budget','Total fabric cost ceiling per garment','currency/pc'),F('others','Combined cost of all other fabrics','currency/pc'),P('usage','Usage of the fabric being priced','kg/pc')
          ],v=>{
            B(v.budget>=v.others,'Other fabrics already exceed the entire budget.');
            return [O('Maximum price for this fabric',(v.budget-v.others)/v.usage,'currency/kg')];
          })),
        78:R('Hold fabric, accepted output and approved weight basis consistent. The result is a fabric-use planning ceiling, not cost variance.',
          M('weight-at-variance-target','Find the maximum fabric usage at a variance limit',[
            P('rate','Approved fabric weight per accepted garment','kg/pc'),N('pieces','Accepted garments'),F('limit','Allowed relative variance (negative = saving)','%',-100,1000)
          ],v=>{
            const allowed=v.rate*v.pieces;
            return [O('Approved fabric allowance',allowed,'kg'),O('Maximum planned actual usage',allowed*(1+v.limit/100),'kg')];
          })),
        79:R('Use a single process boundary and finished dry output. Reused water is separate and cannot offset the freshwater budget in this calculation.',
          M('freshwater-budget','Find fresh water budget at a target intensity',[
            P('output','Finished dry output','kg'),F('target','Specified freshwater intensity ceiling','L/kg')
          ],v=>[O('Maximum freshwater input',v.output*v.target,'L')])),
        80:R('Only independent thermal energy can be added after electricity. Match the process boundary and dry output; no emissions estimate is inferred.',
          M('thermal-energy-budget','Find the remaining non-overlapping thermal budget',[
            P('output','Finished dry output','kg'),F('target','Target total energy intensity','kWh/kg'),F('electric','Metered electricity (same boundary)','kWh')
          ],v=>{
            const total=v.output*v.target;
            B(v.electric<=total,'Electricity alone already exceeds the target energy budget.');
            return [O('Maximum non-overlapping thermal input',3.6*(total-v.electric),'MJ'),O('Total energy budget',total,'kWh')];
          }))
      };
    }

    /** Every existing catalogue ID receives an explicit reverse policy. */
    static describe() {
      return Object.freeze({...this.testing(),...this.cutting(),...this.sewing(),...this.industrial(),...this.quality()});
    }
  }

  const exported=Object.freeze({goals:ApparelGoalModes.describe()});
  if(typeof module==='object'&&module.exports)module.exports=exported;
  else root.VesaApparelGoalModes=exported;
}(globalThis));
