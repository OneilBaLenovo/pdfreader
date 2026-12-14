import { Capacitor, registerPlugin } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { safeFileName, sharingMime } from '@/lib/shareUtils';
import { writeNativeBlob } from '@/services/nativeFiles';

interface DownloadsPlugin {
  save(options: { cachePath: string; fileName: string; mimeType: string }): Promise<{ uri: string }>;
}

// Keep one native contract everywhere: stage the Blob in app cache, then let
// the Android plugin publish it into the public Downloads collection.
const Downloads = registerPlugin<DownloadsPlugin>('Downloads');

function browserDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = window.document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.style.display = 'none';
  window.document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Saves the finished document to Android's public Downloads folder or browser downloads. */
export async function saveEditedFile(blob: Blob, requestedName: string): Promise<void> {
  const fileName = safeFileName(requestedName || 'document');
  const mimeType = sharingMime(blob.type, fileName);

  if (!Capacitor.isNativePlatform()) {
    browserDownload(blob, fileName);
    return;
  }

  if (!Capacitor.isPluginAvailable('Filesystem') || !Capacitor.isPluginAvailable('Downloads')) {
    throw new Error('ذخیره‌سازی مستقیم در این نسخهٔ اندروید فعال نیست. فایل Android را طبق راهنمای نصب افزونهٔ Downloads به‌روزرسانی و دوباره build کنید.');
  }

  const cachePath = `omni-export/${crypto.randomUUID()}/${fileName}`;
  try {
    await writeNativeBlob(cachePath, Directory.Cache, blob);
    const result = await Downloads.save({ cachePath, fileName, mimeType });
    if (!result?.uri) throw new Error('اندروید مسیر فایل ذخیره‌شده را برنگرداند.');
  } finally {
    // The plugin copies the staged file; the temporary cache copy is disposable.
    await Filesystem.deleteFile({ path: cachePath, directory: Directory.Cache }).catch(() => undefined);
  }
}
