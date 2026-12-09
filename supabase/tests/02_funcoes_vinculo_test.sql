-- Testes da task 1.2.2: funções de perfil, consentimento e vínculo por PIN.
-- Rodar com: npx supabase test db
--
-- Personagens (criados aqui dentro, desfeitos no rollback):
--   I1, I2   idosos com perfil           R1..R7  responsáveis com perfil
--   N        sem perfil, e-mail verificado (vira idoso)
--   N2       sem perfil, e-mail verificado (vira responsável)
--   U        sem perfil, e-mail NÃO verificado
-- PINs são inseridos como dono do banco para o teste saber o valor.
begin;
create extension if not exists pgtap with schema extensions;
select plan(54);

insert into auth.users (id, email, email_confirmed_at) values
  ('bbbbbbbb-0000-0000-0000-000000000001', 'i1@teste.local', now()),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'i2@teste.local', now()),
  ('bbbbbbbb-0000-0000-0000-000000000003', 'r1@teste.local', now()),
  ('bbbbbbbb-0000-0000-0000-000000000004', 'r2@teste.local', now()),
  ('bbbbbbbb-0000-0000-0000-000000000005', 'r3@teste.local', now()),
  ('bbbbbbbb-0000-0000-0000-000000000006', 'r4@teste.local', now()),
  ('bbbbbbbb-0000-0000-0000-000000000007', 'r5@teste.local', now()),
  ('bbbbbbbb-0000-0000-0000-000000000008', 'r6@teste.local', now()),
  ('bbbbbbbb-0000-0000-0000-000000000009', 'r7@teste.local', now()),
  ('bbbbbbbb-0000-0000-0000-000000000010', 'n@teste.local', now()),
  ('bbbbbbbb-0000-0000-0000-000000000011', 'n2@teste.local', now()),
  ('bbbbbbbb-0000-0000-0000-000000000012', 'u@teste.local', null);

insert into public.profiles (id, papel, nome) values
  ('bbbbbbbb-0000-0000-0000-000000000001', 'idoso', 'Idoso 1'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'idoso', 'Idoso 2'),
  ('bbbbbbbb-0000-0000-0000-000000000003', 'responsavel', 'Resp 1'),
  ('bbbbbbbb-0000-0000-0000-000000000004', 'responsavel', 'Resp 2'),
  ('bbbbbbbb-0000-0000-0000-000000000005', 'responsavel', 'Resp 3'),
  ('bbbbbbbb-0000-0000-0000-000000000006', 'responsavel', 'Resp 4'),
  ('bbbbbbbb-0000-0000-0000-000000000007', 'responsavel', 'Resp 5'),
  ('bbbbbbbb-0000-0000-0000-000000000008', 'responsavel', 'Resp 6'),
  ('bbbbbbbb-0000-0000-0000-000000000009', 'responsavel', 'Resp 7');

-- =========================================================== criar_perfil
set local role authenticated;

set local request.jwt.claim.sub = 'bbbbbbbb-0000-0000-0000-000000000012';
select throws_ok(
  $$select * from public.criar_perfil('idoso', 'Sem Codigo', 'v1', true)$$,
  'P0001', 'EMAIL_NAO_VERIFICADO', 'criar_perfil exige e-mail verificado (RN-51)');

set local request.jwt.claim.sub = 'bbbbbbbb-0000-0000-0000-000000000010';
select throws_ok(
  $$select * from public.criar_perfil('idoso', 'Nova Idosa', '  ', true)$$,
  'P0001', 'TERMOS_NAO_ACEITOS', 'criar_perfil exige a versão dos termos aceitos');
select lives_ok(
  $$select * from public.criar_perfil('idoso', '  Nova Idosa  ', 'v1', true)$$,
  'criar_perfil cria o perfil do idoso');
select results_eq(
  $$select nome from public.profiles where id = 'bbbbbbbb-0000-0000-0000-000000000010'$$,
  array['Nova Idosa'], 'o nome é gravado sem espaços nas pontas');
select results_eq($$select count(*) from public.consentimentos$$, array[2::bigint],
  'idoso grava os dois consentimentos (termos e saúde)');
select results_eq(
  $$select aceito from public.consentimentos where tipo = 'dados_saude'$$,
  array[true], 'o consentimento de saúde segue p_aceita_saude');
select throws_ok(
  $$select * from public.criar_perfil('idoso', 'Outra', 'v1', true)$$,
  'P0001', 'PERFIL_JA_EXISTE', 'um segundo perfil para o mesmo usuário é recusado');

