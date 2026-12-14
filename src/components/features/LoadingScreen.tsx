import { AlertCircle,BookOpen,Check,ShieldCheck } from 'lucide-react';
import appIcon from '@/assets/app-icon.png';
interface Props { progress?:number; label?:string; error?:string; onRetry?:()=>void; compact?:boolean; }
export default function LoadingScreen({progress=0,label='در حال آماده‌سازی سندخوان',error,onRetry,compact=false}:Props) {
 const value=Math.max(0,Math.min(100,Number.isFinite(progress)?progress:0));
 return <section className={compact?'startup-screen startup-compact':'startup-screen'} aria-label="راه‌اندازی Docura" aria-busy={!error}>
  <div className="startup-shell">
   <div className="startup-art" aria-hidden="true"><div className="startup-paper startup-paper-back"/><div className="startup-paper startup-paper-front"><span/><span/><span/></div><div className="startup-icon"><img src={appIcon} alt="" width={96} height={96}/></div><span key={Math.floor(value/20)} className="startup-seal"><BookOpen size={19}/></span></div>
   <p className="startup-eyebrow">فضای خصوصی مطالعهٔ شما</p><h1 className="startup-title">Docura</h1><p className="text-muted-foreground mt-3">همهٔ سندهای شما، در یک برنامه.</p>
   {error?<div role="alert" className="startup-feedback"><AlertCircle size={22} className="text-destructive mx-auto mb-3"/><p className="font-semibold">فضای مطالعه باز نشد</p><p className="caption mt-2 break-words">{error}</p><p className="caption mt-2">فایل‌های دستگاه شما تغییری نکرده‌اند.</p>{onRetry&&<button className="primary-button mt-5" onClick={onRetry}>تلاش دوباره</button>}</div>:<div className="startup-feedback" role="status" aria-live="polite"><div className="flex justify-between items-center text-sm mb-3 gap-3"><span className="text-muted-foreground capitalize">{label}</span><span className="font-semibold text-primary tabular-nums">{value.toLocaleString('fa-IR')}٪</span></div><div className="startup-track" role="progressbar" aria-label="آماده‌سازی برنامه" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}><span style={{transform:`scaleX(${value/100})`}}/></div><div className="startup-checks"><span><Check size={14}/>فایل‌های دستگاه</span><span><Check size={14}/>بدون حساب</span><span><Check size={14}/>مطالعهٔ آفلاین</span></div></div>}
   <p className="startup-privacy"><ShieldCheck size={16}/>سندهای شما روی همین دستگاه می‌مانند.</p>
  </div>
 </section>;
}
