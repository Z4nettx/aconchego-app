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

Requisitos: Node 22.13 ou superior, JDK 17, Android SDK com `JAVA_HOME` e `ANDROID_HOME`,
`platform-tools` no `PATH` e um celular Android com depuração ligada. No Windows, mantenha o
projeto em uma pasta curta (como `C:\aconchego`), instale o CMake 3.31.6 pelo `sdkmanager` e
registre `android.cmakeVersion=3.31.6` em `%USERPROFILE%\.gradle\gradle.properties`.

```powershell
npm ci
Copy-Item .env.example .env   # preencha com os dados do projeto Supabase
```

Gerar a pasta nativa (de novo sempre que o `app.json` ou um módulo nativo mudar), compilar o
APK de release só para arm64 e instalar no celular:

```powershell
npx expo prebuild --platform android --no-install
```

```powershell
cd android; .\gradlew.bat assembleRelease -PreactNativeArchitectures=arm64-v8a; cd ..
```

```powershell
adb install -r android\app\build\outputs\apk\release\app-release.apk
```

O APK leva o JavaScript e o `.env` embutidos: mudou o código, compile e instale de novo. As
telas de desenvolvimento (amostra de componentes) não aparecem no release.

| Script | O que faz |
|---|---|
| `npm start` | servidor de desenvolvimento do Expo, para recarregar na hora |
| `npm run android` | compila e instala o app de desenvolvimento (`expo run:android`) |
| `npm run typecheck` | checagem de tipos (`tsc --noEmit`) |
| `npm run lint` | ESLint com a config do Expo |
| `npm test` | testes com Jest (`jest-expo`) |

Dependências nativas devem ser instaladas com `npx expo install <pacote>`, que escolhe a
versão compatível com o SDK.

## Estado

Fase 1 do plano em andamento.
