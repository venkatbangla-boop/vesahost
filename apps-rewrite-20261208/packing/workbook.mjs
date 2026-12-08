import {openZip,storedZip} from '../workbook/zip.mjs';

const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const pack='http://schemas.openxmlformats.org/package/2006/relationships';
const columns=['Physical carton ID','Printed label','Style','Colour','Size','Packed pieces','Length cm','Width cm','Height cm','Gross kg'];
const meta=b=>['Packing practice only','PO',b.orderId,'Revision',b.revision,'Site',b.site,'Check',b.sourceCheckId];
const tags=(node,name)=>[...node.getElementsByTagNameNS(ns,name)];
const esc=x=>String(x).replace(/[&<>]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;'})[m]);
function xml(source,root,uri=ns){
 if(!source||/<!DOCTYPE|<!ENTITY/i.test(source))throw Error('Use a plain Excel workbook.');
 const parsed=new DOMParser().parseFromString(source,'application/xml');
 if(parsed.querySelector('parsererror')||parsed.documentElement.localName!==root||parsed.documentElement.namespaceURI!==uri)throw Error('This Excel file could not be read.');
 return parsed;
}
export function packingWorkbook(basis,rows=[]){
 if(basis?.practice!==true||meta(basis).some(v=>!v))throw Error('Open a checked practice PO first.');
 const sheet=[meta(basis),columns,...rows].map((row,i)=>'<row r="'+(i+1)+'">'+row.map((v,j)=>{
  const ref=String.fromCharCode(65+j)+(i+1);
  return '<c r="'+ref+'" t="inlineStr"><is><t>'+esc(v??'')+'</t></is></c>';
 }).join('')+'</row>').join('');
 return storedZip([
 ['[Content_Types].xml','<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'],
 ['_rels/.rels','<Relationships xmlns="'+pack+'"><Relationship Id="rId1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
 ['xl/workbook.xml','<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><sheets><sheet name="Practice packing" sheetId="1" r:id="rId1"/></sheets></workbook>'],
 ['xl/_rels/workbook.xml.rels','<Relationships xmlns="'+pack+'"><Relationship Id="rId1" Type="'+rel+'/worksheet" Target="worksheets/sheet1.xml"/></Relationships>'],
 ['xl/worksheets/sheet1.xml','<worksheet xmlns="'+ns+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="2" topLeftCell="A3" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="10" width="19" customWidth="1"/></cols><sheetData>'+sheet+'</sheetData></worksheet>']
 ]);
}
export function parsePackingRows(basis,rows){
 if(basis?.practice!==true||!Array.isArray(rows)||rows.length<3||rows.length>3002)throw Error('Use the checked PO template with at least one packing row.');
 if(meta(basis).some((value,i)=>value!==rows[0][i])||rows[0].slice(9).some(Boolean))throw Error('This template belongs to a different checked PO, revision or factory.');
 if(columns.some((v,i)=>v!==rows[1][i])||rows[1].slice(10).some(Boolean))throw Error('Keep the template headings unchanged.');
 const cartons=new Map(),packed=[];
 const qty=(s,name,factor,max,len)=>{
  if(!s)return null;
  if(!new RegExp('^\\d{1,9}'+(len?'(?:\\.\\d{1,'+len+'})?':'')+'$').test(s))throw Error('Use plain positive numbers for '+name+'.');
  const n=Math.round(Number(s)*factor);
  if(!Number.isSafeInteger(n)||n<1||n>max)throw Error('Check limits for '+name+'.');return n;
 };
 for(const [i,line] of rows.slice(2).entries()){
  if(!line.some(Boolean))continue;
  if(line.slice(10).some(Boolean))throw Error('Remove columns after Gross kg.');
  const [id,label,style,colour,size,pieces,l,w,h,g]=line, key=id?.toLowerCase();
  if(!id||id.length>80||label?.length>80||[style,colour,size].some(s=>!s||s.length>48))throw Error('Enter carton ID, style, colour and size on each packing row.');
  const quantity=qty(pieces,'packed pieces',1,999999,0);if(quantity===null)throw Error('Enter packed pieces on every row.');
  const incoming={label:label??'',lengthMm:qty(l,'length',10,25000,1),widthMm:qty(w,'width',10,25000,1),heightMm:qty(h,'height',10,25000,1),grossGrams:qty(g,'gross weight',1000,1e9,3)};
  if(!cartons.has(key))cartons.set(key,{id,lines:0,...incoming});
  else{
   const old=cartons.get(key);
   if(old.id!==id)throw Error('Keep the same spelling for each physical carton ID.');
   for(const k of Object.keys(incoming)){
    if(incoming[k]===''||incoming[k]===null)continue;
    if(old[k]&&old[k]!==incoming[k])throw Error('Conflicting labels or measurements for carton '+id+'.');
    old[k]=incoming[k];
   }
  }
  if(++cartons.get(key).lines>60||cartons.size>50)throw Error('This practice screen supports 50 cartons and 60 lines per carton.');
  packed.push({cartonId:id,lineId:'Packing row '+(i+3),style,colour,size,quantity});
 }
 if(!packed.length)throw Error('No packing rows to preview.');
 return {cartons:[...cartons.values()].map(({lines,...row})=>row),packed};
}
export async function readPackingWorkbook(bytes,basis){
 const zip=openZip(bytes);
 if(zip.names.some(p=>/macro|vba|externalLinks|embeddings|activeX|customXml/i.test(p)))throw Error('Use a workbook without macros, external links or embedded files.');
 const book=xml(await zip.read('xl/workbook.xml'),'workbook');
 const sheets=tags(book,'sheet');
 if(sheets.length!==1||!['','visible'].includes(sheets[0].getAttribute('state')??''))throw Error('Use one visible packing sheet.');
 const relations=xml(await zip.read('xl/_rels/workbook.xml.rels'),'Relationships',pack);
 const all=[...relations.getElementsByTagNameNS(pack,'Relationship')];
 if(all.some(x=>x.getAttribute('TargetMode')==='External'))throw Error('Linked workbooks are not supported.');
 const rid=sheets[0].getAttributeNS(rel,'id');
 const matches=all.filter(x=>x.getAttribute('Id')===rid&&x.getAttribute('Type')===rel+'/worksheet');
 const target=matches.length===1?matches[0].getAttribute('Target'):'';
 const path=target.startsWith('/xl/')?target.slice(1):'xl/'+target;
 if(!/^xl\/worksheets\/sheet\d+\.xml$/.test(path))throw Error('Unrecognised packing worksheet.');
 const ss=await zip.read('xl/sharedStrings.xml');
 const shared=ss?tags(xml(ss,'sst'),'si').map(si=>tags(si,'t').map(t=>t.textContent).join('')):[];
 const sheet=xml(await zip.read(path),'worksheet');
 if(tags(sheet,'f').length)throw Error('Use values, not formulas, in the packing sheet.');
 if(tags(sheet,'sheetData').length!==1)throw Error('Workbook packing table is missing.');
 const isHidden=node=>['1','true'].includes(node.getAttribute('hidden'));
 if(tags(sheet,'col').some(isHidden)||tags(sheet,'row').some(isHidden))throw Error('Unhide packing rows and columns before importing.');
 if(tags(sheet,'mergeCell').length)throw Error('Use separate packing cells, not merged cells.');
 const source=tags(tags(sheet,'sheetData')[0],'row');
 if(source.length>3002)throw Error('Too many packing rows.');
 const rows=source.map(row=>{
  const output=Array(11).fill(''), seen=new Set();
  for(const cell of tags(row,'c')){
   const m=cell.getAttribute('r')?.match(/^([A-Z])[1-9]\d{0,5}$/), type=cell.getAttribute('t');
   if(!m||seen.has(m[1])||!['','n','str','s','inlineStr'].includes(type??''))throw Error('Use only plain text and numeric cells in the packing sheet.');
   seen.add(m[1]);const raw=tags(cell,'v')[0]?.textContent??'';
   let value=type==='inlineStr'?tags(cell,'t').map(t=>t.textContent).join(''):raw;
   if(type==='s'){if(!/^\d+$/.test(raw)||shared[Number(raw)]===undefined)throw Error('Workbook text reference is invalid.');value=shared[Number(raw)];}
   const index=m[1].charCodeAt(0)-65;
   if(index>=11&&value.trim())throw Error('Remove columns after Gross kg.');
   if(index<11)output[index]=value.trim();
  }
  return output;
 });
 return parsePackingRows(basis,rows);
}
