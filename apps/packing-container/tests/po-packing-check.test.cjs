/** Synthetic workbook input contracts and independent arithmetic boundaries. */
'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const xlsx=require('../../../js/vendor/xlsx.full.min.js');
const {PackingWorkbook,PackingComparison,LIMIT}=require('../po-packing-check.js');
const input=new PackingWorkbook(xlsx);
const H=['Style','Colour','Size','PO Qty'],K=['Style','Color','Size','Packed Qty','Carton ID'];
const fixture=(rows,name='Rows')=>input.bytes([[name,rows]]);
const load=(kind,rows)=>input.collect(fixture(rows),'Rows',1,kind);
test('xlsx read and selected sheet/header preserve text IDs, original values, and numeric types',()=>{
 const file=input.bytes([['Cover',[['DO NOT COMPARE']] ],['Ship',[['Title'],K,['0001','  Navy   Blue ','M',7,'0003']]]]);
 assert.deepEqual(input.describe(file,'packing.XLSX'),['Cover','Ship']);
 assert.throws(()=>input.collect(file,'Ship',1,'packed'),{code:'badHeader',line:1});
 const rows=input.collect(file,'Ship',2,'packed');
 assert.deepEqual(rows,[{style:'0001',colour:'Navy Blue',size:'M',qty:7,carton:'0003',row:3,key:'["0001","navy blue","m"]'}]);
 const b=xlsx.utils.book_new(),s=xlsx.utils.aoa_to_sheet([K,[123,'Navy','M',7,2]]);
 s.A2.z='0000';s.E2.z='0000';xlsx.utils.book_append_sheet(b,s,'Rows');
 const row=input.collect(xlsx.write(b,{type:'array',bookType:'xlsx'}),'Rows',1,'packed')[0];
 assert.equal(row.style,'0123');assert.equal(row.carton,'0002');
});
test('full union never hides style, colour or size exceptions under equal totals',()=>{
 const po=load('po',[H,['T01','Navy','M',40],['T01','Navy','L',20],['T01','White','M',20],['T02','Black','XL',10],['T02','Black','S',0]]);
 const packed=load('packed',[K,['t01','navy','m',13,'001'],[' T01 ','NAVY','M',23,'002'],['T01','Navy','L',24,'001'],['T02','Black','XL',10,'003'],['T03','Green','M',20,'004']]);
 const r=PackingComparison.compare(po,packed,null);
 assert.deepEqual(r.totals,{po:90,packed:90,shortage:24,excess:24,attention:4});
 assert.equal(r.rows.length,6);
 const key=(style,size,colour)=>r.rows.find(row=>row.style===style&&row.size===size&&row.colour===colour);
 assert.deepEqual(key('T01','M','Navy'),{style:'T01',colour:'Navy',size:'M',po:40,packed:36,diff:-4,pct:-10,status:'review',poLines:[2],packedLines:[2,3]});
 assert.equal(key('T01','L','Navy').pct,20);assert.equal(key('T01','M','White').status,'missing');
 assert.equal(key('T03','M','Green').pct,null);assert.equal(key('T03','M','Green').status,'unexpected');assert.equal(key('T02','S','Black').status,'exact');
 const tolerant=PackingComparison.compare(po,packed,PackingComparison.tolerance('10','19.99','SYNTHETIC PO'));
 assert.equal(tolerant.rows.find(row=>row.diff===-4).status,'within');
 assert.equal(tolerant.rows.find(row=>row.diff===4).status,'outside');
 assert.equal(tolerant.rows.find(row=>row.diff===-20).status,'missing');
});
test('carton duplicates and ambiguous totals fail closed with fixable row coordinates',()=>{
 assert.throws(()=>load('packed',[K,['T','N','M',20,'001'],['T','N','M',17,'001']]),{code:'duplicate',line:3,prior:2});
 assert.throws(()=>load('packed',[K,['T','N','M',20],['t','n','m',20]]),{code:'duplicate',line:3,prior:2});
 assert.throws(()=>load('packed',[K,['T','N','M',20],['t','n','m',17,'001']]),{code:'mixedCartons',line:3});
 assert.throws(()=>load('packed',[K,['T','N','M',20,'001–003']]),{code:'badRow',line:2});
 const mix=load('packed',[K,['T','N','M',20,'001'],['T','N','L',20,'001'],['T','N','M',17,'002']]);
 assert.equal(mix.length,3);
});
test('invalid formats and numeric/formula inputs never yield partial report',()=>{
 for(const qty of [-1,0.5,true,new Date('2026-01-01'),LIMIT.qty+1,'1,000','=10'])assert.throws(()=>load('po',[H,['T','N','M',qty]]),{code:'badRow',line:2});
 assert.throws(()=>load('po',[H,['T','N','M',{f:'1+2',v:3,t:'n'}]]),{code:'formula',line:2});
 assert.throws(()=>load('po',[H,['T','N','M',1],['','N','L',7]]),{code:'badRow',line:3});
 assert.throws(()=>load('po',[H.concat('Qty'),['T','N','M',1,1]]),{code:'badHeader',line:1});
 assert.throws(()=>load('po',[H]),{code:'empty'});
 assert.throws(()=>input.describe(fixture([H]),'bad.xlsm'),{code:'badFile'});
 assert.throws(()=>input.describe(new ArrayBuffer(30),'fake.xlsx'),{code:'badFile'});
 assert.throws(()=>input.describe(new ArrayBuffer(LIMIT.bytes+1),'huge.xlsx'),{code:'badFile'});
 for(const args of [['10','','source'],['10','0',''],['-1','0','ref'],['1.001','0','ref'],['0','101','ref']])assert.throws(()=>PackingComparison.tolerance(...args),{code:'badTol'});
 assert.equal(PackingComparison.tolerance('','',''),null);
 assert.deepEqual(PackingComparison.tolerance('0','0','written'),{short:0,excess:0,source:'written'});
});
test('large sheet must not quietly truncate, and literal spreadsheet text is safe in exports',()=>{
 const huge=[H,...Array.from({length:LIMIT.rows+1},(_,i)=>['T'+i,'N','M',1])];
 assert.throws(()=>load('po',huge),{code:'oversized'});
 const buffer=input.bytes([['literal',[['=4+7','+12','@SUM(7)','-abc',12]]]]);
 const sheet=xlsx.read(buffer,{type:'array'}).Sheets.literal;
 assert.deepEqual([sheet.A1, sheet.B1, sheet.C1, sheet.D1, sheet.E1].map(c=>[c.t,c.f,c.v]),[['s',undefined,'=4+7'],['s',undefined,'+12'],['s',undefined,'@SUM(7)'],['s',undefined,'-abc'],['n',undefined,12]]);
});
