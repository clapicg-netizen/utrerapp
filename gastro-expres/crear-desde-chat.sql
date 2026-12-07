-- Aplicado exclusivamente a utrerapp-pruebas.
-- Tras validar el JSON con importarCarta, invocar desde el conector autorizado.
-- Enviar JSON como parámetro o como literal entre delimitadores únicos que no
-- estén presentes en el contenido. El visitante no tiene acceso a esta función.
create function gastro_expres.crear_desde_chat(payload jsonb)
returns table (id uuid, vence timestamptz)
language plpgsql security invoker set search_path = ''
as $$
begin
  if jsonb_typeof(payload) is distinct from 'object'
     or octet_length(payload::text) > 1800000
     or nullif(btrim(payload->>'nombre'), '') is null
     or jsonb_typeof(payload->'productos') is distinct from 'array' then
    raise exception 'Carta inválida';
  end if;
  if jsonb_array_length(payload->'productos') not between 1 and 500 then
    raise exception 'Cantidad de productos inválida';
  end if;
  return query insert into public.gastro_demos_expres as demo(carta)
    values (payload) returning demo.id, demo.vence;
end $$;
revoke all on function gastro_expres.crear_desde_chat(jsonb) from public, anon, authenticated, service_role;
grant execute on function gastro_expres.crear_desde_chat(jsonb) to postgres;
