import {ArcadeSound} from './arcadeSound'
import {Component,Suspense,useEffect,useRef,useState,type ReactNode,type PointerEvent} from 'react'
import {createPortal} from 'react-dom'
import {Canvas} from '@react-three/fiber'
import {MiroModel} from '../MiroModel'
import {MiroCostumeAvatar} from '../MiroWorkshop'
import {MIRO_CATALOG,type Wardrobe} from '../miroWardrobe'
import {stages,stageName,dimensions,cameraX,createStage,tick,emptyInput,type State,type Game,type Point} from './actionEngine'
import {POWERS,powerOrder,type Power} from './actionPower'
import {beginGesture,moveGesture,isTap,type Gesture} from './touchControl'
import {drawAction} from './actionArt'
export const ACTION_INFO={
 maze:{title:'Станция «Вектор»',subtitle:'Разведка и спасение',desc:'Веди пальцем по коридорам или коснись нужной точки. Двойное касание включает фазу на 3 секунды. Собери батареи и найди выход. Уворачивайся от рикошетов охранников.',goal:'Батареи',action:'Жёлтый сигнал — скоро выстрел. Каждые 3 батареи заряжают фазу.',theme:'#79efbc'},
 orbit:{title:'Орбитальный патруль',subtitle:'Космическое путешествие',desc:'Веди робота пальцем по экрану; он летит чуть выше пальца. Собирай кристаллы и светящиеся бонусы: щит, магнит, импульс, замедление и ремонт.',goal:'Кристаллы',action:'Кристаллы подряд дают комбо. Опасное сближение с астероидом: +30 очков.',theme:'#83d9ff'},
 repair:{title:'Побег с фабрики',subtitle:'Платформенное приключение',desc:'Веди палец влево или вправо, удерживай для бега. Свайп вверх или короткое касание — прыжок; второй свайп в воздухе — двойной прыжок. Собери все чипы, остерегайся механизмов и доберись до выхода в конце фабрики.',goal:'Чипы',action:'Каждые 3 чипа дают щит на 5 секунд. Контрольные точки сохраняются.',theme:'#ffd08a'},
 memory:{title:'Энергетический прорыв',subtitle:'Аркада с шаром',desc:'Веди пальцем влево и вправо по полю. Первое касание запускает шар. Отражай его платформой. Разбей все блоки. Лови падающие усиления. Каждые 8 блоков расширяют платформу, каждые 14 дают страховочную сетку.',goal:'Блоки',action:'Разбивай блоки сериями и лови падающие усиления.',theme:'#b9b8ff'}
} as const
type Phase='ready'|'playing'|'paused'|'next'|'lost'|'won'
type HUD={level:number;lives:number;score:number;collected:number;total:number;time:number;limit:number;launched:boolean;wide:number;combo:number;comboTime:number;message:string;bonus:Record<Power,number>;bonusNotice:string;noticeTime:number;dashCooldown:number;dashTime:number}
const read=(s:State):HUD=>({level:s.level,lives:s.lives,score:s.score,collected:s.collected,total:s.total,time:s.time,limit:s.limit,launched:s.launched,wide:s.wide,combo:s.combo,comboTime:s.comboTime,message:s.message,bonus:{...s.bonus},bonusNotice:s.bonusNotice,noticeTime:s.noticeTime,dashCooldown:s.dashCooldown,dashTime:s.dashTime})
function webgl(){try{const gl=document.createElement('canvas').getContext('webgl2');if(!gl)return false;gl.getExtension('WEBGL_lose_context')?.loseContext();return true}catch{return false}}
class Boundary extends Component<{children:ReactNode;fallback:ReactNode},{failed:boolean}>{state={failed:false};static getDerivedStateFromError(){return {failed:true}}render(){return this.state.failed?this.props.fallback:this.props.children}}
export function RobotArcade({game,look,userId,soundEnabled=true,onClose}:{game:Game;look:Wardrobe;userId:string;soundEnabled?:boolean;onClose:()=>void}){
 const max=stages(game),size=dimensions(game),info=ACTION_INFO[game],key='moymir-action-v3:'+userId+':'+game,saveKey='moymir-action-stage:'+userId+':'+game,model=MIRO_CATALOG.find(i=>i.id===look.skin)?.label.split(' · ')[0]||'Миро'
 const [initialStage]=useState(()=>createStage(game));const sim=useRef(initialStage),input=useRef(emptyInput()),phaseRef=useRef<Phase>('ready'),canvas=useRef<HTMLCanvasElement>(null),avatar=useRef<HTMLDivElement>(null),surface=useRef<HTMLDivElement>(null),audio=useRef(new ArcadeSound(game)),gesture=useRef<Gesture|null>(null),lastTap=useRef(-1000),keys=useRef(new Set<string>())
 const [saved,setSaved]=useState(()=>{try{const v=JSON.parse(localStorage.getItem(saveKey)||'null');return v&&Number.isInteger(v.level)&&v.level>=2&&v.level<=max&&Number.isFinite(v.score)&&v.score>=0?{level:v.level,score:v.score}:null}catch{return null}});
 const [phase,setPhase]=useState<Phase>('ready'),[hud,setHud]=useState(()=>read(sim.current)),[has3D]=useState(webgl),[best,setBest]=useState(()=>{try{return Number(localStorage.getItem(key))||0}catch{return 0}})
 function change(p:Phase){phaseRef.current=p;input.current=emptyInput();keys.current.clear();gesture.current=null;lastTap.current=-1000;setPhase(p)}

 function checkpoint(s:State){if(s.stageDone){const value=s.level<max?{level:s.level+1,score:s.score}:null;setSaved(value);try{if(value)localStorage.setItem(saveKey,JSON.stringify(value));else localStorage.removeItem(saveKey)}catch{}}}
 function record(n:number){setBest(old=>{const b=Math.max(old,n);try{localStorage.setItem(key,String(b))}catch{}return b})}
 function start(next=false,resume=false){const prev=sim.current;const level=next?prev.level+1:resume&&saved?saved.level:1;sim.current=createStage(game,level,next?Math.min(3,prev.lives+1):3,next?prev.score:resume&&saved?saved.score:0);setHud(read(sim.current));audio.current.unlock(soundEnabled);change('playing');audio.current.play('start')}
 function pause(){if(phaseRef.current==='playing')change('paused');else if(phaseRef.current==='paused')change('playing')}
 function press(action:'jump'|'action'){if(phaseRef.current==='playing'){input.current[action]=true}}
 function updateAxis(){const k=keys.current;input.current.x=Number(k.has('right'))-Number(k.has('left'));input.current.y=Number(k.has('down'))-Number(k.has('up'))}
 function release(k:string){keys.current.delete(k);updateAxis()}
 function coords(e:PointerEvent<HTMLDivElement>):Point{const r=e.currentTarget.getBoundingClientRect();return {x:(e.clientX-r.left)/r.width*size.w,y:(e.clientY-r.top)/r.height*size.h}}
 function drag(e:PointerEvent<HTMLDivElement>){
  if(phaseRef.current!=='playing'||gesture.current)return;e.preventDefault();const p=coords(e),s=sim.current;
  gesture.current=beginGesture(e.pointerId,p,{...s.player},performance.now());e.currentTarget.setPointerCapture(e.pointerId);
  if(game==='memory'){input.current.target={x:p.x,y:0};if(!s.launched)input.current.action=true}
  else if(game==='orbit'){input.current.target={x:p.x,y:p.y-42}}
  else if(game==='maze'){input.current.target=null;input.current.route=true}
  else if(game==='repair'){input.current.x=0;input.current.target=null}
 }
 function dragMove(e:PointerEvent<HTMLDivElement>){
  const g=gesture.current;if(!g||g.id!==e.pointerId||phaseRef.current!=='playing')return;e.preventDefault();const p=coords(e),m=moveGesture(g,p);
  if(game==='repair'){input.current.x=m.axis;if(m.jump)press('jump')}
  else if(game==='maze'){input.current.route=true;input.current.target={x:g.origin.x+m.dx,y:g.origin.y+m.dy}}
  else if(game==='orbit'){input.current.target={x:p.x,y:p.y-42}}
  else input.current.target={x:p.x,y:0}
 }
 function endDrag(e:PointerEvent<HTMLDivElement>,cancel=false){
  const g=gesture.current;if(!g||g.id!==e.pointerId)return;gesture.current=null;
  const now=performance.now(),tap=!cancel&&isTap(g,now);
  if(game==='maze'&&!tap)lastTap.current=-1000;
  if(game==='maze'&&tap){if(now-lastTap.current<320){press('action');lastTap.current=-1000}else{input.current.target=coords(e);lastTap.current=now}}
  else if(game==='repair'&&tap){press('jump')}
  if(game!=='maze'||cancel||!tap)input.current.target=null;
  input.current.x=0;input.current.y=0; if(cancel){input.current.jump=false;input.current.action=false}
 }
 useEffect(()=>{audio.current.setEnabled(soundEnabled)},[soundEnabled])
 useEffect(()=>{const body=document.body,prev=body.style.overflow;body.style.overflow='hidden';body.classList.add('miro-workshop-active');window.dispatchEvent(new Event('moymir-workshop-visibility'));return()=>{body.style.overflow=prev;body.classList.remove('miro-workshop-active');window.dispatchEvent(new Event('moymir-workshop-visibility'));audio.current.close()}},[])
 useEffect(()=>{const map:Record<string,string>={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',KeyA:'left',KeyD:'right',KeyW:'up',KeyS:'down'};const down=(e:KeyboardEvent)=>{if(e.code==='Escape'){e.preventDefault();pause();return}if(phaseRef.current!=='playing')return;if(map[e.code]){e.preventDefault();keys.current.add(map[e.code]);updateAxis()}if(e.code==='Space'){e.preventDefault();if(!e.repeat)press(game==='memory'||game==='maze'?'action':'jump')}};const up=(e:KeyboardEvent)=>{if(map[e.code])release(map[e.code])};const hide=()=>{if(document.hidden&&phaseRef.current==='playing')change('paused')};const blur=()=>{if(phaseRef.current==='playing')change('paused')};window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',blur);document.addEventListener('visibilitychange',hide);return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',hide)}},[game])
 useEffect(()=>{let frame=0,last=0,ui=0,acc=0;const loop=(now:number)=>{const s=sim.current;const delta=last?Math.min(.08,(now-last)/1000):0;last=now;if(phaseRef.current==='playing'){acc+=delta;while(acc>=1/120){tick(s,1/120,input.current);input.current.jump=false;input.current.action=false;acc-=1/120}for(const e of s.events.splice(0))audio.current.play(e);audio.current.ambience(true,s.level);if(s.lost||s.stageDone){record(s.score);checkpoint(s);setHud(read(s));change(s.lost?'lost':s.level>=max?'won':'next');if(s.lost)audio.current.play('lose')}else if(now-ui>80){setHud(read(s));ui=now}}else{acc=0;audio.current.ambience(false,s.level)}const ctx=canvas.current?.getContext('2d');if(ctx)drawAction(ctx,s);if(avatar.current){avatar.current.style.left=(s.player.x-cameraX(s))/s.width*100+'%';avatar.current.style.top=s.player.y/s.height*100+'%';avatar.current.style.opacity=s.invuln>0&&Math.floor(s.time*10)%2===0?'.4':'1'}frame=requestAnimationFrame(loop)};frame=requestAnimationFrame(loop);return()=>cancelAnimationFrame(frame)},[game,key,soundEnabled])
 const fallback=<MiroCostumeAvatar look={look}/>
 return createPortal(<div className="robot-runner action-modal" role="dialog" aria-modal="true" aria-label={info.title} style={{'--arcade-accent':info.theme} as React.CSSProperties}><div className="action-shell"><header className="action-header"><div><small>{info.subtitle.toUpperCase()} · {model}</small><h2>{info.title}</h2></div><div className="action-header-buttons"><button onClick={pause} disabled={phase!=='playing'&&phase!=='paused'} aria-label="Пауза">Ⅱ</button><button onClick={onClose} aria-label="Закрыть игру">✕</button></div></header>
 <div className="action-hud"><div><small>УРОВЕНЬ</small><b>{hud.level}/{max}</b></div><div><small>ПРОЧНОСТЬ</small><b className="action-hearts">{'♥'.repeat(hud.lives)}<i>{'♡'.repeat(3-hud.lives)}</i></b></div><div><small>{info.goal.toUpperCase()}</small><b>{hud.collected}/{hud.total}</b></div><div><small>СЧЁТ</small><b>{hud.score}</b></div>{hud.limit>0&&<div><small>ВРЕМЯ</small><b>{Math.max(0,Math.ceil(hud.limit-hud.time))}с</b></div>}</div>
 <div className="action-stage-label"><b>{stageName(game,hud.level)}</b><span>{hud.noticeTime>0?hud.bonusNotice:(game==='orbit'||game==='memory')&&hud.combo>=2?'Серия ×'+hud.combo:game==='maze'&&hud.dashTime>0?'Фаза '+Math.ceil(hud.dashTime)+'с':game==='maze'?'Выход после сбора батарей':'Сектор '+hud.level+' из '+max}</span></div><div className="action-progress"><div style={{width:Math.min(100,hud.collected/Math.max(1,hud.total)*100)+'%'}}/></div>
 <div className={'action-stage mode-'+game} ref={surface} style={{aspectRatio:size.w+'/'+size.h}} onPointerDown={drag} onPointerMove={dragMove} onPointerUp={e=>endDrag(e)} onPointerCancel={e=>endDrag(e,true)} onLostPointerCapture={e=>endDrag(e,true)}>
 <canvas width={size.w} height={size.h} ref={canvas}/><div className="action-avatar" ref={avatar} data-skin={look.skin}>{has3D?<Boundary fallback={fallback}><Canvas camera={{position:game==='maze'?[2,3.8,5.3]:[2,1.9,5.8],fov:25}} gl={{alpha:true,antialias:true}} dpr={[1,1.2]}><ambientLight intensity={1.7}/><directionalLight position={[3,5,4]} intensity={3}/><directionalLight position={[-2,1,-2]} color="#7edaff" intensity={2}/><Suspense fallback={null}><group position={[0,-1.02,0]}><MiroModel look={look} rotation={.45} animate={phase==='playing'} walking={phase==='playing'&&(game==='maze'||game==='repair')}/></group></Suspense></Canvas></Boundary>:fallback}</div>
 {phase!=='playing'&&<div className="action-overlay" onPointerDown={e=>e.stopPropagation()}><small>{phase==='ready'?'МИССИЯ · '+max+' УРОВНЕЙ':phase==='next'?'УРОВЕНЬ ПРОЙДЕН':phase==='won'?'ВСЕ УРОВНИ ПРОЙДЕНЫ':phase==='lost'?'МИССИЯ НЕ ЗАВЕРШЕНА':'ПАУЗА'}</small><h3>{phase==='ready'?info.title:phase==='next'?'Отличная работа!':phase==='won'?'Миссия выполнена!':phase==='lost'?(hud.message||'Попытка окончена'):'Игра приостановлена'}</h3><p>{phase==='ready'?info.desc:phase==='next'?'Следующий уровень сложнее. Восстановится одна жизнь.':phase==='paused'?'Продолжи с того же места.':hud.score+' очков · рекорд '+best}</p><button onClick={()=>phase==='paused'?change('playing'):start(phase==='next',phase==='ready'&&!!saved)}>{phase==='ready'?(saved?'Продолжить · уровень '+saved.level+' ▶':'Играть ▶'):phase==='next'?'Следующий уровень ▶':phase==='paused'?'Продолжить ▶':'Играть снова ↻'}</button>{phase==='ready'&&saved&&<button className="action-restart" onClick={()=>start(false,false)}>Начать с первого уровня</button>}{phase==='lost'&&saved&&<button className="action-restart" onClick={()=>start(false,true)}>Повторить уровень {saved.level}</button>}{phase==='ready'&&game==='orbit'&&<div className="action-legend">{powerOrder.map(k=><span key={k} style={{color:POWERS[k].color}}>{POWERS[k].label}{POWERS[k].duration?' '+POWERS[k].duration+'с':''}</span>)}</div>}</div>}
 </div>
 <div className={'action-bonuses'+(game==='orbit'||game==='memory'?' reserved':'')}>{game==='orbit'&&powerOrder.filter(k=>hud.bonus[k]>0).map(k=><span key={k} style={{color:POWERS[k].color}}>{POWERS[k].label} {Math.ceil(hud.bonus[k])}с</span>)}{game==='repair'&&hud.bonus.shield>0&&<span>Щит {Math.ceil(hud.bonus.shield)}с</span>}{game==='memory'&&hud.bonus.shield>0&&<span>Сетка {Math.ceil(hud.bonus.shield)}с</span>}{game==='memory'&&hud.bonus.slow>0&&<span>Медленный шар {Math.ceil(hud.bonus.slow)}с</span>}</div><div className="action-hint">{game==='memory'&&!hud.launched&&phase==='playing'?'Коснись поля, чтобы запустить шар':info.action}{hud.wide>0?' · Широкая платформа!':''}</div>
 {phase==='playing'&&<div className="gesture-guide"><span>{game==='maze'?'☝ Веди палец · двойное касание = фаза':game==='orbit'?'☝ Веди пальцем по полю':game==='repair'?'↔ Удерживай свайп для бега · ↑ прыжок':'↔ Веди палец по экрану · касание = пуск'}</span>{game==='maze'&&<b>{hud.dashCooldown>0?'Фаза через '+Math.ceil(hud.dashCooldown)+'с':'Фаза готова'}</b>}</div>}
 <footer className="action-footer"><span>Рекорд: {best}</span><span>{max} уровней · без семейных баллов</span></footer>
 </div></div>,document.body)
}
