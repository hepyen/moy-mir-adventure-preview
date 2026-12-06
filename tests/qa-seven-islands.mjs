import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import assert from 'node:assert/strict'
const server=spawn('./node_modules/.bin/vite',['--mode','android','--host','127.0.0.1','--port','5198','--strictPort'],{stdio:'ignore'});let browser;const url='http://127.0.0.1:5198/tests/fixtures/islands/islands.html'
try{
 for(let i=0;i<60;i++){try{if((await fetch(url)).ok)break}catch{}await new Promise(r=>setTimeout(r,150))}
 browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--disable-gpu','--no-sandbox']})
 for(const size of [{width:360,height:640},{width:852,height:393},{width:393,height:852}]){
 const p=await browser.newPage({viewport:size,isMobile:true,hasTouch:true,deviceScaleFactor:1});p.setDefaultTimeout(5000);const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url);const d=p.getByRole('dialog',{name:'Легенда семи островов'});await d.waitFor()
 assert.equal(await d.locator('.islands-heroes button').count(),6);assert.equal(await d.locator('.islands-worlds button').count(),56);assert.equal(await d.locator('.islands-worlds button:disabled').count(),55)
 await d.getByRole('button',{name:/Нори/}).click();await p.reload();assert.equal(await d.getByRole('button',{name:/Нори/}).getAttribute('aria-pressed'),'true')
 await d.getByRole('button',{name:'Играть ▶'}).click();await p.waitForTimeout(300)
 const box=await d.locator('.islands-field').boundingBox();assert(box&&box.width>300&&box.height>300)
 const color=await d.locator('.islands-field').evaluate(c=>{const a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<a.length;i+=4)if(a[i]+a[i+1]+a[i+2]>100)n++;return n/(a.length/4)});assert(color>.95,'empty canvas')
 await p.keyboard.down('ArrowRight');await p.waitForTimeout(650);await p.keyboard.up('ArrowRight');await p.keyboard.press('Space');await p.waitForTimeout(100);await p.keyboard.press('KeyZ')
 await d.getByRole('button',{name:'Пауза'}).click();await d.getByRole('button',{name:'Продолжить ▶'}).click();await p.waitForTimeout(100);await d.getByRole('button',{name:'Пауза'}).click();await d.getByRole('button',{name:'Карта островов'}).click();await d.getByRole('button',{name:/Нори/}).waitFor();assert.equal(errors.length,0,errors.join(';'))
 const checks=await p.evaluate(()=>{let issues=[];for(let l=1;l<=56;l++){let g=window.islandMake(l);if(g.items.filter(i=>i.kind===1).length!==3)issues.push('gems '+l);if(g.enemies.filter(e=>e.boss).length!==Number(l%8===0))issues.push('boss '+l);if(g.items.filter(i=>i.kind===0).some(i=>i.x>g.end))issues.push('coin '+l);const grounds=g.platforms.filter(p=>p.h>50&&p.x<g.end);if(!grounds.some(p=>p.x<=g.end&&p.x+p.w>=g.end))issues.push('exit '+l);for(let hero=0;hero<6;hero++){g=window.islandMake(l);const y=g.y;window.islandUpdate(g,1/120,1,true,true,hero);if(!(g.y<y)||g.cool<=0)issues.push('ability '+hero+' level '+l);for(let i=0;i<40;i++)window.islandUpdate(g,1/120,1,false,false,hero);if(!Number.isFinite(g.x)||g.x<=100)issues.push('movement '+hero+' level '+l)}}let p={unlocked:1,stars:{},hero:2};for(let level=1;level<=56;level++){const g=window.islandMake(level);if(window.islandComplete(p,g)!==p)issues.push('unfinished reward');g.done=true;g.coins=g.total;g.items.filter(i=>i.kind===0).forEach(i=>i.got=true);g.gems=3;p=window.islandComplete(p,g);if(p.stars[level]!==3||p.unlocked!==Math.min(56,level+1)||p.hero!==2)issues.push('completion '+level);g.coins=0;g.gems=0;if(window.islandComplete(p,g).stars[level]!==3)issues.push('star regression '+level)}return issues})
 assert.deepEqual(checks,[])
 await d.getByRole('button',{name:'Закрыть игру'}).click();assert.equal(await p.locator('body').getAttribute('data-closed'),'yes')
 console.log('PASS',size.width+'x'+size.height,'56 maps, 6 characters, progress, canvas, controls, pause & exit');await p.close()
 }
 const p=await browser.newPage({viewport:{width:852,height:393}});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:5198/tests/fixtures/islands/panel587.html');await p.getByRole('button',{name:/Легенда семи островов/}).click();await p.getByRole('dialog',{name:'Легенда семи островов'}).waitFor();await p.getByRole('button',{name:'Закрыть игру'}).click();assert.equal(errors.length,0,errors.join(';'));console.log('PASS launch from actual arcade panel (mock wallet)')
}finally{await browser?.close();server.kill()}
