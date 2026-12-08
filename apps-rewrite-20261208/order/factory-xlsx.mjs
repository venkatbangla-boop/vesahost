import {factoryQuantities} from './order.mjs';
import {storedZip} from '../workbook/zip.mjs';

const x='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const o='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const p='http://schemas.openxmlformats.org/package/2006/relationships';
const xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const headers=['Style','Colour','Size','Quantity','Ratio (from quantities)'];
function valueText(value){
 const text=String(value);
 if(text.length>160||/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(text))throw new TypeError('A row contains unsupported text.');
 return text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}
function gcd(a,b){return b===0?a:gcd(b,a%b);}
export function quantityTable(rows){
 const permitted=factoryQuantities(rows);
 if(!permitted.length||permitted.length>2000)throw new TypeError('The factory workbook needs 1 to 2,000 quantity rows.');
 const groups=new Map(),key=r=>JSON.stringify([r.style,r.colour]);
 for(const row of permitted)groups.set(key(row),gcd(groups.get(key(row))??0,row.quantity));
 return [headers,...permitted.map(row=>[row.style,row.colour,row.size,row.quantity,groups.get(key(row))?row.quantity/groups.get(key(row)):0])];
}
export function factoryWorkbook(rows,{orderId,revision,practice}={}){
 if(practice!==true||!/^[A-Z0-9-]{1,40}$/.test(orderId??'')||!/^[A-Z0-9-]{1,20}$/.test(revision??''))throw new TypeError('The workbook needs a checked practice PO and revision.');
 const values=[['PO',orderId,'Revision',revision,'Practice only'],...quantityTable(rows)];
 const sheet=values.map((row,i)=>'<row r="'+(i+1)+'">'+row.map((value,k)=>{
  const cell='ABCDE'[k]+(i+1);
  return typeof value==='number'?'<c r="'+cell+'" t="n"><v>'+value+'</v></c>':
    '<c r="'+cell+'" t="inlineStr"'+(i<=1?' s="1"':'')+'><is><t xml:space="preserve">'+valueText(value)+'</t></is></c>';
 }).join('')+'</row>').join('');
 const style='<styleSheet xmlns="'+x+'"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF173956"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
 return storedZip([
  ['[Content_Types].xml',xml+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'],
  ['_rels/.rels',xml+'<Relationships xmlns="'+p+'"><Relationship Id="rId1" Type="'+o+'/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
  ['xl/workbook.xml',xml+'<workbook xmlns="'+x+'" xmlns:r="'+o+'"><sheets><sheet name="Practice Qty and Ratio" sheetId="1" r:id="rId1"/></sheets></workbook>'],
  ['xl/_rels/workbook.xml.rels',xml+'<Relationships xmlns="'+p+'"><Relationship Id="rId1" Type="'+o+'/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="'+o+'/styles" Target="styles.xml"/></Relationships>'],
  ['xl/styles.xml',xml+style],
  ['xl/worksheets/sheet1.xml',xml+'<worksheet xmlns="'+x+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="2" topLeftCell="A3" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="1" width="28" customWidth="1"/><col min="2" max="4" width="14" customWidth="1"/><col min="5" max="5" width="26" customWidth="1"/></cols><sheetData>'+sheet+'</sheetData><autoFilter ref="A2:E'+values.length+'"/></worksheet>'],
 ]);
}
