import {storedZip} from '../workbook/zip.mjs';
const x='http://schemas.openxmlformats.org/spreadsheetml/2006/main',o='http://schemas.openxmlformats.org/officeDocument/2006/relationships',p='http://schemas.openxmlformats.org/package/2006/relationships';
const xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
function safe(value){
 const s=String(value);
 if(s.length>175||/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(s))throw Error('The report contains unsupported text.');
 return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}
export function specWorkbook(po,copy){
 const r=copy.result;
 if(po?.practice!==true||!r||r.productionReleased!==false||!Number.isSafeInteger(copy.version))throw Error('Open a frozen practice specification first.');
 const status=[['Practice specification',r.spec,'Copy',copy.version,'Not authorised'],
 ['PO',po.orderId,'PO revision',po.revision],['Factory site',po.site,'Revision date',r.date],
 ['Style',r.variant.style,'Colour',r.variant.colour,'Size',r.variant.size],['State',r.state]];
 const sheets=[
 {name:'Measurements',rows:[...status,['Measurement point','Unit','Target','Below target','Above target'],...r.measurements.map(m=>[m.point,m.unit,m.target,m.lower,m.upper])]},
 {name:'Materials',rows:[...status,['Material','Unit','Quantity'],...r.materials.map(m=>[m.name,m.unit,m.quantity])]},
 {name:'Workmanship',rows:[...status,['Workmanship instruction'],...r.workmanship.map(note=>[note])]}
 ];
 const files=sheets.map(({rows},i)=>{
  const contents=rows.map((row,idx)=>'<row r="'+(idx+1)+'">'+row.map((v,j)=>{
   const cell='ABCDEF'[j]+(idx+1);
   if(v===null||v===undefined)return '';
   return typeof v==='number'?'<c r="'+cell+'" t="n"><v>'+v+'</v></c>':'<c r="'+cell+'" t="inlineStr"><is><t xml:space="preserve">'+safe(v)+'</t></is></c>';
  }).join('')+'</row>').join('');
  return ['xl/worksheets/sheet'+(i+1)+'.xml',xml+'<worksheet xmlns="'+x+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="6" topLeftCell="A7" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="1" width="'+(i===2?70:34)+'" customWidth="1"/><col min="2" max="6" width="20" customWidth="1"/></cols><sheetData>'+contents+'</sheetData></worksheet>'];
 });
 return storedZip([
  ['[Content_Types].xml',xml+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'+files.map(([f])=>'<Override PartName="/'+f+'" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>'],
  ['_rels/.rels',xml+'<Relationships xmlns="'+p+'"><Relationship Id="rId1" Type="'+o+'/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
  ['xl/workbook.xml',xml+'<workbook xmlns="'+x+'" xmlns:r="'+o+'"><sheets>'+sheets.map((s,i)=>'<sheet name="'+s.name+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>'],
  ['xl/_rels/workbook.xml.rels',xml+'<Relationships xmlns="'+p+'">'+files.map(([f],i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+o+'/worksheet" Target="'+f.slice(3)+'"/>').join('')+'</Relationships>'],
  ...files
 ]);
}
