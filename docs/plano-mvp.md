# Plano: MVP do Aconchego

Data: 2026-12-09
Estado: fase 1 em andamento (tasks 1.1.1 e 1.1.2 concluídas)

As regras de negócio vivem em [spec.md](spec.md) e são citadas aqui pelo código
(RN-xx, RNF-xx), sem repetir o texto.

## Problema

Idosos esquecem remédios e contas e têm medo de errar no celular, principalmente com
banco e golpes. A família, muitas vezes longe, só descobre o problema depois, por
telefone. Não existe hoje um lugar único onde o idoso é lembrado e o responsável
acompanha.

## Escopo de dentro

- Conta de idoso sem senha e conta de responsável com e-mail.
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

- [ ] Idoso instala, digita o nome e vê o PIN em menos de 1 minuto, sem e-mail nem senha.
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
| Idoso com `signInAnonymously`, responsável com e-mail e senha | Zero atrito para o idoso (RN-02); o id do usuário anônimo se mantém ao ligar um e-mail depois com `updateUser({ email })` |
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
usando o código abaixo na mensagem, e o app traduz o código para texto amigável.

| Função | Quem chama | Parâmetros | Retorno | Erros |
|---|---|---|---|---|
| `criar_perfil` | qualquer usuário sem perfil | `p_papel`, `p_nome` | linha de `profiles` | `PERFIL_JA_EXISTE`, `PAPEL_INVALIDO_PARA_ANONIMO` (anônimo só pode ser idoso) |
| `gerar_pin` | idoso | nenhum | `{ pin, expira_em }` | `SOMENTE_IDOSO` |
| `solicitar_vinculo` | responsável | `p_pin` | `{ vinculo_id, idoso_nome }` | `SOMENTE_RESPONSAVEL`, `MUITAS_TENTATIVAS`, `PIN_INVALIDO` (inexistente ou expirado, sem distinguir), `JA_VINCULADO`, `LIMITE_RESPONSAVEIS` |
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

Pré-requisito de ambiente: Node LTS, Docker Desktop rodando (o Supabase local usa
containers) e um projeto criado no painel do Supabase para o ambiente remoto.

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

##### Task 1.2.1: Supabase local e migration de perfis e vínculo

- **Contexto:** sem pasta `supabase/`.
- **Visão de implementação:** `npx supabase init`, habilitar login anônimo e
  e-mail em `supabase/config.toml`. Uma migration com o DDL da seção "Fase 1" deste
  plano. RLS ligado nas quatro tabelas. Policies: `profiles` select para o próprio
  usuário e para quem tem vínculo não encerrado com ele (o responsável precisa ler o
  nome do idoso pendente, RN-38); sem insert, update nem delete direto, tudo por
  função. `pins_vinculo` sem nenhuma policy (só funções `security definer` tocam).
  `vinculos` select para `idoso_id = auth.uid()` ou `responsavel_id = auth.uid()`,
  sem escrita direta. `tentativas_pin` sem policy. Casos extremos: `auth.uid()`
  envolvido em `(select auth.uid())` nas policies para o Postgres avaliar uma vez por
  query; `on delete cascade` em tudo que aponta para `profiles`, para RN-39 funcionar.
- **Arquivos:**
  - criar: `supabase/config.toml`, `supabase/migrations/20261210000100_perfis_e_vinculos.sql`, `supabase/seed.sql` (um idoso, um responsável, um terceiro sem vínculo)
  - testar: `supabase/tests/01_rls_vinculo.test.sql`
- **Verificação:** `npx supabase db reset` aplica sem erro; `npx supabase test db`
  passa com: terceiro sem vínculo lê 0 linhas de `profiles` do idoso e de `vinculos`;
  idoso lê o próprio perfil; insert direto em `vinculos` falha com 42501.
- **Pronto quando:** reset e testes verdes localmente.

##### Task 1.2.2: funções de vínculo