set local request.jwt.claim.sub = 'bbbbbbbb-0000-0000-0000-000000000011';
select lives_ok(
  $$select * from public.criar_perfil('responsavel', 'Nova Resp', 'v1', true)$$,
  'criar_perfil cria o perfil do responsável');
select results_eq($$select count(*) from public.consentimentos$$, array[1::bigint],
  'responsável grava só o consentimento dos termos (RN-55)');

set local role anon;
select throws_ok(
  $$select * from public.criar_perfil('idoso', 'Anonimo', 'v1', true)$$,
  '42501', null, 'anon não executa criar_perfil');

-- =========================================================== registrar_consentimento
set local role authenticated;

set local request.jwt.claim.sub = 'bbbbbbbb-0000-0000-0000-000000000001';
select throws_ok(
  $$select * from public.registrar_consentimento('foo', 'v1', true)$$,
  'P0001', 'TIPO_INVALIDO', 'tipo desconhecido é recusado');
select lives_ok(
  $$select * from public.registrar_consentimento('dados_saude', 'v2', false)$$,
  'idoso pode revogar o consentimento de saúde (RN-54)');
select results_eq(
  $$select aceito from public.consentimentos
    where tipo = 'dados_saude' order by id desc limit 1$$,
  array[false], 'a linha mais recente é o estado vigente');

set local request.jwt.claim.sub = 'bbbbbbbb-0000-0000-0000-000000000003';
select throws_ok(
  $$select * from public.registrar_consentimento('dados_saude', 'v1', true)$$,
  'P0001', 'SOMENTE_IDOSO', 'responsável não registra consentimento de saúde');

set local request.jwt.claim.sub = 'bbbbbbbb-0000-0000-0000-000000000012';
select throws_ok(
  $$select * from public.registrar_consentimento('termos_privacidade', 'v1', true)$$,
  'P0001', 'PERFIL_NAO_ENCONTRADO', 'sem perfil não registra consentimento');

-- =========================================================== gerar_pin
set local request.jwt.claim.sub = 'bbbbbbbb-0000-0000-0000-000000000003';
select throws_ok($$select * from public.gerar_pin()$$,
  'P0001', 'SOMENTE_IDOSO', 'responsável não gera PIN');

set local request.jwt.claim.sub = 'bbbbbbbb-0000-0000-0000-000000000001';
select results_eq($$select pin ~ '^[0-9]{6}$' from public.gerar_pin()$$,
  array[true], 'gerar_pin devolve 6 dígitos');
select results_eq(
  $$select expira_em > now() + interval '14 minutes' from public.gerar_pin()$$,
  array[true], 'o PIN vale 15 minutos');

reset role;
select results_eq(
  $$select count(*) from public.pins_vinculo
    where idoso_id = 'bbbbbbbb-0000-0000-0000-000000000001'$$,
  array[1::bigint], 'gerar de novo substitui o PIN anterior (RN-07)');

-- =========================================================== solicitar_vinculo
delete from public.pins_vinculo;
insert into public.pins_vinculo (idoso_id, pin, expira_em) values
  ('bbbbbbbb-0000-0000-0000-000000000001', '111111', now() + interval '15 minutes'),
  ('bbbbbbbb-0000-0000-0000-000000000002', '222222', now() + interval '15 minutes');
set local role authenticated;

set local request.jwt.claim.sub = 'bbbbbbbb-0000-0000-0000-000000000001';
select results_eq($$select erro from public.solicitar_vinculo('111111')$$,
  array['SOMENTE_RESPONSAVEL'], 'idoso não solicita vínculo');

set local request.jwt.claim.sub = 'bbbbbbbb-0000-0000-0000-000000000003';
select results_eq($$select erro from public.solicitar_vinculo('abc')$$,
  array['PIN_INVALIDO'], 'PIN fora do formato é inválido');
select results_eq($$select erro from public.solicitar_vinculo('999999')$$,
  array['PIN_INVALIDO'], 'PIN inexistente é inválido');
select results_eq(
  $$select coalesce(erro, 'OK'), idoso_nome from public.solicitar_vinculo('111111')$$,
  $$values ('OK', 'Idoso 1')$$, 'PIN certo cria o vínculo e devolve o nome do idoso');

select set_config('t.vid1', (
  select id::text from public.vinculos
  where idoso_id = 'bbbbbbbb-0000-0000-0000-000000000001'
    and responsavel_id = 'bbbbbbbb-0000-0000-0000-000000000003'), true);

reset role;
select results_eq(
  $$select status::text from public.vinculos where id = current_setting('t.vid1')::uuid$$,
  array['pendente'], 'o vínculo nasce pendente (RN-09)');
