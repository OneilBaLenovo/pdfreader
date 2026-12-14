import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { Routes, useLocation, type Location } from 'react-router-dom';
import ScrollReset from '@/components/layout/ScrollReset';
import { PAGE_LOADERS } from '@/constants/appModules';

/*
 * Page transitions
 * ----------------
 * Moving between the five main tabs uses a "shared axis" slide: the old page
 * fades and drifts away while the new page slides in from the side the tab
 * lives on (direction-aware, RTL and LTR). Any other navigation (opening a
 * document, 404) uses a clean fade-through.
 *
 * How it works: just before the route changes, the visible page is cloned into
 * an inert "ghost" layer that is pinned to the screen. The real page then swaps
 * to the new route in the same frame (no blank flash, no waiting), and the two
 * layers animate at the same time with the Web Animations API (compositor only:
 * opacity + transform). The page never blocks taps, tab switches can interrupt
 * each other smoothly, and reduced-motion users get an instant switch.
 */

const TABS = ['/', '/library', '/browse', '/bookmarks', '/settings'];

const SLIDE_OUT_MS = 110;
const SLIDE_IN_MS = 250;
const SLIDE_IN_DELAY_MS = 70;
const SLIDE_OUT_SHIFT = 18;
const SLIDE_IN_SHIFT = 30;

const FADE_OUT_MS = 100;
const FADE_IN_MS = 220;
const FADE_IN_DELAY_MS = 60;

const EASE_ACCELERATE = 'cubic-bezier(.4,0,1,1)';
const EASE_DECELERATE = 'cubic-bezier(.05,.7,.1,1)';

const WARM_TIMEOUT_MS = 1500;
const GHOST_MAX_NODES = 2500;

type Kind = 'slide' | 'fade';

interface Ghost {
  root: HTMLDivElement;
  startOpacity: number;
  startX: number;
}

interface Job {
  kind: Kind;
  shift: number;
  ghost: Ghost | null;
}

const KEY_BY_PATH: Record<string, keyof typeof PAGE_LOADERS> = {
  '/': 'home',
  '/library': 'library',
  '/browse': 'browse',
  '/bookmarks': 'bookmarks',
  '/settings': 'settings',
};

const warmed = new Set<string>();

const isReader = (pathname: string) => pathname.startsWith('/reader/');

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const isRtl = () => getComputedStyle(document.documentElement).direction === 'rtl';

/** Makes sure the target page's code is loaded before the swap so a loading screen can never flash mid-transition. */
function warm(pathname: string): Promise<unknown> | null {
  const key = isReader(pathname) ? 'reader' : KEY_BY_PATH[pathname];
  if (!key || warmed.has(key)) return null;

  const load = PAGE_LOADERS[key]().then(
    () => {
      warmed.add(key);
    },
    () => undefined
  );

  const timeout = new Promise<void>((resolve) => {
    window.setTimeout(resolve, WARM_TIMEOUT_MS);
  });

  return Promise.race([load, timeout]);
}

function readTranslateX(style: CSSStyleDeclaration): number {
  const value = style.transform;
  if (!value || value === 'none') return 0;
  try {
    return new DOMMatrixReadOnly(value).m41;
  } catch {
    return 0;
  }
}

type FormField = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

/** A cloned DOM tree loses typed values, so copy them across for a faithful snapshot. */
function copyFormState(source: HTMLElement, clone: HTMLElement) {
  const originals = source.querySelectorAll<FormField>('input,textarea,select');
  const copies = clone.querySelectorAll<FormField>('input,textarea,select');

  originals.forEach((original, index) => {
    const copy = copies[index];
    if (!copy) return;

    try {
      if (
        original instanceof HTMLInputElement &&
        copy instanceof HTMLInputElement &&
        (original.type === 'checkbox' || original.type === 'radio')
      ) {
        copy.checked = original.checked;
      } else if (!(original instanceof HTMLInputElement && original.type === 'file')) {
        copy.value = original.value;
      }
    } catch {
      // A field that refuses to be copied is not worth failing the transition for.
    }
  });
}

/** Clones the visible page into a fixed, inert layer that sits exactly where the page is on screen. */
function createGhost(host: HTMLElement, startOpacity: number, startX: number): Ghost | null {
  const rect = host.getBoundingClientRect();
  if (rect.width < 1 || host.getElementsByTagName('*').length > GHOST_MAX_NODES) return null;

  const clone = host.cloneNode(true) as HTMLElement;
  copyFormState(host, clone);

  clone.removeAttribute('id');
  clone.style.willChange = '';
  clone.querySelectorAll('[id]').forEach((element) => element.removeAttribute('id'));
  clone
    .querySelectorAll('a,button,input,select,textarea,[tabindex]')
    .forEach((element) => element.setAttribute('tabindex', '-1'));

  const inner = document.createElement('div');
  Object.assign(inner.style, {
    position: 'absolute',
    left: '0px',
    top: `${rect.top}px`,
    width: '100%',
  });
  inner.appendChild(clone);

  const root = document.createElement('div');
  root.setAttribute('aria-hidden', 'true');
  root.setAttribute('inert', '');
  Object.assign(root.style, {
    position: 'fixed',
    top: '0px',
    bottom: '0px',
    left: `${rect.left}px`,
    width: `${rect.width}px`,
    overflow: 'hidden',
    pointerEvents: 'none',
    zIndex: '20',
    willChange: 'transform, opacity',
    opacity: String(startOpacity),
    transform: `translateX(${startX}px)`,
  });
  root.appendChild(inner);
  document.body.appendChild(root);

  return { root, startOpacity, startX };
}

