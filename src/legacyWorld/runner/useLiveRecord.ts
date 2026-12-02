import {useRef,useState} from 'react'
import type {ArcadeSound} from './arcadeSound'
export function useLiveRecord(key:string){
 const [best,setBest]=useState(()=>{try{return Math.max(0,Number(localStorage.getItem(key))||0)}catch{return 0}})
 const current=useRef(best),threshold=useRef(best),announced=useRef(false),until=useRef(0),lastWrite=useRef(0)
 const [celebrate,setCelebrate]=useState(false)
 function reset(){threshold.current=current.current;announced.current=false;until.current=0;setCelebrate(false)}
 function update(n:number,audio:ArcadeSound,force=false){
  const now=performance.now()
  if(n>current.current){current.current=n;if(force||now-lastWrite.current>350){lastWrite.current=now;setBest(n);try{localStorage.setItem(key,String(n))}catch{}}}
  if(force){setBest(current.current);try{localStorage.setItem(key,String(current.current))}catch{}}
  if(!announced.current&&threshold.current>0&&n>threshold.current){announced.current=true;until.current=now+3000;setCelebrate(true);audio.play('record')}
  if(until.current&&now>=until.current){until.current=0;setCelebrate(false)}
 }
 return {best,celebrate,reset,update}
}
