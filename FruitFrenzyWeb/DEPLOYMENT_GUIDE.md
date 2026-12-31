# FRUIT FRENZY WEB — Deployment Guide

Deploy **FRUIT FRENZY WEB** to any static hosting provider in minutes. The entire production bundle is static HTML/JS/CSS + compressed WebP sprites (`248 KB`) + original WAV audio (`1.59 MB`).

---

## Option 1: Netlify (Recommended)

1. Push the repository to GitHub.
2. Log in to [Netlify](https://app.netlify.com) and choose **Add new site → Import an existing project**.
3. Set:
   - **Base directory:** `FruitFrenzyWeb`
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
4. `netlify.toml` is already configured with immutable asset caching, `no-cache` for the Service Worker, and SPA redirects.
5. Click **Deploy site**.

### Netlify CLI Deploy (Instant)
```bash
cd FruitFrenzyWeb
npm install
npm run build
npx netlify-cli deploy --prod --dir=dist
```

---

## Option 2: Vercel

1. Import the GitHub repo in Vercel.
2. Set **Root Directory** to `FruitFrenzyWeb`.
3. Vercel auto-detects **Vite** (`npm run build`, output `dist`) and applies `vercel.json` headers.

---

## Option 3: GitHub Pages

```bash
cd FruitFrenzyWeb
npm install
npm run build
```
Publish the generated `FruitFrenzyWeb/dist/` folder using GitHub Actions (`actions/deploy-pages`) or `gh-pages`. Because `vite.config.ts` uses `base: './'`, all sprite, audio, icon, and Service Worker URLs resolve cleanly under both root domains and repository subpaths!

---

## Option 4: Local Production Preview

```bash
cd FruitFrenzyWeb
npm install
npm run build
npm run preview
```
Visit `http://localhost:4173` on desktop — or use `--host` to open the live build on your iPhone, iPad, or Android device over local Wi-Fi.

---

## PWA & Offline Verification

- Production builds automatically register `./sw.js`.
- Core HTML, icons, all 60 WebP sprites, and audio cache cleanly after the first visit so the game remains playable offline.
- Requires **HTTPS** in production (automatically provided by Netlify, Vercel, Cloudflare Pages, and GitHub Pages).
