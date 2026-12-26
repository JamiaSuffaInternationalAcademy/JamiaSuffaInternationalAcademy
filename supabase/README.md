# Supabase migrations

In the Supabase dashboard, open **SQL Editor**, create a new query, paste the contents of the migrations in filename order, and click **Run**. Run `202612270003_admin_boarding_cms.sql` after the existing `202612270001_media_library_sync.sql` and `202612270002_content_cleanup_and_boarding.sql` files.

The third migration is additive: it expands the existing page and section constraints, seeds the Residential Boarding, Campus & Facilities, homepage boarding options, and Admissions option records only when they do not already exist, and adds the public ordering index. It does not remove existing media or content records.

After running it, sign in to `/admin/content`. The new pages and sections will be available in the sidebar and page tabs. Use the page publish checkbox to control page visibility, each item’s visibility checkbox to control individual cards, and drag an item to another position to persist its display order.
