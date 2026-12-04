alter table public.agenda_actos
  add column coordenadas_mapa text not null default '',
  add column precision_mapa text not null default '',
  add constraint agenda_coordenadas_validas check (
    case
      when coordenadas_mapa = '' then precision_mapa = ''
      when coordenadas_mapa ~ '^-?[0-9]{1,3}(\.[0-9]{1,10})?,[ ]*-?[0-9]{1,3}(\.[0-9]{1,10})?$' then
        precision_mapa in ('verificado', 'referencia')
        and abs(split_part(coordenadas_mapa, ',', 1)::numeric) <= 90
        and abs(split_part(coordenadas_mapa, ',', 2)::numeric) <= 180
      else false
    end
  );
