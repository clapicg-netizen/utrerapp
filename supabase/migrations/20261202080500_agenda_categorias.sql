alter table public.agenda_actos
  add column categoria text not null default '',
  add constraint agenda_actos_categoria_valida
    check (categoria in ('','musica','humor','cultura','ocio','infantil','otros'));
