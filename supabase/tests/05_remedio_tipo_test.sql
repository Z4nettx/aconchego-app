-- Tipo, quantidade e massa do remédio (RN-13) e conta de mercado (RN-73).
begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

insert into auth.users (id, email) values ('ffffffff-0000-0000-0000-000000000001', 'a@teste.local');
insert into public.profiles (id, papel, nome) values ('ffffffff-0000-0000-0000-000000000001', 'idoso', 'Idoso');
insert into public.consentimentos (usuario_id, tipo, versao, aceito)
  values ('ffffffff-0000-0000-0000-000000000001', 'dados_saude', 'v1', true);

set local role authenticated;
set local request.jwt.claim.sub = 'ffffffff-0000-0000-0000-000000000001';

select lives_ok($$
  insert into public.medicamentos (idoso_id, nome, tipo, quantidade, massa_mg, horarios)
  values ('ffffffff-0000-0000-0000-000000000001', 'Dipirona', 'comprimido', 1, 1000, '{08:00}')
$$, 'comprimido com quantidade e mg');
select lives_ok($$
  insert into public.medicamentos (idoso_id, nome, tipo, quantidade, horarios)
  values ('ffffffff-0000-0000-0000-000000000001', 'Vitamina D', 'gotas', 10, '{08:00}')
$$, 'gotas sem mg');
select throws_ok($$
  insert into public.medicamentos (idoso_id, nome, tipo, quantidade, massa_mg, horarios)
  values ('ffffffff-0000-0000-0000-000000000001', 'X', 'gotas', 10, 50, '{08:00}')
$$, '23514', null, 'mg só vale para comprimido');
select throws_ok($$
  insert into public.medicamentos (idoso_id, nome, horarios)
  values ('ffffffff-0000-0000-0000-000000000001', 'X', '{08:00}')
$$, '23514', null, 'sem tipo e sem dosagem é recusado');
select lives_ok($$
  insert into public.medicamentos (idoso_id, nome, dosagem, horarios)
  values ('ffffffff-0000-0000-0000-000000000001', 'Antigo', '1 comprimido', '{08:00}')
$$, 'remédio no formato antigo continua valendo');
select lives_ok($$
  insert into public.faturas (idoso_id, descricao, categoria, valor, vencimento)
  values ('ffffffff-0000-0000-0000-000000000001', 'Mercado do mês', 'mercado', 450, '2027-01-10')
$$, 'conta de mercado');

select * from finish();
rollback;
