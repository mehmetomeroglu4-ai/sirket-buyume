-- Şirket Büyüme: Finansal Geçmiş özel Storage erişimi
-- Bucket private kalır; yalnızca e-postası doğrulanmış oturumlar okuyabilir.
insert into storage.buckets (id, name, public)
values ('financial-history-private', 'financial-history-private', false)
on conflict (id) do update set public = false;

create or replace function public.is_verified_financial_history_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from auth.users u
    where u.id = (select auth.uid())
      and u.email_confirmed_at is not null
  );
$$;

revoke all on function public.is_verified_financial_history_member() from public;
grant execute on function public.is_verified_financial_history_member() to authenticated;

-- Eski geniş politika kaldırılmalı; permissive politikalar OR ile birleşir.
drop policy if exists "Authenticated members can read financial history" on storage.objects;
drop policy if exists "Verified members can read private financial history" on storage.objects;

create policy "Verified members can read private financial history"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'financial-history-private'
  and (select public.is_verified_financial_history_member())
);

-- İstemciye upload/update/delete yetkisi verilmez.
