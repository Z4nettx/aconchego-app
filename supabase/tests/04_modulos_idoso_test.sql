-- Testes da fase 2A: RLS de remédios, consultas e contas, e recorrência de conta.
-- Rodar com: npx supabase test db
--
-- Personagens:
--   A  idoso com consentimento de saúde
--   B  idoso sem consentimento de saúde
--   R1 cuidador com vínculo ATIVO com A
--   R2 cuidador com vínculo PENDENTE com A
--   T  cuidador sem vínculo
begin;
create extension if not exists pgtap with schema extensions;
select plan(28);

insert into auth.users (id, email) values
  ('bbbbbbbb-0000-0000-0000-000000000001', 'a@teste.local'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'b@teste.local'),
  ('bbbbbbbb-0000-0000-0000-000000000003', 'r1@teste.local'),
  ('bbbbbbbb-0000-0000-0000-000000000004', 'r2@teste.local'),
  ('bbbbbbbb-0000-0000-0000-000000000005', 't@teste.local');

insert into public.profiles (id, papel, nome) values
  ('bbbbbbbb-0000-0000-0000-000000000001', 'idoso', 'Idoso A'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'idoso', 'Idoso B'),
  ('bbbbbbbb-0000-0000-0000-000000000003', 'responsavel', 'Resp Ativo'),
  ('bbbbbbbb-0000-0000-0000-000000000004', 'responsavel', 'Resp Pendente'),
  ('bbbbbbbb-0000-0000-0000-000000000005', 'responsavel', 'Terceiro');

insert into public.vinculos (idoso_id, responsavel_id, status, respondido_em) values
  ('bbbbbbbb-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000003', 'ativo', now()),
  ('bbbbbbbb-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000004', 'pendente', null);

insert into public.consentimentos (usuario_id, tipo, versao, aceito, registrado_em) values
  ('bbbbbbbb-0000-0000-0000-000000000001', 'dados_saude', 'v1', true, now() - interval '1 day'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'dados_saude', 'v1', false, now() - interval '1 day');

-- ---------------------------------------------------------------- A (idoso)
set local role authenticated;
set local request.jwt.claim.sub = 'bbbbbbbb-0000-0000-0000-000000000001';

select lives_ok($$
  insert into public.medicamentos (id, idoso_id, nome, dosagem, horarios, atualizado_por)
  values ('cccccccc-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000001',
          'Losartana', '1 comprimido', '{08:00,20:00}', 'bbbbbbbb-0000-0000-0000-000000000005')
$$, 'idoso com consentimento cadastra remédio');
select results_eq(
  $$select atualizado_por::text from public.medicamentos where id = 'cccccccc-0000-0000-0000-000000000001'$$,
  array['bbbbbbbb-0000-0000-0000-000000000001'], 'atualizado_por vem do login, não do cliente');
select throws_ok($$
  insert into public.medicamentos (idoso_id, nome, dosagem, horarios, inicio, fim, atualizado_por)
  values ('bbbbbbbb-0000-0000-0000-000000000001', 'X', '1', '{08:00}', '2026-12-10', '2026-12-01',
          'bbbbbbbb-0000-0000-0000-000000000001')
$$, '23514', null, 'fim antes do início é recusado');
select ok(has_table_privilege('authenticated', 'public.medicamentos', 'delete'),
  'remédio pode ser excluído (RN-14 revisada)');
select lives_ok($$
  insert into public.consultas (id, idoso_id, data, hora, com_quem, atualizado_por)
  values ('dddddddd-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000001',
          '2026-12-20', '14:30', 'Cardiologista', 'bbbbbbbb-0000-0000-0000-000000000001')
$$, 'idoso cadastra consulta');
select lives_ok($$
  insert into public.faturas (id, idoso_id, descricao, categoria, valor, vencimento, recorrente)
  values ('eeeeeeee-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000001',
          'Luz', 'luz', 150.75, '2027-01-31', true)
$$, 'idoso cadastra conta');
select throws_ok($$
  insert into public.faturas (idoso_id, descricao, valor, vencimento)
  values ('bbbbbbbb-0000-0000-0000-000000000001', 'Zero', 0, '2027-01-10')
$$, '23514', null, 'conta de valor zero é recusada');

-- RN-22: a de 31/01 gera 28/02, e a de 28/02 volta a 31/03.
select isnt(public.marcar_fatura_paga('eeeeeeee-0000-0000-0000-000000000001'), null,
  'marcar recorrente como paga cria a do mês seguinte');
select results_eq(
  $$select vencimento from public.faturas where pago_em is null order by vencimento$$,
  array['2027-02-28'::date], 'a de 31 de janeiro vence em 28 de fevereiro');
