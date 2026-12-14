import { database } from '@/services/database';
import { detectFile } from '@/services/fileDetection';
import { saveFile,deleteCopy } from '@/services/storage';
import type { DocumentRecord } from '@/types/document';
export async function importFile(file:File,persist:boolean){
  if(!file.size)throw new Error('این فایل خالی است. سند دارای محتوا انتخاب کنید.');
  if(file.size>50*1024*1024)throw new Error('در این نسخه فایل‌های حداکثر ۵۰ مگابایت پشتیبانی می‌شوند. سند کوچک‌تری انتخاب کنید.');
  const detected=await detectFile(file);
  const record:DocumentRecord={id:crypto.randomUUID(),name:file.name,originalName:file.name,...detected,mime:file.type||'application/octet-stream',size:file.size,addedAt:Date.now(),favorite:false,storage:'browser'};
  if(record.kind==='text'){record.text=(await file.slice(0,2*1024*1024).text()).slice(0,500000);record.indexed=true;}
  if(persist){if(navigator.storage?.persist)void navigator.storage.persist().catch(()=>false);record.storage=await saveFile(record.id,file);await(await database).put('documents',record).catch(async error=>{await deleteCopy(record).catch(()=>undefined);throw error;});}
  console.log('[Docura] File selected',{kind:record.kind,persistent:persist,size:record.size});
  return record;
}
