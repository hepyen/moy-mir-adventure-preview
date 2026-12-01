import fs from 'node:fs';import ts from 'typescript';import assert from 'node:assert/strict';
const js=ts.transpileModule(fs.readFileSync('src/legacyWorld/runner/actionEngine.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const {createStage,tick,emptyInput,W,H}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
const dt=1/120;let seed=1234567;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
function go(s,target,max=2000){for(let i=0;i<max&&Math.hypot(s.player.x-target.x,s.player.y-target.y)>6&&!s.lost&&!s.stageDone;i++)tick(s,dt,{...emptyInput(),target},rng)}
// Every randomly generated maze has a route to every battery and exit.
for(let level=1;level<=3;level++)for(let n=0;n<40;n++){const s=createStage('maze',level,3,0,rng),blocked=new Set(s.walls.map(b=>Math.round((b.y-10)/60)*7+Math.round((b.x-10)/60))),seen=new Set([0]),q=[0];while(q.length){const a=q.shift(),x=a%7,y=Math.floor(a/7);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const b=(y+dy)*7+x+dx;if(x+dx>=0&&x+dx<7&&y+dy>=0&&y+dy<9&&!blocked.has(b)&&!seen.has(b)){seen.add(b);q.push(b)}}}assert(seen.has(62));assert(s.items.every(i=>seen.has(Math.round((i.y-40)/60)*7+Math.round((i.x-40)/60))))}
for(let level=1;level<=3;level++){
 const s=createStage('maze',level,3,0,rng);const blocked=new Set(s.walls.map(b=>Math.round((b.y-10)/60)*7+Math.round((b.x-10)/60)));
 // Navigate real collision engine along open grid cells. Patrol damage separately tested.
 s.hazards=[];let pos=0;for(const item of [...s.items,{x:400,y:520}]){const goal=Math.round((item.y-40)/60)*7+Math.round((item.x-40)/60),q=[pos],prev=new Map([[pos,-1]]);while(q.length&&!prev.has(goal)){const a=q.shift(),x=a%7,y=Math.floor(a/7);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const b=(y+dy)*7+x+dx;if(x+dx>=0&&x+dx<7&&y+dy>=0&&y+dy<9&&!blocked.has(b)&&!prev.has(b)){prev.set(b,a);q.push(b)}}}const path=[];for(let a=goal;a!==pos;a=prev.get(a))path.unshift(a);for(const a of path)go(s,{x:40+a%7*60,y:40+Math.floor(a/7)*60});pos=goal}
 assert(s.stageDone,'maze '+level);console.log('PASS maze navigation stage',level,s.time.toFixed(1),s.collected);
}
for(let level=1;level<=3;level++){
 const s=createStage('repair',level,3,0,rng);
 // test full platform route with collision, no bypass/teleport; hazards separately tested.
 s.hazards=[];
 for(const p of s.walls.slice(1)){const target=p.x+p.w/2;const dir=Math.sign(target-s.player.x);const jumpAt=Math.min(Math.abs(target-s.player.x),80); // move toward platform edge first where necessary
  const support=s.walls.find(b=>Math.abs(s.player.y+20-b.y)<2&&s.player.x>b.x-12&&s.player.x<b.x+b.w+12);assert(support);
  const from=Math.max(support.x+16,Math.min(support.x+support.w-16,target-dir*110));for(let i=0;i<500&&Math.abs(s.player.x-from)>2;i++)tick(s,dt,{...emptyInput(),x:Math.sign(from-s.player.x)},rng);
  tick(s,dt,{...emptyInput(),jump:true,x:dir},rng);
  for(let i=0;i<250&&!s.grounded&&!s.stageDone;i++){const dx=target-s.player.x;tick(s,dt,{...emptyInput(),x:Math.abs(dx)<2?0:Math.sign(dx)},rng)}
  assert(s.grounded||s.stageDone,'not grounded');assert(Math.abs(s.player.y+20-p.y)<2||s.stageDone,'missed platform '+level+' '+JSON.stringify(p)+' '+JSON.stringify(s.player));
 }
 assert(s.stageDone,'factory '+level+' '+s.collected);console.log('PASS factory route stage',level,s.collected,s.time.toFixed(1));
}
for(let level=1;level<=3;level++){
 const s=createStage('orbit',level,3,0,rng);
 for(let i=0;i<3100&&!s.stageDone&&!s.lost;i++){const candidates=s.items.filter(i=>!i.taken&&i.y>45&&i.y<s.height-25).sort((a,b)=>Math.hypot(s.player.x-a.x,s.player.y-a.y)-Math.hypot(s.player.x-b.x,s.player.y-b.y));let target=candidates[0]?{x:candidates[0].x,y:candidates[0].y+10}:{x:s.width/2,y:s.height-110};const risk=s.hazards.find(h=>Math.hypot(s.player.x-h.x,s.player.y-h.y)<h.r+58&&h.y<s.player.y+20);if(risk)target={x:Math.max(28,Math.min(s.width-28,s.player.x+(s.player.x<risk.x?-110:110))),y:Math.max(55,s.player.y-40)};tick(s,dt,{...emptyInput(),target},rng)}
 assert(s.stageDone,'orbit '+level+' '+s.collected+'/'+s.total+' lives '+s.lives);console.log('PASS orbit stage',level,s.collected,s.lives)
}
for(let level=1;level<=3;level++){
 const s=createStage('memory',level,3,0,rng);tick(s,dt,{...emptyInput(),action:true},rng);assert(s.launched);
 // Follow projected landing point; vary paddle impact to steer the ball.
 for(let i=0;i<120*360&&!s.stageDone&&!s.lost;i++){let x=s.ball.x;const v=s.ballV;if(v.y>0){const t=(s.height-63-s.ball.y)/v.y;let q=(s.ball.x+v.x*Math.max(0,t)-8)%(2*(s.width-16));if(q<0)q+=2*(s.width-16);x=8+(q>s.width-16?2*(s.width-16)-q:q);const b=s.bricks.filter(b=>b.hp>0).sort((a,b)=>b.y-a.y)[0];if(b){const desired=Math.atan2(b.x+b.w/2-x,s.height-63-b.y);x-=Math.max(-.83,Math.min(.83,desired/1.05))*s.paddle/2}}
 tick(s,dt,{...emptyInput(),target:{x,y:s.height-55},action:!s.launched},rng)}
 assert(s.stageDone,'breakout '+level+' remaining '+s.bricks.filter(b=>b.hp>0).length);console.log('PASS breakout stage',level,s.collected,s.time.toFixed(1))
}
let s=createStage('maze',1,3,0,rng);s.hazards=[{...s.player,homeX:s.player.x,homeY:s.player.y,vx:0,vy:0,r:17,phase:0}];for(let i=0;i<650;i++)tick(s,dt,emptyInput(),rng);assert(s.lost&&s.lives===0);console.log('PASS collision and three lives; 120 reachable mazes');
