import type {Sound} from './arcadeSound'
import {POWERS,powerOrder,type Power} from './actionPower'
export type Game='maze'|'orbit'|'repair'|'memory'
export const W=720,H=440,MAX_STAGE=12
export const stages=(game:Game)=>12
export const dimensions=(game:Game)=>game==='maze'?{w:440,h:560}:game==='repair'?{w:W,h:H}:{w:480,h:620}
export type Point={x:number;y:number}
type Rect=Point&{w:number;h:number}
type Hazard=Point&{vx:number;vy:number;r:number;phase:number;homeX:number;homeY:number;cooldown?:number;patrol?:number[];kind?:number;fireDelay?:number;warning?:number;aim?:Point;passed?:boolean}
type Item=Point&{taken:boolean;power?:Power}
export type Pulse=Point&{vx:number;vy:number;life:number;bounces:number;trail:Point[];trailTimer:number}
type Brick=Rect&{hp:number;max:number;core?:boolean}
export type Trap=Point&{r:number;phase:number;period:number}
export const trapActive=(t:Trap,time:number)=>((time+t.phase)%t.period)>=t.period-1.15
export const trapWarning=(t:Trap,time:number)=>((time+t.phase)%t.period)>=t.period-2.0
export type Input={x:number;y:number;jump:boolean;action:boolean;target:Point|null;route?:boolean}
export const emptyInput=():Input=>({x:0,y:0,jump:false,action:false,target:null})
export type State={game:Game;level:number;lives:number;score:number;time:number;limit:number;stageDone:boolean;lost:boolean;player:Point;checkpoint:Point;worldWidth:number;width:number;height:number;vx:number;vy:number;grounded:boolean;airJump:boolean;jumpBuffer:number;coyote:number;invuln:number;walls:Rect[];items:Item[];hazards:Hazard[];gate:Rect;next:number;total:number;collected:number;ball:Point;ballV:Point;launched:boolean;bricks:Brick[];paddle:number;wide:number;laserNext:number;beams:number;flash:number;message:string;bonus:Record<Power,number>;bonusNotice:string;noticeTime:number;nextBonus:number;bonusIndex:number;pulseWave:number;dashCooldown:number;dashTime:number;guardCells:number[];traps:Trap[];shots:Pulse[];events:Sound[];nearMisses:number;combo:number;comboTime:number;maxCombo:number;bonusBag:Power[];dropCount:number;particles:(Point&{vx:number;vy:number;t:number;color:string})[]}
export const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v))
const near=(a:Point,b:Point,r:number)=>Math.hypot(a.x-b.x,a.y-b.y)<r
const intersects=(p:Point,r:number,b:Rect)=>p.x+r>b.x&&p.x-r<b.x+b.w&&p.y+r>b.y&&p.y-r<b.y+b.h
const hazard=(x:number,y:number,vx=0,vy=0,r=17,phase=0):Hazard=>({x,y,vx,vy,r,phase,homeX:x,homeY:y})
function burst(s:State,x:number,y:number,color:string){for(let i=0;i<12;i++){const a=i*Math.PI/6;s.particles.push({x,y,vx:Math.cos(a)*90,vy:Math.sin(a)*90,t:.45,color})}}
function collect(s:State,p:Point){s.collected++;s.events.push('collect');if(s.game==='orbit'){s.combo++;s.comboTime=2.8;s.maxCombo=Math.max(s.maxCombo,s.combo);s.score+=100+Math.min(4,s.combo-1)*25;if(s.combo%5===0){s.events.push('combo');s.bonusNotice='Комбо ×'+s.combo;s.noticeTime=1.4}}else {s.score+=100;if(s.game==='maze'&&s.collected===s.total){s.events.push('gate');s.bonusNotice='Выход открыт!';s.noticeTime=3}else if(s.game==='maze'&&s.collected%3===0){s.dashCooldown=0;s.events.push('phase');s.bonusNotice='Фаза заряжена';s.noticeTime=2}else if(s.game==='repair'){s.events.push('checkpoint');if(s.collected%3===0){s.bonus.shield=5;s.events.push('shield');s.bonusNotice='Щит на 5 секунд';s.noticeTime=2}}}burst(s,p.x,p.y,'#ffe17b');s.flash=.25}
function hit(s:State){if(s.invuln>0||s.bonus.shield>0||s.dashTime>0||s.stageDone||s.lost)return;s.lives--;s.events.push('hit');s.combo=0;s.comboTime=0;s.invuln=1.6;s.flash=.3;burst(s,s.player.x,s.player.y,'#ff836d');if(!s.lives)s.lost=true}
function complete(s:State){if(!s.stageDone&&!s.lost){s.score+=250+s.lives*100;s.stageDone=true;s.events.push('win');burst(s,s.player.x,s.player.y,'#7effc6')}}
export function createStage(game:Game,level=1,lives=3,score=0,rng=Math.random):State{
 const d=dimensions(game);const s:State={game,level,lives,score,time:0,limit:game==='orbit'?30+Math.floor((level-1)/2)*4:game==='memory'?0:100+level*5,stageDone:false,lost:false,player:{x:50,y:50},checkpoint:{x:50,y:50},worldWidth:d.w,width:d.w,height:d.h,vx:0,vy:0,grounded:false,airJump:false,jumpBuffer:0,coyote:0,invuln:0,walls:[],items:[],hazards:[],gate:{x:0,y:0,w:0,h:0},next:.6,total:0,collected:0,ball:{x:360,y:356},ballV:{x:0,y:0},launched:false,bricks:[],paddle:112,wide:0,laserNext:0,beams:0,flash:0,message:'',bonus:{shield:0,pulse:0,magnet:0,slow:0,heart:0,wide:0,big:0,laser:0,bomb:0},bonusNotice:'',noticeTime:0,nextBonus:2.4,bonusIndex:0,pulseWave:0,dashCooldown:0,dashTime:0,guardCells:[],traps:[],shots:[],events:[],nearMisses:0,combo:0,comboTime:0,maxCombo:0,bonusBag:[...powerOrder],dropCount:0,particles:[]}
 if(game==='maze'){
  const cols=7,rows=9,cw=60,ch=60,ox=10,oy=10,cells=Array(cols*rows).fill(1),stack=[0];cells[0]=0
  while(stack.length){const a=stack[stack.length-1],x=a%cols,y=Math.floor(a/cols),ns=[[2,0],[-2,0],[0,2],[0,-2]].filter(([dx,dy])=>x+dx>=0&&x+dx<cols&&y+dy>=0&&y+dy<rows&&cells[a+dx+dy*cols]);if(!ns.length){stack.pop();continue}const [dx,dy]=ns[Math.floor(rng()*ns.length)],b=a+dx+dy*cols;cells[a+(dx+dy*cols)/2]=0;cells[b]=0;stack.push(b)}
  // Braid the maze: connect dead ends and add alternate routes, not isolated pockets.
  const neighbors=(i:number)=>{const x=i%cols,y=Math.floor(i/cols);return [[1,0],[-1,0],[0,1],[0,-1]].flatMap(([dx,dy])=>x+dx>=0&&x+dx<cols&&y+dy>=0&&y+dy<rows?[i+dx+dy*cols]:[])}
  for(let i=0;i<cells.length;i++)if(!cells[i]&&neighbors(i).filter(j=>!cells[j]).length===1){const options=neighbors(i).filter(j=>cells[j]&&neighbors(j).some(k=>k!==i&&!cells[k]));if(options.length)cells[options[Math.floor(rng()*options.length)]]=0}
  for(let i=0;i<cells.length;i++)if(cells[i]&&neighbors(i).filter(j=>!cells[j]).length>=2&&rng()<Math.max(.09,.24-level*.012))cells[i]=0
  const p=(i:number)=>({x:ox+(i%cols+.5)*cw,y:oy+(Math.floor(i/cols)+.5)*ch})
  const open=cells.map((v,i)=>!v&&i>0&&i!==cells.length-1?i:-1).filter(i=>i>=0)
  for(let i=0;i<cells.length;i++)if(cells[i])s.walls.push({x:ox+i%cols*cw,y:oy+Math.floor(i/cols)*ch,w:cw,h:ch})
  s.player=p(0);const exit=p(cells.length-1);s.gate={x:exit.x-22,y:exit.y-22,w:44,h:44};s.total=Math.min(11,3+Math.floor((level-1)*.75))
  const required=[0,cells.length-1]
  for(let i=0;i<s.total;i++){const k=Math.floor(rng()*open.length),id=open.splice(k,1)[0];required.push(id);s.items.push({...p(id),taken:false})}
  // Only patrol edges that can be removed entirely without disconnecting any objective.
  const blocked=new Set<number>()
  const connected=(extra:number[],target?:number)=>{const avoid=new Set([...blocked,...extra]),seen=new Set([0]),q=[0];for(let j=0;j<q.length;j++)for(const n of neighbors(q[j]))if(!cells[n]&&!avoid.has(n)&&!seen.has(n)){seen.add(n);q.push(n)}return required.every(i=>seen.has(i))&&(target===undefined||seen.has(target))}
  const edges:number[][]=[]
  for(const a of open)if(a%cols+Math.floor(a/cols)>=3)for(const b of neighbors(a))if(b>a&&open.includes(b)&&b%cols+Math.floor(b/cols)>=3)edges.push([a,b])
  for(let i=edges.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[edges[i],edges[j]]=[edges[j],edges[i]]}
  const count=Math.min(6,1+Math.floor((level-1)/2))
  for(const [a,b] of edges){if(s.hazards.length>=count)break;if(blocked.has(a)||blocked.has(b)||!connected([a,b]))continue;const A=p(a),B=p(b);blocked.add(a);blocked.add(b);const h=hazard(A.x,A.y,B.x-A.x,B.y-A.y,12,rng()*6.28);h.patrol=[a,b];h.fireDelay=2.8+s.hazards.length*1.35+rng();s.hazards.push(h)}
  // Electrified side corridors: never remove the last safe path to an objective.
  if(level>=4){for(const i of open){if(s.traps.length>=Math.min(4,Math.floor(level/3)))break;if(blocked.has(i)||required.includes(i)||i%cols+Math.floor(i/cols)<3||!connected([i]))continue;blocked.add(i);s.traps.push({...p(i),r:23,phase:rng()*4,period:4.5})}}
  s.guardCells=[...blocked]
  const safe=open.filter(i=>!blocked.has(i)&&!required.includes(i)&&connected([],i))
  // Optional capsules do not count as required batteries.
  for(const power of (level>=3?['shield','heart']:['shield']) as Power[]){if(safe.length){const i=safe.splice(Math.floor(rng()*safe.length),1)[0];s.items.push({...p(i),taken:false,power})}}

 }else if(game==='orbit'){s.player={x:d.w/2,y:d.h-100};s.total=6+Math.min(20,level*2)}
 else if(game==='repair'){
  s.player={x:55,y:400};s.checkpoint={...s.player};s.grounded=true;s.limit=100+level*8
  const routes=[[335,260,185,120,190,265,330,260,185,110,180,255],[340,260,180,100,175,250,325,255,175,95,170,250,175],[340,265,185,105,185,260,335,255,175,100,180,255,180,105]];const heights=[...routes[(level-1)%3],...Array.from({length:Math.min(18,Math.max(0,level-3)*2)},(_,i)=>[185,255,325,255,185,110][i%6])];if(level>3){const last=routes[(level-1)%3].at(-1)!;for(let i=routes[(level-1)%3].length;i<heights.length;i++)heights[i]=Math.max(100,Math.min(340,(i===routes[(level-1)%3].length?last:heights[i-1])+(i%4<2?65:-65)))}
  const platforms:Rect[]=[];let x=105
  for(let i=0;i<heights.length;i++){const w=120+((i*37+level*21)%58);platforms.push({x,y:heights[i],w,h:14});x+=w+42+((i*17+level*12)%28)}
  s.worldWidth=x+90;s.walls=[{x:0,y:420,w:s.worldWidth,h:20},...platforms]
  s.items=platforms.filter((_,i)=>i%2===0&&i!==platforms.length-1).map(p=>({x:p.x+p.w/2,y:p.y-36,taken:false}));s.total=s.items.length
  for(let i=3;i<platforms.length-1;i+=6){const b=platforms[i];s.items.push({x:b.x+b.w/2,y:b.y-36,taken:false,power:Math.floor(i/6)%2?'heart':'shield'})}
  const p=platforms[platforms.length-1];s.gate={x:p.x+p.w/2-22,y:p.y-60,w:44,h:60}
  for(let i=0;i<platforms.length-1;i+=2){const a=platforms[i];s.hazards.push(hazard(a.x+a.w/2,397,45+level*15,0,15,i*.8))}
  for(let i=3;i<platforms.length-1;i+=4){const a=platforms[i];s.hazards.push(hazard(a.x+a.w/2,a.y-18,Math.min(32,a.w/4),0,13,i*.8))}
  // Moving overhead crushers appear in later areas. Each is offset from chip/checkpoint platforms.
  if(level>=4)for(let i=5;i<platforms.length-1;i+=Math.max(4,9-Math.floor(level/2))){if(i%2===0)continue;const a=platforms[i],h=hazard(a.x+a.w*.72,a.y-100,0,65,17,i*.85);h.kind=3;s.hazards.push(h)}
  if(level>=7)for(let i=7;i<platforms.length-1;i+=6){const a=platforms[i];s.traps.push({x:a.x+a.w*.2,y:a.y-12,r:21,phase:i*.38,period:4.8})}

 }else{
  s.player={x:d.w/2,y:d.h-42};s.ball={x:d.w/2,y:d.h-80};s.total=0;s.limit=0
  const rows=Math.min(8,3+level),pattern=level-1
  for(let row=0;row<rows;row++)for(let col=0;col<7;col++){
   if(pattern===1&&(row+col)%5===0||pattern===2&&Math.abs(col-3)>Math.min(3,row+1)||pattern===3&&row%2===1&&col%3===1||pattern===4&&Math.abs(col-3)+Math.abs(row-(rows-1)/2)>4.8||pattern===5&&(row===2||row===5)&&col!==0&&col!==6||pattern===6&&row>0&&row<rows-1&&col>0&&col<6&&col!==3||pattern===7&&row%3===1&&Math.abs(col-3)<2||pattern===8&&Math.abs(col-3)>Math.min(3,Math.floor(row/2)+1)||pattern===9&&row%2===1&&col%2===0||pattern===10&&Math.abs(col-3)+Math.abs(row-(rows-1)/2)>4.4||pattern===11&&row>0&&row<rows-1&&Math.abs(col-3)===1)continue
   const core=level>=7&&col===3&&row===0, hp=core?4:level>=5&&(row*3+col)%7===0?3:level>1&&(row+col)%4===0?2:1
   s.bricks.push({x:15+col*65,y:34+row*35,w:59,h:27,hp,max:hp,core})
  }
  s.total=s.bricks.length
 }
 return s
}
function slide(s:State,dx:number,dy:number){const p=s.player,rad=15;const x=clamp(p.x+dx,25,s.width-25),y=clamp(p.y+dy,25,s.height-25);if(!s.walls.some(b=>intersects({x,y:p.y},rad,b)))p.x=x;if(!s.walls.some(b=>intersects({x:p.x,y},rad,b)))p.y=y}
// A tap selects a destination; BFS uses only corridors. It never collects objectives automatically.
export function mazeWaypoint(s:State,target:Point):Point|null{
 const cell=(p:Point)=>Math.max(0,Math.min(8,Math.floor((p.y-10)/60)))*7+Math.max(0,Math.min(6,Math.floor((p.x-10)/60)))
 const center=(i:number)=>({x:40+i%7*60,y:40+Math.floor(i/7)*60})
 const walls=new Set(s.walls.map(b=>cell({x:b.x+30,y:b.y+30}))),start=cell(s.player),end=cell(target)
 if(walls.has(end))return null
 const avoid=new Set(s.guardCells.filter(i=>i!==start&&i!==end))
 const q=[start],prev=new Map<number,number>([[start,-1]])
 for(let j=0;j<q.length&&!prev.has(end);j++){const n=q[j],x=n%7,y=Math.floor(n/7);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Y=y+dy,k=Y*7+X;if(X>=0&&X<7&&Y>=0&&Y<9&&!walls.has(k)&&!avoid.has(k)&&!prev.has(k)){prev.set(k,n);q.push(k)}}}
 if(!prev.has(end))return null
 if(start===end)return center(end)
 let n=end;while(prev.get(n)!==start)n=prev.get(n)!
 const c=center(start),d=center(n)
 // Align with the corridor before turning. A small snap prevents sticking to inside corners.
 if(d.x!==c.x&&Math.abs(s.player.y-c.y)>3)return {x:s.player.x,y:c.y}
 if(d.y!==c.y&&Math.abs(s.player.x-c.x)>3)return {x:c.x,y:s.player.y}
 return d
}
// Energy pulses are finite-lived, reflect independently on each axis, and never enter walls.
export function stepMazeShots(s:State,dt:number){
 const blocked=(x:number,y:number)=>x<15||x>s.width-15||y<15||y>s.height-15||s.walls.some(b=>intersects({x,y},4,b))
 for(const q of s.shots){
  q.life-=dt;q.trailTimer+=dt
  if(q.trailTimer>=.045){q.trailTimer=0;q.trail.unshift({x:q.x,y:q.y});if(q.trail.length>5)q.trail.pop()}
  const x=q.x+q.vx*dt,y=q.y+q.vy*dt;let bounce=false
  if(blocked(x,q.y)){q.vx=-q.vx;bounce=true}else q.x=x
  if(blocked(q.x,y)){q.vy=-q.vy;bounce=true}else q.y=y
  if(bounce){s.events.push('bounce');q.bounces--;burst(s,q.x,q.y,'#ffb16b');if(q.bounces<0)q.life=0}
  if(q.life>0&&near(q,s.player,19)){if(s.dashTime>0){s.events.push('shield');s.score+=20;burst(s,q.x,q.y,'#8de6ff')}else hit(s);q.life=0}
 }
 s.shots=s.shots.filter(q=>q.life>0)
}
function guardFire(s:State,h:Hazard,dt:number){
 if(!h.patrol)return
 h.fireDelay=(h.fireDelay??3)-dt
 if((h.warning??0)>0){
  h.warning=Math.max(0,h.warning!-dt)
  if(h.warning===0&&h.aim){const v=115+s.level*8,dir=h.aim;if(s.shots.length<Math.min(7,2+Math.floor(s.level/2))){s.shots.push({x:h.x,y:h.y,vx:dir.x*v,vy:dir.y*v,life:4.5,bounces:s.level>=5?3:2,trail:[],trailTimer:0});s.events.push('shot')}h.aim=undefined;h.fireDelay=Math.max(2.6,4.7-s.level*.24)}
  return
 }
 if(h.fireDelay>0)return
 // Telegraph one cardinal direction along an open corridor, prioritizing the player's direction.
 const dx=s.player.x-h.x,dy=s.player.y-h.y
 if(Math.hypot(dx,dy)>260||Math.hypot(s.player.x-40,s.player.y-40)<65){h.fireDelay=.75;return}
 const options=[{x:1,y:0},{x:-1,y:0},{x:0,y:1},{x:0,y:-1}].filter(d=>!s.walls.some(b=>intersects({x:h.x+d.x*25,y:h.y+d.y*25},5,b)))
 options.sort((a,b)=>(b.x*dx+b.y*dy)-(a.x*dx+a.y*dy))
 if(options.length){h.aim=options[0];h.warning=.7;s.events.push('warn')}else h.fireDelay=.8
}
export function tick(s:State,dt:number,input:Input,rng=Math.random){
 if(s.stageDone||s.lost)return;if(s.events.length>64)s.events.splice(0,s.events.length-64);dt=clamp(dt,0,.033);s.time+=dt;s.comboTime=Math.max(0,s.comboTime-dt);if(s.comboTime===0)s.combo=0;s.invuln=Math.max(0,s.invuln-dt);s.flash=Math.max(0,s.flash-dt);s.noticeTime=Math.max(0,s.noticeTime-dt);s.pulseWave=Math.max(0,s.pulseWave-dt);s.beams=Math.max(0,s.beams-dt);s.dashCooldown=Math.max(0,s.dashCooldown-dt);s.dashTime=Math.max(0,s.dashTime-dt);for(const k of Object.keys(s.bonus) as Power[])s.bonus[k]=Math.max(0,s.bonus[k]-dt)
 for(const p of s.particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.t-=dt}s.particles=s.particles.filter(p=>p.t>0)
 const p=s.player,mag=Math.max(1,Math.hypot(input.x,input.y))
 if(s.game==='maze'){
  let dx=input.x/mag,dy=input.y/mag
  if(input.target){const target=input.route?mazeWaypoint(s,input.target):input.target;if(target){const a=target.x-p.x,b=target.y-p.y,m=Math.hypot(a,b);if(m>3){dx=a/m;dy=b/m}else{dx=dy=0}}else dx=dy=0}
  if(input.action&&s.dashCooldown<=0){s.dashTime=3;s.dashCooldown=9;s.events.push('phase');s.bonusNotice="Фазовый проход";s.noticeTime=2}
  const speed=s.dashTime>0?225:185;slide(s,dx*speed*dt,dy*speed*dt)
  for(const t of s.traps)if(trapActive(t,s.time)&&near(p,t,t.r+12))hit(s)
  for(const h of s.hazards){const k=(Math.sin(s.time*(.75+s.level*.07)+h.phase)+1)/2;h.x=h.homeX+k*h.vx;h.y=h.homeY+k*h.vy;h.cooldown=Math.max(0,(h.cooldown||0)-dt);if(near(p,h,25)&&!h.cooldown){hit(s);h.cooldown=4;s.invuln=Math.max(s.invuln,2.4)}guardFire(s,h,dt)}
  stepMazeShots(s,dt)
  for(const i of s.items)if(!i.taken&&near(p,i,27)){i.taken=true;if(i.power)applyPower(s,i.power);else collect(s,i)}
  if(s.collected===s.total&&intersects(p,16,s.gate))complete(s)
 }else if(s.game==='orbit'){
  const target=input.target
  if(target){const d=Math.hypot(target.x-p.x,target.y-p.y),k=Math.min(1,290*dt/Math.max(1,d));p.x+= (target.x-p.x)*k;p.y+=(target.y-p.y)*k}else{p.x+=input.x/mag*260*dt;p.y+=input.y/mag*260*dt}
  p.x=clamp(p.x,24,s.width-24);p.y=clamp(p.y,35,s.height-35)
  s.next-=dt;if(s.next<=0){
   const wave=Math.floor(s.time/7)%3,formation=s.level>=5?wave:0;
   const x=35+rng()*(s.width-70),v=135+levelSpeed(s.level,s.time),pattern=formation===2?3:s.level>=4&&rng()<.12+s.level*.012?2:1;
   for(let j=0;j<pattern;j++){const h=hazard(j?clamp(x+(x<s.width/2?1:-1)*j*110,32,s.width-32):x,-35-j*100,formation===1?(j%2?1:-1)*(65+s.level*5):(rng()-.5)*(45+s.level*6),v*(.8+rng()*.28),15+rng()*12);h.kind=formation===1?1:formation===2?2:Math.floor(rng()*3);s.hazards.push(h)}
   const gx=clamp(x+(x<s.width/2?125:-125),30,s.width-30);s.items.push({x:gx,y:-35,taken:false});if(s.level>=3&&rng()<.22)s.items.push({x:clamp(gx+(gx<s.width/2?45:-45),25,s.width-25),y:-90,taken:false});s.next=Math.max(.78,1.25-s.level*.031-s.time*.002)
  }
  s.nextBonus-=dt;if(s.nextBonus<=0){if(!s.bonusBag.length){s.bonusBag=[...powerOrder];for(let j=s.bonusBag.length-1;j>0;j--){const k=Math.floor(rng()*(j+1));[s.bonusBag[j],s.bonusBag[k]]=[s.bonusBag[k],s.bonusBag[j]]}}const power=s.bonusBag.shift()!;s.bonusIndex++;s.items.push({x:clamp(s.player.x+(rng()-.5)*140,48,s.width-48),y:-28,taken:false,power});s.nextBonus=4.2+rng()*1.2}
  const slow=s.bonus.slow>0?.48:1
  for(const h of s.hazards){h.x+=h.vx*dt*slow;h.y+=h.vy*dt*slow;if(h.x<h.r||h.x>s.width-h.r){h.x=clamp(h.x,h.r,s.width-h.r);h.vx=-h.vx}}
  // Resolve pickups before collisions so a shield or pulse saves the player on the same frame.
  for(const i of s.items){
   i.y+=(145+levelSpeed(s.level,s.time)*.72)*dt*slow
   if(!i.power&&s.bonus.magnet>0){const d=Math.hypot(p.x-i.x,p.y-i.y);if(d<170&&d>1){const k=Math.min(1,dt*360/d);i.x+=(p.x-i.x)*k;i.y+=(p.y-i.y)*k}}
   if(!i.taken&&near(p,i,i.power?34:28)){i.taken=true;if(i.power)applyPower(s,i.power);else collect(s,i)}
  }
  for(const h of s.hazards){if(near(p,h,h.r+17)){if(s.bonus.shield>0){s.events.push('shield');burst(s,h.x,h.y,'#69dfff');s.score+=20}else hit(s);h.y=s.height+100}else if(!h.passed&&Math.abs(h.y-p.y)<17&&Math.abs(h.x-p.x)<h.r+50){h.passed=true;s.nearMisses++;s.score+=30;s.events.push('near');s.bonusNotice='Опасное сближение +30';s.noticeTime=1.2}}
  s.hazards=s.hazards.filter(h=>h.y<s.height+60);s.items=s.items.filter(i=>!i.taken&&i.y<s.height+30)
  if(s.time>=s.limit){if(s.collected>=s.total)complete(s);else{s.message='Не хватило кристаллов';s.lost=true}}
 }else if(s.game==='repair'){
  const old=p.y;let dir=input.x;if(input.target)dir=clamp((input.target.x-p.x)/25,-1,1);p.x=clamp(p.x+dir*235*dt,18,s.worldWidth-18)
  s.coyote=s.grounded?.1:Math.max(0,s.coyote-dt);s.jumpBuffer=Math.max(0,s.jumpBuffer-dt)
  if(input.jump)s.jumpBuffer=.13
  if(s.jumpBuffer>0&&(s.grounded||s.coyote>0||!s.airJump)){const ground=s.grounded||s.coyote>0;s.vy=ground?-490:-390;s.grounded=false;s.coyote=0;s.airJump=!ground;s.jumpBuffer=0;s.events.push(ground?'jump':'double');if(!ground){burst(s,p.x,p.y+18,'#8de6ff');s.bonusNotice='Двойной прыжок';s.noticeTime=1.2}}
  if(s.grounded&&!s.walls.some(b=>Math.abs(p.y+20-b.y)<2&&p.x+12>b.x&&p.x-12<b.x+b.w))s.grounded=false
  if(!s.grounded){s.vy+=960*dt;p.y+=s.vy*dt;if(s.vy>=0){const b=s.walls.filter(b=>old+20<=b.y+2&&p.y+20>=b.y&&p.x+12>b.x&&p.x-12<b.x+b.w).sort((a,b)=>a.y-b.y)[0];if(b){p.y=b.y-20;s.vy=0;s.grounded=true;s.airJump=false;s.events.push('land')}}}
  for(const h of s.hazards){h.x=h.homeX+Math.sin(s.time*(1.2+s.level*.14)+h.phase)*h.vx;h.y=h.homeY+Math.sin(s.time*1.65+h.phase)*h.vy;if(near(p,h,29)){const before=s.lives;hit(s);if(s.lives<before){p.x=s.checkpoint.x;p.y=s.checkpoint.y;s.vy=0;s.grounded=true;s.airJump=false;s.jumpBuffer=0;s.invuln=2.4}}}
  for(const t of s.traps)if(trapActive(t,s.time)&&near(p,t,t.r+10)){const before=s.lives;hit(s);if(s.lives<before){p.x=s.checkpoint.x;p.y=s.checkpoint.y;s.vy=0;s.grounded=true;s.airJump=false;s.invuln=2.4}}
  for(const i of s.items)if(!i.taken&&near(p,i,31)){i.taken=true;if(i.power){applyPower(s,i.power);continue}collect(s,i);const support=s.walls.find(b=>i.x>b.x&&i.x<b.x+b.w&&Math.abs(i.y+36-b.y)<2);if(support)s.checkpoint={x:i.x,y:support.y-20}}
  if(s.collected===s.total&&intersects(p,14,s.gate))complete(s)
 }else{
  if(input.target)p.x=clamp(input.target.x,s.paddle/2,s.width-s.paddle/2);else p.x=clamp(p.x+input.x*360*dt,s.paddle/2,s.width-s.paddle/2)
  for(const i of s.items){if(i.taken||!i.power)continue;i.y+=100*dt;if(i.y>=pyFor(s)-9&&i.y<=pyFor(s)+12&&Math.abs(i.x-p.x)<s.paddle/2+12){i.taken=true;breakoutPower(s,i.power)}}s.items=s.items.filter(i=>!i.taken&&i.y<s.height+30)
  if(s.bonus.laser>0){s.laserNext-=dt;if(s.laserNext<=0){s.laserNext=.6;s.beams=.12;s.events.push('laser');for(const x of [p.x-s.paddle*.35,p.x+s.paddle*.35]){const b=s.bricks.filter(b=>b.hp>0&&x>=b.x&&x<=b.x+b.w).sort((a,b)=>b.y-a.y)[0];if(b)damageBrick(s,b,rng)}}}
  if(s.wide>0){s.wide-=dt;if(s.wide<=0)s.paddle=112}
  const b=s.ball,v=s.ballV,r=s.bonus.big>0?15:8,py=s.height-55
  if(!s.launched){b.x=p.x;b.y=s.height-80;if(input.action){s.launched=true;s.events.push('launch');v.x=105*(rng()<.5?-1:1);v.y=-315-Math.min(7,s.level)*18}}
  else{
   const oldX=b.x,oldY=b.y;b.x+=v.x*dt;b.y+=v.y*dt
   if(b.x<r){b.x=r;v.x=Math.abs(v.x)}if(b.x>s.width-r){b.x=s.width-r;v.x=-Math.abs(v.x)}if(b.y<r){b.y=r;v.y=Math.abs(v.y)}
   if(v.y>0&&oldY+r<=py&&b.y+r>=py&&Math.abs(b.x-p.x)<s.paddle/2+r){s.events.push('paddle');b.y=py-r;const offset=clamp((b.x-p.x)/(s.paddle/2),-1,1),speed=Math.min(s.bonus.slow>0?300:520,Math.hypot(v.x,v.y)+7);v.x=speed*Math.sin(offset*1.05);v.y=-speed*Math.cos(offset*1.05)}
   for(const brick of s.bricks){if(brick.hp>0&&intersects(b,r,brick)){damageBrick(s,brick,rng,s.bonus.big>0?2:1);if(oldY+r<=brick.y||oldY-r>=brick.y+brick.h){v.y=-v.y;b.y=oldY}else{v.x=-v.x;b.x=oldX}break}}
   if(b.y>s.height+r){if(s.bonus.shield>0){s.bonus.shield=0;s.events.push('shield');b.y=s.height-10;v.y=-Math.max(220,Math.abs(v.y));s.bonusNotice='Сетка спасла шар';s.noticeTime=2}else{hit(s);s.launched=false;s.ballV={x:0,y:0};s.invuln=0}}
   }
  if(s.bricks.every(b=>b.hp===0))complete(s)
 }
 if(s.limit>0&&s.game!=='orbit'&&s.time>=s.limit&&!s.stageDone){s.message='Время закончилось';s.lost=true}
}
const pyFor=(s:State)=>s.height-55
const levelSpeed=(level:number,time:number)=>Math.min(10,level)*11+time*1.4

