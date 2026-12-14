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
- **RN-02** O idoso se cadastra com nome, e-mail e senha (mínimo 8 caracteres). Um familiar pode ajudar no cadastro. Não há campo de "confirmar senha": o botão **Mostrar senha** substitui a digitação dupla, que é a etapa em que mais idosos desistem. O cadastro pede só o necessário (RN-40) e termina com a verificação do e-mail (RN-51).
- **RN-03** O responsável se cadastra com os mesmos campos e as mesmas regras do idoso. Quem esqueceu a senha recupera a conta por e-mail, inclusive ao trocar de celular.
- **RN-04** Um responsável pode acompanhar vários idosos. Um idoso pode ter até 3 responsáveis ativos.

### 4.2 Vínculo por PIN

- **RN-05** Na tela inicial, o idoso vê o seu **número de vínculo** em destaque, com o texto "Quem vai cuidar de você digita este número no aplicativo dele". Não há botão separado para isso.
- **RN-06** O número tem 6 dígitos, é **fixo e único** de cada idoso e serve para todos os cuidadores. Não vence e não se gasta com o uso.
- **RN-07** Saber o número não dá acesso a nada: a proteção vem do aceite do idoso (RN-09) e do limite de tentativas (RN-10).
- **RN-08** O cuidador digita o número em "Vincular idoso". Número válido cria um vínculo `pendente`.
- **RN-09** O idoso recebe na tela a pergunta "Maria quer acompanhar você. Aceitar?" com botões grandes Sim e Não. Sim torna o vínculo `ativo`; Não o encerra. **Esta confirmação é um acréscimo ao fluxo original** e existe para impedir que um golpista que conseguiu o PIN por telefone ganhe acesso à rotina do idoso. Golpe por telefone contra idoso é o cenário de ataque mais provável deste app.
- **RN-10** O responsável tem no máximo 5 tentativas erradas de PIN a cada 15 minutos. Na sexta, recebe "Muitas tentativas. Tente de novo em alguns minutos."
- **RN-11** Não pode existir dois vínculos não encerrados entre o mesmo par idoso e responsável.
- **RN-12** Qualquer um dos dois pode encerrar o vínculo a qualquer momento. O encerramento corta o acesso na hora e preserva o histórico de conversa apenas para quem continuar com acesso a ele (o idoso).

### 4.3 Remédios

- **RN-13** Um remédio tem nome, tipo (**comprimido**, **gotas** ou **pó**), quantidade por dose (número de comprimidos, de gotas ou de medidas, para o pó), massa do comprimido em mg (só para comprimido; a partir de 1000 mg aparece em gramas: 1000 mg vira "1 g", 1500 mg vira "1,5 g"), instruções opcionais (ex.: "em jejum"), um ou mais horários, dias da semana (padrão: todos), data de início e data de fim opcional. O horário é escolhido no relógio do próprio celular, aberto ao tocar nele.
- **RN-14** O idoso e os responsáveis ativos podem cadastrar, editar, parar e excluir remédios do idoso. Cada cartão de remédio tem os ícones de lápis (alterar) e lixeira (excluir), com nome para o leitor de tela; excluir pede confirmação e não tem volta (revisado em 2026-12-09: antes o remédio só podia ser parado). Toda alteração feita por responsável gera atividade e aparece para o idoso como "Ana alterou o horário da Losartana".
- **RN-15** No horário de cada dose o celular do idoso dispara notificação local com som, mesmo com o app fechado e sem internet, com as ações **Tomei** e **Lembrar em 10 min**.
- **RN-16** Com o app aberto no horário, aparece um alerta em tela cheia com o nome do remédio, a dosagem e os mesmos dois botões.
- **RN-17** Uma dose tem um dos estados: `pendente`, `tomada`, `pulada`, `nao_confirmada`. Sem resposta em 60 minutos após o horário, ela vira `nao_confirmada`.
- **RN-18** O adiamento ("Lembrar em 10 min") pode ser usado no máximo 3 vezes por dose.
- **RN-19** Dose `nao_confirmada` gera notificação push para os responsáveis ativos: "João não confirmou a Losartana das 08:00."
- **RN-20** O idoso pode marcar a dose como tomada até 12 horas depois do horário (ex.: tomou e esqueceu de marcar).

