create table public.agenda_campanas (
  id text primary key check (id ~ '^[a-z0-9][a-z0-9-]{0,79}$'),
  titulo text not null check (char_length(btrim(titulo)) between 1 and 120),
  desde date not null,
  hasta date not null check (hasta >= desde)
);
insert into public.agenda_campanas(id,titulo,desde,hasta)
values ('navidad-2026','Programación navideña 2026/2027','2026-11-01','2027-01-31');
alter table public.agenda_campanas enable row level security;
revoke all on public.agenda_campanas from public, anon, authenticated;
grant select on public.agenda_campanas to anon, authenticated;
grant insert on public.agenda_campanas to authenticated;
create policy agenda_campanas_lectura on public.agenda_campanas for select to anon, authenticated using (true);
create policy agenda_campanas_alta on public.agenda_campanas for insert to authenticated
  with check ((select public.es_admin_comercios_utrera()));

create table public.agenda_actos (
  id uuid primary key default gen_random_uuid(),
  campana text references public.agenda_campanas(id),
  serie uuid,
  origen text not null check (origen in ('manual','oficial')),
  comercio_id bigint references public.comercios_utrera(id) on delete set null,
  check (origen='manual' or comercio_id is null),
  estado text not null default 'confirmado' check (estado in ('confirmado','aplazado','cancelado')),
  publicado boolean not null default false,
  revision integer not null default 1,
  titulo text not null check (char_length(btrim(titulo)) between 1 and 200),
  descripcion text not null default '' check (char_length(descripcion)<=6000),
  fecha date not null,
  hora time,
  horario text not null default '' check (char_length(horario)<=180),
  lugar text not null default '' check (char_length(lugar)<=250),
  organizador text not null default '' check (char_length(organizador)<=250),
  precio text not null default '' check (char_length(precio)<=120),
  enlace text not null default '' check (enlace='' or (char_length(enlace)<=2000 and enlace ~ '^https://[^[:space:]@/]+([^[:space:]]*)$')),
  cartel text check (cartel is null or (cartel ~ ('^actos/'||id::text||'/[a-f0-9-]+[.](jpg|png|webp)$') or (serie is not null and cartel ~ ('^series/'||serie::text||'/[a-f0-9-]+[.](jpg|png|webp)$')))),
  foto text check (foto is null or (foto ~ ('^actos/'||id::text||'/[a-f0-9-]+[.](jpg|png|webp)$') or (serie is not null and foto ~ ('^series/'||serie::text||'/[a-f0-9-]+[.](jpg|png|webp)$'))))
);

create unique index agenda_acto_sin_duplicados on public.agenda_actos (
  coalesce(campana,''), lower(btrim(regexp_replace(titulo,'[[:space:]]+',' ','g'))),
  fecha, coalesce(hora,time '24:00'),
  lower(btrim(regexp_replace(lugar,'[[:space:]]+',' ','g')))
);
create index agenda_actos_publicados on public.agenda_actos(campana,fecha,hora) where publicado;

create table public.agenda_programas (
  campana text primary key references public.agenda_campanas(id),
  ruta text not null check (ruta ~ ('^programas/'||campana::text||'/[a-f0-9-]+[.]pdf$')),
  publicado boolean not null default false
);

alter table public.agenda_actos enable row level security;
alter table public.agenda_programas enable row level security;
revoke all on public.agenda_actos, public.agenda_programas from public, anon, authenticated;
grant select on public.agenda_actos, public.agenda_programas to anon, authenticated;
grant insert,update,delete on public.agenda_actos, public.agenda_programas to authenticated;
create policy agenda_actos_publicados on public.agenda_actos for select to anon, authenticated using (publicado);
create policy agenda_programa_publicado on public.agenda_programas for select to anon, authenticated using (publicado);
create policy agenda_actos_admin on public.agenda_actos for all to authenticated
  using ((select public.es_admin_comercios_utrera())) with check ((select public.es_admin_comercios_utrera()));
create policy agenda_programa_admin on public.agenda_programas for all to authenticated
  using ((select public.es_admin_comercios_utrera())) with check ((select public.es_admin_comercios_utrera()));

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('agenda-eventos','agenda-eventos',false,5000000,array['image/jpeg','image/png','image/webp','application/pdf']);

create policy agenda_archivos_admin_lectura on storage.objects for select to authenticated
  using (bucket_id='agenda-eventos' and (select public.es_admin_comercios_utrera()));
create policy agenda_archivos_admin_alta on storage.objects for insert to authenticated
  with check (bucket_id='agenda-eventos' and (select public.es_admin_comercios_utrera()));
create policy agenda_archivos_admin_borrado on storage.objects for delete to authenticated
  using (bucket_id='agenda-eventos' and (select public.es_admin_comercios_utrera()));
create policy agenda_archivos_publicados on storage.objects for select to anon, authenticated
  using (bucket_id='agenda-eventos' and (
    exists(select 1 from public.agenda_actos acto where acto.publicado and (acto.cartel=objects.name or acto.foto=objects.name))
    or exists(select 1 from public.agenda_programas programa where programa.publicado and programa.ruta=objects.name)
  ));

create function public.agenda_validar_fecha()
returns trigger language plpgsql security invoker set search_path = pg_catalog
as $fecha$
begin
  if new.campana is not null and not exists (
    select 1 from public.agenda_campanas c where c.id=new.campana and new.fecha between c.desde and c.hasta
  ) then
    raise check_violation using message = 'La fecha del acto queda fuera de su campaña.';
  end if;
  return new;
end
$fecha$;
revoke all on function public.agenda_validar_fecha() from public, anon, authenticated;
create trigger agenda_fecha_campana before insert or update of fecha,campana
  on public.agenda_actos for each row execute function public.agenda_validar_fecha();
