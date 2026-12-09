-- Versión 2 (diciembre 2026): el formulario acepta cédula (10 dígitos) o RUC (13) y evita solicitudes repetidas por doble envío.
-- Pegar todo en Supabase → SQL Editor → Run. Se puede ejecutar varias veces sin problema.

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
