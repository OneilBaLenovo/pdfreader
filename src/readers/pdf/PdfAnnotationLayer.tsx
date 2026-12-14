import { useRef,useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import type { PdfAnnotation,PdfAnnotationMode,PdfAnnotationPoint } from '@/types/document';
interface ViewportLike { width:number; height:number; scale:number; convertToPdfPoint:(x:number,y:number)=>number[]; convertToViewportPoint:(x:number,y:number)=>number[]; }
interface Props { documentId:string; page:number; viewport:ViewportLike; annotations:PdfAnnotation[]; tool:PdfAnnotationMode|null; color:string; width:number; textValue:string; onChange:(next:PdfAnnotation[])=>void; }
function toPdf(viewport:ViewportLike,x:number,y:number):PdfAnnotationPoint{const point=viewport.convertToPdfPoint(x,y);return {x:point[0],y:point[1]};}
function toView(viewport:ViewportLike,point:PdfAnnotationPoint):[number,number]{return viewport.convertToViewportPoint(point.x,point.y) as [number,number];}
export default function PdfAnnotationLayer({documentId,page,viewport,annotations,tool,color,width,textValue,onChange}:Props){
 const svg=useRef<SVGSVGElement>(null),draftRef=useRef<PdfAnnotation|null>(null),[draft,setDraft]=useState<PdfAnnotation|null>(null);
 const localPoint=(event:ReactPointerEvent<SVGSVGElement>)=>{const rect=event.currentTarget.getBoundingClientRect();return toPdf(viewport,event.clientX-rect.left,event.clientY-rect.top);};
 const create=(points:PdfAnnotationPoint[],kind:Exclude<PdfAnnotationMode,'eraser'>,text?:string):PdfAnnotation=>({id:crypto.randomUUID(),documentId,page,tool:kind,color,width:width/viewport.scale,points,text,createdAt:Date.now()});
 const pointerDown=(event:ReactPointerEvent<SVGSVGElement>)=>{
  if(!tool)return;event.preventDefault();const point=localPoint(event);
  if(tool==='eraser'){
   const target=annotations.find(annotation=>annotation.points.some(item=>{const [x,y]=toView(viewport,item);const rect=event.currentTarget.getBoundingClientRect();return Math.hypot(x-(event.clientX-rect.left),y-(event.clientY-rect.top))<Math.max(18,annotation.width*viewport.scale*2+8);}));
   if(target)onChange(annotations.filter(item=>item.id!==target.id));return;
  }
  if(tool==='text'){const value=textValue.trim();if(value)onChange([...annotations,create([point],'text',value)]);return;}
  const next=create([point],tool);draftRef.current=next;setDraft(next);event.currentTarget.setPointerCapture(event.pointerId);
 };
 const pointerMove=(event:ReactPointerEvent<SVGSVGElement>)=>{
  const current=draftRef.current;if(!current)return;const point=localPoint(event);const next={...current,points:current.tool==='pen'||current.tool==='highlighter'?[...current.points,point]:[current.points[0],point]};draftRef.current=next;setDraft(next);
 };
 const pointerUp=(event:ReactPointerEvent<SVGSVGElement>)=>{
  const current=draftRef.current;if(!current)return;const point=localPoint(event);const final={...current,points:current.tool==='pen'||current.tool==='highlighter'?[...current.points,point]:[current.points[0],point]};draftRef.current=null;setDraft(null);if(final.points.length>1)onChange([...annotations,final]);
 };
 const renderAnnotation=(annotation:PdfAnnotation)=>{
  const pts=annotation.points.map(point=>toView(viewport,point)),first=pts[0];if(!first)return null;const last=pts[pts.length-1]||first;const common={stroke:annotation.color,strokeWidth:(annotation.tool==='highlighter'?annotation.width*4:annotation.width)*viewport.scale,strokeLinecap:'round' as const,strokeLinejoin:'round' as const,fill:'none'};
  if(annotation.tool==='pen'||annotation.tool==='highlighter')return <polyline key={annotation.id} points={pts.map(([x,y])=>`${x},${y}`).join(' ')} {...common} opacity={annotation.tool==='highlighter' ? 0.32 : 1}/>;
  if(annotation.tool==='line')return <line key={annotation.id} x1={first[0]} y1={first[1]} x2={last[0]} y2={last[1]} {...common}/>;
  if(annotation.tool==='rectangle')return <rect key={annotation.id} x={Math.min(first[0],last[0])} y={Math.min(first[1],last[1])} width={Math.abs(last[0]-first[0])} height={Math.abs(last[1]-first[1])} {...common}/>;
  if(annotation.tool==='ellipse')return <ellipse key={annotation.id} cx={(first[0]+last[0])/2} cy={(first[1]+last[1])/2} rx={Math.abs(last[0]-first[0])/2} ry={Math.abs(last[1]-first[1])/2} {...common}/>;
  if(annotation.tool==='text'){const fontSize=Math.max(12,annotation.width*4*viewport.scale),boxWidth=Math.max(72,(annotation.text||'').length*fontSize*.58+12),boxHeight=fontSize*1.8;return <g key={annotation.id}><rect x={first[0]-4} y={first[1]-fontSize*1.35} width={boxWidth} height={boxHeight} rx={5} fill="#fff7cc" stroke={annotation.color} strokeWidth={1}/><text x={first[0]+2} y={first[1]+fontSize*.15} fill="#202020" fontSize={fontSize} fontFamily="sans-serif">{annotation.text}</text></g>;}
  return null;
 };
 const preview=draft?renderAnnotation(draft):null;
 return <svg ref={svg} className="pdf-annotation-layer" viewBox={`0 0 ${viewport.width} ${viewport.height}`} width={viewport.width} height={viewport.height} aria-label={`حاشیه‌نویسی صفحه ${page}`} style={{pointerEvents:tool?'auto':'none',touchAction:tool?'none':'auto',cursor:tool==='eraser'?'cell':tool?'crosshair':'default'}} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerUp}>
  {annotations.map(renderAnnotation)}{preview}
 </svg>;
}
