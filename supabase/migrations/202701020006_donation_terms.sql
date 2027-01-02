update public.content_items
set is_visible = false
where page_slug = 'donate' and section = 'donation_terms' and is_visible = true;

insert into public.content_items (page_slug, section, title, body, sort_order, is_visible)
values
  ('donate', 'donation_terms', 'PAN Details & Tax Exemption', 'Donors wishing to claim tax benefits under Section 80G of the Income Tax Act must provide their PAN Card Number. Aadhaar details will not be required.', 1, true),
  ('donate', 'donation_terms', 'Donation from India Only', 'We do not accept donations from foreign countries, foreign bank accounts or foreign sources. Donations from NRIs (Indian citizens) are accepted only through their NRO bank accounts maintained in India.', 2, true),
  ('donate', 'donation_terms', 'Donation Receipt', 'Donation receipts will be issued and sent to the donor''s registered Email ID and/or WhatsApp number, subject to successful payment and verification of donor details.', 3, true);
