-- Conversa de texto entre o idoso e cada cuidador (RN-35, só texto; áudio e push na
-- fase 5) e o "Alerta para todos" do idoso (RN-77).

create table public.mensagens (
  id uuid primary key default gen_random_uuid(),
  vinculo_id uuid not null references public.vinculos (id) on delete cascade,
  autor_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  texto text not null check (char_length(btrim(texto)) between 1 and 1000),
  -- Mandada pelo "Alerta para todos": o cuidador vê em destaque.
  alerta boolean not null default false,
  criada_em timestamptz not null default now(),
  lida_em timestamptz
);

create index mensagens_vinculo_idx on public.mensagens (vinculo_id, criada_em desc);

-- Quem lê a conversa: o idoso sempre (o histórico fica com ele, RN-12) e o cuidador
-- só enquanto o vínculo está ativo.
create function public.posso_ler_conversa(p_vinculo uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.vinculos
    where id = p_vinculo
      and (
        idoso_id = (select auth.uid())
        or (responsavel_id = (select auth.uid()) and status = 'ativo')
      )
  );
$$;

-- Quem escreve: os dois lados, só com o vínculo ativo.
create function public.posso_escrever_conversa(p_vinculo uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.vinculos
    where id = p_vinculo
      and status = 'ativo'
      and (select auth.uid()) in (idoso_id, responsavel_id)
  );
$$;

-- Alerta só sai do idoso do vínculo.
create function public.sou_o_idoso_do_vinculo(p_vinculo uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.vinculos where id = p_vinculo and idoso_id = (select auth.uid())
  );
$$;

revoke all on function public.posso_ler_conversa(uuid) from public, anon;
revoke all on function public.posso_escrever_conversa(uuid) from public, anon;
revoke all on function public.sou_o_idoso_do_vinculo(uuid) from public, anon;
grant execute on function public.posso_ler_conversa(uuid) to authenticated;
grant execute on function public.posso_escrever_conversa(uuid) to authenticated;
grant execute on function public.sou_o_idoso_do_vinculo(uuid) to authenticated;

revoke all on table public.mensagens from anon, authenticated;
grant select, insert on table public.mensagens to authenticated;
-- Só a marca de leitura muda depois de enviada; mensagem não se edita nem se apaga.
grant update (lida_em) on table public.mensagens to authenticated;

alter table public.mensagens enable row level security;

create policy mensagens_select on public.mensagens for select to authenticated
  using (public.posso_ler_conversa(vinculo_id));

create policy mensagens_insert on public.mensagens for insert to authenticated
  with check (
    autor_id = (select auth.uid())
    and lida_em is null
    and public.posso_escrever_conversa(vinculo_id)
    and (not alerta or public.sou_o_idoso_do_vinculo(vinculo_id))
  );

-- Marca como lida só quem recebeu.
create policy mensagens_ler on public.mensagens for update to authenticated
  using (autor_id <> (select auth.uid()) and public.posso_ler_conversa(vinculo_id))
  with check (autor_id <> (select auth.uid()) and public.posso_ler_conversa(vinculo_id));

-- RN-77: a mesma mensagem para todos os cuidadores ativos, numa transação só.
-- Security invoker: cada linha passa pela policy de insert acima.
create function public.alertar_todos(p_texto text) returns integer
language plpgsql security invoker set search_path = '' as $$
declare
  v_total integer;
begin
  if char_length(btrim(coalesce(p_texto, ''))) = 0 then
    raise exception 'ALERTA_VAZIO';
  end if;
  insert into public.mensagens (vinculo_id, autor_id, texto, alerta)
  select v.id, (select auth.uid()), btrim(p_texto), true
  from public.vinculos v
  where v.idoso_id = (select auth.uid()) and v.status = 'ativo';
  get diagnostics v_total = row_count;
  if v_total = 0 then
    raise exception 'SEM_CUIDADORES';
  end if;
  return v_total;
end;
$$;

revoke all on function public.alertar_todos(text) from public, anon;
grant execute on function public.alertar_todos(text) to authenticated;

alter publication supabase_realtime add table public.mensagens;
