
- Industry Monitor data lives in database tables; facility capacity uses a nullable normalized annual-pound value plus a public source while preserving display wording. Why: extend without redesign and never estimate missing capacity.
- News refresh edge function is public but self-throttled to one run per ~5.5h with a DB lock. Why: safe pg_cron call without a secret.
- Scrap prices come from the `fetch-scrap-prices` edge function (cron-authenticated, one snapshot per day, auto-creates `MW-*` commodities, aborts without writing if the source page yields too few prices). Why: regular daily history for trend analysis and forecasting; a layout change must not corrupt it.
- UI reads current prices from the `commodity_latest` view and history per commodity; never load all `price_points` at once. Why: daily snapshots exceed the 1000-row API limit.
