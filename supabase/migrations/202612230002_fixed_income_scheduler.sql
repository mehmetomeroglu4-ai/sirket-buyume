create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

create table if not exists public.fixed_income_sync_control (
  id boolean primary key default true check (id is true),
  token_hash text not null,
  enabled boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.fixed_income_sync_control enable row level security;
revoke all on public.fixed_income_sync_control from anon, authenticated;

grant all privileges on public.fixed_income_curves to service_role;
grant all privileges on public.fixed_income_curve_observations to service_role;
grant all privileges on public.fixed_income_sync_runs to service_role;
grant all privileges on public.fixed_income_sync_control to service_role;
grant usage, select on sequence public.fixed_income_sync_runs_id_seq to service_role;
