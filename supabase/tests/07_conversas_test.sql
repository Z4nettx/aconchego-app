-- Conversas e Alerta para todos (RN-35, RN-77).
--   I  idoso; C1 e C2 cuidadores ativos; C3 pendente; C4 com vínculo encerrado;
--   T  sem vínculo; J outro idoso, sem cuidador
begin;
create extension if not exists pgtap with schema extensions;
select plan(16);

insert into auth.users (id, email) values
  ('c0c0c0c0-0000-0000-0000-000000000001', 'i@teste.local'),
  ('c0c0c0c0-0000-0000-0000-000000000002', 'c1@teste.local'),
  ('c0c0c0c0-0000-0000-0000-000000000003', 'c2@teste.local'),
  ('c0c0c0c0-0000-0000-0000-000000000004', 'c3@teste.local'),
  ('c0c0c0c0-0000-0000-0000-000000000005', 'c4@teste.local'),
  ('c0c0c0c0-0000-0000-0000-000000000006', 't@teste.local'),
  ('c0c0c0c0-0000-0000-0000-000000000007', 'j@teste.local');
insert into public.profiles (id, papel, nome) values
  ('c0c0c0c0-0000-0000-0000-000000000001', 'idoso', 'Idoso'),
  ('c0c0c0c0-0000-0000-0000-000000000002', 'responsavel', 'C1'),
  ('c0c0c0c0-0000-0000-0000-000000000003', 'responsavel', 'C2'),
  ('c0c0c0c0-0000-0000-0000-000000000004', 'responsavel', 'C3'),
  ('c0c0c0c0-0000-0000-0000-000000000005', 'responsavel', 'C4'),
  ('c0c0c0c0-0000-0000-0000-000000000006', 'responsavel', 'T'),
  ('c0c0c0c0-0000-0000-0000-000000000007', 'idoso', 'J');
insert into public.vinculos (id, idoso_id, responsavel_id, status, respondido_em, encerrado_em) values
  ('d0d0d0d0-0000-0000-0000-000000000001', 'c0c0c0c0-0000-0000-0000-000000000001', 'c0c0c0c0-0000-0000-0000-000000000002', 'ativo', now(), null),
  ('d0d0d0d0-0000-0000-0000-000000000002', 'c0c0c0c0-0000-0000-0000-000000000001', 'c0c0c0c0-0000-0000-0000-000000000003', 'ativo', now(), null),
  ('d0d0d0d0-0000-0000-0000-000000000003', 'c0c0c0c0-0000-0000-0000-000000000001', 'c0c0c0c0-0000-0000-0000-000000000004', 'pendente', null, null),
  ('d0d0d0d0-0000-0000-0000-000000000004', 'c0c0c0c0-0000-0000-0000-000000000001', 'c0c0c0c0-0000-0000-0000-000000000005', 'encerrado', now(), now());
insert into public.mensagens (vinculo_id, autor_id, texto) values
  ('d0d0d0d0-0000-0000-0000-000000000004', 'c0c0c0c0-0000-0000-0000-000000000005', 'Conversa antiga');

set local role authenticated;

-- ---------------------------------------------------------------- I (idoso)
set local request.jwt.claim.sub = 'c0c0c0c0-0000-0000-0000-000000000001';
select lives_ok($$insert into public.mensagens (vinculo_id, texto)
  values ('d0d0d0d0-0000-0000-0000-000000000001', 'Oi, filha')$$, 'idoso escreve para o cuidador ativo');
select throws_ok($$insert into public.mensagens (vinculo_id, texto)
  values ('d0d0d0d0-0000-0000-0000-000000000003', 'Oi')$$, '42501', null, 'vínculo pendente não tem conversa');
select throws_ok($$insert into public.mensagens (vinculo_id, autor_id, texto)
  values ('d0d0d0d0-0000-0000-0000-000000000001', 'c0c0c0c0-0000-0000-0000-000000000002', 'Falso')$$,
  '42501', null, 'ninguém escreve em nome do outro');
select results_eq($$select texto from public.mensagens where vinculo_id = 'd0d0d0d0-0000-0000-0000-000000000004'$$,
  array['Conversa antiga'], 'idoso guarda a conversa do vínculo encerrado (RN-12)');
select results_eq($$select public.alertar_todos('  Preciso de ajuda  ')$$, array[2],
  'alerta vai para os dois cuidadores ativos');
select throws_ok($$select public.alertar_todos('   ')$$, 'P0001', 'ALERTA_VAZIO', 'alerta sem texto é recusado');

-- ---------------------------------------------------------------- C1 (ativo)
set local request.jwt.claim.sub = 'c0c0c0c0-0000-0000-0000-000000000002';
select results_eq($$select count(*) from public.mensagens$$, array[2::bigint],
  'C1 vê só a própria conversa: a mensagem e o alerta');
select lives_ok($$insert into public.mensagens (vinculo_id, texto)
  values ('d0d0d0d0-0000-0000-0000-000000000001', 'Oi, pai')$$, 'cuidador responde');
select throws_ok($$insert into public.mensagens (vinculo_id, texto, alerta)
  values ('d0d0d0d0-0000-0000-0000-000000000001', 'Alerta falso', true)$$, '42501', null,
  'cuidador não manda alerta');
update public.mensagens set lida_em = now() where autor_id = 'c0c0c0c0-0000-0000-0000-000000000001';
select is_empty($$select 1 from public.mensagens where autor_id = 'c0c0c0c0-0000-0000-0000-000000000001' and lida_em is null$$,
  'cuidador marca como lidas as mensagens do idoso');
update public.mensagens set lida_em = now() where autor_id = 'c0c0c0c0-0000-0000-0000-000000000002';
select results_eq($$select count(*) from public.mensagens where lida_em is null$$, array[1::bigint],
  'ninguém marca como lida a própria mensagem');
select throws_ok($$update public.mensagens set texto = 'editado'$$, '42501', null, 'mensagem não se edita');
select throws_ok($$delete from public.mensagens$$, '42501', null, 'mensagem não se apaga');

-- ---------------------------------------------------------------- C2, C4, T, J
set local request.jwt.claim.sub = 'c0c0c0c0-0000-0000-0000-000000000003';
select results_eq($$select texto from public.mensagens where alerta$$, array['Preciso de ajuda'],
  'C2 recebe o alerta, sem os espaços');
set local request.jwt.claim.sub = 'c0c0c0c0-0000-0000-0000-000000000005';
select is_empty($$select 1 from public.mensagens$$, 'vínculo encerrado: o cuidador perde a conversa');
set local request.jwt.claim.sub = 'c0c0c0c0-0000-0000-0000-000000000007';
select throws_ok($$select public.alertar_todos('Socorro')$$, 'P0001', 'SEM_CUIDADORES',
  'sem cuidador ativo, o alerta avisa');

select * from finish();
rollback;
