import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle, Check, Circle, Eraser, Highlighter,
  LoaderCircle, Minus, Palette, Pen,
  Sparkles, Square, Trash2, Type, X,
} from 'lucide-react';
import type { PdfAnnotationMode } from '@/types/document';

interface Props {
  tool: PdfAnnotationMode | null;
  setTool: (tool: PdfAnnotationMode | null) => void;
  color: string;
  setColor: (color: string) => void;
  width: number;
  setWidth: (width: number) => void;
  textValue: string;
  setTextValue: (value: string) => void;
  onClear: () => void;
  saveState: 'loading' | 'saving' | 'saved' | 'error';
}

const colors = [
  { value: '#e53935', label: 'قرمز' },
  { value: '#f59e0b', label: 'کهربایی' },
  { value: '#16a34a', label: 'سبز' },
  { value: '#2563eb', label: 'آبی' },
  { value: '#9333ea', label: 'بنفش' },
  { value: '#111827', label: 'مشکی' },
];

const tools: { id: PdfAnnotationMode; label: string; description: string; icon: typeof Pen }[] = [
  { id: 'pen', label: 'قلم آزاد', description: 'طراحی و دست‌نویس', icon: Pen },
  { id: 'highlighter', label: 'هایلایتر', description: 'برجسته‌کردن متن', icon: Highlighter },
  { id: 'text', label: 'یادداشت متنی', description: 'افزودن متن روی صفحه', icon: Type },
  { id: 'line', label: 'خط', description: 'رسم خط مستقیم', icon: Minus },
  { id: 'rectangle', label: 'مستطیل', description: 'رسم کادر', icon: Square },
  { id: 'ellipse', label: 'بیضی', description: 'رسم دایره و بیضی', icon: Circle },
  { id: 'eraser', label: 'پاک‌کن', description: 'حذف یک حاشیه', icon: Eraser },
];

const saveLabels = {
  loading: 'در حال بارگذاری',
  saving: 'در حال ذخیره',
  saved: 'همه تغییرات ذخیره شد',
  error: 'ذخیره انجام نشد',
};

export default function PdfAnnotationToolbar({
  tool, setTool, color, setColor, width, setWidth, textValue, setTextValue,
  onClear, saveState,
}: Props) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const openFromReaderMenu = () => setOpen(true);
    window.addEventListener('omni:open-pdf-annotation-tools', openFromReaderMenu);
    return () => window.removeEventListener('omni:open-pdf-annotation-tools', openFromReaderMenu);
  }, []);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) setOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (!open || !menuRef.current) return;
    const menu = menuRef.current;
    const viewportWidth = document.documentElement.clientWidth;
    menu.style.maxWidth = `${Math.max(260, viewportWidth - 16)}px`;
  }, [open]);

  const activeTool = tools.find((item) => item.id === tool);
  const SaveIcon = saveState === 'saved' ? Check : saveState === 'error' ? AlertCircle : LoaderCircle;

  return (
    <div ref={rootRef} className="pdf-annotation-toolbar" aria-label="ابزارهای حاشیه‌نویسی PDF" dir="rtl">
      {open && (
        <>
          <button type="button" className="pdf-annotation-backdrop" aria-label="بستن ابزارها" onClick={() => setOpen(false)} />
          <section id="pdf-annotation-menu" ref={menuRef} className="pdf-annotation-menu" dir="rtl" aria-label="پنل ابزارهای حاشیه‌نویسی">
            <header className="pdf-annotation-menu-header">
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Sparkles size={18} /></span>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold">ابزارهای حاشیه‌نویسی</h3>
                  <p className="text-xs text-muted-foreground">ابزار موردنظرت را انتخاب کن</p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <span className="pdf-annotation-save" role="status" aria-live="polite" title={saveLabels[saveState]}>
                  <SaveIcon size={14} className={saveState === 'saved' ? 'text-emerald-600' : saveState === 'error' ? 'text-destructive' : 'animate-spin'} />
                  <span>{saveState === 'saved' ? 'ذخیره' : saveState === 'error' ? 'خطا' : '…'}</span>
                </span>
                <button type="button" onClick={() => setOpen(false)} className="pdf-annotation-close" aria-label="بستن منوی ابزارها"><X size={18} /></button>
              </div>
            </header>

            <div className="pdf-annotation-tool-grid">
              {tools.map(({ id, label, description, icon: Icon }) => {
                const selected = tool === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTool(selected ? null : id)}
                    aria-pressed={selected}
                    className={`pdf-annotation-tool-card ${selected ? 'selected' : ''}`}
                  >
                    <span className="pdf-annotation-tool-icon"><Icon size={19} /></span>
                    <span className="min-w-0 flex-1 text-right">
                      <span className="block text-sm font-semibold leading-5">{label}</span>
                      <span className="mt-0.5 block whitespace-normal text-xs leading-4 text-muted-foreground">{description}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="pdf-annotation-section">
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold"><Palette size={16} /> رنگ ابزار</div>
              <div className="flex flex-wrap items-center gap-3">
                {colors.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    className={`pdf-annotation-color ${color === item.value ? 'selected' : ''}`}
                    style={{ backgroundColor: item.value }}
                    aria-label={item.label}
                    aria-pressed={color === item.value}
                    onClick={() => setColor(item.value)}
                  >
                    {color === item.value && <Check size={15} className="text-white drop-shadow" />}
                  </button>
                ))}
              </div>
              <label className="mt-4 block space-y-2">
                <span className="flex items-center justify-between text-sm font-semibold"><span>ضخامت قلم</span><span className="rounded-md bg-muted px-2 py-1 text-xs tabular-nums">{width}</span></span>
                <input aria-label="ضخامت قلم" type="range" min="1" max="12" value={width} onChange={(event) => setWidth(Number(event.target.value))} className="h-2 w-full cursor-pointer accent-primary" />
              </label>
              {tool === 'text' && (
                <label className="mt-4 block space-y-2">
                  <span className="text-sm font-semibold">متن یادداشت</span>
                  <input className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15" value={textValue} onChange={(event) => setTextValue(event.target.value)} placeholder="متن یادداشت را بنویسید…" maxLength={500} />
                  <span className="block text-xs leading-5 text-muted-foreground">بعد از نوشتن، محل قرارگیری متن را روی صفحه انتخاب کن.</span>
                </label>
              )}
            </div>

            <div className="pdf-annotation-tip">
              <p className="min-w-0 flex-1 text-xs leading-5 text-muted-foreground">
                {tool === 'eraser' ? 'برای پاک کردن، روی حاشیه موردنظر بزن.' : tool === 'text' ? 'متن را وارد کن و روی صفحه بزن.' : tool ? 'روی صفحه بکش تا حاشیه اضافه شود.' : 'برای انتخاب متن PDF، ابزار طراحی را خاموش کن.'}
              </p>
              <button type="button" onClick={onClear} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-destructive hover:bg-destructive/10"><Trash2 size={15} /> پاک‌کردن همه</button>
            </div>
            <footer className="pdf-annotation-menu-footer">
              <span className="text-xs text-muted-foreground">تغییرات به‌صورت خودکار ذخیره می‌شوند</span>
            </footer>
          </section>
        </>
      )}
    </div>
  );
}
