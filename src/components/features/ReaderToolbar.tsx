import {
  ArrowLeft,
  Bookmark,
  Search,
  Share2,
  MoreHorizontal,
  Star,
  Maximize,
  RotateCcw,
  Minus,
  Plus,
  PenLine,
  Download,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useEffect, useRef, useState } from 'react';
import { NATIVE_BACK_EVENT } from '@/constants/nativeEvents';
import { toast } from 'sonner';
import type { DocumentRecord, ReadingLocation } from '@/types/document';
import { useLibrary } from '@/hooks/useLibrary';
import { shareFile } from '@/services/share';
import { cn } from '@/lib/utils';
import { locationLabel } from '@/lib/persian';

interface Props {
  document: DocumentRecord;
  blob?: Blob;
  persistent: boolean;
  location: ReadingLocation;
  zoom: number;
  setZoom: (zoom: number) => void;
  query: string;
  setQuery: (query: string) => void;
}

export default function ReaderToolbar({
  document: record,
  blob,
  persistent,
  location,
  zoom,
  setZoom,
  query,
  setQuery,
}: Props) {
  const navigate = useNavigate();
  const { update, toggleBookmark, bookmarks } = useLibrary();

  const [search, setSearch] = useState(!!query);
  const [moreOpen, setMoreOpen] = useState(false);
  const [bookmarkBusy, setBookmarkBusy] = useState(false);
  const [shareBusy, setShareBusy] = useState(false);
  const [editSources, setEditSources] = useState<Record<string, boolean>>({});
  const hasEdits = Object.values(editSources).some(Boolean);

  const moreRef = useRef<HTMLDivElement>(null);

  const { register, handleSubmit, reset } = useForm<{ query: string }>({
    defaultValues: { query },
  });

  const searchable = [
    'pdf',
    'docx',
    'text',
    'spreadsheet',
    'epub',
  ].includes(record.kind);

  const zoomable = !['media', 'unsupported'].includes(record.kind);

  const saved = bookmarks.some(
    (bookmark) => bookmark.documentId === record.id,
  );

  useEffect(() => {
    reset({ query });
  }, [query, reset]);

  useEffect(() => {
    const handleEditsChanged = (event: Event) => {
      const detail = (event as CustomEvent<{ documentId?: string; source?: string; hasEdits?: boolean }>).detail;
      if (detail?.documentId !== record.id || !detail.source) return;
      setEditSources((current) => ({ ...current, [detail.source!]: !!detail.hasEdits }));
    };
    window.addEventListener('omni:document-edits-changed', handleEditsChanged);
    return () => window.removeEventListener('omni:document-edits-changed', handleEditsChanged);
  }, [record.id]);

  useEffect(() => {
    if (!search) return;

    const closeSearch = (event: Event) => {
      event.preventDefault();
      setSearch(false);
      setQuery('');
    };

    document.addEventListener(NATIVE_BACK_EVENT, closeSearch);

    return () => {
      document.removeEventListener(NATIVE_BACK_EVENT, closeSearch);
    };
  }, [search, setQuery]);

  useEffect(() => {
    if (!moreOpen) return;

    const close = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !moreRef.current?.contains(event.target)
      ) {
        setMoreOpen(false);
      }
    };

    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMoreOpen(false);
    };

    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', key);

    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', key);
    };
  }, [moreOpen]);

  const fullscreen = () => {
    if (!document.documentElement.requestFullscreen) {
      toast.info('حالت تمام‌صفحه در این محیط پشتیبانی نمی‌شود.');
      return;
    }

    const task = document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen();

    void task.catch(() =>
      toast.error('حالت تمام‌صفحه در این محیط در دسترس نیست.'),
    );

    setMoreOpen(false);
  };

  const bookmark = () => {
    if (bookmarkBusy) return;

    setBookmarkBusy(true);

    void toggleBookmark(record.id, location).finally(() =>
      setBookmarkBusy(false),
    );
  };

  const share = () => {
    if (!blob || shareBusy) return;

    setShareBusy(true);

    void shareFile(blob, record.originalName)
      .then((outcome) => {
        if (outcome === 'downloaded') {
          toast.success('دریافت نسخه آغاز شد');
        }
      })
      .catch((error) =>
        toast.error(
          error instanceof Error
            ? error.message
            : 'اشتراک‌گذاری این نسخه انجام نشد.',
        ),
      )
      .finally(() => setShareBusy(false));
  };

  return (
    <header
      data-reader-chrome
      className="reader-toolbar sticky top-0 z-40 border-b bg-card/95 backdrop-blur-xl"
    >
      <div className="flex min-h-[52px] items-center gap-1.5 px-2 sm:gap-2 sm:px-4">
        <button
          className="reader-compact-icon"
          aria-label="بازگشت به کتابخانه"
          title="بازگشت"
          onClick={() => navigate('/library')}
        >
          <ArrowLeft size={19} className="direction-icon" />
        </button>

        <div className="min-w-0 flex-1 py-1">
          <h1
            dir="auto"
            className="truncate text-[13px] font-bold leading-5 sm:text-sm"
          >
            {record.name}
          </h1>

          <p className="caption truncate text-[10px] leading-4 sm:text-[11px]">
            {persistent
              ? 'کتابخانهٔ دستگاه'
              : 'باز کردن موقت · ذخیره نشده'}

            {location.label && ` · ${locationLabel(location.label)}`}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          {searchable && (
            <button
              className={cn(
                'reader-compact-icon',
                search && 'is-active',
              )}
              aria-label="جست‌وجو در سند"
              aria-expanded={search}
              title="جست‌وجو"
              onClick={() => {
                setSearch((value) => !value);

                if (search) setQuery('');
              }}
            >
              {search ? <X size={18} /> : <Search size={18} />}
            </button>
          )}

          {record.kind !== 'unsupported' && (
            <button
              className="reader-compact-icon"
              aria-label="ابزارهای ویرایش سند"
              title="ابزارهای ویرایش سند"
              onClick={() => window.dispatchEvent(new CustomEvent('omni:open-document-editor', { detail: { documentId: record.id } }))}
            >
              <PenLine size={18} />
            </button>
          )}

          {hasEdits && (
            <button
              type="button"
              className="reader-export-button"
              aria-label="ذخیره و خروجی نسخه ویرایش‌شده"
              title="ذخیره و خروجی نسخه ویرایش‌شده"
              onClick={() => window.dispatchEvent(new CustomEvent('omni:export-document', { detail: { documentId: record.id } }))}
            >
              <Download size={17} strokeWidth={2.2} />
              <span>ذخیره / خروجی</span>
            </button>
          )}

          {zoomable && (
            <button
              className={cn(
                'reader-compact-icon',
                saved && 'is-active',
              )}
              disabled={!persistent || bookmarkBusy}
              aria-busy={bookmarkBusy}
              aria-label={
                saved
                  ? 'حذف نشانک سند'
                  : 'ذخیرهٔ موقعیت فعلی'
              }
              aria-pressed={saved}
              title="نشانک"
              onClick={bookmark}
            >
              <Bookmark
                size={18}
                fill={saved ? 'currentColor' : 'none'}
              />
            </button>
          )}

          <button
            className="reader-compact-icon"
            aria-label="اشتراک‌گذاری یا ذخیرهٔ نسخه"
            title="اشتراک‌گذاری"
            disabled={!blob || shareBusy}
            aria-busy={shareBusy}
            onClick={share}
          >
            <Share2 size={18} />
          </button>

          <div className="relative" ref={moreRef}>
            <button
              className={cn(
                'reader-compact-icon',
                moreOpen && 'is-active',
              )}
              aria-label="بیشتر"
              aria-expanded={moreOpen}
              title="بیشتر"
              onClick={() => setMoreOpen((value) => !value)}
            >
              <MoreHorizontal size={20} />
            </button>

            {moreOpen && (
              <div className="reader-more-menu reader-top-more-menu" dir="rtl">
                <button
                  className="reader-more-item"
                  disabled={!persistent}
                  onClick={() => {
                    void update(record.id, {
                      favorite: !record.favorite,
                    }).catch(() =>
                      toast.error('تغییر علاقه‌مندی انجام نشد.'),
                    );

                    setMoreOpen(false);
                  }}
                >
                  <Star
                    size={16}
                    fill={record.favorite ? 'currentColor' : 'none'}
                  />

                  {record.favorite
                    ? 'حذف از علاقه‌مندی‌ها'
                    : 'افزودن به علاقه‌مندی‌ها'}
                </button>

                {zoomable && (
                  <>
                    <div className="reader-more-item reader-zoom-menu-row" role="group" aria-label="کنترل بزرگ‌نمایی">
                      <span className="flex-1">بزرگ‌نمایی</span>
                      <button
                        type="button"
                        className="reader-zoom-menu-step"
                        aria-label="کوچک‌نمایی"
                        disabled={zoom <= 0.25}
                        onClick={() => setZoom(Math.max(0.25, Math.round((zoom - 0.25) * 100) / 100))}
                      >
                        <Minus size={16} />
                      </button>
                      <span className="min-w-[48px] text-center text-xs font-semibold tabular-nums">{Math.round(zoom * 100)}٪</span>
                      <button
                        type="button"
                        className="reader-zoom-menu-step"
                        aria-label="بزرگ‌نمایی"
                        disabled={zoom >= 4}
                        onClick={() => setZoom(Math.min(4, Math.round((zoom + 0.25) * 100) / 100))}
                      >
                        <Plus size={16} />
                      </button>
                    </div>
                    <button
                      className="reader-more-item"
                      onClick={() => {
                        setZoom(1);
                        setMoreOpen(false);
                      }}
                    >
                      <RotateCcw size={16} />
                      بازنشانی بزرگ‌نمایی
                    </button>
                  </>
                )}


                <button
                  className="reader-more-item"
                  onClick={fullscreen}
                >
                  <Maximize size={16} />
                  حالت تمام‌صفحه
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {search && (
        <form
          className="reader-search-panel flex items-end gap-2 border-t px-2.5 py-2 sm:px-4"
          onSubmit={handleSubmit((values) =>
            setQuery(values.query.trim()),
          )}
        >
          <label
            className="min-w-0 flex-1 text-xs font-medium"
            htmlFor="reader-query"
          >
            جست‌وجو در سند

            <input
              id="reader-query"
              className="field mt-1 h-9 min-h-0 rounded-lg py-1.5 text-sm"
              placeholder="عبارت مورد نظر…"
              {...register('query')}
            />
          </label>

          <button className="secondary-button h-9 min-h-0 shrink-0 rounded-lg px-3 py-1 text-xs">
            پیدا کن
          </button>
        </form>
      )}
    </header>
  );
}