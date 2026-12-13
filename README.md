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

The App Router page renders `components/Portfolio.jsx`. Its browser-only canvas
effects and interactions are initialized from `lib/portfolio.js` in a React
effect, with listeners and animation frames cleaned up when the component unmounts.
Particle paths are cached on resize, and cursor/spark motion is normalized to a
60 Hz reference so effect speed stays consistent across display refresh rates.
Selected Work uses longer per-project scroll stages for a slower, more relaxed reveal.
