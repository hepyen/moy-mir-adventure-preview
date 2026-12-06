export const HEROES=[
{id:'piko',name:'Пико',kind:'Летяга',ability:'Двойной прыжок',color:'#f9a43e',accent:'#25d8c6'},
{id:'nori',name:'Нори',kind:'Аксолотль',ability:'Воздушный рывок',color:'#ff81b8',accent:'#745cf4'},
{id:'tavi',name:'Тави',kind:'Тукан',ability:'Медленное падение',color:'#36cbea',accent:'#ffcf43'},
{id:'momo',name:'Момо',kind:'Красная панда',ability:'Защитный импульс',color:'#f36e4d',accent:'#a6e85b'},
{id:'zigi',name:'Зиги',kind:'Хамелеон',ability:'Камуфляж',color:'#91e657',accent:'#f66fc2'},
{id:'runi',name:'Руни',kind:'Броненосец',ability:'Удар в перекате',color:'#b798ff',accent:'#ffe17a'}
] as const
export const WORLDS=[
['Изумрудная долина','#69cafa','#d6fff1','#3d9d65','#8ce45a','#774b35','Лесной жук'],
['Пиратское побережье','#37bcec','#f9f0be','#219cba','#ffd476','#af7544','Капитан Краб'],
['Золотая пустыня','#f9a55e','#fff1bb','#d67f53','#f9c365','#a66a42','Каменный скорпион'],
['Ледяное королевство','#789be8','#d7f9ff','#689fce','#b4efff','#5577a6','Снежный великан'],
['Затерянные джунгли','#6fae86','#e5f7bc','#237e61','#73d95d','#5f493e','Механический хамелеон'],
['Огненные горы','#c94c52','#ffcc7b','#8b354b','#f2a94f','#633b49','Огненный ящер'],
['Небесная цитадель','#8382ea','#efdbff','#a1b4e8','#e5d7ff','#7266ad','Небесный титан']
] as const
export type Hero=typeof HEROES[number]
export function ellipse(c:CanvasRenderingContext2D,x:number,y:number,rx:number,ry:number,col:string){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=col;c.fill()}
export function round(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number,col:string){c.fillStyle=col;c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.fill()}
export function heroArt(c:CanvasRenderingContext2D,h:Hero,x:number,y:number,s=1,dir=1,t=0,moving=false,air=false){
 c.save();c.translate(x,y);c.scale(s*dir,s);const bob=air?-2:moving?Math.sin(t*14)*2:Math.sin(t*3)*.8;c.translate(0,bob)
 const fur=c.createLinearGradient(0,-55,0,3);fur.addColorStop(0,h.color);fur.addColorStop(1,h.id==='tavi'?'#176eb5':h.id==='nori'?'#cd4d91':h.id==='zigi'?'#379b69':h.id==='runi'?'#6451b3':'#ad453c')
 const tail=(xx:number,yy:number,rx:number,ry:number,col:string)=>ellipse(c,xx,yy,rx,ry,col)
 if(h.id==='piko'){c.save();c.rotate(-.43);tail(-23,-24,13,28,'#a85e38');tail(-25,-29,10,23,'#f8a146');tail(-28,-37,6,12,'#ffe0a2');c.restore()}
 if(h.id==='momo'){for(let i=0;i<5;i++)tail(-19-i*5,-13-i*3,11-i,9,i%2?'#f8b070':'#9c4a3c')}
 if(h.id==='nori'){tail(-21,-10,17,8,'#ce559e');for(let i=0;i<3;i++){tail(-18,-45+i*9,13,4,'#e34d9d');tail(18,-45+i*9,13,4,'#e34d9d')}}
 if(h.id==='zigi'){c.lineWidth=7;c.strokeStyle='#45aa66';c.beginPath();c.arc(-27,-9,13,.4,Math.PI*2.15);c.stroke();for(let j=0;j<4;j++)ellipse(c,-12-j*4,-41+j*5,5,4,'#f9d35b')}
 if(h.id==='runi'){ellipse(c,-17,-14,23,20,'#55469b');for(let j=0;j<4;j++)ellipse(c,-25+j*5,-16,5,16-j*2,'#ac91e6');tail(-36,-6,9,4,'#9481cb')}
 if(h.id==='tavi'){tail(-21,-9,16,6,'#245ec2');tail(-18,-16,13,7,'#3b93df')}
 const step=moving&&!air?Math.sin(t*15)*5:0;ellipse(c,-10+step,-2,10,5,'#34385b');ellipse(c,9-step,-2,10,5,'#34385b')
 c.fillStyle=fur;c.beginPath();c.ellipse(0,-17,17,20,0,0,Math.PI*2);c.fill()
 ellipse(c,4,-14,11,13,'#fff0c8');ellipse(c,-16,-20+step*.5,7,10,h.color);ellipse(c,16,-20-step*.5,7,10,h.color)
 if(h.id==='piko'||h.id==='momo'||h.id==='runi'){ellipse(c,-13,-50,8,11,'#823e42');ellipse(c,13,-50,8,11,'#823e42');ellipse(c,-13,-50,5,7,'#ffb1a6');ellipse(c,13,-50,5,7,'#ffb1a6')}
 c.fillStyle=fur;c.beginPath();c.ellipse(0,-37,23,20,0,0,Math.PI*2);c.fill()
 ellipse(c,3,-32,17,13,h.id==='tavi'?'#f8fbff':'#fff1d2')
 if(h.id==='zigi'){ellipse(c,-13,-45,10,10,'#81ce5a');ellipse(c,13,-45,10,10,'#81ce5a');ellipse(c,-14,-44,7,7,'#ebffd0');ellipse(c,14,-44,7,7,'#ebffd0')}
 if(h.id==='momo'){ellipse(c,-12,-39,8,9,'#a84c46');ellipse(c,12,-39,8,9,'#a84c46')}
 for(const xx of [-8,10]){ellipse(c,xx,-40,6,8,'#fff');ellipse(c,xx+2,-39,3.8,5.4,'#223253');ellipse(c,xx+1,-42,1.8,2,'#fff')}
 if(h.id==='runi'){ellipse(c,15,-32,13,7,'#e5c4db');ellipse(c,24,-33,4,3,'#55466c')}else if(h.id==='tavi'){ellipse(c,18,-34,18,8,'#ffb531');ellipse(c,28,-35,7,6,'#f47736')}else{ellipse(c,3,-32,4,3,'#5d3448');c.strokeStyle='#7d4255';c.lineWidth=1.5;c.beginPath();c.arc(3,-30,5,0,Math.PI);c.stroke()}
 round(c,-18,-24,36,7,3,h.accent);c.fillStyle=h.accent;c.beginPath();c.moveTo(-14,-18);c.lineTo(-24,-8+Math.sin(t*8)*3);c.lineTo(-7,-17);c.fill()
 ellipse(c,-12,-48,5,2,'#ffffff55');c.restore()
}
export function bossArt(c:CanvasRenderingContext2D,world:number,x:number,y:number,t:number,hp:number,max:number,open:boolean){
 c.save();c.translate(x,y);const pulse=Math.sin(t*5)*3
 const E=(x:number,y:number,rx:number,ry:number,col:string)=>ellipse(c,x,y,rx,ry,col)
 const R=(x:number,y:number,w:number,h:number,r:number,col:string)=>round(c,x,y,w,h,r,col)
 const line=(points:number[][],color:string,width:number)=>{c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.beginPath();points.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke()}
 const poly=(points:number[][],color:string)=>{c.fillStyle=color;c.beginPath();points.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fill()}
 const eye=(x:number,y:number)=>{E(x,y,9,10,'#fff5ce');E(x+2,y,4,6,'#28324e');E(x,y-3,2,2,'#fff')}
 E(0,0,58,8,'#18273c44')
 if(world===0){
  for(const d of [-1,1])for(let i=0;i<3;i++)line([[d*25,-22-i*10],[d*(45+i*6),-10-i*7],[d*(51+i*6),-2+Math.sin(t*9+i)*3]],'#355c46',7)
  E(-6,-34,47,37,'#285947');E(-7,-41,42,30,'#6fae51');E(-17,-50,20,13,'#b9df75');line([[-4,-68],[-4,-11]],'#35664d',3);E(25,-29,25,26,'#498e53');eye(35,-36);poly([[33,-53],[50,-77],[57,-56],[45,-37]],'#d2ba77')
 }else if(world===1){
  for(const d of [-1,1]){for(let i=0;i<3;i++)line([[d*26,-23],[d*(44+i*4),-12-i*4],[d*(47+i*7),0]],'#9c454f',7);line([[d*30,-27],[d*55,-42+pulse]],'#ae4a51',11);E(d*60,-48+pulse,22,18,'#e96e64');poly([[d*60,-51+pulse],[d*83,-63+pulse],[d*83,-36+pulse]],'#482f49');line([[d*18,-48],[d*20,-69]],'#a7474c',5);eye(d*20,-72)}
  E(0,-31,47,32,'#ae424f');E(0,-41,42,23,'#f18872');poly([[-27,-55],[-19,-80],[25,-80],[34,-55]],'#32435e');E(3,-64,10,7,'#f0dfab')
 }else if(world===2){
  for(const d of [-1,1])for(let i=0;i<3;i++)line([[d*21,-20],[d*(42+i*5),-11-i*4],[d*(47+i*5),-2]],'#855d41',6)
  line([[-30,-33],[-48,-62],[-33,-88],[-10,-94],[9,-79]],'#7d5640',15);line([[-30,-36],[-48,-62],[-33,-88],[-10,-94]],'#d7aa69',9);poly([[4,-88],[22,-74],[6,-67]],'#ffd598')
  E(0,-27,40,24,'#a97b49');for(let i=-1;i<=1;i++)R(i*22-10,-49,19,30,7,'#e0ad68');for(const d of [-1,1]){E(d*48,-38,18,14,'#dc9c53');poly([[d*50,-38],[d*75,-48],[d*70,-28]],'#674b4a');eye(d*15,-34)}
 }else if(world===3){
  for(const d of [-1,1]){R(d*25-16,-29,32,28,8,'#729cc2');E(d*44,-38+pulse,20,22,'#adcde7');E(d*26,-3,20,8,'#49698c')}
  E(0,-44,39,39,'#accbe1');E(0,-52,32,29,'#eef8ff');E(0,-76,27,22,'#dae9f4');eye(-9,-80);eye(11,-80);poly([[-8,-69],[3,-60],[15,-69]],'#577393');for(const d of [-1,1])poly([[d*18,-91],[d*31,-112],[d*38,-81]],'#b1e3ff')
 }else if(world===4){
  line([[-31,-29],[-54,-20],[-68,-33],[-61,-49],[-43,-44]],'#419878',14);E(-11,-28,43,27,'#356c73');for(let i=0;i<4;i++)R(-36+i*17,-49,14,30,5,'#72b58c');E(29,-44,30,25,'#79bb70');E(40,-51,14,13,'#e9f4a1');E(43,-50,6,8,'#34445d');line([[27,-28],[43,-24],[56,-29]],'#263b4a',4);for(let i=0;i<4;i++)poly([[-30+i*15,-52],[-22+i*15,-66],[-13+i*15,-52]],'#ddb76b');if(!open){c.strokeStyle='#97f7c788';c.lineWidth=2;for(let i=0;i<3;i++){c.beginPath();c.ellipse(0,-36,65+i*5,42+i*4,0,0,Math.PI*2);c.stroke()}}
 }else if(world===5){
  for(const d of [-1,1]){poly([[d*17,-38],[d*62,-91+pulse],[d*80,-56],[d*39,-24]],'#86404f');poly([[d*22,-40],[d*62,-82+pulse],[d*71,-55],[d*43,-35]],'#ef955d')}
  line([[-29,-22],[-54,-14],[-69,-26]],'#b54d47',13);E(-8,-30,39,33,'#b94b46');E(1,-29,25,24,'#f6b35f');E(29,-55,30,25,'#e36d49');eye(38,-62);poly([[16,-74],[18,-94],[33,-76]],'#ffdd94');poly([[42,-72],[55,-89],[52,-69]],'#ffdd94');R(37,-48,32,13,6,'#f4af61')
 }else{
  for(const d of [-1,1]){R(d*27-15,-35,30,35,6,'#535482');R(d*44-12,-62,24,43,7,'#878dc7');R(d*43-11,-72,22,17,5,'#c7c9f3');poly([[d*32,-75],[d*69,-100],[d*67,-56]],'#b1b5ef')}
  R(-36,-75,72,65,13,'#666bb1');R(-24,-95,48,33,10,'#a4a8e1');R(-17,-85,34,8,3,'#283c6b');R(-13,-83,9,4,2,'#b7ffff');R(4,-83,9,4,2,'#b7ffff');R(-28,-53,56,35,9,'#424e86')
 }
 E(0,-31,15,15,open?'#a1ff9f44':'#ff716c55');E(0,-31,10,10,open?'#d7ffb0':'#ff8870');E(-3,-34,3,3,'#fff8dd')
 R(-50,-117,100,9,4,'#35253f');R(-50,-117,Math.max(1,100*hp/max),9,4,open?'#80ec9c':'#ff7677');c.restore()
}
