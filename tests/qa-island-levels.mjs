import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import assert from 'node:assert/strict'
const server=spawn('./node_modules/.bin/vite',['--mode','android','--host','127.0.0.1','--port','5200','--strictPort'],{stdio:'ignore'});let browser;const url='http://127.0.0.1:5200/tests/fixtures/islands/islands.html'
try{
 for(let i=0;i<60;i++){try{if((await fetch(url)).ok)break}catch{}await new Promise(r=>setTimeout(r,150))}
 browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--disable-gpu','--no-sandbox']})
 const p=await browser.newPage({viewport:{width:852,height:393},isMobile:true,hasTouch:true});await p.goto(url)
 const result=await p.evaluate(async()=>{
  const {make,update,objectivesMet}=await import('/src/legacyWorld/runner/SevenIslands.tsx')
  const {ROUTES,platformPose,FLOOR}=await import('/src/legacyWorld/runner/islandLevels.ts')
  const errors=[],ok=(v,label)=>{if(!v)errors.push(label)},step=(g,n=1,axis=0,jump=false,hero=3,hold=true)=>{for(let i=0;i<n;i++)update(g,1/120,axis,jump&&i===0,false,hero,hold)}
  ok(ROUTES.length===56,'56 authored routes')
  ok(new Set(ROUTES.map(r=>r.tiles)).size===56,'all routes distinct')
  const types=new Set(),missions=new Set()
  for(let l=1;l<=56;l++){
   const g=make(l);missions.add(g.route.mission);g.platforms.forEach(p=>types.add(p.terrain))
   ok(g.items.filter(i=>i.kind===1).length===3,'gems '+l)
   ok(g.checkpoints.length>=1,'checkpoint '+l)
   ok(g.items.filter(i=>i.kind===3).length===g.keyTotal,'keys '+l)
   ok(g.platforms.filter(p=>p.terrain==='plate').length===g.plateTotal,'plates '+l)
   if(['keys','switches','arena','boss'].includes(g.route.mission)){ok(!objectivesMet(g),'locked '+l);g.x=g.end;g.y=FLOOR;step(g);ok(!g.done,'cannot skip '+l);g.keys=g.keyTotal;g.plates=g.plateTotal;g.enemies.forEach(e=>e.hp=0);ok(objectivesMet(g),'objective met '+l);step(g);ok(g.done,'exit opens '+l)}
   const grounds=g.platforms.filter(p=>p.h>50&&p.terrain!=='gate'&&p.terrain!=='wind');ok(grounds.some(p=>g.end>=p.x&&g.end<=p.x+p.w),'ground exit '+l)
  }
  ok(types.size>=12,'terrain variety '+types.size);ok(missions.size===6,'mission variety')
  let g=make(4),key=g.items.find(i=>i.kind===3);g.x=key.x;g.y=key.y+24;step(g);ok(g.keys===1&&key.got,'actual key pickup')
  g=make(6);let plate=g.platforms.find(p=>p.terrain==='plate');g.x=plate.x+plate.w/2;g.y=plate.y+10;step(g,4);ok(g.plates===1&&plate.spent,'plate activation')
  g=make(5);let frag=g.platforms.find(p=>p.terrain==='fragile');g.x=frag.x+50;g.y=frag.y-2;g.vy=2;step(g,12);ok(frag.trigger!==undefined,'fragile trigger');step(g,140);ok(frag.spent,'fragile collapse');g.y=700;step(g);ok(!frag.spent&&frag.trigger===undefined,'fragile restored on respawn')
  g=make(2);let spring=g.platforms.find(p=>p.terrain==='spring');g.x=spring.x+spring.w/2;g.y=spring.y-2;g.vy=3;step(g,3);ok(g.vy<-15,'spring launches');step(g,25,0,false,3,false);ok(g.y<spring.y-100,'spring full height')
  g=make(10);let ferry=g.platforms.find(p=>p.terrain==='ferry');g.time=(Math.PI*2-(ferry.offset||0)%(Math.PI*2))/1.35;let pos=platformPose(ferry,g.time);g.x=pos.x+60;g.y=pos.y;g.surface=ferry;g.ground=true;const x=g.x;step(g,45);ok(Math.abs(g.x-x)>10,'ferry carries player')
  g=make(7);let wave=g.chaseX;step(g,120);ok(g.chaseX>wave+150,'chase advances')
  g=make(1);const cp=g.checkpoints[0];g.x=cp.x;g.y=cp.y;step(g);ok(g.checkpoint===cp.x,'checkpoint activates');g.y=700;step(g);ok(g.x===cp.x&&g.hp===2,'checkpoint respawn')
  // An actual uninterrupted play simulation across the opening route (no teleporting).
  g=make(1);let iterations=0
  while(!g.done&&!g.dead&&iterations++<12000){
   const ahead=g.x+26,ground=g.platforms.filter(p=>p.h>50&&p.terrain!=='wind'&&p.terrain!=='gate')
   const next=ground.find(p=>ahead>=p.x&&ahead<p.x+p.w)
   const enemy=g.enemies.find(e=>e.hp>0&&e.x>g.x&&e.x-g.x<85)
   const jump=g.ground&&(!next||next.y<g.y-8||!!enemy)
   step(g,1,1,jump,3,true)
  }
  ok(g.done,'opening route end-to-end x='+Math.round(g.x)+' hp='+g.hp)
  return {errors,types:[...types],missions:[...missions],simulated:g.done}
 })
 console.log(JSON.stringify(result,null,2));assert.deepEqual(result.errors,[])
}finally{await browser?.close();server.kill()}
