import { useLayoutEffect } from 'react';
import { useLocation,type Location } from 'react-router-dom';
interface Props { location?:Location; }
export default function ScrollReset({location}:Props) {
 const current=useLocation();
 const {pathname,hash,key}=location||current;
 useLayoutEffect(()=>{
  const previous=history.scrollRestoration;history.scrollRestoration='manual';
  document.documentElement.scrollTop=0;document.body.scrollTop=0;window.scrollTo({top:0,left:0,behavior:'instant'});
  const frame=requestAnimationFrame(()=>{
   window.scrollTo({top:0,left:0,behavior:'instant'});
   if(!pathname.startsWith('/reader/'))document.querySelectorAll<HTMLElement>('main [data-section-scroll]').forEach(element=>element.scrollTo({top:0,left:0}));
   if(hash){const target=document.getElementById(hash.slice(1));target?.scrollIntoView({block:'start',behavior:'instant'});}
  });
  return()=>{cancelAnimationFrame(frame);history.scrollRestoration=previous;};
 },[pathname,hash,key]);
 return null;
}
