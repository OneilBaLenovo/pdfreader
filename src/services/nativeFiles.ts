import { Filesystem,type Directory } from '@capacitor/filesystem';
import { writeBlobChunks } from '@/lib/writeBlobChunks';
export function encodeBlob(blob:Blob):Promise<string> {
 return new Promise((resolve,reject)=>{
  const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]||'');
  reader.onerror=()=>reject(new Error('خواندن فایل انتخاب‌شده ممکن نشد.'));reader.readAsDataURL(blob);
 });
}
// Each native bridge message is bounded; never encode an entire document or backup at once.
export async function writeNativeBlob(path:string,directory:Directory,blob:Blob) {
 await writeBlobChunks(blob,{encode:encodeBlob,write:(data,first)=>first
  ?Filesystem.writeFile({path,directory,data,recursive:true})
  :Filesystem.appendFile({path,directory,data})});
}
