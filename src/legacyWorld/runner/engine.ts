export const WIDTH=640,HEIGHT=360,GROUND=292,PLAYER_X=110,PLAYER_W=46,PLAYER_H=72,DURATION=90;
export type Obstacle={x:number;w:number;h:number;kind:number;hit:boolean};
export type Coin={x:number;y:number;taken:boolean};
export type Run={time:number;distance:number;speed:number;y:number;vy:number;hearts:number;coins:number;score:number;boost:number;invulnerable:number;obstacles:Obstacle[];tokens:Coin[];next:number;done:boolean;won:boolean};
export function newRun():Run{return {time:0,distance:0,speed:210,y:0,vy:0,hearts:3,coins:0,score:0,boost:0,invulnerable:0,obstacles:[],tokens:[],next:1.35,done:false,won:false}}
export function jump(s:Run){if(!s.done&&s.y<=.01){s.vy=s.boost>0?735:610;s.y=.1;return true}return false}
export function step(s:Run,dt:number,rng=Math.random){
 if(s.done)return;
 dt=Math.min(.05,Math.max(0,dt));s.time+=dt;s.speed=210+Math.min(290,s.time*3.3);s.distance+=s.speed*dt;s.boost=Math.max(0,s.boost-dt);s.invulnerable=Math.max(0,s.invulnerable-dt);
 if(s.y>0||s.vy>0){s.y+=s.vy*dt;s.vy-=1550*dt;if(s.y<=0){s.y=0;s.vy=0}}
 s.next-=dt;if(s.next<=0){const kind=Math.floor(rng()*3),h=[40,56,70][kind],w=[34,48,38][kind];s.obstacles.push({x:WIDTH+35,w,h,kind,hit:false});for(let i=0;i<3;i++)s.tokens.push({x:WIDTH+8+i*27,y:GROUND-h-25-Math.sin(i*Math.PI/2)*15,taken:false});s.next=1.38+rng()*.55+(1-s.time/DURATION)*.35}
 for(const o of s.obstacles){o.x-=s.speed*dt;if(!o.hit&&o.x<PLAYER_X+PLAYER_W/2-5&&o.x+o.w>PLAYER_X-PLAYER_W/2+5&&s.y<o.h-4){o.hit=true;if(s.invulnerable===0){s.hearts--;s.invulnerable=1.15}}}
 for(const c of s.tokens){c.x-=s.speed*dt;if(!c.taken&&Math.abs(c.x-PLAYER_X)<PLAYER_W/2+9&&c.y>GROUND-s.y-PLAYER_H-10&&c.y<GROUND-s.y+8){c.taken=true;s.coins++;if(s.coins%5===0)s.boost=8}}
 s.obstacles=s.obstacles.filter(o=>o.x+o.w>-40);s.tokens=s.tokens.filter(c=>c.x>-20&&!c.taken);s.score=Math.floor(s.distance/18)+s.coins*25;
 if(s.hearts<=0||s.time>=DURATION){s.done=true;s.won=s.hearts>0;s.time=Math.min(s.time,DURATION)}
}
