import { useEffect } from 'react';

export function useReaderInsets() {
  useEffect(() => {
    const root = document.querySelector('[data-reader-root]');

    if (!root) return;

    const observed = new Set<Element>();

    const resize = new ResizeObserver(update);
    const mutations = new MutationObserver(update);

    function update() {
      const elements = Array.from(
        root.querySelectorAll<HTMLElement>('[data-reader-chrome]'),
      ).filter(
        (element) =>
          !element.parentElement?.closest('[data-reader-chrome]'),
      );

      let height = 0;

      elements.forEach((element) => {
        height += element.getBoundingClientRect().height;

        if (!observed.has(element)) {
          observed.add(element);
          resize.observe(element);
        }
      });

      document.documentElement.style.setProperty(
        '--reader-chrome-height',
        `${Math.ceil(height)}px`,
      );

      document.documentElement.style.setProperty(
        '--reader-viewport-height',
        `${Math.round(
          window.visualViewport?.height || window.innerHeight,
        )}px`,
      );
    }

    mutations.observe(root, {
      childList: true,
      subtree: true,
    });

    window.addEventListener('resize', update);

    window.visualViewport?.addEventListener(
      'resize',
      update,
    );

    update();

    return () => {
      resize.disconnect();
      mutations.disconnect();

      window.removeEventListener('resize', update);

      window.visualViewport?.removeEventListener(
        'resize',
        update,
      );

      document.documentElement.style.removeProperty(
        '--reader-chrome-height',
      );

      document.documentElement.style.removeProperty(
        '--reader-viewport-height',
      );
    };
  }, []);
}