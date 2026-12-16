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
    title: ['Textile & Apparel Calculator','টেক্সটাইল ও পোশাক ক্যালকুলেটর','टेक्सटाइल और परिधान कैलकुलेटर','ஜவுளி மற்றும் ஆடை கணிப்பான்','Calculadora textil y de confección'],
    kicker: ['VESA ENGINEERING TOOLS','VESA প্রকৌশল টুলস','VESA इंजीनियरिंग टूल','VESA பொறியியல் கருவிகள்','HERRAMIENTAS DE INGENIERÍA VESA'],
    intro: ['From yarn preparation to factory performance. Choose a calculation, enter your values and see the result and its working basis.','সুতা প্রস্তুতি থেকে কারখানার কর্মদক্ষতা পর্যন্ত। হিসাব বেছে মান লিখুন, তারপর ফল ও হিসাবের ভিত্তি দেখুন।','धागे की तैयारी से कारखाने के प्रदर्शन तक। गणना चुनें, मान भरें और परिणाम व उसका आधार देखें।','நூல் தயாரிப்பு முதல் தொழிற்சாலை செயல்திறன் வரை. கணக்கைத் தேர்வுசெய்து, மதிப்புகளை உள்ளிட்டு முடிவையும் அதன் அடிப்படையையும் பாருங்கள்.','De la preparación del hilo al rendimiento de fábrica. Elige un cálculo, introduce los valores y consulta el resultado y su fundamento.'],
    privacy: ['Public personal demo. Values are not saved or uploaded. Use non-confidential inputs.','সর্বজনীন ব্যক্তিগত ডেমো। মান সংরক্ষণ বা আপলোড হয় না। গোপন তথ্য ব্যবহার করবেন না।','सार्वजनिक निजी डेमो। मान सहेजे या अपलोड नहीं होते। गोपनीय जानकारी न डालें।','பொது தனிப்பயன் டெமோ. மதிப்புகள் சேமிக்கப்படவோ பதிவேற்றப்படவோ மாட்டாது. ரகசியத் தகவல்களை உள்ளிட வேண்டாம்.','Demostración personal pública. Los valores no se guardan ni se cargan. No uses información confidencial.'],
    nothingSaved: ['Values are not saved','মান সংরক্ষিত হয় না','मान सहेजे नहीं जाते','மதிப்புகள் சேமிக்கப்படாது','Los valores no se guardan'],
    loading: ['Opening the catalogue…','ক্যাটালগ খুলছে…','कैटलॉग खुल रहा है…','பட்டியல் திறக்கிறது…','Abriendo el catálogo…'],
    loadError: ['The formula catalogue could not open. Refresh this page and try again.','সূত্রের তালিকা খোলা যায়নি। পৃষ্ঠাটি রিফ্রেশ করে আবার চেষ্টা করুন।','सूत्र कैटलॉग नहीं खुल सका। पृष्ठ रीफ़्रेश करके फिर कोशिश करें।','சூத்திரப் பட்டியல் திறக்கவில்லை. பக்கத்தைப் புதுப்பித்து மீண்டும் முயலுங்கள்.','No se pudo abrir el catálogo. Actualiza la página y vuelve a intentarlo.'],
    catalogue: ['Formula catalogue','সূত্রের তালিকা','सूत्र कैटलॉग','சூத்திரப் பட்டியல்','Catálogo de fórmulas'],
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
    helpText: ['Search by formula name or use its process group. Select Quick for fewer inputs, or Advanced for methods that need extra settings. Fill example loads sample values without calculating.','সূত্রের নাম লিখুন বা প্রক্রিয়ার ধরন বাছুন। কম ইনপুটের জন্য দ্রুত, বাড়তি সেটিংসের জন্য উন্নত বাছুন। উদাহরণ দিলে শুধু মান বসবে, হিসাব হবে না।','सूत्र खोजें या प्रक्रिया चुनें। कम इनपुट के लिए त्वरित, अतिरिक्त सेटिंग के लिए उन्नत चुनें। उदाहरण भरने से केवल मान आते हैं, गणना नहीं होती।','சூத்திரப் பெயரைத் தேடுங்கள் அல்லது செயல்முறையைத் தேர்ந்தெடுங்கள். குறைந்த உள்ளீடுகளுக்கு விரைவு; கூடுதல் அமைப்புகளுக்கு மேம்பட்ட வகையைத் தேர்ந்தெடுங்கள். எடுத்துக்காட்டு மதிப்புகளை மட்டும் நிரப்பும்.','Busca el nombre de la fórmula o filtra por proceso. Usa Rápidas para menos datos o Avanzadas para métodos con más opciones. El ejemplo carga valores sin calcular.'],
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
  class VesaCalculatorWorkspace {
    #engine;
    #document;
    #shell;
    #models;
    #dom;
    #language = 'en';
    #mode = 'all';
    #page = 1;
    #selected;
    #results = null;
    #error = '';
    #notice = '';
    #pageSize = 8;

    /** Accept only the injected calculator engine and this page document. */
    constructor(engine, document) {
      this.#engine = engine;
      this.#document = document;
      this.#models = engine.list();
      this.#dom = {};
      for (const id of ['formulaLoad','formulaWorkspace','formulaSearch','formulaGroup','formulaCount','formulaList',
        'formulaPageActions','formulaPrevious','formulaNext','formulaPageNumber','formulaDetails','formulaMeta','formulaTitle',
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
      this.#shell = new global.VesaWorkspaceShell.VesaWorkspaceShell({
        root: this.#document.body,
        descriptor: {id:'textile-apparel-calculator', name:'Textile & Apparel Formula Engines', contentTarget:'#formulaMain',
          route:'/apps/textile-apparel-calculator/', savedState:'Values are not saved', userRole:session?.role || ''},
        callbacks: {menu:name => this.#navigateMenu(name)}
      });
      this.#shell.mount();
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
      if (name === 'Edit') this.#firstField()?.focus();
      if (name === 'View') this.#dom.formulaSearch.focus();
      if (name === 'Tools') this.#dom.formulaTitle.focus();
    }

    /** Wire local DOM events. The sole global subscription observes existing preference changes. */
    #bind() {
      const d = this.#dom;
      const refilter = () => { this.#page = 1; this.#renderDirectory(); };
      d.formulaSearch.addEventListener('input', refilter);
      d.formulaGroup.addEventListener('change', refilter);
      for (const button of this.#document.querySelectorAll('[data-formula-mode]')) {
        button.addEventListener('click', () => { this.#mode = button.dataset.formulaMode; refilter(); });
      }
      d.formulaPrevious.addEventListener('click', () => this.#turnPage(-1));
      d.formulaNext.addEventListener('click', () => this.#turnPage(1));
      d.formulaList.addEventListener('click', event => {
        const button = event.target.closest('button[data-formula-id]');
        if (button) this.#select(Number(button.dataset.formulaId), true);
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
      this.#shell.setSavedState(this.#copy('nothingSaved'));
      const select = this.#dom.formulaGroup;
      const previous = select.value;
      select.replaceChildren(this.#option('', this.#copy('allGroups')));
      for (const group of new Set(this.#models.map(model => model.group))) {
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

    /** Bound search and paging to the selected mode and exact process identifier. */
    #matches() {
      const term = this.#dom.formulaSearch.value.trim().toLowerCase();
      const group = this.#dom.formulaGroup.value;
      return this.#models.filter(model => {
        if (this.#mode !== 'all' && model.mode !== this.#mode) return false;
        if (group && model.group !== group) return false;
        if (!term) return true;
        if (/^#?0*\d+$/.test(term)) return Number(term.replace('#', '')) === model.id;
        return [model.title, model.group, this.#group(model.group), model.description, model.formula]
          .some(value => String(value || '').toLowerCase().includes(term));
      });
    }

    /** Render only the current eight matches; preserve focus on active controls whenever possible. */
    #renderDirectory() {
      const d = this.#dom;
      for (const button of this.#document.querySelectorAll('[data-formula-mode]')) {
        button.setAttribute('aria-pressed', String(button.dataset.formulaMode === this.#mode));
      }
      const matches = this.#matches();
      const pages = Math.max(1, Math.ceil(matches.length / this.#pageSize));
      this.#page = Math.max(1, Math.min(this.#page, pages));
      const offset = (this.#page - 1) * this.#pageSize;
      const page = matches.slice(offset, offset + this.#pageSize);
      const focused = this.#document.activeElement?.dataset?.formulaId;
      d.formulaList.replaceChildren();
      for (const model of page) {
        const li = this.#document.createElement('li');
        const button = this.#document.createElement('button');
        const number = this.#document.createElement('span');
        const title = this.#document.createElement('span');
        button.type = 'button';
        button.dataset.formulaId = model.id;
        button.setAttribute('aria-pressed', String(model.id === this.#selected));
        number.className = 'formula-number';
        number.textContent = '#' + this.#number(model.id);
        title.lang = 'en';
        title.textContent = model.title;
        button.append(number, title);
        li.append(button);
        d.formulaList.append(li);
      }
      d.formulaCount.textContent = matches.length
        ? this.#copy('count', {from:this.#number(offset + 1),to:this.#number(offset + page.length),total:this.#number(matches.length)})
        : this.#copy('empty');
      d.formulaPageActions.hidden = pages < 2;
      d.formulaPageNumber.textContent = this.#copy('page', {page:this.#number(this.#page),total:this.#number(pages)});
      d.formulaPrevious.disabled = this.#page === 1;
      d.formulaNext.disabled = this.#page === pages;
      if (focused && /^\d+$/.test(focused)) d.formulaList.querySelector('[data-formula-id="' + focused + '"]')?.focus({preventScroll:true});
    }

    /** Move within the current result set; avoid losing focus when a directional button becomes disabled. */
    #turnPage(direction) {
      this.#page += direction;
      this.#renderDirectory();
      const control = direction > 0 ? this.#dom.formulaNext : this.#dom.formulaPrevious;
      if (control.disabled) (this.#dom.formulaList.querySelector('button') || this.#dom.formulaSearch).focus();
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
      this.#renderDirectory();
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
