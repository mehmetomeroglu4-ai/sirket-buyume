-- Allow each banner to choose whether it is a sponsored placement.
-- Existing banners keep their current visible "Sponsorlu" label.
alter table public.site_banners
  add column if not exists is_sponsored boolean not null default true;
