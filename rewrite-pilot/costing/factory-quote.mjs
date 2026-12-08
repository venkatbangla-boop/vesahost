import {storedZip} from '../workbook/zip.mjs';
const x='http://schemas.openxmlformats.org/spreadsheetml/2006/main',o='http://schemas.openxmlformats.org/officeDocument/2006/relationships',p='http://schemas.openxmlformats.org/package/2006/relationships';
const xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const safe=v=>String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
export function factoryQuoteRows(po,quote){
 if(po?.practice!==true||!quote||!Number.isFinite(quote.rate))throw Error('Save a current factory quote to export.');
 return [['Status','Practice draft — not sent or approved'],['Purchase Order',po.orderId],['PO revision',po.revision],['Costing revision',quote.revision],
 ['Style',quote.variant.style],['Colour',quote.variant.colour],['Size',quote.variant.size],['PO pieces',quote.ordered],['Work included',quote.scope],['Currency',quote.currency],
 ['Rate',quote.rate],['Rate unit',quote.unit],['Quote date',quote.asOf],['Valid through',quote.validThrough],['Bill by',quote.rateBasis]];
}
export function factoryQuoteWorkbook(po,quote){
 const rows=factoryQuoteRows(po,quote).map((row,i)=>'<row r="'+(i+1)+'">'+row.map((value,j)=>{
  const ref='AB'[j]+(i+1);
  return typeof value==='number'?'<c r="'+ref+'" t="n"><v>'+value+'</v></c>':'<c r="'+ref+'" t="inlineStr"><is><t>'+safe(value)+'</t></is></c>';
 }).join('')+'</row>').join('');
 return storedZip([
 ['[Content_Types].xml',xml+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'],
 ['_rels/.rels',xml+'<Relationships xmlns="'+p+'"><Relationship Id="rId1" Type="'+o+'/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
 ['xl/workbook.xml',xml+'<workbook xmlns="'+x+'" xmlns:r="'+o+'"><sheets><sheet name="Practice Factory Quote" sheetId="1" r:id="rId1"/></sheets></workbook>'],
 ['xl/_rels/workbook.xml.rels',xml+'<Relationships xmlns="'+p+'"><Relationship Id="rId1" Type="'+o+'/worksheet" Target="worksheets/sheet1.xml"/></Relationships>'],
 ['xl/worksheets/sheet1.xml',xml+'<worksheet xmlns="'+x+'"><cols><col min="1" max="1" width="21" customWidth="1"/><col min="2" max="2" width="39" customWidth="1"/></cols><sheetData>'+rows+'</sheetData></worksheet>']
 ]);
}
