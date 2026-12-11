// Take the screenshots of the game in headless Chrome, one per scene in
// shots.json, as 1280x720 JPEGs in screenshots/. The headless window is
// 1280x807 because Chrome's headless shell keeps 87px, leaving a 1280x720
// viewport. Each shot is a real render of the game's own code (?shot=...),
// never edited or composited.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = join(here, '..');
const chrome = `${process.env.HOME}/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`;
const shots = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));
const outDir = join(root, 'screenshots');
mkdirSync(outDir, { recursive: true });

const port = process.argv[2] ? Number(process.argv[2]) : 8080;
for (const shot of shots) {
  const tmpPng = join('/tmp', `mountain-${shot.name}.png`);
  const target = `http://localhost:${port}/${shot.query}`;
  execFileSync(chrome, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
    `--screenshot=${tmpPng}`, '--window-size=1280,807',
    '--virtual-time-budget=9000', target,
  ], { stdio: 'ignore' });
  const jpg = join(outDir, shot.name);
  execFileSync('python3', ['-c', `
from PIL import Image
im = Image.open(${JSON.stringify(tmpPng)}).convert('RGB')
im = im.crop((0, 0, 1280, 720))  # the window is 807 tall; the viewport is the top 720
im.save(${JSON.stringify(jpg)}, 'JPEG', quality=82)
print(im.size)
`], { stdio: 'inherit' });
  const bytes = statSync(jpg).size;
  console.log(`${shot.name}: ${bytes} bytes${bytes > 262144 ? '  OVER THE 256 KiB CAP' : ''}`);
  if (bytes > 262144) process.exitCode = 1;
}
console.log('done');
