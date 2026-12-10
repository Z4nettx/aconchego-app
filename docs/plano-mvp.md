# Plano: MVP do Aconchego

Data: 2026-12-09
Estado: fase 1 concluída em 2026-12-09; fase 2A (módulos do idoso) em execução; fase 2B (lembretes) detalhada

As regras de negócio vivem em [spec.md](spec.md) e são citadas aqui pelo código
(RN-xx, RNF-xx), sem repetir o texto.

## Problema

Idosos esquecem remédios e contas e têm medo de errar no celular, principalmente com
banco e golpes. A família, muitas vezes longe, só descobre o problema depois, por
telefone. Não existe hoje um lugar único onde o idoso é lembrado e o responsável
acompanha.

## Escopo de dentro

- Conta de idoso e de responsável com e-mail e senha, verificada por código (RN-51 a RN-53).
- Termos, Política de Privacidade, consentimento de dados de saúde e direitos do titular (RN-54 a RN-61).
- Persistência de tudo o que o idoso faz e retomada de onde parou (RN-41 a RN-46).
- Lembretes confiáveis com app fechado, com segunda via por push (RN-47 a RN-50).
- Vínculo por PIN com aceite do idoso.
- Remédios com notificação local, alerta em tela cheia e registro de doses.
- Faturas com lembrete, recorrência mensal e guias de "Como pagar".
- Dúvidas frequentes embutidas, com busca e leitura em voz alta.
- Painel do responsável, histórico de atividades, conversa de texto e áudio, push.

## Escopo de fora

Ver a seção 7 do spec. Além dela, ficam fora deste plano: publicação nas lojas (o MVP
termina em build interno instalável), painel web, analytics de produto e testes de
carga.

## Critérios de aceite do MVP

- [ ] Idoso instala, preenche nome, e-mail e senha, digita o código recebido por e-mail e vê o PIN em menos de 5 minutos.
- [x] Conta com e-mail não verificado não chega ao PIN nem a nenhuma tela do app, e entrar com ela leva direto ao passo do código.
- [ ] Cadastro sem aceitar os Termos não conclui, e o aceite fica registrado com versão e data.
- [ ] Idoso que recusa o consentimento de saúde usa o app sem o módulo de remédios.
- [x] Idoso sai do app no meio de um formulário e, ao voltar e destravar, continua de onde parou; fechar o app à força abre no Início depois da trava (RN-43, como no ZanettiHub).
- [ ] Idoso fecha o app à força depois de cadastrar um remédio e o lembrete toca no horário.
- [ ] Lembrete toca no horário depois de reiniciar o celular, sem abrir o app.
- [ ] Responsável digita o PIN, idoso aceita, e o painel do responsável mostra o idoso.
- [ ] Golpista com o PIN não ganha acesso se o idoso tocar em Não.
- [ ] Remédio cadastrado às 08:00 notifica às 08:00 com o app fechado e o celular em modo avião.
- [ ] "Tomei" na notificação registra a dose e ela aparece como tomada no painel do responsável.
- [ ] Dose sem resposta em 60 min gera push no celular do responsável.
- [ ] Fatura recorrente no dia 31 vence em 28/02 (ou 29/02 em ano bissexto).
- [ ] Busca "pix" nas dúvidas encontra os artigos do tema Pix e banco.
- [ ] Idoso grava e envia áudio de 30 s; responsável ouve.
- [ ] Responsável sem vínculo ativo recebe zero linhas em qualquer tabela do idoso, comprovado por teste pgTAP.
- [ ] Todas as telas do idoso passam na checagem de alvo de toque ≥ 56pt e contraste ≥ 7:1.

## Decisões já tomadas

| Decisão | Porquê |
|---|---|
| Expo (managed) com TypeScript e Expo Router | Roteamento por arquivo, parecido com o que ele conhece de rotas do Laravel e do Vue Router; build sem Android Studio via EAS. TypeScript mantido (difere do ZanettiHub, que é `.js`) para ligar o app ao schema com `supabase gen types typescript` |
| Supabase (Postgres, Auth, Realtime, Storage, Edge Functions) | SQL que ele domina, RLS resolve "responsável só vê idoso vinculado" no banco, Realtime cobre chat sem servidor próprio |
| Idoso e responsável com e-mail e senha no Supabase Auth | Decisão do Eduardo em 2026-12-09 (RN-02). Resolve de graça a perda de conta ao trocar de celular, porque a senha se recupera por e-mail |
| Verificação de e-mail por código digitado no app | Decisão do Eduardo em 2026-12-09 (RN-51). Código no lugar de link: o idoso não sai do app. Exige trocar o modelo "Confirm sign up" para mostrar `{{ .Token }}` em vez do link. Conferir ao implementar o tamanho do código (a documentação local cita 8 dígitos) e o `type` do `verifyOtp` para cadastro |
| Consentimento em tabela própria, só de inserção | RN-54 e RN-55. Cada aceite ou retirada vira uma linha com tipo, versão e data; o estado vigente é a linha mais recente. Serve de prova e permite retirar o consentimento sem perder o histórico |
| Textos legais versionados no repositório (`src/content/legal/`) | O app compara a versão aceita com a atual e pede novo aceite quando muda. Os textos são rascunhos até um advogado revisar |
| Banco na nuvem do Supabase, região São Paulo; Docker só no desenvolvimento | O app em produção fala com o projeto na nuvem e **não depende do computador do Eduardo**. O Docker serve só para rodar o banco local e os testes de RLS enquanto se desenvolve |
| Só o login fica salvo; formulário vive na memória | RN-43 a RN-45, revisto em 2026-12-09 a pedido do Eduardo, com a mesma lógica do ZanettiHub. Sem rascunho em disco, não há dado sensível sem criptografia no `AsyncStorage` |
| Gravar no aparelho antes do servidor (fila offline) | RN-42. Na fase 2, fila própria de doses no `AsyncStorage` (ver decisões da fase 2) |
| Push remoto de segunda via para as doses, já na fase 2 | RN-49. Obriga a usar development build desde a fase 2, porque o push remoto não funciona no Expo Go para Android |
| Permissão de alarme exato pedida no cadastro | RN-48. No Android 14 ou superior vem negada por padrão, e `USE_EXACT_ALARM` é restrita pelo Google Play a apps de despertador e agenda, então o caminho é `SCHEDULE_EXACT_ALARM` com pedido ao usuário |
| Papel em `profiles.papel`, não no JWT | Evita depender de refresh de token e de custom claims; as policies consultam a tabela |
| Regras de vínculo em funções `security definer` chamadas por RPC | RNF-13: PIN, limite de tentativas e aceite não podem ser burlados pelo cliente |
| Aceite do idoso antes do vínculo ficar ativo | RN-09: proteção contra golpe por telefone, acréscimo ao fluxo pedido |
| Lembretes como notificação local agendada no aparelho | RNF-09: funciona sem internet; push remoto só para avisar o responsável e para chat |
| `expo-notifications` com triggers `WEEKLY` por dia e horário | O trigger semanal recebe `weekday`, `hour` e `minute`, o que cobre "dias da semana" sem agendar data por data |
| Sem TanStack Query por enquanto; hooks com Realtime e cópia local | Os hooks da fase 1 (`useVinculos`, `useNumeroVinculo`) bastaram. Reavaliar na fase 3 |
| `react-hook-form` + `zod` nos formulários | Validação declarada uma vez, equivalente ao Form Request |
| Dúvidas como conteúdo versionado no repositório (`content/duvidas/*.json`) | Funciona offline, revisável por PR, sem CMS no MVP |
| Valor em `numeric(10,2)` no banco e centavos inteiros no app | Mesmo cuidado de precisão do `decimal(10,2)` + `$casts`; nada de `float` com dinheiro |
| Android como alvo principal de teste | RNF-15 |
| Testes: `jest-expo` + React Native Testing Library no app, pgTAP via `supabase test db` no banco | A regra de acesso mora no banco, então é lá que ela precisa de teste |

## Schema e migration

### Fase 1 (contrato fechado)

```sql
create type papel_usuario as enum ('idoso', 'responsavel');
create type status_vinculo as enum ('pendente', 'ativo', 'encerrado');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  papel papel_usuario not null,
  nome text not null check (char_length(nome) between 1 and 60),
  criado_em timestamptz not null default now()
);

create table public.pins_vinculo (
  idoso_id uuid primary key references public.profiles(id) on delete cascade,
  pin char(6) not null unique check (pin ~ '^[0-9]{6}$'),
  expira_em timestamptz not null
);

create table public.vinculos (
  id uuid primary key default gen_random_uuid(),
  idoso_id uuid not null references public.profiles(id) on delete cascade,
  responsavel_id uuid not null references public.profiles(id) on delete cascade,
  status status_vinculo not null default 'pendente',
  criado_em timestamptz not null default now(),
  respondido_em timestamptz,
  encerrado_em timestamptz,
  check (idoso_id <> responsavel_id)
);

-- RN-11
create unique index vinculos_par_aberto_uidx
  on public.vinculos (idoso_id, responsavel_id)
  where status <> 'encerrado';

create table public.tentativas_pin (
  id bigint generated always as identity primary key,
  responsavel_id uuid not null references public.profiles(id) on delete cascade,
  acertou boolean not null,
  tentado_em timestamptz not null default now()
);
create index tentativas_pin_resp_idx on public.tentativas_pin (responsavel_id, tentado_em);

create type tipo_consentimento as enum ('termos_privacidade', 'dados_saude');

-- Só inserção: o estado vigente de cada tipo é a linha mais recente (RN-54, RN-55)
create table public.consentimentos (
  id bigint generated always as identity primary key,
  usuario_id uuid not null references public.profiles(id) on delete cascade,
  tipo tipo_consentimento not null,
  versao text not null check (char_length(versao) between 1 and 20),
  aceito boolean not null,
  registrado_em timestamptz not null default now()
);
create index consentimentos_usuario_idx
  on public.consentimentos (usuario_id, tipo, registrado_em desc);

-- Usada por todas as policies das fases seguintes
create function public.tem_vinculo_ativo(p_idoso uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.vinculos
    where idoso_id = p_idoso
      and responsavel_id = (select auth.uid())
      and status = 'ativo'
  );
$$;
```

### Fases 2 a 5 (esboço, fechado ao detalhar cada fase)

