-- Fase 2A: remédios, consultas e contas do idoso (RN-13, RN-21, RN-22, RN-24, RN-71, RN-73).
-- Remédios e consultas são dado de saúde: idoso e cuidadores ativos, com consentimento
-- de saúde vigente (RN-55). Contas são privadas do idoso (RN-24).

create type public.categoria_fatura as enum (
  'agua', 'luz', 'gas', 'telefone_internet', 'cartao', 'moradia', 'saude', 'outros'
);

create table public.medicamentos (
  id uuid primary key default gen_random_uuid(),
  idoso_id uuid not null references public.profiles (id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 80),
  dosagem text not null check (char_length(dosagem) between 1 and 80),
  instrucoes text check (char_length(instrucoes) <= 200),
  horarios time[] not null check (cardinality(horarios) between 1 and 8),
  dias_semana smallint[] not null default '{1,2,3,4,5,6,7}'
    check (cardinality(dias_semana) between 1 and 7 and dias_semana <@ '{1,2,3,4,5,6,7}'),
  inicio date not null default current_date,
  fim date check (fim is null or fim >= inicio),
  ativo boolean not null default true,
  atualizado_por uuid not null references public.profiles (id),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index medicamentos_idoso_idx on public.medicamentos (idoso_id);

create table public.consultas (
  id uuid primary key default gen_random_uuid(),
  idoso_id uuid not null references public.profiles (id) on delete cascade,
  data date not null,
  hora time not null,
  com_quem text not null check (char_length(com_quem) between 1 and 80),
  local text check (char_length(local) <= 120),
  atualizado_por uuid not null references public.profiles (id),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index consultas_idoso_idx on public.consultas (idoso_id, data);

create table public.faturas (
  id uuid primary key default gen_random_uuid(),
  idoso_id uuid not null references public.profiles (id) on delete cascade,
  descricao text not null check (char_length(descricao) between 1 and 80),
  categoria public.categoria_fatura not null default 'outros',
  valor numeric(10, 2) not null check (valor > 0),
  vencimento date not null,
  recorrente boolean not null default false,
  -- Dia original da recorrente: a de 31 vence em 28/02 e volta a 31 em março (RN-22).
  dia_vencimento smallint check (dia_vencimento between 1 and 31),
  codigo_pagamento text check (char_length(codigo_pagamento) <= 500),
  pago_em timestamptz,
  criado_em timestamptz not null default now()
);

create index faturas_idoso_idx on public.faturas (idoso_id, vencimento);

-- ---------------------------------------------------------------------------
-- Funções das policies
-- ---------------------------------------------------------------------------

-- A linha mais recente de consentimento de saúde do idoso é um aceite? (RN-55)
create function public.tem_consentimento_saude(p_idoso uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select aceito from public.consentimentos
    where usuario_id = p_idoso and tipo = 'dados_saude'
    order by registrado_em desc, id desc
    limit 1
  ), false);
$$;

-- O usuário logado é este idoso? (o papel vem do perfil, não do token)
create function public.sou_o_idoso(p_idoso uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_idoso = (select auth.uid()) and exists (
    select 1 from public.profiles where id = p_idoso and papel = 'idoso'
  );
$$;

revoke all on function public.tem_consentimento_saude(uuid) from public, anon;
revoke all on function public.sou_o_idoso(uuid) from public, anon;
grant execute on function public.tem_consentimento_saude(uuid) to authenticated;
grant execute on function public.sou_o_idoso(uuid) to authenticated;

-- Quem alterou e quando: o cliente não escolhe (base das atividades da fase 2B).
create function public.carimbar_alteracao() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.atualizado_por := (select auth.uid());
  new.atualizado_em := now();
  return new;
end;
$$;

create trigger medicamentos_carimbo before insert or update on public.medicamentos
  for each row execute function public.carimbar_alteracao();
create trigger consultas_carimbo before insert or update on public.consultas
  for each row execute function public.carimbar_alteracao();

-- ---------------------------------------------------------------------------
-- Permissões e RLS
-- ---------------------------------------------------------------------------

revoke all on table public.medicamentos, public.consultas, public.faturas from anon, authenticated;
-- Remédio não se apaga, se para (RN-14): sem delete.
grant select, insert, update on table public.medicamentos to authenticated;
grant select, insert, update, delete on table public.consultas, public.faturas to authenticated;

alter table public.medicamentos enable row level security;
alter table public.consultas enable row level security;
alter table public.faturas enable row level security;

create policy medicamentos_select on public.medicamentos for select to authenticated
  using (public.sou_o_idoso(idoso_id) or public.tem_vinculo_ativo(idoso_id));
create policy medicamentos_insert on public.medicamentos for insert to authenticated
  with check (
    (public.sou_o_idoso(idoso_id) or public.tem_vinculo_ativo(idoso_id))
    and public.tem_consentimento_saude(idoso_id)
  );
create policy medicamentos_update on public.medicamentos for update to authenticated
  using (public.sou_o_idoso(idoso_id) or public.tem_vinculo_ativo(idoso_id))
  with check (
    (public.sou_o_idoso(idoso_id) or public.tem_vinculo_ativo(idoso_id))
    and public.tem_consentimento_saude(idoso_id)
  );

create policy consultas_select on public.consultas for select to authenticated
  using (public.sou_o_idoso(idoso_id) or public.tem_vinculo_ativo(idoso_id));
create policy consultas_insert on public.consultas for insert to authenticated
  with check (
    (public.sou_o_idoso(idoso_id) or public.tem_vinculo_ativo(idoso_id))
    and public.tem_consentimento_saude(idoso_id)
  );
create policy consultas_update on public.consultas for update to authenticated
  using (public.sou_o_idoso(idoso_id) or public.tem_vinculo_ativo(idoso_id))
  with check (
    (public.sou_o_idoso(idoso_id) or public.tem_vinculo_ativo(idoso_id))
    and public.tem_consentimento_saude(idoso_id)
  );
create policy consultas_delete on public.consultas for delete to authenticated
  using (public.sou_o_idoso(idoso_id) or public.tem_vinculo_ativo(idoso_id));

-- Contas: só o próprio idoso, em tudo. Nenhuma policy cita o cuidador (RN-24).
create policy faturas_dono on public.faturas for all to authenticated
  using (public.sou_o_idoso(idoso_id))
  with check (public.sou_o_idoso(idoso_id));

-- ---------------------------------------------------------------------------
-- Conta paga e recorrência (RN-22)
-- ---------------------------------------------------------------------------

-- Mesmo dia no mês seguinte; se o mês não tiver o dia, o último dia do mês.
create function public.proximo_vencimento(p_atual date, p_dia smallint) returns date
language sql immutable set search_path = '' as $$
  select least(
    (date_trunc('month', p_atual) + interval '1 month')::date + (p_dia - 1),
    (date_trunc('month', p_atual) + interval '2 months' - interval '1 day')::date
  );
$$;

-- Marca como paga e, se for recorrente, cria a do mês seguinte. Roda com os direitos de
-- quem chama: a RLS garante que só o idoso dono chega à conta.
create function public.marcar_fatura_paga(p_fatura uuid) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v public.faturas;
  v_dia smallint;
  v_nova uuid;
begin
  select * into v from public.faturas where id = p_fatura for update;
  if not found then
    raise exception 'FATURA_NAO_ENCONTRADA';
  end if;
  if v.pago_em is not null then
    raise exception 'FATURA_JA_PAGA';
  end if;

  update public.faturas set pago_em = now() where id = p_fatura;

  if v.recorrente then
    v_dia := coalesce(v.dia_vencimento, extract(day from v.vencimento)::smallint);
    insert into public.faturas
      (idoso_id, descricao, categoria, valor, vencimento, recorrente, dia_vencimento, codigo_pagamento)
    values
      (v.idoso_id, v.descricao, v.categoria, v.valor,
       public.proximo_vencimento(v.vencimento, v_dia), true, v_dia, null)
    returning id into v_nova;
  end if;

  return v_nova;
end;
$$;

revoke all on function public.proximo_vencimento(date, smallint) from public, anon;
revoke all on function public.marcar_fatura_paga(uuid) from public, anon;
grant execute on function public.proximo_vencimento(date, smallint) to authenticated;
grant execute on function public.marcar_fatura_paga(uuid) to authenticated;

-- O cuidador altera remédio e consulta, e o celular do idoso precisa ver na hora.
alter publication supabase_realtime add table public.medicamentos, public.consultas;
