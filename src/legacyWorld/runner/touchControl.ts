export type TouchPoint={x:number;y:number}
export type Gesture={id:number;start:TouchPoint;last:TouchPoint;origin:TouchPoint;started:number;jumped:boolean;moved:boolean}
export function beginGesture(id:number,p:TouchPoint,origin:TouchPoint,now:number):Gesture{return {id,start:p,last:p,origin,started:now,jumped:false,moved:false}}
export function moveGesture(g:Gesture,p:TouchPoint){
 const dx=p.x-g.start.x,dy=p.y-g.start.y;g.last=p;if(Math.hypot(dx,dy)>9)g.moved=true
 const jump=!g.jumped&&dy < -25&&Math.abs(dy)>Math.abs(dx)*.45;if(jump)g.jumped=true
 return {dx,dy,jump,axis:Math.abs(dx)<9?0:Math.max(-1,Math.min(1,dx/45))}
}
export function isTap(g:Gesture,now:number){return !g.moved&&now-g.started<300}
