// npm run write: starts the site on this computer only and opens the desk.
import { spawn } from 'node:child_process';

const PORT = 4100;
const url = `http://localhost:${PORT}/write/`;
const answers = () =>
  fetch(url).then(
    (r) => r.ok,
    () => false,
  );
const open = () =>
  process.env.NO_OPEN || spawn('open', [url], { stdio: 'ignore' });

if (await answers()) {
  console.log(`The desk is already open at ${url}`);
  open();
} else {
  const next = spawn(
    'node_modules/.bin/next',
    ['dev', '-H', 'localhost', '-p', String(PORT)],
    { stdio: 'inherit' },
  );
  next.on('exit', (code) => process.exit(code ?? 0));
  for (const signal of ['SIGINT', 'SIGTERM'])
    process.on(signal, () => next.kill(signal));
  while (!(await answers())) await new Promise((r) => setTimeout(r, 400));
  console.log(`\nThe desk is open at ${url}  (Ctrl+C puts it away)\n`);
  open();
}
