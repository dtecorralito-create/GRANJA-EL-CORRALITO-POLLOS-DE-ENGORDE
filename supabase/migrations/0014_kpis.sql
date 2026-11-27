insert into public.parametros (nombre, valor, valor_texto)
values ('MARGEN_OBJETIVO_PCT', 20, null)
on conflict (nombre) do nothing;
