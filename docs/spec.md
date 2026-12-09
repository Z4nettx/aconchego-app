# Spec: Aconchego

Data: 2026-12-09
Estado: rascunho, aguardando aprovação

## 1. Visão

Aconchego é um app mobile (React Native com Expo) que ajuda pessoas idosas no dia a
dia: lembra os remédios, avisa das contas a pagar, ensina a pagar com segurança e tira
dúvidas de tecnologia. Um familiar ou cuidador se vincula ao idoso por um PIN e passa a
acompanhar a rotina dele, conversar e analisar remédios e dúvidas.

O app não substitui orientação médica e nunca realiza pagamentos. Ele lembra, ensina e
registra.

## 2. Personas

| Persona | Quem é | O que precisa |
|---|---|---|
| Idoso | 65+ anos, usa WhatsApp, tem dificuldade com letra pequena, menus fundos e digitação. Mora sozinho ou com o cônjuge. | Ser lembrado na hora certa, com poucos toques, sem medo de "estragar" algo. |
| Responsável | Filho, neto ou cuidador, 25 a 55 anos, à vontade com tecnologia, muitas vezes mora longe. | Saber se o idoso tomou os remédios e pagou as contas, conversar e ajudar nas dúvidas sem ligar a toda hora. |

## 3. Glossário

- **Vínculo:** relação entre um idoso e um responsável. Estados: `pendente`, `ativo`, `encerrado`.
- **PIN de vínculo:** código de 6 dígitos exibido na tela do idoso, usado pelo responsável para pedir o vínculo.
- **Dose:** uma ocorrência prevista de um remédio (ex.: Losartana, 08:00 de 10/12).
- **Fatura:** conta a pagar (luz, água, cartão, boleto) com valor e vencimento.
- **Atividade:** evento registrado no histórico do idoso, visível ao responsável.

## 4. Regras de negócio

### 4.1 Contas e papéis

- **RN-01** Toda conta tem exatamente um papel, `idoso` ou `responsavel`, escolhido no primeiro acesso e imutável no MVP.
- **RN-02** O idoso entra sem e-mail nem senha: o app cria uma conta anônima no primeiro acesso e pede só o primeiro nome. Ele pode, depois, proteger a conta com e-mail (recomendado na tela de configurações).
- **RN-03** O responsável entra com e-mail e senha (mínimo 8 caracteres).
- **RN-04** Um responsável pode acompanhar vários idosos. Um idoso pode ter até 3 responsáveis ativos.

### 4.2 Vínculo por PIN

- **RN-05** Ao terminar o primeiro acesso, o idoso vê o PIN em destaque na tela, com o texto "Mostre este número para quem vai cuidar de você". O PIN continua disponível em Configurações > Adicionar responsável.
- **RN-06** O PIN tem 6 dígitos numéricos, vale 15 minutos e é de uso único. Ao expirar, o app gera outro automaticamente enquanto a tela estiver aberta.
- **RN-07** Só existe um PIN válido por idoso. Gerar um novo invalida o anterior.
- **RN-08** O responsável digita o PIN em Configurações > Vincular idoso. PIN válido cria um vínculo `pendente`.
- **RN-09** O idoso recebe na tela a pergunta "Maria quer acompanhar você. Aceitar?" com botões grandes Sim e Não. Sim torna o vínculo `ativo`; Não o encerra. **Esta confirmação é um acréscimo ao fluxo original** e existe para impedir que um golpista que conseguiu o PIN por telefone ganhe acesso à rotina do idoso. Golpe por telefone contra idoso é o cenário de ataque mais provável deste app.
- **RN-10** O responsável tem no máximo 5 tentativas erradas de PIN a cada 15 minutos. Na sexta, recebe "Muitas tentativas. Tente de novo em alguns minutos."
- **RN-11** Não pode existir dois vínculos não encerrados entre o mesmo par idoso e responsável.
- **RN-12** Qualquer um dos dois pode encerrar o vínculo a qualquer momento. O encerramento corta o acesso na hora e preserva o histórico de conversa apenas para quem continuar com acesso a ele (o idoso).

### 4.3 Remédios

