export type IslandAction='left'|'right'|'jump'|'skill'
export class IslandInput{
 private pointers=new Map<number,IslandAction>()
 private keys=new Set<IslandAction>()
 private jumpQueued=false
 private skillQueued=false
 private axisLast:IslandAction='right'
 private held(k:IslandAction){return this.keys.has(k)||[...this.pointers.values()].includes(k)}
 private edge(k:IslandAction){if(k==='jump')this.jumpQueued=true;if(k==='skill')this.skillQueued=true;if(k==='left'||k==='right')this.axisLast=k}
 down(id:number,k:IslandAction){if(this.pointers.get(id)===k)return;this.pointers.set(id,k);this.edge(k)}
 up(id:number){this.pointers.delete(id)}
 key(k:IslandAction,on:boolean){if(on){if(!this.keys.has(k))this.edge(k);this.keys.add(k)}else this.keys.delete(k)}
 read(){const left=this.held('left'),right=this.held('right');const v={axis:left&&right?(this.axisLast==='left'?-1:1):Number(right)-Number(left),jump:this.jumpQueued,held:this.held('jump'),skill:this.skillQueued};this.jumpQueued=false;this.skillQueued=false;return v}
 clear(){this.pointers.clear();this.keys.clear();this.jumpQueued=false;this.skillQueued=false}
}
