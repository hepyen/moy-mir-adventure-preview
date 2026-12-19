import test from 'node:test';
import assert from 'node:assert/strict';
import { playAlarmTimes } from '../src/playtime/playAlarmTimes.ts';
const start='2026-12-19T15:00:00Z';
const t=Date.parse(start);
test('20 and 60 minute sessions use the authoritative start',()=>{
 for (const minutes of [20,60]) assert.deepEqual(playAlarmTimes(start,minutes,t+2000),
  {warningAt:t+(minutes-5)*60000,endAt:t+minutes*60000});
});
test('late scheduling skips a stale warning but keeps the end',()=>{
 assert.deepEqual(playAlarmTimes(start,20,t+16*60000),{warningAt:null,endAt:t+20*60000});
});
test('invalid or finished sessions never ring',()=>{
 assert.equal(playAlarmTimes('invalid',20,t),null);
 assert.equal(playAlarmTimes(start,20.2,t),null);
 assert.equal(playAlarmTimes(start,20,t+20*60000),null);
});
