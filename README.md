# Website

Repository for FableFlight's website: https://fableflight.vercel.app

Plain HTML, CSS and JavaScript with [GSAP](https://gsap.com) (ScrollTrigger, SplitText) and [Lenis](https://lenis.darkroom.engineering) smooth scrolling. No build step.

## Structure

```
index.html            home: hero HUD, flights, world layers, v1.2.0, download
news.html             /news: release notes, release log, contributors
404.html              page not found (served by Vercel for unknown routes)
favicon.ico           launcher icon for browsers that ask for /favicon.ico
css/
  base.css            tokens, reset, nav, menu, buttons, footer
  home.css            home sections
  news.css            news page
js/
  core.js             Lenis and GSAP setup, in-page links, nav and menu
  home.js             hero HUD, pinned flights, data layer lens, downloads
  news.js             news entrance, animated release notes
  vendor/             gsap 3.15.1, ScrollTrigger, SplitText, lenis 1.3.30
assets/
  img/                photos as AVIF, WebP and JPEG at 960px and full size, og.jpg
  icons/              game launcher icon: favicon, nav logo, app icons
archive/              the original single-file build (not deployed)
vercel.json           clean URLs (/news), caching and security headers
```

Page scripts register with `FF.page(fn)` in `core.js`. Everything works as a static page without JavaScript, and motion is switched off for `prefers-reduced-motion`.

## Run locally

```sh
npx serve .
```

Then open http://localhost:3000. Use a server rather than opening the file directly: paths are root-relative and the terrain lens reads image pixels.

## Deploy to Vercel

```sh
npm i -g vercel
vercel link --project fableflight
vercel --prod
```

The project name decides the domain, so naming it `fableflight` gives `fableflight.vercel.app` if that name is free. You can also import the GitHub repo at vercel.com/new: choose the **Other** framework preset and leave the build command and output directory empty.
