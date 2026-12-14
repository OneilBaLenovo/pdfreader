import type { DocumentRecord, BookmarkRecord, FolderRecord, Settings, ReadingLocation } from '@/types/document';
export interface TemporaryDocument { document:DocumentRecord; blob:Blob; }
export interface LibraryContextValue {
 documents:DocumentRecord[]; bookmarks:BookmarkRecord[]; folders:FolderRecord[]; settings:Settings; loading:boolean; loadingError:string; retryLoading:()=>Promise<void>; busy:boolean; temporary:TemporaryDocument|null;
 pick:(persistent:boolean,accept?:string)=>void; refresh:()=>Promise<void>; update:(id:string,changes:Partial<DocumentRecord>)=>Promise<void>;
 open:(document:DocumentRecord,location?:ReadingLocation)=>void; saveSettings:(changes:Partial<Settings>)=>Promise<void>;
 toggleBookmark:(documentId:string,location:ReadingLocation)=>Promise<void>; removeBookmark:(id:string)=>Promise<void>;
 createFolder:(name:string)=>Promise<void>; removeDocument:(document:DocumentRecord,deleteFile:boolean)=>Promise<void>; removeAllDocuments:()=>Promise<void>; clearHistory:()=>Promise<void>;
}
