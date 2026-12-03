// Display only. The authoritative conversion is enforced by moymir_arcade_submit.
export const ARCADE_REWARD_DIVISOR=10
export const arcadeReward=(score:number)=>Math.floor(Math.max(0,Number.isFinite(score)?score:0)/ARCADE_REWARD_DIVISOR)

// The server accepts at most 150,000 raw points per id. Split marathon scores
// into deterministic idempotent ledger entries; never change the 10:1 exchange.
export function arcadeClaims(id:string,score:number){
 const result:{id:string;score:number}[]=[];const total=Math.floor(score),limit=150000;
 if(!Number.isFinite(total)||total<=0)return result
 for(let offset=0,i=0;offset<total;offset+=limit,i++){
  const chunkId=i===0?id:id.slice(0,-8)+((parseInt(id.slice(-8),16)^i)>>>0).toString(16).padStart(8,'0')
  result.push({id:chunkId,score:Math.min(limit,total-offset)})
 }
 return result
}
