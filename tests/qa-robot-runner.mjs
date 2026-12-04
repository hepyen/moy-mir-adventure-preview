import fs from 'node:fs';import ts from 'typescript';import assert from 'node:assert/strict';
async function load(path){const js=ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;return import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))}
const {newRun,jump,fastFall,step,jumpPower,jumpBonus,DURATION,PLAYER_X,GROUND}=await load('src/legacyWorld/runner/engine.ts');
let s=newRun();assert(jump(s));assert(!jump(s));let max=0;for(let i=0;i<120;i++){step(s,1/120,()=>.5);max=Math.max(max,s.y)}assert(max>110&&max<140);assert.equal(s.y,0);
s=newRun();s.coins=4;s.tokens.push({x:PLAYER_X+1,y:GROUND-30,taken:false});step(s,1/120,()=>.5);assert.equal(s.coins,5);assert(s.boost>0);jump(s);assert.equal(s.vy,jumpPower(5));assert(jumpPower(6)>jumpPower(5));assert(jumpBonus(30)>jumpBonus(5));
s=newRun();s.platforms.push({x:PLAYER_X-20,w:400,h:70});s.y=90;s.vy=-80;s.grounded=false;for(let i=0;i<60&&!s.grounded;i++)step(s,1/120,()=>.5);assert.equal(s.y,70);assert(s.grounded);assert(jump(s));assert(s.vy>0);console.log('PASS landing, running on platform, jump from platform');
s=newRun();let lastSpeed=0,heights=new Set(),platformCount=0;for(let i=0;i<120*(DURATION+1)&&!s.done;i++){const o=s.obstacles.find(o=>!o.hit&&o.bottom===undefined&&o.x+o.w>PLAYER_X&&o.x-PLAYER_X<s.speed*.28);if(o&&s.grounded)jump(s);step(s,1/120,()=>.5);assert(s.baseSpeed>=lastSpeed);lastSpeed=s.baseSpeed;for(const c of s.tokens){heights.add(Math.round(c.y));for(const o of [...s.obstacles,...s.platforms])assert(c.x<o.x-10||c.x>o.x+o.w+10,'coin on structure')}platformCount=Math.max(platformCount,s.platforms.length)}
assert.equal(s.won,true);assert.equal(s.time,DURATION);assert(heights.size>10);assert(platformCount>0);assert(s.baseSpeed>490);console.log('PASS clear lanes, varying heights, accelerating 200s, platforms',s.score,s.coins,heights.size);
s=newRun();for(let i=0;i<120*DURATION&&!s.done;i++)step(s,1/120,()=>.5);assert.equal(s.hearts,0);assert.equal(s.won,false);
const {maze,move,repair,flip,newOrbit,orbitStep,N,GAMES}=await load('src/legacyWorld/runner/arcadeEngine.ts');
assert.equal(GAMES.length,5);for(let k=0;k<100;k++){const m=maze(),seen=new Set([0]),q=[0];while(q.length){const p=q.shift();for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const t=move(m.cells,p,dx,dy);if(!seen.has(t)){seen.add(t);q.push(t)}}}assert(seen.has(N*N-1));assert.equal(new Set(m.keys).size,3);assert(m.keys.every(x=>seen.has(x)));let r=repair();assert(!r.cells.every(Boolean));for(const i of r.moves)r.cells=flip(r.cells,i);assert(r.cells.every(Boolean))}
let o=newOrbit();for(let i=0;i<1200&&!o.done;i++){const incoming=o.objects.find(x=>x.gem&&x.y>.55);if(incoming)o.lane=incoming.lane;orbitStep(o,.05,()=>.5)}assert(o.gems>0);assert(o.lives>0);assert(o.done);console.log('PASS 100 solvable mazes and repair puzzles; orbit collection and survival');

s=newRun();jump(s,true);for(let i=0;i<20;i++)step(s,1/120,()=>.5);assert(jump(s,true));assert(!jump(s,true));assert(fastFall(s)&&s.vy<0);
const {beginGesture,moveGesture,isTap}=await load('src/legacyWorld/runner/touchControl.ts');
let g=beginGesture(1,{x:40,y:120},{x:50,y:50},0);assert(isTap(g,100));let a=moveGesture(g,{x:100,y:120});assert.equal(a.axis,1);assert(!isTap(g,100));a=moveGesture(g,{x:100,y:30});assert(a.jump);assert(!moveGesture(g,{x:100,y:10}).jump);
console.log('PASS runner double jump, fast fall and gesture classification');


