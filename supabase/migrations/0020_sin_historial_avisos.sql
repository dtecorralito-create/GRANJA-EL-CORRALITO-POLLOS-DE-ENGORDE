-- 0020 · El dueño no quiere guardar el historial de avisos enviados: se elimina la tabla.
-- (Las entradas que ya quedaron en la auditoría no se tocan: la auditoría es inalterable.)
drop trigger if exists auditar_avisos_enviados on public.avisos_enviados;
drop table if exists public.avisos_enviados;
