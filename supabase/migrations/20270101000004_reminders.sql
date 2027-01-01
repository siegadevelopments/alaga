-- Push subscriptions and the record of which reminders were sent.

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.accounts (user_id) on delete cascade,
  endpoint text not null unique check (char_length(endpoint) <= 1000),
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  created_at timestamptz not null default now()
);

-- Keys hold record IDs and times only. The primary key makes each reminder send at most once.
create table public.reminder_log (
  owner_id uuid not null references public.accounts (user_id) on delete cascade,
  key text not null,
  status text not null default 'claimed' check (status in ('claimed', 'sent', 'failed')),
  claimed_at timestamptz not null default now(),
  primary key (owner_id, key)
);

alter table public.push_subscriptions enable row level security;
alter table public.reminder_log enable row level security;
create policy own_subscriptions on public.push_subscriptions for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
revoke all on public.push_subscriptions, public.reminder_log from anon, authenticated;
grant select, delete on public.push_subscriptions to authenticated;
grant all on public.push_subscriptions, public.reminder_log to service_role;

-- A phone belongs to whoever turned reminders on last, so it never gets another account's reminders.
create function public.save_push_subscription(new_endpoint text, new_p256dh text, new_auth text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  delete from public.push_subscriptions where endpoint = new_endpoint;
  insert into public.push_subscriptions (owner_id, endpoint, p256dh, auth)
  values (auth.uid(), new_endpoint, new_p256dh, new_auth);
end $$;

create function public.reminder_profiles() returns table (profile_id uuid, owner_id uuid, consented boolean)
language sql stable security definer set search_path = '' as $$
  select p.id, p.owner_id, public.has_active_consent(p.id) from public.profiles p order by p.id
$$;

revoke execute on function public.save_push_subscription(text, text, text), public.reminder_profiles()
  from public, anon, authenticated;
grant execute on function public.save_push_subscription(text, text, text) to authenticated;
grant execute on function public.reminder_profiles() to service_role;
