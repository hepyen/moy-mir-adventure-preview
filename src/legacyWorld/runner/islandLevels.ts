import {ACTS} from './islandActs'
// Each row is an authored route, not a random terrain generator.
// g grass, a/b/c ascending terraces, v low ground, . gap, o upper route,
// j spring, m ferry, l lift, f fragile bridge, t timed spikes, s fixed spikes,
// e walker, h jumper, r turret, w flyer, k key, q switch, d gate,
// x chest, p checkpoint, n ice, i water, y conveyor, u air current, z chase.
export const TILE=100
export const FLOOR=409
export type Mission='explore'|'keys'|'switches'|'chase'|'arena'|'boss'
export type Route={name:string;hint:string;mission:Mission;tiles:string;scene:string}
const R=(name:string,hint:string,mission:Mission,tiles:string,scene:string):Route=>({name,hint,mission,tiles:tiles.replace(/ /g,''),scene})
export const ROUTES:Route[]=[
R('Дорога к водопаду','Перепрыгни ручьи. Верхние тропы скрывают кристаллы.','explore','ggg aab ba g..g oe gga a g..g p ggo e gg','falls'),
R('Грибная долина','Прыгай на грибы: они подбросят тебя над пропастью.','explore','ggg j..g gjo bba g p j..m..g og h gg','grove'),
R('Кроны древних деревьев','Поднимайся по террасам и пользуйся лифтами.','explore','ggg aal bbcl cc o bba g p lbc cb a..g ogg','canopy'),
R('Запертая роща','Найди два золотых ключа. Ворота откроются, когда оба собраны.','keys','ggg o k aab b..g e p o k l bba g d gg','ruins'),
R('Мост над ущельем','Хрупкие доски обваливаются. Не задерживайся на них!','explore','ggg ffff g h g..m..g p ff..ff g j..g gg','ravine'),
R('Пещера светлячков','Следи за предупреждением перед появлением шипов.','switches','ggg vtv q g aab g..g p t g o q vtv g d gg','cave'),
R('Побег от каменной волны','Не останавливайся надолго. Волна движется следом.','chase','ggg z aag j..g h ff g p g..m..g aab g gg','chase'),
R('Хранитель изумруда','Уворачивайся от тарана. После атаки жук уязвим.','boss','ggg aag p gggg o gggg gg','boss'),
R('Пляж выброшенных сокровищ','Вода замедляет бег. Прыгай через прилив.','explore','ggg ii g e o gii g p g j..g vvi g x gg','shore'),
R('Обломки шхуны','Перепрыгивай между обломками и качающимися плотами.','explore','ggg aab m..g fff g p m..m..g o aag gg','ship'),
R('Маяк на скале','Поднимись по лестнице уступов и спустись к маяку.','explore','ggg aab lbc c o cb a g p lbc cba g r gg','lighthouse'),
R('Крабьи ворота','Собери ключи на верхнем и нижнем маршрутах.','keys','ggg i k aab w g..g p v k v g o r g d gg','cove'),
R('Бухта зыбких плотов','Выбирай момент для прыжка на переправе.','explore','ggg m..g m..m..g p ff g i m..g x gg','rafts'),
R('Пушки старого форта','Активируй два рычага, избегая пушечных залпов.','switches','ggg r q aa g r ..g p o q r g s g d gg','fort'),
R('Большой прилив','Убегай от набегающей волны по крышам и плотам.','chase','ggg z ii aag m..g fff g p aab g j..g gg','tide'),
R('Капитан Краб','Прячься от веера снарядов, атакуй в паузе.','boss','ggg iig p gg o gg o gggg','boss'),
R('Песчаная лестница','Прыгай по ступеням и обходи раскалённые шипы.','explore','ggg aab bbc cba g t g p vvg j..g x gg','dunes'),
R('Гробница шестерён','Нажми плиты, чтобы открыть каменные ворота.','switches','ggg q vtv g lbc q ba g p r t g d gg','tomb'),
R('Колодец ветров','Воздушные потоки поднимают выше обычного прыжка.','explore','ggg u..g u bbc u g p m..g u cba gg','wind'),
R('Золотой ключ фараона','Ищи ключи над колоннами и в нижней нише.','keys','ggg a k lbc cb g v k v p g r t g d gg','temple'),
R('Песчаные часы','Не стой на исчезающих мостах и следи за ловушками.','explore','ggg fff g t g f..f g p lbc g t g ff gg','hourglass'),
R('Зал стражей','Победи всех стражей с красными метками.','arena','ggg e g h g r g p w o h g e ggg','guards'),
R('Обвал пирамиды','Камни падают впереди, а песчаная волна догоняет.','chase','ggg z t g j..g ff g p aab g r ..g gg','collapse'),
R('Каменный скорпион','Уходи от залпов и атакуй открытое ядро.','boss','ggg aab g p g o gg o gggg','boss'),
R('Первый снег','На льду дольше тормозишь. Начинай прыжок заранее.','explore','ggg nn aab nn g..g p nnn h g o gg','snow'),
R('Сосульки над тропой','Следи за мигающими ловушками и воздушными врагами.','explore','ggg t g w o tt g p g..g t aab g w gg','icicles'),
R('Хрустальный подъём','Лифты и пружины ведут на ледяные террасы.','explore','ggg lbc c j..g lbc p ccba g lbc cb gg','crystal'),
R('Замёрзшие ворота','Ключи спрятаны на ледяных уступах.','keys','ggg n k aab n..g p o k lbc g d gg','frozen'),
R('Треснувший лёд','Переходи хрупкие мосты, пока они не рухнули.','explore','ggg ffff n g m..g p ff n ff g j..g gg','icebridge'),
R('Метель','Открой два механизма, пока ветер меняет направление.','switches','ggg u q n g w g..g p u q t n d gg','blizzard'),
R('Лавина','Беги, прыгай и не теряй скорость на льду.','chase','ggg z nnn aab j..g p ff n g m..g gg','avalanche'),
R('Снежный великан','Пережди удар и снежный залп, затем прыгай на хранителя.','boss','ggg nnn p gnn g o nng ggg','boss'),
R('Лианы над рекой','Используй пружины и верхние ветви.','explore','ggg o j..g o lbc cb g p m..g w o gg','vines'),
R('Болото ловушек','Вода и шипы требуют точного ритма прыжков.','explore','ggg iit g h g i..g p t g vvi g j..g gg','swamp'),
R('Башня обезьян','Поднимись высоко, затем выбери удобный спуск.','explore','ggg lbc c o ccba g p aab lbc cc o ba gg','tower'),
R('Сердце древнего храма','Два ключа откроют храмовую дверь.','keys','ggg o k vvg lbc cb p o k r g t d gg','temple'),
R('Ловушка лиан','Мосты рассыпаются, а летающие враги атакуют сверху.','explore','ggg ff w ff g m..g p j..g fff w gg','canopy'),
R('Механизмы обсерватории','Активируй три переключателя.','switches','ggg q aab q w g..g p lbc q ba t d gg','observatory'),
R('Погоня за артефактом','Волна разрушает тропу. Держи темп.','chase','ggg z j..g fff g h g p aab g m..g gg','chase'),
R('Механический хамелеон','Следи за исчезновением хранителя и моментом атаки.','boss','ggg oag p g o gg o gggg','boss'),
R('Река лавы','Используй платформы над огненными провалами.','explore','ggg m..g fff g j..g p m..m..g ogg','lava'),
R('Кузница','Конвейеры меняют скорость. Следи за шипами.','explore','ggg yy t g yy r g p y g t g yy gg','forge'),
R('Дыхание вулкана','Потоки поднимают героя на высокие скалы.','explore','ggg u..g u lbc cb g p u..g u cba gg','eruption'),
R('Обсидиановый замок','Найди ключи, избегая огненных турелей.','keys','ggg r k aab t g p lbc k ba r g d gg','obsidian'),
R('Мост над магмой','Не задерживайся на хрупких плитах.','explore','ggg ffff g t g m..g p ff..ff g j..g gg','magma'),
R('Огненная арена','Уничтожь стражей; выход откроется после победы.','arena','ggg e g r g h g p w g r g h ggg','arena'),
R('Извержение','Лава наступает сзади. Не прекращай движение.','chase','ggg z ff g u..g t g p m..g aab j..g gg','eruption'),
R('Огненный ящер','Избегай огненного веера, атакуй в короткую паузу.','boss','ggg yyg p gg o gyg o gggg','boss'),
R('Облака под ногами','Переправы между парящими платформами.','explore','ggg m..g u..g fff g p lbc cb m..g gg','clouds'),
R('Воздушные шахты','Лифты и потоки поднимают на верхний путь.','explore','ggg u lbc cc u g p m..g u lbc cb gg','air'),
R('Небесный лабиринт','Два переключателя на разных высотах.','switches','ggg lbc q cb g m..g p aab q ba g d gg','maze'),
R('Ключи от цитадели','Собери три ключа. Дверь откроется только после этого.','keys','ggg k aab k lbc cb g p m..g k t g d gg','citadel'),
R('Исчезающие острова','Хрупкие мосты и летающие враги.','explore','ggg ff w ff g u..g p m..g ff w ff gg','void'),
R('Последние стражи','Победи всех стражей, включая летающих.','arena','ggg w o r g h g p w o e g r ggg','guards'),
R('Разрушение небесного моста','Волна догоняет, платформы исчезают.','chase','ggg z ff g u..g m..g p fff g lbc cb gg','collapse'),
R('Небесный титан','Уклоняйся от атак. В конце каждого цикла ядро открывается.','boss','ggg uag p g o gg o ggggg','boss')
]
export type IslandAct={x:number;name:string;scene:string}
export type Terrain='ground'|'ferry'|'lift'|'fragile'|'spike'|'spring'|'ice'|'water'|'belt'|'wind'|'gate'|'plate'|'bonus'|'breakable'
export type IslandPlatform={x:number;y:number;w:number;h:number;kind?:number;terrain?:Terrain;offset?:number;trigger?:number;spent?:boolean;group?:number}
export type IslandEnemy={x:number;y:number;home:number;hp:number;max:number;phase:number;boss:boolean;kind:'walk'|'hop'|'turret'|'fly'|'boss';baseY:number;lastHit:number;mandatory?:boolean;variant?:'charge'|'shell'|'plant'|'boulder';shell?:boolean;vx?:number;stun?:number}
export type IslandCollect={x:number;y:number;kind:number;got:boolean}
export type IslandNPC={x:number;y:number;name:string;message:string;seen:boolean;rescue:boolean}
export function designLevel(level:number){
 const route=ROUTES[level-1],world=Math.floor((level-1)/8),platforms:IslandPlatform[]=[],enemies:IslandEnemy[]=[],items:IslandCollect[]=[],checkpoints:{x:number;y:number}[]=[],markers:{x:number;y:number;text:string}[]=[]
 const n=(level-1)%8,acts=ACTS[world],first=acts[n*2],second=acts[n*2+1]
 // Keep the original route as the centerpiece. Boss levels have an approach, then the original arena.
 const original=route.tiles,part1=first.tiles,part2=second.tiles
 const gate=original.lastIndexOf('d'),split=gate>=0?gate:Math.max(3,original.length-3)
 const tiles=route.mission==='boss'?part1+original:part1+original.slice(0,split)+part2+original.slice(split)
 const chapters:IslandAct[]=route.mission==='boss'?[{x:0,name:first.name,scene:first.scene},{x:part1.length*TILE,name:route.name,scene:route.scene}]:[{x:0,name:first.name,scene:first.scene},{x:part1.length*TILE,name:route.name,scene:route.scene},{x:(part1.length+split)*TILE,name:second.name,scene:second.scene}]
 const npcs:IslandNPC[]=[]
 const ground=(x:number,y=FLOOR,terrain:Terrain='ground')=>platforms.push({x,y,w:TILE,h:Math.max(52,540-y),terrain})
 const gemCandidates:{x:number;y:number}[]=[]
 const groundAt=(t:string)=>t==='a'?FLOOR-55:t==='b'?FLOOR-110:t==='c'?FLOOR-165:t==='v'||t==='i'?FLOOR+35:FLOOR
 let keys=0,switches=0
 for(let i=0;i<tiles.length;i++){
  const t=tiles[i],x=i*TILE,y=groundAt(t)
  if(t==='.')continue
  if(t==='m'){platforms.push({x:x-10,y:FLOOR-18,w:120,h:18,terrain:'ferry',offset:i*.73});gemCandidates.push({x:x+50,y:FLOOR-85});continue}
  if(t==='f'){platforms.push({x,y:FLOOR-8,w:100,h:18,terrain:'fragile'});items.push({x:x+50,y:FLOOR-45,kind:0,got:false});continue}
  if(t==='u'){ground(x);platforms.push({x:x+8,y:FLOOR-150,w:84,h:150,terrain:'wind'});gemCandidates.push({x:x+50,y:FLOOR-110});continue}
  ground(x,y,t==='n'?'ice':t==='i'?'water':t==='y'?'belt':'ground')
  if(i>=2&&i<tiles.length-1){items.push({x:x+50,y:y-36,kind:0,got:false});if(i%3===0)gemCandidates.push({x:x+50,y:y-50})}
  if(t==='o'||t==='k'||t==='x'||t==='X'){platforms.push({x:x+2,y:y-100,w:96,h:18,terrain:'ground'});gemCandidates.push({x:x+50,y:y-145})}
  if(t==='j'){platforms.push({x:x+20,y:y-12,w:60,h:12,terrain:'spring'});markers.push({x:x+50,y:y-72,text:'↑'})}
  if(t==='l'){platforms.push({x:x+3,y:FLOOR-45,w:94,h:16,terrain:'lift',offset:i*.4});gemCandidates.push({x:x+50,y:FLOOR-150})}
  if(t==='t'||t==='s'){platforms.push({x:x+24,y:y-15,w:52,h:15,terrain:'spike',offset:t==='t'?i*.43:-1});if(t==='t')markers.push({x:x+50,y:y-95,text:'!'})}
  if(t==='k'){keys++;items.push({x:x+50,y:y-138,kind:3,got:false})}
  if(t==='q'){switches++;platforms.push({x:x+20,y:y-10,w:60,h:10,terrain:'plate',group:switches})}
  if(t==='d')platforms.push({x:x+42,y:y-180,w:24,h:180,terrain:'gate'})
  if(t==='p'){checkpoints.push({x:x+50,y});items.push({x:x+70,y:y-32,kind:2,got:false})}
  if(t==='x'||t==='X')items.push({x:x+50,y:y-130,kind:t==='X'?9:4,got:false})
  if(t==='B'||t==='D')platforms.push({x:x+23,y:y-112,w:54,h:44,terrain:t==='B'?'bonus':'breakable',group:(i+world)%4})
 if(t==='E'){for(let j=0;j<5;j++)items.push({x:x+8+j*21,y:y-47-Math.sin(j/4*Math.PI)*54,kind:0,got:false})}
 if('MVHF'.includes(t))items.push({x:x+50,y:y-43,kind:{M:5,V:6,H:7,F:8}[t]!,got:false})
 if(t==='N'||t==='L'){const names=['Луми','Коко','Зефир','Снежок','Киви','Искра','Астра'];npcs.push({x:x+55,y,name:names[world],message:t==='L'?'Спасибо, что нашёл меня!':'Впереди — '+(i<part1.length?route.name:second.name)+'. Следи за подсказками!',seen:false,rescue:t==='L'})}
 if('CSPA'.includes(t)){const variant=t==='C'?'charge':t==='S'?'shell':t==='P'?'plant':'boulder';enemies.push({x:x+50,y,home:x+50,baseY:y,hp:variant==='shell'?2:1,max:variant==='shell'?2:1,phase:i*.7,boss:false,kind:'walk',variant,lastHit:-10,mandatory:false})}
 if('ehrw'.includes(t)){const kind=t==='e'?'walk':t==='h'?'hop':t==='r'?'turret':'fly';enemies.push({x:x+50,y:kind==='fly'?y-85:y,home:x+50,baseY:y,hp:kind==='turret'?2:1,max:kind==='turret'?2:1,phase:i*.7,boss:false,kind,lastHit:-10,mandatory:route.mission==='arena'})}
 }
 const end=(tiles.length-1)*TILE+55
 if(route.mission==='boss'){const x=end-410;enemies.push({x,y:FLOOR,home:x,baseY:FLOOR,hp:4+world,max:4+world,phase:0,boss:true,kind:'boss',lastHit:-10})}
 // Gems are spread across the route, preferring higher and optional paths.
 for(const fraction of [.24,.53,.78]){const goal=end*fraction;const p=gemCandidates.filter(v=>!items.some(i=>i.kind===1&&Math.abs(i.x-v.x)<90)).sort((a,b)=>Math.abs(a.x-goal)-Math.abs(b.x-goal))[0];if(p)items.push({...p,kind:1,got:false});else {const p=platforms.filter(v=>v.h>50&&!items.some(i=>i.kind===1&&Math.abs(i.x-(v.x+v.w/2))<65)).sort((a,b)=>Math.abs(a.x+a.w/2-goal)-Math.abs(b.x+b.w/2-goal))[0];items.push({x:p?p.x+p.w/2:goal,y:p?p.y-55:FLOOR-60,kind:1,got:false})}}
 return {route,chapters,npcs,platforms,enemies,items,end,keys,switches,checkpoints,markers}
}
export function platformPose(p:IslandPlatform,t:number){
 const offset=p.offset||0
 if(p.terrain==='ferry')return {x:p.x+Math.sin(t*1.35+offset)*72,y:p.y}
 if(p.terrain==='lift')return {x:p.x,y:p.y-(.5+.5*Math.sin(t*1.6+offset))*115}
 return {x:p.x,y:p.y}
}
export function spikeActive(p:IslandPlatform,t:number){return p.offset===-1||((t+(p.offset||0))%2.8)>1.65}
