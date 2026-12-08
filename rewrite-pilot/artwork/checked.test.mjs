import test from 'node:test';import assert from 'node:assert/strict';
import {saveArtwork,addArtworkEvidence,previewArtwork,freezeArtworkReport,openArtworkReport,artworkRows} from './checked.mjs';
const m=()=>{const a=new Map();return {getItem:k=>a.get(k),setItem:(k,v)=>a.set(k,v)};};
const variant={style:'Polo',colour:'Navy',size:'M'},po={practice:true,sourceCheckId:'po-1',orderId:'PO-1',revision:'V2',site:'Practice',rows:[variant]};
const input={buyer:'Practice buyer',variant,code:'0200000000011',revision:'ART-V1'};
const t=s=>'2026-12-08T'+s+'Z';
const proof=(kind,action,at,known=at)=>({kind,action,at:t(at),known:t(known),source:'PRIVATE-ART-EVIDENCE'});
test('checksum alone cannot prove assignment or release',()=>{
 const s=m(),v=saveArtwork(s,po,input),p=previewArtwork(s,po,v,t('10:00'));
 assert.equal(p.checksum,'Check digit valid');assert.equal(p.assignment,'Not recorded for this revision');assert.equal(p.printRelease,'Not authorised');
 assert.throws(()=>saveArtwork(s,po,{...input,variant:{...variant,size:'L'}}),/variant/);
});
test('later known proof is absent at cutoff; withdrawal survives replay and new revision does not inherit',()=>{
 const s=m(),v=saveArtwork(s,po,input);
 addArtworkEvidence(s,po,v,proof('Buyer artwork review','Recorded','09:00','09:30'),0);
 assert.equal(previewArtwork(s,po,v,t('09:20')).artwork,'Not recorded for this revision');
 const freeze=freezeArtworkReport(s,po,v,t('09:35'),1);
 addArtworkEvidence(s,po,v,proof('Buyer artwork review','Revoked','10:00'),1);
 assert.equal(previewArtwork(s,po,v,t('10:01')).artwork,'Revoked');
 assert.equal(openArtworkReport(s,po,freeze).report.artwork,'Recorded in practice');
 assert.throws(()=>addArtworkEvidence(s,po,v,proof('Buyer artwork review','Recorded','10:05'),2),/new revision/);
 assert.throws(()=>freezeArtworkReport(s,po,v,t('10:02'),1),/evidence changed/i);
 assert.equal(previewArtwork(s,po,saveArtwork(s,po,{...input,revision:'ART-V2'}),t('10:01')).artwork,'Not recorded for this revision');
 assert.doesNotMatch(JSON.stringify(artworkRows(openArtworkReport(s,po,freeze).report)),/PRIVATE-ART/);
});
