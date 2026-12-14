import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';
import { Filesystem,Directory } from '@capacitor/filesystem';
import { isNative } from '@/services/storage';
import { writeNativeBlob } from '@/services/nativeFiles';
import { safeFileName,sharingMime } from '@/lib/shareUtils';
export type ShareOutcome='shared'|'downloaded'|'cancelled';
const cancelled=(error:unknown)=>error instanceof Error&&error.name==='AbortError'||/cancel|dismiss|abort/i.test(String(error));
async function cleanupShareCache(){
 const {files}=await Filesystem.readdir({path:'share',directory:Directory.Cache}).catch(()=>({files:[]}));
 await Promise.all(files.filter(file=>file.type==='directory'&&file.mtime<Date.now()-24*60*60*1000).map(file=>Filesystem.rmdir({path:`share/${file.name}`,directory:Directory.Cache,recursive:true}).catch(()=>undefined)));
}
export async function shareFile(blob:Blob,name:string):Promise<ShareOutcome>{
 const filename=safeFileName(name);
 if(isNative()){
  if(!Capacitor.isPluginAvailable('Share')||!Capacitor.isPluginAvailable('Filesystem'))throw new Error('اشتراک‌گذاری دستگاه نصب نیست. بسته‌های @capacitor/share@8 و @capacitor/filesystem@8 را نصب و دستور cap sync android را اجرا کنید.');
  const {value}=await Share.canShare();if(!value)throw new Error('مقصد اشتراک‌گذاری وجود ندارد. یک مدیر فایل یا برنامهٔ پذیرندهٔ سند نصب کنید.');
  await cleanupShareCache();const path=`share/${crypto.randomUUID()}/${filename}`;
  await writeNativeBlob(path,Directory.Cache,blob).catch(async error=>{await Filesystem.deleteFile({path,directory:Directory.Cache}).catch(()=>undefined);throw error;});
  const {uri}=await Filesystem.getUri({directory:Directory.Cache,path});
  return Share.share({title:filename,dialogTitle:'اشتراک‌گذاری یا ذخیرهٔ نسخه',files:[uri]}).then(()=>'shared' as const).catch(error=>{if(cancelled(error))return 'cancelled' as const;throw error;});
 }
 const file=new File([blob],filename,{type:sharingMime(blob.type,filename)});
 if(navigator.share&&navigator.canShare?.({files:[file]})){
  return navigator.share({files:[file],title:filename}).then(()=>'shared' as const).catch(error=>{if(cancelled(error))return 'cancelled' as const;if(error instanceof DOMException&&['NotAllowedError','SecurityError'].includes(error.name)){downloadBlob(blob,filename);return 'downloaded' as const;}throw error;});
 }
 downloadBlob(blob,filename);return 'downloaded';
}
export function downloadBlob(blob:Blob,name:string){
 if(isNative())throw new Error('برای انتخاب مقصد در اندروید از «اشتراک‌گذاری / ذخیره» استفاده کنید.');
 const url=URL.createObjectURL(blob),anchor=document.createElement('a');anchor.href=url;anchor.download=safeFileName(name);anchor.style.display='none';document.body.appendChild(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