### 4.4 Faturas e pagamentos

- **RN-21** Uma fatura tem descrição, categoria (RN-73), valor em reais com 2 casas e vencimento. O app não pede código de pagamento: o código é pego na hora de pagar, no site ou aplicativo da empresa (RN-74).
- **RN-22** Fatura pode ser recorrente mensal. Se o dia de vencimento não existir no mês (ex.: 31 em fevereiro), vence no último dia do mês.
- **RN-23** O idoso recebe lembrete local 3 dias antes e no dia do vencimento, às 09:00.
- **RN-24** Só o idoso vê e marca as faturas como pagas: as contas são **privadas do idoso** e o cuidador não tem acesso a elas. Fatura vencida e não paga aparece em vermelho no topo, com o texto "Venceu em 05/12".
- **RN-25** O guia "Como pagar" é um só, genérico, dentro de Contas e Faturas (RN-74). Não reproduz a marca nem as telas de nenhum banco.
- **RN-26** O app **nunca** pede senha de banco, número de cartão, token, código de SMS nem dado bancário. Todo guia termina com o aviso "Nenhum banco liga pedindo senha ou código. Na dúvida, desligue e fale com seu responsável."
- **RN-27** (retirada em 2026-12-09: o app não guarda código de pagamento.)

### 4.12 Organização do app do idoso (revisão de 2026-12-09)

