# Shekhar Singh Portfolio

The portfolio is built with Next.js App Router and exported as a static site.

## Development

```sh
npm install
npm run dev
```

## Production export

```sh
npm run build
```

The deployable static site is written to `out/`.

The App Router page renders `components/Portfolio.jsx`. Reusable page markup is
kept in `components/portfolio/`, while browser-only canvas effects and
interactions are isolated in `lib/portfolio/effects.js` and initialized through
a React effect. The implementation keeps listeners and animation frames cleaned
up when the component unmounts.
Particle paths are cached on resize, and cursor/spark motion is normalized to a
60 Hz reference so effect speed stays consistent across display refresh rates.
Selected Work uses scroll-synced golden-star reveals with consistent project pacing
on desktop and mobile.
