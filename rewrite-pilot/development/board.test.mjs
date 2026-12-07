import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDraft,recipientBoard} from './board.mjs';
const source=Object.freeze({practice:true,id:'SOURCE-A',revision:'V2',buyer:'Practice Buyer A',label:'OLD-BRAND-ONLY-MARKER',
 fabric:'Cotton jersey',silhouette:'Classic crew tee',price:2.35,approval:'Approved',image:'OLD-BRAND-ONLY-PIXELS',pdf:'OLD-BRAND-ONLY-METADATA'});
const input={source,selected:['fabric','silhouette'],buyer:'Practice Buyer B',id:'DRAFT-B',revision:'V1'};
test('selected generic details transfer without old branding, media, price or review',()=>{
 const draft=createDraft(input),recipient=recipientBoard(draft,input.buyer);
 assert.deepEqual(recipient.detail,[{label:'Fabric',value:'Cotton jersey'},{label:'Silhouette',value:'Classic crew tee'}]);
 assert.equal(recipient.approval,'Pending new buyer review');
 assert.doesNotMatch(JSON.stringify(recipient),/OLD-BRAND|2.35|SOURCE-A|Buyer A/);
 assert.equal(source.label,'OLD-BRAND-ONLY-MARKER');
});
test('one selected detail does not inherit the other',()=>{
 const draft=createDraft({...input,selected:['fabric']});
 assert.equal(draft.technical.silhouette,undefined);
 assert.throws(()=>recipientBoard(draft,source.buyer),TypeError);
});
test('unselected media and unsafe free-text technical descriptions cannot transfer',()=>{
 assert.throws(()=>createDraft({...input,selected:['fabric','image']}),TypeError);
 assert.throws(()=>createDraft({...input,source:{...source,fabric:source.label}}),TypeError);
});
