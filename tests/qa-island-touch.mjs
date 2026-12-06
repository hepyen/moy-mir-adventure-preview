import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import assert from 'node:assert/strict'
const server=spawn('./node_modules/.bin/vite',['--mode','android','--host','127.0.0.1','--port','5199','--strictPort'],{stdio:'ignore'});let browser;const url='http://127.0.0.1:5199/tests/fixtures/islands/islands.html'
try{
 for(let i=0;i<60;i++){try{if((await fetch(url)).ok)break}catch{}await new Promise(r=>setTimeout(r,150))}
 browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--disable-gpu','--no-sandbox','--autoplay-policy=no-user-gesture-required']})
 for(const size of [{width:852,height:393},{width:393,height:852}]){
  const p=await browser.newPage({viewport:size,isMobile:true,hasTouch:true,deviceScaleFactor:1});const errors=[];p.on('pageerror',e=>errors.push(e.message));const failed=[];p.on('requestfailed',r=>{if(r.url().includes('/islands/audio/'))failed.push(r.url())})
  await p.addInitScript(()=>{window.audioPlays=[];const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){window.audioPlays.push(this.src);return play.call(this)}})
  await p.goto(url);const d=p.getByRole('dialog',{name:'Легенда семи островов'});await d.getByRole('button',{name:'Играть ▶'}).tap();await p.waitForTimeout(500)
  const c=d.locator('canvas.islands-field'),x=()=>c.getAttribute('data-player-x').then(Number),y=()=>c.getAttribute('data-player-y').then(Number)
  const center=async name=>{const b=await d.getByRole('button',{name,exact:true}).boundingBox();return {x:Math.round(b.x+b.width/2),y:Math.round(b.y+b.height/2)}}
  const right=await center('Вправо'),left=await center('Влево'),jump=await center('Прыжок')
  const session=await p.context().newCDPSession(p);const send=(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
  const startX=await x(),ground=await y()
  assert.equal(await d.locator('.islands-dpad button').first().evaluate(e=>getComputedStyle(e).userSelect),'none')
  assert.equal(await d.locator('.islands-dpad button').first().evaluate(e=>e.dispatchEvent(new Event('contextmenu',{bubbles:true,cancelable:true}))),false)
  assert.equal(await d.locator('.islands-dpad button').first().evaluate(e=>e.dispatchEvent(new Event('selectstart',{bubbles:true,cancelable:true}))),false)
  await send('touchStart',[{...right,id:1}]);await p.waitForTimeout(420);assert(await x()>startX+80,'right hold')
  await send('touchStart',[{...right,id:1},{...jump,id:2}]);await p.waitForTimeout(200);const jumpX=await x();assert(await y()<ground-35,'two-finger jump')
  await send('touchEnd',[{...right,id:1}]);await p.waitForTimeout(150);assert(await x()>jumpX+20,'release jump does not release movement')
  await send('touchMove',[{...left,id:1}]);const before=await x();await p.waitForTimeout(350);assert(await x()<before-40,'slide reverses direction')
  await send('touchEnd',[]);await p.waitForTimeout(200);const stopped=await x();await p.waitForTimeout(250);assert(Math.abs(await x()-stopped)<5,'release stops')
  assert.equal(await p.evaluate(()=>getSelection()?.toString()),'')
  assert((await p.evaluate(()=>window.audioPlays)).some(v=>v.endsWith('/music.wav')),'music play requested')
  assert.equal(await d.locator('.islands-hud').getAttribute('data-audio'),'on')
  assert.equal(failed.length,0);assert.equal(errors.length,0,errors.join(';'))
  await d.getByRole('button',{name:'Пауза'}).tap();await d.getByRole('button',{name:'Продолжить ▶'}).tap();await p.waitForTimeout(100)
  await d.getByRole('button',{name:'Пауза'}).tap();const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('moymir-islands-run-v2:qa-island')));assert(saved&&saved.game.x>100);await p.reload();await d.getByRole('button',{name:'Продолжить · 1'}).tap();await p.waitForTimeout(150);assert(Math.abs(await x()-saved.game.x)<15,'saved position resumes');
  console.log('PASS',size.width+'x'+size.height,'CDP multitouch hold, jump, independent release, slide reversal, stop, selection block, audio')
  await p.close()
 }
}finally{await browser?.close();server.kill()}
