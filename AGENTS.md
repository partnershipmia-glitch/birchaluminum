
- Industry Monitor data lives in database tables; facility capacity uses a nullable normalized annual-pound value plus a public source while preserving display wording. Why: extend without redesign and never estimate missing capacity.
- News refresh edge function is public but self-throttled to one run per ~5.5h with a DB lock. Why: safe pg_cron call without a secret.
- Scrap prices come from the `fetch-scrap-prices` edge function (cron-authenticated, one snapshot per day, auto-creates `MW-*` commodities, aborts without writing if the source page yields too few prices). Why: regular daily history for trend analysis and forecasting; a layout change must not corrupt it.
- UI reads current prices from the `commodity_latest` view and history per commodity; never load all `price_points` at once. Why: daily snapshots exceed the 1000-row API limit.
- Marketplace rules (approval before publishing, re-approval on material change, expiry, admin-only status changes, history) are enforced by database triggers and RLS, not the UI; listing expiry is derived from `expires_at`, no cron. Why: nothing may go public without an administrator even if the client is bypassed.
- Marketplace files live in the private `marketplace` bucket under `<user id>/…` and are shown through signed URLs; listing files become readable only via RLS on visible listings. Why: company documents must stay private.
- Admin rights are claimed through `mp_claim_admin()` from the private `marketplace_admin_emails` list. Why: the admin account may not exist yet when it is named.
