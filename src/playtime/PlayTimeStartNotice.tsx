import {useEffect,useRef,useState} from 'react';
import {supabase} from '../lib/supabase';

type Notice={id:string;source_id:string|null;title:string;body:string;created_at:string};
export function PlayTimeStartNotice({familyId,userId,onOpen}:{familyId:string;userId:string;onOpen:(sessionId:string)=>void}){
 const [notice,setNotice]=useState<Notice|null>(null);
 const seen=useRef(new Set<string>());
 useEffect(()=>{
  if(!supabase||!familyId||!userId)return;
  const db=supabase;
  let live=true;
  const show=(event:Notice)=>{
   if(!live||seen.current.has(event.id)||Date.now()-Date.parse(event.created_at)>120000)return;
   seen.current.add(event.id);
   try{const k='moymir-start-toast-'+userId;if(localStorage.getItem(k)===event.id)return;localStorage.setItem(k,event.id)}catch{}
   setNotice(event);
  };
  const poll=async()=>{
   if(!live||document.visibilityState!=='visible')return;
   const {data}=await db.from('family_notifications').select('id,source_id,title,body,created_at')
    .eq('family_id',familyId).eq('recipient_id',userId).eq('kind','playtime_started')
    .is('read_at',null).order('created_at',{ascending:false}).limit(1);
   if(data?.[0])show(data[0]);
  };
  const channel=db.channel('parent-playtime-start-'+userId).on('postgres_changes',
   {event:'INSERT',schema:'public',table:'family_notifications',filter:'recipient_id=eq.'+userId},
   ({new:event})=>{if(event.kind==='playtime_started'&&event.family_id===familyId)show(event as Notice)}
  ).subscribe();
  const id=window.setInterval(()=>void poll(),6000);
  void poll();
  document.addEventListener('visibilitychange',poll);
  return()=>{live=false;clearInterval(id);document.removeEventListener('visibilitychange',poll);void db.removeChannel(channel)};
 },[familyId,userId]);
 if(!notice)return null;
 return <aside className="playtime-flow-info" role="status"><div><strong>{notice.title}</strong><p>{notice.body}</p></div>
  {notice.source_id&&<button type="button" onClick={()=>{onOpen(notice.source_id!);setNotice(null)}}>Открыть таймер</button>}
  <button type="button" onClick={()=>setNotice(null)} aria-label="Закрыть уведомление">×</button>
 </aside>;
}
