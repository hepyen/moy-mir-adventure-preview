import fs from 'node:fs';import ts from 'typescript';import assert from 'node:assert/strict';
const power=ts.transpileModule(fs.readFileSync('src/legacyWorld/runner/actionPower.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;const powerUrl='data:text/javascript;base64,'+Buffer.from(power).toString('base64');
const js=ts.transpileModule(fs.readFileSync('src/legacyWorld/runner/actionEngine.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText.replace('./actionPower',powerUrl);
const {createStage,tick,emptyInput,W,H,applyPower,stages,stepMazeShots,mazeWaypoint,breakoutPower,damageBrick,trapActive,trapWarning,stageName}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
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
 // test full platform route with collision, no bypass/teleport; hazards separately tested.
 s.hazards=[];s.traps=[];
 for(const p of s.walls.slice(1)){const target=p.x+p.w/2;const dir=Math.sign(target-s.player.x);const jumpAt=Math.min(Math.abs(target-s.player.x),80); // move toward platform edge first where necessary
  const support=s.walls.find(b=>Math.abs(s.player.y+20-b.y)<2&&s.player.x>b.x-12&&s.player.x<b.x+b.w+12);assert(support);
  const from=Math.max(support.x+16,Math.min(support.x+support.w-16,target-dir*110));for(let i=0;i<500&&Math.abs(s.player.x-from)>2;i++)tick(s,dt,{...emptyInput(),x:Math.sign(from-s.player.x)},rng);
  tick(s,dt,{...emptyInput(),jump:true,x:dir},rng);
  for(let i=0;i<250&&!s.grounded&&!s.stageDone;i++){const dx=target-s.player.x;tick(s,dt,{...emptyInput(),x:Math.abs(dx)<2?0:Math.sign(dx)},rng)}
  assert(s.grounded||s.stageDone,'not grounded');assert(Math.abs(s.player.y+20-p.y)<2||s.stageDone,'missed platform '+level+' '+JSON.stringify(p)+' '+JSON.stringify(s.player));
 }
 assert(s.stageDone,'factory '+level+' '+s.collected);console.log('PASS factory route stage',level,s.collected,s.time.toFixed(1));
}
for(let level=1;level<=12;level++){
 const s=createStage('orbit',level,3,0,rng);
 // Controller prioritizes bonuses and predicts collisions 0.6 seconds ahead.
 let target={...s.player};
 for(let i=0;i<120*(s.limit+1)&&!s.stageDone&&!s.lost;i++){
  if(i%8===0){
   const slow=s.bonus.slow>0?.48:1,fall=(145+level*13*.72+s.time*1.8*.72)*slow;
   const picks=s.items.filter(p=>!p.taken&&p.y>15&&p.y<s.height-25).map(p=>({p,x:p.x,y:Math.min(s.height-40,p.y+fall*.28),weight:p.power?(p.power==='heart'&&s.lives===3?0.8:1.9):1}));
   const options=[...picks,{x:s.player.x,y:s.player.y,weight:.05},{x:70,y:470,weight:.08},{x:s.width-70,y:470,weight:.08},{x:s.width/2,y:520,weight:.08}];
   let best=-Infinity;
   for(const q of options){const dist=Math.hypot(s.player.x-q.x,s.player.y-q.y),travel=Math.min(.65,dist/290);let risk=0;
    for(const h of s.hazards)for(let t=.08;t<=.65;t+=.08){const k=Math.min(1,290*t/Math.max(1,dist)),px=s.player.x+(q.x-s.player.x)*k,py=s.player.y+(q.y-s.player.y)*k,distH=Math.hypot(px-(h.x+h.vx*t*slow),py-(h.y+h.vy*t*slow));if(distH<h.r+27)risk+=s.bonus.shield>t?0:1.5;else if(distH<h.r+55)risk+=.12}
    const value=q.weight*2-dist/280-risk-travel*.1;if(value>best){best=value;target={x:q.x,y:q.y}}
   }
  }
  tick(s,dt,{...emptyInput(),target},rng)
 }
 assert(s.stageDone,'orbit '+level+' '+s.collected+'/'+s.total+' lives '+s.lives);console.log('PASS orbit stage',level,s.collected,s.lives)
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
o.hazards=[{x:100,y:100,homeX:100,homeY:100,vx:0,vy:0,r:20,phase:0}];applyPower(o,'pulse');assert.equal(o.hazards.length,0);assert(o.pulseWave>0);o.lives=2;applyPower(o,'heart');assert.equal(o.lives,3);applyPower(o,'heart');assert.equal(o.lives,3);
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
 const t=createStage(game,8);t.hazards=[];t.traps=[{...t.player,r:23,phase:3,period:4}];assert(trapWarning(t.traps[0],0));assert(trapActive(t.traps[0],0));tick(t,dt,emptyInput(),rng);assert.equal(t.lives,2,game+' electrical damage');
}
const layouts=new Set();for(let level=1;level<=12;level++){const a=createStage('memory',level);layouts.add(a.bricks.map(b=>b.x+','+b.y).join('|'));if(level>=7){const core=a.bricks.find(b=>b.core);assert(core&&core.hp===4);damageBrick(a,core,rng,3);assert.equal(core.hp,1);damageBrick(a,core,rng);assert(a.items.some(i=>i.power==='laser'))}}assert.equal(layouts.size,12);
assert(createStage('repair',12).hazards.some(h=>h.kind===3));assert(createStage('repair',12).traps.length>0);
console.log('PASS 12 distinct brick layouts, 4-hit cores, electric trap damage and factory presses');
