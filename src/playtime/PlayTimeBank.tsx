import {tv,tvState,type TvState} from './tvTimer';
import {FamilyTvControl} from './FamilyTvControl';
import {useCallback,useEffect,useRef,useState} from 'react';
import {Capacitor,registerPlugin} from '@capacitor/core';
import {playAlarmTimes} from './playAlarmTimes';
import {allowableMinutes,DAILY_PRESETS,durationLabel,PLAY_PRESETS,validRequestedMinutes} from './playDuration';
import {LocalNotifications} from '@capacitor/local-notifications';
import {supabase} from '../lib/supabase';
import type {useFamilyCloud} from '../lib/useFamilyCloud';
import './PlayTimeBank.css';
import {reviewAnchor} from '../notifications/destinations';
import {PLAYSTATION_30_REWARD_ID,formatAccumulatedTime} from './PlayStationGift';
type Cloud=ReturnType<typeof useFamilyCloud>;
export type Session={id:string;minutes:number;status:'pending'|'approved'|'active'|'finished'|'rejected';requested_at:string;started_at:string|null;tv_controlled?:boolean;game:'Roblox'|'PlayStation';manual_debit:boolean;auto_start?:boolean;direct_start?:boolean;penalty_enabled?:boolean;child_done_at?:string|null;parent_done_at?:string|null;completion_late_points?:number};
type Overview={balance:number;dailyLimit:number;todayUsed:number};
const empty:Overview={balance:0,dailyLimit:30,todayUsed:0};
const playNotices=[{id:32721},{id:32722}];
const hasAlarm=()=>Capacitor.getPlatform()==='android'&&Capacitor.isPluginAvailable('MiroAlarm');
const hasNotices=()=>Capacitor.isNativePlatform()&&Capacitor.isPluginAvailable('LocalNotifications');
const playAlarm=registerPlugin<{
 armPlayTime(options:{session:string;warningAt:number;endAt:number;childName:string;penaltyEnabled:boolean}):Promise<{armed:boolean}>;
 cancelPlayTime(options:{session:string}):Promise<void>;
 getState():Promise<{exactAllowed:boolean;featureVersion:number}>;
 requestExactAlarm():Promise<unknown>;
 requestFullScreen():Promise<unknown>;
 requestNotifications():Promise<unknown>;
 acknowledgePlayTime(options:{session:string}):Promise<void>;
}>('MiroAlarm');
function remaining(s:Session,now:number){return s.started_at?Math.max(0,Math.ceil((new Date(s.started_at).getTime()+s.minutes*60_000-now)/1000)):s.minutes*60}
function display(seconds:number){const m=Math.floor(Math.max(0,seconds)/60),s=Math.max(0,seconds)%60;return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`}
async function clearPlayNotices(){
 if(hasNotices())try{await LocalNotifications.cancel({notifications:playNotices})}catch(e){console.warn('Timer notification cancel failed',e)}
}
export async function schedulePlayAlarm(session:Session,childName:string){
 const times=playAlarmTimes(session.started_at||'',session.minutes,Date.now());
 if(!times)return false;
 const title=childName.trim()?`${childName.trim()}, у тебя осталось пять минут`:'У тебя осталось пять минут';
 await clearPlayNotices();
 if(hasAlarm()){
  try{
   const result=await playAlarm.armPlayTime({session:session.id,warningAt:times.warningAt??0,endAt:times.endAt,childName,penaltyEnabled:session.penalty_enabled===true});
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
 const[penaltyEnabled,setPenaltyEnabled]=useState<boolean|null>(null);
 const[alarmMissing,setAlarmMissing]=useState(false);
 const[game,setGame]=useState<'Roblox'|'PlayStation'>('Roblox'),[debit,setDebit]=useState(30);
 const debitOp=useRef<{key:string;id:string}|null>(null);
 const startOp=useRef<{key:string;id:string}|null>(null);
 const reload=useCallback(async()=>{
  if(!supabase||!cloud.familyId||!cloud.childId)return;
  try{
   const [o,s]=await Promise.all([
    supabase.rpc('moymir_playtime_sync',{p_family:cloud.familyId,p_child:cloud.childId}),
    supabase.from('moymir_playtime_sessions').select('id,minutes,status,requested_at,started_at,tv_controlled,game,manual_debit,auto_start,direct_start,penalty_enabled,child_done_at,parent_done_at,completion_late_points').eq('family_id',cloud.familyId).eq('child_id',cloud.childId).order('requested_at',{ascending:false}).limit(12)
   ]);
   if(o.error)throw o.error;if(s.error)throw s.error;
   const next=o.data as Overview;
   setOverview(next||empty);setSessions(s.data||[]);setLimit(Number(next?.dailyLimit||30));setError('');
  }catch(e){setError(e instanceof Error?e.message:'Нет соединения с семейной базой')}
  finally{setLoading(false)}
 },[cloud.familyId,cloud.childId]);
 useEffect(()=>{void reload();const sync=()=>{if(document.visibilityState==='visible')void reload()};const poll=setInterval(sync,5_000);document.addEventListener('visibilitychange',sync);const tick=setInterval(()=>setNow(Date.now()),1000);return()=>{clearInterval(poll);clearInterval(tick);document.removeEventListener('visibilitychange',sync)}},[reload,cloud.rewardRequests.filter(x=>x.status==='approved'&&(x.reward_id===PLAYSTATION_30_REWARD_ID||cloud.rewards.some(r=>r.id===x.reward_id&&r.gameMinutes))).length]);
 useEffect(()=>{
  if(cloud.role!=='parent'||!cloud.familyId||!cloud.childId)return;
  let live=true;
  void cloud.rpc('moymir_playtime_penalty_setting_v2',{p_family:cloud.familyId,p_child:cloud.childId}).then(v=>{if(live)setPenaltyEnabled(Boolean(v))}).catch(()=>{});
  return()=>{live=false};
 },[cloud.role,cloud.familyId,cloud.childId]);
 async function togglePenalty(){
  if(penaltyEnabled===null||busy)return;
  setBusy(true);setError('');setSuccess('');
  try{
   const v=await cloud.rpc('moymir_playtime_penalty_setting_v2',{p_family:cloud.familyId,p_child:cloud.childId,p_enabled:!penaltyEnabled});
   setPenaltyEnabled(Boolean(v));setSuccess(v?'Штраф включён для следующих сеансов.':'Штраф отключён для следующих сеансов.');
  }catch(e){setError((e as {message?:string})?.message||'Не удалось изменить штраф.')}
  finally{setBusy(false)}
 }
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
 const availableMinutes=allowableMinutes(overview.balance,overview.dailyLimit??30,overview.todayUsed);
 const reviewValid=validRequestedMinutes(reviewMinutes,availableMinutes);
 async function approve(startTv:boolean){
  if(!inProgress||inProgress.status!=='pending'||busy||!reviewValid)return;
  if(startTv&&(!tvReady||!window.confirm('Запустить '+reviewMinutes+' минут сейчас? Телевизор получит команду выключения по окончании. Телефон должен оставаться в домашней сети.')) )return;
  setBusy(true);setError('');setSuccess('');
  try{
   const r=await cloud.rpc('moymir_playtime_decide',{p_id:inProgress.id,p_minutes:reviewMinutes,p_start_tv:startTv});
   if(startTv){
    try{const t=await tv.armTimer({session:r.id,ip:tvStatus!.pairedIp,end:new Date(r.ends_at).getTime()});setTvStatus(t);setSuccess('Сеанс начался. ТВ-таймер запланирован.')}
    catch{setError('Сеанс начат, но выключение НЕ запланировано. Проверь разрешения и нажми «Подключить таймер к сеансу».')}
   }else setSuccess(r.started_at?'Сеанс одобрен. Таймер запущен.':'Сеанс разрешён. Ребёнок сможет начать его.');
   await reload();
  }catch(e){setError((e as any)?.message||'Не удалось одобрить запрос.')}finally{setBusy(false)}
 }
 async function rearm(){if(!active||!active.started_at||busy||!tvReady)return;if(!confirm('Запланировать выключение телевизора в конце текущего сеанса?'))return;setBusy(true);try{setTvStatus(await tv.armTimer({session:active.id,ip:tvStatus!.pairedIp,end:new Date(active.started_at).getTime()+active.minutes*60000}));setSuccess('ТВ-таймер запланирован.');setError('')}catch(e){setError((e as any)?.message||'Не удалось запланировать выключение.')}finally{setBusy(false)}}
 async function cancelTv(){if(!tvStatus||busy||!confirm('Отменить автоматическое выключение? Сеанс останется в копилке.'))return;setBusy(true);try{setTvStatus(await tv.cancelTimer({session:tvStatus.session}));setSuccess('Автоматическое выключение отменено.')}catch(e){setError((e as any)?.message||'Не удалось отменить таймер.')}finally{setBusy(false)}}

 useEffect(()=>{if(active&&!active.direct_start&&remainingSeconds===0)void reload()},[active?.id,active?.direct_start,remainingSeconds,reload]);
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
 async function childDone(s:Session){
  if(busy)return;setBusy(true);setError('');setSuccess('');
  try{
   const at=Date.now();
   if(hasAlarm())await playAlarm.acknowledgePlayTime({session:s.id}).catch(console.warn);
   await cloud.rpc('moymir_playtime_child_done_v2',{p_id:s.id,p_shown_ms:at,p_confirmed_ms:at});
   if(!s.direct_start){
    if(hasAlarm())await playAlarm.cancelPlayTime({session:s.id}).catch(console.warn);
    await clearPlayNotices();
   }
   await reload();setSuccess('Запрос отправлен. Таймер ждёт подтверждения родителя.');
  }catch(e){setError((e as {message?:string})?.message||'Не удалось отправить подтверждение. Попробуй ещё раз.')}
  finally{setBusy(false)}
 }
 async function parentDone(s:Session){
  if(busy)return;setBusy(true);setError('');setSuccess('');
  try{
   const points=await cloud.rpc('moymir_playtime_parent_done_v2',{p_id:s.id});
   await reload();await cloud.refresh();setSuccess(Number(points)>0?`Окончание подтверждено. Списано ${points} баллов.`:'Окончание подтверждено. Штрафа нет.');
  }catch(e){setError((e as {message?:string})?.message||'Не удалось подтвердить окончание игры.')}
  finally{setBusy(false)}
 }
 const gameSelect=<label className="playbank-game">Игра<select value={game} onChange={e=>setGame(e.target.value as 'Roblox'|'PlayStation')}><option>Roblox</option><option>PlayStation</option></select></label>;
 async function playNow(){
  if(busy||inProgress||!validRequestedMinutes(request,availableMinutes))return;
  setBusy(true);setError('');setSuccess('');
  try{
   if(Capacitor.getPlatform()==='android'){
    if(!hasAlarm())throw new Error('В настройках приложения установи обновление Android APK.');
    const settings=await playAlarm.getState();
    if(settings.featureVersion<4502)throw new Error('Для «Играть сейчас» установи обновление Android APK.');
    if(!settings.exactAllowed){
     await playAlarm.requestExactAlarm();
     setError('Разреши точные будильники в Android и затем снова нажми «Играть сейчас». Минуты ещё не списаны.');
     return;
    }
   }
   const key=cloud.familyId+':'+game+':'+request;
   if(startOp.current?.key!==key)startOp.current={key,id:crypto.randomUUID()};
   const result=await cloud.rpc('moymir_playtime_start_now_v3',{p_id:startOp.current.id,p_family:cloud.familyId,p_minutes:request,p_game:game});
   if(!result?.started_at)throw new Error('Сервер не подтвердил старт. Попробуй ещё раз.');
   const started:Session={id:result.id,minutes:result.minutes,status:'active',requested_at:result.started_at,
    started_at:result.started_at,game,manual_debit:false,auto_start:true,direct_start:true,penalty_enabled:result.penalty_enabled};
   startOp.current=null;
   setSessions(old=>[started,...old.filter(s=>s.id!==started.id)]);
   const armed=await schedulePlayAlarm(started,cloud.childName);
   setAlarmMissing(Capacitor.getPlatform()==='android'&&!armed);
   await reload();setSuccess('Таймер запущен. Родителю отправлено уведомление.');
  }catch(e){setError((e as {message?:string})?.message||'Не удалось начать игровое время.')}
  finally{setBusy(false)}
 }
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
   {hasAlarm()?<><button type="button" onClick={()=>void playAlarm.requestExactAlarm().catch(e=>console.warn(e))}>Разрешить точные будильники</button>
    <button type="button" onClick={()=>void schedulePlayAlarm(active,cloud.childName).then(armed=>setAlarmMissing(!armed))}>Проверить и включить</button></>:null}
  </div>:null}
  {cloud.role==='child'&&hasAlarm()?<details className="playbank-info"><summary>Настройки громкого будильника</summary>
   <button type="button" onClick={()=>void playAlarm.requestExactAlarm().catch(console.warn)}>Точные будильники</button>
   <button type="button" onClick={()=>void playAlarm.requestNotifications().catch(console.warn)}>Уведомления</button>
   <button type="button" onClick={()=>void playAlarm.requestFullScreen().catch(console.warn)}>Полноэкранный сигнал</button>
  </details>:null}
  {active&&<section className="playbank-active" role="timer" aria-label="Игровой таймер" id={reviewAnchor('playtime',active.id)} tabIndex={-1}>
   <small>🎮 ИГРАЕМ СЕЙЧАС · {active.game}</small>
   <strong>{display(remainingSeconds)}</strong>
   <span>{remainingSeconds>0?'Осталось игрового времени':'Игровое время закончилось'}</span>
   {active.direct_start&&remainingSeconds===0&&active.started_at&&!active.parent_done_at&&
     <small>Прошло после сигнала: {display(Math.max(0,Math.floor((now-Date.parse(active.started_at)-active.minutes*60_000)/1000)))}</small>}
   {active.child_done_at?<small>Ждём подтверждения родителя. После «Я закончил» штраф больше не растёт.</small>:
     active.tv_controlled?<small>ТВ-сеанс завершится по таймеру.</small>:
     cloud.role==='child'?<button disabled={busy} onClick={()=>void (active.auto_start?childDone(active):action('moymir_playtime_finish',{p_id:active.id},'Сеанс завершён'))}>Я закончил</button>:null}
  </section>}
  {cloud.role==='child'&&!inProgress&&<section className="playbank-start-now" aria-label="Играть сейчас">
   <strong>▶ Играть сейчас</strong>
   <p>Выбери время из своей копилки. Таймер начнётся сразу, родитель получит уведомление.</p>
   {gameSelect}
   <label>Сколько хочешь поиграть? <input type="number" inputMode="numeric" min={1} max={Math.max(1,availableMinutes)} step={1} value={request||''} onChange={e=>setRequest(Number(e.target.value))}/> мин</label>
   <div className="playbank-options">{PLAY_PRESETS.map(m=><button key={m} type="button" disabled={m>availableMinutes} className={request===m?'selected':''} onClick={()=>setRequest(m)}>{durationLabel(m)}</button>)}</div>
   <button className="playbank-start-action" disabled={busy||loading||!validRequestedMinutes(request,availableMinutes)} type="button" onClick={()=>void playNow()}>▶ Играть сейчас: {durationLabel(request)}</button>
   <small>Можно потратить сегодня: {durationLabel(availableMinutes)}. Дневной предел устанавливает родитель.</small>
  </section>}
  {cloud.role==='child'&&<div className="playbank-child playbank-purchase">
   <strong>🪙 Купить игровое время</strong><p>Доступно {availablePoints} баллов · 1 мин = 2 балла</p>
   <div className="playbank-options">{packages.map(m=><button key={m} type="button" disabled={m*2>availablePoints} className={purchase===m?'selected':''} onClick={()=>setPurchase(m)}>{m} мин · {m*2} баллов</button>)}</div>
   <button disabled={busy||purchase*2>availablePoints} onClick={()=>void action('moymir_game_purchase_request',{p_family:cloud.familyId,p_minutes:purchase},'Запрос на покупку отправлен родителю')}>Попросить купить {purchase} мин за {purchase*2} баллов</button>
   <small>Баллы списываются только после одобрения. Минуты добавляются в общую копилку.</small>
  </div>}
  {gamePurchases.length>0&&<div className="playbank-parent playbank-purchase"><strong>{cloud.role==='parent'?'Запросы на покупку минут':'Мои покупки минут'}</strong>{gamePurchases.slice().reverse().slice(0,12).map(r=><div key={r.id} className="playbank-approval" id={reviewAnchor('reward',r.id)}><strong>{cloud.rewards.find(x=>x.id===r.reward_id)?.gameMinutes} мин · {r.cost_snapshot} баллов</strong><p>{r.status==='pending'?'Ожидает решения':r.status==='approved'?'Одобрено · минуты начислены':'Отклонено · баллы сохранены'}</p>{cloud.role==='parent'&&r.status==='pending'&&<div><button disabled={busy} onClick={()=>void action('review_reward',{p_request:r.id,p_approve:true},'Покупка одобрена')}>Одобрить</button><button disabled={busy} onClick={()=>void action('review_reward',{p_request:r.id,p_approve:false},'Покупка отклонена')}>Заблокировать</button></div>}</div>)}</div>}
  {cloud.role==='child'&&inProgress?.status==='pending'&&<p>Запрос на {durationLabel(inProgress.minutes)} ({inProgress.game}) уже был отправлен. Ждём решения родителя.</p>}
  {cloud.role==='child'&&inProgress?.status==='approved'&&<p>Разрешено {durationLabel(inProgress.minutes)}. <button disabled={busy} type="button" onClick={()=>void start(inProgress)}>Начать ранее одобренный сеанс</button></p>}
  {cloud.role==='parent'&&<div className="playbank-parent"><strong>👨‍👩‍👦 Управление родителя</strong><p>Обмен баллов на минуты происходит только после вашего одобрения. Подарок «30 минут PlayStation» из магазина остаётся отдельной наградой. Родитель может также начислять время вручную. Остаток не сгорает и не ограничен количеством накопленных часов.</p><div className="playbank-options">{[10,20,30,60].map(m=><button key={m} type="button" className={grant===m?'selected':''} onClick={()=>setGrant(m)}>+{m}</button>)}</div><button disabled={busy} onClick={()=>void action('moymir_playtime_grant',{p_family:cloud.familyId,p_child:cloud.childId,p_minutes:grant,p_note:'Награда от родителя'},`В копилку добавлено ${grant} минут`)}>Добавить {grant} минут в копилку</button>
   <div className="playbank-debit"><strong>Списать уже сыгранное время</strong><p>Укажи фактическое время игры, которое ещё не учтено. Списание отразится в истории и уменьшит остаток.</p>{gameSelect}<label>Минуты<input type="number" inputMode="numeric" min={1} max={Math.min(1440,overview.balance)} step={1} value={debit||''} onChange={e=>setDebit(Number(e.target.value))}/></label><div className="playbank-options">{[15,30,45,60,90,120].map(m=><button type="button" key={m} className={debit===m?'selected':''} onClick={()=>setDebit(m)}>{m} мин</button>)}</div><button className="playbank-debit-action" disabled={busy||loading||!Number.isInteger(debit)||debit<1||debit>Math.min(1440,overview.balance)||inProgress?.status==='approved'||inProgress?.status==='active'} onClick={()=>void deduct()}>Списать {debit||0} мин</button>{(inProgress?.status==='approved'||inProgress?.status==='active')&&<small>Текущий сеанс уже списан. Дождитесь окончания, чтобы не учесть его дважды.</small>}</div>
   <div className="playbank-limit"><label>Дневной предел<select value={limit} onChange={e=>setLimit(Number(e.target.value))}>{DAILY_PRESETS.map(m=><option key={m} value={m}>{durationLabel(m)}</option>)}</select></label><button disabled={busy||limit===overview.dailyLimit} onClick={()=>void action('moymir_playtime_set_limit',{p_family:cloud.familyId,p_child:cloud.childId,p_daily:limit},'Дневной предел изменён')}>Сохранить</button></div>
   {penaltyEnabled!==null&&<div className="playbank-limit"><span>Штраф после подтверждения родителем: {penaltyEnabled?'20 баллов за минуту, максимум 100':'выключен'}</span><button type="button" disabled={busy} onClick={()=>void togglePenalty()}>{penaltyEnabled?'Выключить штраф':'Включить штраф'}</button></div>}
   {inProgress?.status==='pending'&&<div className="playbank-approval" id={reviewAnchor('playtime',inProgress.id)} tabIndex={-1}><strong>Запрос от Ильи: {durationLabel(inProgress.minutes)} · {inProgress.game}</strong><label>Разрешённое время<input aria-label="Разрешённое время" type="number" min={1} max={Math.max(1,availableMinutes)} step={1} value={reviewMinutes||''} onChange={e=>setReviewMinutes(Number(e.target.value))}/> мин</label><div><button disabled={busy||!reviewValid} onClick={()=>void approve(false)}>✓ Разрешить</button><button disabled={busy} onClick={()=>void action('moymir_playtime_review',{p_id:inProgress.id,p_approve:false},'Запрос отклонён')}>Отклонить</button></div><button className="tv-start" disabled={busy||!reviewValid||!tvReady} onClick={()=>void approve(true)}>📺 Разрешить и запустить ТВ-таймер</button>{!tvReady&&<small>Для ТВ-таймера нужен новый APK, подтверждённое сопряжение и разрешение точных будильников. Если таймер уже запущен, дождись окончания или отмени его.</small>}</div>}
   {inProgress?.status==='approved'&&<p>✅ Разрешено {inProgress.minutes} минут. Илья ещё не начал таймер.</p>}
  </div>}
  {sessions.filter(s=>s.child_done_at&&!s.parent_done_at).map(s=><div key={s.id} className="playbank-approval" id={active?.id===s.id?undefined:reviewAnchor('playtime',s.id)} tabIndex={-1}>
   <strong>{cloud.role==='parent'?'Игра закончена. Подтверди окончание.':'Ожидаем подтверждение родителя'}</strong>
   <span> {s.game} · {durationLabel(s.minutes)} · {s.completion_late_points?('К списанию после подтверждения: '+s.completion_late_points+' баллов'):'Без штрафа'}</span>
   {cloud.role==='parent'&&<button disabled={busy} onClick={()=>void parentDone(s)}>Подтверждаю, что игра закончена</button>}
  </div>)}
  {cloud.role==='parent'&&<div className="family-tv-timer" aria-label="Состояние ТВ-таймера"><strong>📺 ТВ-таймер</strong><p>{!tvStatus?'Нативный таймер недоступен. Нужна новая версия Android.':tvStatus.state==='armed'?'Запланирована отправка команды выключения: '+new Date(tvStatus.end).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}):tvStatus.state==='sending'?'Отправляется команда…':tvStatus.message||'Таймер не запущен.'}</p>{tvStatus?.state==='armed'&&<><strong role="timer">{display(Math.max(0,Math.ceil((tvStatus.end-now)/1000)))}</strong><button disabled={busy} onClick={()=>void cancelTv()}>Отменить выключение</button></>}{active?.tv_controlled&&tvReady&&<button disabled={busy||remainingSeconds<2} onClick={()=>void rearm()}>Подключить таймер к сеансу</button>}<small>Телефон должен оставаться включённым, в домашней сети; после перезагрузки или принудительной остановки таймер не гарантирован. Команда выключает экран, не PlayStation.</small></div>}
  {cloud.role==='parent'&&<FamilyTvControl key={cloud.familyId} family={cloud.familyId}/>}
  {error&&<p className="playbank-error" role="alert">{error}</p>}{success&&<p className="playbank-success" role="status">{success}</p>}
  <details className="playbank-history"><summary>История игрового времени ({sessions.length})</summary>{sessions.length? sessions.map(s=><div key={s.id} id={cloud.role==='parent'&&inProgress?.status==='pending'&&s.id===inProgress.id?undefined:reviewAnchor('playtime',s.id)} tabIndex={-1}><span>{s.minutes} мин · {s.game} · {s.manual_debit?'Списано родителем':({pending:'Ждёт',approved:'Одобрено',active:'Идёт',finished:'Завершено',rejected:'Отклонено'} as Record<string,string>)[s.status]}</span><small>{new Date(s.requested_at).toLocaleDateString('ru-RU',{timeZone:'Europe/Madrid'})}</small></div>):<p>Пока нет запросов.</p>}</details>
  <p className="playbank-info">Накопленные минуты не сгорают, даже если Илья не играет несколько дней. Дневной предел регулирует только расходование времени, а не размер копилки. Приложение показывает время и напоминает, когда оно истекло. Оно не может автоматически выключить PlayStation. Выданные родителем минуты не покупаются за духовные баллы.</p>
 </section>
}
