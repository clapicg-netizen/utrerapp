set local lock_timeout='5s';
update public.comercios_utrera set pin=null,pin_acceso=null where pin is not null or pin_acceso is not null;
alter table public.comercios_utrera add constraint comercios_utrera_pin_retirado check (pin is null and pin_acceso is null);