| Tabela | Colunas principais | Fase |
|---|---|---|
| `medicamentos` | `idoso_id`, `nome`, `dosagem`, `instrucoes`, `horarios time[]`, `dias_semana smallint[]` (1 = domingo), `inicio date`, `fim date`, `ativo`, `atualizado_por` | 2 |
| `doses` | `medicamento_id`, `idoso_id`, `previsto_para timestamptz`, `status`, `adiamentos smallint`, `registrado_em`; único em `(medicamento_id, previsto_para)` | 2 |
| `faturas` | `idoso_id`, `descricao`, `valor numeric(10,2)`, `vencimento date`, `recorrente`, `dia_vencimento smallint`, `forma_pagamento`, `codigo_pagamento`, `pago_em` | 3 |
| `atividades` | `idoso_id`, `autor_id`, `tipo`, `detalhes jsonb`, `criado_em`; sem policy de update nem delete (RN-34) | 2 |
| `mensagens` | `vinculo_id`, `autor_id`, `tipo` (texto, audio), `texto`, `audio_path`, `duracao_s`, `criado_em`, `lida_em` | 5 |
| `push_tokens` | `usuario_id`, `token`, `plataforma`, `atualizado_em` | 5 |

Regra para todas: RLS ligado; idoso acessa o que é dele (`idoso_id = auth.uid()`);
responsável acessa via `tem_vinculo_ativo(idoso_id)`.

## Contrato de API (RPC da fase 1)

Chamadas com `supabase.rpc(nome, params)`. Erro de regra sobe com `raise exception`
(exceto em `solicitar_vinculo`, ver tabela) usando o código abaixo na mensagem, e o app traduz o código para texto amigável.

| Função | Quem chama | Parâmetros | Retorno | Erros |
|---|---|---|---|---|
| `criar_perfil` | qualquer usuário sem perfil, com e-mail verificado | `p_papel`, `p_nome`, `p_versao_termos`, `p_aceita_saude` | linha de `profiles` | `PERFIL_JA_EXISTE`, `EMAIL_NAO_VERIFICADO`, `TERMOS_NAO_ACEITOS` |
| `registrar_consentimento` | qualquer usuário com perfil | `p_tipo`, `p_versao`, `p_aceito` | linha de `consentimentos` | `TIPO_INVALIDO` |
| `gerar_pin` | idoso | nenhum | `{ pin, expira_em }` | `SOMENTE_IDOSO` |
| `solicitar_vinculo` | responsável | `p_pin` | linha `{ vinculo_id, idoso_nome, erro }`: em sucesso `erro` é nulo; em falha `vinculo_id` e `idoso_nome` são nulos e `erro` traz o código (NÃO lança exceção, para a tentativa errada ficar gravada) | `SOMENTE_RESPONSAVEL`, `MUITAS_TENTATIVAS`, `PIN_INVALIDO` (inexistente, expirado ou fora do formato, sem distinguir), `JA_VINCULADO`, `LIMITE_RESPONSAVEIS` |
| `responder_vinculo` | idoso dono do vínculo | `p_vinculo_id`, `p_aceitar` | `status_vinculo` | `VINCULO_NAO_ENCONTRADO`, `VINCULO_NAO_PENDENTE` |
| `encerrar_vinculo` | idoso ou responsável do vínculo | `p_vinculo_id` | `void` | `VINCULO_NAO_ENCONTRADO` |

`PIN_INVALIDO` não diferencia "não existe" de "expirou" de propósito: diferenciar
ajuda quem tenta adivinhar PIN a saber que acertou um número em uso.

## Estrutura do repositório

```
aconchego-app/
  src/app/             rotas do Expo Router: (idoso)/, (responsavel)/, (auth)/
  src/
    components/        componentes acessíveis base
    features/          vinculo/, remedios/, faturas/, duvidas/, conversa/
    lib/               supabase.ts, notificacoes.ts, erros.ts
    theme/             tokens de cor, fonte e espaçamento
  content/duvidas/     artigos em JSON
  supabase/
    migrations/
    tests/             pgTAP
  docs/                spec.md, plano-mvp.md
```

## Fases

### Fase 1: fundação, contas e vínculo (concluída em 2026-12-09)

Termina com: idoso e responsável criam conta, o vínculo por PIN funciona de ponta a
ponta com aceite, e o acesso está protegido por RLS testado.

Pré-requisito de ambiente: Node LTS, um projeto no painel do Supabase (região São
Paulo) para o ambiente remoto e, só para desenvolver e rodar os testes de RLS, Docker
Desktop ligado (o Supabase local sobe em containers). Em produção o app usa o projeto
na nuvem e não depende do computador de quem desenvolve.

#### Épico 1.1: projeto Expo e base acessível

##### Task 1.1.1: criar o projeto Expo

- **Contexto:** repositório só com `docs/` e `README.md`.
- **Visão de implementação:** `npx create-expo-app@latest` com o template padrão
  (TypeScript e Expo Router), na raiz do repositório. Remover as telas de exemplo do
  template. Adicionar `jest-expo`, `@testing-library/react-native`, ESLint do Expo e
  scripts `lint`, `typecheck` (`tsc --noEmit`) e `test` no `package.json`. Fixar a
  versão do SDK que o template instalar e anotar no README. Casos extremos: o
  template pode criar a pasta `src/app/` com abas de exemplo, que saem inteiras; o
  `.gitignore` do template precisa manter `.env*` fora do git, conferir antes do
  primeiro commit.
- **Arquivos:**
  - criar: `package.json` (com o preset `jest-expo`), `app.json`, `tsconfig.json`, `src/app/_layout.tsx`, `src/app/index.tsx`, `eslint.config.js`, `.env.example`, `.gitattributes`
  - testar: `src/__tests__/smoke.test.tsx`
- **Verificação:** `npm run typecheck && npm run lint && npm test` sem erro, e
  `npx expo start` abre a tela inicial vazia no emulador Android.
- **Pronto quando:** os três scripts passam e a tela abre no Android.

##### Task 1.1.2: tokens e componentes base acessíveis

- **Contexto:** projeto da task 1.1.1, sem componentes próprios.
- **Visão de implementação:** `theme/tokens.ts` com fonte base 20, título 28,
  alvo mínimo 56, espaçamentos em múltiplos de 8 e paleta com contraste ≥ 7:1 sobre o
  fundo (RNF-01 a RNF-03). Componentes: `Tela` (SafeArea + scroll + título),
  `Texto` (variantes corpo, título, destaque; respeita `allowFontScaling` e
  multiplica pelo tamanho escolhido nas configurações), `BotaoGrande` (altura mínima
  56, ícone sempre com rótulo, `accessibilityRole="button"`), `ConfirmarAcao`
  (diálogo com o verbo da ação, RNF-06). Tamanho de letra guardado em
  `AsyncStorage` com três níveis: normal 1.0, grande 1.2, muito grande 1.4. Casos
  extremos: escala do sistema 2.0 combinada com "muito grande" quebra layout, então o
  multiplicador total é limitado a 2.4; texto longo em botão quebra linha em vez de
  cortar com reticências.
- **Arquivos:**
  - criar: `src/theme/tokens.ts`, `src/components/Tela.tsx`, `src/components/Texto.tsx`, `src/components/BotaoGrande.tsx`, `src/components/ConfirmarAcao.tsx`, `src/features/preferencias/TamanhoFonteContext.tsx`, `src/features/preferencias/tamanhoFonte.ts` (níveis e regra do teto 2.4, sem React), `src/theme/contraste.ts`, `jest.setup.ts` (mock do AsyncStorage), `src/app/amostra.tsx` (tela de desenvolvimento, sai antes da publicação)
  - testar: `src/components/__tests__/BotaoGrande.test.tsx`, `src/components/__tests__/ConfirmarAcao.test.tsx`, `src/features/preferencias/__tests__/tamanhoFonte.test.tsx`, `src/theme/__tests__/contraste.test.ts`
- **Verificação:** `npm test` com teste que calcula a razão de contraste de cada
  par texto/fundo dos tokens e falha abaixo de 7, e teste de que `BotaoGrande` sem
  `label` não compila (tipo obrigatório).
- **Pronto quando:** testes verdes e uma tela de amostra mostra os componentes nos
  três tamanhos sem texto cortado no Android com fonte do sistema no máximo.

#### Épico 1.2: banco, perfis e vínculo com RLS

##### Task 1.2.1: Supabase local e migration de perfis e vínculo (concluída)

- **Contexto:** sem pasta `supabase/`.
- **Visão de implementação:** `npx supabase init` (a CLI 3.5.0 gera `config.jsonc`, e
  não `config.toml`), com e-mail e senha habilitados, senha mínima de 8 (RN-02),
  confirmação de e-mail ligada e o modelo "confirmation" trocado por
  `supabase/templates/confirmacao.html`, que mostra o código de 6 dígitos (`{{ .Token }}`,
  RN-51). Uma migration com o DDL da seção "Fase 1" deste plano. RLS ligado nas cinco
  tabelas, e `authenticated` recebe só `select` (nenhuma escrita direta, nem para
  `anon`). `pins_vinculo` e `tentativas_pin` sem policy e sem permissão. `profiles`
  select para o próprio usuário e para quem tem vínculo não encerrado com ele **em
  qualquer sentido** (o responsável lê o nome do idoso pendente, RN-38, e o idoso lê o
  nome de quem pediu o vínculo, para poder aceitar, RN-09). `vinculos` select para
  `idoso_id = auth.uid()` ou `responsavel_id = auth.uid()`. `consentimentos` select só
  das linhas do próprio usuário. Duas funções de apoio `security definer`:
  `tem_vinculo_ativo(idoso)` e `vinculo_aberto_com(pessoa)`. `auth.uid()` vai dentro de
  `(select auth.uid())` nas policies; `on delete cascade` em tudo que aponta para
  `profiles`, para RN-39 funcionar.
- **Arquivos:**
  - criar: `supabase/config.jsonc`, `supabase/templates/confirmacao.html`, `supabase/migrations/20261210000100_perfis_e_vinculos.sql`, `supabase/seed.sql` (Maria idosa, Ana responsável com vínculo ativo, Carlos responsável sem vínculo; senha de teste `senha1234`)
  - testar: `supabase/tests/01_rls_vinculo_test.sql`
- **Verificação:** `npx supabase db reset` aplica sem erro; `npx supabase test db`
  passa as 43 asserções; os três usuários do seed entram pela API local; a Ana lê a
  Maria e a si mesma e não lê o Carlos; sem login a API devolve 401.
- **Pronto quando:** reset e testes verdes localmente. **Feito em 2026-12-09.**

##### Task 1.2.2: funções de vínculo (concluída; `db push` feito em 2026-12-09, projeto `aconchego` em sa-east-1)

