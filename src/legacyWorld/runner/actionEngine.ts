import type {Sound} from './arcadeSound'
import {POWERS,powerOrder,type Power} from './actionPower'
export type Game='maze'|'orbit'|'repair'|'memory'
export const W=720,H=440,MAX_STAGE=12
export const stages=(game:Game)=>12
export const dimensions=(game:Game)=>game==='maze'?{w:440,h:560}:game==='repair'?{w:W,h:H}:{w:480,h:620}
export type Point={x:number;y:number}
type Rect=Point&{w:number;h:number;belt?:number;ferry?:{base:number;amp:number;phase:number};lift?:{base:number;amp:number;phase:number}}
type FactoryEnemy=Point&{homeX:number;homeY:number;hp:number;max:number;kind:'walker'|'drone'|'boss';phase:number;next:number;warning:number;range:number;dead:boolean}
type FactoryShot=Point&{vx:number;vy:number;life:number;enemy:boolean;damage?:number;missile?:boolean;hp?:number;turn?:number;speed?:number}
type OrbitShip=Point&{homeX:number;hp:number;max:number;kind:'scout'|'fighter'|'cruiser'|'boss';barrier?:number;barrierMax?:number;barrierDown?:number;variant?:number;volleys?:number;bossId?:number;age:number;phase:number;next:number;warning:number;dead:boolean}
export type Upgrade='A'|'B'|'C'|'D'|'E'|'F'
export const ORBIT_FAMILIES=[
 {name:'Разведчик',kind:'scout',color:'#e4a06a',attack:'Прицельные залпы'},
 {name:'Кракен',kind:'octopus',color:'#b887ed',attack:'Щупальца стреляют веером'},
 {name:'Дредноут',kind:'liner',color:'#86c6e9',attack:'Перехватываемые ракеты'},
 {name:'Улей',kind:'carrier',color:'#e4c477',attack:'Выпускает эскадрильи'},
 {name:'Скат',kind:'ray',color:'#7ad9c8',attack:'Волны снарядов'},
 {name:'Страж',kind:'ring',color:'#e18c9f',attack:'Вращающиеся кольца огня'},
 {name:'Гидра',kind:'hydra',color:'#c7dc82',attack:'Несколько стреляющих голов'},
 {name:'Цитадель',kind:'fortress',color:'#a7bacd',attack:'Барьер, ракеты и турели'},
 {name:'Фантом',kind:'phantom',color:'#aeb0ff',attack:'Рывки и перекрёстные залпы'},
 {name:'Левиафан',kind:'leviathan',color:'#f9a5a2',attack:'Ракеты, эскадрильи и залпы'}
] as const
const ORBIT_SECTORS=['Рассвета','Кольца','Пояса','Туманности','Бури','Рубежа','Бездны','Затмения','Пустоты','Последней орбиты']
export const ORBIT_BOSS_COUNT=100
export function orbitBossProfile(id:number){const n=Math.max(1,Math.min(100,Math.floor(id))),family=ORBIT_FAMILIES[(n-1)%10],tier=Math.floor((n-1)/10),rank=n-1;return {...family,id:n,tier,name:n===100?'Левиафан · Омега':family.name+' '+ORBIT_SECTORS[tier],hp:Math.round(24+rank*1.35+tier*5+(n===100?40:0)),barrier:n<3?0:Math.round(4+rank*.29+(family.kind==='fortress'?6:0)),radius:family.kind==='liner'||family.kind==='carrier'||family.kind==='leviathan'?52:43,interval:Math.max(1.05,3.35-rank*.016-(family.kind==='phantom'?.2:0)),speed:136+rank*.95,spread:Math.min(8,3+Math.floor(rank/15)),missiles:Math.min(3,1+Math.floor(rank/35)),escort:Math.min(3,1+Math.floor(rank/40)),pattern:(tier+(n-1)%10)%3,warning:Math.max(.58,.98-rank*.0035)}}
export function orbitSuper(s:State){return !!s.orbitCombat?.campaign&&s.orbitCombat.upgrades.length===6}
export function enableOrbitCampaign(s:State){const o=s.orbitCombat;if(s.game!=='orbit'||!s.endless||!o||o.campaign)return;s.level=1;o.campaign={defeated:0,reward:'',rewardTime:0,intercepted:0,superSeen:false,superCd:0,shieldCd:0,supportCd:0,completed:false};o.ships=[];o.shots=[];o.bossHp=0;o.bossMax=0;o.bossSpawned=false;o.nextBoss=s.time+32;o.nextWave=s.time+6;s.nextBonus=Math.min(s.nextBonus,5);s.bonus.shield=Math.max(s.bonus.shield,2)}
export function orbitRewardStats(s:State){const n=s.orbitCombat?.campaign?.defeated||0;return {damage:Math.floor((n+3)/5)*.24,energy:Math.floor((n+2)/5)*.15,motor:Math.floor((n+1)/5)*.012,shield:Math.floor(n/5)*.16,fire:Math.floor((n+4)/5)*.009}}
export const UPGRADES:Record<Upgrade,string>={A:'Скорострельность',B:'Двойные лазеры',C:'Боковые бластеры',D:'Усиленный двигатель',E:'Тяжёлые снаряды',F:'Задняя пушка'}
export type OrbitCampaign={defeated:number;reward:string;rewardTime:number;intercepted:number;superSeen:boolean;superCd:number;shieldCd:number;supportCd:number;completed:boolean}
type OrbitCombat={campaign?:OrbitCampaign;upgrades:Upgrade[];nextBoss:number;bonusLane:number;echo:number;echoSide:number;ships:OrbitShip[];shots:FactoryShot[];fire:number;wave:number;nextWave:number;bossHp:number;bossMax:number;bossSpawned:boolean;destroyed:number;spawnIndex:number}
type Factory={enemies:FactoryEnemy[];shots:FactoryShot[];face:number;fire:number;checkpointX:number;bossMax:number;bossHp:number;dist:number;theme:number;checkpointPassed:boolean}
type Hazard=Point&{vx:number;vy:number;r:number;phase:number;homeX:number;homeY:number;cooldown?:number;patrol?:number[];kind?:number;fireDelay?:number;warning?:number;aim?:Point;passed?:boolean;homing?:boolean;lock?:number;chase?:number;hp?:number}
type Item=Point&{taken:boolean;power?:Power;upgrade?:Upgrade;echo?:boolean;switch?:number}
export type Pulse=Point&{vx:number;vy:number;life:number;bounces:number;trail:Point[];trailTimer:number}
type Brick=Rect&{hp:number;max:number;core?:boolean;originX?:number;motion?:number}
export type Trap=Point&{r:number;phase:number;period:number}
export const trapActive=(t:Trap,time:number)=>((time+t.phase)%t.period)>=t.period-1.15
export const trapWarning=(t:Trap,time:number)=>((time+t.phase)%t.period)>=t.period-2.0
export type Input={x:number;y:number;jump:boolean;action:boolean;target:Point|null;route?:boolean;special?:boolean;mode?:boolean;defend?:boolean}
export const emptyInput=():Input=>({x:0,y:0,jump:false,action:false,target:null})
export type State={endless:boolean;tactical:number;specialTime:number;focus:boolean;catchArmed:number;aiming:boolean;aimAngle:number;hunter?:{x:number;y:number;stun:number;waypoint:Point|null};bumpers:{x:number;y:number;r:number;base:number;phase:number}[];mazeGrid?:{cols:number;rows:number;cw:number;ch:number};mazeBoss?:{hp:number;max:number;x:number;y:number;cooldown:number;fire:number;warning:number};switches:number;switchTotal:number;game:Game;level:number;lives:number;score:number;time:number;limit:number;stageDone:boolean;lost:boolean;player:Point;checkpoint:Point;worldWidth:number;width:number;height:number;vx:number;vy:number;grounded:boolean;airJump:boolean;jumpBuffer:number;coyote:number;invuln:number;walls:Rect[];items:Item[];hazards:Hazard[];gate:Rect;next:number;total:number;collected:number;ball:Point;ballV:Point;launched:boolean;bricks:Brick[];paddle:number;wide:number;laserNext:number;beams:number;flash:number;message:string;bonus:Record<Power,number>;bonusNotice:string;noticeTime:number;nextBonus:number;bonusIndex:number;pulseWave:number;dashCooldown:number;dashTime:number;guardCells:number[];traps:Trap[];shots:Pulse[];factory?:Factory;orbitCombat?:OrbitCombat;events:Sound[];nearMisses:number;combo:number;comboTime:number;maxCombo:number;bonusBag:Power[];dropCount:number;particles:(Point&{vx:number;vy:number;t:number;color:string})[]}
export const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v))
const near=(a:Point,b:Point,r:number)=>Math.hypot(a.x-b.x,a.y-b.y)<r
const intersects=(p:Point,r:number,b:Rect)=>p.x+r>b.x&&p.x-r<b.x+b.w&&p.y+r>b.y&&p.y-r<b.y+b.h
const hazard=(x:number,y:number,vx=0,vy=0,r=17,phase=0):Hazard=>({x,y,vx,vy,r,phase,homeX:x,homeY:y})
function burst(s:State,x:number,y:number,color:string){for(let i=0;i<12;i++){const a=i*Math.PI/6;s.particles.push({x,y,vx:Math.cos(a)*90,vy:Math.sin(a)*90,t:.45,color})}}
function collect(s:State,p:Point){s.collected++;if(s.endless)s.tactical=Math.min(100,s.tactical+(s.game==='orbit'?4:12));s.events.push('collect');if(s.game==='orbit'){s.combo++;s.comboTime=2.8;s.maxCombo=Math.max(s.maxCombo,s.combo);s.score+=100+Math.min(4,s.combo-1)*25;if(s.combo%5===0){s.events.push('combo');s.bonusNotice='Комбо ×'+s.combo;s.noticeTime=1.4}}else {s.score+=100;if(s.game==='maze'&&s.collected===s.total){s.events.push('gate');s.bonusNotice='Выход открыт!';s.noticeTime=3}else if(s.game==='maze'&&s.collected%3===0){s.dashCooldown=0;s.events.push('phase');s.bonusNotice='Фаза заряжена';s.noticeTime=2}else if(s.game==='repair'){s.events.push('checkpoint');if(s.collected%3===0){s.bonus.shield=5;s.events.push('shield');s.bonusNotice='Щит на 5 секунд';s.noticeTime=2}}}burst(s,p.x,p.y,'#ffe17b');s.flash=.25}
function hit(s:State){if(s.invuln>0||s.bonus.shield>0||s.dashTime>0||s.stageDone||s.lost)return;s.lives--;s.events.push('hit');s.tactical=Math.max(0,s.tactical-10);s.catchArmed=0;s.specialTime=0;s.combo=0;s.comboTime=0;s.invuln=s.endless&&s.game==='orbit'?2.2:1.6;s.flash=.3;burst(s,s.player.x,s.player.y,'#ff836d');if(s.orbitCombat?.upgrades.length){const lost=s.orbitCombat.upgrades.pop()!;s.bonusNotice='Потерян модуль '+lost;s.noticeTime=2.5}if(s.lives<=0)s.lost=true}
function complete(s:State){if(!s.stageDone&&!s.lost){s.score+=250+Math.min(3,s.lives)*100;s.stageDone=true;s.events.push('win');burst(s,s.player.x,s.player.y,'#7effc6')}}
export function createStage(game:Game,level=1,lives=3,score=0,rng=Math.random,endless=false):State{
 const d=dimensions(game);const s:State={endless,tactical:game==='orbit'&&endless?40:0,specialTime:0,focus:false,catchArmed:0,aiming:false,aimAngle:0,bumpers:[],switches:0,switchTotal:0,game,level,lives,score,time:0,limit:game==='orbit'?30+Math.floor((level-1)/2)*4:game==='memory'?0:100+level*5,stageDone:false,lost:false,player:{x:50,y:50},checkpoint:{x:50,y:50},worldWidth:d.w,width:d.w,height:d.h,vx:0,vy:0,grounded:false,airJump:false,jumpBuffer:0,coyote:0,invuln:0,walls:[],items:[],hazards:[],gate:{x:0,y:0,w:0,h:0},next:.6,total:0,collected:0,ball:{x:360,y:356},ballV:{x:0,y:0},launched:false,bricks:[],paddle:112,wide:0,laserNext:0,beams:0,flash:0,message:'',bonus:{shield:0,pulse:0,magnet:0,slow:0,heart:0,wide:0,big:0,laser:0,bomb:0},bonusNotice:'',noticeTime:0,nextBonus:2.4,bonusIndex:0,pulseWave:0,dashCooldown:0,dashTime:0,guardCells:[],traps:[],shots:[],events:[],nearMisses:0,combo:0,comboTime:0,maxCombo:0,bonusBag:[...powerOrder],dropCount:0,particles:[]}
 if(game==='maze'){
  const cols=endless?(level>=8?11:level>=4?9:7):7,rows=endless?(level>=8?13:level>=4?11:9):9,cw=(s.width-20)/cols,ch=(s.height-20)/rows,ox=10,oy=10,cells=Array(cols*rows).fill(1),stack=[0];cells[0]=0;s.mazeGrid={cols,rows,cw,ch}
  while(stack.length){const a=stack[stack.length-1],x=a%cols,y=Math.floor(a/cols),ns=[[2,0],[-2,0],[0,2],[0,-2]].filter(([dx,dy])=>x+dx>=0&&x+dx<cols&&y+dy>=0&&y+dy<rows&&cells[a+dx+dy*cols]);if(!ns.length){stack.pop();continue}const [dx,dy]=ns[Math.floor(rng()*ns.length)],b=a+dx+dy*cols;cells[a+(dx+dy*cols)/2]=0;cells[b]=0;stack.push(b)}
  // Braid the maze: connect dead ends and add alternate routes, not isolated pockets.
  const neighbors=(i:number)=>{const x=i%cols,y=Math.floor(i/cols);return [[1,0],[-1,0],[0,1],[0,-1]].flatMap(([dx,dy])=>x+dx>=0&&x+dx<cols&&y+dy>=0&&y+dy<rows?[i+dx+dy*cols]:[])}
  for(let i=0;i<cells.length;i++)if(!cells[i]&&neighbors(i).filter(j=>!cells[j]).length===1){const options=neighbors(i).filter(j=>cells[j]&&neighbors(j).some(k=>k!==i&&!cells[k]));if(options.length&&(!endless||rng()<.66))cells[options[Math.floor(rng()*options.length)]]=0}
  for(let i=0;i<cells.length;i++)if(cells[i]&&neighbors(i).filter(j=>!cells[j]).length>=2&&rng()<Math.max(.025,(endless?.15:.24)-level*.012))cells[i]=0
  const p=(i:number)=>({x:ox+(i%cols+.5)*cw,y:oy+(Math.floor(i/cols)+.5)*ch})
  const open=cells.map((v,i)=>!v&&i>0&&i!==cells.length-1?i:-1).filter(i=>i>=0)
  for(let i=0;i<cells.length;i++)if(cells[i])s.walls.push({x:ox+i%cols*cw,y:oy+Math.floor(i/cols)*ch,w:cw,h:ch})
  s.player=p(0);s.checkpoint={...s.player};const exit=p(cells.length-1),gateSize=Math.min(44,cw-4,ch-4);s.gate={x:exit.x-gateSize/2,y:exit.y-gateSize/2,w:gateSize,h:gateSize};s.total=Math.min(endless?18:11,3+Math.floor((level-1)*(endless?.85:.75)))
  const required=[0,cells.length-1]
  for(let i=0;i<s.total;i++){const k=Math.floor(rng()*open.length),id=open.splice(k,1)[0];required.push(id);s.items.push({...p(id),taken:false})}
  // Only patrol edges that can be removed entirely without disconnecting any objective.
  const blocked=new Set<number>()
  const connected=(extra:number[],target?:number)=>{const avoid=new Set([...blocked,...extra]),seen=new Set([0]),q=[0];for(let j=0;j<q.length;j++)for(const n of neighbors(q[j]))if(!cells[n]&&!avoid.has(n)&&!seen.has(n)){seen.add(n);q.push(n)}return required.every(i=>seen.has(i))&&(target===undefined||seen.has(target))}
  const edges:number[][]=[]
  for(const a of open)if(a%cols+Math.floor(a/cols)>=3)for(const b of neighbors(a))if(b>a&&open.includes(b)&&b%cols+Math.floor(b/cols)>=3)edges.push([a,b])
  for(let i=edges.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[edges[i],edges[j]]=[edges[j],edges[i]]}
  const count=Math.min(endless?10:6,1+Math.floor((level-1)/2))
  for(const [a,b] of edges){if(s.hazards.length>=count)break;if(blocked.has(a)||blocked.has(b)||!connected([a,b]))continue;const A=p(a),B=p(b);blocked.add(a);blocked.add(b);const h=hazard(A.x,A.y,B.x-A.x,B.y-A.y,12,rng()*6.28);h.patrol=[a,b];h.fireDelay=2.8+s.hazards.length*1.35+rng();s.hazards.push(h)}
  // Electrified side corridors: never remove the last safe path to an objective.
  if(level>=4){for(const i of open){if(s.traps.length>=Math.min(endless?7:4,Math.floor(level/3)))break;if(blocked.has(i)||required.includes(i)||i%cols+Math.floor(i/cols)<3||!connected([i]))continue;blocked.add(i);s.traps.push({...p(i),r:Math.min(23,cw*.37),phase:rng()*4,period:4.5})}}
  s.guardCells=[...blocked]
  const safe=open.filter(i=>!blocked.has(i)&&!required.includes(i)&&connected([],i))
  // Optional capsules do not count as required batteries.
  if(endless&&level>=2){s.switchTotal=Math.min(3,1+Math.floor(level/3),safe.length);for(let n=0;n<s.switchTotal;n++){const k=Math.floor(rng()*safe.length),i=safe.splice(k,1)[0];s.items.push({...p(i),taken:false,switch:n+1})}if(level%3===0){const hp=Math.min(8,2+Math.floor(level/3));s.mazeBoss={x:exit.x,y:exit.y,hp,max:hp,cooldown:0,fire:1,warning:0}}}
  for(const power of (level>=3||endless?['shield','heart']:['shield']) as Power[]){if(safe.length){const i=safe.splice(Math.floor(rng()*safe.length),1)[0];s.items.push({...p(i),taken:false,power})}}

 }else if(game==='orbit'){s.player={x:d.w/2,y:d.h-100};s.total=7+Math.min(18,level*2);s.orbitCombat={upgrades:[],nextBoss:endless?60:45,bonusLane:0,echo:0,echoSide:1,ships:[],shots:[],fire:.2,wave:0,nextWave:5,bossHp:0,bossMax:0,bossSpawned:false,destroyed:0,spawnIndex:0};if(endless){s.limit=0;s.nextBonus=9}}
 else if(game==='repair'){
  buildFactory(s)

 }else{
  s.player={x:d.w/2,y:d.h-42};s.ball={x:d.w/2,y:d.h-80};s.total=0;s.limit=0
  const rows=Math.min(8,3+level),pattern=(level-1)%12
  for(let row=0;row<rows;row++)for(let col=0;col<7;col++){
   if(pattern===1&&(row+col)%5===0||pattern===2&&Math.abs(col-3)>Math.min(3,row+1)||pattern===3&&row%2===1&&col%3===1||pattern===4&&Math.abs(col-3)+Math.abs(row-(rows-1)/2)>4.8||pattern===5&&(row===2||row===5)&&col!==0&&col!==6||pattern===6&&row>0&&row<rows-1&&col>0&&col<6&&col!==3||pattern===7&&row%3===1&&Math.abs(col-3)<2||pattern===8&&Math.abs(col-3)>Math.min(3,Math.floor(row/2)+1)||pattern===9&&row%2===1&&col%2===0||pattern===10&&Math.abs(col-3)+Math.abs(row-(rows-1)/2)>4.4||pattern===11&&row>0&&row<rows-1&&Math.abs(col-3)===1)continue
   const core=level>=7&&col===3&&row===0, hp=core?Math.min(10,4+(endless?Math.floor(level/12):0)):level>=5&&(row*3+col)%7===0?3:level>1&&(row+col)%4===0?2:1
   s.bricks.push({x:15+col*65,y:34+row*35,w:59,h:27,hp,max:hp,core,...(endless&&level>=4&&row%3===1?{originX:15+col*65,motion:row*.8}:{})})
  }
  s.total=s.bricks.length;if(endless&&level>=3)s.bumpers=[{x:135,y:350,r:15,base:135,phase:0},{x:345,y:405,r:15,base:345,phase:Math.PI}];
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
 const route=factoryRoutes[(s.level-1)%12]||factoryRoutes[0], f:Factory={enemies:[],shots:[],face:1,fire:0,checkpointX:0,bossMax:0,bossHp:0,dist:0,theme:s.level-1,checkpointPassed:false};s.factory=f;s.player={x:55,y:400};s.checkpoint={...s.player};s.grounded=true;s.limit=0
 const floor=(x:number,w:number,belt=0)=>s.walls.push({x,y:420,w,h:20,belt})
 const ledge=(x:number,y:number,w:number,lift=false)=>s.walls.push({x,y,w,h:15,...(lift?{lift:{base:y,amp:40,phase:x*.009}}:{})})
 const enemy=(x:number,y:number,kind:FactoryEnemy['kind'],range=45)=>{const hp=kind==='boss'?Math.min(30,6+Math.floor(s.level/4)*2):kind==='drone'?2:1;f.enemies.push({x,y,homeX:x,homeY:y,hp,max:hp,kind,phase:x*.017,next:1.8,warning:0,range,dead:false});if(kind==='boss')f.bossHp=f.bossMax=hp}
 floor(0,300);let x=300
 for(let i=0;i<route.length;i++){
  const kind=route[i],gap=kind==='gap'?100:kind==='long'?(s.endless?340:160):kind==='lift'?(s.endless?300:120):0,room=kind==='boss'?630:kind==='press'?300:kind==='run'?275:310
  if(gap){if(s.endless&&(kind==='lift'||kind==='long')){s.walls.push({x:x+gap/2-46,y:390,w:92,h:15,ferry:{base:x+gap/2-46,amp:gap/2-47,phase:-Math.PI/2-x*.001}});ledge(x+gap/2-25,296,50)}else if(kind==='lift')ledge(x+gap/2-36,367,72,true);x+=gap}
  floor(x,room,kind==='belt'?(i%2===0?65:-65):0)
  if(kind==='run'||kind==='walker'){ledge(x+60,320,130);if(kind==='walker'||s.level===1&&i===0||s.endless&&s.level>=8&&i%2===0)enemy(x+room*.68,400,'walker',42)}
  if(kind==='gap'||kind==='long')ledge(x+45,340,104)
  if(kind==='lift'){ledge(x+70,330,92,true);ledge(x+180,290,100)}
  if(kind==='belt'){ledge(x+85,325,108);enemy(x+room*.68,400,'walker',36)}
  if(kind==='press'){const h=hazard(x+room*.55,310,0,85,21,i*.9);h.kind=3;s.hazards.push(h);ledge(x+25,320,80)}
  if(kind==='electric'){s.traps.push({x:x+room*.52,y:403,r:31,phase:i*.7,period:4.6});ledge(x+55,320,135)}
  if(kind==='drone'){enemy(x+room*.60,332,'drone',70);ledge(x+45,337,95)}
  if(kind==='boss'){f.checkpointX=x+60;enemy(x+room*.73,384,'boss',45);s.items.push({x:x+35,y:384,taken:false,power:'heart'})}
  else if(i%2===0){s.items.push({x:x+room-35,y:384,taken:false});s.total++}
  else if(i%3===0||s.endless){const powers:Power[]=['shield','heart','magnet','slow','pulse'];s.items.push({x:x+room-35,y:384,taken:false,power:s.endless?powers[(i+s.level)%powers.length]:'shield'})}
  x+=room
 }
 if(!f.checkpointX)f.checkpointX=0
 floor(x,155);s.worldWidth=x+155;s.gate={x:x+76,y:360,w:52,h:60}
}
function appendFactory(s:State){
 const f=s.factory!,offset=s.worldWidth-120,next=createStage('repair',s.level+1,s.lives,s.score,Math.random,true),n=next.factory!;
 s.level++;const keep=s.player.x-1100;
 s.walls=s.walls.filter(b=>b.x+b.w>keep).concat(next.walls.map(b=>({...b,x:b.x+offset,...(b.ferry?{ferry:{...b.ferry,base:b.ferry.base+offset}}:{})})));
 s.items=s.items.filter(i=>!i.taken&&i.x>keep).concat(next.items.map(i=>({...i,x:i.x+offset})));
 s.hazards=s.hazards.filter(h=>h.x>keep).concat(next.hazards.map(h=>({...h,x:h.x+offset,homeX:h.homeX+offset})));
 s.traps=s.traps.filter(t=>t.x>keep).concat(next.traps.map(t=>({...t,x:t.x+offset})));
 f.enemies=f.enemies.filter(e=>!e.dead&&e.x>keep).concat(n.enemies.map(e=>({...e,x:e.x+offset,homeX:e.homeX+offset})));
 f.checkpointX=n.checkpointX?n.checkpointX+offset:0;f.checkpointPassed=false;f.bossHp=n.bossHp;f.bossMax=n.bossMax;
 s.checkpoint={x:s.gate.x-18,y:400};s.gate={...next.gate,x:next.gate.x+offset};s.worldWidth=next.worldWidth+offset;s.total+=next.total;s.bonusNotice='Новый участок · сложность '+s.level;s.noticeTime=2;s.events.push('sector');s.score+=150
}
export function advanceArcade(prev:State,rng=Math.random){
 const next=createStage(prev.game,prev.level+1,prev.lives,prev.score,rng,true);
 next.bonus={...prev.bonus};next.tactical=prev.tactical;next.focus=prev.focus;next.paddle=prev.paddle;next.wide=prev.wide;next.invuln=1.2;
 if(prev.game==='memory'){next.launched=true;next.ballV={x:105*(rng()<.5?-1:1),y:-315-Math.min(15,next.level)*18};next.dropCount=prev.dropCount}
 return next
}
export const factoryBossOpen=(s:State)=>Math.floor(s.time/2.5)%2===1
function factoryReset(s:State,force=false){const p=s.player,before=s.lives;if(force){s.bonus.shield=0;s.invuln=0;s.dashTime=0}hit(s);if(s.lives<before){p.x=s.checkpoint.x;p.y=s.checkpoint.y;s.vy=0;s.vx=0;s.grounded=true;s.airJump=false;s.jumpBuffer=0;s.invuln=2.4}}
function damageFactory(s:State,e:FactoryEnemy,amount=1){if(e.dead)return;if(e.kind==='boss'&&!factoryBossOpen(s)){s.bonusNotice='Броня закрыта — жди зелёного ядра';s.noticeTime=1.1;return}e.hp=Math.max(0,e.hp-amount);if(s.endless)s.tactical=Math.min(100,s.tactical+3);s.events.push('brick');burst(s,e.x,e.y,'#83ecff');if(e.kind==='boss'&&s.factory)s.factory.bossHp=e.hp;if(e.hp<=0){e.dead=true;s.score+=e.kind==='boss'?100:35;s.events.push('collect');s.bonusNotice=e.kind==='boss'?'Страж отключён!':'Дрон отключён';s.noticeTime=1.7}}
function stepFactory(s:State,dt:number,input:Input){
 const f=s.factory!,p=s.player,oldY=p.y,slow=s.bonus.slow>0?.55:1
 for(const b of s.walls)if(b.ferry){const before=b.x;b.x=b.ferry.base+Math.sin(s.time*1.15+b.ferry.phase)*b.ferry.amp;if(s.grounded&&Math.abs(p.y+20-b.y)<3&&p.x+12>before&&p.x-12<before+b.w)p.x+=b.x-before}
 for(const b of s.walls)if(b.lift){const before=b.y;b.y=b.lift.base+Math.sin(s.time*1.6+b.lift.phase)*b.lift.amp;if(s.grounded&&Math.abs(p.y+20-before)<2&&p.x+12>b.x&&p.x-12<b.x+b.w)p.y+=b.y-before}
 let dir=input.target?clamp((input.target.x-p.x)/25,-1,1):clamp(input.x,-1,1);if(Math.abs(dir)>.05)f.face=dir>0?1:-1
 if(s.endless&&input.special&&s.tactical>=50){s.tactical-=50;if(!s.grounded){s.specialTime=.32;s.vy=Math.min(s.vy,-155);s.invuln=Math.max(s.invuln,.35);s.events.push('phase');s.bonusNotice='Воздушный рывок'}else{for(const vy of [-125,0,125])f.shots.push({x:p.x+f.face*20,y:p.y-5,vx:f.face*590,vy,life:.86,enemy:false,damage:2});s.events.push('laser');s.bonusNotice='Огненный залп'}s.noticeTime=1.8}if(s.specialTime>0)dir=f.face
 const support=s.walls.find(b=>Math.abs(p.y+20-b.y)<3&&p.x+12>b.x&&p.x-12<b.x+b.w)
 p.x=clamp(p.x+(dir*(s.specialTime>0?440:250+(s.endless?Math.min(65,s.level*3):0))+(s.grounded?(support?.belt||0):0))*dt,s.endless?Math.max(18,s.checkpoint.x-1000):18,s.worldWidth-18)
 s.coyote=s.grounded?.1:Math.max(0,s.coyote-dt);s.jumpBuffer=Math.max(0,s.jumpBuffer-dt)
 if(input.jump)s.jumpBuffer=.13
 if(s.jumpBuffer>0&&(s.grounded||s.coyote>0||!s.airJump)){const ground=s.grounded||s.coyote>0;s.vy=ground?-490:-390;s.grounded=false;s.coyote=0;s.airJump=!ground;s.jumpBuffer=0;s.events.push(ground?'jump':'double')}
 if(s.grounded&&!s.walls.some(b=>Math.abs(p.y+20-b.y)<3&&p.x+12>b.x&&p.x-12<b.x+b.w))s.grounded=false
 if(!s.grounded){const before=p.y;s.vy+=960*dt;p.y+=s.vy*dt;if(s.vy>=0){const b=s.walls.filter(b=>before+20<=b.y+3&&p.y+20>=b.y&&p.x+12>b.x&&p.x-12<b.x+b.w).sort((a,b)=>a.y-b.y)[0];if(b){p.y=b.y-20;s.vy=0;s.grounded=true;s.airJump=false;s.events.push('land')}}}
 if(p.y>(s.endless?s.height-3:s.height+45)){factoryReset(s,true);return}
 const prevDist=f.dist;f.dist=Math.max(f.dist,p.x);if(s.endless)s.score+=Math.max(0,Math.floor(f.dist/24)-Math.floor(prevDist/24))
 if(f.checkpointX&&!f.checkpointPassed&&p.x>=f.checkpointX){f.checkpointPassed=true;s.checkpoint={x:f.checkpointX,y:400};s.events.push('checkpoint');s.bonusNotice='Контрольная точка перед стражем';s.noticeTime=2}
 for(const i of s.items){if(!i.taken&&!i.power&&s.bonus.magnet>0&&near(p,i,115)){const d=Math.max(1,Math.hypot(i.x-p.x,i.y-p.y));i.x+=(p.x-i.x)*Math.min(1,dt*240/d);i.y+=(p.y-i.y)*Math.min(1,dt*240/d)}if(!i.taken&&near(p,i,32)){i.taken=true;if(i.power){applyPower(s,i.power);continue}collect(s,i);const floor=s.walls.find(b=>b.y===420&&i.x>b.x+15&&i.x<b.x+b.w-15);if(floor)s.checkpoint={x:i.x,y:400}}}
 f.fire=Math.max(0,f.fire-dt)
 if(input.action&&f.fire<=0){f.fire=.32;const target=f.enemies.filter(e=>!e.dead&&(e.x-p.x)*f.face>0&&Math.abs(e.x-p.x)<350&&Math.abs(e.y-p.y)<100).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0],vx=f.face*520,vy=target?clamp((target.y-p.y+5)/Math.max(.09,Math.abs(target.x-p.x)/520),-190,190):0;f.shots.push({x:p.x+f.face*18,y:p.y-5,vx,vy,life:.82,enemy:false});s.events.push('shot')}
 for(const h of s.hazards){h.x=h.homeX+Math.sin(s.time*(1.2+Math.min(s.level,20)*.14)+h.phase)*h.vx;h.y=h.homeY+Math.sin(s.time*1.65+h.phase)*h.vy;if(near(p,h,37))factoryReset(s)}
 for(const t of s.traps)if(trapActive(t,s.time)&&near(p,t,t.r+10))factoryReset(s)
 for(const e of f.enemies){if(e.dead)continue;const boss=e.kind==='boss';e.x=e.homeX+Math.sin(s.time*(boss?.8:1.4)+e.phase)*e.range;e.y=e.homeY+(e.kind==='drone'?Math.sin(s.time*2+e.phase)*22:0)
  const radius=boss?44:23
  if(near(p,e,radius+17)){if(!boss&&s.vy>60&&oldY<e.y-16){damageFactory(s,e);s.vy=-310;s.grounded=false;s.airJump=false}else factoryReset(s)}
  if(e.kind==='walker'||Math.abs(e.x-p.x)>430)continue
  if(e.warning>0){e.warning=Math.max(0,e.warning-dt);if(e.warning===0){const dx=p.x-e.x,dy=p.y-e.y,d=Math.max(1,Math.hypot(dx,dy)),v=(boss?175:145)+(s.endless?Math.min(90,s.level*3):0);const angle=Math.atan2(dy,dx);for(const off of boss&&s.level>=8?(s.level>=12?[-.21,0,.21]:[-.13,.13]):[0])f.shots.push({x:e.x,y:e.y,vx:Math.cos(angle+off)*v,vy:Math.sin(angle+off)*v,life:2.8,enemy:true});s.events.push('shot');e.next=boss?(s.level>=12?2.0:2.3):Math.max(1.7,3.1-(s.endless?s.level*.05:0))}}else{e.next-=dt;if(e.next<=0){e.warning=.65;s.events.push('warn')}}
 }
 for(const q of f.shots){q.life-=dt;q.x+=q.vx*dt*(q.enemy?slow:1);q.y+=q.vy*dt*(q.enemy?slow:1);if(q.life<=0)continue;if(q.enemy){if(near(q,p,22)){factoryReset(s);q.life=0}}else{const e=f.enemies.find(e=>!e.dead&&near(q,e,e.kind==='boss'?42:22));if(e){damageFactory(s,e,q.damage??1);q.life=0}}}
 f.shots=f.shots.filter(q=>q.life>0&&q.y>-20&&q.y<s.height+40)
 if(s.endless&&!s.lost&&p.x>=s.gate.x-18){if(f.bossHp>0){p.x=s.gate.x-18;s.bonusNotice='Сначала отключи стража';s.noticeTime=.5}else appendFactory(s)}else if(!s.endless&&s.collected===s.total&&f.bossHp===0&&intersects(p,14,s.gate))complete(s);else if(!s.endless&&intersects(p,14,s.gate)){s.bonusNotice=f.bossHp?'Отключи стража':'Найди пропущенные чипы';s.noticeTime=.5}
}
// Full-width lanes: independently distributed pickups and threats, with an explicit safe gap.
function orbitSpawn(s:State,rng:()=>number){
 const o=s.orbitCombat!,wave=Math.floor(s.time/7)%3,formation=s.level>=5?wave:0;
 const lanes=[42,141,240,339,438], slot=o.spawnIndex++,gemLane=slot%5;
 const dangerLane=(gemLane+1+Math.floor(rng()*4))%5;
 const v=s.endless?o.campaign?124+Math.min(130,(s.level-1)*1.3):128+Math.min(10,s.level-1)*13+Math.min(42,s.time*.20):135+levelSpeed(s.level,s.time),pattern=formation===2?3:s.level>=4&&rng()<.34?2:1;
 const free=lanes.map((_,i)=>i).filter(i=>i!==gemLane&&i!==dangerLane);
 for(let j=0;j<pattern;j++){
  const lane=j===0?dangerLane:free.splice(Math.floor(rng()*free.length),1)[0],x=clamp(lanes[lane]+(rng()-.5)*36,28,s.width-28);
  const h=hazard(x,-35-j*70,formation===1?(j%2?1:-1)*60:(rng()-.5)*(45+Math.min(20,s.level)*4),v*(.8+rng()*.23),16+rng()*10,rng()*6);
  h.kind=Math.floor(rng()*3);h.hp=s.endless?(s.level>=7?3:s.level>=3?2:1):1;
  if(s.level>=2&&j===0&&slot%(s.level>=8?3:5)===2){h.homing=true;h.kind=3;h.lock=1.35;h.chase=2.4;h.hp=s.endless?2+Math.min(3,Math.floor(s.level/4)):2;h.vy=v*.76}
  s.hazards.push(h)
 }
 // The crystal lane cycles across both edges and the centre; threat lanes also include the centre.
 const gx=clamp(lanes[gemLane]+(rng()-.5)*34,24,s.width-24);s.items.push({x:gx,y:-35,taken:false});
 if(s.level>=3&&slot%4===0)s.items.push({x:clamp(lanes[(gemLane+2)%5]+(rng()-.5)*28,24,s.width-24),y:-95,taken:false});
 s.next=s.endless?(o.campaign?Math.max(.92,1.65-(s.level-1)*.007):Math.max(.78,1.48-s.level*.045-s.time*.0007)):Math.max(.85,1.30-s.level*.026-s.time*.002)
}
function orbitShip(s:State,x:number,kind:OrbitShip['kind'],phase=0){
 const o=s.orbitCombat!,rank=Math.min(12,s.level),hp=s.endless?(kind==='boss'?Math.min(100,22+rank*4):kind==='cruiser'?6+rank:kind==='fighter'?3+Math.floor(rank/2):2+Math.floor(rank/5)):(kind==='boss'?Math.min(65,12+Math.floor(s.level/4)*4):kind==='cruiser'?4:kind==='fighter'?2:1);
 const profile=kind==='boss'&&o.campaign?orbitBossProfile(o.campaign.defeated+1):null;
 const barrier=profile?profile.barrier:s.endless?(kind==='boss'?6+rank:kind==='cruiser'?3+Math.floor(rank/2):kind==='fighter'&&rank>=3?2+Math.floor(rank/4):0):0;
 const hull=profile?profile.hp:hp;o.ships.push({x,y:-45,homeX:x,hp:hull,max:hull,kind,bossId:profile?.id,age:0,phase,next:s.endless?1.1+(phase%3)*.22:1.9+phase*.15,warning:0,dead:false,barrier,barrierMax:barrier,barrierDown:0,variant:Math.floor(phase)%3,volleys:0});if(kind==='boss')o.bossHp=o.bossMax=hull
}
// A barrier absorbs incoming fire first. Its recharge delay leaves a visible attack window.
export function orbitDamage(s:State,e:OrbitShip,damage:number){
 if((e.barrier??0)>0){e.barrier=Math.max(0,e.barrier!-damage);burst(s,e.x,e.y,'#77caff');if(e.barrier===0){e.barrierDown=e.kind==='boss'?8:6;s.bonusNotice='Барьер пробит!';s.noticeTime=1.1;s.events.push('shield')}return false}
 e.hp=Math.max(0,e.hp-damage);burst(s,e.x,e.y,'#78ddff');if(e.kind==='boss')s.orbitCombat!.bossHp=e.hp;return e.hp===0
}
function orbitBonus(s:State,rng:()=>number){
 const o=s.orbitCombat!;s.bonusIndex++;const lanes=[48,144,240,336,432];const slot=(o.bonusLane+1+Math.floor(rng()*4))%5;o.bonusLane=slot;
 const x=clamp(lanes[slot]+(rng()-.5)*36,28,s.width-28),available=(Object.keys(UPGRADES) as Upgrade[]).filter(k=>!o.upgrades.includes(k));
 if(s.bonusIndex%4===2&&o.echo<=0)s.items.push({x,y:-28,taken:false,echo:true});
 else if(s.bonusIndex%2===1&&available.length)s.items.push({x,y:-28,taken:false,upgrade:available[Math.floor(rng()*available.length)]});
 else {const powers:Power[]=['shield','magnet','slow','pulse','laser'];const power=s.bonusIndex%6===0||s.lives===1&&s.bonusIndex%4===0?'heart':powers[Math.floor(rng()*powers.length)];s.items.push({x,y:-28,taken:false,power})}
 s.nextBonus=o.campaign?(available.length?5.8+rng()*2.2:8+rng()*4):9+rng()*4;
}
export function echoPosition(s:State){const side=s.orbitCombat?.echoSide||1,x=s.player.x+side*76;return {x:x<24||x>s.width-24?s.player.x-side*76:x,y:clamp(s.player.y+18,35,s.height-35)}}
export function orbitDefeat(s:State,e:OrbitShip){
 if(e.dead)return;const o=s.orbitCombat!;e.dead=true;o.destroyed++;if(s.endless)s.tactical=Math.min(100,s.tactical+(e.kind==='boss'?35:10));s.score+=e.kind==='boss'?180:35;s.events.push('collect');s.bonusNotice=e.kind==='boss'?'Флагман уничтожен!':'Корабль отключён';s.noticeTime=1.5;
 if(e.kind!=='boss')return;o.bossHp=0;o.shots.forEach(q=>{if(q.enemy)q.life=0});if(!s.endless)return;o.bossSpawned=false;o.nextBoss=s.time+60;if(s.lives<=3)s.items.push({x:e.x,y:e.y,taken:false,power:'heart'});
 const c=o.campaign;if(!c)return;c.defeated=Math.min(100,c.defeated+1);const names=['Усилитель скорострельности','Усилитель бластера','Регенератор энергии','Ускоритель двигателя','Усилитель щита'];c.reward=names[(c.defeated-1)%5]+' · ур. '+Math.ceil(c.defeated/5);c.rewardTime=5;s.bonusNotice='Победа '+c.defeated+'/100 · '+c.reward+' навсегда в этой партии';s.noticeTime=5;s.events.push('win');s.bonus.shield=Math.max(s.bonus.shield,3);s.tactical=Math.min(100,s.tactical+20);o.ships.forEach(a=>{if(a!==e)a.dead=true});s.hazards=[];o.nextBoss=s.time+Math.max(12,27-Math.floor(c.defeated/10));o.nextWave=s.time+5;
 if(c.defeated%5===0)s.lives++;const missing=(Object.keys(UPGRADES) as Upgrade[]).filter(k=>!o.upgrades.includes(k));if(missing.length){s.items=s.items.filter(i=>!i.upgrade);s.items.push({x:s.player.x,y:Math.max(35,s.player.y-70),taken:false,upgrade:missing[0]})}
 s.level=Math.min(100,c.defeated+1);if(c.defeated===100){c.completed=true;s.stageDone=true;s.message='Все 100 боссов побеждены!';s.events.push('win')}
}
function orbitCampaignVolley(s:State,e:OrbitShip,profile:ReturnType<typeof orbitBossProfile>){
 const o=s.orbitCombat!,p=s.player,n=e.volleys||0,phase=e.hp<e.max*.5?1:0,rank=profile.id-1,aim=Math.atan2(p.y-e.y,p.x-e.x),v=profile.speed+phase*12,cap=Math.min(55,24+Math.floor(rank/3));
 const shot=(x:number,y:number,a:number,speed=v)=>{if(o.shots.filter(q=>q.enemy&&q.life>0).length<cap)o.shots.push({x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,life:5,enemy:true})};
 const fan=(x:number,y:number,a:number,count:number,spread:number)=>{for(let j=0;j<count;j++)shot(x,y,a+(j-(count-1)/2)*spread)};
 const rocket=(x:number,y:number,offset:number)=>{if(o.shots.filter(q=>q.missile&&q.life>0).length>=6)return;const a=aim+offset,speed=110+rank*.65;o.shots.push({x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,life:6,enemy:true,missile:true,hp:2+Math.floor(rank/35),turn:1.0+rank*.005,speed})};
 const escorts=()=>{const active=o.ships.filter(a=>!a.dead&&a.kind!=='boss').length;for(let i=0;i<Math.min(profile.escort,6-active);i++)orbitShip(s,Math.max(45,Math.min(s.width-45,e.x+(i%2?1:-1)*(65+Math.floor(i/2)*45))),rank>35?'fighter':'scout',n+i)};
 const count=profile.spread+phase,pattern=(n+profile.pattern)%3;
 switch(profile.kind){
 case 'scout':fan(e.x,e.y+28,aim,count,.19);if(rank>25&&pattern===2)fan(e.x,e.y+28,Math.PI/2,4,.32);break;
 case 'octopus':for(let i=0;i<6;i++){const a=(i-2.5)*.48,x=e.x+Math.sin(a)*49,y=e.y+22+Math.cos(a)*21;shot(x,y,pattern===0?aim+a*.5:Math.PI/2+a*.7);if(phase&&i%2===0)shot(x,y,aim+a*.25)}break;
 case 'liner':for(let i=0;i<profile.missiles;i++)rocket(e.x+(i-(profile.missiles-1)/2)*26,e.y+30,(i-(profile.missiles-1)/2)*.34);if(pattern!==0)fan(e.x,e.y+30,aim,3,.24);break;
 case 'carrier':if(pattern!==1)escorts();fan(e.x,e.y+25,aim,Math.max(2,count-1),.23);break;
 case 'ray':for(let i=0;i<count+1;i++)shot(e.x+(i-count/2)*13,e.y+25,Math.PI/2+Math.sin(i*.9+n)*.5);break;
 case 'ring':for(let i=0;i<count+3;i++)shot(e.x,e.y,Math.PI*2*i/(count+3)+n*.32+profile.pattern*.17,v*.92);break;
 case 'hydra':for(const dx of [-38,0,38])fan(e.x+dx,e.y+18,aim+dx*.004,phase?3:2,.18);break;
 case 'fortress':fan(e.x-32,e.y+15,aim-.16,3,.23);fan(e.x+32,e.y+15,aim+.16,3,.23);if(pattern===2)rocket(e.x,e.y+28,0);break;
 case 'phantom':fan(e.x,e.y+25,pattern===0?Math.PI/2:aim,count,.29);if(phase)shot(e.x,e.y+25,aim,v*1.2);break;
 case 'leviathan':if(pattern===0)escorts();else if(pattern===1)for(let i=0;i<profile.missiles;i++)rocket(e.x+(i-1)*24,e.y+28,(i-1)*.3);else fan(e.x,e.y+28,Math.PI/2,count,.24);fan(e.x,e.y+25,aim,phase?4:2,.20);break;
 }
}
function stepOrbitCombat(s:State,dt:number){
 const o=s.orbitCombat!,p=s.player,slow=s.bonus.slow>0?.48:1,u=o.upgrades;
 const c=o.campaign,superShip=orbitSuper(s),reward=orbitRewardStats(s);
 o.echo=Math.max(0,o.echo-dt);if(c){c.rewardTime=Math.max(0,c.rewardTime-dt);c.superCd=Math.max(0,c.superCd-dt);c.shieldCd=Math.max(0,c.shieldCd-dt);c.supportCd=Math.max(0,c.supportCd-dt);s.tactical=Math.min(100,s.tactical+reward.energy*dt);if(superShip&&!c.superSeen){c.superSeen=true;c.superCd=0;s.bonus.shield=Math.max(s.bonus.shield,5);s.tactical=100;s.bonusNotice='СУПЕРКОРАБЛЬ · все 6 модулей!';s.noticeTime=5;s.events.push('win')}if(!superShip)c.superSeen=false;if(superShip&&c.supportCd<=0){c.supportCd=3.5;const e=o.ships.find(a=>!a.dead&&a.kind==='boss')||o.ships.find(a=>!a.dead);if(e){const a=Math.atan2(e.y-p.y,e.x-p.x);o.shots.push({x:p.x,y:p.y-20,vx:Math.cos(a)*460,vy:Math.sin(a)*460,life:1.7,enemy:false,damage:5+Math.floor(reward.damage)})}}}
 o.fire-=dt;if(o.fire<=0){
  o.fire=s.endless?(u.includes('A')?.19:.25):(u.includes('A')?.13:.23);if(s.endless&&s.focus)o.fire*=1.35;if(c)o.fire=Math.max(.095,o.fire/(1+reward.fire+(superShip?.25:0)));
  const damage=(u.includes('E')?2:1)+(s.endless&&s.focus?1:0)+(c?reward.damage+(superShip?1:0):0);
  const emit=(p:Point)=>{const shot=(x:number,y:number,vx:number,vy:number)=>o.shots.push({x,y,vx,vy,life:1.6,enemy:false,damage});
   if(u.includes('B')){shot(p.x-10,p.y-17,0,-490);shot(p.x+10,p.y-17,0,-490)}else shot(p.x,p.y-20,0,-490);
   if(u.includes('C')||s.bonus.laser>0)for(const d of [-1,1])shot(p.x+d*12,p.y-16,s.focus?-d*45:d*180,-430);
   if(u.includes('F'))shot(p.x,p.y+18,0,380);if(superShip)shot(p.x,p.y-25,0,-580);
  };emit(p);if(o.echo>0)emit(echoPosition(s));
  if(s.bonus.laser>0||Math.floor(s.time*4)%4===0)s.events.push('laser')
 }

 if(s.time>=o.nextWave&&(s.endless?o.bossHp===0:s.time<s.limit-(s.level%4===0?12:5))){o.wave++;o.nextWave=s.time+(s.endless?(c?Math.max(6,12-s.level*.055):Math.max(7,11.5-s.level*.35)):Math.max(7,11-s.level*.25));
  const kind=s.endless?(o.wave%4===0?'cruiser':o.wave>=3?'fighter':'scout'):s.level>=5&&o.wave%3===0?'cruiser':s.level>=3?'fighter':'scout',n=s.endless?(s.level>=5?3:2):s.level>=6?3:2;
  for(let j=0;j<n;j++)orbitShip(s,80+j*(320/(n-1)),s.endless&&j===0&&kind==='cruiser'?'fighter':kind,o.wave+j);
  s.bonusNotice='Вражеская эскадрилья';s.noticeTime=1.8
 }
 if(s.endless?s.time>=o.nextBoss&&o.bossHp===0:s.level%4===0&&s.time>=s.limit-9&&!o.bossSpawned){o.bossSpawned=true;o.nextBoss=s.time+60;s.hazards=[];o.ships=[];o.shots=o.shots.filter(q=>!q.enemy);s.bonus.shield=Math.max(s.bonus.shield,s.endless?2:3);orbitShip(s,s.width/2,'boss',s.endless?(c?c.defeated:Math.floor(s.time/45)):0);s.bonusNotice=c?orbitBossProfile(c.defeated+1).name+' · '+orbitBossProfile(c.defeated+1).attack:'Флагман противника!';s.noticeTime=3;s.events.push('warn')}
 for(const e of o.ships){if(e.dead)continue;e.age+=dt*slow;
  const boss=e.kind==='boss',profile=boss&&e.bossId?orbitBossProfile(e.bossId):null,radius=profile?profile.radius:boss?43:e.kind==='cruiser'?23:17;
  if((e.barrierMax??0)>0&&e.barrier===0){e.barrierDown=Math.max(0,(e.barrierDown??0)-dt*slow);if(e.barrierDown===0)e.barrier=e.barrierMax}
  e.y=boss?Math.min(105,-45+e.age*75):-45+e.age*(s.endless?(e.kind==='scout'?86:e.kind==='fighter'?63:39):(e.kind==='scout'?95:61));
  const swing=s.endless?(boss?(profile?profile.kind==='fortress'?52:profile.kind==='liner'?85:profile.kind==='phantom'?165:110:140):e.kind==='fighter'?100:e.kind==='cruiser'?65:45):(boss?125:e.kind==='fighter'?85:45);e.x=clamp(e.homeX+Math.sin(e.age*(boss?(profile?.kind==='phantom'?1.5:profile?.kind==='liner'?.53:.85):s.endless&&e.kind==='fighter'?2.4:1.8)+e.phase)*swing,radius+5,s.width-radius-5);
  if(!boss&&e.y>s.height+50){e.dead=true;continue}
  if(near(p,e,radius+17)){hit(s);if(!boss&&!s.endless)e.dead=true}
  if(e.y<35||e.y>p.y-35)continue;
  if(e.warning>0){e.warning=Math.max(0,e.warning-dt*slow);if(e.warning===0){
   const dx=p.x-e.x,dy=p.y-e.y,ang=Math.atan2(dy,dx),rank=Math.min(s.level,12),v=s.endless?(boss?135+rank*3:118+rank*3):(boss?150:135);
   e.volleys=(e.volleys??0)+1;if(profile){orbitCampaignVolley(s,e,profile);e.next=profile.interval*(e.hp<e.max*.5?.8:1);s.events.push('shot');continue}
   let offsets=boss?[-.23,0,.23]:[0],aim=ang;
   if(s.endless){if(boss){const phaseTwo=e.hp<e.max*.5;const pattern=(e.volleys+ (e.variant??0))%3;
    if(pattern===0){aim=Math.PI/2;offsets=phaseTwo?[-.78,-.46,-.15,.15,.46,.78]:[-.65,-.25,.25,.65]}
    else if(pattern===1)offsets=phaseTwo?[-.46,-.23,0,.23,.46]:[-.3,0,.3];
    else {aim=Math.PI/2;offsets=[-.95,-.55,.55,.95]}}
    else if(e.kind==='cruiser')offsets=[-.27,0,.27];
    else if(e.kind==='fighter')offsets=e.volleys%2===0?[-.15,.15]:[0];
   }
   for(const a of offsets)if(!s.endless||o.shots.filter(q=>q.enemy&&q.life>0).length<Math.min(42,18+rank*2))o.shots.push({x:e.x,y:e.y+radius*.6,vx:Math.cos(aim+a)*v,vy:Math.sin(aim+a)*v,life:4,enemy:true});
   e.next=s.endless?(boss?(e.hp<e.max*.5?2.0:2.6):e.kind==='cruiser'?2.8:Math.max(2.1,3.2-rank*.065)):(boss?2.5:3.1);s.events.push('shot')}}
  else {e.next-=dt*slow;if(e.next<=0){e.warning=profile?profile.warning:s.endless?.9:.65;s.events.push('warn')}}

 }
 for(const q of o.shots){q.life-=dt;if(q.missile&&q.life>0){const dx=p.x-q.x,dy=p.y-q.y,d=Math.max(1,Math.hypot(dx,dy)),k=Math.min(1,dt*slow*(q.turn||1));q.vx+=(dx/d*(q.speed||135)-q.vx)*k;q.vy+=(dy/d*(q.speed||135)-q.vy)*k}q.x+=q.vx*dt*(q.enemy?slow:1);q.y+=q.vy*dt*(q.enemy?slow:1);if(q.life<=0)continue;
  if(q.enemy){if(near(p,q,21)){hit(s);q.life=0}}
  else {const missile=o.shots.find(m=>m.missile&&m.life>0&&near(q,m,16));if(missile){q.life=0;missile.hp=(missile.hp||1)-(q.damage??1);if(missile.hp<=0){missile.life=0;burst(s,missile.x,missile.y,'#ffb56b');s.score+=12;if(c)c.intercepted++;s.tactical=Math.min(100,s.tactical+5);s.events.push('brick')}continue}const e=o.ships.find(e=>!e.dead&&near(q,e,e.bossId?orbitBossProfile(e.bossId).radius:e.kind==='boss'?44:e.kind==='cruiser'?25:19));
   if(e){q.life=0;if(orbitDamage(s,e,q.damage??1))orbitDefeat(s,e);continue}
   const h=s.hazards.find(h=>h.y>0&&near(q,h,h.r+4));if(h){q.life=0;h.hp=(h.hp??1)-(q.damage??1);if(h.hp<=0){burst(s,h.x,h.y,'#e1ac84');h.y=s.height+100;s.score+=8}}
  }
 }
 o.ships=o.ships.filter(e=>!e.dead);o.shots=o.shots.filter(q=>q.life>0&&q.y>-25&&q.y<s.height+40&&q.x>-20&&q.x<s.width+20)
}
function slide(s:State,dx:number,dy:number){const p=s.player,rad=Math.min(15,(s.mazeGrid?.cw||60)*.28);const x=clamp(p.x+dx,10+rad,s.width-10-rad),y=clamp(p.y+dy,10+rad,s.height-10-rad);if(!s.walls.some(b=>intersects({x,y:p.y},rad,b)))p.x=x;if(!s.walls.some(b=>intersects({x:p.x,y},rad,b)))p.y=y}
// A tap selects a destination; BFS uses only corridors. It never collects objectives automatically.
export function mazeWaypoint(s:State,target:Point):Point|null{
 const {cols,rows,cw,ch}=s.mazeGrid||{cols:7,rows:9,cw:60,ch:60}
 const cell=(p:Point)=>Math.max(0,Math.min(rows-1,Math.floor((p.y-10)/ch)))*cols+Math.max(0,Math.min(cols-1,Math.floor((p.x-10)/cw)))
 const center=(i:number)=>({x:10+(i%cols+.5)*cw,y:10+(Math.floor(i/cols)+.5)*ch})
 const walls=new Set(s.walls.map(b=>cell({x:b.x+b.w/2,y:b.y+b.h/2}))),start=cell(s.player),end=cell(target)
 if(walls.has(end))return null
 const avoid=new Set(s.guardCells.filter(i=>i!==start&&i!==end))
 const q=[start],prev=new Map<number,number>([[start,-1]])
 for(let j=0;j<q.length&&!prev.has(end);j++){const n=q[j],x=n%cols,y=Math.floor(n/cols);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Y=y+dy,k=Y*cols+X;if(X>=0&&X<cols&&Y>=0&&Y<rows&&!walls.has(k)&&!avoid.has(k)&&!prev.has(k)){prev.set(k,n);q.push(k)}}}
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
  if(h.warning===0&&h.aim){const v=115+Math.min(18,s.level)*8,dir=h.aim;if(s.shots.length<Math.min(7,2+Math.floor(s.level/2))){s.shots.push({x:h.x,y:h.y,vx:dir.x*v,vy:dir.y*v,life:4.5,bounces:s.level>=5?3:2,trail:[],trailTimer:0});s.events.push('shot')}h.aim=undefined;h.fireDelay=Math.max(2.6,4.7-s.level*.24)}
  return
 }
 if(h.fireDelay>0)return
 // Telegraph one cardinal direction along an open corridor, prioritizing the player's direction.
 const dx=s.player.x-h.x,dy=s.player.y-h.y
 if(Math.hypot(dx,dy)>260||Math.hypot(s.player.x-s.checkpoint.x,s.player.y-s.checkpoint.y)<65){h.fireDelay=.75;return}
 const options=[{x:1,y:0},{x:-1,y:0},{x:0,y:1},{x:0,y:-1}].filter(d=>!s.walls.some(b=>intersects({x:h.x+d.x*(s.mazeGrid?.cw||60)*.42,y:h.y+d.y*(s.mazeGrid?.ch||60)*.42},5,b)))
 options.sort((a,b)=>(b.x*dx+b.y*dy)-(a.x*dx+a.y*dy))
 if(options.length){h.aim=options[0];h.warning=.7;s.events.push('warn')}else h.fireDelay=.8
}
function stepHunter(s:State,dt:number){
 if(!s.endless||s.level<2||s.time<15||s.collected===0)return;
 const g=s.mazeGrid!;const cell=(p:Point)=>Math.max(0,Math.min(g.rows-1,Math.floor((p.y-10)/g.ch)))*g.cols+Math.max(0,Math.min(g.cols-1,Math.floor((p.x-10)/g.cw)));
 const center=(i:number)=>({x:10+(i%g.cols+.5)*g.cw,y:10+(Math.floor(i/g.cols)+.5)*g.ch});
 const walls=new Set(s.walls.map(b=>cell({x:b.x+b.w/2,y:b.y+b.h/2})));const goal=cell(s.player);
 if(!s.hunter){let best=-1,far=0;for(let i=0;i<g.cols*g.rows;i++){if(walls.has(i)||i===g.cols*g.rows-1)continue;const p=center(i),d=Math.hypot(p.x-s.player.x,p.y-s.player.y);if(d>far){far=d;best=i}}if(best<0||far<150)return;const p=center(best);s.hunter={...p,stun:2,waypoint:null};s.bonusNotice='Охотник активирован!';s.noticeTime=2.6;s.events.push('warn')}
 const h=s.hunter;h.stun=Math.max(0,h.stun-dt);if(h.stun>0)return;
 if(!h.waypoint||near(h,h.waypoint,2)){const start=cell(h),q=[start],prev=new Map<number,number>([[start,-1]]);for(let i=0;i<q.length&&!prev.has(goal);i++){const n=q[i],x=n%g.cols,y=Math.floor(n/g.cols);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Y=y+dy,k=Y*g.cols+X;if(X>=0&&X<g.cols&&Y>=0&&Y<g.rows&&!walls.has(k)&&!prev.has(k)){prev.set(k,n);q.push(k)}}}if(prev.has(goal)){let n=goal;if(n!==start)while(prev.get(n)!==start)n=prev.get(n)!;h.waypoint=center(n)}else h.waypoint=null}
 if(h.waypoint){const dx=h.waypoint.x-h.x,dy=h.waypoint.y-h.y,d=Math.hypot(dx,dy),k=Math.min(1,(65+Math.min(10,s.level)*4)*dt/Math.max(.001,d));h.x+=dx*k;h.y+=dy*k}
 if(near(h,s.player,Math.min(25,g.cw*.6))){if(s.dashTime>0){h.stun=5;s.events.push('phase');s.bonusNotice='Охотник обездвижен';s.noticeTime=1.8}else if(s.invuln===0&&s.bonus.shield<=0){hit(s);h.stun=3}}
}
export function tick(s:State,dt:number,input:Input,rng=Math.random){
 if(s.stageDone||s.lost)return;if(s.events.length>64)s.events.splice(0,s.events.length-64);dt=clamp(dt,0,.033);s.time+=dt;s.specialTime=Math.max(0,s.specialTime-dt);s.catchArmed=Math.max(0,s.catchArmed-dt);s.comboTime=Math.max(0,s.comboTime-dt);if(s.comboTime===0)s.combo=0;s.invuln=Math.max(0,s.invuln-dt);s.flash=Math.max(0,s.flash-dt);s.noticeTime=Math.max(0,s.noticeTime-dt);s.pulseWave=Math.max(0,s.pulseWave-dt);s.beams=Math.max(0,s.beams-dt);s.dashCooldown=Math.max(0,s.dashCooldown-dt);s.dashTime=Math.max(0,s.dashTime-dt);for(const k of Object.keys(s.bonus) as Power[])s.bonus[k]=Math.max(0,s.bonus[k]-dt)
 for(const p of s.particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.t-=dt}s.particles=s.particles.filter(p=>p.t>0)
 const p=s.player,mag=Math.max(1,Math.hypot(input.x,input.y))
 if(s.game==='maze'){
  let dx=input.x/mag,dy=input.y/mag
  if(input.target){const target=input.route?mazeWaypoint(s,input.target):input.target;if(target){const a=target.x-p.x,b=target.y-p.y,m=Math.hypot(a,b);if(m>3){dx=a/m;dy=b/m}else{dx=dy=0}}else dx=dy=0}
  if(input.action&&s.dashCooldown<=0){s.dashTime=3;s.dashCooldown=9;s.events.push('phase');s.bonusNotice="Фазовый проход";s.noticeTime=2}
  const speed=s.dashTime>0?225:185;slide(s,dx*speed*dt,dy*speed*dt)
  if(s.endless&&input.special&&s.tactical>=55){s.tactical-=55;if(s.hunter)s.hunter.stun=6;s.shots=[];s.specialTime=4;s.bonusNotice='Глушитель · 4 секунды';s.noticeTime=2;s.events.push('phase')}
  stepHunter(s,dt)
  for(const t of s.traps)if(trapActive(t,s.time)&&near(p,t,t.r+12))hit(s)
  for(const h of s.hazards){const k=(Math.sin(s.time*(.75+s.level*.07)+h.phase)+1)/2;h.x=h.homeX+k*h.vx;h.y=h.homeY+k*h.vy;h.cooldown=Math.max(0,(h.cooldown||0)-dt);if(near(p,h,25)&&!h.cooldown){hit(s);h.cooldown=4;s.invuln=Math.max(s.invuln,2.4)}if(s.specialTime<=0)guardFire(s,h,dt)}
  stepMazeShots(s,dt)
  for(const i of s.items)if(!i.taken&&near(p,i,27)){i.taken=true;if(i.switch){s.switches++;s.score+=60;s.bonusNotice='Терминал '+s.switches+'/'+s.switchTotal;s.noticeTime=2;s.events.push('gate')}else if(i.power)applyPower(s,i.power);else collect(s,i)}
  if(s.mazeBoss&&s.mazeBoss.hp>0){const b=s.mazeBoss;b.cooldown=Math.max(0,b.cooldown-dt);b.fire-=dt;
   if(s.specialTime<=0&&b.fire<=0&&near(p,b,250)){b.fire=2.8;b.warning=.65;s.events.push('warn')}
   if(s.specialTime>0)b.warning=0;else if(b.warning>0){b.warning=Math.max(0,b.warning-dt);if(b.warning===0){const dx=p.x-b.x,dy=p.y-b.y,d=Math.max(1,Math.hypot(dx,dy));const angle=Math.atan2(dy,dx),variant=Math.floor(s.level/3)%3;for(const off of variant===1?[0]:variant===2?[-.25,.25]:[-.34,0,.34])if(s.shots.length<12)s.shots.push({x:b.x,y:b.y,vx:Math.cos(angle+off)*145,vy:Math.sin(angle+off)*145,life:3,bounces:variant===0?3:2,trail:[],trailTimer:0});s.events.push('shot')}}
   if(near(p,b,34)&&b.cooldown===0){if(s.dashTime>0){b.hp--;b.cooldown=1.05;s.invuln=Math.max(s.invuln,1.05);s.dashTime=0;s.dashCooldown=2.5;s.score+=75;s.bonusNotice=b.hp?'Страж ослаблен: '+b.hp:'Страж побеждён';s.noticeTime=2;burst(s,b.x,b.y,'#7efcff')}else{hit(s);b.cooldown=1.4}}
  }
  if(s.collected===s.total&&s.switches===s.switchTotal&&(!s.mazeBoss||s.mazeBoss.hp===0)&&intersects(p,16,s.gate))complete(s)
 }else if(s.game==='orbit'){
  const target=input.target,c=s.orbitCombat?.campaign,reward=orbitRewardStats(s),superShip=orbitSuper(s)
  if(s.endless&&input.mode){s.focus=!s.focus;s.bonusNotice=s.focus?'Фокус: точный мощный огонь':'Обычный огонь · быстрые залпы';s.noticeTime=2}
  if(s.endless&&input.defend&&s.tactical>=40&&s.bonus.shield<=.1){s.tactical-=40;s.bonus.shield=Math.max(s.bonus.shield,4+reward.shield);s.events.push('shield');s.bonusNotice='Энергобарьер · '+Math.ceil(4+reward.shield)+' секунды';s.noticeTime=2}
  if(c&&superShip&&input.action&&c.superCd<=0){c.superCd=22;s.bonus.shield=Math.max(s.bonus.shield,4);s.orbitCombat!.shots=s.orbitCombat!.shots.filter(q=>!q.enemy);for(const e of s.orbitCombat!.ships)if(!e.dead&&orbitDamage(s,e,e.kind==='boss'?18:10))orbitDefeat(s,e);s.pulseWave=.65;s.bonusNotice='ОМЕГА-ИМПУЛЬС · поле очищено';s.noticeTime=3;s.events.push('pulse')}
  if(s.endless&&input.special&&s.tactical>=65){s.tactical-=65;for(const dx of [-16,0,16])s.orbitCombat!.shots.push({x:p.x+dx,y:p.y-21,vx:0,vy:-640,life:1.1,enemy:false,damage:6+reward.damage});s.bonusNotice='Ионный залп';s.noticeTime=2;s.events.push('laser')}
  if(s.endless){s.level=c?Math.min(100,c.defeated+1):1+Math.floor(s.time/45);s.total=Math.max(s.collected+1,7+s.level*2)}const motor=(s.orbitCombat?.upgrades.includes('D')?1.32:1)*(1+reward.motor+(superShip?.12:0));
  if(target){const d=Math.hypot(target.x-p.x,target.y-p.y),k=Math.min(1,290*motor*dt/Math.max(1,d));p.x+= (target.x-p.x)*k;p.y+=(target.y-p.y)*k}else{p.x+=input.x/mag*260*motor*dt;p.y+=input.y/mag*260*motor*dt}
  p.x=clamp(p.x,24,s.width-24);p.y=clamp(p.y,35,s.height-35)
  s.next-=dt;if(s.next<=0&&(s.endless||s.time<s.limit+3)){if(s.endless?s.orbitCombat?.bossHp===0:!s.orbitCombat?.bossSpawned||s.collected<s.total)orbitSpawn(s,rng);else s.next=.5}
  s.nextBonus-=dt;if(s.endless){if(s.nextBonus<=0){if(s.items.some(i=>!i.taken&&(i.power||i.upgrade||i.echo)))s.nextBonus=1;else orbitBonus(s,rng)}}else if(s.nextBonus<=0){if(!s.bonusBag.length){s.bonusBag=[...powerOrder];for(let j=s.bonusBag.length-1;j>0;j--){const k=Math.floor(rng()*(j+1));[s.bonusBag[j],s.bonusBag[k]]=[s.bonusBag[k],s.bonusBag[j]]}}const power=s.level>=3&&s.bonusIndex%6===5?'laser':s.bonusBag.shift()!;s.bonusIndex++;const x=clamp(s.player.x+(rng()-.5)*140,48,s.width-48);if(s.endless&&s.bonusIndex%2===1){const available=(Object.keys(UPGRADES) as Upgrade[]).filter(k=>!s.orbitCombat!.upgrades.includes(k));if(available.length)s.items.push({x,y:-28,taken:false,upgrade:available[Math.floor(rng()*available.length)]});else s.items.push({x,y:-28,taken:false,power:'heart'})}else s.items.push({x,y:-28,taken:false,power});s.nextBonus=4.2+rng()*1.2}
  const slow=s.bonus.slow>0?.48:1
  for(const h of s.hazards){if(h.homing){h.lock=Math.max(0,(h.lock??0)-dt*slow);if(h.lock===0&&(h.chase??0)>0){h.chase=Math.max(0,h.chase!-dt*slow);const dx=p.x-h.x,dy=p.y-h.y,d=Math.max(1,Math.hypot(dx,dy)),speed=145+Math.min(s.level,10)*3,k=Math.min(1,dt*1.7*slow);h.vx+=(dx/d*speed-h.vx)*k;h.vy+=(dy/d*speed-h.vy)*k}else if(h.lock===0){h.vy+=(180-h.vy)*Math.min(1,dt*1.8*slow)}}h.x+=h.vx*dt*slow;h.y+=h.vy*dt*slow;if(h.x<h.r||h.x>s.width-h.r){h.x=clamp(h.x,h.r,s.width-h.r);h.vx=-h.vx}}
  // Resolve pickups before collisions so a shield or pulse saves the player on the same frame.
  for(const i of s.items){
   i.y+=(c?i.upgrade||i.echo||i.power?112:145+Math.min(80,s.level*.75):145+levelSpeed(s.level,s.time)*.72)*dt*slow
   if(!i.power&&!i.upgrade&&!i.echo&&s.bonus.magnet>0){const d=Math.hypot(p.x-i.x,p.y-i.y);if(d<170&&d>1){const k=Math.min(1,dt*360/d);i.x+=(p.x-i.x)*k;i.y+=(p.y-i.y)*k}}
   if(!i.taken&&near(p,i,i.power||i.upgrade||i.echo?34:28)){i.taken=true;if(i.echo){const o=s.orbitCombat!;o.echo=10;o.echoSide=p.x<s.width/2?1:-1;s.bonusNotice='G · Призрачный напарник 10 с';s.noticeTime=3;s.events.push('phase')}else if(i.upgrade){const u=s.orbitCombat!.upgrades;if(!u.includes(i.upgrade)){u.push(i.upgrade);s.score+=50;s.events.push('collect');s.bonusNotice=i.upgrade+' · '+UPGRADES[i.upgrade];s.noticeTime=2.5}}else if(i.power)applyPower(s,i.power);else collect(s,i)}
  }
  stepOrbitCombat(s,dt)
  for(const h of s.hazards){if(near(p,h,h.r+17)){if(s.bonus.shield>0){s.events.push('shield');burst(s,h.x,h.y,'#69dfff');s.score+=20}else hit(s);h.y=s.height+100}else if(!h.passed&&Math.abs(h.y-p.y)<17&&Math.abs(h.x-p.x)<h.r+50){h.passed=true;s.nearMisses++;s.score+=30;if(s.endless)s.tactical=Math.min(100,s.tactical+6);s.events.push('near');s.bonusNotice='Опасное сближение +30';s.noticeTime=1.2}}
  s.hazards=s.hazards.filter(h=>h.y<s.height+60);s.items=s.items.filter(i=>!i.taken&&i.y<s.height+30)
  if(!s.endless&&s.orbitCombat?.bossSpawned&&s.orbitCombat.bossHp===0&&s.collected>=s.total)complete(s);
  if(!s.endless&&s.time>=s.limit){const boss=s.orbitCombat!;if(s.collected>=s.total&&boss.bossHp===0)complete(s);else if(s.time>=s.limit+(s.level%4===0?24:8)){s.message=boss.bossHp?'Флагман ещё не отключён':'Не хватило кристаллов';s.lost=true}}
 }else if(s.game==='repair'){
  if(s.factory)stepFactory(s,dt,input)
 }else{
  if(s.endless)for(const b of s.bricks)if(b.originX!==undefined)b.x=b.originX+Math.sin(s.time*(.8+Math.min(s.level,20)*.03)+(b.motion||0))*9
  if(s.endless&&input.special&&s.tactical>=55&&s.launched&&!s.catchArmed){s.tactical-=55;s.catchArmed=5;s.bonusNotice='Захват: отрази следующий шар';s.noticeTime=2;s.events.push('phase')}
  if(s.aiming){if(input.target)s.aimAngle=clamp((input.target.x-p.x)/145,-1,1);else s.aimAngle=clamp(s.aimAngle+input.x*dt*1.6,-1,1)}else if(input.target){const target=clamp(input.target.x,s.paddle/2,s.width-s.paddle/2);p.x=s.endless?p.x+clamp(target-p.x,-850*dt,850*dt):target}else p.x=clamp(p.x+input.x*360*dt,s.paddle/2,s.width-s.paddle/2)
  for(const a of s.bumpers)a.x=a.base+Math.sin(s.time*.95+a.phase)*54
  for(const i of s.items){if(i.taken||!i.power)continue;i.y+=100*dt;if(i.y>=pyFor(s)-9&&i.y<=pyFor(s)+12&&Math.abs(i.x-p.x)<s.paddle/2+12){i.taken=true;breakoutPower(s,i.power)}}s.items=s.items.filter(i=>!i.taken&&i.y<s.height+30)
  if(s.bonus.laser>0){s.laserNext-=dt;if(s.laserNext<=0){s.laserNext=.6;s.beams=.12;s.events.push('laser');for(const x of [p.x-s.paddle*.35,p.x+s.paddle*.35]){const b=s.bricks.filter(b=>b.hp>0&&x>=b.x&&x<=b.x+b.w).sort((a,b)=>b.y-a.y)[0];if(b)damageBrick(s,b,rng)}}}
  if(s.wide>0){s.wide-=dt;if(s.wide<=0)s.paddle=112}
  const b=s.ball,v=s.ballV,r=s.bonus.big>0?15:8,py=s.height-55
  if(!s.launched){b.x=p.x;b.y=s.height-80;if(input.action){s.launched=true;s.events.push('launch');if(s.aiming){const speed=350+Math.min(15,s.level)*12;v.x=Math.sin(s.aimAngle*1.02)*speed;v.y=-Math.cos(s.aimAngle*1.02)*speed;s.aiming=false}else{v.x=105*(rng()<.5?-1:1);v.y=-315-Math.min(15,s.level)*18}}}
  else{
   const oldX=b.x,oldY=b.y;b.x+=v.x*dt;b.y+=v.y*dt
   if(b.x<r){b.x=r;v.x=Math.abs(v.x)}if(b.x>s.width-r){b.x=s.width-r;v.x=-Math.abs(v.x)}if(b.y<r){b.y=r;v.y=Math.abs(v.y)}
   if(v.y>0&&oldY+r<=py&&b.y+r>=py&&Math.abs(b.x-p.x)<s.paddle/2+r){s.events.push('paddle');b.y=py-r;if(s.catchArmed>0){s.catchArmed=0;s.aiming=true;s.aimAngle=0;s.launched=false;s.ballV={x:0,y:0};s.bonusNotice='Прицел: веди палец, отпусти для запуска';s.noticeTime=4;return}const offset=clamp((b.x-p.x)/(s.paddle/2),-1,1),speed=Math.min(s.bonus.slow>0?300:s.endless?Math.min(760,520+s.level*10):520,Math.hypot(v.x,v.y)+7);v.x=speed*Math.sin(offset*1.05);v.y=-speed*Math.cos(offset*1.05)}
   for(const a of s.bumpers){const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),rad=a.r+r;if(d<rad&&d>.01){const nx=dx/d,ny=dy/d,dot=v.x*nx+v.y*ny;b.x=a.x+nx*(rad+.5);b.y=a.y+ny*(rad+.5);if(dot<0){v.x-=2*dot*nx;v.y-=2*dot*ny;s.events.push('bounce')}}}
   for(const brick of s.bricks){if(brick.hp>0&&intersects(b,r,brick)){damageBrick(s,brick,rng,s.bonus.big>0?2:1);if(oldY+r<=brick.y||oldY-r>=brick.y+brick.h){v.y=-v.y;b.y=oldY}else{v.x=-v.x;b.x=oldX}break}}
   if(b.y>s.height+r){if(s.bonus.shield>0){s.bonus.shield=0;s.events.push('shield');b.y=s.height-10;v.y=-Math.max(220,Math.abs(v.y));s.bonusNotice='Сетка спасла шар';s.noticeTime=2}else{hit(s);s.launched=false;s.ballV={x:0,y:0};s.invuln=0}}
   }
  if(s.bricks.every(b=>b.hp===0))complete(s)
 }
 if(!s.endless&&s.limit>0&&s.game!=='orbit'&&s.time>=s.limit&&!s.stageDone){s.message='Время закончилось';s.lost=true}
}
const pyFor=(s:State)=>s.height-55
const levelSpeed=(level:number,time:number)=>Math.min(18,level)*11+Math.min(100,time*1.4)

