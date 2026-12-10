-- RN-14 revisada: quem pode alterar o remédio pode excluir; os outros não apagam nada.
begin;
create extension if not exists pgtap with schema extensions;
select plan(4);

insert into auth.users (id, email) values
  ('abababab-0000-0000-0000-000000000001', 'a@teste.local'),
  ('abababab-0000-0000-0000-000000000002', 'r@teste.local'),
  ('abababab-0000-0000-0000-000000000003', 't@teste.local');
insert into public.profiles (id, papel, nome) values
  ('abababab-0000-0000-0000-000000000001', 'idoso', 'Idoso'),
  ('abababab-0000-0000-0000-000000000002', 'responsavel', 'Ativo'),
  ('abababab-0000-0000-0000-000000000003', 'responsavel', 'Terceiro');
insert into public.vinculos (idoso_id, responsavel_id, status, respondido_em) values
  ('abababab-0000-0000-0000-000000000001', 'abababab-0000-0000-0000-000000000002', 'ativo', now());
-- O carimbo de alteração lê o login: o cadastro sai como o próprio idoso.
set local request.jwt.claim.sub = 'abababab-0000-0000-0000-000000000001';
insert into public.medicamentos (id, idoso_id, nome, tipo, quantidade, horarios, atualizado_por) values
  ('acacacac-0000-0000-0000-000000000001', 'abababab-0000-0000-0000-000000000001', 'Um', 'gotas', 10, '{08:00}',
   'abababab-0000-0000-0000-000000000001'),
  ('acacacac-0000-0000-0000-000000000002', 'abababab-0000-0000-0000-000000000001', 'Dois', 'gotas', 10, '{08:00}',
   'abababab-0000-0000-0000-000000000001');

set local role authenticated;

set local request.jwt.claim.sub = 'abababab-0000-0000-0000-000000000003';
delete from public.medicamentos;
reset role;
select results_eq($$select count(*) from public.medicamentos where idoso_id = 'abababab-0000-0000-0000-000000000001'$$,
  array[2::bigint], 'sem vínculo não apaga remédio de ninguém');
set local role authenticated;

set local request.jwt.claim.sub = 'abababab-0000-0000-0000-000000000002';
select lives_ok($$delete from public.medicamentos where id = 'acacacac-0000-0000-0000-000000000002'$$,
  'cuidador ativo exclui remédio do idoso');

set local request.jwt.claim.sub = 'abababab-0000-0000-0000-000000000001';
select lives_ok($$delete from public.medicamentos where id = 'acacacac-0000-0000-0000-000000000001'$$,
  'idoso exclui o próprio remédio');
select is_empty($$select 1 from public.medicamentos$$, 'os dois foram excluídos');

select * from finish();
rollback;
