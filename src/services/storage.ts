import { Capacitor } from '@capacitor/core';
import { Filesystem,Directory } from '@capacitor/filesystem';
import { FilePicker } from '@capawesome/capacitor-file-picker';
import { database } from '@/services/database';
import { encodeBlob,writeNativeBlob } from '@/services/nativeFiles';
import type { DocumentRecord } from '@/types/document';
export const isNative=()=>Capacitor.isNativePlatform();
export const blobBase64=encodeBlob;
export function fromBase64(data:string,type='application/octet-stream'){const raw=atob(data);return new Blob([Uint8Array.from(raw,c=>c.charCodeAt(0))],{type});}
function requireFilesystem(){if(!Capacitor.isPluginAvailable('Filesystem'))throw new Error('ذخیره‌سازی دستگاه نصب نیست. بستهٔ @capacitor/filesystem@8 را نصب و دستور cap sync android را اجرا کنید.');}
async function fetchLocalFile(uri:string){const response=await fetch(Capacitor.convertFileSrc(uri));if(!response.ok)throw new Error('خواندن فایل انتخاب‌شده ممکن نشد.');return response.blob();}
export async function saveFile(id:string,blob:Blob){
 if(isNative()){
  requireFilesystem();const path=`documents/${id}`;
  await writeNativeBlob(path,Directory.Data,blob).catch(async error=>{await Filesystem.deleteFile({path,directory:Directory.Data}).catch(()=>undefined);throw error;});
  return 'native' as const;
 }
 await(await database).put('files',blob,id);return 'browser' as const;
}
export async function readFile(document:DocumentRecord){
 if(document.storage==='native'){
  requireFilesystem();const path=`documents/${document.id}`,{uri}=await Filesystem.getUri({path,directory:Directory.Data});
  try {
   return await fetchLocalFile(uri);
  } catch (fetchError) {
   try {
    const result=await Filesystem.readFile({path,directory:Directory.Data});
    return typeof result.data==='string'?fromBase64(result.data,document.mime):result.data;
   } catch (readError) {
    console.warn('[Docura] Native document file is unavailable',document.id,fetchError,readError);
    throw new Error('نسخهٔ ذخیره‌شده پیدا نشد. پشتیبان کامل را بازیابی کنید یا فایل اصلی را دوباره اضافه کنید.');
   }
  }
 }
 const blob=await(await database).get('files',document.id);if(!blob)throw new Error('نسخهٔ ذخیره‌شده پیدا نشد. پشتیبان کامل را بازیابی کنید یا فایل اصلی را دوباره اضافه کنید.');return blob;
}
export async function deleteCopy(document:DocumentRecord){if(document.storage==='native'){requireFilesystem();await Filesystem.deleteFile({path:`documents/${document.id}`,directory:Directory.Data});}else await(await database).delete('files',document.id);}
interface NativePickerOptions { maxBytes?:number; types?:string[]; }
export async function pickNative(multiple:boolean,{maxBytes=50*1024*1024,types}:NativePickerOptions={}){
 if(!Capacitor.isPluginAvailable('FilePicker'))throw new Error('انتخابگر اندروید نصب نیست. بستهٔ @capawesome/capacitor-file-picker@8 را نصب و دستور cap sync android را اجرا کنید.');
 const result=await FilePicker.pickFiles({limit:multiple?0:1,readData:false,types});const files:File[]=[];
 for(const picked of result.files){
  const message=`حجم فایل از محدودیت ${Math.round(maxBytes/1024/1024).toLocaleString('fa-IR')} مگابایت بیشتر است.`;
  if(picked.size>maxBytes)throw new Error(message);
  let blob=picked.blob;
  if(!blob&&picked.webPath)blob=await fetch(picked.webPath).then(response=>{if(!response.ok)throw new Error('خواندن فایل دستگاه ممکن نشد.');return response.blob();}).catch(()=>undefined);
  if(!blob&&picked.path){requireFilesystem();blob=await fetchLocalFile(picked.path).catch(async()=>{const result=await Filesystem.readFile({path:picked.path!});return typeof result.data==='string'?fromBase64(result.data,picked.mimeType):result.data;});}
  if(!blob)throw new Error('ارائه‌دهنده اجازهٔ خواندن نداده است. یک فایل موجود روی دستگاه انتخاب کنید.');
  if(blob.size>maxBytes)throw new Error(message);
  files.push(new File([blob],picked.name,{type:picked.mimeType||blob.type,lastModified:picked.modifiedAt||Date.now()}));
 }
 return files;
}
