import {tv,tvState,type TvState} from './tvTimer';
import {FamilyTvControl} from './FamilyTvControl';
import {useCallback,useEffect,useRef,useState} from 'react';
import {Capacitor,registerPlugin} from '@capacitor/core';
import {playAlarmTimes} from './playAlarmTimes';
import {LocalNotifications} from '@capacitor/local-notifications';
import {supabase} from '../lib/supabase';
import type {useFamilyCloud} from '../lib/useFamilyCloud';
import './PlayTimeBank.css';
import {reviewAnchor} from '../notifications/destinations';
import {PLAYSTATION_30_REWARD_ID,formatAccumulatedTime} from './PlayStationGift';
type Cloud=ReturnType<typeof useFamilyCloud>;
type Session={id:string;minutes:number;status:'pending'|'approved'|'active'|'finished'|'rejected';requested_at:string;started_at:string|null;tv_controlled?:boolean;game:'Roblox'|'PlayStation';manual_debit:boolean};
type Overview={balance:number;dailyLimit:number;todayUsed:number};
const empty:Overview={balance:0,dailyLimit:30,todayUsed:0};
const playNotices=[{id:32721},{id:32722}];
const hasAlarm=()=>Capacitor.getPlatform()==='android'&&Capacitor.isPluginAvailable('MiroAlarm');
const hasNotices=()=>Capacitor.isNativePlatform()&&Capacitor.isPluginAvailable('LocalNotifications');
const playAlarm=registerPlugin<{
 armPlayTime(options:{session:string;warningAt:number;endAt:number;childName:string}):Promise<{armed:boolean}>;
 cancelPlayTime(options:{session:string}):Promise<void>;
 requestExactAlarm():Promise<unknown>;
}>('MiroAlarm');
function remaining(s:Session,now:number){return s.started_at?Math.max(0,Math.ceil((new Date(s.started_at).getTime()+s.minutes*60_000-now)/1000)):s.minutes*60}
function display(seconds:number){const m=Math.floor(Math.max(0,seconds)/60),s=Math.max(0,seconds)%60;return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`}
async function clearPlayNotices(){
 if(hasNotices())try{await LocalNotifications.cancel({notifications:playNotices})}catch(e){console.warn('Timer notification cancel failed',e)}
}
async function schedulePlayAlarm(session:Session,childName:string){
 const times=playAlarmTimes(session.started_at||'',session.minutes,Date.now());
 if(!times)return false;
 const title=childName.trim()?`${childName.trim()}, у тебя осталось пять минут`:'У тебя осталось пять минут';
 await clearPlayNotices();
 if(hasAlarm()){
  try{
   const result=await playAlarm.armPlayTime({session:session.id,warningAt:times.warningAt??0,endAt:times.endAt,childName});
   if(result.armed)return true;
  }catch(e){console.warn('Playtime alarm unavailable',e)}
 }
 if(hasNotices())try{
  const permission=await LocalNotifications.checkPermissions();
  if(permission.display==='granted'){
   const notifications=[{id:32721,title:'🎮 Время закончилось',body:'Игровой сеанс завершён. Пора отложить игру.',at:times.endAt}];
   if(times.warningAt!==null)notifications.push({id:32722,title,body:'Миро напоминает об окончании игрового времени.',at:times.warningAt});
   await LocalNotifications.schedule({notifications:notifications.filter(x=>x.at>Date.now()).map(({at,...x})=>({...x,schedule:{at:new Date(at)},extra:{section:'shop'}}))});
  }
 }catch(e){console.warn('Playtime notifications unavailable',e)}
 return false;
}
export function PlayTimeBank({cloud}:{cloud:Cloud}){
 const[overview,setOverview]=useState<Overview>(empty),[sessions,setSessions]=useState<Session[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState(''),[success,setSuccess]=useState(''),[now,setNow]=useState(Date.now()),[loading,setLoading]=useState(true);
 const[grant,setGrant]=useState(20),[request,setRequest]=useState(20),[limit,setLimit]=useState(30),[reviewMinutes,setReviewMinutes]=useState(10),[tvStatus,setTvStatus]=useState<TvState|null>(null);
 const[purchase,setPurchase]=useState(20);
 const[alarmMissing,setAlarmMissing]=useState(false);
 const[game,setGame]=useState<'Roblox'|'PlayStation'>('Roblox'),[debit,setDebit]=useState(30);
 const debitOp=useRef<{key:string;id:string}|null>(null);
 const reload=useCallback(async()=>{
  if(!supabase||!cloud.familyId||!cloud.childId)return;
  try{
   const [o,s]=await Promise.all([
    supabase.rpc('moymir_playtime_sync',{p_family:cloud.familyId,p_child:cloud.childId}),
    supabase.from('moymir_playtime_sessions').select('id,minutes,status,requested_at,started_at,tv_controlled,game,manual_debit').eq('family_id',cloud.familyId).eq('child_id',cloud.childId).order('requested_at',{ascending:false}).limit(12)
   ]);
   if(o.error)throw o.error;if(s.error)throw s.error;
   const next=o.data as Overview;
   setOverview(next||empty);setSessions(s.data||[]);setLimit(Number(next?.dailyLimit||30));setError('');
  }catch(e){setError(e instanceof Error?e.message:'Нет соединения с семейной базой')}
  finally{setLoading(false)}
 },[cloud.familyId,cloud.childId]);
 useEffect(()=>{void reload();const sync=()=>{if(document.visibilityState==='visible')void reload()};const poll=setInterval(sync,5_000);document.addEventListener('visibilitychange',sync);const tick=setInterval(()=>setNow(Date.now()),1000);return()=>{clearInterval(poll);clearInterval(tick);document.removeEventListener('visibilitychange',sync)}},[reload,cloud.rewardRequests.filter(x=>x.status==='approved'&&(x.reward_id===PLAYSTATION_30_REWARD_ID||cloud.rewards.some(r=>r.id===x.reward_id&&r.gameMinutes))).length]);
 const packages=[10,20,30,40,60];
 const reservedPoints=cloud.rewardRequests.filter(r=>r.status==='pending').reduce((n,r)=>n+Number(r.cost_snapshot),0);
 const availablePoints=Math.max(0,cloud.balance-reservedPoints);
 const gamePurchases=cloud.rewardRequests.filter(r=>cloud.rewards.some(x=>x.id===r.reward_id&&x.gameMinutes));
 const active=sessions.find(x=>x.status==='active');
 const inProgress=sessions.find(x=>['pending','approved','active'].includes(x.status));
 const remainingSeconds=active?remaining(active,now):0;
 useEffect(()=>{if(inProgress?.status==='pending')setReviewMinutes(inProgress.minutes)},[inProgress?.id,inProgress?.status]);
 useEffect(()=>{if(cloud.role!=='parent')return;let alive=true;const sync=async()=>{const t=await tvState();if(alive)setTvStatus(t)};void sync();const timer=setInterval(sync,2000);return()=>{alive=false;clearInterval(timer)}},[cloud.role]);
 const tvReady=!!tvStatus?.pairedIp&&tvStatus.exactAllowed&&!['armed','sending'].includes(tvStatus.state);
 const reviewValid=reviewMinutes<=overview.balance&&reviewMinutes<=overview.dailyLimit-overview.todayUsed;
 async function approve(startTv:boolean){
  if(!inProgress||inProgress.status!=='pending'||busy||!reviewValid)return;
  if(startTv&&(!tvReady||!window.confirm('Запустить '+reviewMinutes+' минут сейчас? Телевизор получит команду выключения по окончании. Телефон должен оставаться в домашней сети.')) )return;
  setBusy(true);setError('');setSuccess('');
  try{
   const r=await cloud.rpc('moymir_playtime_decide',{p_id:inProgress.id,p_minutes:reviewMinutes,p_start_tv:startTv});
   if(startTv){
    try{const t=await tv.armTimer({session:r.id,ip:tvStatus!.pairedIp,end:new Date(r.ends_at).getTime()});setTvStatus(t);setSuccess('Сеанс начался. ТВ-таймер запланирован.')}
    catch{setError('Сеанс начат, но выключение НЕ запланировано. Проверь разрешения и нажми «Подключить таймер к сеансу».')}
   }else setSuccess('Сеанс разрешён. Ребёнок сможет начать его.');
   await reload();
  }catch(e){setError((e as any)?.message||'Не удалось одобрить запрос.')}finally{setBusy(false)}
 }
 async function rearm(){if(!active||!active.started_at||busy||!tvReady)return;if(!confirm('Запланировать выключение телевизора в конце текущего сеанса?'))return;setBusy(true);try{setTvStatus(await tv.armTimer({session:active.id,ip:tvStatus!.pairedIp,end:new Date(active.started_at).getTime()+active.minutes*60000}));setSuccess('ТВ-таймер запланирован.');setError('')}catch(e){setError((e as any)?.message||'Не удалось запланировать выключение.')}finally{setBusy(false)}}
 async function cancelTv(){if(!tvStatus||busy||!confirm('Отменить автоматическое выключение? Сеанс останется в копилке.'))return;setBusy(true);try{setTvStatus(await tv.cancelTimer({session:tvStatus.session}));setSuccess('Автоматическое выключение отменено.')}catch(e){setError((e as any)?.message||'Не удалось отменить таймер.')}finally{setBusy(false)}}

 useEffect(()=>{if(active&&remainingSeconds===0)void reload()},[active?.id,remainingSeconds,reload]);
 const action=async(name:string,params:Record<string,unknown>,label:string)=>{
  if(busy||!navigator.onLine){if(!navigator.onLine)setError('Нужно подключиться к интернету, чтобы сохранить решение родителя');return}
  setBusy(true);setError('');setSuccess('');
  try{
   await cloud.rpc(name,params);
   if(name==='moymir_playtime_finish'){
    if(hasAlarm()&&typeof params.p_id==='string')try{await playAlarm.cancelPlayTime({session:params.p_id})}catch(e){console.warn('Playtime alarm cancel failed',e)}
    await clearPlayNotices();setAlarmMissing(false);
   }
   await reload();setSuccess(label);
  }
  catch(e){setError((e as {message?:string})?.message||'Операция не выполнена')}
  finally{setBusy(false)}
 };
 async function deduct(){
  if(busy||cloud.role!=='parent'||!Number.isInteger(debit)||debit<1||debit>Math.min(1440,overview.balance))return;
  if(!confirm('Списать '+debit+' мин ('+game+') за уже сыгранное время? Остаток: '+(overview.balance-debit)+' мин.'))return;
  const key=cloud.familyId+':'+cloud.childId+':'+game+':'+debit;
  if(debitOp.current?.key!==key)debitOp.current={key,id:crypto.randomUUID()};
  setBusy(true);setError('');setSuccess('');
  try{await cloud.rpc('moymir_playtime_debit',{p_family:cloud.familyId,p_child:cloud.childId,p_minutes:debit,p_game:game,p_id:debitOp.current.id});debitOp.current=null;await reload();setSuccess('Списано '+debit+' мин · '+game);}
  catch(e){setError((e as {message?:string})?.message||'Не удалось списать время');}
  finally{setBusy(false)}
 }
 const gameSelect=<label className="playbank-game">Игра<select value={game} onChange={e=>setGame(e.target.value as 'Roblox'|'PlayStation')}><option>Roblox</option><option>PlayStation</option></select></label>;
 const start=async(s:Session)=>{
  if(busy)return;setBusy(true);setError('');setSuccess('');
  try{
   const result=await cloud.rpc('moymir_playtime_start',{p_id:s.id});
   const armed=await schedulePlayAlarm({...s,started_at:String(result)},cloud.childName);
   setAlarmMissing(Capacitor.getPlatform()==='android'&&!armed);
   await reload();setSuccess('Сеанс начат. Таймер запущен.');
  }
  catch(e){setError(e instanceof Error?e.message:'Не удалось начать сеанс')}
  finally{setBusy(false)}
 };
 return <section id="review-playtime" className="mw-panel playbank" aria-label="Копилка игрового времени">
  <div className="playbank-top"><div><small>🎮 СЕМЕЙНЫЕ ПРАВИЛА</small><h3>Копилка игрового времени</h3><small>Roblox / PlayStation · общий остаток</small></div><span>⏱️</span></div>
  <div className="playbank-stats"><div><strong>{overview.balance} мин</strong><small className="playbank-hours">{formatAccumulatedTime(overview.balance)}</small><span>Можно потратить</span></div><div><strong>{overview.dailyLimit} мин</strong><span>Дневной предел</span></div><div><strong>{overview.todayUsed} мин</strong><span>Потрачено сегодня</span></div></div>
  {loading?<p className="playbank-info">Загружаем игровое время…</p>:null}
  {active&&alarmMissing?<div className="playbank-info" role="status">
   Громкий будильник не включился. Проверь разрешение точных будильников Android и версию приложения.
   {hasAlarm()?<><button type="button" onClick={()=>void playAlarm.requestExactAlarm().catch(e=>console.warn(e))}>Открыть настройки будильника</button>
    <button type="button" onClick={()=>void schedulePlayAlarm(active,cloud.childName).then(armed=>setAlarmMissing(!armed))}>Проверить и включить</button></>:null}
  </div>:null}
  {active?<div className="playbank-active" role="timer"><small>🎮 СЕЙЧАС ИГРАЕМ</small><strong>{display(remainingSeconds)}</strong><span>Время до окончания одобренного сеанса</span>{active.tv_controlled?<small>ТВ-сеанс завершится по таймеру. Для досрочного окончания обратись к родителю.</small>:<button disabled={busy} onClick={()=>void action('moymir_playtime_finish',{p_id:active.id},'Сеанс завершён')}>Завершить сеанс</button>}</div>:null}
  {cloud.role==='child'&&<div className="playbank-child playbank-purchase">
   <strong>🪙 Купить игровое время</strong><p>Доступно {availablePoints} баллов · 1 мин = 2 балла</p>
   <div className="playbank-options">{packages.map(m=><button key={m} type="button" disabled={m*2>availablePoints} className={purchase===m?'selected':''} onClick={()=>setPurchase(m)}>{m} мин · {m*2} баллов</button>)}</div>
   <button disabled={busy||purchase*2>availablePoints} onClick={()=>void action('moymir_game_purchase_request',{p_family:cloud.familyId,p_minutes:purchase},'Запрос на покупку отправлен родителю')}>Попросить купить {purchase} мин за {purchase*2} баллов</button>
   <small>Баллы списываются только после одобрения. Минуты добавляются в общую копилку.</small>
  </div>}
  {gamePurchases.length>0&&<div className="playbank-parent playbank-purchase"><strong>{cloud.role==='parent'?'Запросы на покупку минут':'Мои покупки минут'}</strong>{gamePurchases.slice().reverse().slice(0,12).map(r=><div key={r.id} className="playbank-approval" id={reviewAnchor('reward',r.id)}><strong>{cloud.rewards.find(x=>x.id===r.reward_id)?.gameMinutes} мин · {r.cost_snapshot} баллов</strong><p>{r.status==='pending'?'Ожидает решения':r.status==='approved'?'Одобрено · минуты начислены':'Отклонено · баллы сохранены'}</p>{cloud.role==='parent'&&r.status==='pending'&&<div><button disabled={busy} onClick={()=>void action('review_reward',{p_request:r.id,p_approve:true},'Покупка одобрена')}>Одобрить</button><button disabled={busy} onClick={()=>void action('review_reward',{p_request:r.id,p_approve:false},'Покупка отклонена')}>Заблокировать</button></div>}</div>)}</div>}
  {cloud.role==='child'&&<div className="playbank-child">
   {inProgress?.status==='pending'?<p>⏳ Запрос на {inProgress.minutes} минут ({inProgress.game}) отправлен. Ждём решения родителя.</p>:inProgress?.status==='approved'?<><p>✅ Родитель разрешил {inProgress.minutes} минут ({inProgress.game}). Начни, когда готов.</p><button disabled={busy} onClick={()=>void start(inProgress)}>▶ Начать {inProgress.minutes} минут</button></>:inProgress?.status==='active'?<p>Время идёт. Таймер работает по времени сервера даже при закрытом приложении.</p>:<><p>Выбери игру и время. Без разрешения родителя начинать нельзя.</p>{gameSelect}<div className="playbank-options">{[10,20,30,40,60].map(m=><button key={m} type="button" className={request===m?'selected':''} onClick={()=>setRequest(m)}>{m} мин</button>)}</div><button disabled={busy||request>overview.balance||request>overview.dailyLimit-overview.todayUsed} onClick={()=>void action('moymir_playtime_request_game',{p_family:cloud.familyId,p_minutes:request,p_game:game},`Запрос на ${request} минут отправлен`)}>Попросить разрешение: {request} мин</button>{request>overview.balance&&<small>В копилке пока недостаточно минут. Их может добавить родитель.</small>}</>}
  </div>}
  {cloud.role==='parent'&&<div className="playbank-parent"><strong>👨‍👩‍👦 Управление родителя</strong><p>Обмен баллов на минуты происходит только после вашего одобрения. Подарок «30 минут PlayStation» из магазина остаётся отдельной наградой. Родитель может также начислять время вручную. Остаток не сгорает и не ограничен количеством накопленных часов.</p><div className="playbank-options">{[10,20,30,60].map(m=><button key={m} type="button" className={grant===m?'selected':''} onClick={()=>setGrant(m)}>+{m}</button>)}</div><button disabled={busy} onClick={()=>void action('moymir_playtime_grant',{p_family:cloud.familyId,p_child:cloud.childId,p_minutes:grant,p_note:'Награда от родителя'},`В копилку добавлено ${grant} минут`)}>Добавить {grant} минут в копилку</button>
   <div className="playbank-debit"><strong>Списать уже сыгранное время</strong><p>Укажи фактическое время игры, которое ещё не учтено. Списание отразится в истории и уменьшит остаток.</p>{gameSelect}<label>Минуты<input type="number" inputMode="numeric" min={1} max={Math.min(1440,overview.balance)} step={1} value={debit||''} onChange={e=>setDebit(Number(e.target.value))}/></label><div className="playbank-options">{[15,30,45,60,90,120].map(m=><button type="button" key={m} className={debit===m?'selected':''} onClick={()=>setDebit(m)}>{m} мин</button>)}</div><button className="playbank-debit-action" disabled={busy||loading||!Number.isInteger(debit)||debit<1||debit>Math.min(1440,overview.balance)||inProgress?.status==='approved'||inProgress?.status==='active'} onClick={()=>void deduct()}>Списать {debit||0} мин</button>{(inProgress?.status==='approved'||inProgress?.status==='active')&&<small>Текущий сеанс уже списан. Дождитесь окончания, чтобы не учесть его дважды.</small>}</div>
   <div className="playbank-limit"><label>Дневной предел<select value={limit} onChange={e=>setLimit(Number(e.target.value))}>{[10,20,30,40,50,60,90,120].map(m=><option key={m} value={m}>{m} минут</option>)}</select></label><button disabled={busy||limit===overview.dailyLimit} onClick={()=>void action('moymir_playtime_set_limit',{p_family:cloud.familyId,p_child:cloud.childId,p_daily:limit},'Дневной предел изменён')}>Сохранить</button></div>
   {inProgress?.status==='pending'&&<div className="playbank-approval" id={reviewAnchor('playtime',inProgress.id)} tabIndex={-1}><strong>Запрос от Ильи: {inProgress.minutes} минут · {inProgress.game}</strong><label>Разрешённое время<select aria-label="Разрешённое время" value={reviewMinutes} onChange={e=>setReviewMinutes(Number(e.target.value))}>{[10,20,30,40,50,60].map(m=><option key={m} value={m} disabled={m>overview.balance||m>overview.dailyLimit-overview.todayUsed}>{m} мин</option>)}</select></label><div><button disabled={busy||!reviewValid} onClick={()=>void approve(false)}>✓ Разрешить</button><button disabled={busy} onClick={()=>void action('moymir_playtime_review',{p_id:inProgress.id,p_approve:false},'Запрос отклонён')}>Отклонить</button></div><button className="tv-start" disabled={busy||!reviewValid||!tvReady} onClick={()=>void approve(true)}>📺 Разрешить и запустить ТВ-таймер</button>{!tvReady&&<small>Для ТВ-таймера нужен новый APK, подтверждённое сопряжение и разрешение точных будильников. Если таймер уже запущен, дождись окончания или отмени его.</small>}</div>}
   {inProgress?.status==='approved'&&<p>✅ Разрешено {inProgress.minutes} минут. Илья ещё не начал таймер.</p>}
  </div>}
  {cloud.role==='parent'&&<div className="family-tv-timer" aria-label="Состояние ТВ-таймера"><strong>📺 ТВ-таймер</strong><p>{!tvStatus?'Нативный таймер недоступен. Нужна новая версия Android.':tvStatus.state==='armed'?'Запланирована отправка команды выключения: '+new Date(tvStatus.end).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}):tvStatus.state==='sending'?'Отправляется команда…':tvStatus.message||'Таймер не запущен.'}</p>{tvStatus?.state==='armed'&&<><strong role="timer">{display(Math.max(0,Math.ceil((tvStatus.end-now)/1000)))}</strong><button disabled={busy} onClick={()=>void cancelTv()}>Отменить выключение</button></>}{active?.tv_controlled&&tvReady&&<button disabled={busy||remainingSeconds<2} onClick={()=>void rearm()}>Подключить таймер к сеансу</button>}<small>Телефон должен оставаться включённым, в домашней сети; после перезагрузки или принудительной остановки таймер не гарантирован. Команда выключает экран, не PlayStation.</small></div>}
  {cloud.role==='parent'&&<FamilyTvControl key={cloud.familyId} family={cloud.familyId}/>}
  {error&&<p className="playbank-error" role="alert">{error}</p>}{success&&<p className="playbank-success" role="status">{success}</p>}
  <details className="playbank-history"><summary>История игрового времени ({sessions.length})</summary>{sessions.length? sessions.map(s=><div key={s.id} id={cloud.role==='parent'&&inProgress?.status==='pending'&&s.id===inProgress.id?undefined:reviewAnchor('playtime',s.id)} tabIndex={-1}><span>{s.minutes} мин · {s.game} · {s.manual_debit?'Списано родителем':({pending:'Ждёт',approved:'Одобрено',active:'Идёт',finished:'Завершено',rejected:'Отклонено'} as Record<string,string>)[s.status]}</span><small>{new Date(s.requested_at).toLocaleDateString('ru-RU',{timeZone:'Europe/Madrid'})}</small></div>):<p>Пока нет запросов.</p>}</details>
  <p className="playbank-info">Накопленные минуты не сгорают, даже если Илья не играет несколько дней. Дневной предел регулирует только расходование времени, а не размер копилки. Приложение показывает время и напоминает, когда оно истекло. Оно не может автоматически выключить PlayStation. Выданные родителем минуты не покупаются за духовные баллы.</p>
 </section>
}
