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
