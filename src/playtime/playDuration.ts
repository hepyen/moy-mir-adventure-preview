export const SESSION_MAX=120;
export const PLAY_PRESETS=[10,20,30,40,60,80,100,120] as const;
export const DAILY_PRESETS=[10,20,30,40,50,60,70,80,90,100,110,120] as const;
export function durationLabel(minutes:number){
 const hours=Math.floor(minutes/60), rest=minutes%60;
 return hours?rest?`${hours} ч ${rest} мин`:`${hours} ч`:`${rest} мин`;
}
export function allowableMinutes(balance:number,daily:number,used:number){
 return Math.max(0,Math.min(SESSION_MAX,Math.floor(balance),Math.floor(daily-used)));
}
export function validRequestedMinutes(value:number, available:number){
 return Number.isInteger(value)&&value>=1&&value<=available&&value<=SESSION_MAX;
}

export function availableBankSpace(balance:number){return Math.max(0,120-Math.ceil(Math.max(0,balance)));}
