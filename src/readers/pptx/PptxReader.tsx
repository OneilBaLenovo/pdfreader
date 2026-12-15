import { useRef, useEffect, useState } from 'react';
import { init } from 'pptx-preview';
import {
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  StickyNote,
} from 'lucide-react';

import type { ReaderProps } from '@/types/document';
import { safeOfficeBuffer } from '@/services/officeSafety';
import {
  slideMetadata,
  type SlideMetadata,
} from '@/services/slideMetadata';

export default function PptxReader({
  blob,
  zoom,
  location,
  onLocation,
  onText,
  onError,
}: ReaderProps) {
  const host = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const preview = useRef<ReturnType<typeof init> | null>(null);

  const [slides, setSlides] = useState<SlideMetadata[]>([]);
  const [page, setPage] = useState(location.page || 1);
  const [ready, setReady] = useState(false);
  const [grid, setGrid] = useState(false);
  const [notes, setNotes] = useState(false);
  const [width, setWidth] = useState(960);
  const [ratio, setRatio] = useState(9 / 16);

  const touch = useRef(0);

  useEffect(() => {
    let active = true;

    void safeOfficeBuffer(blob)
      .then(async ({ zip, buffer }) => {
        if (!active) return;

        const values = await slideMetadata(zip);

        if (values.length > 500) {
          throw new Error(
            'در این نسخه حداکثر ۵۰۰ اسلاید پشتیبانی می‌شود.',
          );
        }

        if (!values.length) {
          throw new Error('این ارائه هیچ اسلایدی ندارد.');
        }

        const instance = init(host.current!, {
          width: 960,
          height: 540,
          mode: 'slide',
        });

        preview.current = instance;

        await instance.preview(buffer);

        if (!active) return;

        setRatio(
          instance.pptx.height / instance.pptx.width || 9 / 16,
        );

        setSlides(values);

        onText(
          values
            .map((slide) => slide.text)
            .join('\n')
            .slice(0, 500000),
        );

        const current = Math.min(
          values.length,
          Math.max(1, location.page || 1),
        );

        instance.removeCurrentSlide();
        instance.currentIndex = current - 1;
        instance.renderSingleSlide(current - 1);

        setPage(current);

        onLocation(
          {
            page: current,
            label: `اسلاید ${current.toLocaleString('fa-IR')} از ${values.length.toLocaleString('fa-IR')}`,
          },
          values.length,
        );

        setReady(true);
      })
      .catch((error) =>
        onError(`نمایش اسلایدها ممکن نشد: ${String(error)}`),
      );

    const observer = new ResizeObserver((entries) => {
      setWidth(Math.min(entries[0].contentRect.width, 1200));
    });

    if (frame.current) {
      observer.observe(frame.current);
    }

    return () => {
      active = false;
      observer.disconnect();

      preview.current?.destroy();
      preview.current = null;
    };
  }, [blob, location.page, onText, onLocation, onError]);

  const go = (value: number) => {
    const next = Math.max(1, Math.min(slides.length, value));
    const instance = preview.current;

    if (!instance) return;

    instance.removeCurrentSlide();
    instance.currentIndex = next - 1;
    instance.renderSingleSlide(next - 1);

    setPage(next);

    onLocation(
      {
        page: next,
        label: `اسلاید ${next.toLocaleString('fa-IR')} از ${slides.length.toLocaleString('fa-IR')}`,
      },
      slides.length,
    );
  };

  return (
    <div className="min-w-0">
      <div
        data-reader-chrome
        className="bg-card border-b flex items-center gap-2 px-3 sm:px-4 py-3 flex-wrap"
      >
        <button
          className="icon-button"
          disabled={!ready || page <= 1}
          aria-label="اسلاید قبل"
          onClick={() => go(page - 1)}
        >
          <ChevronLeft size={20} className="direction-icon" />
        </button>

        <label className="sr-only" htmlFor="slide-number">
          شمارهٔ اسلاید
        </label>

        <input
          id="slide-number"
          className="field w-20 text-center"
          type="number"
          min={1}
          max={slides.length || 1}
          value={page}
          disabled={!ready}
          onChange={(event) =>
            go(Number(event.target.value) || 1)
          }
        />

        <span className="caption">
          / {slides.length
            ? slides.length.toLocaleString('fa-IR')
            : '…'}
        </span>

        <button
          className="icon-button"
          disabled={!ready || page >= slides.length}
          aria-label="اسلاید بعد"
          onClick={() => go(page + 1)}
        >
          <ChevronRight size={20} className="direction-icon" />
        </button>

        <button
          className="secondary-button text-sm"
          onClick={() => setGrid(!grid)}
        >
          <LayoutGrid size={17} />
          نمای کلی اسلایدها
        </button>

        <button
          className="secondary-button text-sm"
          disabled={!slides[page - 1]?.notes}
          onClick={() => setNotes(!notes)}
        >
          <StickyNote size={17} />
          یادداشت‌ها
        </button>

        <p className="caption ms-auto">
          اسلاید ثابت؛ انیمیشن و رسانه پخش نمی‌شوند.
        </p>
      </div>

      {grid && (
        <div
          data-reader-chrome
          className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 p-4 max-h-64 overflow-auto"
        >
          {slides.map((slide, index) => (
            <button
              className={`surface p-3 text-start ${
                index === page - 1 ? 'border-primary' : ''
              }`}
              key={index}
              onClick={() => {
                go(index + 1);
                setGrid(false);
              }}
            >
              <span className="text-primary text-xs font-semibold">
                اسلاید {(index + 1).toLocaleString('fa-IR')}
              </span>

              <span className="text-sm block mt-2 line-clamp-2">
                {slide.title}
              </span>
            </button>
          ))}
        </div>
      )}

      <div
        tabIndex={0}
        aria-label="صفحهٔ مطالعهٔ اسلاید"
        className="reader-scroll p-4 sm:p-8 overflow-auto"
      >
        <div
          ref={frame}
          className="max-w-[1200px] mx-auto"
          onTouchStart={(event) => {
            // Only track a single finger for slide navigation.
            touch.current =
              event.touches.length === 1
                ? event.touches[0].clientX
                : 0;
          }}
          onTouchEnd={(event) => {
            // A pinch gesture must never navigate to another slide.
            if (
              !touch.current ||
              event.changedTouches.length !== 1
            ) {
              touch.current = 0;
              return;
            }

            const delta =
              event.changedTouches[0].clientX - touch.current;

            touch.current = 0;

            if (Math.abs(delta) > 60) {
              go(delta > 0 ? page - 1 : page + 1);
            }
          }}
          onTouchCancel={() => {
            touch.current = 0;
          }}
        >
          {!ready && (
            <p
              className="p-8 text-muted-foreground"
              role="status"
            >
              در حال نمایش اسلایدهای دستگاه…
            </p>
          )}

          <div
            style={{
              height: width * ratio * zoom,
              width: width * zoom,
              position: 'relative',
            }}
          >
            <div
              ref={host}
              dir="ltr"
              className="pptx-host"
              style={{
                width: 960,
                height: 960 * ratio,
                transform: `scale(${(width / 960) * zoom})`,
                transformOrigin: 'top left',
              }}
            />
          </div>

          {notes && (
            <section className="surface p-5 mt-5">
              <h2 className="section-heading mb-3">
                یادداشت‌های ارائه
              </h2>

              <p className="whitespace-pre-wrap">
                {slides[page - 1]?.notes}
              </p>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}