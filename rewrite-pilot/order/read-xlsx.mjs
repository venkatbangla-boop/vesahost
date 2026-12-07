import {parseRatio} from './ratio.mjs';
import {openZip} from '../workbook/zip.mjs';
import {factoryQuantities} from './order.mjs';
const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const relNs='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const pkg='http://schemas.openxmlformats.org/package/2006/relationships';
function xml(text,root,namespace){
 if(!text||/<!DOCTYPE|<!ENTITY/i.test(text))throw new TypeError('Workbook XML is not supported.');
 const doc=new DOMParser().parseFromString(text,'application/xml');
 if(doc.documentElement.localName!==root||doc.documentElement.namespaceURI!==namespace||doc.querySelector('parsererror'))throw new TypeError('Workbook content could not be read.');
 return doc;
}
const lookup=(node,name)=>Array.from(node.getElementsByTagNameNS(ns,name));
function cellValue(cell,strings){
 if(!cell)return '';
 if(lookup(cell,'f').length)throw new TypeError('Use values, not formulas, in the quantity table.');
 const type=cell.getAttribute('t');
 if(type==='inlineStr')return lookup(cell,'t').map(t=>t.textContent).join('');
 const raw=lookup(cell,'v')[0]?.textContent??'';
 if(type==='s'){
  if(!/^\d+$/.test(raw)||strings[Number(raw)]===undefined)throw new TypeError('Workbook text reference is invalid.');
  return strings[Number(raw)];
 }
 if(type&&type!=='n'&&type!=='str')throw new TypeError('The quantity table needs plain text and numbers.');
 return raw;
}
export async function readQuantityWorkbook(bytes){
 const parts=openZip(bytes);
 if(parts.names.some(path=>/macro|\bvba|externalLinks|embeddings|activeX|customXml/i.test(path)))throw new TypeError('Use a plain workbook without links, macros or embedded files.');
 const book=xml(await parts.read('xl/workbook.xml'),'workbook',ns),relations=xml(await parts.read('xl/_rels/workbook.xml.rels'),'Relationships',pkg);
 const sheets=lookup(book,'sheet');
 if(sheets.length!==1||!['','visible'].includes(sheets[0].getAttribute('state')??''))throw new TypeError('Use one visible worksheet.');
 const targets=Array.from(relations.getElementsByTagNameNS(pkg,'Relationship'));
 if(targets.some(item=>item.getAttribute('TargetMode')==='External'))throw new TypeError('Linked workbooks are not supported.');
 const rid=sheets[0].getAttributeNS(relNs,'id');
 const relation=targets.filter(item=>item.getAttribute('Id')===rid&&item.getAttribute('Type')===relNs+'/worksheet');
 const target=relation.length===1?relation[0].getAttribute('Target'):'';
 const path=target?.startsWith('/xl/')?target.slice(1):'xl/'+target;
 if(!/^xl\/worksheets\/sheet[0-9]+\.xml$/.test(path))throw new TypeError('Workbook worksheet location is not supported.');
 const rawStrings=await parts.read('xl/sharedStrings.xml');
 const strings=rawStrings?lookup(xml(rawStrings,'sst',ns),'si').map(row=>lookup(row,'t').map(text=>text.textContent).join('')):[];
 const sheet=xml(await parts.read(path),'worksheet',ns),data=lookup(sheet,'sheetData');
 if(data.length!==1)throw new TypeError('Workbook has no quantity table.');
 const source=lookup(data[0],'row');
 if(source.length<3||source.length>2002)throw new TypeError('The practice workbook needs a reference, heading and up to 2,000 rows.');
 const readRow=row=>{
  const cells=new Map();
  for(const cell of lookup(row,'c')){
   const key=cell.getAttribute('r')?.match(/^([A-Z]{1,3})[1-9]\d{0,5}$/)?.[1];
   if(!key||cells.has(key))throw new TypeError('Workbook contains invalid cell locations.');
   cells.set(key,cell);
  }
  return cells;
 };
 const ratioHeading=row=>{
  const labels=new Set(lookup(row,'c').filter(cell=>!lookup(cell,'f').length).map(cell=>cellValue(cell,strings).trim().toLowerCase()));
  return ['style','colour','original qty','requested extra','final qty','size ratio'].every(label=>labels.has(label));
 };
 const ratioColumns=['style','colour','original qty','requested extra','final qty','size ratio'];
 const first=readRow(source[0]);
 if(cellValue(first.get('A'),strings).trim()==='Ratio practice only'&&ratioHeading(source[1])){
  const fields=new Map();
  for(const [col,cell] of readRow(source[1])){
   const label=cellValue(cell,strings).trim().toLowerCase();
   if(ratioColumns.includes(label)){
    if(fields.has(label))throw new TypeError('A ratio column is duplicated.');
    fields.set(label,col);
   }
  }
  const entries=source.slice(2);
  if(entries.length>31)throw new TypeError('This practice preview supports up to 30 style and colour rows.');
  const rows=[], seen=new Set();
  const count=value=>{
   if(!/^(0|[1-9][0-9]{0,6})$/.test(value)||Number(value)>1000000)throw new TypeError('Use whole quantities in the ratio preview.');
   return Number(value);
  };
  for(const [i,entry] of entries.entries()){
   const cells=readRow(entry);
   const [style,colour,original,extra,proposed,ratio]=ratioColumns.map(field=>cellValue(cells.get(fields.get(field)),strings).trim());
   if(/^totals?$/i.test(style)&&!colour&&!ratio&&i===entries.length-1)continue;
   if(!style||!colour||style.length>80||colour.length>80)throw new TypeError('Each ratio row needs a style and colour.');
   const key=JSON.stringify([style.toUpperCase(),colour.toUpperCase()]);
   if(seen.has(key))throw new TypeError('A style and colour appears more than once.');
   seen.add(key);parseRatio(ratio);rows.push({style,colour,original:count(original),extra:count(extra),proposed:count(proposed),ratio});
  }
  if(!rows.length)throw new TypeError('No ratio rows to preview.');
  return {type:'ratio-practice',rows};
 }
 if(source.slice(0,2).some(ratioHeading))throw new TypeError('Size order needed. Use a practice sheet with one named size and quantity per row. Keep original and proposed totals separate, and leave out the totals row. Nothing was imported.');
 const meta=readRow(source[0]),metadata=Array.from('ABCDE',key=>cellValue(meta.get(key),strings).trim());
 if(metadata[0]!=='PO'||metadata[2]!=='Revision'||metadata[4]!=='Practice only'||!/^[A-Z0-9-]{1,40}$/.test(metadata[1])||!/^[A-Z0-9-]{1,20}$/.test(metadata[3]))throw new TypeError('Use a workbook marked Practice only, with a PO and revision.');
 const headers=readRow(source[1]),required=['style','colour','size','quantity'],found=new Map();
 for(const [column,cell] of headers){
  const text=cellValue(cell,strings).trim().toLowerCase();
  if(required.includes(text)){
   if(found.has(text))throw new TypeError('A required quantity column is duplicated.');
   found.set(text,column);
  }
 }
 if(found.size!==required.length)throw new TypeError('Use Style, Colour, Size and Quantity columns.');
 const rows=source.slice(2).map(row=>{
  const cells=readRow(row);
  const [style,colour,size,count]=required.map(key=>cellValue(cells.get(found.get(key)),strings).trim());
  if(!style||!colour||!size||!/^(0|[1-9]\d{0,6})$/.test(count)||[style,colour,size].some(v=>v.length>160))throw new TypeError('Read each row as style, colour, size and a whole quantity.');
  return {style,colour,size,quantity:Number(count)};
 });
 return {orderId:metadata[1],revision:metadata[3],practice:true,rows:factoryQuantities(rows)};
}
