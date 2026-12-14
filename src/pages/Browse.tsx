import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  FileImage,
  FileSpreadsheet,
  FileText,
  Files,
  Film,
  FolderOpen,
  LockKeyhole,
  Presentation,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import PageHeader from '@/components/features/PageHeader';
import ImportActions from '@/components/features/ImportActions';
import DocumentCard from '@/components/features/DocumentCard';
import { FORMATS } from '@/services/fileDetection';
import { useLibrary } from '@/hooks/useLibrary';
import { isNative } from '@/services/storage';

const FORMAT_DETAILS: Record<string, { icon: typeof FileText; tone: string; hint: string }> = {
  pdf: { icon: FileText, tone: 'from-rose-500/15 to-orange-500/5 text-rose-500', hint: 'اسناد و فرم‌ها' },
  docx: { icon: FileText, tone: 'from-blue-500/15 to-sky-500/5 text-blue-500', hint: 'متن و گزارش' },
  spreadsheet: { icon: FileSpreadsheet, tone: 'from-emerald-500/15 to-teal-500/5 text-emerald-500', hint: 'داده و محاسبات' },
  pptx: { icon: Presentation, tone: 'from-amber-500/15 to-orange-500/5 text-amber-500', hint: 'ارائه و اسلاید' },
  epub: { icon: BookOpen, tone: 'from-violet-500/15 to-purple-500/5 text-violet-500', hint: 'کتاب‌های دیجیتال' },
  text: { icon: FileText, tone: 'from-slate-500/15 to-gray-500/5 text-slate-500', hint: 'یادداشت و متن ساده' },
  image: { icon: FileImage, tone: 'from-pink-500/15 to-fuchsia-500/5 text-pink-500', hint: 'عکس و تصویر' },
  media: { icon: Film, tone: 'from-cyan-500/15 to-blue-500/5 text-cyan-500', hint: 'صوت و ویدئو' },
};

