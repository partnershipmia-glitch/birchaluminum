alter table public.facilities
  add column categories text[] not null default '{}',
  add column address text,
  add column zip text,
  add column phone text,
  add column email text,
  add column size text,
  add column scrap_types text[] not null default '{}',
  add column capabilities text[] not null default '{}',
  add column alloys text,
  add column source_urls text[] not null default '{}',
  add column verified_at date,
  add column verification text not null default 'verified',
  add column epa_registry_id text,
  add column hidden boolean not null default false;

update public.facilities set
  verified_at = created_at::date,
  source_urls = array_remove(array[capacity_source_url, website], null),
  categories = case
    when kind = 'smelter' then array['large_smelter']
    when company in ('Sortera Technologies') then array['shredding_sorting']
    when company in ('Owl’s Head Alloys') then array['secondary_smelter','shredding_sorting']
    when name = 'Audubon Metals' then array['large_smelter','shredding_sorting']
    when company in ('Novelis','Hydro','Matalco','Constellium','Real Alloy','Koch Enterprises','Spectro Alloys') then array['large_smelter']
    else array['secondary_smelter'] end,
  size = case
    when kind = 'smelter' or company in ('Novelis','Hydro','Matalco','Constellium','Real Alloy','Koch Enterprises','Spectro Alloys') then 'large'
    else 'small' end,
  capabilities = case
    when company = 'Sortera Technologies' then array['Shredding & sorting']
    when company = 'Owl’s Head Alloys' or name = 'Audubon Metals' then array['Melting & alloying','Shredding & sorting']
    else array['Melting & alloying'] end,
  scrap_types = case
    when company in ('Novelis','Constellium') then array['Used beverage cans (UBC)']
    when company = 'Koch Enterprises' then array['Auto shred (Zorba / Twitch)']
    when company = 'Sortera Technologies' then array['Auto shred (Zorba / Twitch)']
    when company = 'Real Alloy' then array['Mixed aluminum scrap','Dross']
    when company in ('Hydro','Matalco','Service Center Metals') then array['Extrusion & post-consumer scrap']
    when kind = 'recycler' then array['Mixed aluminum scrap']
    else '{}'::text[] end;

alter table public.facilities drop constraint facilities_kind_check;
alter table public.facilities add constraint facilities_kind_check check (kind in ('smelter','recycler','other'));
alter table public.facilities add constraint facilities_size_check check (size is null or size in ('large','small'));
alter table public.facilities add constraint facilities_verification_check check (verification in ('verified','registry'));
create unique index facilities_epa_registry_id_key on public.facilities (epa_registry_id);

comment on column public.facilities.kind is 'Legacy two-way split used only for the capacity summaries; map categories live in categories[]. ''other'' = registry record outside the summaries.';

drop policy "read facilities" on public.facilities;
create policy "read facilities" on public.facilities for select using (not hidden);