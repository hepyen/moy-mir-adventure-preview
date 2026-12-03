// Canvas and UUID compatibility for older Android System WebView builds.
export function roundedPath(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number){
 const radius=Math.max(0,Math.min(r,Math.abs(w)/2,Math.abs(h)/2));
 if(typeof c.roundRect==='function'){c.roundRect(x,y,w,h,radius);return}
 const left=Math.min(x,x+w),right=Math.max(x,x+w),top=Math.min(y,y+h),bottom=Math.max(y,y+h)
 c.moveTo(left+radius,top);c.lineTo(right-radius,top);c.quadraticCurveTo(right,top,right,top+radius)
 c.lineTo(right,bottom-radius);c.quadraticCurveTo(right,bottom,right-radius,bottom)
 c.lineTo(left+radius,bottom);c.quadraticCurveTo(left,bottom,left,bottom-radius)
 c.lineTo(left,top+radius);c.quadraticCurveTo(left,top,left+radius,top);c.closePath()
}
export function arcadeRunId(){
 if(typeof globalThis.crypto?.randomUUID==='function')return globalThis.crypto.randomUUID()
 const bytes=new Uint8Array(16);globalThis.crypto.getRandomValues(bytes);bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128
 const hex=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
 return hex.slice(0,8)+'-'+hex.slice(8,12)+'-'+hex.slice(12,16)+'-'+hex.slice(16,20)+'-'+hex.slice(20)
}
export function arcadeError(error:unknown){return error instanceof Error?error.message:String(error)}
