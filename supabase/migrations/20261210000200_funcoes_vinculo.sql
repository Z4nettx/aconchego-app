-- Fase 1, task 1.2.2: funções de perfil, consentimento e vínculo por PIN.
-- Regras: docs/spec.md (RN-04 a RN-12, RN-51, RN-54, RN-55) e contrato em docs/plano-mvp.md.
--
-- Todas são `security definer` com `search_path = ''` e começam conferindo `auth.uid()`.
-- Erro de regra sobe como `raise exception '<CODIGO>'` e o app lê o código em `error.message`.
--
-- EXCEÇÃO: `solicitar_vinculo` devolve o erro na coluna `erro`, sem lançar. Motivo: ela
-- grava cada tentativa errada de PIN em `tentativas_pin` (RN-10), e um `raise exception`
-- desfaria essa gravação junto com o resto da função. O contador nunca subiria.

-- ---------------------------------------------------------------------------
-- criar_perfil
-- ---------------------------------------------------------------------------

create function public.criar_perfil(
  p_papel public.papel_usuario,
  p_nome text,
  p_versao_termos text,
  p_aceita_saude boolean default false
) returns public.profiles
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_nome text := btrim(coalesce(p_nome, ''));
  v_versao text := btrim(coalesce(p_versao_termos, ''));
  v_perfil public.profiles;
begin
  if v_uid is null then raise exception 'NAO_AUTENTICADO'; end if;

  -- RN-51: a conta só é utilizável depois do código do e-mail. Usuário anônimo nunca
  -- tem `email_confirmed_at`, então também fica de fora.
  if not exists (
    select 1 from auth.users u
    where u.id = v_uid and u.email_confirmed_at is not null
  ) then
    raise exception 'EMAIL_NAO_VERIFICADO';
  end if;

  if v_versao = '' then raise exception 'TERMOS_NAO_ACEITOS'; end if;
  if char_length(v_versao) > 20 then raise exception 'VERSAO_INVALIDA'; end if;
  if char_length(v_nome) not between 1 and 60 then raise exception 'NOME_INVALIDO'; end if;

  if exists (select 1 from public.profiles p where p.id = v_uid) then
    raise exception 'PERFIL_JA_EXISTE';
  end if;

  begin
    insert into public.profiles (id, papel, nome)
    values (v_uid, p_papel, v_nome)
    returning * into v_perfil;
  exception when unique_violation then
    raise exception 'PERFIL_JA_EXISTE';
  end;

  insert into public.consentimentos (usuario_id, tipo, versao, aceito)
  values (v_uid, 'termos_privacidade', v_versao, true);

  -- RN-55: o consentimento de dado de saúde é do idoso.
  if p_papel = 'idoso' then
    insert into public.consentimentos (usuario_id, tipo, versao, aceito)
    values (v_uid, 'dados_saude', v_versao, coalesce(p_aceita_saude, false));
  end if;

  return v_perfil;
end $$;

-- ---------------------------------------------------------------------------
-- registrar_consentimento (só insere; o estado vigente é a linha mais recente)
-- ---------------------------------------------------------------------------

create function public.registrar_consentimento(
  p_tipo text,
  p_versao text,
  p_aceito boolean
) returns public.consentimentos
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_tipo public.tipo_consentimento;
  v_versao text := btrim(coalesce(p_versao, ''));
  v_papel public.papel_usuario;
  v_linha public.consentimentos;
begin
  if v_uid is null then raise exception 'NAO_AUTENTICADO'; end if;

  select p.papel into v_papel from public.profiles p where p.id = v_uid;
  if v_papel is null then raise exception 'PERFIL_NAO_ENCONTRADO'; end if;

  begin
    v_tipo := p_tipo::public.tipo_consentimento;
  exception when invalid_text_representation then
    raise exception 'TIPO_INVALIDO';
  end;

  if v_versao = '' or char_length(v_versao) > 20 then raise exception 'VERSAO_INVALIDA'; end if;
  if p_aceito is null then raise exception 'PARAMETRO_INVALIDO'; end if;
  if v_tipo = 'dados_saude' and v_papel <> 'idoso' then raise exception 'SOMENTE_IDOSO'; end if;

  insert into public.consentimentos (usuario_id, tipo, versao, aceito)
  values (v_uid, v_tipo, v_versao, p_aceito)
  returning * into v_linha;

  return v_linha;
