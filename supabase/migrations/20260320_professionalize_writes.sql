begin;

create extension if not exists pgcrypto;

alter table public.asados enable row level security;
alter table public.asistentes enable row level security;
alter table public.gastos enable row level security;
alter table public.contactos enable row level security;
alter table public.divisiones enable row level security;
alter table public.division_participantes enable row level security;

drop policy if exists "anon_read_asados" on public.asados;
create policy "anon_read_asados" on public.asados for select to anon using (true);
drop policy if exists "anon_write_asados" on public.asados;
create policy "anon_write_asados" on public.asados for all to anon using (true) with check (true);

drop policy if exists "anon_read_asistentes" on public.asistentes;
create policy "anon_read_asistentes" on public.asistentes for select to anon using (true);
drop policy if exists "anon_write_asistentes" on public.asistentes;
create policy "anon_write_asistentes" on public.asistentes for all to anon using (true) with check (true);

drop policy if exists "anon_read_gastos" on public.gastos;
create policy "anon_read_gastos" on public.gastos for select to anon using (true);
drop policy if exists "anon_write_gastos" on public.gastos;
create policy "anon_write_gastos" on public.gastos for all to anon using (true) with check (true);

drop policy if exists "anon_read_contactos" on public.contactos;
create policy "anon_read_contactos" on public.contactos for select to anon using (true);
drop policy if exists "anon_write_contactos" on public.contactos;
create policy "anon_write_contactos" on public.contactos for all to anon using (true) with check (true);

drop policy if exists "anon_read_divisiones" on public.divisiones;
create policy "anon_read_divisiones" on public.divisiones for select to anon using (true);
drop policy if exists "anon_write_divisiones" on public.divisiones;
create policy "anon_write_divisiones" on public.divisiones for all to anon using (true) with check (true);

drop policy if exists "anon_read_division_participantes" on public.division_participantes;
create policy "anon_read_division_participantes" on public.division_participantes for select to anon using (true);
drop policy if exists "anon_write_division_participantes" on public.division_participantes;
create policy "anon_write_division_participantes" on public.division_participantes for all to anon using (true) with check (true);

create or replace function public.save_asado_with_asistentes(
  p_id uuid,
  p_numero integer,
  p_fecha date,
  p_lugar text,
  p_notas text,
  p_fotos text[],
  p_monto_total numeric,
  p_created_at timestamptz,
  p_asistentes text[]
)
returns void
language plpgsql
security definer
as $$
begin
  insert into public.asados (id, numero, fecha, lugar, notas, fotos, monto_total, created_at)
  values (p_id, p_numero, p_fecha, p_lugar, p_notas, p_fotos, p_monto_total, p_created_at);

  if coalesce(array_length(p_asistentes, 1), 0) > 0 then
    insert into public.asistentes (asado_id, nombre)
    select p_id, unnest(p_asistentes);
  end if;
end;
$$;

create or replace function public.update_asado_with_asistentes(
  p_id uuid,
  p_numero integer,
  p_fecha date,
  p_lugar text,
  p_notas text,
  p_fotos text[],
  p_monto_total numeric,
  p_asistentes text[]
)
returns void
language plpgsql
security definer
as $$
begin
  update public.asados
  set numero = p_numero,
      fecha = p_fecha,
      lugar = p_lugar,
      notas = p_notas,
      fotos = p_fotos,
      monto_total = p_monto_total
  where id = p_id;

  delete from public.asistentes where asado_id = p_id;

  if coalesce(array_length(p_asistentes, 1), 0) > 0 then
    insert into public.asistentes (asado_id, nombre)
    select p_id, unnest(p_asistentes);
  end if;
end;
$$;

create or replace function public.save_gastos_for_asado(
  p_asado_id uuid,
  p_nombres text[],
  p_montos numeric[]
)
returns void
language plpgsql
security definer
as $$
declare
  idx integer;
begin
  delete from public.gastos where asado_id = p_asado_id;

  if coalesce(array_length(p_nombres, 1), 0) = 0 then
    return;
  end if;

  for idx in 1..array_length(p_nombres, 1) loop
    insert into public.gastos (id, asado_id, nombre, monto_total)
    values (gen_random_uuid(), p_asado_id, p_nombres[idx], p_montos[idx]);
  end loop;
end;
$$;

create or replace function public.save_division_with_participantes(
  p_nombre text,
  p_total numeric,
  p_asado_id uuid,
  p_nombres text[],
  p_montos numeric[]
)
returns uuid
language plpgsql
security definer
as $$
declare
  v_division_id uuid := gen_random_uuid();
  idx integer;
begin
  insert into public.divisiones (id, nombre, total, asado_id)
  values (v_division_id, p_nombre, p_total, p_asado_id);

  for idx in 1..coalesce(array_length(p_nombres, 1), 0) loop
    insert into public.division_participantes (id, division_id, nombre, monto)
    values (gen_random_uuid(), v_division_id, p_nombres[idx], p_montos[idx]);
  end loop;

  return v_division_id;
end;
$$;

create or replace function public.upsert_contact_alias(
  p_nombre text,
  p_alias text
)
returns void
language plpgsql
security definer
as $$
begin
  insert into public.contactos (id, nombre, alias)
  values (gen_random_uuid(), p_nombre, p_alias)
  on conflict (nombre)
  do update set alias = excluded.alias;
end;
$$;

commit;
