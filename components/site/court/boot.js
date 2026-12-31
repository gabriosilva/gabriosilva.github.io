import { ORDER, NOTE_KEYS, PATHS, keyOf } from './paths.js';

let started = false;

/**
 * Brings the other pages into this one, so that walking between them never
 * reloads and the music goes on. If anything fails to arrive, the links simply
 * stay ordinary links.
 */
export async function boot() {
  const here = keyOf(location.pathname);
  if (started || !here) return;
  started = true;
  // The page people came for loads first.
  if (document.readyState !== 'complete')
    await new Promise((done) => addEventListener('load', done, { once: true }));
  const titles = { [here]: document.title };
  const engine = import('./engine.js');
  const pages = await Promise.all(
    [...ORDER, ...NOTE_KEYS]
      .filter((key) => key !== here)
      .map(async (key) => {
        const response = await fetch(PATHS[key], { priority: 'low' });
        if (!response.ok) throw new Error(`${PATHS[key]}: ${response.status}`);
        const html = new DOMParser().parseFromString(
          await response.text(),
          'text/html',
        );
        const page = html.querySelector('main > .page');
        if (!page) throw new Error(`${PATHS[key]} has no page`);
        page.hidden = true;
        for (const image of page.querySelectorAll('img'))
          image.loading = 'lazy';
        titles[key] = html.title;
        return page;
      }),
  );
  document.querySelector('#main').append(...pages);
  (await engine).start(titles);
  // Then, with nothing else to do, the photographs that arrive with a note.
  const soon = window.requestIdleCallback ?? ((run) => setTimeout(run, 1500));
  soon(() => {
    for (const image of document.querySelectorAll(
      '.page[hidden] :is(.print, .entry) img',
    ))
      image.loading = 'eager';
  });
}
