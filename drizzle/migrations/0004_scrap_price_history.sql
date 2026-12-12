alter table public.commodities add column if not exists source_url text;

create index if not exists price_points_commodity_recorded_idx on public.price_points (commodity_id, recorded_at desc);

create or replace view public.commodity_latest with (security_invoker = on) as
select commodity_id, price, recorded_at, prev_price
from (
  select commodity_id, price, recorded_at,
         lag(price) over (partition by commodity_id order by recorded_at) as prev_price,
         row_number() over (partition by commodity_id order by recorded_at desc) as rn
  from public.price_points
) t
where rn = 1;

grant select on public.commodity_latest to anon, authenticated;