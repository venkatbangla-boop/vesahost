/**
 * Authored Capacity Booking strings in platform language order. Machine states,
 * factory names, PO identifiers, dates and source references are not translated.
 * Switch through shared Settings; the browser document renders immediately.
 */
(function expose(root) {
  'use strict';
  const languages = ['en', 'bn', 'hi', 'ta', 'es'];
  const strings = {
    title: ['Factory Capacity Booking 360','কারখানার উৎপাদন সক্ষমতা বুকিং ৩৬০','फ़ैक्टरी क्षमता बुकिंग 360','தொழிற்சாலை உற்பத்தித் திறன் முன்பதிவு 360','Reserva de capacidad de fábrica 360'],
    lead: ['Review weekly capacity before confirming a PO.','PO চূড়ান্ত করার আগে সাপ্তাহিক সক্ষমতা দেখুন।','PO पक्का करने से पहले साप्ताहिक क्षमता देखें।','PO-வை உறுதி செய்யும் முன் வாராந்திர உற்பத்தித் திறனைச் சரிபார்க்கவும்.','Revise la capacidad semanal antes de confirmar un pedido.'],
    local: ['Saved on this browser only. This does not send a booking to a factory. Use demo data on this site.','শুধু এই ব্রাউজারে সংরক্ষিত। কারখানায় বুকিং পাঠানো হয় না। এখানে নমুনা তথ্য ব্যবহার করুন।','केवल इस ब्राउज़र में सहेजा जाता है। फ़ैक्टरी को बुकिंग नहीं भेजी जाती। यहाँ नमूना डेटा का उपयोग करें।','இந்த உலாவியில் மட்டுமே சேமிக்கப்படும். தொழிற்சாலைக்கு முன்பதிவு அனுப்பப்படாது. இங்கு மாதிரித் தரவைப் பயன்படுத்தவும்.','Solo se guarda en este navegador. No envía reservas a la fábrica. Use datos de demostración.'],
    addWeek: ['Add factory week','কারখানার সপ্তাহ যোগ করুন','फ़ैक्टरी का सप्ताह जोड़ें','தொழிற்சாலை வாரத்தைச் சேர்க்கவும்','Añadir semana de fábrica'],
    editWeek: ['Edit capacity evidence','সক্ষমতার প্রমাণ সংশোধন','क्षमता का प्रमाण बदलें','உற்பத்தித் திறன் ஆதாரத்தைத் திருத்தவும்','Editar evidencia de capacidad'],
    weeks: ['Saved factory weeks','সংরক্ষিত কারখানার সপ্তাহ','सहेजे गए फ़ैक्टरी सप्ताह','சேமித்த தொழிற்சாலை வாரங்கள்','Semanas de fábrica guardadas'],
    noWeeks: ['Start by adding a factory and a week. If you have no evidence yet, leave the capacity unconfirmed.','কারখানা ও সপ্তাহ যোগ করুন। প্রমাণ না থাকলে সক্ষমতা অনিশ্চিত রাখুন।','फ़ैक्टरी और सप्ताह जोड़ें। प्रमाण न होने पर क्षमता अपुष्ट रखें।','தொழிற்சாலையையும் வாரத்தையும் சேர்க்கவும். ஆதாரம் இல்லாவிட்டால் திறனை உறுதி செய்ய வேண்டாம்.','Añada una fábrica y una semana. Si no hay evidencia, deje la capacidad sin confirmar.'],
    factory: ['Factory','কারখানা','फ़ैक्टरी','தொழிற்சாலை','Fábrica'],
    week: ['Week starting Monday','সোমবার থেকে শুরু সপ্তাহ','सोमवार से शुरू होने वाला सप्ताह','திங்களன்று தொடங்கும் வாரம்','Semana que empieza el lunes'],
    capacity: ['Weekly capacity (pieces)','সাপ্তাহিক সক্ষমতা (পিস)','साप्ताहिक क्षमता (पीस)','வாராந்திர உற்பத்தித் திறன் (துண்டுகள்)','Capacidad semanal (piezas)'],
    evidenceDate: ['Evidence date','প্রমাণের তারিখ','प्रमाण की तारीख़','ஆதாரத் தேதி','Fecha de la evidencia'],
    source: ['Source reference','উৎসের রেফারেন্স','स्रोत संदर्भ','ஆதாரக் குறிப்பு','Referencia de la fuente'],
    reviewed: ['I reviewed this dated capacity evidence','আমি তারিখসহ সক্ষমতার প্রমাণ যাচাই করেছি','मैंने तारीख़ सहित क्षमता का प्रमाण देखा है','தேதியிட்ட உற்பத்தித் திறன் ஆதாரத்தைச் சரிபார்த்தேன்','He revisado esta evidencia de capacidad fechada'],
    saveWeek: ['Save capacity','সক্ষমতা সংরক্ষণ','क्षमता सहेजें','உற்பத்தித் திறனைச் சேமிக்கவும்','Guardar capacidad'],
    close: ['Close','বন্ধ করুন','बंद करें','மூடவும்','Cerrar'],
    known: ['Reviewed capacity','পর্যালোচিত সক্ষমতা','प्रमाणित क्षमता','ஆதாரம் சரிபார்க்கப்பட்டது','Capacidad revisada'],
    unknown: ['Unconfirmed','অনিশ্চিত','अपुष्ट','உறுதி செய்யப்படவில்லை','Sin confirmar'],
    booked: ['Booked','বুক করা','बुक की गई','முன்பதிவு செய்யப்பட்டது','Reservada'],
    held: ['Held','অস্থায়ী বরাদ্দ','अस्थायी रोक','தற்காலிக ஒதுக்கீடு','Provisional'],
    available: ['Available','উপলব্ধ','उपलब्ध','மீதமுள்ளது','Disponible'],
    shortage: ['Shortage','ঘাটতি','कमी','பற்றாக்குறை','Faltante'],
    noEvidence: ['Confirmations are blocked until dated capacity evidence is reviewed. You can still record a hold.','তারিখসহ প্রমাণ যাচাই না হওয়া পর্যন্ত বুকিং চূড়ান্ত করা যাবে না। অস্থায়ী বরাদ্দ রাখতে পারেন।','तारीख़ वाला प्रमाण जाँचे बिना बुकिंग पक्की नहीं होगी। अस्थायी रोक दर्ज कर सकते हैं।','தேதியிட்ட ஆதாரம் சரிபார்க்கப்படும் வரை முன்பதிவை உறுதி செய்ய முடியாது. தற்காலிக ஒதுக்கீடு செய்யலாம்.','No se puede confirmar hasta revisar evidencia fechada. Aún puede registrar una reserva provisional.'],
    above: ['Booked and held quantities exceed reviewed capacity by {n} pieces.','বুকিং ও অস্থায়ী বরাদ্দ পর্যালোচিত সক্ষমতার চেয়ে {n} পিস বেশি।','बुकिंग और अस्थायी रोक, प्रमाणित क्षमता से {n} पीस अधिक हैं।','முன்பதிவும் தற்காலிக ஒதுக்கீடும் சரிபார்த்த திறனைவிட {n} துண்டுகள் அதிகம்.','Las cantidades reservadas y provisionales superan la capacidad revisada por {n} piezas.'],
    guidance: ['Holds reserve planning space but are not confirmed bookings. Cancel a hold to release its quantity.','অস্থায়ী বরাদ্দ চূড়ান্ত বুকিং নয়। পরিমাণ ছাড়তে বরাদ্দ বাতিল করুন।','अस्थायी रोक से जगह सुरक्षित होती है, बुकिंग पक्की नहीं होती। मात्रा छोड़ने के लिए रोक रद्द करें।','தற்காலிக ஒதுக்கீடு இடத்தைப் பிடிக்கும்; அது உறுதியான முன்பதிவு அல்ல. அளவை விடுவிக்க ஒதுக்கீட்டை ரத்து செய்யவும்.','Las reservas provisionales ocupan capacidad, pero no están confirmadas. Cancélelas para liberar la cantidad.'],
    addBooking: ['Add PO booking','PO বুকিং যোগ করুন','PO बुकिंग जोड़ें','PO முன்பதிவைச் சேர்க்கவும்','Añadir reserva de pedido'],
    editBooking: ['Edit booking','বুকিং সংশোধন','बुकिंग बदलें','முன்பதிவைத் திருத்தவும்','Editar reserva'],
    cancelBooking: ['Cancel booking','বুকিং বাতিল','बुकिंग रद्द करें','முன்பதிவை ரத்து செய்யவும்','Cancelar reserva'],
    confirmCancel: ['Cancel this PO reservation and release its quantity? It will stay visible as cancelled.','এই PO বরাদ্দ বাতিল করে পরিমাণ ছেড়ে দেবেন? বাতিল রেকর্ড দেখা যাবে।','यह PO आरक्षण रद्द करके मात्रा छोड़ें? रद्द प्रविष्टि दिखती रहेगी।','இந்த PO ஒதுக்கீட்டை ரத்து செய்து அளவை விடுவிக்கவா? ரத்து செய்த பதிவு தொடர்ந்து தெரியும்.','¿Cancelar esta reserva y liberar su cantidad? Seguirá visible como cancelada.'],
    bookings: ['PO bookings','PO বুকিং','PO बुकिंग','PO முன்பதிவுகள்','Reservas de pedidos'],
    noBookings: ['No PO bookings for this factory week yet.','এই কারখানার সপ্তাহে এখনো কোনো PO বুকিং নেই।','इस फ़ैक्टरी सप्ताह में कोई PO बुकिंग नहीं है।','இந்தத் தொழிற்சாலை வாரத்திற்கு இன்னும் PO முன்பதிவுகள் இல்லை.','Aún no hay reservas de pedidos para esta semana.'],
    po: ['Purchase order','ক্রয়াদেশ','खरीद आदेश','கொள்முதல் ஆணை','Pedido de compra'],
    quantity: ['Quantity (pieces)','পরিমাণ (পিস)','मात्रा (पीस)','அளவு (துண்டுகள்)','Cantidad (piezas)'],
    status: ['Status','অবস্থা','स्थिति','நிலை','Estado'],
    holdChoice: ['Hold','অস্থায়ী বরাদ্দ','अस्थायी रोक','தற்காலிகமாக ஒதுக்கவும்','Dejar provisional'],
    bookChoice: ['Confirm booking','বুকিং চূড়ান্ত','बुकिंग पक्की करें','முன்பதிவை உறுதி செய்யவும்','Confirmar reserva'],
    cancelled: ['Cancelled','বাতিল','रद्द','ரத்து செய்யப்பட்டது','Cancelada'],
    updated: ['Updated','হালনাগাদের তারিখ','अपडेट','புதுப்பித்த தேதி','Actualización'],
    saveBooking: ['Save booking','বুকিং সংরক্ষণ','बुकिंग सहेजें','முன்பதிவைச் சேமிக்கவும்','Guardar reserva'],
    factoryError: ['Enter the factory name.','কারখানার নাম লিখুন।','फ़ैक्टरी का नाम लिखें।','தொழிற்சாலையின் பெயரை உள்ளிடவும்.','Introduzca el nombre de la fábrica.'],
    weekError: ['Choose a Monday as the start of the week.','সপ্তাহ শুরুর জন্য সোমবার বেছে নিন।','सप्ताह के आरंभ के लिए सोमवार चुनें।','வாரம் தொடங்கும் நாளாகத் திங்கள்கிழமையைத் தேர்ந்தெடுக்கவும்.','Elija un lunes como inicio de semana.'],
    weekExists: ['That factory week already exists. Select it and edit its evidence.','এই কারখানার সপ্তাহ আগে থেকেই আছে। সেটি বেছে প্রমাণ সংশোধন করুন।','यह फ़ैक्टरी सप्ताह पहले से मौजूद है। उसे चुनकर प्रमाण बदलें।','இந்தத் தொழிற்சாலை வாரம் ஏற்கெனவே உள்ளது. அதைத் தேர்ந்தெடுத்து ஆதாரத்தைத் திருத்தவும்.','Esa semana ya existe. Selecciónela para editar la evidencia.'],
    evidenceError: ['For reviewed capacity, add a piece count, a source reference and a valid evidence date no later than today.','পর্যালোচিত সক্ষমতার জন্য পিসের পরিমাণ, উৎস ও আজকের মধ্যে বৈধ তারিখ দিন।','प्रमाणित क्षमता के लिए पीस की संख्या, स्रोत और आज तक की वैध तारीख़ दें।','சரிபார்த்த திறனுக்கு துண்டுகளின் எண்ணிக்கை, ஆதாரக் குறிப்பு, இன்றைக்குள் செல்லுபடியாகும் தேதியை உள்ளிடவும்.','Para marcar la capacidad como revisada, indique cantidad, fuente y una fecha válida no posterior a hoy.'],
    poError: ['Enter the purchase order number.','ক্রয়াদেশ নম্বর লিখুন।','खरीद आदेश संख्या लिखें।','கொள்முதல் ஆணை எண்ணை உள்ளிடவும்.','Introduzca el número del pedido.'],
    poExists: ['This PO already has a row in this week. Edit that row instead.','এই সপ্তাহে PO-টি আছে। সেই সারি সংশোধন করুন।','इस सप्ताह में इस PO की पंक्ति है। उसी को बदलें।','இந்த வாரத்தில் இந்த PO ஏற்கெனவே உள்ளது. அந்தப் பதிவைத் திருத்தவும்.','Este pedido ya existe en la semana. Edite su fila.'],
    quantityError: ['Enter a whole number of pieces within the allowed range.','অনুমোদিত সীমার মধ্যে পূর্ণসংখ্যায় পিস লিখুন।','मान्य सीमा में पीस की पूर्ण संख्या लिखें।','அனுமதிக்கப்பட்ட வரம்புக்குள் முழு எண்ணிக்கையை உள்ளிடவும்.','Introduzca un número entero de piezas dentro del rango permitido.'],
    bookingError: ['This booking could not be changed. Reopen the factory week and try again.','বুকিং বদলানো যায়নি। সপ্তাহ আবার খুলে চেষ্টা করুন।','बुकिंग नहीं बदली जा सकी। फ़ैक्टरी सप्ताह दोबारा खोलकर प्रयास करें।','இந்த முன்பதிவை மாற்ற முடியவில்லை. வாரத்தை மீண்டும் திறந்து முயற்சிக்கவும்.','No se pudo cambiar la reserva. Vuelva a abrir la semana e inténtelo.'],
    missingWeek: ['Select or add a factory week first.','আগে কারখানার সপ্তাহ যোগ বা নির্বাচন করুন।','पहले फ़ैक्टरी सप्ताह जोड़ें या चुनें।','முதலில் தொழிற்சாலை வாரத்தைச் சேர்க்கவும் அல்லது தேர்ந்தெடுக்கவும்.','Primero seleccione o añada una semana de fábrica.'],
    unknownError: ['Cannot confirm: capacity evidence is not reviewed. Save as a hold or add evidence first.','সক্ষমতার প্রমাণ যাচাই হয়নি। অস্থায়ী বরাদ্দ রাখুন বা আগে প্রমাণ যোগ করুন।','क्षमता का प्रमाण नहीं देखा गया है। अस्थायी रोक रखें या पहले प्रमाण जोड़ें।','உற்பத்தித் திறன் ஆதாரம் சரிபார்க்கப்படவில்லை. தற்காலிகமாக ஒதுக்கவும் அல்லது முதலில் ஆதாரம் சேர்க்கவும்.','No se puede confirmar sin evidencia revisada. Guarde como provisional o añada evidencia.'],
    shortError: ['Cannot confirm: {n} pieces short. Reduce the quantity or save it as a hold.','{n} পিস ঘাটতি থাকায় চূড়ান্ত করা যাবে না। পরিমাণ কমান বা অস্থায়ী বরাদ্দ রাখুন।','{n} पीस कम हैं। मात्रा घटाएँ या अस्थायी रोक रखें।','{n} துண்டுகள் பற்றாக்குறை. எண்ணிக்கையைக் குறைக்கவும் அல்லது தற்காலிகமாக ஒதுக்கவும்.','No se puede confirmar: faltan {n} piezas. Reduzca la cantidad o déjela provisional.'],
    saveError: ['Could not access browser storage. Retry before relying on this record.','ব্রাউজার স্টোরেজ পাওয়া যায়নি। আবার চেষ্টা করুন।','ब्राउज़र संग्रह नहीं खुल सका। इस रिकॉर्ड पर भरोसा करने से पहले फिर प्रयास करें।','உலாவிச் சேமிப்பை அணுக முடியவில்லை. மீண்டும் முயற்சிக்கவும்.','No se pudo acceder al almacenamiento. Reintente antes de usar este registro.'],
    reload: ['Reload saved weeks','সংরক্ষিত সপ্তাহ আবার খুলুন','सहेजे गए सप्ताह फिर खोलें','சேமித்த வாரங்களை மீண்டும் திறக்கவும்','Recargar semanas guardadas'],
    saved: ['Changes saved on this device.','এই ডিভাইসে পরিবর্তন সংরক্ষিত।','बदलाव इस डिवाइस पर सहेजे गए।','மாற்றங்கள் இந்தச் சாதனத்தில் சேமிக்கப்பட்டன.','Cambios guardados en este dispositivo.'],
    download: ['Download saved copy','সংরক্ষিত কপি ডাউনলোড','सहेजी हुई प्रति डाउनलोड करें','சேமித்த நகலைப் பதிவிறக்கவும்','Descargar copia guardada'],
    upload: ['Open saved copy','সংরক্ষিত কপি খুলুন','सहेजी हुई प्रति खोलें','சேமித்த நகலைத் திறக்கவும்','Abrir copia guardada'],
    imported: ['Saved copy opened. Its factory weeks have been added.','সংরক্ষিত কপি খোলা হয়েছে ও সপ্তাহগুলো যোগ হয়েছে।','सहेजी हुई प्रति खुली। उसके फ़ैक्टरी सप्ताह जोड़ दिए गए।','சேமித்த நகல் திறக்கப்பட்டது. அதிலுள்ள தொழிற்சாலை வாரங்கள் சேர்க்கப்பட்டன.','Se abrió la copia y se añadieron sus semanas.'],
    badCopy: ['This is not a valid Capacity Booking saved copy. Nothing was changed.','এটি বৈধ সক্ষমতা বুকিং কপি নয়। কোনো পরিবর্তন হয়নি।','यह मान्य क्षमता बुकिंग प्रति नहीं है। कुछ नहीं बदला।','இது சரியான உற்பத்தித் திறன் முன்பதிவு நகல் அல்ல. எதுவும் மாற்றப்படவில்லை.','La copia de reservas de capacidad no es válida. No se cambió nada.'],
    copyConflict: ['A factory week in this copy already exists here. Nothing was overwritten.','কপির একটি সপ্তাহ এখানে আছে। কোনো তথ্য প্রতিস্থাপন হয়নি।','प्रति का एक फ़ैक्टरी सप्ताह यहाँ पहले से है। कुछ नहीं बदला।','நகலிலுள்ள ஒரு தொழிற்சாலை வாரம் ஏற்கெனவே உள்ளது. எதுவும் மேலெழுதப்படவில்லை.','Una semana de la copia ya existe aquí. No se reemplazó nada.'],
    report: ['Weekly capacity report','সাপ্তাহিক সক্ষমতা প্রতিবেদন','साप्ताहिक क्षमता रिपोर्ट','வாராந்திர உற்பத்தித் திறன் அறிக்கை','Informe semanal de capacidad'],
    reportNote: ['Internal planning draft. Not a factory acceptance or approval.','অভ্যন্তরীণ পরিকল্পনার খসড়া। কারখানার গ্রহণ বা অনুমোদন নয়।','आंतरिक योजना का मसौदा। फ़ैक्टरी की स्वीकृति नहीं।','உள்துறைத் திட்டமிடல் வரைவு. தொழிற்சாலையின் ஏற்பு அல்லது ஒப்புதல் அல்ல.','Borrador interno de planificación. No constituye aceptación ni aprobación de la fábrica.'],
    print: ['Print / Save PDF','প্রিন্ট / PDF সংরক্ষণ','प्रिंट / PDF सहेजें','அச்சிடவும் / PDF சேமிக்கவும்','Imprimir / Guardar PDF'],
    export: ['Export weekly spreadsheet','সাপ্তাহিক স্প্রেডশিট রপ্তানি','साप्ताहिक स्प्रेडशीट निर्यात करें','வாராந்திர விரிதாளை ஏற்றுமதி செய்யவும்','Exportar hoja de cálculo semanal'],
    help: ['Using Capacity Booking','সক্ষমতা বুকিং ব্যবহার','क्षमता बुकिंग का उपयोग','உற்பத்தித் திறன் முன்பதிவைப் பயன்படுத்துவது','Uso de la reserva de capacidad'],
    home: ['Go to capacity overview','সক্ষমতার সারাংশে যান','क्षमता सारांश पर जाएँ','உற்பத்தித் திறன் சுருக்கத்திற்குச் செல்லவும்','Ir al resumen de capacidad'],
    confirmedNote: ['Based on dated evidence marked reviewed in this browser.','এই ব্রাউজারে যাচাই করা তারিখসহ প্রমাণের ভিত্তিতে।','इस ब्राउज़र में देखे गए तारीख़ वाले प्रमाण पर आधारित।','இந்த உலாவியில் சரிபார்க்கப்பட்டதாகக் குறித்த தேதியிட்ட ஆதாரத்தின் அடிப்படையில்.','Basada en evidencia fechada marcada como revisada en este navegador.']
  };
  class CapacityCopy {
    static languages = languages;
    static strings = strings;
    static current() { return languages.includes(root.VesaPrefs?.read?.().language) ? root.VesaPrefs.read().language : 'en'; }
    static t(key, amount, language = this.current()) {
      const content = strings[key]?.[languages.indexOf(language)] || strings[key]?.[0] || strings.saveError[0];
      return amount === undefined ? content : content.replace('{n}',new Intl.NumberFormat(language).format(amount));
    }
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = CapacityCopy;
  else root.VesaCapacityCopy = CapacityCopy;
})(globalThis);
