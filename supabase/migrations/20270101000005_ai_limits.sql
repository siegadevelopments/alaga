-- Counts AI requests per caregiver per day. No message text is stored.
create table public.ai_usage (
  owner_id uuid not null references public.accounts (user_id) on delete cascade,
  day date not null,
  requests int not null default 0,
  primary key (owner_id, day)
);
alter table public.ai_usage enable row level security;
revoke all on public.ai_usage from anon, authenticated;
grant all on public.ai_usage to service_role;

create function public.take_ai_request() returns boolean
language plpgsql security definer set search_path = '' as $$
declare used int;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  insert into public.ai_usage as u (owner_id, day, requests)
  values (auth.uid(), (now() at time zone 'Asia/Manila')::date, 1)
  on conflict (owner_id, day) do update set requests = u.requests + 1 where u.requests < 50
  returning requests into used;
  return used is not null;
end $$;
revoke execute on function public.take_ai_request() from public, anon, authenticated;
grant execute on function public.take_ai_request() to authenticated;
