-- Health spending, per-member food restrictions and household settings.

alter table public.accounts
  add column health_budget_centavos bigint check (health_budget_centavos >= 0),
  add column food_budget_centavos bigint check (food_budget_centavos >= 0),
  add column household_size int check (household_size between 1 and 30);

create table public.spending (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  amount_centavos bigint not null check (amount_centavos between 1 and 1000000000),
  spent_on date not null,
  note text not null default '' check (char_length(note) <= 80),
  created_at timestamptz not null default now()
);

create table public.food_restrictions (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  allergies text not null default '' check (char_length(allergies) <= 200),
  other text not null default '' check (char_length(other) <= 200)
);

do $$
declare t text;
begin
  foreach t in array array['spending', 'food_restrictions'] loop
    execute format('create trigger require_consent before insert or update on public.%I for each row execute function public.require_consent()', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy own_rows on public.%I for all to authenticated using (public.owns_profile(profile_id)) with check (public.owns_profile(profile_id))', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;

create function public.save_household(health_budget bigint, food_budget bigint, size int) returns void
language sql security definer set search_path = '' as $$
  update public.accounts
  set health_budget_centavos = health_budget, food_budget_centavos = food_budget, household_size = size
  where user_id = auth.uid()
$$;
revoke execute on function public.save_household(bigint, bigint, int) from public, anon, authenticated;
grant execute on function public.save_household(bigint, bigint, int) to authenticated;

create or replace function public.withdraw_consent(target uuid) returns void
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
  delete from public.spending where profile_id = target;
  delete from public.food_restrictions where profile_id = target;
  update public.consent_links set cancelled_at = now()
  where profile_id = target and used_at is null and cancelled_at is null;
end $$;
