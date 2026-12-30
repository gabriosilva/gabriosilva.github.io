import { TURN, circle, flyAway, stir } from './bird.js';

const KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST ?? 'https://eu.i.posthog.com';

// The drawing at the top of the welcome email: eight places, and one of eight
// pictures in each. See scripts/email-pictures.mjs.
const drawing = () =>
  Array.from(
    crypto.getRandomValues(new Uint8Array(8)),
    (n) => 'abcdefgh'[n % 8],
  ).join('');

/**
 * Sends only the address and a random drawing. It never goes through the analytics
 * library, so it is not tied to the visit or to any recording of it.
 */
async function send(email) {
  const response = await fetch(`${HOST}/i/v0/e/`, {
    method: 'POST',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      api_key: KEY,
      event: 'newsletter subscribed',
      distinct_id: email,
      properties: {
        $set: { email, newsletter: true, drawing: drawing() },
        $geoip_disable: true,
        $ip: '0.0.0.0',
      },
    }),
  });
  if (!response.ok) throw new Error(`Subscribe: ${response.status}`);
}

// How long the thank you stays, enough to read it and for the last bird to be gone.
const STAY = 6000;

async function onSubmit(event) {
  const form = event.target;
  if (!form.matches?.('[data-subscribe]')) return;
  event.preventDefault();
  const button = form.querySelector('button');
  if (button.disabled) return;
  const note = form.querySelector('[role=status]');
  const email = form.elements.email.value.trim().toLowerCase();
  button.disabled = true;
  try {
    if (!form.elements.website.value) await send(email);
    thank(form, note);
  } catch {
    button.disabled = false;
    note.textContent =
      'That didn’t go through. A blocker may have stopped it, so maybe try again?';
  }
}

/** Says thank you, lets the birds go, and then clears the space. */
function thank(form, note) {
  const { email } = form.elements,
    before = note.innerHTML;
  flyAway(form);
  try {
    // Only that someone subscribed here, never the address.
    localStorage.subscribed = '1';
  } catch {}
  form.classList.add('done');
  document.body.classList.add('subscribed');
  email.blur();
  email.type = 'text';
  email.value = 'Thank you!!';
  email.readOnly = true;
  note.textContent =
    'Until the next one. My hello might be hiding in Promotions.';
  setTimeout(async () => {
    const { height, marginTop, paddingTop } = getComputedStyle(form);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      await form
        .animate(
          [
            { height, marginTop, paddingTop, opacity: 1, overflow: 'hidden' },
            { opacity: 0, offset: 0.45 },
            {
              height: 0,
              marginTop: 0,
              paddingTop: 0,
              paddingBottom: 0,
              opacity: 0,
              overflow: 'hidden',
            },
          ],
          { duration: 1100, easing: 'cubic-bezier(.6,0,.2,1)' },
        )
        .finished.catch(() => {});
    form.classList.remove('done');
    form.reset();
    email.type = 'email';
    email.readOnly = false;
    form.querySelector('button').disabled = false;
    note.innerHTML = before;
  }, STAY);
}

/** The question someone could be looking at right now. */
const inView = () =>
  [...document.querySelectorAll('[data-subscribe]:not(.done)')].find((form) => {
    const box = form.getBoundingClientRect();
    return box.height && box.top > 60 && box.top < innerHeight - 40;
  });

function onClick(event) {
  if (!event.target.closest?.('[data-another]')) return;
  document.body.classList.remove('subscribed');
  [...document.querySelectorAll('[data-subscribe]')]
    .find((form) => form.offsetParent)
    ?.elements.email.focus();
}

// The arrow leans the way the birds would go. Once there is an address to send,
// or a pointer on the button, it sets off and comes back in from the left.
const LEAN = [
  { transform: 'none' },
  { transform: 'translateX(5px)', offset: 0.4 },
  { transform: 'none' },
];
const LEAVE = [
  { transform: 'none', opacity: 1, easing: 'cubic-bezier(.5,0,.9,.5)' },
  { transform: 'translateX(14px)', opacity: 0, offset: 0.45 },
  {
    transform: 'translateX(-12px)',
    opacity: 0,
    offset: 0.46,
    easing: 'cubic-bezier(.1,.6,.3,1)',
  },
  { transform: 'none', opacity: 1 },
];
function beckon(form, leave) {
  // The bird has to be up before the arrow can go anywhere.
  if (!circle(form.querySelector('.rider path'))) return;
  form.querySelector('button .arrow').animate(leave ? LEAVE : LEAN, {
    duration: leave ? 720 : 800,
    delay: 180,
    easing: 'ease-in-out',
  });
  // And it gives a little under the landing.
  form
    .querySelector('.perch')
    .animate(
      [
        { transform: 'none' },
        { transform: 'translateY(2px)', offset: 0.35 },
        { transform: 'none' },
      ],
      { duration: 380, delay: TURN - 60, easing: 'ease-out' },
    );
}

function onButton(event) {
  const button = event.target.closest?.('[data-subscribe]:not(.done) button');
  if (button && !button.contains(event.relatedTarget))
    beckon(button.form, true);
}

// Reaching for the question wakes the birds up.
function onReach(event) {
  const form = event.target.closest?.('[data-subscribe]:not(.done)');
  if (!form || form.contains(event.relatedTarget)) return;
  form
    .querySelectorAll('.flock path')
    .forEach((bird, i) => stir(bird, ((i * 7) % 4) * 110));
}

/** Listens for the form on whichever page it arrives. */
export function listenForSubscribers() {
  const on = { submit: onSubmit, click: onClick, focusin: onReach };
  if (matchMedia('(hover: hover)').matches) {
    on.pointerover = (event) => {
      onReach(event);
      onButton(event);
    };
  }
  for (const type in on) document.addEventListener(type, on[type]);
  // Every now and then one of them can’t sit still.
  let turn = 0;
  const restless = setInterval(() => {
    const form = !document.hidden && inView();
    if (!form) return;
    // They take turns: the arrow’s bird, then one from the line.
    if (turn++ % 2 === 0) return beckon(form, form.checkValidity());
    const birds = form.querySelectorAll('.flock path');
    stir(birds[Math.floor(Math.random() * birds.length)]);
  }, 3200);
  return () => {
    clearInterval(restless);
    for (const type in on) document.removeEventListener(type, on[type]);
  };
}
