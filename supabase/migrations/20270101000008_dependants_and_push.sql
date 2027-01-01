-- Adult children who cannot decide for themselves, and tighter rules for push addresses.

-- Marks a child whose guardian decides for them after 18. It grants nothing without a consent record.
alter table public.profiles add column needs_guardian boolean not null default false;

alter table public.consent_records drop constraint consent_records_kind_check;
alter table public.consent_records add constraint consent_records_kind_check
  check (kind in ('self', 'adult', 'guardian', 'adult_guardian'));

-- A separate kind for adults, so consent given while they were a minor does not carry over at 18.
create function public.consent_kind(relation text, birth_year int, needs_guardian boolean) returns text
language sql stable set search_path = '' as $$
  select case
    when relation = 'self' then 'self'
    when public.manila_year() - birth_year < 18 then 'guardian'
    when relation = 'child' and needs_guardian then 'adult_guardian'
    else 'adult'
  end
$$;

create or replace function public.has_active_consent(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select c.outcome = 'granted' and c.kind = public.consent_kind(p.relation, p.birth_year, p.needs_guardian)
    from public.profiles p
    join public.consent_records c on c.profile_id = p.id
    where p.id = target
    order by c.id desc
    limit 1
  ), false)
$$;

create or replace function public.guard_profile_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.owner_id <> old.owner_id or new.id <> old.id then
    raise exception 'profile_cannot_be_moved';
  end if;
  if (old.relation = 'self') <> (new.relation = 'self') then
    raise exception 'self_profile_cannot_be_reassigned';
  end if;
  if public.consent_kind(old.relation, old.birth_year, old.needs_guardian)
     <> public.consent_kind(new.relation, new.birth_year, new.needs_guardian) then
    insert into public.consent_records (profile_id, kind, outcome, notice_version)
    select new.id, c.kind, 'voided', c.notice_version
    from public.consent_records c where c.profile_id = new.id
    order by c.id desc limit 1;
  end if;
  return new;
end $$;

create or replace function public.create_consent_link(target uuid, hash text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from public.profiles
    where id = target and owner_id = auth.uid()
      and public.consent_kind(relation, birth_year, needs_guardian) = 'adult'
  ) then
    raise exception 'profile_not_eligible';
  end if;
  update public.consent_links set cancelled_at = now()
  where profile_id = target and used_at is null and cancelled_at is null;
  insert into public.consent_links (profile_id, token_hash) values (target, hash);
end $$;

create or replace function public.consent_link_caregiver(hash text) returns text
language sql stable security definer set search_path = '' as $$
  select a.display_name
  from public.consent_links l
  join public.profiles p on p.id = l.profile_id
  join public.accounts a on a.user_id = p.owner_id
  where l.token_hash = hash and l.used_at is null and l.cancelled_at is null and l.expires_at > now()
    and public.consent_kind(p.relation, p.birth_year, p.needs_guardian) = 'adult'
$$;

create or replace function public.confirm_guardian(target uuid, version text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from public.profiles
    where id = target and owner_id = auth.uid()
      and public.consent_kind(relation, birth_year, needs_guardian) = 'guardian'
  ) then
    raise exception 'profile_not_eligible';
  end if;
  insert into public.consent_records (profile_id, kind, outcome, notice_version)
  values (target, 'guardian', 'granted', version);
end $$;

-- A guardian declares that their adult child cannot decide. It never overrides the child's own "no".
create function public.confirm_adult_guardian(target uuid, version text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from public.profiles
    where id = target and owner_id = auth.uid() and relation = 'child'
      and public.manila_year() - birth_year >= 18
  ) then
    raise exception 'profile_not_eligible';
  end if;
  if (
    select outcome from public.consent_records
    where profile_id = target and kind = 'adult' and outcome <> 'voided'
    order by id desc limit 1
  ) in ('declined', 'withdrawn') then
    raise exception 'they_decided';
  end if;
  update public.consent_links set cancelled_at = now()
  where profile_id = target and used_at is null and cancelled_at is null;
  update public.profiles set needs_guardian = true where id = target;
  insert into public.consent_records (profile_id, kind, outcome, notice_version)
  values (target, 'adult_guardian', 'granted', version);
end $$;

drop function public.consent_kind(text, int);

revoke execute on function public.consent_kind(text, int, boolean), public.confirm_adult_guardian(uuid, text)
  from public, anon, authenticated;
grant execute on function public.consent_kind(text, int, boolean) to authenticated, service_role;
grant execute on function public.confirm_adult_guardian(uuid, text) to authenticated;

-- The server sends requests to these addresses, so the database allows only known push services.
alter table public.push_subscriptions add constraint known_push_service check (
  endpoint ~ '^https://(fcm\.googleapis\.com|web\.push\.apple\.com|([a-z0-9-]+\.)+(push\.services\.mozilla\.com|notify\.windows\.com))/'
) not valid;

create or replace function public.save_push_subscription(new_endpoint text, new_p256dh text, new_auth text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  delete from public.push_subscriptions where endpoint = new_endpoint;
  insert into public.push_subscriptions (owner_id, endpoint, p256dh, auth)
  values (auth.uid(), new_endpoint, new_p256dh, new_auth);
  -- Keep the ten newest, so one account cannot slow the reminder job for everyone.
  delete from public.push_subscriptions where id in (
    select id from public.push_subscriptions where owner_id = auth.uid()
    order by created_at desc, id offset 10
  );
end $$;
