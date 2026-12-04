import type {Game,Upgrade} from './actionEngine'
export const HERO_NAMES={runner:'Белочка Рыжик',maze:'Лисёнок Искра',repair:'Дракончик Пламя',orbit:'Корабль «Комета»',memory:'Котёнок Пиксель'} as const
export function ArcadeHero({game,upgrades=[],superShip=false}:{game:Game|'runner';upgrades?:Upgrade[];superShip?:boolean}){
 const eye=(x:number,y:number)=><><ellipse cx={x} cy={y} rx="5" ry="7" fill="#222634"/><circle cx={x+1.5} cy={y-2} r="1.8" fill="#fff"/></>
 const color=game==='runner'?'#d98238':game==='maze'?'#ed9043':game==='repair'?'#62bf85':'#b4a1dc';
 return <svg viewBox="0 0 120 120" className={'arcade-hero hero-'+game} aria-label={HERO_NAMES[game]} role="img">
 {game==='orbit'?<g stroke="#9cdaf6" strokeWidth="2" strokeLinejoin="round">{superShip&&<><path d="M60 3L85 29 118 68 108 107 84 94 60 113 36 94 12 107 2 68 35 29Z" fill="#e1a94d" stroke="#fff0b5" strokeWidth="2.5"/><path d="M12 80L4 43 29 61 36 93M108 80L116 43 91 61 84 93" fill="#f3d16f" stroke="#ffedac"/></>}<path d="M60 102L49 81H71Z"  fill="#ffb951" stroke="#ffe0a2"/><path d="M60 10L78 45 106 86 77 78 60 90 43 78 14 86 42 45Z" fill={superShip?'#c9a653':'#5689bb'}/><path d="M60 11L73 50 70 76H50L47 50Z" fill="#cee9f3"/><ellipse cx="60" cy="45" rx="9" ry="17" fill="#255585"/><path d="M20 80L36 64 43 77M100 80L84 64 77 77" stroke="#ffbc70" fill="none"/>{upgrades.includes('B')&&<><rect x="37" y="33" width="7" height="32" rx="3" fill="#69e8ff"/><rect x="76" y="33" width="7" height="32" rx="3" fill="#69e8ff"/></>}{upgrades.includes('C')&&<path d="M17 66L5 47 7 82 24 82M103 66L115 47 113 82 96 82" fill="#ffb367"/>}{upgrades.includes('D')&&<path d="M48 87L45 113 60 101 75 113 72 87" fill="#69dcff"/>}{upgrades.includes('E')&&<path d="M55 10H65V31H55Z" fill="#ffb367"/>}{upgrades.includes('F')&&<rect x="55" y="88" width="10" height="21" rx="3" fill="#efb6ff"/>}{upgrades.includes('A')&&<circle cx="60" cy="67" r="5" fill="#7ef6b7"/>}</g>:
 <g stroke={game==='repair'?'#285852':'#62443f'} strokeWidth="2.4" strokeLinejoin="round">
 {game==='runner'?<path className="hero-tail" d="M41 94C1 93 1 43 20 24 48-4 60 41 36 62 22 75 29 85 48 78Z" fill="#d97832"/>:game==='maze'?<><path d="M35 92Q3 86 13 61 24 74 40 77" fill={color}/><path d="M16 65L13 80 28 88" fill="#fff0d6" stroke="none"/></>:game==='repair'?<><path d="M43 81Q20 97 8 79L18 76 8 60 30 68Z" fill="#54ad79"/><path d="M50 63L20 37 25 74 45 80M76 62L107 36 99 72 80 80" fill="#c69be4"/></>:<path d="M80 91Q106 102 101 84" stroke={color} strokeWidth="9" fill="none"/>}
 <ellipse cx="60" cy="84" rx="25" ry="23" fill={color}/><ellipse cx="65" cy="86" rx="15" ry="18" fill={game==='repair'?'#f3d587':'#fff0d6'} stroke="none"/>
 {game==='repair'?<path d="M40 37L43 17 56 33 76 34 89 17 92 41" fill="#f3d587"/>:<><path d="M30 48L30 15 55 35 73 35 98 15 96 53" fill={color}/><path d="M36 22L37 42 48 36M91 22L81 36 91 42" fill="#f0b5a3" stroke="none"/></>}
 <ellipse cx="64" cy="53" rx="34" ry="27" fill={color}/>
 {game==='maze'?<path d="M34 60L61 80 90 60 75 59 61 66 47 59Z" fill="#fff2dc" stroke="none"/>:<ellipse cx="73" cy="67" rx="18" ry="10" fill={game==='repair'?'#92d7a2':'#fff0d6'} stroke="none"/>}
 {eye(52,50)}{eye(78,50)}<ellipse cx="67" cy="64" rx="5" ry="3" fill="#33303c"/><path d="M60 70Q67 77 75 70" fill="none"/>
 {game==='maze'&&<path d="M46 81H77L70 98 61 92 52 98Z" fill="#48b7d5"/>}
 {game==='memory'&&<path d="M30 67L14 63M30 73L14 75M94 67L108 63M94 73L108 75" fill="none" strokeLinecap="round"/>}
 <path className="hero-leg" d="M47 98L38 108H57L62 99M70 99L68 108H89L85 98" fill={color}/></g>}
 </svg>
}
