import test from 'node:test';
import assert from 'node:assert/strict';
import {penaltyFor} from '../src/playtime/playPenalty.ts';
const t=1700000000000;
test('charges only full minutes and at most 100',()=>{
 for (const [seconds,points] of [[0,0],[59,0],[60,10],[119,10],[120,20],[299,40],[300,50],[600,100],[1200,100]]) {
  assert.equal(penaltyFor(t,t+seconds*1000),points);
 }
});
test('unseen, invalid and earlier timestamps are free',()=>{
 assert.equal(penaltyFor(0,t),0);
 assert.equal(penaltyFor(t,t-1),0);
 assert.equal(penaltyFor(t,NaN),0);
});
