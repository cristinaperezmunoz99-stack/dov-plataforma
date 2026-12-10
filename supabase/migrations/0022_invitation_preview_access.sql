-- Acceso a los asistentes en prueba desde la invitación, sin listas de correos en variables de entorno.

alter table public.invitations
  add column preview_access boolean not null default false;

-- ¿El usuario actual entró con una invitación que da acceso a los asistentes en prueba, y sigue vigente?
create or replace function public.has_preview_access()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.beta_access ba
      join public.invitations i on i.id = ba.invitation_id
     where ba.user_id = (select auth.uid())
       and i.preview_access
       and ba.ends_at > now()
  );
$$;
revoke all on function public.has_preview_access() from public, anon;
grant execute on function public.has_preview_access() to authenticated;

-- Publicar o pasar a prueba un asistente desde el panel de administración (solo esa columna).
grant update (audience) on public.assistants to service_role;
