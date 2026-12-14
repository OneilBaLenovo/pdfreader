import { useRef } from 'react';
import { Download,Share2 } from 'lucide-react';
import { toast } from 'sonner';
import { shareFile,downloadBlob } from '@/services/share';
import { isNative } from '@/services/storage';
import { formatBytes } from '@/lib/utils';
interface Props { blob:Blob; name:string; busy:boolean; onBusy:(busy:boolean)=>void; }
export default function BackupExportActions({blob,name,busy,onBusy}:Props) {
 const native=isNative(),lock=useRef(false);
 const share=()=>{if(lock.current||busy)return;lock.current=true;onBusy(true);void shareFile(blob,name).then(result=>{if(result==='downloaded')toast.success('دریافت پشتیبان آغاز شد');else if(result==='shared')toast.info('پنجرهٔ اشتراک‌گذاری بسته شد. پشتیبان را در مقصد انتخاب‌شده نگه دارید.');}).catch(error=>toast.error(error instanceof Error?error.message:'اشتراک‌گذاری پشتیبان انجام نشد.')).finally(()=>{lock.current=false;onBusy(false);});};
 return <div className="rounded-xl border border-primary/25 bg-brand-soft p-4 mt-4"><p className="text-sm font-semibold text-primary">پشتیبان شما آماده است · {formatBytes(blob.size)}</p><p className="caption mt-1 break-all">{name}</p><div className="flex flex-wrap gap-2 mt-3">{!native&&<button className="secondary-button" disabled={busy} onClick={()=>{downloadBlob(blob,name);toast.success('دریافت پشتیبان آغاز شد');}}><Download size={17}/>ذخیرهٔ پشتیبان</button>}<button className="secondary-button" disabled={busy} onClick={share}><Share2 size={17}/>{native?'اشتراک‌گذاری / ذخیره':'اشتراک‌گذاری پشتیبان'}</button></div>{native&&<p className="caption mt-3">در پنجرهٔ اشتراک‌گذاری اندروید یک مدیر فایل یا برنامهٔ دارای قابلیت ذخیره انتخاب کنید. اشتراک‌گذاری کتابخانهٔ اصلی را تغییر نمی‌دهد.</p>}</div>;
}
