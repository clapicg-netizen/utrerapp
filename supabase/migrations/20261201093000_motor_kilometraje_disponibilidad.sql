begin;

alter table public.motor_vehiculos
  add column kilometraje integer check (kilometraje >= 0),
  add column disponibilidad text not null default 'sin_confirmar'
    check (disponibilidad in ('sin_confirmar', 'disponible', 'reservado', 'vendido')),
  add constraint motor_vendido_oculto check (disponibilidad <> 'vendido' or not publicado);

commit;