- **Contexto:** tabelas da task 1.2.1, sem funções.
- **Visão de implementação:** as seis funções da tabela de contrato, todas
  `security definer set search_path = ''`, começando por conferir `auth.uid()` e o
  papel em `profiles`. `criar_perfil` exige `email_confirmed_at` preenchido em
  `auth.users` (`EMAIL_NAO_VERIFICADO`) e `p_versao_termos` não vazio
  (`TERMOS_NAO_ACEITOS`), recusa um segundo perfil para o mesmo usuário
  (`PERFIL_JA_EXISTE`) e grava os dois consentimentos na mesma transação, o de saúde
  conforme `p_aceita_saude`. `registrar_consentimento` só insere. `gerar_pin` apaga PINs expirados
  de todos os idosos, apaga o PIN atual do chamador, sorteia 6 dígitos com
  `floor(random() * 1000000)` formatado com zeros à esquerda e repete em caso de
  violação de unicidade, no máximo 10 vezes. `solicitar_vinculo` conta tentativas
  erradas dos últimos 15 minutos antes de consultar o PIN (RN-10), registra a
  tentativa, cria o vínculo `pendente` e apaga o PIN (uso único, RN-06). Limite de 3
  responsáveis conta só vínculos `ativo` (RN-04). `responder_vinculo` com `false`
  marca `encerrado` e preenche `respondido_em` e `encerrado_em`. Casos extremos:
  responsável digita o PIN de um idoso com quem já tem vínculo pendente ou ativo,
  devolve `JA_VINCULADO` sem gastar o PIN; PIN com espaço ou traço vindo do teclado é
  normalizado no app, e a função rejeita qualquer coisa fora de `^[0-9]{6}$` como
  `PIN_INVALIDO`; idoso que tenta `solicitar_vinculo` recebe `SOMENTE_RESPONSAVEL`;
  tentativa certa não conta para o limite.
- **Arquivos:**
  - criar: `supabase/migrations/20261210000200_funcoes_vinculo.sql`
  - testar: `supabase/tests/02_funcoes_vinculo_test.sql`
- **Verificação:** `npx supabase test db` com um teste por erro do contrato, mais:
  PIN some após uso; sexta tentativa errada em 15 min falha mesmo com PIN certo;
  PIN expirado devolve `PIN_INVALIDO`; aceite torna `tem_vinculo_ativo` verdadeiro;
  encerrar torna falso.
- **Pronto quando:** todos os testes verdes e `npx supabase db push` aplica no
  projeto remoto.
- **Desvios (afetam o app, tasks 1.3.2 e 1.4.x):**
  - `solicitar_vinculo` devolve o erro na coluna `erro` em vez de lançar. Um `raise exception`
    desfaz a gravação da tentativa errada e o limite do RN-10 nunca contaria. O app lê `data[0].erro`.
  - O limite de 3 responsáveis conta vínculos pendentes e ativos (não só ativos), senão 3 ativos
    mais 2 pendentes dariam 5 ao aceitar. O plano original dizia "só ativos".
  - Erros extras: `NAO_AUTENTICADO`, `NOME_INVALIDO`, `VERSAO_INVALIDA`, `PARAMETRO_INVALIDO`,
    `PERFIL_NAO_ENCONTRADO`, `PIN_INDISPONIVEL`. `registrar_consentimento('dados_saude')` só vale para idoso.
  - O PIN sai de `gen_random_uuid()` (criptográfico) e não de `random()`.
  - "Consentimento vigente" = linha de maior `id` (várias linhas na mesma transação têm o mesmo `registrado_em`).
  - Tentativas com mais de 1 dia são apagadas a cada chamada de `solicitar_vinculo`.
- **Verificado em 2026-12-09:** 97 asserções pgTAP verdes (43 + 54). Mutando o código (limite 5 para 50, limite 3 para 30, PIN não apagado) os testes falham, ou seja, cobrem essas regras.


#### Pendência de segurança: tentativa de PIN com várias contas (antes de publicar)

O limite do RN-10 é por conta de responsável. Quem criar muitas contas (cada uma precisa de
um e-mail verificado) ganha 5 tentativas a cada 15 minutos em cada uma, contra 1 milhão de
PINs. Um acerto só cria um pedido pendente: o idoso ainda precisa aceitar (RN-09), mas o
nome dele aparece para quem pediu. Opções antes de publicar: contador global de erros com
alerta, não devolver `idoso_nome` antes do aceite (muda o RN-38) ou CAPTCHA no cadastro.

#### Épico 1.3: entrada no app

##### Task 1.3.1: cliente Supabase e sessão (concluída, conferida no aparelho em 2026-12-09)

- **Contexto:** app da fase 1.1, banco da fase 1.2.
- **Visão de implementação:** `src/lib/supabase.ts` cria o cliente com
  `EXPO_PUBLIC_SUPABASE_URL` e `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, sessão
  persistida em `AsyncStorage` e `autoRefreshToken` ligado/desligado conforme o app
  entra e sai de primeiro plano, seguindo o guia de React Native do Supabase (conferir
  no Context7 na hora de implementar). `SessaoProvider` expõe `sessao`, `perfil` e
  `carregando`. O `_layout` raiz redireciona: sem sessão para `(auth)/boas-vindas`,
  com sessão sem perfil para o primeiro acesso, com perfil para `(idoso)` ou
  `(responsavel)`. `src/lib/erros.ts` traduz os códigos do contrato para frases do
  spec. Casos extremos: app aberto sem internet com sessão salva entra normalmente
  (perfil em cache do TanStack Query); token expirado e sem rede não desloga, mostra
  aviso "Sem internet" e tenta de novo ao reconectar.
- **Arquivos:**
  - criar: `src/lib/supabase.ts`, `src/lib/erros.ts`, `src/features/sessao/SessaoProvider.tsx`, `src/app/_layout.tsx` (alterar o da 1.1.1)
  - testar: `src/lib/__tests__/erros.test.ts`, `src/features/sessao/__tests__/redirecionamento.test.tsx`
- **Verificação:** `npm test` cobre os três destinos do redirecionamento com o
  cliente mockado e a tradução de todos os códigos de erro do contrato.
- **Pronto quando:** testes verdes e o app abre na tela de boas-vindas num aparelho
  limpo.
- **Desvios (2026-12-09):**
  - Sem TanStack Query por enquanto: o perfil fica em cópia no `AsyncStorage` (`perfilRemoto.ts`). A biblioteca entra quando houver fila de escrita offline.
  - A área do responsável é `(responsavel)/idosos.tsx` e não `index.tsx`, porque `src/app/index.tsx` já é a rota "/" que redireciona.
  - Proteção das rotas com `Stack.Protected` em `src/features/sessao/Navegacao.tsx`.
  - Para o celular falar com o Supabase local: `adb reverse tcp:54321 tcp:54321`, com o `.env` apontando para `http://127.0.0.1:54321`.

##### Task 1.3.2: boas-vindas, cadastro verificado e entrada (código pronto, falta o cadastro completo no aparelho)

- **Contexto:** sessão da task 1.3.1 e rascunhos da task 1.5.1 (esta task roda depois
  da 1.5.1, porque o cadastro é o primeiro formulário que precisa de retomada). As
  funções `criar_perfil` e `registrar_consentimento` são da task 1.2.2.
- **Visão de implementação:** boas-vindas com os dois botões do spec seção 5. O
  cadastro é igual para os dois papéis, com um campo por tela, nesta ordem: nome;
  e-mail, seguido de confirmação em fonte grande ("Este e-mail está certo?", RN-52);
  senha com **Mostrar senha** e sem campo de confirmação (RN-02); então
  `supabase.auth.signUp`; tela do código recebido por e-mail, com `verifyOtp`
  (RN-51), "Reenviar código" por `supabase.auth.resend` com intervalo mínimo na tela;
  Termos e Política abertos dentro do app e caixa de aceite desmarcada (RN-54); para o
  idoso, tela separada do consentimento de saúde com "Aceito" e "Agora não" (RN-55);
  `criar_perfil(papel, nome, versao_termos, aceita_saude)`. O idoso segue para a
  explicação de notificação, o pedido de permissão do sistema, a explicação e o pedido
  de alarme exato (RN-48) e a tela de PIN. A tela "Entrar" usa e-mail e senha: conta
  sem e-mail verificado cai no passo do código (RN-53), conta sem perfil cai no passo
  de nome. Textos legais em `src/content/legal/` com `VERSAO_TERMOS`, escritos como
  rascunho para revisão jurídica. Campos com `keyboardType` e `autoComplete`
  adequados; o do código é numérico e aceita colar. Casos extremos: app fechado em
  qualquer passo volta nele com o que já foi preenchido, exceto a senha (RN-45), que o
  idoso digita de novo; código errado mostra "Código incorreto. Confira o e-mail e
  tente de novo."; código expirado oferece reenviar; e-mail já cadastrado mostra "Este
  e-mail já tem conta. Quer entrar?"; erro de login é uma frase só ("E-mail ou senha
  incorretos"), sem dizer qual errou; recusar o consentimento de saúde segue o cadastro
  e deixa o módulo de remédios desativado; permissão de notificação ou de alarme
  negada mostra como ativar nas configurações do celular, sem bloquear o app; nome com
  só espaços é rejeitado pelo `zod` com a mesma regra de 1 a 60 caracteres do banco;
  o limite de envio de e-mails do Supabase Auth devolve erro que o `erros.ts` traduz
  para "Muitas tentativas. Tente de novo em alguns minutos."
- **Arquivos:**
  - criar: `src/app/(auth)/boas-vindas.tsx`, `src/app/(auth)/cadastro.tsx`, `src/app/(auth)/verificar-email.tsx`, `src/app/(auth)/termos.tsx`, `src/app/(auth)/consentimento-saude.tsx`, `src/app/(auth)/entrar.tsx`, `src/app/(auth)/idoso-notificacoes.tsx`, `src/app/(auth)/idoso-alarmes.tsx`, `src/features/sessao/schemas.ts`, `src/content/legal/termos-de-uso.ts`, `src/content/legal/politica-de-privacidade.ts`, `src/content/legal/versao.ts`
  - testar: `src/features/sessao/__tests__/schemas.test.ts`
- **Verificação:** `npm test` verde e, no celular, contra o projeto na nuvem: o idoso
  preenche os passos, recebe o código por e-mail, digita e chega à tela de PIN; fecha o
  app à força no passo do código, reabre e está nele; tentar chegar ao PIN sem o
  código não funciona (a função `criar_perfil` devolve `EMAIL_NAO_VERIFICADO`); o
  responsável cria conta e chega à lista vazia de idosos; os registros de aceite
  aparecem na tabela `consentimentos`.
- **Pronto quando:** os dois caminhos funcionam contra o Supabase remoto, os perfis
  aparecem em `profiles` e os aceites em `consentimentos`.
