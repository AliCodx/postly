-- Explicit schema, function, and table grants for Supabase API roles.
-- Row Level Security policies continue to restrict authenticated users to their own rows.

grant usage on schema public to authenticated, service_role;
grant execute on function public.requesting_user_id() to authenticated, service_role;

-- Client-accessible tables (RLS enforced):
grant select on table public.profiles to authenticated;
grant select on table public.connections to authenticated;
grant select, insert, update, delete on table public.posts to authenticated;
grant select on table public.post_targets to authenticated;

-- Edge Functions (service_role bypasses RLS and filters by user_id explicitly):
grant all privileges on table
  public.profiles,
  public.connections,
  public.platform_tokens,
  public.oauth_states,
  public.posts,
  public.post_targets
to service_role;