- **RN-67** O Início do idoso tem a saudação e quatro cartões numa grade de 2 por 2, cada um com ícone e cor própria: **Remédios** (verde), **Contas e Faturas** (azul), **Cuidador** (rosa) e **Dúvidas sobre tecnologia** (âmbar). Enquanto as dúvidas não existem, o cartão mostra "Em breve" e não abre. Configurações é um ícone de engrenagem no canto superior direito, com o nome "Configurações" para o leitor de tela.
- **RN-68** Remédios, Contas e Faturas e Cuidador abrem numa tela principal com o conteúdo do dia e, abaixo, as **partes internas** em cartões grandes (ícone, nome, uma frase do que tem dentro e uma seta), sob o título "Outras partes de ...". Cada parte é uma tela própria com o botão **Voltar** escrito, numa linha acima do título. Toda tela de módulo tem um subtítulo que diz o que há nela e como chegar às outras partes. Não há abas nem gesto de arrastar.
- **RN-69** Remédios (tela principal) mostra o dia de hoje por extenso ("Hoje é quarta-feira, 9 de dezembro"), o botão "Adicionar um remédio" e os remédios de hoje com os horários em ordem. Abaixo, os cartões **Todos os meus remédios** e **Calendário e Consultas**. Em Todos os meus remédios, a lista fica em grupos com nome, quantidade e uma frase de explicação: **Em uso**, **Vão começar**, **Já terminaram** e **Parados**, cada cartão com o selo do grupo. Tocar num remédio abre os detalhes, onde também se para o remédio.
- **RN-70** Remédios > **Calendário e Consultas** mostra o mês com marcações nos dias de consulta, de início e de fim de remédio, com legenda escrita. Acima do calendário ficam "Adicionar uma consulta" e as **Consultas de hoje** ("Nenhuma consulta marcada para hoje" quando não há; senão um cartão curto por consulta, que abre uma janela com com quem, dia, horário, local e quanto falta). Tocar num dia mostra o **resumo do dia**: quantas consultas e quantos remédios, cada consulta e cada remédio com o horário de tomar. Há botões para o mês anterior e o próximo. No calendário de pagamentos, "A pagar" é amarelo com contorno escuro.
- **RN-71** Uma consulta tem data, hora, com quem (médico ou especialidade, obrigatório) e local (opcional). Consulta é dado de saúde: o idoso e os cuidadores ativos cadastram, alteram e excluem, e vale o consentimento de saúde (RN-55).
- **RN-72** Contas e Faturas (tela principal) é a **Visão geral**: o botão "Adicionar uma conta" e só as contas urgentes, separadas em **Atrasadas** (já venceram, em vermelho, selo "Atrasada") e **Vencem em até 5 dias** (selo "Urgente"). Abaixo, os cartões **Todas as contas** (urgentes, demais contas a pagar ordenadas por data de vencimento ou por tipo, e as pagas do mês, recolhidas), **Calendário de pagamentos** (dias de vencimento marcados, com legenda Vencida, A pagar, Paga; tocar num dia mostra as contas dele) e **Como pagar uma conta**.
- **RN-73** As categorias de conta são: Luz, Água, Gás, Telefone e internet, Cartão de crédito, Mercado, Moradia (aluguel, condomínio, IPTU), Saúde e Outros.
- **RN-74** Contas e Faturas > **Como pagar uma conta** explica em passos curtos e numerados: achar a conta (no papel, no e-mail ou no aplicativo da empresa), pegar o boleto ou o código Pix no site ou aplicativo da empresa, copiar o código, abrir o aplicativo do banco, escolher Pix ou "Pagar boleto", colar o código e conferir nome e valor antes de confirmar. Termina com o aviso da RN-26.
- **RN-75** O módulo **Cuidador** (antes "Responsável") mostra o botão **Mandar alerta para todos** (RN-77) e a lista de cuidadores ativos para conversar, com o número de mensagens novas. Abaixo, o cartão **Vínculos e seu número** abre a tela com o número fixo de vínculo num destaque (RN-05) e uma grade com cada cuidador ativo, com o botão de encerrar (RN-12, RN-56).
- **RN-77** **Alerta para todos** abre uma janela com frases prontas ("Preciso de ajuda agora", "Estou passando mal", "Me liga, por favor", "Caí, mas estou bem", "Estou bem, não se preocupe") e um campo opcional. Escolher a frase não envia: o envio é o segundo toque. A mensagem entra na conversa de cada cuidador ativo, marcada como alerta. Depois do envio, a janela lembra de ligar para o 192 em emergência.
- **RN-78** Adicionar remédio e adicionar conta abrem num **passo a passo**: uma pergunta por tela, em letra grande, com "Pergunta X de N", botões grandes com as respostas comuns (tipo de remédio com desenho, menos e mais para a quantidade, partes do dia para os horários, calendário para o vencimento), "Ouvir a pergunta" e "Falar a resposta". A voz usa o reconhecimento do próprio celular, em português, e regras no app entendem números, horários, dias, datas e valores, sem IA. A primeira pergunta tem o botão **Falar o remédio inteiro** (ou **Falar a conta inteira**): a pessoa diz tudo de uma vez ("Losartana, um comprimido às 8 e às 20, todos os dias"; "Conta de luz, 150 reais, vence dia 10") e o app vai direto ao resumo, perguntando antes só o que faltou (tipo, quantidade ou horário; tipo, valor ou vencimento). O que não foi dito fica no padrão: todos os dias, sem data para parar, sem cuidado, conta de todo mês. Nada é salvo sem passar pelo resumo **Confira antes de salvar**, que o app lê em voz alta; a pessoa salva tocando ou dizendo "sim", e toca numa resposta para mudar. "Prefiro preencher tudo numa tela só" abre o formulário completo (RN-76), que continua sendo o de alterar.
- **RN-78** Tocar num remédio abre uma janela com tudo sobre ele (dose, horários, dias, período, cuidado e situação) e os botões **Parar este remédio** (com confirmação) ou **Voltar a tomar**, e Alterar.
- **RN-76** Formulários de cadastro (remédio, consulta, conta) mostram todos os campos numa tela só. A tela sobe junto com o teclado para o campo em uso ficar visível, e o botão "Próximo" do teclado leva ao campo seguinte; no último, o teclado mostra "Concluir".

