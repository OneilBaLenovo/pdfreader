import { jsPDF } from 'jspdf';
import { getDocument } from 'pdfjs-dist';
import '@/services/pdfWorker';
import type { DocumentEditItem, DocumentRecord, PdfAnnotation } from '@/types/document';
import { database } from '@/services/database';
import { saveEditedFile } from '@/services/editedFileDownload';
import { safeFileName } from '@/lib/shareUtils';


export async function getDocumentEdits(documentId: string): Promise<DocumentEditItem[]> {
  const db = await database;
  const record = await db.get('edits', documentId);
  return record?.items || [];
}

export async function saveDocumentEdits(documentId: string, items: DocumentEditItem[]): Promise<void> {
  const db = await database;
  await db.put('edits', { documentId, updatedAt: Date.now(), items });
}

function drawUniversalItems(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  items: DocumentEditItem[],
): void {
  for (const item of items) {
    const first = item.points[0];
    if (!first) continue;
    const x = first.x * width;
    const y = first.y * height;
    const last = item.points[item.points.length - 1] || first;
    const lx = last.x * width;
    const ly = last.y * height;
    context.save();
    context.strokeStyle = item.color;
    context.fillStyle = item.color;
    context.lineWidth = item.width * Math.max(1, width / 1000);
    context.lineCap = 'round';
    context.lineJoin = 'round';

    if (item.kind === 'pen' || item.kind === 'highlighter') {
      context.globalAlpha = item.kind === 'highlighter' ? 0.28 : 1;
      context.lineWidth = item.width * (item.kind === 'highlighter' ? 5 : 1.5) * Math.max(1, width / 1000);
      context.beginPath();
      item.points.forEach((point, index) => {
        const px = point.x * width;
        const py = point.y * height;
        if (index === 0) context.moveTo(px, py); else context.lineTo(px, py);
      });
      context.stroke();
    } else if (item.kind === 'line') {
      context.beginPath(); context.moveTo(x, y); context.lineTo(lx, ly); context.stroke();
    } else if (item.kind === 'rectangle') {
      context.strokeRect(Math.min(x, lx), Math.min(y, ly), Math.abs(lx - x), Math.abs(ly - y));
    } else if (item.kind === 'ellipse') {
      context.beginPath();
      context.ellipse((x + lx) / 2, (y + ly) / 2, Math.max(0.5, Math.abs(lx - x) / 2), Math.max(0.5, Math.abs(ly - y) / 2), 0, 0, Math.PI * 2);
      context.stroke();
    } else if (item.kind === 'text' && item.text) {
      const fontSize = Math.max(16, item.width * 7 * width / 1000);
      context.font = `600 ${fontSize}px sans-serif`;
      context.lineWidth = Math.max(3, fontSize * 0.16);
      context.strokeStyle = '#ffffff';
      context.strokeText(item.text, x, y);
      context.fillStyle = item.color;
      context.fillText(item.text, x, y);
    }
    context.restore();
  }
}

async function drawUniversalImages(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  items: DocumentEditItem[],
): Promise<void> {
  for (const item of items) {
    if (item.kind !== 'image' || !item.imageBlob) continue;
    const bitmap = await createImageBitmap(item.imageBlob);
    const bounds = item.bounds || {
      x: (item.points[0]?.x || 0) * 1000,
      y: (item.points[0]?.y || 0) * 1000,
      width: 220,
      height: 170,
    };
    context.drawImage(bitmap, bounds.x / 1000 * width, bounds.y / 1000 * height, bounds.width / 1000 * width, bounds.height / 1000 * height);
    bitmap.close();
  }
}

interface PdfViewportLike { scale: number; convertToViewportPoint(x: number, y: number): number[]; }

function drawPdfAnnotations(
  context: CanvasRenderingContext2D,
  viewport: PdfViewportLike,
  annotations: PdfAnnotation[],
): void {
  // The viewport converts the stored PDF-space coordinates into the exact rendered page pixels.
  for (const annotation of annotations) {
    const points = annotation.points.map((point) => viewport.convertToViewportPoint(point.x, point.y) as [number, number]);
    const first = points[0];
    if (!first) continue;
    const last = points[points.length - 1] || first;
    context.save();
    context.strokeStyle = annotation.color;
    context.fillStyle = annotation.color;
    context.lineWidth = annotation.width * viewport.scale * (annotation.tool === 'highlighter' ? 4 : 1);
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.globalAlpha = annotation.tool === 'highlighter' ? 0.32 : 1;
    if (annotation.tool === 'pen' || annotation.tool === 'highlighter') {
      context.beginPath();
      points.forEach(([x, y], index) => { if (index === 0) context.moveTo(x, y); else context.lineTo(x, y); });
      context.stroke();
    } else if (annotation.tool === 'line') {
      context.beginPath(); context.moveTo(first[0], first[1]); context.lineTo(last[0], last[1]); context.stroke();
    } else if (annotation.tool === 'rectangle') {
      context.strokeRect(Math.min(first[0], last[0]), Math.min(first[1], last[1]), Math.abs(last[0] - first[0]), Math.abs(last[1] - first[1]));
    } else if (annotation.tool === 'ellipse') {
      context.beginPath(); context.ellipse((first[0] + last[0]) / 2, (first[1] + last[1]) / 2, Math.max(0.5, Math.abs(last[0] - first[0]) / 2), Math.max(0.5, Math.abs(last[1] - first[1]) / 2), 0, 0, Math.PI * 2); context.stroke();
    } else if (annotation.tool === 'text') {
      const fontSize = Math.max(12, annotation.width * viewport.scale * 4);
      const value = annotation.text || '';
      context.font = `600 ${fontSize}px sans-serif`;
      const boxWidth = Math.max(72, context.measureText(value).width + 12);
      context.fillStyle = '#fff7cc'; context.globalAlpha = 1;
      context.fillRect(first[0] - 4, first[1] - fontSize * 1.35, boxWidth, fontSize * 1.8);
      context.strokeStyle = annotation.color; context.lineWidth = 1; context.strokeRect(first[0] - 4, first[1] - fontSize * 1.35, boxWidth, fontSize * 1.8);
      context.fillStyle = '#202020'; context.fillText(value, first[0] + 2, first[1] + fontSize * 0.15);
    }
    context.restore();
  }
}

