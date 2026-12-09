# Plano: MVP do Aconchego

Data: 2026-12-09
Estado: fase 1 em andamento (tasks 1.1.1, 1.1.2, 1.2.1, 1.2.2, 1.3.1, 1.5.1 e 1.5.2 concluídas; spec e plano revistos em 2026-12-09)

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
- [ ] Conta com e-mail não verificado não chega ao PIN nem a nenhuma tela do app, e fechar o app no passo do código reabre nele.
- [ ] Cadastro sem aceitar os Termos não conclui, e o aceite fica registrado com versão e data.
- [ ] Idoso que recusa o consentimento de saúde usa o app sem o módulo de remédios.
- [ ] Idoso preenche metade de um formulário, fecha o app à força, reabre e está na mesma tela com os mesmos campos (menos a senha).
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
| Rascunhos e última tela em `AsyncStorage` por usuário, sem senha | RN-43 a RN-46. É armazenamento sem criptografia, então nada sensível entra nele |
| Gravar no aparelho antes do servidor (fila offline) | RN-42. O TanStack Query persiste o cache e as mutações pendentes |
| Push remoto de segunda via para as doses, já na fase 2 | RN-49. Obriga a usar development build desde a fase 2, porque o push remoto não funciona no Expo Go para Android |
| Permissão de alarme exato pedida no cadastro | RN-48. No Android 14 ou superior vem negada por padrão, e `USE_EXACT_ALARM` é restrita pelo Google Play a apps de despertador e agenda, então o caminho é `SCHEDULE_EXACT_ALARM` com pedido ao usuário |
| Papel em `profiles.papel`, não no JWT | Evita depender de refresh de token e de custom claims; as policies consultam a tabela |
| Regras de vínculo em funções `security definer` chamadas por RPC | RNF-13: PIN, limite de tentativas e aceite não podem ser burlados pelo cliente |
| Aceite do idoso antes do vínculo ficar ativo | RN-09: proteção contra golpe por telefone, acréscimo ao fluxo pedido |
| Lembretes como notificação local agendada no aparelho | RNF-09: funciona sem internet; push remoto só para avisar o responsável e para chat |
| `expo-notifications` com triggers `WEEKLY` por dia e horário | O trigger semanal recebe `weekday`, `hour` e `minute`, o que cobre "dias da semana" sem agendar data por data |
| TanStack Query para estado de servidor, sem store global | Cache, refetch e modo offline de mutação prontos; o pouco estado local cabe em Context |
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

### Fase 1: fundação, contas e vínculo (detalhada)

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

#### Épico 1.5: persistência e retomada (executa antes da task 1.3.2)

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

### Fase 2: remédios e lembretes (épico)

**Épico 2.1: cadastro de remédios.** Migration de `medicamentos`, `doses` e
`atividades` com RLS por `tem_vinculo_ativo`, formulário de um campo por passo
(RN-13), edição pelo responsável gerando atividade (RN-14). O módulo só abre
com consentimento de saúde vigente (RN-55): a tela confere, e uma policy no banco
recusa inserir remédio ou dose sem ele.

**Épico 2.2: agendamento local.** `src/lib/notificacoes.ts` traduz cada par
(dia da semana, horário) em um trigger `WEEKLY` e cancela e reagenda tudo a cada
mudança, usando o id do remédio no `identifier` da notificação. Categoria com as
ações Tomei e Lembrar em 10 min (RN-15, RN-18). Reagendamento ao abrir o app e ao
receber mudança via Realtime (RNF-11). A documentação do `expo-notifications` diz que
ele reagenda as notificações quando o aparelho reinicia (permissão
`RECEIVE_BOOT_COMPLETED`); isso precisa ser provado no celular, reiniciando-o com
um remédio agendado. Declarar `SCHEDULE_EXACT_ALARM` no `app.json`, checar com
`getExactAlarmPermissionsAsync` a cada abertura e pedir com
`requestExactAlarmPermissionsAsync` (RN-48); se o usuário revogar a permissão, o
Android reinicia o app e a promessa nunca resolve, então a checagem na abertura é
obrigatória. Conferir antes o limite de notificações pendentes do iOS, que afeta quem
tem muitos remédios.

**Épico 2.3: registro de doses.** Resposta pela notificação ou pelo alerta em tela
cheia (RN-16) grava a dose; fila de mutações offline do TanStack Query (RNF-10);
janela de 12 h para marcar depois (RN-20).

**Épico 2.4: dose não confirmada.** `pg_cron` a cada 5 minutos marca
`nao_confirmada` o que passou de 60 min (RN-17). O push ao responsável (RN-19) usa a
infraestrutura do épico 2.5.

**Épico 2.5: segunda via por push (RN-49).** Passa a usar development build (EAS
`development`), porque push remoto não funciona no Expo Go para Android. Tabela
`push_tokens` (idoso e responsável), registro do token ao entrar e ao abrir o app,
Edge Function chamada pelo `pg_cron` que envia o push das doses do minuto pelo serviço
de push do Expo, com o mesmo `identifier` da notificação local para o sistema exibir
uma só. A mesma função serve ao aviso de dose não confirmada (RN-19). Conferir na
hora de detalhar: credenciais FCM no EAS, o comportamento de dois avisos com o mesmo
identificador no Android, e o custo de um `pg_cron` a cada minuto no plano gratuito.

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

Vazio até a fase 1 fechar.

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
| Rascunho no `AsyncStorage` sem criptografia | Dado sensível aparece num backup ou num celular com root | Nada sensível entra: senha excluída por regra e testada; revisar a cada novo formulário |
| Retomada abre uma tela que já não faz sentido (conta trocada, vínculo encerrado) | Tela vazia ou erro ao reabrir | `decidirRotaInicial` descarta rota do grupo errado; telas tratam recurso inexistente com volta ao Início |
| Força bruta de PIN com várias contas de responsável | Muitas linhas em `tentativas_pin` de contas novas | Limite global por IP numa Edge Function antes do RPC, se aparecer |
| Conteúdo de dúvidas e guias de pagamento desatualizar | Usuário relata passo que não existe mais | Data de revisão em cada artigo e revisão semestral |
| Realtime do plano gratuito do Supabase não aguentar | Erros de conexão no chat | Medir antes; o MVP tem volume baixo |
