-- Single-use links for adult consent, guardian confirmation and withdrawal.

create table public.consent_links (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null default now() + interval '7 days',
  used_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.consent_links enable row level security;
create policy links_read on public.consent_links for select to authenticated
  using (public.owns_profile(profile_id));
revoke all on public.consent_links from anon, authenticated;
grant select (id, profile_id, expires_at, used_at, cancelled_at, created_at) on public.consent_links to authenticated;
grant all on public.consent_links to service_role;

-- A new link cancels the earlier one.
create function public.create_consent_link(target uuid, hash text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from public.profiles
    where id = target and owner_id = auth.uid()
      and public.consent_kind(relation, birth_year) = 'adult'
  ) then
    raise exception 'profile_not_eligible';
  end if;
  update public.consent_links set cancelled_at = now()
  where profile_id = target and used_at is null and cancelled_at is null;
  insert into public.consent_links (profile_id, token_hash) values (target, hash);
end $$;

-- Returns the caregiver's display name for a live link, and nothing otherwise.
create function public.consent_link_caregiver(hash text) returns text
language sql stable security definer set search_path = '' as $$
  select a.display_name
  from public.consent_links l
  join public.profiles p on p.id = l.profile_id
  join public.accounts a on a.user_id = p.owner_id
  where l.token_hash = hash and l.used_at is null and l.cancelled_at is null and l.expires_at > now()
    and public.consent_kind(p.relation, p.birth_year) = 'adult'
$$;

create function public.answer_consent_link(hash text, agreed boolean, version text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare target uuid;
begin
  if public.consent_link_caregiver(hash) is null then return false; end if;
  update public.consent_links set used_at = now()
  where token_hash = hash and used_at is null returning profile_id into target;
  if target is null then return false; end if;
  insert into public.consent_records (profile_id, kind, outcome, notice_version)
  values (target, 'adult', case when agreed then 'granted' else 'declined' end, version);
  return true;
end $$;

create function public.confirm_guardian(target uuid, version text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from public.profiles
    where id = target and owner_id = auth.uid()
      and public.consent_kind(relation, birth_year) = 'guardian'
  ) then
    raise exception 'profile_not_eligible';
  end if;
  insert into public.consent_records (profile_id, kind, outcome, notice_version)
  values (target, 'guardian', 'granted', version);
end $$;

revoke execute on function public.create_consent_link(uuid, text), public.consent_link_caregiver(text),
  public.answer_consent_link(text, boolean, text), public.confirm_guardian(uuid, text)
  from public, anon, authenticated;
grant execute on function public.create_consent_link(uuid, text), public.confirm_guardian(uuid, text) to authenticated;
grant execute on function public.consent_link_caregiver(text), public.answer_consent_link(text, boolean, text) to service_role;
