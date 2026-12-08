# Supabase setup

1. **Create a project** at supabase.com (region close to Algeria, e.g. `eu-central-1` Frankfurt or `eu-west-3` Paris). Use a *new* project dedicated to the hotel.
2. **Apply the schema** — either:
   * Supabase CLI: `npx supabase login`, `npx supabase link --project-ref <ref>`, `npx supabase db push`; or
   * SQL editor: run, in order, the files in `supabase/migrations/`.
3. **Load initial content**: run `supabase/seed.sql` in the SQL editor (once). It inserts the two historical room types, restaurant categories, gallery categories and settings — all prices flagged *unverified*.
4. **Keys**: Project Settings → API → copy `URL` and `anon` key into `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Optionally copy the `service_role` key into `SUPABASE_SERVICE_ROLE_KEY` (server only — never `NEXT_PUBLIC_`).
5. **Auth**: Authentication → Providers → keep *Email* enabled; **disable "Allow new users to sign up"** (accounts are created by an administrator). Authentication → URL configuration → Site URL = your domain.
6. **Create the first administrator**:
   * Authentication → Users → *Add user* (email + password, "Auto confirm").
   * SQL editor:
     ```sql
     insert into public.admins (user_id, email, role)
     select id, email, 'admin' from auth.users where email = 'direction@your-domain.dz';
     ```
   * Further team members: create the user in Authentication, then add them from **Dashboard → Paramètres → Équipe** (role `admin` or `staff`).
7. **Storage**: the migration creates the public bucket `media` (read: everyone, write: admins). Uploaded images are compressed to WebP in the browser (≤ 2400 px) before upload.

## Verifying RLS locally

`npm run test:db` creates a throw-away database on a local Postgres (uses `PGHOST`/`PGPORT`/`PGUSER`), loads a minimal stub of Supabase's `auth`/`storage` schemas, applies migrations + seed and runs `supabase/tests/10_rls_tests.sql` (26 assertions: anonymous insert limits, past dates, inactive rooms, staff vs admin rights, private settings, audit trail…).