s=newRun();s.tokens.push({x:PLAYER_X+1,y:GROUND-30,taken:false,power:'shield'});step(s,1/120,()=>.5);assert(s.shield>7.9&&s.events.includes('shield'));s.obstacles.push({x:PLAYER_X,w:35,h:50,kind:0,hit:false});step(s,1/120,()=>.5);assert.equal(s.hearts,3);assert.equal(s.shield,0);
s=newRun();s.tokens.push({x:PLAYER_X+1,y:GROUND-30,taken:false,power:'magnet'});step(s,1/120,()=>.5);assert(s.magnet>9.9);s.tokens=[{x:PLAYER_X+85,y:GROUND-90,taken:false}];let x=s.tokens[0].x;step(s,1/120,()=>.5);assert(s.tokens[0].x<x-s.speed/120);
s=newRun();s.hearts=2;s.tokens.push({x:PLAYER_X+1,y:GROUND-30,taken:false,power:'heart'});step(s,1/120,()=>.5);assert.equal(s.hearts,3);assert(s.events.includes('heart'));
s=newRun();s.tokens.push({x:PLAYER_X+1,y:GROUND-30,taken:false,power:'pulse'});s.obstacles.push({x:300,w:35,h:50,kind:0,hit:false});step(s,1/120,()=>.5);assert(s.pulse>0&&s.extra>=100&&!s.obstacles.some(o=>o.x<640));
s=newRun();s.tokens.push({x:PLAYER_X+1,y:GROUND-30,taken:false,power:'slow'});step(s,1/120,()=>.5);step(s,1/120,()=>.5);assert(s.slow>6.9&&s.speed<s.baseSpeed*.65);
console.log('PASS five visible runner pickups, collision protection, magnet, pulse and slowdown');

const {arcadeReward}=await load('src/legacyWorld/runner/arcadeRewards.ts');
assert.equal(arcadeReward(9),0);assert.equal(arcadeReward(10),1);assert.equal(arcadeReward(74165),7416);assert.equal(arcadeReward(20000),2000);assert.equal(arcadeReward(-1),0);console.log('PASS new reward ratio and integer rounding');

// Overhead drone must be harmless on ground and dangerous during a jump.
s=newRun();s.obstacles=[{x:PLAYER_X,w:65,h:35,kind:3,bottom:112,hit:false}];step(s,1/120,()=>.5);assert.equal(s.hearts,3);
s=newRun();s.y=75;s.grounded=false;s.obstacles=[{x:PLAYER_X,w:65,h:35,kind:3,bottom:112,hit:false}];step(s,1/120,()=>.5);assert.equal(s.hearts,2);
assert.equal(DURATION,200);console.log('PASS overhead drone collision and 200-second campaign');

s=newRun(true);s.tokens=[{x:PLAYER_X+1,y:GROUND-30,taken:false,power:'heart'}];step(s,1/120,()=>.5);assert.equal(s.hearts,4);
s.tokens.push({x:PLAYER_X+1,y:GROUND-30,taken:false,power:'heart'});step(s,1/120,()=>.5);assert.equal(s.hearts,5);
s.time=199.98;s.shield=500;for(let i=0;i<120*100&&!s.done;i++){if(s.grounded&&s.obstacles.some(o=>o.bottom===undefined&&!o.hit&&o.x-PLAYER_X<s.speed*.3&&o.x+o.w>PLAYER_X))jump(s);step(s,1/120,()=>.5);if(!s.shield)s.shield=500}
assert(!s.done&&s.time>299&&s.baseSpeed>500&&s.score>1000);
console.log('PASS endless runner beyond 200 seconds, rising speed, heart stock 3→4→5');
const {arcadeClaims}=await load('src/legacyWorld/runner/arcadeRewards.ts');const id='02ea6d6a-4f13-4c63-ab8f-ffffffffffff',claims=arcadeClaims(id,305123);assert.deepEqual(claims.map(x=>x.score),[150000,150000,5123]);assert.equal(new Set(claims.map(x=>x.id)).size,3);assert(claims.every(x=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(x.id)));assert.deepEqual(arcadeClaims(id,305123),claims);console.log('PASS marathon score ledger chunking and idempotent IDs');

const {runnerVault}=await load('src/legacyWorld/runner/engine.ts');s=newRun(true);s.charge=60;assert(runnerVault(s)&&s.charge===10&&s.invulnerable>0);assert(!runnerVault(s));s.y=100;s.vy=-250;s.grounded=false;s.hold=true;step(s,1/120,()=>.5);assert(s.vy>=-155&&s.glideFuel<1.15);s.tokens=[{x:PLAYER_X+1,y:GROUND-s.y-30,taken:false,route:true}];step(s,1/120,()=>.5);assert(s.chain===1&&s.charge>=22);console.log('PASS runner charged vault, glide and route coin chain');
