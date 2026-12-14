import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check, Circle, Eraser, Highlighter, ImagePlus, Loader2,
  Move, Pen, RectangleHorizontal, Redo2, RotateCcw,
  Save, Shapes, Slash, Type, X,
} from 'lucide-react';
import { toast } from 'sonner';
import type {
  DocumentEditItem, DocumentEditPoint, DocumentEditTool,
  DocumentRecord, ReadingLocation,
} from '@/types/document';
import { exportEditedDocument, getDocumentEdits, saveDocumentEdits } from '@/services/documentEdits';
import { getPdfAnnotations } from '@/services/pdfAnnotations';

interface Props {
  document: DocumentRecord;
  blob?: Blob;
  persistent: boolean;
  location: ReadingLocation;
}

type SaveStatus = 'loading' | 'saved' | 'saving' | 'error' | 'session';
const toolItems: { id: DocumentEditTool; label: string; icon: typeof Pen }[] = [
  { id: 'select', label: 'انتخاب و جابه‌جایی تصویر', icon: Move },
  { id: 'pen', label: 'قلم آزاد', icon: Pen },
  { id: 'highlighter', label: 'هایلایتر', icon: Highlighter },
  { id: 'line', label: 'خط', icon: Slash },
  { id: 'rectangle', label: 'مستطیل', icon: RectangleHorizontal },
  { id: 'ellipse', label: 'بیضی', icon: Circle },
  { id: 'text', label: 'افزودن متن', icon: Type },
  { id: 'image', label: 'افزودن تصویر', icon: ImagePlus },
  { id: 'eraser', label: 'پاک‌کن', icon: Eraser },
];
const colors = ['#e53935', '#1565c0', '#16834a', '#f59e0b', '#8b5cf6', '#111827'];