export function cameraX(s:State){return s.game==='repair'?clamp(s.player.x-W*.36,0,Math.max(0,s.worldWidth-W)):0}

export function applyPower(s:State,power:Power){
 const p=POWERS[power];s.events.push(power);s.bonusNotice=p.label+'!';s.noticeTime=2.6;s.score+=35;burst(s,s.player.x,s.player.y,p.color)
 if(power==='pulse'){for(const h of s.hazards)burst(s,h.x,h.y,'#ffc46c');s.score+=s.hazards.length*25;s.hazards=[];s.pulseWave=.65}
 else if(power==='heart'){s.lives=Math.min(3,s.lives+1)}
 else s.bonus[power]=p.duration
}
export const stageName=(game:Game,level:number)=>({
 maze:['Входной шлюз','Жилой сектор','Лаборатория','Хранилище','Грузовой отсек','Реактор','Командный центр','Эвакуация','Электросеть','Карантин','Главный сервер','Последний шлюз'],
 orbit:['Орбита','Пыль кометы','Каменный пояс','Ледяное поле','Двойной поток','Красная туманность','Метеорный шторм','Дальний рубеж','Двойные кометы','Обломки станции','Кольца гиганта','Граница системы'],
 repair:['Склад','Конвейер','Цех','Энергоблок','Вентиляция','Верхняя станция','Прессовый цех','Линия высокого напряжения','Шахта лифта','Сборочный комплекс','Аварийный реактор','Крыша завода'],
 memory:['Разминка','Кристаллы','Барьер','Усиленная броня','Тройные блоки','Реактор','Энергокристалл','Броневая башня','Пирамида','Сотовая сеть','Алмазное ядро','Последний реактор']
}[game][level-1]||'Миссия')