### 4.5 Dúvidas frequentes

- **RN-28** O conteúdo de dúvidas é curado e vem embutido no app, organizado por tema: Celular básico, WhatsApp, Pix e banco, Golpes, Videochamada, Gov.br e serviços públicos.
- **RN-29** Cada dúvida tem pergunta, resposta em passos curtos e botão "Ler em voz alta".
- **RN-30** Há busca por palavra com tolerância a acento ("pix" encontra "Pix", "senha" encontra "Senha").
- **RN-31** Toda dúvida tem o botão "Ainda não entendi. Perguntar ao meu responsável", que abre a conversa com a pergunta já anexada.
- **RN-32** Cada dúvida aberta gera atividade, para o responsável perceber em que assunto o idoso tem dificuldade.

### 4.6 Supervisão e conversa

- **RN-33** A supervisão do cuidador é **só de saúde**. Para cada idoso vinculado, ele vê as doses de hoje com estado, a adesão aos remédios nos últimos 7 e 30 dias (doses tomadas / doses previstas), as dúvidas mais abertas e o histórico de atividades de saúde. Faturas nunca aparecem para o cuidador.
- **RN-34** O histórico registra: dose tomada, pulada ou não confirmada; remédio criado, alterado ou desativado; dúvida aberta; vínculo criado ou encerrado. Atividades de fatura ficam só para o idoso. Atividades não podem ser editadas nem apagadas por ninguém pelo app.
- **RN-35** Cada vínculo ativo tem uma conversa com mensagens de texto e de áudio. Áudio tem no máximo 2 minutos. O texto já existe (2026-12-09): mensagem não se edita nem se apaga, quem recebe marca como lida ao abrir, e o cuidador perde a conversa quando o vínculo é encerrado. Áudio e push ficam para a fase 5.
- **RN-36** O idoso grava áudio segurando um botão grande e solta para enviar, com opção de cancelar.
- **RN-37** Mensagem nova gera notificação push para o destinatário.
- **RN-38** O responsável só vê dados de idosos com vínculo `ativo`. Vínculo `pendente` não dá acesso a nada além do nome do idoso.

### 4.7 Privacidade

- **RN-39** O idoso pode excluir a própria conta. Isso encerra todos os vínculos e apaga remédios, faturas, mensagens e atividades.
- **RN-40** O app coleta só o necessário: nome, papel, e-mail (quando informado) e os dados que o próprio usuário cadastra. Não coleta localização nem contatos.

### 4.8 Persistência e retomada

- **RN-41** A sessão fica salva no aparelho: quem entrou continua com a sessão (inclusive depois de "Sair", RN-66), mesmo depois de fechar o app ou reiniciar o celular. Para ver o conteúdo, vale a trava de entrada (4.11).
- **RN-42** Toda ação do idoso (marcar dose, cadastrar remédio, marcar conta paga, escolher tamanho da letra) é gravada no aparelho no mesmo instante, antes de ir ao servidor, e sincronizada quando houver internet. Fechar o app, ficar sem bateria ou perder a conexão nunca perde o que foi feito.
- **RN-43** Como no ZanettiHub, o que fica salvo ao sair é o **login**, não a tela. Com o app em segundo plano, a trava de entrada cobre a tela atual e, depois da digital ou do PIN, a pessoa continua de onde parou, com o que tinha digitado. Se o app for fechado ou o celular reiniciar, ele abre na tela inicial depois da trava.
- **RN-44** Não há rascunho gravado no aparelho. O que vale é o que foi concluído: dose marcada, remédio salvo, mensagem enviada (RN-42).
- **RN-45** A senha nunca é gravada no aparelho.
- **RN-46** Dados locais pertencem a uma conta. Dois usuários no mesmo celular não veem os dados um do outro, e tirar a conta do celular (RN-66) apaga os dados locais dela.

