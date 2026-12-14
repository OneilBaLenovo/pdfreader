import JSZip from 'jszip';
import { database } from '@/services/database';
import { checkArchive } from '@/services/archive';
import { readFile, saveFile, deleteCopy } from '@/services/storage';
import { backupSchema } from '@/lib/validations';
import { DEFAULT_SETTINGS, type DocumentRecord, type DocumentEditItem } from '@/types/document';

const MAX_BACKUP_BYTES = 100 * 1024 * 1024;
const MAX_IMPORT_BYTES = 110 * 1024 * 1024;
const MISSING_FILE_MESSAGE = 'نسخهٔ ذخیره‌شده پیدا نشد.';

const imageMime = (name: string) => {
  const ext = name.split('.').pop()?.toLowerCase();
  return ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg'
    : ext === 'webp' ? 'image/webp'
    : ext === 'gif' ? 'image/gif'
    : ext === 'svg' ? 'image/svg+xml'
    : ext === 'avif' ? 'image/avif' : 'image/png';
};

function isMissingStoredFile(error: unknown) {
  return error instanceof Error && error.message.includes(MISSING_FILE_MESSAGE);
}

export async function exportBackup(complete: boolean): Promise<Blob> {
  const db = await database;
  const tx = db.transaction(['documents', 'bookmarks', 'annotations', 'edits', 'folders', 'preferences'], 'readonly');
  const documentsRequest = tx.objectStore('documents').getAll();
  const bookmarksRequest = tx.objectStore('bookmarks').getAll();
  const annotationsRequest = tx.objectStore('annotations').getAll();
  const editsRequest = tx.objectStore('edits').getAll();
  const foldersRequest = tx.objectStore('folders').getAll();
  const settingsRequest = tx.objectStore('preferences').get('settings');
  const [documents, bookmarks, annotations, editRecords, folders, settings] = await Promise.all([
    documentsRequest, bookmarksRequest, annotationsRequest, editsRequest, foldersRequest, settingsRequest,
  ]);
  await tx.done;

  const zip = complete ? new JSZip() : null;
  let missingContent = 0;
  let contentBytes = 0;

  // Resolve file availability before building the manifest. A stale library record must
  // not prevent the user from backing up the rest of the library and its metadata.
  const fileAvailability: boolean[] = [];
  if (complete) {
    for (const document of documents) {
      try {
        const file = await readFile(document);
        if (file.size !== document.size) {
          throw new Error(`فایل «${document.name}» با اندازهٔ ثبت‌شده مطابقت ندارد؛ برای جلوگیری از پشتیبان ناقص، ابتدا فایل اصلی را دوباره اضافه کنید.`);
        }
        if (contentBytes + file.size > MAX_BACKUP_BYTES) {
          throw new Error('حجم فایل‌های پشتیبان کامل از محدودیت ۱۰۰ مگابایت بیشتر است. از پشتیبان اطلاعات استفاده کنید یا فایل‌های بزرگ را جداگانه نگه دارید.');
        }
        contentBytes += file.size;
        fileAvailability.push(true);
        zip!.file(`files/${fileAvailability.length - 1}`, file);
      } catch (error) {
        if (!isMissingStoredFile(error)) throw error;
        missingContent++;
        fileAvailability.push(false);
      }
    }
  }

  const edits = editRecords.map(record => ({
    documentId: record.documentId,
    updatedAt: record.updatedAt,
    items: record.items.map((item: DocumentEditItem) => {
      const { imageBlob, ...metadata } = item;
      if (!imageBlob) return metadata;
      if (!complete) return { ...metadata, imageOmitted: true };
      const extension = item.imageName?.split('.').pop()?.replace(/[^a-z0-9]/gi, '').toLowerCase() || 'png';
      const asset = `edit-assets/${record.documentId}/${item.id}.${extension}`;
      zip!.file(asset, imageBlob);
      return { ...metadata, imageAsset: asset };
    }),
  }));

  const data = {
    application: 'Docura',
    version: 1,
    complete,
    documents: documents.map(({ text, ...document }, index) => ({
      ...document,
      indexed: false,
      ...(complete ? { contentAvailable: fileAvailability[index] } : {}),
    })),
    bookmarks,
    annotations,
    edits,
    folders,
    settings: { ...DEFAULT_SETTINGS, ...settings },
  };

  if (!complete) return new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });

  // Include edit-image assets in the same size budget as document content.
  const editImageBytes = editRecords.reduce((sum, record) => sum + record.items.reduce((subtotal, item) => subtotal + (item.imageBlob?.size || 0), 0), 0);
  if (contentBytes + editImageBytes > MAX_BACKUP_BYTES) {
    throw new Error('حجم پشتیبان کامل همراه با تصاویر ویرایش‌ها از محدودیت ۱۰۰ مگابایت بیشتر است. به‌جای آن، فقط از اطلاعات پشتیبان بگیرید.');
  }
  zip!.file('library.json', JSON.stringify(data));
  const archive = await zip!.generateAsync({ type: 'arraybuffer', compression: 'STORE' });
  // The missing originals are explicitly marked in library.json; restore will keep their
  // library metadata without pretending that their file content exists.
  if (missingContent) console.warn(`[Docura] Backup contains ${missingContent} document record(s) whose original files are missing.`);
  return new Blob([archive], { type: 'application/zip' });
}

