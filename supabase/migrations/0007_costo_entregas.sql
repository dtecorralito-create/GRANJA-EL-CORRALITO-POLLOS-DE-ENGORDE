create or replace function public.calcular_costo_entrega_alimento()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  select sum(c.costo_total) / nullif(sum(c.cantidad_lb), 0)
  into new.costo_lb
  from public.compras_alimento c
  where c.tipo_alimento = new.tipo_alimento;

  return new;
end;
$$;

drop trigger if exists entregas_alimento_calcular_costo on public.entregas_alimento;
create trigger entregas_alimento_calcular_costo
before insert on public.entregas_alimento
for each row execute function public.calcular_costo_entrega_alimento();

revoke all on function public.calcular_costo_entrega_alimento() from public, anon;
grant execute on function public.calcular_costo_entrega_alimento() to authenticated;

drop policy if exists alimento_insert on public.entregas_alimento;
create policy alimento_insert on public.entregas_alimento
for insert to authenticated
with check (
  public.usuario_activo()
  and created_by = auth.uid()
  and exists (
    select 1 from public.lotes l
    where l.id_lote = entregas_alimento.id_lote and l.estado = 'Activo'
  )
);
