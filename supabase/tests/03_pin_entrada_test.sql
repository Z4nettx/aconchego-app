-- Testes do PIN de entrada (RN-62 a RN-66). Rodar com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

insert into auth.users (id, email, email_confirmed_at) values
  ('cccccccc-0000-0000-0000-000000000001', 'p1@teste.local', now()),
  ('cccccccc-0000-0000-0000-000000000002', 'p2@teste.local', now());

set local role authenticated;
set local request.jwt.claim.sub = 'cccccccc-0000-0000-0000-000000000001';

select results_eq($$select public.tem_pin_entrada()$$, array[false], 'sem PIN no começo');
select throws_ok($$select public.definir_pin_entrada('12a456')$$,
  'P0001', 'PIN_FORMATO_INVALIDO', 'PIN com letra é recusado');
select throws_ok($$select public.conferir_pin_entrada('123456')$$,
  'P0001', 'PIN_NAO_DEFINIDO', 'conferir sem PIN avisa');
select lives_ok($$select public.definir_pin_entrada('123456')$$, 'cria o PIN');
select results_eq($$select public.tem_pin_entrada()$$, array[true], 'agora tem PIN');
select throws_ok($$select public.definir_pin_entrada('654321')$$,
  'P0001', 'PIN_JA_DEFINIDO', 'o PIN não é trocado por cima');

select results_eq($$select ok, restam from public.conferir_pin_entrada('000000')$$,
  $$values (false, 4)$$, 'PIN errado diminui as tentativas');
select results_eq($$select ok from public.conferir_pin_entrada('123456')$$,
  array[true], 'PIN certo entra');
select results_eq($$select restam from public.conferir_pin_entrada('000000')$$,
  array[4], 'acertar zerou os erros');

select results_eq(
  $$select count(*) from generate_series(1, 4) g, lateral public.conferir_pin_entrada('00000' || g) c
    where c.bloqueado_ate is not null$$,
  array[1::bigint], 'o quinto erro seguido bloqueia');
select results_eq($$select ok from public.conferir_pin_entrada('123456')$$,
  array[false], 'bloqueado, nem o PIN certo entra');

set local request.jwt.claim.sub = 'cccccccc-0000-0000-0000-000000000002';
select results_eq($$select public.tem_pin_entrada()$$, array[false], 'o PIN é de cada pessoa');

reset role;
select results_eq(
  $$select hash <> '123456' and hash like '$2%' from public.pins_entrada
    where usuario_id = 'cccccccc-0000-0000-0000-000000000001'$$,
  array[true], 'guardado com bcrypt, nunca em texto');

set local role authenticated;
select throws_ok($$select * from public.pins_entrada$$, '42501', null,
  'ninguém lê a tabela direto');

select * from finish();
rollback;
