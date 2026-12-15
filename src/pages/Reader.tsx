import {
  useEffect,
  useState,
  useRef,
  useCallback,
  useMemo,
} from 'react';
import {
  useParams,
  useLocation,
  useSearchParams,
  Link,
} from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { App } from '@capacitor/app';

import { useLibrary } from '@/hooks/useLibrary';
import { readFile, isNative } from '@/services/storage';
import ReaderToolbar from '@/components/features/ReaderToolbar';
import UniversalDocumentEditor from '@/components/features/UniversalDocumentEditor';
import ReaderErrorBoundary from '@/components/features/ReaderErrorBoundary';
import ReaderRouter from '@/readers/ReaderRouter';
import type { ReadingLocation } from '@/types/document';
import { useReaderInsets } from '@/hooks/useReaderInsets';

interface RouteState {
  location?: ReadingLocation;
}

interface PinchZoomEventDetail {
  phase: 'start' | 'move' | 'end';
  scale?: number;
}

const clampZoom = (value: number) =>
  Math.round(Math.min(4, Math.max(0.25, value)) * 100) / 100;

const getTouchDistance = (touches: TouchList) =>
  Math.hypot(
    touches[0].clientX - touches[1].clientX,
    touches[0].clientY - touches[1].clientY,
  );

export default function Reader() {
  useReaderInsets();

  const { id } = useParams();
  const route = useLocation();
  const [params] = useSearchParams();

  const {
    documents,
    temporary,
    loading,
    update,
    settings,
  } = useLibrary();

  const record =
    documents.find((document) => document.id === id) ||
    (temporary?.document.id === id
      ? temporary.document
      : undefined);

  const persistent = documents.some((document) => document.id === id);

  const [zoom, setZoom] = useState(
    record?.kind === 'pdf' ? settings.pdfZoom : 1,
  );

  const [query, setQuery] = useState(params.get('q') || '');
  const [error, setError] = useState('');

  const initial = useMemo(
    () =>
      (route.state as RouteState | null)?.location ||
      (settings.remember ? record?.location : {}) ||
      {},
    [id],
  );

  const [current, setCurrent] = useState<ReadingLocation>(initial);

  const latest = useRef<{
    location?: ReadingLocation;
    total?: number;
  }>({});

  const timer = useRef<ReturnType<typeof setTimeout>>();

  const updateRef = useRef(update);
  const rememberRef = useRef(settings.remember);

  updateRef.current = update;
  rememberRef.current = settings.remember;

  const readerContent = useRef<HTMLDivElement>(null);
  const zoomRef = useRef(zoom);
  const pinchStartZoom = useRef(zoom);
  const lastPinchZoom = useRef(zoom);

  zoomRef.current = zoom;

  const pinchEnabled =
    !!record &&
    !['image', 'media', 'unsupported'].includes(record.kind);

  const applyPinchScale = useCallback((scale: number) => {
    if (!Number.isFinite(scale) || scale <= 0) return;

    const nextZoom = clampZoom(pinchStartZoom.current * scale);

    if (Math.abs(nextZoom - lastPinchZoom.current) < 0.025) {
      return;
    }

    lastPinchZoom.current = nextZoom;
    setZoom(nextZoom);
  }, []);

  /*
   * Android WebView can be inconsistent with Touch Events when a reader
   * contains nested scroll containers. Use Pointer Events so each finger
   * is tracked independently. Keep a Touch Events fallback for older
   * WebViews that do not implement Pointer Events.
   */
  useEffect(() => {
    const element = readerContent.current;

    if (!element || !pinchEnabled) return;

    let startDistance = 0;

    const pointers = new Map<number, { x: number; y: number }>();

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

      pinchStartZoom.current = zoomRef.current;
      lastPinchZoom.current = zoomRef.current;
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

      applyPinchScale(currentDistance / startDistance);
    };

    const handlePointerEnd = (event: PointerEvent) => {
      pointers.delete(event.pointerId);

      if (pointers.size < 2) {
        startDistance = 0;
      } else {
        // Rebase if one finger leaves while two others remain.
        beginPointerPinch();
      }
    };

    const handleTouchStart = (event: TouchEvent) => {
      if (event.touches.length !== 2) {
        startDistance = 0;
        return;
      }

      startDistance = getTouchDistance(event.touches);
      pinchStartZoom.current = zoomRef.current;
      lastPinchZoom.current = zoomRef.current;
    };

    const handleTouchMove = (event: TouchEvent) => {
      if (event.touches.length !== 2 || startDistance <= 0) return;

      if (event.cancelable) event.preventDefault();

      applyPinchScale(
        getTouchDistance(event.touches) / startDistance,
      );
    };

    const handleTouchEnd = (event: TouchEvent) => {
      if (event.touches.length < 2) {
        startDistance = 0;
      }
    };

    const supportsPointerEvents = 'PointerEvent' in window;

    if (supportsPointerEvents) {
      element.addEventListener('pointerdown', handlePointerDown, true);
      element.addEventListener('pointermove', handlePointerMove, true);
      element.addEventListener('pointerup', handlePointerEnd, true);
      element.addEventListener('pointercancel', handlePointerEnd, true);
      element.addEventListener('lostpointercapture', handlePointerEnd, true);
    } else {
      element.addEventListener('touchstart', handleTouchStart, {
        passive: true,
      });
      element.addEventListener('touchmove', handleTouchMove, {
        passive: false,
      });
      element.addEventListener('touchend', handleTouchEnd, {
        passive: true,
      });
      element.addEventListener('touchcancel', handleTouchEnd, {
        passive: true,
      });
    }

    return () => {
      element.removeEventListener('pointerdown', handlePointerDown, true);
      element.removeEventListener('pointermove', handlePointerMove, true);
      element.removeEventListener('pointerup', handlePointerEnd, true);
      element.removeEventListener('pointercancel', handlePointerEnd, true);
      element.removeEventListener('lostpointercapture', handlePointerEnd, true);

      element.removeEventListener('touchstart', handleTouchStart);
      element.removeEventListener('touchmove', handleTouchMove);
      element.removeEventListener('touchend', handleTouchEnd);
      element.removeEventListener('touchcancel', handleTouchEnd);

      pointers.clear();
      startDistance = 0;
    };
  }, [pinchEnabled, applyPinchScale]);

  // EPUB content lives inside an iframe, so its gesture handler forwards
  // zoom changes to this reader through a custom event.
  useEffect(() => {
    const handleEmbeddedPinch = (event: Event) => {
      const detail = (
        event as CustomEvent<PinchZoomEventDetail>
      ).detail;

      if (!detail) return;

      if (detail.phase === 'start') {
        pinchStartZoom.current = zoomRef.current;
        lastPinchZoom.current = zoomRef.current;
      }

      if (detail.phase === 'move' && detail.scale !== undefined) {
        applyPinchScale(detail.scale);
      }
    };

    window.addEventListener('docura:pinch-zoom', handleEmbeddedPinch);

    return () => {
      window.removeEventListener('docura:pinch-zoom', handleEmbeddedPinch);
    };
  }, [applyPinchScale]);

  const {
    data: blob,
    error: storageError,
  } = useQuery({
    queryKey: ['file', id],
    enabled: !!record,
    queryFn: () =>
      temporary?.document.id === id
        ? Promise.resolve(temporary.blob)
        : readFile(record!),
    gcTime: 0,
    staleTime: Infinity,
    retry: false,
  });

  const save = useCallback(() => {
    if (
      id &&
      persistent &&
      latest.current.location &&
      rememberRef.current
    ) {
      void updateRef
        .current(id, {
          location: latest.current.location,
          total: latest.current.total,
        })
        .catch(() =>
          toast.error(
            'موقعیت مطالعه ذخیره نشد. فضای دستگاه را بررسی کنید.',
          ),
        );
    }
  }, [id, persistent]);

  const onLocation = useCallback(
    (location: ReadingLocation, total?: number) => {
      latest.current = { location, total };
      setCurrent(location);

      clearTimeout(timer.current);
      timer.current = setTimeout(save, 500);
    },
    [save],
  );

  const onText = useCallback(
    (text: string) => {
      if (id && persistent) {
        void updateRef.current(id, {
          text: text.slice(0, 500000),
          indexed: true,
        });
      }
    },
    [id, persistent],
  );

  const onError = useCallback((message: string) => {
    setError(message);
    console.error('[Docura]', message);
  }, []);

  useEffect(() => {
    if (id && persistent) {
      void updateRef.current(id, {
        lastOpened: Date.now(),
      });
    }

    const visibility = () => {
      if (document.visibilityState === 'hidden') {
        save();
      }
    };

    document.addEventListener('visibilitychange', visibility);

    const listener = isNative()
      ? App.addListener('appStateChange', ({ isActive }) => {
          if (!isActive) save();
        })
      : null;

    return () => {
      clearTimeout(timer.current);
      save();

      document.removeEventListener('visibilitychange', visibility);

      void listener?.then((handle) => handle.remove());
    };
  }, [id, persistent, save]);

  if (loading) {
    return (
      <p className="p-10 text-muted-foreground">
        در حال باز کردن کتابخانهٔ دستگاه…
      </p>
    );
  }

  if (!record) {
    return (
      <div className="page-shell">
        <h1 className="text-2xl font-semibold">
          این سند دیگر در دسترس نیست
        </h1>

        <p className="text-muted-foreground mt-4">
          فایل‌های موقت فقط تا پایان این نشست نگه داشته می‌شوند.
          برای مطالعه، فایل را دوباره انتخاب کنید.
        </p>

        <Link to="/browse" className="secondary-button mt-5">
          انتخاب فایل
        </Link>
      </div>
    );
  }

  return (
    <div data-reader-root className="min-h-screen min-w-0">
      <ReaderToolbar
        document={record}
        blob={blob}
        persistent={persistent}
        location={current}
        zoom={zoom}
        setZoom={setZoom}
        query={query}
        setQuery={setQuery}
      />

      {error || storageError ? (
        <div
          role="alert"
          className="surface p-8 m-5 max-w-2xl mx-auto"
        >
          <AlertCircle className="text-destructive mb-4" />

          <h2 className="text-xl font-semibold">
            باز کردن این سند ممکن نشد
          </h2>

          <p className="text-muted-foreground mt-3 break-words">
            {error || String(storageError)}
          </p>

          <p className="caption mt-4">
            فایل اصلی دستگاه تغییری نکرده است. یک نسخه را با
            برنامهٔ دیگری باز کنید یا فایل اصلی را دوباره اضافه
            کنید.
          </p>

          <Link className="secondary-button mt-5" to="/browse">
            انتخاب فایل دیگر
          </Link>
        </div>
      ) : blob ? (
        <ReaderErrorBoundary key={id}>
          <>
            <div
              ref={readerContent}
              data-reader-content
              style={
                pinchEnabled
                  ? { touchAction: 'pan-x pan-y' }
                  : undefined
              }
            >
              <ReaderRouter
                document={record}
                blob={blob}
                zoom={zoom}
                query={query}
                location={initial}
                onLocation={onLocation}
                onText={onText}
                onError={onError}
              />
            </div>

            <UniversalDocumentEditor
              document={record}
              blob={blob}
              persistent={persistent}
              location={current}
            />
          </>
        </ReaderErrorBoundary>
      ) : (
        <p
          className="p-8 text-muted-foreground"
          role="status"
        >
          در حال خواندن نسخهٔ ذخیره‌شده در برنامه…
        </p>
      )}
    </div>
  );
}
