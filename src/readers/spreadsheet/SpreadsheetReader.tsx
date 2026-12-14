import { useState,useEffect,useMemo } from 'react';
import * as XLSX from '@/lib/spreadsheet';
import SpreadsheetWorker from '@/services/spreadsheet.worker?worker';
import type { ReaderProps } from '@/types/document';
import { checkArchive } from '@/services/archive';
import SpreadsheetGrid from '@/readers/spreadsheet/SpreadsheetGrid';
export default function SpreadsheetReader({blob,document:record,zoom,query,location,onLocation,onText,onError}:ReaderProps){
 const [workbook,setWorkbook]=useState<XLSX.WorkBook|null>(null),[sheetName,setSheetName]=useState(''),[match,setMatch]=useState(0);
 useEffect(()=>{
  let active=true;
  const worker=new SpreadsheetWorker(),timer=setTimeout(()=>{worker.terminate();if(active)onError('پردازش جدول بیش از ۳۰ ثانیه طول کشید. فایل کوچک‌تری انتخاب کنید.');},30000);
  worker.onmessage=(event:MessageEvent<{workbook?:XLSX.WorkBook;error?:string}>)=>{
   clearTimeout(timer);if(!active)return;if(event.data.error){onError(event.data.error);return;}
   const book=event.data.workbook!;if(!book.SheetNames.length){onError('این فایل هیچ برگه‌ای ندارد.');return;}
   setWorkbook(book);const initialSheet=book.SheetNames.includes(location.sheet||'')?location.sheet!:book.SheetNames[0];setSheetName(initialSheet);
   onLocation({sheet:initialSheet,scroll:location.scroll||0,label:`برگه: ${initialSheet}`},book.SheetNames.length);
   const index=async()=>{let text='';for(const sheet of Object.values(book.Sheets)){const keys=Object.keys(sheet);for(let i=0;i<keys.length;i++){if(!active)return;const key=keys[i];if(key.startsWith('!'))continue;const cell=sheet[key] as XLSX.CellObject;text+=(cell.w??String(cell.v??''))+' ';if(text.length>500000)break;if(i%5000===0)await new Promise(resolve=>setTimeout(resolve,0));}if(text.length>500000)break;}if(active)onText(text.slice(0,500000));};
   void index();worker.terminate();
  };
  worker.onerror=()=>{clearTimeout(timer);onError('موتور جدول نتوانست این فایل را پردازش کند.');};
  void(record.extension==='xlsx'?checkArchive(blob):Promise.resolve()).then(()=>blob.arrayBuffer()).then(buffer=>{if(active)worker.postMessage(buffer,[buffer]);}).catch(error=>onError(`باز کردن جدول ممکن نشد: ${String(error)}`));
  return()=>{active=false;clearTimeout(timer);worker.terminate();};
 },[blob,record.extension,location.sheet,location.scroll,onText,onLocation,onError]);
 const results=useMemo(()=>{const found:{sheet:string;row:number;column:number}[]=[];if(!workbook||!query)return found;for(const name of workbook.SheetNames){const sheet=workbook.Sheets[name];for(const key of Object.keys(sheet)){if(key.startsWith('!'))continue;const cell=sheet[key] as XLSX.CellObject,value=cell.w??String(cell.v??'');if(value.toLocaleLowerCase().includes(query.toLocaleLowerCase())){const address=XLSX.utils.decode_cell(key);found.push({sheet:name,row:address.r,column:address.c});if(found.length===5000)return found;}}}return found;},[workbook,query]);
 useEffect(()=>{setMatch(0);if(results[0])setSheetName(results[0].sheet);},[results]);
 if(!workbook)return <p className="p-8 text-muted-foreground" role="status">در حال پردازش جدول روی دستگاه…</p>;
 const current=results[match];
 return <div className="min-w-0"><div data-reader-chrome className="bg-card border-b p-3 flex gap-2 overflow-auto">{workbook.SheetNames.map(name=><button className={`secondary-button whitespace-nowrap ${name===sheetName?'bg-brand-soft text-primary':''}`} key={name} onClick={()=>{setSheetName(name);onLocation({sheet:name,label:`برگه: ${name}`},workbook.SheetNames.length);}}>{name}</button>)}</div><div data-reader-chrome className="px-5 py-3 flex flex-wrap gap-3 items-center"><p className="caption flex-1">فقط خواندنی · مقدار ذخیره‌شدهٔ فرمول‌ها · حداکثر ۱۰۰٬۰۰۰ ردیف در هر برگه.</p>{query&&<button className="secondary-button text-sm" disabled={!results.length} onClick={()=>{const next=(match+1)%results.length;setMatch(next);setSheetName(results[next].sheet);}}>{results.length.toLocaleString('fa-IR')} سلول مرتبط · بعدی</button>}</div><SpreadsheetGrid key={sheetName} sheet={workbook.Sheets[sheetName]} name={sheetName} zoom={zoom} query={query} row={current?.sheet===sheetName?current.row:-1} column={current?.column||0} location={location} onLocation={onLocation}/></div>;
}
