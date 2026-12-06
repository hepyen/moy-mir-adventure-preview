import {useEffect,useRef,useState,type PointerEvent} from 'react'
import {createPortal} from 'react-dom'
import {HEROES,WORLDS,heroArt,ellipse,round} from './IslandArt'
import './islands.css'
import {IslandAudio} from './IslandAudio'
import {IslandInput,type IslandAction} from './islandInput'
import {designLevel,ROUTES,platformPose,spikeActive,FLOOR,type IslandPlatform,type IslandEnemy,type IslandCollect} from './islandLevels'
const W=960,H=540,G=FLOOR
type P=IslandPlatform
type Enemy=IslandEnemy
type Collect=IslandCollect
type Shot={x:number;y:number;vx:number;vy:number;kind?:'seed'|'bubble'|'sand'|'snow'|'orb'|'fire'|'laser';gravity?:number;life?:number}
type Game={route:ReturnType<typeof designLevel>["route"];keys:number;keyTotal:number;plates:number;plateTotal:number;checkpoints:{x:number;y:number}[];markers:{x:number;y:number;text:string}[];checkpointY:number;surface:P|null;chaseX:number;notice:string;noticeTime:number;jumpBuffer:number;coyote:number;cut:boolean;view:number;level:number;x:number;y:number;vx:number;vy:number;dir:number;ground:boolean;jumps:number;hp:number;score:number;coins:number;gems:number;time:number;inv:number;power:number;cool:number;checkpoint:number;platforms:P[];enemies:Enemy[];items:Collect[];shots:Shot[];end:number;done:boolean;dead:boolean;cam:number;boost:number;total:number}
type Progress={unlocked:number;stars:Record<number,number>;hero:number}
const fresh=():Progress=>({unlocked:1,stars:{},hero:0})
export function completeProgress(p:Progress,g:Game):Progress{if(!g.done)return p;const stars=1+Number(g.coins>=g.total*.9)+Number(g.gems>=3);return {...p,unlocked:Math.min(56,Math.max(p.unlocked,g.level+1)),stars:{...p.stars,[g.level]:Math.max(p.stars[g.level]||0,stars)}}}
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x))
export function make(level:number):Game{
 const d=designLevel(level)
 return {route:d.route,keys:0,keyTotal:d.keys,plates:0,plateTotal:d.switches,checkpoints:d.checkpoints,markers:d.markers,checkpointY:G,surface:null,chaseX:-460,notice:d.route.hint,noticeTime:5,jumpBuffer:0,coyote:.12,cut:false,view:W,level,x:100,y:G,vx:0,vy:0,dir:1,ground:true,jumps:0,hp:3,score:0,coins:0,gems:0,time:0,inv:0,power:0,cool:0,checkpoint:100,platforms:d.platforms,enemies:d.enemies,items:d.items,shots:[],end:d.end,done:false,dead:false,cam:0,boost:0,total:d.items.filter(v=>v.kind===0).length}
}
export const objectivesMet=(g:Game)=>g.keys>=g.keyTotal&&g.plates>=g.plateTotal&&g.enemies.every(e=>!(e.boss||e.mandatory)||e.hp<=0)
export function missionStatus(g:Game){switch(g.route.mission){case 'keys':return 'Ключи '+g.keys+'/'+g.keyTotal;case 'switches':return 'Механизмы '+g.plates+'/'+g.plateTotal;case 'arena':return 'Стражи '+g.enemies.filter(e=>e.mandatory&&e.hp<=0).length+'/'+g.enemies.filter(e=>e.mandatory).length;case 'chase':return 'Убегай от волны!';case 'boss':return g.enemies.find(e=>e.boss&&e.hp>0)?'Хранитель острова':'Путь открыт!';default:return 'Найди выход · 3 кристалла'}}
function notice(g:Game,text:string){g.notice=text;g.noticeTime=3}
function damage(g:Game,fall=false){if(g.inv>0&&!fall)return;if(g.power>0&&!fall){g.power=0;g.inv=1;return}g.hp--;g.inv=1.6;if(g.hp<=0){g.dead=true;return}if(fall){g.x=g.checkpoint;g.y=g.checkpointY-10;g.surface=null;g.chaseX=Math.min(g.chaseX,g.checkpoint-380);g.vx=0;g.vy=0;g.jumps=0;g.jumpBuffer=0;g.coyote=0;for(const p of g.platforms)if(p.terrain==='fragile'){p.trigger=undefined;p.spent=false}}else{g.vy=-6;g.vx=-g.dir*4}}
export function update(g:Game,dt:number,axis:number,jump:boolean,skill:boolean,hero:number,jumpHeld=true){
 const step=dt*60;g.time+=dt;g.inv=Math.max(0,g.inv-dt);g.cool=Math.max(0,g.cool-dt);g.power=Math.max(0,g.power-dt);g.boost=Math.max(0,g.boost-dt)
 if(g.dead||g.done)return;
 g.noticeTime=Math.max(0,g.noticeTime-dt)
 const wi=Math.floor((g.level-1)/8)
 if(g.surface){const now=platformPose(g.surface,g.time),before=platformPose(g.surface,g.time-dt);g.x+=now.x-before.x;g.y+=now.y-before.y}
 if(g.route.mission==='chase'){g.chaseX+=step*(3.25+wi*.15);if(g.x<g.chaseX+30)damage(g,true)}

 if(axis)g.dir=axis;const terrain=g.surface?.terrain,speed=g.boost>0?10:terrain==='water'?4.25:6.25;g.vx+=(axis*speed+(terrain==='belt'?2.2:0)-g.vx)*Math.min(1,(terrain==='ice'?.085:axis?.48:.58)*step);if(!axis&&Math.abs(g.vx)<.08)g.vx=0
 if(g.ground)g.coyote=.12;else g.coyote=Math.max(0,g.coyote-dt)
 if(jump)g.jumpBuffer=.16;else g.jumpBuffer=Math.max(0,g.jumpBuffer-dt)
 if(g.jumpBuffer>0&&(g.ground||g.coyote>0||(hero===0&&g.jumps<2))){g.vy=-14.4;g.ground=false;g.surface=null;g.jumps++;g.coyote=0;g.jumpBuffer=0;g.cut=false}
 if(!jumpHeld&&!g.cut&&g.vy<-6.8){g.vy=-6.8;g.cut=true}
 if(skill&&g.cool===0){g.cool=4;if(hero===0){g.vy=-10;g.jumps=2}else if(hero===1){g.boost=.45;g.vy=-2}else if(hero===2){g.boost=1.1;g.vy=-5}else if(hero===4){g.inv=2.7}else if(hero===5){g.boost=.65;g.vx=g.dir*10;g.power=.65}else{g.power=2;for(const e of g.enemies)if(e.hp>0&&Math.abs(e.x-g.x)<125&&(!e.boss||(g.time+e.phase)%4.8>2.65)){e.hp--;e.lastHit=g.time;if(!e.hp)g.score+=e.boss?150:20}}}
 const px=g.x,py=g.y;g.x=clamp(g.x+g.vx*step,22,g.end+70);g.vy=Math.min(hero===2&&g.vy>0?4:15,g.vy+.59*step);g.y+=g.vy*step;g.ground=false;g.surface=null
 for(const p of g.platforms){
  const pos=platformPose(p,g.time),old=platformPose(p,g.time-dt),xx=pos.x,yy=pos.y
  if(p.terrain==='wind'){if(g.x>xx&&g.x<xx+p.w&&g.y>yy-35&&g.y<G+10){g.vy=Math.min(g.vy,-4.8);g.cut=true}continue}
  if(p.terrain==='gate'){if(!objectivesMet(g)&&g.x>xx-16&&g.x<xx+p.w+16&&g.y>yy&&g.y-42<yy+p.h){g.x=px<xx?xx-16:xx+p.w+16;g.vx=0;if(g.noticeTime<=0)notice(g,'Сначала выполни задание!')}continue}
  if(p.terrain==='spike'){if(spikeActive(p,g.time)&&g.x>xx-8&&g.x<xx+p.w+8&&g.y>=yy&&g.y-42<yy+p.h)damage(g);continue}
  if(p.terrain==='fragile'){if(p.trigger!==undefined&&g.time-p.trigger>1.0){p.spent=true;continue}}
  if(p.h>50&&g.y>yy+12&&g.y-42<yy+p.h&&g.x>xx-13&&g.x<xx+p.w+13){if(px<=xx-12&&g.vx>0){g.x=xx-13;g.vx=0}else if(px>=xx+p.w+12&&g.vx<0){g.x=xx+p.w+13;g.vx=0}}
  if(p.terrain==='plate'){if(Math.abs(g.x-(xx+p.w/2))<p.w*.5+7&&g.y>=yy-3&&g.y<=yy+16&&!p.spent){p.spent=true;g.plates++;g.score+=40;notice(g,'Механизм '+g.plates+'/'+g.plateTotal+' активирован')}continue}
  if(g.vy>=-1.0&&py<=old.y+5&&g.y>=yy&&g.x>xx-10&&g.x<xx+p.w+10){
    g.y=yy;g.vy=0;g.ground=true;g.surface=p;g.jumps=0;g.cut=false
    if(p.terrain==='spring'){g.vy=-19;g.ground=false;g.surface=null;g.cut=true;g.y=yy-.5;notice(g,'Пружина!')}
    if(p.terrain==='fragile'&&p.trigger===undefined)p.trigger=g.time
  }
 }
 for(const cp of g.checkpoints)if(cp.x>g.checkpoint&&Math.abs(g.x-cp.x)<48&&Math.abs(g.y-cp.y)<30){g.checkpoint=cp.x;g.checkpointY=cp.y;notice(g,'Контрольная точка');}
  if(g.y>H+65)damage(g,true)
 for(const it of g.items){if(it.got||Math.hypot(g.x-it.x,g.y-24-it.y)>35)continue;it.got=true;if(it.kind===0){g.coins++;g.score+=5}else if(it.kind===1){g.gems++;g.score+=25}else if(it.kind===2){g.hp=Math.min(3,g.hp+1);g.power=5}else if(it.kind===3){g.keys++;g.score+=50;notice(g,'Ключ '+g.keys+'/'+g.keyTotal+' найден')}else{g.score+=100;g.power=7;notice(g,'Секретный сундук!')}}
 for(const e of g.enemies){
  if(e.hp<=0)continue
  const cycle=(g.time+e.phase)%(e.boss?4.8:3.2),vulnerable=!e.boss||cycle>2.65
  if(e.boss){
    const rage=e.hp<e.max/2,travel=wi===0?165:wi===1?80:wi===2?55:wi===3?140:wi===4?120:wi===5?95:45
    e.x=e.home+(wi===0&&cycle<2.1?Math.sin(cycle/2.1*Math.PI*2):Math.sin(g.time*(rage?1.35:.82)))*travel
    e.y=e.baseY-(wi===3&&cycle<1.6?Math.sin(cycle/1.6*Math.PI)*70:0)
    const rate=wi===0?.85:1.05+wi*.17+(rage?.4:0)
    if(cycle<2.65&&Math.floor(g.time*rate)!==Math.floor((g.time-dt)*rate)&&Math.abs(g.x-e.x)<650){
      const angle=Math.atan2(g.y-25-(e.y-55),g.x-e.x),side=g.x<e.x?-1:1
      if(wi===0)g.shots.push({x:e.x,y:e.y-22,vx:side*(rage?7:5.5),vy:0,kind:'seed'})
      else if(wi===1){for(let i=0;i<3;i++){const a=angle+(i-1)*.38;g.shots.push({x:e.x,y:e.y-55,vx:Math.cos(a)*4.6,vy:Math.sin(a)*4.6,kind:'bubble'})}}
      else if(wi===2){for(let i=0;i<3;i++)g.shots.push({x:e.x,y:e.y-70,vx:side*(2.5+i*1.6),vy:-5.5-i*.45,gravity:.17,kind:'sand'})}
      else if(wi===3){for(let i=0;i<2;i++)g.shots.push({x:g.x+(i?80:-80),y:45,vx:0,vy:2.4+i*.5,gravity:.08,kind:'snow'})}
      else if(wi===4){for(let i=0;i<4;i++){const a=g.time*1.1+i*Math.PI/2;g.shots.push({x:e.x,y:e.y-55,vx:Math.cos(a)*4.9,vy:Math.sin(a)*4.9,kind:'orb'})}}
      else if(wi===5){for(let i=0;i<4;i++){const a=angle+(i-1.5)*.24;g.shots.push({x:e.x,y:e.y-55,vx:Math.cos(a)*6.8,vy:Math.sin(a)*6.8,kind:'fire'})}}
      else {g.shots.push({x:e.x,y:e.y-34,vx:side*8.6,vy:0,kind:'laser'});for(let i=0;i<2;i++){const a=angle+(i?-.25:.25);g.shots.push({x:e.x,y:e.y-65,vx:Math.cos(a)*5.5,vy:Math.sin(a)*5.5,kind:'laser'})}}
    }
  }else if(e.kind==='walk'){e.x=e.home+Math.sin(g.time*1.7+e.phase)*32}
  else if(e.kind==='hop'){e.x=e.home+Math.sin(g.time*.9+e.phase)*23;e.y=e.baseY-Math.max(0,Math.sin((g.time+e.phase)*2.1))*70}
  else if(e.kind==='fly'){e.x=e.home+Math.sin(g.time*1.25+e.phase)*38;e.y=e.baseY-82+Math.sin(g.time*2.7+e.phase)*22}
  else if(e.kind==='turret'&&Math.abs(g.x-e.x)<440&&Math.floor((g.time+e.phase)/2.1)!==Math.floor((g.time-dt+e.phase)/2.1)){const a=Math.atan2(g.y-24-(e.y-24),g.x-e.x);g.shots.push({x:e.x,y:e.y-24,vx:Math.cos(a)*4.3,vy:Math.sin(a)*4.3})}
  const size=e.boss?55:23,top=e.y-size*1.05
  if(Math.abs(g.x-e.x)<size+15&&g.y>top-5&&g.y-42<e.y){
   const stomp=g.vy>=0&&py<=top+12
   if((stomp||(g.boost>0&&(hero===1||hero===5)))&&vulnerable&&g.time-e.lastHit>.4){e.hp--;e.lastHit=g.time;g.vy=-11;g.cut=true;g.boost=0;if(!e.hp){g.score+=e.boss?150:30;notice(g,e.boss?'Хранитель побеждён!':'Страж побеждён')}}
   else if(stomp){g.vy=-10;g.cut=true}else damage(g)
  }
 }
 for(const s of g.shots){s.vy+=(s.gravity||0)*step;s.x+=s.vx*step;s.y+=s.vy*step;if(Math.hypot(s.x-g.x,s.y-(g.y-24))<25){damage(g);s.y=H+100}}
 g.shots=g.shots.filter(s=>s.y>-50&&s.y<H+50&&s.x>0&&s.x<g.end+150)
 if(g.x>=g.end&&g.y<=G+45&&objectivesMet(g)){g.done=true;g.score+=100}
 if(g.x>=g.end&&!objectivesMet(g)&&g.noticeTime<=0)notice(g,'Выполни цель уровня, затем вернись к выходу');
 g.cam=clamp(g.x-g.view*.36,0,Math.max(0,g.end-g.view+120))
}
function draw(c:CanvasRenderingContext2D,g:Game,hero:number){
 const W=g.view,wi=Math.floor((g.level-1)/8),world=WORLDS[wi],cam=g.cam,grad=c.createLinearGradient(0,0,0,H);grad.addColorStop(0,world[1]);grad.addColorStop(1,world[2]);c.fillStyle=grad;c.fillRect(0,0,W,H)
 ellipse(c,W*.81,95,55,55,'#fff5b8');for(let i=0;i<Math.ceil(W/189)+3;i++){const x=i*189-((cam*.15)%189)-110,y=62+i%3*35;ellipse(c,x,y,48,17,'#ffffffaa');ellipse(c,x-18,y-10,23,22,'#ffffffaa');ellipse(c,x+18,y-13,28,24,'#ffffffaa')}
 for(let layer=0;layer<3;layer++){c.fillStyle=layer===0?world[3]+'77':layer===1?world[3]+'aa':world[3];c.beginPath();c.moveTo(0,H);for(let x=0;x<=W+10;x+=10){const y=290+layer*52+Math.sin((x+cam*(.15+layer*.14))/130+layer*2)*43+Math.cos((x+cam*.2)/71)*17;c.lineTo(x,y)}c.lineTo(W,H);c.fill()}
 for(let i=0;i<Math.ceil(W/109)+5;i++){const x=i*109-((cam*.65)%109)-60,y=385;
 if(wi===2||wi===5){c.fillStyle=wi===2?'#bd755a':'#753d59';c.beginPath();c.moveTo(x-55,y);c.lineTo(x-13,y-94);c.lineTo(x+13,y-94);c.lineTo(x+55,y);c.fill();if(wi===5){c.fillStyle='#ffae52';c.beginPath();c.moveTo(x-13,y-94);c.lineTo(x+13,y-94);c.lineTo(x+23,y-68);c.lineTo(x+4,y-78);c.lineTo(x-5,y-60);c.fill()}else{for(let k=0;k<4;k++)round(c,x-15-k*6,y-83+k*20,30+k*12,2,1,'#e6a970')}}
 else if(wi===1){round(c,x-5,y-112,10,112,4,'#a46b45');for(let k=0;k<6;k++){c.save();c.translate(x,y-112);c.rotate(k*Math.PI/3);ellipse(c,20,0,29,8,'#2ba781');c.restore()}}
 else if(wi===3){round(c,x-5,y-100,10,100,4,'#7292ac');for(let k=0;k<3;k++){c.fillStyle=k%2?'#a1cbe1':'#d7f6ff';c.beginPath();c.moveTo(x-27-k*5,y-68+k*20);c.lineTo(x,y-135+k*20);c.lineTo(x+27+k*5,y-68+k*20);c.fill()}}
 else if(wi===6){ellipse(c,x,y-95,46,16,'#d7e5ff');ellipse(c,x,y-80,38,19,'#9b95d9');round(c,x-34,y-110,68,12,5,'#e8e5ff')}
 else{round(c,x-6,y-100,12,100,5,world[5]);ellipse(c,x,y-100,34,40,world[3]);ellipse(c,x-11,y-113,23,27,world[4]+'cc');if(wi===4){c.strokeStyle='#276c4c';c.lineWidth=3;c.beginPath();c.moveTo(x+15,y-130);c.quadraticCurveTo(x+40,y-50,x+16,y-20);c.stroke()}}}

 const scene=g.route.scene
 if(['falls','ravine','vines','shore','tide','swamp','rafts'].includes(scene)){
  for(let i=0;i<4;i++){const x=((i*320-cam*.28)%1280+1280)%1280-70;const y=205+i%2*34;round(c,x,y,40,205,16,'#70d6f799');for(let j=0;j<4;j++)round(c,x+6+j*8,y+((g.time*52+j*31)%110),3,65,2,'#d7faffaa');ellipse(c,x+20,y+195,54,11,'#c4f7ff77')}
 }
 if(['cave','tomb','temple','obsidian','forge','guards','arena','maze','citadel','observatory'].includes(scene)){
  c.fillStyle=wi===5?'#5c294caa':wi===2?'#9a695e88':'#1d4b5c88';c.fillRect(0,0,W,76)
  for(let i=0;i<Math.ceil(W/180)+2;i++){const x=i*180-((cam*.32)%180);round(c,x,48,37,335,5,wi===2?'#c29762aa':'#53778588');round(c,x-11,66,59,16,5,'#e1c99988');ellipse(c,x+19,155,8,12,'#ffe598');ellipse(c,x+19,155,19,23,'#ffe59833')}
 }
 if(['ship','fort','lighthouse','cove'].includes(scene)){for(let i=0;i<3;i++){const x=i*480-((cam*.23)%480);round(c,x,242,180,115,8,'#9b6b5ba0');for(let j=0;j<5;j++)round(c,x+j*36,224,22,25,2,'#b9937d');round(c,x+78,144,14,100,3,'#76544c');c.fillStyle='#ffe2c0aa';c.beginPath();c.moveTo(x+95,150);c.lineTo(x+175,226);c.lineTo(x+95,226);c.fill()}}
 if(['snow','icicles','crystal','frozen','blizzard','avalanche'].includes(scene)){for(let i=0;i<36;i++){const x=(i*79+g.time*(scene==='blizzard'?80:14))%W,y=(i*53+g.time*(16+i%4*10))%H;ellipse(c,x,y,2+i%3,2+i%3,'#f9ffffb0')}}
 if(['lava','forge','eruption','magma','obsidian'].includes(scene)){for(let i=0;i<28;i++){const x=(i*79+Math.sin(g.time+i)*25)%W,y=H-((i*37+g.time*(23+i%4*8))%H);ellipse(c,x,y,2+i%2,3,'#ffd56ba0')}}
 if(scene==='grove'){for(let i=0;i<6;i++){const x=i*235-((cam*.49)%235);const size=28+(i%3)*13;round(c,x-7,355-size,14,size+22,6,'#ffe0b6');ellipse(c,x,355-size,size,17,i%2?'#ee8aac':'#ffb457');for(let j=0;j<3;j++)ellipse(c,x-14+j*14,350-size,5,3,'#fff2dc')}}
 if(['canopy','tower','vines'].includes(scene)){for(let i=0;i<4;i++){const x=i*325-((cam*.4)%325);round(c,x,110,27,310,9,'#6e584caa');ellipse(c,x+10,104,115,48,'#267f6199');ellipse(c,x-34,87,72,35,'#5eac6599');c.strokeStyle='#4d965c';c.lineWidth=5;c.beginPath();c.moveTo(x+65,106);c.quadraticCurveTo(x+105,205,x+70,267);c.stroke()}}
 if(['cave','tomb','crystal'].includes(scene)){for(let i=0;i<Math.ceil(W/85)+1;i++){const x=i*85-((cam*.45)%85);c.fillStyle=scene==='crystal'?'#9ae8ff99':'#344f6d88';c.beginPath();c.moveTo(x-25,0);c.lineTo(x+25,0);c.lineTo(x,65+(i%4)*19);c.fill();if(scene!=='tomb'){ellipse(c,x,150+i%4*29,3,3,'#ffe88b');ellipse(c,x,150+i%4*29,10,10,'#ffe88b22')}}}
 if(['clouds','air','void','citadel'].includes(scene)){for(let i=0;i<4;i++){const x=i*350-((cam*.3)%350),y=195+i%2*65;ellipse(c,x,y,100,21,'#e1e9ffad');c.fillStyle='#8c8ed4aa';c.beginPath();c.moveTo(x-70,y);c.lineTo(x+65,y);c.lineTo(x+10,y+65);c.fill();ellipse(c,x,y-5,76,15,'#f8f6ffbd')}}
 // Animated water/lava below gaps and a distinct hazard line.
 const liquid=c.createLinearGradient(0,G+70,0,H);liquid.addColorStop(0,wi===5?'#ff9b32':wi===6?'#c7c8f000':wi===3?'#75c6ed':'#279fc9');liquid.addColorStop(1,wi===5?'#cc3440':wi===6?'#aab3f033':'#1f648c');c.fillStyle=liquid;c.beginPath();c.moveTo(0,H);for(let x=0;x<=W+10;x+=10)c.lineTo(x,G+82+Math.sin(x*.04+g.time*3)*5);c.lineTo(W,H);c.fill()

 c.save();c.translate(-cam,0)
 for(const p of g.platforms){
 const pos=platformPose(p,g.time),x=pos.x,y=pos.y,t=p.terrain;if(x+p.w<cam-100||x>cam+W+100||t==='fragile'&&p.spent)continue
 if(t==='wind'){for(let i=0;i<5;i++){const yy=y+p.h-((g.time*72+i*35)%p.h);c.strokeStyle='#e2ffffaa';c.lineWidth=2;c.beginPath();c.moveTo(x+12+i*13,yy+12);c.lineTo(x+12+i*13,yy);c.lineTo(x+7+i*13,yy+5);c.stroke()}continue}
 if(t==='gate'){if(objectivesMet(g)){round(c,x-8,y-6,p.w+16,12,4,'#86f4a8');continue}round(c,x,y,p.w,p.h,4,'#293754');for(let j=0;j<4;j++)round(c,x+3+j*5,y+5,3,p.h-10,1,'#e6b15d');round(c,x-10,y+65,p.w+20,30,4,'#e3ac48');c.fillStyle='#573728';c.font='bold 20px system-ui';c.textAlign='center';c.fillText('◆',x+p.w/2,y+86);continue}
 if(t==='plate'){round(c,x,y,p.w,p.h,3,p.spent?'#66e9a1':'#f7bd4c');round(c,x+9,y-4,p.w-18,5,2,p.spent?'#afffc7':'#ffedab');continue}
 if(t==='spike'){const active=spikeActive(p,g.time),warn=p.offset!==-1&&((g.time+(p.offset||0))%2.8)>1.15;round(c,x-2,y+8,p.w+4,10,3,warn?'#e98b4d':'#5f6675');if(active||warn)for(let k=x;k<x+p.w;k+=13){c.fillStyle=active?'#e9edf7':'#ffcf6a';c.beginPath();c.moveTo(k,y+12);c.lineTo(k+6,y+(active?-10:4));c.lineTo(k+12,y+12);c.fill()}continue}
 if(t==='spring'){round(c,x,y+2,p.w,p.h,4,'#aa4b6a');round(c,x-6,y-5,p.w+12,9,4,'#ffb058');for(let j=0;j<4;j++)ellipse(c,x+7+j*14,y-4,4,2,'#fff5ba');continue}
 if(t==='fragile'){const fading=p.trigger!==undefined?Math.min(1,(g.time-p.trigger)*.8):0;c.save();c.globalAlpha=1-fading*.6;for(let j=0;j<4;j++){round(c,x+j*25+1,y+Math.sin(g.time*22+j)*fading*3,23,15,3,'#be885c');round(c,x+j*25+4,y+3,17,3,1,'#f5cb91')}c.restore();continue}
 if(t==='ferry'||t==='lift'){if(t==='lift'){c.strokeStyle='#647d9b88';c.lineWidth=3;c.beginPath();c.moveTo(x+8,p.y-126);c.lineTo(x+8,p.y+18);c.moveTo(x+p.w-8,p.y-126);c.lineTo(x+p.w-8,p.y+18);c.stroke()}round(c,x,y,p.w,p.h,6,t==='ferry'?'#95664a':'#506a93');round(c,x,y,p.w,5,2,'#ffd584');for(let j=10;j<p.w;j+=23)ellipse(c,x+j,y+10,3,3,'#f2dfb6');continue}
 const base=t==='ice'?'#649bd2':t==='water'?'#3b83b6':t==='belt'?'#424b67':world[5],top=t==='ice'?'#c2faff':t==='water'?'#80eaff':t==='belt'?'#ffc478':world[4]
 round(c,x,y,p.w,p.h,4,base);round(c,x,y,p.w,10,3,top)
 for(let j=x+12;j<x+p.w-5;j+=29){if(t==='belt'){c.fillStyle='#ffe5a1';c.font='bold 13px system-ui';c.fillText('›',j,y+9)}else if(t==='ice'){c.strokeStyle='#d5effe88';c.beginPath();c.moveTo(j,y+16);c.lineTo(j+11,y+40);c.stroke()}else{ellipse(c,j,y+26,6,3,'#ffffff22');if(p.h>50&&wi!==5&&wi!==3){ellipse(c,j,y-3,3,5,'#fff4aa');ellipse(c,j+4,y-8,3,3,'#ffd3cb')}}}
 }
 for(const cp of g.checkpoints){round(c,cp.x-3,cp.y-90,6,90,3,'#e7d6a5');c.fillStyle=cp.x<=g.checkpoint?'#79f8b1':'#ffcf76';c.beginPath();c.moveTo(cp.x+3,cp.y-88);c.lineTo(cp.x+46,cp.y-73);c.lineTo(cp.x+3,cp.y-58);c.fill()}
 for(const m of g.markers){ellipse(c,m.x,m.y,12,12,'#233c59bb');c.fillStyle='#fff4c2';c.font='bold 17px system-ui';c.textAlign='center';c.fillText(m.text,m.x,m.y+6)}
 for(const it of g.items){if(it.got||it.x<cam-30||it.x>cam+W+30)continue;const y=it.y+Math.sin(g.time*4+it.x)*3;if(it.kind===0){ellipse(c,it.x,y,10,12,'#b66d24');ellipse(c,it.x,y-1,8,10,'#ffda48');ellipse(c,it.x-2,y-2,2,6,'#fff5a8')}else if(it.kind===1){c.fillStyle='#71faff';c.beginPath();c.moveTo(it.x,y-15);c.lineTo(it.x+11,y-2);c.lineTo(it.x,y+14);c.lineTo(it.x-11,y-2);c.fill();ellipse(c,it.x-3,y-4,2,5,'#fff')}else if(it.kind===3){ellipse(c,it.x-6,y-5,8,8,'#ffc844');ellipse(c,it.x-6,y-5,3,3,'#8e5c27');round(c,it.x,y-8,16,6,2,'#ffe17b');round(c,it.x+8,y-4,4,9,1,'#ffc844');round(c,it.x+14,y-4,3,6,1,'#ffc844')}else if(it.kind===4){round(c,it.x-17,y-13,34,25,5,'#9b5b40');round(c,it.x-17,y-13,34,7,3,'#ffc85c');round(c,it.x-3,y-5,7,10,2,'#ffe5a0')}else{ellipse(c,it.x-5,y-3,7,7,'#ff537c');ellipse(c,it.x+5,y-3,7,7,'#ff537c');c.fillStyle='#ff537c';c.beginPath();c.moveTo(it.x-12,y);c.lineTo(it.x+12,y);c.lineTo(it.x,y+13);c.fill()}}
 for(const e of g.enemies){if(e.hp<=0)continue;const size=e.boss?52:23,xx=e.x,yy=e.y;ellipse(c,xx,yy+1,size,5,'#24324c55');ellipse(c,xx,yy-size*.64,size,size*.74,e.boss?['#487b38','#b84e40','#b78940','#547fbc','#448c77','#be4e35','#6d50c5'][wi]:'#9f4ab5');ellipse(c,xx-3,yy-size*.83,size*.83,size*.45,e.boss?['#95db69','#ff9378','#ffe08b','#b6ecff','#a5ef72','#ffb24c','#a9a2ff'][wi]:'#d18ad7');for(const sign of [-1,1]){ellipse(c,xx+sign*size*.48,yy-size*.72,size*.18,size*.23,'#fff');ellipse(c,xx+sign*size*.48,yy-size*.7,size*.08,size*.12,'#25314b');ellipse(c,xx+sign*size*.72,yy-3,size*.36,6,'#4c3465')}if(e.kind==='fly'){ellipse(c,xx-25,yy-19,15,7,'#f9e4ffbb');ellipse(c,xx+25,yy-19,15,7,'#f9e4ffbb')}
 if(e.kind==='turret'){round(c,xx-18,yy-13,36,13,3,'#39485d');round(c,xx-10,yy-30,42,10,4,'#a7bfd5')}
 if(e.kind==='hop'){ellipse(c,xx-12,yy-38,7,14,'#de9dff');ellipse(c,xx+12,yy-38,7,14,'#de9dff')}
 if(e.boss){const vulnerable=(g.time+e.phase)%4.8>2.65;ellipse(c,xx,yy-size*.95,12,12,vulnerable?'#b0ff9a':'#ff785f');ellipse(c,xx,yy-size*.95,20,20,vulnerable?'#a0ff7744':'#ff795544');for(let k=0;k<3;k++){const a=k*.38;ellipse(c,xx-size*.9,yy-size*(.3+a),size*.38,size*.12,'#423855');ellipse(c,xx+size*.9,yy-size*(.3+a),size*.38,size*.12,'#423855')}if(wi===1||wi===2){ellipse(c,xx-size*1.05,yy-size*.85,size*.36,size*.29,'#e99650');ellipse(c,xx+size*1.05,yy-size*.85,size*.36,size*.29,'#e99650')}if(wi===5||wi===6){for(const sign of [-1,1]){c.fillStyle=wi===5?'#ff9b4e':'#c6c6ff';c.beginPath();c.moveTo(xx+sign*size*.4,yy-size);c.lineTo(xx+sign*size*1.5,yy-size*1.5);c.lineTo(xx+sign*size,yy-size*.3);c.fill()}}round(c,xx-size,yy-size*1.65,size*2,8,4,'#35253f');round(c,xx-size,yy-size*1.65,size*2*e.hp/e.max,8,4,'#ff606b')}}
 for(const s of g.shots){const color={seed:'#d5b950',bubble:'#7bdafa',sand:'#eec18a',snow:'#dffaff',orb:'#b7f85e',fire:'#ff8242',laser:'#d9a1ff'}[s.kind||'fire'];ellipse(c,s.x,s.y,s.kind==='laser'?14:10,s.kind==='laser'?4:10,color);ellipse(c,s.x,s.y,5,5,'#fff5cd')}
 const unlocked=objectivesMet(g),ey=G-4;round(c,g.end-21,ey-92,65,95,20,unlocked?'#4d9d90':'#68718b');round(c,g.end-13,ey-84,49,82,16,unlocked?'#9fffe0':'#313f5d');ellipse(c,g.end+11,ey-45,17,31,unlocked?'#d9fff0':'#58718c');c.fillStyle=unlocked?'#fcfff0':'#ffd170';c.font='bold 17px system-ui';c.textAlign='center';c.fillText(unlocked?'▶':'◆',g.end+11,ey-38)
 if(g.route.mission==='chase'){const edge=g.chaseX;c.fillStyle=wi===5?'#dc5c42aa':wi===3?'#d7efffbb':'#625563aa';c.beginPath();c.moveTo(cam-20,0);c.lineTo(edge-18,0);for(let y=0;y<H;y+=12)c.lineTo(edge+Math.sin(y*.08+g.time*5)*17,y);c.lineTo(cam-20,H);c.fill();for(let j=0;j<10;j++)ellipse(c,edge+Math.sin(j*3+g.time)*24,50+j*50,22,30,wi===5?'#f8a35d88':'#f3d9bb66')}
 if(g.inv<=0||hero===4||Math.floor(g.time*12)%2===0){if(hero===4&&g.inv>0)c.globalAlpha=.48;if(g.power>0){ellipse(c,g.x,g.y-30,39,39,'#87efff66')}heroArt(c,HEROES[hero],g.x,g.y,.86,g.dir,g.time,Math.abs(g.vx)>1,!g.ground);c.globalAlpha=1}
 c.restore()
}
export function SevenIslands({userId,preview,soundEnabled=true,onClose}:{userId:string;preview:boolean;soundEnabled?:boolean;onClose:()=>void}){
 const key='moymir-islands-v1:'+userId,root=useRef<HTMLDivElement>(null),canvas=useRef<HTMLCanvasElement>(null),portraits=useRef<(HTMLCanvasElement|null)[]>([]),sim=useRef(make(1)),input=useRef(new IslandInput()),phase=useRef('map'),heroRef=useRef(0),[audioState,setAudioState]=useState('off'),audio=useRef<IslandAudio|null>(null),[sound,setSound]=useState(()=>{try{const v=localStorage.getItem('moymir-islands-sound');return v===null?true:v==='1'}catch{return true}}),[mode,setMode]=useState('map'),[error,setError]=useState(''),[progress,setProgress]=useState<Progress>(()=>{if(preview)return fresh();try{const p=JSON.parse(localStorage.getItem(key)||'null');return p&&Number.isInteger(p.unlocked)&&p.unlocked>=1&&p.unlocked<=56&&p.stars&&typeof p.stars==='object'?{...p,hero:clamp(Math.floor(Number(p.hero)||0),0,HEROES.length-1)}:fresh()}catch{return fresh()}}),[hud,setHud]=useState({hp:3,score:0,coins:0,gems:0,cool:0,level:1}),[selected,setSelected]=useState(progress.unlocked)
 if(!audio.current)audio.current=new IslandAudio(setAudioState)
 const clear=()=>{input.current.clear();root.current?.querySelectorAll('[data-held]').forEach(e=>e.removeAttribute('data-held'))}
 function toggleSound(){const next=!sound;setSound(next);try{localStorage.setItem('moymir-islands-sound',next?'1':'0')}catch{}audio.current?.unlock(next)}
 function unlockSound(){audio.current?.unlock(sound)}
 function resume(){audio.current?.ambience(true,1);unlockSound();change('play')}
 function change(s:string){phase.current=s;clear();if(s!=='play')audio.current?.ambience(false,1);setMode(s)}
 function store(p:Progress){setProgress(p);if(!preview)try{localStorage.setItem(key,JSON.stringify(p))}catch{}}
 function full(){const el=root.current;if(el&&!document.fullscreenElement&&el.requestFullscreen)void el.requestFullscreen().catch(()=>{})}
 function start(level:number){if(level>progress.unlocked)return;sim.current=make(level);heroRef.current=progress.hero;setHud({hp:3,score:0,coins:0,gems:0,cool:0,level});setError('');audio.current?.ambience(true,1);audio.current?.unlock(sound);audio.current?.play('start');change('play');full()}
 useEffect(()=>{const body=document.body,old=body.style.overflow;body.style.overflow='hidden';body.classList.add('miro-workshop-active');window.dispatchEvent(new Event('moymir-workshop-visibility'));const blur=()=>{clear();if(document.hidden&&phase.current==='play')change('pause')};const vis=()=>{if(document.hidden)blur()};const down=(e:KeyboardEvent)=>{if(e.code==='Escape'&&phase.current==='play'){change('pause');return}if(phase.current!=='play')return;const m:Record<string,IslandAction>={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'jump',ArrowUp:'jump',KeyZ:'skill',KeyX:'skill'};if(m[e.code]){e.preventDefault();input.current.key(m[e.code],true)}};const up=(e:KeyboardEvent)=>{const m:Record<string,IslandAction>={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'jump',ArrowUp:'jump',KeyZ:'skill',KeyX:'skill'};if(m[e.code])input.current.key(m[e.code],false)};const el=root.current;const block=(e:Event)=>{e.preventDefault()};for(const name of ['contextmenu','selectstart','dragstart','copy','cut'])el?.addEventListener(name,block);window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',blur);document.addEventListener('visibilitychange',vis);return()=>{body.style.overflow=old;body.classList.remove('miro-workshop-active');window.dispatchEvent(new Event('moymir-workshop-visibility'));window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',vis);for(const name of ['contextmenu','selectstart','dragstart','copy','cut'])el?.removeEventListener(name,block);audio.current?.close();audio.current=null}},[])
 useEffect(()=>{if(mode!=='map')return;let raf=0;const paint=(ms:number)=>{portraits.current.forEach((v,i)=>{const c=v?.getContext('2d');if(!c)return;c.clearRect(0,0,120,100);heroArt(c,HEROES[i],60,84,1.3,1,ms/1000)});raf=requestAnimationFrame(paint)};raf=requestAnimationFrame(paint);return()=>cancelAnimationFrame(raf)},[mode])
 useEffect(()=>{if(mode!=='play')return;let raf=0,last=0,ui=0,acc=0;const loop=(t:number)=>{try{const g=sim.current,delta=last?Math.min(.06,(t-last)/1000):0;last=t;acc+=delta;while(acc>=1/120){const controls=input.current.read();const old={jumps:g.jumps,vy:g.vy,coins:g.coins,gems:g.gems,hp:g.hp,score:g.score,ground:g.ground,cool:g.cool,checkpoint:g.checkpoint};update(g,1/120,controls.axis,controls.jump,controls.skill,heroRef.current,controls.held);if(g.coins>old.coins)audio.current?.play('coin');if(g.gems>old.gems)audio.current?.play('collect');if(g.hp<old.hp)audio.current?.play('hit');if(g.hp>old.hp)audio.current?.play('heart');if(g.cool>old.cool)audio.current?.play('phase');if(g.jumps>old.jumps)audio.current?.play(g.jumps>1?'double':'jump');if(!old.ground&&g.ground&&old.vy>3)audio.current?.play('land');if(g.checkpoint!==old.checkpoint)audio.current?.play('checkpoint');acc-=1/120;if(g.done||g.dead)break}const cv=canvas.current;if(cv?.parentElement){const v=Math.round(H*cv.parentElement.clientWidth/Math.max(1,cv.parentElement.clientHeight));g.view=clamp(v,800,1600);if(cv.width!==g.view)cv.width=g.view;}const ctx=cv?.getContext('2d');if(!ctx)throw Error('Canvas 2D недоступен');draw(ctx,g,heroRef.current);audio.current?.ambience(true,Math.floor((g.level-1)/8)+1);if(t-ui>90||g.done||g.dead){ui=t;setHud({hp:g.hp,score:g.score,coins:g.coins,gems:g.gems,cool:Math.ceil(g.cool),level:g.level})}if(g.done){store(completeProgress(progress,g));audio.current?.play('win');change('won');return}if(g.dead){audio.current?.play('lose');change('lost');return}raf=requestAnimationFrame(loop)}catch(e){setError(String(e));change('pause')}};raf=requestAnimationFrame(loop);return()=>cancelAnimationFrame(raf)},[mode])
 const capture=(e:PointerEvent<HTMLElement>)=>{e.preventDefault();e.stopPropagation();try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}unlockSound()}
 const release=(e:PointerEvent<HTMLElement>)=>{input.current.up(e.pointerId);e.currentTarget.removeAttribute('data-held')}
 const dpad=(e:PointerEvent<HTMLDivElement>)=>{const el=e.currentTarget,buttons=el.querySelectorAll('button'),a=buttons[0].getBoundingClientRect(),b=buttons[1].getBoundingClientRect(),ax=a.x+a.width/2,ay=a.y+a.height/2,bx=b.x+b.width/2,by=b.y+b.height/2,projection=((e.clientX-(ax+bx)/2)*(bx-ax)+(e.clientY-(ay+by)/2)*(by-ay))/Math.max(1,Math.hypot(bx-ax,by-ay));if(Math.abs(projection)<9){input.current.up(e.pointerId);el.removeAttribute('data-held');return}const dir=projection<0?'left':'right';input.current.down(e.pointerId,dir);el.dataset.held=dir}
 const button=(k:IslandAction,label:string,aria:string)=><button type="button" className={'islands-action-'+k} aria-label={aria} onPointerDown={(e:PointerEvent<HTMLButtonElement>)=>{capture(e);e.currentTarget.dataset.held='true';input.current.down(e.pointerId,k)}} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}><b>{label}</b><small>{aria}</small></button>
 const g=sim.current,world=WORLDS[Math.floor((hud.level-1)/8)]
 return createPortal(<div ref={root} className={"islands-root"+(mode==="map"?" islands-menu-open":"")} role="dialog" aria-modal="true" aria-label="Легенда семи островов" onContextMenu={e=>e.preventDefault()}><div className="islands-viewport">
 {mode==='map'?<div className="islands-map"><header><div><small>ПРИКЛЮЧЕНИЕ · 7 МИРОВ</small><h2>Легенда семи островов</h2></div><div><button onClick={toggleSound} aria-label={sound?"Выключить звук":"Включить звук"}>{sound?"🔊":"🔇"}</button><button onClick={full} aria-label="На весь экран">⛶</button><button onClick={onClose} aria-label="Закрыть игру">✕</button></div></header><div className="islands-map-content"><section><h3>Выбери героя</h3><div className="islands-heroes">{HEROES.map((h,i)=><button key={h.id} className={progress.hero===i?'chosen':''} aria-pressed={progress.hero===i} onClick={()=>store({...progress,hero:i})}><canvas ref={v=>{portraits.current[i]=v}} width={120} height={100}/><b>{h.name}</b><small>{h.kind} · {h.ability}</small></button>)}</div></section><section><h3>Карта островов</h3><div className="islands-worlds">{WORLDS.map((w,i)=><div key={w[0]} style={{'--island-color':w[3]} as React.CSSProperties}><strong>{i+1}. {w[0]}</strong><div>{Array.from({length:8},(_,j)=>{const l=i*8+j+1;return <button key={l} disabled={l>progress.unlocked} aria-label={'Уровень '+l} className={selected===l?'chosen':''} onClick={()=>setSelected(l)}>{j===7?'♜':j+1}<small>{progress.stars[l]?'★'.repeat(progress.stars[l]):l>progress.unlocked?'🔒':'·'}</small></button>})}</div></div>)}</div></section></div><footer><span><b>{WORLDS[Math.floor((selected-1)/8)][0]} · {selected%8===0?WORLDS[Math.floor((selected-1)/8)][6]:ROUTES[selected-1].name} · {selected}/56</b><small className="islands-route-hint">{ROUTES[selected-1].hint}</small></span><button onClick={()=>start(selected)}>Играть ▶</button></footer></div>:<>
 <canvas data-player-x={Math.round(sim.current.x)} data-player-y={Math.round(sim.current.y)} data-player-ground={sim.current.ground} className="islands-field" ref={canvas} width={W} height={H}/><div className="islands-hud" data-audio={audioState}><span className="islands-life">{'♥'.repeat(Math.max(0,hud.hp))}{'♡'.repeat(Math.max(0,3-hud.hp))}</span><span>◉ {hud.coins}</span><span>◆ {hud.gems}/3</span><span>{hud.score} оч.</span><span className="islands-mission">{missionStatus(g)}</span><span className="islands-title">{ROUTES[hud.level-1].name} · {hud.level}</span><button aria-label={sound?"Выключить звук":"Включить звук"} onClick={()=>{if(sound&&audioState==='blocked')unlockSound();else toggleSound()}}>{sound?(audioState==='blocked'?"🔊!":"🔊"):"🔇"}</button><button aria-label="Пауза" onClick={()=>change('pause')}>Ⅱ</button><button aria-label="Выход" onClick={()=>change('pause')}>✕</button></div>
 {mode==='play'&&g.noticeTime>0&&<div className="islands-mission-notice" role="status">{g.notice}</div>}{mode==='play'?<div className="islands-controls"><div className="islands-dpad" onPointerDown={e=>{capture(e);dpad(e)}} onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))dpad(e)}} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}><button type="button" aria-label="Влево">◀</button><span className="islands-pad-center" aria-hidden="true">●</span><button type="button" aria-label="Вправо">▶</button></div><div className="islands-center-action">{button('skill',hud.cool?String(hud.cool):'✦','Способность')}</div><div className="islands-right-action">{button('jump','A','Прыжок')}</div></div>:<div className="islands-overlay"><section><small>{world[0]} · {hud.level}/56</small><h2>{mode==='won'?'Остров пройден!':mode==='lost'?'Попробуй ещё раз':'Пауза'}</h2><p>{error|| (mode==='won'?'★'.repeat(progress.stars[hud.level]||1)+' · '+hud.score+' очков':mode==='lost'?'Очки: '+hud.score:'Прогресс открытых уровней сохранён.')}</p>{mode==='pause'&&!error&&<button onClick={resume}>Продолжить ▶</button>}{mode==='won'&&hud.level<56&&<button onClick={()=>start(hud.level+1)}>Следующий уровень ▶</button>}{mode==='lost'&&<button onClick={()=>start(g.level)}>Повторить ↻</button>}<button onClick={()=>{setSelected(progress.unlocked);change('map')}}>Карта островов</button><button onClick={onClose}>Выйти в аркады</button></section></div>}
 </>}
 </div></div>,document.body)
}
