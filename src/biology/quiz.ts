import unit1 from './unit1.txt?raw';
import unit4 from './unit4.txt?raw';
export type Q={id:string;unit:string;group:number;text:string;options:string[];explanation:string};
export type Presented=Q&{choices:string[];correct:number};
export const units=[{id:'1',title:'Los seres vivos',emoji:'🔬',groups:['Origen de la vida y biomoléculas','Células y organización','Funciones vitales','Reproducción, evolución y biodiversidad','Clasificación y microorganismos']},{id:'4',title:'Hongos, algas y plantas',emoji:'🌿',groups:['Hongos','Algas y líquenes','Plantas, nutrición y fotosíntesis','Musgos, helechos y gimnospermas','Angiospermas, flores y semillas','Flora de Andalucía']}];
export const bank:Q[]=[unit1,unit4].flatMap(raw=>raw.trim().split('\n').map((line,i)=>{const [unit,group,text,a,b,c,d,explanation]=line.split('|');return {id:unit+'-'+(i+1),unit,group:Number(group),text,options:[a,b,c,d],explanation}}));
function rand(n:number){const a=new Uint32Array(1),limit=Math.floor(4294967296/n)*n;do{crypto.getRandomValues(a)}while(a[0]>=limit);return a[0]%n}
export function shuffle<T>(input:T[]):T[]{const a=[...input];for(let i=a.length-1;i>0;i--){const j=rand(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
export function makeAttempt(pool:Q[],count:number,previous:Map<string,number>):Presented[]{return shuffle(pool).slice(0,count).map(q=>{const wrong=shuffle(q.options.slice(1));const allowed=[0,1,2,3].filter(i=>i!==previous.get(q.id));const correct=allowed[rand(allowed.length)];const choices=[...wrong];choices.splice(correct,0,q.options[0]);previous.set(q.id,correct);return {...q,choices,correct}})}