- **RN-13** Um remédio tem nome, dosagem (texto livre, ex.: "1 comprimido de 50mg"), instruções opcionais (ex.: "em jejum"), um ou mais horários, dias da semana (padrão: todos), data de início e data de fim opcional.
- **RN-14** O idoso e os responsáveis ativos podem cadastrar, editar e desativar remédios do idoso. Toda alteração feita por responsável gera atividade e aparece para o idoso como "Ana alterou o horário da Losartana".
- **RN-15** No horário de cada dose o celular do idoso dispara notificação local com som, mesmo com o app fechado e sem internet, com as ações **Tomei** e **Lembrar em 10 min**.
- **RN-16** Com o app aberto no horário, aparece um alerta em tela cheia com o nome do remédio, a dosagem e os mesmos dois botões.
- **RN-17** Uma dose tem um dos estados: `pendente`, `tomada`, `pulada`, `nao_confirmada`. Sem resposta em 60 minutos após o horário, ela vira `nao_confirmada`.
- **RN-18** O adiamento ("Lembrar em 10 min") pode ser usado no máximo 3 vezes por dose.
- **RN-19** Dose `nao_confirmada` gera notificação push para os responsáveis ativos: "João não confirmou a Losartana das 08:00."
- **RN-20** O idoso pode marcar a dose como tomada até 12 horas depois do horário (ex.: tomou e esqueceu de marcar).

### 4.4 Faturas e pagamentos

- **RN-21** Uma fatura tem descrição, valor em reais com 2 casas, vencimento, forma de pagamento sugerida (`boleto`, `pix`, `debito_automatico`, `loterica`, `outro`) e código de pagamento opcional (linha digitável ou Pix copia e cola).
- **RN-22** Fatura pode ser recorrente mensal. Se o dia de vencimento não existir no mês (ex.: 31 em fevereiro), vence no último dia do mês.
- **RN-23** O idoso recebe lembrete local 3 dias antes e no dia do vencimento, às 09:00.
- **RN-24** O idoso ou o responsável marca a fatura como paga. Fatura vencida e não paga aparece em vermelho no topo, com o texto "Venceu em 05/12".
- **RN-25** Cada forma de pagamento tem um guia passo a passo ("Como pagar") com texto curto e ilustração por passo. Os guias são genéricos por canal (app do banco, Pix, lotérica, caixa eletrônico) e não reproduzem a marca nem as telas de nenhum banco.
- **RN-26** O app **nunca** pede senha de banco, número de cartão, token, código de SMS nem dado bancário. Todo guia termina com o aviso "Nenhum banco liga pedindo senha ou código. Na dúvida, desligue e fale com seu responsável."
- **RN-27** O código de pagamento pode ser copiado com um toque, com confirmação "Código copiado".

### 4.5 Dúvidas frequentes

- **RN-28** O conteúdo de dúvidas é curado e vem embutido no app, organizado por tema: Celular básico, WhatsApp, Pix e banco, Golpes, Videochamada, Gov.br e serviços públicos.
- **RN-29** Cada dúvida tem pergunta, resposta em passos curtos e botão "Ler em voz alta".
- **RN-30** Há busca por palavra com tolerância a acento ("pix" encontra "Pix", "senha" encontra "Senha").
- **RN-31** Toda dúvida tem o botão "Ainda não entendi. Perguntar ao meu responsável", que abre a conversa com a pergunta já anexada.
- **RN-32** Cada dúvida aberta gera atividade, para o responsável perceber em que assunto o idoso tem dificuldade.

### 4.6 Supervisão e conversa

- **RN-33** O responsável vê, para cada idoso vinculado: doses de hoje com estado, adesão aos remédios nos últimos 7 e 30 dias (doses tomadas / doses previstas), faturas a vencer e vencidas, dúvidas mais abertas e o histórico de atividades.
- **RN-34** O histórico registra: dose tomada, pulada ou não confirmada; remédio criado, alterado ou desativado; fatura criada ou paga; dúvida aberta; vínculo criado ou encerrado. Atividades não podem ser editadas nem apagadas por ninguém pelo app.
- **RN-35** Cada vínculo ativo tem uma conversa com mensagens de texto e de áudio. Áudio tem no máximo 2 minutos.
- **RN-36** O idoso grava áudio segurando um botão grande e solta para enviar, com opção de cancelar.
- **RN-37** Mensagem nova gera notificação push para o destinatário.
- **RN-38** O responsável só vê dados de idosos com vínculo `ativo`. Vínculo `pendente` não dá acesso a nada além do nome do idoso.

### 4.7 Privacidade

- **RN-39** O idoso pode excluir a própria conta. Isso encerra todos os vínculos e apaga remédios, faturas, mensagens e atividades.
- **RN-40** O app coleta só o necessário: nome, papel, e-mail (quando informado) e os dados que o próprio usuário cadastra. Não coleta localização nem contatos.

## 5. Requisitos funcionais por tela

