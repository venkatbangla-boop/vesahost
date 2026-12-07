const rows=[
 ['po','Purchase Order','கொள்முதல் ஆணை','orders','PO','Check order quantities','./../order/',['purchase order','po','quantity']],
 ['tna','Time & Action','காலத் திட்டம்','orders','T&A','Plan order dates','./../tna/',['order dates','plan an order','po schedule','ஆர்டர் தேதிகள்','tna']],
 ['ppm','Pre-Production Meeting','உற்பத்தி முன் கூட்டம்','quality','PPM','Check production readiness','./../ppm/',['ppm','meeting']],
 ['aq','Quality Inspection','தர ஆய்வு','quality','AQL','Inspect quality','./../inspection/',['inspection','aql','final inspection','carton verification']],
 ['cost','Costing','செலவுக் கணக்கு','business','$','Calculate garment cost','./../costing/'],
 ['pack','Packing & Container','பேக்கிங் மற்றும் கண்டெய்னர்','shipment','PK','Compare PO and packing list','./../packing/#po-packing-check',['po vs packing list','பேக்கிங் லிஸ்ட் ஒப்பீடு','packing check']],
 ['tech','Tech Pack & Spec','தொழில்நுட்ப விவரங்கள்','product','TP','Prepare garment specifications','./../tech/'],
 ['lc','LC & Payment','LC மற்றும் பணம்','business','LC','Track payment records','./../payment/'],
 ['sample','Sampling & Approval','மாதிரி மற்றும் ஒப்புதல்','product','SA','Track sample decisions','./../sampling/'],
 ['fabric','Fabric & Trims','துணி மற்றும் ஆக்சஸரீஸ்','product','FT','Check material readiness','./../materials/'],
 ['ship','Shipment Documents','ஷிப்மெண்ட் ஆவணங்கள்','shipment','SD','Prepare shipment documents','./../shipment/',['packing list','invoice','shipment']],
 ['production','Production Tracker','உற்பத்தி கண்காணிப்பு','orders','PR','Track production movement','./../production/'],
 ['vendor','Factory & Vendor','ஃபேக்டரி மற்றும் விற்பனையாளர்','business','FV','Review vendor evidence','./../vendor/'],
 ['label','Label & Artwork','லேபிள் மற்றும் ஆர்ட்வொர்க்','product','LA','Review label revisions','./../artwork/'],
 ['crm','Buyer CRM','பயர் CRM','business','BC','Organise buyer records','./../crm/'],
 ['supply','Fabric Supplier Compare','துணி சப்ளையர் ஒப்பீடு','product','FC','Compare fabric quotes','./../supplier/'],
 ['claims','Claims & Disputes','கோரிக்கைகள்','business','CD','Track claim evidence','./../claims/'],
 ['dev','Product Development','தயாரிப்பு மேம்பாடு','product','PD','Develop a product brief','./../development/'],
 ['capacity','Factory Capacity','ஃபேக்டரி திறன்','orders','CF','Check weekly capacity','./../capacity/'],
 ['freight','Freight Quote & Booking','சரக்குக் கட்டணம்','shipment','FQ','Compare freight options','./../freight/'],
 ['chess','Chess Beast','செஸ்','other','♞','Play chess','./../chess/'],
];
export const apps=rows.map(([id,title,ta,group,icon,detail,href,aliases=[]])=>({id,title,ta,group,icon,detail,href,aliases}));
export const groups=['all','orders','product','quality','shipment','business','other'];
const normalize=value=>String(value??'').trim().toLowerCase().normalize('NFC').replace(/\s+/g,' ');
export function findApps(query, group='all'){
 const key=normalize(query);
 const scoped=apps.filter(app=>group==='all'||app.group===group);
 if(!key)return scoped;
 const exact=scoped.filter(app=>app.aliases.some(alias=>normalize(alias)===key));
 if(exact.length)return exact;
 return scoped.filter(app=>[app.title,app.ta,app.detail,...app.aliases].some(value=>normalize(value).includes(key)));
}
