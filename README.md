# The Index of Unusual Habits

A collective archive of small human behaviours. An independent internet experiment by etc. etc. studio.

Next.js (App Router), TypeScript, Tailwind CSS, Motion (the current name of Framer Motion) and Supabase.

## Run it locally

```
npm install
cp .env.example .env.local   # set LOCAL_ADMIN_PASSWORD
npm run dev
```

With no Supabase values set, the site runs in **local mode**: the real migrations and seed run in an embedded Postgres stored in `.local-archive/`. A banner on every page says so. It is for development only and refuses to start on Vercel.

## Put it online

1. **Database.** Apply `supabase/migrations/` in order, then run `supabase/seed.sql` once.
2. **Environment.** Set these in Vercel. All are read on the server only.

   | Name | Value |
   |---|---|
   | `SUPABASE_URL` | Project URL |
   | `SUPABASE_PUBLISHABLE_KEY` | Publishable key (`sb_publishable_…`). Never the secret or service-role key |
   | `INDEX_SERVER_SECRET` | `openssl rand -hex 32` |
   | `SITE_URL` | The public address, for share previews and the sitemap |

3. **Open the archive for writing.** With the same secret in `.env.local`, run `npm run gate:sql` and run its output in the Supabase SQL editor. Until then visitors can read but not submit. Changing the secret means doing this again, and visitors will no longer be recognised as having acknowledged an entry.
4. **Create an administrator.** In Supabase, add a user under Authentication, then run:

   ```sql
   insert into public.admin_users (user_id) select id from auth.users where email = 'you@example.com';
   ```

   Turn off public sign-ups in the Auth settings. They give no access, but nothing here needs them.

## How it is put together

- `supabase/migrations/` holds the schema, row level security and every query, as SQL functions. The app calls them by name through one function, `rpc()` in `src/lib/archive/index.ts`.
- **Reads** run as the visitor under row level security. Pending and rejected records, reviewers' context, acknowledgements and reports are not granted to any public role.
- **Public writes** go through functions that require a token only this server can produce, so validation, spam checks and rate limits cannot be bypassed by calling the Supabase API directly.
- **Administration** requires a Supabase Auth session whose user is listed in `admin_users`. The database checks this on every call.
- **Archive numbers** are assigned at approval under a row lock. They are unique, have no gaps, and are never reused.
- Pages live in `src/app/archive` but are served at `/index`, because Next treats a route named "index" specially. See the rewrites in `next.config.ts`.

Supabase's security report lists the write and admin functions as callable `SECURITY DEFINER` functions. That is intended: each one makes its own check first.

## Checks

```
npm run typecheck && npm run lint
npm run build && npm run test:e2e
```

Set `CHROMIUM_PATH` to use an installed browser. The tests use a throwaway local database.

## Decisions the brief left open

- **The Observatory** (`/observatory`) shows live totals, the most acknowledged entries, classification counts and recurring tags.
- **The Familiarity Test** (`/familiarity`) offers twelve entries to recognise. It gives no personality result, and records acknowledgements only if asked.
- Image and audio attachments are not built. The brief lists Supabase Storage for later.
