import test from 'node:test';
import assert from 'node:assert/strict';
import {durationLabel, allowableMinutes, validRequestedMinutes, availableBankSpace} from '../src/playtime/playDuration.ts';
test('minutes have clear hour labels',()=>{
 assert.equal(durationLabel(80),'1 ч 20 мин');
 assert.equal(durationLabel(100),'1 ч 40 мин');
 assert.equal(durationLabel(60),'1 ч');
 assert.equal(durationLabel(20),'20 мин');
});
test('both daily allowance and saved minutes still apply',()=>{
 assert.equal(allowableMinutes(120,120,20),100);
 assert.equal(allowableMinutes(70,120,0),70);
 assert.equal(allowableMinutes(200,120,125),0);
 assert.equal(allowableMinutes(200,200,0),120);
 assert.equal(validRequestedMinutes(80,100),true);
 assert.equal(validRequestedMinutes(100,100),true);
 assert.equal(validRequestedMinutes(101,100),false);
 assert.equal(validRequestedMinutes(20.5,100),false);
 assert.equal(validRequestedMinutes(0,100),false);
});

test('120 minute bank rejects excess purchases',()=>{assert.equal(availableBankSpace(110),10);assert.equal(availableBankSpace(120),0);assert.equal(availableBankSpace(60),60);});
