import test from 'node:test';import assert from 'node:assert/strict';
import {boardKey,saveOriginal,saveDerived,boardShareRows,openBoard} from './checked.mjs';
const original={buyer:'Practice Buyer A',id:'OLD-A',revision:'V1',fabric:'Cotton jersey',silhouette:'Classic crew tee',privateNote:'PRIVATE-OLD-BRAND'};
const target={buyer:'Practice Buyer B',id:'TARGET-B',revision:'V1'};
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};};
test('copies only selected generic fields and retains exact private provenance',()=>{
 const s=storage(),id=saveOriginal(s,original),rows=JSON.parse(s.getItem(boardKey));
 Object.assign(rows[0].board,{image:'OLD-BRAND-PIXELS',pdf:'OLD-BRAND-METADATA',approval:'OLD-APPROVAL',price:'OLD-PRICE'});
 s.setItem(boardKey,JSON.stringify(rows));
 const next=openBoard(s,saveDerived(s,id,['fabric'],target));
 assert.deepEqual(next.technical,{fabric:'Cotton jersey'});
 assert.deepEqual(next.sourceReference,{id:'OLD-A',revision:'V1',version:1});
 assert.doesNotMatch(JSON.stringify(boardShareRows(next,target.buyer)),/OLD|Buyer A|Classic crew tee/);
 assert.equal(openBoard(s,id).image,'OLD-BRAND-PIXELS');
 assert.throws(()=>boardShareRows(next,original.buyer),/recipient/);
});
test('no cross-buyer same target, arbitrary technical text, or overwrite',()=>{
 const s=storage(),id=saveOriginal(s,original);
 assert.throws(()=>saveDerived(s,id,['fabric'],{...target,buyer:original.buyer}),/new practice buyer/);
 assert.throws(()=>saveDerived(s,id,['image'],target),/fabric/);
 assert.throws(()=>saveOriginal(s,{...original,fabric:'BUYER TEXT'}),/generic fabric/);
 assert.throws(()=>saveOriginal(s,{...original,revision:'v1'}),/earlier|frozen/);
 saveOriginal(s,{...original,revision:'V2',fabric:'Polyester fleece'});
 assert.equal(openBoard(s,id).technical.fabric,'Cotton jersey');
});