end $$;

-- ---------------------------------------------------------------------------
-- gerar_pin
-- ---------------------------------------------------------------------------

create function public.gerar_pin()
returns table (pin text, expira_em timestamptz)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_uid uuid := (select auth.uid());
  v_pin text;
  v_expira timestamptz := now() + interval '15 minutes';
  v_tentativa int := 0;
begin
  if v_uid is null then raise exception 'NAO_AUTENTICADO'; end if;
  if not exists (
    select 1 from public.profiles p where p.id = v_uid and p.papel = 'idoso'
  ) then
    raise exception 'SOMENTE_IDOSO';
  end if;

  -- Limpa PINs vencidos de todo mundo e o PIN anterior de quem pediu (RN-07).
  delete from public.pins_vinculo pv where pv.expira_em <= now() or pv.idoso_id = v_uid;

  loop
    v_tentativa := v_tentativa + 1;
    -- 6 dígitos a partir de `gen_random_uuid()`, que usa gerador criptográfico. `random()`
    -- seria previsível por quem conhecesse o estado do gerador.
    v_pin := lpad(
      (abs(('x' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))::bit(32)::bigint)
        % 1000000)::text,
      6, '0');
    begin
      insert into public.pins_vinculo (idoso_id, pin, expira_em)
      values (v_uid, v_pin, v_expira);
      exit;
    exception when unique_violation then
      if v_tentativa >= 10 then raise exception 'PIN_INDISPONIVEL'; end if;
    end;
  end loop;

  return query select v_pin, v_expira;
end $$;

-- ---------------------------------------------------------------------------
-- solicitar_vinculo (devolve o erro em `erro`; ver o comentário do topo)
-- ---------------------------------------------------------------------------

create function public.solicitar_vinculo(p_pin text)
returns table (vinculo_id uuid, idoso_nome text, erro text)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_uid uuid := (select auth.uid());
  v_idoso uuid;
  v_erradas int;
  v_id uuid;
  v_nome text;
begin
  if v_uid is null then raise exception 'NAO_AUTENTICADO'; end if;

  if not exists (
    select 1 from public.profiles p where p.id = v_uid and p.papel = 'responsavel'
  ) then
    return query select null::uuid, null::text, 'SOMENTE_RESPONSAVEL'::text;
    return;
  end if;

  -- Tentativas do mesmo responsável rodam uma de cada vez, para o limite não ser
  -- furado por chamadas simultâneas.
  perform pg_advisory_xact_lock(hashtextextended('pin:' || v_uid::text, 0));

  delete from public.tentativas_pin t
  where t.responsavel_id = v_uid and t.tentado_em < now() - interval '1 day';

  -- RN-10: 5 erros a cada 15 minutos. Acerto não conta. A tentativa bloqueada não é
  -- gravada, para o bloqueio não se prolongar sozinho.
  select count(*) into v_erradas
  from public.tentativas_pin t
  where t.responsavel_id = v_uid
    and not t.acertou
    and t.tentado_em > now() - interval '15 minutes';
  if v_erradas >= 5 then
    return query select null::uuid, null::text, 'MUITAS_TENTATIVAS'::text;
    return;
  end if;

  -- Formato inválido, PIN inexistente e PIN vencido dão a mesma resposta (não ajuda
  -- quem adivinha) e contam como erro.
  if p_pin is not null and p_pin ~ '^[0-9]{6}$' then
    select pv.idoso_id into v_idoso
    from public.pins_vinculo pv
    where pv.pin = p_pin and pv.expira_em > now()
    for update;
  end if;

  if v_idoso is null then
    insert into public.tentativas_pin (responsavel_id, acertou) values (v_uid, false);
    return query select null::uuid, null::text, 'PIN_INVALIDO'::text;
    return;
  end if;

  insert into public.tentativas_pin (responsavel_id, acertou) values (v_uid, true);

  perform pg_advisory_xact_lock(hashtextextended('idoso:' || v_idoso::text, 0));

  -- Não gasta o PIN se o vínculo já existe ou se o idoso já está no limite.
  if exists (
    select 1 from public.vinculos v
    where v.idoso_id = v_idoso and v.responsavel_id = v_uid and v.status <> 'encerrado'
  ) then
    return query select null::uuid, null::text, 'JA_VINCULADO'::text;
    return;
  end if;

  -- RN-04: até 3 responsáveis. Conta pendentes junto com ativos, senão 3 ativos e 2
  -- pendentes deixariam o idoso com 5 ao aceitar.
  if (
    select count(*) from public.vinculos v
    where v.idoso_id = v_idoso and v.status <> 'encerrado'
  ) >= 3 then
    return query select null::uuid, null::text, 'LIMITE_RESPONSAVEIS'::text;
    return;
  end if;

  delete from public.pins_vinculo pv where pv.idoso_id = v_idoso;  -- uso único (RN-06)

  insert into public.vinculos (idoso_id, responsavel_id)
  values (v_idoso, v_uid)
  returning id into v_id;

  select p.nome into v_nome from public.profiles p where p.id = v_idoso;

  return query select v_id, v_nome, null::text;
