# Music.io

Where every emotion finds its sound. Music.io is a free, full-stack music streaming app built with
Next.js, TypeScript and PostgreSQL.

## Features

- **Music player:** full-length songs from the Jamendo catalog that keep playing while you move between
  pages. Queue, shuffle, repeat, seek, volume, lock-screen and media-key controls, keyboard shortcuts.
- **Browse and search:** popular songs, moods, albums and artists; search updates as you type.
- **Library:** liked songs, playlists (create, edit, reorder, share publicly), listening history.
- **Uploads:** upload your own songs and covers; they play, like and go into playlists like any song.
- **Audio visualizer:** live frequency bars and waveform in the player bar and on Now Playing.
- **Listen Together:** open a room, share the code, and everyone hears the same song at the same time.
- **Demo login:** one click, no sign-up.

See the [design spec](docs/superpowers/specs/2026-11-05-music-io-nextjs-design.md) for the architecture
and decisions. The AI playlist generator is planned for later.

## Stack

| Area | Technology |
|---|---|
| Framework | Next.js 16 (App Router, Cache Components) + TypeScript (strict) |
| Styling | Tailwind CSS 4 with the music.io palette |
| Database | PostgreSQL (Docker locally, Neon in production) + Prisma 7 |
| Login | Auth.js: one-click demo account, optional GitHub and Google |
| Validation | Zod |
| Player state | Zustand |
| Music catalog | Jamendo API |
| Uploads | UploadThing |
| Real-time rooms | Ably |
| Tests | Vitest + Testing Library, Playwright + axe |
| CI | GitHub Actions: lint, typecheck, unit tests, migrations, build, browser tests |

Every service has a free plan. Nothing in this project needs a paid account.

## Run it locally

Requirements: Node.js 22 and Docker.

```bash
npm install
cp .env.example .env          # then set AUTH_SECRET: openssl rand -base64 32
npm run db:up                 # starts Postgres on localhost:5433
npm run db:migrate            # creates the tables
npm run dev                   # http://localhost:3000
```

Open `/login` and click **Try the demo account**.

Three features need a free key in `.env`. Without one, that feature shows a "not set up yet" message
and everything else keeps working:

| Variable | Feature | Where to get it (free) |
|---|---|---|
| `JAMENDO_CLIENT_ID` | Music catalog | [devportal.jamendo.com](https://devportal.jamendo.com) |
| `UPLOADTHING_TOKEN` | Uploads | [uploadthing.com](https://uploadthing.com) |
| `ABLY_API_KEY` | Listen Together rooms | [ably.com](https://ably.com) |

To turn on GitHub or Google login, create an OAuth app and fill in the `AUTH_GITHUB_*` or
`AUTH_GOOGLE_*` values in `.env`. The callback URL is `http://localhost:3000/api/auth/callback/github`
(or `/google`).

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | Generate route types and run TypeScript |
| `npm test` | Unit and component tests |
| `npm run test:e2e` | Browser tests (run `npm run build` first) |
| `npm run db:up` | Start the local database |
| `npm run db:migrate` | Create and apply a migration |

## Deploy for free (Vercel + Neon)

1. Create a free database at [neon.tech](https://neon.tech) and copy its connection string.
2. Import the GitHub repo into [Vercel](https://vercel.com) (Hobby plan).
3. Add the environment variables: `DATABASE_URL`, `AUTH_SECRET`, `NEXT_PUBLIC_SITE_URL` (your Vercel URL),
   the three feature keys above, and OAuth values if you use them.
4. Set the build command to `npx prisma migrate deploy && npm run build`.

## Project structure

```
src/
  app/            routes: (marketing) home and about, login, (app) browse, search, album, artist,
                  library, playlist, upload, now-playing, rooms, room; api: auth, uploadthing,
                  ably-token, time
  features/
    catalog/      Jamendo client (Zod-checked), TrackDTO, track lists and cards
    player/       Zustand store, AudioEngine (the one <audio>), PlayerBar, queue, shortcuts
    library/      likes, playlists, history
    uploads/      UploadThing routes and upload form
    visualizer/   Web Audio graph and canvas visualizer
    rooms/        Listen Together: realtime client, clock sync, host and listener
  components/     shared UI and layout
  lib/            env checks, database client, action results
  auth.ts         Auth.js setup
prisma/           schema and migrations
tests/e2e/        Playwright browser tests
```

The original Create React App version is saved under the git tag `cra-legacy`.
