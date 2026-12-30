# MessFinder

Mess discovery and daily menu management for a college-area mess network.

## Setup

1. Install Node 20 or newer.
2. Create a Supabase project.
3. Copy `.env.example` to `.env` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (or the legacy `VITE_SUPABASE_ANON_KEY`).
4. Run `npm install`.
5. Apply the four SQL files in `supabase/migrations` in filename order in the Supabase SQL editor or through the Supabase CLI. They create the schema, publication timestamps, daily menu fields, and admin-controlled special-menu visibility. No demo stalls are inserted.
6. Configure Supabase Auth email and optional phone providers.
7. Deploy `supabase/functions/create-owner` with `supabase functions deploy create-owner`.
8. Run `npm run dev`.

## Create the first Super Admin

The demo credentials only work without Supabase. For a Supabase-backed project, create the first admin once:

1. In Supabase Dashboard, open **Authentication → Users → Add user**. Create the account with the email and password the admin will use to sign in, and confirm the email if required.
2. Copy the new user's UUID, then run this in **SQL Editor**, replacing the placeholders:

```sql
insert into public.profiles (id, user_id, full_name, role, email, is_active)
values ('AUTH-USER-UUID', 'ADMIN-001', 'Admin Name', 'super_admin', 'admin@example.com', true);
```

3. Sign in at `/admin/login`. The app routes the account to the admin dashboard based on its `profiles.role`.

After the first Super Admin is created, admin-only actions can use the existing dashboard and secure Edge Function. Never put the Supabase service-role key in `.env` or frontend code.

## Production

Run `npm run build`. Deploy `dist` to Cloudflare Pages and set the two `VITE_SUPABASE_*` variables in the Pages project. Configure an SPA fallback so application routes return `index.html`.

The frontend never contains or requests the Supabase service-role key. Administrative owner provisioning is handled only by the Edge Function.