### 4.9 Entrega dos lembretes

- **RN-47** Os lembretes de remédio e de fatura chegam com o app fechado, sem internet e depois de reiniciar o celular. O app agenda os lembretes no próprio aparelho, e o sistema os reagenda quando o celular liga.
- **RN-48** No Android 12 ou superior, o horário exato do lembrete depende da permissão de **alarmes e lembretes**, que no Android 14 ou superior vem negada para apps novos. O cadastro do idoso explica e pede essa permissão numa tela própria. Sem ela, o lembrete pode atrasar vários minutos, e o app avisa isso na tela de configurações.
- **RN-49** Como segunda via, o servidor envia uma notificação remota no mesmo horário de cada dose. Ela cobre o caso de o aparelho ter perdido os agendamentos locais (por exemplo, remédio cadastrado pelo responsável e o idoso ainda não ter aberto o app). Se as duas chegarem, o idoso vê uma só, porque ambas usam o mesmo identificador.
- **RN-50** **Limite que nenhuma tecnologia remove:** o app precisa ter sido aberto e a conta criada ao menos uma vez no aparelho. É nesse momento que o celular recebe a permissão para notificar e registra o endereço que o servidor usa para enviar a notificação remota. Depois disso, nada exige abrir o app.

### 4.10 Verificação de e-mail e proteção de dados (LGPD)

> Esta seção define o **comportamento do app**. Os textos dos termos e da política de
> privacidade, e a adequação ao que a lei exige de quem publica o app, precisam de
> revisão de um advogado antes de qualquer publicação. O app de teste interno não
> publica nada.

**Verificação de e-mail**

- **RN-51** Depois de preencher nome, e-mail e senha, o idoso recebe por e-mail um **código** e o digita no app. Não há link: ele não sai do app nem depende de abrir um navegador. A conta só fica utilizável (perfil criado, PIN exibido) depois do código correto.
- **RN-52** Antes de enviar o código, o app mostra o e-mail digitado em fonte grande com "Este e-mail está certo?" e o botão "Corrigir". Na tela do código há "Reenviar código", com intervalo mínimo entre reenvios, e o campo aceita colar o código.
- **RN-53** Quem tenta entrar com uma conta cujo e-mail ainda não foi verificado cai direto no passo do código. Fechar o app nesse passo e reabrir leva às boas-vindas; basta entrar com e-mail e senha para voltar ao código.

**Consentimento e transparência**

- **RN-54** Os **Termos de Uso** e a **Política de Privacidade** são escritos em linguagem simples, abertos dentro do cadastro, e têm um número de versão. O aceite é uma caixa **que começa desmarcada**. Sem aceitar, o cadastro não conclui. O app registra o que foi aceito, a versão e a data e hora, e pede novo aceite quando a versão mudar.
- **RN-55** Remédio, dosagem, instruções e adesão são **dado de saúde**, que a LGPD trata como sensível. Por isso há uma tela **separada** dos termos gerais, pedindo consentimento específico: diz quais dados, para quê, e que o responsável vinculado os verá. O idoso pode recusar. Sem esse consentimento, o módulo de remédios fica desativado e o resto do app funciona.
- **RN-56** O aceite do vínculo (RN-09) é também o consentimento para o responsável ver os dados do idoso. Em "Quem acompanha você", o idoso vê quem tem acesso e a que dados, e retira o acesso encerrando o vínculo (RN-12).

**Direitos do titular**

- **RN-57** Em Configurações > **Meus dados**, a pessoa vê o que o app guarda sobre ela, corrige nome e e-mail, baixa uma cópia dos dados num arquivo, retira o consentimento de saúde (apaga remédios e doses, mantém a conta) e exclui a conta (RN-39).

