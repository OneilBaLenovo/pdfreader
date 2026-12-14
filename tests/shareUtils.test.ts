import { describe,it } from 'node:test';
import assert from 'node:assert/strict';
import { safeFileName,sharingMime } from '@/lib/shareUtils';
import { acceptToMimeTypes } from '@/constants/fileMimeTypes';
describe('Local sharing metadata',()=>{
 it('removes unsafe path characters and preserves the file extension',()=>{
  assert.equal(safeFileName('folder/notes?.pdf'),'folder_notes_.pdf');
  const filename=safeFileName(`${'a'.repeat(240)}.epub`);
  assert.equal(filename.length,200);assert.ok(filename.endsWith('.epub'));
 });
 it('supplies accurate MIME types for generic picker results',()=>{
  assert.equal(sharingMime('application/octet-stream','notes.PDF'),'application/pdf');
  assert.equal(sharingMime('','backup.zip'),'application/zip');
  assert.equal(sharingMime('','book.epub'),'application/epub+zip');
  assert.equal(sharingMime('text/plain','notes.txt'),'text/plain');
  assert.equal(sharingMime('','unknown.xyz'),'application/octet-stream');
 });
 it('keeps generic MIME fallback for Android document providers',()=>{
  assert.deepEqual(acceptToMimeTypes('.pdf,.pdf'),['application/pdf','application/octet-stream']);
  assert.equal(acceptToMimeTypes(''),undefined);
 });
});
