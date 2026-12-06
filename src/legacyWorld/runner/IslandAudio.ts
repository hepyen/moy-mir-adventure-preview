type Effect='start'|'jump'|'double'|'land'|'fall'|'coin'|'collect'|'hit'|'heart'|'phase'|'checkpoint'|'win'|'lose'|'shot'
const effects:Effect[]=['start','jump','double','land','fall','coin','collect','hit','heart','phase','checkpoint','win','lose','shot']
const asset=(name:string)=>import.meta.env.BASE_URL+'islands/audio/'+name+'.wav'
export class IslandAudio{
 private ctx:AudioContext|null=null
 private clips=new Map<Effect,AudioBuffer>()
 private media=new Map<Effect,HTMLAudioElement>()
 private music:HTMLAudioElement|null=null
 private track=1
 private enabled=false
 private playing=false
 private loading=false
 private last=new Map<Effect,number>()
 private closed=false
 constructor(private status:(s:string)=>void){}
 unlock(on:boolean){
  if(this.closed)return
  this.enabled=on
  if(!on){this.music?.pause();this.media.forEach(a=>a.pause());this.status('off');return}
  try{
   if(!this.ctx){const AudioCtor=window.AudioContext||(window as unknown as {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;if(AudioCtor)this.ctx=new AudioCtor()}
   if(this.ctx?.state==='suspended')void this.ctx.resume().catch(()=>{})
   if(!this.loading){this.loading=true;for(const e of effects){const a=new Audio(asset(e));a.preload='auto';a.volume=.8;this.media.set(e,a);if(this.ctx){const c=this.ctx;void fetch(asset(e)).then(r=>r.arrayBuffer()).then(b=>c.decodeAudioData(b)).then(b=>{if(!this.closed)this.clips.set(e,b)}).catch(()=>{})}}}
   if(!this.music){this.music=new Audio(asset(this.track===1?'music':this.track===8?'music-bonus':this.track===9?'music-boss':'music-'+this.track));this.music.loop=true;this.music.volume=.43;this.music.preload='auto'}
   if(this.playing)this.resumeMusic()
   else this.status('on')
  }catch{this.status('blocked')}
 }
 private resumeMusic(){if(!this.enabled||!this.music||!this.playing)return;void this.music.play().then(()=>{if(!this.closed&&this.enabled)this.status('on')}).catch(()=>{if(!this.closed&&this.enabled)this.status('blocked')})}
 ambience(playing:boolean,level:number){const changed=playing&&level!==this.track;if(changed){this.track=level;this.music?.pause();this.music=null;if(this.enabled){this.music=new Audio(asset(level===1?'music':level===8?'music-bonus':level===9?'music-boss':'music-'+level));this.music.loop=true;this.music.volume=.43;this.music.preload='auto'}}if(playing===this.playing&&!changed)return;this.playing=playing;if(playing)this.resumeMusic();else this.music?.pause()}
 play(e:Effect){if(!this.enabled||this.closed)return;const now=performance.now();if(now-(this.last.get(e)??-1000)<45)return;this.last.set(e,now);try{const b=this.clips.get(e);if(b&&this.ctx?.state==='running'){const n=this.ctx.createBufferSource(),gain=this.ctx.createGain();n.buffer=b;gain.gain.value=.85;n.connect(gain);gain.connect(this.ctx.destination);n.onended=()=>{n.disconnect();gain.disconnect()};n.start();return}const a=this.media.get(e);if(a){a.currentTime=0;void a.play().catch(()=>{})}}catch{}}
 close(){this.closed=true;this.enabled=false;this.music?.pause();this.media.forEach(a=>a.pause());this.media.clear();const c=this.ctx;this.ctx=null;if(c&&c.state!=='closed')void c.close().catch(()=>{})}
}
