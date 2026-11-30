-- Prueba: canje de invitaciones (usos, días), y aislamiento de beta_access y valoraciones.
begin;
do $$
declare
  a uuid := '00000000-0000-0000-0000-0000000000a1';
  b uuid := '00000000-0000-0000-0000-0000000000b2';
  c uuid := '00000000-0000-0000-0000-0000000000c3';
  v_case uuid; v_conv uuid; v_msg uuid; v_asst uuid; n int; d numeric;
begin
  insert into public.invitations (code, max_uses, trial_days) values ('PRUEBA2345', 1, 7);
  insert into auth.users (id, email, aud, role, raw_user_meta_data) values
    (a, 'prueba-a@example.com', 'authenticated', 'authenticated', '{"invite":"prueba2345"}'),
    (b, 'prueba-b@example.com', 'authenticated', 'authenticated', '{"invite":"PRUEBA2345"}'),
    (c, 'prueba-c@example.com', 'authenticated', 'authenticated', '{"invite":"NOEXISTE99"}');

  select round(extract(epoch from ends_at - starts_at)/86400) into d from public.beta_access where user_id = a;
  if d is distinct from 7 then raise exception 'FALLO: A no tiene 7 días (%).', d; end if;
  select count(*) into n from public.beta_access where user_id in (b, c);
  if n <> 0 then raise exception 'FALLO: un código agotado o inexistente da acceso'; end if;
  select uses into n from public.invitations where code = 'PRUEBA2345';
  if n <> 1 then raise exception 'FALLO: usos mal contados (%)', n; end if;

  select id into v_asst from public.assistants limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  insert into public.cases (title) values ('Caso de A') returning id into v_case;
  insert into public.conversations (case_id, assistant_id) values (v_case, v_asst) returning id into v_conv;
  reset role;
  insert into public.messages (conversation_id, user_id, role, content) values (v_conv, a, 'assistant', 'x') returning id into v_msg;

  set local role authenticated;
  insert into public.message_feedback (message_id, rating) values (v_msg, 'up');
  update public.message_feedback set rating = 'down', comment = 'mejorable' where message_id = v_msg;
  begin
    perform 1 from public.invitations;
    raise exception 'FALLO: el usuario puede leer invitaciones';
  exception when insufficient_privilege then null;
  end;
  reset role;

  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  select count(*) into n from public.message_feedback;
  if n <> 0 then raise exception 'FALLO: B ve valoraciones de A'; end if;
  begin
    insert into public.message_feedback (message_id, rating) values (v_msg, 'down');
    raise exception 'FALLO: B valora un mensaje de A';
  exception when insufficient_privilege then null;
  end;
  select count(*) into n from public.beta_access;
  if n <> 0 then raise exception 'FALLO: B ve accesos ajenos'; end if;
  reset role;
end;
$$;
select 'OK: invitaciones, prueba de 7 días y valoraciones aisladas' as resultado;
rollback;
