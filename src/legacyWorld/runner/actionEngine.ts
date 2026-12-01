export type Game='maze'|'orbit'|'repair'|'memory'
export const W=720,H=440,MAX_STAGE=3
export const dimensions=(game:Game)=>game==='maze'?{w:440,h:560}:game==='repair'?{w:W,h:H}:{w:480,h:620}
export type Point={x:number;y:number}
type Rect=Point&{w:number;h:number}
type Hazard=Point&{vx:number;vy:number;r:number;phase:number;homeX:number;homeY:number}
type Item=Point&{taken:boolean}
type Brick=Rect&{hp:number;max:number}
export type Input={x:number;y:number;jump:boolean;action:boolean;target:Point|null}
export const emptyInput=():Input=>({x:0,y:0,jump:false,action:false,target:null})
export type State={game:Game;level:number;lives:number;score:number;time:number;limit:number;stageDone:boolean;lost:boolean;player:Point;checkpoint:Point;worldWidth:number;width:number;height:number;vx:number;vy:number;grounded:boolean;invuln:number;walls:Rect[];items:Item[];hazards:Hazard[];gate:Rect;next:number;total:number;collected:number;ball:Point;ballV:Point;launched:boolean;bricks:Brick[];paddle:number;wide:number;flash:number;message:string;particles:(Point&{vx:number;vy:number;t:number;color:string})[]}
export const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v))
const near=(a:Point,b:Point,r:number)=>Math.hypot(a.x-b.x,a.y-b.y)<r
const intersects=(p:Point,r:number,b:Rect)=>p.x+r>b.x&&p.x-r<b.x+b.w&&p.y+r>b.y&&p.y-r<b.y+b.h
const hazard=(x:number,y:number,vx=0,vy=0,r=17,phase=0):Hazard=>({x,y,vx,vy,r,phase,homeX:x,homeY:y})
function burst(s:State,x:number,y:number,color:string){for(let i=0;i<12;i++){const a=i*Math.PI/6;s.particles.push({x,y,vx:Math.cos(a)*90,vy:Math.sin(a)*90,t:.45,color})}}
function collect(s:State,p:Point){s.collected++;s.score+=100;burst(s,p.x,p.y,'#ffe17b');s.flash=.25}
function hit(s:State){if(s.invuln>0||s.stageDone||s.lost)return;s.lives--;s.invuln=1.6;s.flash=.3;burst(s,s.player.x,s.player.y,'#ff836d');if(!s.lives)s.lost=true}
function complete(s:State){if(!s.stageDone&&!s.lost){s.score+=250+s.lives*100;s.stageDone=true;burst(s,s.player.x,s.player.y,'#7effc6')}}
export function createStage(game:Game,level=1,lives=3,score=0,rng=Math.random):State{
 const d=dimensions(game);const s:State={game,level,lives,score,time:0,limit:game==='orbit'?25:game==='memory'?0:100,stageDone:false,lost:false,player:{x:50,y:50},checkpoint:{x:50,y:50},worldWidth:d.w,width:d.w,height:d.h,vx:0,vy:0,grounded:false,invuln:0,walls:[],items:[],hazards:[],gate:{x:0,y:0,w:0,h:0},next:.6,total:0,collected:0,ball:{x:360,y:356},ballV:{x:0,y:0},launched:false,bricks:[],paddle:112,wide:0,flash:0,message:'',particles:[]}
 if(game==='maze'){
  const cols=7,rows=9,cw=60,ch=60,ox=10,oy=10,cells=Array(cols*rows).fill(1),stack=[0];cells[0]=0
  while(stack.length){const a=stack[stack.length-1],x=a%cols,y=Math.floor(a/cols),ns=[[2,0],[-2,0],[0,2],[0,-2]].filter(([dx,dy])=>x+dx>=0&&x+dx<cols&&y+dy>=0&&y+dy<rows&&cells[a+dx+dy*cols]);if(!ns.length){stack.pop();continue}const [dx,dy]=ns[Math.floor(rng()*ns.length)],b=a+dx+dy*cols;cells[a+(dx+dy*cols)/2]=0;cells[b]=0;stack.push(b)}
  for(let i=0;i<cells.length;i++)if(cells[i]&&rng()<.13)cells[i]=0
  const p=(i:number)=>({x:ox+(i%cols+.5)*cw,y:oy+(Math.floor(i/cols)+.5)*ch})
  const open=cells.map((v,i)=>!v&&i>0&&i!==cells.length-1?i:-1).filter(i=>i>=0)
  for(let i=0;i<cells.length;i++)if(cells[i])s.walls.push({x:ox+i%cols*cw,y:oy+Math.floor(i/cols)*ch,w:cw,h:ch})
  s.player=p(0);const exit=p(cells.length-1);s.gate={x:exit.x-22,y:exit.y-22,w:44,h:44};s.total=level+2
  for(let i=0;i<s.total;i++){const k=Math.floor(rng()*open.length);s.items.push({...p(open.splice(k,1)[0]),taken:false})}
  const candidates=open.filter(i=>i>cols*2&&i<cols*(rows-1))
  for(let i=0;i<level;i++){const k=candidates.splice(Math.floor(rng()*candidates.length),1)[0];if(k===undefined)break;const a=p(k),horizontal=k%cols+1<cols&&!cells[k+1];const vertical=k+cols<cells.length&&!cells[k+cols];s.hazards.push(hazard(a.x,a.y,horizontal?46:0,!horizontal&&vertical?46:0,15,i*1.7))}
 }else if(game==='orbit'){s.player={x:d.w/2,y:d.h-100};s.total=5+level*3}
 else if(game==='repair'){
  s.player={x:55,y:400};s.checkpoint={...s.player};s.grounded=true;s.limit=100
  const heights=[[335,260,185,120,190,265,330,260,185,110,180,255],[340,260,180,100,175,250,325,255,175,95,170,250,175],[340,265,185,105,185,260,335,255,175,100,180,255,180,105]][level-1]
  const platforms:Rect[]=[];let x=105
  for(let i=0;i<heights.length;i++){const w=120+((i*37+level*21)%58);platforms.push({x,y:heights[i],w,h:14});x+=w+42+((i*17+level*12)%28)}
  s.worldWidth=x+90;s.walls=[{x:0,y:420,w:s.worldWidth,h:20},...platforms]
  s.items=platforms.filter((_,i)=>i%2===0&&i!==platforms.length-1).map(p=>({x:p.x+p.w/2,y:p.y-36,taken:false}));s.total=s.items.length
  const p=platforms[platforms.length-1];s.gate={x:p.x+p.w/2-22,y:p.y-60,w:44,h:60}
  for(let i=0;i<platforms.length-1;i+=2){const a=platforms[i];s.hazards.push(hazard(a.x+a.w/2,397,45+level*15,0,15,i*.8))}
  for(let i=3;i<platforms.length-1;i+=4){const a=platforms[i];s.hazards.push(hazard(a.x+a.w/2,a.y-18,Math.min(32,a.w/4),0,13,i*.8))}

 }else{
  s.player={x:d.w/2,y:d.h-42};s.ball={x:d.w/2,y:d.h-80};s.total=0;s.limit=0
  for(let row=0;row<3+level;row++)for(let col=0;col<7;col++){if(level===2&&(row+col)%5===0)continue;const hp=level>1&&(row+col)%4===0?2:1;s.bricks.push({x:15+col*65,y:34+row*35,w:59,h:27,hp,max:hp})}
  s.total=s.bricks.length
 }
 return s
}
function slide(s:State,dx:number,dy:number){const p=s.player,rad=15;const x=clamp(p.x+dx,25,s.width-25),y=clamp(p.y+dy,25,s.height-25);if(!s.walls.some(b=>intersects({x,y:p.y},rad,b)))p.x=x;if(!s.walls.some(b=>intersects({x:p.x,y},rad,b)))p.y=y}
export function tick(s:State,dt:number,input:Input,rng=Math.random){
 if(s.stageDone||s.lost)return;dt=clamp(dt,0,.033);s.time+=dt;s.invuln=Math.max(0,s.invuln-dt);s.flash=Math.max(0,s.flash-dt)
 for(const p of s.particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.t-=dt}s.particles=s.particles.filter(p=>p.t>0)
 const p=s.player,mag=Math.max(1,Math.hypot(input.x,input.y))
 if(s.game==='maze'){
  let dx=input.x/mag,dy=input.y/mag
  if(input.target){const a=input.target.x-p.x,b=input.target.y-p.y,m=Math.hypot(a,b);if(m>5){dx=a/m;dy=b/m}else{dx=dy=0}}
  slide(s,dx*175*dt,dy*175*dt)
  for(const h of s.hazards){const k=(Math.sin(s.time*1.8+h.phase)+1)/2;h.x=h.homeX+k*h.vx;h.y=h.homeY+k*h.vy;if(near(p,h,30))hit(s)}
  for(const i of s.items)if(!i.taken&&near(p,i,27)){i.taken=true;collect(s,i)}
  if(s.collected===s.total&&intersects(p,16,s.gate))complete(s)
 }else if(s.game==='orbit'){
  const target=input.target
  if(target){const d=Math.hypot(target.x-p.x,target.y-p.y),k=Math.min(1,290*dt/Math.max(1,d));p.x+= (target.x-p.x)*k;p.y+=(target.y-p.y)*k}else{p.x+=input.x/mag*260*dt;p.y+=input.y/mag*260*dt}
  p.x=clamp(p.x,24,s.width-24);p.y=clamp(p.y,35,s.height-35)
  s.next-=dt;if(s.next<=0){const x=35+rng()*(s.width-70),v=155+levelSpeed(s.level,s.time);s.hazards.push(hazard(x,-35,(rng()-.5)*95,v,16+rng()*12));s.items.push({x:clamp(x+(x<s.width/2?125:-125),30,s.width-30),y:-35,taken:false});s.next=Math.max(.44,1.05-s.level*.12-s.time*.009)}
  for(const h of s.hazards){h.x+=h.vx*dt;h.y+=h.vy*dt;if(near(p,h,h.r+17)){hit(s);h.y=s.height+100}}
  for(const i of s.items){i.y+=(145+levelSpeed(s.level,s.time)*.72)*dt;if(!i.taken&&near(p,i,28)){i.taken=true;collect(s,i)}}
  s.hazards=s.hazards.filter(h=>h.y<s.height+60);s.items=s.items.filter(i=>!i.taken&&i.y<s.height+30)
  if(s.time>=s.limit){if(s.collected>=s.total)complete(s);else{s.message='Не хватило кристаллов';s.lost=true}}
 }else if(s.game==='repair'){
  const old=p.y;let dir=input.x;if(input.target)dir=clamp((input.target.x-p.x)/25,-1,1);p.x=clamp(p.x+dir*235*dt,18,s.worldWidth-18)
  if(input.jump&&s.grounded){s.vy=-490;s.grounded=false}
  if(s.grounded&&!s.walls.some(b=>Math.abs(p.y+20-b.y)<2&&p.x+12>b.x&&p.x-12<b.x+b.w))s.grounded=false
  if(!s.grounded){s.vy+=960*dt;p.y+=s.vy*dt;if(s.vy>=0){const b=s.walls.filter(b=>old+20<=b.y+2&&p.y+20>=b.y&&p.x+12>b.x&&p.x-12<b.x+b.w).sort((a,b)=>a.y-b.y)[0];if(b){p.y=b.y-20;s.vy=0;s.grounded=true}}}
  for(const h of s.hazards){h.x=h.homeX+Math.sin(s.time*(1.2+s.level*.2)+h.phase)*h.vx;if(near(p,h,29)){hit(s);if(s.invuln>1.5){p.x=s.checkpoint.x;p.y=s.checkpoint.y;s.vy=0;s.grounded=true}}}
  for(const i of s.items)if(!i.taken&&near(p,i,31)){i.taken=true;collect(s,i);const support=s.walls.find(b=>i.x>b.x&&i.x<b.x+b.w&&Math.abs(i.y+36-b.y)<2);if(support)s.checkpoint={x:i.x,y:support.y-20}}
  if(s.collected===s.total&&intersects(p,14,s.gate))complete(s)
 }else{
  if(input.target)p.x=clamp(input.target.x,s.paddle/2,s.width-s.paddle/2);else p.x=clamp(p.x+input.x*360*dt,s.paddle/2,s.width-s.paddle/2)
  if(s.wide>0){s.wide-=dt;if(s.wide<=0)s.paddle=112}
  const b=s.ball,v=s.ballV,r=8,py=s.height-55
  if(!s.launched){b.x=p.x;b.y=s.height-80;if(input.action){s.launched=true;v.x=105*(rng()<.5?-1:1);v.y=-315-s.level*20}}
  else{
   const oldX=b.x,oldY=b.y;b.x+=v.x*dt;b.y+=v.y*dt
   if(b.x<r){b.x=r;v.x=Math.abs(v.x)}if(b.x>s.width-r){b.x=s.width-r;v.x=-Math.abs(v.x)}if(b.y<r){b.y=r;v.y=Math.abs(v.y)}
   if(v.y>0&&oldY+r<=py&&b.y+r>=py&&Math.abs(b.x-p.x)<s.paddle/2+r){b.y=py-r;const offset=clamp((b.x-p.x)/(s.paddle/2),-1,1),speed=Math.min(520,Math.hypot(v.x,v.y)+7);v.x=speed*Math.sin(offset*1.05);v.y=-speed*Math.cos(offset*1.05)}
   for(const brick of s.bricks){if(brick.hp>0&&intersects(b,r,brick)){brick.hp--;if(oldY+r<=brick.y||oldY-r>=brick.y+brick.h){v.y=-v.y;b.y=oldY}else{v.x=-v.x;b.x=oldX}burst(s,b.x,b.y,'#ffcf70');s.score+=50;if(brick.hp===0){s.collected++;if(s.collected%8===0){s.wide=10;s.paddle=164}}break}}
   if(b.y>s.height+r){hit(s);s.launched=false;s.ballV={x:0,y:0};s.invuln=0}
   if(s.bricks.every(b=>b.hp===0))complete(s)
  }
 }
 if(s.limit>0&&s.game!=='orbit'&&s.time>=s.limit&&!s.stageDone){s.message='Время закончилось';s.lost=true}
}
const levelSpeed=(level:number,time:number)=>level*25+time*3

export function cameraX(s:State){return s.game==='repair'?clamp(s.player.x-W*.36,0,Math.max(0,s.worldWidth-W)):0}
