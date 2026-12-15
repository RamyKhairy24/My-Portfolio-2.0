# Ramy's Universe

The portfolio of Ramy Khairy, Backend & Full-Stack Engineer. Every project is a "world" you travel to through a portal.

**Live:** https://ramykhairy.vercel.app

## Stack

- **Next.js 16** (App Router, Turbopack) · **React 19** · **TypeScript**
- **Tailwind CSS 4** · **Motion** for animation · **Lenis** smooth scroll
- A hand-written **WebGL** galaxy (no 3D library) with a scroll-driven camera
- **Zod**-validated content, **jose** (JWT) admin sessions
- Contact form via Formspree

## Where things live

| Path | What it is |
|---|---|
| `content/site.json` | **All the content**: profile, projects, certificates, experience, education, skills |
| `components/universe/` | The site: `Galaxy` (WebGL), `Preloader`, `Hero`, `About`, `Services` (+ Process), `Worlds` (project cards), `BrandWork` (identities & films), `Journey` (experience), `Skills`, `Stars` (certificates), `Contact`, `Portal` (page transitions) |
| `app/admin/compress.ts` | In-browser image and video compression for admin uploads |
| `app/cv/` | Print-ready CV generated from the same content |
| `app/admin/` + `app/api/admin/` | Admin dashboard ("Mission control") and its API |
| `lib/schema.ts` | Content types and validation |
| `lib/store.ts` | Saves admin edits (GitHub commit in production, local file in dev) |
| `public/projects/` | Project screenshots and preview videos |
| `public/brand/` | RK monogram and logo as SVG vectors (used as CSS masks, so they can take any colour). Regenerate from the PNG with `python scripts/trace-logo.py <logo.png>` (needs `pip install potracer pillow numpy`) |

## Run locally

```bash
npm install
cp .env.example .env.local   # set ADMIN_PASSWORD and AUTH_SECRET
npm run dev                  # http://localhost:3000
```

## Admin dashboard

Open `/admin` and sign in with `ADMIN_PASSWORD`. You can add, edit, delete, reorder and feature projects, brand & video
work and certificates, and upload images, videos and PDFs. Press **Publish** to save.

Uploads are compressed in your browser before they are sent, so you can drop in files of any size:

- **Images** are resized (longest side 2400 px) and converted to WebP.
- **Videos** are re-encoded to fit under 4 MB (longest side 1280 px, sound kept). Uploading a full brand film also
  creates its 8-second silent preview loop automatically. This plays through the video once in real time, so keep the
  tab open; it works in Chrome and Edge.
- **PDFs** are uploaded as they are (4 MB limit).

- **Locally** (`npm run dev`), Publish writes straight to `content/site.json` and `public/uploads/`.
- **On Vercel**, Publish commits those files to GitHub and Vercel redeploys automatically; the live site updates in about a minute.

Vercel environment variables (Project → Settings → Environment Variables):

| Variable | Value |
|---|---|
| `ADMIN_PASSWORD` | The admin password |
| `AUTH_SECRET` | 32+ random characters: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `GITHUB_TOKEN` | Fine-grained token for this repo only, permission **Contents: Read and write** |
| `GITHUB_REPO` | `RamyKhairy24/My-Portfolio-2.0` |
| `GITHUB_BRANCH` | `main` |

Without `GITHUB_TOKEN` the admin on Vercel opens in read-only mode.

## Updating the CV PDF

The **Download CV** button serves `public/Ramy-Khairy-CV.pdf`, which is exported from the `/cv` page:

```bash
npm run dev          # in one terminal
npm run cv:pdf       # in another; uses Edge or Chrome to print /cv to the PDF
```

Then commit the new PDF. (`/cv` itself is always up to date with the content.)

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run typecheck` | Type-check the project |
| `npm run cv:pdf` | Export `/cv` to `public/Ramy-Khairy-CV.pdf` |
