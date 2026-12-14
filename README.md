# Shekhar Singh Portfolio

The portfolio uses the Next.js App Router. The contact form is handled by a
server-side API route, stores submissions in Neon Postgres, and can send email
notifications through Resend.

## Development

```sh
npm install
npm run dev
```

## Backend setup

Copy `.env.example` to `.env.local` and set `DATABASE_URL`. To enable email
notifications, also set `RESEND_API_KEY`, `CONTACT_FROM_EMAIL`, and
`CONTACT_TO_EMAIL`. The sender address must be verified with Resend.

Apply the idempotent database schema:

```sh
npm run db:migrate
```

Run the app with `npm run dev`. For production, deploy as a Next.js Node.js
application (not a static export) with the same environment variables. Contact
submissions are limited to three per email address in a ten-minute window;
messages are still stored if email notifications are not configured or fail.

Run the validation tests with `npm test` and create a production build with
`npm run build`.

The App Router page renders `components/Portfolio.jsx`. Reusable page markup is
kept in `components/portfolio/`, while browser-only canvas effects and
interactions are isolated in `lib/portfolio/effects.js` and initialized through
a React effect. The implementation keeps listeners and animation frames cleaned
up when the component unmounts.
Particle paths are cached on resize, and cursor/spark motion is normalized to a
60 Hz reference so effect speed stays consistent across display refresh rates.
Selected Work uses scroll-synced golden-star reveals with consistent project pacing
on desktop and mobile.