- **Desvios (2026-12-09):**
  - Sem `react-hook-form`: o estado do formulário é o rascunho compartilhado `CadastroProvider`, e o `zod` valida.
  - O rascunho do cadastro fica sempre no escopo "sem usuário", porque a sessão nasce no meio do fluxo. Se o e-mail do rascunho não for o da conta que entrou, ele é descartado.
  - Código errado e código vencido chegam do Supabase com o mesmo erro, então há uma frase só.
  - "Esqueci minha senha" fica para a task 6.3.
  - Alarme exato pedido com `requestExactAlarmPermissionsAsync` do `expo-notifications`.
  - Botão "Sair" provisório nas telas do idoso e do responsável (vai para Configurações na 1.4.2).

##### Task 1.3.3: trava de entrada com digital e PIN (RN-62 a RN-66)

- Pedida em 2026-12-09, com a mesma lógica do ZanettiHub: PIN de 6 números, bloqueio de 15 minutos após 5 erros, "Sair" mantém PIN e digital. Tolerância de 1 minuto fora do app.
- Arquivos: `src/features/trava/{trava.ts,biometria.ts,TecladoPin.tsx,TravaProvider.tsx,TelaBloqueio.tsx,TelaCriarPin.tsx}`, com testes.
- A trava é um `Modal` por cima das telas, que continuam montadas.
- Módulos: `expo-local-authentication`, `expo-secure-store`, `expo-crypto`.
- Verificação no aparelho: criar o PIN, fechar e reabrir em menos e em mais de 1 minuto, entrar com a digital, errar o PIN 5 vezes, tocar em Sair e entrar com o PIN.

##### Revisão de 2026-12-09: PIN no banco, número fixo e contas privadas

- Pedida depois do primeiro teste com duas contas. Migration `20261210000400_pin_entrada_e_vinculo_fixo.sql`.
- **PIN de entrada no banco** (`pins_entrada`, bcrypt, funções `tem_pin_entrada`, `definir_pin_entrada`, `conferir_pin_entrada`). Criado uma vez por conta; o bloqueio de 15 minutos é contado no banco. O aparelho guarda só uma cópia para abrir sem internet. Trocar o PIN fica para a task 6.3, com a recuperação de senha.
- **Número de vínculo fixo** (`pin_vinculo()` no lugar de `gerar_pin()`, coluna `expira_em` removida). Mostrado na tela inicial do idoso, que passou de `pin.tsx` para `inicio.tsx`. O botão "Adicionar responsável" saiu.
- **Risco aceito:** com o número fixo, a pendência de segurança de tentativas com várias contas pesa mais. Continua valendo o aceite do idoso (RN-09).
- **Contas privadas do idoso** (RN-24, RN-33, RN-34): muda o escopo das fases 3 e 5.
- Visual: componentes `Cartao`, `Selo` e `Aviso`, saudação pelo nome e subtítulo nas telas.
- Testes do banco: `03_pin_entrada_test.sql` (14) e os de vínculo adaptados. 111 passando.
- **Retomada como no ZanettiHub** (RN-43 a RN-45): saem `features/rascunho/` (rascunho em disco e volta à última tela). O cadastro fica só na memória, num `CadastroProvider` acima da navegação. As tasks 1.5.1 e 1.5.2 ficam substituídas por esta regra.

##### Correção na 1.3.2: senha de cadastro recomeçado

- O Supabase não troca a senha quando `signUp` é repetido para um e-mail ainda não verificado. Agora o app grava a senha digitada depois do código certo. Se o app for fechado na tela do código, a senha (que não vai para o disco) continua a da primeira tentativa. A saída será "Esqueci minha senha" (task 6.3).

#### Épico 1.4: telas de vínculo

##### Task 1.4.1: PIN do idoso e pedido de aceite (código pronto, Realtime aplicado na nuvem; falta testar com um responsável, depois da 1.4.2)

- **Contexto:** `gerar_pin` e `responder_vinculo` da task 1.2.2.
- **Visão de implementação:** tela de PIN com os 6 dígitos em fonte de 48pt,
  separados em dois grupos de 3 para leitura em voz alta por telefone, e o tempo
  restante em minutos ("Vale por mais 12 minutos"). Ao chegar a zero chama
  `gerar_pin` de novo. Assinatura Realtime em `vinculos` filtrada por
  `idoso_id = eq.<id>`: evento de insert com status `pendente` abre o modal "Maria
  quer acompanhar você. Aceitar?" (RN-09) com `BotaoGrande` Sim e Não. A assinatura
  fica no layout do grupo `(idoso)`, para o pedido aparecer em qualquer tela.
  Casos extremos: app em segundo plano quando o pedido chega, ao voltar busca
  vínculos pendentes por consulta normal, porque Realtime não entrega o que perdeu;
  dois pedidos ao mesmo tempo aparecem um depois do outro; tocar Não pede
  confirmação "Sim, recusar".
- **Arquivos:**
  - criar: `src/app/(idoso)/pin.tsx`, `src/app/(idoso)/_layout.tsx`, `src/features/vinculo/usePedidosPendentes.ts`, `src/features/vinculo/ModalAceite.tsx`
  - testar: `src/features/vinculo/__tests__/formatarPin.test.ts`, `src/features/vinculo/__tests__/ModalAceite.test.tsx`
- **Verificação:** com dois emuladores, o responsável pede o vínculo e o modal
  aparece no idoso em até 3 s; idoso com o app fechado vê o modal ao abrir.
- **Pronto quando:** aceitar e recusar mudam o status no banco e o modal some.

- **Desvios (2026-12-09):** migration `20261210000300_realtime_vinculos.sql` (a tabela não estava no Realtime). O aceite só aparece com o app destravado. `formatarPin.ts` e `PedidosContext.tsx` além dos arquivos listados.

##### Task 1.4.2: vincular idoso e lista do responsável (código pronto, falta o roteiro com dois aparelhos)

- **Contexto:** `solicitar_vinculo` e `encerrar_vinculo` da task 1.2.2.
- **Visão de implementação:** tela com campo numérico de 6 dígitos (teclado
  numérico, colar aceito, espaços removidos), botão Vincular, mensagens de erro do
  `erros.ts`. Sucesso mostra "Aguardando o aceite de João". Lista de idosos com
  cartões `pendente` (só nome, RN-38) e `ativo`. Configurações do idoso e do
  responsável listam os vínculos com botão "Encerrar acompanhamento" e
  `ConfirmarAcao`. Casos extremos: `MUITAS_TENTATIVAS` desabilita o botão por 15
  minutos na tela, mas a fonte da verdade continua sendo o banco; vínculo recusado
  some da lista do responsável com aviso "João não aceitou o acompanhamento".
- **Arquivos:**
  - criar: `src/app/(responsavel)/idosos.tsx`, `src/app/(responsavel)/vincular.tsx`, `src/app/(idoso)/configuracoes.tsx`, `src/app/(responsavel)/configuracoes.tsx`, `src/features/vinculo/useVinculos.ts`
  - testar: `src/features/vinculo/__tests__/normalizarPin.test.ts`
- **Verificação:** roteiro manual com dois aparelhos: vincular, recusar, vincular
  de novo com PIN novo, aceitar, encerrar pelo idoso, conferir que o responsável
  perde o cartão. `npm test` verde.
- **Pronto quando:** o roteiro passa inteiro e os critérios de aceite 1, 2, 3 e o
  de RLS do MVP estão marcados.

- **Desvios (2026-12-09):** a tela do responsável se chama `ajustes.tsx`, para não haver duas rotas `/configuracoes`. O aviso de pedido não aceito depende do nome guardado no aparelho (`recusados.ts`), porque o banco não deixa lê-lo depois. "Sair" passou das telas principais para as Configurações. `usePedidosPendentes` usa `useVinculos`.

#### Épico 1.5: persistência e retomada (substituído em 2026-12-09, ver Desvios)

Fundação das regras RN-41 a RN-46. Fica na fase 1 porque todo formulário das fases
seguintes depende dela, e retrofitar rascunho em tela pronta custa mais que nascer com ele.

##### Task 1.5.1: armazenamento local por usuário e hook de rascunho (concluída, conferida no aparelho em 2026-12-09)

- **Contexto:** `src/features/preferencias/TamanhoFonteContext.tsx` já grava o tamanho
  da letra em `AsyncStorage` e serve de modelo de leitura com fallback. O mock do
  AsyncStorage está em `jest.setup.ts`. A sessão (`SessaoProvider`, task 1.3.1) expõe o
  id do usuário.
- **Visão de implementação:** `src/lib/persistencia.ts` com `lerRascunho`,
  `salvarRascunho`, `limparRascunho` e `limparDadosDoUsuario`, todas com a chave
  `@aconchego/<usuarioId>/rascunho/<nome>`. Antes do login o escopo é `sem-usuario`, e o
  cadastro limpa o rascunho desse escopo ao concluir. Cada rascunho é gravado como
  `{ versao, salvoEm, valor }`. Hook `useRascunho(nome, valorInicial, { excluir })`
  devolve `[valor, definir, limpar, restaurado]`: lê uma vez ao montar, `restaurado`
  indica que o valor veio do disco, e `excluir` lista campos que nunca vão para o
  disco (a senha). A gravação acontece 300 ms depois da última alteração e é forçada
  na hora quando o app vai para segundo plano (`AppState` mudando para `background`
  ou `inactive`), porque é nesse instante que o sistema pode matar o processo.
  Casos extremos: JSON corrompido ou `versao` diferente da atual descarta o rascunho
  sem erro na tela; rascunho de outro usuário nunca é lido; "Sair" chama
  `limparDadosDoUsuario`, que apaga todas as chaves do prefixo do usuário (RN-46);
  falha de escrita (disco cheio) não derruba o app e é registrada no console de
  desenvolvimento; o campo listado em `excluir` volta ao valor inicial ao restaurar.
- **Arquivos:**
  - criar: `src/lib/persistencia.ts`, `src/features/rascunho/useRascunho.ts`
  - testar: `src/lib/__tests__/persistencia.test.ts`, `src/features/rascunho/__tests__/useRascunho.test.tsx`
- **Verificação:** `npm test` com casos para: grava e lê; separa por usuário; `excluir`
  não chega ao `AsyncStorage` (conferir o valor bruto gravado); `versao` antiga é
  descartada; JSON inválido é descartado; `limparDadosDoUsuario` apaga só as chaves
  daquele usuário; a gravação é forçada ao ir para segundo plano sem esperar os 300 ms.
- **Pronto quando:** testes verdes e, na tela de amostra, um campo de texto digitado
  sobrevive a fechar o Expo Go à força e reabrir.
