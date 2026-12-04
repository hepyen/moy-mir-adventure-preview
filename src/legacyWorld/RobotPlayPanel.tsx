import {ArcadeWallet,useArcadeWallet} from './runner/ArcadeWallet'
import {Component,useEffect,useState,useRef,type ReactNode} from 'react'
import {MECH_MODELS} from './MiroMech'
import {MIRO_CATALOG,DEFAULT_WARDROBE,useMiroWardrobe} from './miroWardrobe'
import {activeMechLook,ownedMechLooks} from './MiroModel'
import {useContext} from 'react'
import {RoomCloudContext} from './RoomCloudContext'
import './runner/runner.css'
import {GAMES,type ArcadeId} from './runner/arcadeEngine'
import {RobotArcade as Arcade} from './runner/RobotArcade'
import {RobotRunner as Runner} from './runner/RobotRunner'
import {CrystalRaid} from './runner/CrystalRaid'
class ArcadeBoundary extends Component<{children:ReactNode;onClose:()=>void},{error:string}>{state={error:''};static getDerivedStateFromError(e:Error){return {error:e.message||'Ошибка запуска'}};componentDidCatch(e:Error){console.error('Arcade launch',e)}render(){return this.state.error?<div className="arcade-launch-error" role="alert"><strong>Не удалось открыть игру</strong><small>{this.state.error}</small><button onClick={this.props.onClose}>Вернуться в гараж</button></div>:this.props.children}}
export function RobotPlayPanel({userId,worldNumber,soundEnabled}:{userId:string;worldNumber:number;soundEnabled:boolean}){
 const scope=useContext(RoomCloudContext),store=useMiroWardrobe(),[open,setOpen]=useState<'runner'|ArcadeId|'raid'|null>(null),[choices,setChoices]=useState<Record<string,string>>(()=>{try{return JSON.parse(localStorage.getItem("moymir-arcade-hero:"+userId)||"{}")||{}}catch{return {}}})
 const wallet=useArcadeWallet(userId),openingEpoch=useRef(0)
 useEffect(()=>{if(open&&!wallet.parent&&(wallet.data.pending||openingEpoch.current!==wallet.data.epoch))setOpen(null)},[wallet.data.epoch,wallet.data.pending,open,wallet.parent])
 const skins=MIRO_CATALOG.filter(i=>i.id in MECH_MODELS&&store.wardrobe.owned.includes(i.id))
 const look=activeMechLook(store.wardrobe)||store.wardrobe
 let savedLooks:Record<string,typeof store.wardrobe>={};try{savedLooks=JSON.parse(localStorage.getItem('moymir-mech-looks:'+scope?.family+':'+scope?.child)||'{}')||{}}catch{}
 const mechs=ownedMechLooks(store.wardrobe,savedLooks),otherSkins=MIRO_CATALOG.filter(i=>i.id.startsWith('skin-')&&!MECH_MODELS[i.id]&&(i.id==='skin-classic'||store.wardrobe.owned.includes(i.id)||store.wardrobe.skin===i.id));
 const owned=[...mechs,...otherSkins.map(i=>i.id===store.wardrobe.skin?store.wardrobe:{...DEFAULT_WARDROBE,skin:i.id,owned:store.wardrobe.owned})];
 const lookFor=(id:string)=>owned.find(w=>w.skin===choices[id])||look
 const useRobot=(id:string)=>id!=='orbit'&&choices[id]!=='hero'&&choices[id]!==''
 const heroName=(id:string)=>MIRO_CATALOG.find(i=>i.id===lookFor(id).skin)?.label.split(' · ')[0]||'Миро'
 function selectHero(id:string,value:string){setChoices(prev=>{const next={...prev,[id]:value};try{localStorage.setItem("moymir-arcade-hero:"+userId,JSON.stringify(next))}catch{}return next})}
 const label=MIRO_CATALOG.find(i=>i.id===look.skin)?.label||'Миро'
 if(!store.ready)return null
 return <section className="robot-play-panel" aria-label="Мои роботы"><div className="robot-play-head"><div><small>МОЙ ГАРАЖ</small><strong>{label}</strong></div><span>{skins.length} мехов</span></div>
 {skins.length>0&&<div className="robot-play-skins">{skins.map(i=><button type="button" key={i.id} disabled={store.parent||store.busy} aria-pressed={look.skin===i.id} onClick={()=>{if(store.wardrobe.skin!==i.id)void store.equip(i,false)}}><img src={import.meta.env.BASE_URL+'miro/mechs/'+MECH_MODELS[i.id]+'.jpg'} alt=""/><span>{i.label.split(' · ')[0]}</span><small>{look.skin===i.id?'✓ Активен':'Выбрать'}</small></button>)}</div>}
 <div className="arcade-menu"><strong>🎮 Аркады</strong><ArcadeWallet wallet={wallet} userId={userId}/><small>У каждой игры свой герой. Купленные роботы остаются в гараже; для четырёх игр можно выбрать своего героя или любой доступный костюм.</small>{GAMES.map(g=><div className="arcade-game-row" key={g.id}><button disabled={store.busy||(!wallet.parent&&(!wallet.ready||!!wallet.data.pending))} onClick={()=>{openingEpoch.current=wallet.data.epoch;setOpen(g.id)}}><span className="arcade-menu-icon">{g.icon}</span><span><b>{g.name}</b><small>{g.desc}</small><small>Герой: {useRobot(g.id)?heroName(g.id):g.robot}</small></span><b>▶</b></button>{g.id!=='orbit'&&owned.length>0&&<label className="arcade-character-choice">Выбрать героя<select aria-label={'Герой: '+g.name} value={choices[g.id]===''||choices[g.id]==='hero'?'hero':owned.some(w=>w.skin===choices[g.id])?choices[g.id]:'garage'} onChange={e=>selectHero(g.id,e.target.value)}><option value="garage">Активный робот · {label.split(' · ')[0]}</option><option value="hero">{g.robot}</option>{owned.map(w=><option key={w.skin} value={w.skin}>{MIRO_CATALOG.find(i=>i.id===w.skin)?.label.split(' · ')[0]||w.skin}</option>)}</select></label>}</div>)}<div className="arcade-game-row"><button disabled={store.busy||(!wallet.parent&&(!wallet.ready||!!wallet.data.pending))} onClick={()=>{openingEpoch.current=wallet.data.epoch;setOpen('raid')}}><span className="arcade-menu-icon">💎</span><span><b>Кристальный рейд</b><small>Экспедиция · груз, преследование и выбор модернизаций</small><small>Тренировочная игра · локальный рекорд</small></span><b>▶</b></button></div></div>
 {store.notice&&!store.busy&&store.notice.startsWith('Не удалось')&&<small role="alert">{store.notice}</small>}
 {open&&<ArcadeBoundary key={open} onClose={()=>setOpen(null)}>{open==='raid'?<CrystalRaid userId={userId} soundEnabled={soundEnabled} saveEpoch={openingEpoch.current} preview={wallet.parent} onClose={()=>setOpen(null)}/>:open==='runner'?<Runner look={lookFor("runner")} useRobot={useRobot("runner")} userId={userId} saveEpoch={openingEpoch.current} preview={wallet.parent} worldNumber={worldNumber} soundEnabled={soundEnabled} onScore={(id,n)=>wallet.submit('runner',id,n,openingEpoch.current)} onClose={()=>setOpen(null)}/>:<Arcade game={open} look={lookFor(open)} useRobot={useRobot(open)} userId={userId} saveEpoch={openingEpoch.current} preview={wallet.parent} soundEnabled={soundEnabled} onScore={(id,n)=>wallet.submit(open,id,n,openingEpoch.current)} onClose={()=>setOpen(null)}/>}</ArcadeBoundary>}</section>
}
