// Full-length desktop + mobile captures of the live projects, for scrolling device mockups in the launch film.
// usage: node tools/capture-sites.mjs
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const SITES = [
  { id: 'mayfair', url: 'https://mayfairstrap.com', wait: 9000 },
  { id: 'qst', url: 'https://qstglobe.com/en', wait: 5000 },
  { id: 'qst-ar', url: 'https://qstglobe.com/ar', wait: 5000, mobileOnly: true },
  { id: 'gameshub', url: 'https://gameshubeg.vercel.app', wait: 12000 },
  { id: 'pharmacy', url: 'https://ahmed-gamal-pharmacy-lyxm-p6bonej5a-gameshub-team.vercel.app', wait: 5000 },
];
const OUT = 'public/sites';
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: 'new', args: ['--hide-scrollbars'] });

async function grab(site, mode) {
  const p = await b.newPage();
  const mobile = mode === 'mobile';
  await p.setViewport(mobile ? { width: 393, height: 852, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { width: 1440, height: 900, deviceScaleFactor: 1 });
  await p.goto(site.url, { waitUntil: 'networkidle2', timeout: 60000 }).catch(() => {});
  await sleep(site.wait);
  // dismiss cookie banners / chat bubbles
  await p.evaluate(() => {
    for (const b of document.querySelectorAll('button')) if (/^(accept|decline|got it|ok)$/i.test(b.textContent.trim())) b.click();
    // drop full-screen dimming overlays (cookie/intro backdrops)
    for (const el of document.querySelectorAll('body *')) { const cs = getComputedStyle(el); if ((cs.position === 'fixed') && el.getBoundingClientRect().width >= innerWidth * 0.95 && el.getBoundingClientRect().height >= innerHeight * 0.9 && parseFloat(cs.opacity) > 0 && !el.querySelector('img,h1')) el.style.display = 'none'; }
  });
  // scroll through once so reveal-on-scroll content is shown
  const H = await p.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < Math.min(H, 9000); y += 500) {
    await p.evaluate((y) => window.scrollTo(0, y), y);
    await sleep(120);
  }
  await p.evaluate(() => window.scrollTo(0, 0));
  await sleep(1500);
  const height = Math.min(H, mobile ? 3600 : 4200);
  const file = `${OUT}/${site.id}-${mode}.png`;
  await p.screenshot({ path: file, clip: { x: 0, y: 0, width: mobile ? 393 : 1440, height }, captureBeyondViewport: true });
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', file, '-c:v', 'libwebp', '-quality', '82', file.replace('.png', '.webp')]);
  console.log(site.id, mode, height);
  await p.close();
}

const ONLY = process.argv[2];
for (const s of SITES) {
  if (ONLY && !s.id.startsWith(ONLY)) continue;
  if (!s.mobileOnly) await grab(s, 'desktop');
  await grab(s, 'mobile');
}
await b.close();
