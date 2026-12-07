import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initial,step,replay,matchResult,makeSave,openSave,signature} from './game.mjs';
test('legal e2e4/e7e5 replay and reject legal-history/final-position mismatch',()=>{
 const moves=['e2e4','e7e5'],frames=replay(moves),record=makeSave(moves,frames.at(-1));
 assert.equal(openSave(record).frames.length,3);
 assert.throws(()=>openSave({...record,signature:signature(initial())}),/do not match/);
 assert.throws(()=>openSave({...record,moves:['e2e5']}),/rules/);
 assert.equal(step(initial(),'e7e5'),null);
});
test('checkmate ends a game, and moving into check is not allowed',()=>{
 const mate=replay(['f2f3','e7e5','g2g4','d8h4']).at(-1);
 assert.deepEqual(matchResult(mate),{finished:true,check:true,winner:'b'});
 assert.equal(step(mate,'a2a3'),null);
});
test('castling moves the rook and en passant removes the correct pawn',()=>{
 const castle=replay(['e2e4','e7e5','g1f3','b8c6','f1c4','g8f6','e1g1']).at(-1);
 assert.equal(castle.board[61],'wr');assert.equal(castle.board[62],'wk');
 const ep=replay(['e2e4','a7a6','e4e5','d7d5','e5d6']).at(-1);
 assert.equal(ep.board[19],'wp');assert.equal(ep.board[27],null);
});
