import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpLeft,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileQuestion,
  LibraryBig,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useLibrary } from '@/hooks/useLibrary';
import { formatDate } from '@/lib/utils';
import { locationLabel, persianNumber } from '@/lib/persian';
import FileIcon from '@/components/features/FileIcon';
import type { BookmarkRecord } from '@/types/document';

type BookmarkFilter = 'all' | 'available' | 'missing';

export default function Bookmarks() {
  const { bookmarks, documents, open, removeBookmark } = useLibrary();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<BookmarkFilter>('all');
  const [removingId, setRemovingId] = useState<string | null>(null);

  const sortedBookmarks = useMemo(
    () => [...bookmarks].sort((a, b) => b.createdAt - a.createdAt),
    [bookmarks],
  );
  const availableCount = useMemo(
    () => bookmarks.filter((bookmark) => documents.some((document) => document.id === bookmark.documentId)).length,
    [bookmarks, documents],
  );
  const missingCount = bookmarks.length - availableCount;

  const visibleBookmarks = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return sortedBookmarks.filter((bookmark) => {
      const document = documents.find((item) => item.id === bookmark.documentId);
      const isAvailable = Boolean(document);
      if (filter === 'available' && !isAvailable) return false;
      if (filter === 'missing' && isAvailable) return false;
      if (!normalizedQuery) return true;
      return [document?.name, bookmark.title, locationLabel(bookmark.title), document?.extension]
        .some((value) => value?.toLocaleLowerCase().includes(normalizedQuery));
    });
  }, [documents, filter, query, sortedBookmarks]);

  const handleRemove = async (bookmark: BookmarkRecord) => {
    if (removingId) return;
    setRemovingId(bookmark.id);
    try {
      await removeBookmark(bookmark.id);
    } finally {
      setRemovingId(null);
    }
  };

  const clearSearch = () => setQuery('');

  return (
    <div className="page-shell space-y-7 sm:space-y-8">
      <section className="relative isolate overflow-hidden rounded-[30px] border border-primary/15 bg-gradient-to-br from-primary/[0.13] via-card to-card p-5 sm:p-8">
        <div className="pointer-events-none absolute -left-16 -top-20 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-1/3 h-48 w-48 rounded-full bg-sky-400/10 blur-3xl" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-2xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-background/70 px-3 py-1.5 text-xs font-semibold text-primary shadow-sm backdrop-blur">
              <Sparkles size={14} />
              فضای مطالعهٔ شخصی شما
            </div>
            <h1 className="text-[28px] font-extrabold tracking-tight sm:text-[36px]">نشانک‌ها</h1>
            <p className="mt-2 max-w-xl text-sm leading-7 text-muted-foreground sm:text-base">
              لحظه‌های مهم مطالعه را نگه دارید؛ هر زمان خواستید، دقیقاً از همان صفحه و موقعیت ادامه دهید.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-background/75 px-3 py-2"><BookmarkCheck size={14} className="text-primary" /> ذخیرهٔ سریع موقعیت مطالعه</span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-background/75 px-3 py-2"><BookOpen size={14} className="text-primary" /> دسترسی مستقیم به سند
              </span>
            </div>
          </div>
          <div className="relative mx-auto flex h-32 w-32 shrink-0 items-center justify-center sm:mx-0 sm:h-40 sm:w-40">
            <div className="absolute inset-2 rounded-[34px] bg-primary/10 rotate-6" />
            <div className="absolute inset-2 rounded-[34px] border border-primary/15 bg-background/65 shadow-xl shadow-primary/10 backdrop-blur" />
            <div className="relative flex h-20 w-20 items-center justify-center rounded-[26px] bg-gradient-to-br from-primary to-primary/75 text-primary-foreground shadow-lg shadow-primary/25 sm:h-24 sm:w-24">
              <Bookmark size={43} strokeWidth={1.7} />
              <span className="absolute -bottom-2 -left-2 flex h-9 w-9 items-center justify-center rounded-xl border-4 border-card bg-background text-primary shadow-md"><Sparkles size={15} /></span>
            </div>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-3 gap-2.5 sm:gap-4" aria-label="آمار نشانک‌ها">
        <div className="surface min-w-0 p-3.5 sm:p-5">
          <div className="mb-2 flex items-center justify-between gap-1"><span className="text-[11px] font-medium text-muted-foreground sm:text-sm">همهٔ نشانک‌ها</span><Bookmark size={17} className="text-primary" /></div>
          <p className="text-2xl font-extrabold tabular-nums sm:text-3xl">{persianNumber(bookmarks.length)}</p>
          <p className="mt-1 hidden text-xs text-muted-foreground sm:block">موقعیت‌های ذخیره‌شده</p>
        </div>
        <div className="surface min-w-0 p-3.5 sm:p-5">
          <div className="mb-2 flex items-center justify-between gap-1"><span className="text-[11px] font-medium text-muted-foreground sm:text-sm">آمادهٔ مطالعه</span><CheckCircle2 size={17} className="text-emerald-500" /></div>
          <p className="text-2xl font-extrabold tabular-nums sm:text-3xl">{persianNumber(availableCount)}</p>
          <p className="mt-1 hidden text-xs text-muted-foreground sm:block">سندهای در دسترس</p>
        </div>
        <div className="surface min-w-0 p-3.5 sm:p-5">
          <div className="mb-2 flex items-center justify-between gap-1"><span className="text-[11px] font-medium text-muted-foreground sm:text-sm">سندهای ناموجود</span><FileQuestion size={17} className="text-amber-500" /></div>
          <p className="text-2xl font-extrabold tabular-nums sm:text-3xl">{persianNumber(missingCount)}</p>
          <p className="mt-1 hidden text-xs text-muted-foreground sm:block">نیازمند افزودن دوباره</p>
        </div>
      </section>

      {bookmarks.length > 0 ? (
        <section className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="flex items-center gap-2"><h2 className="text-lg font-bold sm:text-xl">مجموعهٔ نشانک‌های شما</h2><span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-muted-foreground">{persianNumber(visibleBookmarks.length)}</span></div>
              <p className="mt-1 text-xs text-muted-foreground sm:text-sm">برای ادامهٔ مطالعه، روی هر نشانک بزنید.</p>
            </div>
            <div className="relative w-full sm:max-w-xs">
              <Search size={17} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="جست‌وجو در نشانک‌ها..."
                aria-label="جست‌وجو در نشانک‌ها"
                className="field h-11 rounded-2xl bg-card pr-10 pl-10 text-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
              />
              {query && <button type="button" onClick={clearSearch} aria-label="پاک کردن جست‌وجو" className="absolute left-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary"><X size={15} /></button>}
            </div>
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="فیلتر نشانک‌ها">
            {([
              { id: 'all', label: 'همه', count: bookmarks.length },
              { id: 'available', label: 'قابل مطالعه', count: availableCount },
              { id: 'missing', label: 'سند ناموجود', count: missingCount },
            ] as const).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                aria-pressed={filter === item.id}
                className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-xs font-semibold transition-all ${filter === item.id ? 'border-primary bg-primary text-primary-foreground shadow-md shadow-primary/15' : 'border-border bg-card text-muted-foreground hover:border-primary/30 hover:text-foreground'}`}
              >
                {item.label}<span className={`rounded-full px-1.5 py-0.5 text-[10px] ${filter === item.id ? 'bg-primary-foreground/20 text-primary-foreground' : 'bg-secondary text-muted-foreground'}`}>{persianNumber(item.count)}</span>
              </button>
            ))}
          </div>

          {visibleBookmarks.length ? (
            <div className="grid gap-3 lg:grid-cols-2">
              {visibleBookmarks.map((bookmark, index) => {
                const document = documents.find((item) => item.id === bookmark.documentId);
                const isRemoving = removingId === bookmark.id;
                return (
                  <article
                    key={bookmark.id}
                    className="group relative overflow-hidden rounded-[24px] border border-border/80 bg-card p-4 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-lg hover:shadow-primary/[0.06] sm:p-5"
                    style={{ animationDelay: `${Math.min(index, 8) * 35}ms` }}
                  >
                    <div className="absolute inset-y-0 right-0 w-1 bg-gradient-to-b from-primary/70 via-primary/20 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                    <div className="flex items-start gap-3.5">
                      <div className="relative shrink-0">
                        {document ? <FileIcon kind={document.kind} extension={document.extension} /> : <div className="flex h-16 w-[52px] items-center justify-center rounded-xl bg-amber-500/10 text-amber-600"><FileQuestion size={25} /></div>}
                        {document && <span className="absolute -bottom-1 -left-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-card bg-emerald-500 text-white"><CheckCircle2 size={11} /></span>}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="truncate text-sm font-bold leading-6 sm:text-base">{document?.name || 'سند در دسترس نیست'}</h3>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                              <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${document ? 'bg-emerald-500/10 text-emerald-600' : 'bg-amber-500/10 text-amber-600'}`}>{document ? 'آمادهٔ باز کردن' : 'سند ناموجود'}</span>
                              {document?.extension && <span className="text-[10px] font-medium uppercase text-muted-foreground">{document.extension}</span>}
                            </div>
                          </div>
                          <button
                            type="button"
                            className="-ml-1 -mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive disabled:opacity-40"
                            aria-label="حذف نشانک"
                            title="حذف نشانک"
                            disabled={isRemoving}
                            onClick={() => void handleRemove(bookmark)}
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                        <div className="mt-3 flex items-center gap-2 rounded-xl bg-primary/[0.055] px-3 py-2.5 text-sm text-primary">
                          <Bookmark size={15} className="shrink-0" />
                          <span className="min-w-0 break-words font-semibold">{locationLabel(bookmark.title) || 'موقعیت مطالعه'}</span>
                        </div>
                        <div className="mt-3 flex items-center justify-between gap-3">
                          <span className="inline-flex min-w-0 items-center gap-1.5 text-[11px] text-muted-foreground"><CalendarDays size={13} className="shrink-0" />{formatDate(bookmark.createdAt)}</span>
                          <button
                            type="button"
                            disabled={!document}
                            onClick={() => document && open(document, bookmark.location)}
                            className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-bold text-primary-foreground shadow-sm shadow-primary/15 transition hover:brightness-105 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-secondary disabled:text-muted-foreground disabled:shadow-none"
                          >
                            ادامهٔ مطالعه <ArrowUpLeft size={15} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="surface flex flex-col items-center px-5 py-12 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary text-muted-foreground"><Search size={25} /></div>
              <h3 className="font-bold">نشانکی پیدا نشد</h3>
              <p className="mt-1 max-w-sm text-sm leading-6 text-muted-foreground">عبارت جست‌وجو یا فیلتر انتخاب‌شده را تغییر دهید تا نشانک موردنظرتان را پیدا کنید.</p>
              <button type="button" onClick={() => { setQuery(''); setFilter('all'); }} className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl border px-4 text-sm font-semibold hover:bg-secondary"><X size={15} /> پاک کردن فیلترها</button>
            </div>
          )}
        </section>
      ) : (
        <section className="relative overflow-hidden rounded-[28px] border border-dashed border-primary/25 bg-gradient-to-b from-primary/[0.055] to-card px-6 py-12 text-center sm:px-10 sm:py-16">
          <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-primary/10 blur-3xl" />
          <div className="relative mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-[26px] border border-primary/15 bg-card text-primary shadow-lg shadow-primary/10">
            <Bookmark size={38} strokeWidth={1.6} />
            <span className="absolute -bottom-2 -left-2 flex h-8 w-8 items-center justify-center rounded-xl border-4 border-card bg-primary text-primary-foreground"><Sparkles size={13} /></span>
          </div>
          <h2 className="relative text-xl font-extrabold sm:text-2xl">هنوز نشانکی ذخیره نکرده‌اید</h2>
          <p className="relative mx-auto mt-3 max-w-md text-sm leading-7 text-muted-foreground">وقتی در حال مطالعهٔ یک سند هستید، نشانک را بزنید تا صفحه یا موقعیت فعلی‌تان اینجا ذخیره شود و بعداً با یک لمس به آن برگردید.</p>
          <Link to="/library" className="relative mt-6 inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-primary px-6 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/20 transition hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0">
            <LibraryBig size={18} /> رفتن به کتابخانه <ArrowUpLeft size={16} />
          </Link>
          <p className="relative mt-5 inline-flex items-center gap-1.5 text-xs text-muted-foreground"><Clock3 size={13} /> نشانک‌ها به‌صورت محلی روی دستگاه شما نگهداری می‌شوند.</p>
        </section>
      )}
    </div>
  );
}
