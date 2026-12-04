import {useEffect,useState} from 'react'
import {MECH_MODELS} from '../MiroMech'
import {MIRO_CATALOG,type Wardrobe} from '../miroWardrobe'
export function ArcadeRobot({look,walking=false}:{look:Wardrobe;walking?:boolean}){
 const [failed,setFailed]=useState(false),name=MIRO_CATALOG.find(x=>x.id===look.skin)?.label||look.skin
 useEffect(()=>setFailed(false),[look.skin])
 const base=import.meta.env.BASE_URL,mech=MECH_MODELS[look.skin]
 if(failed)return mech?<img className="arcade-original-model" src={base+'miro/mechs/'+mech+'.jpg'} alt={name} data-miro-skin={look.skin}/>:<span className="arcade-model-unavailable" role="img" aria-label={name}>{name}</span>
 return <span className={'arcade-real-robot'+(walking?' walking':'')} role="img" aria-label={name} data-miro-skin={look.skin}><img src={base+'miro/arcade/'+encodeURIComponent(look.skin)+'.png'} alt="" draggable={false} onError={()=>setFailed(true)}/></span>
}
