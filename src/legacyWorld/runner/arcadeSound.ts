// Original procedural sound design. No downloads or external audio assets.
export type Sound='start'|'jump'|'double'|'land'|'fall'|'coin'|'collect'|'combo'|'hit'|'warn'|'shot'|'bounce'|'phase'|'shield'|'pulse'|'magnet'|'slow'|'heart'|'gate'|'checkpoint'|'launch'|'brick'|'paddle'|'wide'|'near'|'sector'|'win'|'lose'|'record'|'big'|'laser'|'bomb'
type Voice='sine'|'triangle'|'square'|'sawtooth'
export class ArcadeSound{
 private ctx:AudioContext|null=null;private master:GainNode|null=null;private noise:AudioBuffer|null=null;private last=new Map<Sound,number>();private nextBeat=0;private beat=0;private enabled=false
 constructor(private game:string){}
 unlock(enabled:boolean){this.enabled=enabled;if(!enabled)return;try{if(!this.ctx){this.ctx=new AudioContext();this.master=this.ctx.createGain();this.master.gain.value=.45;const limiter=this.ctx.createDynamicsCompressor();limiter.threshold.value=-16;limiter.ratio.value=8;this.master.connect(limiter);limiter.connect(this.ctx.destination);this.noise=this.ctx.createBuffer(1,this.ctx.sampleRate*.45,this.ctx.sampleRate);const data=this.noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1}if(this.master)this.master.gain.setTargetAtTime(.45,this.ctx.currentTime,.015);if(this.ctx.state==='suspended')void this.ctx.resume().catch(()=>{})}catch{}}
 setEnabled(on:boolean){this.enabled=on;if(this.master&&this.ctx)this.master.gain.setTargetAtTime(on?.45:0,this.ctx.currentTime,.015)}
 private sweep(f:number,end:number,d:number,vol=.09,type:Voice='triangle',delay=0){const a=this.ctx,m=this.master;if(!a||!m)return;const t=a.currentTime+delay,o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,end),t+d);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(m);o.start(t);o.stop(t+d+.01);o.onended=()=>{o.disconnect();g.disconnect()}}
 private hiss(d:number,f:number,vol=.08){const a=this.ctx,m=this.master;if(!a||!m||!this.noise)return;const t=a.currentTime,b=a.createBufferSource(),filter=a.createBiquadFilter(),g=a.createGain();b.buffer=this.noise;filter.type='lowpass';filter.frequency.value=f;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);b.connect(filter);filter.connect(g);g.connect(m);b.start(t);b.stop(t+d);b.onended=()=>{b.disconnect();filter.disconnect();g.disconnect()}}
 private notes(ns:number[],step=.075,vol=.085){ns.forEach((f,i)=>this.sweep(f,f*.99,.16,vol,'sine',i*step))}
 play(e:Sound){const a=this.ctx;if(!this.enabled||!a||a.state==='closed')return;const t=a.currentTime;if(t-(this.last.get(e)??-10)<(e==='bounce'?.11:e==='brick'?.06:.045))return;this.last.set(e,t)
  switch(e){
   case 'record':this.notes([523,659,784,1046,1318],.065,.13);break
   case 'big':this.sweep(180,530,.27,.11);break
   case 'laser':this.sweep(1400,300,.12,.07,'sawtooth');break
   case 'bomb':this.hiss(.38,900,.20);this.sweep(125,35,.35,.15,'sine');break
   case 'start':this.notes([261.63,392,523.25],.09);break
   case 'jump':this.sweep(180,620,.14,.12);this.hiss(.08,1800,.035);break
   case 'double':this.sweep(360,1050,.2,.11);this.sweep(520,1200,.13,.05,'sine',.06);break
   case 'fall':this.sweep(720,100,.18,.11);break
   case 'land':this.hiss(.09,700,.11);this.sweep(110,55,.08,.08,'sine');break
   case 'coin':this.notes([880,1320],.035,.10);break
   case 'collect':this.notes(this.game==='maze'?[440,660,880]:this.game==='repair'?[330,494,660]:[660,990],.045,.09);break
   case 'combo':this.notes([784,988,1175,1568],.045,.09);break
   case 'hit':this.hiss(.23,750,.17);this.sweep(150,45,.28,.16,'triangle');break
   case 'warn':this.sweep(820,820,.09,.07,'sine');this.sweep(820,820,.09,.07,'sine',.17);break
   case 'shot':this.sweep(1200,160,.13,.085,'sawtooth');this.hiss(.08,2800,.045);break
   case 'bounce':this.sweep(1250,520,.08,.06,'triangle');break
   case 'phase':this.sweep(180,780,.3,.085,'sine');this.notes([523,1046],.11,.07);break
   case 'shield':this.sweep(250,700,.32,.09);this.notes([392,523,784],.08,.07);break
   case 'pulse':this.hiss(.38,1900,.18);this.sweep(100,30,.4,.18,'sine');break
   case 'magnet':this.sweep(320,680,.23,.09,'sine');this.sweep(640,320,.24,.08,'sine',.13);break
   case 'slow':this.notes([784,587,392],.1,.08);break
   case 'heart':this.notes([523,659,784,1046],.085,.095);break
   case 'gate':this.sweep(90,240,.3,.09);this.notes([392,523,659],.12);break
   case 'checkpoint':this.notes([392,523,784],.06,.08);break
   case 'launch':this.sweep(180,880,.19,.09);break
   case 'brick':this.hiss(.055,2400,.08);this.sweep(340,190,.07,.07);break
   case 'paddle':this.sweep(240,420,.065,.09,'sine');break
   case 'wide':this.notes([262,392,523,784],.05);break
   case 'near':this.sweep(700,300,.12,.045,'sine');break
   case 'sector':this.notes([392,523,659,784],.08,.075);break
   case 'win':this.notes([523,659,784,1046,784,1046],.12,.10);break
   case 'lose':this.notes([440,330,220,147],.12,.08);break
  }
 }
 // Quiet original loops, one note at a time; stop scheduling immediately on pause.
 ambience(playing:boolean,level:number){const a=this.ctx;if(!playing||!this.enabled||!a){this.nextBeat=0;return}const t=a.currentTime;if(t<this.nextBeat)return;const roots:Record<string,number[]>={maze:[110,110,130.81,98,110,164.81,130.81,98],orbit:[130.81,196,261.63,196,146.83,220,293.66,220],repair:[98,147,98,196,110,165,110,220],memory:[196,247,294,392,220,262,330,440],runner:[130.81,196,164.81,261.63,146.83,220,196,293.66]};const ns=roots[this.game]||roots.runner;const f=ns[this.beat++%ns.length];this.sweep(f,f,.19,.018,'sine');if(this.beat%4===0)this.sweep(f/2,f/2,.27,.019,'triangle');this.nextBeat=t+Math.max(.26,.46-level*.015)}
 close(){const a=this.ctx;this.ctx=null;this.master=null;this.noise=null;this.last.clear();this.nextBeat=0;if(a)void a.close().catch(()=>{})}
}