**Tratamento e guarda**

- **RN-58** Os dados só servem às funções do app. Não são usados para publicidade nem vendidos. Os prestadores que os processam (hospedagem do banco e serviço de notificações) são listados na Política de Privacidade.
- **RN-59** O banco fica numa região do Brasil (São Paulo). Qualquer envio ao exterior, como o serviço de notificações remotas, é descrito na Política de Privacidade.
- **RN-60** Ao excluir a conta, os dados são apagados do banco na hora. Os backups do provedor expiram pelo prazo dele, que a Política informa.
- **RN-61** A Política e os Termos identificam quem controla os dados e dão um e-mail de contato para dúvidas e pedidos, também visível em Configurações. Incidente de segurança tem procedimento próprio de comunicação aos afetados e à autoridade (processo da equipe, fora do app).

### 4.11 Trava de entrada (digital e PIN)

- **RN-62** Com a conta pronta, a pessoa cria um **PIN de entrada** de 6 números, digitado duas vezes, uma vez só por conta. Ele fica guardado no banco e vale em qualquer celular. A digital (só biometria forte) é ligada por aparelho, no cadastro do PIN ou em Configurações. Ao abrir o app, a digital é pedida sozinha; PIN e senha são as alternativas. O PIN de entrada não é o número de vínculo.
- **RN-63** A tela de entrada aparece sempre que o app é aberto, e quando volta ao primeiro plano depois de **1 minuto** ou mais. Logo depois de entrar com e-mail e senha ela não aparece. O que estava sendo preenchido não se perde.
- **RN-64** **5** PINs errados seguidos bloqueiam o PIN por **15 minutos**, contados no banco. A digital e a senha continuam funcionando. "Esqueci o PIN" leva à senha.
- **RN-65** O PIN é guardado no banco só como hash bcrypt, numa tabela que nenhum usuário lê. O aparelho guarda uma cópia cifrada (armazenamento seguro do Android) para abrir o app sem internet. O backup automático do app é desligado. Uma digital nova cadastrada no celular desliga a entrada por digital.
- **RN-66** "Sair" leva à tela de entrada e mantém a conta no aparelho. "Entrar em outra conta" (com confirmação) tira a conta do celular e apaga os dados locais dela, mas o PIN continua no banco e vale quando ela voltar.

## 5. Requisitos funcionais por tela

### Idoso

| Tela | Conteúdo |
|---|---|
| Boas-vindas | Escolha "Sou eu quem vai usar" (idoso) ou "Vou cuidar de alguém" (responsável). |
| Cadastro | Um campo por passo: nome, e-mail (com "Este e-mail está certo?"), senha (com **Mostrar senha**), código recebido por e-mail, Termos e Política, consentimento de dados de saúde. Depois, a permissão de notificação e a de alarmes explicadas antes do pedido do sistema. |
| Entrar | E-mail e senha, link "Esqueci minha senha". Para quem já tem conta (celular novo, por exemplo). |
| Início | Saudação e os cartões Remédios, Contas e Faturas, Cuidador, Dúvidas sobre tecnologia ("Em breve") em grade 2x2; engrenagem de Configurações no canto superior direito (RN-67). |
| Remédios | Remédios de hoje e adicionar um remédio; cartões Todos os meus remédios (Em uso, Vão começar, Já terminaram, Parados) e Calendário e Consultas (RN-68 a RN-71). |
| Contas e Faturas | Visão geral com as urgentes (Atrasadas e Vencem em até 5 dias) e adicionar uma conta; cartões Todas as contas, Calendário de pagamentos e Como pagar uma conta (RN-72 a RN-74); detalhe com "Marcar como paga". |
| Cuidador | Mandar alerta para todos e a lista de cuidadores para conversar; cartão Vínculos e seu número (RN-75, RN-77). |
| Dúvidas | Temas em cartões grandes, busca, leitura em voz alta. |
| Conversa | Mensagens, botão de áudio segurar-para-gravar, campo de texto. |
| Configurações | Aberta pela engrenagem do Início. Diminuir e aumentar letra (com exemplo), digital, permissão de alarmes, Meus dados, sair, excluir conta. |