select results_eq(
  $$select count(*) from public.faturas where id = 'eeeeeeee-0000-0000-0000-000000000001' and pago_em is not null$$,
  array[1::bigint], 'a original fica paga');
select throws_ok($$select public.marcar_fatura_paga('eeeeeeee-0000-0000-0000-000000000001')$$,
  'P0001', 'FATURA_JA_PAGA', 'pagar duas vezes é recusado');
select lives_ok($$select public.marcar_fatura_paga(id) from public.faturas where pago_em is null$$,
  'paga a de fevereiro');
select results_eq(
  $$select vencimento from public.faturas where pago_em is null$$,
  array['2027-03-31'::date], 'em março volta ao dia 31');
select results_eq(
  $$select public.proximo_vencimento('2028-01-31', 31::smallint)$$,
  array['2028-02-29'::date], 'ano bissexto vence em 29 de fevereiro');

-- ---------------------------------------------------------------- R1 (ativo)
set local request.jwt.claim.sub = 'bbbbbbbb-0000-0000-0000-000000000003';

select lives_ok($$
  insert into public.medicamentos (idoso_id, nome, dosagem, horarios, atualizado_por)
  values ('bbbbbbbb-0000-0000-0000-000000000001', 'Metformina', '500mg', '{12:00}',
          'bbbbbbbb-0000-0000-0000-000000000003')
$$, 'cuidador ativo cadastra remédio do idoso');
select results_eq($$select count(*) from public.medicamentos$$, array[2::bigint],
  'cuidador ativo vê os remédios do idoso');
select results_eq($$select count(*) from public.consultas$$, array[1::bigint],
  'cuidador ativo vê as consultas do idoso');
select is_empty($$select 1 from public.faturas$$, 'cuidador não vê nenhuma conta (RN-24)');
select throws_ok($$
  insert into public.faturas (idoso_id, descricao, valor, vencimento)
  values ('bbbbbbbb-0000-0000-0000-000000000001', 'Golpe', 10, '2027-01-10')
$$, '42501', null, 'cuidador não cria conta para o idoso');
select throws_ok($$select public.marcar_fatura_paga('eeeeeeee-0000-0000-0000-000000000001')$$,
  'P0001', 'FATURA_NAO_ENCONTRADA', 'para o cuidador, a conta do idoso não existe');
select lives_ok($$delete from public.consultas where id = 'dddddddd-0000-0000-0000-000000000001'$$,
  'cuidador ativo exclui consulta');

-- ---------------------------------------------------------------- R2 (pendente) e T
set local request.jwt.claim.sub = 'bbbbbbbb-0000-0000-0000-000000000004';
select is_empty($$select 1 from public.medicamentos$$, 'cuidador pendente não vê remédios');

set local request.jwt.claim.sub = 'bbbbbbbb-0000-0000-0000-000000000005';
select is_empty($$select 1 from public.medicamentos$$, 'sem vínculo não vê remédios');
select throws_ok($$
  insert into public.consultas (idoso_id, data, hora, com_quem, atualizado_por)
  values ('bbbbbbbb-0000-0000-0000-000000000001', '2026-12-20', '10:00', 'X',
          'bbbbbbbb-0000-0000-0000-000000000005')
$$, '42501', null, 'sem vínculo não cria consulta');
select throws_ok($$
  insert into public.faturas (idoso_id, descricao, valor, vencimento)
  values ('bbbbbbbb-0000-0000-0000-000000000005', 'Minha', 10, '2027-01-10')
$$, '42501', null, 'cuidador não tem contas próprias');

-- ---------------------------------------------------------------- B (sem consentimento)
set local request.jwt.claim.sub = 'bbbbbbbb-0000-0000-0000-000000000002';
select throws_ok($$
  insert into public.medicamentos (idoso_id, nome, dosagem, horarios, atualizado_por)
  values ('bbbbbbbb-0000-0000-0000-000000000002', 'X', '1', '{08:00}',
          'bbbbbbbb-0000-0000-0000-000000000002')
$$, '42501', null, 'sem consentimento de saúde não cadastra remédio (RN-55)');

-- ---------------------------------------------------------------- A retira o consentimento
reset role;
insert into public.consentimentos (usuario_id, tipo, versao, aceito) values
  ('bbbbbbbb-0000-0000-0000-000000000001', 'dados_saude', 'v1', false);
set local role authenticated;
set local request.jwt.claim.sub = 'bbbbbbbb-0000-0000-0000-000000000001';

select throws_ok($$
  update public.medicamentos set dosagem = '2 comprimidos'
  where id = 'cccccccc-0000-0000-0000-000000000001'
$$, '42501', null, 'depois de retirar o consentimento, não altera remédio');
select lives_ok($$delete from public.faturas$$, 'idoso exclui as próprias contas');

select * from finish();
rollback;
