-- Testes da task 1.2.1: RLS, permissões de tabela e restrições de perfis e vínculos.
-- Rodar com: npx supabase test db
--
-- Personagens (todos criados aqui, dentro da transação, e desfeitos no rollback):
--   A  idoso
--   R1 responsável com vínculo ATIVO com A
--   R2 responsável com vínculo PENDENTE com A
--   R3 responsável com vínculo ENCERRADO com A
--   T  responsável sem nenhum vínculo
begin;
create extension if not exists pgtap with schema extensions;
select plan(43);

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'a@teste.local'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'r1@teste.local'),
  ('aaaaaaaa-0000-0000-0000-000000000003', 'r2@teste.local'),
  ('aaaaaaaa-0000-0000-0000-000000000004', 'r3@teste.local'),
  ('aaaaaaaa-0000-0000-0000-000000000005', 't@teste.local');

insert into public.profiles (id, papel, nome) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'idoso', 'Idoso A'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'responsavel', 'Resp Ativo'),
  ('aaaaaaaa-0000-0000-0000-000000000003', 'responsavel', 'Resp Pendente'),
  ('aaaaaaaa-0000-0000-0000-000000000004', 'responsavel', 'Resp Encerrado'),
  ('aaaaaaaa-0000-0000-0000-000000000005', 'responsavel', 'Terceiro');

insert into public.vinculos (idoso_id, responsavel_id, status, respondido_em, encerrado_em) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000002', 'ativo', now(), null),
  ('aaaaaaaa-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000003', 'pendente', null, null),
  ('aaaaaaaa-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000004', 'encerrado', now(), now());

insert into public.consentimentos (usuario_id, tipo, versao, aceito) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'dados_saude', 'v1', true),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'termos_privacidade', 'v1', true);

-- ---------------------------------------------------------------- anon
set local role anon;
select throws_ok($$select * from public.profiles$$, '42501', null,
  'anon não lê profiles');
select throws_ok($$select * from public.vinculos$$, '42501', null,
  'anon não lê vinculos');

-- ---------------------------------------------------------------- T (sem vínculo)
set local role authenticated;
set local request.jwt.claim.sub = 'aaaaaaaa-0000-0000-0000-000000000005';

select is_empty(
  $$select 1 from public.profiles where id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  'sem vínculo, não lê o perfil do idoso');
select is_empty($$select 1 from public.vinculos$$,
  'sem vínculo, não lê nenhum vínculo');
select results_eq(
  $$select nome from public.profiles where id = 'aaaaaaaa-0000-0000-0000-000000000005'$$,
  array['Terceiro'], 'lê o próprio perfil');
select is_empty(
  $$select 1 from public.consentimentos where usuario_id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  'não lê consentimentos de outra pessoa');
select results_eq(
  $$select public.tem_vinculo_ativo('aaaaaaaa-0000-0000-0000-000000000001')$$,
  array[false], 'sem vínculo, tem_vinculo_ativo é falso');

-- ---------------------------------------------------------------- A (idoso)
set local request.jwt.claim.sub = 'aaaaaaaa-0000-0000-0000-000000000001';

select results_eq(
  $$select nome from public.profiles where id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  array['Idoso A'], 'idoso lê o próprio perfil');
select results_eq($$select count(*) from public.vinculos$$, array[3::bigint],
  'idoso vê os 3 vínculos em que participa');
select results_eq(
  $$select nome from public.profiles where id = 'aaaaaaaa-0000-0000-0000-000000000002'$$,
  array['Resp Ativo'], 'idoso lê o perfil do responsável com vínculo ativo');
select results_eq(
  $$select nome from public.profiles where id = 'aaaaaaaa-0000-0000-0000-000000000003'$$,
  array['Resp Pendente'], 'idoso lê o nome de quem pediu o vínculo (para poder aceitar, RN-09)');
select is_empty(
  $$select 1 from public.profiles where id = 'aaaaaaaa-0000-0000-0000-000000000004'$$,
  'idoso não lê o perfil de quem teve o vínculo encerrado');
select results_eq(
  $$select count(*) from public.consentimentos where usuario_id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  array[1::bigint], 'idoso lê os próprios consentimentos');

-- ---------------------------------------------------------------- R1 (vínculo ativo)
set local request.jwt.claim.sub = 'aaaaaaaa-0000-0000-0000-000000000002';

select results_eq(
  $$select public.tem_vinculo_ativo('aaaaaaaa-0000-0000-0000-000000000001')$$,
  array[true], 'vínculo ativo: tem_vinculo_ativo é verdadeiro');
select results_eq(
  $$select nome from public.profiles where id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  array['Idoso A'], 'vínculo ativo: lê o perfil do idoso');
select results_eq($$select count(*) from public.vinculos$$, array[1::bigint],
  'responsável vê só o próprio vínculo');
select is_empty(
  $$select 1 from public.consentimentos where usuario_id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  'responsável não lê os consentimentos do idoso');

-- ---------------------------------------------------------------- R2 (pendente)
set local request.jwt.claim.sub = 'aaaaaaaa-0000-0000-0000-000000000003';

select results_eq(
  $$select public.tem_vinculo_ativo('aaaaaaaa-0000-0000-0000-000000000001')$$,
  array[false], 'vínculo pendente: tem_vinculo_ativo é falso');
select results_eq(
  $$select nome from public.profiles where id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  array['Idoso A'], 'vínculo pendente: lê só o nome do idoso (RN-38)');

