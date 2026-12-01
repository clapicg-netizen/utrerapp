set local lock_timeout = '5s';
revoke select on public.comercios_utrera from public, anon, authenticated;
revoke select (pin, pin_acceso) on public.comercios_utrera from public, anon, authenticated;
revoke insert, update on public.comercios_utrera from public, anon, authenticated;
grant select (id,created_at,nombre,descripcion,categoria,carta_pdf_url,oferta_flash,horario_texto,video_story_url,galeria_urls,destacado,direccion,subcategoria,whatsapp,telefono,portada_url,logo_url,tienda_url,instagram_username,facebook_url,tiktok_username,web_url,tipo_ficha,datos_especiales,correo_comercial) on public.comercios_utrera to anon, authenticated;
grant insert (nombre,descripcion,categoria,carta_pdf_url,oferta_flash,horario_texto,video_story_url,galeria_urls,destacado,direccion,subcategoria,whatsapp,telefono,portada_url,logo_url,tienda_url,instagram_username,facebook_url,tiktok_username,web_url,tipo_ficha,datos_especiales,correo_comercial), update (nombre,descripcion,categoria,carta_pdf_url,oferta_flash,horario_texto,video_story_url,galeria_urls,destacado,direccion,subcategoria,whatsapp,telefono,portada_url,logo_url,tienda_url,instagram_username,facebook_url,tiktok_username,web_url,tipo_ficha,datos_especiales,correo_comercial) on public.comercios_utrera to authenticated;
revoke insert (pin, pin_acceso), update (pin, pin_acceso) on public.comercios_utrera from public, anon, authenticated;