- **Desvios (2026-12-09):**
  - A cópia local do perfil passou a usar `@aconchego/<usuarioId>/perfil`, para o "Sair" apagá-la junto (RN-46).
  - O campo de teste da tela de amostra se chama "Teste de rascunho" (abre por Boas-vindas > Ver componentes).

##### Task 1.5.2: retomar a última tela (concluída, conferida no aparelho em 2026-12-09)

- **Contexto:** `src/app/_layout.tsx` já envolve o app no `TamanhoFonteProvider`. O
  redirecionamento por sessão e papel é feito na task 1.3.1 no mesmo arquivo. No teste
  de 2026-12-09 no celular, fechar o app voltou sempre para a tela inicial.
- **Visão de implementação:** `RetomadaProvider` no layout raiz grava o caminho atual
  (`usePathname` e os parâmetros da rota) em `ultimaRota` do usuário a cada mudança,
  só quando o caminho não está na lista de exclusão. Na abertura a frio, depois que a
  sessão carregou, uma função pura `decidirRotaInicial(rotaSalva, papel)` devolve a
  rota a abrir ou `null`. Para manter a pilha de navegação, o app faz `router.replace`
  para o início do grupo do papel e em seguida `router.push` para a rota salva, assim
  o botão voltar leva ao Início e não fecha o app. Casos extremos: rota que não
  pertence ao grupo do papel atual (usuário trocou de conta) é ignorada; rota de
  diálogo de confirmação não é retomada (RN-45); a tela do PIN é retomada, e o PIN
  expirado é trocado por um novo na própria tela; `/amostra` e rotas de
  desenvolvimento nunca são retomadas; parâmetro que não seja texto simples é
  descartado; a retomada roda uma vez por abertura, e não a cada volta do segundo
  plano, porque aí o React já manteve a tela. Conferir no Context7 os nomes exatos da
  API do Expo Router (`usePathname`, `useGlobalSearchParams`, `router`) antes de
  codificar.
- **Arquivos:**
  - criar: `src/features/rascunho/RetomadaProvider.tsx`, `src/features/rascunho/decidirRotaInicial.ts`
  - alterar: `src/app/_layout.tsx`
  - testar: `src/features/rascunho/__tests__/decidirRotaInicial.test.ts`
- **Verificação:** `npm test` com os casos de `decidirRotaInicial` (grupo errado,
  exclusão, sem rota salva, rota válida) e, no celular, abrir a tela de amostra,
  fechar o Expo Go à força, reabrir e cair na amostra com o botão voltar levando ao
  Início.
- **Pronto quando:** testes verdes e o roteiro no celular passa.
- **Desvios (2026-12-09):**
  - `/amostra` volta em build de desenvolvimento (o roteiro do celular precisa dela) e nunca em produção.
  - `decidirRotaInicial(rotaSalva, grupo, desenvolvimento)` recebe o grupo e não o papel, para retomar também o cadastro antes do login (RN-53).
  - Não há `router.replace`: o redirecionamento da rota "/" já deixa a tela inicial na base, e a retomada só faz o `push`.

**Como o app roda no aparelho (decisão de 2026-12-09):** igual ao ZanettiHub, com `expo prebuild`,
APK de release pelo Gradle e `adb install`, sem Expo Go (comandos no README). Identificador
`com.zanetti.aconchego`. A saída web `server` do template saiu do `app.json`, porque quebrava o
empacotamento do release. Isso antecipa o identificador que a fase 2 pedia.

### Fase 2A: módulos do idoso, sem lembretes (em execução desde 2026-12-09)

Pedida pelo Eduardo em 2026-12-09, antes dos lembretes: o Início vira quatro cartões
(RN-67), e Remédios e Contas e Faturas ganham abas arrastáveis (RN-68 a RN-74).
Termina com: o idoso cadastra remédios, consultas e contas, vê o dia de hoje, os dois
calendários e o guia "Como pagar", tudo gravado no Supabase, no APK instalado.

**Escopo de fora da 2A:** lembretes e notificações (fase 2B), marcar dose, telas do
cuidador para remédios e consultas (a RLS já deixa, a tela vem na 2B), lembrete de
conta (RN-23), dúvidas (fase 4).

**Decisões da 2A** (respostas do Eduardo em 2026-12-09: telas e banco sem lembretes;
número e quem acompanha dentro do cartão Responsável; consulta com data, hora, com
quem e local, cadastrada pelo idoso e pelo cuidador; migrations podem ir à nuvem
depois dos testes locais):

| Decisão | Porquê |
|---|---|
| Abas com `ScrollView` horizontal paginado, sem biblioteca de pager | Nenhuma está instalada, e o `ScrollView` com `pagingEnabled` do React Native resolve duas ou três páginas. As abas visíveis cumprem a RNF-04 |
| Calendário de mês próprio (`src/components/Calendario.tsx`), reaproveitado como seletor de data nos formulários | Não há seletor de data instalado; um componente só serve aos dois calendários e aos campos de data |
| Nome do dia e do mês por tabela própria em português, sem `Intl` | Evita depender do suporte de `Intl` do Hermes no Android |
| ~~Formulários de um campo por passo, com o componente `Passos`~~ (substituído na revisão visual: uma tela só, RN-76) | RN-13; o mesmo componente serve a remédio, consulta e conta |
| Legenda do calendário de pagamentos por situação (Vencida, A pagar, Paga), não por categoria | Oito cores de categoria com contraste 7:1 sobre o fundo não existem; situação é o que o idoso precisa ver no mês |
| Conta recorrente: ao marcar como paga, a função `marcar_fatura_paga` cria a do mês seguinte | RN-22 numa transação só, com o ajuste de dia 31 feito no banco |
| ~~`expo-clipboard` para "Copiar código" (RN-27)~~ (retirado na revisão visual, sem código de pagamento) | Módulo do Expo; exige prebuild e compilação, que já acontecem nesta build |
| Forma de pagamento sai da fatura | O guia "Como pagar" ficou único (RN-25, RN-74); o campo não serviria a nada |

**Schema da 2A:** `medicamentos` como no contrato da 2B abaixo, sem `doses`,
`atividades` e `profiles.fuso`, que chegam com os lembretes. Novas:
`consultas (id, idoso_id, data date, hora time, com_quem text, local text,
atualizado_por, criado_em)` e `faturas (id, idoso_id, descricao, categoria
categoria_fatura, valor numeric(10,2) > 0, vencimento date, recorrente boolean,
codigo_pagamento text, pago_em timestamptz, criado_em)`. RLS: `medicamentos` e
`consultas` para o idoso e cuidadores ativos, escrita só com consentimento de saúde;
`faturas` só para o idoso dono, sem nenhuma policy para o cuidador (RN-24).

**Revisão visual da 2A (2026-12-09, pedido do Eduardo).** Grade 2x2 com ícone e cor
por módulo (RN-67), abas como títulos num trilho com pílula deslizante, copiando o
componente `Abas` do ZanettiHub (RN-68), engrenagem no canto superior direito, letra
padrão menor com Diminuir e Aumentar (RNF-01), formulários numa tela só com o
teclado (RN-76), remédio com tipo, quantidade e mg (RN-13) e categoria Mercado
(RN-73). Decisões: ícones com `lucide-react-native` + `react-native-svg` (o mesmo do
ZanettiHub); horário pelo relógio do Android com
`@react-native-community/datetimepicker` (biblioteca da lista do Expo, exige
compilação); data pelo calendário próprio, que já existe; pó contado em medidas;
1000 mg mostrado como 1 g; sai o código de pagamento e o `expo-clipboard`. Migration
`20261211000200_remedio_tipo_e_mercado.sql`. Remédios antigos sem tipo continuam
mostrando o texto de `dosagem`. Nos testes, `lucide-react-native` (só ESM) é trocado
por ícones vazios em `__mocks__/`; vermelho de perigo e rosa do Responsável
escureceram para fechar 7:1 sobre os fundos claros.

**Segunda revisão da 2A (2026-12-09, pedido do Eduardo).** Poppins pelo plugin do
`expo-font` (família `Poppins`, pesos 400 a 800 ligados ao `fontWeight` no Android) e
mais negrito na hierarquia; cor do módulo por contexto (`src/theme/CorDoModulo.tsx`,
com `_layout` em `remedios/` e `contas/`), para nenhum componente cair na cor terra
dentro de um módulo; cartões de remédio com lápis e lixeira; excluir remédio liberado
pela migration `20261212000100_excluir_remedio.sql` (RN-14 revisada, escolha do
Eduardo: quando as doses chegarem na 2B, excluir apaga o histórico junto); Consultas
de hoje com janela de detalhes e resumo do dia no calendário (RN-70); Configurações
com botões de letra que crescem em altura, ícones de digital e sair. Amarelo de "a
pagar" não chega a 3:1 sobre branco, então o ponto leva contorno escuro.

**Terceira revisão da 2A (2026-12-09, pedido do Eduardo).** "Responsável" vira
**Cuidador**, com abas Conversas e Vínculos (RN-75); a conversa de texto da fase 5 foi
antecipada, a pedido dele, sem áudio nem push: tabela `mensagens` com RLS e Realtime
e a função `alertar_todos` (migration `20261212000200_conversas.sql`, 16 testes em
`07_conversas_test.sql`), tela de conversa compartilhada entre o idoso e o cuidador
(`src/features/conversa/TelaConversa.tsx`); janela de detalhes do remédio com Parar
(RN-78); títulos numa linha com `adjustsFontSizeToFit`. A fase 5 fica com áudio,
push e o painel do cuidador.

**Tasks da 2A**

- **2A.1 Banco.** Migration `20261211000100_modulos_idoso.sql` e teste
  `supabase/tests/04_modulos_idoso_test.sql`. Pronto quando: todos os testes passam
  localmente e o `db push` foi conferido na nuvem.
- **2A.2 Base de telas.** `Abas`, `Calendario`, `Passos`, `datas.ts` (nomes em
  português, mês da grade, ajuste do dia 31) com testes. Pronto quando: `npx jest`
  cobre a grade de fevereiro de ano bissexto e o vencimento do dia 31.
- **2A.3 Início, Responsável e Configurações.** Pronto quando: o Início mostra os
  quatro cartões e o conteúdo antigo está no cartão Responsável.
- **2A.4 Remédios e consultas.** Rotas `(idoso)/remedios/`. Pronto quando: cadastrar
  remédio e consulta no celular aparece na lista de hoje e no calendário.
- **2A.5 Contas e Faturas.** Rotas `(idoso)/contas/`. Pronto quando: conta vencida
  aparece em Urgentes, a ordenação por categoria agrupa, o botão rola até o
  calendário e marcar como paga uma recorrente cria a do mês seguinte.
