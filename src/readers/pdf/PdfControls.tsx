import { useState, type ReactNode } from 'react';
import {
  RotateCw,
  PanelLeft,
  ChevronLeft,
  ChevronRight,
  Maximize,
  MoreVertical,
  Check,
  Undo2,
  Redo2,
} from 'lucide-react';
import { toast } from 'sonner';

interface Props {
  total: number;
  page: number;
  go: (page: number) => void;
  mode: 'single' | 'continuous';
  setMode: (mode: 'single' | 'continuous') => void;
  fit: 'width' | 'page' | 'custom';
  setFit: (fit: 'width' | 'page' | 'custom') => void;
  onSidebar: () => void;
  onRotate: () => void;
  query: string;
  matches: number[];
  annotationTools: ReactNode;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
}

export default function PdfControls({
  total, page, go, mode, setMode, fit, setFit,
  onSidebar, onRotate, query, matches, annotationTools,
  canUndo, canRedo, onUndo, onRedo,
}: Props) {
  const [moreOpen, setMoreOpen] = useState(false);

  const fullscreen = () => {
    if (!document.documentElement.requestFullscreen) {
      toast.info('حالت تمام‌صفحه در این محیط پشتیبانی نمی‌شود.');
      return;
    }
    const task = document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen();
    void task.catch(() => toast.error('حالت تمام‌صفحه در این محیط در دسترس نیست.'));
    setMoreOpen(false);
  };

  const safeGo = (value: number) => {
    if (!total || !Number.isFinite(value)) return;
    go(Math.max(1, Math.min(total, Math.trunc(value))));
  };

  return (
    <div
      data-reader-chrome
      className="pdf-controls relative z-30 flex min-w-0 w-full items-center gap-1 border-b bg-card/95 px-1.5 py-1 backdrop-blur-md sm:px-3"
      dir="ltr"
      role="toolbar"
      aria-label="PDF reader controls"
    >
      <button
        type="button"
        className="reader-compact-icon pdf-control-button"
        aria-label="نمایش صفحه‌ها و فهرست"
        title="صفحه‌ها"
        onClick={onSidebar}
      >
        <PanelLeft size={17} />
      </button>

      <span className="pdf-control-divider" />

      <div className="pdf-page-navigation" aria-label="Page navigation">
        <button
          type="button"
          className="reader-compact-icon pdf-control-button"
          aria-label="صفحهٔ قبل"
          title="صفحهٔ قبل"
          disabled={!total || page <= 1}
          onClick={() => safeGo(page - 1)}
        >
          <ChevronLeft size={18} />
        </button>

        <label className="sr-only" htmlFor="pdf-page-number">شمارهٔ صفحه</label>
        <input
          id="pdf-page-number"
          className="field pdf-page-input"
          type="number"
          inputMode="numeric"
          min={1}
          max={total || 1}
          value={page}
          onChange={(event) => safeGo(Number(event.target.value) || 1)}
          onBlur={(event) => safeGo(Number(event.target.value) || page)}
        />
        <span className="pdf-page-total" aria-label={`از ${total} صفحه`}>
          / {total ? total.toLocaleString('fa-IR') : '…'}
        </span>

        <button
          type="button"
          className="reader-compact-icon pdf-control-button"
          aria-label="صفحهٔ بعد"
          title="صفحهٔ بعد"
          disabled={!total || page >= total}
          onClick={() => safeGo(page + 1)}
        >
          <ChevronRight size={18} />
        </button>
      </div>

      <div className="pdf-control-spacer" />

      <div className="pdf-annotation-control">{annotationTools}</div>

      <div className="relative shrink-0">
        <button
          type="button"
          className={`reader-compact-icon pdf-control-button ${moreOpen ? 'is-active' : ''}`}
          aria-label="گزینه‌های بیشتر PDF"
          aria-expanded={moreOpen}
          title="بیشتر"
          onClick={() => setMoreOpen((value) => !value)}
        >
          <MoreVertical size={18} />
        </button>

        {moreOpen && (
          <>
            <button
              type="button"
              className="pdf-menu-dismiss"
              aria-label="بستن منوی گزینه‌ها"
              onClick={() => setMoreOpen(false)}
            />
            <div className="reader-more-menu pdf-more-menu" dir="rtl">
              <div className="pdf-menu-heading">ویرایش</div>
              <button type="button" className="reader-more-item" disabled={!canUndo} onClick={onUndo}>
                <Undo2 size={16} /> واگرد (Undo)
              </button>
              <button type="button" className="reader-more-item" disabled={!canRedo} onClick={onRedo}>
                <Redo2 size={16} /> ازنو (Redo)
              </button>
              <div className="pdf-menu-heading">تنظیمات نمایش</div>
              <label className="pdf-menu-label" htmlFor="pdf-mode">حالت مطالعه</label>
              <select
                id="pdf-mode"
                className="field pdf-menu-select"
                value={mode}
                onChange={(event) => setMode(event.target.value as Props['mode'])}
              >
                <option value="single">تک‌صفحه</option>
                <option value="continuous">پیوسته</option>
              </select>

              <label className="pdf-menu-label" htmlFor="pdf-fit">اندازهٔ صفحه</label>
              <select
                id="pdf-fit"
                className="field pdf-menu-select"
                value={fit}
                onChange={(event) => setFit(event.target.value as Props['fit'])}
              >
                <option value="width">متناسب با عرض</option>
                <option value="page">نمایش کل صفحه</option>
                <option value="custom">اندازهٔ اصلی</option>
              </select>

              <button type="button" className="reader-more-item" onClick={onRotate}>
                <RotateCw size={16} /> چرخاندن صفحه
              </button>
              <button type="button" className="reader-more-item" onClick={fullscreen}>
                <Maximize size={16} /> حالت تمام‌صفحه
              </button>
              {query && (
                <button
                  type="button"
                  className="reader-more-item"
                  disabled={!matches.length}
                  onClick={() => {
                    safeGo(matches.find((matchedPage) => matchedPage > page) || matches[0]);
                    setMoreOpen(false);
                  }}
                >
                  <Check size={16} /> {matches.length.toLocaleString('fa-IR')} نتیجه · نتیجهٔ بعدی
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