### Responsável

| Tela | Conteúdo |
|---|---|
| Lista de idosos | Cartão por idoso com a situação do vínculo e alerta de dose não confirmada. |
| Painel do idoso | Doses de hoje, adesão 7/30 dias, dúvidas mais abertas, atalho para conversa. Sem faturas (RN-24). |
| Remédios do idoso | Mesmas ações de cadastro e edição do idoso. |
| Histórico | Linha do tempo de atividades com filtro por tipo. |
| Vincular idoso | Campo de PIN, estado "Aguardando o aceite de João". |

## 6. Requisitos não funcionais

### Acessibilidade (prioridade máxima)

- **RNF-01** Fonte Inter, embutida no app. Títulos de tela, de módulo, de seção e de aba ficam numa linha só: no tamanho 100% cabem inteiros, e em tamanhos maiores encolhem até 60% a 75% antes de cortar. Hierarquia por peso: título 800, destaque 700, texto pequeno 500, corpo 400. Texto de corpo com 18pt no tamanho padrão e títulos com 26pt, medidas que deixam os cartões folgados numa tela de 375pt. Em Configurações, os botões **Diminuir letra** e **Aumentar letra** mudam o tamanho em 6 degraus, de 90% a 150% do padrão (de 16pt a 27pt no corpo). O app respeita também a escala de fonte do sistema, com teto para o layout não quebrar.
- **RNF-02** Alvos de toque com no mínimo 56 × 56 pt, acima do mínimo de 44pt, porque o público tem tremor e precisão menor.
- **RNF-03** Contraste mínimo 7:1 em texto (WCAG AAA). Dentro de cada módulo, botões, campos, escolhas, calendário, selos e abas usam a cor do módulo. Cor nunca é a única forma de informação: estado sempre tem texto ("Tomado", "Atrasado").
- **RNF-04** Nenhuma ação depende de gesto escondido: as partes de um módulo abrem por cartões grandes com nome escrito, e toda tela interna tem o botão "Voltar" escrito (RN-68). A exceção é gravar áudio, que tem instrução visível.
- **RNF-05** Todo ícone tem rótulo de texto visível e `accessibilityLabel`. Botão diz a ação com verbo e objeto ("Adicionar um remédio", "Salvar esta conta"), com ícone ao lado; os de adicionar juntam o ícone do item a um sinal de mais. Todo campo tem nome escrito acima e um texto de exemplo que começa com verbo ("Escreva o nome do remédio aqui").
- **RNF-06** Ação destrutiva (excluir remédio, encerrar vínculo) pede confirmação com as palavras da ação ("Sim, excluir"), nunca "OK".
- **RNF-07** Linguagem simples, sem jargão: "Conta" em vez de "Fatura" na interface do idoso, "Responsável" em vez de "Supervisor".
- **RNF-08** Navegação no idoso com no máximo 3 níveis abaixo do Início: o módulo, as suas partes e o detalhe ou formulário (adicionar ou alterar remédio, consulta e conta). Toda tela abaixo do Início tem o botão "Voltar" escrito.

### Confiabilidade

- **RNF-09** Lembretes de remédio e fatura funcionam sem internet e com o app fechado, porque são notificações locais agendadas no aparelho (RN-47 a RN-50).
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
- Entrar com Google ou telefone.
- Parecer jurídico: o spec define o comportamento do app, e os textos legais são revisados por advogado antes de publicar.
- Alarme que toca com o celular no silêncio ou no não perturbe (exige código nativo, fora do alcance do Expo).