- **2A.6 Build.** `npx expo install expo-clipboard`, prebuild, APK, instalar e
  percorrer as telas no celular.

### Fase 2B: lembretes e doses (detalhada em 2026-12-09; começa depois da 2A)

A 2A já cria `medicamentos` e as telas do idoso: a task 2.1.1 passa a só acrescentar
`doses`, `atividades` e `profiles.fuso`, e a 2.1.2 vira o ajuste do formulário pronto.

Termina com: o idoso (ou o cuidador) cadastra um remédio, o lembrete toca no horário
exato com o app fechado, sem internet e depois de reiniciar o celular, "Tomei" na
notificação registra a dose sem abrir o app, o cuidador vê a dose como tomada, e dose
sem resposta em 60 minutos vira `nao_confirmada` no banco. O push ao cuidador (RN-19)
e a segunda via (RN-49) fecham a fase no épico 2.5.

**Escopo de fora desta fase:** remédio "se necessário" (sem horário), estoque e aviso
de acabar, foto da caixa, dose variável por dia, horários diferentes por dia da
semana, histórico de adesão com gráfico, iOS (o código não bloqueia, mas não é testado).

**Decisões desta fase**

| Decisão | Porquê |
|---|---|
| Agendar com `delivery: 'alarmClock'` quando houver permissão de alarme exato | Conferido em `node_modules/expo-notifications` (`ExpoSchedulingDelegate.kt`): usa `setAlarmClock()`, que o Android e as políticas de bateria dos fabricantes não adiam. Sem a permissão, o próprio módulo cai para `bestEffort` |
| Gatilho `WEEKLY` para remédio de uso contínuo; gatilho `DATE`, dose a dose, para os próximos 7 dias de remédio que começa ou termina nesse intervalo | O gatilho semanal não conhece data de fim: um remédio de 5 dias continuaria tocando até o app abrir de novo. Dias da semana de 1 a 7 com 1 = domingo, conferido no `.d.ts` |
| Dose só vira linha no banco quando é respondida ou quando o servidor a marca `nao_confirmada` | Gerar linhas `pendente` exige um job criando doses futuras e limpando as de remédio alterado. `pendente` é derivado: horário já passou, menos de 60 min, sem linha |
| Fila de doses própria no `AsyncStorage`, sem TanStack Query | Só a marcação de dose precisa funcionar sem internet nesta fase (RNF-10). Uma fila de um tipo só cabe em um arquivo e se testa sem mock de biblioteca. TanStack volta a ser avaliado se a fase 3 precisar de outra mutação offline |
| "Tomei" e "Lembrar em 10 min" respondidos sem abrir o app, por `expo-task-manager` + `Notifications.registerTaskAsync` | O `.d.ts` instalado diz que, só no Android, a tarefa roda no toque de ação com o app em segundo plano ou fechado. É dependência nativa nova: exige `npx expo install expo-task-manager` e nova compilação. Plano B na task 2.2.3 |
| Fuso do idoso em `profiles.fuso`, padrão `America/Sao_Paulo` | O job de `nao_confirmada` roda no servidor em UTC e precisa saber que "08:00" é 08:00 de onde o idoso está. O app grava o fuso do aparelho ao abrir |
| ~~Horário escolhido com botões de mais e menos~~ (substituído na revisão visual da 2A: relógio do Android ao tocar no horário, a pedido do Eduardo) | O seletor nativo deixa escolher qualquer minuto sem tocar várias vezes |
| Fim do remédio como "Uso contínuo" ou "Por quantos dias" | Mais fácil que escolher data no calendário; o app calcula `fim` |

**Schema da fase 2 (contrato)**

```sql
create type public.status_dose as enum ('tomada', 'pulada', 'nao_confirmada');

alter table public.profiles add column fuso text not null default 'America/Sao_Paulo';

create table public.medicamentos (
  id uuid primary key default gen_random_uuid(),
  idoso_id uuid not null references public.profiles (id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 80),
  dosagem text not null check (char_length(dosagem) between 1 and 80),
  instrucoes text check (char_length(instrucoes) <= 200),
  horarios time[] not null check (cardinality(horarios) between 1 and 8),
  dias_semana smallint[] not null default '{1,2,3,4,5,6,7}'
    check (cardinality(dias_semana) between 1 and 7 and dias_semana <@ '{1,2,3,4,5,6,7}'),
  inicio date not null default current_date,
  fim date check (fim is null or fim >= inicio),
  ativo boolean not null default true,
  atualizado_por uuid not null references public.profiles (id),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table public.doses (
  medicamento_id uuid not null references public.medicamentos (id) on delete cascade,
  idoso_id uuid not null references public.profiles (id) on delete cascade,
  previsto_para timestamptz not null,
  status public.status_dose not null,
  adiamentos smallint not null default 0 check (adiamentos between 0 and 3),
  registrado_em timestamptz not null default now(),
  primary key (medicamento_id, previsto_para)
);

create table public.atividades (
  id bigint generated always as identity primary key,
  idoso_id uuid not null references public.profiles (id) on delete cascade,
  autor_id uuid not null references public.profiles (id),
  tipo text not null,          -- 'remedio_criado', 'remedio_alterado', 'remedio_parado'
  detalhes jsonb not null,     -- { medicamento_id, nome, campos: ['horarios', ...] }
  criado_em timestamptz not null default now()
);
```

Regras de acesso, todas testadas em pgTAP:

- `medicamentos`: `select`, `insert` e `update` para o idoso dono e para quem tem
  `tem_vinculo_ativo(idoso_id)`; sem `delete` (parar é `ativo = false`, RN-14).
  `insert` e `update` exigem `tem_consentimento_saude(idoso_id)` (RN-55), função nova
  que olha a linha mais recente de `consentimentos` do tipo `dados_saude`. Um trigger
  `before` força `atualizado_por = auth.uid()` e `atualizado_em = now()`.
- `doses`: `select` para o idoso e cuidadores ativos; `insert` e `update` só para o
  idoso, com `idoso_id = auth.uid()` e `previsto_para > now() - interval '12 hours'`
  (RN-20). O cuidador não marca dose por ele.
- `atividades`: `select` para o idoso e cuidadores ativos; nenhuma escrita direta. Um
  trigger `after insert or update` em `medicamentos` grava a atividade quando
  `auth.uid() <> idoso_id` (RN-14), listando em `campos` as colunas que mudaram.
- `medicamentos` e `doses` entram na publicação `supabase_realtime`.

#### Épico 2.1: banco e cadastro de remédios

##### Task 2.1.1: migration de remédios, doses e atividades

- **Contexto:** `supabase/migrations/20261210000100_perfis_e_vinculos.sql:77` define
  `tem_vinculo_ativo`; `consentimentos` está na linha 59 do mesmo arquivo. Os testes
  seguem o formato de `supabase/tests/01_rls_vinculo_test.sql` (usuários criados em
  `auth.users`, troca de papel com `set local role authenticated` e
  `request.jwt.claims`).
- **Visão de implementação:** o schema acima, numa migration só. Casos que os testes
  nomeiam: idoso sem consentimento de saúde não insere remédio; idoso que retirou o
  consentimento (linha mais recente `aceito = false`) não insere nem altera; cuidador
  ativo insere e altera, e isso gera atividade; cuidador pendente ou encerrado recebe
  zero linhas e não insere; cuidador não grava dose; idoso não grava dose de 13 horas
  atrás; `adiamentos = 4` é recusado; `delete` em `medicamentos` não apaga nada;
  alteração feita pelo próprio idoso não gera atividade; `fim < inicio` é recusado.
- **Arquivos:** criar `supabase/migrations/20261211000100_remedios.sql` e
  `supabase/tests/04_remedios_test.sql`; alterar `src/lib/supabase.ts` só se os tipos
  gerados mudarem de lugar.
- **Verificação:** `npx supabase db start`, `npx supabase migration up --local`,
  `npx supabase test db` com todos os testes passando (111 antigos mais os novos);
  depois `npx supabase stop`. O `db push` na nuvem fica para o fim do épico, com o
  pedido ao Eduardo.
- **Pronto quando:** os testes de RLS de `medicamentos`, `doses` e `atividades` passam
  localmente e cobrem os dez casos listados.

##### Task 2.1.2: remédios do idoso, lista e cadastro passo a passo

- **Contexto:** a tela inicial do idoso é `src/app/(idoso)/inicio.tsx`; os
  componentes de base são `Tela`, `Cartao`, `Selo`, `Aviso`, `Campo`, `BotaoGrande` e
  `ConfirmarAcao` em `src/components/`. O consentimento de saúde é gravado por
  `registrar_consentimento` (`src/features/sessao/conta.ts:80`).
- **Visão de implementação:** rotas `src/app/(idoso)/remedios/index.tsx` (lista),
  `novo.tsx` e `[id].tsx` (editar e parar), a 2 níveis do Início (RNF-08). O formulário
  é um componente só, `src/features/remedios/FormRemedio.tsx`, com um campo por passo
  (RN-13): nome, dosagem, instruções (pode pular), horários (`SeletorHorario`, até 8),
  dias (botão "Todos os dias" ligado por padrão, e os 7 dias como botões de ligar),
  duração ("Uso contínuo" ou "Por quantos dias"), e um resumo final com "Salvar". O
  estado do formulário fica na memória (RN-44). Validação com `zod` em
  `src/features/remedios/schema.ts`, espelhando os `check` do banco. Sem consentimento
  vigente, a tela de remédios mostra um cartão explicando e o botão "Ativar remédios",
  que leva à tela de consentimento já existente. Parar pede confirmação
  "Sim, parar este remédio" (RNF-06). Na lista, cada cartão mostra nome, dosagem e
  horários, e os parados ficam numa seção "Parados" recolhida.
- **Arquivos:** criar as três rotas, `src/features/remedios/FormRemedio.tsx`,
  `SeletorHorario.tsx`, `SeletorDias.tsx`, `useRemedios.ts` (lista com Realtime, no
  mesmo formato de `src/features/vinculo/useVinculos.ts`), `schema.ts`; alterar
  `src/app/(idoso)/inicio.tsx` (botão "Meus remédios"); testar
  `src/features/remedios/__tests__/schema.test.ts` e `FormRemedio.test.tsx`.
- **Verificação:** `npx tsc --noEmit`, `npx expo lint`, `npx jest`; no celular,
  cadastrar "Losartana, 1 comprimido, 08:00 e 20:00, todos os dias" e conferir a linha
  com `npx supabase db query --remote --read-only`.
