import { useEffect,useState,useRef,useCallback,useMemo } from 'react';
import { useParams,useLocation,useSearchParams,Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { App } from '@capacitor/app';
import { useLibrary } from '@/hooks/useLibrary';
import { readFile,isNative } from '@/services/storage';
import ReaderToolbar from '@/components/features/ReaderToolbar';
import UniversalDocumentEditor from '@/components/features/UniversalDocumentEditor';
import ReaderErrorBoundary from '@/components/features/ReaderErrorBoundary';
import ReaderRouter from '@/readers/ReaderRouter';
import type { ReadingLocation } from '@/types/document';
import { useReaderInsets } from '@/hooks/useReaderInsets';
interface RouteState { location?:ReadingLocation; }
export default function Reader(){
 useReaderInsets();
 const {id}=useParams(),route=useLocation(),[params]=useSearchParams(),{documents,temporary,loading,update,settings}=useLibrary(),record=documents.find(d=>d.id===id)|| (temporary?.document.id===id?temporary.document:undefined),persistent=documents.some(d=>d.id===id),[zoom,setZoom]=useState(record?.kind==='pdf'?settings.pdfZoom:1),[query,setQuery]=useState(params.get('q')||''),[error,setError]=useState('');
 const initial=useMemo(()=>(route.state as RouteState|null)?.location||(settings.remember?record?.location:{})||{},[id]);const [current,setCurrent]=useState<ReadingLocation>(initial),latest=useRef<{location?:ReadingLocation;total?:number}>({}),timer=useRef<ReturnType<typeof setTimeout>>();const updateRef=useRef(update),rememberRef=useRef(settings.remember);updateRef.current=update;rememberRef.current=settings.remember;
 const {data:blob,error:storageError}=useQuery({queryKey:['file',id],enabled:!!record,queryFn:()=>temporary?.document.id===id?Promise.resolve(temporary.blob):readFile(record!),gcTime:0,staleTime:Infinity,retry:false});
 const save=useCallback(()=>{if(id&&persistent&&latest.current.location&&rememberRef.current)void updateRef.current(id,{location:latest.current.location,total:latest.current.total}).catch(()=>toast.error('موقعیت مطالعه ذخیره نشد. فضای دستگاه را بررسی کنید.'));},[id,persistent]);
 const onLocation=useCallback((location:ReadingLocation,total?:number)=>{latest.current={location,total};setCurrent(location);clearTimeout(timer.current);timer.current=setTimeout(save,500);},[save]);
 const onText=useCallback((text:string)=>{if(id&&persistent)void updateRef.current(id,{text:text.slice(0,500000),indexed:true});},[id,persistent]);const onError=useCallback((message:string)=>{setError(message);console.error('[Docura]',message);},[]);
 useEffect(()=>{if(id&&persistent)void updateRef.current(id,{lastOpened:Date.now()});const visibility=()=>{if(document.visibilityState==='hidden')save();};document.addEventListener('visibilitychange',visibility);const listener=isNative()?App.addListener('appStateChange',({isActive})=>{if(!isActive)save();}):null;return()=>{clearTimeout(timer.current);save();document.removeEventListener('visibilitychange',visibility);void listener?.then(handle=>handle.remove());};},[id,persistent,save]);
 if(loading)return <p className="p-10 text-muted-foreground">در حال باز کردن کتابخانهٔ دستگاه…</p>;if(!record)return <div className="page-shell"><h1 className="text-2xl font-semibold">این سند دیگر در دسترس نیست</h1><p className="text-muted-foreground mt-4">فایل‌های موقت فقط تا پایان این نشست نگه داشته می‌شوند. برای مطالعه، فایل را دوباره انتخاب کنید.</p><Link to="/browse" className="secondary-button mt-5">انتخاب فایل</Link></div>;
 return <div data-reader-root className="min-h-screen min-w-0"><ReaderToolbar document={record} blob={blob} persistent={persistent} location={current} zoom={zoom} setZoom={setZoom} query={query} setQuery={setQuery}/>{error||storageError?<div role="alert" className="surface p-8 m-5 max-w-2xl mx-auto"><AlertCircle className="text-destructive mb-4"/><h2 className="text-xl font-semibold">باز کردن این سند ممکن نشد</h2><p className="text-muted-foreground mt-3 break-words">{error||String(storageError)}</p><p className="caption mt-4">فایل اصلی دستگاه تغییری نکرده است. یک نسخه را با برنامهٔ دیگری باز کنید یا فایل اصلی را دوباره اضافه کنید.</p><Link className="secondary-button mt-5" to="/browse">انتخاب فایل دیگر</Link></div>:blob?<ReaderErrorBoundary key={id}><><ReaderRouter document={record} blob={blob} zoom={zoom} query={query} location={initial} onLocation={onLocation} onText={onText} onError={onError}/><UniversalDocumentEditor document={record} blob={blob} persistent={persistent} location={current}/></></ReaderErrorBoundary>:<p className="p-8 text-muted-foreground" role="status">در حال خواندن نسخهٔ ذخیره‌شده در برنامه…</p>}</div>;
}
