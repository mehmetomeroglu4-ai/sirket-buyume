-- Allow portfolio entries only for the current calendar day in Türkiye.
-- Existing rows are retained; new inserts and updates are checked by this constraint.
alter table public.community_portfolio_transactions
  add constraint community_portfolio_trade_date_today
  check (trade_date = (now() at time zone 'Europe/Istanbul')::date);
