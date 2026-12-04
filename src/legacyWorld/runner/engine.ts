import type {Power} from './actionPower'
import type {Sound} from './arcadeSound'
export const WIDTH=640,HEIGHT=360,GROUND=292,PLAYER_X=110,PLAYER_W=46,PLAYER_H=72,SECTOR_SECONDS=20,SECTORS=10,DURATION=SECTOR_SECONDS*SECTORS;
export type Obstacle={x:number;w:number;h:number;kind:number;hit:boolean;bottom?:number};
export type Platform={x:number;w:number;h:number};
export type Coin={x:number;y:number;taken:boolean;power?:Power;route?:boolean};
export type Run={time:number;distance:number;speed:number;baseSpeed:number;y:number;vy:number;grounded:boolean;airJump:boolean;hearts:number;shield:number;magnet:number;slow:number;pulse:number;extra:number;events:Sound[];notice:string;noticeTime:number;coins:number;score:number;boost:number;invulnerable:number;obstacles:Obstacle[];platforms:Platform[];tokens:Coin[];nextX:number;segment:number;done:boolean;won:boolean;endless:boolean;chain:number;chainTime:number;charge:number;hold:boolean;glideFuel:number};
export const jumpPower=(coins:number)=>610+Math.min(190,coins*5);
export const jumpBonus=(coins:number)=>Math.round((jumpPower(coins)**2/610**2-1)*100);
export function newRun(endless=false):Run{return {time:0,distance:0,speed:210,baseSpeed:210,y:0,vy:0,grounded:true,airJump:false,hearts:3,shield:0,magnet:0,slow:0,pulse:0,extra:0,events:[],notice:'',noticeTime:0,coins:0,score:0,boost:0,invulnerable:0,obstacles:[],platforms:[],tokens:[{x:230,y:GROUND-35,taken:false},{x:280,y:GROUND-60,taken:false},{x:330,y:GROUND-95,taken:false}],nextX:510,segment:0,done:false,won:false,endless,chain:0,chainTime:0,charge:0,hold:false,glideFuel:1.15}}
export function jump(s:Run,allowAir=false){if(!s.done&&s.grounded){s.vy=jumpPower(s.coins);s.grounded=false;s.airJump=false;s.events.push('jump');return true}if(!s.done&&allowAir&&!s.airJump&&s.y>15){s.airJump=true;s.vy=jumpPower(s.coins)*.68;s.events.push('double');return true}return false}
export function fastFall(s:Run){if(!s.done&&!s.grounded){s.vy=-Math.max(700,Math.abs(s.vy));s.events.push('fall');return true}return false}
export function runnerVault(s:Run){if(!s.endless||s.done||s.charge<50)return false;s.charge-=50;s.invulnerable=Math.max(s.invulnerable,.65);s.vy=Math.max(s.vy,340);s.grounded=false;s.events.push('phase');s.notice='Рывок!';s.noticeTime=1.2;return true}
function spawn(s:Run,rng:()=>number){
 const x=s.nextX,sector=Math.min(s.endless?24:SECTORS,1+Math.floor(s.time/SECTOR_SECONDS)),platform=sector===1?s.segment%4===3:s.segment%3===2,h=platform?55+Math.min(74,s.time*.65):30+Math.min(6,sector)*6+Math.floor(rng()*24),w=platform?Math.max(160,s.baseSpeed*.72):32+Math.floor(rng()*23);
 if(platform){s.platforms.push({x,w,h});if(s.endless&&s.segment%2===0){for(let i=0;i<2;i++)s.tokens.push({x:x+w*(.34+i*.29),y:GROUND-h-34,taken:false,route:true})}if(sector>1&&s.segment%2===0)s.platforms.push({x:x+w+Math.max(32,s.baseSpeed*.13),w:Math.max(110,s.baseSpeed*.30),h:Math.min(155,h+32)})}
 else {
  const overhead=sector>=4&&s.segment%5===1
  if(overhead)s.obstacles.push({x,w:Math.max(w,62),h:35,kind:3,bottom:112,hit:false})
  else s.obstacles.push({x,w,h,kind:Math.floor(rng()*3),hit:false})
  if(!overhead&&sector>=6&&s.segment%(sector>=12?4:6)===0){s.obstacles.push({x:x+w+48,w:32,h:Math.max(32,h-18),kind:2,hit:false})}
 }
 // Coins occupy a separate clear lane between structures; never directly over a barrier or platform.
 const end=platform&&sector>1&&s.segment%2===0?x+w+Math.max(32,s.baseSpeed*.13)+Math.max(110,s.baseSpeed*.30):Math.max(x+w,...s.obstacles.filter(o=>o.x>=x).map(o=>o.x+o.w)),start=end+72,spacing=Math.max(42,s.baseSpeed*.16);
 const peak=jumpPower(s.coins)**2/3100,high=Math.min(214,55+peak*.68+s.time*.33);
 const patterns=[[34,60,95],[60,high*.72,high],[high,high*.72,42],[40,high,45],[high*.8,high,high*.8]];
 const heights=patterns[s.segment%patterns.length];
 for(let i=0;i<3;i++)s.tokens.push({x:start+i*spacing,y:GROUND-Math.round(heights[i]),taken:false});
 if(s.segment%2===0){const power=(['shield','magnet','pulse','slow','heart'] as Power[])[Math.floor(s.segment/2)%5];s.tokens.push({x:start+spacing*2+55,y:GROUND-(power==='heart'?95:45+Math.floor(rng()*65)),taken:false,power})}
 s.nextX=Math.max(start+spacing*2+Math.max(145,s.baseSpeed*.55),x+s.baseSpeed*(2.22-Math.min(6,sector)*.085));s.segment++;
}
export function step(s:Run,dt:number,rng=Math.random){
 if(s.done)return;
 dt=Math.min(.05,Math.max(0,dt));if(s.events.length>64)s.events.splice(0,s.events.length-64);const previous=s.time;s.time+=dt;if(s.endless){s.chainTime=Math.max(0,s.chainTime-dt);if(s.chainTime===0)s.chain=0;if(s.grounded)s.glideFuel=1.15;}s.shield=Math.max(0,s.shield-dt);s.magnet=Math.max(0,s.magnet-dt);s.slow=Math.max(0,s.slow-dt);s.pulse=Math.max(0,s.pulse-dt);s.noticeTime=Math.max(0,s.noticeTime-dt);if(!s.endless&&Math.floor(previous/SECTOR_SECONDS)<Math.floor(s.time/SECTOR_SECONDS)&&s.time<DURATION){s.events.push('sector');s.notice='Новый сектор';s.noticeTime=2.5;}s.baseSpeed=210+Math.min(s.endless?410:290,s.time*1.65);s.speed=s.baseSpeed*(s.slow>0?.60:1);const dx=s.speed*dt;s.distance+=dx;s.invulnerable=Math.max(0,s.invulnerable-dt);
 s.nextX-=dx;for(const o of s.obstacles)o.x-=dx;for(const p of s.platforms)p.x-=dx;for(const c of s.tokens)c.x-=dx;
 while(s.nextX<WIDTH+100)spawn(s,rng);
 const old=s.y;const platforms=s.platforms.filter(p=>p.x<PLAYER_X+PLAYER_W*.30&&p.x+p.w>PLAYER_X-PLAYER_W*.30);
 if(s.grounded&&s.y>0&&!platforms.some(p=>Math.abs(p.h-s.y)<.1)){s.grounded=false;s.vy=0}
 if(!s.grounded){if(s.endless&&s.hold&&s.vy<0&&s.glideFuel>0){s.glideFuel=Math.max(0,s.glideFuel-dt);s.vy=Math.max(-155,s.vy-460*dt);s.y+=s.vy*dt}else{s.y+=s.vy*dt;s.vy-=1550*dt;}
 if(s.y>215){s.y=215;s.vy=Math.min(0,s.vy)}
 if(s.vy<=0){const landing=platforms.filter(p=>old>=p.h&&s.y<=p.h).sort((a,b)=>b.h-a.h)[0];if(landing){s.y=landing.h;s.vy=0;s.grounded=true;s.airJump=false;s.events.push('land')}else if(s.y<=0){s.y=0;s.vy=0;s.grounded=true;s.airJump=false;s.events.push('land')}}}
 for(const o of s.obstacles){if(!o.hit&&o.x<PLAYER_X+PLAYER_W/2-5&&o.x+o.w>PLAYER_X-PLAYER_W/2+5&&(o.bottom===undefined?s.y<o.h-4:s.y+PLAYER_H>o.bottom+5&&s.y<o.bottom+o.h-4)){o.hit=true;if(s.shield>0){s.shield=0;s.events.push('shield');s.notice='Щит спас белочку';s.noticeTime=1.7}else if(s.invulnerable===0){s.hearts--;s.invulnerable=1.15;s.chain=0;s.chainTime=0;s.events.push('hit')}}}
 for(const c of s.tokens){if(!c.taken&&!c.power&&s.magnet>0){const dx=PLAYER_X-c.x,dy=GROUND-s.y-PLAYER_H*.5-c.y,d=Math.hypot(dx,dy);if(d<115&&d>1&&!s.obstacles.some(o=>o.x<Math.max(c.x,PLAYER_X)+20&&o.x+o.w>Math.min(c.x,PLAYER_X)-20)&&!s.platforms.some(o=>o.x<Math.max(c.x,PLAYER_X)+20&&o.x+o.w>Math.min(c.x,PLAYER_X)-20)){const k=Math.min(1,dt*230/d);c.x+=dx*k;c.y+=dy*k}}if(!c.taken&&Math.abs(c.x-PLAYER_X)<PLAYER_W/2+9&&c.y>GROUND-s.y-PLAYER_H-10&&c.y<GROUND-s.y+8){c.taken=true;if(c.power){const k=c.power;if(k==='shield')s.shield=8;if(k==='magnet')s.magnet=10;if(k==='slow')s.slow=7;if(k==='heart')s.hearts++;if(k==='pulse'){s.extra+=s.obstacles.filter(o=>!o.hit&&o.x>=PLAYER_X-30&&o.x<WIDTH).length*100;s.obstacles=s.obstacles.filter(o=>o.x<PLAYER_X-30||o.x>=WIDTH);s.pulse=.65}s.events.push(k==='bomb'?'bomb':k);s.notice=({shield:'Щит · 8 с',magnet:'Магнит · 10 с',slow:'Замедление · 7 с',pulse:'Импульс!',heart:'Ремонт +1 жизнь',wide:'',big:'',laser:'',bomb:''})[k];s.noticeTime=2.5;continue}s.coins++;s.events.push('coin');s.boost=jumpBonus(s.coins);if(s.endless){s.chain=Math.min(8,s.chain+1);s.chainTime=2.7;s.charge=Math.min(100,s.charge+(c.route?12:6));s.extra+=Math.min(10,(s.chain-1)*2)+(c.route?6:0);if(s.chain===8){s.notice='Серия ×8 · рывок заряжен';s.noticeTime=1.2;}}}}

 s.obstacles=s.obstacles.filter(o=>o.x+o.w>-40);s.platforms=s.platforms.filter(p=>p.x+p.w>-40);s.tokens=s.tokens.filter(c=>c.x>-20&&!c.taken);s.score=Math.floor(s.distance/18)+s.coins*(s.endless?18:25)+s.extra;
 if(s.hearts<=0||(!s.endless&&s.time>=DURATION)){s.done=true;s.won=s.hearts>0;s.events.push(s.won?'win':'lose');if(!s.endless)s.time=Math.min(s.time,DURATION)}
}
