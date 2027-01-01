-- Health records (consent required) and errands (not health records).

create table public.medicines (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  dose text not null default '' check (char_length(dose) <= 80),
  times time[] not null check (cardinality(times) between 1 and 12),
  start_date date not null,
  end_date date check (end_date >= start_date),
  supply_count int check (supply_count between 0 and 10000),
  supply_counted_at timestamptz,
  created_at timestamptz not null default now(),
  unique (id, profile_id),
  check ((supply_count is null) = (supply_counted_at is null))
);

create table public.checkups (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  due_at timestamptz not null,
  place text not null default '' check (char_length(place) <= 80),
  created_at timestamptz not null default now(),
  unique (id, profile_id)
);

create table public.health_marks (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  medicine_id uuid,
  checkup_id uuid,
  occurs_at timestamptz not null,
  marked_at timestamptz not null default now(),
  foreign key (medicine_id, profile_id) references public.medicines (id, profile_id) on delete cascade,
  foreign key (checkup_id, profile_id) references public.checkups (id, profile_id) on delete cascade,
  check (num_nonnulls(medicine_id, checkup_id) = 1),
  unique (medicine_id, occurs_at),
  unique (checkup_id, occurs_at)
);

create table public.errands (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  place text not null default '' check (char_length(place) <= 80),
  starts_at timestamptz not null,
  weekly boolean not null default false,
  remind_minutes int not null default 30 check (remind_minutes between 0 and 1440),
  created_at timestamptz not null default now(),
  unique (id, profile_id)
);

create table public.errand_marks (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  errand_id uuid not null,
  occurs_at timestamptz not null,
  marked_at timestamptz not null default now(),
  foreign key (errand_id, profile_id) references public.errands (id, profile_id) on delete cascade,
  unique (errand_id, occurs_at)
);

create function public.require_consent() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_active_consent(new.profile_id) then
    raise exception 'consent_required';
  end if;
  return new;
end $$;
revoke execute on function public.require_consent() from public, anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array['medicines', 'checkups', 'health_marks'] loop
    execute format('create trigger require_consent before insert or update on public.%I for each row execute function public.require_consent()', t);
  end loop;
  foreach t in array array['medicines', 'checkups', 'health_marks', 'errands', 'errand_marks'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy own_rows on public.%I for all to authenticated using (public.owns_profile(profile_id)) with check (public.owns_profile(profile_id))', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;

-- Owner-run: records the withdrawal and removes that member's health records in one step.
create function public.withdraw_consent(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare latest record;
begin
  select kind, notice_version into latest from public.consent_records
  where profile_id = target order by id desc limit 1;
  if not found then raise exception 'no_consent_to_withdraw'; end if;
  insert into public.consent_records (profile_id, kind, outcome, notice_version)
  values (target, latest.kind, 'withdrawn', latest.notice_version);
  delete from public.health_marks where profile_id = target;
  delete from public.medicines where profile_id = target;
  delete from public.checkups where profile_id = target;
  update public.consent_links set cancelled_at = now()
  where profile_id = target and used_at is null and cancelled_at is null;
end $$;
revoke execute on function public.withdraw_consent(uuid) from public, anon, authenticated;
grant execute on function public.withdraw_consent(uuid) to service_role;
