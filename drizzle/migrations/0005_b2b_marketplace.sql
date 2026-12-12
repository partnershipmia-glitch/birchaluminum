-- settings
create table public.marketplace_settings (
  id boolean primary key default true check (id),
  listing_days integer not null default 30 check (listing_days between 1 and 365),
  updated_at timestamptz not null default now()
);
grant select on public.marketplace_settings to anon, authenticated;
grant update on public.marketplace_settings to authenticated;
grant all on public.marketplace_settings to service_role;
alter table public.marketplace_settings enable row level security;
create policy "read marketplace settings" on public.marketplace_settings for select to anon, authenticated using (true);
create policy "admin update marketplace settings" on public.marketplace_settings for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
insert into public.marketplace_settings (id) values (true);

-- companies
create table public.marketplace_companies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  legal_name text not null check (char_length(legal_name) between 2 and 200),
  address text not null check (char_length(address) between 3 and 300),
  city text not null check (char_length(city) between 2 and 100),
  state text not null check (state ~ '^[A-Z]{2}$'),
  zip text not null check (zip ~ '^[0-9]{5}(-[0-9]{4})?$'),
  website text check (website is null or char_length(website) <= 300),
  business_email text not null check (char_length(business_email) between 5 and 255),
  contact_name text not null check (char_length(contact_name) between 2 and 120),
  phone text not null check (char_length(phone) between 7 and 30),
  us_basis text not null default 'registered' check (us_basis in ('registered','operating','facility')),
  status text not null default 'pending' check (status in ('pending','info_requested','approved','rejected','suspended')),
  admin_note text,
  phone_confirmed boolean not null default false,
  registry_confirmed boolean not null default false,
  reviewed_at timestamptz,
  reviewed_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index marketplace_companies_status_idx on public.marketplace_companies (status, created_at desc);
