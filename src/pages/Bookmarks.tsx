import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpLeft,
  Bookmark,
  BookOpen,
  CalendarDays,
  Check,
  ChevronDown,
  Clock3,
  FileQuestion,
  LibraryBig,
  ListFilter,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useLibrary } from '@/hooks/useLibrary';
import FileIcon from '@/components/features/FileIcon';
import { formatDate } from '@/lib/utils';
import { locationLabel, persianNumber } from '@/lib/persian';
import type { BookmarkRecord } from '@/types/document';

type FilterMode = 'all' | 'available' | 'missing';
type SortMode = 'newest' | 'oldest' | 'document';

const FILTERS: { id: FilterMode; label: string }[] = [
  { id: 'all', label: 'همهٔ نشانک‌ها' },
  { id: 'available', label: 'در دسترس' },
  { id: 'missing', label: 'سندهای ناموجود' },
];

function getPosition(bookmark: BookmarkRecord) {
  return locationLabel(bookmark.title) || 'موقعیت ذخیره‌شده';
}

export default function Bookmarks() {
  const { bookmarks, documents, open, removeBookmark } = useLibrary();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterMode>('all');
  const [sort, setSort] = useState<SortMode>('newest');
  const [removingId, setRemovingId] = useState<string | null>(null);

  const documentById = useMemo(
    () => new Map(documents.map((document) => [document.id, document])),
    [documents],
  );

  const counts = useMemo(() => {
    const available = bookmarks.filter((bookmark) => documentById.has(bookmark.documentId)).length;
    return { all: bookmarks.length, available, missing: bookmarks.length - available };
  }, [bookmarks, documentById]);

  const visibleBookmarks = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return bookmarks
      .filter((bookmark) => {
        const document = documentById.get(bookmark.documentId);
        if (filter === 'available' && !document) return false;
        if (filter === 'missing' && document) return false;
        if (!normalizedQuery) return true;
        return [
          document?.name,
          bookmark.title,
          getPosition(bookmark),
          document?.extension,
          document?.kind,
        ].some((value) => value?.toLocaleLowerCase().includes(normalizedQuery));
      })
      .sort((a, b) => {
        if (sort === 'oldest') return a.createdAt - b.createdAt;
        if (sort === 'document') {
          const nameA = documentById.get(a.documentId)?.name || '';
          const nameB = documentById.get(b.documentId)?.name || '';
          return nameA.localeCompare(nameB, 'fa');
        }
        return b.createdAt - a.createdAt;
      });
  }, [bookmarks, documentById, filter, query, sort]);

  const featured = visibleBookmarks[0];
  const remaining = visibleBookmarks.slice(1);

  const handleRemove = async (bookmark: BookmarkRecord) => {
    if (removingId) return;
    setRemovingId(bookmark.id);
    try {
      await removeBookmark(bookmark.id);
      toast.success('نشانک حذف شد');
    } catch {
      toast.error('حذف نشانک انجام نشد');
    } finally {
      setRemovingId(null);
    }
  };

  const clearControls = () => {
    setQuery('');
    setFilter('all');
    setSort('newest');
  };

  return (
    <div className="page-shell space-y-6 pb-8 sm:space-y-8">
      {/* A new editorial masthead instead of the previous promotional hero. */}
      <header className="relative overflow-hidden rounded-[28px] bg-[#171B2A] px-5 py-6 text-white shadow-[0_22px_60px_-28px_rgba(15,23,42,.65)] sm:rounded-[34px] sm:px-9 sm:py-9">
        <div className="pointer-events-none absolute -left-20 -top-24 h-72 w-72 rounded-full bg-[#B7A0FF]/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 right-1/4 h-64 w-64 rounded-full bg-[#E5B86B]/10 blur-3xl" />
        <div className="relative flex flex-col gap-8">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-[11px] font-bold tracking-[.2em] text-white/55">
              <span className="h-1.5 w-1.5 rounded-full bg-[#D8C6FF]" />
              DOCURA / READING ARCHIVE
            </div>
            <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[.06] px-3 py-1.5 text-[11px] font-semibold text-white/75">
              <Bookmark size={13} />
              آرشیو شخصی
            </div>
          </div>

          <div className="grid gap-7 md:grid-cols-[1fr_auto] md:items-end">
            <div className="max-w-2xl">
              <p className="mb-3 text-xs font-semibold text-[#D8C6FF]">کتابخانهٔ لحظه‌های مهم</p>
              <h1 className="text-[34px] font-black leading-[1.2] tracking-tight sm:text-[48px]">
                نشانک‌ها<span className="text-[#D8C6FF]">.</span>
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-7 text-white/60 sm:text-[15px]">
                هر نقطه‌ای که ارزش برگشتن دارد، اینجا منتظر شماست. بدون گم‌کردن صفحه، بدون جست‌وجوی دوباره.
              </p>
            </div>

            <div className="flex items-end gap-3 md:pb-1">
              <div className="min-w-[118px] border-r border-white/15 pr-4">
                <p className="text-[11px] font-medium text-white/45">نشانک‌های ذخیره‌شده</p>
                <p className="mt-1 text-4xl font-black tabular-nums tracking-tight">{persianNumber(bookmarks.length)}</p>
              </div>
              <div className="mb-1 flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[.07] text-[#D8C6FF]">
                <Bookmark size={21} strokeWidth={1.7} />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/10 pt-4 text-[11px] text-white/45">
            <span className="inline-flex items-center gap-2"><Check size={13} className="text-emerald-300" /> ذخیره‌شده روی همین دستگاه</span>
            <span className="inline-flex items-center gap-2"><BookOpen size={13} /> بازگشت مستقیم به محل مطالعه</span>
          </div>
        </div>
      </header>

      {bookmarks.length === 0 ? (
        <section className="relative flex min-h-[360px] flex-col items-center justify-center overflow-hidden rounded-[30px] border border-dashed border-border bg-card px-6 py-14 text-center">
          <div className="absolute left-1/2 top-10 h-48 w-48 -translate-x-1/2 rounded-full bg-primary/[.06] blur-3xl" />
          <div className="relative mb-6 flex h-20 w-20 items-center justify-center rounded-[26px] bg-secondary text-primary">
            <Bookmark size={34} strokeWidth={1.5} />
            <span className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-xl border-4 border-card bg-primary text-primary-foreground"><Sparkles size={12} /></span>
          </div>
          <p className="text-[11px] font-bold tracking-[.18em] text-primary">YOUR READING ARCHIVE</p>
          <h2 className="mt-3 text-xl font-extrabold">هنوز چیزی برای برگشتن ندارید</h2>
          <p className="mt-2 max-w-sm text-sm leading-7 text-muted-foreground">
            هنگام مطالعه، نشانک یک سند را ذخیره کنید تا اینجا به فهرست شخصی شما اضافه شود.
          </p>
          <Link to="/library" className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-2xl bg-primary px-5 text-sm font-bold text-primary-foreground transition hover:brightness-105 active:scale-[.98]">
            <LibraryBig size={17} /> رفتن به کتابخانه <ArrowUpLeft size={16} />
          </Link>
        </section>
      ) : (
        <>
          {/* Compact control desk: search, sort and status filters. */}
          <section className="rounded-[24px] border border-border bg-card p-3 shadow-sm sm:rounded-[28px] sm:p-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <div className="relative min-w-0 flex-1">
                <Search size={18} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="در آرشیو نشانک‌ها جست‌وجو کنید..."
                  aria-label="جست‌وجو در نشانک‌ها"
                  className="h-12 w-full rounded-[17px] border border-transparent bg-secondary/70 pr-11 pl-11 text-sm outline-none transition placeholder:text-muted-foreground/75 focus:border-primary/35 focus:bg-background focus:ring-4 focus:ring-primary/10"
                />
                {query && (
                  <button type="button" onClick={() => setQuery('')} aria-label="پاک کردن جست‌وجو" className="absolute left-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-xl text-muted-foreground hover:bg-background">
                    <X size={15} />
                  </button>
                )}
              </div>
              <label className="flex h-12 shrink-0 items-center gap-2 rounded-[17px] border border-border px-3 text-xs font-semibold text-muted-foreground focus-within:border-primary/40">
                <SlidersHorizontal size={15} />
                <span>مرتب‌سازی</span>
                <select value={sort} onChange={(event) => setSort(event.target.value as SortMode)} className="max-w-[116px] bg-transparent text-foreground outline-none">
                  <option value="newest">جدیدترین</option>
                  <option value="oldest">قدیمی‌ترین</option>
                  <option value="document">نام سند</option>
                </select>
                <ChevronDown size={13} className="pointer-events-none -mr-1 text-muted-foreground" />
              </label>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3">
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="فیلتر وضعیت نشانک‌ها">
                {FILTERS.map((item) => {
                  const active = filter === item.id;
                  const count = counts[item.id];
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setFilter(item.id)}
                      aria-pressed={active}
                      className={`inline-flex min-h-9 items-center gap-2 rounded-xl px-3 text-xs font-bold transition ${active ? 'bg-[#272B3D] text-white shadow-sm dark:bg-primary' : 'text-muted-foreground hover:bg-secondary hover:text-foreground'}`}
                    >
                      {item.label}
                      <span className={`rounded-md px-1.5 py-0.5 text-[10px] tabular-nums ${active ? 'bg-white/15 text-white' : 'bg-secondary text-muted-foreground'}`}>{persianNumber(count)}</span>
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                <ListFilter size={14} />
                <span>{persianNumber(visibleBookmarks.length)} نتیجه</span>
                {(query || filter !== 'all' || sort !== 'newest') && (
                  <button type="button" onClick={clearControls} className="mr-1 font-bold text-primary hover:underline">پاک‌کردن</button>
                )}
              </div>
            </div>
          </section>

          {visibleBookmarks.length === 0 ? (
            <section className="flex min-h-[260px] flex-col items-center justify-center rounded-[28px] border border-border bg-card px-6 py-12 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary text-muted-foreground"><Search size={24} /></div>
              <h2 className="font-bold">نتیجه‌ای در این بخش پیدا نشد</h2>
              <p className="mt-2 text-sm text-muted-foreground">عبارت جست‌وجو یا فیلترها را تغییر دهید.</p>
              <button type="button" onClick={clearControls} className="mt-4 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground">نمایش همهٔ نشانک‌ها</button>
            </section>
          ) : (
            <section className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
              {/* Main reading rail */}
              <div className="min-w-0 space-y-3">
                <div className="flex items-center justify-between px-1">
                  <div>
                    <p className="text-[11px] font-bold tracking-[.16em] text-primary">READING TRAIL</p>
                    <h2 className="mt-1 text-lg font-extrabold">مسیر مطالعهٔ شما</h2>
                  </div>
                  <span className="text-[11px] text-muted-foreground">مرتب‌شده بر اساس {sort === 'oldest' ? 'قدمت' : sort === 'document' ? 'نام سند' : 'تازگی'}</span>
                </div>

                {featured && (() => {
                  const document = documentById.get(featured.documentId);
                  const position = getPosition(featured);
                  return (
                    <article className="relative overflow-hidden rounded-[28px] border border-[#D8C6FF]/30 bg-[#F3EFFD] p-5 text-[#27243A] shadow-[0_16px_45px_-30px_rgba(76,55,130,.45)] dark:border-[#8B78C7]/25 dark:bg-[#242136] dark:text-white sm:p-6">
                      <div className="pointer-events-none absolute -left-12 -top-16 h-48 w-48 rounded-full bg-[#B7A0FF]/25 blur-3xl dark:bg-[#9A83E8]/10" />
                      <div className="relative flex flex-wrap items-center justify-between gap-3">
                        <span className="inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1.5 text-[10px] font-extrabold text-[#68559C] dark:bg-white/[.08] dark:text-[#D8C6FF]">
                          <Sparkles size={12} /> آخرین نشانک
                        </span>
                        <span className="text-[10px] font-semibold text-[#756F86] dark:text-white/45">{formatDate(featured.createdAt)}</span>
                      </div>
                      <div className="relative mt-5 flex items-start gap-4">
                        <div className="shrink-0">
                          {document ? <FileIcon kind={document.kind} extension={document.extension} /> : <div className="flex h-16 w-[52px] items-center justify-center rounded-xl bg-amber-500/10 text-amber-600"><FileQuestion size={25} /></div>}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[10px] font-bold tracking-[.13em] text-[#887BA8] dark:text-[#B9ACDF]">DOCUMENT / {document?.extension?.toUpperCase() || 'MISSING'}</p>
                          <h3 className="mt-1 break-words text-lg font-black leading-7 sm:text-xl">{document?.name || 'سند در دسترس نیست'}</h3>
                          <div className="mt-4 flex items-center gap-2 border-t border-[#75649A]/15 pt-3 text-sm font-bold text-[#5D4C8A] dark:border-white/10 dark:text-[#D8C6FF]">
                            <Bookmark size={15} />
                            <span>{position}</span>
                          </div>
                        </div>
                      </div>
                      <div className="relative mt-5 flex flex-wrap items-center justify-between gap-3">
                        <span className="inline-flex items-center gap-1.5 text-[11px] text-[#817991] dark:text-white/45"><Clock3 size={13} /> نقطهٔ ذخیره‌شده در آرشیو</span>
                        <button
                          type="button"
                          disabled={!document}
                          onClick={() => document && open(document, featured.location)}
                          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#29243B] px-4 text-xs font-extrabold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-[#3B3155] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-[#D8C6FF] dark:text-[#241F35] dark:hover:bg-white"
                        >
                          بازگشت به مطالعه <ArrowUpLeft size={15} />
                        </button>
                      </div>
                    </article>
                  );
                })()}

                {remaining.length > 0 && (
                  <div className="overflow-hidden rounded-[26px] border border-border bg-card">
                    <div className="flex items-center justify-between border-b border-border px-4 py-3.5 sm:px-5">
                      <h3 className="text-sm font-extrabold">نشانک‌های قبلی</h3>
                      <span className="text-[11px] text-muted-foreground">{persianNumber(remaining.length)} مورد</span>
                    </div>
                    <div className="divide-y divide-border/80">
                      {remaining.map((bookmark, index) => {
                        const document = documentById.get(bookmark.documentId);
                        const isRemoving = removingId === bookmark.id;
                        return (
                          <article key={bookmark.id} className="group flex min-w-0 items-center gap-3 px-4 py-4 transition hover:bg-secondary/45 sm:gap-4 sm:px-5">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-secondary text-[11px] font-black tabular-nums text-muted-foreground">
                              {persianNumber(index + 2).padStart(2, '۰')}
                            </div>
                            <div className="shrink-0">
                              {document ? <FileIcon kind={document.kind} extension={document.extension} /> : <div className="flex h-12 w-10 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600"><FileQuestion size={20} /></div>}
                            </div>
                            <div className="min-w-0 flex-1">
                              <h4 className="truncate text-sm font-bold">{document?.name || 'سند در دسترس نیست'}</h4>
                              <p className="mt-1 truncate text-xs text-muted-foreground">{getPosition(bookmark)}</p>
                              <p className="mt-1 text-[10px] text-muted-foreground/75">{formatDate(bookmark.createdAt)}</p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                disabled={!document}
                                onClick={() => document && open(document, bookmark.location)}
                                aria-label="باز کردن نشانک"
                                title="ادامهٔ مطالعه"
                                className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary transition hover:bg-primary hover:text-primary-foreground disabled:cursor-not-allowed disabled:opacity-30"
                              >
                                <ArrowUpLeft size={16} />
                              </button>
                              <button
                                type="button"
                                disabled={isRemoving || Boolean(removingId)}
                                onClick={() => void handleRemove(bookmark)}
                                aria-label="حذف نشانک"
                                title="حذف نشانک"
                                className="flex h-9 w-9 items-center justify-center rounded-xl text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive disabled:opacity-35"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Archive index / contextual sidebar */}
              <aside className="space-y-4">
                <section className="rounded-[26px] border border-border bg-card p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-bold tracking-[.16em] text-primary">ARCHIVE INDEX</p>
                    <CalendarDays size={16} className="text-muted-foreground" />
                  </div>
                  <h3 className="mt-2 text-base font-extrabold">وضعیت آرشیو</h3>
                  <div className="mt-5 space-y-4">
                    <div>
                      <div className="mb-2 flex items-center justify-between text-xs">
                        <span className="font-semibold text-muted-foreground">سندهای در دسترس</span>
                        <span className="font-black tabular-nums">{persianNumber(counts.available)}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-secondary">
                        <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${counts.all ? (counts.available / counts.all) * 100 : 0}%` }} />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="rounded-2xl bg-secondary/70 p-3">
                        <p className="text-[10px] text-muted-foreground">قابل بازگشت</p>
                        <p className="mt-1 text-2xl font-black tabular-nums">{persianNumber(counts.available)}</p>
                      </div>
                      <div className="rounded-2xl bg-secondary/70 p-3">
                        <p className="text-[10px] text-muted-foreground">ناموجود</p>
                        <p className="mt-1 text-2xl font-black tabular-nums">{persianNumber(counts.missing)}</p>
                      </div>
                    </div>
                  </div>
                </section>

                <section className="rounded-[26px] border border-border bg-card p-5">
                  <div className="flex items-center gap-2 text-primary"><BookOpen size={17} /><h3 className="text-sm font-extrabold text-foreground">چطور کار می‌کند؟</h3></div>
                  <p className="mt-3 text-xs leading-7 text-muted-foreground">
                    نشانک‌ها محل دقیق مطالعه را در سند نگه می‌دارند. با انتخاب دکمهٔ بازگشت، همان سند در همان موقعیت باز می‌شود.
                  </p>
                  <div className="mt-4 flex items-start gap-2 rounded-xl bg-secondary/70 p-3 text-[11px] leading-6 text-muted-foreground">
                    <Check size={14} className="mt-1 shrink-0 text-emerald-500" />
                    اطلاعات نشانک‌ها به‌صورت محلی روی دستگاه نگهداری می‌شوند.
                  </div>
                </section>

                <Link to="/library" className="flex min-h-[76px] items-center justify-between gap-3 rounded-[22px] border border-primary/20 bg-primary/[.06] px-4 py-4 transition hover:bg-primary/10">
                  <span className="min-w-0">
                    <span className="block text-xs font-extrabold">رفتن به کتابخانه</span>
                    <span className="mt-1 block text-[10px] text-muted-foreground">انتخاب یک سند برای مطالعه</span>
                  </span>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground"><LibraryBig size={18} /></span>
                </Link>
              </aside>
            </section>
          )}
        </>
      )}
    </div>
  );
}
