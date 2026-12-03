export type ArcadeId='maze'|'orbit'|'repair'|'memory'
export const GAMES=[
 {id:'runner',icon:'⚡',name:'Энергорывок',desc:'10 секторов, воздушные дроны и двойные барьеры',robot:'Любой робот'},
 {id:'maze',icon:'🧭',name:'Станция «Вектор»',desc:'12 миссий: рикошеты, электрические ловушки и фаза',robot:'Вектор'},
 {id:'orbit',icon:'☄️',name:'Орбитальный патруль',desc:'12 секторов: самонаведение, эскадрильи и 3 флагмана',robot:'Страж'},
 {id:'repair',icon:'🔧',name:'Побег с фабрики',desc:'12 цехов: лифты, конвейеры, пропасти, стрельба и 3 стража',robot:'Титан'},
 {id:'memory',icon:'📡',name:'Энергетический прорыв',desc:'12 уровней: разные формации, броня и энергетические ядра',robot:'Атлас'}
] as const
export const N=9
export function maze(rng=Math.random){
 const cells=Array(N*N).fill(1),stack=[0];cells[0]=0;
 while(stack.length){const a=stack.at(-1)!,x=a%N,y=Math.floor(a/N),next=[[2,0],[-2,0],[0,2],[0,-2]].filter(([dx,dy])=>x+dx>=0&&x+dx<N&&y+dy>=0&&y+dy<N&&cells[a+dx+dy*N]);if(!next.length){stack.pop();continue}const [dx,dy]=next[Math.floor(rng()*next.length)],b=a+dx+dy*N;cells[a+(dx+dy*N)/2]=0;cells[b]=0;stack.push(b)}
 const available=cells.map((v,i)=>!v&&i>0&&i!==N*N-1?i:-1).filter(i=>i>=0),keys:number[]=[];for(let i=0;i<3;i++)keys.push(available.splice(Math.floor(rng()*available.length),1)[0]);return {cells,keys}
}
export function move(cells:number[],pos:number,dx:number,dy:number){const x=pos%N+dx,y=Math.floor(pos/N)+dy;return x>=0&&x<N&&y>=0&&y<N&&!cells[y*N+x]?y*N+x:pos}
export function flip(cells:boolean[],i:number){const next=[...cells],x=i%4,y=Math.floor(i/4);for(const [dx,dy] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]])if(x+dx>=0&&x+dx<4&&y+dy>=0&&y+dy<4)next[(y+dy)*4+x+dx]=!next[(y+dy)*4+x+dx];return next}
export function repair(rng=Math.random){let cells=Array(16).fill(true) as boolean[];const moves:number[]=[];for(let i=0;i<6;i++){const j=Math.floor(rng()*16);moves.push(j);cells=flip(cells,j)}if(cells.every(Boolean)){moves.push(0);cells=flip(cells,0)}return {cells,moves}}
export type Orb={lane:number;y:number;gem:boolean}
export type Orbit={lane:number;time:number;lives:number;gems:number;objects:Orb[];next:number;done:boolean}
export function newOrbit():Orbit{return {lane:1,time:0,lives:3,gems:0,objects:[],next:.5,done:false}}
export function orbitStep(s:Orbit,dt:number,rng=Math.random){if(s.done)return;dt=Math.min(.1,dt);s.time=Math.min(60,s.time+dt);s.next-=dt;if(s.next<=0){const hazard=Math.floor(rng()*3);s.objects.push({lane:hazard,y:-.09,gem:false},{lane:(hazard+1+Math.floor(rng()*2))%3,y:-.09,gem:true});s.next=Math.max(.56,1.3-s.time*.012)}const speed=.37+s.time*.007;for(const o of s.objects){const old=o.y;o.y+=dt*speed;if(old<.79&&o.y>=.79&&o.lane===s.lane){if(o.gem)s.gems++;else s.lives--}}s.objects=s.objects.filter(o=>o.y<1.08);if(s.lives<=0||s.time>=60-1e-8){s.time=Math.min(60,Math.round(s.time*1000)/1000);s.done=true}}
