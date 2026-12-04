export type ArcadeSave<T>={schema:1;epoch:number;game:string;runId:string;base:number;at:number;state:T}
type KV=Pick<Storage,'getItem'|'setItem'|'removeItem'>
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const storage=():KV|null=>{try{return localStorage}catch{return null}}
export const sessionSlot=(user:string,game:string,preview=false)=>'moymir-arcade-session-v1:'+(preview?'preview:':'player:')+user+':'+game
const record=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x)
const number=(x:unknown):x is number=>typeof x==='number'&&Number.isFinite(x)&&x>=0
export function validSessionState(x:unknown,game:string):boolean{
 if(!record(x)||!number(x.score)||!Number.isInteger(x.score)||!Array.isArray(x.events))return false
 const n=(...keys:string[])=>keys.every(k=>number(x[k]));const a=(...keys:string[])=>keys.every(k=>Array.isArray(x[k]));
 if(game==='runner')return x.endless===true&&!x.done&&n('time','distance','speed','baseSpeed','coins','hearts','y','charge','glideFuel')&&Number(x.hearts)>0&&a('obstacles','platforms','tokens')
 if(game==='raid')return !x.lost&&n('t','round','hp','cargo','capacity','energy','quota','delivered','bank')&&Number(x.hp)>0&&Number(x.capacity)>=Number(x.cargo)&&record(x.player)&&record(x.modules)&&record(x.dock)&&a('rocks','ore','enemies','bullets','choice')
 if(!['maze','orbit','repair','memory'].includes(game)||x.game!==game||x.endless!==true||x.lost||x.stageDone||!n('time','level','lives','width','height','worldWidth','tactical')||Number(x.lives)<=0||!record(x.player)||!record(x.bonus)||!a('walls','items','hazards','bricks','guardCells','traps','shots','bumpers','particles','bonusBag'))return false
 if(game==='orbit'&&(!record(x.orbitCombat)||!Array.isArray(x.orbitCombat.upgrades)||!Array.isArray(x.orbitCombat.ships)||!Array.isArray(x.orbitCombat.shots)))return false
 if(game==='orbit'&&record(x.orbitCombat)&&x.orbitCombat.campaign!==undefined){const c=x.orbitCombat.campaign;if(!record(c)||!number(c.defeated)||!Number.isInteger(c.defeated)||c.defeated>=100||!number(c.superCd)||!number(c.supportCd)||!number(c.shieldCd)||!number(c.intercepted)||!number(c.rewardTime)||typeof c.reward!=='string'||typeof c.superSeen!=='boolean'||c.completed!==false)return false}
 if(game==='repair'&&(!record(x.factory)||!Array.isArray(x.factory.enemies)||!Array.isArray(x.factory.shots)))return false
 if(game==='maze'&&!record(x.mazeGrid))return false
 return game!=='memory'||record(x.ball)&&record(x.ballV)
}
export function readArcadeSession<T>(slot:string,epoch:number,game:string,kv=storage()):ArcadeSave<T>|null{
 try{const raw=kv?.getItem(slot);if(!raw)return null;const p=JSON.parse(raw);if(!record(p)||p.schema!==1||p.epoch!==epoch||p.game!==game||typeof p.runId!=='string'||!uuid.test(p.runId)||!number(p.base)||!number(p.at)||!validSessionState(p.state,game)||p.base>Number((p.state as Record<string,unknown>).score)){kv?.removeItem(slot);return null}return p as ArcadeSave<T>}catch{return null}
}
export function writeArcadeSession<T extends {score:number;events:unknown[]}>(slot:string,epoch:number,game:string,runId:string,base:number,state:T,kv=storage()):boolean{
 try{if(!kv||!uuid.test(runId)||!number(base)||base>state.score||!validSessionState(state,game))return false;const snapshot={...state,events:[],...(game==='runner'?{hold:false}:{})};const data:ArcadeSave<typeof snapshot>={schema:1,epoch,game,runId,base,at:Date.now(),state:snapshot};kv.setItem(slot,JSON.stringify(data));return true}catch{return false}
}
export function clearArcadeSession(slot:string,kv=storage()){try{kv?.removeItem(slot)}catch{}}
