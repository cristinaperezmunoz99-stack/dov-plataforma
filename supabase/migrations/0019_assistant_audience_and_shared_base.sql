-- Asistentes en prueba (solo administración) y base común compartida entre asistentes.

alter table public.assistants
  add column audience text not null default 'all' check (audience in ('all', 'admins'));

-- Fragmentos de prompt compartidos (p. ej. la base común de los 8 asistentes). Solo servidor.
create table public.prompt_fragments (
  slug text primary key check (slug ~ '^[a-z0-9-]{2,40}$'),
  content text not null check (char_length(content) between 1 and 100000),
  updated_at timestamptz not null default now()
);
alter table public.prompt_fragments enable row level security;
revoke all on public.prompt_fragments from anon, authenticated;
grant select on public.prompt_fragments to service_role;

create trigger prompt_fragments_set_updated_at
  before update on public.prompt_fragments
  for each row execute function public.set_updated_at();

-- Cada versión puede apoyarse en una base común: system = base + bloque propio.
alter table public.assistant_versions
  add column base_fragment text references public.prompt_fragments (slug) on update cascade;

-- El asistente técnico de prueba, solo para administración.
update public.assistants set audience = 'admins' where slug = 'prueba-tecnica';