export function cameraX(s:State){return s.game==='repair'?clamp(s.player.x-W*.36,0,Math.max(0,s.worldWidth-W)):0}

export function applyPower(s:State,power:Power){
 const p=POWERS[power];s.events.push(power);s.bonusNotice=p.label+'!';s.noticeTime=2.6;s.score+=35;burst(s,s.player.x,s.player.y,p.color)
 if(power==='pulse'&&s.factory){s.factory.shots=s.factory.shots.filter(q=>!q.enemy);for(const e of s.factory.enemies)if(!e.dead&&e.kind!=='boss'&&near(e,s.player,240))damageFactory(s,e);s.pulseWave=.65}
 else if(power==='pulse'){for(const h of s.hazards)burst(s,h.x,h.y,'#ffc46c');s.score+=s.hazards.length*25;s.hazards=[];if(s.orbitCombat){s.orbitCombat.shots=s.orbitCombat.shots.filter(q=>!q.enemy);for(const e of s.orbitCombat.ships)if(!e.dead){if(s.endless){if(orbitDamage(s,e,e.kind==='boss'?3:4)){if(s.orbitCombat.campaign)orbitDefeat(s,e);else{e.dead=true;s.orbitCombat.destroyed++;s.score+=15;if(e.kind==='boss'){s.orbitCombat.bossSpawned=false;s.orbitCombat.nextBoss=s.time+60}}}}else if(e.kind!=='boss'){e.dead=true;s.orbitCombat.destroyed++;s.score+=15}}}s.pulseWave=.65}
 else if(power==='heart'){s.lives++}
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
 else if(k==='heart')s.lives++
 else if(k==='slow'){s.bonus.slow=8;const speed=Math.hypot(s.ballV.x,s.ballV.y);if(speed>270){s.ballV.x*=270/speed;s.ballV.y*=270/speed}}
 else if(k==='shield')s.bonus.shield=12
 else if(k==='big'||k==='laser')s.bonus[k]=POWERS[k].duration
 s.score+=35
}
export function damageBrick(s:State,b:Brick,rng=Math.random,damage=1){
 if(b.hp<=0)return;b.hp=Math.max(0,b.hp-damage);if(s.endless)s.tactical=Math.min(100,s.tactical+3);s.events.push('brick');s.combo++;s.comboTime=4;s.score+=50;burst(s,b.x+b.w/2,b.y+b.h/2,'#ffcf70')
 if(s.combo%5===0){s.score+=s.combo*10;s.events.push('combo');s.bonusNotice='Серия ×'+s.combo;s.noticeTime=1.5}
 if(b.hp===0){s.collected++;if(b.core){s.bonusNotice='Ядро разрушено!';s.noticeTime=2;s.items.push({x:b.x+b.w/2,y:b.y+b.h,taken:false,power:'laser'})}else if(s.collected%3===0){const bag:Power[]=['wide','big','laser','slow','shield','heart','bomb'];const power=s.dropCount<3?bag[s.dropCount]:bag[Math.floor(rng()*bag.length)];s.dropCount++;s.items.push({x:b.x+b.w/2,y:b.y+b.h,taken:false,power})}}
}