- **Pronto quando:** o idoso cadastra, edita e para um remédio pelo celular, e o
  idoso sem consentimento vê o cartão de ativar em vez do formulário.

##### Task 2.1.3: remédios pelo cuidador e aviso de alteração ao idoso

- **Contexto:** a lista de idosos do cuidador é `src/app/(responsavel)/idosos.tsx`.
- **Visão de implementação:** rota `src/app/(responsavel)/idoso/[id]/remedios.tsx`
  com a mesma lista, e `novo.tsx` e `[remedio].tsx` reaproveitando `FormRemedio`. O
  cartão do idoso em `idosos.tsx` passa a abrir essa tela quando o vínculo está ativo.
  No Início do idoso, um cartão "Novidades" lista as atividades dos últimos 7 dias,
  até 3, na forma "Ana alterou o horário da Losartana" (`src/features/remedios/
  textoAtividade.ts`, função pura com teste). Idoso sem consentimento: o cuidador vê
  "Os remédios estão desligados no celular de Maria" e não cadastra (a policy já
  recusa).
- **Arquivos:** criar as três rotas do cuidador, `textoAtividade.ts`,
  `useAtividades.ts`; alterar `idosos.tsx` e `inicio.tsx`; testar
  `__tests__/textoAtividade.test.ts`.
- **Verificação:** os mesmos três comandos; no celular, com as duas contas, o
  cuidador muda o horário e o idoso vê a novidade sem reabrir o app.
- **Pronto quando:** a alteração do cuidador aparece no Início do idoso em tempo real.

#### Épico 2.2: lembretes agendados no aparelho

##### Task 2.2.1: planejar e agendar os lembretes

- **Contexto:** o canal `lembretes` é criado em `src/app/(auth)/idoso-notificacoes.tsx:17`
  e a permissão de alarme exato é pedida em `src/app/(auth)/idoso-alarmes.tsx:16`.
- **Visão de implementação:** `src/lib/lembretes.ts` com duas partes. A pura,
  `planejarLembretes(medicamentos, agora)`, devolve a lista de agendamentos: remédio
  ativo, já começado e sem fim nos próximos 7 dias vira um `WEEKLY` por par (dia,
  horário); remédio que começa ou termina nos próximos 7 dias vira um `DATE` por dose
  desse intervalo; remédio parado ou encerrado não gera nada. O `identifier` é
  `dose:<medicamento_id>:<AAAA-MM-DDTHH:MM>` no `DATE` e
  `dose:<medicamento_id>:<dia>:<HH:MM>` no `WEEKLY`; o `data` da notificação leva
  `medicamento_id` e o horário, para a resposta montar `previsto_para`. A parte com
  efeito, `reagendarLembretes(medicamentos)`, cancela só os agendamentos cujo
  identificador começa com `dose:` e agenda a lista nova no canal `lembretes`, com
  `delivery: 'alarmClock'` se `getExactAlarmPermissionsAsync` der `granted`, e com a
  categoria `dose`. Limite: se a lista passar de 400 agendamentos, agenda só os
  primeiros 400 por ordem de horário e registra o aviso (o Android limita alarmes por
  app). Título "Hora do remédio", corpo "Losartana, 1 comprimido. Em jejum."
- **Arquivos:** criar `src/lib/lembretes.ts` e `src/lib/__tests__/lembretes.test.ts`.
- **Verificação:** `npx jest src/lib` cobrindo: uso contínuo em 3 dias da semana;
  remédio que termina daqui a 2 dias; remédio que começa amanhã; remédio parado;
  virada de meia-noite com horário 23:30; 401 agendamentos.
- **Pronto quando:** os testes passam e `planejarLembretes` não depende de nada do
  `expo-notifications` além dos tipos.

##### Task 2.2.2: quando reagendar, e prova no celular

- **Contexto:** `useRemedios` (task 2.1.2) já assina o Realtime de `medicamentos`.
- **Visão de implementação:** `src/features/remedios/SincronizarLembretes.tsx`,
  montado no `_layout` do idoso só quando `liberado`, chama `reagendarLembretes` ao
  montar, a cada evento do Realtime e depois de salvar no formulário (RNF-11). Na mesma
  montagem grava `profiles.fuso` se o do aparelho
  (`Intl.DateTimeFormat().resolvedOptions().timeZone`) for diferente; se o Hermes
  devolver vazio, fica o padrão. Ainda na montagem, sem permissão de alarme exato, o
  Início mostra o `Aviso` "Os lembretes podem atrasar. Toque para corrigir", que chama
  `requestExactAlarmPermissionsAsync` (RN-48).
- **Arquivos:** criar `SincronizarLembretes.tsx`; alterar `src/app/(idoso)/_layout.tsx`
  e `inicio.tsx`.
- **Verificação:** no celular, com remédio para daqui a 3 minutos: (1) app fechado à
  força e modo avião, o lembrete toca no minuto; (2) celular reiniciado sem abrir o
  app, o lembrete do horário seguinte toca; (3) cuidador muda o horário com o app do
  idoso aberto, o lembrete toca no horário novo e não no antigo.
- **Pronto quando:** os três roteiros passam no celular do Eduardo, anotados no plano
  com a data.

##### Task 2.2.3: responder "Tomei" e "Lembrar em 10 min" sem abrir o app

- **Contexto:** `package.json:4` usa `expo-router/entry` como entrada.
- **Visão de implementação:** `npx expo install expo-task-manager`. Criar `index.ts`
  na raiz, que importa `src/lib/tarefaLembrete.ts` e depois `expo-router/entry`, e
  apontar `main` para ele, porque a tarefa precisa ser definida no escopo de um módulo
  carregado antes de tudo (exigência do `registerTaskAsync`, no `.d.ts` instalado).
  A categoria `dose` tem as ações `tomei` e `adiar`, ambas com
  `opensAppToForeground: false`. A tarefa: `tomei` põe a dose na fila (task 2.3.1) e
  tenta enviar; `adiar` lê o número de adiamentos daquela dose no `data` da
  notificação e, se for menor que 3, agenda um `TIME_INTERVAL` de 600 segundos com o
  mesmo conteúdo e `adiamentos + 1`; no terceiro, a notificação nova não tem o botão
  de adiar (categoria `dose_final`, RN-18). Nos dois casos, apaga a notificação
  respondida com `dismissNotificationAsync`.
  **Plano B**, se o roteiro abaixo falhar no celular: as duas ações passam a
  `opensAppToForeground: true` e a resposta é tratada por
  `addNotificationResponseReceivedListener` ao abrir; registrar o desvio no plano.
- **Arquivos:** criar `index.ts`, `src/lib/tarefaLembrete.ts`; alterar `package.json`
  e `src/lib/lembretes.ts` (categorias); compilar de novo o APK.
- **Verificação:** no celular, com o app fechado à força: tocar "Tomei" e conferir a
  linha em `doses` pela consulta remota; tocar "Lembrar em 10 min" três vezes e
  conferir que a quarta notificação não tem o botão.
- **Pronto quando:** os dois roteiros passam com o app fechado.

#### Épico 2.3: registro de doses

##### Task 2.3.1: fila de doses offline

- **Contexto:** `src/lib/persistencia.ts` grava por usuário com `salvarLocal`.
- **Visão de implementação:** `src/features/doses/fila.ts` com `enfileirar(dose)`,
  `enviarFila()` e `lerFila()`, guardando em `salvarLocal(uid, 'fila-doses')`. A chave
  da dose é `(medicamento_id, previsto_para)`: enfileirar a mesma dose duas vezes
  guarda só a última resposta. `enviarFila` faz `upsert` com `onConflict`
  `medicamento_id,previsto_para`, um item por vez, e tira da fila o que foi aceito; erro
  de rede para o envio e mantém o resto; erro de regra (dose de mais de 12 horas, RLS)
  tira o item e o registra para o Início avisar "Não deu para marcar a Losartana das
  08:00". Envio ao enfileirar, ao voltar ao primeiro plano e na montagem do
  `SincronizarLembretes`.
- **Arquivos:** criar `fila.ts` e `__tests__/fila.test.ts`.
- **Verificação:** `npx jest` cobrindo: sem rede mantém; volta a rede e envia na
  ordem; mesma dose duas vezes; erro de regra descarta e avisa.
- **Pronto quando:** os testes passam e a marcação em modo avião aparece no banco ao
  desligar o modo avião.

##### Task 2.3.2: doses de hoje e alerta com o app aberto

- **Contexto:** `Notifications.setNotificationHandler` ainda não é chamado no app.
- **Visão de implementação:** `src/features/doses/dosesDeHoje.ts`, função pura que
  cruza os remédios com as doses gravadas e com a fila e devolve cada dose do dia com
  estado `tomada`, `pulada`, `nao_confirmada`, `pendente` (horário passou há menos de
  60 min), `atrasada` (passou de 60 min, ainda dentro de 12 horas, sem resposta) ou
  `futura`. O Início do idoso ganha o cartão "Hoje" com essa lista e o botão "Tomei"
  nas pendentes e atrasadas (RN-20). Com o app aberto, a notificação de dose não
  aparece como faixa: abre `src/features/doses/AlertaDose.tsx`, um `Modal` em tela
  cheia com nome, dosagem, instruções e os botões "Tomei" e "Lembrar em 10 min"
  (RN-16), que chamam as mesmas funções da tarefa da 2.2.3. Se a trava estiver
  fechada, o alerta espera ela abrir.
- **Arquivos:** criar `dosesDeHoje.ts`, `AlertaDose.tsx`,
  `__tests__/dosesDeHoje.test.ts`; alterar `src/app/(idoso)/_layout.tsx` e `inicio.tsx`.
- **Verificação:** testes de `dosesDeHoje` com os seis estados e a virada de meia-noite;
  no celular, remédio para daqui a 2 minutos com o app aberto mostra o alerta.
- **Pronto quando:** a dose marcada no alerta aparece como tomada no cartão "Hoje".

##### Task 2.3.3: doses de hoje no celular do cuidador

- **Visão de implementação:** a tela de remédios do cuidador (task 2.1.3) ganha o
  cartão "Hoje", com a mesma `dosesDeHoje` e sem botão, assinando o Realtime de
  `doses` do idoso. O cartão do idoso em `idosos.tsx` mostra um `Selo` com o resumo:
  "Tudo certo hoje", "1 dose atrasada" ou "1 dose não confirmada".
- **Arquivos:** alterar `src/app/(responsavel)/idoso/[id]/remedios.tsx` e
  `idosos.tsx`; criar `src/features/doses/resumoDoDia.ts` com teste.
- **Verificação:** no celular, "Tomei" na notificação do idoso e a dose muda para
  tomada no celular do cuidador sem recarregar.
