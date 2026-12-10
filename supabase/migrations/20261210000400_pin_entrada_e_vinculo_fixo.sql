-- Fase 1, revisão de 2026-12-09:
--   1. PIN de entrada guardado no banco (RN-62 a RN-66): criado uma vez, vale em qualquer
--      aparelho e não se perde ao sair ou trocar de conta.
--   2. Número de vínculo fixo e único por idoso (RN-05 a RN-08): não vence e não se gasta,
--      para vários cuidadores usarem o mesmo número. A proteção é o aceite do idoso
--      (RN-09) e o limite de tentativas (RN-10).

-- ---------------------------------------------------------------------------
-- 1. PIN de entrada
-- ---------------------------------------------------------------------------

create table public.pins_entrada (
  usuario_id uuid primary key references auth.users (id) on delete cascade,
  -- bcrypt: nunca o PIN em texto.
  hash text not null,
  erros int not null default 0 check (erros between 0 and 5),
  bloqueado_ate timestamptz,
  criado_em timestamptz not null default now()
);

-- Ninguém lê a tabela; só as funções abaixo.
alter table public.pins_entrada enable row level security;
revoke all on table public.pins_entrada from anon, authenticated;

create function public.tem_pin_entrada() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.pins_entrada where usuario_id = (select auth.uid()));
$$;

create function public.definir_pin_entrada(p_pin text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then raise exception 'NAO_AUTENTICADO'; end if;
  if p_pin is null or p_pin !~ '^[0-9]{6}$' then raise exception 'PIN_FORMATO_INVALIDO'; end if;

  -- O PIN é criado uma vez. Trocar exige confirmar a identidade (fora do MVP).
  insert into public.pins_entrada (usuario_id, hash)
  values (v_uid, extensions.crypt(p_pin, extensions.gen_salt('bf')))
  on conflict (usuario_id) do nothing;
  if not found then raise exception 'PIN_JA_DEFINIDO'; end if;
end $$;

-- Devolve o resultado sem lançar erro, senão a contagem de erros seria desfeita.
create function public.conferir_pin_entrada(p_pin text)
returns table (ok boolean, restam int, bloqueado_ate timestamptz)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_uid uuid := (select auth.uid());
  v_linha public.pins_entrada;
  v_erros int;
  v_ate timestamptz;
begin
  if v_uid is null then raise exception 'NAO_AUTENTICADO'; end if;

  select * into v_linha from public.pins_entrada pe where pe.usuario_id = v_uid for update;
  if not found then raise exception 'PIN_NAO_DEFINIDO'; end if;

  -- RN-64: 5 erros seguidos bloqueiam por 15 minutos, mesmo com o PIN certo.
  if v_linha.bloqueado_ate is not null and v_linha.bloqueado_ate > now() then
    return query select false, 0, v_linha.bloqueado_ate;
    return;
  end if;

  if p_pin is not null and p_pin ~ '^[0-9]{6}$'
     and extensions.crypt(p_pin, v_linha.hash) = v_linha.hash then
    update public.pins_entrada pe set erros = 0, bloqueado_ate = null where pe.usuario_id = v_uid;
    return query select true, 5, null::timestamptz;
    return;
  end if;

  v_erros := v_linha.erros + 1;
  if v_erros >= 5 then
    v_ate := now() + interval '15 minutes';
    update public.pins_entrada pe set erros = 0, bloqueado_ate = v_ate where pe.usuario_id = v_uid;
    return query select false, 0, v_ate;
    return;
  end if;

  update public.pins_entrada pe set erros = v_erros, bloqueado_ate = null where pe.usuario_id = v_uid;
  return query select false, 5 - v_erros, null::timestamptz;
end $$;

revoke all on function
  public.tem_pin_entrada(), public.definir_pin_entrada(text), public.conferir_pin_entrada(text)
from public, anon;
grant execute on function
  public.tem_pin_entrada(), public.definir_pin_entrada(text), public.conferir_pin_entrada(text)
to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Número de vínculo fixo
-- ---------------------------------------------------------------------------

alter table public.pins_vinculo drop column expira_em;
drop function public.gerar_pin();

-- O número do idoso logado. Criado na primeira chamada e igual nas seguintes.
create function public.pin_vinculo() returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_pin text;
  v_tentativa int := 0;
begin
  if v_uid is null then raise exception 'NAO_AUTENTICADO'; end if;
  if not exists (
    select 1 from public.profiles p where p.id = v_uid and p.papel = 'idoso'
  ) then
    raise exception 'SOMENTE_IDOSO';
  end if;

  select pv.pin into v_pin from public.pins_vinculo pv where pv.idoso_id = v_uid;
  if v_pin is not null then return v_pin; end if;

  loop
    v_tentativa := v_tentativa + 1;
    -- Gerador criptográfico (`gen_random_uuid`), não `random()`.
    v_pin := lpad(
      (abs(('x' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))::bit(32)::bigint)
        % 1000000)::text,
      6, '0');
    begin
      insert into public.pins_vinculo (idoso_id, pin) values (v_uid, v_pin)
      on conflict (idoso_id) do nothing;
      exit;
    exception when unique_violation then
      -- Número já usado por outro idoso: sorteia de novo.
      if v_tentativa >= 10 then raise exception 'PIN_INDISPONIVEL'; end if;
    end;
  end loop;

  -- Duas chamadas ao mesmo tempo: vale o número que entrou primeiro.
  select pv.pin into v_pin from public.pins_vinculo pv where pv.idoso_id = v_uid;
  return v_pin;
