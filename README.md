# ViVCASA

Multi-region residential real estate marketplace (rent & sale) built with **Next.js 15 (App Router, TypeScript)**, **Tailwind CSS v4**, **Drizzle ORM**, **MapLibre GL JS**, and **Supabase (PostgreSQL + PostGIS + Auth + Storage)**.

## What's Included (Phases 1–5 Complete)
- **Phase 1 (Foundation)**: Next.js App Router, editorial design theme, multi-region Drizzle schema (13 tables + PostGIS `geography(Point, 4326)`), Supabase Auth (Google OAuth + Email magic link/password), hardened RLS (0 security warnings), currency & area unit converters.
- **Phase 2 (Listings Core)**: 4-step listing wizard (`/list-property`), edit flow (`/list-property/[id]`), MapLibre pin picker + `/api/geocode`, direct signed Storage uploads (`/api/media/sign-upload`), Phone OTP verification card, auto-publish checklist, and owner dashboard (`/dashboard/listings`).
- **Phase 3 (Discovery & Maps)**: Split MapLibre + list `/explore` with PostGIS bounding-box queries (`/api/properties/search`), URL-synced filters, SEO city pages (`/explore/[country]/[city]`), SSR property detail pages (`/listings/[slug]`) with JSON-LD `RealEstateListing` schema, and saved/bookmarked homes (`/dashboard/saved`).
- **Phase 4 (Leads & Trust)**: Structured inquiries + tour requests + Resend email notifications, rate-limited phone/WhatsApp reveal (`/api/contact-reveal`), community reporting with auto-flagging after 3 distinct reporters, `/dashboard/inquiries`, and Admin moderation queues (`/admin`, `/admin/reports`, `/admin/agencies`).
- **Phase 5 (Launch Hardening)**: Exchange-rate refresh job (`/api/cron/exchange-rates`), dynamic `sitemap.xml`, `robots.txt`, security headers, Privacy & Terms pages, custom 404/error/loading states, and idempotent demo seed script (`scripts/seed-demo.ts`).

> Note: Existing workspace files `index.html` and `tutorials.html` are untouched.

## Local Setup (Windows PowerShell)

Node.js LTS, Git, and all npm packages are installed.

1. **Add your database password** in `.env.local` (replace `YOUR_DB_PASSWORD` from Supabase Dashboard → **Project Settings** → **Database**).
2. **Verify redirect URL** in Supabase Dashboard → **Authentication** → **URL Configuration**: `http://localhost:3000/auth/callback` (done).
3. **Run the dev server**:
   ```powershell
   npm.cmd run dev
   ```
   Open `http://localhost:3000` (health check: `http://localhost:3000/api/health`).
4. *(Optional)* **Sign up once** at `/login`, then seed 4 sample multi-region listings:
   ```powershell
   npm.cmd run db:seed
   ```

> If PowerShell blocks `npm.ps1`, use `npm.cmd` (or run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`).

## Verification Commands
```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run build
```

## Production Launch Checklist (Vercel)
1. Push this repo to GitHub and import it into Vercel (or deploy via the Vercel plugin).
2. Set environment variables in Vercel Project Settings:
   - `NEXT_PUBLIC_APP_URL` (your production domain, e.g. `https://vivcasa.com`)
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `DATABASE_URL` (Supabase Transaction Pooler URI)
   - `RESEND_API_KEY` and `EMAIL_FROM` (for inquiry notification emails)
   - `CRON_SECRET` (random 16+ char secret)
3. Add `https://your-domain.com/auth/callback` to Supabase Auth Redirect URLs.
4. Enable a Phone OTP SMS provider (Twilio, MessageBird, or Vonage) in Supabase Auth when ready for live phone verification.
5. For daily exchange-rate refreshes on Vercel, prefer a **Vercel Schedules** private function (`@vercel/schedules` + `handleSchedule` with `experimentalTriggers: [{ "type": "schedule/v1beta" }]`) or trigger `POST /api/cron/exchange-rates` with `Authorization: Bearer <CRON_SECRET>`.
6. Promote your first admin user in Supabase SQL Editor:
   ```sql
   update public.profiles set is_admin = true where email = 'you@example.com';
   ```
