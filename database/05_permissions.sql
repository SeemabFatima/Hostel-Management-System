-- 5/5: Permissions. Run LAST, after 01 to 04.
-- Grant permissions for tables and the new function
GRANT USAGE ON SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL PRIVILEGES ON ALL ROUTINES IN SCHEMA public TO postgres, anon, authenticated, service_role;
revoke all on function public.allot_resident(bigint, bigint) from public, anon, authenticated;
grant execute on function public.allot_resident(bigint, bigint) to service_role;

-- Force Supabase to reload its cache
NOTIFY pgrst, 'reload schema';
