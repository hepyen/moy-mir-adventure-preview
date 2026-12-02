// Display only. The authoritative conversion is enforced by moymir_arcade_submit.
export const ARCADE_REWARD_DIVISOR=10
export const arcadeReward=(score:number)=>Math.floor(Math.max(0,Number.isFinite(score)?score:0)/ARCADE_REWARD_DIVISOR)
