import { Capacitor, registerPlugin } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { writeNativeBlob } from '@/services/nativeFiles';
import { safeFileName, sharingMime } from '@/lib/shareUtils';

export type DownloadOutcome = 'downloaded';

interface DownloadsPlugin {
  save(options: { cachePath: string; fileName: string; mimeType: string }): Promise<{ uri: string }>;
}

const Downloads = registerPlugin<DownloadsPlugin>('Downloads');

/** Saves a generated document directly into the public Android Downloads collection. */
export async function saveToDownloads(blob: Blob, name: string): Promise<DownloadOutcome> {
  const fileName = safeFileName(name || 'document');
  const mimeType = sharingMime(blob.type, fileName);

  if (!Capacitor.isNativePlatform()) {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = fileName;
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return 'downloaded';
  }

  if (!Capacitor.isPluginAvailable('Filesystem') || !Capacitor.isPluginAvailable('Downloads')) {
    throw new Error('ذخیره‌سازی مستقیم نصب نشده است. فایل‌های اندروید را طبق راهنمای نصب به‌روزرسانی و cap sync android را اجرا کنید.');
  }

  const cachePath = `omni-export/${crypto.randomUUID()}/${fileName}`;
  try {
    await writeNativeBlob(cachePath, Directory.Cache, blob);
    const result = await Downloads.save({ cachePath, fileName, mimeType });
    if (!result?.uri) throw new Error('اندروید مسیر فایل ذخیره‌شده را برنگرداند.');
    return 'downloaded';
  } finally {
    await Filesystem.deleteFile({ path: cachePath, directory: Directory.Cache }).catch(() => undefined);
  }
}