export function missionHint(game:Game,level:number){
 if(game==='maze')return level>=9?'Высокое напряжение · обходи красные плитки, береги фазу':level>=4?'Ловушки предупреждают жёлтым · ищи безопасный обход':'Собери батареи · зелёный шлюз откроется'
 if(game==='orbit')return level>=9?'Тройные потоки · держи свободный путь к отступлению':level>=5?'Боковые потоки чередуются с метеорами':'Собери норму кристаллов и продержись до конца'
 if(game==='repair')return level>=7?'Прессы и электричество · прыгай между безопасными площадками':level>=4?'Следи за вертикальными прессами и пилами':'Чипы отмечают контрольные точки'
 return level>=7?'Уничтожь бронированное ядро · поймай лазеры':level>=3?'Усиленные блоки требуют нескольких ударов':'Отражай шар и лови бонусы'
}

export function breakoutPower(s:State,k:Power){
 s.bonusNotice=POWERS[k].label;s.noticeTime=2.5;s.events.push(k)
 if(k==='bomb'){const before=s.lives;hit(s);s.pulseWave=.45;burst(s,s.player.x,s.player.y,'#ff6b74');if(s.lives<before){s.launched=false;s.ballV={x:0,y:0}}return}
 if(k==='wide'){s.wide=12;s.paddle=180}
 else if(k==='heart')s.lives=Math.min(3,s.lives+1)
 else if(k==='slow'){s.bonus.slow=8;const speed=Math.hypot(s.ballV.x,s.ballV.y);if(speed>270){s.ballV.x*=270/speed;s.ballV.y*=270/speed}}
 else if(k==='shield')s.bonus.shield=12
 else if(k==='big'||k==='laser')s.bonus[k]=POWERS[k].duration
 s.score+=35
}
export function damageBrick(s:State,b:Brick,rng=Math.random,damage=1){
 if(b.hp<=0)return;b.hp=Math.max(0,b.hp-damage);s.events.push('brick');s.combo++;s.comboTime=4;s.score+=50;burst(s,b.x+b.w/2,b.y+b.h/2,'#ffcf70')
 if(s.combo%5===0){s.score+=s.combo*10;s.events.push('combo');s.bonusNotice='Серия ×'+s.combo;s.noticeTime=1.5}
 if(b.hp===0){s.collected++;if(b.core){s.bonusNotice='Ядро разрушено!';s.noticeTime=2;s.items.push({x:b.x+b.w/2,y:b.y+b.h,taken:false,power:'laser'})}else if(s.collected%3===0){const bag:Power[]=['wide','big','laser','slow','shield','heart','bomb'];const power=s.dropCount<3?bag[s.dropCount]:bag[Math.floor(rng()*bag.length)];s.dropCount++;s.items.push({x:b.x+b.w/2,y:b.y+b.h,taken:false,power})}}
}
