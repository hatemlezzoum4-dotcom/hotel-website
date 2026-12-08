# Hôtel El Sahel — Douéra

Site public multilingue (FR · AR · EN) avec expérience 3D, système de **demandes** de réservation et tableau de bord d'administration.
Public multilingual website with a real-time 3D hero, a booking-*request* system and an admin dashboard.

| | |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack), React 19, TypeScript |
| UI | Tailwind CSS v4, GSAP + ScrollTrigger, Lenis |
| 3D | three.js, React Three Fiber, Drei (procedural scene — no downloaded assets) |
| Data / Auth / Files | Supabase (Postgres + RLS, Auth, Storage) |
| Hosting | Hostinger (Node.js web app or VPS) — see [docs/DEPLOYMENT-HOSTINGER.md](docs/DEPLOYMENT-HOSTINGER.md) |

## Architecture

```
src/
  proxy.ts                      locale redirect, admin session refresh + guard (Next 16 "proxy" = middleware)
  app/[locale]/(site)/          public pages: home, chambres, chambres/[slug], restaurant, galerie,
                                a-propos, contact, reservation
  app/[locale]/admin/           login + (panel)/ dashboard: overview, reservations, messages,
                                chambres, restaurant, galerie, contenu, parametres
  app/actions/public.ts         server actions: submitBooking, submitContact (zod, honeypot, rate limit)
  app/actions/admin.ts          server actions for every dashboard write (role-checked, RLS-enforced)
  app/sitemap.ts, robots.ts, opengraph-image.tsx, icon.svg
  components/site/              Nav, Footer, Hero, RoomShowcase, Gallery, BookingForm, …
  components/three/             HeroScene (R3F), RoomViewers (360° panorama / glTF model)
  components/admin/             dashboard UI (forms, uploader with WebP compression, hotspot editor…)
  lib/i18n/                     fr (default) / ar (RTL) / en dictionaries, formatting helpers
  lib/data.ts                   cached content loader (ISR 5 min, invalidated on every admin save)
  lib/validation.ts             shared client/server schemas, booking reference generator
  lib/notify.ts                 SMTP e-mail + webhook notifications
supabase/
  migrations/                   schema, RLS policies, audit trigger, storage bucket
  seed.sql                      initial content (historical values flagged "unverified")
  tests/                        RLS test-suite (plain SQL, runs on any Postgres 15+)
```

Key decisions

* **Public pages are static + ISR** (fast on shared hosting); every dashboard save calls `revalidateTag`/`revalidatePath`, so changes appear immediately.
* **The site works without Supabase configured**: it falls back to the seed content and the booking form explains that online requests are not yet active (no fake success).
* **A booking is a request**, never a confirmed reservation. Statuses: `pending → confirmed | rejected | cancelled`; every change is logged in `booking_events` (who / when / which fields).
* **Security**: RLS on every table; anonymous visitors can only *insert* pending requests/messages and read published content. The service-role key is optional and only used server-side. Dashboard roles: `admin` (everything) and `staff` (bookings & messages).
* **3D**: the WebGL scene is mounted after first paint, paused off-screen, uses quality tiers (low/medium/high, auto-degrading via `PerformanceMonitor`), and is replaced by a static poster when WebGL is unavailable or `prefers-reduced-motion` is set. Room 360° and 3D tabs only appear when a real panorama / `.glb` model has been uploaded — photos are never presented as 3D.
* **Honesty rules**: historical prices are shown as "indicative"; phone/e-mail are not published in structured data until marked verified; facilities/amenities/feature badges only show when an admin enables and verifies them; missing photos display a labelled placeholder ("Photographie à venir").

## Getting started

```bash
cp .env.example .env.local      # fill in Supabase URL + anon key (optional for a first look)
npm install
npm run dev                     # http://localhost:3000 → redirects to /fr
```

Supabase setup (first time) — see [docs/SUPABASE.md](docs/SUPABASE.md).

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | development server |
| `npm run build` | production build + assemble `.next/standalone` (static files copied in) |
| `npm start` | run the standalone server (`PORT`, `HOSTNAME` env vars) |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript |
| `npm run test:unit` | validation & reference-generation unit tests (Node test runner) |
| `npm run test:db` | applies migrations + seed to a temporary Postgres DB and runs the RLS tests (needs `psql`/`createdb`) |
| `npm run test:e2e` | Playwright checks against a running server (`BASE_URL=http://127.0.0.1:3000`) |
| `npm run photos:extract-legacy` | extracts the photos embedded in the old concept file into `legacy-photos/` **for review only** |

## Content still needed from the hotel

See [docs/CONTENT-CHECKLIST.md](docs/CONTENT-CHECKLIST.md). Everything listed there is editable from the dashboard — no code change needed.
