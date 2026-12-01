begin;

alter table public.motor_vehiculos
  add column anio smallint check (anio between 1886 and 9999);

update public.motor_vehiculos
set anio = coalesce(anio, substring(caracteristicas from '^([12][0-9]{3}) ·')::smallint),
    kilometraje = coalesce(kilometraje, replace(substring(caracteristicas from '^[12][0-9]{3} · ([0-9.]+) km ·'), '.', '')::integer)
where caracteristicas ~ '^(18(8[6-9]|9[0-9])|19[0-9]{2}|20[0-9]{2}) · [0-9]{1,3}([.][0-9]{3}){0,2} km ·'
  and (anio is null or kilometraje is null);

commit;