export default function Browse() {
  const { documents, pick, settings } = useLibrary();
  const recentDocuments = documents
    .filter((document) => !document.removed)
    .sort((a, b) => b.addedAt - a.addedAt)
    .slice(0, 3);
  const savedCount = documents.filter((document) => !document.removed).length;

  return (
    <div className="page-shell relative isolate overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute -top-28 -end-24 -z-10 h-80 w-80 rounded-full bg-primary/10 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute top-[27rem] -start-40 -z-10 h-72 w-72 rounded-full bg-sky-500/[0.06] blur-3xl" />

      <PageHeader title="مرور فایل‌ها" subtitle="فایل دلخواهتان را باز کنید؛ همه‌چیز ساده، امن و در دسترس." />

      <section className="relative mb-10 overflow-hidden rounded-[2rem] border border-primary/15 bg-gradient-to-br from-primary/[0.12] via-card to-card p-5 shadow-[0_18px_55px_-35px_hsl(var(--primary)/.35)] sm:p-8 lg:p-10">
        <div aria-hidden="true" className="pointer-events-none absolute -end-10 -top-16 h-56 w-56 rounded-full border-[34px] border-primary/[0.045]" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 start-[38%] h-64 w-64 rounded-full bg-primary/[0.07] blur-3xl" />

        <div className="relative grid gap-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
          <div className="max-w-2xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-background/70 px-3 py-1.5 text-xs font-semibold text-primary shadow-sm backdrop-blur">
              <Sparkles size={14} /> فضای کار اسناد شما
            </div>
            <h2 className="text-2xl font-extrabold leading-[1.65] tracking-tight sm:text-3xl lg:text-[2.15rem]">
              هر فایلی، <span className="text-primary">آمادهٔ خواندن.</span>
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-7 text-muted-foreground sm:text-base">
              یک سند را از دستگاهتان انتخاب کنید و با تجربه‌ای یکپارچه بازش کنید. می‌توانید آن را به کتابخانه اضافه کنید یا فقط برای همین نوبت باز کنید.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5"><LockKeyhole size={14} className="text-primary" /> خصوصی و روی دستگاه شما</span>
              <span className="inline-flex items-center gap-1.5"><Zap size={14} className="text-primary" /> بدون نیاز به بارگذاری</span>
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 size={14} className="text-primary" /> انتخاب فایل با دسترسی محدود</span>
            </div>
          </div>

          <div className="relative w-full max-w-xl lg:w-[390px]">
            <div className="mb-3 flex items-center justify-between px-1">
              <span className="text-xs font-semibold text-muted-foreground">شروع کار</span>
              <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-bold text-primary">سریع و آسان</span>
            </div>
            <ImportActions hero />
          </div>
        </div>

        <div className="relative mt-8 grid grid-cols-3 gap-2 border-t border-border/70 pt-5 sm:gap-4">
          <div className="flex items-center gap-2.5 rounded-2xl bg-background/55 p-3 backdrop-blur-sm">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Files size={18} /></span>
            <span className="min-w-0"><strong className="block text-sm font-bold">۸ قالب</strong><span className="hidden text-[11px] text-muted-foreground sm:block">فایل‌های پشتیبانی‌شده</span></span>
          </div>
          <div className="flex items-center gap-2.5 rounded-2xl bg-background/55 p-3 backdrop-blur-sm">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600"><ShieldCheck size={18} /></span>
            <span className="min-w-0"><strong className="block text-sm font-bold">محلی و امن</strong><span className="hidden text-[11px] text-muted-foreground sm:block">بدون ارسال فایل</span></span>
          </div>
          <div className="flex items-center gap-2.5 rounded-2xl bg-background/55 p-3 backdrop-blur-sm">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600"><FolderOpen size={18} /></span>
            <span className="min-w-0"><strong className="block text-sm font-bold">{savedCount.toLocaleString('fa-IR')} فایل</strong><span className="hidden text-[11px] text-muted-foreground sm:block">در کتابخانهٔ شما</span></span>
          </div>
        </div>
      </section>

      <section aria-labelledby="browse-formats-heading" className="mb-10">
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <p className="mb-1 text-[11px] font-bold tracking-wider text-primary">انتخاب سریع</p>
            <h2 id="browse-formats-heading" className="text-lg font-bold sm:text-xl">بر اساس نوع فایل</h2>
            <p className="mt-1 text-xs text-muted-foreground sm:text-sm">برای انتخاب مستقیم یک قالب، روی کارت آن بزنید.</p>
          </div>
          <span className="hidden rounded-full border bg-card px-3 py-1.5 text-xs text-muted-foreground sm:inline-flex">۸ دستهٔ فایل</span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
          {FORMATS.map((format) => {
            const details = FORMAT_DETAILS[format.kind] ?? FORMAT_DETAILS.text;
            const FormatIcon = details.icon;
            return (
              <button
                key={format.kind}
                type="button"
                onClick={() => pick(settings.importBehavior === 'library', format.extensions.split(',').map((extension) => `.${extension}`).join(','))}
                className="group relative flex min-h-[148px] flex-col overflow-hidden rounded-2xl border border-border/80 bg-card p-4 text-start shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-primary/35 hover:shadow-lg hover:shadow-primary/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 sm:min-h-[164px] sm:p-5"
              >
                <span aria-hidden="true" className={`mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${details.tone} transition-transform duration-200 group-hover:scale-110`}>
                  <FormatIcon size={21} strokeWidth={1.8} />
                </span>
                <span className="block text-sm font-bold sm:text-base">{format.label}</span>
                <span className="mt-1 block text-[11px] text-muted-foreground sm:text-xs">{details.hint}</span>
                <span className="mt-auto flex items-center justify-between gap-2 pt-3">
                  <span className="truncate text-[10px] font-medium text-muted-foreground/80" dir="ltr">{format.extensions.toUpperCase().replaceAll(',', ' · ')}</span>
                  <ArrowLeft size={15} className="shrink-0 text-muted-foreground transition-transform duration-200 group-hover:-translate-x-1 group-hover:text-primary" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="browse-recent-heading" className="mb-4">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <p className="mb-1 text-[11px] font-bold tracking-wider text-primary">ادامهٔ مطالعه</p>
            <h2 id="browse-recent-heading" className="text-lg font-bold sm:text-xl">آخرین فایل‌های افزوده‌شده</h2>
          </div>
          {savedCount > 0 && <span className="rounded-full bg-secondary px-3 py-1.5 text-xs font-semibold text-muted-foreground">{savedCount.toLocaleString('fa-IR')} فایل</span>}
        </div>

        {recentDocuments.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {recentDocuments.map((document) => <DocumentCard key={document.id} document={document} compact />)}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-border bg-card/60 px-5 py-9 text-center sm:py-12">
            <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary"><FolderOpen size={26} strokeWidth={1.6} /></span>
            <h3 className="font-bold">کتابخانه هنوز خالی است</h3>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted-foreground">اولین فایل را اضافه کنید تا اسناد اخیرتان در این بخش نمایش داده شوند.</p>
          </div>
        )}
      </section>

      <div className="mt-8 flex items-start gap-3 rounded-2xl border border-emerald-500/15 bg-emerald-500/[0.045] p-4">
        <ShieldCheck size={19} className="mt-0.5 shrink-0 text-emerald-600" />
        <p className="text-xs leading-6 text-muted-foreground sm:text-sm">
          {isNative()
            ? 'در اندروید، انتخابگر سیستم فقط به فایل‌هایی که خودتان انتخاب می‌کنید دسترسی می‌دهد.'
            : 'انتخابگر فایل فقط فایل‌هایی را در اختیار برنامه می‌گذارد که خودتان انتخاب می‌کنید.'}
          {' '}فایل‌های اصلی شما تغییر نمی‌کنند و فایل‌ها برای باز شدن به سرور ارسال نمی‌شوند. حداکثر اندازهٔ هر فایل ۵۰ مگابایت است.
        </p>
      </div>
    </div>
  );
}
