-- Checkout reads assignments with the server-only Supabase service role.
grant select on table public.fee_assignments to service_role;
