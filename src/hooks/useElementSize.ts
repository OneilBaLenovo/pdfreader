import { useLayoutEffect,useRef,useState } from 'react';
interface ElementSize { width:number; height:number; }
export function useElementSize<T extends HTMLElement>() {
 const ref=useRef<T>(null),[size,setSize]=useState<ElementSize>({width:0,height:0});
 useLayoutEffect(()=>{
  const element=ref.current;if(!element)return;
  const measure=()=>{const style=getComputedStyle(element),width=Math.max(0,element.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)),height=Math.max(0,element.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom));setSize(previous=>previous.width===width&&previous.height===height?previous:{width,height});};
  const observer=new ResizeObserver(measure);observer.observe(element);measure();
  return()=>observer.disconnect();
 },[]);
 return {ref,size};
}
