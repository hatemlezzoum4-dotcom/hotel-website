-- Lets an administrator resolve a Supabase Auth account by e-mail so it can be
-- added to the dashboard team. Returns NULL for non-admin callers.
create or replace function public.admin_find_user_id(p_email text)
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare v uuid;
begin
  if not public.is_admin() then
    return null;
  end if;
  select u.id into v from auth.users u where lower(u.email) = lower(trim(p_email)) limit 1;
  return v;
end;
$$;
revoke all on function public.admin_find_user_id(text) from public, anon;
grant execute on function public.admin_find_user_id(text) to authenticated;
