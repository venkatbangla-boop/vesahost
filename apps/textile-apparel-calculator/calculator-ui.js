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
  /** Use job language as a search and dialog aid without changing formula identifiers. */
  const GOALS = Object.freeze([
    "What is this yarn count in Ne, Nm or tex?",
    "What count will these plied yarns give me?",
    "How many metres of yarn are on this cone?",
    "What is this twist in the other unit?",
    "How strong is this yarn for its count?",
    "How much did the yarn stretch before breaking?",
    "How much variation is there in these readings?",
    "What weight should I invoice at the agreed moisture regain?",
    "How much is the fibre stream drafted?",
    "How much yarn can this ring frame produce? Add time and efficiency for the shift estimate.",
    "How much did the yarn shorten after twisting?",
    "How many kilos can these winding heads run per hour?",
    "How much raw fibre do I need? Use 100% yield for any skipped stage.",
    "How many yarn imperfections are there per kilometre?",
    "How uniform is this cotton fibre length?",
    "What is the fibre percentage after blending two feeds?",
    "What GSM will this warp and weft construction give?",
    "How much extra yarn does crimp put into this fabric?",
    "How many warp ends do I need for this width?",
    "What reed count matches this end density?",
    "How many kilos of warp yarn go onto this beam?",
    "How many kilos of weft yarn should I prepare?",
    "How many metres can this loom produce?",
    "How much dry size did the warp pick up?",
    "What GSM will this knitted construction give?",
    "How many stitches are there per square centimetre?",
    "How tight is this knit relative to its yarn and loop length?",
    "How many kilos per hour can this knitting machine run?",
    "What is the average length of one stitch loop?",
    "What does this swatch weigh in GSM?",
    "How many metres are on this roll, or what will it weigh?",
    "What does the same fabric cost per metre, yard or kilo?",
    "How much dye bath do I need for this load?",
    "How many grams of dye or chemical should I weigh?",
    "How much stock solution goes into this dilution?",
    "How much liquid did the fabric pick up?",
    "How much dry finish could this bath leave behind?",
    "What percentage of the starting dye is no longer in the bath? This does not measure fixation.",
    "What did this process yield, and how much was lost?",
    "What GSM could I get after finishing? Enter shrinkage or loss as negative, growth or gain as positive, and 0 if unchanged.",
    "How much did the length or width change after washing?",
    "How much did the fabric twist or skew?",
    "How far did the fabric stretch under load?",
    "How much stretch recovered and how much growth remains?",
    "How close is this sample shade to the reference?",
    "How much air passes through this fabric per area?",
    "What is the burst strength after diaphragm correction?",
    "How strong is this seam compared with the fabric?",
    "What should I cut to reach the target size after washing?",
    "What is this measurement in another garment size?",
    "How much of this marker area is actually used?",
    "How much fabric does the new marker save per garment?",
    "How many metres of woven fabric does each garment use?",
    "How many grams of knit fabric go into each garment?",
    "How many metres should I spread for this lay?",
    "How much fabric should I book after loss or buffer?",
    "How much sewing thread does this garment need?",
    "How many whole cones should I order?",
    "What is this stitch density per inch or per centimetre?",
    "How long should I cut this elastic loop?",
    "How many metres of binding can I cut from this fabric?",
    "How much fusible interlining is needed per garment?",
    "How long will this embroidery order run?",
    "How much wet print paste does this order need?",
    "What is the basic or standard time for this operation?",
    "What efficiency did this sewing line actually achieve?",
    "How many garments can this shift produce?",
    "Which of these operations limits output?",
    "How evenly is work spread across the line?",
    "How often must the line finish one garment to hit demand?",
    "How long is work waiting in this process?",
    "What is the direct labour cost per garment?",
    "How many defects or defective garments did we find?",
    "How many garments passed first time without rework?",
    "What is the four-point score for this fabric area?",
    "Can this stable process hold the measurement limits?",
    "What is the fabric cost per garment by material?",
    "How much more or less fabric did we use than allowed?",
    "How many litres of fresh or reused water per kilo?",
    "How much energy did this process use per kilo?",
  ]);
  const WORKFLOW_GOALS = Object.freeze({
    container:'How many garments fit my carton or container?',
    cartons:'How much space will these cartons take, or how many fit?',
    fabric:'How much fabric do I need to book?',
    sewing:'How many people or pieces should I plan for this shift?',
    woven:'What GSM can I reach with this warp and weft?',
    dye:'How much dye and working bath should I prepare?',
    thread:'How many metres of thread or cones should I book?'
  });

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
    placeholder: ['Search title, topic or number…','নাম, বিষয় বা নম্বর দিয়ে খুঁজুন…','नाम, विषय या संख्या खोजें…','எ.கா. கண்டெய்னர், துணி, GSM…','Busca por nombre, tema o número…'],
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
    exampleLoaded: ['Example loaded.','উদাহরণ ভরা হয়েছে।','उदाहरण भर गया।','எடுத்துக்காட்டு நிரப்பப்பட்டது.','Ejemplo cargado.'],
    optionalInvalid: ['Check the highlighted optional input. Its result is not included.','ঐচ্ছিক ইনপুটটি যাচাই করুন। এর ফল অন্তর্ভুক্ত করা হয়নি।','हाइलाइट किया गया वैकल्पिक इनपुट जाँचें। उसका नतीजा शामिल नहीं है।','குறித்துக் காட்டிய optional input-ஐ சரிபார்க்கவும். அதற்கான முடிவு சேர்க்கப்படவில்லை.','Revisa el campo opcional marcado. Su resultado no está incluido.'],
    threadBasisNeeded:['Choose Use Coats reference or enter a measured factor to calculate thread.','সুতো হিসাব করতে Coats রেফারেন্স বেছে নিন বা মাপা ফ্যাক্টর লিখুন।','धागे की गणना के लिए Coats संदर्भ चुनें या मापा गया फ़ैक्टर दर्ज करें।','நூல் அளவைக் கணக்கிட Coats reference-ஐ தேர்வு செய்யவும் அல்லது அளந்த factor-ஐ உள்ளிடவும்.','Elige la referencia Coats o introduce un factor medido para calcular el hilo.'],
    measuredThreadNeeded:['Enter a positive measured factor for this stitch.','এই সেলাইয়ের জন্য ধনাত্মক মাপা ফ্যাক্টর লিখুন।','इस सिलाई के लिए धनात्मक मापा फ़ैक्टर दर्ज करें।','இந்தத் தையலுக்கு அளந்த factor-ஐ பூஜ்ஜியத்தை விட அதிகமாக உள்ளிடவும்.','Introduce un factor medido mayor que cero para esta puntada.'],
    affectedExceedsInspected:['Affected garments cannot exceed inspected garments.','ত্রুটিযুক্ত পোশাকের সংখ্যা পরিদর্শিত পোশাকের চেয়ে বেশি হতে পারে না।','प्रभावित वस्त्रों की संख्या जाँचे गए वस्त्रों से अधिक नहीं हो सकती।','குறைபாடுள்ள ஆடைகளின் எண்ணிக்கை ஆய்வு செய்த மொத்த ஆடைகளை விட அதிகமாக இருக்க முடியாது.','Las prendas afectadas no pueden superar las prendas inspeccionadas.'],
    partialReady: ['Showing results for the inputs entered.','দেওয়া ইনপুটের ফল দেখানো হচ্ছে।','दिए गए इनपुट के नतीजे दिखाए जा रहे हैं।','நீங்கள் கொடுத்த அளவுகளுக்கான முடிவுகள் மட்டும் காட்டப்படுகின்றன.','Se muestran los resultados de los datos introducidos.'],
    resetDone: ['Input values cleared.','ইনপুটের মান মুছে ফেলা হয়েছে।','भरे हुए मान साफ़ हो गए।','உள்ளீட்டு மதிப்புகள் அழிக்கப்பட்டன.','Valores borrados.'],
    choose: ['Select an option','একটি বিকল্প বেছে নিন','कोई विकल्प चुनें','ஒரு தேர்வை எடுங்கள்','Selecciona una opción'],
    required: ['Fill in each required field with a valid value.','প্রতিটি প্রয়োজনীয় ঘরে বৈধ মান দিন।','हर आवश्यक फ़ील्ड में सही मान भरें।','ஒவ்வொரு கட்டாயப் புலத்திலும் செல்லுபடியாகும் மதிப்பை உள்ளிடுங்கள்.','Completa cada campo obligatorio con un valor válido.'],
    invalid: ['Check the values and formula notes.','মান ও সূত্রের নোট পরীক্ষা করুন।','मान और सूत्र की टिप्पणियाँ जाँचें।','மதிப்புகளையும் சூத்திரக் குறிப்புகளையும் சரிபாருங்கள்.','Revisa los valores y las notas de la fórmula.'],
    goalChoose: ['What do you want to find?','আপনি কী জানতে চান?','आप क्या निकालना चाहते हैं?','என்ன கண்டுபிடிக்கணும்?','¿Qué quieres calcular?'],
    knownChoices: ['Start with what you know','আপনার কাছে যে তথ্য আছে তা দিয়ে শুরু করুন','जो जानकारी है, उससे शुरू करें','தெரிந்த அளவுகளிலிருந்து தொடங்குங்கள்','Empieza con los datos que tienes'],
    knownNeeds: ['Inputs: {fields}','ইনপুট: {fields}','इनपुट: {fields}','தேவையான அளவுகள்: {fields}','Datos: {fields}'],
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
    {key:'thread',title:'Thread & cones by colour',group:'Sewing, trims & embellishment',icon:'threadSet'}
  ]);
  // Search terms are indexed alongside, not substituted for, tool labels or engine IDs.
  const TASK_ALIASES = Object.freeze({
    container:['கண்டெய்னர்','கண்டைனர்','கன்டெய்னர்','கண்டெய்னர்ல எத்தனை பீஸ்','கண்டைனர்ல எத்தனை பீஸ்','எத்தனை கண்டெய்னர்','எத்தனை பீஸ்','capacidad del contenedor','contenedores necesarios'],
    cartons:['கார்ட்டன்','காட்டன் பாக்ஸ்','கார்ட்டனில் எத்தனை பீஸ்','கார்ட்டன் சிபிஎம்','சிபிஎம்','எத்தனை பீஸ்','volumen de cajas de cartón','volumen de cajas de carton','metros cúbicos','metros cubicos','m³'],
    fabric:['எவ்வளவு துணி','எவ்வளவு ஃபேப்ரிக்','துணி தேவை','ஃபேப்ரிக் கன்சம்ப்ஷன்','துணி எடை'],
    sewing:['தையல் திறன்','தையல் ஆட்கள்','எத்தனை ஆபரேட்டர்'],
    woven:['நெய்த துணி','ஜிஎஸ்எம்','ஃபேப்ரிக் ஜிஎஸ்எம்'],
    dye:['டை ரெசிபி','சாயம் எவ்வளவு','சாயக் கணக்கு'],
    thread:['தையல் நூல்','எவ்வளவு நூல்','எத்தனை கோன்'],
    30:['துணி எடை','துணி ஜிஎஸ்எம்','gramaje de tela'],
    31:['துணி ரோல் எடை','துணி எடை','peso del rollo'],
    34:['சாயம்','சாய அளவு','dosis de tinte']
  });
  // Create real fieldset groups without changing engine keys or evaluation order.
  const FIELD_GROUPS = Object.freeze({
    17:[['Warp',['epi','warp','warpCrimp']],['Weft',['ppi','weft','weftCrimp']]],
    45:[['Reference colour',['L1','a1','b1']],['Sample colour',['L2','a2','b2']]]
  });
  // One engine key may represent different physical inputs. These labels only
  // describe the chosen basis, and do not supply defaults or convert a value.
  const COUNT_UNITS = Object.freeze(['Ne','Nm','tex','dtex','denier']);
  const unitLabels = (units,name,title) => Object.fromEntries(units.map(unit=>[unit,{[name]:title+' ('+unit+')'}]));
  const widthLabels = {open:{width:'Usable open width (cm)'},flat:{width:'Tubular laid-flat width (cm)'}};
  const BASIS_LABELS = Object.freeze({
    1:{key:'unit',labels:unitLabels(COUNT_UNITS,'count','Yarn count')},
    2:[{key:'unitA',labels:unitLabels(COUNT_UNITS,'countA','Yarn A count')},
      {key:'unitB',labels:unitLabels(COUNT_UNITS,'countB','Yarn B count')}],
    4:{key:'unit',labels:unitLabels(['TPI','TPM'],'twist','Measured twist')},
    30:{key:'basis',labels:{
      swatch:{mass:'Dry swatch weight (g)'},gsm:{mass:'Known fabric weight (g/m²)'},oz:{mass:'Known fabric weight (oz/yd²)'}
    }},
    31:[{key:'from',labels:{kg:{amount:'Net fabric weight, excluding core (kg)'},m:{amount:'Running length (m)'}}},
      {key:'widthBasis',labels:widthLabels}],
    32:[{key:'from',labels:{kg:{price:'Quoted price (currency/kg)'},m:{price:'Quoted price (currency/m)'},yd:{price:'Quoted price (currency/yd)'}}},
      {key:'widthBasis',labels:widthLabels}],
    33:{key:'from',labels:{kg:{amount:'Dry fabric weight (kg)'},L:{amount:'Bath volume (L)'}}},
    34:{key:'basis',labels:{
      owf:{batch:'Dry fabric weight (kg)',dose:'Recipe dose (%)'},gL:{batch:'Bath volume (L)',dose:'Recipe dose (g/L)'}
    }},
    42:{key:'method',labels:{
      offset:{a:'Signed offset (cm)',b:'Reference span (cm)'},diagonal:{a:'Diagonal AC (cm)',b:'Diagonal BD (cm)'}
    }}
  });
  const GOAL_BASIS_LABELS = Object.freeze({
    'second-yarn-count':{key:'unit',labels:unitLabels(COUNT_UNITS,'known','Yarn A count')},
    'target-count':{key:'unit',labels:unitLabels(['TPI','TPM'],'twist','Measured twist')},
    'roll-gsm':{key:'widthBasis',labels:widthLabels},
    'roll-linear-weight':[{key:'widthBasis',labels:widthLabels},
      {key:'basis',labels:{kg:{amount:'Net roll weight (kg)'},m:{amount:'Running length (m)'}}}],
    'length-price':{key:'basis',labels:{m:{price:'Quoted price (currency/m)'},yd:{price:'Quoted price (currency/yd)'}}}
  });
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
    threadSet:'M4 7h4l2 11H2zm6-3h4l2 14h-6zm6 3h4l2 11h-6M3 12h5m3-2h4m2 2h4M2 21h20',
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
    target:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm0-4a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0-5h.01',
    yarnLength:'M5 4h9l3 13H2zm12 12c6-1 4 5 1 5H7m-2-12h8',
    tension:'M4 8H2m2-3-2 3 2 3m16-3h2m-2-3 2 3-2 3M6 8h12m-8 4v6h4v-6',
    waves:'M3 8c3-6 6 6 9 0s6 6 9 0M3 16c3-6 6 6 9 0s6 6 9 0',
    fiber:'M3 20c2-9 8-14 18-16C18 14 12 18 3 20zm4-4 9-8m-7 6v-4m3 2h4',
    flywheel:'M10 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm0-8 4-3m-4 3-3-4m3 4v5M19 5l2-2',
    contract:'M3 8h7m-3-3 3 3-3 3m14-3h-7m3-3-3 3 3 3M5 16h14M7 19h10',
    ratio:'M5 7h.1m14 10h.1M6 18 18 6M5 5a2 2 0 1 1 0 4 2 2 0 0 1 0-4Zm14 10a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z',
    grain:'M9 3v8m5-8v8m5-8v8M4 6h17M4 10h17M4 14h17M4 18h17m-12-4v7m5-7v7m5-7v7',
    wavyThread:'M4 15c3 0 3-7 6-7s3 7 6 7 3-7 5-7M4 19h17',
    warpEnd:'M4 5v14m5-14v14m5-14v14m5-14v14M2 9h20M2 15h20M3 3h16',
    reed:'M4 5h16v14H4zm3 0v14m3-14v14m4-14v14m3-14v14M3 22h18',
    beam:'M3 6h4v12H3zm14 0h4v12h-4zM7 8h10M7 12h10M7 16h10M3 21h18',
    shuttle:'M3 12 8 7h8l5 5-5 5H8zm5 0h8M5 21h14',
    coat:'M4 16h16M4 20h16M10 3h4v7l-2 4-2-4zm0 5h4',
    loops:'M4 18C0 8 11 5 9 13s9 7 7 0c-2-8 9-5 5 5M5 5h14',
    axes:'M5 4v15h15M5 15h15M9 4v15m5-15v15m5-15v15M5 10h15',
    stretch:'M3 6h18M3 19h18m-15-8c0-5 5-5 5 0s6 5 6 0M3 13l2-2-2-2m18 0-2 2 2 2',
    needleBed:'M3 16h18v4H3zM7 4v12m5-12v12m5-12v12M5 6h4m6 0h4',
    unravel:'M3 11c0-4 6-5 8-2 3 4-4 8-4 4 0-5 8-3 8 0s3 4 6 2M4 20h16',
    fabricScale:'M3 10h18v10H3zM7 10V5h10v5m-5 5 2-2m-4 2a2 2 0 0 1 4 0',
    tag:'M4 4h8l8 8-8 8-8-8zm5 5h.05m3 2 5 5',
    beaker:'M6 4h12m-10 0v15h8V4m-8 7h8m-8 4h4',
    dropper:'m14 4 6 6m-9-3 6 6-7 7-5 1 1-5zm-8 15h16',
    droplet:'M12 3c3 5 7 8 7 12a7 7 0 0 1-14 0c0-4 4-7 7-12zm-3 13 2 2',
    finish:'M3 14h18M3 18h18m-14 0v3m5-3v3m5-3v3M7 8l2-3 2 3m3 1 2-3 2 3',
    fade:'M3 5h18v14H3zm4 3v8m5-6v4m5-3v2',
    shrink:'M4 4h16v16H4zm3 3 3 3m-3 0h3V7m7 10-3-3m3 0h-3v3',
    wash:'M3 10l2 10h14l2-10M4 13c3 3 5-3 8 0s6-3 8 0M7 6h10',
    skew:'m7 4 13 5-3 11-13-5zm-2 6 13 5M12 6l-3 11',
    recover:'M5 9a7 7 0 1 1 1 9M5 4v5h5m-1 7 3 2 3-2',
    swatches:'M4 5h11v11H4zM10 10h10v10H10zm-2-2 8 8',
    air:'M3 8h11c4 0 4-5 1-5m-12 9h15c4 0 4-5 1-5M3 16h10c4 0 4 5 1 5',
    burst:'M12 3v4m0 10v4M3 12h4m10 0h4M6 6l3 3m6 6 3 3m0-12-3 3m-6 6-3 3m6-8 2 2-2 2-2-2z',
    seam:'M4 4v16m16-16v16M4 6h16M4 10h16M4 14h16M4 18h16',
    grade:'M3 20V5h5v5h5v5h6v5zM11 5l4 4m0-4v4h-4',
    marker:'M3 4h18v16H3zm3 3h5v9H6zm8 0h4v5h-4zm0 8h4v2h-4',
    compare:'M3 6h7v12H3zm11 0h7v12h-7zm-3 4h2m-2 4h2',
    measuring:'M3 7h18v10H3zm3 0v4m3-4v6m3-6v4m3-4v6m3-6v4',
    pattern:'M3 18 8 4l6 6 6-2-2 10zm4-4 8 1m-2-4-2 7',
    rolls:'M3 7h18v5H3zm2 5v5h14v-5M7 17v4m10-4v4',
    plusFabric:'M3 5h9v14H3zm12 7h7m-3.5-3.5v7m-13-5h4',
    needle:'M5 18 18 5a2 2 0 0 1 2 2L7 20zm12-10 1-1M3 12c7 0 5 9 16 9',
    coneStack:'M6 4h5l3 12H3zm8 5h4l3 11h-7M5 9h6m-7 4h8',
    zigzag:'m3 15 4-7 4 7 4-7 4 7 2-3m-18 7h18',
    elastic:'M3 14h2l2-5 3 8 2-8 3 8 2-8 2 5h2M3 5h18',
    diagonal:'M4 4h16v16H4zm0 6 6-6m-6 12L16 4M8 20 20 8m-6 12 6-6',
    iron:'M3 17h18v3H3zm2 0a9 9 0 0 1 9-8h5l2 8M13 9V6h5m-11 5 2-4',
    embroidery:'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm0 4c5-4 5 4 0 4 5 2 3 6 0 1-3 5-5 1 0-1-5 0-5-8 0-4Z',
    print:'M3 7h18v12H3zm4 4h10m-9 4h7M3 4h14',
    stopwatch:'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm0-8V9m-2-6h4m4 4 2-2',
    line:'M3 7h4v5H3zm7 0h4v9h-4zm7 0h4v12h-4zm-14 14h18',
    bottleneck:'M3 5h18v4l-6 6v5H9v-5L3 9zm6 2h6',
    balance:'M12 4v16m-5 0h10M5 7h14M5 7l-3 7h6zm14 0-3 7h6z',
    flow:'M3 7h5v5H3zm8 5h5v5h-5zm7 5h4v4h-4zM8 9h6v3m2 2h4v3',
    cost:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm3-12h-4c-3 0-3 3 0 3h2c3 0 3 3 0 3H9m3-8v10',
    checklist:'M6 5h13v16H6zm3-2h7v4H9zm0 10 2 2 4-4',
    firstPass:'M4 12l5 5L20 6M4 6h7m-7 14h15',
    score:'M4 5h16v15H4zM4 10h16m-11 0v10m6-10v10',
    bell:'M3 19h18M4 16c5 0 4-10 8-10s3 10 8 10m-8-9v12',
    variance:'M3 6h18M4 18h16M8 15V9m-2 2 2-2 2 2m6-2v6m-2-2 2 2 2-2',
    energy:'m13 3-9 11h7l-1 7 10-11h-7z'
  });

  /** Authored pictograms in catalogue order. The art and colour are decorative, not input data. */
  const TILE_ICONS=Object.freeze([
    'convert','layers','yarnLength','wind','tension','stretch','trend','weight','target','flywheel',
    'contract','cone','fiber','chart','ratio','swatches','grain','wavyThread','warpEnd','reed',
    'beam','shuttle','clock','coat','loops','axes','dial','needleBed','unravel','fabricScale',
    'roll','tag','beaker','dropper','flask','droplet','finish','fade','convert','shrink',
    'wash','skew','tension','recover','swatches','air','burst','seam','contract','grade',
    'marker','compare','measuring','pattern','rolls','plusFabric','needle','coneStack','zigzag','elastic',
    'diagonal','iron','embroidery','print','stopwatch','line','target','bottleneck','balance','clock',
    'flow','cost','checklist','firstPass','score','bell','layers','variance','droplet','energy'
  ]);

  /** Palette accents are stable for a tool even when filtering rearranges the gallery. */
  const TILE_TINTS=Object.freeze([
    'mint','violet','sky','orange','pink','lime','rose','teal','blue','amber','iris','aqua'
  ]);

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
    #liveTimer;
    #refinements = [];
    #alternate = null;
    #drafts = new Map();
    #goals = Object.freeze({...global.VesaTextileGoalModes?.goals,...global.VesaApparelGoalModes?.goals});

    /** Accept only the injected calculator engine and this page document. */
    constructor(engine, document) {
      this.#engine = engine;
      this.#document = document;
      this.#models = engine.list();
      this.#dom = {};
      for (const id of ['formulaLoad','formulaWorkspace','formulaSearch','formulaGroup','formulaCount','formulaList',
        'formulaDetails','formulaClose','formulaMeta','formulaTitle',
        'formulaDescription','formulaIntent','formulaGoal','formulaGoalHelp','formulaGoalControl','formulaForm','formulaInputs','formulaExample','formulaReset','formulaError','formulaNotice',
        'formulaResults','formulaResultValues','formulaJump','formulaJumpLabel','formulaJumpValue','formulaMethod','formulaExpression','formulaAssumptions','formulaSource','formulaGuide']) {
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
        d.formulaMethod.open = false;
        d.formulaDetails.scrollTop = 0;
        d.formulaTitle.focus({preventScroll:true});
      });
      // Explicit navigation only; typing never moves the viewport or focus.
      d.formulaJump.addEventListener('click', () => {
        if (d.formulaResults.hidden) return;
        d.formulaResults.scrollIntoView({block:'start'});
        d.formulaResults.focus({preventScroll:true});
      });
      d.formulaGoal.addEventListener('change',()=>this.#chooseGoal(d.formulaGoal.value));
      d.formulaClose.addEventListener('click', () => d.formulaDetails.close());
      d.formulaDetails.addEventListener('close', () => {
        clearTimeout(this.#liveTimer);
        this.#drafts.clear();
        this.#alternate=null;
        this.#renderGoal(this.#engine.get(this.#selected));
        (this.#launcher?.isConnected?this.#launcher:d.formulaSearch).focus({preventScroll:true});
      });
      d.formulaForm.addEventListener('submit', event => { event.preventDefault(); this.#calculate(); });
      const formChanged = () => {
        this.#syncConditionalFields();
        this.#queueCalculation();
      };
      d.formulaForm.addEventListener('input', formChanged);
      // Numeric inputs already update on input. Their later blur/change must
      // not clear the result and move a summary or button under the pointer.
      d.formulaForm.addEventListener('change', event => {
        if (event.target.matches('select')) formChanged();
      });
      d.formulaExample.addEventListener('click', () => this.#fillExample());
      d.formulaReset.addEventListener('click', () => {
        clearTimeout(this.#liveTimer);
        d.formulaForm.reset();
        this.#resetRefinements();
        this.#syncConditionalFields();
        this.#drafts.delete(this.#alternate?.key||'');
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
      for (const item of this.#dom.formulaGoalControl.querySelectorAll('[data-known-fields]'))
        item.textContent=this.#copy('knownNeeds',{fields:item.dataset.knownFields});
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
      const term=this.#dom.formulaSearch.value.normalize('NFC').trim().toLowerCase();
      const group=this.#dom.formulaGroup.value;
      return [...WORKFLOWS,...this.#models].filter(item=>{
        if(group&&item.group!==group)return false;
        if(!term)return true;
        if(/^#?0*\d+$/.test(term))return Number(term.replace('#',''))===item.id;
        const goal=item.key?WORKFLOW_GOALS[item.key]:GOALS[item.id-1];
        const names=[item.title,item.group,this.#group(item.group),item.description,item.formula,goal,global.VesaWorkflowGoalModes?.goals[item.key]?.label,...(this.#goals[item.id]?.modes||[]).map(mode=>mode.label),...(TASK_ALIASES[item.key??item.id]||[])].map(value=>String(value||'').normalize('NFC').toLowerCase());
        if(names.some(value=>value.includes(term)))return true;
        const words=term.match(/[\p{L}\p{M}\p{N}]+/gu)||[];
        const useful=words.filter(word=>!['how','many','much','do','i','a','the','my','this','is','does','what','will','can','to','of','in','per','for','on','should','are'].includes(word));
        return useful.length>1&&useful.every(word=>names.some(value=>value.includes(word)));
      });
    }

    /** Create a decorative process glyph from local allowlisted vector paths only. */
    #icon(name) {
      const ns='http://www.w3.org/2000/svg', doc=this.#document, svg=doc.createElementNS(ns,'svg'), path=doc.createElementNS(ns,'path');
      svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');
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
          const emblem=item.icon||TILE_ICONS[item.id-1]||icon;
          const colorIndex=item.key?WORKFLOWS.indexOf(item)*5+1:(item.id-1)*5+Math.floor((item.id-1)/12);
          badge.className='gallery-tile-icon';
          badge.dataset.color=TILE_TINTS[colorIndex%TILE_TINTS.length];
          badge.setAttribute('aria-hidden','true');
          badge.append(this.#icon(emblem));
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
      clearTimeout(this.#liveTimer);
      this.#selected = id;
      this.#alternate=null;
      this.#drafts.clear();
      d.formulaTitle.textContent = model.title;
      d.formulaIntent.textContent = GOALS[id-1]||model.title;
      d.formulaDescription.textContent = model.id===57?'Enter total seam length and choose a stitch. Apply the named reference or enter a measured factor; the reference is an indicative minimum at 7 stitches/cm.':model.description;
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
      this.#renderGoal(model);
      this.#renderSelectionLabel();
      if (focus) d.formulaTitle.focus();
    }

    /** A goal switch retains only this window's working values and refinements.
     * Does not copy values across bases, recalculate hidden fields, or persist drafts. */
    #chooseGoal(key) {
      const d=this.#dom, model=this.#engine.get(this.#selected);
      const choices=this.#goals[model.id]?.modes||[];
      const next=choices.find(mode=>mode.key===key)||null;
      if(next===this.#alternate)return;
      const values=Object.fromEntries([...d.formulaInputs.querySelectorAll('input,select')].map(e=>[e.name,e.value]));
      const open=[...d.formulaInputs.querySelectorAll('.formula-refinement')].map(e=>e.open);
      this.#drafts.set(this.#alternate?.key||'',{values,open});
      this.#alternate=next;
      this.#renderGoal(model);
      const draft=this.#drafts.get(next?.key||'');
      if(draft){
        for(const [key,value] of Object.entries(draft.values)){
          const input=d.formulaForm.elements.namedItem(key);
          if(input)input.value=value;
        }
        this.#syncConditionalFields();
        [...d.formulaInputs.querySelectorAll('.formula-refinement')].forEach((el,i)=>{el.open=Boolean(draft.open[i]);});
        this.#queueCalculation();
      }
      d.formulaGoal.focus({preventScroll:true});
    }

    /** Present exactly the known inputs for a goal; original engine schema is untouched. */
    #renderGoal(model) {
      const d=this.#dom, profile=this.#goals[model.id], goal=this.#alternate;
      const choices=profile?.modes||[];
      clearTimeout(this.#liveTimer);
      d.formulaGoalControl.hidden=!choices.length;
      d.formulaGoal.replaceChildren(this.#option('',profile?.forward||model.title),
        ...choices.map(item=>this.#option(item.key,item.label)));
      d.formulaGoal.value=goal?.key||'';
      this.#renderKnownChoices(model,profile,choices);
      d.formulaIntent.textContent=goal?'Enter what you know':GOALS[model.id-1]||model.title;
      d.formulaIntent.hidden=!d.formulaIntent.textContent;
      const note=goal?.note||(goal||!choices.length?profile?.note:'');
      d.formulaGoalHelp.hidden=!note;
      d.formulaGoalHelp.textContent=note||'';
      d.formulaDescription.textContent=goal?(note||'This answer uses only the values entered above.'):model.id===57?'Enter total seam length and choose a stitch. Apply the named reference or enter a measured factor; the reference is an indicative minimum at 7 stitches/cm.':model.description;
      d.formulaExpression.textContent=goal?(goal.expression||''):model.formula;
      d.formulaExpression.hidden=!d.formulaExpression.textContent;
      d.formulaAssumptions.hidden=Boolean(goal)||!d.formulaAssumptions.textContent;
      d.formulaMethod.open=false;
      if(goal){
        this.#refinements=[];
        d.formulaInputs.replaceChildren(...goal.fields.map(field=>this.#field(field,Boolean(field.optional))));
      }else this.#renderFields(model);
      this.#syncConditionalFields();
      d.formulaExample.hidden=Boolean(goal&&!goal.sample);
      d.formulaExample.disabled=goal?!goal.sample:!model.sample?.inputs;
      this.#clearFeedback();
    }

    /** Show authored minimum inputs alongside each result choice, without changing
     * field values. Schema labels are English; the surrounding prompts follow the
     * current locale. A conditional forward input remains inside the actual form.
     * Activating a card delegates to the existing mode and draft lifecycle. */
    #renderKnownChoices(model,profile,choices) {
      const d=this.#dom, doc=this.#document;
      d.formulaGoalControl.querySelector('.formula-known')?.remove();
      if(!choices.length)return;
      const details=doc.createElement('details'), summary=doc.createElement('summary'), list=doc.createElement('div');
      details.className='formula-known';
      summary.dataset.copy='knownChoices';
      summary.textContent=this.#copy('knownChoices');
      list.className='formula-known-list';
      const refinements=new Set(this.#engine.refinements(model.id).flatMap(group=>group.keys));
      const forward={key:'',label:profile?.forward||model.title,fields:model.fields.filter(f=>!f.visibleWhen&&!refinements.has(f.key))};
      for(const option of [forward,...choices]){
        const button=doc.createElement('button'), caption=doc.createElement('strong'), basis=doc.createElement('small');
        button.type='button';
        button.dataset.knownGoal=option.key;
        button.setAttribute('aria-pressed',String(d.formulaGoal.value===option.key));
        caption.lang='en';
        caption.textContent=option.label;
        basis.dataset.knownFields=option.fields.filter(f=>!f.optional).map(f=>f.label).join(' · ');
        basis.textContent=this.#copy('knownNeeds',{fields:basis.dataset.knownFields});
        button.append(caption,basis);
        button.addEventListener('click',()=>{
          if(d.formulaGoal.value!==option.key)this.#chooseGoal(option.key);
          else d.formulaGoal.focus({preventScroll:true});
          details.open=false;
        });
        list.append(button);
      }
      details.append(summary,list);
      d.formulaGoalControl.append(details);
    }

    /** Normalize an authored alternate mode's form fields. Missing optional
     * inputs remain absent; no browser field can supply executable expressions. */
    #solveGoal(raw) {
      const goal=this.#alternate, inputs={};
      for(const field of goal.fields){
        const value=raw[field.key];
        if(field.optional&&!value)continue;
        if(field.options){inputs[field.key]=value;continue;}
        const n=Number(value);
        if(!Number.isFinite(n)||field.integer&&!Number.isSafeInteger(n))throw new RangeError('Enter a valid '+field.label.toLowerCase()+'.');
        inputs[field.key]=n;
      }
      const output=goal.solve(inputs);
      if(!Array.isArray(output)||output.some(r=>!Number.isFinite(r.value)))throw new RangeError('These inputs do not give a finite answer.');
      return output;
    }

    /** Keep category and Quick/Advanced labels in sync with the selected definition. */
    #renderSelectionLabel() {
      const model = this.#engine.get(this.#selected);
      if (!model) return;
      this.#dom.formulaMeta.textContent = '#' + this.#number(model.id) + ' · ' + this.#group(model.group) + ' · ' + this.#copy(model.mode);
    }

    /** Keep first-result fields visible and place independent refinements
     * in native details. Hiding a refinement never changes its entered value. */
    #renderFields(model) {
      const doc=this.#document,host=this.#dom.formulaInputs;
      this.#refinements=this.#engine.refinements(model.id);
      const optional=new Set(this.#refinements.flatMap(group=>group.keys));
      const groups=FIELD_GROUPS[model.id]||[];
      const grouped=new Set(groups.flatMap(([,keys])=>keys));
      host.replaceChildren(...model.fields.filter(field=>!optional.has(field.key)&&!grouped.has(field.key)).map(field=>this.#field(field)));
      for(const [title,keys] of groups){
        const group=doc.createElement('fieldset'), heading=doc.createElement('legend'), grid=doc.createElement('div');
        group.className='formula-measure-group';
        grid.className='formula-inputs';
        heading.textContent=title;
        grid.append(...keys.filter(key=>!optional.has(key)).map(key=>this.#field(model.fields.find(field=>field.key===key))));
        group.append(heading,grid);
        host.append(group);
      }
      if(model.id===57){
        const preset=doc.createElement('button');
        preset.type='button';
        preset.className='formula-reference-btn';
        preset.textContent='Use Coats reference';
        host.append(preset);
        const stitch=this.#dom.formulaForm.elements.namedItem('stitch');
        const sync=()=>{preset.disabled=!stitch.value||stitch.value==='other';};
        stitch.addEventListener('change',sync);
        sync();
        preset.addEventListener('click',()=>{
          const factor=this.#dom.formulaForm.elements.namedItem('factor');
          factor.value='0';factor.dispatchEvent(new Event('input',{bubbles:true}));
          this.#queueCalculation();
        });
      }
      for(const group of this.#refinements){
        const details=doc.createElement('details'),summary=doc.createElement('summary'),grid=doc.createElement('div');
        details.className='formula-refinement';summary.textContent=group.label;grid.className='formula-inputs';
        grid.append(...group.keys.map(key=>this.#field(model.fields.find(field=>field.key===key),true)));
        details.append(summary,grid);host.append(details);
      }
    }

    /** Clear disclosure state when the current draft is discarded. */
    #resetRefinements() {
      for(const group of this.#dom.formulaInputs.querySelectorAll('.formula-refinement'))group.open=false;
      const ref=this.#dom.formulaInputs.querySelector('.formula-reference-btn');
      if(ref)ref.disabled=true;
    }

    /** Produce native labelled number/select controls. The engine remains the final validator. */
    #field(field,optional=false) {
      const doc = this.#document;
      const item = doc.createElement('div');
      const label = doc.createElement('label');
      const control = doc.createElement(field.options ? 'select' : 'input');
      item.className = 'formula-field';
      item.dataset.fieldKey = field.key;
      label.htmlFor = control.id = 'formula-input-' + field.key;
      control.name = field.key;
      control.required = !optional;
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
        control.append(empty, ...field.options.map(option => this.#option(option.value??option[0], option.label??option[1])));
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
      const fields = this.#alternate?.fields || model?.fields || [];
      for(const basis of this.#basisRules()){
        const chooser = form.elements.namedItem(basis.key);
        if(!chooser) continue;
        const choices = basis.labels[chooser.value];
        const keys = Object.keys(Object.values(basis.labels)[0]);
        for(const key of keys){
          const input = form.elements.namedItem(key);
          const label = input.labels[0];
          const original = fields.find(field=>field.key===key);
          label.textContent = choices?.[key] || original.label+(original.unit?' ('+original.unit+')':'');
          input.closest('.formula-field').hidden = !choices;
          input.disabled = !choices;
          // A raw number from the previous unit/basis is not evidence in the new one.
          if(chooser.dataset.lastBasis && chooser.dataset.lastBasis!==chooser.value) input.value='';
        }
        chooser.dataset.lastBasis = chooser.value;
      }
      if(this.#alternate?.key==='stage-mass-balance'){
        const spin = form.elements.namedItem('spin');
        const wind = form.elements.namedItem('wind');
        wind.disabled = !spin.value || !spin.validity.valid;
        wind.labels[0].textContent = wind.disabled ? 'Winding yield (%) · enter spinning yield first' : 'Winding yield (%)';
      }
      if(this.#alternate)return;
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

    /** Keep basis tracking scoped to the currently rendered form and reset fixtures explicitly. */
    #basisRules(){
      const spec=this.#alternate?GOAL_BASIS_LABELS[this.#alternate.key]:BASIS_LABELS[this.#selected];
      return Array.isArray(spec)?spec:spec?[spec]:[];
    }

    /** Populate the fixture and show its result without simulating a manual submit. */
    #fillExample() {
      const sample = this.#alternate?this.#alternate.sample?.inputs||this.#alternate.sample:this.#engine.get(this.#selected)?.sample?.inputs;
      if (!sample) return;
      this.#dom.formulaForm.reset();
      for(const rule of this.#basisRules()) this.#dom.formulaForm.elements.namedItem(rule.key).dataset.lastBasis='';
      for (const [key, value] of Object.entries(sample)) {
        const control = this.#dom.formulaForm.elements.namedItem(key);
        if (control) control.value = String(value);
      }
      for(const group of this.#dom.formulaInputs.querySelectorAll('.formula-refinement'))group.open=true;
      const reference=this.#dom.formulaInputs.querySelector('.formula-reference-btn');
      if(reference)reference.disabled=false;
      this.#syncConditionalFields();
      this.#calculate({live:true,notice:'exampleLoaded'});
      this.#firstField()?.focus();
    }

    /** Invalidate the old answer; update once typing settles without stealing focus.
     * The modal owns the timer and cancels it before reset, close or a new tool. */
    #queueCalculation() {
      clearTimeout(this.#liveTimer);
      if (this.#results || this.#error || this.#notice) this.#clearFeedback();
      this.#liveTimer = setTimeout(() => {
        if (this.#dom.formulaDetails.open) this.#calculate({live:true});
      }, 120);
    }

    /** Live edits quietly await valid fields; explicit submit retains focus and error feedback. */
    #calculate({live=false,notice=''}={}) {
      clearTimeout(this.#liveTimer);
      const controls = [...this.#dom.formulaInputs.querySelectorAll('input:not(:disabled),select:not(:disabled)')];
      this.#clearFeedback();
      this.#notice = notice;
      const partial=this.#refinements.length>0;
      const invalid = controls.filter(control => partial ? (control.validity.badInput||control.value!==''&&!control.validity.valid) : (control.required&&!control.value)||!control.validity.valid);
      const optionalBad=partial?invalid.filter(control=>!control.required):[];
      const blockers=invalid.filter(control=>!optionalBad.includes(control));
      if (blockers.length) {
        if (live) return;
        for (const control of blockers) control.setAttribute('aria-invalid', 'true');
        this.#error = 'required';
        this.#renderFeedback();
        blockers[0].focus();
        return;
      }
      try {
        const raw=Object.fromEntries(controls.map(control=>[control.name,optionalBad.includes(control)?'':control.value]));
        this.#results=this.#alternate?this.#solveGoal(raw):partial?this.#engine.evaluateAvailable(this.#selected,raw):this.#engine.evaluate(this.#selected,raw);
        if(!this.#alternate&&this.#selected===57&&raw.stitch&&raw.length&&
            (!raw.factor||(raw.stitch==='other'&&Number(raw.factor)===0))){
          this.#notice=raw.stitch==='other'?'measuredThreadNeeded':'threadBasisNeeded';
        }else if(partial&&(optionalBad.length||controls.some(control=>control.value===''))){
          if(this.#results.length)this.#notice='partialReady';
          else if(!live){
            this.#error='required';
            const missing=controls.find(control=>control.required&&!control.value);
            if(missing){missing.setAttribute('aria-invalid','true');missing.focus();}
          }
        }
      } catch (error) {
        this.#notice = error instanceof Error ? error.message : '';
        if(this.#selected===73&&/exceed inspected garments/i.test(this.#notice)){
          this.#error='affectedExceedsInspected';
          this.#notice='';
          this.#dom.formulaForm.elements.namedItem(this.#alternate?'affected':'defective')?.setAttribute('aria-invalid','true');
        }else this.#error='invalid';
      }
      if(optionalBad.length&&!this.#error){this.#notice='optionalInvalid';for(const control of optionalBad)control.setAttribute('aria-invalid','true');}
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

    /** Pick an answer to the posed question rather than echoing an input or
     * intermediate result. Keeps engine result ordering and values untouched. */
    #primaryResult() {
      if (!this.#results?.length) return null;
      if(this.#alternate)return this.#results[0];
      const model=this.#selected;
      if(model===32){
        const quoted=this.#dom.formulaForm.elements.namedItem('from')?.value;
        return this.#results.find(result=>result.unit!=='/'+quoted)||this.#results[0];
      }
      if(model===65)return this.#results.find(result=>result.label==='Standard time')||this.#results[0];
      if(model===68)return this.#results.find(result=>/bottleneck|lowest capacity/i.test(result.label))||this.#results[0];
      const labels={45:'Shade difference',57:'Thread per garment',77:'Fabric cost per garment'};
      const first=this.#results[0];
      return first.label||!labels[model]?first:{...first,label:labels[model]};
    }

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
      // Only show the current valid first result; do not duplicate its announcement.
      const first=this.#primaryResult();
      d.formulaJump.disabled = !first;
      d.formulaJumpLabel.textContent = first?.label || this.#copy('result');
      d.formulaJumpValue.textContent = first ? this.#number(first.value)+(first.unit?' '+first.unit:'') : '';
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
