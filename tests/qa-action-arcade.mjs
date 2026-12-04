import fs from 'node:fs';import ts from 'typescript';import assert from 'node:assert/strict';
const power=ts.transpileModule(fs.readFileSync('src/legacyWorld/runner/actionPower.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;const powerUrl='data:text/javascript;base64,'+Buffer.from(power).toString('base64');
const js=ts.transpileModule(fs.readFileSync('src/legacyWorld/runner/actionEngine.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText.replace('./actionPower',powerUrl);
const {createStage,advanceArcade,tick,emptyInput,W,H,applyPower,stages,stepMazeShots,mazeWaypoint,breakoutPower,damageBrick,trapActive,trapWarning,stageName}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
const dt=1/120;let seed=1234567;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
function go(s,target,max=2000){for(let i=0;i<max&&Math.hypot(s.player.x-target.x,s.player.y-target.y)>6&&!s.lost&&!s.stageDone;i++)tick(s,dt,{...emptyInput(),target},rng)}
// Every randomly generated maze has a route to every battery and exit.
for(let level=1;level<=12;level++)for(let n=0;n<100;n++){const s=createStage('maze',level,3,0,rng),blocked=new Set([...s.guardCells,...s.walls.map(b=>Math.round((b.y-10)/60)*7+Math.round((b.x-10)/60))]),seen=new Set([0]),q=[0];while(q.length){const a=q.shift(),x=a%7,y=Math.floor(a/7);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const b=(y+dy)*7+x+dx;if(x+dx>=0&&x+dx<7&&y+dy>=0&&y+dy<9&&!blocked.has(b)&&!seen.has(b)){seen.add(b);q.push(b)}}}assert(seen.has(62));assert(s.items.filter(i=>!i.power).every(i=>seen.has(Math.round((i.y-40)/60)*7+Math.round((i.x-40)/60))))}
for(let level=1;level<=12;level++){
 const s=createStage('maze',level,3,0,rng);const blocked=new Set([...s.guardCells,...s.walls.map(b=>Math.round((b.y-10)/60)*7+Math.round((b.x-10)/60))]);
 // Navigate real collision engine along safe grid cells. Patrol and trap damage separately tested.
 s.hazards=[];s.traps=[];
 let pos=0;for(const item of [...s.items.filter(i=>!i.power),{x:400,y:520}]){const goal=Math.round((item.y-40)/60)*7+Math.round((item.x-40)/60),q=[pos],prev=new Map([[pos,-1]]);while(q.length&&!prev.has(goal)){const a=q.shift(),x=a%7,y=Math.floor(a/7);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const b=(y+dy)*7+x+dx;if(x+dx>=0&&x+dx<7&&y+dy>=0&&y+dy<9&&!blocked.has(b)&&!prev.has(b)){prev.set(b,a);q.push(b)}}}const path=[];for(let a=goal;a!==pos;a=prev.get(a))path.unshift(a);for(const a of path)go(s,{x:40+a%7*60,y:40+Math.floor(a/7)*60});pos=goal}
 assert(s.stageDone,'maze '+level);console.log('PASS maze navigation stage',level,s.time.toFixed(1),s.collected);
}
for(let level=1;level<=12;level++){
 const s=createStage('repair',level,3,0,rng);
 // Geometry pass: disable damage separately, but use actual jumps, belts, collisions and collection.
 s.hazards=[];s.traps=[];s.factory.enemies=[];s.factory.bossHp=0;
 const floors=s.walls.filter(b=>b.y===420).sort((a,b)=>a.x-b.x);let floor=0;
 for(let i=0;i<120*90&&!s.stageDone&&!s.lost;i++){
  const p=s.player;
  while(floor+1<floors.length&&p.x>=floors[floor+1].x+12)floor++;
  const b=floors[floor],next=floors[floor+1],gap=next?next.x-b.x-b.w:0;
  let jump=false;
  if(gap>0&&s.grounded&&p.x>=b.x+b.w-20&&p.x<next.x)jump=true;
  if(!s.grounded&&!s.airJump&&s.vy>10&&gap>=140&&p.x<next.x+20)jump=true;
  tick(s,dt,{...emptyInput(),x:1,jump},rng)
 }
 assert(s.stageDone,'factory '+level+' '+s.collected+'/'+s.total+' x '+s.player.x+' lives '+s.lives);
 console.log('PASS factory route stage',level,s.collected,s.time.toFixed(1));
}
for(let level=1;level<=12;level++){
 const s=createStage('orbit',level,3,0,rng);
 // Controller prioritizes bonuses and predicts collisions 0.6 seconds ahead.
 let target={...s.player};
 for(let i=0;i<120*(s.limit+26)&&!s.stageDone&&!s.lost;i++){
  if(i%8===0){
   const slow=s.bonus.slow>0?.48:1,fall=(145+level*13*.72+s.time*1.8*.72)*slow;
   const picks=s.items.filter(p=>!p.taken&&p.y>15&&p.y<s.height-25).map(p=>({p,x:p.x,y:Math.min(s.height-40,p.y+fall*.28),weight:p.power?(p.power==='heart'&&s.lives===3?0.8:1.9):1}));
   const boss=s.orbitCombat.ships.find(e=>e.kind==='boss');const bx=boss?boss.homeX+Math.sin((boss.age+.68)*.85+boss.phase)*125:0;const attack=boss&&s.collected>=s.total?[{x:bx,y:430,weight:4},{x:bx-35,y:480,weight:3.7},{x:bx+35,y:480,weight:3.7}]:[];const options=[...attack,...picks,{x:s.player.x,y:s.player.y,weight:.05},{x:70,y:470,weight:.08},{x:s.width-70,y:470,weight:.08},{x:s.width/2,y:520,weight:.08}];
   let best=-Infinity;
   for(const q of options){const dist=Math.hypot(s.player.x-q.x,s.player.y-q.y),travel=Math.min(.65,dist/290);let risk=0;
    for(const h of s.hazards)for(let t=.08;t<=.65;t+=.08){const k=Math.min(1,290*t/Math.max(1,dist)),px=s.player.x+(q.x-s.player.x)*k,py=s.player.y+(q.y-s.player.y)*k,distH=Math.hypot(px-(h.x+h.vx*t*slow),py-(h.y+h.vy*t*slow));if(distH<h.r+27)risk+=s.bonus.shield>t?0:1.5;else if(distH<h.r+55)risk+=.12}
    for(const h of s.orbitCombat.shots.filter(h=>h.enemy))for(let t=.08;t<=.65;t+=.08){const k=Math.min(1,290*t/Math.max(1,dist)),px=s.player.x+(q.x-s.player.x)*k,py=s.player.y+(q.y-s.player.y)*k;if(Math.hypot(px-h.x-h.vx*t*slow,py-h.y-h.vy*t*slow)<28)risk+=s.bonus.shield>t?0:2}const value=q.weight*2-dist/280-risk-travel*.1;if(value>best){best=value;target={x:q.x,y:q.y}}
   }
  }
  tick(s,dt,{...emptyInput(),target},rng)
 }
 assert(s.stageDone,'orbit '+level+' '+s.collected+'/'+s.total+' lives '+s.lives+' boss '+s.orbitCombat.bossHp);console.log('PASS orbit stage',level,s.collected,s.lives)
}
for(let level=1;level<=12;level++){
 const s=createStage('memory',level,3,0,rng);tick(s,dt,{...emptyInput(),action:true},rng);assert(s.launched);
 // Follow projected landing point; vary paddle impact to steer the ball.
 for(let i=0;i<120*360&&!s.stageDone&&!s.lost;i++){let x=s.ball.x;const v=s.ballV;if(v.y>0){const t=(s.height-63-s.ball.y)/v.y;let q=(s.ball.x+v.x*Math.max(0,t)-8)%(2*(s.width-16));if(q<0)q+=2*(s.width-16);x=8+(q>s.width-16?2*(s.width-16)-q:q);const b=s.bricks.filter(b=>b.hp>0).sort((a,b)=>b.y-a.y)[0];if(b){const desired=Math.atan2(b.x+b.w/2-x,s.height-63-b.y);x-=Math.max(-.83,Math.min(.83,desired/1.05))*s.paddle/2}}
 tick(s,dt,{...emptyInput(),target:{x,y:s.height-55},action:!s.launched},rng)}
 assert(s.stageDone,'breakout '+level+' remaining '+s.bricks.filter(b=>b.hp>0).length);console.log('PASS breakout stage',level,s.collected,s.time.toFixed(1))
}
let s=createStage('maze',1,3,0,rng);s.hazards=[{...s.player,homeX:s.player.x,homeY:s.player.y,vx:0,vy:0,r:17,phase:0}];for(let i=0;i<1200;i++)tick(s,dt,emptyInput(),rng);assert(s.lost&&s.lives===0);console.log('PASS collision and three lives; 1200 reachable mazes');

let o=createStage('orbit',1);o.hazards=[{...o.player,homeX:o.player.x,homeY:o.player.y,vx:0,vy:0,r:20,phase:0}];applyPower(o,'shield');tick(o,dt,emptyInput());assert.equal(o.lives,3);assert.equal(o.hazards.length,0);
o.hazards=[{x:100,y:100,homeX:100,homeY:100,vx:0,vy:0,r:20,phase:0}];applyPower(o,'pulse');assert.equal(o.hazards.length,0);assert(o.pulseWave>0);o.lives=2;applyPower(o,'heart');assert.equal(o.lives,3);applyPower(o,'heart');assert.equal(o.lives,4);
o.items=[{x:o.player.x+100,y:o.player.y,taken:false}];applyPower(o,'magnet');let start=o.items[0].x;for(let i=0;i<30;i++)tick(o,dt,emptyInput());assert(o.items.length===0||o.items[0].x<start-40);
o=createStage('orbit',1);o.next=100;o.nextBonus=100;o.hazards=[{x:50,y:50,homeX:50,homeY:50,vx:0,vy:100,r:15,phase:0}];applyPower(o,'slow');for(let i=0;i<120;i++)tick(o,dt,emptyInput());assert(Math.abs(o.hazards[0].y-98)<.1);assert(o.bonus.slow<6.01&&o.bonus.slow>5.99);
o=createStage('orbit',1);o.items=[{...o.player,taken:false,power:'shield'}];o.hazards=[{...o.player,homeX:o.player.x,homeY:o.player.y,vx:0,vy:0,r:20,phase:0}];tick(o,dt,emptyInput());assert(o.bonus.shield>0&&o.lives===3);
let m=createStage('maze',1);m.hazards=[{...m.player,homeX:m.player.x,homeY:m.player.y,vx:0,vy:0,r:12,phase:0}];tick(m,dt,{...emptyInput(),action:true});assert(m.dashTime>2.9&&m.lives===3&&m.dashCooldown>8.9);for(let i=0;i<370;i++)tick(m,dt,emptyInput());assert(m.dashTime===0&&m.dashCooldown>0);
console.log('PASS all five power-ups, same-frame shield, phase escape and cooldown');

// Ricochet, projectile expiry and phase immunity.
const pulse=(x,y,vx,vy,bounces=2)=>({x,y,vx,vy,life:4,bounces,trail:[],trailTimer:0});
m=createStage('maze',1);m.walls=[{x:100,y:10,w:60,h:60}];m.hazards=[];m.player={x:300,y:300};m.shots=[pulse(95,40,120,0)];
for(let i=0;i<5;i++)stepMazeShots(m,dt);assert(m.shots[0].vx<0&&m.shots[0].x<=96&&m.shots[0].bounces===1);
m.shots=[pulse(40,40,0,-160,0)];for(let i=0;i<40;i++)stepMazeShots(m,dt);assert.equal(m.shots.length,0);
m.shots=[pulse(300,300,0,0)];stepMazeShots(m,dt);assert.equal(m.lives,2);assert.equal(m.shots.length,0);
m.dashTime=3;m.shots=[pulse(300,300,0,0)];stepMazeShots(m,dt);assert.equal(m.lives,2);assert.equal(m.shots.length,0);
m=createStage('maze',4);m.walls=[];m.player={x:100,y:100};m.hazards=[{x:180,y:100,homeX:180,homeY:100,vx:0,vy:0,r:12,phase:0,patrol:[3,4],fireDelay:.01}];
for(let i=0;i<30;i++)tick(m,dt,emptyInput(),rng);assert(m.hazards[0].warning>0&&m.shots.length===0);for(let i=0;i<75;i++)tick(m,dt,emptyInput(),rng);assert(m.shots.length>0);
console.log('PASS guard warning, actual shots, wall bounce, expiry and phase immunity');
// Tap navigation from arbitrary reachable corridor, across corners.
for(let level=1;level<=12;level++)for(let n=0;n<12;n++){
 const a=createStage('maze',level,3,0,rng);a.hazards=[];a.traps=[];a.limit=300;a.player.x+=9;a.player.y+=7;
 for(const target of [...a.items.filter(i=>!i.power),{x:400,y:520}]){
  for(let i=0;i<120*35&&!a.stageDone&&Math.hypot(a.player.x-target.x,a.player.y-target.y)>5;i++)tick(a,dt,{...emptyInput(),target,route:true},rng);
  assert(a.stageDone||Math.hypot(a.player.x-target.x,a.player.y-target.y)<=5,'tap route '+level+' '+JSON.stringify(a.player)+' '+JSON.stringify(target));
 }
 assert(a.stageDone)
}
console.log('PASS 144 tap-navigation routes through all objectives');
let f=createStage('repair',1);f.hazards=[];tick(f,dt,{...emptyInput(),jump:true});for(let i=0;i<20;i++)tick(f,dt,emptyInput());tick(f,dt,{...emptyInput(),jump:true});assert(f.airJump&&f.vy<0);const vy=f.vy;tick(f,dt,{...emptyInput(),jump:true});assert(f.vy>vy);
console.log('PASS double jump cannot repeat indefinitely');

m=createStage('maze',3);m.hazards=[];m.dashCooldown=7;m.collected=2;m.items=[{...m.player,taken:false}];tick(m,dt,emptyInput());assert.equal(m.dashCooldown,0);assert(m.events.includes('phase'));
f=createStage('repair',1);f.hazards=[];f.collected=2;f.items=[{...f.player,taken:false}];tick(f,dt,emptyInput());assert(f.bonus.shield>4.9);assert(f.events.includes('checkpoint')&&f.events.includes('shield'));
o=createStage('orbit',1);o.next=100;o.nextBonus=100;o.hazards=[{x:o.player.x+48,y:o.player.y,homeX:0,homeY:0,vx:0,vy:0,r:20,phase:0}];tick(o,dt,emptyInput());assert.equal(o.nearMisses,1);assert(o.events.includes('near'));const score=o.score;tick(o,dt,emptyInput());assert.equal(o.score,score);
let br=createStage('memory',1);br.launched=true;br.combo=4;br.comboTime=4;br.ball={x:br.bricks[0].x+20,y:br.bricks[0].y+br.bricks[0].h+7};br.ballV={x:0,y:-200};tick(br,dt,emptyInput());assert(br.events.includes('brick')&&br.events.includes('combo'));
console.log('PASS phase recharge, factory shield, near miss and brick combo');

let k=createStage('memory',2);breakoutPower(k,'wide');assert(k.paddle===180&&k.wide===12);breakoutPower(k,'big');assert(k.bonus.big===12);const block=k.bricks.find(b=>b.hp===2);damageBrick(k,block,()=>.5,2);assert.equal(block.hp,0);breakoutPower(k,'laser');assert(k.bonus.laser===9);let old=k.bricks.reduce((n,b)=>n+b.hp,0);tick(k,dt,emptyInput(),()=>.5);assert(k.bricks.reduce((n,b)=>n+b.hp,0)<old);breakoutPower(k,'bomb');assert.equal(k.lives,2);assert(k.events.includes('bomb'));assert(!k.launched);
k=createStage('memory',1);for(let i=0;i<3;i++)damageBrick(k,k.bricks[i],()=>.5);assert(k.items.some(i=>i.power==='wide'));console.log('PASS breakout wider paddle, large ball, dual laser, falling bonuses, bomb');

// New levels and actual traps/core interactions.
for(const game of ['maze','orbit','repair','memory']){assert.equal(stages(game),12);assert.equal(new Set(Array.from({length:12},(_,i)=>stageName(game,i+1))).size,12)}
for(const game of ['maze','repair']){
 const t=createStage(game,8);t.hazards=[];if(t.factory)t.factory.enemies=[];t.traps=[{...t.player,r:23,phase:3,period:4}];assert(trapWarning(t.traps[0],0));assert(trapActive(t.traps[0],0));tick(t,dt,emptyInput(),rng);assert.equal(t.lives,2,game+' electrical damage');
}
const layouts=new Set();for(let level=1;level<=12;level++){const a=createStage('memory',level);layouts.add(a.bricks.map(b=>b.x+','+b.y).join('|'));if(level>=7){const core=a.bricks.find(b=>b.core);assert(core&&core.hp===4);damageBrick(a,core,rng,3);assert.equal(core.hp,1);damageBrick(a,core,rng);assert(a.items.some(i=>i.power==='laser'))}}assert.equal(layouts.size,12);
assert(createStage('repair',12).hazards.some(h=>h.kind===3));assert(createStage('repair',12).traps.length>0);
console.log('PASS 12 distinct brick layouts, 4-hit cores, electric trap damage and factory presses');

// Factory: real collisions, automatic held fire, boss armor cycle, movement and respawn.
for(const level of [4,8,12]){
 const a=createStage('repair',level,3,0,rng),boss=a.factory.enemies.find(e=>e.kind==='boss');
 assert(boss&&a.factory.bossHp===boss.max);
 // Isolated combat arena, real boss shots and real player weapon.
 a.hazards=[];a.traps=[];a.factory.enemies=[boss];a.items=[];a.total=0;a.player={x:boss.homeX-180,y:400};a.checkpoint={...a.player};
 for(let i=0;i<120*2&&!a.lost;i++)tick(a,dt,{...emptyInput(),action:true},rng);
 assert.equal(boss.hp,boss.max,'closed boss armor '+level);
 for(let i=0;i<120*30&&!boss.dead&&!a.lost;i++){
  const incoming=a.factory.shots.find(q=>q.enemy&&q.vx<0&&q.x-a.player.x<100&&q.x>a.player.x&&Math.abs(q.y-a.player.y)<40);
  tick(a,dt,{...emptyInput(),action:true,jump:!!incoming&&a.grounded},rng)
 }
 assert(boss.dead&&!a.lost,'factory boss '+level+' hp '+boss.hp+' lives '+a.lives);
 console.log('PASS factory boss arena',level,a.lives)
}
let fa=createStage('repair',2);fa.hazards=[];fa.traps=[];fa.factory.enemies=[];let belt=fa.walls.find(b=>b.belt);fa.player={x:belt.x+80,y:400};let px=fa.player.x;for(let i=0;i<60;i++)tick(fa,dt,emptyInput(),rng);assert(Math.abs(fa.player.x-px)>20);
fa=createStage('repair',3);fa.hazards=[];fa.traps=[];fa.factory.enemies=[];let lift=fa.walls.find(b=>b.lift);fa.player={x:lift.x+lift.w/2,y:lift.y-20};for(let i=0;i<60;i++)tick(fa,dt,emptyInput(),rng);assert(Math.abs(fa.player.y+20-lift.y)<3);
fa=createStage('repair',1);fa.hazards=[];fa.traps=[];fa.factory.enemies=[];fa.player.y=fa.height+60;fa.grounded=false;tick(fa,dt,emptyInput(),rng);assert.equal(fa.lives,2);assert.deepEqual(fa.player,fa.checkpoint);
console.log('PASS conveyor motion, lift carriage and pit respawn');
// All lanes receive crystals and meteors; homing adjusts both velocity axes.
const seenGems=new Set(),seenRocks=new Set();let homingSeen=false,shipSeen=false;
let oa=createStage('orbit',6);oa.bonus.shield=100;for(let i=0;i<120*19;i++){tick(oa,dt,emptyInput(),rng);for(const q of oa.items)if(!q.power)seenGems.add(Math.min(4,Math.floor(q.x/96)));for(const q of oa.hazards){seenRocks.add(Math.min(4,Math.floor(q.homeX/96)));if(q.homing)homingSeen=true}if(oa.orbitCombat.ships.length)shipSeen=true}
assert.equal(seenGems.size,5);assert.equal(seenRocks.size,5);assert(homingSeen&&shipSeen);
oa=createStage('orbit',6);oa.next=100;oa.nextBonus=100;oa.orbitCombat.nextWave=100;oa.orbitCombat.fire=100;oa.player={x:390,y:480};
const h={x:50,y:200,homeX:50,homeY:200,vx:0,vy:120,r:20,phase:0,homing:true,lock:0,chase:2.4,hp:2};oa.hazards=[h];for(let i=0;i<60;i++)tick(oa,dt,emptyInput(),rng);assert(h.vx>50&&h.vy!==120);
oa.orbitCombat.shots=[{...oa.player,vx:0,vy:0,life:1,enemy:true}];tick(oa,dt,emptyInput(),rng);assert.equal(oa.lives,2);
console.log('PASS all five crystal/meteor lanes, two-axis homing, enemy waves and projectile damage');

{
// Expanded labyrinths: all batteries and terminals must remain reachable, even with guarded routes removed.
for(const level of [2,3,4,8,12,24])for(let n=0;n<40;n++){
 const a=createStage('maze',level,3,0,rng,true),g=a.mazeGrid;
 const cell=(x,y)=>Math.floor((y-10)/g.ch)*g.cols+Math.floor((x-10)/g.cw),blocked=new Set([...a.guardCells,...a.walls.map(b=>cell(b.x+b.w/2,b.y+b.h/2))]),seen=new Set([0]),q=[0];
 while(q.length){const i=q.shift(),x=i%g.cols,y=Math.floor(i/g.cols);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Y=y+dy,j=Y*g.cols+X;if(X>=0&&X<g.cols&&Y>=0&&Y<g.rows&&!blocked.has(j)&&!seen.has(j)){seen.add(j);q.push(j)}}}
 assert(seen.has(g.cols*g.rows-1));assert(a.items.every(i=>seen.has(cell(i.x,i.y))));if(level>=4)assert(g.cols>=9);if(level>=8)assert(g.cols===11)
}
for(const level of [4,8,15]){
 const a=createStage('maze',level,5,0,rng,true);a.hazards=[];a.traps=[];a.mazeBoss=undefined;a.hunter={x:40,y:40,stun:10000,waypoint:null};
 for(const target of [...a.items.filter(i=>!i.power),{x:a.gate.x+a.gate.w/2,y:a.gate.y+a.gate.h/2}]){
  for(let i=0;i<120*70&&!a.stageDone&&Math.hypot(a.player.x-target.x,a.player.y-target.y)>4;i++)tick(a,dt,{...emptyInput(),target,route:true},rng)
  assert(a.stageDone||Math.hypot(a.player.x-target.x,a.player.y-target.y)<=4,'expanded maze tap route '+level)
 }
 assert(a.stageDone&&a.switches===a.switchTotal);
}
let mb=createStage('maze',3,5,0,rng,true);mb.hazards=[];mb.traps=[];mb.collected=mb.total;mb.switches=mb.switchTotal;mb.player={x:mb.mazeBoss.x,y:mb.mazeBoss.y};let original=mb.mazeBoss.hp;
tick(mb,dt,{...emptyInput(),action:true},rng);assert.equal(mb.mazeBoss.hp,original-1);assert(!mb.stageDone);
while(mb.mazeBoss.hp>0){mb.mazeBoss.cooldown=0;mb.dashCooldown=0;tick(mb,dt,{...emptyInput(),action:true},rng)}
assert(mb.stageDone);const mnext=advanceArcade(mb,rng);assert.equal(mnext.lives,5);assert.equal(mnext.level,4);assert(mnext.score>=mb.score);
console.log('PASS 240 expanded mazes, real tap navigation, terminal locks and phase boss, life carryover');
let f=createStage('repair',1,5,0,rng,true);const ferry=f.walls.find(b=>b.ferry);assert(ferry);f.player={x:ferry.x+ferry.w/2,y:ferry.y-20};f.hazards=[];f.traps=[];f.factory.enemies=[];const fx=f.player.x;for(let i=0;i<120;i++)tick(f,dt,emptyInput(),rng);assert(Math.abs(f.player.x-fx)>15);assert(f.grounded&&Math.abs(f.player.y+20-ferry.y)<3);
f.player={x:f.gate.x-15,y:400};f.grounded=true;const oldX=f.player.x,oldWidth=f.worldWidth;tick(f,dt,emptyInput(),rng);assert.equal(f.level,2);assert(f.worldWidth>oldWidth&&f.player.x===oldX&&f.lives===5&&!f.stageDone);
for(let i=0;i<15;i++){f.factory.bossHp=0;f.factory.enemies=[];f.hazards=[];f.traps=[];f.player={x:f.gate.x-15,y:400};f.grounded=true;tick(f,dt,emptyInput(),rng)}
assert(f.level>12&&f.walls.length<65&&f.lives===5&&!f.stageDone);
f.player.y=450;f.grounded=false;tick(f,dt,emptyInput(),rng);assert.equal(f.lives,4);
console.log('PASS real ferry carriage, seamless factory sections beyond 12 and lava damage');
let oo=createStage('orbit',1,5,0,rng,true);oo.next=100;oo.nextBonus=100;oo.orbitCombat.nextWave=100;for(const letter of ['A','B','C','D','E','F']){oo.items.push({...oo.player,taken:false,upgrade:letter});tick(oo,dt,emptyInput(),rng)}
assert.equal(oo.orbitCombat.upgrades.length,6);oo.orbitCombat.fire=0;tick(oo,dt,emptyInput(),rng);assert(oo.orbitCombat.shots.filter(q=>!q.enemy).length>=5);assert(oo.orbitCombat.shots.some(q=>q.vy>0));assert(oo.orbitCombat.shots.some(q=>q.damage===2));oo.orbitCombat.shots.push({...oo.player,vx:0,vy:0,life:1,enemy:true});tick(oo,dt,emptyInput(),rng);assert.equal(oo.lives,4);assert.equal(oo.orbitCombat.upgrades.length,5);assert(!oo.orbitCombat.upgrades.includes('F'));applyPower(oo,'heart');assert.equal(oo.lives,5);assert.equal(oo.orbitCombat.upgrades.length,5);
oo.time=60;oo.orbitCombat.nextBoss=60;tick(oo,dt,emptyInput(),rng);assert(oo.orbitCombat.bossHp>0);oo.time=600;tick(oo,dt,emptyInput(),rng);assert(!oo.stageDone&&!oo.lost&&oo.level>12);console.log('PASS all six actual ship upgrades, stacked weapons, loss of one module and life, endless flight');
let bb=createStage('memory',14,5,1000,rng,true);assert(bb.bricks.some(b=>b.originX!==undefined));breakoutPower(bb,'heart');assert.equal(bb.lives,6);breakoutPower(bb,'wide');const bn=advanceArcade(bb,rng);assert(bn.launched&&bn.lives===6&&bn.wide>0&&bn.paddle===180&&bn.level===15);console.log('PASS endless breakout moving rows, new board automatic launch and carryover');

}

// Complete new endless factory routes using actual jump physics; boss arenas and damage are tested separately.
for(let level=1;level<=12;level++){
 const s=createStage('repair',level,3,0,rng,true);s.hazards=[];s.traps=[];s.factory.enemies=[];s.factory.bossHp=0;
 let floors=s.walls.filter(b=>b.y===420).sort((a,b)=>a.x-b.x),floor=0;
 for(let i=0;i<120*90&&!s.lost&&s.level===level;i++){
  const p=s.player;while(floor+1<floors.length&&p.x>=floors[floor+1].x+12)floor++;
  const b=floors[floor],next=floors[floor+1],gap=next?next.x-b.x-b.w:0;
  let jump=false,dir=1;
  if(gap>0&&s.grounded&&p.x>=b.x+b.w-20&&p.x<next.x)jump=true;
  if(!s.grounded&&!s.airJump&&s.vy>10&&gap>=140&&p.x>b.x+b.w&&p.x<next.x+20)jump=true;
  if(!s.grounded&&gap>0&&p.x>b.x+b.w-22&&p.x<b.x+b.w-4&&s.vy>0&&s.airJump)dir=0;
  tick(s,dt,{...emptyInput(),x:dir,jump},rng)
 }
 assert.equal(s.level,level+1,'new factory route '+level+' x '+s.player.x+' lives '+s.lives);assert(s.lives>0)
}
console.log('PASS actual endless factory route jumps through all 12 new room recipes');

// Live endless orbit difficulty: verify actual spawn cadence without collecting,
// barrier collision, recharge and different boss attack patterns.
{
 const a=createStage('orbit',1,3,0,rng,true);a.bonus.shield=1000;
 let first=0,last=0,drops=0,types=new Set(),maxInFlight=0,old=0;
 for(let i=0;i<120*180;i++){
  a.orbitCombat.nextBoss=1000;a.orbitCombat.nextWave=1000;a.bonus.shield=1000;
  tick(a,dt,emptyInput(),rng);
  const items=a.items.filter(i=>i.power||i.upgrade||i.echo);maxInFlight=Math.max(maxInFlight,items.length);
  if(a.bonusIndex!==old){old=a.bonusIndex;drops++;if(!first)first=a.time;else assert(a.time-last>=8.99);last=a.time;types.add(items.at(-1)?.upgrade?'module':'bonus')}
  // Intentionally don't collect, so the cadence is checked independent of player skill.
 }
 assert(first>=8.99&&first<=9.02&&drops>=12&&drops<=20&&maxInFlight<=1&&types.size===2,JSON.stringify({first,drops,maxInFlight,types:[...types],time:a.time}));
 console.log('PASS rare pickups:',drops,'in 180 seconds; first',first.toFixed(2),'single in flight');
 const b=createStage('orbit',2,3,0,rng,true);b.time=45;b.next=1000;b.nextBonus=1000;b.orbitCombat.nextWave=1000;b.orbitCombat.nextBoss=0;
 tick(b,dt,emptyInput(),rng);const boss=b.orbitCombat.ships.find(e=>e.kind==='boss');assert(boss&&boss.hp>=30&&boss.barrier>=8);const hp=boss.hp,barrier=boss.barrier;
 // Real player projectile collision. Force it to the boss after it enters the field.
 b.player={x:240,y:550};b.orbitCombat.fire=1000;b.bonus.shield=1000;
 for(let i=0;i<120*3;i++)tick(b,dt,emptyInput(),rng);
 const fire=(damage=1)=>{b.orbitCombat.shots.push({x:boss.x,y:boss.y,vx:0,vy:0,life:1,enemy:false,damage});tick(b,dt,emptyInput(),rng)};
 fire();assert.equal(boss.hp,hp);assert.equal(boss.barrier,barrier-1);
 applyPower(b,'pulse');assert.equal(boss.hp,hp);assert(boss.barrier<barrier-1&&!boss.dead);
 while(boss.barrier>0)fire(2);
 assert.equal(boss.hp,hp);fire(2);assert.equal(boss.hp,hp-2);
 const before=boss.barrierDown;for(let i=0;i<Math.ceil((before+.03)*120);i++)tick(b,dt,emptyInput(),rng);assert.equal(boss.barrier,boss.barrierMax);
 const volleySizes=new Set();let prev=boss.volleys;for(let i=0;i<120*14;i++){tick(b,dt,emptyInput(),rng);if(boss.volleys!==prev){prev=boss.volleys;volleySizes.add(b.orbitCombat.shots.filter(q=>q.enemy&&q.life===4-dt).length)}}
 assert(boss.volleys>=3&&volleySizes.size>=2,'varied attacks '+[...volleySizes]);console.log('PASS actual barrier absorption, pulse resistance, recharge and varied boss volleys');
 // Full equipment does not produce a heart every other drop.
 const c=createStage('orbit',1,7,0,rng,true);c.orbitCombat.upgrades=['A','B','C','D','E','F'];c.bonus.shield=1000;c.orbitCombat.nextWave=1000;c.orbitCombat.nextBoss=1000;
 let count=0,hearts=0,prior=0;
 for(let i=0;i<120*180;i++){c.bonus.shield=1000;tick(c,dt,emptyInput(),rng);if(c.bonusIndex!==prior){prior=c.bonusIndex;count++;if(c.items.some(i=>i.power==='heart'))hearts++}}
 assert(hearts<=Math.floor(count/6));console.log('PASS fully upgraded ship: rare hearts',hearts,'of',count);
}

// Tactical controls and clone are tested with the live endless simulation.
{
 const a=createStage('orbit',1,3,0,rng,true);a.next=1000;a.nextBonus=1000;a.orbitCombat.nextWave=1000;a.orbitCombat.nextBoss=1000;
 a.items=[{...a.player,taken:false,echo:true}];a.orbitCombat.fire=0;
 tick(a,dt,emptyInput(),rng);assert(a.orbitCombat.echo>9.9);const shots=a.orbitCombat.shots.filter(q=>!q.enemy);assert(shots.length===2);assert(Math.abs(shots[0].x-shots[1].x)>65);
 a.tactical=100;tick(a,dt,{...emptyInput(),defend:true},rng);assert(a.bonus.shield>3.9&&a.tactical===60);
 a.orbitCombat.shots.push({...a.player,vx:0,vy:0,life:1,enemy:true});tick(a,dt,emptyInput(),rng);assert(a.lives===3);
 a.tactical=100;tick(a,dt,{...emptyInput(),special:true,mode:true},rng);assert(a.focus&&a.tactical===35&&a.orbitCombat.shots.some(q=>q.damage===6));
 for(let i=0;i<120*11;i++)tick(a,dt,emptyInput(),rng);assert(a.orbitCombat.echo===0);
 console.log('PASS clone pickup, synchronized double fire, expiry, shield and ion salvo');
 const m=createStage('maze',3,5,0,rng,true);m.time=16;m.collected=1;m.hazards=[];m.traps=[];m.mazeBoss=undefined;tick(m,dt,emptyInput(),rng);assert(m.hunter);let h=m.hunter;
 for(let i=0;i<120*5;i++)tick(m,dt,emptyInput(),rng);assert(h.waypoint);assert(!m.walls.some(b=>h.x>b.x&&h.x<b.x+b.w&&h.y>b.y&&h.y<b.y+b.h));
 m.tactical=60;tick(m,dt,{...emptyInput(),special:true},rng);assert(m.specialTime>=3.9&&h.stun>5.9&&m.tactical===5);console.log('PASS maze hunter traverses corridors and jammer stuns it');
 const f=createStage('repair',1,3,0,rng,true);f.tactical=100;f.hazards=[];f.factory.enemies=[];tick(f,dt,{...emptyInput(),special:true},rng);assert(f.factory.shots.length===3&&f.tactical===50);
 f.grounded=false;f.player.y=320;tick(f,dt,{...emptyInput(),special:true},rng);assert(f.specialTime>0&&f.tactical===0&&f.invuln>0);console.log('PASS dragon fire burst and midair dash');
 const b=createStage('memory',3,3,0,rng,true);assert(b.bumpers.length===2);b.tactical=80;b.launched=true;b.ball={x:b.player.x,y:b.height-64};b.ballV={x:0,y:300};
 tick(b,dt,{...emptyInput(),special:true},rng);assert(b.aiming&&!b.launched&&b.tactical===25);tick(b,dt,{...emptyInput(),target:{x:b.player.x+100,y:0}},rng);assert(b.aimAngle>.5);tick(b,dt,{...emptyInput(),action:true},rng);assert(b.launched&&!b.aiming&&b.ballV.x>100);console.log('PASS breakout catch, aim and manual relaunch');
}