interface Props {
  children: ReactNode;
}

export default function AnimatedRoutes({ children }: Props) {
  const location = useLocation();

  // The route whose page is currently on screen. It only differs from the
  // real location for the instant between a navigation and the swap.
  const [shown, setShown] = useState<Location>(location);

  const host = useRef<HTMLDivElement>(null);
  const job = useRef<Job | null>(null);
  const hostAnimation = useRef<Animation | null>(null);
  const ghosts = useRef<Set<HTMLElement>>(new Set());
  const token = useRef(0);
  const mounted = useRef(false);

  const sameRoute = location.pathname === shown.pathname;
  const active = sameRoute ? location : shown;

  // Prepare a transition: runs while the old page is still in the DOM.
  useLayoutEffect(() => {
    const current = ++token.current;
    if (location.pathname === shown.pathname) return;

    const target = location;
    const from = shown.pathname;
    const to = target.pathname;

    const begin = (sync: boolean) => {
      if (current !== token.current || !mounted.current) return;

      const element = host.current;
      const canAnimate =
        !!element && typeof element.animate === 'function' && !prefersReducedMotion();

      // Whatever is still animating on the page keeps its look as the starting point of the ghost.
      let startOpacity = 1;
      let startX = 0;
      const running = hostAnimation.current;

      if (running && element) {
        const style = getComputedStyle(element);
        startOpacity = Number.parseFloat(style.opacity);
        startX = readTranslateX(style);
      }

      if (running) {
        running.cancel();
        hostAnimation.current = null;
        if (element) element.style.willChange = '';
      }

      if (canAnimate && element) {
        const fromTab = TABS.indexOf(from);
        const toTab = TABS.indexOf(to);
        const kind: Kind = fromTab >= 0 && toTab >= 0 ? 'slide' : 'fade';

        // Positive shift: the old page leaves toward the right. Moving to a later tab
        // pans the view toward the end side of the screen, which is the left in RTL.
        const shift = (toTab > fromTab ? 1 : -1) * (isRtl() ? 1 : -1);

        const ghost =
          !isReader(from) && startOpacity > 0.03
            ? createGhost(element, startOpacity, startX)
            : null;

        if (ghost) ghosts.current.add(ghost.root);
        job.current = { kind, shift, ghost };
      } else {
        job.current = null;
      }

      if (sync) setShown(target);
      else flushSync(() => setShown(target));
    };

    const wait = warm(to);
    if (wait) void wait.then(() => begin(false));
    else begin(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location]);

  // Play the transition: runs right after the new page is in the DOM, before the browser paints.
  useLayoutEffect(() => {
    const plan = job.current;
    if (!plan) return;
    job.current = null;

    const element = host.current;
    const { kind, shift, ghost } = plan;
    const slide = kind === 'slide';

    if (ghost) {
      const outMs = slide ? SLIDE_OUT_MS : FADE_OUT_MS;
      const dispose = () => {
        ghost.root.remove();
        ghosts.current.delete(ghost.root);
      };

      if (!element) {
        dispose();
        return;
      }

      const leave = ghost.root.animate(
        [
          {
            opacity: ghost.startOpacity,
            transform: `translateX(${ghost.startX}px)`,
          },
          {
            opacity: 0,
            transform: `translateX(${ghost.startX + (slide ? shift * SLIDE_OUT_SHIFT : 0)}px)`,
          },
        ],
        { duration: outMs, easing: EASE_ACCELERATE, fill: 'forwards' }
      );
      leave.onfinish = dispose;
      leave.oncancel = dispose;
      window.setTimeout(dispose, outMs + 600);
    }

    if (!element) return;

    const keyframes: Keyframe[] = slide
      ? [
          { opacity: 0, transform: `translateX(${-shift * SLIDE_IN_SHIFT}px)` },
          { opacity: 1, transform: 'translateX(0)' },
        ]
      : [{ opacity: 0 }, { opacity: 1 }];

    // Fades never use transforms, so pages with fixed-position UI (the reader) are never displaced.
    element.style.willChange = slide ? 'transform, opacity' : 'opacity';

    const enter = element.animate(keyframes, {
      duration: slide ? SLIDE_IN_MS : FADE_IN_MS,
      delay: ghost ? (slide ? SLIDE_IN_DELAY_MS : FADE_IN_DELAY_MS) : 0,
      easing: EASE_DECELERATE,
      fill: 'both',
    });

    hostAnimation.current = enter;
    enter.onfinish = () => {
      if (hostAnimation.current === enter) hostAnimation.current = null;
      enter.cancel();
      element.style.willChange = '';
    };
  }, [shown]);

  // Clean up if the router is torn down mid-transition.
  useLayoutEffect(() => {
    mounted.current = true;
    const liveGhosts = ghosts.current;

    return () => {
      mounted.current = false;
      token.current += 1;

      hostAnimation.current?.cancel();
      hostAnimation.current = null;

      liveGhosts.forEach((element) => element.remove());
      liveGhosts.clear();
    };
  }, []);

  return (
    <div ref={host} className="route-stage">
      <ScrollReset location={active} />

      <Routes location={active}>{children}</Routes>
    </div>
  );
}
