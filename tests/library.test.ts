import 'fake-indexeddb/auto';
import { after,afterEach,before,describe,it } from 'node:test';
import assert from 'node:assert/strict';
import type { DocumentRecord } from '@/types/document';
let storage:typeof import('@/services/database'),bookmarks:typeof import('@/services/bookmarks'),backups:typeof import('@/services/backup');
const record:DocumentRecord={id:'sample',name:'Local notes.txt',originalName:'Local notes.txt',extension:'txt',kind:'text',mime:'text/plain',size:5,addedAt:1,favorite:false,storage:'browser'};
before(async()=>{
 await new Promise<void>((resolve,reject)=>{
  const request=indexedDB.open('omnireader',1);
  request.onupgradeneeded=()=>{const db=request.result;db.createObjectStore('documents',{keyPath:'id'});db.createObjectStore('files');const store=db.createObjectStore('bookmarks',{keyPath:'id'});db.createObjectStore('folders',{keyPath:'id'});db.createObjectStore('preferences');store.put({id:'old',documentId:'sample',createdAt:1,title:'Old position',location:{page:1}});store.put({id:'new',documentId:'sample',createdAt:2,title:'New position',location:{page:3}});};
  request.onsuccess=()=>{request.result.close();resolve();};request.onerror=()=>reject(request.error);
 });
 storage=await import('@/services/database');bookmarks=await import('@/services/bookmarks');backups=await import('@/services/backup');await storage.database;
});
afterEach(async()=>{const db=await storage.database,tx=db.transaction(['documents','files','bookmarks','folders','preferences'],'readwrite');for(const name of tx.objectStoreNames)await tx.objectStore(name).clear();await tx.done;});
after(async()=>{(await storage.database).close();});
describe('Offline library regression checks',{concurrency:false},()=>{
 it('migrates duplicate bookmarks to the newest location',async()=>{
  const db=await storage.database,saved=await db.getAll('bookmarks');
  assert.equal(saved.length,1);assert.equal(saved[0].id,'new');assert.deepEqual(saved[0].location,{page:3});
  assert.equal(db.transaction('bookmarks').store.index('by-document').unique,true);
 });
 it('saves once, persists after reopening, and toggles off',async()=>{
  let db=await storage.database;await db.put('documents',record);
  assert.equal(await bookmarks.toggleDocumentBookmark(record.id,{page:2,label:'Page 2'}),true);
  await storage.reopenDatabase();db=await storage.database;
  assert.equal((await db.getAll('bookmarks')).length,1);
  assert.equal(await bookmarks.toggleDocumentBookmark(record.id,{page:4}),false);
  assert.equal((await db.getAll('bookmarks')).length,0);
 });
 it('serializes concurrent toggles without duplicate records',async()=>{
  const db=await storage.database;await db.put('documents',record);
  await Promise.all([1,2,3].map(page=>bookmarks.toggleDocumentBookmark(record.id,{page})));
  assert.equal((await db.getAll('bookmarks')).length,1);
 });
 it('rejects a bookmark for a session-only or missing document',async()=>{
  await assert.rejects(bookmarks.toggleDocumentBookmark('missing',{}),/برای نگه داشتن نشانک/);
  assert.equal((await(await storage.database).getAll('bookmarks')).length,0);
 });
 it('exports and restores complete copies without overwriting existing files',async()=>{
  const db=await storage.database;await db.put('documents',record);await db.put('files',new Blob(['hello'],{type:'text/plain'}),record.id);
  await bookmarks.toggleDocumentBookmark(record.id,{label:'Reading position'});
  const backup=await backups.exportBackup(true);assert.equal(backup.type,'application/zip');
  assert.deepEqual(await backups.restoreBackup(backup,false),{count:1,complete:true});
  const documents=await db.getAll('documents');assert.equal(documents.length,2);
  const restored=documents.find(document=>document.id!==record.id)!;
  assert.equal(await(await db.get('files',restored.id))!.text(),'hello');
  assert.equal((await db.getAll('bookmarks')).length,2);
 });
 it('rejects invalid backup data before adding entries',async()=>{
  await assert.rejects(backups.restoreBackup(new Blob(['{}']),false),/پشتیبان نامعتبر/);
  assert.equal((await(await storage.database).getAll('documents')).length,0);
 });
});
