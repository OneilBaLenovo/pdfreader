import { database } from '@/services/database';
import type { ReadingLocation } from '@/types/document';
export async function toggleDocumentBookmark(documentId:string,location:ReadingLocation) {
 const db=await database,tx=db.transaction(['documents','bookmarks'],'readwrite');
 const document=await tx.objectStore('documents').get(documentId);
 if(!document){await tx.done;throw new Error('برای نگه داشتن نشانک، سند را به کتابخانه اضافه کنید.');}
 const store=tx.objectStore('bookmarks'),existing=await store.index('by-document').get(documentId);
 if(existing)await store.delete(existing.id);
 else await store.put({id:crypto.randomUUID(),documentId,title:location.label||'موقعیت مطالعه',location,createdAt:Date.now()});
 await tx.done;
 console.log('[Docura] Bookmark toggled',{saved:!existing});
 return !existing;
}
