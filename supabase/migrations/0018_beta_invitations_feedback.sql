-- Beta gratuita por invitación (días de prueba por código) y valoración de respuestas.

-- Códigos de invitación: solo los gestiona el servidor (panel de administración).
create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9]{8,16}$'),
  note text check (char_length(note) <= 200),
  max_uses integer not null default 1 check (max_uses between 1 and 1000),
  uses integer not null default 0 check (uses >= 0),
  trial_days integer not null default 7 check (trial_days between 1 and 90),
  expires_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.invitations enable row level security;
revoke all on public.invitations from anon, authenticated;
grant select, insert, update on public.invitations to service_role;

-- Acceso de prueba por usuario.
create table public.beta_access (
  user_id uuid primary key references auth.users (id) on delete cascade,
  invitation_id uuid references public.invitations (id) on delete set null,
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  check (ends_at > starts_at)
);
alter table public.beta_access enable row level security;
create policy "beta_access_select_own" on public.beta_access
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "beta_access_mfa" on public.beta_access
  as restrictive for all to authenticated
  using ((select private.mfa_satisfied())) with check ((select private.mfa_satisfied()));
revoke all on public.beta_access from anon, authenticated;
grant select on public.beta_access to authenticated;
grant select, insert, update on public.beta_access to service_role;

-- Canjea un código de forma atómica. Devuelve true si se ha concedido acceso.
create or replace function private.redeem_invitation(p_code text, p_user uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_days integer;
begin
  update public.invitations
     set uses = uses + 1
   where code = upper(trim(p_code))
     and uses < max_uses
     and (expires_at is null or expires_at > now())
  returning id, trial_days into v_id, v_days;
  if v_id is null then
    return false;
  end if;
  insert into public.beta_access (user_id, invitation_id, starts_at, ends_at)
  values (p_user, v_id, now(), now() + make_interval(days => v_days))
  on conflict (user_id) do nothing;
  return true;
end;
$$;
revoke all on function private.redeem_invitation(text, uuid) from public, anon, authenticated;

-- Comprobación previa para el formulario de registro (solo servidor).
create or replace function public.invitation_available(p_code text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.invitations
     where code = upper(trim(p_code))
       and uses < max_uses
       and (expires_at is null or expires_at > now())
  );
$$;
revoke all on function public.invitation_available(text) from public, anon, authenticated;
grant execute on function public.invitation_available(text) to service_role;

-- El alta canjea el código que viaja en los metadatos.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_doc text;
  v_version text;
begin
  insert into public.profiles (id, email, name)
  values (
    new.id,
    new.email,
    coalesce(left(trim(new.raw_user_meta_data ->> 'name'), 120), '')
  );

  if jsonb_typeof(new.raw_user_meta_data -> 'legal') = 'object' then
    for v_doc, v_version in
      select key, value from jsonb_each_text(new.raw_user_meta_data -> 'legal')
    loop
      if v_doc in ('terms', 'privacy', 'dpa') and v_version ~ '^\d{4}-\d{2}-\d{2}$' then
        insert into public.legal_acceptances (user_id, document, version)
        values (new.id, v_doc, v_version)
        on conflict do nothing;
      end if;
    end loop;
  end if;

  if coalesce(new.raw_user_meta_data ->> 'invite', '') <> '' then
    perform private.redeem_invitation(new.raw_user_meta_data ->> 'invite', new.id);
  end if;

  return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- Valoración de respuestas del asistente.
create table public.message_feedback (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  rating text not null check (rating in ('up', 'down')),
  comment text check (char_length(comment) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (message_id, user_id)
);
alter table public.message_feedback enable row level security;

create policy "message_feedback_select_own" on public.message_feedback
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "message_feedback_insert_own" on public.message_feedback
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.messages m
       where m.id = message_id and m.user_id = (select auth.uid()) and m.role = 'assistant'
    )
  );
create policy "message_feedback_update_own" on public.message_feedback
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "message_feedback_mfa" on public.message_feedback
  as restrictive for all to authenticated
  using ((select private.mfa_satisfied())) with check ((select private.mfa_satisfied()));

revoke all on public.message_feedback from anon, authenticated;
grant select on public.message_feedback to authenticated;
grant insert (message_id, rating, comment) on public.message_feedback to authenticated;
grant update (rating, comment) on public.message_feedback to authenticated;
grant select on public.message_feedback to service_role;

create trigger message_feedback_set_updated_at
  before update on public.message_feedback
  for each row execute function public.set_updated_at();
