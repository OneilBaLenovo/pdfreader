import { useEffect,useState,useRef } from 'react';
import { RotateCw,ChevronLeft,ChevronRight } from 'lucide-react';
import type { ReaderProps } from '@/types/document';
import { useLibrary } from '@/hooks/useLibrary';
import { useElementSize } from '@/hooks/useElementSize';
import { formatBytes } from '@/lib/utils';
export default function ImageReader({blob,document:record,zoom,onLocation,onError}:ReaderProps){
 const [url,setUrl]=useState(''),[rotation,setRotation]=useState(0),[size,setSize]=useState({width:0,height:0}),[pinch,setPinch]=useState(1),[fit,setFit]=useState(true),touch=useRef(0);
 const {documents,open}=useLibrary(),{ref,size:viewport}=useElementSize<HTMLDivElement>(),images=documents.filter(d=>!d.removed&&d.kind==='image'),index=images.findIndex(d=>d.id===record.id);
 useEffect(()=>{const value=URL.createObjectURL(blob);setUrl(value);onLocation({label:'تصویر'});return()=>URL.revokeObjectURL(value);},[blob,onLocation]);
 useEffect(()=>{setFit(false);setPinch(1);},[zoom]);
 const sideways=rotation%180!==0,baseWidth=sideways?size.height:size.width,baseHeight=sideways?size.width:size.height;
 const fitScale=Math.min(1,(viewport.width||1)/(baseWidth||1),(viewport.height||1)/(baseHeight||1)),scale=fitScale*(fit?1:zoom)*pinch;
 const width=size.width*scale,height=size.height*scale,boxWidth=sideways?height:width,boxHeight=sideways?width:height;
 return <div className="min-w-0"><div data-reader-chrome className="bg-card border-b flex flex-wrap items-center gap-3 px-3 sm:px-5 py-3">
  <button className="secondary-button" onClick={()=>setRotation(value=>(value+90)%360)}><RotateCw size={17}/>چرخاندن</button>
  <button className="secondary-button" onClick={()=>{setPinch(1);setFit(true);ref.current?.scrollTo({top:0,left:0});}}>متناسب با صفحه</button>
  <span className="caption">{size.width?`${size.width.toLocaleString('fa-IR')} × ${size.height.toLocaleString('fa-IR')} پیکسل · `:''}{formatBytes(record.size)}</span>
  <div className="ms-auto flex"><button className="icon-button" aria-label="تصویر قبل" disabled={index<=0} onClick={()=>open(images[index-1])}><ChevronLeft size={20} className="direction-icon"/></button><button className="icon-button" aria-label="تصویر بعد" disabled={index<0||index>=images.length-1} onClick={()=>open(images[index+1])}><ChevronRight size={20} className="direction-icon"/></button></div>
 </div><div ref={ref} tabIndex={0} role="region" aria-label="صفحهٔ نمایش تصویر" className="reader-scroll p-4 sm:p-8 overflow-auto" style={{touchAction:'pan-x pan-y'}}
  onTouchStart={event=>{if(event.touches.length===2)touch.current=Math.hypot(event.touches[0].clientX-event.touches[1].clientX,event.touches[0].clientY-event.touches[1].clientY);}}
  onTouchMove={event=>{if(event.touches.length===2&&touch.current){const distance=Math.hypot(event.touches[0].clientX-event.touches[1].clientX,event.touches[0].clientY-event.touches[1].clientY);setPinch(previous=>Math.max(.25,Math.min(4,previous*distance/touch.current)));touch.current=distance;}}}
  onTouchEnd={()=>{touch.current=0;}} onTouchCancel={()=>{touch.current=0;}}>
  <div className="grid place-items-center min-w-full min-h-full" style={{width:boxWidth,height:boxHeight}}><div className="relative shrink-0" style={{width:boxWidth,height:boxHeight}}>
   <img src={url||undefined} alt={record.name} draggable={false} onError={()=>onError('تصویر خراب است یا قالب آن در این دستگاه پشتیبانی نمی‌شود.')} onLoad={event=>setSize({width:event.currentTarget.naturalWidth,height:event.currentTarget.naturalHeight})} className="absolute object-contain select-none" style={{width,height,maxWidth:'none',left:(boxWidth-width)/2,top:(boxHeight-height)/2,transform:`rotate(${rotation}deg)`}}/>
  </div></div>
 </div></div>;
}
