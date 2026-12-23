export const POINTS_PER_LATE_MINUTE=10;
export const MAX_SESSION_PENALTY=100;
export const PENALTY_CAP_MS=600_000;
export function penaltyFor(shownAt:number,finishAt:number){
 if(!Number.isFinite(shownAt)||!Number.isFinite(finishAt)||shownAt<=0||finishAt<shownAt)return 0;
 return Math.min(MAX_SESSION_PENALTY,Math.floor((finishAt-shownAt)/60_000)*POINTS_PER_LATE_MINUTE);
}
