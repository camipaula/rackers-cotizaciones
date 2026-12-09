-- =====================================================================
-- Rackers · Sistema de cotizaciones · Esquema de Supabase
-- Cómo usarlo: Supabase → SQL Editor → New query → pegar todo → Run.
-- Se puede ejecutar más de una vez sin romper nada.
-- =====================================================================

-- ---------- Usuarios del aplicativo (perfil y rol) ----------
create table if not exists public.perfiles (
  id      uuid primary key references auth.users on delete cascade,
  nombre  text not null,
  correo  text,
  rol     text not null default 'asesor' check (rol in ('asesor','diseno','jefe','gerente')),
  creado  timestamptz not null default now()
);

-- Al crear un usuario en Authentication se crea su perfil.
-- El PRIMER usuario queda como gerente; los demás como asesor (el gerente los cambia en la app).
create or replace function public.nuevo_usuario() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.perfiles (id, nombre, correo, rol)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'nombre', split_part(new.email, '@', 1)),
    new.email,
    case when exists (select 1 from public.perfiles) then coalesce(new.raw_user_meta_data->>'rol', 'asesor') else 'gerente' end
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists al_crear_usuario on auth.users;
create trigger al_crear_usuario after insert on auth.users
  for each row execute function public.nuevo_usuario();

-- Usuarios que ya existían antes de correr este script
insert into public.perfiles (id, nombre, correo, rol)
select u.id, split_part(u.email, '@', 1), u.email,
       case when row_number() over (order by u.created_at) = 1 and not exists (select 1 from public.perfiles) then 'gerente' else 'asesor' end
from auth.users u
on conflict (id) do nothing;

create or replace function public.es_gerente() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.perfiles where id = auth.uid() and rol = 'gerente');
$$;

-- ---------- Datos del proceso ----------
-- Cada registro guarda el objeto completo en "datos" (jsonb), igual que lo usa la app.
create table if not exists public.clientes (
  id     text primary key,               -- CLI-0001
  ruc    text unique,
  datos  jsonb not null,
  creado timestamptz not null default now()
);

create table if not exists public.cotizaciones (
  id          text primary key,          -- COT-0001
  cli         text references public.clientes(id),
  datos       jsonb not null,
  actualizado timestamptz not null default now()
);

create table if not exists public.notificaciones (
  id    text primary key,
  para  text not null,                   -- rol que la recibe
  ts    bigint not null,
  datos jsonb not null
);
create index if not exists notificaciones_ts on public.notificaciones (ts desc);

create table if not exists public.catalogo (
  id    int primary key default 1 check (id = 1),
  datos jsonb not null
);

-- ---------- Permisos (Row Level Security) ----------
alter table public.perfiles       enable row level security;
alter table public.clientes       enable row level security;
alter table public.cotizaciones   enable row level security;
alter table public.notificaciones enable row level security;
alter table public.catalogo       enable row level security;

drop policy if exists "perfiles leer" on public.perfiles;
create policy "perfiles leer" on public.perfiles for select to authenticated using (true);
drop policy if exists "perfiles editar gerente" on public.perfiles;
create policy "perfiles editar gerente" on public.perfiles for update to authenticated using (public.es_gerente()) with check (public.es_gerente());
drop policy if exists "perfiles editar propio nombre" on public.perfiles;
create policy "perfiles editar propio nombre" on public.perfiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid() and rol = (select p.rol from public.perfiles p where p.id = auth.uid()));

-- El equipo interno (usuarios con sesión) trabaja sobre todas las cotizaciones.
do $$
declare t text;
begin
  foreach t in array array['clientes','cotizaciones','notificaciones','catalogo'] loop
    execute format('drop policy if exists "equipo" on public.%I', t);
    execute format('create policy "equipo" on public.%I for all to authenticated using (true) with check (true)', t);
  end loop;
end $$;
-- El cliente (sin sesión) NO puede leer ni escribir tablas: solo usa la función crear_solicitud.

