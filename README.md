# Shekhar Singh Portfolio

The portfolio uses the Next.js App Router. The contact form is handled by a
server-side API route, stores submissions in MongoDB, and can send email
notifications through Resend.

## Development

```sh
npm install
npm run dev
```

## Backend setup

Copy `.env.example` to `.env.local` and set `MONGODB_URI` to your MongoDB
connection string. The database name defaults to `portfolio`; optionally set
`MONGODB_DB_NAME` to use another database. To enable email notifications, also
set `RESEND_API_KEY`, `CONTACT_FROM_EMAIL`, and
`CONTACT_TO_EMAIL`. The sender address must be verified with Resend.

Create the required indexes and initialize the default CMS content:

```sh
npm run db:migrate
```

The migration prepares MongoDB for a fresh deployment; it does not copy existing
records from a previous Postgres database. URL-encode special characters in the
MongoDB username or password before placing them in `MONGODB_URI`.

## Admin CMS

The admin panel is available at `/admin`; signed-out visitors are redirected to
`/admin/login`. Configure `ADMIN_EMAIL` and `ADMIN_SESSION_SECRET` in
`.env.local`. Generate a password hash in an interactive terminal with
`npm run admin:hash-password`, then copy its output into `ADMIN_PASSWORD_HASH`.
Generate the session secret with `openssl rand -hex 32`. Do not commit these
values.

The dashboard edits rotating hero headline pairs, introduction text, project
details/links and local thumbnail images, the About profile photo, skills,
contact and social links, footer copy, and search metadata. Images are
compressed and stored with the site content in MongoDB. The dashboard also
provides a protected inbox to review, mark read/unread, and delete contact
messages. Changes are stored in MongoDB and reflected by the public site on the
next request.

## Achievements

The public achievements section is populated from
`lib/portfolio/achievements-data.mjs` (it is separate from the admin CMS).
Add real entries to its `awards` array for hackathon results, competitions,
startup ventures, or other recognition. Each entry uses `category`, `event`,
`recognition`, `year`, `title`, `detail`, and an optional `href`. The first
entry is displayed as the featured story; later entries appear as cards.
Milestones, certifications, academic items, and community roles can be added
to their corresponding arrays in the same file. Leave arrays empty until you
have real details to publish.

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

## Project structure

- `app/` — Next.js routes, layouts, and API endpoints
- `components/portfolio/` — public portfolio UI and effects integration
- `components/admin/` — admin login and dashboard UI
- `lib/auth/` — admin session and authorization helpers
- `lib/db/` — database client
- `lib/content/` — CMS schema, validation, and content access
- `lib/portfolio/` — browser-only portfolio effects
- `scripts/` — migrations and credential helpers
- `tests/` — backend validation and authentication tests
