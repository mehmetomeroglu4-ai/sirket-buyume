create table if not exists public.fixed_income_curves (
  curve_id text primary key,
  title text not null,
  region text not null,
  country_group text not null default '',
  frequency text not null,
  unit text not null default '%',
  source_name text not null,
  source_url text not null,
  license_note text not null,
  value_labels jsonb not null default '{}'::jsonb,
  is_public boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.fixed_income_curve_observations (
  curve_id text not null references public.fixed_income_curves(curve_id) on delete cascade,
  observation_date date not null,
  values jsonb not null check (jsonb_typeof(values) = 'object'),
  source_observed_at timestamptz,
  ingested_at timestamptz not null default now(),
  primary key (curve_id, observation_date)
);

create index if not exists fixed_income_observations_date_idx
  on public.fixed_income_curve_observations (observation_date desc);

create table if not exists public.fixed_income_sync_runs (
  id bigint generated always as identity primary key,
  source_name text not null,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  status text not null default 'running' check (status in ('running','success','partial','failed')),
  records_upserted integer not null default 0,
  details jsonb not null default '{}'::jsonb
);

alter table public.fixed_income_curves enable row level security;
alter table public.fixed_income_curve_observations enable row level security;
alter table public.fixed_income_sync_runs enable row level security;

drop policy if exists "Public can read published fixed income curves" on public.fixed_income_curves;
create policy "Public can read published fixed income curves"
  on public.fixed_income_curves for select to anon, authenticated
  using (is_public = true);

drop policy if exists "Public can read published fixed income observations" on public.fixed_income_curve_observations;
create policy "Public can read published fixed income observations"
  on public.fixed_income_curve_observations for select to anon, authenticated
  using (exists (
    select 1 from public.fixed_income_curves c
    where c.curve_id = fixed_income_curve_observations.curve_id
      and c.is_public = true
  ));

revoke all on public.fixed_income_curves from anon, authenticated;
revoke all on public.fixed_income_curve_observations from anon, authenticated;
revoke all on public.fixed_income_sync_runs from anon, authenticated;
grant select on public.fixed_income_curves to anon, authenticated;
grant select on public.fixed_income_curve_observations to anon, authenticated;

insert into public.fixed_income_curves
(curve_id,title,region,country_group,frequency,unit,source_name,source_url,license_note,value_labels,is_public)
values
('us_treasury_par','ABD Hazine nominal getiri eğrisi','Amerika','ABD','Günlük','%','U.S. Department of the Treasury','https://home.treasury.gov/policy-issues/financing-the-government/interest-rate-statistics','U.S. Treasury Fiscal Service açık veri koşulları: ücretsiz kopyalama, uyarlama ve ticari/ticari olmayan yeniden dağıtım. Kaynak gösterilir.', '{"1M":"1 ay","2M":"2 ay","3M":"3 ay","4M":"4 ay","6M":"6 ay","1Y":"1 yıl","2Y":"2 yıl","3Y":"3 yıl","5Y":"5 yıl","7Y":"7 yıl","10Y":"10 yıl","20Y":"20 yıl","30Y":"30 yıl"}'::jsonb, true),
('us_treasury_real','ABD Hazine reel getiri eğrisi (TIPS)','Amerika','ABD','Günlük','%','U.S. Department of the Treasury','https://home.treasury.gov/policy-issues/financing-the-government/interest-rate-statistics','U.S. Treasury açık veri koşulları; kaynak gösterilir.', '{"5Y":"5 yıl","7Y":"7 yıl","10Y":"10 yıl","20Y":"20 yıl","30Y":"30 yıl"}'::jsonb, true),
('ecb_ltir_10y','Avrupa devlet tahvilleri – 10 yıllık uzun vadeli faiz','Avrupa','DE, FR, IT, ES, NL, PT, GR','Aylık','%','European Central Bank – IRS','https://data.ecb.europa.eu/data/datasets/IRS','ESCB istatistikleri kaynak belirtilerek ücretsiz yeniden kullanılabilir. Üçüncü taraf veriler kapsam dışıdır; bu seri ECB IRS resmî uzun vadeli faiz istatistiğidir.', '{"DE":"Almanya","FR":"Fransa","IT":"İtalya","ES":"İspanya","NL":"Hollanda","PT":"Portekiz","GR":"Yunanistan"}'::jsonb, true)
on conflict (curve_id) do update set
  title=excluded.title, region=excluded.region, country_group=excluded.country_group,
  frequency=excluded.frequency, unit=excluded.unit, source_name=excluded.source_name,
  source_url=excluded.source_url, license_note=excluded.license_note,
  value_labels=excluded.value_labels, is_public=excluded.is_public, updated_at=now();
