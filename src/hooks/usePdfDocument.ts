import { useEffect,useState,useRef } from 'react';
import { getDocument,type PDFDocumentProxy } from 'pdfjs-dist';
import '@/services/pdfWorker';
export function usePdfDocument(blob:Blob,onError:(message:string)=>void){
 const [pdf,setPdf]=useState<PDFDocumentProxy|null>(null),[password,setPassword]=useState<number|null>(null),callback=useRef<(value:string)=>void>();
 useEffect(()=>{let active=true;let loaded:PDFDocumentProxy|null=null;void blob.arrayBuffer().then(buffer=>{if(!active)return null;const task=getDocument({data:new Uint8Array(buffer),cMapUrl:`${import.meta.env.BASE_URL}pdf/cmaps/`,cMapPacked:true,standardFontDataUrl:`${import.meta.env.BASE_URL}pdf/standard_fonts/`,wasmUrl:`${import.meta.env.BASE_URL}pdf/wasm/`,isEvalSupported:false});task.onPassword=(update,reason)=>{callback.current=update;setPassword(reason);};return task.promise;}).then(value=>{if(!value)return;if(active){loaded=value;setPdf(value);console.log('[Docura] PDF loaded',{pages:value.numPages});}else{void value.cleanup();}}).catch(error=>{if(active)onError(`باز کردن پی‌دی‌اف ممکن نشد: ${String(error)}`);});return()=>{active=false;void loaded?.cleanup();};},[blob,onError]);
 return {pdf,password,unlock:(value:string)=>{callback.current?.(value);setPassword(null);},cancel:()=>{setPassword(null);onError('ورود رمز لغو شد. برای تلاش دوباره، پی‌دی‌اف را باز کنید.');}};
}
