-- Add a dedicated mobile in-feed placement without changing existing banner records.
alter table public.site_banners
  drop constraint if exists site_banners_placement_check;

alter table public.site_banners
  add constraint site_banners_placement_check
  check (placement in (
    'home_top',
    'home_sidebar',
    'community',
    'glossary',
    'site_top',
    'site_bottom',
    'side_left',
    'side_right',
    'mobile_infeed'
  ));
