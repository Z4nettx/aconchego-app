# Aconchego

App mobile que ajuda pessoas idosas no dia a dia e aproxima quem cuida delas.

- **Remédios:** horários com notificação e alerta na tela, registro de cada dose.
- **Contas:** lembrete de vencimento e guias passo a passo de como pagar com segurança.
- **Dúvidas:** perguntas frequentes sobre celular, WhatsApp, Pix e golpes, com leitura em voz alta.
- **Responsável:** um familiar se vincula ao idoso por um PIN, acompanha a rotina e conversa por texto e áudio.

## Stack

- React Native com Expo SDK 58 (TypeScript, Expo Router, React Native 0.88)
- Supabase (Postgres com Row Level Security, Auth, Realtime, Storage, Edge Functions)

## Documentação

- [Spec](docs/spec.md): regras de negócio e requisitos.
- [Plano do MVP](docs/plano-mvp.md): decisões, schema, contrato e fases.

## Como rodar

Requisitos: Node LTS e o app Expo Go no celular (ou um emulador Android).

```bash
npm ci
cp .env.example .env   # preencha com os dados do projeto Supabase
npm start              # abre o servidor; leia o QR code com o Expo Go
```

| Script | O que faz |
|---|---|
| `npm start` | servidor de desenvolvimento do Expo |
| `npm run android` | servidor + abre no emulador ou celular Android conectado |
| `npm run typecheck` | checagem de tipos (`tsc --noEmit`) |
| `npm run lint` | ESLint com a config do Expo |
| `npm test` | testes com Jest (`jest-expo`) |

Dependências nativas devem ser instaladas com `npx expo install <pacote>`, que escolhe a
versão compatível com o SDK.

## Estado

Fase 1 do plano em andamento.
