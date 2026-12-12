create table public.marketplace_admin_emails (
  email text primary key check (email = lower(email)),
  created_at timestamptz not null default now()
);
grant all on public.marketplace_admin_emails to service_role;
alter table public.marketplace_admin_emails enable row level security;
insert into public.marketplace_admin_emails (email) values ('birchlimitedllc@gmail.com');

create or replace function public.mp_claim_admin() returns boolean
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); ok boolean;
begin
  if uid is null then return false; end if;
  if public.has_role(uid, 'admin') then return true; end if;
  select exists (
    select 1 from auth.users u join public.marketplace_admin_emails a on a.email = lower(u.email)
    where u.id = uid and u.email_confirmed_at is not null
  ) into ok;
  if ok then
    insert into public.user_roles (user_id, role) values (uid, 'admin') on conflict do nothing;
  end if;
  return ok;
end $$;
revoke execute on function public.mp_claim_admin() from public, anon;
grant execute on function public.mp_claim_admin() to authenticated, service_role;