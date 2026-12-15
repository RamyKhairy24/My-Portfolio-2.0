// Captures the live portfolio as a continuous mobile scroll strip for the phone-mockup scene.
// usage: node tools/capture-site.mjs [baseUrl]   (run the site first: npm run build && npm start)
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';

const BASE = process.argv[2] || 'http://localhost:3100/';
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
mkdirSync('public/site', { recursive: true });

const b = await puppeteer.launch({ executablePath: EDGE, headless: 'new', args: ['--use-angle=d3d11', '--enable-gpu', '--hide-scrollbars'] });
const p = await b.newPage();
const W = 393, H = 852;
await p.setViewport({ width: W, height: H, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
await p.evaluateOnNewDocument(() => sessionStorage.setItem('ru-intro', '1'));
await p.goto(BASE, { waitUntil: 'networkidle2' });
await new Promise((r) => setTimeout(r, 2500));
// hide fixed UI so stacked screens join into one continuous page
await p.addStyleTag({ content: 'header, .fixed.bottom-5, .fixed.top-0.h-px { display: none !important; } html { scroll-behavior: auto !important; }' });

// 1) the hero, with the header visible (first screen of the phone)
await p.addStyleTag({ content: 'header { display: flex !important; }' });
await p.screenshot({ path: 'public/site/hero.jpg', type: 'jpeg', quality: 90 });
await p.addStyleTag({ content: 'header { display: none !important; }' });

// 2) a continuous strip through the key sections
const ids = ['services', 'work', 'brand', 'process', 'contact'];
for (const id of ids) {
  const y = await p.evaluate((id) => document.getElementById(id).getBoundingClientRect().top + window.scrollY, id);
  for (let k = 0; k < 2; k++) {
    await p.evaluate((y) => { window.__lenis?.scrollTo(y, { immediate: true }); window.scrollTo(0, y); }, y + k * H);
    await new Promise((r) => setTimeout(r, 1400));
    await p.screenshot({ path: `public/site/${id}-${k}.jpg`, type: 'jpeg', quality: 90 });
  }
}
console.log('captured');
await b.close();
