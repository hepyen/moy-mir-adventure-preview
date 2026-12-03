import {roundedPath} from './arcadeCompat'
import {POWERS,type Power} from './actionPower'
const short:Record<Power,string>={shield:'ЩИТ',magnet:'МАГНИТ',pulse:'ИМПУЛЬС',slow:'МЕДЛЕННО',heart:'ЖИЗНЬ',wide:'ПЛАТФОРМА +',big:'ШАР +',laser:'ЛАЗЕРЫ',bomb:'БОМБА !'}
export function drawPower(c:CanvasRenderingContext2D,x:number,y:number,k:Power,r=19){
 const p=POWERS[k];c.save();c.translate(x,y);c.shadowBlur=12;c.shadowColor=p.color;c.fillStyle=k==='bomb'?'#661f30':'#122b3b';c.strokeStyle=p.color;c.lineWidth=2.8;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill();c.stroke();c.shadowBlur=0;c.scale(r/19,r/19);c.strokeStyle=p.color;c.fillStyle=p.color;c.lineWidth=3;c.lineCap='round';c.lineJoin='round';c.beginPath()
 if(k==='shield'){c.moveTo(0,-12);c.lineTo(10,-8);c.lineTo(8,4);c.quadraticCurveTo(5,10,0,13);c.quadraticCurveTo(-5,10,-8,4);c.lineTo(-10,-8);c.closePath();c.stroke()}
 else if(k==='magnet'){c.moveTo(-8,-10);c.lineTo(-8,2);c.arc(0,2,8,Math.PI,0,true);c.lineTo(8,-10);c.stroke();c.lineWidth=5;c.beginPath();c.moveTo(-8,-10);c.lineTo(-8,-5);c.moveTo(8,-10);c.lineTo(8,-5);c.stroke()}
 else if(k==='pulse'){for(let i=0;i<8;i++){const a=i*Math.PI/4;c.moveTo(Math.cos(a)*5,Math.sin(a)*5);c.lineTo(Math.cos(a)*12,Math.sin(a)*12)}c.stroke();c.beginPath();c.arc(0,0,3,0,Math.PI*2);c.fill()}
 else if(k==='slow'){c.arc(0,0,11,0,Math.PI*2);c.stroke();c.beginPath();c.moveTo(0,-7);c.lineTo(0,0);c.lineTo(5,4);c.stroke()}
 else if(k==='heart'){c.moveTo(0,10);c.bezierCurveTo(-21,-3,-9,-18,0,-7);c.bezierCurveTo(9,-18,21,-3,0,10);c.fill()}
 else if(k==='wide'){c.moveTo(-12,0);c.lineTo(12,0);c.moveTo(-6,-6);c.lineTo(-12,0);c.lineTo(-6,6);c.moveTo(6,-6);c.lineTo(12,0);c.lineTo(6,6);c.stroke()}
 else if(k==='big'){c.arc(0,0,10,0,Math.PI*2);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(-3,-4,3,0,Math.PI*2);c.fill()}
 else if(k==='laser'){c.moveTo(-6,10);c.lineTo(-6,-10);c.moveTo(6,10);c.lineTo(6,-10);c.stroke();c.beginPath();c.moveTo(-10,-4);c.lineTo(-6,-12);c.lineTo(-2,-4);c.moveTo(2,-4);c.lineTo(6,-12);c.lineTo(10,-4);c.stroke()}
 else{c.arc(0,3,9,0,Math.PI*2);c.fill();c.strokeStyle='#ffdc96';c.beginPath();c.moveTo(3,-5);c.quadraticCurveTo(5,-13,11,-11);c.stroke();c.fillStyle='#fff';c.fillRect(-1,-1,2,6);c.fillRect(-1,7,2,2)}
 c.restore();c.save();c.translate(x,y);c.font='bold 14px system-ui';c.textAlign='center';c.textBaseline='middle';const w=c.measureText(short[k]).width+10;const yy=y<r+25?r+12:-r-11;c.fillStyle=k==='bomb'?'#621c2b':'#081e2eee';c.beginPath();roundedPath(c,-w/2,yy-9,w,18,5);c.fill();c.fillStyle=p.color;c.fillText(short[k],0,yy);c.restore()
}
