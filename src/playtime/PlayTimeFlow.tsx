import {Capacitor,registerPlugin} from '@capacitor/core';
import {useEffect,useRef,useState} from 'react';
import {supabase} from '../lib/supabase';
import type {useFamilyCloud} from '../lib/useFamilyCloud';
import {schedulePlayAlarm,type Session} from './PlayTimeBank';
import {penaltyFor} from './playPenalty';

type AlarmEvent={session:string;shownAt:number;confirmedAt:number;penaltyEnabled?:boolean};
const native=registerPlugin<{
 setPlayTimeOwner(p:{child:string}):Promise<void>;
 playTimeEvents():Promise<{events:AlarmEvent[]}>;
 markPlayTimeEndShown(p:{session:string}):Promise<void>;
 acknowledgePlayTime(p:{session:string}):Promise<void>;
 cancelPlayTime(p:{session:string}):Promise<void>;
 markPlayTimePending(p:{session:string}):Promise<void>;
 forgetPlayTimeEvent(p:{session:string}):Promise<void>;
}>('MiroAlarm');
type Cloud=ReturnType<typeof useFamilyCloud>;

export function PlayTimeFlow({cloud}:{cloud:Cloud}){
 const enabled=cloud.role==='child'&&Capacitor.getPlatform()==='android'&&Capacitor.isPluginAvailable('MiroAlarm');
 const [end,setEnd]=useState<AlarmEvent|null>(null);
 const [now,setNow]=useState(Date.now);
 const [message,setMessage]=useState('');
 const [warningDismissed,setWarningDismissed]=useState('');
 const current=useRef<{session:Session;deadline:number}|null>(null);
 const attempted=useRef('');
 const settling=useRef(false);
 useEffect(()=>{
  if(Capacitor.getPlatform()!=='android'||!Capacitor.isPluginAvailable('MiroAlarm'))return;
  void native.setPlayTimeOwner({child:cloud.role==='child'?cloud.childId:''}).catch(console.warn);
  return()=>{void native.setPlayTimeOwner({child:''}).catch(()=>{});};
 },[cloud.role,cloud.childId]);
 useEffect(()=>{
  if(!enabled||!cloud.familyId||!cloud.childId||!supabase)return;
  let disposed=false,running=false;
  const attempts=new Map<string,number>();
  async function check(){
   if(running||document.visibilityState!=='visible')return;
   running=true;
   try{
    const rows=await supabase!.from('moymir_playtime_sessions')
      .select('id,minutes,status,requested_at,started_at,tv_controlled,game,manual_debit,auto_start,direct_start,penalty_enabled,child_done_at,parent_done_at')
      .eq('family_id',cloud.familyId).eq('child_id',cloud.childId)
      .in('status',['active','finished']).order('requested_at',{ascending:false}).limit(8);
    if(rows.error||disposed)return;
    const timeline=(rows.data||[]) as Session[];
    const active=timeline.find(s=>s.status==='active'&&s.auto_start&&!s.tv_controlled&&s.started_at);
    if(active&&active.started_at){
     const deadline=Date.parse(active.started_at)+active.minutes*60_000;
     if(deadline>Date.now()&&attempted.current!==active.id&&Date.now()-(attempts.get(active.id)||0)>15_000){
      attempts.set(active.id,Date.now());
      attempted.current=active.id;
      const armed=await schedulePlayAlarm(active,cloud.childName);
      if(armed)current.current={session:active,deadline};
      else {attempted.current=''; if(!disposed)setMessage('Разреши точные будильники в настройках игрового времени.');}
     }
    }
    const tracked=current.current;
    const updated=tracked&&timeline.find(s=>s.id===tracked.session.id);
    if(tracked&&updated?.parent_done_at){
     await native.cancelPlayTime({session:tracked.session.id});
     await native.forgetPlayTimeEvent({session:tracked.session.id});
     current.current=null;
     if(!disposed)setEnd(null);
    }else if(tracked&&updated?.direct_start&&updated.child_done_at){
     await native.markPlayTimePending({session:tracked.session.id});
     if(!disposed)setWarningDismissed(tracked.session.id);
    }else if(tracked&&Date.now()>=tracked.deadline&&Date.now()<tracked.deadline+60_000){
     await native.markPlayTimeEndShown({session:tracked.session.id});
     current.current=null;
    }else if(tracked&&timeline.some(s=>s.id===tracked.session.id&&s.status==='finished')&&Date.now()<tracked.deadline){
     current.current=null;
    }
    const {events}=await native.playTimeEvents();
    for(const ev of events){
     const ownerSession=timeline.find(s=>s.id===ev.session&&s.auto_start&&!s.tv_controlled);
     if(!ownerSession)continue;
     if(ownerSession.parent_done_at){await native.forgetPlayTimeEvent({session:ev.session});if(!disposed)setEnd(null);continue;}
     if(!ev.confirmedAt){if(!disposed)setEnd({...ev,penaltyEnabled:ownerSession.penalty_enabled});continue;}
     if(settling.current)continue;
     if(!disposed)setEnd(null);
     const {error}=await supabase!.rpc('moymir_playtime_child_done_v2',{
      p_id:ev.session,p_shown_ms:ev.shownAt,p_confirmed_ms:ev.confirmedAt||null
     });
     if(!error&&ev.confirmedAt){await native.forgetPlayTimeEvent({session:ev.session});if(!disposed)setMessage('Запрос на подтверждение отправлен родителю.');}
    }
   }catch(e){console.warn('Game-time alarm sync unavailable',e)}
   finally{running=false}
  }
  void check();
  const id=window.setInterval(()=>void check(),3500);
  document.addEventListener('visibilitychange',check);
  const tick=window.setInterval(()=>setNow(Date.now()),1000);
  return()=>{disposed=true;clearInterval(id);clearInterval(tick);document.removeEventListener('visibilitychange',check)};
 },[enabled,cloud.familyId,cloud.childId,cloud.childName]);
 async function confirm(){
  if(!end||settling.current)return;
  settling.current=true;
  try{await native.acknowledgePlayTime({session:end.session});setEnd(null);setMessage('Сохраняю подтверждение для родителя…');}
  finally{settling.current=false}
 }
 if(!enabled)return null;
 const warning=current.current;
 if(!end&&warning&&warning.session.id!==warningDismissed&&now>=warning.deadline-300_000&&now<warning.deadline){
  return <div className="playtime-finish-dialog" role="alertdialog" aria-modal="true" aria-label="Осталось пять минут">
   <strong>Осталось пять минут</strong>
   <p>{cloud.childName}, у тебя осталось пять минут игрового времени. Пожалуйста, закончи игру вовремя.</p>
   {warning.session.penalty_enabled?<p>Если не отметишь окончание, за каждую полную минуту ожидания вычитается 10 баллов, максимум 100. Если нужно больше времени, поговори с папой или закончи вовремя.</p>:null}
   <button type="button" onClick={()=>setWarningDismissed(warning.session.id)}>Понятно</button>
  </div>;
 }
 if(!end)return message?<div className="playtime-flow-info" role="status">{message}<button onClick={()=>setMessage('')}>OK</button></div>:null;
 return <div className="playtime-finish-dialog" role="alertdialog" aria-modal="true" aria-label="Игровое время закончилось">
  <strong>Игровое время закончилось</strong>
  <p>{cloud.childName}, выключи игру и нажми «Я закончил».</p>
  {end.penaltyEnabled?<p>10 баллов за полную минуту без подтверждения, максимум 100. Сейчас: {penaltyFor(end.shownAt,now)}. Окончание должен подтвердить папа. Списание только после подтверждения родителем.</p>:<p>Окончание игры должен подтвердить родитель.</p>}
  <button type="button" onClick={()=>void confirm()}>Я закончил</button>
 </div>;
}