export async function restoreBackup(blob: Blob, restorePreferences: boolean) {
  if (blob.size > MAX_IMPORT_BYTES) throw new Error('حجم پشتیبان از محدودیت ۱۱۰ مگابایت بیشتر است.');
  const signature = new Uint8Array(await blob.slice(0, 2).arrayBuffer());
  const zip = signature[0] === 80 && signature[1] === 75 ? await checkArchive(blob) : null;
  const manifest = zip?.file('library.json');
  if (zip && !manifest) throw new Error('این آرشیو پشتیبان Docura نیست: فایل library.json وجود ندارد.');
  let raw: unknown;
  try { raw = JSON.parse(manifest ? await manifest.async('string') : await blob.text()); }
  catch { throw new Error('خواندن اطلاعات پشتیبان ممکن نشد؛ فایل خراب یا ناقص است.'); }
  const result = backupSchema.safeParse(raw);
  if (!result.success) throw new Error('پشتیبان نامعتبر است. نسخه یا اطلاعات سندها تأیید نشد.');
  const data = result.data;
  const ids = new Set(data.documents.map(document => document.id));
  if (ids.size !== data.documents.length) throw new Error('پشتیبان دارای شناسهٔ تکراری سند است.');
  const folderIds = new Set(data.folders.map(folder => folder.id));
  if (folderIds.size !== data.folders.length || data.documents.some(document => document.folder && !folderIds.has(document.folder))) {
    throw new Error('ارجاع پوشه در پشتیبان تکراری است یا وجود ندارد.');
  }
  if (data.bookmarks.some(bookmark => !ids.has(bookmark.documentId))) throw new Error('برخی نشانک‌های پشتیبان سند مربوطه را ندارند.');
  if ((data.annotations || []).some(annotation => !ids.has(annotation.documentId))) throw new Error('برخی حاشیه‌نویسی‌های پشتیبان سند مربوطه را ندارند.');
  if ((data.edits || []).some(edit => !ids.has(edit.documentId))) throw new Error('برخی ویرایش‌های پشتیبان سند مربوطه را ندارند.');
  if (data.complete && !zip) throw new Error('پشتیبان کامل باید آرشیو ZIP همراه با فایل‌ها باشد.');

  // Older version-1 backups do not have contentAvailable; their files are assumed present.
  const hasContent = data.documents.map(document => document.contentAvailable !== false);
  if (data.complete) {
    for (let index = 0; index < data.documents.length; index++) {
      if (!hasContent[index]) continue;
      const entry = zip!.file(`files/${index}`);
      if (!entry) throw new Error(`پشتیبان ناقص است: فایل ${(index + 1).toLocaleString('fa-IR')} وجود ندارد.`);
      const bytes = await entry.async('uint8array');
      if (bytes.length !== data.documents[index].size) throw new Error(`حجم فایل «${data.documents[index].name}» با اطلاعات ثبت‌شده همخوانی ندارد.`);
    }
    for (const edit of data.edits || []) for (const item of edit.items) {
      if (item.imageAsset && !zip!.file(item.imageAsset)) throw new Error('یکی از تصاویر ویرایش‌شده در پشتیبان وجود ندارد.');
    }
  }

  const remap = new Map(data.documents.map(document => [document.id, crypto.randomUUID()]));
  const folderMap = new Map(data.folders.map(folder => [folder.id, crypto.randomUUID()]));
  const copied: DocumentRecord[] = [];
  const restoredDocuments: DocumentRecord[] = [];

  try {
    // All expensive ZIP decompression and file writes happen before opening IndexedDB's
    // write transaction. IndexedDB transactions may auto-commit while awaiting async work.
    for (let index = 0; index < data.documents.length; index++) {
      const original = data.documents[index];
      const id = remap.get(original.id)!;
      const record: DocumentRecord = {
        ...original,
        id,
        storage: 'browser',
        folder: original.folder ? folderMap.get(original.folder) : undefined,
        indexed: false,
        text: undefined,
      };
      if (data.complete && hasContent[index]) {
        const entry = zip!.file(`files/${index}`)!;
        const fileBlob = new Blob([await entry.async('arraybuffer')], { type: original.mime });
        record.storage = await saveFile(id, fileBlob);
        copied.push(record);
      }
      restoredDocuments.push(record);
    }

    const seenBookmarks = new Set<string>();
    const uniqueBookmarks = [...data.bookmarks]
      .sort((a, b) => b.createdAt - a.createdAt)
      .filter(bookmark => {
        if (seenBookmarks.has(bookmark.documentId)) return false;
        seenBookmarks.add(bookmark.documentId);
        return true;
      });

    const restoredEdits = [];
    for (const edit of data.edits || []) {
      const items = [];
      for (const item of edit.items) {
        const { imageAsset, imageOmitted, ...metadata } = item;
        if (imageAsset && zip) {
          const asset = zip.file(imageAsset)!;
          const imageBlob = new Blob([await asset.async('arraybuffer')], { type: imageMime(item.imageName || imageAsset) });
          items.push({ ...metadata, imageBlob });
        } else {
          items.push(metadata);
        }
      }
      restoredEdits.push({ documentId: remap.get(edit.documentId)!, updatedAt: edit.updatedAt, items });
    }

    // Queue every IDB request synchronously before awaiting any of them. This prevents
    // InvalidStateError: transaction has finished during backup restoration.
    const db = await database;
    const tx = db.transaction(['documents', 'bookmarks', 'annotations', 'edits', 'folders', 'preferences'], 'readwrite');
    const requests: Promise<unknown>[] = [];
    const documentsStore = tx.objectStore('documents');
    const bookmarksStore = tx.objectStore('bookmarks');
    const annotationsStore = tx.objectStore('annotations');
    const editsStore = tx.objectStore('edits');
    const foldersStore = tx.objectStore('folders');
    const preferencesStore = tx.objectStore('preferences');

    for (const document of restoredDocuments) requests.push(documentsStore.put(document));
    for (const bookmark of uniqueBookmarks) requests.push(bookmarksStore.put({ ...bookmark, id: crypto.randomUUID(), documentId: remap.get(bookmark.documentId)! }));
    for (const annotation of data.annotations || []) requests.push(annotationsStore.put({ ...annotation, id: crypto.randomUUID(), documentId: remap.get(annotation.documentId)! }));
    for (const edit of restoredEdits) requests.push(editsStore.put(edit));
    for (const folder of data.folders) requests.push(foldersStore.put({ ...folder, id: folderMap.get(folder.id)! }));
    if (restorePreferences) requests.push(preferencesStore.put(data.settings, 'settings'));

    await Promise.all(requests);
    await tx.done;
    return {
      count: restoredDocuments.length,
      complete: data.complete,
      missingContent: restoredDocuments.filter((_, index) => data.complete && !hasContent[index]).length,
    };
  } catch (error) {
    await Promise.all(copied.map(record => deleteCopy(record).catch(cleanupError => {
      console.warn('[Docura] Failed to clean an incomplete restore copy', cleanupError);
    })));
    throw error;
  }
}
