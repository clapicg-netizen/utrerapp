-- Aplicar exclusivamente al proyecto de pruebas.
begin;
create schema if not exists gastro_expres;
create table if not exists gastro_expres.editores (uid uuid primary key references auth.users(id) on delete cascade);
revoke all on schema gastro_expres from public, anon, authenticated;
create table if not exists public.gastro_demos_expres (
  id uuid primary key default gen_random_uuid(),
  carta jsonb not null check (jsonb_typeof(carta) = 'object' and octet_length(carta::text) <= 2000000),
  vence timestamptz not null default (now() + interval '7 days'),
  activa boolean not null default true
);
alter table public.gastro_demos_expres enable row level security;
revoke all on public.gastro_demos_expres from public, anon, authenticated;
grant select, insert, update, delete on public.gastro_demos_expres to authenticated;
create or replace function public.gastro_editor_expres() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from gastro_expres.editores where uid = auth.uid()) $$;
revoke all on function public.gastro_editor_expres() from public, anon, authenticated;
grant execute on function public.gastro_editor_expres() to authenticated;
drop policy if exists editores_gastro_expres on public.gastro_demos_expres;
create policy editores_gastro_expres on public.gastro_demos_expres for all to authenticated
using ((select public.gastro_editor_expres())) with check ((select public.gastro_editor_expres()));
create or replace function public.gastro_abrir_expres(token uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('carta', carta, 'vence', vence)
  from public.gastro_demos_expres where id = token and activa and vence > now()
$$;
revoke all on function public.gastro_abrir_expres(uuid) from public, anon, authenticated;
grant execute on function public.gastro_abrir_expres(uuid) to anon, authenticated;
commit;
