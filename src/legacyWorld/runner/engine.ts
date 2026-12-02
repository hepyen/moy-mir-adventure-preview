import type {Sound} from './arcadeSound'
export const WIDTH=640,HEIGHT=360,GROUND=292,PLAYER_X=110,PLAYER_W=46,PLAYER_H=72,DURATION=150;
export type Obstacle={x:number;w:number;h:number;kind:number;hit:boolean};
export type Platform={x:number;w:number;h:number};
export type Coin={x:number;y:number;taken:boolean};
export type Run={time:number;distance:number;speed:number;y:number;vy:number;grounded:boolean;airJump:boolean;hearts:number;shield:number;magnet:number;events:Sound[];notice:string;noticeTime:number;coins:number;score:number;boost:number;invulnerable:number;obstacles:Obstacle[];platforms:Platform[];tokens:Coin[];nextX:number;segment:number;done:boolean;won:boolean};
export const jumpPower=(coins:number)=>610+Math.min(190,coins*5);
export const jumpBonus=(coins:number)=>Math.round((jumpPower(coins)**2/610**2-1)*100);
export function newRun():Run{return {time:0,distance:0,speed:210,y:0,vy:0,grounded:true,airJump:false,hearts:3,shield:0,magnet:0,events:[],notice:'',noticeTime:0,coins:0,score:0,boost:0,invulnerable:0,obstacles:[],platforms:[],tokens:[{x:230,y:GROUND-35,taken:false},{x:280,y:GROUND-60,taken:false},{x:330,y:GROUND-95,taken:false}],nextX:510,segment:0,done:false,won:false}}
export function jump(s:Run,allowAir=false){if(!s.done&&s.grounded){s.vy=jumpPower(s.coins);s.grounded=false;s.airJump=false;s.events.push('jump');return true}if(!s.done&&allowAir&&!s.airJump&&s.y>15){s.airJump=true;s.vy=jumpPower(s.coins)*.68;s.events.push('double');return true}return false}
export function fastFall(s:Run){if(!s.done&&!s.grounded){s.vy=-Math.max(700,Math.abs(s.vy));s.events.push('fall');return true}return false}
function spawn(s:Run,rng:()=>number){
 const x=s.nextX,sector=Math.min(5,1+Math.floor(s.time/30)),platform=sector===1?s.segment%4===3:s.segment%3===2,h=platform?55+Math.min(64,s.time*.75):30+sector*6+Math.floor(rng()*24),w=platform?Math.max(160,s.speed*.72):32+Math.floor(rng()*23);
 if(platform){s.platforms.push({x,w,h});if(sector>1&&s.segment%2===0)s.platforms.push({x:x+w+Math.max(32,s.speed*.13),w:Math.max(110,s.speed*.30),h:Math.min(155,h+32)})}
 else s.obstacles.push({x,w,h,kind:Math.floor(rng()*3),hit:false});
 // Coins occupy a separate clear lane between structures; never directly over a barrier or platform.
 const end=platform&&sector>1&&s.segment%2===0?x+w+Math.max(32,s.speed*.13)+Math.max(110,s.speed*.30):x+w,start=end+72,spacing=Math.max(42,s.speed*.16);
 const peak=jumpPower(s.coins)**2/3100,high=Math.min(214,55+peak*.68+s.time*.33);
 const patterns=[[34,60,95],[60,high*.72,high],[high,high*.72,42],[40,high,45],[high*.8,high,high*.8]];
 const heights=patterns[s.segment%patterns.length];
 for(let i=0;i<3;i++)s.tokens.push({x:start+i*spacing,y:GROUND-Math.round(heights[i]),taken:false});
 s.nextX=Math.max(start+spacing*2+Math.max(105,s.speed*.48),x+s.speed*(2.22-sector*.1));s.segment++;
}
export function step(s:Run,dt:number,rng=Math.random){
 if(s.done)return;
 dt=Math.min(.05,Math.max(0,dt));if(s.events.length>64)s.events.splice(0,s.events.length-64);const previous=s.time;s.time+=dt;s.shield=Math.max(0,s.shield-dt);s.magnet=Math.max(0,s.magnet-dt);s.noticeTime=Math.max(0,s.noticeTime-dt);if(Math.floor(previous/30)<Math.floor(s.time/30)&&s.time<DURATION){s.events.push('sector');s.notice='Новый сектор';s.noticeTime=2.5;}s.speed=210+Math.min(290,s.time*2.15);const dx=s.speed*dt;s.distance+=dx;s.invulnerable=Math.max(0,s.invulnerable-dt);
 s.nextX-=dx;for(const o of s.obstacles)o.x-=dx;for(const p of s.platforms)p.x-=dx;for(const c of s.tokens)c.x-=dx;
 while(s.nextX<WIDTH+100)spawn(s,rng);
 const old=s.y;const platforms=s.platforms.filter(p=>p.x<PLAYER_X+PLAYER_W*.30&&p.x+p.w>PLAYER_X-PLAYER_W*.30);
 if(s.grounded&&s.y>0&&!platforms.some(p=>Math.abs(p.h-s.y)<.1)){s.grounded=false;s.vy=0}
 if(!s.grounded){s.y+=s.vy*dt;s.vy-=1550*dt;
 if(s.y>215){s.y=215;s.vy=Math.min(0,s.vy)}
 if(s.vy<=0){const landing=platforms.filter(p=>old>=p.h&&s.y<=p.h).sort((a,b)=>b.h-a.h)[0];if(landing){s.y=landing.h;s.vy=0;s.grounded=true;s.airJump=false;s.events.push('land')}else if(s.y<=0){s.y=0;s.vy=0;s.grounded=true;s.airJump=false;s.events.push('land')}}}
 for(const o of s.obstacles){if(!o.hit&&o.x<PLAYER_X+PLAYER_W/2-5&&o.x+o.w>PLAYER_X-PLAYER_W/2+5&&s.y<o.h-4){o.hit=true;if(s.shield>0){s.shield=0;s.events.push('shield');s.notice='Щит спас робота';s.noticeTime=1.7}else if(s.invulnerable===0){s.hearts--;s.invulnerable=1.15;s.events.push('hit')}}}
 for(const c of s.tokens){if(!c.taken&&s.magnet>0){const dx=PLAYER_X-c.x,dy=GROUND-s.y-PLAYER_H*.5-c.y,d=Math.hypot(dx,dy);if(d<115&&d>1&&!s.obstacles.some(o=>o.x<c.x+10&&o.x+o.w>PLAYER_X-10)&&!s.platforms.some(o=>o.x<c.x+10&&o.x+o.w>PLAYER_X-10)){const k=Math.min(1,dt*230/d);c.x+=dx*k;c.y+=dy*k}}if(!c.taken&&Math.abs(c.x-PLAYER_X)<PLAYER_W/2+9&&c.y>GROUND-s.y-PLAYER_H-10&&c.y<GROUND-s.y+8){c.taken=true;s.coins++;s.events.push('coin');s.boost=jumpBonus(s.coins);if(s.coins%30===0&&s.hearts<3){s.hearts++;s.events.push('heart');s.notice='Ремонт +1 жизнь';s.noticeTime=2}else if(s.coins%20===0){s.magnet=7;s.events.push('magnet');s.notice='Магнит на 7 секунд';s.noticeTime=2}else if(s.coins%10===0){s.shield=8;s.events.push('shield');s.notice='Щит на 8 секунд';s.noticeTime=2}}}
 s.obstacles=s.obstacles.filter(o=>o.x+o.w>-40);s.platforms=s.platforms.filter(p=>p.x+p.w>-40);s.tokens=s.tokens.filter(c=>c.x>-20&&!c.taken);s.score=Math.floor(s.distance/18)+s.coins*25;
 if(s.hearts<=0||s.time>=DURATION){s.done=true;s.won=s.hearts>0;s.events.push(s.won?'win':'lose');s.time=Math.min(s.time,DURATION)}
}
