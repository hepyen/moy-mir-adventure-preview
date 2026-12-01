import fs from 'node:fs';import ts from 'typescript';import assert from 'node:assert/strict';
const src=fs.readFileSync('src/legacyWorld/runner/engine.ts','utf8');
const js=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const {newRun,jump,step,DURATION,PLAYER_X,GROUND}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
let s=newRun();assert(jump(s));assert(!jump(s));let max=0;for(let i=0;i<120;i++){step(s,1/120,()=>.5);max=Math.max(max,s.y)}assert(max>110&&max<140);assert.equal(s.y,0);
s=newRun();for(let i=0;i<120*90&&!s.done;i++)step(s,1/120,()=>.5);assert.equal(s.hearts,0);assert.equal(s.won,false);assert(s.time<20);
s=newRun();s.coins=4;s.tokens.push({x:PLAYER_X+1,y:GROUND-30,taken:false});step(s,1/120,()=>.5);assert.equal(s.coins,5);assert(s.boost>7.9);jump(s);assert.equal(s.vy,735);
s=newRun();let cleared=0;for(let i=0;i<120*91&&!s.done;i++){const o=s.obstacles.find(o=>!o.hit&&o.x+o.w>PLAYER_X&&o.x-PLAYER_X<s.speed*.29);if(o&&s.y<=.01)jump(s);step(s,1/120,()=>.5);if(s.hearts<3)throw Error('Timing test collision at '+s.time);cleared++}assert.equal(s.won,true);assert.equal(s.time,DURATION);assert(s.coins>10);assert(s.speed>490);assert(s.score>1000);
console.log('PASS: 3 hits, jump, no midair double jump, coin boost, speed ramp, complete 90s challenge, score',s.score,s.coins,cleared);