end $$;

-- ---------------------------------------------------------------------------
-- responder_vinculo
-- ---------------------------------------------------------------------------

create function public.responder_vinculo(p_vinculo_id uuid, p_aceitar boolean)
returns public.status_vinculo
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_status public.status_vinculo;
begin
  if v_uid is null then raise exception 'NAO_AUTENTICADO'; end if;
  if p_aceitar is null then raise exception 'PARAMETRO_INVALIDO'; end if;

  -- Só o idoso dono responde. Vínculo de outra pessoa não é distinguido de inexistente.
  select v.status into v_status
  from public.vinculos v
  where v.id = p_vinculo_id and v.idoso_id = v_uid
  for update;
  if not found then raise exception 'VINCULO_NAO_ENCONTRADO'; end if;
  if v_status <> 'pendente' then raise exception 'VINCULO_NAO_PENDENTE'; end if;

  if p_aceitar then
    update public.vinculos set status = 'ativo', respondido_em = now()
    where id = p_vinculo_id;
    return 'ativo';
  end if;

  update public.vinculos
  set status = 'encerrado', respondido_em = now(), encerrado_em = now()
  where id = p_vinculo_id;
  return 'encerrado';
end $$;

-- ---------------------------------------------------------------------------
-- encerrar_vinculo (RN-12: qualquer um dos dois, a qualquer momento)
-- ---------------------------------------------------------------------------

create function public.encerrar_vinculo(p_vinculo_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then raise exception 'NAO_AUTENTICADO'; end if;

  update public.vinculos v
  set status = 'encerrado', encerrado_em = now()
  where v.id = p_vinculo_id
    and v.status <> 'encerrado'
    and (v.idoso_id = v_uid or v.responsavel_id = v_uid);
  if not found then raise exception 'VINCULO_NAO_ENCONTRADO'; end if;
end $$;

-- ---------------------------------------------------------------------------
-- Permissões: só quem está logado executa
-- ---------------------------------------------------------------------------

revoke all on function
  public.criar_perfil(public.papel_usuario, text, text, boolean),
  public.registrar_consentimento(text, text, boolean),
  public.gerar_pin(),
  public.solicitar_vinculo(text),
  public.responder_vinculo(uuid, boolean),
  public.encerrar_vinculo(uuid)
from public, anon;

grant execute on function
  public.criar_perfil(public.papel_usuario, text, text, boolean),
  public.registrar_consentimento(text, text, boolean),
  public.gerar_pin(),
  public.solicitar_vinculo(text),
  public.responder_vinculo(uuid, boolean),
  public.encerrar_vinculo(uuid)
to authenticated;
