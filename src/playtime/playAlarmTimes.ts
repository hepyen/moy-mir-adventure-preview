/** Use the server's start time, not the moment the screen refreshes. */
export function playAlarmTimes(startedAt:string, minutes:number, now:number) {
 const start=Date.parse(startedAt);
 if(!Number.isFinite(start)||!Number.isInteger(minutes)||minutes<=0)return null;
 const endAt=start+minutes*60_000;
 if(endAt<=now)return null;
 const warningAt=endAt-5*60_000;
 return {warningAt:warningAt>now&&warningAt>=start?warningAt:null,endAt};
}
