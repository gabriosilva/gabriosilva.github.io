'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
} from 'react';
import { RESTING_BIRD } from '@/components/site/bird.js';
import { KINDS, slugOf, type Draft } from './types';

type Row = Omit<Draft, 'text'>;
type Listed = { slug: string; title: string; date: string; written: boolean };
type Lists = { drafts: Row[]; published: Listed[] };

async function ask<T = Draft>(body: object | FormData): Promise<T> {
  const form = body instanceof FormData;
  const response = await fetch('/write/api/', {
    method: 'POST',
    body: form ? body : JSON.stringify(body),
    headers: form ? undefined : { 'Content-Type': 'application/json' },
  });
  const answer = await response.json();
  if (!response.ok) throw new Error(answer.error);
  return answer;
}

const day = (iso: string) =>
  new Date(iso.length > 10 ? iso : `${iso}T12:00:00`).toLocaleDateString(
    'en-GB',
    { day: 'numeric', month: 'short' },
  );

export default function Desk() {
  const [lists, setLists] = useState<Lists>({ drafts: [], published: [] });
  const [draft, setDraft] = useState<Draft | null>(null);
  const [state, setState] = useState('');
  const [trouble, setTrouble] = useState('');
  const [sheet, setSheet] = useState<'' | 'publish' | 'remove'>('');
  const [step, setStep] = useState<'' | 'building' | 'travelling' | 'live'>('');
  const [phone, setPhone] = useState(false);
  const [night, setNight] = useState(false);
  const [over, setOver] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const words = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const latest = useRef<Draft | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const saving = useRef<Promise<unknown>>(Promise.resolve());

  const refresh = useCallback(
    () =>
      fetch('/write/api/')
        .then((r) => r.json())
        .then(setLists),
    [],
  );
  const fail = (error: unknown) =>
    setTrouble(error instanceof Error ? error.message : String(error));

  /** Puts the saved note into the preview without moving the page. */
  const show = useCallback(async () => {
    const id = latest.current?.id,
      page = frame.current?.contentDocument;
    if (!id || !page?.querySelector('article')) return;
    const html = await fetch(`/write/preview/${id}/`).then((r) => r.text());
    if (latest.current?.id !== id) return;
    const next = new DOMParser()
      .parseFromString(html, 'text/html')
      .querySelector('article');
    if (next) page.querySelector('article')?.replaceWith(next);
  }, []);

  const save = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = undefined;
    const now = latest.current;
    if (!now) return saving.current;
    saving.current = saving.current
      .then(() => ask({ act: 'save', id: now.id, draft: now }))
      .then(() => {
        if (!timer.current) setState('Saved');
        refresh();
        return show();
      })
      .catch((error) => {
        setState('Not saved');
        fail(error);
      });
    return saving.current;
  }, [refresh, show]);

  function change(changes: Partial<Draft>) {
    if (!latest.current) return;
    latest.current = { ...latest.current, ...changes };
    setDraft(latest.current);
    setState('…');
    setTrouble('');
    clearTimeout(timer.current);
    timer.current = setTimeout(save, 600);
  }

  const open = useCallback(
    async (id: string) => {
      if (timer.current) await save();
      latest.current = await ask({ act: 'open', id });
      setDraft(latest.current);
      setState('');
      setTrouble('');
      setSheet('');
      setStep('');
      history.replaceState(null, '', `#${id}`);
    },
    [save],
  );

  useEffect(() => {
    refresh();
    const id = location.hash.slice(1);
    if (id) open(id).catch(() => history.replaceState(null, '', '/write/'));
    const leave = (e: BeforeUnloadEvent) => {
      if (timer.current) {
        save();
        e.preventDefault();
      }
    };
    addEventListener('beforeunload', leave);
    return () => removeEventListener('beforeunload', leave);
  }, [open, refresh, save]);

  useEffect(() => {
    const page = frame.current?.contentDocument;
    page?.body?.classList.toggle('dark', night);
  }, [night]);

  async function start() {
    const { id } = await ask<{ id: string }>({ act: 'new' });
    await refresh();
    await open(id);
    document.querySelector<HTMLTextAreaElement>('.desk-title')?.focus();
  }

  /** Replaces what is selected, keeping the browser's own undo. */
  function type(text: string, from?: number, to?: number) {
    const box = words.current!;
    box.focus();
    if (from !== undefined) box.setSelectionRange(from, to ?? from);
    if (!document.execCommand('insertText', false, text)) {
      box.setRangeText(text, box.selectionStart, box.selectionEnd, 'end');
      change({ text: box.value });
    }
  }
  function around(before: string, after = before) {
    const box = words.current!,
      { selectionStart: a, selectionEnd: b } = box,
      chosen = box.value.slice(a, b);
    type(before + chosen + after);
    const at = a + before.length;
    box.setSelectionRange(at, at + chosen.length);
  }
  function line(mark: string) {
    const box = words.current!,
      start = box.value.lastIndexOf('\n', box.selectionStart - 1) + 1;
    if (box.value.startsWith(mark, start)) {
      box.setSelectionRange(start, start + mark.length);
      box.focus();
      document.execCommand('delete');
    } else type(mark, start);
  }
  function link() {
    const box = words.current!,
      { selectionStart: a, selectionEnd: b } = box,
      chosen = box.value.slice(a, b);
    type(`[${chosen}](https://)`);
    const at = chosen ? a + chosen.length + 3 : a + 1;
    box.setSelectionRange(at, chosen ? at + 8 : at);
  }
  function keys(e: KeyboardEvent) {
    if (!(e.metaKey || e.ctrlKey)) return;
    const act = { i: () => around('*'), b: () => around('**'), k: link }[e.key];
    if (act) {
      e.preventDefault();
      act();
    }
  }
  function paste(e: ClipboardEvent) {
    const files = [...e.clipboardData.files];
    if (files.length) {
      e.preventDefault();
      add(files);
      return;
    }
    const url = e.clipboardData.getData('text/plain').trim(),
      box = words.current!;
    if (/^https?:\/\/\S+$/.test(url) && box.selectionStart < box.selectionEnd) {
      e.preventDefault();
      type(
        `[${box.value.slice(box.selectionStart, box.selectionEnd)}](${url})`,
      );
    }
  }

  function insert(files: string[]) {
    const box = words.current!,
      before = box.value.slice(0, box.selectionStart),
      gap = !before.trim() ? '' : before.endsWith('\n\n') ? '' : '\n\n';
    box.setSelectionRange(box.selectionStart, box.selectionStart);
    type(`${gap}${files.map((f) => `![](${f})`).join('\n')}\n\n`);
  }
  async function add(files: File[]) {
    const id = latest.current?.id;
    const pictures = files.filter(
      (f) => f.type.startsWith('image/') || /\.hei[cf]$/i.test(f.name),
    );
    if (!id || !pictures.length) return;
    setState(pictures.length > 1 ? 'Adding photos…' : 'Adding the photo…');
    const added: string[] = [];
    try {
      // What is typed goes first, so neither overwrites the other.
      await save();
      for (const picture of pictures) {
        const form = new FormData();
        form.set('id', id);
        form.set('photo', picture);
        const answer = await ask<{ file: string; draft: Draft }>(form);
        added.push(answer.file);
        if (latest.current?.id !== id) return;
        latest.current = {
          ...latest.current,
          photos: answer.draft.photos,
          cover: latest.current.cover || answer.draft.cover,
        };
        setDraft(latest.current);
      }
    } catch (error) {
      setState('');
      fail(error);
    }
    if (added.length) insert(added);
  }

  async function publish() {
    if (!draft) return;
    setTrouble('');
    setStep('building');
    try {
      await save();
      const { slug } = await ask<{ slug: string }>({
        act: 'publish',
        id: draft.id,
      });
      latest.current = { ...latest.current!, slug };
      setDraft(latest.current);
      setStep('travelling');
      refresh();
      for (let i = 0; i < 60; i++) {
        await new Promise((r) => setTimeout(r, 6000));
        const { live } = await ask<{ live: boolean }>({ act: 'live', slug });
        if (live) return setStep('live');
      }
      throw new Error(
        'It was sent, but it isn’t showing on the site after six minutes. The deploy on GitHub may have stopped.',
      );
    } catch (error) {
      setStep('');
      fail(error);
    }
  }
  function close() {
    latest.current = null;
    setDraft(null);
    setSheet('');
    setStep('');
    history.replaceState(null, '', '/write/');
    refresh();
  }

  const slug = draft ? draft.slug || slugOf(draft.title) : '';
  const missing = draft
    ? [
        !draft.title.trim() && 'a title',
        !draft.text.trim() && 'some words',
        !draft.summary.trim() && 'one line about it',
      ].filter(Boolean)
    : [];
  const count = draft?.text.trim() ? draft.text.trim().split(/\s+/).length : 0;

  return (
    <div className="desk">
      <aside>
        <button className="new" onClick={() => start().catch(fail)}>
          New note
        </button>
        <h2>Drafts</h2>
        {lists.drafts.length ? (
          <ul>
            {lists.drafts.map((d) => (
              <li key={d.id}>
                <button
                  aria-current={d.id === draft?.id || undefined}
                  onClick={() => open(d.id).catch(fail)}
                >
                  {d.title.replaceAll('*', '') || 'Untitled'}
                  <small>
                    {day(d.edited)}
                    {d.live && ' · changes to a published note'}
                  </small>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p>Nothing on the desk.</p>
        )}
        <h2>On the site</h2>
        <ul>
          {lists.published.map((n) => (
            <li key={n.slug}>
              {n.written ? (
                <button
                  onClick={() =>
                    ask<{ id: string }>({ act: 'reopen', slug: n.slug })
                      .then(({ id }) => open(id))
                      .then(refresh)
                      .catch(fail)
                  }
                >
                  {n.title}
                  <small>{day(n.date)} · edit</small>
                </button>
              ) : (
                <a href={`https://gabriolina.com/field-notes/${n.slug}/`}>
                  {n.title}
                  <small>{day(n.date)} · its own page, edited in code</small>
                </a>
              )}
            </li>
          ))}
        </ul>
      </aside>

      {!draft ? (
        <main className="empty">
          <svg viewBox="-60 -30 120 32" aria-hidden="true">
            <path d="M-60 0H60" />
            <path className="bird" d={RESTING_BIRD} />
          </svg>
          {trouble && <p role="alert">{trouble}</p>}
        </main>
      ) : (
        <>
          <main
            className={over ? 'over' : undefined}
            onDragOver={(e) => {
              if (![...e.dataTransfer.types].includes('Files')) return;
              e.preventDefault();
              setOver(true);
            }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => {
              if (!e.dataTransfer.files.length) return;
              e.preventDefault();
              setOver(false);
              add([...e.dataTransfer.files]);
            }}
          >
            <div className="bar">
              <div className="tools">
                <button title="⌘I" onClick={() => around('*')}>
                  <em>Italic</em>
                </button>
                <button title="⌘K" onClick={link}>
                  Link
                </button>
                <button onClick={() => line('## ')}>Heading</button>
                <button onClick={() => line('> ')}>Quote</button>
                <button onClick={() => picker.current?.click()}>Photo</button>
                <input
                  ref={picker}
                  type="file"
                  accept="image/*,.heic,.heif"
                  multiple
                  hidden
                  onChange={(e) => {
                    add([...(e.target.files ?? [])]);
                    e.target.value = '';
                  }}
                />
              </div>
              <span role="status">{state}</span>
              <button className="publish" onClick={() => setSheet('publish')}>
                Publish
              </button>
            </div>
            <div className="paper">
              <textarea
                className="desk-title"
                rows={1}
                value={draft.title}
                placeholder="Title"
                aria-label="Title. Put *stars* around a word to emphasise it."
                onChange={(e) =>
                  change({ title: e.target.value.replace(/\n/g, ' ') })
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    words.current?.focus();
                  }
                }}
              />
              <div className="facts">
                <select
                  aria-label="Kind"
                  value={draft.kind}
                  onChange={(e) =>
                    change({ kind: e.target.value as Draft['kind'] })
                  }
                >
                  {KINDS.map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
                <input
                  type="date"
                  aria-label="Date"
                  value={draft.date}
                  onChange={(e) =>
                    e.target.value && change({ date: e.target.value })
                  }
                />
                <span>{count === 1 ? '1 word' : `${count} words`}</span>
              </div>
              <textarea
                ref={words}
                className="words"
                value={draft.text}
                placeholder="So…"
                aria-label="The note"
                onChange={(e) => change({ text: e.target.value })}
                onKeyDown={keys}
                onPaste={paste}
              />
              {Object.keys(draft.photos).length > 0 && (
                <p className="hint">
                  Words between the [ ] become the caption. Photos on lines next
                  to each other are shown side by side.
                </p>
              )}
              {Object.keys(draft.photos).length > 0 && (
                <ul className="photos">
                  {Object.keys(draft.photos).map((file) => (
                    <li key={file}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`/write/photo/${draft.id}/${file}`}
                        alt={file}
                      />
                      <button onClick={() => insert([file])}>Insert</button>
                      <button
                        aria-pressed={draft.cover === file}
                        onClick={() =>
                          change({ cover: draft.cover === file ? '' : file })
                        }
                      >
                        {draft.cover === file
                          ? 'In the list'
                          : 'Use in the list'}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <button className="away" onClick={() => setSheet('remove')}>
                {draft.live ? 'Drop these changes' : 'Delete this draft'}
              </button>
            </div>
            {trouble && !sheet && (
              <p className="trouble" role="alert">
                {trouble}
              </p>
            )}
          </main>

          <section className="view" aria-label="Preview">
            <div className="bar">
              <div className="tools">
                <button aria-pressed={!phone} onClick={() => setPhone(false)}>
                  Computer
                </button>
                <button aria-pressed={phone} onClick={() => setPhone(true)}>
                  Phone
                </button>
              </div>
              <button onClick={() => setNight(!night)}>
                {night ? 'Morning' : 'Night'}
              </button>
            </div>
            <Fit phone={phone}>
              <iframe
                ref={frame}
                key={draft.id}
                src={`/write/preview/${draft.id}/`}
                title="How it will look"
                onLoad={() => {
                  const page = frame.current?.contentDocument;
                  if (!page) return;
                  page.body.classList.toggle('dark', night);
                  // It is a picture of the page, so its links stay put.
                  page.addEventListener('click', (e) => {
                    if ((e.target as Element).closest('a')) e.preventDefault();
                  });
                }}
              />
            </Fit>
          </section>
        </>
      )}

      {sheet && draft && (
        <div
          className="over-all"
          onClick={(e) => e.target === e.currentTarget && !step && setSheet('')}
        >
          <div
            className="sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sheet-title"
            onKeyDown={(e) => e.key === 'Escape' && !step && setSheet('')}
          >
            {sheet === 'remove' ? (
              <>
                <h2 id="sheet-title">
                  {draft.live ? 'Drop these changes?' : 'Delete this draft?'}
                </h2>
                <p>
                  {draft.live
                    ? 'The note on the site stays as it is.'
                    : 'The last version stays in the drafts’ history on this computer.'}
                </p>
                <div className="answers">
                  <button autoFocus onClick={() => setSheet('')}>
                    Keep it
                  </button>
                  <button
                    onClick={() =>
                      save()
                        .then(() => ask({ act: 'remove', id: draft.id }))
                        .then(close)
                        .catch(fail)
                    }
                  >
                    {draft.live ? 'Drop them' : 'Delete'}
                  </button>
                </div>
              </>
            ) : step === 'live' ? (
              <>
                <h2 id="sheet-title">It’s out!!</h2>
                <p>
                  Nobody has been emailed yet. That one waits for you, whenever
                  you want it.
                </p>
                <div className="answers">
                  <a
                    href={`https://gabriolina.com/field-notes/${slug}/`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    See it on the site
                  </a>
                  <button onClick={close}>Close</button>
                </div>
              </>
            ) : step ? (
              <>
                <h2 id="sheet-title">
                  {step === 'building'
                    ? 'Checking that it builds…'
                    : 'On its way…'}
                </h2>
                <p>
                  {step === 'building'
                    ? 'Nothing has left this computer yet.'
                    : 'GitHub is putting it on the site. This takes about two minutes, and it goes on if you close this page.'}
                </p>
              </>
            ) : (
              <>
                <h2 id="sheet-title">
                  {draft.live ? 'Update the note?' : 'Publish it?'}
                </h2>
                <label>
                  One line about it, for the list and shared links
                  <textarea
                    rows={2}
                    autoFocus
                    value={draft.summary}
                    onChange={(e) =>
                      change({ summary: e.target.value.replace(/\n/g, ' ') })
                    }
                  />
                </label>
                <label>
                  A little more, for search results (optional)
                  <textarea
                    rows={3}
                    maxLength={200}
                    value={draft.description ?? ''}
                    onChange={(e) =>
                      change({
                        description: e.target.value.replace(/\n/g, ' '),
                      })
                    }
                  />
                </label>
                <label>
                  Its address
                  <span className="address">
                    gabriolina.com/field-notes/
                    <input
                      value={draft.slug || slugOf(draft.title)}
                      disabled={draft.live}
                      spellCheck={false}
                      onChange={(e) =>
                        change({
                          slug: e.target.value
                            .toLowerCase()
                            .replace(/[^a-z0-9-]+/g, '-'),
                        })
                      }
                    />
                  </span>
                </label>
                {missing.length > 0 && (
                  <p>It still needs {missing.join(' and ')}.</p>
                )}
                {trouble && <p role="alert">{trouble}</p>}
                <div className="answers">
                  <button onClick={() => setSheet('')}>Not yet</button>
                  <button
                    className="publish"
                    disabled={missing.length > 0}
                    onClick={publish}
                  >
                    {draft.live ? 'Update it' : 'Put it on the site'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/** Shows the page at a real screen's width, made smaller to fit beside the text. */
function Fit({
  phone,
  children,
}: {
  phone: boolean;
  children: React.ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [[width, height], setSize] = useState([0, 0]);
  useEffect(() => {
    const watch = new ResizeObserver(([entry]) =>
      setSize([entry.contentRect.width, entry.contentRect.height]),
    );
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, []);
  const wide = phone ? 390 : 1280,
    scale = Math.min(1, width / wide);
  return (
    <div className="fit" ref={box}>
      <div
        className={phone ? 'phone' : undefined}
        style={{
          width: wide,
          height: height / (scale || 1),
          transform: `scale(${scale})`,
          marginLeft: Math.max(0, (width - wide * scale) / 2),
        }}
      >
        {children}
      </div>
    </div>
  );
}
