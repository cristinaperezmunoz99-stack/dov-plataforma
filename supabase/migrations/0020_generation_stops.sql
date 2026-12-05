-- Petición de detener una respuesta que se está generando.
-- La respuesta puede estar generándose en otra instancia del servidor, así que el aviso pasa por la base de datos:
-- el usuario inserta el id de la respuesta y el servidor que la genera lo comprueba cada poco.

create table public.generation_stops (
  message_id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.generation_stops enable row level security;

revoke all on public.generation_stops from anon, authenticated;
grant insert on public.generation_stops to authenticated;

-- Solo puede pedir que se detengan respuestas a su nombre. No lee ni borra nada.
create policy generation_stops_insert_own on public.generation_stops
  for insert to authenticated
  with check (user_id = (select auth.uid()));

-- El servidor comprueba si hay petición y la borra al terminar.
grant select, delete on public.generation_stops to service_role;

-- Limpieza: las peticiones solo sirven unos minutos.
select cron.schedule(
  'generation-stops-cleanup',
  '17 * * * *',
  $$delete from public.generation_stops where created_at < now() - interval '1 hour'$$
);
