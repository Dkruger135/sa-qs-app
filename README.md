# QSi Construction Estimator

QSi is a South African residential construction estimating prototype built
with React and Vite. Its local demo remains available until cloud credentials
are configured.

## Spreadsheet dependency

Spreadsheet import/export uses SheetJS 0.20.3 from the official SheetJS CDN.
The `xlsx` package on the npm registry is outdated; keep the pinned official
tarball URL in `package.json` rather than reverting to the registry release.
ExcelJS was removed because the app did not use it.

## Local prototype

```sh
npm install
npm run dev
```

Without Supabase environment variables, the sign-in and role selection are
prototype-only. They do not authenticate users or protect account data.

## Configure Supabase authentication and data

1. Create a Supabase project and enable email/password authentication. Set the
   allowed site URL and redirect URLs to your deployed app URL.
2. Apply
   [`supabase/migrations/202612130001_secure_app_foundation.sql`](./supabase/migrations/202612130001_secure_app_foundation.sql)
   in the Supabase SQL Editor (or with the Supabase CLI).
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to the local
   `.env.local` file and your Vercel project. These are the browser project URL
   and publishable/anon key; never put the service-role key in a `VITE_`
   variable.
4. New accounts are always created with the `homeowner` role. Builder and
   Quantity Surveyor role requests are recorded but do not grant access.
   Approve a request in the Supabase SQL Editor after verifying the person:

   ```sql
   update public.profiles
   set role = 'builder'
   where id = (select id from auth.users where email = 'verified@example.com');
   ```

   Use `quantity-surveyor` for the QS role. Profile rows cannot be changed by
   users through the app.
5. Regional management percentages are shared by all authenticated users.
   Builders and Quantity Surveyors can enter/update them; homeowners can read
   them. Keep source and verification date current. Empty rates are not
   invented or included in estimates.

## Configure private plan analysis

Plan analysis is optional and disabled by default.

1. Deploy the app as a Vercel project. For local serverless testing, use
   `npx vercel dev` rather than `npm run dev`; the Vite server does not run
   `/api/read-plan`. Vercel Git integration requires a Git repository; this
   workspace currently has none, so connect one or deploy with the Vercel CLI.
2. In Vercel project settings, add these **server-only** environment
   variables:
   - `SUPABASE_URL` — the project URL.
   - `SUPABASE_SERVICE_ROLE_KEY` — the Supabase service-role/secret key.
   - `GEMINI_API_KEY` — a Google Gemini API key.
   - `GEMINI_MODEL` — a model identifier currently enabled for your Gemini API
     project.
3. Set `VITE_PLAN_ANALYSIS_ENABLED=true` only after the Vercel endpoint and
   server variables are configured. Also set the two `VITE_SUPABASE_*`
   variables for the browser.
4. Deploy/rebuild after changing environment variables.

Builder and Quantity Surveyor users must explicitly consent before an upload.
The app uploads PDFs to a private per-user Supabase Storage folder, checks
account role and a five-analysis daily limit in the Vercel function, and sends
the drawing to Gemini. The function attempts to delete both the Supabase
upload and temporary Gemini file after processing; a cleanup failure is
reported. Google documents that Files API uploads may otherwise be retained
for up to 48 hours. Do not upload confidential plans unless the owner has
approved the service and its data terms.

Extracted take-off lines are draft suggestions, not certified QS quantities,
rates, engineering advice, or confirmation of NHBRC/building-code compliance.
Review every quantity, page reference, assumption, and missing specification
against the current coordinated drawings and applicable South African
standards before using it in a quote or build. AI analysis cannot be 100%
accurate.

## Current cloud-data scope

Authentication, user roles, private plan uploads, plan-analysis usage limits,
and shared regional management-rate provenance use Supabase. Estimate inputs,
BOQ edits, plan-analysis results, and uploaded `File` objects are not yet saved
as reusable cloud projects; they remain in the current browser session.
