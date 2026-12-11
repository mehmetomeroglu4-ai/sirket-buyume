-- Şirket Büyüme: Finansal Geçmiş özel Storage erişim politikaları
-- Eski geniş politika özellikle kaldırılır; permissive RLS politikaları OR ile birleşir.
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

-- İstemci tarafından dosya yükleme/değiştirme/silme yetkisi verilmez.
