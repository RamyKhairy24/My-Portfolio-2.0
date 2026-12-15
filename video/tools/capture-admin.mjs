// Captures the portfolio admin for the "how to add a project" tutorial film.
// Nothing is saved: the Publish request is intercepted and answered locally.
// usage: (in the portfolio root) npm run dev -- -p 3200 ; then: node tools/capture-admin.mjs
import puppeteer from 'puppeteer-core';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const BASE = 'http://localhost:3200';
const PW = /ADMIN_PASSWORD="([^"]+)"/.exec(readFileSync('../.env.local', 'utf8'))[1];
const OUT = 'public/tutorial';
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: 'new' });
const p = await b.newPage();
await p.setViewport({ width: 1600, height: 1000, deviceScaleFactor: 1.2 });
const clean = () =>
  p.addStyleTag({ content: 'nextjs-portal, [data-nextjs-toast], #__next-build-watcher { display:none !important } header span[title] { display:none !important }' });

const steps = [];
const box = async (sel, text) => {
  const handles = await p.$$(sel);
  for (const h of handles) {
    const t = (await h.evaluate((e) => (e.textContent || e.getAttribute('placeholder') || '').trim())) || '';
    if (!text || t.startsWith(text)) {
      const r = await h.boundingBox();
      return { el: h, x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height };
    }
  }
  throw new Error(`not found: ${sel} ${text ?? ''}`);
};
const shot = async (name, target, caption, zoom) => {
  await sleep(500);
  await p.screenshot({ path: `${OUT}/${name}.jpg`, type: 'jpeg', quality: 90 });
  steps.push({ name, target: target ? { x: target.x, y: target.y } : null, caption, zoom: zoom ?? null });
};

// 1 · sign in
await p.goto(BASE + '/admin/login', { waitUntil: 'networkidle2' });
await clean();
let t = await box('#pw');
await p.type('#pw', PW.slice(0, 10));
const enter = await box('form button');
await shot('01-login', enter, 'Sign in to your dashboard with your password');

await p.type('#pw', PW.slice(10));
await Promise.all([p.waitForNavigation({ waitUntil: 'networkidle2' }), enter.el.click()]);
await sleep(2500);
await clean();

// 2 · dashboard → New project
t = await box('main button', 'New project');
await shot('02-dashboard', t, 'All your projects in one list: drag to reorder, star to feature');
await t.el.click();
await sleep(1200);

// 3 · fill in the project
const field = async (ph, value) => {
  const h = await p.$(`aside input[placeholder="${ph}"], aside textarea[placeholder="${ph}"]`);
  await h.type(value, { delay: 5 });
};
const inputs = await p.$$('aside input');
const title = await inputs[0].boundingBox();
await shot('03-editor', { x: title.x + 120, y: title.y + title.height / 2 }, 'Click "New project" and give it a title', { x: 900, y: 80, w: 700, h: 420 });
await inputs[0].type('Your Online Store', { delay: 20 });
await field('Luxury e-commerce · London', 'E-commerce · Cairo');
const ta = await p.$$('aside textarea');
await ta[0].type('A fast online store with secure payments, order tracking and an easy admin dashboard.', { delay: 2 });
await ta[1].type('Online payments with Stripe\nOrders and stock in one place', { delay: 2 });
await field('Next.js, PostgreSQL, Stripe', 'Next.js, PostgreSQL, Stripe');
await field('https://…', 'https://yourstore.com');
const desc = await ta[0].boundingBox();
await shot('04-details', { x: desc.x + 260, y: desc.y + 40 }, 'Describe it in plain words: what it does and who it is for', { x: 900, y: 160, w: 700, h: 440 });

// upload field + add
await p.evaluate(() => document.querySelector('aside').scrollTo(0, 9999));
await sleep(600);
const upload = await box('aside label', 'Upload');
await shot('05-media', upload, 'Upload a screenshot or video: it is compressed for you automatically', { x: 1300, y: 300, w: 600, h: 520 });
const add = await box('aside button', 'Add');
await shot('06-add', add, 'Press "Add" to place it on your list', { x: 1200, y: 700, w: 800, h: 300 });
await add.el.click();
await sleep(1200);

// 4 · publish (intercepted, nothing is saved)
await p.setRequestInterception(true);
p.on('request', (r) => {
  if (r.url().includes('/api/admin/content') && r.method() === 'PUT') {
    r.respond({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, mode: 'github' }) });
  } else r.continue();
});
const publish = await box('button', 'Publish');
await shot('07-publish', publish, 'Review, then press "Publish"', { x: 650, y: 820, w: 950, h: 180 });
await publish.el.click();
await sleep(900);
await shot('08-live', { x: 800, y: 125 }, 'Done. Your website updates by itself in about a minute', null);

writeFileSync(`${OUT}/steps.json`, JSON.stringify({ viewport: { w: 1600, h: 1000, scale: 1.2 }, steps }, null, 2));
console.log('captured', steps.length, 'steps');
await b.close();
