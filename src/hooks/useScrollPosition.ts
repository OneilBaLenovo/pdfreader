import { useEffect,type RefObject } from 'react';
import type { ReadingLocation } from '@/types/document';
export function useScrollPosition(ref:RefObject<HTMLElement>,ready:boolean,location:ReadingLocation,onLocation:(location:ReadingLocation)=>void){
 useEffect(()=>{const element=ref.current;if(!ready||!element)return;element.scrollTop=location.scroll||0;const listener=()=>onLocation({scroll:element.scrollTop,label:`موقعیت مطالعه · ${Math.round(element.scrollTop/Math.max(1,element.scrollHeight-element.clientHeight)*100).toLocaleString('fa-IR')}٪`});element.addEventListener('scroll',listener,{passive:true});return()=>element.removeEventListener('scroll',listener);},[ref,ready,onLocation,location]);
}
