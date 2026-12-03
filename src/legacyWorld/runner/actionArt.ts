import {drawPower} from './powerArt'
import {cameraX,trapActive,trapWarning,type State} from './actionEngine'
const rr=(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number,fill:string)=>{c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
const line=(c:CanvasRenderingContext2D,x:number,y:number,X:number,Y:number,color:string,w=1)=>{c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()}
const circle=(c:CanvasRenderingContext2D,x:number,y:number,r:number,color:string)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
function glow(c:CanvasRenderingContext2D,x:number,y:number,r:number,color:string){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'#00000000');circle(c,x,y,r,g as unknown as string)}
function gem(c:CanvasRenderingContext2D,x:number,y:number,t:number,kind:string){
 c.save();c.translate(x,y+Math.sin(t*5+x)*3);glow(c,0,0,26,'#ffcb5266');
 if(kind==='maze'){rr(c,-10,-15,20,30,4,'#293b39');rr(c,-5,-19,10,5,2,'#d7e9ca');rr(c,-7,-11,14,22,3,'#7cf49f');line(c,-2,2,2,-5,'#fff5b4',3);line(c,2,-5,2,7,'#fff5b4',2)}
 else if(kind==='repair'){rr(c,-14,-13,28,26,4,'#e5a84e');rr(c,-9,-8,18,16,3,'#313b40');rr(c,-5,-4,10,8,2,'#ffea9b');for(let i=-1;i<=1;i++){line(c,-17,i*7,-13,i*7,'#f9d99d',2);line(c,13,i*7,17,i*7,'#f9d99d',2)}}
 else{c.beginPath();c.moveTo(0,-16);c.lineTo(13,-3);c.lineTo(8,10);c.lineTo(0,16);c.lineTo(-13,-3);c.closePath();c.fillStyle='#56e9ef';c.fill();c.strokeStyle='#e2ffff';c.stroke();line(c,0,-15,0,16,'#a8ffff');line(c,-13,-3,13,-3,'#e2ffff')}
 c.restore()
}
function drawTrap(c:CanvasRenderingContext2D,s:State,t:State['traps'][number]){const active=trapActive(t,s.time),warning=trapWarning(t,s.time),color=active?'#ff6656':warning?'#ffd35b':'#567f84';rr(c,t.x-t.r,t.y-t.r*.62,t.r*2,t.r*1.24,5,'#18262f');for(let j=-2;j<=2;j++)line(c,t.x+j*7,t.y-10,t.x+j*7,t.y+10,color,3);if(active){glow(c,t.x,t.y,40,'#ff553366');line(c,t.x-20,t.y+8,t.x-8,t.y-9,color,3);line(c,t.x-8,t.y-9,t.x+3,t.y+7,color,3);line(c,t.x+3,t.y+7,t.x+19,t.y-8,color,3)}}
function gate(c:CanvasRenderingContext2D,s:State){const b=s.gate,ok=s.collected===s.total,co=ok?'#69ffb5':'#eaa55a';glow(c,b.x+b.w/2,b.y+b.h/2,50,ok?'#45ffae33':'#ffb85a22');rr(c,b.x,b.y,b.w,b.h,7,'#354954');rr(c,b.x+4,b.y+4,b.w-8,b.h-8,5,'#172a36');line(c,b.x+5,b.y+5,b.x+b.w-5,b.y+5,co,4);for(let i=0;i<3;i++)circle(c,b.x+b.w/2-8+i*8,b.y+12,2.4,co);c.fillStyle=co;c.font='bold 11px system-ui';c.textAlign='center';c.fillText(ok?'ВЫХОД':'ЗАКРЫТО',b.x+b.w/2,b.y+b.h/2+8)}
function drone(c:CanvasRenderingContext2D,x:number,y:number,r:number,t:number){glow(c,x,y,r*2.7,'#ff626522');circle(c,x,y,r+3,'#22333e');circle(c,x,y,r,'#566878');rr(c,x-r-5,y-6,9,12,3,'#273b48');rr(c,x+r-4,y-6,9,12,3,'#273b48');rr(c,x-r*.7,y-6,r*1.4,10,4,'#15242d');circle(c,x,y-1,4,'#ff7770');line(c,x,y+12,x+Math.sin(t*10)*5,y+22,'#ff9b72',2)}
export function drawAction(c:CanvasRenderingContext2D,s:State){
 const W=s.width,H=s.height,bottom=H-55;const bg=c.createLinearGradient(0,0,W,H);const orbitColors=[['#090f26','#1f2856'],['#182340','#354d70'],['#251a32','#59404b'],['#0b3042','#275776'],['#1a173b','#48365c'],['#30192e','#773e4e'],['#201c2b','#694b39'],['#10182d','#3d506a'],['#182f49','#694562'],['#262536','#465978'],['#192d37','#4d6576'],['#211634','#6b364f']];const colors=s.game==='orbit'?orbitColors[(s.level-1)%12]:s.game==='repair'?[['#16232d','#343d3a'],['#1c2633','#4a3b31'],['#192a35','#3c5350'],['#31292b','#5b3e31']][Math.floor((s.level-1)/3)]:s.game==='memory'?orbitColors[(s.level+2)%12]:[['#102936','#1d3b46'],['#172938','#34445a'],['#1c302c','#3e4b45'],['#2a2439','#4f3650']][Math.floor((s.level-1)/3)];bg.addColorStop(0,colors[0]);bg.addColorStop(1,colors[1]);c.fillStyle=bg;c.fillRect(0,0,W,H);
 if(s.game==='maze'){
  for(let y=10;y<H;y+=60)for(let x=10;x<W-10;x+=60){rr(c,x+1,y+1,58,58,4,'#203c48');line(c,x+8,y+50,x+52,y+50,'#2b4a55');circle(c,x+8,y+8,1.4,'#79929a')}
  for(const b of s.walls){rr(c,b.x+1,b.y+1,b.w-2,b.h-2,4,'#0a1c26');rr(c,b.x+4,b.y+3,b.w-8,b.h-9,3,'#415968');rr(c,b.x+7,b.y+6,b.w-14,6,2,'#627c88');line(c,b.x+8,b.y+38,b.x+b.w-8,b.y+38,'#263b46',3);line(c,b.x+8,b.y+48,b.x+b.w-8,b.y+48,'#6291a0',2)}
  for(const t of s.traps)drawTrap(c,s,t);gate(c,s);for(const h of s.hazards){c.strokeStyle='#ff777355';c.setLineDash([6,5]);c.beginPath();c.moveTo(h.homeX,h.homeY);c.lineTo(h.homeX+h.vx,h.homeY+h.vy);c.stroke();c.setLineDash([]);c.globalAlpha=h.cooldown?0.48:1;drone(c,h.x,h.y,h.r,s.time);c.globalAlpha=1;if(h.warning&&h.aim){const a=h.aim;glow(c,h.x,h.y,31,'#ffae5377');c.setLineDash([3,5]);line(c,h.x,h.y,h.x+a.x*27,h.y+a.y*27,'#ffdc92',3);c.setLineDash([]);circle(c,h.x,h.y-17,4,'#ffcc6b')}}
  for(const q of s.shots){c.save();glow(c,q.x,q.y,15,'#ff795c77');for(let i=0;i<q.trail.length;i++){const a=q.trail[i];c.globalAlpha=1-i/(q.trail.length+1);circle(c,a.x,a.y,Math.max(1.5,4-i*.45),'#ffb36e')}c.globalAlpha=1;circle(c,q.x,q.y,4.8,'#fff0b8');circle(c,q.x,q.y,2.4,'#ffffff');c.restore()}
 }else if(s.game==='orbit'){
  for(let i=0;i<95;i++){const x=(i*173.7)%W,y=(i*61.3+s.time*(16+i%4*22))%H;circle(c,x,y,i%6===0?1.8:.8,i%6===0?'#b4d8ff':'#5876ab')}
  glow(c,W*.79,90,150,'#8a6cba44');circle(c,W*.79,90,52,'#394778');c.save();c.translate(W*.79,90);c.rotate(-.25);c.strokeStyle='#b8a5da88';c.lineWidth=7;c.beginPath();c.ellipse(0,0,83,20,0,0,Math.PI*2);c.stroke();c.restore();
  for(const h of s.hazards){c.save();c.translate(h.x,h.y);c.rotate(h.phase+s.time*.6);c.beginPath();for(let i=0;i<9;i++){const a=i*Math.PI*2/9,r=h.r*(.82+.18*Math.sin(i*12+h.homeX));if(i===0)c.moveTo(Math.cos(a)*r,Math.sin(a)*r);else c.lineTo(Math.cos(a)*r,Math.sin(a)*r)}c.closePath();c.fillStyle=['#8c6b6a','#7999b1','#b58d67'][h.kind||0];c.fill();c.strokeStyle=['#cf9c86','#b8e3f7','#efd09b'][h.kind||0];c.lineWidth=2;c.stroke();circle(c,-h.r*.25,-h.r*.1,h.r*.23,'#644e54');circle(c,h.r*.34,h.r*.26,h.r*.17,'#594756');c.restore()}
  glow(c,s.player.x,s.player.y+20,36,'#59d9ff55');for(let i=0;i<4;i++){const a=(s.time*110+i*8)%28;circle(c,s.player.x+(i%2?7:-7),s.player.y+22+a,Math.max(1,5-a/8),'#71ceff')}
 }else if(s.game==='repair'){
  const cam=cameraX(s);c.save();c.translate(-cam*.32,0);
  for(let x=Math.floor(cam*.32/120)*120;x<cam*.32+W+120;x+=120){rr(c,x+12,0,12,H,2,'#202e34');for(let y=20;y<H;y+=72){line(c,x+14,y,x+87,y+50,'#49544f',3);line(c,x+87,y+50,x+14,y+50,'#49544f',2)}}
  for(let i=Math.floor(cam*.32/112);i<Math.floor(cam*.32/112)+8;i++){const x=i*112;rr(c,x+28,12,52,36,6,'#2c393b');rr(c,x+34,18,40,5,2,'#97a496');line(c,x+55,47,x+55,90,'#56625d',3)}
  c.restore();c.save();c.translate(-cam,0);
  for(const b of s.walls){if(b.x+b.w<cam||b.x>cam+W)continue;rr(c,b.x,b.y,b.w,b.h,4,'#253744');rr(c,b.x,b.y,b.w,5,2,'#8be2bd');for(let j=Math.max(12,Math.floor((cam-b.x)/26)*26);j<Math.min(b.w-9,cam+W-b.x+26);j+=26){line(c,b.x+j,b.y+7,b.x+j-6,b.y+12,'#b99b63',3)}}
  for(const t of s.traps)drawTrap(c,s,t);gate(c,s);for(const h of s.hazards){if(h.kind===3){line(c,h.x,h.homeY-105,h.x,h.y,'#9b9ba0',8);rr(c,h.x-21,h.y-13,42,26,4,'#a74e43');line(c,h.x-15,h.y+8,h.x+15,h.y+8,'#ffcb71',4);continue}glow(c,h.x,h.y,37,'#ff833c33');circle(c,h.x,h.y,h.r,'#464346');for(let i=0;i<8;i++){const a=i*Math.PI/4+s.time*3;line(c,h.x+Math.cos(a)*h.r*.6,h.y+Math.sin(a)*h.r*.6,h.x+Math.cos(a)*(h.r+5),h.y+Math.sin(a)*(h.r+5),'#eab174',4)}circle(c,h.x,h.y,5,'#f5c46b')}
 }else{
  for(let x=0;x<W;x+=36)line(c,x,0,x,H,'#45608722');for(let y=0;y<H;y+=36)line(c,0,y,W,y,'#45608722');const cols=['#5f9ae3','#62c9c4','#d6ae6e','#bd83ce','#75b99a','#d78a6b']
  for(const b of s.bricks){if(b.hp<=0)continue;const col=b.core?'#dc7954':cols[(Math.floor((b.y-34)/35)+s.level-1)%cols.length];rr(c,b.x,b.y+3,b.w,b.h,5,'#0b1429');rr(c,b.x,b.y,b.w,b.h,5,col);rr(c,b.x+3,b.y+3,b.w-6,5,2,'#ffffff55');if(b.hp>1){rr(c,b.x+4,b.y+10,b.w-8,11,3,'#30445b');for(let j=0;j<b.hp;j++)circle(c,b.x+b.w/2-(b.hp-1)*4+j*8,b.y+16,2,'#ffe9a7');if(b.core){c.fillStyle='#fff4c9';c.font='bold 8px system-ui';c.textAlign='center';c.fillText('ЯДРО',b.x+b.w/2,b.y+25)}}}
  const p=s.player;if(s.bonus.laser>0){for(const x of [p.x-s.paddle*.35,p.x+s.paddle*.35]){rr(c,x-4,bottom-10,8,16,2,'#ffe278');if(s.beams>0)line(c,x,bottom-10,x,0,'#ffe278',3)}}glow(c,p.x,bottom,s.paddle*.75,'#70edc133');rr(c,p.x-s.paddle/2,bottom,s.paddle,10,5,'#76efc3');rr(c,p.x-s.paddle/2+5,bottom,s.paddle-10,3,2,'#e8fff2');glow(c,s.ball.x,s.ball.y,28,'#a4f5ff88');circle(c,s.ball.x,s.ball.y,s.bonus.big>0?15:8,'#e6ffff');circle(c,s.ball.x-2,s.ball.y-2,3,'#ffffff');
 }
 for(const i of s.items)if(!i.taken){if(i.power)drawPower(c,i.x,i.y,i.power,19);else gem(c,i.x,i.y,s.time,s.game)}
 if(s.game==='orbit'){
  if(s.bonus.shield>0){glow(c,s.player.x,s.player.y,46,'#69dfff44');c.strokeStyle='#80eaff';c.lineWidth=3;c.beginPath();c.arc(s.player.x,s.player.y,33+Math.sin(s.time*6)*2,0,Math.PI*2);c.stroke()}
  if(s.bonus.magnet>0){c.strokeStyle='#e4a1ff55';c.lineWidth=2;c.setLineDash([6,9]);c.beginPath();c.arc(s.player.x,s.player.y,145,0,Math.PI*2);c.stroke();c.setLineDash([])}
  if(s.bonus.slow>0){c.strokeStyle='#90f0b5aa';c.lineWidth=4;c.strokeRect(2,2,W-4,H-4)}
  if(s.pulseWave>0){c.save();c.globalAlpha=s.pulseWave/.65;c.strokeStyle='#ffe0a2';c.lineWidth=6;c.beginPath();c.arc(s.player.x,s.player.y,(1-s.pulseWave/.65)*Math.hypot(W,H)+10,0,Math.PI*2);c.stroke();c.fillStyle='#ffcb6b22';c.fillRect(0,0,W,H);c.restore()}
 }
 if(s.game==='maze'&&(s.dashTime>0||s.bonus.shield>0)){glow(c,s.player.x,s.player.y,36,'#86ddff66');c.strokeStyle='#86ddff';c.lineWidth=2;c.beginPath();c.arc(s.player.x,s.player.y,23,0,Math.PI*2);c.stroke()}
 if(s.game==='repair'&&s.bonus.shield>0){glow(c,s.player.x,s.player.y,36,'#69dfff55');c.strokeStyle='#80eaff';c.lineWidth=3;c.beginPath();c.arc(s.player.x,s.player.y,29,0,Math.PI*2);c.stroke()}
 if(s.game==='memory'&&s.pulseWave>0){c.fillStyle='#ff5a5533';c.fillRect(0,0,W,H)}
 if(s.game==='memory'&&s.bonus.shield>0){line(c,0,H-8,W,H-8,'#75e7ff',5)}
 for(const p of s.particles){c.globalAlpha=Math.min(1,p.t*3);circle(c,p.x,p.y,2.8,p.color)}c.globalAlpha=1
 if(s.game!=='memory'){c.fillStyle='#06152288';c.beginPath();c.ellipse(s.player.x,s.player.y+18,18,6,0,0,Math.PI*2);c.fill()}
 if(s.game==='repair'){const q=s.checkpoint;line(c,q.x-15,q.y+17,q.x-15,q.y-37,'#a1f2c9',2);line(c,q.x-15,q.y-37,q.x+3,q.y-30,'#a1f2c9',4)}
 if(s.invuln>0){c.strokeStyle='#ffcc7c';c.globalAlpha=.5+.3*Math.sin(s.time*15);c.lineWidth=2;c.beginPath();c.arc(s.player.x,s.player.y,26,0,Math.PI*2);c.stroke();c.globalAlpha=1}
 if(s.game==='repair')c.restore()
}
