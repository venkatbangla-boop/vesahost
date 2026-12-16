/**
 * Calculator presentation and ephemeral form state. Owns only the calculator DOM;
 * the shared VESA shell owns navigation and preferences, and the formula engine
 * owns validation and arithmetic. No calculation data is written to storage,
 * transferred to another app, placed in a URL, or sent to a server.
 */
(function (global) {
  'use strict';

  const LANGUAGES = Object.freeze(['en', 'bn', 'hi', 'ta', 'es']);
  const INTL = Object.freeze({en:'en',bn:'bn',hi:'hi',ta:'ta',es:'es'});
  const COPY = Object.freeze({
    title: ['Calculator','ক্যালকুলেটর','कैलकुलेटर','கணிப்பான்','Calculadora'],
    close: ['Close','বন্ধ করুন','बंद करें','மூடு','Cerrar'],
    kicker: ['VESA ENGINEERING TOOLS','VESA প্রকৌশল টুলস','VESA इंजीनियरिंग टूल','VESA பொறியியல் கருவிகள்','HERRAMIENTAS DE INGENIERÍA VESA'],
    intro: ['From yarn preparation to factory performance. Choose a calculation, enter your values and see the result and its working basis.','সুতা প্রস্তুতি থেকে কারখানার কর্মদক্ষতা পর্যন্ত। হিসাব বেছে মান লিখুন, তারপর ফল ও হিসাবের ভিত্তি দেখুন।','धागे की तैयारी से कारखाने के प्रदर्शन तक। गणना चुनें, मान भरें और परिणाम व उसका आधार देखें।','நூல் தயாரிப்பு முதல் தொழிற்சாலை செயல்திறன் வரை. கணக்கைத் தேர்வுசெய்து, மதிப்புகளை உள்ளிட்டு முடிவையும் அதன் அடிப்படையையும் பாருங்கள்.','De la preparación del hilo al rendimiento de fábrica. Elige un cálculo, introduce los valores y consulta el resultado y su fundamento.'],
    privacy: ['Public demo · Inputs are not saved or uploaded. Use non-confidential values.','সর্বজনীন ব্যক্তিগত ডেমো। মান সংরক্ষণ বা আপলোড হয় না। গোপন তথ্য ব্যবহার করবেন না।','सार्वजनिक निजी डेमो। मान सहेजे या अपलोड नहीं होते। गोपनीय जानकारी न डालें।','பொது தனிப்பயன் டெமோ. மதிப்புகள் சேமிக்கப்படவோ பதிவேற்றப்படவோ மாட்டாது. ரகசியத் தகவல்களை உள்ளிட வேண்டாம்.','Demostración personal pública. Los valores no se guardan ni se cargan. No uses información confidencial.'],
    nothingSaved: ['Values are not saved','মান সংরক্ষিত হয় না','मान सहेजे नहीं जाते','மதிப்புகள் சேமிக்கப்படாது','Los valores no se guardan'],
    loading: ['Opening the catalogue…','ক্যাটালগ খুলছে…','कैटलॉग खुल रहा है…','பட்டியல் திறக்கிறது…','Abriendo el catálogo…'],
    loadError: ['The formula catalogue could not open. Refresh this page and try again.','সূত্রের তালিকা খোলা যায়নি। পৃষ্ঠাটি রিফ্রেশ করে আবার চেষ্টা করুন।','सूत्र कैटलॉग नहीं खुल सका। पृष्ठ रीफ़्रेश करके फिर कोशिश करें।','சூத்திரப் பட்டியல் திறக்கவில்லை. பக்கத்தைப் புதுப்பித்து மீண்டும் முயலுங்கள்.','No se pudo abrir el catálogo. Actualiza la página y vuelve a intentarlo.'],
    catalogue: ['Calculations by process','প্রক্রিয়া অনুযায়ী হিসাব','प्रक्रिया के अनुसार गणना','பிரிவு வாரியான கணக்குகள்','Cálculos por proceso'],
    search: ['Find a formula','সূত্র খুঁজুন','सूत्र खोजें','சூத்திரத்தைத் தேடுங்கள்','Buscar una fórmula'],
    placeholder: ['Search title, topic or number…','নাম, বিষয় বা নম্বর দিয়ে খুঁজুন…','नाम, विषय या संख्या खोजें…','பெயர், தலைப்பு அல்லது எண்ணைத் தேடுங்கள்…','Busca por nombre, tema o número…'],
    mode: ['Calculation mode','হিসাবের ধরন','गणना का प्रकार','கணக்கு வகை','Modo de cálculo'],
    category: ['Process','প্রক্রিয়া','प्रक्रिया','செயல்முறை','Proceso'],
    allGroups: ['All processes','সব প্রক্রিয়া','सभी प्रक्रियाएँ','அனைத்து செயல்முறைகள்','Todos los procesos'],
    all: ['All','সব','सभी','அனைத்தும்','Todas'],
    quick: ['Quick','দ্রুত','त्वरित','விரைவு','Rápidas'],
    advanced: ['Advanced','উন্নত','उन्नत','மேம்பட்ட','Avanzadas'],
    available: ['Available calculations','উপলব্ধ হিসাব','उपलब्ध गणनाएँ','கிடைக்கும் கணக்குகள்','Cálculos disponibles'],
    previous: ['Previous','আগেরটি','पिछला','முந்தையது','Anterior'],
    next: ['Next','পরবর্তীটি','अगला','அடுத்தது','Siguiente'],
    page: ['Page {page} of {total}','পৃষ্ঠা {page}/{total}','पृष्ठ {page}/{total}','பக்கம் {page}/{total}','Página {page} de {total}'],
    count: ['{from}–{to} of {total} formulas','{total}টি সূত্রের মধ্যে {from}–{to}','{total} सूत्रों में से {from}–{to}','{total} சூத்திரங்களில் {from}–{to}','{from}–{to} de {total} fórmulas'],
    empty: ['No formulas match. Try a different term or process.','কোনো সূত্র মেলেনি। অন্য শব্দ বা প্রক্রিয়া দিয়ে চেষ্টা করুন।','कोई सूत्र नहीं मिला। दूसरा शब्द या प्रक्रिया चुनें।','பொருந்தும் சூத்திரம் இல்லை. வேறு சொல் அல்லது செயல்முறையைத் தேர்ந்தெடுங்கள்.','No hay fórmulas coincidentes. Prueba otra palabra o proceso.'],
    calculate: ['Calculate','হিসাব করুন','गणना करें','கணக்கிடுங்கள்','Calcular'],
    example: ['Fill example','উদাহরণ পূরণ করুন','उदाहरण भरें','எடுத்துக்காட்டை நிரப்புங்கள்','Cargar ejemplo'],
    reset: ['Clear values','মান মুছুন','मान साफ़ करें','மதிப்புகளை அழியுங்கள்','Borrar valores'],
    exampleLoaded: ['Example loaded. Choose Calculate to see its result.','উদাহরণ ভরা হয়েছে। ফল দেখতে হিসাব করুন চাপুন।','उदाहरण भर गया। परिणाम देखने के लिए गणना करें चुनें।','எடுத்துக்காட்டு நிரப்பப்பட்டது. முடிவுக்கு கணக்கிடுங்கள் என்பதைத் தேர்ந்தெடுங்கள்.','Ejemplo cargado. Pulsa Calcular para ver el resultado.'],
    resetDone: ['Input values cleared.','ইনপুটের মান মুছে ফেলা হয়েছে।','भरे हुए मान साफ़ हो गए।','உள்ளீட்டு மதிப்புகள் அழிக்கப்பட்டன.','Valores borrados.'],
    choose: ['Select an option','একটি বিকল্প বেছে নিন','कोई विकल्प चुनें','ஒரு தேர்வை எடுங்கள்','Selecciona una opción'],
    required: ['Fill in each required field with a valid value.','প্রতিটি প্রয়োজনীয় ঘরে বৈধ মান দিন।','हर आवश्यक फ़ील्ड में सही मान भरें।','ஒவ்வொரு கட்டாயப் புலத்திலும் செல்லுபடியாகும் மதிப்பை உள்ளிடுங்கள்.','Completa cada campo obligatorio con un valor válido.'],
    invalid: ['Check the values and formula notes.','মান ও সূত্রের নোট পরীক্ষা করুন।','मान और सूत्र की टिप्पणियाँ जाँचें।','மதிப்புகளையும் சூத்திரக் குறிப்புகளையும் சரிபாருங்கள்.','Revisa los valores y las notas de la fórmula.'],
    result: ['Result','ফল','परिणाम','முடிவு','Resultado'],
    value: ['Value','মান','मान','மதிப்பு','Valor'],
    method: ['Formula and assumptions','সূত্র ও অনুমান','सूत्र और मान्यताएँ','சூத்திரமும் அனுமானங்களும்','Fórmula y supuestos'],
    source: ['Open reference (new tab)','তথ্যসূত্র খুলুন (নতুন ট্যাব)','संदर्भ खोलें (नया टैब)','மேற்கோளைத் திறக்கவும் (புதிய தாவல்)','Abrir referencia (pestaña nueva)'],
    help: ['How to use this calculator','ক্যালকুলেটর ব্যবহারের নিয়ম','इस कैलकुलेटर का उपयोग','இந்தக் கணிப்பானைப் பயன்படுத்துவது எப்படி','Cómo usar esta calculadora'],
    helpText: ['Choose a tool from its process section, or find it by name. In its window, enter values or use the example.','বিভাগ থেকে হিসাব বেছে নিন বা নাম দিয়ে খুঁজুন। খোলা উইন্ডোতে মান লিখুন অথবা উদাহরণ ব্যবহার করুন।','प्रक्रिया से गणना चुनें या नाम ढूँढें। खुली विंडो में मान भरें या उदाहरण इस्तेमाल करें।','பிரிவில் கணக்கைத் தேர்வு செய்யுங்கள் அல்லது பெயரைத் தேடுங்கள். திறக்கும் சாளரத்தில் மதிப்புகளை நிரப்புங்கள் அல்லது எடுத்துக்காட்டைப் பயன்படுத்துங்கள்.','Elige una herramienta por proceso o por nombre. En su ventana, introduce valores o usa el ejemplo.'],
    english: ['Technical formula names, field labels, units and method notes are provided in English.','সূত্রের কারিগরি নাম, ক্ষেত্রের লেবেল, একক ও পদ্ধতির নোট ইংরেজিতে রয়েছে।','तकनीकी सूत्र-नाम, फ़ील्ड लेबल, इकाइयाँ और विधि की टिप्पणियाँ अंग्रेज़ी में हैं।','தொழில்நுட்பச் சூத்திரப் பெயர்கள், புலங்கள், அலகுகள், முறைக் குறிப்புகள் ஆங்கிலத்தில் உள்ளன.','Los nombres técnicos de fórmulas, campos, unidades y notas de método se muestran en inglés.'],
    limits: ['Calculations support planning and checks. Follow the current test method, buyer specification and approved data before production or approval.','হিসাব পরিকল্পনা ও যাচাইয়ে সহায়তা করে। উৎপাদন বা অনুমোদনের আগে বর্তমান পরীক্ষাপদ্ধতি, ক্রেতার স্পেসিফিকেশন ও অনুমোদিত তথ্য অনুসরণ করুন।','गणना योजना और जाँच में मदद करती है। उत्पादन या स्वीकृति से पहले मौजूदा परीक्षण विधि, खरीदार विनिर्देश और अनुमोदित डेटा लागू करें।','கணக்குகள் திட்டமிடவும் சரிபார்க்கவும் உதவும். உற்பத்தி அல்லது ஒப்புதலுக்கு முன்பு தற்போதைய சோதனை முறை, வாங்குபவரின் விவரக்குறிப்பு, அங்கீகரிக்கப்பட்ட தரவைப் பின்பற்றுங்கள்.','Los cálculos sirven para planificar y comprobar. Antes de producir o aprobar, aplica el método de prueba vigente, la especificación del comprador y los datos aprobados.'],
    footer: ['Personal demo · Powered by EGENVA','ব্যক্তিগত ডেমো · EGENVA দ্বারা পরিচালিত','निजी डेमो · EGENVA द्वारा संचालित','தனிப்பயன் டெமோ · EGENVA ஆதரவில்','Demostración personal · Desarrollada con EGENVA']
  });

  const GROUPS = Object.freeze({
    'fibre & yarn':['তন্তু ও সুতা','रेशा और धागा','இழை மற்றும் நூல்','Fibra e hilo'],
    'spinning & winding':['সুতা কাটা ও জড়ানো','कताई और वाइंडिंग','நூற்பு மற்றும் சுருட்டுதல்','Hilatura y bobinado'],
    'weaving & warping':['বয়ন ও টানা প্রস্তুতি','बुनाई और वार्पिंग','நெசவு மற்றும் பாவு','Tejeduría y urdido'],
    'knitting & fabric conversion':['নিটিং ও ফ্যাব্রিক রূপান্তর','निटिंग और कपड़ा रूपांतरण','பின்னல் மற்றும் துணி மாற்றம்','Tejido de punto y conversiones'],
    'dyeing & finishing':['রং করা ও ফিনিশিং','रंगाई और फिनिशिंग','சாயமிடுதல் மற்றும் முடித்தல்','Tintura y acabado'],
    'testing & lab':['পরীক্ষা ও ল্যাব','परीक्षण और लैब','சோதனை மற்றும் ஆய்வகம்','Pruebas y laboratorio'],
    'pattern, marker & cutting':['প্যাটার্ন, মার্কার ও কাটিং','पैटर्न, मार्कर और कटिंग','வடிவம், மார்க்கர் மற்றும் வெட்டுதல்','Patronaje, marcada y corte'],
    'sewing, trims & embellishment':['সেলাই, ট্রিম ও অলংকরণ','सिलाई, ट्रिम और सजावट','தையல், இணைப்புகள் மற்றும் அலங்காரம்','Costura, avíos y decoración'],
    'industrial engineering & production':['শিল্প প্রকৌশল ও উৎপাদন','औद्योगिक अभियांत्रिकी और उत्पादन','தொழில்துறை பொறியியல் மற்றும் உற்பத்தி','Ingeniería industrial y producción'],
    'factory quality, costing & mill performance':['কারখানার গুণমান, খরচ ও কর্মদক্ষতা','कारखाने की गुणवत्ता, लागत और प्रदर्शन','தொழிற்சாலைத் தரம், செலவு மற்றும் செயல்திறன்','Calidad, costes y rendimiento de planta']
  });

  /**
   * Adapts the 80 definitions into the shared workspace. All mutable state is
   * per page instance: filter position, selected definition and its live form.
   * Locale changes only re-render labels/numeric presentation, preserving
   * inputs and the current result. Navigating to another formula clears values.
   */
  /** Presentation-only workflow launchers; no calculation or business data is copied. */
  const PACKING = 'Packing & shipping';
  const WORKFLOWS = Object.freeze([
    {key:'cartons',title:'Carton CBM & assortment',group:PACKING,icon:'box'},
    {key:'container',title:'Container load planner',group:PACKING,icon:'container'},
    {key:'fabric',title:'Fabric booking & stock',group:'Knitting & fabric conversion',icon:'roll'},
    {key:'sewing',title:'Sewing capacity & staffing',group:'Industrial engineering & production',icon:'clock'},
    {key:'woven',title:'Woven GSM & target PPI',group:'Weaving & warping',icon:'grid'},
    {key:'dye',title:'Dye recipe & stock dilution',group:'Dyeing & finishing',icon:'flask'},
    {key:'thread',title:'Thread & cones by colour',group:'Sewing, trims & embellishment',icon:'cone'}
  ]);
  const PROCESS_ICONS = Object.freeze({
    [PACKING]:'box','Fibre & yarn':'cone','Spinning & winding':'wind','Weaving & warping':'grid',
    'Knitting & fabric conversion':'roll','Dyeing & finishing':'flask','Testing & lab':'lab',
    'Pattern, marker & cutting':'cut','Sewing, trims & embellishment':'stitch',
    'Industrial engineering & production':'clock','Factory quality, costing & mill performance':'chart'
  });
  const ICON_PATHS = Object.freeze({
    box:'m3 7 9-4 9 4v10l-9 4-9-4zm0 0 9 4 9-4m-9 4v10',
    container:'M2.8 6.5h18.4v11H2.8Zm4.2 0v11m5-11v11m5-11v11M5 4v2.5m14-2.5v2.5',
    cone:'M8 3h8l4 17H4zm1 3h6m-7 4h8m-9 4h10M3 21h18',
    wind:'M5 7h14M5 17h14m-11-9v8m8-8v8m-5-6c2-2 3 4 5 2m1 5 3 4',
    grid:'M4 4h16v16H4zm5 0v16m6-16v16M4 9h16M4 15h16',
    roll:'M4 7c0-2 3-3 6-3s6 1 6 3-3 3-6 3-6-1-6-3zm0 0v9c0 2 3 3 6 3h10v-4h-4V7m0 8h4',
    flask:'M9 3h6m-4 0v6l-5 8a2 2 0 0 0 2 3h8a2 2 0 0 0 2-3l-5-8V3M8 15h8m-4 2v1',
    lab:'M9 3h6m-5 0v10a3 3 0 1 0 4 0V3m-4 7h4m-8 11h12',
    cut:'m7 8 10 12m0-12L7 20m0-12a2.5 2.5 0 1 0-3-4 2.5 2.5 0 0 0 3 4zm10 0a2.5 2.5 0 1 0 3-4 2.5 2.5 0 0 0-3 4z',
    stitch:'M4 19 19 4m-5 0h5v5M4 12c6 0 2 8 10 8m3-3 3 3m-1-6 2 2',
    clock:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-13v5l3 2',
    chart:'M4 4v16h17M8 17v-3m5 3v-6m5 6V7',
    meter:'M4 6h16v12H4zm4 2v4m4-4v6m4-6v4',
    convert:'M4 8h15m-5-4 5 4-5 4m6 4H5m5-4-5 4 5 4',
    layers:'m3 8 9-5 9 5-9 5zm0 4 9 5 9-5M3 16l9 5 9-5',
    dial:'M4 18a8 8 0 1 1 16 0H4zm8-8v5m-5-3 2 2m8-2-2 2',
    weight:'M8 7a4 4 0 1 1 8 0m-8 0h8l4 13H4z',
    trend:'M4 4v16h16M7 16l4-4 3 2 5-7',
    target:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm0-4a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0-5h.01'
  });

  /** Familiar instrument glyphs supplement group icons for closely related tiles. */
  const TILE_ICONS=Object.freeze({1:'convert',2:'layers',3:'meter',4:'wind',5:'dial',6:'stitch',7:'trend',8:'weight',
    9:'target',10:'dial',11:'meter',12:'wind',13:'layers',14:'chart',15:'target',16:'convert',17:'grid',
    23:'clock',25:'grid',28:'clock',30:'weight',31:'convert',32:'chart',34:'flask',35:'convert',
    40:'meter',45:'lab',49:'meter',51:'grid',55:'layers',63:'clock',65:'clock',67:'target',75:'grid',
    76:'dial',79:'flask',80:'chart'});

  class VesaCalculatorWorkspace {
    #engine;
    #document;
    #shell;
    #models;
    #dom;
    #language = 'en';
    #selected;
    #results = null;
    #error = '';
    #notice = '';
    #launcher;

    /** Accept only the injected calculator engine and this page document. */
    constructor(engine, document) {
      this.#engine = engine;
      this.#document = document;
      this.#models = engine.list();
      this.#dom = {};
      for (const id of ['formulaLoad','formulaWorkspace','formulaSearch','formulaGroup','formulaCount','formulaList',
        'formulaDetails','formulaClose','formulaMeta','formulaTitle',
        'formulaDescription','formulaForm','formulaInputs','formulaExample','formulaReset','formulaError','formulaNotice',
        'formulaResults','formulaResultValues','formulaExpression','formulaAssumptions','formulaSource','formulaGuide']) {
        const element = document.getElementById(id);
        if (!element) throw new Error('Calculator markup incomplete.');
        this.#dom[id] = element;
      }
      this.#selected = this.#models[0]?.id;
      if (!this.#selected) throw new Error('No formulas available.');
    }

    /** Mount once after deferred scripts load; subscribe to the platform locale, not a new locale store. */
    mount() {
      const session = global.VesaAuth?.session?.();
      if (!this.#document.documentElement.hasAttribute('data-offline-preview')) {
        this.#shell = new global.VesaWorkspaceShell.VesaWorkspaceShell({
        root: this.#document.body,
        descriptor: {id:'textile-apparel-calculator', name:'Calculator', contentTarget:'#formulaMain',
          route:'/apps/textile-apparel-calculator/', savedState:'Values are not saved', userRole:session?.role || ''},
        callbacks: {menu:name => this.#navigateMenu(name)}
      });
        this.#shell.mount();
      }
      this.#bind();
      this.#dom.formulaLoad.hidden = true;
      this.#dom.formulaWorkspace.hidden = false;
      this.#select(this.#selected, false);
      this.#refreshLanguage();
    }

    /** Move to calculator tasks using the shared menu without introducing another top-level menu. */
    #navigateMenu(name) {
      if (name === 'Home') this.#document.getElementById('calculatorTitle')?.scrollIntoView({block:'start'});
      if (name === 'File' || name === 'Help') {
        this.#dom.formulaGuide.open = true;
        this.#document.getElementById('formulaHelpSummary')?.focus();
      }
      if (name === 'Edit') (this.#dom.formulaDetails.open?this.#firstField():this.#dom.formulaSearch)?.focus();
      if (name === 'View') this.#dom.formulaSearch.focus();
      if (name === 'Tools') this.#dom.formulaSearch.focus();
    }

    /** Wire local DOM events. The sole global subscription observes existing preference changes. */
    #bind() {
      const d = this.#dom;
      const refilter = () => this.#renderDirectory();
      d.formulaSearch.addEventListener('input', refilter);
      d.formulaGroup.addEventListener('change', refilter);
      d.formulaList.addEventListener('click', event => {
        const workflow=event.target.closest('button[data-workflow-id]');
        if(workflow){
          const key=workflow.dataset.workflowId;
          const host=this.#document.getElementById(key==='container'?'containerPlanner':'quickDesk');
          host?.dispatchEvent(new CustomEvent(key==='container'?'vesa-open-load-planner':'vesa-open-workflow',{detail:key}));
          return;
        }
        const button = event.target.closest('button[data-formula-id]');
        if (!button) return;
        this.#launcher = button;
        this.#select(Number(button.dataset.formulaId), false);
        d.formulaDetails.showModal();
        d.formulaDetails.scrollTop = 0;
        d.formulaTitle.focus({preventScroll:true});
      });
      d.formulaClose.addEventListener('click', () => d.formulaDetails.close());
      d.formulaDetails.addEventListener('close', () => {
        d.formulaForm.reset();
        this.#syncConditionalFields();
        this.#clearFeedback();
        (this.#launcher?.isConnected?this.#launcher:d.formulaSearch).focus({preventScroll:true});
      });
      d.formulaForm.addEventListener('submit', event => { event.preventDefault(); this.#calculate(); });
      const formChanged = () => {
        this.#syncConditionalFields();
        if (this.#results || this.#error || this.#notice) this.#clearFeedback();
      };
      d.formulaForm.addEventListener('input', formChanged);
      d.formulaForm.addEventListener('change', formChanged);
      d.formulaExample.addEventListener('click', () => this.#fillExample());
      d.formulaReset.addEventListener('click', () => {
        d.formulaForm.reset();
        this.#syncConditionalFields();
        this.#clearFeedback('resetDone');
        this.#firstField()?.focus();
      });
      global.addEventListener('vesa-preferences-change', () => this.#refreshLanguage());
    }

    /** Return vetted static UI text; variables are replaced as plain text only. */
    #copy(key, vars = {}) {
      const translations = COPY[key];
      return (translations?.[LANGUAGES.indexOf(this.#language)] ?? key)
        .replace(/\{(\w+)\}/g, (match, name) => vars[name] ?? match);
    }

    /** Re-read the central locale; refresh labels and results, but never replace entered fields. */
    #refreshLanguage() {
      const locale = global.VesaPrefs?.read?.()?.language;
      this.#language = LANGUAGES.includes(locale) ? locale : 'en';
      for (const el of this.#document.querySelectorAll('[data-copy],[data-aria],[data-placeholder]')) {
        if (el.dataset.copy) el.textContent = this.#copy(el.dataset.copy);
        if (el.dataset.aria) el.setAttribute('aria-label', this.#copy(el.dataset.aria));
        if (el.dataset.placeholder) el.setAttribute('placeholder', this.#copy(el.dataset.placeholder));
      }
      this.#document.title = this.#copy('title') + ' | VESA';
      this.#shell?.setSavedState(this.#copy('nothingSaved'));
      const select = this.#dom.formulaGroup;
      const previous = select.value;
      select.replaceChildren(this.#option('', this.#copy('allGroups')));
      for (const group of new Set([PACKING,...this.#models.map(model => model.group)])) {
        select.append(this.#option(group, this.#group(group)));
      }
      select.value = previous;
      for (const option of this.#dom.formulaInputs.querySelectorAll('[data-empty-option]')) option.textContent = this.#copy('choose');
      this.#renderSelectionLabel();
      this.#renderDirectory();
      this.#renderFeedback();
    }

    /** Group labels use presentation translations without mutating an engine identifier. */
    #group(group) {
      if(group===PACKING)return ['Packing & shipping','প্যাকিং ও শিপিং','पैकिंग और शिपिंग','பேக்கிங் & ஷிப்பிங்','Empaque y envío'][LANGUAGES.indexOf(this.#language)];
      return GROUPS[String(group).trim().toLowerCase()]?.[LANGUAGES.indexOf(this.#language) - 1] || group;
    }

    /** Format numbers for viewing while retaining precise engine values in the rendered outputs. */
    #number(number) {
      return new Intl.NumberFormat(INTL[this.#language], {maximumSignificantDigits: 9}).format(number);
    }

    /** Create an inert accessibility-safe option without inserting HTML. */
    #option(value, title) {
      const el = this.#document.createElement('option');
      el.value = value;
      el.textContent = title;
      return el;
    }

    /** Match one combined library; workflow and technical controls never duplicate a launcher. */
    #matches() {
      const term=this.#dom.formulaSearch.value.trim().toLowerCase();
      const group=this.#dom.formulaGroup.value;
      return [...WORKFLOWS,...this.#models].filter(item=>{
        if(group&&item.group!==group)return false;
        if(!term)return true;
        if(/^#?0*\d+$/.test(term))return Number(term.replace('#',''))===item.id;
        return [item.title,item.group,this.#group(item.group),item.description,item.formula]
          .some(value=>String(value||'').toLowerCase().includes(term));
      });
    }

    /** Create a decorative process glyph from local allowlisted vector paths only. */
    #icon(name) {
      const ns='http://www.w3.org/2000/svg', doc=this.#document, svg=doc.createElementNS(ns,'svg'), path=doc.createElementNS(ns,'path');
      svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
      path.setAttribute('d',ICON_PATHS[name]||ICON_PATHS.meter);
      svg.append(path);return svg;
    }

    /** Render the sections and preserve focus when a locale refresh rebuilds the buttons. */
    #renderDirectory() {
      const d=this.#dom,doc=this.#document,groups=new Map(),matches=this.#matches(),active=doc.activeElement?.dataset;
      for(const group of new Set([PACKING,...this.#models.map(m=>m.group)]))groups.set(group,[]);
      for(const item of matches)groups.get(item.group)?.push(item);
      d.formulaList.replaceChildren();
      for(const [i,[group,entries]] of [...groups].entries()){
        if(!entries.length)continue;
        const section=doc.createElement('section'),title=doc.createElement('h3'),grid=doc.createElement('div'),titleLabel=doc.createElement('span');
        const icon=PROCESS_ICONS[group]||'meter';
        title.id='gallery-process-'+i;titleLabel.textContent=this.#group(group);
        title.append(this.#icon(icon),titleLabel);
        section.className='formula-gallery-section';section.dataset.tint=String(i%6);section.setAttribute('aria-labelledby',title.id);
        grid.className='formula-gallery-grid';
        for(const item of entries){
          const button=doc.createElement('button'),label=doc.createElement('span'),arrow=doc.createElement('span'),badge=doc.createElement('span');
          button.type='button';button.setAttribute('aria-haspopup','dialog');
          if(item.key){
            button.dataset.workflowId=item.key;
            if(item.key==='container')button.setAttribute('data-open-planner','');
            button.setAttribute('aria-controls',item.key==='container'?'containerPlanner':'quickWorkflowDialog');
          }else{
            button.dataset.formulaId=item.id;button.setAttribute('aria-controls','formulaDetails');
          }
          badge.className='gallery-tile-icon';badge.append(this.#icon(item.icon||TILE_ICONS[item.id]||icon));
          label.className='gallery-tile-label';label.lang='en';label.textContent=item.title;
          arrow.className='gallery-tile-arrow';arrow.textContent='›';arrow.setAttribute('aria-hidden','true');
          button.append(badge,label,arrow);grid.append(button);
        }
        section.append(title,grid);d.formulaList.append(section);
      }
      d.formulaCount.textContent=matches.length?'':this.#copy('empty');
      if(active?.formulaId||active?.workflowId){
        for(const tile of d.formulaList.querySelectorAll('button')){
          if((active.formulaId&&tile.dataset.formulaId===active.formulaId)||(active.workflowId&&tile.dataset.workflowId===active.workflowId)){
            tile.focus({preventScroll:true});break;
          }
        }
      }
    }

    /** Open a definition, rebuild the appropriate input panel and clear the previous formula’s ephemeral data. */
    #select(id, focus) {
      const model = this.#engine.get(id);
      if (!model) return;
      if (this.#selected === id && this.#dom.formulaInputs.childElementCount) {
        if (focus) this.#dom.formulaTitle.focus();
        return;
      }
      const d = this.#dom;
      this.#selected = id;
      d.formulaTitle.textContent = model.title;
      d.formulaDescription.textContent = model.description;
      d.formulaExpression.textContent = model.formula;
      const assumptions = Array.isArray(model.assumptions) ? model.assumptions.join(' ') : (model.assumptions || model.note || '');
      d.formulaAssumptions.textContent = String(assumptions);
      d.formulaAssumptions.hidden = !assumptions;
      d.formulaSource.removeAttribute('href');
      d.formulaSource.hidden = true;
      try {
        const url = new URL(model.source);
        if (url.protocol === 'https:' && !url.username && !url.password) {
          d.formulaSource.href = url.href;
          d.formulaSource.hidden = false;
        }
      } catch { /* An absent or non-HTTPS reference remains hidden. */ }
      d.formulaInputs.replaceChildren(...model.fields.map(field => this.#field(field)));
      this.#syncConditionalFields();
      d.formulaExample.disabled = !model.sample?.inputs;
      this.#clearFeedback();
      this.#renderSelectionLabel();
      if (focus) d.formulaTitle.focus();
    }

    /** Keep category and Quick/Advanced labels in sync with the selected definition. */
    #renderSelectionLabel() {
      const model = this.#engine.get(this.#selected);
      if (!model) return;
      this.#dom.formulaMeta.textContent = '#' + this.#number(model.id) + ' · ' + this.#group(model.group) + ' · ' + this.#copy(model.mode);
    }

    /** Produce native labelled number/select controls. The engine remains the final validator. */
    #field(field) {
      const doc = this.#document;
      const item = doc.createElement('div');
      const label = doc.createElement('label');
      const control = doc.createElement(field.options ? 'select' : 'input');
      item.className = 'formula-field';
      item.dataset.fieldKey = field.key;
      label.htmlFor = control.id = 'formula-input-' + field.key;
      control.name = field.key;
      control.required = true;
      control.autocomplete = 'off';
      label.textContent = field.label;
      if (field.unit) {
        const unit = doc.createElement('span');
        unit.textContent = ' (' + field.unit + ')';
        label.append(unit);
      }
      if (field.options) {
        const empty = this.#option('', this.#copy('choose'));
        empty.disabled = true;
        empty.defaultSelected = true;
        empty.dataset.emptyOption = '';
        control.append(empty, ...field.options.map(option => this.#option(option.value, option.label)));
      } else {
        control.type = 'number';
        control.inputMode = field.integer ? 'numeric' : 'decimal';
        // Integer validity is enforced by the engine: using step=1 here offsets
        // the browser grid from min for any field whose lower bound is fractional.
        control.step = 'any';
        if (Number.isFinite(field.min)) control.min = field.min;
        if (Number.isFinite(field.max)) control.max = field.max;
      }
      item.append(label, control);
      return item;
    }

    /**
     * Present precisely the fields read by the selected option. Disable and
     * clear inactive values so tab order, validation, and engine input agree.
     */
    #syncConditionalFields() {
      const model = this.#engine.get(this.#selected);
      const form = this.#dom.formulaForm;
      for (const field of model?.fields || []) {
        if (!field.visibleWhen) continue;
        const control = form.elements.namedItem(field.key);
        if (!control) continue;
        const {key, value} = field.visibleWhen;
        const active = form.elements.namedItem(key)?.value === value;
        control.closest('.formula-field').hidden = !active;
        control.disabled = !active;
        control.required = active;
        if (!active) {
          control.value = '';
          control.removeAttribute('aria-invalid');
        }
      }
    }

    /** Fill, but do not submit, the catalogue fixture and announce that the example is ready. */
    #fillExample() {
      const sample = this.#engine.get(this.#selected)?.sample?.inputs;
      if (!sample) return;
      this.#dom.formulaForm.reset();
      for (const [key, value] of Object.entries(sample)) {
        const control = this.#dom.formulaForm.elements.namedItem(key);
        if (control) control.value = String(value);
      }
      this.#syncConditionalFields();
      this.#clearFeedback('exampleLoaded');
      this.#firstField()?.focus();
    }

    /** Route native form values through the domain engine. No results survive invalid submissions or edits. */
    #calculate() {
      const controls = [...this.#dom.formulaInputs.querySelectorAll('input:not(:disabled),select:not(:disabled)')];
      this.#clearFeedback();
      const invalid = controls.filter(control => !control.value || !control.validity.valid);
      if (invalid.length) {
        for (const control of invalid) control.setAttribute('aria-invalid', 'true');
        this.#error = 'required';
        this.#renderFeedback();
        invalid[0].focus();
        return;
      }
      try {
        this.#results = this.#engine.evaluate(this.#selected, Object.fromEntries(controls.map(control => [control.name, control.value])));
      } catch (error) {
        this.#error = 'invalid';
        this.#notice = error instanceof Error ? error.message : '';
      }
      this.#renderFeedback();
    }

    /** Discard only calculator feedback and browser validity decorations, never persisted data. */
    #clearFeedback(notice = '') {
      this.#results = null;
      this.#error = '';
      this.#notice = notice;
      for (const node of this.#dom.formulaInputs.querySelectorAll('[aria-invalid]')) node.removeAttribute('aria-invalid');
      this.#renderFeedback();
    }

    /** First real field for keyboard shortcuts, examples and reset. */
    #firstField() { return this.#dom.formulaInputs.querySelector('input:not(:disabled),select:not(:disabled)'); }

    /** Write output through text nodes only. The result DOM carries canonical values for verification. */
    #renderFeedback() {
      const d = this.#dom;
      d.formulaError.hidden = !this.#error;
      d.formulaError.textContent = this.#error ? this.#copy(this.#error) : '';
      d.formulaNotice.textContent = '';
      if (this.#notice) {
        d.formulaNotice.textContent = this.#error === 'invalid' ? this.#notice : this.#copy(this.#notice);
        if (this.#error === 'invalid') d.formulaNotice.lang = 'en';
        else d.formulaNotice.removeAttribute('lang');
      }
      d.formulaResultValues.replaceChildren();
      if (!this.#results?.length) {
        d.formulaResults.hidden = true;
        return;
      }
      for (const result of this.#results) {
        const row = this.#document.createElement('div');
        const label = this.#document.createElement('dt');
        const value = this.#document.createElement('dd');
        const unit = this.#document.createElement('span');
        label.textContent = result.label || this.#copy('value');
        if (result.label) label.lang = 'en';
        value.dataset.resultValue = String(result.value);
        value.textContent = this.#number(result.value);
        unit.lang = 'en';
        unit.textContent = result.unit ? ' ' + result.unit : '';
        value.append(unit);
        row.append(label, value);
        d.formulaResultValues.append(row);
      }
      d.formulaResults.hidden = false;
    }
  }

  /** Defer until browser has loaded the engine and both catalogues; fail closed if any module is missing. */
  try {
    const data = [...global.VesaTextileFormulas, ...global.VesaApparelFormulas];
    if (data.length !== 80) throw new Error('Calculator catalogue incomplete.');
    const instance = new VesaCalculatorWorkspace(new global.VesaFormulaEngine(data), document);
    instance.mount();
  } catch {
    const locale = global.VesaPrefs?.read?.()?.language;
    const status = document.getElementById('formulaLoad');
    if (status) {
      status.hidden = false;
      status.textContent = COPY.loadError[LANGUAGES.indexOf(locale)] || COPY.loadError[0];
    }
    const workspace = document.getElementById('formulaWorkspace');
    if (workspace) workspace.hidden = true;
  }
})(globalThis);
