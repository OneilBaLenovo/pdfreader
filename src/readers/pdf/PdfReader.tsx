import {
    useEffect,
    useState,
    useRef,
    useCallback,
    useMemo,
  } from 'react';
  
  import 'pdfjs-dist/web/pdf_viewer.css';
  
  import type {
    ReaderProps,
    PdfAnnotation,
    PdfAnnotationMode,
  } from '@/types/document';
  
  import { useLibrary } from '@/hooks/useLibrary';
  import { usePdfDocument } from '@/hooks/usePdfDocument';
  import { usePdfText } from '@/hooks/usePdfText';
  
  import {
    getPdfAnnotations,
    replacePdfAnnotations,
  } from '@/services/pdfAnnotations';
  
  import PdfPage from '@/readers/pdf/PdfPage';
  import PdfSidebar from '@/readers/pdf/PdfSidebar';
  import PdfControls from '@/readers/pdf/PdfControls';
  
  import PdfAnnotationToolbar from '@/components/features/PdfAnnotationToolbar';
  import PasswordPrompt from '@/readers/pdf/PasswordPrompt';
  
  import { toast } from 'sonner';
  
  type SaveState = 'loading' | 'saving' | 'saved' | 'error';
  
  export default function PdfReader({
    blob,
    document,
    zoom,
    query,
    location,
    onLocation,
    onText,
    onError,
  }: ReaderProps) {
    const { settings } = useLibrary();
  
    const {
      pdf,
      password,
      unlock,
      cancel,
    } = usePdfDocument(blob, onError);
  
    const {
      texts,
      indexing,
    } = usePdfText(pdf, onText);
  
    const [page, setPage] = useState(location.page || 1);
    const [mode, setMode] = useState(settings.pdfMode);
    const [rotation, setRotation] = useState(0);
    const [sidebar, setSidebar] = useState(false);
  
    const [fit, setFit] = useState<
      'width' | 'page' | 'custom'
    >('width');
  
    const [base, setBase] = useState(1);
    // PDF controls own an interactive zoom value; sync it with the reader-level zoom.
    const [pdfZoom, setPdfZoom] = useState(zoom);

    useEffect(() => {
      setPdfZoom(zoom);
    }, [zoom]);
  
    const scroll = useRef<HTMLDivElement>(null);
    const pageRef = useRef(page);
    const restored = useRef(false);
  
    const [tool, setTool] = useState<PdfAnnotationMode | null>(null);
    const [color, setColor] = useState('#e53935');
    const [width, setWidth] = useState(3);
    const [textValue, setTextValue] = useState('');
  
    const [annotations, setAnnotations] = useState<PdfAnnotation[]>([]);
    const [undoStack, setUndoStack] = useState<PdfAnnotation[][]>([]);
    const [redoStack, setRedoStack] = useState<PdfAnnotation[][]>([]);
  
    const [saveState, setSaveState] = useState<SaveState>('loading');
    const [annotationsReady, setAnnotationsReady] = useState(false);
  
    const annotationsRef = useRef(annotations);
    const readyRef = useRef(false);
  
    useEffect(() => {
      annotationsRef.current = annotations;
    }, [annotations]);

    useEffect(() => {
      window.dispatchEvent(new CustomEvent('omni:document-edits-changed', { detail: { documentId: document.id, source: 'pdf', hasEdits: annotations.length > 0 } }));
    }, [document.id, annotations.length]);
  
    // Load saved annotations.
    useEffect(() => {
      let active = true;
  
      setAnnotationsReady(false);
      readyRef.current = false;
      setSaveState('loading');
  
      void getPdfAnnotations(document.id)
        .then((items) => {
          if (!active) return;
  
          setAnnotations(items);
          setUndoStack([]);
          setRedoStack([]);
  
          setAnnotationsReady(true);
          readyRef.current = true;
          setSaveState('saved');
        })
        .catch((error) => {
          if (active) {
            setSaveState('error');
  
            toast.error(
              'حاشیه‌نویسی‌های قبلی بارگذاری نشدند؛ فضای ذخیره‌سازی دستگاه را بررسی کنید.',
            );
  
            console.error(
              '[Docura] Annotation load failed',
              error,
            );
          }
        });
  
      return () => {
        active = false;
      };
    }, [document.id]);
  
    // Automatically save annotations.
    useEffect(() => {
      if (!annotationsReady) return;
  
      setSaveState('saving');
  
      const timer = setTimeout(() => {
        void replacePdfAnnotations(document.id, annotations)
          .then(() => setSaveState('saved'))
          .catch((error) => {
            console.error(
              '[Docura] Annotation save failed',
              error,
            );
  
            setSaveState('error');
  
            toast.error(
              'ذخیرهٔ حاشیه‌نویسی‌ها انجام نشد. فضای ذخیره‌سازی دستگاه را بررسی کنید.',
            );
          });
      }, 350);
  
      return () => clearTimeout(timer);
    }, [document.id, annotations, annotationsReady]);
  
    // Final persistence when leaving the reader.
    useEffect(() => {
      return () => {
        if (readyRef.current) {
          void replacePdfAnnotations(
            document.id,
            annotationsRef.current,
          ).catch((error) =>
            console.error(
              '[Docura] Final annotation save failed',
              error,
            ),
          );
        }
      };
    }, [document.id]);
  
    const report = useCallback(
      (value: number) => {
        pageRef.current = value;
        setPage(value);
  
        onLocation(
          {
            page: value,
            scroll: scroll.current?.scrollTop || 0,
            label: `صفحهٔ ${value.toLocaleString('fa-IR')} از ${
              pdf?.numPages.toLocaleString('fa-IR') || '…'
            }`,
          },
          pdf?.numPages,
        );
      },
      [pdf, onLocation],
    );
  
    // Calculate the actual page scale.
    useEffect(() => {
      if (!pdf || !scroll.current) return;
  
      let active = true;
  
      const element = scroll.current;
  
      const resize = () => {
        void pdf.getPage(page).then((pdfPage) => {
          if (!active) return;
  
          const view = pdfPage.getViewport({
            scale: 1,
            rotation,
          });
  
          setBase(
            Math.max(
              0.1,
              fit === 'custom'
                ? 1
                : fit === 'page'
                  ? Math.min(
                      (element.clientWidth - 40) / view.width,
                      (element.clientHeight - 40) / view.height,
                    )
                  : (element.clientWidth - 40) / view.width,
            ),
          );
        });
      };
  
      resize();
  
      const observer = new ResizeObserver(resize);
      observer.observe(element);
  
      return () => {
        active = false;
        observer.disconnect();
      };
    }, [pdf, page, rotation, fit, sidebar]);
  
    // Restore previous reading position.
    useEffect(() => {
      if (!pdf || restored.current) return;
  
      restored.current = true;
  
      const current = Math.min(
        pdf.numPages,
        Math.max(1, location.page || 1),
      );
  
      setPage(current);
      pageRef.current = current;
  
      onLocation(
        {
          ...location,
          page: current,
          label: `صفحهٔ ${current.toLocaleString('fa-IR')} از ${pdf.numPages.toLocaleString('fa-IR')}`,
        },
        pdf.numPages,
      );
  
      const timer = setTimeout(() => {
        if (!scroll.current) return;
  
        if (mode === 'continuous') {
          scroll.current
            .querySelector(`[data-pdf-page="${current}"]`)
            ?.scrollIntoView({ block: 'start' });
        } else {
          scroll.current.scrollTop = location.scroll || 0;
        }
      }, 200);
  
      return () => clearTimeout(timer);
    }, [pdf, location, onLocation, mode]);
  
    const go = (value: number) => {
      if (!pdf) return;
  
      const next = Math.max(
        1,
        Math.min(pdf.numPages, value),
      );
  
      if (mode === 'continuous' && next > 2000) {
        setMode('single');
      }
  
      report(next);
  
      if (mode === 'continuous' && next <= 2000) {
        scroll.current
          ?.querySelector(`[data-pdf-page="${next}"]`)
          ?.scrollIntoView({ block: 'start' });
      } else if (scroll.current) {
        scroll.current.scrollTop = 0;
      }
    };
  
    const onScroll = () => {
      if (mode === 'single') {
        report(pageRef.current);
        return;
      }
  
      const element = scroll.current;
      if (!element) return;
  
      const top = element.getBoundingClientRect().top;
  
      const active = Array.from(
        element.querySelectorAll<HTMLElement>('[data-pdf-page]'),
      ).find(
        (item) => item.getBoundingClientRect().bottom > top + 40,
      );
  
      if (active) {
        report(Number(active.dataset.pdfPage));
      }
    };
  
    const matches = query
      ? texts
          .map((text, index) =>
            text.toLocaleLowerCase().includes(query.toLocaleLowerCase())
              ? index + 1
              : 0,
          )
          .filter(Boolean)
      : [];
  
    const byPage = useMemo(() => {
      const map = new Map<number, PdfAnnotation[]>();
  
      for (const annotation of annotations) {
        const list = map.get(annotation.page) || [];
  
        list.push(annotation);
        map.set(annotation.page, list);
      }
  
      return map;
    }, [annotations]);
  
    const changePageAnnotations = useCallback(
      (targetPage: number, nextPage: PdfAnnotation[]) => {
        const next = [
          ...annotations.filter(
            (item) => item.page !== targetPage,
          ),
          ...nextPage,
        ];
  
        setUndoStack((stack) =>
          [...stack, annotations].slice(-50),
        );
  
        setRedoStack([]);
        setAnnotations(next);
      },
      [annotations],
    );
  
    const undo = () => {
      if (!undoStack.length) return;
  
      const previous = undoStack[undoStack.length - 1];
  
      setRedoStack((stack) =>
        [...stack, annotations].slice(-50),
      );
  
      setUndoStack((stack) => stack.slice(0, -1));
      setAnnotations(previous);
    };
  
    const redo = () => {
      if (!redoStack.length) return;
  
      const next = redoStack[redoStack.length - 1];
  
      setUndoStack((stack) =>
        [...stack, annotations].slice(-50),
      );
  
      setRedoStack((stack) => stack.slice(0, -1));
      setAnnotations(next);
    };
  
    const clear = () => {
      if (!annotations.length) return;
  
      if (
        !window.confirm(
          'تمام حاشیه‌نویسی‌های این سند پاک شوند؟ این کار فایل اصلی PDF را تغییر نمی‌دهد.',
        )
      ) {
        return;
      }
  
      setUndoStack((stack) =>
        [...stack, annotations].slice(-50),
      );
  
      setRedoStack([]);
      setAnnotations([]);
    };
  
    const pageProps = (number: number) => ({
      pdf,
      documentId: document.id,
      page: number,
      scale: base * pdfZoom,
      rotation,
      query,
      onError,
      annotations: byPage.get(number) || [],
      tool,
      color,
      width,
      textValue,
      onAnnotationsChange: (next: PdfAnnotation[]) =>
        changePageAnnotations(number, next),
    });
  
    return (
      <div className="min-w-0">
        {password !== null && (
          <PasswordPrompt
            incorrect={password === 2}
            onPassword={unlock}
            onCancel={cancel}
          />
        )}
  
        <PdfControls
          total={pdf?.numPages || 0}
          page={page}
          go={go}
          mode={mode}
          setMode={setMode}
          fit={fit}
          setFit={setFit}
          onSidebar={() => setSidebar(!sidebar)}
          onRotate={() =>
            setRotation((rotation) => (rotation + 90) % 360)
          }
          query={query}
          matches={matches}
          canUndo={undoStack.length > 0}
          canRedo={redoStack.length > 0}
          onUndo={undo}
          onRedo={redo}
          annotationTools={
            <PdfAnnotationToolbar
              tool={tool}
              setTool={setTool}
              color={color}
              setColor={setColor}
              width={width}
              setWidth={setWidth}
              textValue={textValue}
              setTextValue={setTextValue}
              onClear={clear}
              saveState={saveState}
            />
          }
        />
  
        {indexing && (
          <p
            data-reader-chrome
            className="caption px-3 py-1 text-[11px]"
          >
            در حال نمایه‌سازی متن روی دستگاه… جست‌وجو حداکثر ۵۰۰ صفحه را پوشش می‌دهد.
          </p>
        )}
  
        {pdf && !indexing && !texts.some(Boolean) && (
          <p
            data-reader-chrome
            className="caption px-3 py-1 text-[11px]"
          >
            متن قابل انتخابی پیدا نشد. صفحه‌های اسکن‌شده نمایش داده می‌شوند؛ تشخیص متن تصویر در دسترس نیست.
          </p>
        )}
  
        <div className="flex min-w-0">
          {sidebar && pdf && (
            <PdfSidebar
              pdf={pdf}
              go={go}
              onError={onError}
            />
          )}
  
          <div
            ref={scroll}
            tabIndex={0}
            aria-label="صفحهٔ مطالعهٔ پی‌دی‌اف"
            dir="ltr"
            className="reader-scroll min-w-0 flex-1 p-2 sm:p-4"
            onScroll={onScroll}
          >
            {!pdf ? (
              <p
                className="p-8 text-muted-foreground"
                role="status"
              >
                در حال باز کردن پی‌دی‌اف روی دستگاه…
              </p>
            ) : mode === 'single' ? (
              <PdfPage {...pageProps(page)} />
            ) : (
              Array.from(
                { length: Math.min(pdf.numPages, 2000) },
                (_, index) => (
                  <PdfPage
                    key={index}
                    {...pageProps(index + 1)}
                  />
                ),
              )
            )}
          </div>
        </div>
  
        {pdf && mode === 'continuous' && pdf.numPages > 2000 && (
          <p className="caption p-3">
            حالت پیوسته حداکثر ۲٬۰۰۰ صفحه دارد. در حالت تک‌صفحه همهٔ صفحه‌ها قابل دسترسی‌اند.
          </p>
        )}
      </div>
    );
  }