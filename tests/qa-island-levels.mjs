import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import assert from 'node:assert/strict'
const server=spawn('./node_modules/.bin/vite',['--mode','android','--host','127.0.0.1','--port','5200','--strictPort'],{stdio:'ignore'});let browser;const url='http://127.0.0.1:5200/tests/fixtures/islands/islands.html'
try{
 for(let i=0;i<60;i++){try{if((await fetch(url)).ok)break}catch{}await new Promise(r=>setTimeout(r,150))}
 browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--disable-gpu','--no-sandbox']})
 const p=await browser.newPage({viewport:{width:852,height:393},isMobile:true,hasTouch:true});await p.goto(url)
 const result=await p.evaluate(async()=>{
  const {make,update,objectivesMet,draw}=await import('/src/legacyWorld/runner/SevenIslands.tsx')
  const {ROUTES,platformPose,FLOOR}=await import('/src/legacyWorld/runner/islandLevels.ts')
  const errors=[],ok=(v,label)=>{if(!v)errors.push(label)},step=(g,n=1,axis=0,jump=false,hero=3,hold=true)=>{for(let i=0;i<n;i++)update(g,1/120,axis,jump&&i===0,false,hero,hold)}
  ok(ROUTES.length===56,'56 authored routes')
  ok(new Set(ROUTES.map(r=>r.tiles)).size===56,'all routes distinct')
  const types=new Set(),missions=new Set(),lengths=[],ratios=[],variants=new Set();let rooms=0,npcs=0,chapters=0;const canvas=document.createElement("canvas");canvas.width=960;canvas.height=540;const ctx=canvas.getContext("2d")
  for(let l=1;l<=56;l++){
   const g=make(l);lengths.push(g.end);ratios.push(g.end/(ROUTES[l-1].tiles.length*100));rooms+=g.items.filter(i=>i.kind===9).length;npcs+=g.npcs.length;chapters+=g.chapters.length;g.enemies.forEach(e=>{if(e.variant)variants.add(e.variant)});ok(g.chapters.length===(l%8===0?2:3),'chapters '+l);ok(g.checkpoints.length>=2,'multiple checkpoints '+l);draw(ctx,g,(l-1)%6);if(l%8===0){g.cam=g.enemies.find(e=>e.boss).x-420;g.chapter=1;draw(ctx,g,0)}missions.add(g.route.mission);g.platforms.forEach(p=>types.add(p.terrain))
   ok(g.items.filter(i=>i.kind===1).length===3,'gems '+l)
   ok(g.checkpoints.length>=1,'checkpoint '+l)
   ok(g.items.filter(i=>i.kind===3).length===g.keyTotal,'keys '+l)
   ok(g.platforms.filter(p=>p.terrain==='plate').length===g.plateTotal,'plates '+l)
   if(['keys','switches','arena','boss'].includes(g.route.mission)){ok(!objectivesMet(g),'locked '+l);g.x=g.end;g.y=FLOOR;step(g);ok(!g.done,'cannot skip '+l);g.keys=g.keyTotal;g.plates=g.plateTotal;g.enemies.forEach(e=>e.hp=0);ok(objectivesMet(g),'objective met '+l);step(g);ok(g.done,'exit opens '+l)}
   const grounds=g.platforms.filter(p=>p.h>50&&p.terrain!=='gate'&&p.terrain!=='wind');ok(grounds.some(p=>g.end>=p.x&&g.end<=p.x+p.w),'ground exit '+l)
  }
  ok(Math.min(...ratios)>1.4,'expanded every stage');ok(variants.size===4,'enemy variants');ok(rooms>10,'bonus rooms');ok(npcs>30,'npcs');ok(types.size>=14,'terrain variety '+types.size);ok(missions.size===6,'mission variety')
  let g=make(4),key=g.items.find(i=>i.kind===3);g.x=key.x;g.y=key.y+24;step(g);ok(g.keys===1&&key.got,'actual key pickup')
  g=make(6);let plate=g.platforms.find(p=>p.terrain==='plate');g.x=plate.x+plate.w/2;g.y=plate.y+10;step(g,4);ok(g.plates===1&&plate.spent,'plate activation')
  g=make(5);let frag=g.platforms.find(p=>p.terrain==='fragile');g.x=frag.x+50;g.y=frag.y-2;g.vy=2;step(g,12);ok(frag.trigger!==undefined,'fragile trigger');step(g,140);ok(frag.spent,'fragile collapse');g.y=700;step(g);ok(!frag.spent&&frag.trigger===undefined,'fragile restored on respawn')
  g=make(2);let spring=g.platforms.find(p=>p.terrain==='spring');g.x=spring.x+spring.w/2;g.y=spring.y-2;g.vy=3;step(g,3);ok(g.vy<-15,'spring launches');step(g,25,0,false,3,false);ok(g.y<spring.y-100,'spring full height')
  g=make(10);let ferry=g.platforms.find(p=>p.terrain==='ferry');g.time=(Math.PI*2-(ferry.offset||0)%(Math.PI*2))/1.35;let pos=platformPose(ferry,g.time);g.x=pos.x+60;g.y=pos.y;g.surface=ferry;g.ground=true;const x=g.x;step(g,45);ok(Math.abs(g.x-x)>10,'ferry carries player')
  g=make(7);let wave=g.chaseX;step(g,120);ok(g.chaseX>wave+130,'chase advances')
  g=make(1);const cp=g.checkpoints[0];g.x=cp.x;g.y=cp.y;step(g);ok(g.checkpoint===cp.x,'checkpoint activates');g.y=700;step(g);ok(g.x===cp.x&&g.hp===2,'checkpoint respawn')
  g=make(1);const block=g.platforms.find(p=>p.terrain==='bonus');g.x=block.x+block.w/2;g.y=block.y+block.h+45;g.vy=-11;g.ground=false;step(g,3);ok(block.spent,'hit bonus block from below');
  g=make(1);const brick=g.platforms.find(p=>p.terrain==='breakable');g.x=brick.x+brick.w/2;g.y=brick.y+brick.h+45;g.vy=-11;g.ground=false;step(g,3);ok(brick.spent,'destroy breakable block');
  g=make(1);const entrance=g.items.find(i=>i.kind===9);g.x=entrance.x;g.y=entrance.y+24;step(g);ok(!!g.room&&entrance.got&&g.roomsFound===1,'bonus room entry');draw(ctx,g,2);const returnX=g.x;step(g,400,1);ok(!g.room&&g.x>=returnX,'bonus room exit');
  g=make(4);const npc=g.npcs.find(n=>n.rescue);g.x=npc.x;g.y=npc.y;step(g);ok(npc.seen&&g.rescued===1,'rescue character');
  g=make(1);const mag=g.items.find(i=>i.kind===5);g.x=mag.x;g.y=mag.y+24;step(g);ok(g.magnet>0,'magnet activated');const coin=g.items.find(i=>i.kind===0&&!i.got);coin.x=g.x+120;coin.y=g.y-24;const coinX=coin.x;step(g,10);ok(coin.x<coinX,'magnet attracts');
  g=make(1);const shell=g.enemies.find(e=>e.variant==='shell');g.x=shell.x;g.y=shell.y-25;g.vy=2;g.ground=false;step(g,4);ok(shell.shell&&shell.hp===1,'shell stomp');
  // An actual uninterrupted play simulation across the opening route (no teleporting).
  g=make(1);let iterations=0
  while(!g.done&&!g.dead&&iterations++<12000){
   if(g.room){step(g,1,1,g.room.ground&&g.room.x>200&&g.room.x<520,3,true);continue}
   const ahead=g.x+18,ground=g.platforms.filter(p=>p.h>50&&p.terrain!=='wind'&&p.terrain!=='gate')
   const next=ground.find(p=>ahead>=p.x&&ahead<p.x+p.w)
   const enemy=g.enemies.find(e=>e.hp>0&&e.x>g.x&&e.x-g.x<85)
   const jump=g.ground&&(!next||next.y<g.y-8||!!enemy)
   step(g,1,1,jump,3,true)
  }
  ok(g.done,'opening route end-to-end x='+Math.round(g.x)+' hp='+g.hp)
  return {errors,types:[...types],missions:[...missions],simulated:g.done,rooms,npcs,chapters,minLength:Math.min(...lengths),maxLength:Math.max(...lengths),meanRatio:ratios.reduce((a,b)=>a+b,0)/ratios.length}
 })
 console.log(JSON.stringify(result,null,2));assert.deepEqual(result.errors,[])
}finally{await browser?.close();server.kill()}
