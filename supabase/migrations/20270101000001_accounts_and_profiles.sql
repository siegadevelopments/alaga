-- Caregiver accounts, family profiles and the append-only consent history.

create table public.accounts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 40),
  notice_version text not null,
  notice_accepted_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.accounts (user_id) on delete cascade,
  nickname text not null check (char_length(nickname) between 1 and 40),
  relation text not null check (relation in ('self', 'parent', 'grandparent', 'child', 'partner', 'sibling', 'other')),
  birth_year int not null check (birth_year between 1900 and 2200),
  created_at timestamptz not null default now()
);
create unique index one_self_profile on public.profiles (owner_id) where relation = 'self';

-- No foreign key: proof of consent outlives the profile and holds no name.
create table public.consent_records (
  id bigint generated always as identity primary key,
  profile_id uuid not null,
  kind text not null check (kind in ('self', 'adult', 'guardian')),
  outcome text not null check (outcome in ('granted', 'declined', 'withdrawn', 'voided')),
  notice_version text not null,
  created_at timestamptz not null default now()
);
create index consent_records_profile on public.consent_records (profile_id, id desc);

create function public.manila_year() returns int
language sql stable as $$ select extract(year from (now() at time zone 'Asia/Manila'))::int $$;

-- Which kind of consent a profile needs. The year someone turns 18 counts as adult.
create function public.consent_kind(relation text, birth_year int) returns text
language sql stable set search_path = '' as $$
  select case
    when relation = 'self' then 'self'
    when public.manila_year() - birth_year >= 18 then 'adult'
    else 'guardian'
  end
$$;

create function public.has_active_consent(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select c.outcome = 'granted' and c.kind = public.consent_kind(p.relation, p.birth_year)
    from public.profiles p
    join public.consent_records c on c.profile_id = p.id
    where p.id = target
    order by c.id desc
    limit 1
  ), false)
$$;

create function public.owns_profile(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = target and owner_id = auth.uid())
$$;

create function public.guard_profile_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.owner_id <> old.owner_id or new.id <> old.id then
    raise exception 'profile_cannot_be_moved';
  end if;
  if (old.relation = 'self') <> (new.relation = 'self') then
    raise exception 'self_profile_cannot_be_reassigned';
  end if;
  if public.consent_kind(old.relation, old.birth_year) <> public.consent_kind(new.relation, new.birth_year) then
    insert into public.consent_records (profile_id, kind, outcome, notice_version)
    select new.id, c.kind, 'voided', c.notice_version
    from public.consent_records c where c.profile_id = new.id
    order by c.id desc limit 1;
  end if;
  return new;
end $$;
create trigger guard_profile_change before update on public.profiles
for each row execute function public.guard_profile_change();

-- Accepting the first-use notice creates the account, the self profile and its consent together.
create function public.accept_notice(name text, born int, version text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  caregiver uuid := auth.uid();
  self_id uuid;
begin
  if caregiver is null then raise exception 'not_signed_in'; end if;
  if public.manila_year() - born < 18 then raise exception 'caregiver_must_be_adult'; end if;
  insert into public.accounts (user_id, display_name, notice_version) values (caregiver, name, version);
  insert into public.profiles (owner_id, nickname, relation, birth_year)
  values (caregiver, name, 'self', born) returning id into self_id;
  insert into public.consent_records (profile_id, kind, outcome, notice_version)
  values (self_id, 'self', 'granted', version);
end $$;

alter table public.accounts enable row level security;
alter table public.profiles enable row level security;
alter table public.consent_records enable row level security;

create policy accounts_read on public.accounts for select to authenticated using (user_id = auth.uid());
create policy profiles_read on public.profiles for select to authenticated using (owner_id = auth.uid());
create policy profiles_add on public.profiles for insert to authenticated
  with check (owner_id = auth.uid() and relation <> 'self');
create policy profiles_change on public.profiles for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy profiles_remove on public.profiles for delete to authenticated
  using (owner_id = auth.uid() and relation <> 'self');
create policy consent_read on public.consent_records for select to authenticated
  using (public.owns_profile(profile_id));

revoke all on public.accounts, public.profiles, public.consent_records from anon, authenticated;
grant select on public.accounts, public.consent_records to authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant all on public.accounts, public.profiles, public.consent_records to service_role;

revoke execute on all functions in schema public from public, anon;
grant execute on function public.accept_notice(text, int, text), public.owns_profile(uuid),
  public.has_active_consent(uuid), public.consent_kind(text, int), public.manila_year()
  to authenticated, service_role;
