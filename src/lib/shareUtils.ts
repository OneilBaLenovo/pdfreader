import { mimeFromFilename } from '@/constants/fileMimeTypes';
export function safeFileName(name:string) {
 return name.replace(/[\x00-\x1f/\\:*?"<>|]/g,'_').trim().slice(-200)||'Docura-document';
}
export function sharingMime(type:string,name:string) {
 return !type||type==='application/octet-stream'?mimeFromFilename(name)||'application/octet-stream':type;
}