select is_empty($$select 1 from public.pins_vinculo where pin = '111111'$$,
  'o PIN some depois de usado (RN-06)');
set local role authenticated;

select results_eq($$select erro from public.solicitar_vinculo('111111')$$,
  array['PIN_INVALIDO'], 'PIN já usado é inválido');

reset role;
select results_eq(
  $$select count(*) from public.tentativas_pin
    where responsavel_id = 'bbbbbbbb-0000-0000-0000-000000000003' and not acertou$$,
  array[3::bigint], 'as 3 tentativas erradas foram gravadas');
insert into public.pins_vinculo (idoso_id, pin, expira_em)
values ('bbbbbbbb-0000-0000-0000-000000000001', '333333', now() + interval '15 minutes');
set local role authenticated;

select results_eq($$select erro from public.solicitar_vinculo('333333')$$,
  array['JA_VINCULADO'], 'vínculo já aberto devolve JA_VINCULADO');
reset role;
select results_eq($$select count(*) from public.pins_vinculo where pin = '333333'$$,
  array[1::bigint], 'JA_VINCULADO não gasta o PIN do idoso');
set local role authenticated;

-- =========================================================== responder_vinculo
set local request.jwt.claim.sub = 'bbbbbbbb-0000-0000-0000-000000000002';
select throws_ok(
  $$select public.responder_vinculo(current_setting('t.vid1')::uuid, true)$$,
  'P0001', 'VINCULO_NAO_ENCONTRADO', 'outro idoso não responde vínculo alheio');

set local request.jwt.claim.sub = 'bbbbbbbb-0000-0000-0000-000000000003';
select throws_ok(
  $$select public.responder_vinculo(current_setting('t.vid1')::uuid, true)$$,
  'P0001', 'VINCULO_NAO_ENCONTRADO', 'o responsável não aceita o próprio pedido');

set local request.jwt.claim.sub = 'bbbbbbbb-0000-0000-0000-000000000001';
select throws_ok(
  $$select public.responder_vinculo(gen_random_uuid(), true)$$,
  'P0001', 'VINCULO_NAO_ENCONTRADO', 'vínculo inexistente');
select results_eq(
  $$select public.responder_vinculo(current_setting('t.vid1')::uuid, true)::text$$,
  array['ativo'], 'o idoso aceita e o vínculo fica ativo');
select throws_ok(
  $$select public.responder_vinculo(current_setting('t.vid1')::uuid, true)$$,
  'P0001', 'VINCULO_NAO_PENDENTE', 'não responde duas vezes');

set local request.jwt.claim.sub = 'bbbbbbbb-0000-0000-0000-000000000003';
select results_eq(
  $$select public.tem_vinculo_ativo('bbbbbbbb-0000-0000-0000-000000000001')$$,
  array[true], 'depois do aceite, tem_vinculo_ativo é verdadeiro');

-- recusa
set local request.jwt.claim.sub = 'bbbbbbbb-0000-0000-0000-000000000004';
select results_eq($$select coalesce(erro, 'OK') from public.solicitar_vinculo('333333')$$,
  array['OK'], 'outro responsável pede vínculo com o PIN novo');
select set_config('t.vid2', (
  select id::text from public.vinculos
  where idoso_id = 'bbbbbbbb-0000-0000-0000-000000000001'
    and responsavel_id = 'bbbbbbbb-0000-0000-0000-000000000004'), true);

set local request.jwt.claim.sub = 'bbbbbbbb-0000-0000-0000-000000000001';
select results_eq(
  $$select public.responder_vinculo(current_setting('t.vid2')::uuid, false)::text$$,
  array['encerrado'], 'recusar encerra o vínculo');
reset role;
select results_eq(
  $$select encerrado_em is not null and respondido_em is not null
    from public.vinculos where id = current_setting('t.vid2')::uuid$$,
  array[true], 'a recusa preenche respondido_em e encerrado_em');

-- limite de 3 responsáveis (RN-04): R1 ativo + R3 e R4 pendentes
insert into public.pins_vinculo (idoso_id, pin, expira_em)
values ('bbbbbbbb-0000-0000-0000-000000000001', '444444', now() + interval '15 minutes');
set local role authenticated;
set local request.jwt.claim.sub = 'bbbbbbbb-0000-0000-0000-000000000005';
select results_eq($$select coalesce(erro, 'OK') from public.solicitar_vinculo('444444')$$,
  array['OK'], 'segundo responsável pede vínculo');
select set_config('t.vid3', (
  select id::text from public.vinculos
  where idoso_id = 'bbbbbbbb-0000-0000-0000-000000000001'
    and responsavel_id = 'bbbbbbbb-0000-0000-0000-000000000005'), true);

