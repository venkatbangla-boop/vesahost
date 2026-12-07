import {findApps,groups} from './catalog.mjs';
const copy={
 en:['App Centre','Settings','Practice preview','Find a tool for your next step.','Search apps','Clear search','No apps match this search.','Not available in preview','Language','Appearance','Done','All','Orders','Product','Quality','Shipment','Business','Other'],
 ta:['செயலி மையம்','அமைப்புகள்','பயிற்சி முன்னோட்டம்','அடுத்த வேலைக்கான செயலியைத் தேர்வு செய்யுங்கள்.','செயலிகளைத் தேடுங்கள்','தேடலை அழி','பொருந்தும் செயலிகள் இல்லை.','முன்னோட்டத்தில் இல்லை','மொழி','தோற்றம்','முடிந்தது','அனைத்தும்','ஆர்டர்கள்','தயாரிப்பு','தரம்','ஷிப்மெண்ட்','வணிகம்','மற்றவை'],
 bn:['অ্যাপ কেন্দ্র','সেটিংস','অনুশীলন সংস্করণ','পরবর্তী কাজের অ্যাপটি খুঁজুন।','অ্যাপ খুঁজুন','খোঁজ মুছুন','কোনো অ্যাপ মেলেনি।','এই সংস্করণে নেই','ভাষা','চেহারা','সম্পন্ন','সব','অর্ডার','পণ্য','মান','শিপমেন্ট','ব্যবসা','অন্যান্য'],
 hi:['ऐप केंद्र','सेटिंग्स','अभ्यास संस्करण','अगले काम के लिए ऐप चुनें।','ऐप खोजें','खोज साफ़ करें','कोई ऐप नहीं मिला।','इस संस्करण में उपलब्ध नहीं','भाषा','रूप','हो गया','सभी','ऑर्डर','उत्पाद','गुणवत्ता','शिपमेंट','व्यवसाय','अन्य'],
 es:['Centro de aplicaciones','Configuración','Vista de práctica','Busca una herramienta para tu próxima tarea.','Buscar apps','Limpiar búsqueda','Ninguna app coincide.','No disponible en la vista previa','Idioma','Apariencia','Listo','Todas','Pedidos','Producto','Calidad','Envíos','Negocio','Otras'],
};
const el=id=>document.getElementById(id);
const preferenceKey='vesa.rewrite.launcher.preferences.v1';
const returnKey='vesa.rewrite.launcher.visit.v1';
const read=(storage,key)=>{try{return JSON.parse(window[storage].getItem(key)??'null');}catch{return null;}};
const write=(storage,key,data)=>{try{window[storage].setItem(key,JSON.stringify(data));}catch{}};
const previous=read('localStorage','vesa.app.preferences.v1')??{};
const selected=read('localStorage',preferenceKey)??{};
let language=Object.hasOwn(copy,selected.language)?selected.language:(Object.hasOwn(copy,previous.language)?previous.language:'en');
let theme=selected.theme==='dark'||(!selected.theme&&/^dark(?:-|$)/.test(previous.theme??''))?'dark':'light';
const visit=read('sessionStorage',returnKey)??{};
let category=groups.includes(visit.category)?visit.category:'all';
el('query').value=typeof visit.query==='string'?visit.query.slice(0,120):'';
function keepVisit(){write('sessionStorage',returnKey,{query:el('query').value,category,scroll:window.scrollY});}
function refresh(){
 document.documentElement.lang=language;document.documentElement.dataset.theme=theme;
 const p=copy[language];
 ['title','settings','badge','intro','search-label','clear','empty'].forEach((id,i)=>el(id).textContent=p[i]);
 el('settings-title').textContent=p[1];el('language-label').textContent=p[8];el('theme-label').textContent=p[9];el('done').textContent=p[10];
 el('lang').value=language;el('theme').value=theme;
 el('categories').replaceChildren(...groups.map((group,i)=>{
  const button=document.createElement('button');button.type='button';button.textContent=p[11+i];button.setAttribute('aria-pressed',String(category===group));
  button.addEventListener('click',()=>{category=group;refresh();el('categories').children[i].focus();keepVisit();});
  return button;
 }));
 const rows=findApps(el('query').value,category);
 el('count').textContent=rows.length+' / 21';
 el('clear').hidden=!el('query').value;
 el('empty').hidden=rows.length>0;
 el('grid').replaceChildren(...rows.map(app=>{
  const li=document.createElement('li'), icon=document.createElement('span'), title=document.createElement('span');
  li.className='tile';li.dataset.group=app.group;title.textContent=language==='ta'?app.ta:app.title;
  icon.className='icon';icon.textContent=app.icon;icon.setAttribute('aria-hidden','true');
  if(app.href){
   const packingIntent=app.id==='pack'&&app.aliases.includes(el('query').value.normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' '));
   const link=document.createElement('a');link.href=app.id==='pack'&&!packingIntent?app.href.split('#')[0]:app.href;link.append(icon,title);link.addEventListener('click',keepVisit);
   const detail=document.createElement('small');detail.textContent=app.detail;link.append(detail);li.append(link);
  }else{
   const name=document.createElement('div'), status=document.createElement('small');
   name.className='name';name.append(title);status.textContent=p[7];li.append(icon,name,status);
  }
  return li;
 }));
}
el('settings').addEventListener('click',()=>el('preferences').showModal());
el('preferences').addEventListener('close',()=>el('settings').focus());
for(const id of ['lang','theme'])el(id).addEventListener('change',()=>{language=el('lang').value;theme=el('theme').value;write('localStorage',preferenceKey,{language,theme});refresh();});
el('query').addEventListener('input',()=>{refresh();keepVisit();});
el('clear').addEventListener('click',()=>{el('query').value='';refresh();keepVisit();el('query').focus();});
window.addEventListener('pagehide',keepVisit);
refresh();
if(Number.isFinite(visit.scroll))requestAnimationFrame(()=>window.scrollTo(0,Math.max(0,visit.scroll)));
