-- A name to sign in with, beside the email address, which stays the way to recover an account.
create table public.usernames (
  user_id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_.]{3,30}$')
);
alter table public.usernames enable row level security;
create policy own_username on public.usernames for select to authenticated using (user_id = auth.uid());
revoke all on public.usernames from anon, authenticated;
grant select on public.usernames to authenticated;
grant all on public.usernames to service_role;

create function public.set_username(name text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  insert into public.usernames (user_id, username) values (auth.uid(), lower(name))
  on conflict (user_id) do update set username = excluded.username;
end $$;

-- Only the server may turn a username into an email address, so the address is never handed out.
create function public.email_for_username(name text) returns text
language sql stable security definer set search_path = '' as $$
  select u.email::text from public.usernames n join auth.users u on u.id = n.user_id where n.username = lower(name)
$$;

revoke execute on function public.set_username(text), public.email_for_username(text) from public, anon, authenticated;
grant execute on function public.set_username(text) to authenticated;
grant execute on function public.email_for_username(text) to service_role;
