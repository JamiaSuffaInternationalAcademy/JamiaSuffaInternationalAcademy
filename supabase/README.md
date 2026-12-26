# Supabase setup

1. Open the Supabase SQL editor for the configured project.
2. Run the SQL migrations in `migrations/` in filename order, including `202612260002_cms_api_grants.sql`.
3. Create an administrator in Supabase Authentication with email and password.
4. Add that user to `public.admin_profiles` from the SQL editor:

```sql
insert into public.admin_profiles (id, role, display_name)
values ('<auth-user-uuid>', 'admin', 'Academy administrator');
```

The migration enables RLS. Public visitors can read only published pages and visible content items, and can insert only new enquiries. Content, media, and enquiry management require an authenticated `admin_profiles` record.

The application uses the existing environment variable names from `.env`. The publishable Supabase key is mapped to `NEXT_PUBLIC_SUPABASE_ANON_KEY` at build time; `SUPABASE_Secret_key`, `Direct_connection_str`, and `IMAGEKIT_PRIVATE_KEY` are never sent to browser code.
