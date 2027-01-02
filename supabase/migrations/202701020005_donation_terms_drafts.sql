-- Drafts remain hidden until the trust verifies its registrations and practices.
insert into public.content_items (page_slug, section, title, body, sort_order, is_visible)
select 'donate', 'donation_terms', draft.title, draft.body, draft.position, false
from (values
  ('Tax certificates and PAN', 'Confirm the trust’s applicable tax approval and ask the academy which donor identification details, including PAN where applicable, are required for a tax exemption certificate.', 1),
  ('Indian and NRI donors', 'Confirm donor eligibility with the academy. Indian citizens living abroad should provide the information needed to establish citizenship and the source of the contribution.', 2),
  ('Foreign contributions', 'Foreign contributions are subject to applicable FCRA requirements. Confirm the trust’s registration or prior permission and whether the contribution can be accepted before paying.', 3),
  ('Payment accounts', 'Confirm the permitted payment account and payment method with the academy before sending a donation, especially for a contribution from outside India.', 4),
  ('Donation receipts', 'Confirm with the academy whether the donation receipt and any applicable tax certificate can be delivered by email or WhatsApp.', 5)
) as draft(title, body, position)
where not exists (select 1 from public.content_items where page_slug = 'donate' and section = 'donation_terms' and title = draft.title);
