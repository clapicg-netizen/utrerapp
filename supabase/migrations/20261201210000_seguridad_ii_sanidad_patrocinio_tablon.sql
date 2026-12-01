set local lock_timeout = '5s';

alter table public.centros_sanitarios enable row level security;
alter table public.sponsors enable row level security;
drop policy if exists "Permitir gestión a administradores" on public.centros_sanitarios;
drop policy if exists "Permitir insercion/borrado de sponsors" on public.sponsors;
revoke all on public.centros_sanitarios, public.sponsors from public, anon, authenticated;
grant select on public.centros_sanitarios, public.sponsors to anon, authenticated;
grant insert, update, delete on public.centros_sanitarios, public.sponsors to authenticated;
create policy centros_sanitarios_lectura_seguridad_ii on public.centros_sanitarios for select to anon, authenticated using (true);
create policy sponsors_lectura_seguridad_ii on public.sponsors for select to anon, authenticated using (true);
create policy centros_sanitarios_admin_seguridad_ii on public.centros_sanitarios for all to authenticated
  using ((select public.es_admin_comercios_utrera())) with check ((select public.es_admin_comercios_utrera()));
create policy sponsors_admin_seguridad_ii on public.sponsors for all to authenticated
  using ((select public.es_admin_comercios_utrera())) with check ((select public.es_admin_comercios_utrera()));

create schema if not exists utrerapp_seguridad;
revoke all on schema utrerapp_seguridad from public, anon, authenticated;
create table utrerapp_seguridad.tablon_cuota (
  id boolean primary key check (id),
  intentos timestamptz[] not null default '{}'
);
revoke all on utrerapp_seguridad.tablon_cuota from public, anon, authenticated;
insert into utrerapp_seguridad.tablon_cuota(id) values (true);

create function utrerapp_seguridad.limitar_publicacion_tablon()
returns trigger language plpgsql security definer set search_path = pg_catalog
as $limite$
declare
  marcas timestamptz[];
  instante timestamptz;
  recientes bigint;
begin
  if public.es_admin_comercios_utrera() is true then return new; end if;
  select intentos into strict marcas from utrerapp_seguridad.tablon_cuota where id for update;
  instante := clock_timestamp();
  select coalesce(array_agg(marca), '{}'), count(*) filter (where marca > instante - interval '10 minutes')
    into marcas, recientes
    from unnest(marcas) as marca where marca > instante - interval '24 hours';
  if recientes >= 5 or cardinality(marcas) >= 30 then
    raise sqlstate 'PT429' using message = 'Límite temporal de publicaciones del Tablón';
  end if;
  update utrerapp_seguridad.tablon_cuota set intentos = array_append(marcas, instante) where id;
  new.fecha_creacion := instante;
  return new;
end
$limite$;
revoke all on function utrerapp_seguridad.limitar_publicacion_tablon() from public, anon, authenticated;
create trigger tablon_limite_publicacion before insert on public.anuncios_locales
for each row execute function utrerapp_seguridad.limitar_publicacion_tablon();
