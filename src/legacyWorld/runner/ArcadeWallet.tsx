import {useContext,useEffect,useRef,useState} from 'react'
import {RoomCloudContext} from '../RoomCloudContext'
import {supabase} from '../../lib/supabase'
import {GAMES} from './arcadeEngine'
type Exchange={id:string;points:number;status:string}
type Snapshot={epoch:number;points:number;pending:Exchange|null;last:Exchange|null}
type Claim={id:string;game:string;score:number;epoch:number}
const blank:Snapshot={epoch:0,points:0,pending:null,last:null}
export function useArcadeWallet(userId:string){
 const scope=useContext(RoomCloudContext),key='moymir-arcade-queue:'+scope?.family+':'+scope?.child,epochKey=key+':epoch'
 const [data,setData]=useState<Snapshot>(blank),[ready,setReady]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[queued,setQueued]=useState(0)
 const current=useRef<Snapshot>(blank),flight=useRef(false),active=useRef(false),queue=useRef<Claim[]>([])
 function persist(){try{localStorage.setItem(key,JSON.stringify(queue.current))}catch{}setQueued(queue.current.length)}
 async function refresh(){
  if(!scope||flight.current)return;flight.current=true;
  try{
   const get=async()=>{const {data,error}=await supabase.rpc('moymir_arcade_snapshot',{p_family:scope.family,p_child:scope.child});if(error)throw error;return data as Snapshot}
   let s=await get();if(!active.current)return;
   if(!scope.parent){let previous=0;try{previous=Number(localStorage.getItem(epochKey)||0)}catch{}
    if(s.epoch!==previous){for(const id of ['maze','orbit','repair','memory'])try{localStorage.removeItem('moymir-action-stage:'+userId+':'+id)}catch{}try{localStorage.setItem(epochKey,String(s.epoch))}catch{}if(s.last?.status==='approved')setMessage('Обмен завершён. Монеты зачислены, уровни сброшены, рекорды сохранены.');scope.refresh()}
    queue.current=queue.current.filter(q=>q.epoch===s.epoch);persist();
    if(!s.pending&&queue.current.length){for(const q of [...queue.current]){const {data,error}=await supabase.rpc('moymir_arcade_submit',{p_family:scope.family,p_epoch:q.epoch,p_id:q.id,p_game:q.game,p_score:q.score});if(error)throw error;if(data==='ok'||data==='old_epoch'){queue.current=queue.current.filter(x=>x.id!==q.id||x.score>q.score);persist()}else break} s=await get()}
   }
   if(!active.current)return;current.current=s;setData(s);setReady(true)
  }catch{if(active.current)setMessage('Нет связи с копилкой. Очки сохранены на устройстве до синхронизации.')}finally{flight.current=false}
 }
 useEffect(()=>{active.current=true;setReady(false);setData(blank);current.current=blank;queue.current=[];try{const q=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(q))queue.current=q}catch{}setQueued(queue.current.length);void refresh();const t=setInterval(()=>void refresh(),5000);return()=>{active.current=false;clearInterval(t)}},[key,scope?.parent])
 function submit(game:string,id:string,n:number,startedEpoch:number){if(!scope||scope.parent||startedEpoch!==current.current.epoch||current.current.pending||!Number.isFinite(n)||n<=0)return;const score=Math.min(150000,Math.floor(n)),epoch=startedEpoch;const existing=queue.current.find(q=>q.id===id);if(existing)existing.score=Math.max(existing.score,score);else queue.current.push({id,game,score,epoch});persist();void refresh()}
 async function exchange(){if(!scope||scope.parent||busy||!ready||data.pending||data.points<20000||queue.current.length)return;setBusy(true);try{const {error}=await supabase.rpc('moymir_arcade_request',{p_family:scope.family});if(error)throw error;setMessage('Запрос отправлен родителю. После подтверждения монеты поступят на баланс.');await refresh()}catch{setMessage('Не удалось отправить запрос. Повтори попытку.')}finally{setBusy(false)}}
 async function review(approve:boolean){if(!scope?.parent||!data.pending||busy)return;setBusy(true);try{const {error}=await supabase.rpc('moymir_arcade_review',{p_family:scope.family,p_request:data.pending.id,p_approve:approve});if(error)throw error;scope.refresh();setMessage(approve?'Обмен подтверждён. Монеты зачислены.':'Запрос отклонён. Очки остаются в копилке.');await refresh()}catch{setMessage('Не удалось сохранить решение. Повтори попытку.')}finally{setBusy(false)}}
 return {data,ready,busy,message,queued,parent:!!scope?.parent,submit,exchange,review,refresh}
}
export function ArcadeWallet({wallet:w,userId}:{wallet:ReturnType<typeof useArcadeWallet>;userId:string}){
 const n=w.data.points,coins=Math.floor(n/1000)
 return <div className="arcade-wallet"><div className="arcade-wallet-top"><div><small>АРКАДНАЯ КОПИЛКА</small><strong>{n.toLocaleString('ru-RU')} <small>очков</small></strong></div><b>🪙 {coins} монет</b></div><div className="arcade-wallet-progress"><div style={{width:Math.min(100,n/20000*100)+'%'}}/></div><small>1 000 очков = 1 монета мира · минимум 20 000 очков</small>{!w.ready&&<small>Подключение к копилке…</small>}{w.queued>0&&<small>Ожидают синхронизации: {w.queued} результатов</small>}
 {w.data.pending?<div className="arcade-wallet-pending"><b>Обмен {w.data.pending.points.toLocaleString('ru-RU')} очков → {w.data.pending.points/1000} монет</b>{w.parent?<div><button disabled={w.busy} onClick={()=>void w.review(true)}>Подтвердить</button><button disabled={w.busy} onClick={()=>void w.review(false)}>Отклонить</button></div>:<small>Ожидает подтверждения родителя. Новые игры доступны после решения.</small>}</div>:!w.parent&&<button disabled={!w.ready||w.busy||n<20000||w.queued>0} onClick={()=>void w.exchange()}>{n>=20000?'Обменять на '+coins+' монет':'До обмена: '+Math.max(0,20000-n).toLocaleString('ru-RU')+' очков'}</button>}
 {w.message&&<small role="status">{w.message}</small>}<small>После обмена уровни начинаются заново, рекорды остаются. Остаток менее 1 000 очков сохраняется.</small>
 {!w.parent&&<details><summary>Личные рекорды</summary>{GAMES.map(g=>{let best=0;try{best=Number(localStorage.getItem(g.id==='runner'?'moymir-runner-v3:'+userId:'moymir-action-v3:'+userId+':'+g.id))||0}catch{}return <div className="arcade-record-row" key={g.id}><span>{g.name}</span><b>{best.toLocaleString('ru-RU')}</b></div>})}</details>}
 </div>
}
