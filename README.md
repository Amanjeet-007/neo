# Neo: projects showcase, learning paths + community room

Next.js 16 · Supabase · Clerk · Tailwind v4 · light/dark theme

## Setup

1. `npm install`
2. **Supabase**: create a project (one for dev, one for prod). Open the SQL editor and run `supabase/migrations/0001_init.sql`.
   It creates the tables, the RLS policies, realtime on `chat_messages`, and the public `project-media` storage bucket.
   Then run `supabase/migrations/0002_learn_progress.sql` (saved learning progress for signed-in learners).
   Then `0003_waitlist.sql` (the "Notify me" list), `0004_site_settings.sql` (the theme picked in Admin → Theme) and `0005_purchases.sql` (Premium purchases).
3. **Clerk**: create an application with Email enabled (code or password). Copy the keys.
4. Copy `.env.example` → `.env.development.local` (dev keys) and `.env.production.local` (prod keys).
   - `npm run dev` automatically uses the dev file. `npm run build` / `npm start` use the prod file.
   - On Vercel, set the same variables per environment.
5. Put your email in `ADMIN_EMAILS`. Alternatively, set `publicMetadata.role = "admin"` on your user in Clerk.
6. `npm run dev` → sign in → `/admin` → **New project**.

Code in lessons runs in the learner’s browser (Pyodide and Web Workers in `public/learn/`, loaded from the jsDelivr CDN). Nothing runs on our server.

Known issues and ideas for what to build next: [docs/ideas-and-issues.md](docs/ideas-and-issues.md).

## Routes

| Route | What |
|---|---|
| `/` | Hero, featured projects, all projects |
| `/learn` | Learning paths (AI & ML, DSA). Plan: [docs/learn-plan.md](docs/learn-plan.md) |
| `/learn/[track]` | Path overview, Python/JavaScript picker, syllabus with progress |
| `/learn/[track]/[variant]/[lesson]` | Lesson: key terms, runnable code, quiz, graded tasks |
| `/learn/me` | My learning: streak, activity calendar, progress per path. Guests: saved in the browser; signed in: synced to the account |
| `/projects?kind=extension` | Filterable list |
| `/projects/[slug]` | Cover, links, about, gallery, features, how-to-use, recent community mentions |
| `/projects/[slug]/plans` | Plans from `project_plans` (shows "Pro coming soon" while there are none) |
| `/community?project=slug` | One global realtime chatroom. `@slug` mentions, autocomplete, filter by project |
| `/admin` | Project CRUD, publish/unpublish, image upload. Chat moderation (pin/delete) happens inline in `/community` |

## Architecture

```
src/
  config/          env.ts (all env reads), site.ts
  lib/             supabase/public.ts (publishable key), supabase/admin.ts (secret key, server-only), utils, action-result
  components/      ui/ (Button, Field, Badge, Container), layout/ (header, footer, theme)
  modules/
    core/          BaseRepository (abstract class)
    auth/          AuthService → wraps Clerk (getViewer, requireUser, requireAdmin, guardAdminPage)
    projects/      types · schema (zod) · ProjectRepository · ProjectService · actions · components/
    chat/          types · mention.ts (pure, shared) · ChatRepository · ChatService · actions · components/
    plans/         types · PlanRepository · PlanService · components (future)
    media/         MediaService (Supabase Storage uploads) · actions
    learn/         catalog (tracks from src/content/learn) · code runners · progress store · lesson components
  content/learn/   Lesson MDX files and track.ts syllabi. How to write one: docs/learn-authoring.md
  app/             routes only: they call services, render module components
```

**Rule:** `Repository` = Supabase queries only. `Service` = validation and business rules.
`*.actions.ts` = auth check, then service call, then revalidate. Pages never touch Supabase directly.

**Security model:** the browser only has the publishable key, and RLS allows **read-only** access
(published projects, chat, active plans). Every write goes through a server action. Each action checks Clerk
first and then uses the secret key.

## Premium (Razorpay)

Locked lessons (`premium: true` in a track file) open for admins and for people with a paid purchase.
Plans and prices live in `src/config/pricing.ts`. Code: `src/modules/billing/`.

1. Run `supabase/migrations/0005_purchases.sql`.
2. In Razorpay, switch the Dashboard to **Test mode**, create API keys and set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` (see `.env.example`).
   With no keys the buttons say "Opening soon".
3. Webhook (so a payment still unlocks if the tab closes): Dashboard → Webhooks → URL `https://YOUR-DOMAIN/api/webhooks/razorpay`,
   event `payment.captured`, and the same secret as `RAZORPAY_WEBHOOK_SECRET`. On a local machine use a tunnel such as ngrok.
4. Test card (test mode only): see Razorpay's "Test card details" page. UPI test: `success@razorpay`.
5. Going live: complete Razorpay KYC, generate **live** keys, set them for Production on Vercel, and add the live webhook.

Flow: the signed-in user presses Buy → `startCheckoutAction` creates the order on the server (price from `pricing.ts`) →
Razorpay Checkout → `confirmPaymentAction` checks the signature with the key secret and marks the purchase paid.
The webhook does the same from Razorpay's side. Both are safe to run twice.

## Adding Pro / paid plans later (e.g. StepStack Pro)

1. Insert rows in `project_plans` (price in paise, `is_active = true`). The plans page picks them up automatically.
2. Add a `plan_subscriptions` table (user_id, plan_id, status, provider_ref, current_period_end).
3. In `modules/plans/`, add `checkout()` to `PlanService` (Razorpay order) and a webhook route at `app/api/webhooks/razorpay/route.ts`.
4. Add `hasAccess(userId, projectId)` to `PlanService`. Your extension or app can call an API route that uses it.

## Adding a new module

Create `src/modules/<name>/` with `types`, a `repository` class extending `BaseRepository`, a `service` class with a
factory, `actions`, and `components/`. Then add the route under `app/`. No other module needs changes.
