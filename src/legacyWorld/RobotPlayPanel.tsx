import {lazy,Suspense,useState} from 'react'
import {MECH_MODELS} from './MiroMech'
import {MIRO_CATALOG,useMiroWardrobe} from './miroWardrobe'
import {activeMechLook} from './MiroModel'
import './runner/runner.css'
const Runner=lazy(()=>import('./runner/RobotRunner').then(m=>({default:m.RobotRunner})))
export function RobotPlayPanel({userId,worldNumber,soundEnabled}:{userId:string;worldNumber:number;soundEnabled:boolean}){
 const store=useMiroWardrobe(),[open,setOpen]=useState(false)
 const skins=MIRO_CATALOG.filter(i=>i.id in MECH_MODELS&&store.wardrobe.owned.includes(i.id))
 const look=activeMechLook(store.wardrobe)||store.wardrobe
 const label=MIRO_CATALOG.find(i=>i.id===look.skin)?.label||'Миро'
 if(!store.ready)return null
 return <section className="robot-play-panel" aria-label="Мои роботы"><div className="robot-play-head"><div><small>МОЙ ГАРАЖ</small><strong>{label}</strong></div><span>{skins.length} мехов</span></div>
 {skins.length>0&&<div className="robot-play-skins">{skins.map(i=><button type="button" key={i.id} disabled={store.parent||store.busy} aria-pressed={look.skin===i.id} onClick={()=>{if(store.wardrobe.skin!==i.id)void store.equip(i,false)}}><img src={import.meta.env.BASE_URL+'miro/mechs/'+MECH_MODELS[i.id]+'.jpg'} alt=""/><span>{i.label.split(' · ')[0]}</span><small>{look.skin===i.id?'✓ Активен':'Выбрать'}</small></button>)}</div>}
 <div className="robot-play-bottom"><div><strong>⚡ Миро: Энергорывок</strong><small>90 секунд · 3 жизни · монеты и прыжки</small></div><button type="button" onClick={()=>setOpen(true)} disabled={store.busy}>{store.parent?'Посмотреть':'Играть'} ▶</button></div>
 {store.notice&&!store.busy&&store.notice.startsWith('Не удалось')&&<small role="alert">{store.notice}</small>}
 {open&&<Suspense fallback={<p>Загружаем трассу…</p>}><Runner look={look} userId={userId} worldNumber={worldNumber} soundEnabled={soundEnabled} onClose={()=>setOpen(false)}/></Suspense>}</section>
}
