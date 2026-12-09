-- Fase 1, task 1.2.1: perfis, vínculo por PIN, tentativas de PIN e consentimentos.
-- Regras: docs/spec.md (RN-01 a RN-12, RN-38, RN-54, RN-55) e docs/plano-mvp.md.
--
-- Toda escrita nestas tabelas passa por funções `security definer` (task 1.2.2).
-- Por isso o papel `authenticated` só recebe SELECT, e `anon` não recebe nada.

create type public.papel_usuario as enum ('idoso', 'responsavel');
create type public.status_vinculo as enum ('pendente', 'ativo', 'encerrado');
create type public.tipo_consentimento as enum ('termos_privacidade', 'dados_saude');

-- ---------------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  papel public.papel_usuario not null,
  nome text not null check (char_length(nome) between 1 and 60),
  criado_em timestamptz not null default now()
);

create table public.pins_vinculo (
  idoso_id uuid primary key references public.profiles (id) on delete cascade,
  pin char(6) not null unique check (pin ~ '^[0-9]{6}$'),
  expira_em timestamptz not null
);

create table public.vinculos (
  id uuid primary key default gen_random_uuid(),
  idoso_id uuid not null references public.profiles (id) on delete cascade,
  responsavel_id uuid not null references public.profiles (id) on delete cascade,
  status public.status_vinculo not null default 'pendente',
  criado_em timestamptz not null default now(),
  respondido_em timestamptz,
  encerrado_em timestamptz,
  check (idoso_id <> responsavel_id),
  -- Vínculo encerrado sempre tem a data de encerramento, e só ele a tem.
  check ((status = 'encerrado') = (encerrado_em is not null))
);

-- RN-11: no máximo um vínculo não encerrado por par idoso e responsável.
create unique index vinculos_par_aberto_uidx
  on public.vinculos (idoso_id, responsavel_id)
  where status <> 'encerrado';

create index vinculos_responsavel_idx on public.vinculos (responsavel_id);

create table public.tentativas_pin (
  id bigint generated always as identity primary key,
  responsavel_id uuid not null references public.profiles (id) on delete cascade,
  acertou boolean not null,
  tentado_em timestamptz not null default now()
);

create index tentativas_pin_resp_idx
  on public.tentativas_pin (responsavel_id, tentado_em);

-- Só inserção: o estado vigente de cada tipo é a linha mais recente (RN-54, RN-55).
create table public.consentimentos (
  id bigint generated always as identity primary key,
  usuario_id uuid not null references public.profiles (id) on delete cascade,
  tipo public.tipo_consentimento not null,
  versao text not null check (char_length(versao) between 1 and 20),
  aceito boolean not null,
  registrado_em timestamptz not null default now()
);

create index consentimentos_usuario_idx
  on public.consentimentos (usuario_id, tipo, registrado_em desc);

-- ---------------------------------------------------------------------------
-- Funções usadas pelas policies
-- ---------------------------------------------------------------------------

-- O responsável logado tem vínculo ATIVO com este idoso? Base de todas as policies
-- das fases seguintes (remédios, faturas, atividades, mensagens).
create function public.tem_vinculo_ativo(p_idoso uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.vinculos
    where idoso_id = p_idoso
      and responsavel_id = (select auth.uid())
      and status = 'ativo'
  );
$$;

-- Existe vínculo NÃO encerrado (pendente ou ativo) entre o usuário logado e esta
-- pessoa, em qualquer sentido? Serve para ler só o nome: o responsável vê o idoso
-- pendente (RN-38) e o idoso vê quem pediu o vínculo, para poder aceitar (RN-09).
create function public.vinculo_aberto_com(p_outro uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.vinculos
    where status <> 'encerrado'
      and (
        (idoso_id = p_outro and responsavel_id = (select auth.uid()))
        or (responsavel_id = p_outro and idoso_id = (select auth.uid()))
      )
  );
$$;

revoke all on function public.tem_vinculo_ativo(uuid) from public, anon;
revoke all on function public.vinculo_aberto_com(uuid) from public, anon;
grant execute on function public.tem_vinculo_ativo(uuid) to authenticated;
grant execute on function public.vinculo_aberto_com(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Permissões de tabela: leitura para quem está logado, nenhuma escrita direta
-- ---------------------------------------------------------------------------

revoke all on table
  public.profiles, public.pins_vinculo, public.vinculos,
  public.tentativas_pin, public.consentimentos
from anon, authenticated;

grant select on table
  public.profiles, public.vinculos, public.consentimentos
to authenticated;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.pins_vinculo enable row level security;
alter table public.vinculos enable row level security;
alter table public.tentativas_pin enable row level security;
alter table public.consentimentos enable row level security;

-- pins_vinculo e tentativas_pin ficam sem policy de propósito: só funções
-- `security definer` tocam nelas.

create policy profiles_select on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or public.vinculo_aberto_com(id));

create policy vinculos_select on public.vinculos
  for select to authenticated
  using (
    idoso_id = (select auth.uid())
    or responsavel_id = (select auth.uid())
  );

create policy consentimentos_select on public.consentimentos
  for select to authenticated
  using (usuario_id = (select auth.uid()));
