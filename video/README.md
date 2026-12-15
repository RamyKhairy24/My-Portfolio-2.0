# Ramy's Universe — launch film

30-second vertical (1080×1920) launch video for TikTok, Instagram Reels and Stories, built with Remotion.
Frames render in Chromium on the NVIDIA GPU (ANGLE → Direct3D 11), then encode with NVENC.

```bash
npm install
python audio/score.py out/audio     # original soundtracks for both films (numpy/scipy synthesis)
node render.mjs                     # launch film → ~/Downloads/Ramys-Universe-Launch.mp4
node render.mjs --id=tutorial       # tutorial film → out/tutorial.mp4 (web copy lives in ../public/brand-work)
node render.mjs --id=earth          # "From Alexandria" Earth-zoom ad → ~/Downloads/Ramys-Universe-From-Alexandria.mp4
node render.mjs --stills 60,300     # preview frames → out/stills
npx remotion studio src/index.ts    # live preview in the browser
```

| Path | What it is |
|---|---|
| `src/Launch.tsx` | The edit: hook → big bang → web apps (Mayfair, QST EN⇄AR, GamesHub + pharmacy, product wall) → tutorial handover → brand → films (Vice City Vibes) → portal → call to action. Cut points live in `T`. |
| `src/Tutorial.tsx` | "How to add a project": a tutorial of the portfolio admin (client tutorials stay confidential) |
| `src/EarthAd.tsx` | "From Alexandria": space → sunrise over Earth → dive through clouds into satellite imagery → pin on Alexandria → arcs to Cairo and London → warp to the galaxy → CTA. One altitude curve drives globe, map and HUD. |
| `src/Earth.tsx` | WebGL Earth: day map, city lights at night, sun terminator, ocean glint, clouds, atmosphere; shared projection for overlays |
| `tools/fetch-tiles.py` | Downloads and stitches the Sentinel-2 cloudless mosaics around Alexandria (z6–z14) into `public/earth/` |
| `src/Galaxy.tsx` | The website's WebGL galaxy, made frame-deterministic |
| `src/kit.tsx` | Fonts, colours, animated type, chips, flashes, light leaks, warp streaks, browser frame |
| `audio/score.py` | Soundtrack and sound design cued to the same frames (keep in sync with `T`) |
| `tools/capture-sites.mjs` | Full-length desktop + mobile captures of the live client sites (`node tools/capture-sites.mjs [id]`) |
| `tools/capture-admin.mjs` | Captures the admin flow for the tutorial (run `npm run dev -- -p 3200` in the portfolio first; nothing is saved) |
| `tools/capture-site.mjs` | Captures the portfolio's own mobile screens |
| `public/films/`, `public/site/`, `public/sites/` | Source clips and captures (not committed; see below) |

`public/films/` holds the Mayfair launch and QST ad masters (copied from `C:\Mayfair\social-videos` and
`C:\codes c\QST-Demo-2`), and `public/site/` the captured screens; both are git-ignored because of their size.

**Using the RTX on a laptop:** Windows may give Chromium the integrated GPU. The render browser is set to
"High performance" in Settings → System → Display → Graphics (registry: `HKCU\Software\Microsoft\DirectX\UserGpuPreferences`).

**Earth ad imagery** (`public/earth/`, not committed — re-create with `python tools/fetch-tiles.py`; the globe textures come from Wikimedia Commons):
`day.jpg` NASA "Whole world – land and oceans" (public domain) · `night.jpg` NASA "Earth's City Lights" (public domain) ·
`clouds.jpg` Solar System Scope (CC BY 4.0) · `z*.jpg` Sentinel-2 cloudless 2016 by EOX (CC BY 4.0). The required credits are shown on screen.
