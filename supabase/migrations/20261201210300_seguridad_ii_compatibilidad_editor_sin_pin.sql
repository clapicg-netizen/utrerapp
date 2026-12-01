create function utrerapp_seguridad.descartar_pin_comercial()
returns trigger language plpgsql set search_path=pg_catalog as $retirada$
begin
  new.pin := null;
  new.pin_acceso := null;
  return new;
end
$retirada$;
revoke all on function utrerapp_seguridad.descartar_pin_comercial() from public, anon, authenticated;
create trigger comercio_descartar_pin before insert or update of pin,pin_acceso on public.comercios_utrera
for each row execute function utrerapp_seguridad.descartar_pin_comercial();
