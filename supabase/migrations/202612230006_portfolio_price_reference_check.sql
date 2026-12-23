-- Preserve a snapshot of the optional same-day reference-price comparison.
alter table public.community_portfolio_transactions
  add column if not exists price_check_status text
    check (price_check_status in ('matched','near','outlier','unavailable')),
  add column if not exists reference_price numeric(24,8),
  add column if not exists reference_low numeric(24,8),
  add column if not exists reference_high numeric(24,8),
  add column if not exists reference_currency text
    check (reference_currency is null or reference_currency ~ '^[A-Z]{3}$'),
  add column if not exists reference_source text,
  add column if not exists reference_at timestamptz;

comment on column public.community_portfolio_transactions.price_check_status is
  'Comparison of user-entered unit price against the same-day market range; not proof of execution.';
comment on column public.community_portfolio_transactions.reference_source is
  'External market-data provider used for the optional price comparison.';
