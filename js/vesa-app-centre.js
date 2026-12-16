/*
 * App Centre explorer: display-only catalogue adapter.
 * Owner: app discovery, route categorization, search, language labels and
 * keyboard-accessible filters. Never reads or writes domain records, auth
 * secrets, sibling storage or approval state. Existing catalogue owns routes.
 * Usage: new VesaAppCentreExplorer({catalogue,filters,search,clear,status,count}).mount()
 */
(function(global){
'use strict';
/** Approved local 3D art. Only these trusted catalogue IDs can form asset paths. */
const ICONS=new Set(['aql', 'ppm', 'tna', 'costing', 'packing-container', 'order-commission', 'tech-pack-spec', 'purchase-order', 'lc-payment', 'sampling-approval', 'fabric-trims', 'shipment-documentation', 'production-tracker', 'factory-vendor', 'label-artwork-approval', 'buyer-crm', 'fabric-supplier-comparison', 'claims-disputes', 'product-development', 'factory-capacity', 'freight-booking', 'chess-360']);
// The calculator reuses an existing approved asset; catalogue IDs still
// cannot flow to arbitrary asset names or routes.
const ICON_ALIASES=new Map([['textile-apparel-calculator','costing']]);
const ORDER=['en','bn','hi','ta','es'];
/**
 * Exact work phrases select a registered app independently of UI language. Only
 * ordinary catalogue paths are destinations. Never append user search text
 * or pass records through the URL. Generic packing-list search still finds shipping documents.
 */
const TASK_ALIASES=new Map([
 ['po schedule','tna'],['ஆர்டர் அட்டவணை','tna'],['carton verification','aql'],
 ['கார்ட்டன் சரிபார்ப்பு','aql'],['inspection report','aql'],['inspection reports','aql'],
 ['packing list','shipment-documentation'],['பேக்கிங் லிஸ்ட்','shipment-documentation'],
 ['po packing list','packing-container#po-packing-check'],['po vs packing list','packing-container#po-packing-check'],
 ['packing list vs po','packing-container#po-packing-check'],['dummy packing list','packing-container#po-packing-check'],
 ['packing list comparison','packing-container#po-packing-check'],['packing list check','packing-container#po-packing-check'],
 ['டம்மி பேக்கிங்க் லிஸ்டு','packing-container#po-packing-check'],['டம்மி பேக்கிங் லிஸ்ட்','packing-container#po-packing-check'],
 ['பேக்கிங் லிஸ்ட் ஒப்பீடு','packing-container#po-packing-check'],['পিও ও প্যাকিং তালিকা','packing-container#po-packing-check'],
 ['पीओ और पैकिंग सूची','packing-container#po-packing-check'],['pedido y lista de empaque','packing-container#po-packing-check'],
 ['gsm calculator','textile-apparel-calculator'],['yarn count','textile-apparel-calculator'],
 ['textile formulas','textile-apparel-calculator'],['ஆடை கணக்கீடு','textile-apparel-calculator'],
 ['গার্মেন্টস গণনা','textile-apparel-calculator'],['कपड़ा गणना','textile-apparel-calculator'],
 ['fórmulas textiles','textile-apparel-calculator'],
 ['order dates','tna'],['ஆர்டர் தேதிகள்','tna'],
 ['carton planning','packing-container'],['container loading plan','packing-container'],
 ['கார்ட்டன் திட்டமிடல்','packing-container'],
 ['factory capacity','factory-capacity'],['factory capacity booking','factory-capacity'],
 ['capacity booking','factory-capacity'],['production capacity booking','factory-capacity'],
 ['reserve factory capacity','factory-capacity'],['book factory capacity','factory-capacity'],
 ['কারখানার উৎপাদন সক্ষমতা','factory-capacity'],['फ़ैक्टरी क्षमता बुकिंग','factory-capacity'],
 ['फैक्टरी क्षमता बुकिंग','factory-capacity'],['தொழிற்சாலை உற்பத்தித் திறன்','factory-capacity'],
 ['ஃபேக்டரி கேபாசிட்டி','factory-capacity'],['capacidad de fábrica','factory-capacity'],
 ['freight quote','freight-booking'],['freight quotes','freight-booking'],['freight rate','freight-booking'],
 ['freight booking','freight-booking'],['shipment booking','freight-booking'],['forwarder rates','freight-booking'],
 ['মালবাহী দর','freight-booking'],['माल ढुलाई दर','freight-booking'],
 ['சரக்கு கட்டணம்','freight-booking'],['cotización de flete','freight-booking'],['reserva de flete','freight-booking']
]);
const PACKING_CHECK_TASK=Object.freeze({
 en:'Compare a PO and packing list',bn:'পিও ও প্যাকিং তালিকা তুলনা করুন',
 hi:'पीओ और पैकिंग सूची की तुलना करें',ta:'PO, பேக்கிங் லிஸ்ட் அளவுகளை ஒப்பிட',
 es:'Comparar pedido y lista de empaque'
});
const GROUPS=Object.freeze([
 {id:'planning',members:['aql','ppm','tna','production-tracker','factory-capacity']},
 {id:'orders',members:['costing','purchase-order','order-commission','lc-payment']},
 {id:'product',members:['product-development','tech-pack-spec','sampling-approval','fabric-trims','label-artwork-approval','fabric-supplier-comparison','textile-apparel-calculator']},
 {id:'shipping',members:['packing-container','shipment-documentation','claims-disputes','freight-booking']},
 {id:'partners',members:['buyer-crm','factory-vendor']},
 {id:'games',members:['chess-360']}
]);
const FILTER_LABELS=Object.freeze({
 en:['All','Planning','Orders','Product','Shipping','Partners','Games'],
 es:['Todas','Planificación','Pedidos','Producto','Envíos','Socios','Juegos'],
 bn:['সব','পরিকল্পনা','অর্ডার','পণ্য','শিপিং','অংশীদার','গেম'],
 hi:['सभी','योजना','ऑर्डर','उत्पाद','शिपिंग','साझेदार','गेम'],
 ta:['அனைத்தும்','திட்டமிடல்','ஆர்டர்','தயாரிப்பு','ஷிப்பிங்','கூட்டாளர்கள்','விளையாட்டு']
});
const COPY=Object.freeze({
 en:{
  title:'App Centre',intro:'Choose what you need to do.',search:'Find an app',
  directory:'All apps',placeholder:'Search by app, task or report…',categories:'Browse by category',
  all:'All apps',showing:'Showing {shown} of {total} apps',
  clear:'Clear',emptyTitle:'No apps found',emptyText:'Try a different word.',
  reset:'Show all apps',
  groups:{planning:'Planning & quality',orders:'Orders & finance',
   product:'Product & sourcing',shipping:'Shipping & claims',partners:'Buyers & factories',games:'Games'}
 },
 es:{
  title:'Centro de aplicaciones',intro:'Elige lo que necesitas hacer.',search:'Buscar una aplicación',
  directory:'Todas las apps',placeholder:'Buscar aplicación, tarea o informe…',categories:'Explorar por categoría',
  all:'Todas las aplicaciones',showing:'Mostrando {shown} de {total} aplicaciones',
  clear:'Borrar',emptyTitle:'No se encontraron aplicaciones',emptyText:'Prueba con otra palabra.',
  reset:'Mostrar todas',
  groups:{planning:'Planificación y calidad',orders:'Pedidos y finanzas',
   product:'Producto y abastecimiento',shipping:'Envíos y reclamaciones',partners:'Clientes y fábricas',games:'Juegos'}
 },
 bn:{
  title:'অ্যাপ সেন্টার',intro:'আপনি যে কাজটি করতে চান সেটি বেছে নিন।',search:'অ্যাপ খুঁজুন',
  directory:'সব অ্যাপ',placeholder:'অ্যাপ, কাজ বা রিপোর্ট খুঁজুন…',categories:'বিভাগ অনুযায়ী দেখুন',
  all:'সব অ্যাপ',showing:'{total}টির মধ্যে {shown}টি অ্যাপ দেখা যাচ্ছে',
  clear:'মুছুন',emptyTitle:'কোনো অ্যাপ পাওয়া যায়নি',emptyText:'অন্য শব্দ দিয়ে খুঁজুন।',
  reset:'সব অ্যাপ দেখুন',
  groups:{planning:'পরিকল্পনা ও মান',orders:'অর্ডার ও হিসাব',
   product:'পণ্য ও সোর্সিং',shipping:'শিপমেন্ট ও দাবি',partners:'বায়ার ও ফ্যাক্টরি',games:'গেমস'}
 },
 hi:{
  title:'ऐप सेंटर',intro:'वह काम चुनें जो आपको करना है।',search:'ऐप खोजें',
  directory:'सभी ऐप',placeholder:'ऐप, काम या रिपोर्ट खोजें…',categories:'श्रेणी के अनुसार देखें',
  all:'सभी ऐप',showing:'{total} में से {shown} ऐप दिख रहे हैं',
  clear:'साफ करें',emptyTitle:'कोई ऐप नहीं मिला',emptyText:'दूसरे शब्द से खोजें।',
  reset:'सभी ऐप दिखाएँ',
  groups:{planning:'प्लानिंग और गुणवत्ता',orders:'ऑर्डर और वित्त',
   product:'प्रोडक्ट और सोर्सिंग',shipping:'शिपमेंट और क्लेम',partners:'बायर और फैक्ट्री',games:'गेम्स'}
 },
 ta:{
  title:'ஆப் சென்டர்',intro:'நீங்க செய்ய வேண்டிய வேலையைத் தேர்வு செய்யுங்க.',search:'ஆப் தேடுங்க',
  directory:'எல்லா ஆப்களும்',placeholder:'ஆப், வேலை அல்லது ரிப்போர்ட்டைத் தேடுங்க…',categories:'பிரிவு வாரியாக பார்க்க',
  all:'எல்லா ஆப்ஸும்',showing:'மொத்தம் {total} ஆப்ஸில் {shown} காட்டப்படுகின்றன',
  clear:'அழி',emptyTitle:'ஆப் கிடைக்கவில்லை',emptyText:'வேறொரு வார்த்தையைத் தேடிப் பாருங்க.',
  reset:'எல்லா ஆப்ஸையும் பார்க்க',
  groups:{planning:'திட்டமிடல் & தரம்',orders:'ஆர்டர் & கணக்கு',
   product:'தயாரிப்பு & சோர்சிங்',shipping:'ஷிப்பிங் & கிளெய்ம்',partners:'பையர் & ஃபேக்டரி',games:'விளையாட்டு'}
 }
});
/** Task labels for catalogue discovery only, in ORDER. Registered app names and routes are not changed. */
const TASKS=Object.freeze({
 'textile-apparel-calculator':['Calculate textile and apparel formulas','টেক্সটাইল ও পোশাকের সূত্র হিসাব করুন','कपड़ा और परिधान फ़ॉर्मूले की गणना करें','துணி மற்றும் ஆடை ஃபார்முலாக்களைக் கணக்கிட','Calcular fórmulas de textiles y confección'],
 aql:['Inspect garments','পোশাক পরিদর্শন করুন','गारमेंट की जाँच करें','கார்மெண்ட் தரத்தைச் சோதிக்க','Inspeccionar prendas'],
 ppm:['Check production readiness','উৎপাদনের প্রস্তুতি দেখুন','उत्पादन की तैयारी जाँचें','உற்பத்திக்கான தயார் நிலையைப் பார்க்க','Revisar preparación de producción'],
 tna:['Plan order dates','অর্ডারের তারিখ ঠিক করুন','ऑर्डर की तारीखें तय करें','ஆர்டர் தேதிகளைத் திட்டமிட','Planificar fechas de pedido'],
 'factory-capacity':['Plan and reserve factory capacity','কারখানার উৎপাদন সক্ষমতা পরিকল্পনা ও বুকিং করুন','फ़ैक्टरी क्षमता की योजना और बुकिंग करें','தொழிற்சாலை உற்பத்தித் திறனைத் திட்டமிட்டு முன்பதிவு செய்ய','Planificar y reservar capacidad de fábrica'],
 'freight-booking':['Compare freight quotes and bookings','মালবাহী দর ও বুকিং তুলনা করুন','माल ढुलाई की दरें और बुकिंग तुलना करें','சரக்குக் கட்டணத்தையும் புக்கிங்கையும் ஒப்பிட','Comparar cotizaciones y reservas de flete'],
 'production-tracker':['Track daily production','দৈনিক উৎপাদন দেখুন','दैनिक उत्पादन देखें','தினசரி உற்பத்தியைப் பார்க்க','Seguir la producción diaria'],
 costing:['Calculate garment cost','পোশাকের খরচ হিসাব করুন','गारमेंट की लागत निकालें','கார்மெண்ட் செலவைக் கணக்கிட','Calcular el costo de prendas'],
 'purchase-order':['Review purchase orders','ক্রয়াদেশ দেখুন','खरीद ऑर्डर देखें','கொள்முதல் ஆர்டரைப் பார்க்க','Revisar órdenes de compra'],
 'order-commission':['Track commission','কমিশনের হিসাব দেখুন','कमीशन का हिसाब देखें','கமிஷன் கணக்கைப் பார்க்க','Controlar comisiones'],
 'lc-payment':['Track LC and payments','এলসি ও পেমেন্ট দেখুন','एलसी और भुगतान देखें','LC, பேமெண்ட் நிலையைப் பார்க்க','Seguir cartas de crédito y pagos'],
 'product-development':['Develop new styles','নতুন স্টাইল তৈরি করুন','नए स्टाइल बनाएँ','புதிய ஸ்டைல் உருவாக்க','Desarrollar nuevos estilos'],
 'tech-pack-spec':['Build a tech pack','টেক প্যাক তৈরি করুন','टेक पैक बनाएँ','டெக் பேக் தயாரிக்க','Crear una ficha técnica'],
 'sampling-approval':['Track sample approvals','স্যাম্পল অনুমোদন দেখুন','सैंपल की मंज़ूरी देखें','சாம்பிள் அப்ரூவலைப் பார்க்க','Seguir aprobaciones de muestras'],
 'fabric-trims':['Track fabric and trims','কাপড় ও ট্রিমের হিসাব রাখুন','कपड़े और ट्रिम का हिसाब रखें','ஃபேப்ரிக், டிரிம்ஸ் கணக்கைப் பார்க்க','Controlar telas y accesorios'],
 'label-artwork-approval':['Review labels and artwork','লেবেল ও আর্টওয়ার্ক দেখুন','लेबल और आर्टवर्क देखें','லேபிள், ஆர்ட்வொர்க் பார்க்க','Revisar etiquetas y diseños'],
 'fabric-supplier-comparison':['Compare fabric suppliers','কাপড়ের সরবরাহকারী তুলনা করুন','कपड़े के सप्लायर की तुलना करें','ஃபேப்ரிக் சப்ளையர்களை ஒப்பிட','Comparar proveedores de telas'],
 'packing-container':['Plan cartons and containers','কার্টন ও কনটেইনার পরিকল্পনা করুন','कार्टन और कंटेनर की योजना बनाएँ','கார்ட்டன், கன்டெய்னர் திட்டமிட','Planificar cajas y contenedores'],
 'shipment-documentation':['Prepare shipping documents','শিপিং নথি তৈরি করুন','शिपिंग दस्तावेज़ बनाएँ','ஷிப்பிங் டாக்குமென்ட் தயாரிக்க','Preparar documentos de envío'],
 'claims-disputes':['Follow up claims','দাবির ফলো-আপ করুন','क्लेम का फ़ॉलो-अप करें','கிளெய்ம் நிலையைப் பார்க்க','Dar seguimiento a reclamaciones'],
 'buyer-crm':['Manage buyer follow-ups','বায়ারের ফলো-আপ করুন','बायर का फ़ॉलो-अप करें','பையர் ஃபாலோ-அப் பார்க்க','Gestionar el seguimiento a clientes'],
 'factory-vendor':['Review factories and vendors','ফ্যাক্টরি ও ভেন্ডর দেখুন','फैक्ट्री और वेंडर देखें','ஃபேக்டரி, வெண்டர் விவரம் பார்க்க','Revisar fábricas y proveedores'],
 'chess-360':['Play chess','দাবা খেলুন','शतरंज खेलें','செஸ் விளையாட','Jugar al ajedrez']
});
/* Short user-facing actions only. Neither task names nor translations create business approval. */
const SUMMARIES=Object.freeze({
 'textile-apparel-calculator':['80 formulas for yarn, fabric, dyeing, cutting, sewing and quality. Inputs are not saved.','সুতা, কাপড়, রং, কাটিং, সেলাই ও মানের ৮০টি সূত্র। ইনপুট সংরক্ষণ হয় না।','यार्न, कपड़े, रंगाई, कटिंग, सिलाई और गुणवत्ता के 80 फ़ॉर्मूले। इनपुट सेव नहीं होते।','நூல், துணி, சாயமிடுதல், கட்டிங், தையல், தரம் என 80 ஃபார்முலாக்கள். உள்ளீடுகள் சேமிக்கப்படாது.','80 fórmulas de hilo, tela, tintura, corte, costura y calidad. Las entradas no se guardan.'],
 aql:['Check garment quality, selected cartons and inspection reports.','পোশাকের মান, কার্টন নির্বাচন ও পরিদর্শন রিপোর্ট দেখুন।','गारमेंट गुणवत्ता, कार्टन चयन और निरीक्षण रिपोर्ट देखें।','கார்மெண்ட் தரம், கார்ட்டன் தேர்வு, inspection report பார்க்கவும்.',"Revisa la calidad de las prendas, los cartones seleccionados y los informes de inspección."],
 ppm:['Review pre-production readiness, checkpoints and follow-ups.','প্রি-প্রোডাকশন প্রস্তুতি, চেকপয়েন্ট ও ফলো-আপ দেখুন।','प्री-प्रोडक्शन तैयारी, चेकपॉइंट और फॉलो-अप देखें।','Production readiness, checkpoints, follow-up வேலைகளைப் பார்க்கவும்.',"Revisa la preparación previa a producción, los puntos de control y los seguimientos."],
 tna:['Plan milestones, critical activities and order dates.','কাজের মাইলস্টোন, জরুরি কাজ ও অর্ডারের তারিখ পরিকল্পনা করুন।','माइलस्टोन, जरूरी काम और ऑर्डर की तारीखें प्लान करें।','Milestones, critical activities, ஆர்டர் தேதிகளைத் திட்டமிடவும்.',"Planifica hitos, actividades críticas y fechas de los pedidos."],
 'production-tracker':['Review daily line output, work in progress and revisions.','দৈনিক উৎপাদন, চলমান কাজ ও সংশোধন দেখুন।','दैनिक लाइन आउटपुट, चल रहा काम और सुधार देखें।','தினசரி output, WIP, திருத்தங்களைப் பார்க்கவும்.',"Consulta la producción diaria, el trabajo en curso y las correcciones registradas."],
 costing:['Prepare source-backed garment costing and draft FOB.','উৎসভিত্তিক গার্মেন্ট কস্টিং ও খসড়া FOB করুন।','स्रोत आधारित गारमेंट कॉस्टिंग और ड्राफ्ट FOB बनाएँ।','ஆதாரத்துடன் costing மற்றும் draft FOB தயாரிக்கவும்.',"Prepara costos de prendas basados en fuentes y un precio FOB preliminar."],
 'purchase-order':['Control PO lines, size quantities and version changes.','PO লাইন, সাইজ অনুযায়ী পরিমাণ ও পরিবর্তন দেখুন।','PO लाइन, साइज मात्रा और बदलाव नियंत्रित करें।','PO lines, size quantity, revision-களை நிர்வகிக்கவும்.',"Controla líneas del pedido de compra, cantidades por talla y cambios de versión."],
 'order-commission':['Track commission agreements, invoices and receipts.','কমিশন চুক্তি, ইনভয়েস ও প্রাপ্তি দেখুন।','कमीशन अनुबंध, इनवॉइस और रसीद देखें।','Commission agreement, invoice, receipt நிலையைப் பார்க்கவும்.',"Da seguimiento a los acuerdos de comisión, facturas y cobros."],
 'lc-payment':['Record LC terms, amendments, dates and payment evidence.','LC শর্ত, সংশোধন, তারিখ ও পেমেন্ট প্রমাণ রাখুন।','LC शर्तें, संशोधन, तारीख और भुगतान प्रमाण रखें।','LC terms, amendments, தேதிகள், payment evidence பதிவு செய்யவும்.',"Registra condiciones de crédito documentario, enmiendas, fechas y pruebas de pago."],
 'product-development':['Organise style ideas, colourways and proposal boards.','স্টাইল আইডিয়া, কালারওয়ে ও প্রস্তাব বোর্ড সাজান।','स्टाइल आइडिया, कलरवे और प्रस्ताव बोर्ड सँभालें।','Style ideas, colourways, proposal boards ஒழுங்குபடுத்தவும்.',"Organiza ideas de estilos, combinaciones de colores y propuestas de producto."],
 'tech-pack-spec':['Build size measurements, grading and controlled spec versions.','মাপ, গ্রেডিং ও স্পেকের সংস্করণ তৈরি করুন।','साइज माप, ग्रेडिंग और स्पेक संस्करण बनाएँ।','Size measurement, grading, spec revision தயாரிக்கவும்.',"Prepara medidas, gradaciones y versiones controladas de fichas técnicas."],
 'sampling-approval':['Follow sample rounds, submissions and decision records.','স্যাম্পল রাউন্ড, জমা দেওয়া ও সিদ্ধান্তের রেকর্ড দেখুন।','सैंपल राउंड, सबमिशन और निर्णय रिकॉर्ड देखें।','Sample rounds, submission, decision பதிவுகளைக் கண்காணிக்கவும்.',"Sigue las rondas de muestras, entregas y decisiones documentadas."],
 'fabric-trims':['Track BOM, material bookings, receipts and shortages.','BOM, ম্যাটেরিয়াল বুকিং, রিসিপ্ট ও ঘাটতি দেখুন।','BOM, मटेरियल बुकिंग, रसीद और कमी देखें।','BOM, booking, receipts, shortages கண்காணிக்கவும்.',"Controla listas de materiales, reservas, entradas y faltantes de telas y accesorios."],
 'label-artwork-approval':['Compare label and artwork revisions with review records.','লেবেল ও আর্টওয়ার্ক সংশোধন এবং রিভিউ দেখুন।','लेबल और आर्टवर्क के संशोधन तथा रिव्यू देखें।','Label, artwork revision மற்றும் review பதிவுகளை ஒப்பிடவும்.',"Compara versiones de etiquetas y diseños con sus revisiones."],
 'fabric-supplier-comparison':['Compare dated fabric offers using documented costs and terms.','তারিখসহ ফ্যাব্রিক অফার ও শর্ত তুলনা করুন।','दर्ज कीमतों और शर्तों पर फैब्रिक ऑफर तुलना करें।','Fabric offers-ஐ rate, terms அடிப்படையில் ஒப்பிடவும்.',"Compara ofertas de telas con costos, fechas y condiciones documentados."],
 'packing-container':['Plan carton loads or compare PO and packing-list quantities from Excel.','কার্টন লোড পরিকল্পনা করুন বা এক্সেল থেকে পিও ও প্যাকিং তালিকার পরিমাণ তুলনা করুন।','कार्टन लोड की योजना बनाएँ या एक्सेल से पीओ और पैकिंग सूची की मात्राएँ मिलाएँ।','கார்ட்டன் லோடைத் திட்டமிடவும் அல்லது Excel கோப்புகளில் PO, பேக்கிங் லிஸ்ட் அளவுகளை ஒப்பிடவும்.','Planifica la carga de cajas o compara las cantidades del pedido y la lista de empaque desde Excel.'],
 'factory-capacity':['Review weekly factory capacity, hold or book PO quantities, and spot shortages.','সাপ্তাহিক কারখানা সক্ষমতা, পিও পরিমাণ সংরক্ষণ বা বুকিং এবং ঘাটতি দেখুন।','साप्ताहिक फ़ैक्टरी क्षमता देखें, पीओ मात्रा रोकें या बुक करें और कमी पहचानें।','வாராந்திர உற்பத்தித் திறனைப் பார்க்கவும், PO அளவுகளை முன்பதிவு செய்யவும், பற்றாக்குறையைக் கண்டறியவும்.','Revisa la capacidad semanal, reserva cantidades del pedido y detecta faltantes.'],
 'freight-booking':['Compare sourced freight quotes and record booking evidence on this device.','উৎসসহ মালবাহী দর তুলনা করুন ও এই ডিভাইসে বুকিং প্রমাণ রাখুন।','स्रोत आधारित माल ढुलाई दरें तुलना करें और बुकिंग प्रमाण इस डिवाइस में रखें।','ஆதாரத்துடன் சரக்குக் கட்டணங்களை ஒப்பிட்டு, புக்கிங் ஆதாரத்தை இந்த சாதனத்தில் பதிவு செய்யவும்.','Compara cotizaciones documentadas y registra la evidencia de reserva en este dispositivo.'],
 'shipment-documentation':['Prepare draft shipping files, quantities and documents.','খসড়া শিপিং ফাইল, পরিমাণ ও নথি প্রস্তুত করুন।','ड्राफ्ट शिपिंग फाइल, मात्रा और दस्तावेज बनाएँ।','Draft shipping files, quantities, documents தயாரிக்கவும்.',"Prepara borradores de expedientes, cantidades y documentos de envío."],
 'claims-disputes':['Follow claim cases, source evidence and settlement records.','ক্লেইম মামলা, প্রমাণ ও নিষ্পত্তির রেকর্ড দেখুন।','क्लेम मामले, प्रमाण और निपटान रिकॉर्ड देखें।','Claim cases, evidence, settlement பதிவுகளைக் கண்காணிக்கவும்.',"Sigue reclamaciones, pruebas de origen y acuerdos de resolución."],
 'buyer-crm':['Manage buyer enquiries, opportunities and follow-ups locally.','বায়ার এনকোয়ারি, সুযোগ ও ফলো-আপ স্থানীয়ভাবে রাখুন।','बायर पूछताछ, अवसर और फॉलो-अप स्थानीय रूप से रखें।','Buyer enquiry, opportunity, follow-up-களை நிர்வகிக்கவும்.',"Gestiona consultas de compradores, oportunidades y seguimientos en este navegador."],
 'chess-360':['Play chess offline with a built-in engine. Powered by EGENVA.','অফলাইনে চেস খেলুন। Powered by EGENVA.','ऑफलाइन शतरंज खेलें। Powered by EGENVA.','Offline Chess விளையாடுங்கள். Powered by EGENVA.',"Juega ajedrez sin conexión con motor integrado. Desarrollado por EGENVA."],
 'factory-vendor':['Review factory sites, declared capacities and documents.','ফ্যাক্টরি সাইট, ঘোষিত সক্ষমতা ও নথি দেখুন।','फैक्ट्री साइट, घोषित क्षमता और दस्तावेज देखें।','Factory sites, declared capacity, documents பார்க்கவும்.',"Consulta fábricas, capacidades declaradas y documentos de proveedores."]
});
/**
 * Owns App Centre discovery and temporary filters. Mount once per page after
 * auth and the shared shell. Reads the catalogue and current preferences;
 * changes only local DOM and in-memory search state, never app records.
 */
class VesaAppCentreExplorer {
 constructor(options){
  if(!options?.catalogue || !options.filters || !options.search ||
     !options.clear || !options.status || !options.count || !options.categoryLabel){
   throw new TypeError('App Centre controls are required.');
  }
  Object.assign(this,options);
  const seen=new Set();
  this.apps=(global.VesaAppCatalogue?.enabled?.()||[]).filter(app=>{
   if(!(ICONS.has(app.id)||ICON_ALIASES.has(app.id))||app.id==='order-commission'||app.route!=='/apps/'+app.id+'/'||seen.has(app.id))return false;
   seen.add(app.id);return true;
  });
  this.active='all';this.term='';this.renderedLocale=null;
  this.onInput=()=>{
   // Typing a new search always checks all tools, including ones outside the last category.
   this.term=this.search.value.trim();
   this.active='all';
   this.render();
  };
  this.onFilter=event=>{
   const button=event.target.closest?.('[data-app-group],[data-app-reset]');
   if(!button)return;
   if(button.hasAttribute('data-app-reset')){this.reset();return;}
   const group=button.dataset.appGroup;
   if(group==='all'||GROUPS.some(item=>item.id===group)){
    this.active=group;this.render();
   }
  };
  this.onLocale=()=>this.render();
  this.onClear=()=>this.reset();
 }
 static escape(value){
  return String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
 }
 /** Render an approved local decorative asset, never a second interactive target.
  * The linked task name stays the accessible label. A newly registered app
  * without matching artwork keeps its name and reserved cue slot.
  */
 static iconFor(id){
  const asset=ICON_ALIASES.get(id)||id;
  if(!ICONS.has(asset))return '<span class="app-tile-icon" aria-hidden="true"></span>';
  return '<img class="app-tile-icon" src="/assets/app-icons-3d/'+asset+'.webp" alt="" aria-hidden="true" width="144" height="144" decoding="async">';
 }
 static groupOf(id){
  return GROUPS.find(item=>item.members.includes(id))?.id||'other';
 }
 locale(){
  const code=global.VesaPrefs?.read?.()?.language||'en';
  return Object.hasOwn(COPY,code)?code:'en';
 }
 summary(app,code){
  const values=SUMMARIES[app.id];
  return values?.[ORDER.indexOf(code)]||values?.[0]||app.description||'';
 }
 task(app,code){
  const labels=TASKS[app.id];
  return labels?.[ORDER.indexOf(code)]||labels?.[0]||app.name;
 }
 /** Translate only registered static names opted into shared display copy. */
 displayName(app){
  return app.translateName?(global.VesaPrefs?.ui?.(app.shortName)||app.shortName):app.shortName;
 }
 reset(){
  this.active='all';this.term='';this.search.value='';
  this.render();this.search.focus();
 }
 mount(){
  const saved=global.history?.state?.directory;
  if(saved&&typeof saved.term==='string'){
   this.term=this.search.value=saved.term;
   this.active=GROUPS.some(item=>item.id===saved.group)?saved.group:'all';
   if(Number.isFinite(saved.y))global.requestAnimationFrame(()=>global.scrollTo(0,saved.y));
  }
  this.catalogue.addEventListener('click',event=>{
   if(!event.target.closest?.('a.app-tile-open'))return;
   try{
    global.history.replaceState({...global.history.state,
     directory:{term:this.term,group:this.active,y:global.scrollY}},'');
   }catch{/* Browser navigation still works if history state is unavailable. */}
  });
  this.search.addEventListener('input',this.onInput);
  this.clear.addEventListener('click',this.onClear);
  this.filters.addEventListener('click',this.onFilter);
  this.catalogue.addEventListener('click',this.onFilter);
  global.addEventListener('vesa-preferences-change',this.onLocale);
  this.render();
  return this;
 }
 /**
  * Update category labels on language change and keep button identity stable
  * when filtering so keyboard and assistive-technology focus do not vanish.
  */
 renderFilters(code,copy){
  if(this.renderedLocale!==code){
   const escape=VesaAppCentreExplorer.escape;
   this.filters.innerHTML=[{id:'all'},...GROUPS].map(({id},index)=>{
    const caption=FILTER_LABELS[code]?.[index]||(id==='all'?copy.all:copy.groups[id]);
    return '<button type="button" class="app-filter" data-app-group="'+escape(id)+
     '" aria-pressed="false">'+escape(caption)+'</button>';
   }).join('');
   this.renderedLocale=code;
  }
  this.filters.querySelectorAll('[data-app-group]').forEach(button=>{
   const active=button.dataset.appGroup===this.active;
   button.classList.toggle('is-current',active);
   button.setAttribute('aria-pressed',String(active));
  });
  this.categoryLabel.textContent=this.active==='all'?copy.categories:copy.categories+': '+copy.groups[this.active];
  this.filters.setAttribute('aria-label',copy.categories);
 }
 /**
  * Refresh view only. Search all named fields within the transient category;
  * then render exactly one native destination link per matched registered app.
  */
 render(){
  const code=this.locale(),copy=COPY[code],escape=VesaAppCentreExplorer.escape;
  document.querySelectorAll('[data-centre-copy]').forEach(node=>{
   const key=node.dataset.centreCopy;
   if(typeof copy[key]==='string')node.textContent=copy[key];
  });
  this.search.placeholder=copy.placeholder;
  this.count.textContent=String(this.apps.length);
  const phrase=this.term.normalize('NFC').toLowerCase().replace(/\s+/g,' ');
  const [routeId,fragment]=(TASK_ALIASES.get(phrase)||'').split('#');
  const terms=phrase.split(' ').filter(Boolean);
  const matched=this.apps.filter(app=>{
   const group=VesaAppCentreExplorer.groupOf(app.id);
   if(this.active!=='all'&&this.active!==group)return false;
   if(routeId)return app.id===routeId;
   const text=[app.name,app.shortName,this.displayName(app),app.id,app.description,this.task(app,code),this.task(app,'en'),
    this.summary(app,code),COPY.en.groups[group],copy.groups[group]].join(' ').normalize('NFC').toLowerCase();
   return terms.every(term=>text.includes(term));
  });
  this.renderFilters(code,copy);
  const priority=['tna','ppm','aql','purchase-order','costing','production-tracker','packing-container','shipment-documentation'];
  const order=id=>priority.includes(id)?priority.indexOf(id):priority.length;
  const tiles=matched.slice().sort((a,b)=>order(a.id)-order(b.id)).map(app=>{
   const id=escape(app.id);
   const route=app.route;
   const task=fragment==='po-packing-check'&&app.id===routeId?PACKING_CHECK_TASK[code]:this.task(app,code);
   return '<article class="app-tile" data-app-id="'+id+'" data-tint="'+escape(VesaAppCentreExplorer.groupOf(app.id))+'">'+
    '<a class="app-tile-open" href="'+escape(route)+'" aria-labelledby="app-name-'+id+' app-task-'+id+'">'+
    '<span class="app-tile-art">'+VesaAppCentreExplorer.iconFor(app.id)+'</span>'+
    '<h3 class="app-tile-name" id="app-name-'+id+'">'+escape(this.displayName(app))+'</h3>'+
    '<p id="app-task-'+id+'">'+escape(task)+'</p></a></article>';
  }).join('');
  const sections=tiles?'<div class="app-grid">'+tiles+'</div>':'';
  this.catalogue.innerHTML=sections||(
   '<div class="app-empty"><h2>'+escape(copy.emptyTitle)+'</h2><p>'+escape(copy.emptyText)+
   '</p><button type="button" data-app-reset>'+escape(copy.reset)+'</button></div>');
  this.clear.hidden=!this.term&&this.active==='all';
  this.status.textContent=copy.showing.replace('{shown}',String(matched.length)).replace('{total}',String(this.apps.length));
 }
}
global.VesaAppCentreExplorer=VesaAppCentreExplorer;
})(window);