end $$;

create or replace function public.solicitar_vinculo(p_pin text)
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

  perform pg_advisory_xact_lock(hashtextextended('pin:' || v_uid::text, 0));

  delete from public.tentativas_pin t
  where t.responsavel_id = v_uid and t.tentado_em < now() - interval '1 day';

  -- RN-10: 5 erros a cada 15 minutos.
  select count(*) into v_erradas
  from public.tentativas_pin t
  where t.responsavel_id = v_uid
    and not t.acertou
    and t.tentado_em > now() - interval '15 minutes';
  if v_erradas >= 5 then
    return query select null::uuid, null::text, 'MUITAS_TENTATIVAS'::text;
    return;
  end if;

  if p_pin is not null and p_pin ~ '^[0-9]{6}$' then
    select pv.idoso_id into v_idoso from public.pins_vinculo pv where pv.pin = p_pin;
  end if;

  if v_idoso is null then
    insert into public.tentativas_pin (responsavel_id, acertou) values (v_uid, false);
    return query select null::uuid, null::text, 'PIN_INVALIDO'::text;
    return;
  end if;

  insert into public.tentativas_pin (responsavel_id, acertou) values (v_uid, true);

  perform pg_advisory_xact_lock(hashtextextended('idoso:' || v_idoso::text, 0));

  if exists (
    select 1 from public.vinculos v
    where v.idoso_id = v_idoso and v.responsavel_id = v_uid and v.status <> 'encerrado'
  ) then
    return query select null::uuid, null::text, 'JA_VINCULADO'::text;
    return;
  end if;

  -- RN-04: até 3 cuidadores, contando os pedidos pendentes.
  if (
    select count(*) from public.vinculos v
    where v.idoso_id = v_idoso and v.status <> 'encerrado'
  ) >= 3 then
    return query select null::uuid, null::text, 'LIMITE_RESPONSAVEIS'::text;
    return;
  end if;

  -- O número continua valendo: é fixo e serve para todos os cuidadores (RN-06).
  insert into public.vinculos (idoso_id, responsavel_id)
  values (v_idoso, v_uid)
  returning id into v_id;

  select p.nome into v_nome from public.profiles p where p.id = v_idoso;

  return query select v_id, v_nome, null::text;
end $$;

revoke all on function public.pin_vinculo() from public, anon;
grant execute on function public.pin_vinculo() to authenticated;
