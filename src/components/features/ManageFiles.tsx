import { useState } from 'react';
import { Trash2,Undo2,Files } from 'lucide-react';
import { useLibrary } from '@/hooks/useLibrary';
import { formatBytes } from '@/lib/utils';
import ConfirmDialog from '@/components/features/ConfirmDialog';
import type { DocumentRecord } from '@/types/document';

export default function ManageFiles(){
 const {documents,removeDocument,removeAllDocuments,update}=useLibrary();
 const [pending,setPending]=useState<DocumentRecord|null>(null);
 const [confirmAll,setConfirmAll]=useState(false);
 const totalSize=documents.reduce((sum,document)=>sum+document.size,0);
 return <section id="storage" className="surface p-6 scroll-mt-6">
  <div className="flex items-start justify-between gap-3 mb-2">
   <div className="min-w-0"><h2 className="section-heading">مدیریت فایل‌های افزوده‌شده</h2><p className="caption mt-1">{documents.length.toLocaleString('fa-IR')} فایل · {formatBytes(totalSize)} داده در فضای برنامه</p></div>
   <div className="rounded-2xl bg-primary/10 text-primary p-3 shrink-0"><Files size={21}/></div>
  </div>
  <p className="caption mb-4">نسخه‌های ذخیره‌شده روی این دستگاه را مدیریت کنید. فایل اصلی دستگاه حذف نمی‌شود.</p>
  {documents.length>0&&<div className="flex justify-end mb-3"><button type="button" className="inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2 rounded-xl border border-destructive/30 bg-destructive/5 text-destructive text-sm font-semibold hover:bg-destructive/10 active:scale-[.98] transition" onClick={()=>setConfirmAll(true)}><Trash2 size={17}/>حذف همه فایل‌ها</button></div>}
  <div className="max-h-80 overflow-auto rounded-xl">{documents.map(document=><div className="flex items-center gap-3 border-t py-3" key={document.id}><div className="flex-1 min-w-0"><p className="text-sm font-medium truncate">{document.name}</p><p className="caption text-xs">{formatBytes(document.size)} · {document.removed?'از کتابخانه حذف شده · نسخه باقی است':'در کتابخانه'}</p></div>{document.removed&&<button type="button" className="icon-button" aria-label="بازیابی در کتابخانه" onClick={()=>void update(document.id,{removed:false})}><Undo2 size={18}/></button>}<button type="button" className="icon-button text-destructive" aria-label={`حذف نسخهٔ ${document.name}`} onClick={()=>setPending(document)}><Trash2 size={18}/></button></div>)}</div>
  {!documents.length&&<div className="py-7 text-center rounded-2xl bg-muted/40"><Files size={25} className="mx-auto mb-2 text-muted-foreground"/><p className="caption">نسخه‌ای روی این دستگاه ذخیره نشده است.</p></div>}
  <ConfirmDialog open={confirmAll} title="همه فایل‌ها حذف شوند؟" description={`این کار تمام ${documents.length.toLocaleString('fa-IR')} نسخه ذخیره‌شده، نشانک‌ها و ویرایش‌های وابسته را از فضای Docura حذف می‌کند و قابل بازگشت نیست. فایل‌های اصلی دستگاه دست‌نخورده می‌مانند. پیش از ادامه، از اطلاعات مهم پشتیبان بگیرید.`} action="بله، حذف همه فایل‌ها" onClose={()=>setConfirmAll(false)} onConfirm={removeAllDocuments}/>
  <ConfirmDialog open={!!pending} title="نسخهٔ برنامه حذف شود؟" description="نسخهٔ Docura و نشانک‌های آن برای همیشه حذف می‌شوند. فایل اصلی دستگاه حذف نمی‌شود." action="حذف نسخه" onClose={()=>setPending(null)} onConfirm={async()=>{if(pending)await removeDocument(pending,true);}}/>
 </section>;
}