- **Pronto quando:** o critério de aceite "Tomei na notificação registra a dose e ela
  aparece como tomada no painel do responsável" passa.

#### Épico 2.4: dose não confirmada

##### Task 2.4.1: job de `nao_confirmada`

- **Visão de implementação:** função `marcar_doses_nao_confirmadas(p_agora timestamptz
  default now())`, `security definer`, que calcula as doses previstas de cada remédio
  ativo no fuso do idoso (`profiles.fuso`) com horário entre `p_agora - 3 horas` e
  `p_agora - 60 minutos`, dentro de `inicio` e `fim`, no dia da semana certo e criadas
  depois do `criado_em` do remédio, e insere `nao_confirmada` com `on conflict do
  nothing`. A janela de 3 horas cobre o job que falhou algumas vezes seguidas sem
  gerar dose velha. Agendada com `pg_cron` a cada 5 minutos
  (`cron.schedule('nao-confirmadas', '*/5 * * * *', ...)`), na mesma migration, com
  `create extension if not exists pg_cron`. Dose `nao_confirmada` que o idoso marca
  depois, dentro de 12 horas, vira `tomada` (o `upsert` da fila sobrescreve).
- **Arquivos:** criar `supabase/migrations/20261211000200_doses_nao_confirmadas.sql` e
  `supabase/tests/05_nao_confirmadas_test.sql`.
- **Verificação:** `npx supabase test db` com `p_agora` fixo cobrindo: dose de 61 min
  sem resposta vira `nao_confirmada`; dose de 59 min não; dose já tomada fica tomada;
  dia da semana fora da lista; remédio criado depois do horário; idoso em
  `America/Manaus`; rodar duas vezes não duplica. Na nuvem, conferir
  `select * from cron.job` depois do `db push`.
- **Pronto quando:** os testes passam e o job aparece agendado na nuvem.

#### Épico 2.5: push (aviso ao cuidador e segunda via)

O push precisa de duas coisas que só o Eduardo faz: um projeto no Firebase (para o
FCM e o `google-services.json`) e uma conta Expo com o projeto ligado ao EAS (o token de
push do Expo exige o `projectId`). O app já é compilado nativamente, então o Expo Go
não é mais uma limitação.

##### Task 2.5.1: spike do push no celular

- **Visão de implementação:** com as credenciais prontas, pegar o token com
  `getExpoPushTokenAsync` numa tela de amostra e mandar um push de teste pela API de
  push do Expo. Duas perguntas a responder, com a resposta anotada no plano: (1) o push
  chega com o app fechado; (2) um push e uma notificação local da mesma dose aparecem
  como uma só no Android. Regra de decisão: se (2) não se confirmar, a segunda via da
  RN-49 só é enviada ao aparelho cuja agenda está desatualizada (o app grava em
  `push_tokens.agenda_em` quando reagendou pela última vez, e o servidor só manda a
  segunda via se o remédio foi alterado depois disso).
- **Pronto quando:** as duas respostas estão escritas no plano.

##### Task 2.5.2: tokens, aviso ao cuidador e segunda via

- **Visão de implementação:** tabela `push_tokens (usuario_id, token, atualizado_em,
  agenda_em)`, com o token gravado ao entrar e ao abrir o app e apagado ao tirar a
  conta do celular. Edge Function `enviar-avisos`, chamada pelo `pg_cron` a cada minuto
  com a chave de serviço, que envia (a) a cada cuidador ativo "Maria não confirmou a
  Losartana das 08:00." para as doses que viraram `nao_confirmada` desde a última
  execução (RN-19), marcadas com `avisado_em` para não repetir, e (b) a segunda via
  conforme a decisão da 2.5.1. Antes de ligar o cron por minuto, medir o custo em
  invocações no plano gratuito do Supabase e anotar no plano.
- **Pronto quando:** o critério "Dose sem resposta em 60 min gera push no celular do
  responsável" passa no celular.

### Fase 3: contas a pagar (épico)

**Épico 3.1: faturas.** Migration de `faturas`, listagem vencidas/próximas/pagas,
valor em centavos no app e `numeric(10,2)` no banco, recorrência com ajuste de fim de
mês (RN-22) calculada numa função testada com fevereiro bissexto e não bissexto. A
policy de `faturas` libera só o próprio idoso, nunca `tem_vinculo_ativo` (RN-24).

**Épico 3.2: lembretes de fatura.** Triggers `DATE` 3 dias antes e no dia, às 09:00
(RN-23), reagendados junto com os de remédio no mesmo módulo.

**Épico 3.3: guias de "Como pagar".** Conteúdo por forma de pagamento em
`content/pagamentos/`, ilustração por passo, aviso antigolpe fixo (RN-25, RN-26),
copiar código (RN-27).

### Fase 4: dúvidas frequentes (épico)

**Épico 4.1: conteúdo e navegação.** Schema `zod` do artigo, temas da RN-28, primeiro
lote de 30 artigos escritos em linguagem simples e revisados por alguém do público.

**Épico 4.2: busca e voz.** Busca local com normalização de acento (RN-30), leitura
em voz alta com `expo-speech` (RN-29), registro de atividade ao abrir (RN-32) e botão
de perguntar ao responsável, que depende da conversa da fase 5 e fica escondido até
lá.

### Fase 5: supervisão, conversa e push (épico)

**Épico 5.1: painel do responsável.** Adesão 7/30 dias por view no banco, doses de
hoje, dúvidas mais abertas e histórico filtrável (RN-33, RN-34). Sem faturas: as
contas são privadas do idoso (RN-24).

**Épico 5.2: conversa de texto e áudio.** Tabela `mensagens`, Realtime, gravação com
`expo-audio` segurando o botão (RN-36), upload em bucket privado com policy por
vínculo (RNF-14), limite de 2 minutos (RN-35).

**Épico 5.3: push de mensagem nova.** Reaproveita `push_tokens` e a Edge Function do
épico 2.5 para avisar o destinatário de mensagem nova (RN-37).

### Fase 6: acabamento e build (épico)

**Épico 6.1: auditoria de acessibilidade.** Passar todas as telas do idoso pelo
TalkBack e pela checagem de RNF-01 a RNF-08, com fonte do sistema no máximo.

**Épico 6.2: teste com usuários reais.** Três idosos usando o app por uma semana com
roteiro de tarefas; corrigir o que travar.

**Épico 6.3: recuperar senha e excluir conta.** Fluxo de recuperação de senha por
e-mail do Supabase Auth (conferir a API no Context7) e exclusão de conta via Edge
Function (RN-39).

**Épico 6.4: LGPD completa e revisão jurídica.** Tela "Meus dados" com ver, corrigir,
baixar cópia (arquivo gerado por Edge Function), retirar consentimento de saúde e
excluir conta (RN-57), tela "Quem acompanha você" (RN-56), versão final dos Termos e da
Política revisada por advogado, definição de quem é o controlador e do e-mail de
contato (RN-61), procedimento de incidente de segurança e confirmação da região do
projeto Supabase e da lista de prestadores (RN-58, RN-59).

**Épico 6.5: build interno.** Perfil EAS de preview gerando APK instalável.

## Desvios

Da fase 1, só o que afeta as fases seguintes:

- **Rascunho e volta à última tela saíram** (épico 1.5, RN-43 a RN-45). Fica salvo
  só o login; o formulário vive na memória e sobrevive ao segundo plano. Os
  formulários das fases 2 a 5 não usam rascunho em disco. `src/lib/persistencia.ts`
  ficou só como cópia local de dados do servidor (`lerLocal`, `salvarLocal`).
- **PIN de entrada no banco** (`pins_entrada`, RN-62 a RN-66). Trocar o PIN ainda não
  existe e entra no épico 6.3, com a recuperação de senha.
- **Número de vínculo fixo por idoso**, sem validade. Aumenta o tempo de quem tenta
  adivinhar números com várias contas; a pendência de segurança da fase 1 continua
  valendo antes de publicar.
- **O cuidador vê só a saúde.** Contas a pagar são privadas do idoso: a fase 3 não
  tem policy para o cuidador, e a fase 5 não mostra faturas no painel dele.
- **TanStack Query não foi instalado.** A fase 2 usa uma fila própria de doses.
- **O app é compilado nativamente desde a fase 1** (APK de release com Gradle), então
  o épico 2.5 não depende de trocar o Expo Go por development build.

## Riscos conhecidos

| Risco | Sinal de que aconteceu | O que fazer |
|---|---|---|
| Fabricante Android mata o app e atrasa ou some com notificação local (economia de bateria agressiva) | Idoso relata lembrete que não tocou, dose aparece `nao_confirmada` sem notificação recebida | Tela de ajuda pedindo para tirar o app da otimização de bateria, com passos por fabricante; testar em Xiaomi e Samsung na fase 2 |
| Notificação local não toca como alarme com o celular no silencioso | Teste no aparelho em modo silencioso | Canal Android de prioridade máxima com som próprio; alarme de verdade exige código nativo e fica fora do MVP |
| Limite de notificações agendadas por app no iOS | Remédios novos param de notificar em quem tem muitos horários | Agendar só a próxima semana e reagendar ao abrir o app |
| Idoso esquece a senha | Pedido de ajuda de familiar | Recuperação por e-mail (épico 6.3); o responsável vinculado ajuda a recuperar, sem redefinir a senha por ele no MVP |
| Idoso não consegue achar ou digitar o código do e-mail | Abandono no passo do código, medido no teste com usuários | Campo numérico grande que aceita colar, "Reenviar código", familiar pode ajudar; se persistir, avaliar link como alternativa |
| E-mail padrão do Supabase com limite baixo de envios, pensado para teste | Erro de limite ao cadastrar vários usuários no mesmo dia | Configurar um provedor de SMTP próprio antes do teste com usuários reais (conferir os limites atuais na documentação) |
| Texto legal incompleto ou errado | Revisão jurídica aponta lacuna | Os textos são rascunho até a revisão; não publicar antes dela (épico 6.4) |
| Permissão de alarme exato negada no Android 14 ou superior | Lembrete atrasa minutos em relação ao horário | Tela guiada no cadastro (RN-48); o push de segunda via cobre o atraso |
| Força bruta de PIN com várias contas de responsável | Muitas linhas em `tentativas_pin` de contas novas | Limite global por IP numa Edge Function antes do RPC, se aparecer |
| Conteúdo de dúvidas e guias de pagamento desatualizar | Usuário relata passo que não existe mais | Data de revisão em cada artigo e revisão semestral |
| Realtime do plano gratuito do Supabase não aguentar | Erros de conexão no chat | Medir antes; o MVP tem volume baixo |
