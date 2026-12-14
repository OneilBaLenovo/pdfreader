import { PAGE_LOADERS, READER_LOADERS } from '@/constants/appModules';
import '@/services/pdfWorker';
import spreadsheetWorkerUrl from '@/services/spreadsheet.worker?worker&url';
import appIcon from '@/assets/app-icon.png';
import { withTimeout } from '@/lib/withTimeout';
interface StartupTask { label:string; load:()=>Promise<unknown>; }
async function loadLocalWorker(url:string) {
 const response=await fetch(url);
 if(!response.ok)throw new Error('موتور پردازش همراه برنامه بارگذاری نشد.');
 await response.arrayBuffer();
}
const tasks:StartupTask[] = [
 {label:'فونت وزیرمتن آماده است',load:()=>Promise.all([document.fonts.load('400 16px "Vazirmatn Variable"','مطالعه'),document.fonts.load('700 24px "Vazirmatn Variable"','سندهای من')])},
 ...Object.entries(PAGE_LOADERS).map(([name,load])=>({label:`${({home:'خانه',library:'کتابخانه',browse:'مرور فایل‌ها',bookmarks:'نشانک‌ها',settings:'تنظیمات',reader:'سندخوان'} as Record<string,string>)[name]} آماده است`,load})),
 ...Object.entries(READER_LOADERS).map(([name,load])=>({label:`سندخوان ${({pdf:'پی‌دی‌اف',docx:'ورد',pptx:'اسلاید',spreadsheet:'جدول',epub:'کتاب',text:'متن',image:'تصویر',media:'رسانه'} as Record<string,string>)[name]} آماده است`,load})),
 {label:'پردازشگر پی‌دی‌اف آماده است',load:()=>Promise.resolve()},
 {label:'پردازشگر جدول آماده است',load:()=>loadLocalWorker(spreadsheetWorkerUrl)},
 {label:'تصویر برنامه آماده است',load:()=>new Promise<void>((resolve,reject)=>{const image=new Image();image.onload=()=>resolve();image.onerror=()=>reject(new Error('تصویر همراه برنامه بارگذاری نشد.'));image.src=appIcon;})},
];
export const STARTUP_TASK_COUNT=tasks.length;
const loadedTasks=new Map<string,Promise<unknown>>();
export async function preloadApp(onProgress:(completed:number,label:string)=>void) {
 let completed=0;
 console.log('[Docura] Preparing bundled pages and reader modules');
 await Promise.all(tasks.map(async task=>{
  let pending=loadedTasks.get(task.label);
  if(!pending){pending=withTimeout(Promise.resolve().then(task.load),30000,'آماده‌سازی بیش از حد طول کشید. فضای خالی دستگاه را بررسی کنید و دوباره تلاش کنید.').catch(error=>{loadedTasks.delete(task.label);throw error;});loadedTasks.set(task.label,pending);}
  await pending;onProgress(++completed,task.label);
 }));
 console.log('[Docura] All app modules prepared');
}
