import test from 'node:test';import assert from 'node:assert/strict';
import {initial,step,replay,signature} from './game.mjs';import {savePractice,openPractice,computerMove} from './match-store.mjs';
test('practice restore must validate every move and final board',()=>{
 const moves=['e2e4','e7e5'],end=replay(moves).at(-1),save=savePractice(moves,end,'Play computer');
 assert.equal(openPractice(JSON.stringify(save)).mode,'Play computer');
 assert.throws(()=>openPractice(JSON.stringify({...save,signature:signature(initial())})),/withheld/);
 assert.throws(()=>openPractice(JSON.stringify({...save,moves:['e2e5']})),/rules/);
 assert.throws(()=>openPractice('no'),/not a practice game/);
});
test('basic computer chooses a legal black move; white is never played',()=>{
 const before=initial(),black=step(before,'e2e4');assert.equal(computerMove(before),null);
 assert.ok(step(black,computerMove(black)));
});
