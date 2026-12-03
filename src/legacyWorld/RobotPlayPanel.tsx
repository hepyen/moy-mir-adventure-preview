import {ArcadeWallet,useArcadeWallet} from './runner/ArcadeWallet'
import {Component,useEffect,useState,useRef,type ReactNode} from 'react'
import {MECH_MODELS} from './MiroMech'
import {MIRO_CATALOG,useMiroWardrobe} from './miroWardrobe'
import {activeMechLook,ownedMechLooks} from './MiroModel'
import './runner/runner.css'
import {GAMES,type ArcadeId} from './runner/arcadeEngine'
import {RobotArcade as Arcade} from './runner/RobotArcade'
import {RobotRunner as Runner} from './runner/RobotRunner'
class ArcadeBoundary extends Component<{children:ReactNode;onClose:()=>void},{error:string}>{state={error:''};static getDerivedStateFromError(e:Error){return {error:e.message||'Ошибка запуска'}};componentDidCatch(e:Error){console.error('Arcade launch',e)}render(){return this.state.error?<div className="arcade-launch-error" role="alert"><strong>Не удалось открыть игру</strong><small>{this.state.error}</small><button onClick={this.props.onClose}>Вернуться в гараж</button></div>:this.props.children}}
export function RobotPlayPanel({userId,worldNumber,soundEnabled}:{userId:string;worldNumber:number;soundEnabled:boolean}){
 const store=useMiroWardrobe(),[open,setOpen]=useState<'runner'|ArcadeId|null>(null),[useActive,setUseActive]=useState(false)
 const wallet=useArcadeWallet(userId),openingEpoch=useRef(0)
 useEffect(()=>{if(open&&!wallet.parent&&(wallet.data.pending||openingEpoch.current!==wallet.data.epoch))setOpen(null)},[wallet.data.epoch,wallet.data.pending,open,wallet.parent])
 const skins=MIRO_CATALOG.filter(i=>i.id in MECH_MODELS&&store.wardrobe.owned.includes(i.id))
 const look=activeMechLook(store.wardrobe)||store.wardrobe
 const suggested:Record<string,string>={maze:'skin-vector',orbit:'skin-sentinel',repair:'skin-titan',memory:'skin-atlas'}
 const lookFor=(id:string)=>useActive||id==='runner'?look:ownedMechLooks(store.wardrobe).find(w=>w.skin===suggested[id])||look
 const nameFor=(id:string)=>MIRO_CATALOG.find(i=>i.id===lookFor(id).skin)?.label.split(' · ')[0]||'Миро'
 const label=MIRO_CATALOG.find(i=>i.id===look.skin)?.label||'Миро'
 if(!store.ready)return null
 return <section className="robot-play-panel" aria-label="Мои роботы"><div className="robot-play-head"><div><small>МОЙ ГАРАЖ</small><strong>{label}</strong></div><span>{skins.length} мехов</span></div>
 {skins.length>0&&<div className="robot-play-skins">{skins.map(i=><button type="button" key={i.id} disabled={store.parent||store.busy} aria-pressed={look.skin===i.id} onClick={()=>{if(store.wardrobe.skin!==i.id)void store.equip(i,false)}}><img src={import.meta.env.BASE_URL+'miro/mechs/'+MECH_MODELS[i.id]+'.jpg'} alt=""/><span>{i.label.split(' · ')[0]}</span><small>{look.skin===i.id?'✓ Активен':'Выбрать'}</small></button>)}</div>}
 <div className="arcade-menu"><strong>🎮 Аркада роботов</strong><ArcadeWallet wallet={wallet} userId={userId}/><label className="arcade-robot-choice"><input type="checkbox" checked={useActive} onChange={e=>setUseActive(e.target.checked)}/> Во всех играх использовать активного робота</label>{GAMES.map(g=><button key={g.id} disabled={store.busy||(!wallet.parent&&(!wallet.ready||!!wallet.data.pending))} onClick={()=>{openingEpoch.current=wallet.data.epoch;setOpen(g.id)}}><span className="arcade-menu-icon">{g.icon}</span><span><b>{g.name}</b><small>{g.desc}</small><small>Робот: {nameFor(g.id)}</small></span><b>▶</b></button>)}</div>
 {store.notice&&!store.busy&&store.notice.startsWith('Не удалось')&&<small role="alert">{store.notice}</small>}
 {open&&<ArcadeBoundary key={open} onClose={()=>setOpen(null)}>{open==='runner'?<Runner look={look} userId={userId} worldNumber={worldNumber} soundEnabled={soundEnabled} onScore={(id,n)=>wallet.submit('runner',id,n,openingEpoch.current)} onClose={()=>setOpen(null)}/>:<Arcade game={open} look={lookFor(open)} userId={userId} soundEnabled={soundEnabled} onScore={(id,n)=>wallet.submit(open,id,n,openingEpoch.current)} onClose={()=>setOpen(null)}/>}</ArcadeBoundary>}</section>
}
