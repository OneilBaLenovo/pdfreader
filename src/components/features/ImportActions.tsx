import { Plus,FolderOpen,ArrowRight,ShieldCheck,Sparkles,LoaderCircle } from 'lucide-react';
import { useLibrary } from '@/hooks/useLibrary';
interface Props { compact?:boolean; hero?:boolean; library?:boolean; }
const FORMAT_CHIPS=['PDF','DOCX','EPUB','XLSX','PPTX'];
export default function ImportActions({compact,hero,library}:Props){
 const {pick,busy}=useLibrary();
 if(library){
  return <section className="relative isolate overflow-hidden rounded-[26px] border border-primary/20 bg-gradient-to-br from-card via-card to-brand-soft p-3 shadow-[0_12px_34px_-22px_hsl(var(--primary)/.55)] sm:p-4">
   <div aria-hidden="true" className="pointer-events-none absolute -end-12 -top-16 h-48 w-48 rounded-full bg-primary/10 blur-3xl"/>
   <div aria-hidden="true" className="pointer-events-none absolute -bottom-20 start-1/3 h-40 w-40 rounded-full bg-primary/10 blur-3xl"/>
   <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center">
    <button type="button" disabled={busy} aria-busy={busy} onClick={()=>pick(true)} className="group relative isolate flex min-h-[112px] min-w-0 flex-1 items-center gap-3 overflow-hidden rounded-[21px] bg-gradient-to-l from-primary via-primary to-[hsl(var(--primary)/.84)] px-4 py-4 text-start text-primary-foreground shadow-lg shadow-primary/20 ring-1 ring-white/20 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-primary/25 active:translate-y-0 sm:gap-4 sm:px-5">
     <span aria-hidden="true" className="pointer-events-none absolute -end-8 -top-12 h-36 w-36 rounded-full border border-white/15 bg-white/10 transition-transform duration-500 group-hover:scale-125"/>
     <span aria-hidden="true" className="pointer-events-none absolute -bottom-16 start-1/3 h-32 w-32 rounded-full bg-white/10 blur-2xl"/>
     <span className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-[18px] border border-white/25 bg-white/15 shadow-inner backdrop-blur-sm transition-transform duration-300 group-hover:scale-105 sm:h-[62px] sm:w-[62px]">
      {busy?<LoaderCircle size={27} className="animate-spin"/>:<Plus size={29} strokeWidth={2.2}/>}
      {!busy&&<span className="absolute -end-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-white text-primary shadow-sm"><Sparkles size={11} strokeWidth={2.5}/></span>}
     </span>
     <span className="relative min-w-0 flex-1">
      <span className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold tracking-wide text-white/75"><Sparkles size={12}/> فضای مطالعهٔ شما</span>
      <span className="block text-lg font-extrabold leading-snug sm:text-xl">{busy?'در حال افزودن فایل…':'افزودن به کتابخانه'}</span>
      <span className="mt-1 block text-[11px] leading-relaxed text-white/85 sm:text-xs">فایل‌هایتان را وارد کنید و همیشه در دسترس داشته باشید.</span>
     </span>
     <span aria-hidden="true" className="relative hidden h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/10 transition-transform duration-300 group-hover:-translate-x-1 sm:flex"><ArrowRight size={19} className="direction-icon"/></span>
    </button>
    <button type="button" disabled={busy} onClick={()=>pick(false)} className="group flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-[18px] border border-border/80 bg-card/85 px-4 text-sm font-semibold text-foreground shadow-sm transition-all duration-200 hover:border-primary/35 hover:bg-brand-soft sm:min-h-[112px] sm:w-[116px] sm:flex-col sm:gap-2 sm:px-3">
     <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-secondary text-muted-foreground transition-colors group-hover:bg-primary/10 group-hover:text-primary"><FolderOpen size={19}/></span>
     <span className="text-center leading-tight">باز کردن موقت</span>
    </button>
   </div>
   <div className="relative mt-3 flex flex-wrap items-center justify-between gap-2 px-1">
    <div className="flex flex-wrap items-center gap-1.5">{FORMAT_CHIPS.map((chip,index)=><span key={chip} className="rounded-full border border-border/70 bg-card/75 px-2.5 py-1 text-[10px] font-semibold text-muted-foreground">{chip}</span>)}</div>
    <span className="inline-flex items-center gap-1.5 text-[10px] font-medium text-muted-foreground"><ShieldCheck size={13} className="text-primary"/>خصوصی و ذخیره‌شده روی دستگاه</span>
   </div>
  </section>;
 }
 if(hero){
  return <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
   <div className="relative flex-1 min-w-0">
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-4 top-5 -bottom-2 rounded-3xl bg-primary/40 blur-xl motion-safe:animate-pulse"/>
    <button type="button" disabled={busy} aria-busy={busy} onClick={()=>pick(true)} className="group relative isolate flex w-full items-center gap-4 overflow-hidden rounded-3xl bg-gradient-to-l from-primary via-primary to-primary/80 p-4 sm:p-5 text-start text-primary-foreground shadow-lg shadow-primary/30 ring-1 ring-white/25">
     <span aria-hidden="true" className="pointer-events-none absolute -top-10 -end-8 h-32 w-32 rounded-full bg-white/20 blur-2xl"/>
     <span aria-hidden="true" className="pointer-events-none absolute -bottom-12 start-1/4 h-28 w-28 rounded-full bg-white/10 blur-2xl"/>
     <span aria-hidden="true" className="relative flex h-14 w-14 sm:h-16 sm:w-16 shrink-0 items-center justify-center rounded-2xl bg-white/20 ring-1 ring-white/35 backdrop-blur-sm transition-transform duration-200 group-hover:scale-105">
      <Plus size={30} strokeWidth={2.4} className={busy?'animate-spin':''}/>
     </span>
     <span className="relative min-w-0 flex-1">
      <span className="block text-lg sm:text-xl font-bold leading-snug">{busy?'در حال افزودن…':'افزودن به کتابخانه'}</span>
      <span className="mt-0.5 block text-xs sm:text-sm opacity-90">پی‌دی‌اف، ورد، کتاب، جدول و اسلاید. فایل‌ها فقط روی دستگاه شما می‌مانند.</span>
      <span aria-hidden="true" className="mt-2 flex flex-wrap gap-1.5">{FORMAT_CHIPS.map(chip=><span key={chip} className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold tracking-wide">{chip}</span>)}</span>
     </span>
     <span aria-hidden="true" className="relative hidden sm:flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/20 ring-1 ring-white/30 transition-transform duration-200 rtl:group-hover:-translate-x-1 ltr:group-hover:translate-x-1">
      <ArrowRight size={20} className="direction-icon"/>
     </span>
    </button>
   </div>
   <button type="button" disabled={busy} onClick={()=>pick(false)} className="secondary-button rounded-2xl sm:flex-col sm:gap-1.5 sm:rounded-3xl sm:px-6"><FolderOpen size={18}/>باز کردن موقت</button>
  </div>;
 }
 return <div className="flex flex-wrap items-center gap-3"><button disabled={busy} onClick={()=>pick(true)} className="primary-button"><Plus size={18}/>افزودن به کتابخانه</button><button disabled={busy} onClick={()=>pick(false)} className="secondary-button"><FolderOpen size={18}/>{compact?'باز کردن موقت':'باز کردن بدون افزودن'}</button></div>;
}
