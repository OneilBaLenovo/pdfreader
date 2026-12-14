import { useState } from 'react';
import { ShieldCheck,History } from 'lucide-react';
import { useLibrary } from '@/hooks/useLibrary';
import PageHeader from '@/components/features/PageHeader';
import PreferenceControls from '@/components/features/PreferenceControls';
import BackupPanel from '@/components/features/BackupPanel';
import ManageFiles from '@/components/features/ManageFiles';
import FormatSupport from '@/components/features/FormatSupport';
import ConfirmDialog from '@/components/features/ConfirmDialog';
import AboutPanel from '@/components/features/AboutPanel';
export default function Settings(){
 const {clearHistory}=useLibrary(),[confirm,setConfirm]=useState(false);
 return <div className="page-shell"><PageHeader title="تنظیمات" subtitle="مطالعه، به سلیقهٔ شما."/><div className="grid xl:grid-cols-[1.3fr_1fr] gap-6 items-start"><div className="space-y-6"><PreferenceControls/><BackupPanel/><ManageFiles/></div><div className="space-y-6"><section className="surface p-6"><ShieldCheck size={26} className="text-primary mb-4"/><h2 className="section-heading">حریم خصوصی</h2><p className="text-muted-foreground text-sm leading-relaxed mt-3">فایل‌ها روی دستگاه شما پردازش می‌شوند. حساب کاربری، فضای ابری، تبدیل آنلاین، رهگیری و بارگذاری سند وجود ندارد. اشتراک‌گذاری فقط یک نسخه را به مقصد انتخابی شما می‌فرستد.</p><button className="secondary-button mt-5" onClick={()=>setConfirm(true)}><History size={17}/>پاک کردن سابقهٔ مطالعه</button></section><FormatSupport/><AboutPanel/></div></div><ConfirmDialog open={confirm} title="سابقه پاک شود؟" description="زمان آخرین مطالعه و جست‌وجوهای اخیر پاک می‌شوند. سندها، نشانک‌ها و موقعیت‌های مطالعه باقی می‌مانند." action="پاک کردن سابقه" onClose={()=>setConfirm(false)} onConfirm={clearHistory}/></div>;
}