grant select, insert, update, delete on public.marketplace_companies to authenticated;
grant all on public.marketplace_companies to service_role;
alter table public.marketplace_companies enable row level security;
create policy "company read own or admin" on public.marketplace_companies for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "company insert own" on public.marketplace_companies for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "company update own or admin" on public.marketplace_companies for update to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')))
  with check (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "company delete admin" on public.marketplace_companies for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

-- listings
create table public.marketplace_listings (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.marketplace_companies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('buy','sell')),
  material text not null check (material in ('scrap','ingot','sow')),
  alloy text check (alloy is null or char_length(alloy) <= 80),
  specs text check (specs is null or char_length(specs) <= 2000),
  quantity_lb numeric not null check (quantity_lb > 0),
  price_per_lb numeric check (price_per_lb is null or price_per_lb >= 0),
  city text not null check (char_length(city) between 2 and 100),
  state text not null check (state ~ '^[A-Z]{2}$'),
  delivery_terms text check (delivery_terms is null or char_length(delivery_terms) <= 300),
  availability text check (availability is null or char_length(availability) <= 200),
  contact_email text not null check (char_length(contact_email) between 5 and 255),
  status text not null default 'pending' check (status in ('pending','published','rejected','closed','suspended')),
  admin_note text,
  revision integer not null default 0,
  expires_at timestamptz,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index marketplace_listings_public_idx on public.marketplace_listings (status, expires_at desc);
create index marketplace_listings_user_idx on public.marketplace_listings (user_id, created_at desc);
create index marketplace_listings_company_idx on public.marketplace_listings (company_id);
grant select on public.marketplace_listings to anon;
grant select, insert, update, delete on public.marketplace_listings to authenticated;
grant all on public.marketplace_listings to service_role;
alter table public.marketplace_listings enable row level security;
create policy "listing public read" on public.marketplace_listings for select to anon
  using (status = 'published' and expires_at > now());
create policy "listing read" on public.marketplace_listings for select to authenticated
  using ((status = 'published' and expires_at > now()) or user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "listing insert own" on public.marketplace_listings for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "listing update own or admin" on public.marketplace_listings for update to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')))
  with check (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "listing delete admin" on public.marketplace_listings for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

-- listing files (photos, documents)
create table public.marketplace_listing_files (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.marketplace_listings(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  path text not null unique,
  name text not null check (char_length(name) <= 200),
  kind text not null check (kind in ('photo','document')),
  created_at timestamptz not null default now()
);
create index marketplace_listing_files_listing_idx on public.marketplace_listing_files (listing_id);
create index marketplace_listing_files_user_idx on public.marketplace_listing_files (user_id);
grant select on public.marketplace_listing_files to anon;
grant select, insert, delete on public.marketplace_listing_files to authenticated;
grant all on public.marketplace_listing_files to service_role;
alter table public.marketplace_listing_files enable row level security;
create policy "listing files follow listing" on public.marketplace_listing_files for select to anon, authenticated
  using (listing_id in (select id from public.marketplace_listings));
create policy "listing files insert own" on public.marketplace_listing_files for insert to authenticated
  with check (user_id = (select auth.uid()) and listing_id in (select id from public.marketplace_listings where user_id = (select auth.uid())));
create policy "listing files delete own or admin" on public.marketplace_listing_files for delete to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

-- company supporting documents (private)
create table public.marketplace_company_files (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.marketplace_companies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  path text not null unique,
  name text not null check (char_length(name) <= 200),
  created_at timestamptz not null default now()
);
create index marketplace_company_files_company_idx on public.marketplace_company_files (company_id);
create index marketplace_company_files_user_idx on public.marketplace_company_files (user_id);
grant select, insert, delete on public.marketplace_company_files to authenticated;
grant all on public.marketplace_company_files to service_role;
alter table public.marketplace_company_files enable row level security;
create policy "company files read own or admin" on public.marketplace_company_files for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "company files insert own" on public.marketplace_company_files for insert to authenticated
  with check (user_id = (select auth.uid()) and company_id in (select id from public.marketplace_companies where user_id = (select auth.uid())));
create policy "company files delete own or admin" on public.marketplace_company_files for delete to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

-- automated verification results (admin only)
create table public.marketplace_verifications (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.marketplace_companies(id) on delete cascade,
  checks jsonb not null default '{}'::jsonb,
  flags text[] not null default '{}',
  created_at timestamptz not null default now()
);
create index marketplace_verifications_company_idx on public.marketplace_verifications (company_id, created_at desc);
grant select on public.marketplace_verifications to authenticated;
grant all on public.marketplace_verifications to service_role;
alter table public.marketplace_verifications enable row level security;
create policy "verifications admin read" on public.marketplace_verifications for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

-- reports of suspicious listings
create table public.marketplace_reports (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.marketplace_listings(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (char_length(reason) between 5 and 1000),
  status text not null default 'open' check (status in ('open','resolved')),
  created_at timestamptz not null default now(),
  unique (listing_id, user_id)
);
create index marketplace_reports_user_idx on public.marketplace_reports (user_id);
create index marketplace_reports_status_idx on public.marketplace_reports (status, created_at desc);
grant select, insert, update on public.marketplace_reports to authenticated;
grant all on public.marketplace_reports to service_role;
alter table public.marketplace_reports enable row level security;
create policy "reports read own or admin" on public.marketplace_reports for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "reports insert own" on public.marketplace_reports for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'open');
create policy "reports admin update" on public.marketplace_reports for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));

-- history (admin only, written by triggers)
create table public.marketplace_events (
  id uuid primary key default gen_random_uuid(),
  entity text not null check (entity in ('company','listing')),
  entity_id uuid not null,
  company_id uuid,
  action text not null,
  detail jsonb not null default '{}'::jsonb,
  actor_id uuid,
  created_at timestamptz not null default now()
);
create index marketplace_events_created_idx on public.marketplace_events (created_at desc);
create index marketplace_events_entity_idx on public.marketplace_events (entity, entity_id);
grant select on public.marketplace_events to authenticated;
grant all on public.marketplace_events to service_role;
alter table public.marketplace_events enable row level security;
create policy "events admin read" on public.marketplace_events for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

-- company rules
create or replace function public.mp_company_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare priv boolean := auth.uid() is null or public.has_role(auth.uid(), 'admin');
begin
  if tg_op = 'INSERT' then
    if not priv then
      new.status := 'pending'; new.admin_note := null; new.reviewed_at := null; new.reviewed_by := null;
      new.phone_confirmed := false; new.registry_confirmed := false;
    end if;
    return new;
  end if;
  if not priv then
    new.user_id := old.user_id; new.admin_note := old.admin_note;
    new.reviewed_at := old.reviewed_at; new.reviewed_by := old.reviewed_by;
    new.phone_confirmed := old.phone_confirmed and new.phone = old.phone;
    new.registry_confirmed := old.registry_confirmed and new.legal_name = old.legal_name and new.state = old.state;
    if (new.legal_name, new.address, new.city, new.state, new.zip, new.website, new.business_email, new.contact_name, new.phone, new.us_basis)
       is distinct from (old.legal_name, old.address, old.city, old.state, old.zip, old.website, old.business_email, old.contact_name, old.phone, old.us_basis) then
      new.status := case when old.status = 'suspended' then 'suspended' else 'pending' end;
    elsif new.status = 'pending' and old.status in ('info_requested', 'rejected') then
      new.status := 'pending';
    else
      new.status := old.status;
    end if;
  elsif new.status is distinct from old.status then
    new.reviewed_at := now(); new.reviewed_by := auth.uid();
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger mp_company_guard before insert or update on public.marketplace_companies
  for each row execute function public.mp_company_guard();

create or replace function public.mp_company_log() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into public.marketplace_events (entity, entity_id, company_id, action, detail, actor_id)
    values ('company', new.id, new.id, 'submitted', jsonb_build_object('legal_name', new.legal_name), auth.uid());
  elsif new.status is distinct from old.status then
    insert into public.marketplace_events (entity, entity_id, company_id, action, detail, actor_id)
    values ('company', new.id, new.id, 'status:' || new.status, jsonb_build_object('from', old.status, 'note', new.admin_note), auth.uid());
    if new.status in ('suspended', 'rejected') then
      update public.marketplace_listings set status = 'suspended', admin_note = 'Business account ' || new.status
      where company_id = new.id and status in ('published', 'pending');
    end if;
  else
    insert into public.marketplace_events (entity, entity_id, company_id, action, detail, actor_id)
    values ('company', new.id, new.id, 'edited', jsonb_build_object('phone_confirmed', new.phone_confirmed, 'registry_confirmed', new.registry_confirmed), auth.uid());
  end if;
  return null;
end $$;
create trigger mp_company_log after insert or update on public.marketplace_companies
  for each row execute function public.mp_company_log();

-- listing rules: nothing is published without an administrator
create or replace function public.mp_listing_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  priv boolean := auth.uid() is null or public.has_role(auth.uid(), 'admin');
  days integer := coalesce((select listing_days from public.marketplace_settings limit 1), 30);
  approved boolean;
  changed boolean;
begin
  if not priv then
    approved := exists (select 1 from public.marketplace_companies c
                        where c.id = new.company_id and c.user_id = auth.uid() and c.status = 'approved');
  end if;
  if tg_op = 'INSERT' then
    if not priv then
      if not approved then raise exception 'Your business must be approved before you can post listings.'; end if;
      new.status := 'pending'; new.expires_at := null; new.published_at := null; new.admin_note := null; new.revision := 0;
    elsif new.status = 'published' then
      new.published_at := now(); new.expires_at := now() + make_interval(days => days);
    end if;
    return new;
  end if;
  if not priv then
    if old.status = 'suspended' then raise exception 'This listing is suspended.'; end if;
    new.user_id := old.user_id; new.company_id := old.company_id;
    new.published_at := old.published_at; new.admin_note := old.admin_note;
    changed := (new.type, new.material, new.alloy, new.specs, new.quantity_lb, new.price_per_lb, new.city, new.state, new.delivery_terms, new.availability, new.contact_email, new.revision)
      is distinct from (old.type, old.material, old.alloy, old.specs, old.quantity_lb, old.price_per_lb, old.city, old.state, old.delivery_terms, old.availability, old.contact_email, old.revision);
    if new.status = 'closed' and not changed then
      new.expires_at := old.expires_at;
    elsif changed or old.status <> 'published' or old.expires_at <= now() then
      if not approved then raise exception 'Your business must be approved before you can post listings.'; end if;
      new.status := 'pending'; new.expires_at := old.expires_at;
    else
      new.status := 'published';
      new.expires_at := least(coalesce(new.expires_at, old.expires_at), now() + make_interval(days => days));
    end if;
  elsif new.status = 'published' and old.status <> 'published' then
    new.published_at := now(); new.expires_at := now() + make_interval(days => days);
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger mp_listing_guard before insert or update on public.marketplace_listings
  for each row execute function public.mp_listing_guard();

create or replace function public.mp_listing_log() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into public.marketplace_events (entity, entity_id, company_id, action, detail, actor_id)
    values ('listing', new.id, new.company_id, 'submitted', jsonb_build_object('type', new.type, 'material', new.material, 'alloy', new.alloy, 'quantity_lb', new.quantity_lb, 'price_per_lb', new.price_per_lb), auth.uid());
  elsif new.status is distinct from old.status then
    insert into public.marketplace_events (entity, entity_id, company_id, action, detail, actor_id)
    values ('listing', new.id, new.company_id, 'status:' || new.status, jsonb_build_object('from', old.status, 'note', new.admin_note), auth.uid());
  elsif new.expires_at is distinct from old.expires_at then
    insert into public.marketplace_events (entity, entity_id, company_id, action, detail, actor_id)
    values ('listing', new.id, new.company_id, 'renewed', jsonb_build_object('expires_at', new.expires_at), auth.uid());
  end if;
  return null;
end $$;
create trigger mp_listing_log after insert or update on public.marketplace_listings
  for each row execute function public.mp_listing_log();

-- adding or removing photos/documents on a live listing is a material change
create or replace function public.mp_listing_file_bump() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.has_role(auth.uid(), 'admin') then
    update public.marketplace_listings set revision = revision + 1
    where id = coalesce(new.listing_id, old.listing_id) and status = 'published';
  end if;
  return null;
end $$;
create trigger mp_listing_file_bump after insert or delete on public.marketplace_listing_files
  for each row execute function public.mp_listing_file_bump();

-- file storage: each user's folder is their own; listing files become readable once the listing is visible
create policy "marketplace files owner read" on storage.objects for select to authenticated
  using (bucket_id = 'marketplace' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.has_role((select auth.uid()), 'admin'))));
create policy "marketplace files owner upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'marketplace' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "marketplace files owner delete" on storage.objects for delete to authenticated
  using (bucket_id = 'marketplace' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.has_role((select auth.uid()), 'admin'))));
create policy "marketplace listing files public read" on storage.objects for select to anon, authenticated
  using (bucket_id = 'marketplace' and name in (select path from public.marketplace_listing_files));