reset role;
insert into public.pins_vinculo (idoso_id, pin, expira_em)
values ('bbbbbbbb-0000-0000-0000-000000000001', '555555', now() + interval '15 minutes');
set local role authenticated;
set local request.jwt.claim.sub = 'bbbbbbbb-0000-0000-0000-000000000006';
select results_eq($$select coalesce(erro, 'OK') from public.solicitar_vinculo('555555')$$,
  array['OK'], 'terceiro responsável pede vínculo');

reset role;
insert into public.pins_vinculo (idoso_id, pin, expira_em)
values ('bbbbbbbb-0000-0000-0000-000000000001', '666666', now() + interval '15 minutes');
set local role authenticated;
set local request.jwt.claim.sub = 'bbbbbbbb-0000-0000-0000-000000000007';
select results_eq($$select erro from public.solicitar_vinculo('666666')$$,
  array['LIMITE_RESPONSAVEIS'], 'o quarto responsável bate no limite (pendentes contam)');
reset role;
select results_eq($$select count(*) from public.pins_vinculo where pin = '666666'$$,
  array[1::bigint], 'LIMITE_RESPONSAVEIS não gasta o PIN');

-- =========================================================== limite de tentativas (RN-10)
set local role authenticated;
set local request.jwt.claim.sub = 'bbbbbbbb-0000-0000-0000-000000000008';
select results_eq(
  $$select count(*) from generate_series(1, 5) g,
      lateral public.solicitar_vinculo('90000' || g) s
    where s.erro = 'PIN_INVALIDO'$$,
  array[5::bigint], 'cinco tentativas erradas seguidas');
select results_eq($$select erro from public.solicitar_vinculo('222222')$$,
  array['MUITAS_TENTATIVAS'], 'a sexta falha mesmo com o PIN certo');
reset role;
select results_eq(
  $$select count(*) from public.tentativas_pin
    where responsavel_id = 'bbbbbbbb-0000-0000-0000-000000000008'$$,
  array[5::bigint], 'a tentativa bloqueada não é gravada (o bloqueio não se prolonga)');
select results_eq($$select count(*) from public.pins_vinculo where pin = '222222'$$,
  array[1::bigint], 'o PIN certo continua disponível durante o bloqueio');

update public.tentativas_pin set tentado_em = now() - interval '16 minutes'
where responsavel_id = 'bbbbbbbb-0000-0000-0000-000000000008';
set local role authenticated;
select results_eq($$select coalesce(erro, 'OK') from public.solicitar_vinculo('222222')$$,
  array['OK'], 'passados 15 minutos, o responsável volta a poder tentar');

-- PIN expirado
reset role;
insert into public.pins_vinculo (idoso_id, pin, expira_em)
values ('bbbbbbbb-0000-0000-0000-000000000002', '777777', now() - interval '1 second');
set local role authenticated;
set local request.jwt.claim.sub = 'bbbbbbbb-0000-0000-0000-000000000009';
select results_eq($$select erro from public.solicitar_vinculo('777777')$$,
  array['PIN_INVALIDO'], 'PIN expirado devolve PIN_INVALIDO');

-- =========================================================== encerrar_vinculo
set local request.jwt.claim.sub = 'bbbbbbbb-0000-0000-0000-000000000007';
select throws_ok(
  $$select public.encerrar_vinculo(current_setting('t.vid1')::uuid)$$,
  'P0001', 'VINCULO_NAO_ENCONTRADO', 'quem não participa não encerra o vínculo');

set local request.jwt.claim.sub = 'bbbbbbbb-0000-0000-0000-000000000003';
select lives_ok($$select public.encerrar_vinculo(current_setting('t.vid1')::uuid)$$,
  'o responsável encerra o vínculo (RN-12)');
select results_eq(
  $$select public.tem_vinculo_ativo('bbbbbbbb-0000-0000-0000-000000000001')$$,
  array[false], 'depois de encerrar, tem_vinculo_ativo é falso');
select throws_ok(
  $$select public.encerrar_vinculo(current_setting('t.vid1')::uuid)$$,
  'P0001', 'VINCULO_NAO_ENCONTRADO', 'encerrar de novo falha');

set local request.jwt.claim.sub = 'bbbbbbbb-0000-0000-0000-000000000001';
select lives_ok($$select public.encerrar_vinculo(current_setting('t.vid3')::uuid)$$,
  'o idoso encerra um vínculo pendente');

set local role anon;
select throws_ok($$select public.encerrar_vinculo(gen_random_uuid())$$,
  '42501', null, 'anon não executa encerrar_vinculo');

select * from finish();
rollback;
