import { database } from '@/services/database';
import type { PdfAnnotation } from '@/types/document';

export async function getPdfAnnotations(documentId:string):Promise<PdfAnnotation[]>{
 const db=await database;
 return db.getAllFromIndex('annotations','by-document',documentId);
}

export async function replacePdfAnnotations(documentId:string,annotations:PdfAnnotation[]):Promise<void>{
 const db=await database;
 const tx=db.transaction('annotations','readwrite');
 const store=tx.objectStore('annotations');
 const existing=await store.index('by-document').getAllKeys(documentId);
 for(const key of existing)await store.delete(key);
 for(const annotation of annotations){
  if(annotation.documentId===documentId)await store.put(annotation);
 }
 await tx.done;
}