### Idoso

| Tela | Conteúdo |
|---|---|
| Boas-vindas | Escolha "Sou eu quem vai usar" (idoso) ou "Vou cuidar de alguém" (responsável). |
| Primeiro acesso | Campo do primeiro nome, permissão de notificação explicada antes do pedido do sistema. |
| PIN | PIN grande, contagem até expirar, botão "Pular, faço depois". |
| Início | Próxima dose em destaque, botões grandes: Remédios, Contas, Dúvidas, Conversar. |
| Remédios | Doses de hoje em lista com estado; cadastrar remédio em formulário de um campo por passo. |
| Contas | Vencidas, próximas, pagas; detalhe com "Como pagar" e "Copiar código". |
| Dúvidas | Temas em cartões grandes, busca, leitura em voz alta. |
| Conversa | Mensagens, botão de áudio segurar-para-gravar, campo de texto. |
| Configurações | Responsáveis vinculados, adicionar responsável (PIN), tamanho da letra, proteger conta com e-mail, excluir conta. |

### Responsável

| Tela | Conteúdo |
|---|---|
| Lista de idosos | Cartão por idoso com alerta de dose não confirmada e fatura vencida. |
| Painel do idoso | Doses de hoje, adesão 7/30 dias, faturas, dúvidas mais abertas, atalho para conversa. |
| Remédios e faturas do idoso | Mesmas ações de cadastro e edição do idoso. |
| Histórico | Linha do tempo de atividades com filtro por tipo. |
| Vincular idoso | Campo de PIN, estado "Aguardando o aceite de João". |

## 6. Requisitos não funcionais

### Acessibilidade (prioridade máxima)

- **RNF-01** Texto de corpo com no mínimo 20pt; títulos com 28pt ou mais. O app respeita a escala de fonte do sistema e oferece 3 tamanhos próprios.
- **RNF-02** Alvos de toque com no mínimo 56 × 56 pt, acima do mínimo de 44pt, porque o público tem tremor e precisão menor.
- **RNF-03** Contraste mínimo 7:1 em texto (WCAG AAA). Cor nunca é a única forma de informação: estado sempre tem texto ("Tomado", "Atrasado").
- **RNF-04** Nenhuma ação depende de gesto escondido (arrastar, pressionar longo, deslizar), exceto gravar áudio, que tem instrução visível.
- **RNF-05** Todo ícone tem rótulo de texto visível e `accessibilityLabel`.
- **RNF-06** Ação destrutiva (excluir remédio, encerrar vínculo) pede confirmação com as palavras da ação ("Sim, excluir"), nunca "OK".
- **RNF-07** Linguagem simples, sem jargão: "Conta" em vez de "Fatura" na interface do idoso, "Responsável" em vez de "Supervisor".
- **RNF-08** Navegação no idoso com no máximo 2 níveis abaixo do Início.

### Confiabilidade

- **RNF-09** Lembretes de remédio e fatura funcionam sem internet, porque são notificações locais agendadas no aparelho.
- **RNF-10** Marcar dose sem internet funciona e sincroniza quando a conexão voltar.
- **RNF-11** Alteração de remédio feita pelo responsável reagenda as notificações no aparelho do idoso na próxima abertura do app ou ao receber o evento em tempo real.

### Segurança

- **RNF-12** Toda tabela no Supabase tem Row Level Security habilitado. O acesso do responsável depende de vínculo `ativo`, verificado no banco, nunca só no app.
- **RNF-13** Operações de vínculo (gerar PIN, pedir, aceitar, encerrar) rodam em funções no banco, porque envolvem regra que o cliente não pode burlar.
- **RNF-14** Áudios ficam em bucket privado, acessíveis só aos participantes do vínculo.

### Plataforma

- **RNF-15** Android 10+ e iOS 16+. Android é o alvo principal, por ser o sistema dominante no público-alvo no Brasil.
- **RNF-16** Interface em português do Brasil; datas em `dd/mm/aaaa`, horas em 24h, valores em `R$ 1.234,56`.

## 7. Fora do MVP

- Chamada de voz ou vídeo dentro do app.
- Leitura de código de barras de boleto pela câmera.
- Foto da caixa do remédio e controle de estoque.
- Integração com bancos, Open Finance ou pagamento dentro do app.
- Chatbot de IA para dúvidas.
- Versão web e versão para tablet otimizada.
- Uma conta com os dois papéis ao mesmo tempo.
- Recuperação da conta anônima do idoso que perdeu o celular sem ter protegido a conta com e-mail.
