begin;

create table public.motor_vehiculos (
    id bigint generated always as identity primary key,
    comercio_id bigint not null references public.comercios_utrera(id) on delete cascade,
    nombre text not null check (char_length(btrim(nombre)) between 1 and 160),
    caracteristicas text check (char_length(caracteristicas) <= 500),
    precio numeric(10,2) check (precio >= 0),
    foto_url text check (char_length(foto_url) <= 2048 and (foto_url like 'https://%' or foto_url ~ '^/motor/[a-z0-9-]+[.]webp$')),
    ficha_url text check (char_length(ficha_url) <= 2048 and ficha_url like 'https://%'),
    publicado boolean not null default false
);

create index motor_vehiculos_comercio on public.motor_vehiculos(comercio_id);
alter table public.motor_vehiculos enable row level security;
revoke all on public.motor_vehiculos from public, anon, authenticated;
grant select on public.motor_vehiculos to anon, authenticated;
grant insert, update on public.motor_vehiculos to authenticated;

create policy motor_lectura_publica on public.motor_vehiculos
    for select to anon, authenticated using (publicado and exists (
        select 1 from public.comercios_utrera as comercio
        where comercio.id = motor_vehiculos.comercio_id and comercio.categoria = 'Motor'
    ));

create policy motor_gestion on public.motor_vehiculos
    for all to authenticated
    using ((select public.es_admin_comercios_utrera()))
    with check ((select public.es_admin_comercios_utrera()) and exists (
        select 1 from public.comercios_utrera as comercio
        where comercio.id = motor_vehiculos.comercio_id and comercio.categoria = 'Motor'
    ));

commit;
