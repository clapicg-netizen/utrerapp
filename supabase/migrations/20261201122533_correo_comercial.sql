alter table public.comercios_utrera
  add column correo_comercial text,
  add constraint comercios_utrera_correo_comercial_valido check (
    correo_comercial is null or (
      char_length(correo_comercial) <= 254
      and char_length(split_part(correo_comercial, '@', 1)) <= 64
      and correo_comercial !~ '[[:space:]]'
      and correo_comercial ~* $correo$^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$$correo$
    )
  );

comment on column public.comercios_utrera.correo_comercial is
  'Dirección opcional publicada como contacto en la ficha comercial.';
