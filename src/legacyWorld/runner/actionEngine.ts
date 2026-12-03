import type {Sound} from './arcadeSound'
import {POWERS,powerOrder,type Power} from './actionPower'
export type Game='maze'|'orbit'|'repair'|'memory'
export const W=720,H=440,MAX_STAGE=12
export const stages=(game:Game)=>12
export const dimensions=(game:Game)=>game==='maze'?{w:440,h:560}:game==='repair'?{w:W,h:H}:{w:480,h:620}
export type Point={x:number;y:number}
type Rect=Point&{w:number;h:number;belt?:number;lift?:{base:number;amp:number;phase:number}}
type FactoryEnemy=Point&{homeX:number;homeY:number;hp:number;max:number;kind:'walker'|'drone'|'boss';phase:number;next:number;warning:number;range:number;dead:boolean}
type FactoryShot=Point&{vx:number;vy:number;life:number;enemy:boolean}
type OrbitShip=Point&{homeX:number;hp:number;max:number;kind:'scout'|'fighter'|'cruiser'|'boss';age:number;phase:number;next:number;warning:number;dead:boolean}
type OrbitCombat={ships:OrbitShip[];shots:FactoryShot[];fire:number;wave:number;nextWave:number;bossHp:number;bossMax:number;bossSpawned:boolean;destroyed:number;spawnIndex:number}
type Factory={enemies:FactoryEnemy[];shots:FactoryShot[];face:number;fire:number;checkpointX:number;bossMax:number;bossHp:number;dist:number;theme:number;checkpointPassed:boolean}
type Hazard=Point&{vx:number;vy:number;r:number;phase:number;homeX:number;homeY:number;cooldown?:number;patrol?:number[];kind?:number;fireDelay?:number;warning?:number;aim?:Point;passed?:boolean;homing?:boolean;lock?:number;chase?:number;hp?:number}
type Item=Point&{taken:boolean;power?:Power}
export type Pulse=Point&{vx:number;vy:number;life:number;bounces:number;trail:Point[];trailTimer:number}
type Brick=Rect&{hp:number;max:number;core?:boolean}
export type Trap=Point&{r:number;phase:number;period:number}
export const trapActive=(t:Trap,time:number)=>((time+t.phase)%t.period)>=t.period-1.15
export const trapWarning=(t:Trap,time:number)=>((time+t.phase)%t.period)>=t.period-2.0
export type Input={x:number;y:number;jump:boolean;action:boolean;target:Point|null;route?:boolean}
export const emptyInput=():Input=>({x:0,y:0,jump:false,action:false,target:null})
export type State={game:Game;level:number;lives:number;score:number;time:number;limit:number;stageDone:boolean;lost:boolean;player:Point;checkpoint:Point;worldWidth:number;width:number;height:number;vx:number;vy:number;grounded:boolean;airJump:boolean;jumpBuffer:number;coyote:number;invuln:number;walls:Rect[];items:Item[];hazards:Hazard[];gate:Rect;next:number;total:number;collected:number;ball:Point;ballV:Point;launched:boolean;bricks:Brick[];paddle:number;wide:number;laserNext:number;beams:number;flash:number;message:string;bonus:Record<Power,number>;bonusNotice:string;noticeTime:number;nextBonus:number;bonusIndex:number;pulseWave:number;dashCooldown:number;dashTime:number;guardCells:number[];traps:Trap[];shots:Pulse[];factory?:Factory;orbitCombat?:OrbitCombat;events:Sound[];nearMisses:number;combo:number;comboTime:number;maxCombo:number;bonusBag:Power[];dropCount:number;particles:(Point&{vx:number;vy:number;t:number;color:string})[]}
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

 }else if(game==='orbit'){s.player={x:d.w/2,y:d.h-100};s.total=7+Math.min(18,level*2);s.orbitCombat={ships:[],shots:[],fire:.2,wave:0,nextWave:5,bossHp:0,bossMax:0,bossSpawned:false,destroyed:0,spawnIndex:0}}
 else if(game==='repair'){
  buildFactory(s)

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
// Authored room recipes: each mission has a different rhythm, not an endlessly repeated staircase.
const factoryRoutes=[
 ['run','gap','belt','run','lift','run'],
 ['belt','gap','belt','walker','gap','lift','run'],
 ['lift','gap','lift','drone','gap','lift','run'],
 ['run','walker','gap','boss'],
 ['press','gap','press','belt','press','run'],
 ['drone','lift','drone','gap','walker','drone','run'],
 ['electric','belt','gap','electric','lift','electric','run'],
 ['lift','drone','press','boss'],
 ['gap','long','gap','lift','long','gap','run'],
 ['belt','press','electric','drone','belt','long','run'],
 ['walker','drone','lift','electric','press','long','run'],
 ['press','long','drone','electric','lift','boss']
] as const
function buildFactory(s:State){
 const route=factoryRoutes[s.level-1]||factoryRoutes[0], f:Factory={enemies:[],shots:[],face:1,fire:0,checkpointX:0,bossMax:0,bossHp:0,dist:0,theme:s.level-1,checkpointPassed:false};s.factory=f;s.player={x:55,y:400};s.checkpoint={...s.player};s.grounded=true;s.limit=0
 const floor=(x:number,w:number,belt=0)=>s.walls.push({x,y:420,w,h:20,belt})
 const ledge=(x:number,y:number,w:number,lift=false)=>s.walls.push({x,y,w,h:15,...(lift?{lift:{base:y,amp:40,phase:x*.009}}:{})})
 const enemy=(x:number,y:number,kind:FactoryEnemy['kind'],range=45)=>{const hp=kind==='boss'?6+Math.floor(s.level/4)*2:kind==='drone'?2:1;f.enemies.push({x,y,homeX:x,homeY:y,hp,max:hp,kind,phase:x*.017,next:1.8,warning:0,range,dead:false});if(kind==='boss')f.bossHp=f.bossMax=hp}
 floor(0,300);let x=300
 for(let i=0;i<route.length;i++){
  const kind=route[i],gap=kind==='gap'?100:kind==='long'?160:kind==='lift'?120:0,room=kind==='boss'?630:kind==='press'?300:kind==='run'?275:310
  if(gap){if(kind==='lift')ledge(x+gap/2-36,367,72,true);x+=gap}
  floor(x,room,kind==='belt'?(i%2===0?65:-65):0)
  if(kind==='run'||kind==='walker'){ledge(x+60,320,130);if(kind==='walker'||s.level===1&&i===0)enemy(x+room*.68,400,'walker',42)}
  if(kind==='gap'||kind==='long')ledge(x+45,340,104)
  if(kind==='lift'){ledge(x+70,330,92,true);ledge(x+180,290,100)}
  if(kind==='belt'){ledge(x+85,325,108);enemy(x+room*.68,400,'walker',36)}
  if(kind==='press'){const h=hazard(x+room*.55,310,0,85,21,i*.9);h.kind=3;s.hazards.push(h);ledge(x+25,320,80)}
  if(kind==='electric'){s.traps.push({x:x+room*.52,y:403,r:31,phase:i*.7,period:4.6});ledge(x+55,320,135)}
  if(kind==='drone'){enemy(x+room*.60,332,'drone',70);ledge(x+45,337,95)}
  if(kind==='boss'){f.checkpointX=x+60;enemy(x+room*.73,384,'boss',45);s.items.push({x:x+35,y:384,taken:false,power:'heart'})}
  else if(i%2===0){s.items.push({x:x+room-35,y:384,taken:false});s.total++}
  else if(i%3===0){s.items.push({x:x+room-35,y:384,taken:false,power:'shield'})}
  x+=room
 }
 if(!f.checkpointX)f.checkpointX=0
 floor(x,155);s.worldWidth=x+155;s.gate={x:x+76,y:360,w:52,h:60}
}
export const factoryBossOpen=(s:State)=>Math.floor(s.time/2.5)%2===1
function factoryReset(s:State,force=false){const p=s.player,before=s.lives;if(force){s.bonus.shield=0;s.invuln=0;s.dashTime=0}hit(s);if(s.lives<before){p.x=s.checkpoint.x;p.y=s.checkpoint.y;s.vy=0;s.vx=0;s.grounded=true;s.airJump=false;s.jumpBuffer=0;s.invuln=2.4}}
function damageFactory(s:State,e:FactoryEnemy){if(e.dead)return;if(e.kind==='boss'&&!factoryBossOpen(s)){s.bonusNotice='Броня закрыта — жди зелёного ядра';s.noticeTime=1.1;return}e.hp--;s.events.push('brick');burst(s,e.x,e.y,'#83ecff');if(e.kind==='boss'&&s.factory)s.factory.bossHp=e.hp;if(e.hp<=0){e.dead=true;s.score+=e.kind==='boss'?100:35;s.events.push('collect');s.bonusNotice=e.kind==='boss'?'Страж отключён!':'Дрон отключён';s.noticeTime=1.7}}
function stepFactory(s:State,dt:number,input:Input){
 const f=s.factory!,p=s.player,oldY=p.y
 for(const b of s.walls)if(b.lift){const before=b.y;b.y=b.lift.base+Math.sin(s.time*1.6+b.lift.phase)*b.lift.amp;if(s.grounded&&Math.abs(p.y+20-before)<2&&p.x+12>b.x&&p.x-12<b.x+b.w)p.y+=b.y-before}
 let dir=input.target?clamp((input.target.x-p.x)/25,-1,1):clamp(input.x,-1,1);if(Math.abs(dir)>.05)f.face=dir>0?1:-1
 const support=s.walls.find(b=>Math.abs(p.y+20-b.y)<3&&p.x+12>b.x&&p.x-12<b.x+b.w)
 p.x=clamp(p.x+(dir*250+(s.grounded?(support?.belt||0):0))*dt,18,s.worldWidth-18)
 s.coyote=s.grounded?.1:Math.max(0,s.coyote-dt);s.jumpBuffer=Math.max(0,s.jumpBuffer-dt)
 if(input.jump)s.jumpBuffer=.13
 if(s.jumpBuffer>0&&(s.grounded||s.coyote>0||!s.airJump)){const ground=s.grounded||s.coyote>0;s.vy=ground?-490:-390;s.grounded=false;s.coyote=0;s.airJump=!ground;s.jumpBuffer=0;s.events.push(ground?'jump':'double')}
 if(s.grounded&&!s.walls.some(b=>Math.abs(p.y+20-b.y)<3&&p.x+12>b.x&&p.x-12<b.x+b.w))s.grounded=false
 if(!s.grounded){const before=p.y;s.vy+=960*dt;p.y+=s.vy*dt;if(s.vy>=0){const b=s.walls.filter(b=>before+20<=b.y+3&&p.y+20>=b.y&&p.x+12>b.x&&p.x-12<b.x+b.w).sort((a,b)=>a.y-b.y)[0];if(b){p.y=b.y-20;s.vy=0;s.grounded=true;s.airJump=false;s.events.push('land')}}}
 if(p.y>s.height+45){factoryReset(s,true);return}
 f.dist=Math.max(f.dist,p.x)
 if(f.checkpointX&&!f.checkpointPassed&&p.x>=f.checkpointX){f.checkpointPassed=true;s.checkpoint={x:f.checkpointX,y:400};s.events.push('checkpoint');s.bonusNotice='Контрольная точка перед стражем';s.noticeTime=2}
 for(const i of s.items)if(!i.taken&&near(p,i,32)){i.taken=true;if(i.power){applyPower(s,i.power);continue}collect(s,i);s.checkpoint={x:i.x,y:400}}
 f.fire=Math.max(0,f.fire-dt)
 if(input.action&&f.fire<=0){f.fire=.32;const target=f.enemies.filter(e=>!e.dead&&(e.x-p.x)*f.face>0&&Math.abs(e.x-p.x)<350&&Math.abs(e.y-p.y)<100).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0],vx=f.face*520,vy=target?clamp((target.y-p.y+5)/Math.max(.09,Math.abs(target.x-p.x)/520),-190,190):0;f.shots.push({x:p.x+f.face*18,y:p.y-5,vx,vy,life:.82,enemy:false});s.events.push('shot')}
 for(const h of s.hazards){h.x=h.homeX+Math.sin(s.time*(1.2+s.level*.14)+h.phase)*h.vx;h.y=h.homeY+Math.sin(s.time*1.65+h.phase)*h.vy;if(near(p,h,37))factoryReset(s)}
 for(const t of s.traps)if(trapActive(t,s.time)&&near(p,t,t.r+10))factoryReset(s)
 for(const e of f.enemies){if(e.dead)continue;const boss=e.kind==='boss';e.x=e.homeX+Math.sin(s.time*(boss?.8:1.4)+e.phase)*e.range;e.y=e.homeY+(e.kind==='drone'?Math.sin(s.time*2+e.phase)*22:0)
  const radius=boss?44:23
  if(near(p,e,radius+17)){if(!boss&&s.vy>60&&oldY<e.y-16){damageFactory(s,e);s.vy=-310;s.grounded=false;s.airJump=false}else factoryReset(s)}
  if(e.kind==='walker'||Math.abs(e.x-p.x)>430)continue
  if(e.warning>0){e.warning=Math.max(0,e.warning-dt);if(e.warning===0){const dx=p.x-e.x,dy=p.y-e.y,d=Math.max(1,Math.hypot(dx,dy)),v=boss?175:145;const angle=Math.atan2(dy,dx);for(const off of boss&&s.level>=8?(s.level>=12?[-.21,0,.21]:[-.13,.13]):[0])f.shots.push({x:e.x,y:e.y,vx:Math.cos(angle+off)*v,vy:Math.sin(angle+off)*v,life:2.8,enemy:true});s.events.push('shot');e.next=boss?(s.level>=12?2.0:2.3):3.1}}else{e.next-=dt;if(e.next<=0){e.warning=.65;s.events.push('warn')}}
 }
 for(const q of f.shots){q.life-=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;if(q.life<=0)continue;if(q.enemy){if(near(q,p,22)){factoryReset(s);q.life=0}}else{const e=f.enemies.find(e=>!e.dead&&near(q,e,e.kind==='boss'?42:22));if(e){damageFactory(s,e);q.life=0}}}
 f.shots=f.shots.filter(q=>q.life>0&&q.y>-20&&q.y<s.height+40)
 if(s.collected===s.total&&f.bossHp===0&&intersects(p,14,s.gate))complete(s);else if(intersects(p,14,s.gate)){s.bonusNotice=f.bossHp?'Отключи стража':'Найди пропущенные чипы';s.noticeTime=.5}
}
// Full-width lanes: independently distributed pickups and threats, with an explicit safe gap.
function orbitSpawn(s:State,rng:()=>number){
 const o=s.orbitCombat!,wave=Math.floor(s.time/7)%3,formation=s.level>=5?wave:0;
 const lanes=[42,141,240,339,438], slot=o.spawnIndex++,gemLane=slot%5;
 const dangerLane=(gemLane+1+Math.floor(rng()*4))%5;
 const v=135+levelSpeed(s.level,s.time),pattern=formation===2?3:s.level>=4&&rng()<.34?2:1;
 const free=lanes.map((_,i)=>i).filter(i=>i!==gemLane&&i!==dangerLane);
 for(let j=0;j<pattern;j++){
  const lane=j===0?dangerLane:free.splice(Math.floor(rng()*free.length),1)[0],x=clamp(lanes[lane]+(rng()-.5)*36,28,s.width-28);
  const h=hazard(x,-35-j*70,formation===1?(j%2?1:-1)*60:(rng()-.5)*(45+s.level*4),v*(.8+rng()*.23),16+rng()*10,rng()*6);
  h.kind=Math.floor(rng()*3);h.hp=1;
  if(s.level>=2&&j===0&&slot%(s.level>=8?3:5)===2){h.homing=true;h.kind=3;h.lock=1.35;h.chase=2.4;h.hp=2;h.vy=v*.76}
  s.hazards.push(h)
 }
 // The crystal lane cycles across both edges and the centre; threat lanes also include the centre.
 const gx=clamp(lanes[gemLane]+(rng()-.5)*34,24,s.width-24);s.items.push({x:gx,y:-35,taken:false});
 if(s.level>=3&&slot%4===0)s.items.push({x:clamp(lanes[(gemLane+2)%5]+(rng()-.5)*28,24,s.width-24),y:-95,taken:false});
 s.next=Math.max(.85,1.30-s.level*.026-s.time*.002)
}
function orbitShip(s:State,x:number,kind:OrbitShip['kind'],phase=0){
 const o=s.orbitCombat!,hp=kind==='boss'?12+Math.floor(s.level/4)*4:kind==='cruiser'?4:kind==='fighter'?2:1;
 o.ships.push({x,y:-45,homeX:x,hp,max:hp,kind,age:0,phase,next:1.9+phase*.15,warning:0,dead:false});if(kind==='boss')o.bossHp=o.bossMax=hp
}
function stepOrbitCombat(s:State,dt:number){
 const o=s.orbitCombat!,p=s.player,slow=s.bonus.slow>0?.48:1;
 o.fire-=dt;if(o.fire<=0){o.fire=.23;o.shots.push({x:p.x,y:p.y-20,vx:0,vy:-490,life:1.5,enemy:false});if(s.bonus.laser>0)for(const d of [-1,1])o.shots.push({x:p.x+d*12,y:p.y-16,vx:d*65,vy:-460,life:1.5,enemy:false});if(s.bonus.laser>0||Math.floor(s.time*4)%4===0)s.events.push('laser')}
 if(s.time>=o.nextWave&&s.time<s.limit-(s.level%4===0?12:5)){o.wave++;o.nextWave=s.time+Math.max(7,11-s.level*.25);
  const kind=s.level>=5&&o.wave%3===0?'cruiser':s.level>=3?'fighter':'scout',n=s.level>=6?3:2;
  for(let j=0;j<n;j++)orbitShip(s,80+j*(320/(n-1)),kind,o.wave+j);
  s.bonusNotice='Вражеская эскадрилья';s.noticeTime=1.8
 }
 if(s.level%4===0&&s.time>=s.limit-9&&!o.bossSpawned){o.bossSpawned=true;s.hazards=[];o.ships=[];o.shots=o.shots.filter(q=>!q.enemy);s.bonus.shield=Math.max(s.bonus.shield,3);orbitShip(s,s.width/2,'boss');s.bonusNotice='Флагман противника!';s.noticeTime=3;s.events.push('warn')}
 for(const e of o.ships){if(e.dead)continue;e.age+=dt*slow;
  const boss=e.kind==='boss',radius=boss?43:e.kind==='cruiser'?23:17;
  e.y=boss?Math.min(105,-45+e.age*75):-45+e.age*(e.kind==='scout'?95:61);
  e.x=clamp(e.homeX+Math.sin(e.age*(boss?.85:1.8)+e.phase)*(boss?125:e.kind==='fighter'?85:45),radius+5,s.width-radius-5);
  if(!boss&&e.y>s.height+50){e.dead=true;continue}
  if(near(p,e,radius+17)){hit(s);if(!boss)e.dead=true}
  if(e.y<35||e.y>p.y-35)continue;
  if(e.warning>0){e.warning=Math.max(0,e.warning-dt*slow);if(e.warning===0){const dx=p.x-e.x,dy=p.y-e.y,d=Math.max(1,Math.hypot(dx,dy)),ang=Math.atan2(dy,dx),v=boss?150:135;for(const a of boss?[-.23,0,.23]:[0])o.shots.push({x:e.x,y:e.y+radius*.6,vx:Math.cos(ang+a)*v,vy:Math.sin(ang+a)*v,life:4,enemy:true});e.next=boss?2.5:3.1;s.events.push('shot')}}
  else {e.next-=dt*slow;if(e.next<=0){e.warning=.65;s.events.push('warn')}}
 }
 for(const q of o.shots){q.life-=dt;q.x+=q.vx*dt*(q.enemy?slow:1);q.y+=q.vy*dt*(q.enemy?slow:1);if(q.life<=0)continue;
  if(q.enemy){if(near(p,q,21)){hit(s);q.life=0}}
  else {const e=o.ships.find(e=>!e.dead&&near(q,e,e.kind==='boss'?44:e.kind==='cruiser'?25:19));
   if(e){e.hp--;q.life=0;burst(s,e.x,e.y,'#78ddff');if(e.kind==='boss')o.bossHp=e.hp;if(e.hp<=0){e.dead=true;o.destroyed++;if(e.kind==='boss')o.shots.forEach(q=>{if(q.enemy)q.life=0});s.score+=e.kind==='boss'?180:35;s.events.push('collect');s.bonusNotice=e.kind==='boss'?'Флагман уничтожен!':'Корабль отключён';s.noticeTime=1.5}continue}
   const h=s.hazards.find(h=>h.y>0&&near(q,h,h.r+4));if(h){q.life=0;h.hp=(h.hp??1)-1;if(h.hp<=0){burst(s,h.x,h.y,'#e1ac84');h.y=s.height+100;s.score+=8}}
  }
 }
 o.ships=o.ships.filter(e=>!e.dead);o.shots=o.shots.filter(q=>q.life>0&&q.y>-25&&q.y<s.height+40&&q.x>-20&&q.x<s.width+20)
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
  s.next-=dt;if(s.next<=0&&s.time<s.limit+3){if(!s.orbitCombat?.bossSpawned||s.collected<s.total)orbitSpawn(s,rng);else s.next=.5}
  s.nextBonus-=dt;if(s.nextBonus<=0){if(!s.bonusBag.length){s.bonusBag=[...powerOrder];for(let j=s.bonusBag.length-1;j>0;j--){const k=Math.floor(rng()*(j+1));[s.bonusBag[j],s.bonusBag[k]]=[s.bonusBag[k],s.bonusBag[j]]}}const power=s.level>=3&&s.bonusIndex%6===5?'laser':s.bonusBag.shift()!;s.bonusIndex++;s.items.push({x:clamp(s.player.x+(rng()-.5)*140,48,s.width-48),y:-28,taken:false,power});s.nextBonus=4.2+rng()*1.2}
  const slow=s.bonus.slow>0?.48:1
  for(const h of s.hazards){if(h.homing){h.lock=Math.max(0,(h.lock??0)-dt*slow);if(h.lock===0&&(h.chase??0)>0){h.chase=Math.max(0,h.chase!-dt*slow);const dx=p.x-h.x,dy=p.y-h.y,d=Math.max(1,Math.hypot(dx,dy)),speed=145+Math.min(s.level,10)*3,k=Math.min(1,dt*1.7*slow);h.vx+=(dx/d*speed-h.vx)*k;h.vy+=(dy/d*speed-h.vy)*k}else if(h.lock===0){h.vy+=(180-h.vy)*Math.min(1,dt*1.8*slow)}}h.x+=h.vx*dt*slow;h.y+=h.vy*dt*slow;if(h.x<h.r||h.x>s.width-h.r){h.x=clamp(h.x,h.r,s.width-h.r);h.vx=-h.vx}}
  // Resolve pickups before collisions so a shield or pulse saves the player on the same frame.
  for(const i of s.items){
   i.y+=(145+levelSpeed(s.level,s.time)*.72)*dt*slow
   if(!i.power&&s.bonus.magnet>0){const d=Math.hypot(p.x-i.x,p.y-i.y);if(d<170&&d>1){const k=Math.min(1,dt*360/d);i.x+=(p.x-i.x)*k;i.y+=(p.y-i.y)*k}}
   if(!i.taken&&near(p,i,i.power?34:28)){i.taken=true;if(i.power)applyPower(s,i.power);else collect(s,i)}
  }
  stepOrbitCombat(s,dt)
  for(const h of s.hazards){if(near(p,h,h.r+17)){if(s.bonus.shield>0){s.events.push('shield');burst(s,h.x,h.y,'#69dfff');s.score+=20}else hit(s);h.y=s.height+100}else if(!h.passed&&Math.abs(h.y-p.y)<17&&Math.abs(h.x-p.x)<h.r+50){h.passed=true;s.nearMisses++;s.score+=30;s.events.push('near');s.bonusNotice='Опасное сближение +30';s.noticeTime=1.2}}
  s.hazards=s.hazards.filter(h=>h.y<s.height+60);s.items=s.items.filter(i=>!i.taken&&i.y<s.height+30)
  if(s.orbitCombat?.bossSpawned&&s.orbitCombat.bossHp===0&&s.collected>=s.total)complete(s);
  if(s.time>=s.limit){const boss=s.orbitCombat!;if(s.collected>=s.total&&boss.bossHp===0)complete(s);else if(s.time>=s.limit+(s.level%4===0?24:8)){s.message=boss.bossHp?'Флагман ещё не отключён':'Не хватило кристаллов';s.lost=true}}
 }else if(s.game==='repair'){
  if(s.factory)stepFactory(s,dt,input)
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
 if(power==='pulse'){for(const h of s.hazards)burst(s,h.x,h.y,'#ffc46c');s.score+=s.hazards.length*25;s.hazards=[];if(s.orbitCombat){s.orbitCombat.shots=s.orbitCombat.shots.filter(q=>!q.enemy);for(const e of s.orbitCombat.ships)if(!e.dead&&e.kind!=='boss'){e.dead=true;s.orbitCombat.destroyed++;s.score+=15}}s.pulseWave=.65}
 else if(power==='heart'){s.lives=Math.min(3,s.lives+1)}
 else s.bonus[power]=p.duration
}
export const stageName=(game:Game,level:number)=>({
 maze:['Входной шлюз','Жилой сектор','Лаборатория','Хранилище','Грузовой отсек','Реактор','Командный центр','Эвакуация','Электросеть','Карантин','Главный сервер','Последний шлюз'],
 orbit:['Орбита','Пыль кометы','Каменный пояс','Ледяное поле','Двойной поток','Красная туманность','Метеорный шторм','Дальний рубеж','Двойные кометы','Обломки станции','Кольца гиганта','Граница системы'],
 repair:['Первые шаги','Конвейерный зал','Подъёмники','Страж склада','Гидравлика','Зал дронов','Высокое напряжение','Страж турбин','Разрушенные мосты','Сборочный комплекс','Аварийный реактор','Главный страж'],
 memory:['Разминка','Кристаллы','Барьер','Усиленная броня','Тройные блоки','Реактор','Энергокристалл','Броневая башня','Пирамида','Сотовая сеть','Алмазное ядро','Последний реактор']
}[game][level-1]||'Миссия')

export function missionHint(game:Game,level:number){
 if(game==='maze')return level>=9?'Высокое напряжение · обходи красные плитки, береги фазу':level>=4?'Ловушки предупреждают жёлтым · ищи безопасный обход':'Собери батареи · зелёный шлюз откроется'
 if(game==='orbit')return level%4===0?'Флагман · держись ниже, уходи от веера снарядов':level>=6?'Эскадрильи и самонаводящиеся метеоры · маневрируй':level>=2?'Красные метеоры меняют курс · огонь автоматический':'Собирай кристаллы по всему полю и сбивай корабли'
 if(game==='repair')return level%4===0?'Босс: стреляй, когда ядро зелёное':level===9?'Прыгай через провалы · второй прыжок в воздухе':level===3?'Подъёмники двигаются · можно ехать на них':level===7?'Перепрыгивай электрические зоны':level===6?'Дроны предупреждают перед выстрелом':level===5?'Дождись подъёма пресса':level===2?'Конвейеры толкают робота':'Собери чипы, отключи или обойди охрану'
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
