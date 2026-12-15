import {
  useEffect,
  useState,
  useRef,
  useMemo,
} from 'react';

import vazirmatnCss from '@fontsource-variable/vazirmatn/index.css?inline';
import ePub, {
  type Rendition,
  type NavItem,
} from 'epubjs';

import { ChevronLeft, ChevronRight } from 'lucide-react';

import type { ReaderProps } from '@/types/document';
import { useLibrary } from '@/hooks/useLibrary';
import { prepareEpub } from '@/services/epubSafety';
import { highlightContent } from '@/services/highlight';

interface EpubContents {
  document: Document;
}

interface Relocation {
  start: {
    cfi: string;
    href: string;
    displayed?: {
      page: number;
      total: number;
    };
  };
}

interface SearchChapter {
  href: string;
  text: string;
}

export default function EpubReader({
  blob,
  zoom,
  query,
  location,
  onLocation,
  onText,
  onError,
}: ReaderProps) {
  const target = useRef<HTMLDivElement>(null);
  const rendition = useRef<Rendition | null>(null);

  const [toc, setToc] = useState<NavItem[]>([]);
  const [chapter, setChapter] = useState('');
  const [ready, setReady] = useState(false);
  const [chapters, setChapters] = useState<SearchChapter[]>([]);
  const [match, setMatch] = useState(0);

  const {
    settings,
    saveSettings,
  } = useLibrary();

  const touch = useRef(0);
  const queryRef = useRef(query);

  queryRef.current = query;

  useEffect(() => {
    let active = true;

    const book = ePub();

    void prepareEpub(blob)
      .then(async ({ buffer, text, chapters: source }) => {
        if (!active) return;

        onText(text);

        await book.open(buffer, 'binary');

        if (!active) return;

        const reader = book.renderTo(target.current!, {
          width: '100%',
          height: '100%',
          spread: 'none',
          flow: 'paginated',
          allowScriptedContent: false,
        });

        rendition.current = reader;

        reader.hooks.content.register(
          (contents: EpubContents) => {
            const style = contents.document.createElement('style');

            style.textContent = vazirmatnCss;
            contents.document.head.appendChild(style);

            highlightContent(
              contents.document.body,
              queryRef.current,
            );

            /*
             * EPUB is rendered in a separate iframe. The outer Reader
             * cannot receive pointer events from that document, so track
             * both touch pointers here and forward the scale to Reader.tsx.
             */
            const iframeDocument = contents.document;
            const iframeWindow = iframeDocument.defaultView;

            iframeDocument.documentElement.style.touchAction =
              'pan-x pan-y';

            if (iframeDocument.body) {
              iframeDocument.body.style.touchAction =
                'pan-x pan-y';
            }

            const pointers = new Map<
              number,
              { x: number; y: number }
            >();

            let startDistance = 0;

            const dispatchPinch = (
              phase: 'start' | 'move' | 'end',
              scale?: number,
            ) => {
              window.dispatchEvent(
                new CustomEvent('docura:pinch-zoom', {
                  detail: { phase, scale },
                }),
              );
            };

            const beginPointerPinch = () => {
              const points = Array.from(pointers.values());

              if (points.length < 2) {
                startDistance = 0;
                return;
              }

              const [first, second] = points;

              startDistance = Math.hypot(
                first.x - second.x,
                first.y - second.y,
              );

              dispatchPinch('start');
            };

            const handlePointerDown = (event: PointerEvent) => {
              if (event.pointerType !== 'touch') return;

              pointers.set(event.pointerId, {
                x: event.clientX,
                y: event.clientY,
              });

              if (pointers.size === 2) {
                beginPointerPinch();
              }
            };

            const handlePointerMove = (event: PointerEvent) => {
              if (!pointers.has(event.pointerId)) return;

              pointers.set(event.pointerId, {
                x: event.clientX,
                y: event.clientY,
              });

              if (pointers.size < 2 || startDistance <= 0) return;

              const points = Array.from(pointers.values());
              const [first, second] = points;

              const currentDistance = Math.hypot(
                first.x - second.x,
                first.y - second.y,
              );

              dispatchPinch(
                'move',
                currentDistance / startDistance,
              );
            };

            const handlePointerEnd = (event: PointerEvent) => {
              pointers.delete(event.pointerId);

              if (pointers.size < 2) {
                startDistance = 0;
                dispatchPinch('end');
              } else {
                beginPointerPinch();
              }
            };

            const getTouchDistance = (touches: TouchList) =>
              Math.hypot(
                touches[0].clientX - touches[1].clientX,
                touches[0].clientY - touches[1].clientY,
              );

            const handleTouchStart = (event: TouchEvent) => {
              if (event.touches.length !== 2) {
                startDistance = 0;
                return;
              }

              startDistance = getTouchDistance(event.touches);
              dispatchPinch('start');
            };

            const handleTouchMove = (event: TouchEvent) => {
              if (event.touches.length !== 2 || startDistance <= 0) {
                return;
              }

              if (event.cancelable) event.preventDefault();

              dispatchPinch(
                'move',
                getTouchDistance(event.touches) / startDistance,
              );
            };

            const handleTouchEnd = (event: TouchEvent) => {
              if (event.touches.length < 2) {
                startDistance = 0;
                dispatchPinch('end');
              }
            };

            if (
              iframeWindow &&
              'PointerEvent' in iframeWindow
            ) {
              iframeDocument.addEventListener(
                'pointerdown',
                handlePointerDown,
                true,
              );
              iframeDocument.addEventListener(
                'pointermove',
                handlePointerMove,
                true,
              );
              iframeDocument.addEventListener(
                'pointerup',
                handlePointerEnd,
                true,
              );
              iframeDocument.addEventListener(
                'pointercancel',
                handlePointerEnd,
                true,
              );
              iframeDocument.addEventListener(
                'lostpointercapture',
                handlePointerEnd,
                true,
              );
            } else {
              iframeDocument.addEventListener(
                'touchstart',
                handleTouchStart,
                { passive: true },
              );
              iframeDocument.addEventListener(
                'touchmove',
                handleTouchMove,
                { passive: false },
              );
              iframeDocument.addEventListener(
                'touchend',
                handleTouchEnd,
                { passive: true },
              );
              iframeDocument.addEventListener(
                'touchcancel',
                handleTouchEnd,
                { passive: true },
              );
            }
          },
        );

        reader.on('relocated', (value: Relocation) => {
          setChapter(value.start.href);

          const displayed = value.start.displayed;

          onLocation({
            cfi: value.start.cfi,
            label: displayed?.total
              ? `صفحهٔ ${displayed.page.toLocaleString('fa-IR')} از ${displayed.total.toLocaleString('fa-IR')} در فصل`
              : `فصل: ${value.start.href}`,
          });
        });

        const navigation = await book.loaded.navigation;

        if (active) {
          setToc(navigation.toc);
        }

        const indexed: SearchChapter[] = [];

        book.spine.each((section) => {
          const content = source.find((item) =>
            item.path.endsWith(
              section.href.split('#')[0],
            ),
          );

          if (content) {
            indexed.push({
              href: section.href,
              text: content.text,
            });
          }
        });

        if (active) {
          setChapters(indexed);
        }

        await reader.display(location.cfi || undefined);

        if (active) {
          setReady(true);
        }
      })
      .catch((error) =>
        onError(`باز کردن کتاب ممکن نشد: ${String(error)}`),
      );

    return () => {
      active = false;

      rendition.current?.destroy();
      rendition.current = null;

      book.destroy();
    };
  }, [blob, location.cfi, onLocation, onText, onError]);

  useEffect(() => {
    const reader = rendition.current;

    if (!reader || !ready) return;

    const dark = settings.epubTheme === 'dark';
    const sepia = settings.epubTheme === 'sepia';

    reader.themes.default({
      body: {
        'font-family':
          '"Vazirmatn Variable", Tahoma, sans-serif',

        'font-size':
          `${settings.epubFont * zoom}px`,

        'line-height':
          `${settings.epubLine}`,

        padding:
          `0 ${settings.epubMargin}px`,

        color: dark
          ? 'hsl(220 20% 94%)'
          : 'hsl(228 15% 21%)',

        background: dark
          ? 'hsl(225 18% 10%)'
          : sepia
            ? 'hsl(38 40% 91%)'
            : 'hsl(0 0% 100%)',
      },
    });

    reader.themes.fontSize(
      `${settings.epubFont * zoom}px`,
    );
  }, [
    ready,
    settings.epubFont,
    settings.epubTheme,
    settings.epubLine,
    settings.epubMargin,
    zoom,
  ]);

  const found = useMemo(
    () =>
      query
        ? chapters.filter((item) =>
            item.text
              .toLocaleLowerCase()
              .includes(query.toLocaleLowerCase()),
          )
        : [],
    [query, chapters],
  );

  useEffect(() => {
    if (!ready) return;

    setMatch(0);

    const contents = rendition.current?.getContents() as
      | EpubContents[]
      | undefined;

    contents?.forEach((content) =>
      highlightContent(content.document.body, query),
    );

    if (found[0]) {
      void rendition.current
        ?.display(found[0].href)
        .catch((error) => onError(String(error)));
    }
  }, [query, ready, found, onError]);

  const flatten = (items: NavItem[]): NavItem[] =>
    items.flatMap((item) => [
      item,
      ...flatten(item.subitems || []),
    ]);

  return (
    <div className="min-w-0">
      <div
        data-reader-chrome
        className="bg-card border-b px-3 sm:px-4 py-3 flex items-center gap-2 flex-wrap"
      >
        <button
          className="icon-button"
          disabled={!ready}
          aria-label="صفحهٔ قبل کتاب"
          onClick={() => void rendition.current?.prev()}
        >
          <ChevronLeft size={20} className="direction-icon" />
        </button>

        <label className="sr-only" htmlFor="epub-chapter">
          فصل
        </label>

        <select
          id="epub-chapter"
          className="field w-auto max-w-[55%] text-sm"
          value={chapter}
          onChange={(event) =>
            void rendition.current?.display(event.target.value)
          }
        >
          <option value={chapter}>فصل فعلی</option>

          {flatten(toc).map((item, index) => (
            <option key={index} value={item.href}>
              {item.label.trim()}
            </option>
          ))}
        </select>

        <button
          className="icon-button"
          disabled={!ready}
          aria-label="صفحهٔ بعد کتاب"
          onClick={() => void rendition.current?.next()}
        >
          <ChevronRight size={20} className="direction-icon" />
        </button>

        <label className="sr-only" htmlFor="epub-font">
          اندازهٔ متن کتاب
        </label>

        <select
          id="epub-font"
          className="field w-auto text-sm"
          value={settings.epubFont}
          onChange={(event) =>
            void saveSettings({
              epubFont: Number(event.target.value),
            })
          }
        >
          {[16, 18, 20, 24, 28, 32].map((value) => (
            <option value={value} key={value}>
              {value.toLocaleString('fa-IR')} پیکسل
            </option>
          ))}
        </select>

        <label className="sr-only" htmlFor="epub-theme">
          رنگ صفحهٔ کتاب
        </label>

        <select
          id="epub-theme"
          className="field w-auto text-sm"
          value={settings.epubTheme}
          onChange={(event) =>
            void saveSettings({
              epubTheme: event.target.value as
                | 'light'
                | 'dark'
                | 'sepia',
            })
          }
        >
          <option value="light">روشن</option>
          <option value="dark">تیره</option>
          <option value="sepia">کاغذی</option>
        </select>

        {query && (
          <button
            className="secondary-button text-sm"
            disabled={!found.length}
            onClick={() => {
              const next = (match + 1) % found.length;

              setMatch(next);

              void rendition.current?.display(
                found[next].href,
              );
            }}
          >
            {found.length.toLocaleString('fa-IR')} فصل مرتبط · بعدی
          </button>
        )}
      </div>

      <div
        className="epub-surface reader-scroll"
        style={{ overflow: 'hidden' }}
        onTouchStart={(event) => {
          touch.current =
            event.touches.length === 1
              ? event.touches[0].clientX
              : 0;
        }}
        onTouchEnd={(event) => {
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
            void (
              delta > 0
                ? rendition.current?.prev()
                : rendition.current?.next()
            );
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
            در حال باز کردن فصل‌های کتاب روی دستگاه…
          </p>
        )}

        <div ref={target} className="h-full w-full" />
      </div>

      <p className="caption px-5 py-2">
        جست‌وجوی فصل در متن نمایه‌شدهٔ دستگاه انجام می‌شود
        (تا ۵۰۰٬۰۰۰ نویسه). درصد پیشرفت کل کتاب تخمین زده نمی‌شود.
      </p>
    </div>
  );
}
