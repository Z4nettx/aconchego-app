-- Dados de desenvolvimento. Roda só em `supabase db reset` (banco local), nunca em produção.
-- Os três usuários entram com a senha de teste "senha1234" e e-mail já verificado.
--
--   idoso@teste.local         Maria (idoso)
--   responsavel@teste.local   Ana (responsável, vínculo ATIVO com a Maria)
--   terceiro@teste.local      Carlos (responsável, SEM vínculo, para testar o acesso negado)

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change, email_change_token_new
) values
  ('00000000-0000-0000-0000-000000000000', '11111111-1111-1111-1111-111111111111',
   'authenticated', 'authenticated', 'idoso@teste.local',
   crypt('senha1234', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '22222222-2222-2222-2222-222222222222',
   'authenticated', 'authenticated', 'responsavel@teste.local',
   crypt('senha1234', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '33333333-3333-3333-3333-333333333333',
   'authenticated', 'authenticated', 'terceiro@teste.local',
   crypt('senha1234', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '');

insert into auth.identities (
  id, user_id, provider_id, identity_data, provider,
  last_sign_in_at, created_at, updated_at
)
select
  gen_random_uuid(), u.id, u.id::text,
  jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
  'email', now(), now(), now()
from auth.users u
where u.email like '%@teste.local';

insert into public.profiles (id, papel, nome) values
  ('11111111-1111-1111-1111-111111111111', 'idoso', 'Maria'),
  ('22222222-2222-2222-2222-222222222222', 'responsavel', 'Ana'),
  ('33333333-3333-3333-3333-333333333333', 'responsavel', 'Carlos');

insert into public.vinculos (idoso_id, responsavel_id, status, respondido_em)
values (
  '11111111-1111-1111-1111-111111111111',
  '22222222-2222-2222-2222-222222222222',
  'ativo', now()
);

insert into public.consentimentos (usuario_id, tipo, versao, aceito) values
  ('11111111-1111-1111-1111-111111111111', 'termos_privacidade', 'rascunho-1', true),
  ('11111111-1111-1111-1111-111111111111', 'dados_saude', 'rascunho-1', true),
  ('22222222-2222-2222-2222-222222222222', 'termos_privacidade', 'rascunho-1', true),
  ('33333333-3333-3333-3333-333333333333', 'termos_privacidade', 'rascunho-1', true);
