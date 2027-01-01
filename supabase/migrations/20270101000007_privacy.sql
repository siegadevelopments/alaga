-- Removes proof of consent for deleted profiles once the retention period has passed.
create function public.purge_consent_records(keep_days int) returns int
language plpgsql security definer set search_path = '' as $$
declare removed int;
begin
  if keep_days is null or keep_days < 1 then raise exception 'retention_period_required'; end if;
  delete from public.consent_records c
  where c.created_at < now() - make_interval(days => keep_days)
    and not exists (select 1 from public.profiles p where p.id = c.profile_id);
  get diagnostics removed = row_count;
  return removed;
end $$;
revoke execute on function public.purge_consent_records(int) from public, anon, authenticated;
grant execute on function public.purge_consent_records(int) to service_role;
