-- Ejecutar en Supabase → SQL Editor si ya corriste esquema.sql antes (agrega los permisos de tabla).
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.clientes, public.cotizaciones, public.notificaciones, public.catalogo to authenticated;
grant select, update on public.perfiles to authenticated;
revoke all on public.clientes, public.cotizaciones, public.notificaciones, public.catalogo, public.perfiles from anon;
grant execute on function public.es_gerente() to authenticated;
grant execute on function public.crear_solicitud(jsonb) to anon, authenticated;