-- ---------- Formulario público del cliente ----------
create or replace function public.crear_solicitud(f jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_ruc text := trim(f->>'ruc');
  v_cli text; v_cot text; v_n int;
  v_ahora bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
  v_datos jsonb; v_cot_datos jsonb; v_amb text := f->>'ambiente';
begin
  if coalesce(trim(f->>'razon'),'') = '' or v_ruc !~ '^(\d{10}|\d{13})$' or coalesce(trim(f->>'contacto'),'') = ''
     or coalesce(trim(f->>'correo'),'') = '' or coalesce(f->>'alcance','') = '' or coalesce(f->>'edificacion','') = ''
     or coalesce(v_amb,'') = '' or coalesce((f->>'politica')::boolean, false) = false then
    raise exception 'Datos incompletos';
  end if;

  perform pg_advisory_xact_lock(424242);   -- códigos consecutivos sin choques

  -- Doble envío: si el mismo cliente mandó otra solicitud hace menos de 10 minutos y nadie la tomó, se devuelve esa
  select c.id, c.cli into v_cot, v_cli from public.cotizaciones c join public.clientes k on k.id = c.cli
   where k.ruc = v_ruc and (c.datos->>'asesor') is null and (c.datos->'s'->>'recibida')::bigint > v_ahora - 600000
   order by c.id desc limit 1;
  if v_cot is not null then
    return jsonb_build_object('id', v_cot, 'cli', v_cli, 'correo', f->>'correo', 'ambiente', v_amb);
  end if;

  v_datos := jsonb_build_object(
    'razon', f->>'razon', 'ruc', v_ruc, 'contacto', f->>'contacto', 'cargo', f->>'cargo', 'telefono', f->>'telefono',
    'ciudad', f->>'ciudad', 'correo', f->>'correo', 'direccion', f->>'direccion');

  select id into v_cli from public.clientes where ruc = v_ruc;
  if v_cli is null then
    select coalesce(max(substring(id from 5)::int), 0) + 1 into v_n from public.clientes;
    v_cli := 'CLI-' || lpad(v_n::text, 4, '0');
    insert into public.clientes (id, ruc, datos) values (v_cli, v_ruc, v_datos || jsonb_build_object('id', v_cli, 'creado', v_ahora));
  else
    update public.clientes set datos = datos || v_datos where id = v_cli;
  end if;

  select coalesce(max(substring(id from 5)::int), 0) + 1 into v_n from public.cotizaciones;
  v_cot := 'COT-' || lpad(v_n::text, 4, '0');
  v_cot_datos := jsonb_build_object(
    'id', v_cot, 'cli', v_cli, 'asesor', null,
    'form', jsonb_build_object('alcance', f->>'alcance', 'alcanceDetalle', f->>'alcanceDetalle', 'edificacion', f->>'edificacion',
            'edificacionDetalle', f->>'edificacionDetalle', 'ambiente', v_amb, 'ambienteDetalle', f->>'ambienteDetalle', 'politica', v_ahora),
    's', jsonb_build_object('recibida', v_ahora), 'visita', null, 'hoja', '{}'::jsonb, 'layout', '[]'::jsonb, 'anexos', '[]'::jsonb,
    'plano', null, 'respaldo', '{}'::jsonb, 'ajustes', '{}'::jsonb, 'propuesta', jsonb_build_object('servicios', null, 'versiones', '[]'::jsonb),
    'hist', jsonb_build_array(jsonb_build_object('ts', v_ahora, 'quien', (f->>'contacto') || ' (cliente)',
            'texto', 'Solicitud recibida desde el formulario · cliente ' || v_cli)));
  insert into public.cotizaciones (id, cli, datos) values (v_cot, v_cli, v_cot_datos);

  insert into public.notificaciones (id, para, ts, datos) values (
    'N' || v_cot, 'asesor', v_ahora,
    jsonb_build_object('id', 'N' || v_cot, 'ts', v_ahora, 'para', 'asesor', 'canales', jsonb_build_array('correo','teams'),
      'titulo', 'Nueva solicitud ' || v_cot,
      'texto', (f->>'razon') || ' · ' || (f->>'alcance') || ' · ' || (f->>'edificacion') ||
               case when v_amb <> 'Temperatura ambiente' then ' · Ambiente especial: paso extra de preparación del metal (fosfato).' else '' end,
      'cot', v_cot, 'leida', false));

  return jsonb_build_object('id', v_cot, 'cli', v_cli, 'correo', f->>'correo', 'ambiente', v_amb);
end $$;

revoke all on function public.crear_solicitud(jsonb) from public;
grant execute on function public.crear_solicitud(jsonb) to anon, authenticated;

-- ---------- Archivos (fotos del layout, anexos, planos) ----------
insert into storage.buckets (id, name, public) values ('archivos', 'archivos', false) on conflict (id) do nothing;
drop policy if exists "archivos equipo" on storage.objects;
create policy "archivos equipo" on storage.objects for all to authenticated
  using (bucket_id = 'archivos') with check (bucket_id = 'archivos');

-- ---------- Tiempo real (los cambios aparecen solos en los demás celulares) ----------
do $$
begin
  begin alter publication supabase_realtime add table public.cotizaciones; exception when others then null; end;
  begin alter publication supabase_realtime add table public.notificaciones; exception when others then null; end;
  begin alter publication supabase_realtime add table public.clientes; exception when others then null; end;
end $$;

-- ---------- Permisos de tabla para el equipo ----------
-- (Algunos proyectos nuevos de Supabase no los dan solos; RLS de arriba sigue mandando.)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.clientes, public.cotizaciones, public.notificaciones, public.catalogo to authenticated;
grant select, update on public.perfiles to authenticated;
revoke all on public.clientes, public.cotizaciones, public.notificaciones, public.catalogo, public.perfiles from anon;
grant execute on function public.es_gerente() to authenticated;