- **Contexto:** tabelas da task 1.2.1, sem funções.
- **Visão de implementação:** as cinco funções da tabela de contrato, todas
  `security definer set search_path = ''`, começando por conferir `auth.uid()` e o
  papel em `profiles`. `criar_perfil` confere `is_anonymous` em `auth.users` (e não
  no JWT) para impedir anônimo de virar responsável. `gerar_pin` apaga PINs expirados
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
  - testar: `supabase/tests/02_funcoes_vinculo.test.sql`
- **Verificação:** `npx supabase test db` com um teste por erro do contrato, mais:
  PIN some após uso; sexta tentativa errada em 15 min falha mesmo com PIN certo;
  PIN expirado devolve `PIN_INVALIDO`; aceite torna `tem_vinculo_ativo` verdadeiro;
  encerrar torna falso.
- **Pronto quando:** todos os testes verdes e `npx supabase db push` aplica no
  projeto remoto.

#### Épico 1.3: entrada no app

##### Task 1.3.1: cliente Supabase e sessão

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

##### Task 1.3.2: boas-vindas, primeiro acesso do idoso e conta do responsável

- **Contexto:** sessão da task 1.3.1.
- **Visão de implementação:** boas-vindas com os dois botões do spec seção 5.
  Idoso: `signInAnonymously`, depois uma tela só com "Como você gostaria de ser
  chamado?" e `criar_perfil('idoso', nome)`, depois explicação da notificação e o
  pedido de permissão do sistema, depois a tela de PIN. Responsável: cadastro e login
  com e-mail e senha, depois nome e `criar_perfil('responsavel', nome)`. Casos
  extremos: idoso que fecha o app entre o login anônimo e o nome volta direto para o
  campo de nome (sessão existe, perfil não); permissão de notificação negada mostra
  como ativar nas configurações do celular, sem bloquear o app; e-mail já cadastrado
  mostra "Este e-mail já tem conta. Quer entrar?"; nome com só espaços é rejeitado
  pelo `zod` com a mesma regra de 1 a 60 caracteres do banco.
- **Arquivos:**
  - criar: `src/app/(auth)/boas-vindas.tsx`, `src/app/(auth)/idoso-nome.tsx`, `src/app/(auth)/idoso-notificacoes.tsx`, `src/app/(auth)/responsavel-entrar.tsx`, `src/app/(auth)/responsavel-cadastro.tsx`, `src/features/sessao/schemas.ts`
  - testar: `src/features/sessao/__tests__/schemas.test.ts`
- **Verificação:** `npm test` verde e, no emulador, um idoso chega à tela de PIN
  com 3 toques e o nome digitado; um responsável cria conta e chega à lista vazia de
  idosos.
- **Pronto quando:** os dois caminhos funcionam contra o Supabase remoto e os
  perfis aparecem na tabela `profiles` no painel.

#### Épico 1.4: telas de vínculo

##### Task 1.4.1: PIN do idoso e pedido de aceite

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

##### Task 1.4.2: vincular idoso e lista do responsável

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
  - criar: `src/app/(responsavel)/index.tsx`, `src/app/(responsavel)/vincular.tsx`, `src/app/(idoso)/configuracoes.tsx`, `src/app/(responsavel)/configuracoes.tsx`, `src/features/vinculo/useVinculos.ts`
  - testar: `src/features/vinculo/__tests__/normalizarPin.test.ts`
- **Verificação:** roteiro manual com dois aparelhos: vincular, recusar, vincular
  de novo com PIN novo, aceitar, encerrar pelo idoso, conferir que o responsável
  perde o cartão. `npm test` verde.
- **Pronto quando:** o roteiro passa inteiro e os critérios de aceite 1, 2, 3 e o
  de RLS do MVP estão marcados.

### Fase 2: remédios e lembretes (épico)

**Épico 2.1: cadastro de remédios.** Migration de `medicamentos`, `doses` e
`atividades` com RLS por `tem_vinculo_ativo`, formulário de um campo por passo
(RN-13), edição pelo responsável gerando atividade (RN-14).

