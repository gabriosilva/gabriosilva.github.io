'use client';

import { useEffect } from 'react';

/** Starts the drawings, and only fetches them where there is one to draw. */
export function startEngravings() {
  let stop: (() => void) | undefined,
    over = false;
  const main = document.querySelector('#main')!;
  const look = () => {
    if (!document.querySelector('canvas[data-engraving]')) return;
    arriving.disconnect();
    import('./engravings.js')
      .then(({ engrave }) => {
        if (!over) stop = engrave();
      })
      .catch((error) => console.error(error));
  };
  const arriving = new MutationObserver(look);
  arriving.observe(main, { childList: true });
  look();
  return () => {
    over = true;
    arriving.disconnect();
    stop?.();
  };
}

/** For a page that stands alone. Elsewhere the engine starts them. */
export default function Engravings() {
  useEffect(startEngravings, []);
  return null;
}