async function exportPdf(
  source: Blob,
  record: DocumentRecord,
  items: DocumentEditItem[],
  pdfAnnotations: PdfAnnotation[],
): Promise<Blob> {
  const task = getDocument({
    data: new Uint8Array(await source.arrayBuffer()),
    cMapUrl: `${import.meta.env.BASE_URL}pdf/cmaps/`,
    cMapPacked: true,
    standardFontDataUrl: `${import.meta.env.BASE_URL}pdf/standard_fonts/`,
    wasmUrl: `${import.meta.env.BASE_URL}pdf/wasm/`,
    isEvalSupported: false,
  });
  const pdf = await task.promise;
  let output: jsPDF | null = null;
  try {
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const scale = 2;
      const viewport = page.getViewport({ scale });
      const canvas = window.document.createElement('canvas');
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      const context = canvas.getContext('2d', { alpha: false });
      if (!context) throw new Error('ساخت بوم خروجی PDF ممکن نشد.');
      context.fillStyle = '#ffffff'; context.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvas, canvasContext: context, viewport }).promise;

      const pageItems = items.filter((item) => (item.location?.page || 1) === pageNumber);
      drawUniversalItems(context, canvas.width, canvas.height, pageItems);
      await drawUniversalImages(context, canvas.width, canvas.height, pageItems);
      drawPdfAnnotations(context, viewport, pdfAnnotations.filter((item) => item.page === pageNumber));

      const widthPt = viewport.width / (scale * 96 / 72);
      const heightPt = viewport.height / (scale * 96 / 72);
      if (!output) output = new jsPDF({ unit: 'pt', format: [widthPt, heightPt], compress: true, orientation: widthPt > heightPt ? 'landscape' : 'portrait' });
      else output.addPage([widthPt, heightPt], widthPt > heightPt ? 'landscape' : 'portrait');
      output.addImage(canvas, 'PNG', 0, 0, widthPt, heightPt, undefined, 'FAST');
      canvas.width = 0; canvas.height = 0;
    }
    if (!output) throw new Error('صفحه‌ای برای خروجی گرفتن در این PDF پیدا نشد.');
    return output.output('blob');
  } finally {
    // The PDF worker is shared by the reader and export tasks. Clean up this
    // document's caches without terminating the shared worker port.
    await pdf.cleanup();
  }
}

async function exportImage(
  source: Blob,
  record: DocumentRecord,
  items: DocumentEditItem[],
): Promise<Blob> {
  const bitmap = await createImageBitmap(source);
  const canvas = window.document.createElement('canvas');
  canvas.width = bitmap.width; canvas.height = bitmap.height;
  const context = canvas.getContext('2d');
  if (!context) { bitmap.close(); throw new Error('ساخت بوم خروجی تصویر ممکن نشد.'); }
  context.drawImage(bitmap, 0, 0); bitmap.close();
  drawUniversalItems(context, canvas.width, canvas.height, items);
  await drawUniversalImages(context, canvas.width, canvas.height, items);
  const mime = record.mime === 'image/jpeg' || record.mime === 'image/webp' ? record.mime : 'image/png';
  const result = await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error('ساخت فایل تصویر ویرایش‌شده ناموفق بود.')), mime, 0.94));
  canvas.width = 0; canvas.height = 0;
  return result;
}

/** Exports a real edited file in its original format for currently supported formats. */
export async function exportEditedDocument(
  source: Blob,
  record: DocumentRecord,
  items: DocumentEditItem[],
  pdfAnnotations: PdfAnnotation[] = [],
): Promise<'downloaded'> {
  const originalName = safeFileName(record.originalName || record.name || 'document');
  let output: Blob;
  if (record.kind === 'pdf') {
    output = await exportPdf(source, record, items, pdfAnnotations);
  } else if (record.kind === 'image') {
    output = await exportImage(source, record, items);
  } else {
    throw new Error('خروجیِ اعمال‌شده در قالب اصلی فعلاً برای این نوع فایل آماده نیست. ویرایش‌ها در Docura ذخیره شده‌اند و فایل اصلی بدون تغییر باقی مانده است.');
  }
  await saveEditedFile(output, originalName);
  return 'downloaded';
}