**Épico 2.2: agendamento local.** `src/lib/notificacoes.ts` traduz cada par
(dia da semana, horário) em um trigger `WEEKLY` e cancela e reagenda tudo a cada
mudança, usando o id do remédio no `identifier` da notificação. Categoria com as
ações Tomei e Lembrar em 10 min (RN-15, RN-18). Reagendamento ao abrir o app e ao
receber mudança via Realtime (RNF-11). Conferir antes o limite de notificações
pendentes do iOS, que afeta quem tem muitos remédios.

**Épico 2.3: registro de doses.** Resposta pela notificação ou pelo alerta em tela
cheia (RN-16) grava a dose; fila de mutações offline do TanStack Query (RNF-10);
janela de 12 h para marcar depois (RN-20).

**Épico 2.4: dose não confirmada.** `pg_cron` a cada 5 minutos marca
`nao_confirmada` o que passou de 60 min (RN-17). O push ao responsável (RN-19) entra
na fase 5, junto com a infraestrutura de push.

### Fase 3: contas a pagar (épico)

**Épico 3.1: faturas.** Migration de `faturas`, listagem vencidas/próximas/pagas,
valor em centavos no app e `numeric(10,2)` no banco, recorrência com ajuste de fim de
mês (RN-22) calculada numa função testada com fevereiro bissexto e não bissexto.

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
hoje, faturas, dúvidas mais abertas e histórico filtrável (RN-33, RN-34).

**Épico 5.2: conversa de texto e áudio.** Tabela `mensagens`, Realtime, gravação com
`expo-audio` segurando o botão (RN-36), upload em bucket privado com policy por
vínculo (RNF-14), limite de 2 minutos (RN-35).

**Épico 5.3: push remoto.** Tabela `push_tokens`, development build (push remoto não
funciona no Expo Go para Android), Edge Function que envia pelo serviço de push do
Expo, disparada por mensagem nova (RN-37) e por dose não confirmada (RN-19).

### Fase 6: acabamento e build (épico)

**Épico 6.1: auditoria de acessibilidade.** Passar todas as telas do idoso pelo
TalkBack e pela checagem de RNF-01 a RNF-08, com fonte do sistema no máximo.

**Épico 6.2: teste com usuários reais.** Três idosos usando o app por uma semana com
roteiro de tarefas; corrigir o que travar.

**Épico 6.3: proteger conta e excluir conta.** Ligar e-mail à conta anônima com
`updateUser` seguido de `refreshSession`, e exclusão de conta via Edge Function
(RN-39).

**Épico 6.4: build interno.** Perfil EAS de preview gerando APK instalável.

## Desvios

Vazio até a fase 1 fechar.

## Riscos conhecidos

| Risco | Sinal de que aconteceu | O que fazer |
|---|---|---|
| Fabricante Android mata o app e atrasa ou some com notificação local (economia de bateria agressiva) | Idoso relata lembrete que não tocou, dose aparece `nao_confirmada` sem notificação recebida | Tela de ajuda pedindo para tirar o app da otimização de bateria, com passos por fabricante; testar em Xiaomi e Samsung na fase 2 |
| Notificação local não toca como alarme com o celular no silencioso | Teste no aparelho em modo silencioso | Canal Android de prioridade máxima com som próprio; alarme de verdade exige código nativo e fica fora do MVP |
| Limite de notificações agendadas por app no iOS | Remédios novos param de notificar em quem tem muitos horários | Agendar só a próxima semana e reagendar ao abrir o app |
| Idoso perde o celular com conta anônima | Pedido de suporte "troquei de celular e perdi tudo" | Incentivar proteger com e-mail (épico 6.3) e permitir que o responsável recadastre remédios e faturas |
| Força bruta de PIN com várias contas de responsável | Muitas linhas em `tentativas_pin` de contas novas | Limite global por IP numa Edge Function antes do RPC, se aparecer |
| Conteúdo de dúvidas e guias de pagamento desatualizar | Usuário relata passo que não existe mais | Data de revisão em cada artigo e revisão semestral |
| Realtime do plano gratuito do Supabase não aguentar | Erros de conexão no chat | Medir antes; o MVP tem volume baixo |
