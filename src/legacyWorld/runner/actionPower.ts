export type Power='shield'|'pulse'|'magnet'|'slow'|'heart'
export const POWERS:Record<Power,{label:string;symbol:string;color:string;duration:number;desc:string}>={
 shield:{label:'Щит',symbol:'S',color:'#69dfff',duration:8,desc:'8 секунд защиты от столкновений'},
 pulse:{label:'Импульс',symbol:'✦',color:'#ffc46c',duration:0,desc:'Уничтожает все астероиды на экране'},
 magnet:{label:'Магнит',symbol:'U',color:'#e4a1ff',duration:10,desc:'10 секунд притягивает ближайшие кристаллы'},
 slow:{label:'Замедление',symbol:'◷',color:'#90f0b5',duration:7,desc:'7 секунд замедляет астероиды и кристаллы'},
 heart:{label:'Ремонт',symbol:'+',color:'#ff8d9d',duration:0,desc:'Восстанавливает одну жизнь (максимум три)'}
}
export const powerOrder:Power[]=['shield','magnet','pulse','slow','heart']