export default function UniversalDocumentEditor({ document: record, blob, persistent, location }: Props) {
  const [open, setOpen] = useState(false);
  const [tool, setTool] = useState<DocumentEditTool | null>(null);
  const [items, setItems] = useState<DocumentEditItem[]>([]);
  const [undo, setUndo] = useState<DocumentEditItem[][]>([]);
  const [redo, setRedo] = useState<DocumentEditItem[][]>([]);
  const [color, setColor] = useState('#e53935');
  const [width, setWidth] = useState(3);
  const [text, setText] = useState('');
  const [pendingImage, setPendingImage] = useState<{ blob: Blob; name: string } | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('loading');
  const [assetUrls, setAssetUrls] = useState<Record<string, string>>({});
  const assetUrlsRef = useRef<Record<string, string>>({});
  const [exporting, setExporting] = useState(false);
  const [draft, setDraft] = useState<DocumentEditItem | null>(null);
  const [pdfPageTarget, setPdfPageTarget] = useState<HTMLElement | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const interactionRef = useRef<{ id: string; mode: 'move' | 'resize'; handle?: string; start: DocumentEditPoint; bounds: { x: number; y: number; width: number; height: number }; before: DocumentEditItem[] } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const readyRef = useRef(false);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  useEffect(() => {
    let active = true;
    readyRef.current = false;
    setSaveStatus(persistent ? 'loading' : 'session');
    if (!persistent) {
      setItems([]);
      setUndo([]);
      setRedo([]);
      readyRef.current = true;
      return () => { active = false; };
    }
    void getDocumentEdits(record.id).then((saved) => {
      if (!active) return;
      setItems(saved);
      setUndo([]);
      setRedo([]);
      readyRef.current = true;
      setSaveStatus('saved');
    }).catch((error) => {
      console.error('[Docura] Universal edit load failed', error);
      if (active) setSaveStatus('error');
    });
    return () => { active = false; };
  }, [record.id, persistent]);

  useEffect(() => {
    if (!readyRef.current || !persistent) { if (!persistent) setSaveStatus('session'); return; }
    setSaveStatus('saving');
    const timer = window.setTimeout(() => {
      void saveDocumentEdits(record.id, items).then(() => setSaveStatus('saved')).catch((error) => {
        console.error('[Docura] Universal edit save failed', error);
        setSaveStatus('error');
        toast.error('ذخیرهٔ ویرایش‌ها انجام نشد؛ فضای ذخیره‌سازی دستگاه را بررسی کنید.');
      });
    }, 400);
    return () => window.clearTimeout(timer);
  }, [record.id, items, persistent]);

  useEffect(() => () => {
    if (readyRef.current && persistent) {
      void saveDocumentEdits(record.id, itemsRef.current).catch((error) =>
        console.error('[Docura] Final universal edit save failed', error),
      );
    }
  }, [record.id, persistent]);

  useEffect(() => {
    const imageIds = new Set(items.filter((item) => item.kind === 'image' && item.imageBlob).map((item) => item.id));
    for (const item of items) {
      if (item.kind === 'image' && item.imageBlob && !assetUrlsRef.current[item.id]) {
        assetUrlsRef.current[item.id] = URL.createObjectURL(item.imageBlob);
      }
    }
    for (const [id, url] of Object.entries(assetUrlsRef.current)) {
      if (!imageIds.has(id)) { URL.revokeObjectURL(url); delete assetUrlsRef.current[id]; }
    }
    setAssetUrls({ ...assetUrlsRef.current });
  }, [items]);

  useEffect(() => () => {
    Object.values(assetUrlsRef.current).forEach((url) => URL.revokeObjectURL(url));
    assetUrlsRef.current = {};
  }, []);

  useEffect(() => {
    const openEditor = () => setOpen(true);
    window.addEventListener('omni:open-document-editor', openEditor);
    return () => window.removeEventListener('omni:open-document-editor', openEditor);
  }, []);

  // For PDFs, attach the editing surface to the actual rendered page element.
  // This prevents pen/image gestures from ever landing on reader chrome or empty space.
  useEffect(() => {
    if (record.kind !== 'pdf') {
      setPdfPageTarget(null);
      return;
    }
    let active = true;
    const root = window.document.querySelector('[data-reader-root]') || window.document.body;
    const updateTarget = () => {
      if (!active) return;
      const page = window.document.querySelector<HTMLElement>(`[data-pdf-page="${location.page || 1}"]`);
      setPdfPageTarget((current) => current === page ? current : page);
    };
    updateTarget();
    const observer = new MutationObserver(updateTarget);
    observer.observe(root, { childList: true, subtree: true });
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [record.kind, location.page]);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent('omni:document-edits-changed', { detail: { documentId: record.id, source: 'universal', hasEdits: record.kind === 'pdf' ? items.some((item) => item.coordinateSpace === 'pdf-page') : items.length > 0 } }));
  }, [record.id, record.kind, items]);

  const pushItems = useCallback((next: DocumentEditItem[]) => {
    setUndo((stack) => [...stack, itemsRef.current].slice(-50));
    setRedo([]);
    setItems(next);
  }, []);

  const pointFromEvent = (event: React.PointerEvent<SVGSVGElement>): DocumentEditPoint => {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (event.clientX - rect.left) / Math.max(1, rect.width))),
      y: Math.min(1, Math.max(0, (event.clientY - rect.top) / Math.max(1, rect.height))),
    };
  };

  const pointerDown = (event: React.PointerEvent<SVGSVGElement>) => {
    const point = pointFromEvent(event);
    const target = event.target instanceof Element ? event.target : null;
    const resizeHandle = target?.closest<SVGElement>('[data-edit-resize]')?.dataset.editResize;
    const imageTarget = target?.closest<SVGElement>('[data-edit-image]')?.dataset.editImage;
    const imageId = resizeHandle ? target?.closest<SVGElement>('[data-edit-resize]')?.getAttribute('data-edit-item') : imageTarget;
    const selectedImage = imageId ? itemsRef.current.find((item) => item.id === imageId && item.kind === 'image') : undefined;
    if (selectedImage) {
      event.preventDefault();
      const bounds = selectedImage.bounds || { x: selectedImage.points[0].x * 1000, y: selectedImage.points[0].y * 1000, width: 220, height: 170 };
      setSelectedId(selectedImage.id);
      interactionRef.current = { id: selectedImage.id, mode: resizeHandle ? 'resize' : 'move', handle: resizeHandle, start: point, bounds: { ...bounds }, before: itemsRef.current };
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }
    if (!tool) { if (!target?.closest('[data-edit-image]')) setSelectedId(null); return; }
    event.preventDefault();
    if (tool === 'select') { setSelectedId(null); return; }
    if (tool === 'text') {
      if (!text.trim()) { toast.info('ابتدا متن یادداشت را در پنل ابزارها بنویسید.'); return; }
      pushItems([...itemsRef.current, { id: crypto.randomUUID(), kind: 'text', points: [point], text: text.trim(), color, width, coordinateSpace: record.kind === 'pdf' ? 'pdf-page' : 'reader-viewport', createdAt: Date.now(), location }]);
      return;
    }
    if (tool === 'image') {
      if (!pendingImage) { fileRef.current?.click(); return; }
      const id = crypto.randomUUID();
      const bounds = { x: Math.min(780, point.x * 1000), y: Math.min(800, point.y * 1000), width: 220, height: 170 };
      pushItems([...itemsRef.current, { id, kind: 'image', points: [point], bounds, color, width, imageBlob: pendingImage.blob, imageName: pendingImage.name, coordinateSpace: record.kind === 'pdf' ? 'pdf-page' : 'reader-viewport', createdAt: Date.now(), location }]);
      setSelectedId(id);
      setTool('select');
      setPendingImage(null);
      return;
    }
    if (tool === 'eraser') {
      const visible = itemsRef.current.filter((item) => {
        if (item.location?.page !== undefined && location.page !== undefined) return item.location.page === location.page;
        if (item.location?.sheet && location.sheet) return item.location.sheet === location.sheet;
        return true;
      });
      const viewportHeight = svgRef.current?.getBoundingClientRect().height || 1;
      const closest = [...visible].reverse().find((item) => {
        const anchor = item.points[0];
        const scrollShift = record.kind !== 'pdf' && item.location?.scroll !== undefined && location.scroll !== undefined
          ? (item.location.scroll - location.scroll) / viewportHeight
          : 0;
        return anchor && Math.hypot(anchor.x - point.x, anchor.y + scrollShift - point.y) < 0.055;
      });
      if (closest) pushItems(itemsRef.current.filter((item) => item.id !== closest.id));
      return;
    }
    const next: DocumentEditItem = { id: crypto.randomUUID(), kind: tool, points: [point], color, width, coordinateSpace: record.kind === 'pdf' ? 'pdf-page' : 'reader-viewport', createdAt: Date.now(), location };
    setDraft(next);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const pointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    const interaction = interactionRef.current;
    if (interaction) {
      const point = pointFromEvent(event);
      const dx = (point.x - interaction.start.x) * 1000;
      const dy = (point.y - interaction.start.y) * 1000;
      const b = interaction.bounds;
      let next = { ...b };
      if (interaction.mode === 'move') {
        next.x = Math.max(0, Math.min(1000 - b.width, b.x + dx));
        next.y = Math.max(0, Math.min(1000 - b.height, b.y + dy));
      } else {
        const handle = interaction.handle || 'se';
        if (handle.includes('e')) next.width = Math.max(60, Math.min(1000 - b.x, b.width + dx));
        if (handle.includes('s')) next.height = Math.max(50, Math.min(1000 - b.y, b.height + dy));
        if (handle.includes('w')) { const width = Math.max(60, Math.min(b.x + b.width, b.width - dx)); next.x = b.x + b.width - width; next.width = width; }
        if (handle.includes('n')) { const height = Math.max(50, Math.min(b.y + b.height, b.height - dy)); next.y = b.y + b.height - height; next.height = height; }
      }
      setItems((current) => current.map((item) => item.id === interaction.id ? { ...item, bounds: next, points: [{ x: next.x / 1000, y: next.y / 1000 }] } : item));
      return;
    }
    if (!draft) return;
    const point = pointFromEvent(event);
    setDraft((current) => current ? { ...current, points: current.kind === 'pen' || current.kind === 'highlighter' ? [...current.points, point] : [current.points[0], point] } : null);
  };

  const pointerUp = () => {
    const interaction = interactionRef.current;
    if (interaction) {
      interactionRef.current = null;
      setUndo((stack) => [...stack, interaction.before].slice(-50));
      setRedo([]);
      return;
    }
    if (!draft) return;
    pushItems([...itemsRef.current, draft]);
    setDraft(null);
  };

  const undoOnce = () => {
    if (!undo.length) return;
    setRedo((stack) => [...stack, items].slice(-50));
    setItems(undo[undo.length - 1]);
    setUndo((stack) => stack.slice(0, -1));
  };
  const redoOnce = () => {
    if (!redo.length) return;
    setUndo((stack) => [...stack, items].slice(-50));
    setItems(redo[redo.length - 1]);
    setRedo((stack) => stack.slice(0, -1));
  };
  const clearAll = () => {
    if (!items.length || !window.confirm('تمام ویرایش‌های این سند پاک شوند؟ فایل اصلی بدون تغییر باقی می‌ماند.')) return;
    pushItems([]);
    setSelectedId(null);
  };

  const addImage = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') { toast.error('لطفاً یک تصویر PNG، JPG، WebP یا قالب تصویری رایج انتخاب کنید.'); return; }
    if (file.size > 20 * 1024 * 1024) { toast.error('حجم تصویر نباید بیشتر از ۲۰ مگابایت باشد.'); return; }
    setPendingImage({ blob: file, name: file.name });
    setTool('image');
    setOpen(false);
    toast.success('تصویر آماده است؛ محل قرارگیری آن را روی سند لمس کنید.');
  };

  const doExport = async () => {
    if (!blob || exporting) return;
    setExporting(true);
    try {
      const pdfAnnotations = record.kind === 'pdf' ? await getPdfAnnotations(record.id) : [];
      const exportItems = record.kind === 'pdf' ? items.filter((item) => item.coordinateSpace === 'pdf-page') : items;
      const ignoredLegacyItems = record.kind === 'pdf' ? items.length - exportItems.length : 0;
      if (!exportItems.length && !pdfAnnotations.length) {
        toast.info(ignoredLegacyItems ? 'ویرایش‌های قدیمی روی محدودهٔ کل صفحهٔ نمایش ثبت شده بودند و برای جلوگیری از جابه‌جایی اشتباه، باید دوباره روی خود صفحهٔ PDF انجام شوند.' : 'هنوز ویرایشی برای خروجی گرفتن وجود ندارد.');
        return;
      }
      const outcome = await exportEditedDocument(blob, record, exportItems, pdfAnnotations);
      if (ignoredLegacyItems) toast.info('ویرایش‌های قدیمیِ خارج از مختصات صفحه در خروجی نادیده گرفته شدند؛ ویرایش‌های جدید روی خود صفحه ثبت می‌شوند.');
      if (outcome === 'downloaded') toast.success(record.kind === 'pdf' ? 'PDF ویرایش‌شده در Downloads ذخیره شد.' : 'فایل ویرایش‌شده دانلود شد.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'خروجی گرفتن از نسخهٔ ویرایش‌شده ناموفق بود.');
    } finally { setExporting(false); }
  };

  useEffect(() => {
    const requestExport = (event: Event) => {
      const detail = (event as CustomEvent<{ documentId?: string }>).detail;
      if (!detail?.documentId || detail.documentId === record.id) void doExport();
    };
    window.addEventListener('omni:export-document', requestExport);
    return () => window.removeEventListener('omni:export-document', requestExport);
  });

  const renderItem = (item: DocumentEditItem) => {
    const x = item.points[0]?.x * 1000;
    const y = item.points[0]?.y * 1000;
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    const last = item.points[item.points.length - 1] || item.points[0];
    const lx = last.x * 1000;
    const ly = last.y * 1000;
    const viewportHeight = svgRef.current?.getBoundingClientRect().height || 1;
    const scrollShift = record.kind !== 'pdf' && item.location?.scroll !== undefined && location.scroll !== undefined
      ? ((item.location.scroll - location.scroll) / viewportHeight) * 1000
      : 0;
    const common = { fill: 'none', stroke: item.color, strokeWidth: item.width * 1.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
    let shape = null;
    if (item.kind === 'pen' || item.kind === 'highlighter') shape = <polyline points={item.points.map((p) => `${p.x * 1000},${p.y * 1000}`).join(' ')} {...common} strokeWidth={item.kind === 'highlighter' ? item.width * 5 : item.width * 1.5} opacity={item.kind === 'highlighter' ? 0.28 : 1} />;
    else if (item.kind === 'line') shape = <line x1={x} y1={y} x2={lx} y2={ly} {...common} />;
    else if (item.kind === 'rectangle') shape = <rect x={Math.min(x, lx)} y={Math.min(y, ly)} width={Math.abs(lx - x)} height={Math.abs(ly - y)} {...common} />;
    else if (item.kind === 'ellipse') shape = <ellipse cx={(x + lx) / 2} cy={(y + ly) / 2} rx={Math.abs(lx - x) / 2} ry={Math.abs(ly - y) / 2} {...common} />;
    else if (item.kind === 'text') shape = <text x={x} y={y} fill={item.color} fontSize="25" fontWeight="600" paintOrder="stroke" stroke="white" strokeWidth="4" strokeLinejoin="round">{item.text}</text>;
    else if (item.kind === 'image' && assetUrls[item.id]) {
      const bounds = item.bounds || { x, y, width: 220, height: 170 };
      const selected = selectedId === item.id;
      const handles = ['nw', 'ne', 'sw', 'se'];
      shape = <g>
        <image data-edit-image={item.id} href={assetUrls[item.id]} x={bounds.x} y={bounds.y} width={bounds.width} height={bounds.height} preserveAspectRatio="none" />
        {selected && <g pointerEvents="none"><rect x={bounds.x} y={bounds.y} width={bounds.width} height={bounds.height} fill="none" stroke="hsl(var(--primary))" strokeWidth="3" strokeDasharray="8 5" /></g>}
        {selected && handles.map((handle) => { const hx = handle.includes('w') ? bounds.x : bounds.x + bounds.width; const hy = handle.includes('n') ? bounds.y : bounds.y + bounds.height; return <circle key={handle} data-edit-resize={handle} data-edit-item={item.id} cx={hx} cy={hy} r="12" fill="hsl(var(--primary))" stroke="white" strokeWidth="4" style={{ pointerEvents: 'all', cursor: `${handle}-resize` }} />; })}
      </g>;
    }
    return shape ? <g key={item.id} transform={`translate(0 ${scrollShift})`}>{shape}</g> : null;
  };

  const visibleItems = items.filter((item) => {
    if (record.kind === 'pdf' && item.coordinateSpace !== 'pdf-page') return false;
    if (item.location?.page !== undefined && location.page !== undefined) return item.location.page === location.page;
    if (item.location?.sheet && location.sheet) return item.location.sheet === location.sheet;
    return true;
  });
  const saveIcon = saveStatus === 'saving' ? <Loader2 size={14} className="animate-spin" /> : saveStatus === 'saved' ? <Check size={14} className="text-emerald-500" /> : <Save size={14} />;
  const saveLabel = saveStatus === 'loading' ? 'در حال بارگذاری' : saveStatus === 'saving' ? 'در حال ذخیره' : saveStatus === 'saved' ? 'ذخیره شد' : saveStatus === 'session' ? 'فقط این نشست' : 'خطای ذخیره';

  return <>
    <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(event) => { addImage(event.target.files?.[0]); event.currentTarget.value = ''; }} />
    {record.kind === 'pdf' ? (
      pdfPageTarget && createPortal(
        <svg
          ref={svgRef}
          viewBox="0 0 1000 1000"
          preserveAspectRatio="none"
          className="omni-edit-canvas omni-pdf-edit-canvas"
          aria-label={`ویرایش مستقیم صفحه ${location.page || 1} از PDF`}
          style={{ pointerEvents: tool || selectedId ? 'auto' : 'none', touchAction: tool || selectedId ? 'none' : 'auto' }}
          onPointerDown={pointerDown}
          onPointerMove={pointerMove}
          onPointerUp={pointerUp}
          onPointerCancel={pointerUp}
        >
          {visibleItems.map(renderItem)}{draft && renderItem(draft)}
        </svg>,
        pdfPageTarget,
      )
    ) : (
      <div className={`omni-edit-overlay ${tool || selectedId ? 'is-active' : ''}`} aria-label="لایهٔ ویرایش سند">
        <svg ref={svgRef} viewBox="0 0 1000 1000" preserveAspectRatio="none" className="omni-edit-canvas" onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerUp}>
          {visibleItems.map(renderItem)}{draft && renderItem(draft)}
        </svg>
      </div>
    )}

    {open && <>
      <button type="button" className="omni-edit-dismiss" aria-label="بستن پنل ویرایش" onClick={() => setOpen(false)} />
      <section className="omni-edit-panel" dir="rtl" aria-label="ویرایشگر همه‌قالب‌های Docura">
        <header className="flex items-center gap-2 border-b border-border px-4 py-3">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary/10 text-primary"><Shapes size={19} /></span>
          <div className="min-w-0 flex-1"><h2 className="text-sm font-bold">ویرایش سند</h2><p className="text-xs text-muted-foreground">{record.kind === 'pdf' ? 'ابزارها فقط روی خود صفحهٔ PDF فعال هستند؛ خروجی در فایل PDF ثبت می‌شود.' : 'ویرایش‌ها تا زمان خروجی گرفتن جدا از فایل اصلی نگه‌داری می‌شوند.'}</p></div>
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground" role="status">{saveIcon}{saveLabel}</span>
          <button type="button" className="reader-compact-icon" onClick={() => setOpen(false)} aria-label="بستن"><X size={18} /></button>
        </header>
        {!persistent && <div className="mx-3 mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs leading-5 text-muted-foreground">این فایل موقت باز شده است؛ ویرایش‌ها تا پایان این نشست نگه داشته می‌شوند. برای حفظ نسخه، قبل از بستن خروجی بگیرید.</div>}
        <>
          <div className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-4">
            {toolItems.map(({ id, label, icon: Icon }) => <button key={id} type="button" onClick={() => { if (id === 'image') { setTool('image'); fileRef.current?.click(); } else setTool((current) => current === id ? null : id); }} className={`flex min-h-11 items-center gap-2 rounded-xl border px-3 py-2 text-right text-xs font-semibold transition-colors ${tool === id ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-background hover:bg-muted'}`}><Icon size={17} />{label}</button>)}
          </div>
          <div className="space-y-3 border-t border-border px-4 py-3">
            <div className="flex flex-wrap items-center gap-2"><span className="text-xs font-semibold">رنگ</span>{colors.map((value) => <button key={value} type="button" aria-label={`رنگ ${value}`} onClick={() => setColor(value)} className={`h-7 w-7 rounded-full border-2 ${color === value ? 'border-primary ring-2 ring-primary/20' : 'border-border'}`} style={{ backgroundColor: value }} />)}</div>
            <label className="flex items-center gap-3 text-xs"><span className="shrink-0 font-semibold">ضخامت</span><input type="range" min="1" max="12" value={width} onChange={(event) => setWidth(Number(event.target.value))} className="min-w-0 flex-1 accent-primary" /><span className="w-6 text-center tabular-nums">{width}</span></label>
            {tool === 'text' && <label className="block space-y-1 text-xs font-semibold">متن یادداشت<input value={text} onChange={(event) => setText(event.target.value)} maxLength={500} placeholder="متن را بنویسید و محل آن را روی سند انتخاب کنید" className="field mt-1 h-10 w-full" /></label>}
            {pendingImage && <div className="flex items-center justify-between gap-2 rounded-xl bg-muted p-2 text-xs"><span className="min-w-0 truncate">تصویر آماده: {pendingImage.name}</span><button type="button" className="text-destructive" onClick={() => setPendingImage(null)}>حذف</button></div>}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3">
            <div className="flex items-center gap-1"><button type="button" className="reader-compact-icon" onClick={() => setTool(null)} disabled={!tool} aria-label="پایان ابزار"><X size={16} /></button><button type="button" className="reader-compact-icon" disabled={!undo.length} onClick={undoOnce} aria-label="واگرد"><RotateCcw size={17} /></button><button type="button" className="reader-compact-icon" disabled={!redo.length} onClick={redoOnce} aria-label="ازنو"><Redo2 size={17} /></button><button type="button" className="reader-compact-icon text-destructive" disabled={!items.length} onClick={clearAll} aria-label="پاک کردن همه"><Eraser size={17} /></button></div>
          </div>
          <p className="px-4 pb-3 text-[11px] leading-5 text-muted-foreground">{record.kind === 'pdf' ? 'سطح ترسیم دقیقاً به صفحهٔ PDF چسبیده است؛ بیرون صفحه امکان نوشتن وجود ندارد. برای جابه‌جایی یا تغییر اندازهٔ تصویر، ابزار انتخاب و دستگیره‌های گوشه را به‌کار ببرید. خروجی PDF تغییرات را داخل صفحات ثبت می‌کند.' : 'برای قلم، شکل و پاک‌کن روی سند بکشید. برای جابه‌جایی تصویر، ابزار انتخاب را فعال کنید و تصویر را بکشید؛ برای تغییر اندازه، دستگیره‌های گوشه را بکشید.'} {persistent ? 'تغییرات خودکار ذخیره می‌شوند.' : 'برای نگه‌داشتن تغییرات، پیش از پایان نشست خروجی بگیرید.'}</p>
        </>
      </section>
    </>}
  </>;
}