-- ---------------------------------------------------------------- R3 (encerrado)
set local request.jwt.claim.sub = 'aaaaaaaa-0000-0000-0000-000000000004';

select is_empty(
  $$select 1 from public.profiles where id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  'vínculo encerrado: não lê mais o perfil do idoso');
select results_eq(
  $$select public.tem_vinculo_ativo('aaaaaaaa-0000-0000-0000-000000000001')$$,
  array[false], 'vínculo encerrado: tem_vinculo_ativo é falso');

-- ---------------------------------------------------------------- escrita direta (R1 logado)
set local request.jwt.claim.sub = 'aaaaaaaa-0000-0000-0000-000000000002';

select throws_ok(
  $$insert into public.vinculos (idoso_id, responsavel_id, status)
    values ('aaaaaaaa-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000005', 'ativo')$$,
  '42501', null, 'insert direto em vinculos é negado');
select throws_ok(
  $$update public.vinculos set status = 'ativo'$$,
  '42501', null, 'update direto em vinculos é negado');
select throws_ok($$delete from public.vinculos$$,
  '42501', null, 'delete direto em vinculos é negado');
select throws_ok(
  $$insert into public.profiles (id, papel, nome)
    values (gen_random_uuid(), 'idoso', 'Falso')$$,
  '42501', null, 'insert direto em profiles é negado');
select throws_ok(
  $$update public.profiles set papel = 'idoso'$$,
  '42501', null, 'o papel não pode ser alterado (RN-01)');
select throws_ok($$select * from public.pins_vinculo$$,
  '42501', null, 'pins_vinculo é invisível ao cliente');
select throws_ok($$select * from public.tentativas_pin$$,
  '42501', null, 'tentativas_pin é invisível ao cliente');
select throws_ok(
  $$insert into public.consentimentos (usuario_id, tipo, versao, aceito)
    values ('aaaaaaaa-0000-0000-0000-000000000002', 'dados_saude', 'v1', true)$$,
  '42501', null, 'insert direto em consentimentos é negado');

-- ---------------------------------------------------------------- restrições (como dono do banco)
reset role;

select throws_ok(
  $$insert into public.vinculos (idoso_id, responsavel_id)
    values ('aaaaaaaa-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000002')$$,
  '23505', null, 'RN-11: não existem dois vínculos abertos para o mesmo par');
select throws_ok(
  $$insert into public.vinculos (idoso_id, responsavel_id)
    values ('aaaaaaaa-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001')$$,
  '23514', null, 'ninguém se vincula a si mesmo');
select throws_ok(
  $$insert into public.vinculos (idoso_id, responsavel_id, status)
    values ('aaaaaaaa-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000005', 'encerrado')$$,
  '23514', null, 'vínculo encerrado exige a data de encerramento');
select throws_ok(
  $$insert into public.vinculos (idoso_id, responsavel_id, status, encerrado_em)
    values ('aaaaaaaa-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000005', 'ativo', now())$$,
  '23514', null, 'vínculo não encerrado não pode ter data de encerramento');
select lives_ok(
  $$insert into public.vinculos (idoso_id, responsavel_id)
    values ('aaaaaaaa-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000004')$$,
  'RN-11: depois de encerrado, o mesmo par pode se vincular de novo');

select throws_ok(
  $$insert into public.pins_vinculo (idoso_id, pin, expira_em)
    values ('aaaaaaaa-0000-0000-0000-000000000001', 'abc123', now())$$,
  '23514', null, 'PIN com letras é recusado');
select throws_ok(
  $$insert into public.pins_vinculo (idoso_id, pin, expira_em)
    values ('aaaaaaaa-0000-0000-0000-000000000001', '12345', now())$$,
  '23514', null, 'PIN com menos de 6 dígitos é recusado');
select lives_ok(
  $$insert into public.pins_vinculo (idoso_id, pin, expira_em)
    values ('aaaaaaaa-0000-0000-0000-000000000001', '123456', now() + interval '15 minutes')$$,
  'PIN válido é aceito');
select throws_ok(
  $$insert into public.pins_vinculo (idoso_id, pin, expira_em)
    values ('aaaaaaaa-0000-0000-0000-000000000002', '123456', now() + interval '15 minutes')$$,
  '23505', null, 'dois usuários não têm o mesmo PIN ao mesmo tempo');

select throws_ok(
  $$insert into public.profiles (id, papel, nome)
    values ('aaaaaaaa-0000-0000-0000-000000000099', 'idoso', 'Fantasma')$$,
  '23503', null, 'perfil sem usuário no auth é recusado (chave estrangeira)');

insert into auth.users (id, email)
values ('aaaaaaaa-0000-0000-0000-000000000006', 'sem-perfil@teste.local');
select throws_ok(
  $$insert into public.profiles (id, papel, nome)
    values ('aaaaaaaa-0000-0000-0000-000000000006', 'idoso', '')$$,
  '23514', null, 'nome vazio é recusado');

-- RN-39: apagar o usuário no auth apaga tudo dele em cascata.
select lives_ok(
  $$delete from auth.users where id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  'excluir a conta do idoso funciona');
select is_empty(
  $$select 1 from public.vinculos where idoso_id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  'a exclusão apagou os vínculos do idoso');
select is_empty(
  $$select 1 from public.pins_vinculo where idoso_id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  'a exclusão apagou o PIN do idoso');

select * from finish();
rollback;
